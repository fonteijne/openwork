import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { setDownstreamServerHooks, type DownstreamServerHooks } from "../src/downstream-hooks.js";
import { createV2SessionHomes } from "../src/opencode-v2-session-home.js";
import { proxyOpencodeV2Request } from "../src/server.js";
import type { ServerConfig, WorkspaceInfo } from "../src/types.js";

// A conversation that runs in the root of My agent while it belongs to a project (docs/bonzaiwork/specs/project-chat-root/):
// what the proxy does at creation, with the engine's own events, with forks, with PATCH and before a turn. The engine
// is a stand-in with the facts measured on the pinned one (scripts/bonzaiwork/spikes/brains/root-first-probe.mjs).

afterEach(() => setDownstreamServerHooks(null));

type Recorded = { method: string; path: string; body: unknown; homeAtRequest?: string | null };
type Frame = Record<string, unknown>;

/** Native sessions by id; every request is recorded. `onCreate` runs while the creation request is open. */
async function standInEngine(options: { onCreate?: (id: string, push: (frame: Frame) => void) => Promise<void> } = {}) {
  const sessions = new Map<string, Record<string, unknown>>();
  const requests: Recorded[] = [];
  const streams = new Set<ReadableStreamDefaultController<Uint8Array>>();
  const encoder = new TextEncoder();
  const push = (frame: Frame) => { for (const stream of streams) stream.enqueue(encoder.encode(`data: ${JSON.stringify(frame)}\n\n`)); };
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, idleTimeout: 0, async fetch(request) {
    const url = new URL(request.url);
    const text = await request.text();
    const body: unknown = text ? JSON.parse(text) : null;
    requests.push({ method: request.method, path: url.pathname, body });
    if (url.pathname === "/api/event") {
      return new Response(new ReadableStream<Uint8Array>({ start(controller) { streams.add(controller); controller.enqueue(encoder.encode(": open\n\n")); } }), { headers: { "content-type": "text/event-stream" } });
    }
    if (request.method === "POST" && url.pathname === "/api/session" && typeof body === "object" && body !== null) {
      const input: Record<string, unknown> = Object.fromEntries(Object.entries(body));
      const id = typeof input.id === "string" ? input.id : `ses_engine_${sessions.size}`;
      const info = { id, title: "", location: input.location, ...(input.permissions ? { permissions: input.permissions } : {}) };
      sessions.set(id, info);
      await options.onCreate?.(id, push);
      return Response.json({ data: info });
    }
    const one = /^\/api\/session\/([^/]+)$/.exec(url.pathname);
    if (one?.[1] && request.method === "GET") {
      const found = sessions.get(decodeURIComponent(one[1]));
      return found ? Response.json({ data: found }) : new Response(null, { status: 404 });
    }
    if (one?.[1] && request.method === "PATCH") return Response.json({ data: { ...sessions.get(decodeURIComponent(one[1])), ...(typeof body === "object" ? body : {}) } });
    if (url.pathname === "/api/mcp") return Response.json({ data: [] });
    if (url.pathname.includes("/instructions/entries/")) return new Response(null, { status: 204 });
    if (/\/prompt$/.test(url.pathname)) return new Response(null, { status: 204 });
    return new Response(null, { status: 404 });
  } });
  return {
    url: `http://127.0.0.1:${server.port}`, sessions, requests, push,
    stop: () => { for (const stream of streams) { try { stream.close(); } catch { /* already closed */ } } server.stop(true); },
  };
}

async function profile(run: (paths: { root: string; alpha: string; beta: string; config: ServerConfig }) => Promise<void>) {
  const base = await mkdtemp(join(tmpdir(), "openwork-v2-placement-"));
  const previous = { runtime: process.env.OPENWORK_RUNTIME_DB, v1: process.env.OPENCODE_DB };
  process.env.OPENWORK_RUNTIME_DB = join(base, "runtime.sqlite");
  process.env.OPENCODE_DB = ":memory:";
  const root = join(base, "My agent");
  const alpha = join(root, "10 Projects", "Alpha");
  const beta = join(root, "10 Projects", "Beta");
  await mkdir(alpha, { recursive: true });
  await mkdir(beta, { recursive: true });
  const config: ServerConfig = {
    host: "127.0.0.1", port: 0, token: "test", hostToken: "host-test", configPath: join(base, "server.json"),
    approval: { mode: "auto", timeoutMs: 1000 }, corsOrigins: [], workspaces: [], authorizedRoots: [], readOnly: false,
    startedAt: Date.now(), tokenSource: "generated", hostTokenSource: "generated", logFormat: "json", logRequests: false,
  };
  try { await run({ root, alpha, beta, config }); }
  finally {
    if (previous.runtime === undefined) delete process.env.OPENWORK_RUNTIME_DB; else process.env.OPENWORK_RUNTIME_DB = previous.runtime;
    if (previous.v1 === undefined) delete process.env.OPENCODE_DB; else process.env.OPENCODE_DB = previous.v1;
    await rm(base, { recursive: true, force: true });
  }
}

const workspace = (id: string, path: string): WorkspaceInfo => ({ id, name: id, path, preset: "starter", workspaceType: "local" });
const RULES = [{ action: "read", resource: "*", effect: "deny" as const }, { action: "bonzaiwork.scope", resource: "10 Projects/Alpha", effect: "allow" as const }];

/** The hooks of a personal build with the flag on: project workspaces start in the root, with the rules above. */
function placingHooks(root: string, alpha: string, extra: Partial<DownstreamServerHooks> = {}): DownstreamServerHooks {
  return {
    sessionPlacement: async (target) => target.path === alpha ? { directory: root, permissions: RULES } : null,
    sessionContext: async ({ workspace: target, directory }) => directory === root && target.path === alpha ? "CONTEXT-OF-ALPHA" : null,
    managesSessionRules: () => true,
    ...extra,
  };
}

async function call(config: ServerConfig, engine: { url: string }, target: WorkspaceInfo, method: string, path: string, body?: unknown, warnings: string[] = []) {
  const url = new URL(`http://openwork.test/workspace/${target.id}/opencode2${path}`);
  return proxyOpencodeV2Request({
    actor: { type: "host" }, config, url, workspace: target, proxyPath: `/opencode2${path}`,
    request: new Request(url, { method, ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) }),
    connection: { url: engine.url, username: "opencode", password: "test" },
    logWarning: (message) => warnings.push(message),
  });
}

/** Reads SSE frames from a response until `count` came or the time is up. */
async function frames(response: Response, count: number, timeoutMs = 1500): Promise<Frame[]> {
  const reader = response.body?.getReader();
  assert.ok(reader);
  const decoder = new TextDecoder();
  const found: Frame[] = [];
  let buffer = "";
  const deadline = Date.now() + timeoutMs;
  while (found.length < count && Date.now() < deadline) {
    const chunk = await Promise.race([reader.read(), Bun.sleep(deadline - Date.now()).then(() => null)]);
    if (!chunk || chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
      const data = buffer.slice(0, end).split("\n").find((line) => line.startsWith("data:"));
      buffer = buffer.slice(end + 2);
      if (data) { try { found.push(JSON.parse(data.slice(5))); } catch { /* a comment or a partial frame */ } }
    }
  }
  void reader.cancel().catch(() => undefined);
  return found;
}

const created = (id: string, directory: string): Frame => ({ type: "session.created", location: { directory }, data: { sessionID: id, location: { directory } } });

test("a placed conversation: the server picks the id and records the home before the engine creates it", async () => {
  await profile(async ({ config, root, alpha }) => {
    const homes = createV2SessionHomes(config, async () => null);
    let homeWhenEngineSawIt: string | null = null;
    const engine = await standInEngine({ onCreate: async (id) => { homeWhenEngineSawIt = await homes.stored(id); } });
    setDownstreamServerHooks(placingHooks(root, alpha));
    try {
      const response = await call(config, engine, workspace("alpha", alpha), "POST", "/api/session", {
        model: { providerID: "litellm", id: "m" }, id: "ses_chosen_by_client", location: { directory: "/somewhere/else" },
        permissions: [], metadata: { home: "/not/the/home" },
      });
      assert.equal(response.status, 200);
      const sent = engine.requests.find((request) => request.method === "POST" && request.path === "/api/session")?.body;
      assert.ok(typeof sent === "object" && sent !== null);
      const body: Record<string, unknown> = Object.fromEntries(Object.entries(sent));
      assert.match(String(body.id), /^ses_[0-9a-f]{32}$/);
      assert.notEqual(body.id, "ses_chosen_by_client");
      assert.deepEqual(body.location, { directory: root });
      assert.deepEqual(body.permissions, RULES);
      assert.equal(body.metadata, undefined);
      assert.deepEqual(body.model, { providerID: "litellm", id: "m" });
      // The home was the project's when the engine received the creation, and it is still.
      assert.equal(homeWhenEngineSawIt, await homes.canonical(alpha));
      assert.equal(await homes.stored(String(body.id)), await homes.canonical(alpha));
      // The app sees a conversation of the project that runs elsewhere, like one moved to a worktree.
      const payload: { data: { openworkHomeDirectory?: string; location: { directory: string } } } = await response.json();
      assert.equal(payload.data.openworkHomeDirectory, await homes.canonical(alpha));
      assert.equal(payload.data.location.directory, root);
    } finally { engine.stop(); }
  });
});

test("without a placement the creation is exactly what it was: the workspace's own folder, no id, no rules", async () => {
  await profile(async ({ config, root, alpha, beta }) => {
    const engine = await standInEngine();
    try {
      for (const hooks of [null, placingHooks(root, alpha)] as const) {
        setDownstreamServerHooks(hooks);
        // Beta is no placed project; with no hooks nothing is placed anywhere.
        const target = hooks ? workspace("beta", beta) : workspace("alpha", alpha);
        const directory = hooks ? beta : alpha;
        engine.requests.length = 0;
        const response = await call(config, engine, target, "POST", "/api/session", { model: { providerID: "litellm", id: "m" }, title: "Hi" });
        assert.equal(response.status, 200);
        const sent = engine.requests.find((request) => request.path === "/api/session" && request.method === "POST")?.body;
        assert.deepEqual(sent, { model: { providerID: "litellm", id: "m" }, title: "Hi", location: { directory } });
      }
    } finally { engine.stop(); }
  });
});

test("a failing placement leaves the conversation in its workspace's folder and says so", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha, { sessionPlacement: async () => { throw new Error("no personal brain"); } }));
    try {
      const warnings: string[] = [];
      const response = await call(config, engine, workspace("alpha", alpha), "POST", "/api/session", { model: { providerID: "litellm", id: "m" } }, warnings);
      assert.equal(response.status, 200);
      assert.deepEqual(engine.requests.find((request) => request.path === "/api/session" && request.method === "POST")?.body, { model: { providerID: "litellm", id: "m" }, location: { directory: alpha } });
      assert.deepEqual(warnings, ["Conversation not placed: it starts in its workspace's folder"]);
    } finally { engine.stop(); }
  });
});

test("a sub-task is never placed: it is created where its parent is", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    try {
      await call(config, engine, workspace("alpha", alpha), "POST", "/api/session", { model: { providerID: "litellm", id: "m" }, parentID: "ses_parent" });
      const sent = engine.requests.find((request) => request.path === "/api/session" && request.method === "POST")?.body;
      assert.ok(typeof sent === "object" && sent !== null && !("id" in sent) && !("permissions" in sent));
    } finally { engine.stop(); }
  });
});

for (const order of ["after the answer", "before the answer"] as const) {
  test(`the engine's session.created, ${order}, names the root and does not take the conversation from its project`, async () => {
    await profile(async ({ config, root, alpha, beta }) => {
      const engine = await standInEngine({ onCreate: async (id, push) => { if (order === "before the answer") push(created(id, root)); } });
      setDownstreamServerHooks(placingHooks(root, alpha));
      const homes = createV2SessionHomes(config, async () => null);
      try {
        const projectStream = await call(config, engine, workspace("alpha", alpha), "GET", "/api/event");
        const agentStream = await call(config, engine, workspace("agent", root), "GET", "/api/event");
        const otherStream = await call(config, engine, workspace("beta", beta), "GET", "/api/event");
        const response = await call(config, engine, workspace("alpha", alpha), "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
        const id = String(((await response.json()) as { data: { id: string } }).data.id);
        if (order === "after the answer") engine.push(created(id, root));
        const [forProject, forAgent, forOther] = await Promise.all([frames(projectStream, 2), frames(agentStream, 1, 600), frames(otherStream, 1, 600)]);
        const seen = forProject.filter((frame) => frame.type === "session.created");
        assert.equal(seen.length, 1);
        const data = seen[0]?.data;
        assert.ok(typeof data === "object" && data !== null);
        assert.equal(Reflect.get(data, "openworkHomeDirectory"), await homes.canonical(alpha));
        // The app's stream is scoped to the project's folder, whatever the engine named.
        assert.deepEqual(seen[0]?.location, { directory: alpha });
        assert.deepEqual(forAgent, [], "My agent's own stream does not hear a conversation of a project");
        assert.deepEqual(forOther, []);
        assert.equal(await homes.stored(id), await homes.canonical(alpha));
      } finally { engine.stop(); }
    });
  });
}

test("the engine's session.created for a conversation nobody placed still makes the folder its home, as before", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    const homes = createV2SessionHomes(config, async () => null);
    try {
      const stream = await call(config, engine, workspace("agent", root), "GET", "/api/event");
      engine.push(created("ses_in_the_root", root));
      const heard = await frames(stream, 1);
      assert.equal(heard.length, 1);
      assert.equal(await homes.stored("ses_in_the_root"), await homes.canonical(root));
    } finally { engine.stop(); }
  });
});

test("a fork is the conversation of its source, also when its event comes before the answer to the fork request", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    const homes = createV2SessionHomes(config, async () => null);
    try {
      const made = await call(config, engine, workspace("alpha", alpha), "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
      const source = String(((await made.json()) as { data: { id: string } }).data.id);
      // The engine's fork: runs where its source runs, and says so as session.forked with the source as parentID.
      engine.sessions.set("ses_fork", { id: "ses_fork", title: "", location: { directory: root }, fork: { sessionID: source } });
      const stream = await call(config, engine, workspace("alpha", alpha), "GET", "/api/event");
      engine.push({ type: "session.forked", location: { directory: root }, data: { sessionID: "ses_fork", parentID: source } });
      const heard = await frames(stream, 1);
      assert.equal(heard.length, 1, "the project's stream hears its fork");
      assert.equal(await homes.stored("ses_fork"), await homes.canonical(alpha));
    } finally { engine.stop(); }
  });
});

test("the rules of a conversation cannot be changed through the proxy; its title can", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    try {
      const target = workspace("alpha", alpha);
      const made = await call(config, engine, target, "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
      const id = String(((await made.json()) as { data: { id: string } }).data.id);
      await assert.rejects(call(config, engine, target, "PATCH", `/api/session/${id}`, { permissions: [] }), { status: 403, code: "engine_permissions_managed" });
      assert.equal(engine.requests.filter((request) => request.method === "PATCH").length, 0);
      const renamed = await call(config, engine, target, "PATCH", `/api/session/${id}`, { title: "Renamed" });
      assert.equal(renamed.status, 200);
      assert.equal(engine.requests.filter((request) => request.method === "PATCH").length, 1);
    } finally { engine.stop(); }
  });
});

test("without placed conversations (no hook, or a hook that has placed none), a PATCH with rules goes through as it always did", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    try {
      // The flag-off hooks of a personal build place nothing and manage no rules.
      setDownstreamServerHooks(placingHooks(root, alpha, { sessionPlacement: async () => null, managesSessionRules: () => false }));
      const target = workspace("alpha", alpha);
      const made = await call(config, engine, target, "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
      const id = String(((await made.json()) as { data: { id: string } }).data.id);
      assert.equal((await call(config, engine, target, "PATCH", `/api/session/${id}`, { permissions: [] })).status, 200);
    } finally { engine.stop(); }
  });
});

test("before a turn the project's context goes in one instruction entry; a conversation in its own folder gets none", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    try {
      const target = workspace("alpha", alpha);
      const made = await call(config, engine, target, "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
      const placed = String(((await made.json()) as { data: { id: string } }).data.id);
      // An older conversation of the same project, in its own folder.
      engine.sessions.set("ses_old", { id: "ses_old", title: "", location: { directory: alpha } });
      const homes = createV2SessionHomes(config, async () => null);
      await homes.created("ses_old", alpha);
      for (const id of [placed, "ses_old"]) {
        engine.requests.length = 0;
        const prompt = await call(config, engine, target, "POST", `/api/session/${id}/prompt`, { text: "hi" });
        assert.equal(prompt.status, 204);
        const entries = engine.requests.filter((request) => request.method === "PUT" && request.path.includes("/instructions/entries/"));
        const keys = entries.map((request) => request.path.split("/").at(-1));
        assert.ok(keys.includes("openwork.context"), "the server's own entry is still set");
        if (id === placed) {
          assert.ok(keys.includes("downstream.context"));
          assert.deepEqual(entries.find((request) => request.path.endsWith("/downstream.context"))?.body, { value: "CONTEXT-OF-ALPHA" });
        } else assert.ok(!keys.includes("downstream.context"), "an older conversation in the project's folder gets no context");
      }
    } finally { engine.stop(); }
  });
});

test("a client cannot write the entry the hooks fill", async () => {
  await profile(async ({ config, root, alpha }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    try {
      const target = workspace("alpha", alpha);
      const made = await call(config, engine, target, "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
      const id = String(((await made.json()) as { data: { id: string } }).data.id);
      await assert.rejects(call(config, engine, target, "PUT", `/api/experimental/session/${id}/instructions/entries/downstream.context`, { value: "mine" }), { status: 403, code: "engine_instructions_managed" });
    } finally { engine.stop(); }
  });
});

test("a conversation of another project is not reachable through this project's workspace", async () => {
  await profile(async ({ config, root, alpha, beta }) => {
    const engine = await standInEngine();
    setDownstreamServerHooks(placingHooks(root, alpha));
    try {
      const made = await call(config, engine, workspace("alpha", alpha), "POST", "/api/session", { model: { providerID: "litellm", id: "m" } });
      const id = String(((await made.json()) as { data: { id: string } }).data.id);
      // Both projects' conversations run at the root; Beta's workspace is not its home.
      await assert.rejects(call(config, engine, workspace("beta", beta), "GET", `/api/session/${id}`), { status: 404, code: "session_not_found" });
      // The root being where it runs does not make it My agent's conversation.
      await assert.rejects(call(config, engine, workspace("agent", root), "GET", `/api/session/${id}`), { status: 404, code: "session_not_found" });
      assert.equal((await call(config, engine, workspace("alpha", alpha), "GET", `/api/session/${id}`)).status, 200);
    } finally { engine.stop(); }
  });
});
