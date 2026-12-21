import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createConnectionsHooks, type ConnectionsHooks, type ConnectionsHost } from "../src/hooks.ts";

let root: string;
let folders: Record<string, string>;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "pc-hooks-"));
  folders = { ws_a: join(root, "a"), ws_b: join(root, "b"), ws_c: join(root, "c") };
  for (const folder of Object.values(folders)) await mkdir(folder);
});
afterEach(() => rm(root, { recursive: true, force: true }));

type Sync = { workspaceId?: string; servers: readonly string[]; reconnect?: readonly string[] };
type Fake = { host: ConnectionsHost; syncs: Sync[]; logs: string[]; failSync: { on: boolean } };

function fakeHost(workspaces: Array<{ id: string; path: string }>, options: { readOnly?: boolean } = {}): Fake {
  const syncs: Sync[] = [];
  const logs: string[] = [];
  const failSync = { on: false };
  return {
    syncs, logs, failSync,
    host: {
      readOnly: options.readOnly === true,
      workspaces: () => workspaces,
      syncEngineMcp: async (input) => { syncs.push(input); if (failSync.on) throw new Error("engine said no"); },
      log: (_level, message, fields) => { logs.push(JSON.stringify({ message, fields })); },
    },
  };
}

async function started(options: { enabled?: boolean; workspaces?: Array<{ id: string; path: string }>; readOnly?: boolean } = {}) {
  const hooks = createConnectionsHooks({ enabled: options.enabled ?? true, stateDirectory: join(root, "state"), now: () => 1_000 });
  const fake = fakeHost(options.workspaces ?? Object.entries(folders).map(([id, path]) => ({ id, path })), { readOnly: options.readOnly });
  await hooks.start(fake.host);
  const call = async (method: string, path: string, body?: unknown) => {
    const route = hooks.routes.find((candidate) => candidate.method === method && matches(candidate.path, path));
    if (!route) throw new Error(`no route ${method} ${path}`);
    const params = paramsOf(route.path, path);
    const response = await route.handle(new Request(`http://local${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }), params);
    return { status: response.status, body: await response.json() };
  };
  return { hooks, fake, call };
}

function matches(pattern: string, path: string): boolean {
  return new RegExp(`^${pattern.replace(/:[A-Za-z]+/g, "([^/]+)")}$`).test(path);
}
function paramsOf(pattern: string, path: string): Record<string, string> {
  const keys = [...pattern.matchAll(/:([A-Za-z]+)/g)].map((match) => match[1] ?? "");
  const values = new RegExp(`^${pattern.replace(/:[A-Za-z]+/g, "([^/]+)")}$`).exec(path)?.slice(1) ?? [];
  return Object.fromEntries(keys.map((key, index) => [key, decodeURIComponent(values[index] ?? "")]));
}

const NOTION = { name: "notion", kind: "remote", url: "https://mcp.example.test/mcp" };
const engine = (hooks: ConnectionsHooks, workspaceId: string, directory = folders[workspaceId] ?? "") => hooks.engineMcp({ workspaceId, directory });

describe("the flag", () => {
  test("off by default: capabilities say so, every other route is feature_disabled, nothing is registered, the file is never read", async () => {
    await mkdir(join(root, "state"));
    await writeFile(join(root, "state", "personal-connections.json"), JSON.stringify({ version: 1, connections: { notion: { kind: "remote", url: "https://mcp.example.test/mcp", addedAt: 1 } }, off: {} }));
    const hooks = createConnectionsHooks({ stateDirectory: join(root, "state") });
    expect(hooks.enabled).toBe(false);
    const fake = fakeHost(Object.entries(folders).map(([id, path]) => ({ id, path })));
    await hooks.start(fake.host);
    const capabilities = await hooks.routes.find((route) => route.path.endsWith("/capabilities"))?.handle(new Request("http://local"), {});
    expect(await capabilities?.json()).toEqual({ personalConnections: false, suggestions: [] });
    for (const route of hooks.routes.filter((entry) => !entry.path.endsWith("/capabilities"))) {
      const response = await route.handle(new Request("http://local", { method: route.method, body: "{}" }), { name: "notion", workspaceId: "ws_a" });
      expect(response.status).toBe(404);
      expect((await response.json()).code).toBe("feature_disabled");
    }
    expect(await engine(hooks, "ws_a")).toEqual({});
    expect(fake.syncs).toEqual([]);
  });

  test("a change with the flag off never writes", async () => {
    const { call, hooks } = await started({ enabled: false });
    expect((await call("POST", "/bonzaiwork/connections", NOTION)).status).toBe(404);
    expect(await stat(join(root, "state", "personal-connections.json")).catch(() => null)).toBeNull();
    expect(hooks.enabled).toBe(false);
  });

  test("on: capabilities say so", async () => {
    const { call } = await started();
    expect((await call("GET", "/bonzaiwork/connections/capabilities")).body).toEqual({ personalConnections: true, suggestions: [] });
  });
});

describe("the connections a build suggests", () => {
  const SUGGESTED = [
    { name: "tickets", label: "Tickets", url: "https://mcp.example.test/tickets/mcp" },
    { name: "wiki", label: "Wiki", url: "https://mcp.example.test/wiki/mcp" },
  ];
  const capabilitiesOf = async (hooks: ConnectionsHooks) => (await hooks.routes.find((route) => route.path.endsWith("/capabilities"))?.handle(new Request("http://local"), {}))?.json();

  test("come with the capabilities, in order, with the flag on or off", async () => {
    const environment = { BONZAIWORK_SUGGESTED_CONNECTIONS: JSON.stringify(SUGGESTED) };
    for (const enabled of [true, false]) {
      const hooks = createConnectionsHooks({ enabled, stateDirectory: join(root, "state"), environment });
      expect(await capabilitiesOf(hooks)).toEqual({ personalConnections: enabled, suggestions: SUGGESTED });
    }
  });

  test("an unusable entry is dropped, and only the count reaches the log", async () => {
    const environment = { BONZAIWORK_SUGGESTED_CONNECTIONS: JSON.stringify([SUGGESTED[0], { name: "Bad Name", label: "Bad", url: "https://private.example.test/very-secret-path" }]) };
    const hooks = createConnectionsHooks({ enabled: false, stateDirectory: join(root, "state"), environment });
    const fake = fakeHost([]);
    await hooks.start(fake.host);
    expect((await capabilitiesOf(hooks)).suggestions).toEqual([SUGGESTED[0]]);
    expect(fake.logs.join("\n")).toContain('"ignored":1');
    expect(fake.logs.join("\n")).not.toContain("very-secret-path");
  });

  test("a suggestion is not a personal connection until it is added: nothing is stored or registered", async () => {
    const environment = { BONZAIWORK_SUGGESTED_CONNECTIONS: JSON.stringify(SUGGESTED) };
    const hooks = createConnectionsHooks({ enabled: true, stateDirectory: join(root, "state"), environment });
    await hooks.start(fakeHost(Object.entries(folders).map(([id, path]) => ({ id, path }))).host);
    expect(await engine(hooks, "ws_a")).toEqual({});
  });
});

describe("who may call what", () => {
  test("reads need the client token, every change the host token", async () => {
    const { hooks } = await started();
    const auth = (method: string, path: string) => hooks.routes.find((route) => route.method === method && route.path === path)?.auth;
    expect(auth("GET", "/bonzaiwork/connections")).toBe("client");
    expect(auth("GET", "/bonzaiwork/connections/capabilities")).toBe("client");
    for (const [method, path] of [["POST", "/bonzaiwork/connections"], ["PUT", "/bonzaiwork/connections/:name"], ["DELETE", "/bonzaiwork/connections/:name"], ["POST", "/bonzaiwork/connections/:name/reconnect"], ["PUT", "/bonzaiwork/connections/projects/:workspaceId/:name"]] as const) {
      expect(auth(method, path)).toBe("host-token");
    }
  });

  test("a read-only server reads but changes nothing", async () => {
    const { call } = await started({ readOnly: true });
    expect((await call("GET", "/bonzaiwork/connections")).status).toBe(200);
    for (const [method, path, body] of [["POST", "/bonzaiwork/connections", NOTION], ["DELETE", "/bonzaiwork/connections/notion", undefined]] as const) {
      const response = await call(method, path, body);
      expect(response.status).toBe(403);
      expect(response.body.code).toBe("read_only");
    }
  });
});

describe("add, list, edit, remove", () => {
  test("add saves, lists, and brings every folder up to date for that one connection", async () => {
    const { call, fake } = await started();
    const added = await call("POST", "/bonzaiwork/connections", NOTION);
    expect(added.status).toBe(200);
    expect(added.body.items).toEqual([{ name: "notion", kind: "remote", url: NOTION.url, addedAt: 1_000 }]);
    expect(fake.syncs).toEqual([{ servers: ["my_notion"] }]);
    expect((await call("GET", "/bonzaiwork/connections")).body.items).toHaveLength(1);
  });

  test("a connection is saved even when some folder is not ready yet", async () => {
    const { call, fake } = await started();
    fake.failSync.on = true;
    expect((await call("POST", "/bonzaiwork/connections", NOTION)).status).toBe(200);
    expect((await call("GET", "/bonzaiwork/connections")).body.items).toHaveLength(1);
  });

  test("a program is a command; the same name twice is refused", async () => {
    const { call } = await started();
    const added = await call("POST", "/bonzaiwork/connections", { name: "crm", kind: "local", command: ["npx", "-y", "crm-server"] });
    expect(added.body.items[0]).toMatchObject({ name: "crm", kind: "local", command: ["npx", "-y", "crm-server"] });
    expect((await call("POST", "/bonzaiwork/connections", { name: "crm", kind: "local", command: ["x"] })).status).toBe(409);
  });

  test("bad input is refused and nothing is saved: name, address, extra fields, the engine prefix", async () => {
    const { call } = await started();
    for (const body of [
      { ...NOTION, name: "my_notion" }, { ...NOTION, name: "Notion" }, { ...NOTION, name: "projects" },
      { ...NOTION, url: "ftp://x.test" }, { ...NOTION, headers: { authorization: "Bearer x" } }, { ...NOTION, environment: { A: "b" } },
    ]) expect((await call("POST", "/bonzaiwork/connections", body)).status).toBe(400);
    expect((await call("GET", "/bonzaiwork/connections")).body.items).toEqual([]);
  });

  test("edit replaces the address and brings every folder up to date; an unknown name is 404", async () => {
    const { call, fake } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.syncs.length = 0;
    const edited = await call("PUT", "/bonzaiwork/connections/notion", { kind: "remote", url: "https://other.example.test/mcp" });
    expect(edited.body.items[0].url).toBe("https://other.example.test/mcp");
    expect(edited.body.items[0].addedAt).toBe(1_000);
    expect(fake.syncs).toEqual([{ servers: ["my_notion"] }]);
    expect((await call("PUT", "/bonzaiwork/connections/ghost", { kind: "remote", url: "https://x.test" })).status).toBe(404);
  });

  test("remove drops the definition and every project's choice about it, then removes it from every folder (AC-10)", async () => {
    const { call, fake, hooks } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    await call("POST", "/bonzaiwork/connections", { name: "linear", kind: "remote", url: "https://linear.example.test/mcp" });
    await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: false });
    await call("PUT", "/bonzaiwork/connections/projects/ws_c/linear", { enabled: false });
    fake.syncs.length = 0;
    const removed = await call("DELETE", "/bonzaiwork/connections/notion");
    expect(removed.status).toBe(200);
    expect(removed.body.items.map((item: { name: string }) => item.name)).toEqual(["linear"]);
    expect(removed.body.off).toEqual({ ws_c: ["linear"] });
    expect(fake.syncs).toEqual([{ servers: ["my_notion"] }]);
    for (const id of Object.keys(folders)) expect(Object.keys(await engine(hooks, id))).not.toContain("my_notion");
    // Adding it again starts clean: nothing remembers the old choice.
    await call("POST", "/bonzaiwork/connections", NOTION);
    expect(Object.keys(await engine(hooks, "ws_b"))).toContain("my_notion");
  });

  test("a removal the engine could not finish everywhere is said, and the connection cannot come back", async () => {
    const { call, fake, hooks } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.failSync.on = true;
    const removed = await call("DELETE", "/bonzaiwork/connections/notion");
    expect(removed.status).toBe(502);
    expect(removed.body.code).toBe("connection_removal_incomplete");
    expect(await engine(hooks, "ws_a")).toEqual({});
  });

  test("reconnect asks for a restart of that one connection", async () => {
    const { call, fake } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.syncs.length = 0;
    expect((await call("POST", "/bonzaiwork/connections/notion/reconnect")).status).toBe(200);
    expect(fake.syncs).toEqual([{ servers: ["my_notion"], reconnect: ["my_notion"] }]);
  });
});

describe("what a folder gets (the enforcement)", () => {
  test("a new connection is in every project by default, a project made later too (AC-1)", async () => {
    const { call, hooks, fake } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    for (const id of Object.keys(folders)) expect(await engine(hooks, id)).toEqual({ my_notion: { type: "remote", url: NOTION.url, enabled: true } });
    const later = join(root, "later");
    await mkdir(later);
    fake.host.workspaces().push({ id: "ws_later", path: later });
    expect(Object.keys(await engine(hooks, "ws_later", later))).toEqual(["my_notion"]);
  });

  test("off in one project removes it there only, and on brings it back (AC-3, AC-5)", async () => {
    const { call, hooks, fake } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.syncs.length = 0;
    const off = await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: false });
    expect(off.status).toBe(200);
    expect(off.body.off).toEqual({ ws_b: ["notion"] });
    expect(fake.syncs).toEqual([{ workspaceId: "ws_b", servers: ["my_notion"] }]);
    expect(await engine(hooks, "ws_b")).toEqual({});
    expect(Object.keys(await engine(hooks, "ws_a"))).toEqual(["my_notion"]);
    expect(Object.keys(await engine(hooks, "ws_c"))).toEqual(["my_notion"]);
    const on = await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: true });
    expect(on.body.off).toEqual({});
    expect(Object.keys(await engine(hooks, "ws_b"))).toEqual(["my_notion"]);
  });

  test("a project's choice about one connection does not touch its other connections", async () => {
    const { call, hooks } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    await call("POST", "/bonzaiwork/connections", { name: "linear", kind: "remote", url: "https://linear.example.test/mcp" });
    await call("PUT", "/bonzaiwork/connections/projects/ws_a/notion", { enabled: false });
    expect(Object.keys(await engine(hooks, "ws_a"))).toEqual(["my_linear"]);
  });

  test("the answer is the owning project's, whatever folder a conversation runs in (AC-16)", async () => {
    const { call, hooks } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: false });
    const elsewhere = join(root, "elsewhere");
    await mkdir(elsewhere);
    expect(await engine(hooks, "ws_b", elsewhere)).toEqual({});
    expect(Object.keys(await engine(hooks, "ws_a", elsewhere))).toEqual(["my_notion"]);
  });

  test("two projects in one folder: off in either removes it from both, never on for a project that turned it off (AC-17)", async () => {
    const shared = [{ id: "ws_x", path: folders.ws_a ?? "" }, { id: "ws_y", path: folders.ws_a ?? "" }, { id: "ws_z", path: folders.ws_c ?? "" }];
    const { call, hooks, fake } = await started({ workspaces: shared });
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.syncs.length = 0;
    await call("PUT", "/bonzaiwork/connections/projects/ws_y/notion", { enabled: false });
    // The folder's registration may be held under either project, so every folder is brought up to date.
    expect(fake.syncs).toEqual([{ servers: ["my_notion"] }]);
    expect(await engine(hooks, "ws_x", folders.ws_a)).toEqual({});
    expect(await engine(hooks, "ws_y", folders.ws_a)).toEqual({});
    expect(Object.keys(await engine(hooks, "ws_z", folders.ws_c))).toEqual(["my_notion"]);
  });

  test("a folder reached through a link is the same folder", async () => {
    const link = join(root, "link-to-a");
    await symlink(folders.ws_a ?? "", link);
    const { call, hooks } = await started({ workspaces: [{ id: "ws_x", path: folders.ws_a ?? "" }, { id: "ws_y", path: link }] });
    await call("POST", "/bonzaiwork/connections", NOTION);
    await call("PUT", "/bonzaiwork/connections/projects/ws_y/notion", { enabled: false });
    expect(await engine(hooks, "ws_x", folders.ws_a)).toEqual({});
  });

  test("only names this package made are ever returned, and only the two shapes a project connection has", async () => {
    const { call, hooks } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    await call("POST", "/bonzaiwork/connections", { name: "crm", kind: "local", command: ["npx", "-y", "crm"] });
    const entries = await engine(hooks, "ws_a");
    expect(Object.keys(entries).sort()).toEqual(["my_crm", "my_notion"]);
    expect(entries.my_crm).toEqual({ type: "local", command: ["npx", "-y", "crm"], enabled: true });
  });

  test("an unreadable store registers nothing and accepts no change, and leaves the file alone", async () => {
    await mkdir(join(root, "state"));
    await writeFile(join(root, "state", "personal-connections.json"), "{ broken");
    const { call, hooks, fake } = await started();
    expect(await engine(hooks, "ws_a")).toEqual({});
    expect((await call("GET", "/bonzaiwork/connections")).status).toBe(503);
    const refused = await call("POST", "/bonzaiwork/connections", NOTION);
    expect(refused.status).toBe(503);
    expect(refused.body.code).toBe("connections_store_unreadable");
    expect(await readFile(join(root, "state", "personal-connections.json"), "utf8")).toBe("{ broken");
    expect(fake.logs.join("\n")).toContain("cannot be read");
  });
});

describe("the project switch", () => {
  test("only a project this server knows may have a choice, and only for a connection that exists", async () => {
    const { call } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    expect((await call("PUT", "/bonzaiwork/connections/projects/ws_unknown/notion", { enabled: false })).status).toBe(404);
    expect((await call("PUT", "/bonzaiwork/connections/projects/__proto__/notion", { enabled: false })).status).toBe(404);
    expect((await call("PUT", "/bonzaiwork/connections/projects/ws_a/ghost", { enabled: false })).status).toBe(404);
    expect((await call("PUT", "/bonzaiwork/connections/projects/ws_a/notion", { enabled: "no" })).status).toBe(400);
    expect((await call("GET", "/bonzaiwork/connections")).body.off).toEqual({});
  });

  test("an off the engine could not confirm is not kept, so the switch never shows off while the connection can be called (AC-15)", async () => {
    const { call, fake, hooks } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.failSync.on = true;
    const refused = await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: false });
    expect(refused.status).toBe(502);
    expect(refused.body.code).toBe("connection_not_turned_off");
    expect((await call("GET", "/bonzaiwork/connections")).body.off).toEqual({});
    expect(Object.keys(await engine(hooks, "ws_b"))).toEqual(["my_notion"]);
  });

  test("an on the engine could not finish is kept: the connection is simply not there yet", async () => {
    const { call, fake } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: false });
    fake.failSync.on = true;
    const on = await call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: true });
    expect(on.status).toBe(200);
    expect(on.body.off).toEqual({});
  });

  test("saying what is already so changes and syncs nothing", async () => {
    const { call, fake } = await started();
    await call("POST", "/bonzaiwork/connections", NOTION);
    fake.syncs.length = 0;
    await call("PUT", "/bonzaiwork/connections/projects/ws_a/notion", { enabled: true });
    expect(fake.syncs).toEqual([]);
  });

  test("the choice survives a restart", async () => {
    const first = await started();
    await first.call("POST", "/bonzaiwork/connections", NOTION);
    await first.call("PUT", "/bonzaiwork/connections/projects/ws_b/notion", { enabled: false });
    const second = await started();
    expect((await second.call("GET", "/bonzaiwork/connections")).body.off).toEqual({ ws_b: ["notion"] });
    expect(await engine(second.hooks, "ws_b")).toEqual({});
  });
});

describe("what is stored and logged (AC-18)", () => {
  test("the file holds name, kind, address or command and a time, owner-only, nothing else", async () => {
    const { call } = await started();
    await call("POST", "/bonzaiwork/connections", { ...NOTION, url: "https://mcp.example.test/mcp?key=synthetic-query-secret" });
    const path = join(root, "state", "personal-connections.json");
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual({
      version: 1,
      connections: { notion: { kind: "remote", url: "https://mcp.example.test/mcp?key=synthetic-query-secret", addedAt: 1_000 } },
      off: {},
    });
  });

  test("no log line carries an address or a command", async () => {
    const { call, fake } = await started();
    fake.failSync.on = true;
    await call("POST", "/bonzaiwork/connections", { ...NOTION, url: "https://mcp.example.test/mcp?key=synthetic-query-secret" });
    await call("POST", "/bonzaiwork/connections", { name: "crm", kind: "local", command: ["npx", "synthetic-command-secret"] });
    await call("PUT", "/bonzaiwork/connections/projects/ws_a/notion", { enabled: false });
    await call("PUT", "/bonzaiwork/connections/projects/ws_a/notion", { enabled: true });
    expect(fake.logs.length).toBeGreaterThan(0);
    const logged = fake.logs.join("\n");
    expect(logged).not.toContain("synthetic-query-secret");
    expect(logged).not.toContain("synthetic-command-secret");
    expect(logged).not.toContain("mcp.example.test");
  });
});
