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

async function startDelen(backend: Backend, projectId: string, command: string): Promise<{ chatId: string; question: QuestionRequest }> {
  const chat = await backend.chats.create(projectId, { model: "gpt-6-luna", title: "Overleg lancering" });
  await backend.chats.send(projectId, chat.id, { text: "", model: "gpt-6-luna", agent: null, attachments: [], command, skills: [] });
  const question = await until(async () => (await backend.interactions.questions(projectId, chat.id))[0], "de vraag");
  return { chatId: chat.id, question };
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

  it("speelt een vraag met de onderwerpen van het overleg en zet dan een voorstel in die chat", async () => {
    const backend = demo();
    const { chatId, question } = await startDelen(backend, "p-offertes", "delen");
    const [field] = question.fields;
    expect(field?.multiple).toBe(true);
    expect(field?.title).toBe("Delen met het team");
    // De vraag zelf staat in de beschrijving; de titel herhaalt hem niet (A11).
    expect(field?.description).toBe("Wat gaat er naar het team van dit project?");
    expect(field?.options.length).toBeGreaterThan(1);
    expect(await backend.brains.shares()).toEqual([]);
    const first = field?.options.find((option) => option.value === "planning")?.label ?? "";
    await backend.interactions.replyQuestion("p-offertes", chatId, question.id, [[first]]);
    const [share] = await until(async () => {
      const list = await backend.brains.shares();
      return list.length ? list : null;
    }, "het voorstel");
    expect(share).toMatchObject({ chatId, projectId: "p-offertes", state: "open" });
    expect(share?.notes).toHaveLength(2);
    // Alleen het gekozen onderwerp staat in de notitie, de andere niet.
    const meeting = share?.notes[0]?.content ?? "";
    expect(meeting).toContain("Planning");
    expect(meeting).not.toContain("## Budget");
    expect(share?.notes[1]).toMatchObject({ path: "_system/Index.md", appends: true });
    // De agent zegt alleen dat de kaart klaarstaat, nooit dat het gedeeld is.
    const text = await until(async () => {
      const value = textOf(await backend.chats.messages("p-offertes", chatId));
      return value.includes("kaart") ? value : null;
    }, "het slot");
    expect(text).not.toMatch(/\bgedeeld\b/);
  });

  it("werkt hetzelfde met /share, en na het akkoord staan de notities bij 'Van je team'", async () => {
    const backend = demo();
    const { chatId, question } = await startDelen(backend, "p-offertes", "share");
    await backend.interactions.replyQuestion("p-offertes", chatId, question.id, [[question.fields[0]?.options[2]?.label ?? ""]]);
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

  it("zegt in een project zonder gedeelde laag dat er niets is om mee te delen, en zet geen kaart", async () => {
    const backend = demo();
    const { chatId, question } = await startDelen(backend, "p-werkplek", "delen");
    await backend.interactions.replyQuestion("p-werkplek", chatId, question.id, [[question.fields[0]?.options[0]?.label ?? ""]]);
    const text = await until(async () => {
      const value = textOf(await backend.chats.messages("p-werkplek", chatId));
      return value.includes("tabblad Brein") ? value : null;
    }, "de uitleg");
    expect(text).toContain("tabblad Brein");
    expect(await backend.brains.shares()).toEqual([]);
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
