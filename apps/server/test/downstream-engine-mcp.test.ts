import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setDownstreamServerHooks } from "../src/downstream-hooks.js";
import { createEngineV2Preview } from "../src/engine-v2-preview.js";
import { writeRuntimeOpencodeConfig } from "../src/runtime-opencode-config-store.js";
import type { ServerConfig } from "../src/types.js";

// What the downstream hooks give a workspace's folder (docs/bonzaiwork/specs/personal-connections, plan §2.3),
// exercised at the real preview/reconciliation boundary without a model, an MCP transport or a window. Its own file:
// the upstream reconciliation test stays as it is.

async function isolatedPreviewEnvironment(engineMode: string) {
  const root = await mkdtemp(join(tmpdir(), "openwork-v2-mcp-reconcile-"));
  const binary = join(root, "fake-engine");
  const environment = {
    HOME: root,
    XDG_CONFIG_HOME: join(root, "config"),
    XDG_DATA_HOME: join(root, "data"),
    XDG_STATE_HOME: join(root, "state"),
    XDG_CACHE_HOME: join(root, "cache"),
    OPENWORK_RUNTIME_DB: join(root, "runtime.sqlite"),
    OPENWORK_OPENCODE2_BIN: binary,
    OPENWORK_ENGINE_V2_PREVIEW: engineMode,
  };
  const previous = new Map(Object.keys(environment).map(key => [key, process.env[key]]));
  Object.assign(process.env, environment);
  const config: ServerConfig = {
    host: "127.0.0.1", port: 0, token: "test", hostToken: "host-test", configPath: join(root, "server.json"),
    approval: { mode: "auto", timeoutMs: 1000 }, corsOrigins: [], workspaces: [], authorizedRoots: [], readOnly: false,
    startedAt: Date.now(), tokenSource: "generated", hostTokenSource: "generated", logFormat: "json", logRequests: false,
  };
  const restore = async () => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(root, { recursive: true, force: true });
  };
  return { root, binary, environment, config, restore };
}

// The same boundary with a fake engine that, like the real one, keeps its registrations per folder (spec M-1).
const folderEngine = `#!${process.execPath}
const registered = new Map();
const mutations = [];
const server = Bun.serve({ hostname: "127.0.0.1", port: 0, async fetch(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const folder = url.searchParams.get("location[directory]") ?? "";
  if (path === "/api/info") return Response.json({ version: "2.0.26", pid: process.pid });
  if (path === "/api/model") return Response.json({ data: [] });
  if (path === "/test/mutations") return Response.json(mutations);
  if (path === "/api/mcp") return Response.json({ data: [...registered.keys()].filter(key => key.startsWith(folder + "|")).map(key => ({ name: key.slice(folder.length + 1), status: { status: "connected" } })) });
  const name = decodeURIComponent(path.split("/").at(-1));
  if (path.startsWith("/api/experimental/mcp/") && request.method === "PUT") {
    const body = await request.json();
    mutations.push({ method: "PUT", folder, name, config: body.config });
    registered.set(folder + "|" + name, body.config);
    return new Response(null, { status: 204 });
  }
  if (path.startsWith("/api/experimental/mcp/") && request.method === "DELETE") {
    if (name === "my_stuck") return new Response(null, { status: 500 });
    mutations.push({ method: "DELETE", folder, name });
    registered.delete(folder + "|" + name);
    return new Response(null, { status: 204 });
  }
  return new Response(null, { status: 404 });
}});
console.log("server listening on http://127.0.0.1:" + server.port);
`;

test("a hook's entries are registered per folder, removed when the hook stops giving them, and never replace a workspace's own entry", async () => {
  const { root, binary, environment, config, restore } = await isolatedPreviewEnvironment("sidecar");
  const preview = createEngineV2Preview({ config, deferStart: true });
  const remote = (url: string) => ({ type: "remote", url, enabled: true });
  const central = remote("https://central.example.test/mcp");
  // Which workspaces have turned each name off, the way the connections hook decides.
  const off = new Map<string, Set<string>>([["ws_b", new Set(["my_notion"])]]);
  try {
    await mkdir(environment.XDG_CONFIG_HOME);
    await writeFile(binary, folderEngine, { mode: 0o700 });
    setDownstreamServerHooks({ engineMcp: ({ workspaceId }) => Object.fromEntries(
      ["my_notion", "my_linear", "my_stuck"].filter(name => !off.get(workspaceId)?.has(name)).map(name => [name, name === "my_linear" ? remote("https://linear.example.test/mcp") : central]),
    ) });
    // ws_a has an entry of its own with a hook name's spelling: its own wins.
    await writeRuntimeOpencodeConfig(config, "ws_a", () => ({ mcp: { my_linear: remote("https://own.example.test/mcp"), own: remote("https://own.example.test/other") } }));
    await preview.setEnabled(true);
    const deadline = Date.now() + 10_000;
    while (!preview.status().running && !preview.status().lastError && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(preview.status().running, true, preview.status().lastError);
    const connection = preview.connection();
    assert.ok(connection);
    const mutations = async (): Promise<Array<{ method: string; folder: string; name: string; config?: unknown }>> => (await fetch(`${connection.url}/test/mutations`, { headers: {
      authorization: `Basic ${Buffer.from(`${connection.username}:${connection.password}`).toString("base64")}`,
    } })).json();
    const folderA = join(root, "a");
    const folderB = join(root, "b");
    await preview.syncWorkspaceMcp("ws_a", folderA);
    await preview.syncWorkspaceMcp("ws_b", folderB);
    const registrations = (await mutations()).filter(entry => entry.method === "PUT");
    const inFolder = (folder: string) => registrations.filter(entry => entry.folder === folder).map(entry => entry.name).sort();
    assert.deepEqual(inFolder(folderA), ["my_linear", "my_notion", "my_stuck", "own"]);
    assert.deepEqual(inFolder(folderB), ["my_linear", "my_stuck"], "a project that turned my_notion off does not get it");
    assert.deepEqual(registrations.find(entry => entry.folder === folderA && entry.name === "my_linear")?.config, { type: "remote", url: "https://own.example.test/mcp", headers: {} }, "the workspace's own entry wins over the hook's");
    assert.deepEqual(registrations.find(entry => entry.folder === folderB && entry.name === "my_linear")?.config, { type: "remote", url: "https://linear.example.test/mcp", headers: {} });

    // Turning it off in A: only A's registration of that name goes, and only the named connection is reported.
    off.set("ws_a", new Set(["my_notion"]));
    const before = (await mutations()).length;
    await preview.syncKnownMcp({ workspaceId: "ws_a", servers: ["my_notion"] });
    assert.deepEqual((await mutations()).slice(before), [{ method: "DELETE", folder: folderA, name: "my_notion" }]);

    // The known folders of one workspace only; another workspace's folder is not asked.
    off.set("ws_b", new Set(["my_notion", "my_linear"]));
    const second = (await mutations()).length;
    await preview.syncKnownMcp({ workspaceId: "ws_a", servers: ["my_linear"] });
    assert.equal((await mutations()).length, second, "ws_b's folder was not touched by a change asked for ws_a");
    await preview.syncKnownMcp({ servers: ["my_linear"] });
    assert.deepEqual((await mutations()).slice(second), [{ method: "DELETE", folder: folderB, name: "my_linear" }], "all folders: B loses my_linear; A keeps its own entry");

    // The engine refusing a removal is said for that name, and not for others.
    off.set("ws_a", new Set(["my_notion", "my_stuck"]));
    await assert.rejects(preview.syncKnownMcp({ workspaceId: "ws_a", servers: ["my_stuck"] }), /my_stuck: OpenCode v2 MCP removal failed \(500\)/);
    await preview.syncKnownMcp({ workspaceId: "ws_a", servers: ["my_notion"] });

    // Everyone back on, then a hook that stops answering: every connection it gave goes, and a connection that cannot be decided is not registered.
    off.clear();
    await preview.syncKnownMcp({ servers: ["my_notion", "my_linear"] });
    setDownstreamServerHooks({ engineMcp: () => { throw new Error("store unreadable"); } });
    const third = (await mutations()).length;
    await preview.syncKnownMcp({ servers: ["my_notion", "my_linear"] });
    const removed = (await mutations()).slice(third).filter(entry => entry.method === "DELETE").map(entry => `${entry.folder === folderA ? "a" : "b"}:${entry.name}`).sort();
    assert.deepEqual(removed, ["a:my_notion", "b:my_linear", "b:my_notion"], "a workspace's own entries (a:own, a:my_linear) are not the hook's to remove");
  } finally {
    setDownstreamServerHooks(null);
    await preview.stop();
    await restore();
  }
});
