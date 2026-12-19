import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { PROJECTS_FOLDER, SHARED_FOLDER, type TeamAction, type TeamActionResult, type TeamActionSkip } from "@bonzaiwork/policy";

import { createRoutinesHooks } from "../../bonzaiwork-routines/src/index.ts";
import { createMs365 } from "../src/connectors.ts";
import { TODAY_TOOLS } from "../src/mcp.ts";
import { createTodayHooks, type TodayHooks, type TodayHost, type TodayOptions } from "../src/hooks.ts";
import { readView } from "../src/read.ts";
import { TEAM_TODO_REFUSAL } from "../src/service.ts";
import type { Todo, TodayView } from "../src/types.ts";

/**
 * The routes and the agent's tools together, on real folders, with a stand-in for the MS365 server
 * (test/fixtures), the real routine planner and a stand-in for the brains: a personal brain with the werkmap of
 * two projects, and the team's clone of one of them, which only changes through `share` (fase 6).
 */
const NOW = new Date(2026, 10, 13, 10, 0).getTime(); // Friday 13 November 2026, 10:00
const fixture = (name: string) => join(import.meta.dir, "fixtures", name);

const TEAM_TODOS = "# Taken\n\n- [ ] Offerte sturen @gebruiker 📅 2026-11-10\n- [ ] Demo voorbereiden @collega 📅 2026-11-12\n- [ ] Website nalopen\n- [x] Planning rondgestuurd @gebruiker\n";
const ALFA_TODOS = "# Taken\n\n- [ ] Offerte voorbereiden 📅 2026-11-16\n";

let root: string;
let hooks: TodayHooks;
let restartToday: (teamKnowledge: boolean) => Promise<void>;
let routines: ReturnType<typeof createRoutinesHooks>;
let changed: string[];
let mcpEntries: Array<Record<string, Record<string, unknown> | null>>;
let engineCalls: Array<{ method: string; path: string; body: unknown }>;
let pendingQuestions: Array<{ id: string; action: string }>;
let readOnly = false;
let personal = true;
/** The clock of Vandaag; a test moves it to the end of the day. */
let clock = NOW;
/** Every call of `share`, with the action as given. */
let shares: Array<{ projectId: string; action: TeamAction }>;
/** A test's own answer of the team; null: the stand-in applies the action to the clone, as the brains do. */
let teamAnswer: ((action: TeamAction) => TeamActionResult) | null;

const write = async (path: string, content: string) => { await mkdir(dirname(join(root, path)), { recursive: true }); await writeFile(join(root, path), content); };
const read = (path: string) => readFile(join(root, path), "utf8");
const lines = async (path: string): Promise<Array<{ name: string | null; args: unknown }>> =>
  (await readFile(path, "utf8").catch(() => "")).split("\n").filter(Boolean).map((line) => {
    const entry: unknown = JSON.parse(line);
    const name = field(entry, "name");
    return { name: typeof name === "string" ? name : null, args: field(entry, "args") };
  });

/** A field of an answer that is only known as JSON. */
const field = (value: unknown, key: string): unknown => (typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined);
/** A JSON answer as a record, for its keys. */
const record = (value: unknown): Record<string, unknown> => (typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value)) : {});
const refusedBy = (reason: Extract<TeamActionResult, { ok: false }>["reason"], problem: Extract<TeamActionResult, { ok: false }>["problem"] = null): TeamActionResult => ({ ok: false, reason, problem, path: null, line: problem ? 3 : null });
/** What the brains make of a skip of `apply` (`plan` in packages/bonzaiwork-brains/src/team-action.ts). */
const skipped = (next: TeamActionSkip): TeamActionResult => (next.skip === "content" ? { ok: false, reason: "refused", problem: "content", path: "taken.md", line: null } : refusedBy(next.skip));

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; body: unknown }> {
  const route = hooks.routes.find((entry) => entry.method === method && new RegExp(`^${entry.path.replace(/:[A-Za-z]+/g, "([^/]+)")}$`).test(path));
  if (!route) throw new Error(`no route ${method} ${path}`);
  const names = [...route.path.matchAll(/:([A-Za-z]+)/g)].map((match) => match[1] ?? "");
  const values = new RegExp(`^${route.path.replace(/:[A-Za-z]+/g, "([^/]+)")}$`).exec(path)?.slice(1) ?? [];
  const params = Object.fromEntries(names.map((name, index) => [name, decodeURIComponent(values[index] ?? "")]));
  const response = await route.handle(new Request(`http://local${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), params);
  const answer: unknown = await response.json().catch(() => null);
  return { status: response.status, body: answer };
}

async function tool(name: string, args: Record<string, unknown> = {}, sessionId: string | null = null): Promise<{ text: string; isError: boolean }> {
  const route = hooks.routes.find((entry) => entry.method === "POST" && entry.path === "/bonzaiwork/today/mcp");
  const token = String(field(mcpEntries.filter((entry) => entry.vandaag).at(-1)?.vandaag?.headers, "authorization"));
  if (!route) throw new Error("no MCP route");
  const params = { name, arguments: args, ...(sessionId ? { _meta: { "ai.opencode/sessionID": sessionId } } : {}) };
  const response = await route.handle(new Request("http://local/mcp", { method: "POST", headers: { authorization: token }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params }) }), {});
  const answer: unknown = await response.json();
  const result = field(answer, "result");
  const content: unknown = field(result, "content");
  return { text: String(field(Array.isArray(content) ? content[0] : null, "text")), isError: field(result, "isError") === true };
}

const view = (): Promise<TodayView> => hooks.service.view();
const todos = async (): Promise<Todo[]> => (await hooks.service.scan()).todos;
const todoNamed = async (text: string): Promise<Todo> => {
  const found = (await todos()).find((todo) => todo.text === text);
  if (!found) throw new Error(`no to-do ${text}`);
  return found;
};
/** The to-do "Start hier" shows now. */
const first = async (): Promise<Todo> => {
  const start = (await view()).start;
  if (!start) throw new Error("no to-do to start with");
  return start.todo;
};

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-today-"));
  changed = []; mcpEntries = []; engineCalls = []; pendingQuestions = []; readOnly = false; clock = NOW; shares = []; teamAnswer = null;
  personal = true;
  await write("mijn/AGENTS.md", "# Mijn brein\n");
  await write("mijn/taken.md", "# Taken\n\n- [ ] Belasting regelen 📅 2026-11-13\n- [ ] Boek uitlezen\n");
  await write("mijn/10 Projects/Alfa/taken.md", ALFA_TODOS);
  await write("mijn/10 Projects/Alfa/notities/overleg.md", "# Overleg\n\nTODO: prijslijst bijwerken\n");
  await write("mijn/10 Projects/Beta/Beta.md", "# Beta\n");
  await write("alfa/team.md", "- @gebruiker: Gebruiker <gebruiker@example.invalid>\n- @collega: Een collega <collega@example.invalid>\n");
  await write("alfa/taken.md", TEAM_TODOS);
  await write("alfa/notities/overleg.md", "# Overleg\n\nTODO: prijslijst bijwerken\n\n```\n- [ ] in een codeblok telt niet @gebruiker\n```\n\n- [ ] Notulen delen @gebruiker ⏳ 2026-11-20\n");
  await write("alfa/_system/regels.md", "- [ ] Regels nalopen @collega\n");
  await write("alfa/.opencode/x.md", "- [ ] verborgen map telt niet @gebruiker\n");

  const host: TodayHost & Parameters<typeof routines.start>[0] = {
    port: 4321,
    get readOnly() { return readOnly; },
    workspaces: () => [{ id: "ws-mijn", path: join(root, "mijn") }, { id: "ws-alfa", path: join(root, "mijn", PROJECTS_FOLDER, "Alfa") }, { id: "ws-beta", path: join(root, "mijn", PROJECTS_FOLDER, "Beta") }],
    updateEngineMcp: async (servers) => { mcpEntries.push(servers); return true; },
    engineRequest: async (_workspaceId, method, path, body) => {
      engineCalls.push({ method, path, body });
      if (method === "POST" && path === "/api/session") return { status: 200, body: { id: `ses_${engineCalls.length}` } };
      if (method === "GET" && path.endsWith("/permission")) return { status: 200, body: pendingQuestions };
      return { status: 200, body: {} };
    },
    onSessionActivity: () => () => undefined,
    log: () => undefined,
  };
  const environment = { ...process.env, FAKE_NOW: String(NOW), FAKE_MS365_LOG: join(root, "ms365.log") };
  // The planner waits on its own clock for the brain tools, so its clock has to run.
  const started = Date.now();
  routines = createRoutinesHooks({ stateDirectory: join(root, "state"), now: () => NOW + (Date.now() - started), tickMs: 3_600_000, mcpWaitMs: 1 });
  const options: TodayOptions = {
    stateDirectory: join(root, "state"), now: () => clock, timezone: "Europe/Amsterdam", environment, reconcileEveryMs: 3_600_000, permissionPollMs: 3_600_000,
    routines,
    brains: {
      brains: async () => [
        ...(personal ? [{ id: "ws-mijn", name: "Mijn agent", root: join(root, "mijn"), kind: "personal" as const, kept: [], readOnly: false }] : []),
        // The team's clone: Vandaag only reads it.
        { id: "ws-alfa", name: "Alfa", root: join(root, "alfa"), kind: "shared" as const, kept: [], readOnly: true },
      ],
      projects: async () => [
        { id: "ws-alfa", name: "Alfa", folder: "10 Projects/Alfa", shared: true },
        { id: "ws-beta", name: "Beta", folder: "10 Projects/Beta", shared: false },
      ],
      projectOfSession: async (sessionId) => (sessionId === "ses_alfa" ? "ws-alfa" : sessionId === "ses_beta" ? "ws-beta" : null),
      author: () => ({ name: "Gebruiker", email: "gebruiker@example.invalid" }),
      changed: async (id) => { changed.push(id); },
      // What the brains do, in short: the path rule, the team's text now, `apply`, and the one file to the team.
      share: async (projectId, action) => {
        shares.push({ projectId, action });
        if (teamAnswer) return teamAnswer(action);
        if (projectId !== "ws-alfa") return refusedBy("no_layer");
        if (action.path.startsWith("_system/")) return { ok: false, reason: "refused", problem: "unsafe_path", path: action.path, line: null };
        const current = await read(`alfa/${action.path}`).catch(() => null);
        const next = action.apply(current);
        if (typeof next !== "string") return skipped(next);
        await write(`alfa/${action.path}`, next);
        return { ok: true, commit: "c0ffee" };
      },
      // The rules of `share` without sending: here only `apply` on the team's text (the real rules: server-hooks' team-actions test).
      check: async (projectId, action) => {
        if (projectId !== "ws-alfa") return refusedBy("no_layer");
        const next = action.apply(await read(`alfa/${action.path}`).catch(() => null));
        return typeof next === "string" ? { ok: true } : skipped(next);
      },
    },
    ms365: createMs365({ command: () => `node ${fixture("fake-ms365.mjs")}`, environment }),
  };
  restartToday = async (teamKnowledge) => {
    hooks.stop();
    hooks = createTodayHooks({ ...options, brains: options.brains && { ...options.brains, teamKnowledge } });
    await hooks.start(host);
  };
  hooks = createTodayHooks(options);
  await routines.start(host);
  await hooks.start(host);
});

afterEach(async () => {
  hooks.stop();
  routines.stop();
  await rm(root, { recursive: true, force: true });
});

const enable = (patch: Record<string, unknown> = {}) => call("PUT", "/bonzaiwork/today/settings", { enabled: true, ...patch });

test("team knowledge off hides old Today state and refuses old IDs without affecting personal tasks", async () => {
  await enable();
  const team = await todoNamed("Offerte sturen");
  const another = await todoNamed("Notulen delen");
  const own = await todoNamed("Offerte voorbereiden");
  await hooks.service.setDone(team.id, true);
  await hooks.service.startFocus(another.id, "ses_alfa");
  await hooks.service.proposePlan([another.id, own.id], [
    { start: "10:00", end: "11:00", label: "Team plan", todoId: another.id },
    { start: "11:00", end: "12:00", label: "Own plan", todoId: own.id },
  ]);
  await hooks.service.proposeCommitment({ text: "Commitment with unknown note provenance", who: "mine", person: null, due: null, source: "notes", sourceId: "note", brain: "Alfa", link: null });
  const cardKey = (await view()).items.find((entry) => entry.kind === "commitment")?.key;
  if (!cardKey) throw new Error("missing old commitment");
  const teamNotes = await read("alfa/taken.md");
  const shareCount = shares.length;
  const saved = await read("state/today.json");
  await write("mijn/10 Projects/Alfa/_gedeeld/taken.md", "- [ ] Do not index shared-shaped notes\n");
  await restartToday(false);
  const current = await view();
  expect(current.done).toEqual([]);
  expect(current.focus).toBeNull();
  expect(current.items).toEqual([]);
  expect(current.plan).toBeNull();
  await expect(hooks.service.approvePlan()).rejects.toMatchObject({ code: "feature_disabled" });
  await expect(hooks.service.dropPlan()).rejects.toMatchObject({ code: "feature_disabled" });
  await expect(hooks.service.proposePlan([own.id], [])).rejects.toMatchObject({ code: "feature_disabled" });
  expect(current.cleanup.every((entry) => entry.brainKind === "personal")).toBe(true);
  expect(current.counts.backlog).toBe(0);
  expect(JSON.stringify(await call("GET", "/bonzaiwork/today/todos"))).not.toMatch(/Offerte sturen|Notulen delen|Do not index/);
  const listed = await tool("taken_lijst", { alles: true });
  expect(listed.text).toContain(own.text);
  expect(listed.text).not.toMatch(/Offerte sturen|Notulen delen|Do not index/);
  expect((await tool("taak_afvinken", { id: another.id })).isError).toBe(true);
  expect((await call("POST", `/bonzaiwork/today/todos/${team.id}/done`, { done: false })).status).toBe(404);
  expect((await call("POST", `/bonzaiwork/today/todos/${another.id}/skip`)).status).toBe(404);
  expect((await call("POST", "/bonzaiwork/today/focus", { todoId: another.id })).status).toBe(404);
  expect((await call("POST", "/bonzaiwork/today/cleanup", { brainId: "ws-alfa" })).status).toBe(404);
  expect((await call("POST", "/bonzaiwork/today/items/accept", { key: cardKey })).status).toBe(404);
  for (const method of ["GET", "POST"]) {
    expect(await call(method, `/bonzaiwork/today/todos/${own.id}/share`)).toMatchObject({ status: 404, body: { code: "feature_disabled" } });
  }
  await expect(hooks.service.shareTodo(own.id, "some version")).rejects.toMatchObject({ code: "feature_disabled" });
  expect((await hooks.service.projects()).find((entry) => entry.id === "ws-alfa")?.shared).toBe(false);
  expect(routines.systemRoutines("agent.").every((round) => !round.brains.length && !round.prompt.includes("breinen_lijst"))).toBe(true);
  expect(shares.length).toBe(shareCount);
  expect(await read("alfa/taken.md")).toBe(teamNotes);
  expect(await read("state/today.json")).toBe(saved);

  await hooks.service.setDone(own.id, true);
  expect((await view()).done).toEqual([expect.objectContaining({ todoId: own.id, layer: "own" })]);
  const personalList = join(root, "mijn", PROJECTS_FOLDER, "Alfa", "taken.md");
  await rm(personalList);
  await symlink(join(root, "alfa", "taken.md"), personalList);
  const refused = await call("POST", "/bonzaiwork/today/todos", { projectId: "ws-alfa", text: "Must not land in the team list" });
  expect(refused).toMatchObject({ status: 409, body: { code: "unsafe_note" } });
  expect(await read("alfa/taken.md")).toBe(teamNotes);

  await restartToday(true);
  expect((await view()).done.some((entry) => entry.todoId === team.id)).toBe(true);
  expect((await view()).focus?.todoId).toBe(another.id);
  expect((await view()).plan).toMatchObject({ approved: false, top: [another.id, own.id] });
  expect((await view()).items.some((entry) => entry.key === cardKey)).toBe(true);
});

describe("uit tot je het aanzet (T10)", () => {
  test("uit: geen tools in de engine, geen rondes, Vandaag zoals het was", async () => {
    expect(mcpEntries).toEqual([{ vandaag: null }]);
    expect((await call("GET", "/bonzaiwork/today")).body).toMatchObject({ enabled: false, start: null, items: [], rounds: [] });
    expect((await call("POST", "/bonzaiwork/today/park", { text: "idee" })).status).toBe(409);
    expect(routines.systemRoutines("agent.")).toEqual([]);
  });

  test("aan: de tools staan in de engine en de drie rondes bestaan in het persoonlijke brein, op gpt-6-luna", async () => {
    await enable();
    expect(mcpEntries.at(-1)?.vandaag).toMatchObject({ type: "remote", url: "http://127.0.0.1:4321/bonzaiwork/today/mcp" });
    const rounds = routines.systemRoutines("agent.");
    expect(rounds.map((round) => round.system)).toEqual(["agent.ochtend", "agent.tussendoor", "agent.avond"]);
    for (const round of rounds) expect(round).toMatchObject({ workspaceId: "ws-mijn", model: "gpt-6-luna", brains: ["ws-alfa"], state: "active" });
    expect(rounds.every((round) => typeof round.nextRunAt === "number" && round.nextRunAt > NOW)).toBe(true);
    expect((await view()).rounds.map((round) => round.name)).toEqual(["Agent: ochtend", "Agent: tussendoor", "Agent: avond"]);
  });

  test("een ander model geldt voor alle rondes; uitzetten haalt ze weg; BONZAIWORK_TODAY=0 wint van de instelling", async () => {
    await enable();
    await enable({ model: "glm-5" });
    expect(routines.systemRoutines("agent.").map((round) => round.model)).toEqual(["glm-5", "glm-5", "glm-5"]);
    await call("PUT", "/bonzaiwork/today/settings", { enabled: false });
    expect(routines.systemRoutines("agent.")).toEqual([]);
    expect(mcpEntries.at(-1)).toEqual({ vandaag: null });

    const killed = createTodayHooks({ stateDirectory: join(root, "state"), environment: { BONZAIWORK_TODAY: "0" } });
    await killed.service.setSettings({ enabled: true });
    expect(killed.service.enabled()).toBe(false);
  });

  test("nog geen persoonlijk brein (vóór de eerste start): geen rondes en niets te tonen, ze komen met het brein", async () => {
    personal = false;
    await enable();
    expect(routines.systemRoutines("agent.")).toEqual([]);
    expect((await view()).start).toBe(null);
    expect((await call("POST", "/bonzaiwork/today/park", { text: "idee" })).body).toMatchObject({ code: "no_personal_brain" });
    expect((await call("POST", "/bonzaiwork/today/todos", { text: "idee" })).body).toMatchObject({ code: "no_personal_brain" });
    personal = true;
    await hooks.reconcile();
    expect(routines.systemRoutines("agent.").map((round) => round.workspaceId)).toEqual(["ws-mijn", "ws-mijn", "ws-mijn"]);
  });

  test("een alleen-lezen apparaat verandert niets: ook niet afvinken of delen in de gedeelde laag", async () => {
    await enable();
    readOnly = true;
    expect((await call("POST", "/bonzaiwork/today/park", { text: "idee" })).status).toBe(403);
    expect((await call("POST", `/bonzaiwork/today/todos/${(await todoNamed("Offerte sturen")).id}/done`, { done: true })).status).toBe(403);
    expect((await call("POST", `/bonzaiwork/today/todos/${(await todoNamed("Offerte voorbereiden")).id}/share`, {})).status).toBe(403);
    expect(shares).toEqual([]);
    expect((await call("GET", "/bonzaiwork/today")).status).toBe(200);
  });
});

describe("taken over de breinen (plan §2)", () => {
  beforeEach(async () => { await enable(); });

  test("de index leest elke checkbox; mijn taken zijn die met mijn @naam, en alles zonder naam in mijn eigen lijst", async () => {
    const listed = await call("GET", "/bonzaiwork/today/todos");
    expect(listed.status).toBe(200);
    expect(field(listed.body, "items")).toHaveLength(9);
    expect((await todos()).map((todo) => `${todo.brainName}/${todo.path}:${todo.text}:${todo.mine}`).sort()).toEqual([
      "Alfa/_system/regels.md:Regels nalopen:false",
      "Alfa/notities/overleg.md:Notulen delen:true",
      "Alfa/taken.md:Demo voorbereiden:false", "Alfa/taken.md:Offerte sturen:true", "Alfa/taken.md:Planning rondgestuurd:true", "Alfa/taken.md:Website nalopen:false",
      "Mijn agent/10 Projects/Alfa/taken.md:Offerte voorbereiden:true",
      "Mijn agent/taken.md:Belasting regelen:true", "Mijn agent/taken.md:Boek uitlezen:true",
    ]);
    const now = await view();
    expect(now.handles).toEqual(["gebruiker"]);
    expect(now.counts).toEqual({ mine: 5, backlog: 1, inbox: 0 });
    // What "Komt eraan" does not list comes along by itself (fase 7): together they are all of mine.
    const dated = now.upcoming.flatMap((row) => (row.kind === "todo" ? [row.todo.id] : []));
    expect(dated.length + now.unlisted.length).toBe(now.counts.mine);
    expect(now.unlisted.every((todo) => todo.mine && !todo.done && !todo.due && !dated.includes(todo.id))).toBe(true);
    expect(readView(JSON.parse(JSON.stringify(now))).unlisted).toEqual(now.unlisted);
    expect(now.unlisted.map((todo) => todo.text)).toContain("Boek uitlezen");
    // A new to-do without a date is there at once, not only as a number.
    expect((await call("POST", "/bonzaiwork/today/todos", { text: "Idee zonder datum" })).status).toBe(201);
    expect((await view()).unlisted.map((todo) => todo.text)).toContain("Idee zonder datum");
    // The team's clone is only read: its prose is not something to tidy up from here.
    expect(now.cleanup).toEqual([{ brainId: "ws-mijn", brainName: "Mijn agent", brainKind: "personal", lines: 1 }]);
  });

  test("elke taak heeft een laag en een project: de werkmap is eigen met het project, de kloon gedeeld, de wortel van Mijn agent zonder project (T4)", async () => {
    const places = (await todos()).map((todo) => `${todo.layer}:${todo.projectId}:${todo.brainId}:${todo.path}`).sort();
    expect(places).toEqual([
      "own:null:ws-mijn:taken.md", "own:null:ws-mijn:taken.md",
      "own:ws-alfa:ws-mijn:10 Projects/Alfa/taken.md",
      "shared:ws-alfa:ws-alfa:_system/regels.md", "shared:ws-alfa:ws-alfa:notities/overleg.md",
      "shared:ws-alfa:ws-alfa:taken.md", "shared:ws-alfa:ws-alfa:taken.md", "shared:ws-alfa:ws-alfa:taken.md", "shared:ws-alfa:ws-alfa:taken.md",
    ]);
    // The answer of the route reads back to the same.
    expect(field((await call("GET", "/bonzaiwork/today/todos")).body, "items")).toContainEqual(expect.objectContaining({ text: "Offerte voorbereiden", layer: "own", projectId: "ws-alfa" }));
  });

  test("Start hier kiest de taak die te laat is; 'Niet nu' geeft de volgende, hooguit drie keer", async () => {
    let now = await view();
    expect(now.start).toMatchObject({ reason: "overdue", todo: { text: "Offerte sturen" }, skipsLeft: 3, firstStep: null });
    await call("POST", `/bonzaiwork/today/todos/${(await first()).id}/skip`);
    now = await view();
    expect(now.start).toMatchObject({ reason: "today", todo: { text: "Belasting regelen" }, skipsLeft: 2 });
    for (let turn = 0; turn < 4; turn += 1) await call("POST", `/bonzaiwork/today/todos/${(await first()).id}/skip`);
    // Three skipped: the fourth stands, and "Niet nu" is used up.
    expect((await view()).start).toMatchObject({ skipsLeft: 0 });
  });

  test("een eigen taak afvinken verandert alleen die regel in de eigen lijst en legt het vast; het team krijgt niets", async () => {
    const own = await todoNamed("Belasting regelen");
    const done = await call("POST", `/bonzaiwork/today/todos/${own.id}/done`, { done: true });
    expect(field(done.body, "todo")).toMatchObject({ done: true, text: "Belasting regelen", layer: "own" });
    expect(await read("mijn/taken.md")).toBe("# Taken\n\n- [x] Belasting regelen 📅 2026-11-13\n- [ ] Boek uitlezen\n");
    expect(changed).toEqual(["ws-mijn"]);
    expect(shares).toEqual([]);
    expect((await call("POST", "/bonzaiwork/today/todos/bestaatniet/done", {})).status).toBe(404);
  });

  test("toevoegen gaat altijd in de eigen lijst: met een project in de werkmap van dat project, nooit in de kloon", async () => {
    const alfa = await call("POST", "/bonzaiwork/today/todos", { text: "Prijslijst  bijwerken", projectId: "ws-alfa", due: "2026-11-18" });
    expect(alfa.status).toBe(201);
    expect(field(alfa.body, "todo")).toMatchObject({ brainId: "ws-mijn", path: "10 Projects/Alfa/taken.md", layer: "own", projectId: "ws-alfa", owner: null, mine: true, due: "2026-11-18" });
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(`${ALFA_TODOS}- [ ] Prijslijst bijwerken 📅 2026-11-18\n`);
    // The id is the one the next scan gives.
    expect((await todoNamed("Prijslijst bijwerken")).id).toBe(String(field(field(alfa.body, "todo"), "id")));
    // A project without a layer: the file is made in its werkmap.
    const beta = await call("POST", "/bonzaiwork/today/todos", { text: "Contract nalezen", projectId: "ws-beta", owner: "@Collega" });
    expect(field(beta.body, "todo")).toMatchObject({ path: "10 Projects/Beta/taken.md", projectId: "ws-beta", layer: "own", owner: "collega", mine: false });
    expect(await read("mijn/10 Projects/Beta/taken.md")).toBe("# Taken\n\n- [ ] Contract nalezen @collega\n");
    // Without a project, or with the id of the personal brain: the root of Mijn agent.
    expect(field((await call("POST", "/bonzaiwork/today/todos", { text: "Tandarts bellen" })).body, "todo")).toMatchObject({ brainId: "ws-mijn", path: "taken.md", projectId: null, layer: "own", owner: null, mine: true });
    expect(field((await call("POST", "/bonzaiwork/today/todos", { text: "Fiets maken", projectId: "ws-mijn" })).body, "todo")).toMatchObject({ path: "taken.md", projectId: null });
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
    expect(shares).toEqual([]);
    expect(changed).toEqual(["ws-mijn", "ws-mijn", "ws-mijn", "ws-mijn"]);

    // A project without a werkmap in Mijn agent: the sentence says that, not that it is not on this laptop (N5).
    expect((await call("POST", "/bonzaiwork/today/todos", { text: "x", projectId: "ws-onbekend" })).body).toMatchObject({ code: "project_not_found", userMessage: "Dit project heeft geen eigen takenlijst in Mijn agent." });
    expect((await call("POST", "/bonzaiwork/today/todos", { text: "x", projectId: "ws-onbekend" })).status).toBe(404);
    expect((await call("POST", "/bonzaiwork/today/todos", { text: "x", due: "morgen" })).status).toBe(400);
    expect((await call("POST", "/bonzaiwork/today/todos", { text: "  " })).body).toMatchObject({ code: "invalid_todo" });
  });

  test("Komt eraan: deadlines en beloftes met een datum, die van anderen niet", async () => {
    const rows = (await view()).upcoming;
    expect(rows.map((row) => `${row.bucket}:${row.kind === "todo" ? row.todo.text : row.meeting.title}`)).toEqual(["late:Offerte sturen", "today:Belasting regelen", "week:Offerte voorbereiden", "week:Notulen delen"]);
  });

  test("Parkeren zet de gedachte in de inbox van het persoonlijke brein en nergens anders", async () => {
    const parked = await call("POST", "/bonzaiwork/today/park", { text: "  Idee:\nnieuwsbrief  over de klantdag " });
    expect(parked.status).toBe(201);
    expect(await read("mijn/inbox.md")).toContain("- Idee: nieuwsbrief over de klantdag _(geparkeerd 2026-11-13 10:00)_\n");
    expect(changed).toEqual(["ws-mijn"]);
    const now = await view();
    expect(now.counts.inbox).toBe(1);
    expect(now.counts.mine).toBe(5);
    const entries = await tool("inbox_lezen");
    const id = /- (\w+) · Idee/.exec(entries.text)?.[1] ?? "";
    expect((await tool("inbox_afhandelen", { id })).isError).toBe(false);
    expect(await read("mijn/inbox.md")).not.toContain("klantdag");
  });

  test("Start: de taak wordt de focus en de app krijgt de chat in het project, die de eerste stap al doet", async () => {
    const todo = await first();
    await tool("eerste_stap", { id: todo.id, stap: "Open de offerte en vul de drie bedragen in", waarom: "De klant wacht sinds dinsdag" });
    expect((await view()).start).toMatchObject({ firstStep: "Open de offerte en vul de drie bedragen in", why: "De klant wacht sinds dinsdag" });
    const started = await call("POST", "/bonzaiwork/today/focus", { todoId: todo.id });
    expect(field(started.body, "chat")).toMatchObject({ projectId: "ws-alfa", title: "Offerte sturen" });
    // A to-do of the team: the chat runs in the werkmap, where the team's notes are under the link to the layer (fase 7, A65).
    expect(String(field(field(started.body, "chat"), "prompt"))).toContain(`(uit ${SHARED_FOLDER}/taken.md in Alfa`);
    expect(String(field(field(started.body, "chat"), "prompt"))).toContain("Open de offerte en vul de drie bedragen in");
    await call("POST", "/bonzaiwork/today/focus", { todoId: todo.id, chatId: "ses_9" });
    expect((await view()).focus).toMatchObject({ title: "Offerte sturen", brainId: "ws-alfa", chatId: "ses_9", startedAt: NOW });
    await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    expect((await view()).focus).toBeNull();
    // An own to-do of a project: its chat is in the project, not in Mijn agent.
    const own = await todoNamed("Offerte voorbereiden");
    const ownChat = field((await call("POST", "/bonzaiwork/today/focus", { todoId: own.id })).body, "chat");
    expect(ownChat).toMatchObject({ projectId: "ws-alfa" });
    // The chat runs in the werkmap: the path is named from there (K1).
    expect(String(field(ownChat, "prompt"))).toContain("(uit taken.md in Mijn agent");
  });

  test("vandaag afgerond telt wat je afvinkt, met de laag; een vinkje terugzetten haalt het weer weg", async () => {
    const todo = await first();
    await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    expect((await view()).done).toMatchObject([{ todoId: todo.id, text: "Offerte sturen", brainName: "Alfa", at: NOW, layer: "shared" }]);
    await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: false });
    expect((await view()).done).toEqual([]);
    // Yesterday's ticks do not count today.
    await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    clock = NOW + 24 * 3_600_000;
    expect((await view()).done).toEqual([]);
  });

  test("dag afsluiten: vanaf een uur voor het einde, één keer per dag; morgen begint met de taak die je koos", async () => {
    expect((await view()).close).toBeNull();
    clock = new Date(2026, 10, 13, 17, 5).getTime();
    const closing = (await view()).close;
    expect(closing?.open.map((todo) => todo.text)).toEqual(["Offerte sturen", "Belasting regelen"]);
    expect(closing?.candidates.map((todo) => todo.text).slice(0, 2)).toEqual(["Offerte sturen", "Belasting regelen"]);
    const book = (await todoNamed("Boek uitlezen")).id;
    await call("POST", "/bonzaiwork/today/focus", { todoId: book });
    expect((await call("POST", "/bonzaiwork/today/close", { todoId: book })).status).toBe(200);
    let now = await view();
    expect(now.close).toBeNull();
    expect(now.focus).toBeNull();
    // Still today: the choice counts from tomorrow.
    expect(now.start?.todo.text).toBe("Offerte sturen");
    clock = new Date(2026, 10, 14, 9, 0).getTime();
    now = await view();
    expect(now.start).toMatchObject({ reason: "chosen", todo: { text: "Boek uitlezen" } });
    await call("POST", `/bonzaiwork/today/todos/${book}/skip`);
    expect((await view()).start?.todo.text).toBe("Offerte sturen");
    expect((await call("POST", "/bonzaiwork/today/close", { todoId: "bestaatniet" })).status).toBe(404);
  });

  test("opruimen: de app krijgt een chat in dat brein; de agent stelt eerst voor en schrijft pas na ja", async () => {
    const chat = (await call("POST", "/bonzaiwork/today/cleanup", { brainId: "ws-mijn" })).body;
    expect(chat).toMatchObject({ projectId: "ws-mijn", title: "Taken opruimen" });
    const prompt = String(field(chat, "prompt"));
    expect(prompt).toContain("Verander nog niets en vraag of het zo goed is");
    expect(prompt).toContain("@gebruiker");
  });
});

describe("een taak van het team afvinken (fase 6, T2, A1, A2)", () => {
  beforeEach(async () => { await enable(); });

  test("roept share één keer aan, met todo_done en het pad; alleen dat ene vakje verandert, en het eigen brein krijgt niets", async () => {
    const todo = await todoNamed("Offerte sturen");
    const done = await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    expect(done.status).toBe(200);
    expect(field(done.body, "todo")).toMatchObject({ id: todo.id, done: true, layer: "shared", projectId: "ws-alfa" });
    expect(shares.map((entry) => `${entry.projectId}:${entry.action.kind}:${entry.action.path}`)).toEqual(["ws-alfa:todo_done:taken.md"]);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS.replace("- [ ] Offerte sturen", "- [x] Offerte sturen"));
    expect(changed).toEqual([]);
    // Opening it again goes the same way.
    await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: false });
    expect(shares.map((entry) => entry.action.kind)).toEqual(["todo_done", "todo_open"]);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
  });

  test("apply vinkt precies die regel af, ook als er regels boven kwamen, en houdt de rest en de regeleinden gelijk", async () => {
    const todo = await todoNamed("Website nalopen");
    teamAnswer = () => ({ ok: true, commit: "c0ffee" });
    await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    const apply = shares[0]?.action.apply;
    if (!apply) throw new Error("share was not called");
    expect(apply(TEAM_TODOS)).toBe(TEAM_TODOS.replace("- [ ] Website nalopen", "- [x] Website nalopen"));
    // A colleague put lines above it, with Windows line endings: the line is found by its id, nothing else moves.
    const later = TEAM_TODOS.replace("# Taken\n\n", "# Taken\n\n- [ ] Nieuwe taak @collega\n- [ ] Nog een\n").replaceAll("\n", "\r\n");
    const ticked = apply(later);
    expect(ticked).toBe(later.replace("- [ ] Website nalopen", "- [x] Website nalopen"));
    expect(typeof ticked === "string" ? ticked.split("\r\n") : []).toHaveLength(later.split("\r\n").length);
    // Gone, already ticked, or no file: nothing to do.
    expect(apply(TEAM_TODOS.replace("- [ ] Website nalopen\n", ""))).toEqual({ skip: "changed" });
    expect(apply(TEAM_TODOS.replace("- [ ] Website nalopen", "- [x] Website nalopen"))).toEqual({ skip: "changed" });
    expect(apply(null)).toEqual({ skip: "changed" });
    expect(apply("")).toEqual({ skip: "changed" });
  });

  test("is de regel intussen weg of al afgevinkt, dan 409 todo_changed en blijft alles zoals het was", async () => {
    const todo = await todoNamed("Offerte sturen");
    // A colleague ticked it after the list was read.
    await write("alfa/taken.md", TEAM_TODOS.replace("- [ ] Offerte sturen", "- [x] Offerte sturen"));
    const answer = await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    expect(answer.status).toBe(409);
    expect(answer.body).toMatchObject({ code: "todo_changed" });
    expect(typeof field(answer.body, "userMessage")).toBe("string");
    expect(shares).toHaveLength(1);
    expect((await view()).done).toEqual([]);
  });

  test("elke uitkomst van het delen heeft haar eigen foutcode, en dan telt er niets als afgerond", async () => {
    const todo = await todoNamed("Offerte sturen");
    const cases: Array<[TeamActionResult, number, string]> = [
      [refusedBy("changed"), 409, "todo_changed"],
      [refusedBy("offline"), 503, "offline"],
      [refusedBy("author_missing"), 409, "author_missing"],
      [refusedBy("no_layer"), 409, "no_layer"],
      [refusedBy("read_only"), 403, "read_only"],
      [refusedBy("no_access"), 403, "no_access"],
      [refusedBy("refused", "secret"), 409, "refused_secret"],
      [refusedBy("refused", "hidden_characters"), 409, "refused_hidden_characters"],
      [refusedBy("refused", "too_large"), 409, "refused_too_large"],
      [refusedBy("refused", "unsafe_path"), 409, "refused_path"],
      [refusedBy("refused", "other"), 409, "refused"],
      [refusedBy("refused"), 409, "refused"],
      [refusedBy("failed"), 502, "share_failed"],
    ];
    for (const [result, status, code] of cases) {
      teamAnswer = () => result;
      const answer = await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
      expect([answer.status, field(answer.body, "code")]).toEqual([status, code]);
      expect(Object.keys(record(answer.body)).sort()).toEqual(["code", "message", "userMessage"]);
    }
    expect((await view()).done).toEqual([]);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
  });

  test("wijkt de stand van het team af van de kloon op schijf, dan landt het vinkje op de regel die de gebruiker zag, of nergens (M4)", async () => {
    await write("alfa/taken.md", "# Taken\n\n- [ ] Factuur betalen @gebruiker 📅 2026-12-20\n");
    const shown = await todoNamed("Factuur betalen");
    const head = "# Taken\n\n- [ ] Factuur betalen @collega 📅 2026-12-01\n- [ ] Factuur betalen @gebruiker 📅 2026-12-20\n";
    const sent: { text: string | TeamActionSkip | null } = { text: null };
    teamAnswer = (action) => { sent.text = action.apply(head); return typeof sent.text !== "string" ? refusedBy("changed") : { ok: true, commit: "c0ffee" }; };
    expect((await call("POST", `/bonzaiwork/today/todos/${shown.id}/done`, { done: true })).status).toBe(200);
    expect(sent.text).toBe("# Taken\n\n- [ ] Factuur betalen @collega 📅 2026-12-01\n- [x] Factuur betalen @gebruiker 📅 2026-12-20\n");
    // The team has only the colleague's line with this text: the to-do changed, nothing is ticked.
    const other = "# Taken\n\n- [ ] Factuur betalen @collega 📅 2026-12-01\n";
    teamAnswer = (action) => (typeof action.apply(other) !== "string" ? refusedBy("changed") : { ok: true, commit: "c0ffee" });
    expect(field((await call("POST", `/bonzaiwork/today/todos/${shown.id}/done`, { done: true })).body, "code")).toBe("todo_changed");
  });

  test("een vakje in een pad dat de padregel weigert staat in de lijst, maar afvinken geeft 409 refused_path (A1)", async () => {
    const todo = await todoNamed("Regels nalopen");
    expect(todo).toMatchObject({ layer: "shared", path: "_system/regels.md" });
    const answer = await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
    expect([answer.status, field(answer.body, "code")]).toEqual([409, "refused_path"]);
    expect(shares.map((entry) => entry.action.path)).toEqual(["_system/regels.md"]);
    expect(await read("alfa/_system/regels.md")).toBe("- [ ] Regels nalopen @collega\n");
  });
});

describe("een eigen taak delen met het team (fase 6, T5, A6)", () => {
  beforeEach(async () => { await enable(); });

  /** The preview of an own to-do, as the app asks it. */
  const preview = async (id: string) => {
    const answer = await call("GET", `/bonzaiwork/today/todos/${id}/share`);
    return { status: answer.status, code: field(answer.body, "code"), line: String(field(answer.body, "line")), version: String(field(answer.body, "version")) };
  };
  /** Preview, then share with that version. */
  const shareNamed = async (text: string) => {
    const own = await todoNamed(text);
    const shown = await preview(own.id);
    return { own, shown, answer: await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version }) };
  };

  test("de voorvertoning geeft de hele regel zoals hij bij het team komt; delen met die versie zet precies die regel daar en haalt hem uit de eigen lijst", async () => {
    expect(Object.keys(record((await call("GET", `/bonzaiwork/today/todos/${(await todoNamed("Offerte voorbereiden")).id}/share`)).body)).sort()).toEqual(["line", "version"]);
    const { own, shown, answer } = await shareNamed("Offerte voorbereiden");
    expect(shown).toMatchObject({ status: 200, line: "- [ ] Offerte voorbereiden @gebruiker 📅 2026-11-16" });
    expect(shown.version).toMatch(/^[0-9a-f]{64}$/);
    expect(answer.status).toBe(200);
    expect(shares.map((entry) => `${entry.projectId}:${entry.action.kind}:${entry.action.path}`)).toEqual(["ws-alfa:todo_shared:taken.md"]);
    expect(await read("alfa/taken.md")).toBe(`${TEAM_TODOS}${shown.line}\n`);
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe("# Taken\n\n");
    expect(changed).toEqual(["ws-mijn"]);
    // The answer is the to-do as it stands at the team, with a new id; the next scan finds it there.
    const shared = await todoNamed("Offerte voorbereiden");
    expect(field(answer.body, "todo")).toEqual(shared);
    expect(shared).toMatchObject({ brainId: "ws-alfa", layer: "shared", projectId: "ws-alfa", path: "taken.md", owner: "gebruiker", mine: true, due: "2026-11-16" });
    expect(shared.id).not.toBe(own.id);
  });

  test("zonder versie gaat er niets (400 invalid_body), en het verzoek brengt geen tekst mee", async () => {
    await write("mijn/10 Projects/Alfa/taken.md", "# Taken\n\n- [ ] Contract nalezen @collega\n- [ ] Offerte voorbereiden 📅 2026-11-16\n");
    const own = await todoNamed("Contract nalezen");
    expect((await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, {})).body).toMatchObject({ code: "invalid_body" });
    expect(shares).toEqual([]);
    const shown = await preview(own.id);
    await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version, text: "iets anders", line: "- [ ] iets anders", path: "_system/regels.md" });
    expect(shares.map((entry) => entry.action.path)).toEqual(["taken.md"]);
    expect(await read("alfa/taken.md")).toBe(`${TEAM_TODOS}- [ ] Contract nalezen @collega\n`);
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(ALFA_TODOS);
  });

  test("verandert de regel na de voorvertoning (eigenaar, datum of vinkje), dan 409 todo_changed en gaat er niets", async () => {
    const own = await todoNamed("Offerte voorbereiden");
    const shown = await preview(own.id);
    for (const changedLine of ["- [ ] Offerte voorbereiden @collega 📅 2026-11-16", "- [ ] Offerte voorbereiden 📅 2026-12-01", "- [ ] Offerte voorbereiden ⏳ 2026-11-16"]) {
      await write("mijn/10 Projects/Alfa/taken.md", `# Taken\n\n${changedLine}\n`);
      const answer = await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version });
      expect([answer.status, field(answer.body, "code")]).toEqual([409, "todo_changed"]);
    }
    await write("mijn/10 Projects/Alfa/taken.md", "# Taken\n\n- [x] Offerte voorbereiden 📅 2026-11-16\n");
    expect((await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version })).body).toMatchObject({ code: "not_open" });
    expect(shares).toEqual([]);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
  });

  test("alleen precies dezelfde regel komt niet opnieuw; dezelfde tekst met een andere eigenaar of stand is een andere regel", async () => {
    const own = await todoNamed("Offerte voorbereiden");
    const shown = await preview(own.id);
    teamAnswer = () => refusedBy("failed");
    await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version });
    const apply = shares[0]?.action.apply;
    if (!apply) throw new Error("share was not called");
    const there = `${TEAM_TODOS}${shown.line}\n`;
    expect(apply(there)).toBe(there);
    for (const other of ["- [ ] Offerte voorbereiden @collega 📅 2026-11-16", "- [x] Offerte voorbereiden @gebruiker 📅 2026-11-16", "- [ ] offerte VOORBEREIDEN @gebruiker 📅 2026-11-16"]) {
      expect(apply(`${TEAM_TODOS}${other}\n`)).toBe(`${TEAM_TODOS}${other}\n${shown.line}\n`);
    }
    expect(apply(null)).toBe(`# Taken\n\n${shown.line}\n`);
  });

  test("eindigt de lijst van het team in een open codeblok, dan weigert de voorvertoning al (G94), en ook delen als het daarna zo werd (409 refused_content); de eigen lijst blijft gelijk", async () => {
    const own = await todoNamed("Offerte voorbereiden");
    const shown = await preview(own.id);
    expect(shown.status).toBe(200);
    await write("alfa/taken.md", "# Taken\n\n```\n");
    expect(await preview(own.id)).toMatchObject({ status: 409, code: "refused_content" });
    const answer = await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version });
    expect([answer.status, field(answer.body, "code")]).toEqual([409, "refused_content"]);
    expect(await read("alfa/taken.md")).toBe("# Taken\n\n```\n");
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(ALFA_TODOS);
    expect(changed).toEqual([]);
  });

  test("weigert de controle (een geheim), dan blijft de eigen lijst gelijk en is het antwoord 409 refused_secret", async () => {
    teamAnswer = () => refusedBy("refused", "secret");
    const { own, shown, answer } = await shareNamed("Offerte voorbereiden");
    expect([answer.status, field(answer.body, "code")]).toEqual([409, "refused_secret"]);
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(ALFA_TODOS);
    expect(changed).toEqual([]);
    teamAnswer = () => refusedBy("refused", "content");
    expect((await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version })).body).toMatchObject({ code: "refused_content" });
    teamAnswer = () => refusedBy("offline");
    expect((await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: shown.version })).status).toBe(503);
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(ALFA_TODOS);
  });

  test("is de eigen regel na het delen al veranderd, dan is het antwoord toch 200 en blijft de eigen regel staan", async () => {
    teamAnswer = (action) => {
      writeFileSync(join(root, "mijn/10 Projects/Alfa/taken.md"), "# Taken\n\n- [ ] Offerte voorbereiden @collega 📅 2026-11-16\n");
      return action.apply(TEAM_TODOS) === null ? refusedBy("changed") : { ok: true, commit: "c0ffee" };
    };
    const { answer } = await shareNamed("Offerte voorbereiden");
    expect(answer.status).toBe(200);
    expect(field(answer.body, "todo")).toMatchObject({ layer: "shared", projectId: "ws-alfa", text: "Offerte voorbereiden" });
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe("# Taken\n\n- [ ] Offerte voorbereiden @collega 📅 2026-11-16\n");
    expect(changed).toEqual([]);
  });

  test("wat zo niet gedeeld wordt: elke weigering met haar code, bij de voorvertoning en bij het delen, zonder share", async () => {
    await write("mijn/10 Projects/Beta/taken.md", "- [ ] Plan schrijven\n");
    // A to-do the AI wrote in a note of the werkmap, not in its list.
    await write("mijn/10 Projects/Alfa/notities/overleg.md", "# Overleg\n\n- [ ] Notitie-taak\n");
    await write("mijn/10 Projects/Alfa/taken.md", `# Taken\n\n- [ ] Afgerond werk\n- [ ] Lang ${"x".repeat(500)}\n- [ ] Plaatje ![](https://voorbeeld.invalid/p.png)\n- [ ] Ingesloten ![[notitie]]\n- [ ] Html <img src=x>\n`);
    await write("mijn/10 Projects/Alfa/taken.md", (await read("mijn/10 Projects/Alfa/taken.md")).replace("- [ ] Afgerond", "- [x] Afgerond"));
    const cases: Array<[string, number, string]> = [
      ["Offerte sturen", 409, "not_own"], ["Boek uitlezen", 409, "no_project"], ["Plan schrijven", 409, "no_layer"], ["Afgerond werk", 409, "not_open"],
      ["Notitie-taak", 409, "not_in_list"], [`Lang ${"x".repeat(500)}`, 409, "refused_too_long"],
      ["Plaatje ![](https://voorbeeld.invalid/p.png)", 409, "refused_content"], ["Ingesloten ![[notitie]]", 409, "refused_content"], ["Html <img src=x>", 409, "refused_content"],
    ];
    for (const [text, status, code] of cases) {
      const id = (await todoNamed(text)).id;
      const shown = await preview(id);
      expect([text, shown.status, shown.code]).toEqual([text, status, code]);
      const answer = await call("POST", `/bonzaiwork/today/todos/${id}/share`, { version: "0".repeat(64) });
      expect([text, answer.status, field(answer.body, "code")]).toEqual([text, status, code]);
    }
    expect((await preview("bestaatniet")).code).toBe("todo_not_found");
    expect((await call("POST", "/bonzaiwork/today/todos/bestaatniet/share", { version: "x" })).status).toBe(404);
    expect(shares).toEqual([]);
  });

  test("een regel die opgebouwd iets anders zegt (twee namen of twee datums), weigeren de voorvertoning en het delen met refused_content, zonder share", async () => {
    const list = "# Taken\n\n- [ ] @collega vraag @gebruiker om review\n- [ ] Termijn 📅 2026-12-01 verschoven naar 📅 2026-12-20\n- [ ] Bellen 📅 2026-12-20 en mailen\n";
    await write("mijn/10 Projects/Alfa/taken.md", list);
    for (const text of ["vraag @gebruiker om review", "Termijn verschoven naar 📅 2026-12-20"]) {
      const id = (await todoNamed(text)).id;
      expect([text, (await preview(id)).code]).toEqual([text, "refused_content"]);
      const answer = await call("POST", `/bonzaiwork/today/todos/${id}/share`, { version: "0".repeat(64) });
      expect([text, answer.status, field(answer.body, "code")]).toEqual([text, 409, "refused_content"]);
    }
    expect(shares).toEqual([]);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(list);
    // Only the place of the date changes: the team reads the same text, owner and date.
    const { shown, answer } = await shareNamed("Bellen en mailen");
    expect(shown.line).toBe("- [ ] Bellen en mailen @gebruiker 📅 2026-12-20");
    expect(answer.status).toBe(200);
  });

  test("delen laat de laatste regel van het team zoals hij was: witruimte aan het eind en het regeleinde \\r\\n blijven", async () => {
    const team = "# Taken\r\n\r\n- [ ] Laatste van het team @collega  \r\n\r\n";
    await write("alfa/taken.md", team);
    const { shown, answer } = await shareNamed("Offerte voorbereiden");
    expect(answer.status).toBe(200);
    expect(await read("alfa/taken.md")).toBe(`# Taken\r\n\r\n- [ ] Laatste van het team @collega  \r\n${shown.line}\r\n`);
  });

  test("de eigenaar komt alleen uit de teamlijst van dit project; staat de gebruiker daar niet in, dan geen eigenaar", async () => {
    await write("alfa/team.md", "- @collega: Een collega <collega@example.invalid>\n");
    expect((await preview((await todoNamed("Offerte voorbereiden")).id)).line).toBe("- [ ] Offerte voorbereiden 📅 2026-11-16");
  });
});

describe("de AI deelt niets zonder kaart (fase 6, T8)", () => {
  beforeEach(async () => { await enable(); });

  test("taak_afvinken op een taak van het team weigert met de zin, zonder share aan te roepen; een eigen taak gaat", async () => {
    const team = await tool("taak_afvinken", { id: (await todoNamed("Offerte sturen")).id });
    expect(team).toEqual({ text: TEAM_TODO_REFUSAL, isError: true });
    expect(shares).toEqual([]);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
    expect((await view()).done).toEqual([]);
    expect((await tool("taak_afvinken", { id: (await todoNamed("Offerte voorbereiden")).id })).text).toBe("Afgevinkt: Offerte voorbereiden");
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toContain("- [x] Offerte voorbereiden");
  });

  test("taak_toevoegen in een sessie van een project komt in de eigen lijst van dat project", async () => {
    const added = await tool("taak_toevoegen", { tekst: "Cijfers nakijken" }, "ses_alfa");
    expect(added.isError).toBe(false);
    expect(added.text).toMatch(/^Taak [0-9a-f]{12} staat in de eigen lijst van Alfa \(10 Projects\/Alfa\/taken\.md\)\. Alleen de gebruiker ziet hem; delen met het team doet de gebruiker in de app\.$/);
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(`${ALFA_TODOS}- [ ] Cijfers nakijken\n`);
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
    expect(shares).toEqual([]);
  });

  test("zonder sessie in een project komt de taak in het persoonlijke brein; met project in dat project", async () => {
    expect((await tool("taak_toevoegen", { tekst: "Tandarts bellen" })).text).toContain("staat in de eigen lijst van Mijn agent (taken.md)");
    expect((await tool("taak_toevoegen", { tekst: "Fiets maken" }, "ses_mijn")).text).toContain("van Mijn agent (taken.md)");
    expect(await read("mijn/taken.md")).toContain("- [ ] Tandarts bellen\n- [ ] Fiets maken\n");
    expect((await tool("taak_toevoegen", { tekst: "Plan schrijven", project: "beta" }, "ses_alfa")).text).toContain("van Beta (10 Projects/Beta/taken.md)");
    expect((await tool("taak_toevoegen", { tekst: "x", project: "Gamma" })).isError).toBe(true);
    expect(shares).toEqual([]);
  });

  test("taken_lijst zegt per taak of hij eigen is of van het team; de beschrijvingen zeggen waar een taak komt", async () => {
    const list = (await tool("taken_lijst", { alles: true })).text;
    expect(list).toMatch(/Offerte sturen .*· team$/m);
    expect(list).toMatch(/Offerte voorbereiden .*· eigen$/m);
    expect(list).toMatch(/Website nalopen .*· team$/m);
    const described = (name: string) => TODAY_TOOLS.find((entry) => entry.name === name)?.description ?? "";
    expect(described("taak_toevoegen")).toContain("Je zet nooit zelf een taak in de gedeelde lijst van het team");
    expect(described("taak_afvinken")).toContain("Een taak van het team vink je niet af");
  });
});


describe("de agent en de buitenwereld (plan §3, T7)", () => {
  beforeEach(async () => { await enable({ calendar: true, mail: true, ms365Command: "x" }); });

  test("een koppeling die uit staat weigert, met een zin voor de gebruiker", async () => {
    await enable({ mail: false });
    const refused = await tool("mail_ongelezen");
    expect(refused.isError).toBe(true);
    expect(refused.text).toContain("staat uit");
    expect((await view()).connectors.mail.state).toBe("off");
  });

  test("de agent leest taken, agenda en mail via zijn eigen, kleine set tools", async () => {
    const todos = await tool("taken_lijst", { alles: true });
    expect(todos.text).toContain("Open taken van de gebruiker (5)");
    expect(todos.text.indexOf("Offerte sturen")).toBeLessThan(todos.text.indexOf("Belasting regelen"));
    expect(todos.text).toContain("Van het team, zonder eigenaar (1)");
    expect((await tool("agenda_lezen")).text).toContain("evt-soon · 2026-11-13 10:20–11:20 · Klantoverleg · Zaal 2 · van Robin");
    expect((await tool("mail_ongelezen")).text).toContain("id: mail-1\nvan: Robin <robin@example.invalid>");
    // The next round only gets what is new; asking again shows it once more.
    expect((await tool("mail_ongelezen")).text).toBe("Geen nieuwe ongelezen mail sinds de vorige ronde.");
    expect((await tool("mail_ongelezen", { opnieuw: true })).text).toContain("id: mail-1");
    const ms365 = await lines(join(root, "ms365.log"));
    expect(ms365.map((entry) => entry.name)).toEqual(["get-calendar-view", "read-mail-text", "read-mail-text", "read-mail-text"]);
    expect(ms365[1]?.args).toMatchObject({ folderId: "inbox", filter: "isRead eq false" });
  });

  test("een gemeld bericht wordt één kaart; versturen gebeurt pas op de klik, door de server, met de bewerkte tekst", async () => {
    const report = { id: "mail-1", titel: "Offerte akkoord?", van: "Robin", waarom: "Robin wacht op je akkoord", concept: "Hoi Robin, akkoord." };
    // A mail card needs a sender the person can read.
    expect((await tool("bericht_melden", { id: "m", titel: "Zonder afzender", waarom: "Y" })).isError).toBe(true);
    expect((await tool("bericht_melden", report)).text).toBe("De kaart staat bij de gebruiker.");
    expect((await tool("bericht_melden", { ...report, waarom: "Robin wacht nog steeds" })).text).toBe("De kaart is bijgewerkt.");
    const cards = (await view()).items.filter((item) => item.kind === "message");
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ key: "mail:mail-1", why: "Robin wacht nog steeds", draft: "Hoi Robin, akkoord.", reply: { via: "mail", messageId: "mail-1" } });
    // Nothing was sent by reporting.
    expect((await lines(join(root, "ms365.log"))).some((entry) => entry.name === "reply-mail-message")).toBe(false);

    const sent = await call("POST", "/bonzaiwork/today/items/send", { key: "mail:mail-1", text: "Hoi Robin, akkoord. Groet, Sam" });
    expect(sent.status).toBe(200);
    expect((await lines(join(root, "ms365.log"))).at(-1)).toMatchObject({ name: "reply-mail-message", args: { "message-id": "mail-1", body: { comment: "Hoi Robin, akkoord. Groet, Sam" } } });
    expect((await view()).items.filter((item) => item.kind === "message")).toEqual([]);
    // What left the laptop stays on record for the day.
    expect((await view()).sent).toEqual([{ key: "mail:mail-1", via: "mail", title: "Offerte akkoord?", to: "Robin", at: NOW }]);
    // The same message found again in a later round stays away.
    expect((await tool("bericht_melden", report)).text).toContain("al afgehandeld");
    expect((await view()).items.filter((item) => item.kind === "message")).toEqual([]);
  });

  test("zonder bewerkte tekst gaat het concept; een fout bij versturen laat de kaart staan en zet mail op fout", async () => {
    await tool("bericht_melden", { id: "mail-1", titel: "Offerte akkoord?", van: "Robin", waarom: "Robin wacht op je akkoord", concept: "Hoi Robin, akkoord." });
    await tool("bericht_melden", { id: "mail-x", titel: "X", van: "Robin", waarom: "Y", concept: "Z" });
    expect((await call("POST", "/bonzaiwork/today/items/send", { key: "mail:mail-1" })).status).toBe(200);
    expect((await lines(join(root, "ms365.log"))).at(-1)).toMatchObject({ name: "reply-mail-message", args: { "message-id": "mail-1", body: { comment: "Hoi Robin, akkoord." } } });
    const failed = await call("POST", "/bonzaiwork/today/items/send", { key: "mail:mail-x" });
    expect(failed.status).toBe(502);
    expect(String(field(failed.body, "userMessage"))).toContain("Message not found");
    const now = await view();
    expect(now.items.map((item) => item.key)).toContain("mail:mail-x");
    expect(now.sent.map((entry) => entry.key)).toEqual(["mail:mail-1"]);
    expect(now.connectors.mail.state).toBe("error");
  });

  test("Later verbergt een kaart tot morgen; Niet voor mij haalt haar weg", async () => {
    await tool("bericht_melden", { id: "a", titel: "A", van: "X", waarom: "Y" });
    await tool("bericht_melden", { id: "b", titel: "B", van: "X", waarom: "Y" });
    await call("POST", "/bonzaiwork/today/items/later", { key: "mail:a" });
    await call("POST", "/bonzaiwork/today/items/dismiss", { key: "mail:b" });
    expect((await view()).items.filter((item) => item.kind === "message")).toEqual([]);
    const state: unknown = JSON.parse(await read("state/today.json"));
    expect(new Date(Number(field(field(state, "later"), "mail:a"))).getDate()).toBe(14);
    expect(field(state, "items")).toMatchObject([{ key: "mail:a" }]);
  });

  test("een afspraak die binnen een halfuur begint is een kaart, met de voorbereiding als die er is", async () => {
    await hooks.service.refreshMeetings(true);
    let now = await view();
    expect(now.items.filter((item) => item.kind === "meeting")).toMatchObject([{ key: "meeting:evt-soon", prep: null, meeting: { title: "Klantoverleg" } }]);
    expect(now.upcoming.filter((row) => row.kind === "meeting").map((row) => row.kind === "meeting" && `${row.bucket}:${row.meeting.title}`)).toEqual(["today:Klantoverleg", "week:Teamoverleg"]);
    expect((await tool("voorbereiding_melden", { afspraak_id: "evt-tomorrow", voorbereiding: "- Doel: planning Q1" })).isError).toBe(false);
    await tool("voorbereiding_melden", { afspraak_id: "evt-soon", voorbereiding: "- Doel: akkoord op de offerte" });
    now = await view();
    // Tomorrow's preparation waits for its own half hour.
    expect(now.items.filter((item) => item.kind === "meeting")).toMatchObject([{ key: "meeting:evt-soon", prep: "- Doel: akkoord op de offerte" }]);
    expect((await tool("voorbereiding_melden", { afspraak_id: "bestaat-niet", voorbereiding: "x" })).isError).toBe(true);
  });

  test("een gevonden belofte is een voorstel; pas na Toevoegen staat ze als taak in de eigen lijst, met een project in die van het project", async () => {
    await tool("belofte_voorstellen", { tekst: "Prijslijst sturen", wie: "ik", persoon: "Een collega", datum: "2026-11-16", bron: "mail", bron_id: "mail-1", brein: "Alfa" });
    await tool("belofte_voorstellen", { tekst: "de cijfers van Q3", wie: "ander", persoon: "Een collega", datum: "2026-11-17", bron: "notities", bron_id: "overleg.md" });
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toBe(ALFA_TODOS);
    const cards = (await view()).items.filter((item) => item.kind === "commitment");
    expect(cards).toMatchObject([{ who: "mine", brainId: "ws-alfa", due: "2026-11-16" }, { who: "theirs", brainId: null }]);
    for (const card of cards) await call("POST", "/bonzaiwork/today/items/accept", { key: card.key });
    expect(await read("mijn/10 Projects/Alfa/taken.md")).toContain("- [ ] Prijslijst sturen 📅 2026-11-16\n");
    expect(await read("mijn/taken.md")).toContain("- [ ] Een collega: de cijfers van Q3 ⏳ 2026-11-17\n");
    expect(await read("alfa/taken.md")).toBe(TEAM_TODOS);
    expect((await view()).items.filter((item) => item.kind === "commitment")).toEqual([]);
  });

  test("het dagplan is een voorstel tot de gebruiker het goedkeurt; de top stuurt Start hier pas na te laat en vandaag", async () => {
    const book = (await todos()).find((todo) => todo.text === "Boek uitlezen")?.id ?? "";
    await tool("dagplan_voorstellen", { top: [book, "onbekend"], blokken: [{ van: "11:30", tot: "12:00", wat: "Boek", taak: book }, { van: "x", tot: "y", wat: "kapot" }] });
    expect((await view()).plan).toEqual({ date: "2026-11-13", approved: false, top: [book], blocks: [{ start: "11:30", end: "12:00", label: "Boek", todoId: book }] });
    await call("POST", "/bonzaiwork/today/plan", { decision: "approve" });
    expect((await view()).plan?.approved).toBe(true);
    await call("POST", "/bonzaiwork/today/plan", { decision: "drop" });
    expect((await view()).plan).toBeNull();
  });

  test("de app leest het antwoord van de route terug tot precies dezelfde vorm", async () => {
    await hooks.service.refreshMeetings(true);
    await tool("bericht_melden", { id: "mail-1", titel: "Offerte akkoord?", van: "Robin", waarom: "Vraagt iets", concept: "Ja." });
    await tool("belofte_voorstellen", { tekst: "Prijslijst sturen", wie: "ik", datum: "2026-11-16", bron: "mail", bron_id: "mail-1" });
    await tool("voorbereiding_melden", { afspraak_id: "evt-soon", voorbereiding: "- Doel" });
    await tool("eerste_stap", { id: (await first()).id, stap: "Open de offerte", waarom: "Te laat" });
    await tool("dagplan_voorstellen", { top: [(await first()).id], blokken: [{ van: "11:00", tot: "12:00", wat: "Offerte" }] });
    await call("POST", "/bonzaiwork/today/focus", { todoId: (await first()).id, chatId: "ses_1" });
    await call("POST", "/bonzaiwork/today/items/send", { key: "mail:mail-1" });
    await tool("bericht_melden", { id: "mail-2", titel: "Planning", van: "Mila Bakker", waarom: "Wacht", link: "https://mail.example.invalid/x" });
    await call("POST", `/bonzaiwork/today/todos/${(await todos()).find((todo) => todo.text === "Boek uitlezen")?.id}/done`, { done: true });
    clock = new Date(2026, 10, 13, 17, 30).getTime();
    await hooks.service.refreshMeetings(true);
    const answer = (await call("GET", "/bonzaiwork/today")).body;
    const now = await view();
    expect(now.items.map((item) => item.kind).sort()).toEqual(["commitment", "message"]);
    expect([now.done.length, now.sent.length, now.close?.candidates.length]).toEqual([1, 1, 3]);
    expect(readView(JSON.parse(JSON.stringify(answer)))).toEqual(now);
  });

  test("de koppelingen testen zegt per koppeling of het werkt", async () => {
    const checked = field((await call("POST", "/bonzaiwork/today/connectors/check")).body, "connectors");
    expect(checked).toMatchObject({ calendar: { state: "ok", detail: "2 afspraken in de komende 24 uur" }, mail: { state: "ok" } });
  });

  test("lezen vraagt eerst in een gewone chat; alleen de eigen rondes van de agent krijgen vanzelf antwoord", async () => {
    expect(hooks.enginePermissions().map((rule) => `${rule.action}:${rule.effect}`)).toContain("vandaag_mail_ongelezen:ask");
    expect(hooks.enginePermissions().some((rule) => rule.action === "vandaag_taken_lijst")).toBe(false);
    pendingQuestions = [{ id: "q1", action: "vandaag_mail_ongelezen" }, { id: "q2", action: "bash" }];
    await hooks.answerOwnReads();
    expect(engineCalls.filter((entry) => entry.path.includes("/reply"))).toEqual([]);

    expect((await call("POST", "/bonzaiwork/today/rounds/run", { system: "agent.tussendoor" })).status).toBe(200);
    const session = engineCalls.find((entry) => entry.path === "/api/session");
    expect(session?.body).toMatchObject({ title: "Agent: tussendoor", model: { providerID: "litellm", id: "gpt-6-luna" } });
    await hooks.answerOwnReads();
    const replies = engineCalls.filter((entry) => entry.path.includes("/reply"));
    expect(replies).toHaveLength(1);
    expect(replies[0]?.path).toContain("/permission/q1/reply");
    expect((await call("POST", "/bonzaiwork/today/rounds/run", { system: "anders" })).status).toBe(404);
  });
});
