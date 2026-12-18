import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SHARE_QUESTION_HEADER } from "@bonzaiwork/policy";

import type { Backend, Message, QuestionRequest } from "../types";
import { createDemoBackend } from "./index";

import { NO_SHARED_LAYER_TEXT, PERSONAL_SHARE_TEXT, planReply, titleFrom, type PlanContext, type Step } from "./replies";
import { chatWithTwoQuestions, seededChats } from "./seeded-chats";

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
  const chatId = existing ?? (await backend.chats.create(projectId, { model: { id: "gpt-6-luna", effort: null }, title: "Overleg lancering" })).id;
  await backend.chats.send(projectId, chatId, { text: "", model: { id: "gpt-6-luna", effort: null }, agent: null, attachments: [], command, skills: [] });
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
    const seeded = await chatWithTwoQuestions(backend, "p-offertes");
    const { chatId, question } = await startDelen(backend, "p-offertes", "delen", seeded.id);
    const [field] = question.fields;
    expect(field?.multiple).toBe(true);
    expect(field?.title).toBe(SHARE_QUESTION_HEADER);
    // De vraag zelf staat in de beschrijving; de titel herhaalt hem niet (A11).
    expect(field?.description).toBe("Wat gaat er naar het team van dit project?");
    // De opties komen uit wat deze chat maakte (U7, A50), niet uit een vast overleg: één per vraag, in volgorde.
    const options = field?.options ?? [];
    expect(options).toHaveLength(2);
    options.forEach((option) => expect(option.description).not.toContain("Uit je vraag"));
    expect(seeded.asked).toHaveLength(2);
    expect(JSON.stringify(field)).not.toMatch(/lancering/i);
    const [firstLabel, secondLabel] = options.map((option) => option.label);
    expect(await backend.brains.shares()).toEqual([]);
    await backend.interactions.replyQuestion("p-offertes", chatId, question.id, [[secondLabel ?? ""]]);
    const [share] = await until(async () => {
      const list = await backend.brains.shares();
      return list.length ? list : null;
    }, "het voorstel");
    expect(share).toMatchObject({ chatId, projectId: "p-offertes", state: "open" });
    expect(share?.notes).toHaveLength(2);
    // Alleen het gekozen onderwerp staat in de notitie, het andere niet.
    const meeting = share?.notes[0]?.content ?? "";
    expect(share?.notes[0]?.path).toContain(seeded.title);
    expect(meeting).toContain(`## ${secondLabel}`);
    expect(meeting).not.toContain(`## ${firstLabel}`);
    expect(share?.notes[1]).toMatchObject({ path: "_system/Index.md", appends: true });
    // De agent zegt na het aanbieden niets meer, en dus nooit dat het gedeeld is (A44).
    const text = textOf(await backend.chats.messages("p-offertes", chatId));
    expect(text).not.toMatch(/\bgedeeld\b/);
    expect(text).not.toContain("kaart");
  });

  it("biedt in een andere chat andere opties aan, en geen optie die de andere omvat (U7)", async () => {
    const backend = demo();
    const seeded = await chatWithTwoQuestions(backend, "p-offertes");
    const other = (await seededChats(backend, "p-offertes")).find((entry) => entry.id !== seeded.id && entry.asked.length > 0);
    if (!other) throw new Error("geen tweede chat in de demo");
    const { question } = await startDelen(backend, "p-offertes", "delen", other.id);
    const labels = question.fields[0]?.options.map((option) => option.label) ?? [];
    expect(labels.length).toBeGreaterThan(0);
    expect(labels.join(" ")).not.toMatch(/lancering/i);
    // Niets uit de andere chat: geen van zijn vragen en niet zijn titel.
    for (const label of labels) {
      expect(label).not.toBe(seeded.title);
      for (const asked of seeded.asked) expect(asked.includes(label)).toBe(false);
    }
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

  it("zegt op Mijn agent dat die met niemand deelt, zonder een tabblad dat daar niet is (laatste ronde, review-2 rij 2)", async () => {
    const backend = demo();
    const chat = await backend.chats.create("p-mijn-brein", { model: { id: "gpt-6-luna", effort: null }, title: "Overleg" });
    await backend.chats.send("p-mijn-brein", chat.id, { text: "", model: { id: "gpt-6-luna", effort: null }, agent: null, attachments: [], command: "delen", skills: [] });
    const text = await until(async () => {
      const value = textOf(await backend.chats.messages("p-mijn-brein", chat.id));
      return value.includes(PERSONAL_SHARE_TEXT) ? value : null;
    }, "de uitleg");
    expect(text).not.toContain("Instellingen");
    expect(await backend.brains.shares()).toEqual([]);
  });

  it("zegt in een project zonder gedeelde laag meteen dat er niets is om mee te delen: geen vraag, geen kaart (U6)", async () => {
    const backend = demo();
    const chat = await backend.chats.create("p-werkplek", { model: { id: "gpt-6-luna", effort: null }, title: "Overleg" });
    await backend.chats.send("p-werkplek", chat.id, { text: "", model: { id: "gpt-6-luna", effort: null }, agent: null, attachments: [], command: "delen", skills: [] });
    const text = await until(async () => {
      const value = textOf(await backend.chats.messages("p-werkplek", chat.id));
      return value.includes(NO_SHARED_LAYER_TEXT) ? value : null;
    }, "de uitleg");
    // De echte plek, en het woord teamkennis (A40).
    expect(text).toContain("nog geen teamkennis");
    expect(text).toContain("Instellingen › Teamkennis");
    expect(text).not.toContain("tabblad Brein");
    // De vraag is er nooit geweest, ook niet kort.
    expect(await backend.interactions.questions("p-werkplek", chat.id)).toEqual([]);
    expect(await backend.brains.shares()).toEqual([]);
  });

  it("een tweede /delen in dezelfde chat voegt de regel in _system/Index.md niet nog een keer toe (U7)", async () => {
    const backend = demo();
    const seeded = await chatWithTwoQuestions(backend, "p-offertes");
    const first = await startDelen(backend, "p-offertes", "delen", seeded.id);
    const [firstLabel, secondLabel] = first.question.fields[0]?.options.map((option) => option.label) ?? [];
    await backend.interactions.replyQuestion("p-offertes", first.chatId, first.question.id, [[firstLabel ?? ""]]);
    const [one] = await until(async () => {
      const list = await backend.brains.shares();
      return list.length ? list : null;
    }, "het eerste voorstel");
    if (!one) throw new Error("geen voorstel");
    expect(one.notes.some((note) => note.path === "_system/Index.md")).toBe(true);
    const done = backend.brains.decideShare(one.id, "accept", one.version);
    await vi.advanceTimersByTimeAsync(3_000);
    expect((await done).state).toBe("shared");

    await backend.chats.send("p-offertes", first.chatId, { text: "", model: { id: "gpt-6-luna", effort: null }, agent: null, attachments: [], command: "delen", skills: [] });
    const second = await until(async () => (await backend.interactions.questions("p-offertes", first.chatId))[0], "de tweede vraag");
    await backend.interactions.replyQuestion("p-offertes", first.chatId, second.id, [[secondLabel ?? ""]]);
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

/** V8: what the demo agent offers follows exactly what was chosen, and two chats never write one note. */
describe("demo: /delen kiest precies wat gekozen is (V8)", () => {
  const context = (patch: Partial<PlanContext> = {}): PlanContext => ({
    hasConnection: () => false,
    projectName: "Alfa",
    today: "2026-12-15",
    sharedLayer: true,
    personal: false,
    chatTitle: "Overleg",
    earlier: [],
    takenPath: () => false,
    ...patch,
  });
  /** The question of `/delen`, answered with `answers`: the offer of the `brein_delen` step that follows. */
  function offerFor(ctx: PlanContext, answers: string[]) {
    const question = planReply("/delen", ctx).steps.find((step): step is Extract<Step, { kind: "question" }> => step.kind === "question");
    if (!question) throw new Error("geen vraag");
    const offer = question.follow(answers).flatMap((step) => (step.kind === "tool" && step.share ? [step.share] : []))[0];
    if (!offer) throw new Error("geen voorstel");
    return { question, offer };
  }
  const meetingOf = (offer: ReturnType<typeof offerFor>["offer"]) => {
    const note = offer.notes[0];
    return note && "content" in note ? note : null;
  };

  it("een label dat deel is van een ander label wordt niet ongevraagd meegekozen", () => {
    const ctx = context({ earlier: [{ asked: "Begroting", answer: "" }, { asked: "Begroting voor de lancering", answer: "" }] });
    const { question, offer } = offerFor(ctx, ["Begroting voor de lancering"]);
    expect(question.field.options.map((option) => option.label)).toEqual(["Begroting", "Begroting voor de lancering"]);
    const content = meetingOf(offer)?.content ?? "";
    expect(content).toContain("## Begroting voor de lancering");
    expect(content).not.toMatch(/## Begroting\n/);
  });

  it("biedt aan wat de chat maakte en zet die inhoud in de notitie, zonder verwijzing naar de chat (A50)", () => {
    const answer = "# Offerte voor de lancering\n\nTotaal € 2.312,50 excl. btw.\n\n- Geldig 30 dagen.";
    const { question, offer } = offerFor(context({ earlier: [{ asked: "Maak een offerte voor de lancering", answer }] }), ["Offerte voor de lancering"]);
    expect(question.field.options.map((option) => [option.label, option.description])).toEqual([["Offerte voor de lancering", "Totaal € 2.312,50 excl. btw."]]);
    const content = meetingOf(offer)?.content ?? "";
    expect(content).toContain("## Offerte voor de lancering\n\nTotaal € 2.312,50 excl. btw.\n\n- Geldig 30 dagen.");
    expect(content).not.toContain("Uit het gesprek");
  });

  it("kapt een titel niet midden in een zin af (A50)", () => {
    expect(titleFrom("Maak een plan voor de lancering en de nazorg van het project")).toBe("Plan voor de lancering en de nazorg");
    expect(titleFrom("Schrijf een mail aan de klant over prijzen en")).toBe("Mail aan de klant over prijzen");
  });

  it("zegt na het aanbieden niets meer: de kaart spreekt (A44)", () => {
    const question = planReply("/delen", context({ earlier: [{ asked: "Begroting", answer: "" }] })).steps.find((step): step is Extract<Step, { kind: "question" }> => step.kind === "question");
    const follow = question?.follow(["Begroting"]) ?? [];
    expect(follow.at(-1)?.kind).toBe("tool");
    expect(follow.some((step) => step.kind === "text")).toBe(false);
  });

  it("een lege titel geeft geen leeg label, en een leeg antwoord kiest niets mee", () => {
    const { question, offer } = offerFor(context({ chatTitle: "" }), ["Eigen aantekening"]);
    expect(question.field.options.every((option) => option.label.trim().length > 0)).toBe(true);
    expect(meetingOf(offer)?.content).toContain("## Aantekening\n\nEigen aantekening");
  });

  it("een eigen antwoord naast een gekozen onderwerp komt er ook in", () => {
    const { offer } = offerFor(context({ earlier: [{ asked: "Begroting voor de lancering", answer: "" }] }), ["Begroting voor de lancering", "En de planning"]);
    const content = meetingOf(offer)?.content ?? "";
    expect(content).toContain("## Begroting voor de lancering");
    expect(content).toContain("En de planning");
  });

  it("is de plek van de notitie al van een andere chat, dan krijgt deze notitie een eigen naam, ook in de Index", () => {
    const taken = "10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg.md";
    const { offer } = offerFor(context({ takenPath: (path) => path === taken }), ["Overleg"]);
    expect(meetingOf(offer)?.path).toBe("10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg 2.md");
    const index = offer.notes[1];
    expect(index && "append" in index ? index.append : "").toContain("2026-12-15 Overleg 2.md");
  });

  it("twee chats met dezelfde titel op dezelfde dag overschrijven elkaars notitie niet", async () => {
    const backend = demo();
    const paths: string[] = [];
    for (const round of [1, 2]) {
      const { chatId, question } = await startDelen(backend, "p-offertes", "delen");
      await backend.interactions.replyQuestion("p-offertes", chatId, question.id, [[question.fields[0]?.options[0]?.label ?? ""]]);
      const share = await until(async () => (await backend.brains.shares()).find((entry) => entry.chatId === chatId && entry.state === "open"), `voorstel ${round}`);
      // Een nieuwe notitie, niet een wijziging van die van de andere chat.
      expect(share.notes[0]?.previous).toBeNull();
      paths.push(share.notes[0]?.path ?? "");
      const done = backend.brains.decideShare(share.id, "accept", share.version);
      await vi.advanceTimersByTimeAsync(3_000);
      expect((await done).state).toBe("shared");
    }
    expect(new Set(paths).size).toBe(2);
  });
});
