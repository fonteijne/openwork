import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { lstat, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { createServer, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import {
  addDownstreamRoutes,
  assertDownstreamEngineWorkspace,
  downstreamEngineHistoryEnvironment,
  downstreamEnginePermissions,
  downstreamEngineMcp,
  downstreamEnginePolicies,
  engineConfigDirectory,
  startDownstreamServerHooks,
  type DownstreamServerHost,
  downstreamProviderGate,
  loadDownstreamServerHooks,
  setDownstreamServerHooks,
} from "../src/downstream-hooks.js";
import { resolveOpencodeHistoryDatabase } from "../src/opencode-history.js";
import { createV2SessionHomes } from "../src/opencode-v2-session-home.js";
import { organizationProviderGate } from "../src/organization-provider-gate.js";
import { matchRoute, type Route } from "../src/routes/registry.js";
import { readGlobalRuntimeOpencodeConfig, runtimeStorageDir } from "../src/runtime-opencode-config-store.js";
import type { ServerConfig } from "../src/types.js";
import { writeWorkspaceDefaultModel } from "../src/workspace-default-model.js";

afterEach(() => setDownstreamServerHooks(null));

test("a downstream workspace check fails closed without exposing filesystem errors", async () => {
  const workspace = { id: "ws_local", path: "/workspace" };
  await assertDownstreamEngineWorkspace(workspace);
  setDownstreamServerHooks({ assertEngineWorkspace: async (entry) => {
    assert.deepEqual(entry, workspace);
    throw Object.assign(new Error("private filesystem path"), { code: "team_context_blocked" });
  } });
  await assert.rejects(assertDownstreamEngineWorkspace(workspace), {
    status: 503,
    code: "team_context_blocked",
    message: "The workspace context could not be prepared.",
  });
});

/**
 * Engine state for the host tests: the default engine config folder, and no OpenCode v1 history
 * (a conversation's home then comes from the engine's record and history, never from this machine).
 */
function isolateEnvironment(): () => void {
  const previous = { state: process.env.OPENWORK_SERVER_STATE_PATH, database: process.env.OPENCODE_DB };
  delete process.env.OPENWORK_SERVER_STATE_PATH;
  process.env.OPENCODE_DB = ":memory:";
  return () => {
    if (previous.state === undefined) delete process.env.OPENWORK_SERVER_STATE_PATH;
    else process.env.OPENWORK_SERVER_STATE_PATH = previous.state;
    if (previous.database === undefined) delete process.env.OPENCODE_DB;
    else process.env.OPENCODE_DB = previous.database;
  };
}

function testConfig(root: string, workspaces: Array<{ id: string; path: string }>): ServerConfig {
  return {
    host: "127.0.0.1", port: 0, token: "test", hostToken: "host-test", configPath: join(root, "server.json"),
    approval: { mode: "auto", timeoutMs: 1000 }, corsOrigins: [], authorizedRoots: [], readOnly: false,
    workspaces: workspaces.map(({ id, path }) => ({ id, name: id, path, preset: "starter", workspaceType: "local" })),
    startedAt: Date.now(), tokenSource: "generated", hostTokenSource: "generated", logFormat: "json", logRequests: false,
  };
}

/** `directory` null: a record the engine gives without a folder. */
type FakeSession = { directory: string | null; parentID?: string; title?: string; /** Reads that fail first. */ failures?: number };

/**
 * An engine that, like the real one, answers per engine and not per folder: every event stream
 * (one per `location[directory]`) gets every event, and `/api/session/active` gives every running
 * conversation whatever folder is asked. Counts the reads of each conversation's record.
 */
async function fakeEngine(sessions: Map<string, FakeSession>) {
  const clients = new Map<string, ServerResponse>();
  const reads = new Map<string, number>();
  const running = new Set<string>();
  let activeRequests = 0;
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://engine");
    if (url.pathname === "/api/session/active") {
      activeRequests += 1;
      response.end(JSON.stringify({ data: Object.fromEntries([...running].map((id) => [id, { type: "busy" }])) }));
      return;
    }
    if (url.pathname === "/api/event") {
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.flushHeaders();
      clients.set(url.searchParams.get("location[directory]") ?? "", response);
      return;
    }
    const match = /^\/api\/session\/([^/]+)(\/message)?$/.exec(url.pathname);
    const id = match ? decodeURIComponent(match[1] ?? "") : "";
    const session = sessions.get(id);
    if (!match || !session) {
      response.writeHead(404).end();
      return;
    }
    // No moves in the history: the folder the engine names is the home.
    if (match[2]) {
      response.end(JSON.stringify({ data: [] }));
      return;
    }
    reads.set(id, (reads.get(id) ?? 0) + 1);
    if (session.failures) {
      session.failures -= 1;
      response.writeHead(500).end();
      return;
    }
    const location = session.directory === null ? {} : { location: { directory: session.directory } };
    response.end(JSON.stringify({ data: { id, title: session.title ?? id, parentID: session.parentID ?? null, ...location } }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return {
    url: `http://127.0.0.1:${address.port}`,
    clients,
    reads,
    running,
    /** How many times `/api/session/active` was asked. */
    activeRequests: () => activeRequests,
    /** One engine event, to every stream. */
    broadcast(type: string, sessionId: string) {
      for (const client of clients.values()) client.write(`data: ${JSON.stringify({ type, data: { sessionID: sessionId } })}\n\n`);
    },
    close() {
      for (const client of clients.values()) client.end();
      server.closeAllConnections();
      server.close();
    },
  };
}

async function until(done: () => boolean, attempts = 100): Promise<void> {
  for (let attempt = 0; attempt < attempts && !done(); attempt += 1) await new Promise((resolve) => setTimeout(resolve, 20));
}

async function startHost(config: ServerConfig, engineUrl: string, logs: string[] = [], now?: () => number): Promise<DownstreamServerHost> {
  let host: DownstreamServerHost | undefined;
  setDownstreamServerHooks({ start: async (next) => { host = next; } });
  await startDownstreamServerHooks({
    config, port: 0, markReloadPending: () => {}, ...(now ? { now } : {}),
    engine: { connection: () => ({ url: engineUrl, password: "pw" }), refreshProviders: async () => undefined, syncWorkspaceMcp: async () => {} },
    logger: { log: (level, message, fields) => logs.push(`${level}:${message}:${JSON.stringify(fields ?? {})}`) },
  });
  assert.ok(host);
  return host;
}

test("without hooks nothing changes", () => {
  assert.equal(downstreamProviderGate(), null);
  assert.deepEqual(downstreamEnginePolicies(), []);
  assert.equal(organizationProviderGate(undefined), null);
});

test("engine v2 history: the hook replaces the shared OpenCode database, not OpenWork's own chats", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-history-"));
  try {
    const environment = { HOME: join(root, "home"), XDG_DATA_HOME: join(root, "xdg") };
    const shared = join(root, "xdg", "opencode", "opencode.db");
    const own = join(root, "bonzaiwork", "opencode", "opencode.db");
    const legacyRoot = join(root, "opencode-v2", "state");
    await mkdir(legacyRoot, { recursive: true });
    // Without hooks: upstream's choice, the database every OpenCode install shares.
    assert.equal(downstreamEngineHistoryEnvironment(environment), environment);
    assert.equal(await resolveOpencodeHistoryDatabase(legacyRoot, downstreamEngineHistoryEnvironment(environment)), shared);

    setDownstreamServerHooks({ engineHistoryDatabase: () => own });
    assert.equal(await resolveOpencodeHistoryDatabase(legacyRoot, downstreamEngineHistoryEnvironment(environment)), own);
    // An explicit OPENCODE_DB still wins.
    const explicit = join(root, "explicit.db");
    assert.equal(await resolveOpencodeHistoryDatabase(legacyRoot, downstreamEngineHistoryEnvironment({ ...environment, OPENCODE_DB: explicit })), explicit);
    // OpenWork's own v2 database keeps its chats.
    const { Database } = await import("bun:sqlite");
    const legacy = new Database(join(legacyRoot, "opencode.db"));
    legacy.run("CREATE TABLE session_v2 (id TEXT PRIMARY KEY)");
    legacy.run("INSERT INTO session_v2 (id) VALUES ('ses_1')");
    legacy.close();
    assert.equal(await resolveOpencodeHistoryDatabase(legacyRoot, downstreamEngineHistoryEnvironment(environment)), join(legacyRoot, "opencode.db"));

    setDownstreamServerHooks({ engineHistoryDatabase: () => "relative/opencode.db" });
    assert.throws(() => downstreamEngineHistoryEnvironment(environment), /absolute path/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("an allowlist gates providers even without an organization policy", () => {
  setDownstreamServerHooks({ allowedProviderIds: ["litellm"] });
  const gate = organizationProviderGate(undefined);
  assert.ok(gate);
  assert.equal(gate("litellm"), true);
  assert.equal(gate("anthropic"), false);
  assert.equal(gate("openwork"), false);
  assert.deepEqual(downstreamEnginePolicies(), [
    { action: "provider.use", resource: "*", effect: "deny" },
    { action: "provider.use", resource: "litellm", effect: "allow" },
  ]);
});

test("routes register ahead of built-ins, with params and a rest wildcard", async () => {
  const seen: Array<Record<string, string>> = [];
  setDownstreamServerHooks({
    routes: [{ method: "POST", path: "/acme/ws/:workspaceId/v1/*", auth: "none", handle: async (_request, params) => {
      seen.push(params);
      return new Response("ok");
    } }],
  });
  const routes: Route[] = [];
  addDownstreamRoutes(routes);
  const match = matchRoute(routes, "POST", "/acme/ws/ws_1/v1/chat/completions");
  assert.ok(match);
  assert.deepEqual(match.params, { workspaceId: "ws_1", "*": "chat/completions" });
  assert.equal(matchRoute(routes, "POST", "/acme/ws/ws_1/v1"), null);
  assert.equal(match.auth, "none");
});

test("OPENWORK_SERVER_HOOKS loads a module and rejects a malformed one", async () => {
  const dir = await mkdtemp(join(tmpdir(), "downstream-hooks-"));
  try {
    const good = join(dir, "good.mjs");
    await writeFile(good, "export default () => ({ allowedProviderIds: ['litellm'], routes: [], assertEngineWorkspace: async () => {} });\n");
    const hooks = await loadDownstreamServerHooks({ OPENWORK_SERVER_HOOKS: good });
    assert.deepEqual(hooks?.allowedProviderIds, ["litellm"]);
    assert.equal(typeof hooks?.assertEngineWorkspace, "function");

    // In a folder of their own: Bun 1.3.14 on macOS does not find files written after an import from the same folder;
    // Bun 1.3.13 and Node do (G123).
    await mkdir(join(dir, "bad"));
    const bad = join(dir, "bad", "bad.mjs");
    const badGuard = join(dir, "bad", "bad-guard.mjs");
    await writeFile(bad, "export default () => ({ allowedProviderIds: 'litellm' });\n");
    await writeFile(badGuard, "export default () => ({ assertEngineWorkspace: true });\n");
    await assert.rejects(loadDownstreamServerHooks({ OPENWORK_SERVER_HOOKS: bad }), /invalid hooks/);
    await assert.rejects(loadDownstreamServerHooks({ OPENWORK_SERVER_HOOKS: badGuard }), /invalid hooks/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("extra engine policies follow the provider allowlist; a hook cannot add provider rules", () => {
  setDownstreamServerHooks({
    allowedProviderIds: ["litellm"],
    enginePolicies: () => [
      { action: "tool.use", resource: "shell:git *", effect: "deny" },
      { action: "provider.use", resource: "*", effect: "allow" },
    ],
  });
  assert.deepEqual(downstreamEnginePolicies(), [
    { action: "provider.use", resource: "*", effect: "deny" },
    { action: "provider.use", resource: "litellm", effect: "allow" },
    { action: "tool.use", resource: "shell:git *", effect: "deny" },
  ]);
});

test("engine permission rules from the hooks go first in the engine config", async () => {
  const { renderOpencodeV2Config } = await import("../src/managed-opencode-v2.js");
  assert.deepEqual(downstreamEnginePermissions(), []);
  assert.equal(renderOpencodeV2Config({ providers: [], skills: [] }).permissions, undefined);
  setDownstreamServerHooks({ enginePermissions: () => [{ action: "breinen_brein_lezen", resource: "*", effect: "ask" }] });
  const rendered = renderOpencodeV2Config({ providers: [], skills: [], permissions: [{ action: "bash", resource: "*", effect: "deny" }] });
  assert.deepEqual(rendered.permissions, [
    { action: "breinen_brein_lezen", resource: "*", effect: "ask" },
    { action: "bash", resource: "*", effect: "deny" },
  ]);
});

test("the engine config folder is the one managed-opencode-v2 uses", async () => {
  const { engineInstanceId } = await import("../src/engine-v2-preview.js");
  const config = { configPath: "/state/server.json" };
  for (const environment of [{}, { OPENWORK_ELECTRON_APP_IDENTIFIER: "nl.bonzaiwork.desktop" }, { OPENWORK_SERVER_STATE_PATH: "/x" }]) {
    const id = engineInstanceId(environment);
    assert.equal(engineConfigDirectory(config, environment), join(runtimeStorageDir(config), "opencode-v2", "state", ...(id ? ["instances", id] : []), "config"));
  }
});

test("host: session activity, running sessions, MCP entries and the global context", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-host-"));
  const workspace = join(root, "brein");
  const skills = join(root, "persoonlijk-skills");
  await mkdir(workspace, { recursive: true });
  await mkdir(skills, { recursive: true });
  const events: string[] = [];
  let reloadedFolders = 0;
  const mcpSynced: string[] = [];
  let sseClient: ServerResponse | undefined;
  const engine = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://engine");
    assert.equal(request.headers.authorization, `Basic ${Buffer.from("opencode:pw").toString("base64")}`);
    if (url.pathname === "/api/event") {
      assert.equal(url.searchParams.get("location[directory]"), workspace);
      response.writeHead(200, { "content-type": "text/event-stream" });
      sseClient = response;
      return;
    }
    if (url.pathname === "/api/location/reload" && request.method === "POST") {
      reloadedFolders += 1;
      response.end("{}");
      return;
    }
    if (url.pathname === "/api/session/active") {
      response.end(JSON.stringify({ data: { ses_a: { type: "running" }, ses_b: { type: "idle" } } }));
      return;
    }
    if (url.pathname === "/api/session/ses_a" || url.pathname === "/api/session/ses_b") {
      const id = url.pathname.slice("/api/session/".length);
      response.end(JSON.stringify({ data: { id, title: id === "ses_a" ? "Offerte" : "Planning", parentID: null, location: { directory: workspace } } }));
      return;
    }
    if (url.pathname.startsWith("/api/session/") && url.pathname.endsWith("/message")) {
      response.end(JSON.stringify({ data: [] }));
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => engine.listen(0, "127.0.0.1", resolve));
  const address = engine.address();
  assert.ok(address && typeof address === "object");
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_1", path: workspace }]);
  let host: DownstreamServerHost | undefined;
  setDownstreamServerHooks({ start: async (next) => { host = next; } });
  try {
    await startDownstreamServerHooks({
      config, port: 0, markReloadPending: () => {},
      engine: {
        connection: () => ({ url: `http://127.0.0.1:${address.port}`, password: "pw" }), refreshProviders: async () => undefined,
        syncWorkspaceMcp: async (id, path) => { mcpSynced.push(`${id}:${path}`); },
      },
      logger: { log: () => {} },
    });
    assert.ok(host);
    const stop = host.onSessionActivity((activity) => events.push(`${activity.workspaceId}:${activity.sessionId}:${activity.state}:${activity.outcome ?? ""}`));
    for (let attempt = 0; attempt < 50 && !sseClient; attempt += 1) await new Promise((resolve) => setTimeout(resolve, 20));
    assert.ok(sseClient);
    sseClient.write(`data: ${JSON.stringify({ type: "session.execution.started", data: { sessionID: "ses_a" } })}\n\n`);
    sseClient.write(`data: ${JSON.stringify({ type: "session.text.delta", data: { sessionID: "ses_a" } })}\n\n`);
    // CRLF line ends, the pair split over two writes.
    sseClient.write(`data: ${JSON.stringify({ type: "session.execution.succeeded", data: { sessionID: "ses_a" } })}\r\n\r`);
    sseClient.write(`\n`);
    sseClient.write(`data: ${JSON.stringify({ type: "session.execution.started", data: { sessionID: "ses_b" } })}\r\n\r\n`);
    await until(() => events.length >= 3);
    // Each conversation waits for its own home lookup: the order holds per conversation.
    assert.deepEqual(events.filter((event) => event.includes(":ses_a:")), ["ws_1:ses_a:running:", "ws_1:ses_a:idle:succeeded"]);
    assert.deepEqual(events.filter((event) => event.includes(":ses_b:")), ["ws_1:ses_b:running:"]);
    assert.equal(events.length, 3);
    assert.equal(await host.workspaceForSession("ses_a"), "ws_1");
    assert.equal(await host.workspaceForSession("not-an-engine-session"), null);
    stop();

    assert.deepEqual(await host.runningSessions("ws_1"), ["ses_a"]);
    // Rebuilding the folders drops OpenWork's MCP registrations: each local workspace gets them back.
    await host.reloadEngineFolders();
    assert.equal(reloadedFolders, 1);
    assert.deepEqual(mcpSynced, [`ws_1:${workspace}`]);
    assert.equal(await host.runningSessions("ws_unknown"), null);
    assert.deepEqual(await host.sessionInfo("ses_a"), { id: "ses_a", title: "Offerte", parentId: null });
    // The default model the app stored, with its level, for background chats.
    assert.equal(await host.workspaceDefaultModel("ws_1"), null);
    await writeWorkspaceDefaultModel(config, "ws_1", { providerID: "litellm", modelID: "deep-model", variant: "high" });
    assert.deepEqual(await host.workspaceDefaultModel("ws_1"), { providerID: "litellm", modelID: "deep-model", variant: "high" });

    assert.equal(await host.updateEngineMcp({ breinen: { type: "remote", url: "http://127.0.0.1:1/bonzaiwork/brains/mcp", codemode: false } }), true);
    assert.equal(await host.updateEngineMcp({ breinen: { type: "remote", url: "http://127.0.0.1:1/bonzaiwork/brains/mcp", codemode: false } }), false);
    assert.deepEqual(Object.keys((await readGlobalRuntimeOpencodeConfig(config)).mcp ?? {}), ["breinen"]);
    assert.equal(await host.updateEngineMcp({ breinen: null }), true);
    assert.equal((await readGlobalRuntimeOpencodeConfig(config)).mcp, undefined);

    const directory = engineConfigDirectory(config);
    // An older install linked the whole skills folder and a commands folder: those make way for one junction per skill.
    await mkdir(directory, { recursive: true });
    await symlink(skills, join(directory, "skills"), "junction");
    await symlink(skills, join(directory, "commands"), "junction");
    await mkdir(join(skills, "brein-mensen"), { recursive: true });
    await mkdir(join(skills, "eigen"), { recursive: true });
    await host.setEngineGlobalContext({
      instructions: "# Mijn voorkeuren\n",
      skills: { "brein-mensen": join(skills, "brein-mensen"), eigen: join(skills, "eigen") },
      commands: { onthoud: "---\ndescription: Onthoud\n---\nONTHOUD\n" },
      agents: { agent: "---\ndescription: Agent\nmode: primary\n---\nAGENT\n" },
    });
    assert.equal(await readFile(join(directory, "AGENTS.md"), "utf8"), "# Mijn voorkeuren\n");
    assert.equal((await lstat(join(directory, "skills"))).isDirectory(), true);
    assert.equal(existsSync(join(directory, "commands")), false);
    assert.equal(await realpath(join(directory, "skills", "brein-mensen")), await realpath(join(skills, "brein-mensen")));
    assert.equal(await realpath(join(directory, "skills", "eigen")), await realpath(join(skills, "eigen")));
    assert.equal(await readFile(join(directory, "command", "onthoud.md"), "utf8"), "---\ndescription: Onthoud\n---\nONTHOUD\n");
    assert.equal(await readFile(join(directory, "agent", "agent.md"), "utf8"), "---\ndescription: Agent\nmode: primary\n---\nAGENT\n");
    // A skill, command or agent that is no longer given goes; a stray real folder in skills/ stays.
    await mkdir(join(directory, "skills", "handmatig"));
    await host.setEngineGlobalContext({ instructions: null, skills: { eigen: join(skills, "eigen") }, commands: {}, agents: {} });
    assert.equal(existsSync(join(directory, "AGENTS.md")), false);
    assert.equal(existsSync(join(directory, "skills", "brein-mensen")), false);
    assert.equal(existsSync(join(directory, "skills", "eigen")), true);
    assert.equal(existsSync(join(directory, "skills", "handmatig")), true);
    assert.equal(existsSync(join(directory, "command", "onthoud.md")), false);
    assert.equal(existsSync(join(directory, "agent", "agent.md")), false);
  } finally {
    sseClient?.end();
    engine.closeAllConnections();
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: a workspace made a moment ago is followed before its first turn, not at the next reconcile", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-follow-"));
  const first = join(root, "eerste");
  const fresh = join(root, "nieuw");
  await mkdir(first, { recursive: true });
  await mkdir(fresh, { recursive: true });
  const engine = await fakeEngine(new Map([["ses_new", { directory: fresh }]]));
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_1", path: first }]);
  const events: string[] = [];
  try {
    const host = await startHost(config, engine.url);
    // Nobody listens: nothing to follow.
    assert.equal(await host.followSessions("ws_1"), false);
    const stop = host.onSessionActivity((activity) => events.push(`${activity.workspaceId}:${activity.sessionId}:${activity.state}`));
    assert.equal(await host.followSessions("ws_1"), true);

    // A project made after the feed started, and its first turn right away (the e2e on a fast runner).
    config.workspaces.push({ id: "ws_2", name: "Nieuw", path: fresh, preset: "starter", workspaceType: "local" });
    const startedAt = Date.now();
    assert.equal(await host.followSessions("ws_2"), true);
    assert.ok(Date.now() - startedAt < 2_000, "followed now, not at the 5 s reconcile");
    assert.ok(engine.clients.get(fresh));
    // Both streams hear the turn; only the stream of the conversation's own workspace passes it on.
    engine.broadcast("session.execution.started", "ses_new");
    engine.broadcast("session.execution.succeeded", "ses_new");
    await until(() => events.length >= 2);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(events, ["ws_2:ses_new:running", "ws_2:ses_new:idle"]);
    assert.equal(await host.followSessions("ws_unknown"), false);
    stop();
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: a turn is activity of the workspace of its conversation's home, once, also with a workspace inside another", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-attribute-"));
  const personal = join(root, "Mijn agent");
  const nested = join(personal, "10 Projects", "Alfa");
  const loose = join(root, "Los");
  const worktree = join(root, "worktree");
  const elsewhere = join(root, "Elders");
  for (const folder of [nested, loose, worktree, elsewhere]) await mkdir(folder, { recursive: true });
  const engine = await fakeEngine(new Map<string, FakeSession>([
    ["ses_personal", { directory: personal }],
    ["ses_alfa", { directory: nested }],
    ["ses_loose", { directory: loose }],
    // A sub-task runs in a worktree; it belongs to its parent's home.
    ["ses_child", { directory: worktree, parentID: "ses_loose" }],
    ["ses_elsewhere", { directory: elsewhere }],
  ]));
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_personal", path: personal }, { id: "ws_alfa", path: nested }, { id: "ws_loose", path: loose }]);
  const events: string[] = [];
  const logs: string[] = [];
  try {
    // A conversation the app made has its home recorded: no engine read needed.
    await createV2SessionHomes(config, async () => { throw new Error("not read"); }).created("ses_personal", personal);
    const host = await startHost(config, engine.url, logs);
    const stop = host.onSessionActivity((activity) => events.push(`${activity.workspaceId}:${activity.sessionId}:${activity.state}:${activity.outcome ?? ""}`));
    for (const id of ["ws_personal", "ws_alfa", "ws_loose"]) assert.equal(await host.followSessions(id), true);
    assert.equal(engine.clients.size, 3);

    for (const session of ["ses_elsewhere", "ses_personal", "ses_alfa", "ses_loose", "ses_child"]) {
      engine.broadcast("session.execution.started", session);
      engine.broadcast("session.execution.succeeded", session);
    }
    await until(() => events.length >= 8 && engine.reads.has("ses_elsewhere"));
    await new Promise((resolve) => setTimeout(resolve, 150));
    const of = (session: string) => events.filter((event) => event.includes(`:${session}:`));
    assert.deepEqual(of("ses_personal"), ["ws_personal:ses_personal:running:", "ws_personal:ses_personal:idle:succeeded"]);
    // Inside the personal folder, yet its own workspace: the innermost, not the one around it.
    assert.deepEqual(of("ses_alfa"), ["ws_alfa:ses_alfa:running:", "ws_alfa:ses_alfa:idle:succeeded"]);
    assert.deepEqual(of("ses_loose"), ["ws_loose:ses_loose:running:", "ws_loose:ses_loose:idle:succeeded"]);
    assert.deepEqual(of("ses_child"), ["ws_loose:ses_child:running:", "ws_loose:ses_child:idle:succeeded"]);
    // Its home is no workspace's folder: no activity, and no warning (the home was read).
    assert.deepEqual(of("ses_elsewhere"), []);
    assert.equal(events.length, 8);
    assert.deepEqual(logs.filter((line) => line.startsWith("warn:")), []);
    // Three streams heard each event; the home was read once, and not at all when the app recorded it.
    assert.equal(engine.reads.get("ses_alfa"), 1);
    assert.equal(engine.reads.get("ses_personal"), undefined);
    assert.equal(await host.workspaceForSession("ses_alfa"), "ws_alfa");
    assert.equal(await host.workspaceForSession("ses_child"), "ws_loose");
    assert.equal(await host.workspaceForSession("ses_elsewhere"), null);

    // A later turn is attributed from the kept home: no new read.
    engine.broadcast("session.execution.started", "ses_alfa");
    engine.broadcast("session.execution.interrupted", "ses_alfa");
    await until(() => of("ses_alfa").length >= 4);
    assert.deepEqual(of("ses_alfa").slice(2), ["ws_alfa:ses_alfa:running:", "ws_alfa:ses_alfa:idle:interrupted"]);
    assert.equal(engine.reads.get("ses_alfa"), 1);

    // The home is kept, not the answer "no workspace": once that folder becomes a workspace, its turns count there.
    config.workspaces.push({ id: "ws_elsewhere", name: "Elders", path: elsewhere, preset: "starter", workspaceType: "local" });
    assert.equal(await host.followSessions("ws_elsewhere"), true);
    engine.broadcast("session.execution.started", "ses_elsewhere");
    await until(() => of("ses_elsewhere").length >= 1);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(of("ses_elsewhere"), ["ws_elsewhere:ses_elsewhere:running:"]);
    assert.equal(engine.reads.get("ses_elsewhere"), 1);
    stop();
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: a conversation that runs in the root of My agent for a project belongs to the project: its turns, its key and what runs", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-placed-"));
  const personal = join(root, "Mijn agent");
  const alfa = join(personal, "10 Projects", "Alfa");
  const beta = join(personal, "10 Projects", "Beta");
  for (const folder of [alfa, beta]) await mkdir(folder, { recursive: true });
  // Both projects' chats run in the root; the folder the engine names is the same for all of them.
  const engine = await fakeEngine(new Map<string, FakeSession>([
    ["ses_alfa", { directory: personal }],
    ["ses_beta", { directory: personal }],
    ["ses_agent", { directory: personal }],
    ["ses_forgotten", { directory: personal }],
  ]));
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_personal", path: personal }, { id: "ws_alfa", path: alfa }, { id: "ws_beta", path: beta }]);
  const events: string[] = [];
  try {
    // The server recorded the home when it made the chats, before the engine did (server.ts, placement).
    const homes = createV2SessionHomes(config, async () => { throw new Error("not read"); });
    await homes.created("ses_alfa", alfa);
    await homes.created("ses_beta", beta);
    await homes.created("ses_agent", personal);
    const host = await startHost(config, engine.url);
    const stop = host.onSessionActivity((activity) => events.push(`${activity.workspaceId}:${activity.sessionId}:${activity.state}`));
    for (const id of ["ws_personal", "ws_alfa", "ws_beta"]) assert.equal(await host.followSessions(id), true);
    // The key of a chat follows this answer (litellm: workspaceForSession), never the folder it runs in.
    assert.equal(await host.workspaceForSession("ses_alfa"), "ws_alfa");
    assert.equal(await host.workspaceForSession("ses_beta"), "ws_beta");
    assert.equal(await host.workspaceForSession("ses_agent"), "ws_personal");
    for (const session of ["ses_alfa", "ses_beta"]) {
      engine.broadcast("session.execution.started", session);
      engine.running.add(session);
    }
    await until(() => events.length >= 2);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(events.sort(), ["ws_alfa:ses_alfa:running", "ws_beta:ses_beta:running"]);
    // What runs is the project's, not My agent's, although everything runs in My agent's folder.
    assert.deepEqual(await host.runningSessions("ws_alfa"), ["ses_alfa"]);
    assert.deepEqual(await host.runningSessions("ws_beta"), ["ses_beta"]);
    assert.deepEqual(await host.runningSessions("ws_personal"), []);
    // Known limit (spec BG-4): a chat in the root whose home was never recorded is My agent's, as its folder says.
    assert.equal(await host.workspaceForSession("ses_forgotten"), "ws_personal");
    stop();
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: a workspace whose folder is missing at first matches its conversations once the folder is there", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-missing-"));
  const drive = join(root, "schijf");
  // The workspace is reached through a link that is not there yet (a drive not mounted).
  const project = join(root, "koppeling", "Project");
  const other = join(root, "Ander");
  await mkdir(other, { recursive: true });
  const engine = await fakeEngine(new Map<string, FakeSession>([
    ["ses_other", { directory: other }],
    // The engine names the folder by its real path, not by the link.
    ["ses_project", { directory: join(drive, "Project") }],
  ]));
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_project", path: project }, { id: "ws_other", path: other }]);
  const events: string[] = [];
  try {
    const host = await startHost(config, engine.url);
    const stop = host.onSessionActivity((activity) => events.push(`${activity.workspaceId}:${activity.sessionId}:${activity.state}`));
    for (const id of ["ws_project", "ws_other"]) assert.equal(await host.followSessions(id), true);
    // Compares the missing folder first: it cannot be resolved now.
    assert.equal(await host.workspaceForSession("ses_other"), "ws_other");

    await mkdir(join(drive, "Project"), { recursive: true });
    await symlink(drive, join(root, "koppeling"), "junction");
    engine.broadcast("session.execution.started", "ses_project");
    engine.broadcast("session.execution.succeeded", "ses_project");
    await until(() => events.length >= 2);
    assert.deepEqual(events, ["ws_project:ses_project:running", "ws_project:ses_project:idle"]);
    engine.running.add("ses_project");
    assert.deepEqual(await host.runningSessions("ws_project"), ["ses_project"]);
    stop();
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: a home that could not be read is tried again, and a failed lookup does not hide the conversation for good", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-retry-"));
  const project = join(root, "Project");
  const other = join(root, "Ander");
  await mkdir(project, { recursive: true });
  await mkdir(other, { recursive: true });
  const sessions = new Map<string, FakeSession>([
    // The engine stumbles once (a restart): the retry still finds the home, nothing is lost.
    ["ses_once", { directory: project, failures: 1 }],
    // The engine fails every try of the first lookup.
    ["ses_flaky", { directory: project, failures: 3 }],
  ]);
  const engine = await fakeEngine(sessions);
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_project", path: project }, { id: "ws_other", path: other }]);
  const events: string[] = [];
  const logs: string[] = [];
  try {
    const host = await startHost(config, engine.url, logs);
    const stop = host.onSessionActivity((activity) => events.push(`${activity.workspaceId}:${activity.sessionId}:${activity.state}`));
    for (const id of ["ws_project", "ws_other"]) assert.equal(await host.followSessions(id), true);

    engine.broadcast("session.execution.started", "ses_once");
    engine.broadcast("session.execution.succeeded", "ses_once");
    engine.broadcast("session.execution.started", "ses_flaky");
    engine.broadcast("session.execution.failed", "ses_flaky");
    await until(() => events.length >= 3, 150);
    // ses_flaky's start waited for every try and is not passed on; the failure was not kept, so
    // its end, queued behind it, read the home again and is heard. Per conversation the order holds.
    assert.deepEqual(events, ["ws_project:ses_once:running", "ws_project:ses_once:idle", "ws_project:ses_flaky:idle"]);
    // The event whose workspace stayed unknown leaves a trace, once, not once per stream.
    const warnings = logs.filter((line) => line.startsWith("warn:"));
    assert.equal(warnings.length, 1);
    assert.match(warnings[0] ?? "", /home folder could not be read.*ses_flaky.*HTTP 500/);
    assert.equal(engine.reads.get("ses_flaky"), 4);

    // From now on the home is kept: the next turn is heard whole, without another read.
    engine.broadcast("session.execution.started", "ses_flaky");
    engine.broadcast("session.execution.succeeded", "ses_flaky");
    await until(() => events.length >= 5);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.deepEqual(events.slice(3), ["ws_project:ses_flaky:running", "ws_project:ses_flaky:idle"]);
    assert.equal(engine.reads.get("ses_flaky"), 4);
    stop();
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: running sessions are those whose home is the workspace's folder, whatever the engine answers per folder", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-running-"));
  const personal = join(root, "Mijn agent");
  const nested = join(personal, "10 Projects", "Alfa");
  const loose = join(root, "Los");
  const worktree = join(root, "worktree");
  const elsewhere = join(root, "Elders");
  for (const folder of [nested, loose, worktree, elsewhere]) await mkdir(folder, { recursive: true });
  const sessions = new Map<string, FakeSession>([
    ["ses_personal", { directory: personal }],
    ["ses_alfa", { directory: nested }],
    ["ses_loose", { directory: loose }],
    ["ses_child", { directory: worktree, parentID: "ses_loose" }],
    ["ses_elsewhere", { directory: elsewhere }],
    // Its record cannot be read, twice.
    ["ses_unreadable", { directory: loose, failures: 2 }],
    ["ses_nofolder", { directory: null }],
  ]);
  const engine = await fakeEngine(sessions);
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_personal", path: personal }, { id: "ws_alfa", path: nested }, { id: "ws_loose", path: loose }]);
  const logs: string[] = [];
  try {
    const host = await startHost(config, engine.url, logs);
    const all = async () => Object.fromEntries(await Promise.all(["ws_personal", "ws_alfa", "ws_loose"].map(async (id) => [id, (await host.runningSessions(id))?.sort()] as const)));

    // One running turn, in the workspace inside the personal folder: only that workspace is busy.
    engine.running.add("ses_alfa");
    assert.deepEqual(await all(), { ws_personal: [], ws_alfa: ["ses_alfa"], ws_loose: [] });

    // A sub-task counts with its parent's workspace; a home that is no workspace counts nowhere.
    engine.running.add("ses_child");
    engine.running.add("ses_elsewhere");
    engine.running.add("ses_personal");
    assert.deepEqual(await all(), { ws_personal: ["ses_personal"], ws_alfa: ["ses_alfa"], ws_loose: ["ses_child"] });

    // A running conversation whose home cannot be read counts everywhere: waiting longer is safer
    // than committing while it may still write. The failure is logged once, not per workspace.
    // The question is not held up: one read for all workspaces together, no tries with pauses.
    engine.running.add("ses_unreadable");
    let asked = Date.now();
    assert.deepEqual(await all(), {
      ws_personal: ["ses_personal", "ses_unreadable"], ws_alfa: ["ses_alfa", "ses_unreadable"], ws_loose: ["ses_child", "ses_unreadable"],
    });
    assert.ok(Date.now() - asked < 200, "no pauses between tries");
    assert.equal(engine.reads.get("ses_unreadable"), 1);
    assert.equal(logs.filter((line) => line.startsWith("warn:") && line.includes("ses_unreadable")).length, 1);
    // Every question reads it again (one read); once its home can be read, it counts only where it belongs.
    asked = Date.now();
    assert.deepEqual((await all()).ws_alfa, ["ses_alfa", "ses_unreadable"]);
    assert.ok(Date.now() - asked < 200, "no pauses between tries");
    assert.equal(engine.reads.get("ses_unreadable"), 2);
    assert.deepEqual(await all(), { ws_personal: ["ses_personal"], ws_alfa: ["ses_alfa"], ws_loose: ["ses_child", "ses_unreadable"] });
    assert.equal(engine.reads.get("ses_unreadable"), 3);
    assert.equal(logs.filter((line) => line.startsWith("warn:") && line.includes("ses_unreadable")).length, 1);

    // A record the engine gives without a folder is an answer: it belongs to no workspace, at once.
    engine.running.add("ses_nofolder");
    assert.deepEqual(await all(), { ws_personal: ["ses_personal"], ws_alfa: ["ses_alfa"], ws_loose: ["ses_child", "ses_unreadable"] });
    assert.equal(engine.reads.get("ses_nofolder"), 1);
    assert.deepEqual(logs.filter((line) => line.startsWith("warn:") && line.includes("ses_nofolder")), []);

    engine.running.clear();
    assert.deepEqual(await all(), { ws_personal: [], ws_alfa: [], ws_loose: [] });
    assert.equal(await host.runningSessions("ws_unknown"), null);
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: a conversation whose home stays unreadable counts as running for 10 minutes from its first failure, logged once", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-unreadable-"));
  const project = join(root, "Project");
  const other = join(root, "Ander");
  for (const folder of [project, other]) await mkdir(folder, { recursive: true });
  const sessions = new Map<string, FakeSession>([["ses_lost", { directory: project, failures: 1_000 }]]);
  const engine = await fakeEngine(sessions);
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_project", path: project }, { id: "ws_other", path: other }]);
  const logs: string[] = [];
  let clock = 1_000_000;
  try {
    const host = await startHost(config, engine.url, logs, () => clock);
    const both = () => Promise.all([host.runningSessions("ws_project"), host.runningSessions("ws_other")]);
    engine.running.add("ses_lost");

    assert.deepEqual(await both(), [["ses_lost"], ["ses_lost"]]);
    // A failed read later on does not move the start of the term.
    clock += 10 * 60_000 - 1;
    assert.deepEqual(await both(), [["ses_lost"], ["ses_lost"]]);
    // Ten minutes after its first failure it no longer keeps every workspace busy.
    clock += 1;
    assert.deepEqual(await both(), [[], []]);
    assert.equal(engine.reads.get("ses_lost"), 3);
    // One warning for the whole time, not one per question.
    assert.equal(logs.filter((line) => line.startsWith("warn:") && line.includes("ses_lost")).length, 1);
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("host: running sessions asked for several workspaces together cost one engine request; a later question asks again", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-active-"));
  const brain = join(root, "Mijn agent");
  const folders = Array.from({ length: 10 }, (_, index) => join(brain, "10 Projects", `Werkmap ${index}`));
  for (const folder of folders) await mkdir(folder, { recursive: true });
  const sessions = new Map<string, FakeSession>([["ses_work", { directory: folders[3] ?? brain }]]);
  const engine = await fakeEngine(sessions);
  const restore = isolateEnvironment();
  const workspaces = [{ id: "ws_brain", path: brain }, ...folders.map((path, index) => ({ id: `ws_${index}`, path }))];
  const config = testConfig(root, workspaces);
  try {
    const host = await startHost(config, engine.url);
    const together = () => Promise.all(workspaces.map((workspace) => host.runningSessions(workspace.id)));

    // Eleven workspaces, one question to the engine.
    assert.deepEqual((await together()).flat(), []);
    assert.equal(engine.activeRequests(), 1);
    engine.running.add("ses_work");
    assert.deepEqual((await together()).flat(), ["ses_work"]);
    assert.equal(engine.activeRequests(), 2);
    // A settled answer is not reused: a question after it sees what changed since.
    engine.running.clear();
    assert.deepEqual(await host.runningSessions("ws_3"), []);
    assert.equal(engine.activeRequests(), 3);
  } finally {
    engine.close();
    restore();
    await rm(root, { recursive: true, force: true });
  }
});

test("the hooks' MCP entries for a workspace's folder: none without hooks, the hook's when it gives them, none when it fails", async () => {
  assert.deepEqual(await downstreamEngineMcp("ws_a", "/folder"), {});
  const seen: Array<{ workspaceId: string; directory: string }> = [];
  setDownstreamServerHooks({ engineMcp: (input) => {
    seen.push(input);
    return input.workspaceId === "ws_off" ? {} : { my_notion: { type: "remote", url: "https://mcp.example.test/mcp", enabled: true } };
  } });
  assert.deepEqual(await downstreamEngineMcp("ws_a", "/folder"), { my_notion: { type: "remote", url: "https://mcp.example.test/mcp", enabled: true } });
  assert.deepEqual(await downstreamEngineMcp("ws_off", "/folder"), {});
  assert.deepEqual(seen, [{ workspaceId: "ws_a", directory: "/folder" }, { workspaceId: "ws_off", directory: "/folder" }]);
  // A connection that cannot be decided is not registered: a failing hook, sync or async, gives none.
  setDownstreamServerHooks({ engineMcp: () => { throw new Error("store unreadable"); } });
  assert.deepEqual(await downstreamEngineMcp("ws_a", "/folder"), {});
  setDownstreamServerHooks({ engineMcp: async () => { throw new Error("store unreadable"); } });
  assert.deepEqual(await downstreamEngineMcp("ws_a", "/folder"), {});
});

test("a hooks module with an MCP hook that is not a function is rejected", async () => {
  const dir = await mkdtemp(join(tmpdir(), "downstream-hooks-mcp-"));
  try {
    const good = join(dir, "good.mjs");
    await writeFile(good, "export default () => ({ engineMcp: async () => ({}) });\n");
    assert.equal(typeof (await loadDownstreamServerHooks({ OPENWORK_SERVER_HOOKS: good }))?.engineMcp, "function");
    await mkdir(join(dir, "bad"));
    const bad = join(dir, "bad", "bad.mjs");
    await writeFile(bad, "export default () => ({ engineMcp: true });\n");
    await assert.rejects(loadDownstreamServerHooks({ OPENWORK_SERVER_HOOKS: bad }), /invalid hooks/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("host: syncEngineMcp reaches the engine's known folders, and does nothing while the engine is not running", async () => {
  const root = await mkdtemp(join(tmpdir(), "downstream-host-sync-"));
  const folder = join(root, "project");
  await mkdir(folder, { recursive: true });
  const restore = isolateEnvironment();
  const config = testConfig(root, [{ id: "ws_1", path: folder }]);
  const calls: unknown[] = [];
  let running = false;
  let host: DownstreamServerHost | undefined;
  setDownstreamServerHooks({ start: async (next) => { host = next; } });
  try {
    await startDownstreamServerHooks({
      config, port: 0, markReloadPending: () => {},
      engine: {
        connection: () => running ? { url: "http://127.0.0.1:9", password: "pw" } : undefined, refreshProviders: async () => undefined,
        syncKnownMcp: async (input) => { calls.push(input); if (input?.servers?.includes("my_broken")) throw new Error("my_broken: removal failed"); },
      },
      logger: { log: () => {} },
    });
    assert.ok(host);
    await host.syncEngineMcp({ servers: ["my_notion"] });
    assert.deepEqual(calls, [], "no engine, nothing registered, nothing to do");
    running = true;
    await host.syncEngineMcp({ workspaceId: "ws_1", servers: ["my_notion"], reconnect: ["my_notion"] });
    await host.syncEngineMcp({ servers: ["my_notion"] });
    assert.deepEqual(calls, [{ workspaceId: "ws_1", servers: ["my_notion"], reconnect: ["my_notion"] }, { servers: ["my_notion"] }]);
    await assert.rejects(host.syncEngineMcp({ servers: ["my_broken"] }), /my_broken/);
  } finally {
    restore();
    await rm(root, { recursive: true, force: true });
  }
});
