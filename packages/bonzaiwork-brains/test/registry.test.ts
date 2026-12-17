import { afterEach, expect, test } from "bun:test";
import { renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { BrainRegistry } from "../src/registry.ts";
import type { BrainRecord } from "../src/sync.ts";

let root: string | null = null;
afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); root = null; });

function record(id: string, kind: BrainRecord["kind"], patch: Partial<BrainRecord> = {}): BrainRecord {
  return {
    id, kind, path: `/brains/${id}`, gitDir: null, remote: null, branch: "main",
    lastSyncedRemote: null, lastSyncAt: null, gitConfig: null, ...patch,
  };
}

async function setup() {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-registry-"));
  const state = join(root, "state");
  const file = join(state, "brains.json");
  const registry = new BrainRegistry(file);
  const written = async (): Promise<unknown> => JSON.parse(await readFile(file, "utf8"));
  return { state, file, registry, written };
}

test("een mislukte schrijfactie van een brein houdt zijn nieuwe record in het geheugen; de volgende schrijfactie legt dat vast", async () => {
  const { file, registry, written } = await setup();
  const before = record("ws_mijn", "personal");
  await registry.upsert(before);
  const after = record("ws_mijn", "personal", { remote: "git@example.invalid:mijn/brein.git", lastSyncedRemote: "def" });
  // Writing fails once: a folder stands where the file goes.
  await rm(file);
  await mkdir(file);
  await expect(registry.upsert(after)).rejects.toThrow();
  // The brain keeps its new record; so does the registry.
  expect(registry.find("ws_mijn")).toEqual(after);
  // A later write (of something else) puts down the new record, not the old one.
  await rm(file, { recursive: true });
  await registry.setReads("ws_alfa", ["ws_beta"]);
  expect(await written()).toMatchObject({ brains: [after] });
  const restarted = new BrainRegistry(file);
  await restarted.load();
  expect(restarted.find("ws_mijn")).toEqual(after);
});

test("een schrijfactie die mislukt terwijl een tweede in de rij staat: na afloop staat in het bestand wat in het geheugen staat", async () => {
  const { state, file, registry, written } = await setup();
  const own = record("ws_mijn", "personal");
  await registry.upsert(own);
  // The first write fails: a folder stands where the file goes.
  await rm(file);
  await mkdir(file);
  const away = `${state}-weg`;
  let cleared: Promise<void> | null = null;
  const shared = registry.upsert(record("ws_alfa", "shared"));
  const cleaning = shared.catch(() => {
    // As the fetch job does: the write failed, so its record goes again (and the file can be written).
    rmSync(file, { recursive: true });
    cleared = registry.remove("ws_alfa");
  });
  // Asked for while the layer was in memory; it is written after the first write failed.
  const reads = registry.setReads("ws_beta", ["ws_mijn"]).then(() => {
    // The write that takes the layer out fails too: the state folder is a file.
    renameSync(state, away);
    writeFileSync(state, "");
  });
  await expect(shared).rejects.toThrow();
  await cleaning;
  await reads;
  await expect(cleared ?? Promise.resolve()).rejects.toThrow();
  rmSync(state);
  renameSync(away, state);
  expect(registry.find("ws_alfa")).toBeUndefined();
  expect(await written()).toEqual({ version: 1, author: null, brains: [own], reads: { ws_beta: ["ws_mijn"] } });
});

test("een record van vóór fase 4 met het veld trusted laadt gewoon; het veld valt weg en komt niet terug", async () => {
  const { state, file, registry, written } = await setup();
  const old = { ...record("ws_laag", "shared", { remote: "git@example.invalid:team/brein.git" }), trusted: { "opencode.json": "abc" } };
  await mkdir(state, { recursive: true });
  await writeFile(file, JSON.stringify({ version: 1, author: null, brains: [old], reads: {} }));
  await registry.load();
  expect(registry.find("ws_laag")).toEqual(record("ws_laag", "shared", { remote: "git@example.invalid:team/brein.git" }));
  await registry.setReads("ws_alfa", ["ws_laag"]);
  expect(JSON.stringify(await written())).not.toContain("trusted");
});

test("een record van vóór fase 8 met uitgesloten mappen laadt gewoon; het veld valt weg en komt niet terug", async () => {
  const { state, file, registry, written } = await setup();
  const old = { ...record("ws_mijn", "personal", { gitDir: "/state/history/ws_mijn.git" }), excluded: ["Dagboek"] };
  await mkdir(state, { recursive: true });
  await writeFile(file, JSON.stringify({ version: 1, author: null, brains: [old], reads: {} }));
  expect(await registry.load()).toMatchObject({ kind: "read" });
  expect(registry.find("ws_mijn")).toEqual(record("ws_mijn", "personal", { gitDir: "/state/history/ws_mijn.git" }));
  await registry.setReads("ws_alfa", ["ws_mijn"]);
  const after = JSON.stringify(await written());
  expect(after).not.toContain("excluded");
  expect(after).not.toContain("Dagboek");
});

test("R1: een brains.json die niet te lezen is, wordt opzij gezet en niet met een lege lijst overschreven; een die er niet is, is een gewone lege start", async () => {
  const { state, file, registry } = await setup();
  await mkdir(state, { recursive: true });
  const broken = '{"version":1,"author":null,"brains":[{"id":"ws_mijn","kind":"personal","path":"/brains/ws_mijn","bra';
  await writeFile(file, broken);
  const loaded = await registry.load();
  expect(loaded).toMatchObject({ kind: "aside" });
  expect(loaded.kind === "aside" ? await readFile(loaded.aside, "utf8") : null).toBe(broken);
  expect(loaded.kind === "aside" ? loaded.aside : "").toMatch(/\.onleesbaar-\d{8}-\d{6}$/);
  await registry.upsert(record("ws_alfa", "shared"));
  expect(JSON.parse(await readFile(file, "utf8"))).toMatchObject({ brains: [{ id: "ws_alfa" }] });
  // Without a good version to go back to, the start is empty and the status says so (G82).
  expect(registry.notice()).toBe("lost");
  // Not there: nothing put aside, an ordinary empty start.
  const fresh = new BrainRegistry(join(state, "nieuw.json"));
  expect(await fresh.load()).toEqual({ kind: "none" });
  expect(fresh.notice()).toBeNull();
});

test("G82: elke geslaagde schrijfactie bewaart de laatste goede versie; is brains.json onleesbaar, dan gaat de server daarmee verder en zegt de status dat", async () => {
  const { state, file, registry } = await setup();
  const own = record("ws_mijn", "personal");
  const layer = record("ws_alfa", "shared", { remote: "git@example.invalid:team/brein.git" });
  await registry.setAuthor({ name: "Een collega", email: "collega@example.invalid" });
  await registry.upsert(own);
  await registry.upsert(layer);
  await registry.setReads("ws_alfa", ["ws_mijn"]);
  const broken = '{"version":1,"author":null,"brains":[{"id":"ws_mijn"';
  await writeFile(file, broken);
  const restarted = new BrainRegistry(file);
  expect(await restarted.load()).toMatchObject({ kind: "aside" });
  expect(restarted.notice()).toBe("restored");
  expect(restarted.brains).toEqual([own, layer]);
  expect(restarted.author).toEqual({ name: "Een collega", email: "collega@example.invalid" });
  expect(restarted.reads("ws_alfa")).toEqual(["ws_mijn"]);
  // What was unreadable stays aside, as it is; the next write puts the list down again.
  const aside = (await readdir(state)).find((name) => name.startsWith("brains.json.onleesbaar-"));
  expect(aside ? await readFile(join(state, aside), "utf8") : null).toBe(broken);
  await restarted.remove("ws_alfa");
  expect(JSON.parse(await readFile(file, "utf8"))).toMatchObject({ brains: [{ id: "ws_mijn" }] });
  // A good start says nothing.
  const again = new BrainRegistry(file);
  expect(await again.load()).toMatchObject({ kind: "read" });
  expect(again.notice()).toBeNull();
});

test("G82: na het terugvallen op de laatste goede versie start de app nog eens zonder schrijfactie ertussen: de breinen zijn er nog", async () => {
  const { file, registry } = await setup();
  const own = record("ws_mijn", "personal");
  const layer = record("ws_alfa", "shared", { remote: "git@example.invalid:team/brein.git" });
  await registry.upsert(own);
  await registry.upsert(layer);
  await writeFile(file, '{"version":1,"brains":[{"id"');
  const first = new BrainRegistry(file);
  await first.load();
  expect(first.notice()).toBe("restored");
  // Closed before anything changed, and started again.
  const second = new BrainRegistry(file);
  expect(await second.load()).toMatchObject({ kind: "read" });
  expect(second.brains).toEqual([own, layer]);
  // A write then keeps them, in brains.json and in the last good version.
  await second.setReads("ws_alfa", ["ws_mijn"]);
  const third = new BrainRegistry(file);
  await third.load();
  expect(third.brains).toEqual([own, layer]);
  expect(JSON.parse(await readFile(`${file}.laatste-goede`, "utf8"))).toMatchObject({ brains: [{ id: "ws_mijn" }, { id: "ws_alfa" }] });
});

test("R1: kan een onleesbare brains.json ook niet opzij, dan wordt hij in die looptijd niet geschreven", async () => {
  const { state } = await setup();
  await mkdir(state, { recursive: true });
  // A name so long that the name aside cannot exist: putting it aside fails, reading it does not.
  const file = join(state, `${"b".repeat(240)}.json`);
  await writeFile(file, "{ kapot");
  const registry = new BrainRegistry(file);
  expect(await registry.load()).toMatchObject({ kind: "stuck" });
  expect(registry.notice()).toBe("not_saved");
  await registry.upsert(record("ws_alfa", "shared"));
  expect(await readFile(file, "utf8")).toBe("{ kapot");
  expect(registry.find("ws_alfa")).toBeDefined();
});
