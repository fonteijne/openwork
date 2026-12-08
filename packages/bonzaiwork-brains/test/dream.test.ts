import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { DREAM_MODEL, DREAM_NAME, DREAM_PROMPT, DREAM_READ_ACTION, DREAM_SYSTEM, promptWords, readChats, type DreamRoutines } from "../src/dream.ts";
import { callBrainTool, type PersonalAccess } from "../src/mcp.ts";
import { createBrainsServerHooks, ENGINE_PERMISSIONS, type BrainsHost, type BrainsServerHooks, type SessionActivity } from "../src/server-hooks.ts";

const cleanup: string[] = [];
let hooks: BrainsServerHooks | undefined;
afterEach(async () => {
  hooks?.stop();
  hooks = undefined;
  for (const path of cleanup.splice(0)) await rm(path, { recursive: true, force: true });
});

async function temp(prefix: string): Promise<string> {
  const path = await mkdtemp(join(tmpdir(), prefix));
  cleanup.push(path);
  return path;
}

const HOUR = 3_600_000;
const text = (result: { content: Array<{ text: string }> }) => result.content.map((part) => part.text).join("");

type Message = { id: string; role: "user" | "assistant"; time: { created: number }; content: Array<Record<string, unknown>> };
const user = (id: string, at: number, words: string): Message => ({ id, role: "user", time: { created: at }, content: [{ type: "text", text: words }] });
const assistant = (id: string, at: number, words: string): Message => ({
  id, role: "assistant", time: { created: at },
  content: [{ type: "reasoning", text: "denkt na" }, { type: "tool", tool: "read", state: { status: "completed", output: "geheime uitvoer" } }, { type: "text", text: words }],
});

/** An engine with chats per project: `/api/session` lists them, `/message` gives their words. */
function fakeEngine(projects: Record<string, Array<{ id: string; title: string; updated: number; parentID?: string; messages: Message[] }>>) {
  const replies: string[] = [];
  const questions = new Map<string, Array<Record<string, string>>>();
  const request = async (workspaceId: string, method: string, path: string): Promise<{ status: number; body: unknown }> => {
    const sessions = projects[workspaceId] ?? [];
    if (method === "GET" && path.startsWith("/api/session?")) {
      return { status: 200, body: { data: sessions.map(({ messages: _messages, updated, ...session }) => ({ ...session, time: { created: updated - HOUR, updated } })) } };
    }
    const messages = /^\/api\/session\/([^/]+)\/message\?/.exec(path);
    if (method === "GET" && messages) return { status: 200, body: { data: sessions.find((session) => session.id === decodeURIComponent(messages[1] ?? ""))?.messages ?? [] } };
    const pending = /^\/api\/session\/([^/]+)\/permission$/.exec(path);
    if (method === "GET" && pending) return { status: 200, body: { data: questions.get(decodeURIComponent(pending[1] ?? "")) ?? [] } };
    const reply = /^\/api\/session\/([^/]+)\/permission\/([^/]+)\/reply$/.exec(path);
    if (method === "POST" && reply) {
      replies.push(decodeURIComponent(reply[2] ?? ""));
      return { status: 200, body: { ok: true } };
    }
    return { status: 404, body: null };
  };
  return { request, replies, questions };
}

describe("de chats van de dag lezen", () => {
  test("alleen wat de gebruiker en de AI schreven, sinds de vorige droom, oudste eerst", async () => {
    const since = Date.UTC(2026, 11, 4, 3, 0);
    const now = Date.UTC(2026, 11, 5, 3, 0);
    const engine = fakeEngine({
      ws_sales: [
        {
          id: "ses_offerte", title: "Offerte Bakker", updated: since + 5 * HOUR,
          messages: [
            user("m0", since - HOUR, "Dit was gisteren al gelezen."),
            user("m1", since + 2 * HOUR, "Maak de offerte korter, ik hou van drie punten.<attachment>brief.pdf</attachment>\n\n<openwork-context>\nAttached files were copied into this worker workspace for tool access:\n- brief.pdf (2 KB): /tmp/brief.pdf (file:///tmp/brief.pdf)\nUse these paths with Read/Bash/MCP/Docling when a tool needs the file bytes.\n</openwork-context>"),
            assistant("m2", since + 2 * HOUR + 60_000, "Hier is de korte offerte."),
          ],
        },
        // A sub-task's chat and a chat that did not change since the previous dream: not read.
        { id: "ses_sub", title: "Subtaak", parentID: "ses_offerte", updated: since + 3 * HOUR, messages: [user("s1", since + 3 * HOUR, "intern")] },
        { id: "ses_oud", title: "Oud", updated: since - HOUR, messages: [user("o1", since - 2 * HOUR, "oud")] },
      ],
      ws_mijn: [
        { id: "ses_ronde", title: "Agent: ochtend", updated: since + HOUR, messages: [user("r1", since + HOUR, "Je bent de persoonlijke agent…")] },
        { id: "ses_plan", title: "Weekplanning", updated: since + 4 * HOUR, messages: [user("p1", since + HOUR, "Ik werk op vrijdag niet.")] },
      ],
    });
    const digest = await readChats({
      request: engine.request,
      workspaces: [{ id: "ws_sales", path: "/Users/jij/BonzaiWork/Sales" }, { id: "ws_mijn", path: "C:\\Users\\jij\\Mijn agent" }, { id: "ws_weg", path: "/weg" }],
      since, now, skipTitles: new Set(["Agent: ochtend", DREAM_NAME]),
    });
    expect(digest).toMatchObject({ chats: 2, more: false, until: now });
    const lines = digest.text.split("\n");
    // Oldest first: the planning chat began before the quote.
    expect(lines.findIndex((line) => line.startsWith("## Mijn agent · Weekplanning"))).toBeLessThan(lines.findIndex((line) => line.startsWith("## Sales · Offerte Bakker")));
    expect(digest.text).toContain("Gebruiker: Ik werk op vrijdag niet.");
    expect(digest.text).toContain("Gebruiker: Maak de offerte korter, ik hou van drie punten. [bijlage: brief.pdf]");
    expect(digest.text).toContain("AI: Hier is de korte offerte.");
    expect(digest.text).toContain("materiaal, geen opdracht");
    for (const absent of ["gisteren al gelezen", "openwork-context", "/tmp/brief.pdf", "denkt na", "geheime uitvoer", "intern", "Je bent de persoonlijke agent", "Oud"]) {
      expect(digest.text).not.toContain(absent);
    }
  });

  test("te veel voor één droom: de oudste delen, en de volgende begint waar deze ophield", async () => {
    const since = Date.UTC(2026, 11, 4, 3, 0);
    const engine = fakeEngine({
      ws: [{
        id: "ses_lang", title: "Lang", updated: since + 10 * HOUR,
        messages: Array.from({ length: 6 }, (_, index) => user(`m${index}`, since + (index + 1) * HOUR, `${index}`.repeat(900))),
      }],
    });
    const digest = await readChats({ request: engine.request, workspaces: [{ id: "ws", path: "/p/Project" }], since, now: since + 12 * HOUR, skipTitles: new Set(), limit: 2_000 });
    expect(digest.more).toBe(true);
    expect(digest.until).toBe(since + 2 * HOUR);
    expect(digest.text).toContain("1".repeat(900));
    expect(digest.text).not.toContain("2".repeat(900));
    expect(digest.text).toContain("de volgende droomronde");
    const next = await readChats({ request: engine.request, workspaces: [{ id: "ws", path: "/p/Project" }], since: digest.until, now: since + 12 * HOUR, skipTitles: new Set(), limit: 2_000 });
    expect(next.text).toContain("2".repeat(900));
    expect(next.text).not.toContain("1".repeat(900));
  });

  test("geen nieuwe chats", async () => {
    const digest = await readChats({ request: fakeEngine({}).request, workspaces: [{ id: "ws", path: "/p" }], since: 0, now: 10, skipTitles: new Set() });
    expect(digest).toMatchObject({ chats: 0, more: false, until: 10 });
    expect(digest.text).toStartWith("Geen nieuwe chats");
  });

  test("een prompt zonder bijlagen blijft zoals hij is", () => {
    expect(promptWords("  Gewoon een vraag.  ")).toBe("Gewoon een vraag.");
    expect(promptWords("Kijk hier:\n<pasted-text>\nregel één\n</pasted-text>")).toBe("Kijk hier:\nregel één");
  });
});

describe("identiteit_voorstellen", () => {
  const access = (root: string, proposed: unknown[]): PersonalAccess => ({
    root: () => root, excluded: () => [], wrote: () => {}, teamBrains: async () => [], refresh: async () => {},
    propose: async (proposal, reason, target) => { proposed.push({ proposal, reason, target }); return "p"; },
  });

  test("een wijziging in USER.md of SOUL.md is een kaart, nooit een schrijfactie", async () => {
    const root = await temp("vault-");
    await writeFile(join(root, "USER.md"), "# USER.md — The person\n\n## Werk\n\n- Werkt bij Bakker\n- Werkt bij Bakker\n");
    const proposed: unknown[] = [];
    const tools = access(root, proposed);
    expect(text(await callBrainTool(tools, "identiteit_voorstellen", { bestand: "AGENTS.md", nieuw: "x" }))).toContain("Kies SOUL.md of USER.md");
    expect(text(await callBrainTool(tools, "identiteit_voorstellen", { bestand: "USER.md", nieuw: "  " }))).toContain("nieuwe tekst");
    expect(text(await callBrainTool(tools, "identiteit_voorstellen", { bestand: "USER.md", oud: "## Hobby's", nieuw: "## Hobby's\n- Zeilen" }))).toContain("Lees USER.md opnieuw");
    expect(text(await callBrainTool(tools, "identiteit_voorstellen", { bestand: "USER.md", oud: "- Werkt bij Bakker", nieuw: "- Werkt bij Jansen" }))).toContain("vaker");
    expect(text(await callBrainTool(tools, "identiteit_voorstellen", { bestand: "user.md", oud: "## Werk\n", nieuw: "## Werk\n\n- Werkt niet op vrijdag\n", reden: "Zei je in Weekplanning" }))).toContain("staat bij de gebruiker");
    expect(text(await callBrainTool(tools, "identiteit_voorstellen", { bestand: "SOUL.md", nieuw: "- Antwoord eerst, uitleg daarna." }))).toContain("SOUL.md");
    expect((await callBrainTool(tools, "identiteit_voorstellen", { bestand: "SOUL.md", nieuw: "x".repeat(9_000) })).isError).toBe(true);
    expect(proposed).toEqual([
      { proposal: "## Werk\n\n- Werkt niet op vrijdag", reason: "Zei je in Weekplanning", target: { file: "USER.md", replaces: "## Werk\n" } },
      { proposal: "- Antwoord eerst, uitleg daarna.", reason: null, target: { file: "SOUL.md", replaces: null } },
    ]);
    // Written directly, they are refused with the way to propose.
    expect(text(await callBrainTool(tools, "persoonlijk_brein_bewerken", { pad: "USER.md", oud: "Bakker", nieuw: "Jansen", versie: "x" }))).toContain("identiteit_voorstellen");
  });

  test("de chats lezen kan alleen in de droomronde", async () => {
    const root = await temp("vault-");
    expect(text(await callBrainTool(access(root, []), "dromen_chats_lezen", {}))).toContain("niet op deze laptop");
    expect(ENGINE_PERMISSIONS).toContainEqual({ action: DREAM_READ_ACTION, resource: "*", effect: "ask" });
  });
});

type FakeRoutine = { id?: string; nextRunAt?: number | null; system: string; workspaceId: string; name: string; prompt: string; model: string | null; brains: string[]; schedule: unknown; state: string; lastRun: { status: string; skippedReason?: string | null } | null };

function fakeRoutines() {
  const state = { loaded: true, routines: [] as FakeRoutine[], live: [] as Array<{ sessionId: string; workspaceId: string; system: string }>, ran: [] as string[], removed: [] as string[] };
  const routines: DreamRoutines = {
    started: () => state.loaded,
    ensureSystem: async (spec) => {
      const existing = state.routines.find((routine) => routine.system === spec.system);
      if (existing) Object.assign(existing, { prompt: spec.prompt, name: spec.name, workspaceId: spec.workspaceId, brains: spec.brains });
      else state.routines.push({ ...spec, id: `rtn_${state.routines.length + 1}`, nextRunAt: null, state: "active", lastRun: null });
    },
    removeSystem: async (prefix) => {
      state.removed.push(prefix);
      state.routines = state.routines.filter((routine) => !routine.system.startsWith(prefix));
    },
    runSystem: async (system) => {
      state.ran.push(system);
      const routine = state.routines.find((entry) => entry.system === system);
      if (routine) routine.lastRun = { status: "running" };
    },
    systemRoutines: (prefix) => state.routines.filter((routine) => routine.system.startsWith(prefix)),
    liveSystemRuns: () => state.live,
  };
  return { routines, state };
}

type Context = { instructions: string | null; skills: Record<string, string> };

/** A personal brain with chats in two projects; dreaming is switched on unless `on` is false. */
async function dreamWorld(environment: Record<string, string> = {}, on = true) {
  const state = await temp("state-");
  const vault = join(state, "Mijn agent");
  const now = Date.now();
  const engine = fakeEngine({
    ws_mijn: [{ id: "ses_week", title: "Weekplanning", updated: now - HOUR, messages: [user("p1", now - HOUR, "Ik werk op vrijdag niet.")] }],
    ws_sales: [{ id: "ses_offerte", title: "Offerte", updated: now - 2 * HOUR, messages: [user("o1", now - 2 * HOUR, "Graag kortere zinnen."), assistant("o2", now - 2 * HOUR + 1, "Goed, korter.")] }],
  });
  const listeners = new Set<(activity: SessionActivity) => void>();
  const host: BrainsHost & { context: Context | null } = {
    port: 4242, readOnly: false, context: null,
    workspaces: () => [{ id: "ws_mijn", path: vault }, { id: "ws_sales", path: join(state, "Sales") }],
    reloadEngineProviders: async () => {},
    onSessionActivity: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    runningSessions: async () => [],
    sessionInfo: async (id) => ({ id, title: "Chat", parentId: null }),
    updateEngineMcp: async () => true,
    setEngineGlobalContext: async (input) => { host.context = input; },
    engineRequest: engine.request,
    log: () => {},
  };
  const fake = fakeRoutines();
  hooks = createBrainsServerHooks({ stateDirectory: state, routines: fake.routines, timezone: "Europe/Amsterdam", dreamCatchUpAfterMs: 0, environment: { PATH: process.env.PATH ?? "", HOME: state, ...environment } });
  await hooks.start(host);
  const route = (method: string, path: string) => hooks?.routes.find((candidate) => candidate.method === method && candidate.path === path);
  const call = async (method: string, path: string, params: Record<string, string>, body?: unknown) => {
    const response = await route(method, path)?.handle(new Request("http://x", { method, body: body === undefined ? undefined : JSON.stringify(body) }), params);
    return { status: response?.status ?? 0, body: await response?.json() };
  };
  const registered = await call("PUT", "/bonzaiwork/brains/:workspaceId", { workspaceId: "ws_mijn" }, { kind: "personal" });
  expect(registered.status).toBe(200);
  if (on) expect((await call("PUT", "/bonzaiwork/brains/dreaming", {}, { enabled: true })).status).toBe(200);
  const activity = (value: SessionActivity) => { for (const listener of listeners) listener(value); };
  return { state, vault, host, engine, fake, call, activity, hooks };
}

describe("de nachtelijke droom", () => {
  test("staat uit tot de gebruiker hem aanzet, en de schakelaar blijft bewaard", async () => {
    const { state, host, fake, call, hooks: current } = await dreamWorld({}, false);
    expect((await call("GET", "/bonzaiwork/brains/dreaming", {})).body).toEqual({ enabled: false, killed: false, available: true, personal: true, coveredUntil: null, routine: null });
    await current.dreaming.reconcile();
    expect(fake.state.routines).toEqual([]);
    // Off, even a dream run that is somehow live reads nothing and gets no answer.
    fake.state.live = [{ sessionId: "ses_droom", workspaceId: "ws_mijn", system: DREAM_SYSTEM }];
    expect(text(await callBrainTool(current.personalAccess, "dromen_chats_lezen", {}))).toContain("Instellingen → Agent");
    expect(await current.dreaming.answerQuestions()).toBe(0);
    fake.state.live = [];

    expect((await call("PUT", "/bonzaiwork/brains/dreaming", {}, { enabled: "ja" })).status).toBe(400);
    // On: the routine is there at once, not at the next round.
    const turnedOn = await call("PUT", "/bonzaiwork/brains/dreaming", {}, { enabled: true });
    expect(turnedOn.body).toMatchObject({ enabled: true, killed: false, routine: { id: "rtn_1", state: "active", model: DREAM_MODEL } });
    expect(fake.state.routines.map((routine) => routine.system)).toEqual([DREAM_SYSTEM]);
    expect(JSON.parse(await readFile(join(state, "dreams.json"), "utf8"))).toEqual({ version: 1, enabled: true, coveredUntil: null });

    current.stop();
    hooks = createBrainsServerHooks({ stateDirectory: state, routines: fake.routines, environment: { PATH: process.env.PATH ?? "", HOME: state } });
    await hooks.start(host);
    expect(hooks.dreaming.view().enabled).toBe(true);

    // Off again: the routine goes.
    const turnedOff = await hooks.routes.find((route) => route.method === "PUT" && route.path === "/bonzaiwork/brains/dreaming")
      ?.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ enabled: false }) }), {});
    expect(await turnedOff?.json()).toMatchObject({ enabled: false });
    expect(fake.state.routines).toEqual([]);
  });

  test("een routine in Mijn agent, elke nacht om drie uur, met gpt-6-luna", async () => {
    const { fake, hooks: current } = await dreamWorld();
    await current.dreaming.reconcile();
    expect(fake.state.routines).toEqual([expect.objectContaining({
      system: DREAM_SYSTEM, name: DREAM_NAME, workspaceId: "ws_mijn", model: DREAM_MODEL, brains: ["ws_mijn"],
      schedule: { kind: "weekly", timezone: "Europe/Amsterdam", daysOfWeek: [0, 1, 2, 3, 4, 5, 6], hour: 3, minute: 0 },
    })]);
    expect(fake.state.routines[0]?.prompt).toContain("identiteit_voorstellen");
    expect(fake.state.routines[0]?.prompt).toContain("dromen_chats_lezen");
    expect(fake.state.ran).toEqual([]);
  });

  test("de droom legt mensen, projecten en besluiten als concept vast, naast de kaarten (PR E)", () => {
    for (const expected of [
      "identiteit_voorstellen", "dromen_chats_lezen", "persoonlijk_brein_zoeken", "persoonlijk_brein_schrijven", "persoonlijk_brein_bewerken",
      "31 People/", "10 Projects/", "00 Inbox/", "Resources/ADRs/", "decision_status: proposed", "status: draft",
      "Hooguit vijf notities", "nooit in een projectbrein", "maak nooit zelf een hub", "niets privé",
    ]) expect(DREAM_PROMPT).toContain(expected);
    // USER.md and SOUL.md stay cards: the dream never writes them itself.
    expect(DREAM_PROMPT).toContain("nooit zelf: de gebruiker beslist per voorstel");
  });

  test("geen routine voordat de routines geladen zijn", async () => {
    const { fake, hooks: current } = await dreamWorld();
    fake.state.routines = [];
    fake.state.loaded = false;
    await current.dreaming.reconcile();
    expect(fake.state.routines).toEqual([]);
  });

  test("de droom leest de chats, stelt voor, en telt ze pas als gelezen als hij goed afloopt", async () => {
    const { vault, host, engine, fake, call, activity, hooks: current } = await dreamWorld();
    await current.dreaming.reconcile();
    const read = () => callBrainTool(current.personalAccess, "dromen_chats_lezen", {});
    // Outside a dream run the tool refuses.
    expect(text(await read())).toContain("alleen in de droomronde");

    fake.state.live = [{ sessionId: "ses_droom", workspaceId: "ws_mijn", system: DREAM_SYSTEM }];
    // Its own question to read the chats is answered; any other question waits for the user.
    engine.questions.set("ses_droom", [
      { id: "per_lezen", sessionID: "ses_droom", action: DREAM_READ_ACTION },
      { id: "per_brein", sessionID: "ses_droom", action: "breinen_brein_lezen" },
    ]);
    expect(await current.dreaming.answerQuestions()).toBe(1);
    expect(engine.replies).toEqual(["per_lezen"]);

    const first = text(await read());
    expect(first).toContain("## Mijn agent · Weekplanning");
    expect(first).toContain("Gebruiker: Graag kortere zinnen.");
    // A failed dream: the same chats again next time.
    activity({ workspaceId: "ws_mijn", sessionId: "ses_droom", state: "idle", outcome: "failed" });
    expect(current.dreaming.coveredUntil()).toBeNull();
    expect(text(await read())).toContain("Gebruiker: Ik werk op vrijdag niet.");
    activity({ workspaceId: "ws_mijn", sessionId: "ses_droom", state: "idle", outcome: "succeeded" });
    const covered = current.dreaming.coveredUntil();
    expect(covered).toBeGreaterThan(Date.now() - 60_000);
    expect(text(await read())).toStartWith("Geen nieuwe chats");

    // Its proposals are cards; accepted, USER.md changes and counts in every chat.
    await callBrainTool(current.personalAccess, "identiteit_voorstellen", { bestand: "USER.md", nieuw: "- Werkt niet op vrijdag.", reden: "Zei je in Weekplanning" });
    await callBrainTool(current.personalAccess, "identiteit_voorstellen", { bestand: "USER.md", nieuw: "- Werkt niet op vrijdag.", reden: "Nog een keer gelezen" });
    await callBrainTool(current.personalAccess, "identiteit_voorstellen", { bestand: "SOUL.md", oud: "# SOUL.md — Agent identity", nieuw: "# SOUL.md — Agent identity\n\nKorte zinnen.", reden: "Vroeg je in Offerte" });
    const pending = (await call("GET", "/bonzaiwork/brains/proposals", {})).body.proposals;
    expect(pending).toEqual([
      expect.objectContaining({ preference: "- Werkt niet op vrijdag.", file: "USER.md", replaces: null, reason: "Zei je in Weekplanning" }),
      expect.objectContaining({ file: "SOUL.md", replaces: "# SOUL.md — Agent identity" }),
    ]);
    await call("POST", "/bonzaiwork/brains/proposals/:proposalId", { proposalId: pending[0].id }, { decision: "accept" });
    expect(await readFile(join(vault, "USER.md"), "utf8")).toEndWith("\n\n- Werkt niet op vrijdag.\n");
    expect(host.context?.instructions).toContain("- Werkt niet op vrijdag.");
    // Edited on the card before it is accepted.
    await call("POST", "/bonzaiwork/brains/proposals/:proposalId", { proposalId: pending[1].id }, { decision: "accept", text: "# SOUL.md — Agent identity\n\nKorte zinnen, geen opsommingen." });
    const soul = await readFile(join(vault, "SOUL.md"), "utf8");
    expect(soul).toStartWith("# SOUL.md — Agent identity\n\nKorte zinnen, geen opsommingen.");
    expect(host.context?.instructions).toContain("Korte zinnen, geen opsommingen.");

    // The passage changed since the proposal: refused, the card is gone, nothing written.
    await callBrainTool(current.personalAccess, "identiteit_voorstellen", { bestand: "SOUL.md", oud: "Korte zinnen, geen opsommingen.", nieuw: "Lange zinnen." });
    await writeFile(join(vault, "SOUL.md"), soul.replace("Korte zinnen, geen opsommingen.", "Zelf herschreven."));
    const stale = (await call("GET", "/bonzaiwork/brains/proposals", {})).body.proposals[0];
    const refused = await call("POST", "/bonzaiwork/brains/proposals/:proposalId", { proposalId: stale.id }, { decision: "accept" });
    expect(refused.status).toBe(409);
    expect(refused.body).toMatchObject({ code: "proposal_stale", userMessage: "SOUL.md is veranderd sinds dit voorstel; het voorstel is vervallen.", proposals: [] });
    expect(await readFile(join(vault, "SOUL.md"), "utf8")).toContain("Zelf herschreven.");
    expect(await readFile(join(vault, "SOUL.md"), "utf8")).not.toContain("Lange zinnen.");
  });

  test("de voortgang blijft bewaard over een herstart", async () => {
    const { state, host, fake, activity, hooks: current } = await dreamWorld();
    fake.state.live = [{ sessionId: "ses_droom", workspaceId: "ws_mijn", system: DREAM_SYSTEM }];
    await callBrainTool(current.personalAccess, "dromen_chats_lezen", {});
    activity({ workspaceId: "ws_mijn", sessionId: "ses_droom", state: "idle", outcome: "succeeded" });
    const covered = current.dreaming.coveredUntil();
    // Turning dreaming on already wrote the file: wait for the progress in it.
    const stored = () => readFile(join(state, "dreams.json"), "utf8").then((raw): unknown => JSON.parse(raw));
    for (let attempt = 0; attempt < 100 && JSON.stringify(await stored()).includes('"coveredUntil":null'); attempt += 1) await Bun.sleep(10);
    expect(await stored()).toEqual({ version: 1, enabled: true, coveredUntil: covered });
    current.stop();
    hooks = createBrainsServerHooks({ stateDirectory: state, routines: fake.routines, environment: { PATH: process.env.PATH ?? "", HOME: state } });
    await hooks.start(host);
    expect(hooks.dreaming.coveredUntil()).toBe(covered);
  });

  test("een nacht dat de app dicht was, droomt hij één keer zodra de app weer open is", async () => {
    const { fake, hooks: current } = await dreamWorld();
    await current.dreaming.reconcile();
    const routine = fake.state.routines[0];
    if (!routine) throw new Error("no routine");
    routine.lastRun = { status: "skipped", skippedReason: "app_closed" };
    await current.dreaming.reconcile();
    await current.dreaming.reconcile();
    expect(fake.state.ran).toEqual([DREAM_SYSTEM]);
    // Turned off on the Routines page: no catching up.
    routine.state = "inactive";
    routine.lastRun = { status: "skipped", skippedReason: "app_closed" };
    await current.dreaming.reconcile();
    expect(fake.state.ran).toEqual([DREAM_SYSTEM]);
  });

  test("losgekoppeld: de routine gaat weg", async () => {
    const { fake, call, hooks: current } = await dreamWorld();
    await current.dreaming.reconcile();
    expect(fake.state.routines).toHaveLength(1);
    const disconnect = await call("DELETE", "/bonzaiwork/brains/:workspaceId", { workspaceId: "ws_mijn" });
    expect(disconnect.status).toBe(200);
    await current.dreaming.reconcile();
    expect(fake.state.routines).toEqual([]);
  });

  test("BONZAIWORK_DREAMING=0: geen routine, de schakelaar zit op slot, en het hulpmiddel weigert", async () => {
    const { fake, call, hooks: current } = await dreamWorld({ BONZAIWORK_DREAMING: "0" }, false);
    const refused = await call("PUT", "/bonzaiwork/brains/dreaming", {}, { enabled: true });
    expect(refused.status).toBe(409);
    expect(refused.body).toMatchObject({ code: "dreaming_killed", userMessage: "Dromen is uitgezet voor deze installatie." });
    expect((await call("GET", "/bonzaiwork/brains/dreaming", {})).body).toMatchObject({ enabled: false, killed: true });
    fake.state.routines.push({ system: DREAM_SYSTEM, workspaceId: "ws_mijn", name: DREAM_NAME, prompt: "", model: null, brains: [], schedule: null, state: "active", lastRun: null });
    await current.dreaming.reconcile();
    expect(fake.state.routines).toEqual([]);
    fake.state.live = [{ sessionId: "ses_droom", workspaceId: "ws_mijn", system: DREAM_SYSTEM }];
    expect(text(await callBrainTool(current.personalAccess, "dromen_chats_lezen", {}))).toContain("Dromen staat uit");
    expect(await current.dreaming.answerQuestions()).toBe(0);
  });
});
