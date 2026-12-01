import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendError } from "../types";
import { createDemoExtras, createExtrasSeed, DEMO_DOCUMENTS, SCREENS_PRD_PATH } from "./extras";
import { createDemoBackend, demoFileContent } from "./index";

const PROJECTS = ["p-offertes", "p-marketing", "p-service", "p-finance", "p-website", "p-werkplek", "p-mijn-brein", "p-verhuizing"];

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

function extras(empty = false) {
  return createDemoExtras({ empty, projects: () => PROJECTS.map((id) => ({ id, archived: false })), wait: async () => undefined });
}

beforeEach(() => {
  vi.stubGlobal("window", { localStorage: memoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("demo recordings", () => {
  it("lists every recording newest first, and per project", async () => {
    const store = extras();
    const all = await store.recordings.list(null);
    expect(all.map((entry) => entry.id)).toEqual(["rec-maandag", "rec-mertens", "rec-schermen", "rec-vandijk", "rec-webinar"]);
    expect(all.every((entry, index) => index === 0 || (all[index - 1]?.recordedAt ?? 0) >= entry.recordedAt)).toBe(true);
    expect((await store.recordings.list("p-offertes")).map((entry) => entry.id)).toEqual(["rec-mertens", "rec-vandijk"]);
    expect((await store.recordings.list("p-marketing")).map((entry) => entry.id)).toEqual(["rec-webinar"]);
    // A list row carries no transcript.
    expect(Reflect.has(all[0] ?? {}, "transcript")).toBe(false);
  });

  it("has one recording still processing, one to review and one without a project", async () => {
    const all = await extras().recordings.list(null);
    expect(all.filter((entry) => entry.status === "processing").map((entry) => entry.id)).toEqual(["rec-maandag"]);
    expect(all.find((entry) => entry.status === "processing")?.summary).toBeNull();
    expect(all.filter((entry) => entry.status === "ready" && !entry.reviewed).map((entry) => entry.id)).toEqual(["rec-mertens"]);
    expect(all.filter((entry) => entry.projectId === null).map((entry) => entry.id)).toEqual(["rec-maandag"]);
  });

  it("gives a transcript of 20 to 40 lines with rising times, and a duration after the last line", async () => {
    const store = extras();
    for (const { id } of await store.recordings.list(null)) {
      const detail = await store.recordings.get(id);
      expect(detail.transcript.length).toBeGreaterThanOrEqual(20);
      expect(detail.transcript.length).toBeLessThanOrEqual(40);
      expect(detail.transcript.every((line, index) => index === 0 || (detail.transcript[index - 1]?.at ?? 0) < line.at)).toBe(true);
      expect(detail.durationSeconds).toBeGreaterThan(detail.transcript.at(-1)?.at ?? 0);
    }
  });

  it("keeps a review across a reload", async () => {
    const first = extras();
    expect(await first.recordings.setReviewed("rec-mertens", true)).toMatchObject({ id: "rec-mertens", reviewed: true });
    const reloaded = extras();
    expect((await reloaded.recordings.get("rec-mertens")).reviewed).toBe(true);
  });

  it("refuses to mark a report checked while it is still processing", async () => {
    await expect(extras().recordings.setReviewed("rec-maandag", true)).rejects.toMatchObject({ code: "not_ready" });
  });

  it("links a recording to a project and takes over its visibility", async () => {
    const store = extras();
    expect(await store.recordings.assign("rec-maandag", "p-offertes")).toMatchObject({ projectId: "p-offertes", visibility: "team" });
    expect((await store.recordings.list("p-offertes")).map((entry) => entry.id)).toContain("rec-maandag");
    expect(await store.recordings.assign("rec-maandag", null)).toMatchObject({ projectId: null, visibility: "private" });
    await expect(store.recordings.assign("rec-maandag", "p-weg")).rejects.toBeInstanceOf(BackendError);
    await expect(store.recordings.get("rec-weg")).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("demo links", () => {
  it("adds a link on top, normalizes the address and removes it again", async () => {
    const store = extras();
    expect((await store.links.list("p-offertes")).map((link) => link.id)).toEqual(["l-voorwaarden", "l-hubspot", "l-sjabloon"]);
    const added = await store.links.add("p-offertes", { title: "  Prijzen  concurrent ", url: "example.org/prijzen" });
    expect(added).toMatchObject({ title: "Prijzen concurrent", url: "https://example.org/prijzen" });
    expect((await extras().links.list("p-offertes"))[0]?.id).toBe(added.id);
    await store.links.remove("p-offertes", added.id);
    expect((await store.links.list("p-offertes")).map((link) => link.id)).not.toContain(added.id);
  });

  it("names a link after its host without a title, and refuses what is no web page", async () => {
    const store = extras();
    expect(await store.links.add("p-service", { title: "", url: "https://www.example.com/faq" })).toMatchObject({ title: "example.com" });
    await expect(store.links.add("p-service", { title: "Script", url: "javascript:alert(1)" })).rejects.toMatchObject({ code: "invalid_url" });
    await expect(store.links.add("p-service", { title: "Bestand", url: "file:///etc/passwd" })).rejects.toMatchObject({ code: "invalid_url" });
  });
});

describe("demo members, clients and project fields", () => {
  it("gives team projects their team and every other project the person alone", async () => {
    const store = extras();
    const team = await store.members.list("p-offertes");
    expect(team.map((member) => member.name)).toEqual(["Jij", "Sanne de Vries", "Ahmed Yilmaz"]);
    expect(team.filter((member) => member.you)).toHaveLength(1);
    expect((await store.members.list("p-werkplek")).map((member) => member.name)).toEqual(["Jij"]);
    expect(store.projectFields("p-offertes").visibility).toBe("team");
    expect(store.projectFields("onbekend")).toEqual({ client: null, visibility: "private" });
  });

  it("lists known clients once, sorted, with the ones the person typed", async () => {
    const store = extras();
    store.setProjectFields("p-service", { client: "  Atelier  Zuid " });
    store.setProjectFields("p-finance", { client: "stichting groen dorp" });
    const clients = await store.clients.list();
    expect(clients).toContain("Atelier Zuid");
    expect(clients.filter((client) => client.toLowerCase() === "stichting groen dorp")).toHaveLength(1);
    expect(clients).toEqual([...clients].sort((a, b) => a.localeCompare(b, "nl", { sensitivity: "base" })));
  });

  it("starts empty with ?demo=leeg", async () => {
    const store = extras(true);
    expect(await store.recordings.list(null)).toEqual([]);
    expect(await store.links.list("p-offertes")).toEqual([]);
    expect(await store.clients.list()).toEqual([]);
    expect(createExtrasSeed(0, { empty: true }).recordings).toEqual([]);
  });

  it("unlinks recordings and drops links when a project goes", async () => {
    const store = extras();
    store.forget("p-offertes");
    expect(await store.links.list("p-offertes")).toEqual([]);
    expect((await store.recordings.list(null)).filter((entry) => entry.projectId === null).map((entry) => entry.id)).toEqual(["rec-maandag", "rec-mertens", "rec-vandijk"]);
  });
});

describe("demo backend with extras", () => {
  const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  // The full demo wires window listeners; it runs without a browser (and so without storage).
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives projects a client and a visibility, and keeps changes to them", async () => {
    const backend = demo();
    const projects = await backend.projects.list();
    expect(projects.find((entry) => entry.id === "p-werkplek")).toMatchObject({ name: "Werkplek vernieuwen", client: "Stichting Groen Dorp", visibility: "private", pinned: true });
    expect(projects.find((entry) => entry.id === "p-offertes")).toMatchObject({ client: null, visibility: "team" });
    expect(await backend.projects.update("p-service", { client: "Drukkerij Peters", visibility: "team" })).toMatchObject({ client: "Drukkerij Peters", visibility: "team", name: "Klantenservice" });
    const created = await backend.projects.create({
      name: "Nieuwe huisstijl", description: null, color: "jade", icon: "folder", folderPath: null, instructions: null, defaultModel: null, allowedModels: null, client: "Atelier Zuid",
    });
    expect(created).toMatchObject({ client: "Atelier Zuid", visibility: "private" });
    expect(await backend.clients.list()).toContain("Atelier Zuid");
  });

  it("seeds the sketched session: two files read, one page fetched, one document written", async () => {
    const backend = demo();
    const messages = await backend.chats.messages("p-werkplek", "c-schermen");
    const tools = messages.flatMap((message) => message.parts).flatMap((part) => (part.type === "tool" ? [part] : []));
    expect(tools.map((part) => part.tool)).toEqual(["read", "read", "webfetch", "write"]);
    expect(tools.every((part) => part.status === "completed")).toBe(true);
    expect(tools[3]?.input).toMatchObject({ filePath: SCREENS_PRD_PATH });
    const file = await backend.config.readFile("p-werkplek", SCREENS_PRD_PATH, "c-schermen");
    expect(file.content).toBe(DEMO_DOCUMENTS[SCREENS_PRD_PATH]);
    expect(file.content).toMatch(/^# Scherm-PRD nieuwe werkplek/);
    expect(file.content).toContain("> **Bewuste keuzes**");
    expect((await backend.config.files("p-werkplek")).map((entry) => entry.path)).toContain(SCREENS_PRD_PATH);
    const chat = (await backend.chats.list("p-werkplek", null)).items.find((entry) => entry.id === "c-schermen");
    expect(chat).toMatchObject({ pinned: true, title: "UX en schermen" });
  });

  it("returns pinned sessions outside a page the caller already has", async () => {
    const backend = demo();
    expect((await backend.chats.pinned("p-werkplek", [])).map((chat) => chat.id)).toContain("c-schermen");
    expect((await backend.chats.pinned("p-werkplek", ["c-schermen"])).map((chat) => chat.id)).not.toContain("c-schermen");
    expect((await backend.chats.pinned("p-werkplek", [])).every((chat) => chat.pinned && chat.projectId === "p-werkplek")).toBe(true);
  });

  it("serves seeded documents by path and anything else by name", () => {
    expect(demoFileContent("notities/kickoff-werkplek.md")).toContain("Kick-off nieuwe werkplek");
    expect(demoFileContent("elders/prijslijst-2026.md")).toMatch(/^# Prijslijst 2026/);
  });

  it("titles unseeded documents like a person would, not as a lowercase file slug", () => {
    expect(demoFileContent("knowledge/offertes/kortingsbeleid.md")).toMatch(/^# Kortingsbeleid\n/);
    expect(demoFileContent("klanten/bakkerij-van-dijk.md")).toMatch(/^# Bakkerij Van Dijk\n/);
    expect(demoFileContent("notities/open_vragen.md")).toMatch(/^# Open vragen\n/);
  });
});
