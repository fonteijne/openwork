import { afterEach, expect, test } from "bun:test";
import { renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { BrainRegistry } from "../src/registry.ts";
import type { BrainRecord } from "../src/sync.ts";

let root: string | null = null;
afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); root = null; });

function record(id: string, kind: BrainRecord["kind"], patch: Partial<BrainRecord> = {}): BrainRecord {
  return {
    id, kind, path: `/brains/${id}`, gitDir: null, remote: null, branch: "main",
    lastSyncedRemote: null, lastSyncAt: null, gitConfig: null, excluded: [], ...patch,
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
  const shared = registry.upsert(record("ws_alfa", "project"));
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
  const old = { ...record("ws_laag", "project", { remote: "git@example.invalid:team/brein.git" }), trusted: { "opencode.json": "abc" } };
  await mkdir(state, { recursive: true });
  await writeFile(file, JSON.stringify({ version: 1, author: null, brains: [old], reads: {} }));
  await registry.load();
  expect(registry.find("ws_laag")).toEqual(record("ws_laag", "project", { remote: "git@example.invalid:team/brein.git" }));
  await registry.setReads("ws_alfa", ["ws_laag"]);
  expect(JSON.stringify(await written())).not.toContain("trusted");
});
