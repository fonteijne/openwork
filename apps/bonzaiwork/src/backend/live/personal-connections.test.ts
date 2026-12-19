// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { suggestedServiceLabel } from "~/lib/service-labels";

import { BackendError } from "../types";
import { createLiveBackend } from "./index";

/** The routes of docs/bonzaiwork/specs/personal-connections, as the server answers them, with every request written down. */
type Call = { method: string; path: string; body: unknown; host: boolean };

function server(options: {
  capabilities?: { personalConnections: boolean; suggestions?: unknown } | "missing" | "offline";
  items?: unknown[];
  off?: Record<string, string[]>;
  /** Engine status per project and engine name. */
  engine?: Record<string, Record<string, { status: string; error?: string }>>;
  refuse?: { code: string; status: number };
} = {}) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const method = init?.method ?? "GET";
    const headers = new Headers(init?.headers);
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    calls.push({ method, path: url.pathname, body, host: headers.has("X-OpenWork-Host-Token") });
    const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
    const path = url.pathname;
    if (path === "/bonzaiwork/connections/capabilities") {
      if (options.capabilities === "offline") throw new Error("No connection");
      if (options.capabilities === "missing") return json({}, 404);
      return json(options.capabilities ?? { personalConnections: true });
    }
    if (path === "/experimental/engine-v2-preview/status") return json({ running: true });
    if (path === "/workspaces") return json({ items: ["ws_a", "ws_b"].map((id) => ({ id, displayName: id, path: `/${id}`, workspaceType: "local" })) });
    if (path === "/bonzaiwork/connections" && method === "GET") return json({ items: options.items ?? [], off: options.off ?? {} });
    const engine = /^\/workspace\/(ws_[ab])\/opencode2\/api\/mcp$/.exec(path);
    if (engine) return json({ data: Object.entries(options.engine?.[engine[1] ?? ""] ?? {}).map(([name, status]) => ({ name, status })) });
    if (path.startsWith("/bonzaiwork/connections")) return options.refuse ? json({ code: options.refuse.code }, options.refuse.status) : json({ items: [], off: {} });
    return json({}, 404);
  }));
  return { calls, changes: () => calls.filter((call) => call.method !== "GET") };
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/?server=http://127.0.0.1:9&token=t&hostToken=h");
});
afterEach(() => vi.unstubAllGlobals());

const notion = { name: "notion", kind: "remote", url: "https://mcp.example.test/mcp", addedAt: 1 };
const crm = { name: "crm", kind: "local", command: ["npx", "-y", "some server"], addedAt: 2 };

describe("live: the release switch", () => {
  it.each([
    [{ personalConnections: true }, true],
    [{ personalConnections: false }, false],
    ["missing", false],
    ["offline", false],
  ] as const)("the capability follows the server's answer (%j)", async (capabilities, expected) => {
    server({ capabilities });
    expect((await createLiveBackend()).capabilities.personalConnections).toBe(expected);
  });

  it("without the switch every method says it is not available, and nothing is asked of the server", async () => {
    const fake = server({ capabilities: { personalConnections: false } });
    const backend = await createLiveBackend();
    const before = fake.calls.length;
    const refusals = [
      backend.personalConnections.list("ws_a"),
      backend.personalConnections.add({ name: "notion", kind: "remote", url: "https://x.test" }),
      backend.personalConnections.update("notion", { kind: "remote", url: "https://x.test" }),
      backend.personalConnections.remove("notion"),
      backend.personalConnections.reconnect("notion"),
      backend.personalConnections.setEnabled("ws_a", "notion", false),
      backend.personalConnections.signIn("ws_a", "notion", { signal: new AbortController().signal, onBrowserOpened: () => undefined }),
    ];
    for (const refusal of refusals) await expect(refusal).rejects.toMatchObject({ code: "unsupported" });
    expect(fake.calls.slice(before)).toEqual([]);
  });
});

describe("live: the connections the build suggests", () => {
  const entry = (name: string) => ({ name, label: name.toUpperCase(), url: `https://mcp.example.test/${name}/mcp` });

  it("come with the capabilities, in the server's order, with the switch on or off, and their names are handed to the labels", async () => {
    for (const personalConnections of [true, false]) {
      server({ capabilities: { personalConnections, suggestions: [entry("tickets"), entry("wiki")] } });
      const backend = await createLiveBackend();
      expect(backend.capabilities.suggestedConnections).toEqual([entry("tickets"), entry("wiki")]);
      expect(suggestedServiceLabel("wiki")).toBe("WIKI");
    }
  });

  it("leave out an entry that is not complete, and anything but a list is none", async () => {
    server({ capabilities: { personalConnections: true, suggestions: [entry("tickets"), { name: "no-address", label: "No address" }, { name: "no-label", url: "https://mcp.example.test/mcp" }, "text", null, { ...entry("wiki"), label: 3 }] } });
    expect((await createLiveBackend()).capabilities.suggestedConnections).toEqual([entry("tickets")]);
    server({ capabilities: { personalConnections: true, suggestions: "tickets" } });
    expect((await createLiveBackend()).capabilities.suggestedConnections).toEqual([]);
  });

  it.each(["missing", "offline"] as const)("are none from a server that does not answer (%s), and an older server's answer has none", async (capabilities) => {
    server({ capabilities });
    expect((await createLiveBackend()).capabilities.suggestedConnections).toEqual([]);
    server({ capabilities: { personalConnections: true } });
    const backend = await createLiveBackend();
    expect(backend.capabilities.suggestedConnections).toEqual([]);
    expect(suggestedServiceLabel("wiki")).toBeUndefined();
  });
});

describe("live: a project's view of the personal connections", () => {
  it("is the project's own switch and its own engine's status, under the person's name", async () => {
    server({
      items: [notion, crm, { name: "slow", kind: "remote", url: "https://slow.example.test", addedAt: 3 }, { name: "broken", kind: "remote", url: "https://broken.example.test", addedAt: 4 }],
      off: { ws_b: ["notion"] },
      engine: {
        ws_a: { my_notion: { status: "connected" }, my_crm: { status: "needs_auth" }, my_broken: { status: "failed", error: "refused" } },
        ws_b: { my_notion: { status: "connected" }, my_crm: { status: "connected" } },
      },
    });
    const backend = await createLiveBackend();
    const a = await backend.personalConnections.list("ws_a");
    expect(a.map((entry) => [entry.name, entry.enabled, entry.status, entry.scope])).toEqual([
      ["notion", true, "connected", "personal"],
      ["crm", true, "needs_auth", "personal"],
      // Nothing from the engine yet: it is still connecting.
      ["slow", true, "pending", "personal"],
      ["broken", true, "failed", "personal"],
    ]);
    expect(a.find((entry) => entry.name === "broken")?.error).toBe("refused");
    expect(a.find((entry) => entry.name === "crm")?.target).toBe('npx -y "some server"');
    const b = await backend.personalConnections.list("ws_b");
    // Off in B: off there, whatever the engine says, and still on in A.
    expect(b.find((entry) => entry.name === "notion")).toMatchObject({ enabled: false, status: "disabled" });
    expect(a.find((entry) => entry.name === "notion")).toMatchObject({ enabled: true, status: "connected" });
  });

  it("never shows a project's own connection of the same name as the personal one", async () => {
    server({ items: [notion], engine: { ws_a: { notion: { status: "failed" }, my_notion: { status: "connected" } } } });
    const list = await (await createLiveBackend()).personalConnections.list("ws_a");
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: "notion", status: "connected" });
  });
});

describe("live: changes go to the server with the host token", () => {
  it("adds an online service by its address and a program by its command parts", async () => {
    const fake = server();
    const backend = await createLiveBackend();
    await backend.personalConnections.add({ name: "notion", kind: "remote", url: "https://mcp.example.test/mcp" });
    await backend.personalConnections.add({ name: "crm", kind: "local", command: 'npx -y "some server"' });
    expect(fake.changes()).toEqual([
      { method: "POST", path: "/bonzaiwork/connections", body: { name: "notion", kind: "remote", url: "https://mcp.example.test/mcp" }, host: true },
      { method: "POST", path: "/bonzaiwork/connections", body: { name: "crm", kind: "local", command: ["npx", "-y", "some server"] }, host: true },
    ]);
  });

  it("edits, removes and reconnects by name, and sets one project's switch", async () => {
    const fake = server();
    const backend = await createLiveBackend();
    await backend.personalConnections.update("notion", { kind: "remote", url: "https://other.example.test/mcp" });
    await backend.personalConnections.remove("notion");
    await backend.personalConnections.reconnect("notion");
    await backend.personalConnections.setEnabled("ws_b", "notion", false);
    expect(fake.changes()).toEqual([
      { method: "PUT", path: "/bonzaiwork/connections/notion", body: { kind: "remote", url: "https://other.example.test/mcp" }, host: true },
      { method: "DELETE", path: "/bonzaiwork/connections/notion", body: null, host: true },
      { method: "POST", path: "/bonzaiwork/connections/notion/reconnect", body: null, host: true },
      { method: "PUT", path: "/bonzaiwork/connections/projects/ws_b/notion", body: { enabled: false }, host: true },
    ]);
  });

  it("a computer without the host token can read but not change", async () => {
    window.history.replaceState({}, "", "/?server=http://127.0.0.1:9&token=t");
    const fake = server();
    const backend = await createLiveBackend();
    await expect(backend.personalConnections.list("ws_a")).resolves.toEqual([]);
    await expect(backend.personalConnections.setEnabled("ws_a", "notion", false)).rejects.toMatchObject({ code: "read_only" });
    expect(fake.changes()).toEqual([]);
  });

  it("says the server's refusal in the app's own words", async () => {
    server({ refuse: { code: "connection_not_turned_off", status: 502 } });
    const backend = await createLiveBackend();
    const failure = await backend.personalConnections.setEnabled("ws_a", "notion", false).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(BackendError);
    expect(failure instanceof BackendError ? failure.message : "").toMatch(/stays on/);
  });
});
