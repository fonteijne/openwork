import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { ConnectionsStore, parseStore, serializeStore, StoreUnreadableError } from "../src/store.ts";

let root: string;
let path: string;
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "pc-store-"));
  path = join(root, "state", "personal-connections.json");
});
afterEach(() => rm(root, { recursive: true, force: true }));

describe("ConnectionsStore", () => {
  test("a missing file is an empty store, and a change makes it, owner-only", async () => {
    const store = new ConnectionsStore(path);
    await store.load();
    expect(store.unreadable).toBe(false);
    expect(store.snapshot().connections.size).toBe(0);
    await store.update((draft) => { draft.connections.set("notion", { kind: "remote", url: "https://a.test/mcp", addedAt: 1 }); draft.off.set("ws_a", new Set(["notion"])); });
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    const again = new ConnectionsStore(path);
    await again.load();
    expect(again.snapshot().connections.get("notion")).toEqual({ kind: "remote", url: "https://a.test/mcp", addedAt: 1 });
    expect([...(again.snapshot().off.get("ws_a") ?? [])]).toEqual(["notion"]);
    expect((await readdir(join(root, "state"))).filter((entry) => entry.includes(".tmp-"))).toEqual([]);
  });

  test("a snapshot is a copy: changing it changes nothing", async () => {
    const store = new ConnectionsStore(path);
    await store.load();
    store.snapshot().connections.set("x", { kind: "remote", url: "https://a.test", addedAt: 1 });
    expect(store.snapshot().connections.size).toBe(0);
  });

  test("a file that cannot be understood is kept as it is, nothing is registered, and no change is accepted", async () => {
    const store = new ConnectionsStore(path);
    await store.load();
    await store.update((draft) => { draft.connections.set("notion", { kind: "remote", url: "https://a.test/mcp", addedAt: 1 }); });
    await writeFile(path, "{ not json");
    const broken = new ConnectionsStore(path);
    await broken.load();
    expect(broken.unreadable).toBe(true);
    expect(broken.snapshot().connections.size).toBe(0);
    await expect(broken.update((draft) => { draft.connections.clear(); })).rejects.toBeInstanceOf(StoreUnreadableError);
    expect(await readFile(path, "utf8")).toBe("{ not json");
  });

  test("changes take turns and none is lost", async () => {
    const store = new ConnectionsStore(path);
    await store.load();
    await Promise.all(Array.from({ length: 20 }, (_, index) => store.update((draft) => { draft.connections.set(`c${index}`, { kind: "remote", url: "https://a.test", addedAt: index }); })));
    const again = new ConnectionsStore(path);
    await again.load();
    expect(again.snapshot().connections.size).toBe(20);
  });

  test("a failed write keeps the old state", async () => {
    const store = new ConnectionsStore(path);
    await store.load();
    await store.update((draft) => { draft.connections.set("a", { kind: "remote", url: "https://a.test", addedAt: 1 }); });
    await rm(join(root, "state"), { recursive: true, force: true });
    await writeFile(join(root, "state"), "a file where the folder should be");
    await expect(store.update((draft) => { draft.connections.set("b", { kind: "remote", url: "https://b.test", addedAt: 2 }); })).rejects.toThrow();
    expect([...store.snapshot().connections.keys()]).toEqual(["a"]);
  });
});

describe("parseStore", () => {
  test("round trip, sorted, and a choice about a connection that is gone is dropped", () => {
    const text = JSON.stringify({ version: 1, connections: { b: { kind: "local", command: ["x"], addedAt: 2 }, a: { kind: "remote", url: "https://a.test", addedAt: 1 } }, off: { ws_1: ["a", "ghost"], ws_2: ["ghost"] } });
    const data = parseStore(text);
    expect(data).not.toBeNull();
    if (!data) return;
    expect([...data.connections.keys()]).toEqual(["b", "a"]);
    expect([...(data.off.get("ws_1") ?? [])]).toEqual(["a"]);
    expect(data.off.has("ws_2")).toBe(false);
    expect(serializeStore(data).indexOf('"a"')).toBeLessThan(serializeStore(data).indexOf('"b"'));
  });

  test("anything it does not understand is unreadable, including a stored secret field", () => {
    for (const text of [
      "{}", "[]", "null",
      JSON.stringify({ version: 2, connections: {}, off: {} }),
      JSON.stringify({ version: 1, connections: { "Bad Name": { kind: "remote", url: "https://a.test", addedAt: 1 } }, off: {} }),
      JSON.stringify({ version: 1, connections: { a: { kind: "remote", url: "https://a.test", addedAt: 1, headers: { authorization: "Bearer x" } } }, off: {} }),
      JSON.stringify({ version: 1, connections: { a: { kind: "remote", url: "ftp://a.test", addedAt: 1 } }, off: {} }),
      JSON.stringify({ version: 1, connections: {}, off: { "bad id!": [] } }),
      JSON.stringify({ version: 1, connections: {}, off: { ws_1: [1] } }),
    ]) expect(parseStore(text)).toBeNull();
  });
});
