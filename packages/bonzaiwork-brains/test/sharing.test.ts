import { afterEach, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { createSharing, SHARE_KEPT_MS, type Sharing } from "../src/sharing.ts";
import type { BrainSync } from "../src/sync.ts";
import { createWorld, fail, failing, type Device, type World } from "./world.ts";

/**
 * Delen op verzoek, fase 5: the store of share proposals (`sharing.ts`) over a real shared layer: waiting for a
 * connection and going later (D11, step 12), the layer taken away (R15), what is kept and for how long (R14, D10).
 */
let world: World;
afterEach(async () => { await world?.dispose(); });

const AUTHOR = { name: "Anna Verzonnen", email: "anna@example.invalid" };

async function setup(options: { offline?: () => boolean; werkmap?: boolean } = {}) {
  world = await createWorld();
  let clock = Date.UTC(2026, 11, 15, 9);
  let sharing: Sharing | null = null;
  const git = failing(world.git, (args) => (options.offline?.() && args[0] === "push" ? fail("ssh: Could not resolve hostname example.invalid: Name or service not known") : null));
  const layer: Device = await world.layer("alfa", { git, updated: () => { void sharing?.retry("ws_alfa"); } });
  let current: BrainSync | null = layer.sync;
  const werkmap = join(world.root, "Mijn agent", "10 Projects", "Alfa");
  if (options.werkmap !== false) await mkdir(werkmap, { recursive: true });
  let recorded = 0;
  const host = {
    file: join(world.root, "state", "shares.json"),
    layer: (id: string) => (id === "ws_alfa" ? current : null),
    werkmap: (id: string) => (id === "ws_alfa" ? werkmap : null),
    author: () => AUTHOR,
    readOnly: () => false,
    chatOf: async (session: string) => ({ workspaceId: session.startsWith("ses_") ? "ws_alfa" : null, chatId: session }),
    refresh: async () => {},
    recordPersonal: async () => { recorded += 1; },
    log: () => {},
    now: () => clock,
  };
  sharing = createSharing(host);
  await sharing.load();
  const made = sharing;
  return {
    sharing: made, layer, werkmap, host, recorded: () => recorded,
    tick: (ms: number) => { clock += ms; },
    gone: () => { current = null; },
    propose: (chat: string, notes: Array<{ pad: string; inhoud: string }>) => made.propose(chat, { titel: "Gedeeld", notities: notes }),
    decide: async (decision: "accept" | "reject", at = 0) => {
      const share = (await made.list())[at];
      return made.decide(share.id, decision, share.version);
    },
  };
}

test("offline na de klik: wachten, en na het eerstvolgende geslaagde bijwerken gaat het alsnog, met later", async () => {
  let offline = true;
  const { sharing, layer, propose, decide } = await setup({ offline: () => offline });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  const waiting = await decide("accept");
  expect(waiting).toMatchObject({ ok: true, share: { state: "waiting", outcome: null } });
  // The same chat cannot offer anything new meanwhile.
  expect((await propose("ses_1", [{ pad: "b.md", inhoud: "# B\n" }])).text).toBe("Er wordt al iets gedeeld uit deze chat; wacht tot dat klaar is.");
  offline = false;
  await layer.sync.prepareTurn();
  let shared = false;
  for (let attempt = 0; attempt < 100 && !shared; attempt += 1) {
    shared = (await sharing.list())[0]?.state === "shared";
    if (!shared) await Bun.sleep(30);
  }
  expect((await sharing.list())[0]).toMatchObject({ state: "shared", outcome: { later: true, problem: null } });
  expect((await world.git.run(["show", "main:a.md"], { cwd: world.bare })).stdout).toBe("# A\n");
});

test("niet meer delen terwijl het wacht: weg, en er gaat later niets", async () => {
  let offline = true;
  const { sharing, layer, propose, decide } = await setup({ offline: () => offline });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  await decide("accept");
  expect(await decide("reject")).toMatchObject({ ok: true, share: { state: "rejected", notes: [] } });
  offline = false;
  await layer.sync.prepareTurn();
  await Bun.sleep(200);
  expect(await sharing.list()).toEqual([]);
  expect((await world.git.run(["show", "main:a.md"], { cwd: world.bare })).exitCode).not.toBe(0);
});

test("wat wacht als de app stopt, wacht na de start nog; wat bezig was ook (en wordt opnieuw geprobeerd)", async () => {
  const { host, propose, decide } = await setup({ offline: () => true });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  await decide("accept");
  const stored: unknown = JSON.parse(await readFile(host.file, "utf8"));
  const sharingNow = JSON.stringify(stored).replace('"state": "waiting"', '"state": "sharing"').replace('"state":"waiting"', '"state":"sharing"');
  await writeFile(host.file, sharingNow);
  const again = createSharing(host);
  await again.load();
  expect((await again.list())[0]).toMatchObject({ state: "waiting" });
  expect(again.waitingLayers()).toEqual(["ws_alfa"]);
});

test("de laag gaat weg terwijl het wacht: niet gedeeld, de eigen versie in de werkmap", async () => {
  const { sharing, werkmap, gone, propose, decide, recorded } = await setup({ offline: () => true });
  await propose("ses_1", [{ pad: "notities/a.md", inhoud: "# A\n" }]);
  await propose("ses_2", [{ pad: "b.md", inhoud: "# B\n" }]);
  await decide("accept");
  gone();
  await sharing.layerGone("ws_alfa");
  const [share] = await sharing.list();
  expect(share).toMatchObject({ state: "failed", outcome: { problem: "layer_gone", later: true } });
  expect(await readFile(join(werkmap, String(share.outcome?.keptIn), "notities/a.md"), "utf8")).toBe("# A\n");
  expect(recorded()).toBe(1);
  expect((await sharing.list()).length).toBe(1);
});

test("bewaren (R14): een open voorstel en een uitkomst 24 uur; zonder kopie in de werkmap blijft de inhoud", async () => {
  const { sharing, tick, propose, decide } = await setup({ werkmap: false });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  tick(SHARE_KEPT_MS - 1000);
  expect((await sharing.list()).length).toBe(1);
  tick(2000);
  expect(await sharing.list()).toEqual([]);
  // Shared: gone 24 hours after the outcome.
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  expect(await decide("accept")).toMatchObject({ share: { state: "shared" } });
  // A conflict without a werkmap to keep it in: the content stays.
  await world.seed({ "b.md": "# B van het team\n" }, "collega");
  await propose("ses_2", [{ pad: "b.md", inhoud: "# B van mij\n" }]);
  await world.seed({ "b.md": "# B, nog eens\n" }, "collega");
  expect(await decide("accept", 1)).toMatchObject({ share: { state: "conflict", outcome: { keptIn: null } } });
  tick(SHARE_KEPT_MS + 1000);
  const left = await sharing.list();
  expect(left.map((share) => [share.state, share.notes[0]?.content])).toEqual([["conflict", "# B van mij\n"]]);
  expect(existsSync(join(world.root, "Mijn agent"))).toBe(false);
});
