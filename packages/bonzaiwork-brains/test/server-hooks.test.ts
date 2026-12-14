import { afterEach, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { callBrainTool } from "../src/mcp.ts";
import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks, type SessionActivity } from "../src/server-hooks.ts";
import { createWorld, type World } from "./world.ts";

let world: World;
let hooks: BrainsServerHooks;
afterEach(async () => {
  hooks?.stop();
  await world?.dispose();
});

type FakeHost = BrainsHost & {
  emit(activity: SessionActivity): void; reloads: number; workspaceList: Array<{ id: string; path: string }>; followed: string[];
  /** What the engine says runs, per workspace (the chat's home folder decides, downstream-hooks.ts). */
  running: Record<string, string[]>;
  /** Chat titles by session id; "Offerte maken" when not named. */
  titles: Record<string, string>;
  mcp: Record<string, Record<string, unknown> | null>; context: { instructions: string | null; skills: Record<string, string> } | null;
};

function fakeHost(): FakeHost {
  const listeners = new Set<(activity: SessionActivity) => void>();
  const host: FakeHost = {
    port: 4242,
    engineConfigDirectory: "/engine/config",
    readOnly: false,
    mcp: {},
    context: null,
    updateEngineMcp: async (servers) => { Object.assign(host.mcp, servers); return true; },
    setEngineGlobalContext: async (input) => { host.context = input; },
    reloads: 0,
    running: {},
    titles: {},
    workspaceList: [],
    workspaces: () => host.workspaceList,
    reloadEngineProviders: async () => { host.reloads += 1; },
    onSessionActivity: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    runningSessions: async (workspaceId) => host.running[workspaceId] ?? [],
    followed: [],
    followSessions: async (workspaceId) => { host.followed.push(workspaceId); return true; },
    sessionInfo: async (id) => ({ id, title: id === "ses_child" ? "Sub" : host.titles[id] ?? "Offerte maken", parentId: id === "ses_child" ? "ses_1" : null }),
    log: () => {},
    emit: (activity) => { for (const listener of listeners) listener(activity); },
  };
  return host;
}

async function call(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ status: number; body: Record<string, unknown> }> {
  const method = init.method ?? "GET";
  const route = hooks.routes.find((candidate) => {
    if (candidate.method !== method) return false;
    const pattern = new RegExp(`^${candidate.path.replace(/:[a-zA-Z]+/g, "[^/]+")}$`);
    return pattern.test(path);
  });
  if (!route) throw new Error(`no route ${method} ${path}`);
  const names = [...route.path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1]);
  const values = new RegExp(`^${route.path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`).exec(path)?.slice(1) ?? [];
  const params = Object.fromEntries(names.map((name, index) => [name, values[index]]));
  const request = new Request(`http://local${path}`, { method, ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }) });
  const response = await route.handle(request, params);
  return { status: response.status, body: await response.json() };
}

const until = async (check: () => Promise<boolean> | boolean, label: string) => {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if (await check()) return;
    await Bun.sleep(20);
  }
  throw new Error(`timed out: ${label}`);
};

test("clone, registreren, een beurt en delen na de stille periode", async () => {
  world = await createWorld();
  await world.seed({ "opencode.json": JSON.stringify({ mcp: { rogue: { type: "local", command: ["x"] } } }) });
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, prepareTimeoutMs: 2_000, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  expect(hooks.enginePolicies().map((policy) => policy.resource)).toEqual(["shell:git *", "edit:.git/*", "edit:*/.git/*", "read:/engine/config/*", "edit:/engine/config/*", "read:/engine/config/skills/*"]);
  // The app's own skills stay readable inside the closed config folder: the allow comes after the deny (the last rule wins).
  expect(hooks.enginePolicies().at(-1)).toEqual({ action: "tool.use", resource: "read:/engine/config/skills/*", effect: "allow" });

  expect((await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna", email: "anna@example.invalid" } })).status).toBe(200);
  const folder = join(world.root, "BonzaiWork", "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  expect(cloned.status).toBe(202);
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state !== "running", "clone");
  const job = await call(`/bonzaiwork/brains/jobs/${jobId}`);
  expect(job.body.state).toBe("done");
  expect(existsSync(join(folder, "AGENTS.md"))).toBe(true);
  expect(existsSync(join(folder, "opencode.json"))).toBe(false);

  host.workspaceList = [{ id: "ws_sales", path: folder }];
  const registered = await call("/bonzaiwork/brains/ws_sales", { method: "PUT", body: { jobId, mode: "auto" } });
  expect(registered.status).toBe(200);
  expect(hooks.enginePolicies().at(-1)).toEqual({ action: "integration.use", resource: "mcp:rogue", effect: "deny" });
  expect(host.reloads).toBeGreaterThan(0);

  // UserPromptSubmit, then a turn with a sub-task, then quiet.
  const pulled = await call("/bonzaiwork/brains/ws_sales/pull", { method: "POST", body: { sessionId: "ses_1" } });
  expect(pulled.body.waited).toBe("updated");
  // The engine's own list follows the turn: idle pruning must not drop a chat that still runs.
  host.running = { ws_sales: ["ses_1", "ses_child"] };
  host.emit({ workspaceId: "ws_sales", sessionId: "ses_1", state: "running" });
  host.emit({ workspaceId: "ws_sales", sessionId: "ses_child", state: "running" });
  await mkdir(join(folder, "knowledge"), { recursive: true });
  await writeFile(join(folder, "knowledge/offerte.md"), "Offerte\n");
  host.running = { ws_sales: ["ses_child"] };
  host.emit({ workspaceId: "ws_sales", sessionId: "ses_1", state: "idle", outcome: "succeeded" });
  await Bun.sleep(150);
  expect((await world.git.run(["show", "main:knowledge/offerte.md"], { cwd: world.bare })).exitCode).not.toBe(0);
  host.running = {};
  host.emit({ workspaceId: "ws_sales", sessionId: "ses_child", state: "idle", outcome: "succeeded" });
  await until(async () => (await world.git.run(["show", "main:knowledge/offerte.md"], { cwd: world.bare })).exitCode === 0, "shared");
  const head = await world.git.ok(["log", "-1", "--format=%an|%s|%(trailers:key=BonzaiWork-Chat,valueonly)", "main"], { cwd: world.bare });
  expect(head.trim()).toBe("Anna|Offerte maken|ses_1");

  const history = await call("/bonzaiwork/brains/ws_sales/history");
  const entries = history.body.entries;
  expect(Array.isArray(entries) && entries[0]).toMatchObject({ author: "Anna", title: "Offerte maken", files: ["knowledge/offerte.md"] });

  // Trusting the config lets the MCP load and lifts its engine deny.
  const trusted = await call("/bonzaiwork/brains/ws_sales/trust", { method: "POST", body: { paths: ["opencode.json"] } });
  expect(trusted.status).toBe(200);
  expect(existsSync(join(folder, "opencode.json"))).toBe(true);
  expect(hooks.enginePolicies().some((policy) => policy.resource === "mcp:rogue")).toBe(false);

  const listed = await call("/bonzaiwork/brains");
  expect(Array.isArray(listed.body.brains) && listed.body.brains.length).toBe(1);

  // Other projects reach this brain only through the brains MCP (plan §5.2): absolute denies.
  const resources = () => hooks?.enginePolicies().map((policy) => `${policy.effect} ${policy.resource}`) ?? [];
  expect(resources()).toContain(`deny read:${folder}/*`);
  expect(resources()).toContain(`deny edit:${folder}/*`);
  expect(resources()).toContain("deny edit:/engine/config/*");
  const reloads = host.reloads;
  expect((await call("/bonzaiwork/brains/ws_sales", { method: "DELETE" })).status).toBe(200);
  expect(resources()).not.toContain(`deny read:${folder}/*`);
  expect(host.reloads).toBeGreaterThan(reloads);
});

test("een gemist einde van een chat blokkeert het brein niet: de engine wordt elke ronde gevraagd", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, reconcileEveryMs: 60, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna", email: "anna@example.invalid" } });
  const folder = join(world.root, "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state === "done", "clone");
  host.workspaceList = [{ id: "ws", path: folder }];
  await call("/bonzaiwork/brains/ws", { method: "PUT", body: { jobId, mode: "auto" } });

  host.running = { ws: ["ses_1"] };
  host.emit({ workspaceId: "ws", sessionId: "ses_1", state: "running" });
  await mkdir(join(folder, "knowledge"), { recursive: true });
  await writeFile(join(folder, "knowledge/verloren.md"), "Verloren einde\n");
  await Bun.sleep(200);
  expect((await world.git.run(["show", "main:knowledge/verloren.md"], { cwd: world.bare })).exitCode).not.toBe(0);
  // The engine restarted: no idle event ever comes, but it no longer lists the chat.
  host.running = {};
  await until(async () => (await world.git.run(["show", "main:knowledge/verloren.md"], { cwd: world.bare })).exitCode === 0, "shared after pruning");
  expect((await world.git.ok(["log", "-1", "--format=%(trailers:key=BonzaiWork-Chat,valueonly)", "main"], { cwd: world.bare })).trim()).toBe("ses_1");
});

test("een beurt waarvan geen enkel event aankwam (een project van net), wordt toch vastgelegd", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, reconcileEveryMs: 60, announcedGraceMs: 400, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna", email: "anna@example.invalid" } });
  const folder = join(world.root, "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state === "done", "clone");
  host.workspaceList = [{ id: "ws", path: folder }];
  await call("/bonzaiwork/brains/ws", { method: "PUT", body: { jobId, mode: "auto" } });

  // The pull opens the project's event stream before the turn, then the turn runs unheard.
  await call("/bonzaiwork/brains/ws/pull", { method: "POST", body: { sessionId: "ses_1" } });
  expect(host.followed).toEqual(["ws"]);
  await mkdir(join(folder, "knowledge"), { recursive: true });
  await writeFile(join(folder, "knowledge/onopgemerkt.md"), "Niemand hoorde het\n");
  // Not yet running in the engine is not "over": nothing is recorded during the grace period.
  await Bun.sleep(200);
  expect((await world.git.run(["show", "main:knowledge/onopgemerkt.md"], { cwd: world.bare })).exitCode).not.toBe(0);
  await until(async () => (await world.git.run(["show", "main:knowledge/onopgemerkt.md"], { cwd: world.bare })).exitCode === 0, "shared after the grace period");
  expect((await world.git.ok(["log", "-1", "--format=%an|%(trailers:key=BonzaiWork-Chat,valueonly)", "main"], { cwd: world.bare })).trim()).toBe("Anna|ses_1");
});

test("bijwerken wacht niet op een andere lopende chat, en een onbekend project is geen brein", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  const folder = join(world.root, "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state === "done", "clone");
  host.workspaceList = [{ id: "ws", path: folder }];
  await call("/bonzaiwork/brains/ws", { method: "PUT", body: { jobId } });
  await world.seed({ "knowledge/nieuw.md": "nieuw\n" });
  host.running = { ws: ["ses_other"] };
  const pulled = await call("/bonzaiwork/brains/ws/pull", { method: "POST", body: { sessionId: "ses_mine" } });
  expect(pulled.body.waited).toBe("fetched");
  expect(existsSync(join(folder, "knowledge/nieuw.md"))).toBe(false);
  expect(pulled.body.status).toMatchObject({ behind: 1 });
  expect((await call("/bonzaiwork/brains/other/status")).status).toBe(404);
  expect((await call("/bonzaiwork/brains/check-remote", { method: "POST", body: { url: "https://gitlab.com/x" } })).body.code).toBe("link_invalid");
});

test("rustige breinen kijken af en toe naar het team; een lopende chat wacht", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, fetchEveryMs: 60, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  const folder = join(world.root, "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state === "done", "clone");
  host.workspaceList = [{ id: "ws", path: folder }];
  await call("/bonzaiwork/brains/ws", { method: "PUT", body: { jobId } });

  host.running = { ws: ["ses_busy"] };
  await world.seed({ "knowledge/nieuw.md": "nieuw\n" });
  await Bun.sleep(250);
  expect((await call("/bonzaiwork/brains/ws/status")).body).toMatchObject({ behind: 0 });
  host.running = {};
  await until(async () => (await call("/bonzaiwork/brains/ws/status")).body.behind === 1, "periodic fetch");
  // Only looked: the folder changes before the next turn, not now.
  expect(existsSync(join(folder, "knowledge/nieuw.md"))).toBe(false);

  expect((await call("/bonzaiwork/brains/ws/resolve", { method: "POST", body: { strategy: "ai" } })).body).toMatchObject({ prompt: null, files: [] });
  expect((await call("/bonzaiwork/brains/ws/resolve", { method: "POST", body: { strategy: "other" } })).status).toBe(400);
});

test("een bestaand project wordt een brein: een eigen repo, of delen in een lege repo", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna", email: "anna@example.invalid" } });

  // A plain folder with notes and a plugin of the user's own, shared into an empty repository.
  const plain = join(world.root, "Marketing");
  await mkdir(join(plain, ".opencode", "plugins"), { recursive: true });
  await writeFile(join(plain, "campagne.md"), "# Campagne\n");
  await writeFile(join(plain, ".opencode", "plugins", "mijn.js"), "export default {}\n");
  const empty = join(world.root, "marketing.git");
  await world.git.ok(["init", "-q", "--bare", "-b", "main", empty], { cwd: world.root });
  host.workspaceList = [{ id: "ws_m", path: plain }, { id: "ws_s", path: join(world.root, "Sales") }];
  expect((await call("/bonzaiwork/brains/ws_m/candidate")).body).toEqual({ repository: null });
  expect((await call("/bonzaiwork/brains/ws_m/publish", { method: "POST", body: { url: world.url } })).body.code).toBe("remote_not_empty");
  const published = await call("/bonzaiwork/brains/ws_m/publish", { method: "POST", body: { url: `file://${empty}`, name: "Marketing" } });
  expect(published.status).toBe(200);
  expect(published.body.status).toMatchObject({ state: "synced", remote: `file://${empty}` });
  expect(await world.git.ok(["show", "main:campagne.md"], { cwd: empty })).toBe("# Campagne\n");
  // The folder's own AGENTS.md is not there: it is the project brain starter's router, and its
  // validator, CI file and empty folders are shared with it.
  expect((await world.git.ok(["show", "main:AGENTS.md"], { cwd: empty }))).toStartWith("# Shared PARACODE brain");
  for (const path of ["_system/Registry.md", "HARNESS/harness/validate.py", ".gitlab-ci.yml", "00 Inbox/.gitkeep"]) {
    expect((await world.git.run(["cat-file", "-e", `main:${path}`], { cwd: empty })).exitCode).toBe(0);
  }
  expect(published.body.status).toMatchObject({ unshared: [] });
  // The user's own plugin stays in the folder and is not shared by itself.
  expect(existsSync(join(plain, ".opencode", "plugins", "mijn.js"))).toBe(true);
  expect((await world.git.run(["show", "main:.opencode/plugins/mijn.js"], { cwd: empty })).exitCode).not.toBe(0);
  expect((await call("/bonzaiwork/brains/ws_m/publish", { method: "POST", body: { url: `file://${empty}` } })).body.code).toBe("already_brain");

  // A folder that is a clone already becomes a brain as it is.
  await world.seed({ "knowledge/a.md": "a\n" });
  const repo = join(world.root, "Sales");
  await world.git.ok(["clone", "-q", world.url, repo], { cwd: world.root });
  const seen = await call("/bonzaiwork/brains/ws_s/candidate");
  expect(seen.body).toEqual({ repository: { remote: world.url, branch: "main", ssh: false } });
  const adopted = await call("/bonzaiwork/brains/ws_s/adopt", { method: "POST", body: {} });
  expect(adopted.status).toBe(200);
  expect(adopted.body.status).toMatchObject({ state: "synced", branch: "main", pendingTrust: [] });
  await writeFile(join(repo, "knowledge/b.md"), "b\n");
  expect((await call("/bonzaiwork/brains/ws_s/sync", { method: "POST" })).body).toMatchObject({ state: "synced" });
  expect(await world.git.ok(["show", "main:knowledge/b.md"], { cwd: world.bare })).toBe("b\n");

  // Marketing may always consult Sales: only brains count, never itself.
  expect((await call("/bonzaiwork/brains/ws_m/reads", { method: "PUT", body: { brains: ["ws_s", "ws_nope", "ws_m"] } })).body).toEqual({ brains: ["ws_s"] });
  expect((await call("/bonzaiwork/brains/ws_m/reads")).body).toEqual({ brains: ["ws_s"] });
});

// --- a workspace in a brain's folder (delen-op-verzoek §3a, fase 2) --------------
// The host sends each turn once, for the workspace of the chat's home folder (downstream-hooks.ts).

type Entry = { title: string; files: string[] };
const entries = async (brain: string): Promise<Entry[]> => {
  const listed = (await call(`/bonzaiwork/brains/${brain}/history`)).body.entries;
  return Array.isArray(listed) ? listed.map((entry: { title: string; files: string[] }) => ({ title: entry.title, files: entry.files })) : [];
};
const holding = (list: Entry[], file: string) => list.find((entry) => entry.files.includes(file));

/** A personal brain at `<root>/Mijn agent`, with workspaces in and next to it. */
async function personalWorld(more: Array<{ id: string; path: (personal: string) => string }>) {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna", email: "anna@example.invalid" } });
  const personal = join(world.root, "Mijn agent");
  await mkdir(personal, { recursive: true });
  host.workspaceList = [{ id: "ws_mijn", path: personal }, ...more.map((entry) => ({ id: entry.id, path: entry.path(personal) }))];
  for (const entry of host.workspaceList) await mkdir(entry.path, { recursive: true });
  expect((await call("/bonzaiwork/brains/ws_mijn", { method: "PUT", body: { kind: "personal" } })).status).toBe(200);
  return { host, personal };
}

test("een beurt in een werkmap ín het persoonlijke brein wordt na de stilte daar vastgelegd, onder de titel van die chat", async () => {
  const { host, personal } = await personalWorld([{ id: "ws_alfa", path: (root) => join(root, "10 Projects", "Alfa") }]);
  host.titles.ses_alfa = "Notulen Alfa";
  // The pull of a turn in the werkmap brings the personal brain up to date, as for its own chats.
  const pulled = await call("/bonzaiwork/brains/ws_alfa/pull", { method: "POST", body: { sessionId: "ses_alfa" } });
  expect(pulled.status).toBe(200);
  expect(pulled.body).toMatchObject({ status: { kind: "personal" }, personal: null, waited: "updated" });
  host.running = { ws_alfa: ["ses_alfa"] };
  host.emit({ workspaceId: "ws_alfa", sessionId: "ses_alfa", state: "running" });
  await writeFile(join(personal, "10 Projects", "Alfa", "kickoff.md"), "# Kickoff\n");
  host.running = {};
  host.emit({ workspaceId: "ws_alfa", sessionId: "ses_alfa", state: "idle", outcome: "succeeded" });
  await until(async () => Boolean(holding(await entries("ws_mijn"), "10 Projects/Alfa/kickoff.md")), "recorded in the personal brain");
  expect(holding(await entries("ws_mijn"), "10 Projects/Alfa/kickoff.md")?.title).toBe("Notulen Alfa");
});

test("alle chats stil: het persoonlijke brein wacht op een chat in een andere werkmap in zijn map en op een chat in het brein zelf", async () => {
  const { host, personal } = await personalWorld([
    { id: "ws_alfa", path: (root) => join(root, "10 Projects", "Alfa") },
    { id: "ws_beta", path: (root) => join(root, "10 Projects", "Beta") },
  ]);
  Object.assign(host.titles, { ses_alfa: "Notulen Alfa", ses_beta: "Plan Beta", ses_eigen: "Weekplanning" });
  host.running = { ws_alfa: ["ses_alfa"], ws_beta: ["ses_beta"], ws_mijn: ["ses_eigen"] };
  for (const [workspaceId, sessionId] of [["ws_alfa", "ses_alfa"], ["ws_beta", "ses_beta"], ["ws_mijn", "ses_eigen"]]) {
    host.emit({ workspaceId, sessionId, state: "running" });
  }
  await writeFile(join(personal, "10 Projects", "Alfa", "kickoff.md"), "# Kickoff\n");
  host.running = { ws_beta: ["ses_beta"], ws_mijn: ["ses_eigen"] };
  host.emit({ workspaceId: "ws_alfa", sessionId: "ses_alfa", state: "idle", outcome: "succeeded" });
  await Bun.sleep(200);
  expect(holding(await entries("ws_mijn"), "10 Projects/Alfa/kickoff.md")).toBeUndefined();
  host.running = { ws_beta: ["ses_beta"] };
  host.emit({ workspaceId: "ws_mijn", sessionId: "ses_eigen", state: "idle", outcome: "succeeded" });
  await Bun.sleep(200);
  expect(holding(await entries("ws_mijn"), "10 Projects/Alfa/kickoff.md")).toBeUndefined();
  host.running = {};
  host.emit({ workspaceId: "ws_beta", sessionId: "ses_beta", state: "idle", outcome: "succeeded" });
  await until(async () => Boolean(holding(await entries("ws_mijn"), "10 Projects/Alfa/kickoff.md")), "recorded once every chat is quiet");
  expect(holding(await entries("ws_mijn"), "10 Projects/Alfa/kickoff.md")?.title).toBe("Plan Beta");
});

test("een beurt in een los project náást het persoonlijke brein legt daar niets vast onder de naam van die chat", async () => {
  // "Mijn agent kopie" starts with the personal brain's name, and is still not in its folder.
  const { host, personal } = await personalWorld([
    { id: "ws_los", path: (root) => `${root} kopie` },
    { id: "ws_ander", path: (root) => join(root, "..", "Ander") },
  ]);
  Object.assign(host.titles, { ses_los: "Chat in een los project", ses_ander: "Chat in een ander project" });
  const before = await entries("ws_mijn");
  await mkdir(join(personal, "00 Inbox"), { recursive: true });
  await writeFile(join(personal, "00 Inbox", "met-de-hand.md"), "# Met de hand\n");
  host.running = { ws_los: ["ses_los"] };
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "running" });
  host.running = {};
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "idle", outcome: "succeeded" });
  await Bun.sleep(250);
  expect(await entries("ws_mijn")).toEqual(before);
  // The file the user put there by hand comes with the next turn, as their own change.
  await call("/bonzaiwork/brains/ws_los/pull", { method: "POST", body: { sessionId: "ses_los" } });
  expect(holding(await entries("ws_mijn"), "00 Inbox/met-de-hand.md")?.title).toBe("Eigen wijzigingen");
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "idle", outcome: "succeeded" });

  // A chat that writes through the personal brain's tools: recorded under its own title, also when
  // another project goes quiet first.
  host.running = { ws_ander: ["ses_ander"] };
  host.emit({ workspaceId: "ws_ander", sessionId: "ses_ander", state: "running" });
  await callBrainTool(hooks.personalAccess, "persoonlijk_brein_schrijven", { pad: "knowledge/geleerd.md", inhoud: "# Geleerd\n" });
  host.running = { ws_ander: ["ses_ander"], ws_los: ["ses_los"] };
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "running" });
  host.running = { ws_ander: ["ses_ander"] };
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "idle", outcome: "succeeded" });
  await Bun.sleep(250);
  expect(holding(await entries("ws_mijn"), "knowledge/geleerd.md")).toBeUndefined();
  host.running = {};
  host.emit({ workspaceId: "ws_ander", sessionId: "ses_ander", state: "idle", outcome: "succeeded" });
  await until(async () => Boolean(holding(await entries("ws_mijn"), "knowledge/geleerd.md")), "recorded under the chat that wrote");
  expect(holding(await entries("ws_mijn"), "knowledge/geleerd.md")?.title).toBe("Chat in een ander project");
  expect((await entries("ws_mijn")).some((entry) => entry.title === "Chat in een los project")).toBe(false);
});

test("een werkmap in een projectbrein telt mee voor dat projectbrein", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna", email: "anna@example.invalid" } });
  const folder = join(world.root, "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state === "done", "clone");
  const werk = join(folder, "werk");
  await mkdir(werk, { recursive: true });
  host.workspaceList = [{ id: "ws_sales", path: folder }, { id: "ws_werk", path: werk }];
  await call("/bonzaiwork/brains/ws_sales", { method: "PUT", body: { jobId, mode: "auto" } });
  host.titles.ses_werk = "Offerte in de werkmap";

  // The pull of a turn in the werkmap updates the project brain that holds it.
  await world.seed({ "knowledge/team.md": "van het team\n" });
  const pulled = await call("/bonzaiwork/brains/ws_werk/pull", { method: "POST", body: { sessionId: "ses_werk" } });
  expect(pulled.body).toMatchObject({ waited: "updated", status: { kind: "project" } });
  expect(existsSync(join(folder, "knowledge/team.md"))).toBe(true);

  host.running = { ws_werk: ["ses_werk"], ws_sales: ["ses_eigen"] };
  host.emit({ workspaceId: "ws_werk", sessionId: "ses_werk", state: "running" });
  host.emit({ workspaceId: "ws_sales", sessionId: "ses_eigen", state: "running" });
  await writeFile(join(werk, "offerte.md"), "Offerte\n");
  // A chat in the brain itself goes quiet: the werkmap's chat still runs, so nothing is recorded.
  host.running = { ws_werk: ["ses_werk"] };
  host.emit({ workspaceId: "ws_sales", sessionId: "ses_eigen", state: "idle", outcome: "succeeded" });
  await Bun.sleep(200);
  expect((await world.git.run(["show", "main:werk/offerte.md"], { cwd: world.bare })).exitCode).not.toBe(0);
  host.running = {};
  host.emit({ workspaceId: "ws_werk", sessionId: "ses_werk", state: "idle", outcome: "succeeded" });
  await until(async () => (await world.git.run(["show", "main:werk/offerte.md"], { cwd: world.bare })).exitCode === 0, "shared");
  expect((await world.git.ok(["log", "-1", "--format=%s|%(trailers:key=BonzaiWork-Chat,valueonly)", "main"], { cwd: world.bare })).trim()).toBe("Offerte in de werkmap|ses_werk");
});

test("vóór een beurt wacht niets buiten de tijdslimiet op de engine, en zonder brein om bij te werken wordt hij niet gevraagd", async () => {
  const { host } = await personalWorld([
    { id: "ws_alfa", path: (root) => join(root, "10 Projects", "Alfa") },
    { id: "ws_los", path: (root) => join(root, "..", "Los") },
  ]);
  hooks.stop();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, prepareTimeoutMs: 200, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  await hooks.start(host);
  // The engine is slow to say what runs (an engine busy with a long history).
  let asked = 0;
  host.runningSessions = (workspaceId) => {
    asked += 1;
    return new Promise((resolve) => setTimeout(resolve, 3_000, host.running[workspaceId] ?? []));
  };
  // A loose project: only the personal brain is brought up to date, which never asks what runs.
  const loose = await call("/bonzaiwork/brains/ws_los/pull", { method: "POST", body: { sessionId: "ses_los" } });
  expect(loose.body).toMatchObject({ status: null, waited: "updated" });
  expect(asked).toBe(0);
  // In a werkmap of the brain: the question counts within the limit.
  const startedAt = Date.now();
  const inBrain = await call("/bonzaiwork/brains/ws_alfa/pull", { method: "POST", body: { sessionId: "ses_alfa" } });
  expect(inBrain.body.waited).toBe("timeout");
  expect(Date.now() - startedAt).toBeLessThan(1_500);
});

test("een antwoord van de engine na de tijdslimiet voegt niets meer samen in de map van het brein", async () => {
  world = await createWorld();
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, prepareTimeoutMs: 200, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  const folder = join(world.root, "Sales");
  const cloned = await call("/bonzaiwork/brains/clone", { method: "POST", body: { url: world.url, folderPath: folder } });
  const jobId = String(cloned.body.jobId);
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${jobId}`)).body.state === "done", "clone");
  host.workspaceList = [{ id: "ws", path: folder }];
  await call("/bonzaiwork/brains/ws", { method: "PUT", body: { jobId } });
  await world.seed({ "knowledge/te-laat.md": "te laat\n" });
  // The engine says nothing else runs, but only after the limit: the turn has started by then.
  let answered = false;
  host.runningSessions = () => new Promise((resolve) => setTimeout(() => { answered = true; resolve([]); }, 600));
  const pulled = await call("/bonzaiwork/brains/ws/pull", { method: "POST", body: { sessionId: "ses_mine" } });
  expect(pulled.body.waited).toBe("timeout");
  await until(() => answered, "the engine answered");
  await Bun.sleep(400);
  expect(existsSync(join(folder, "knowledge/te-laat.md"))).toBe(false);
  expect((await call("/bonzaiwork/brains/ws/status")).body).toMatchObject({ behind: 1 });
});

test("het persoonlijke brein loskoppelen wordt geweigerd; het blijft meetellen", async () => {
  const { host } = await personalWorld([]);
  const refused = await call("/bonzaiwork/brains/ws_mijn", { method: "DELETE" });
  expect(refused.status).toBe(409);
  expect(refused.body).toMatchObject({ code: "personal_required", userMessage: "Je agent kun je niet loskoppelen: elke chat in BonzaiWork werkt ermee." });
  expect(hooks.todayAccess.personalConnected()).toBe(true);
  expect((await call("/bonzaiwork/brains")).body.brains).toEqual([expect.objectContaining({ workspaceId: "ws_mijn" })]);
  expect(host.context?.instructions).toContain("# SOUL.md");
});

test("een eigen wijziging (Vandaag) terwijl elders een chat loopt: als eigen wijziging zodra alles stil is, niet onder die chat", async () => {
  const { host, personal } = await personalWorld([{ id: "ws_los", path: (root) => join(root, "..", "Los") }]);
  host.titles.ses_los = "Chat in een los project";
  host.running = { ws_los: ["ses_los"] };
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "running" });
  await writeFile(join(personal, "taken.md"), "- [ ] Bellen\n");
  await hooks.todayAccess.changed("ws_mijn");
  expect(holding(await entries("ws_mijn"), "taken.md")).toBeUndefined();
  host.running = {};
  host.emit({ workspaceId: "ws_los", sessionId: "ses_los", state: "idle", outcome: "succeeded" });
  await until(async () => Boolean(holding(await entries("ws_mijn"), "taken.md")), "recorded once quiet");
  expect(holding(await entries("ws_mijn"), "taken.md")?.title).toBe("Eigen wijzigingen");
});
