import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Backend, Message, QuestionRequest } from "../types";
import { createDemoBackend } from "./index";

// The demo agent takes seconds per step, like the real one. Time runs on a ticker.
const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
let ticker: ReturnType<typeof setInterval> | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  ticker = realInterval(() => vi.advanceTimersByTime(100), 1);
});
afterEach(() => {
  if (ticker) realClear(ticker);
  vi.useRealTimers();
});

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });

async function until<T>(read: () => Promise<T | null | undefined | false>, what: string): Promise<T> {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const value = await read();
    if (value) return value;
    await vi.advanceTimersByTimeAsync(100);
  }
  throw new Error(`te lang gewacht op: ${what}`);
}

/** `/delen` in a new chat with this title, or in an existing chat of the demo (`existing`). */
async function startDelen(backend: Backend, projectId: string, command: string, existing?: string): Promise<{ chatId: string; question: QuestionRequest }> {
  const chatId = existing ?? (await backend.chats.create(projectId, { model: "gpt-6-luna", title: "Overleg lancering" })).id;
  await backend.chats.send(projectId, chatId, { text: "", model: "gpt-6-luna", agent: null, attachments: [], command, skills: [] });
  const question = await until(async () => (await backend.interactions.questions(projectId, chatId))[0], "de vraag");
  return { chatId, question };
}

const textOf = (messages: Message[]) => messages.filter((message) => message.role === "assistant").flatMap((message) => message.parts).map((part) => (part.type === "text" ? part.text : "")).join("");

describe("demo: /delen en /share", () => {
  it("staan in het /-menu van elk project en in de lijst van onderdelen", async () => {
    const backend = demo();
    const entries = await backend.composer.entries("p-offertes");
    expect(entries.filter((entry) => entry.kind === "command").map((entry) => entry.name)).toEqual(expect.arrayContaining(["delen", "share"]));
    const harness = await backend.brains.harness();
    expect(harness.items.filter((item) => item.kind === "command" && (item.name === "delen" || item.name === "share")).map((item) => item.name).sort()).toEqual(["delen", "share"]);
  });

  it("speelt een vraag met de onderwerpen van deze chat en zet dan een voorstel in die chat", async () => {
    const backend = demo();
    const { chatId, question } = await startDelen(backend, "p-offertes", "delen", "c-vandijk");
    const [field] = question.fields;
    expect(field?.multiple).toBe(true);
    expect(field?.title).toBe("Delen met het team");
    // De vraag zelf staat in de beschrijving; de titel herhaalt hem niet (A11).
    expect(field?.description).toBe("Wat gaat er naar het team van dit project?");
    // De opties komen uit wat in deze chat gevraagd is (U7), niet uit een vast overleg.
    expect(field?.options.map((option) => option.label)).toEqual(["Offerte voor Bakkerij Van Dijk", "Korte begeleidende mail aan Marieke"]);
    expect(JSON.stringify(field)).not.toMatch(/lancering/i);
    expect(await backend.brains.shares()).toEqual([]);
    await backend.interactions.replyQuestion("p-offertes", chatId, question.id, [["Korte begeleidende mail aan Marieke"]]);
    const [share] = await until(async () => {
      const list = await backend.brains.shares();
      return list.length ? list : null;
    }, "het voorstel");
    expect(share).toMatchObject({ chatId, projectId: "p-offertes", state: "open" });
    expect(share?.notes).toHaveLength(2);
    // Alleen het gekozen onderwerp staat in de notitie, het andere niet.
    const meeting = share?.notes[0]?.content ?? "";
    expect(share?.notes[0]?.path).toContain("Offerte onderhoudscontract Bakkerij Van Dijk");
    expect(meeting).toContain("## Korte begeleidende mail aan Marieke");
    expect(meeting).not.toContain("## Offerte voor Bakkerij Van Dijk");
    expect(share?.notes[1]).toMatchObject({ path: "_system/Index.md", appends: true });
    // De agent zegt alleen dat de kaart klaarstaat, nooit dat het gedeeld is.
    const text = await until(async () => {
      const value = textOf(await backend.chats.messages("p-offertes", chatId));
      return value.includes("kaart") ? value : null;
    }, "het slot");
    expect(text).not.toMatch(/\bgedeeld\b/);
  });

  it("biedt in een andere chat andere opties aan, en geen optie die de andere omvat (U7)", async () => {
    const backend = demo();
    const { question } = await startDelen(backend, "p-offertes", "delen", "c-index");
    const labels = question.fields[0]?.options.map((option) => option.label) ?? [];
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.join(" ")).not.toMatch(/lancering|Van Dijk/i);
    // Geen label dat een ander omvat.
    for (const label of labels) for (const other of labels) if (label !== other) expect(label.includes(other)).toBe(false);
    expect(labels.join(" ").toLowerCase()).not.toContain("helemaal");
  });

  it("een nieuwe chat zonder eerdere vragen biedt één optie met de titel van de chat", async () => {
    const backend = demo();
    const { question } = await startDelen(backend, "p-offertes", "delen");
    expect(question.fields[0]?.options.map((option) => option.label)).toEqual(["Overleg lancering"]);
  });

  it("werkt hetzelfde met /share, en na het akkoord staan de notities bij 'Van je team'", async () => {
    const backend = demo();
    const { chatId, question } = await startDelen(backend, "p-offertes", "share");
    await backend.interactions.replyQuestion("p-offertes", chatId, question.id, [[question.fields[0]?.options[0]?.label ?? ""]]);
    const [share] = await until(async () => {
      const list = await backend.brains.shares();
      return list.length ? list : null;
    }, "het voorstel");
    if (!share) throw new Error("geen voorstel");
    const done = backend.brains.decideShare(share.id, "accept", share.version);
    await vi.advanceTimersByTimeAsync(3_000);
    expect((await done).state).toBe("shared");
    const files = await backend.config.files("p-offertes");
    const team = files.filter((file) => file.layer === "shared").map((file) => file.path);
    expect(team.some((path) => path.includes("Overleg lancering"))).toBe(true);
  });

  it("zegt in een project zonder gedeelde laag meteen dat er niets is om mee te delen: geen vraag, geen kaart (U6)", async () => {
    const backend = demo();
    const chat = await backend.chats.create("p-werkplek", { model: "gpt-6-luna", title: "Overleg" });
    await backend.chats.send("p-werkplek", chat.id, { text: "", model: "gpt-6-luna", agent: null, attachments: [], command: "delen", skills: [] });
    const text = await until(async () => {
      const value = textOf(await backend.chats.messages("p-werkplek", chat.id));
      return value.includes("tabblad Brein") ? value : null;
    }, "de uitleg");
    expect(text).toContain("nog geen gedeelde laag");
    expect(text).toContain("tabblad Brein");
    // De vraag is er nooit geweest, ook niet kort.
    expect(await backend.interactions.questions("p-werkplek", chat.id)).toEqual([]);
    expect(await backend.brains.shares()).toEqual([]);
  });

  it("een tweede /delen in dezelfde chat voegt de regel in _system/Index.md niet nog een keer toe (U7)", async () => {
    const backend = demo();
    const first = await startDelen(backend, "p-offertes", "delen", "c-vandijk");
    await backend.interactions.replyQuestion("p-offertes", first.chatId, first.question.id, [["Offerte voor Bakkerij Van Dijk"]]);
    const [one] = await until(async () => {
      const list = await backend.brains.shares();
      return list.length ? list : null;
    }, "het eerste voorstel");
    if (!one) throw new Error("geen voorstel");
    expect(one.notes.some((note) => note.path === "_system/Index.md")).toBe(true);
    const done = backend.brains.decideShare(one.id, "accept", one.version);
    await vi.advanceTimersByTimeAsync(3_000);
    expect((await done).state).toBe("shared");

    await backend.chats.send("p-offertes", first.chatId, { text: "", model: "gpt-6-luna", agent: null, attachments: [], command: "delen", skills: [] });
    const second = await until(async () => (await backend.interactions.questions("p-offertes", first.chatId))[0], "de tweede vraag");
    await backend.interactions.replyQuestion("p-offertes", first.chatId, second.id, [["Korte begeleidende mail aan Marieke"]]);
    const [two] = await until(async () => {
      const list = (await backend.brains.shares()).filter((entry) => entry.state === "open");
      return list.length ? list : null;
    }, "het tweede voorstel");
    // De notitie van het overleg is een wijziging van wat er al staat; de Index krijgt niets erbij.
    expect(two?.notes.map((note) => note.path)).toEqual([one.notes[0]?.path]);
    expect(two?.notes[0]?.previous).not.toBeNull();
  });
});

describe("demo: Stoppen bij een vraag (G1)", () => {
  it("stopt de beurt zonder tekst erna en zonder voorstel", async () => {
    const backend = demo();
    const { chatId, question } = await startDelen(backend, "p-offertes", "delen");
    await backend.interactions.rejectQuestion("p-offertes", chatId, question.id);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(textOf(await backend.chats.messages("p-offertes", chatId))).toBe("");
    expect(await backend.brains.shares()).toEqual([]);
    expect((await backend.chats.list("p-offertes", null)).items.find((chat) => chat.id === chatId)?.status).toBe("idle");
  });
});
