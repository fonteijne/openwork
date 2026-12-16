import { afterEach, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { PROJECT_FOLDER_NAME_MAX, PROJECTS_FOLDER } from "@bonzaiwork/policy";

import { SHARE_MESSAGES } from "../src/messages.ts";
import { writeNewFileIn } from "../src/plain-fs.ts";
import { createSharing, SHARE_KEPT_MS, type Sharing } from "../src/sharing.ts";
import type { Git, GitResult } from "../src/git.ts";
import type { BrainSync } from "../src/sync.ts";
import { isRecord } from "../src/trust.ts";
import { createWorld, fail, failing, type Device, type World } from "./world.ts";

/**
 * Delen op verzoek, fase 5: the store of share proposals (`sharing.ts`) over a real shared layer: waiting for a
 * connection and going later (D11, step 12), the layer taken away (R15), what is kept and for how long (R14, D10).
 */
let world: World;
afterEach(async () => { await world?.dispose(); });

const AUTHOR = { name: "Anna Verzonnen", email: "anna@example.invalid" };

async function setup(options: { offline?: () => boolean; werkmap?: boolean; push?: (args: readonly string[]) => Promise<GitResult> | null; absent?: () => boolean } = {}) {
  world = await createWorld();
  let clock = Date.UTC(2026, 11, 15, 9);
  let sharing: Sharing | null = null;
  const offline = failing(world.git, (args) => (options.offline?.() && args[0] === "push" ? fail("ssh: Could not resolve hostname example.invalid: Name or service not known") : null));
  const git: Git = { run: (args, runOptions) => options.push?.(args) ?? offline.run(args, runOptions), ok: (args, runOptions) => offline.ok(args, runOptions) };
  const layer: Device = await world.layer("alfa", { git, updated: () => { void sharing?.retry("ws_alfa"); } });
  let current: BrainSync | null = layer.sync;
  const werkmap = join(world.root, "Mijn agent", PROJECTS_FOLDER, "Alfa");
  if (options.werkmap !== false) await mkdir(werkmap, { recursive: true });
  let recorded = 0;
  let author = AUTHOR;
  /** How `shares.json` is written; a test can hold a write back or let it fail. */
  let write: ((text: string, plain: (text: string) => Promise<void>) => Promise<void>) | null = null;
  const file = join(world.root, "state", "shares.json");
  const plain = async (text: string) => {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  };
  const host = {
    file,
    // `absent`: still registered, but not there for a moment (its werkmap missing, starting; ronde 8, V13).
    layer: (id: string) => (id === "ws_alfa" && !options.absent?.() ? current : null),
    // Here the layer is gone only when it is taken away: registered as long as it is there.
    registered: (id: string) => id === "ws_alfa" && current !== null,
    werkmap: (id: string) => (id === "ws_alfa" ? werkmap : null),
    author: () => author,
    readOnly: () => false,
    chatOf: async (session: string) => ({ workspaceId: session.startsWith("ses_") ? "ws_alfa" : null, chatId: session }),
    refresh: async () => {},
    recordPersonal: async () => { recorded += 1; },
    log: (_level: "info" | "warn" | "error", _message: string, _fields?: Record<string, unknown>): void => {},
    now: () => clock,
    writeFile: (text: string) => (write ? write(text, plain) : plain(text)),
  };
  sharing = createSharing(host);
  await sharing.load();
  const made = () => {
    if (!sharing) throw new Error("no sharing");
    return sharing;
  };
  return {
    get sharing() { return made(); }, layer, werkmap, host, recorded: () => recorded,
    tick: (ms: number) => { clock += ms; },
    gone: () => { current = null; },
    setAuthor: (next: typeof AUTHOR) => { author = next; },
    writes: (next: typeof write) => { write = next; },
    /** The app stops and starts again: a new store from `shares.json`. */
    restart: async () => {
      sharing = createSharing(host);
      await sharing.load();
      return sharing;
    },
    propose: (chat: string, notes: Array<Record<string, unknown>>) => made().propose(chat, { titel: "Gedeeld", notities: notes }),
    decide: async (decision: "accept" | "reject", at = 0) => {
      const share = (await made().list())[at];
      return made().decide(share.id, decision, share.version);
    },
  };
}

const teamCount = async () => Number((await world.git.ok(["rev-list", "--count", "main"], { cwd: world.bare })).trim());
const teamFile = async (path: string) => {
  const shown = await world.git.run(["show", `main:${path}`], { cwd: world.bare });
  return shown.exitCode === 0 ? shown.stdout : null;
};

async function settled(sharing: Sharing, state: string): Promise<void> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    if ((await sharing.list())[0]?.state === state) return;
    await Bun.sleep(25);
  }
  throw new Error(`never ${state}: ${JSON.stringify(await sharing.list())}`);
}

test("offline na de klik: wachten, en na het eerstvolgende geslaagde bijwerken gaat het alsnog, met later", async () => {
  let offline = true;
  const { sharing, layer, propose, decide } = await setup({ offline: () => offline });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  const waiting = await decide("accept");
  expect(waiting).toMatchObject({ ok: true, share: { state: "waiting", outcome: null, waitingFor: "connection" } });
  // The same chat cannot offer anything new meanwhile.
  expect((await propose("ses_1", [{ pad: "b.md", inhoud: "# B\n" }])).text).toBe("Er wordt al iets gedeeld uit deze chat; wacht tot dat klaar is.");
  offline = false;
  await layer.sync.prepareTurn();
  let shared = false;
  for (let attempt = 0; attempt < 100 && !shared; attempt += 1) {
    shared = (await sharing.list())[0]?.state === "shared";
    if (!shared) await Bun.sleep(30);
  }
  expect((await sharing.list())[0]).toMatchObject({ state: "shared", outcome: { later: true, problem: null }, waitingFor: null });
  expect((await world.git.run(["show", "main:a.md"], { cwd: world.bare })).stdout).toBe("# A\n");
}, 20_000);

test("een voorstel dat wacht omdat de laag even niet actief is, zegt waarop het wacht: niet op verbinding (fase 7, A48)", async () => {
  let absent = false;
  const { sharing, propose, decide } = await setup({ absent: () => absent });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  absent = true;
  expect(await decide("accept")).toMatchObject({ ok: true, share: { state: "waiting", outcome: null, waitingFor: "layer" } });
  expect((await sharing.list())[0]).toMatchObject({ state: "waiting", waitingFor: "layer" });
  absent = false;
  await sharing.retry("ws_alfa");
  expect((await sharing.list())[0]).toMatchObject({ state: "shared", waitingFor: null });
}, 20_000);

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
}, 20_000);

test("na een herstart staat een wachtend voorstel weer open: er gaat niets zonder een klik in deze looptijd, en er gaat niets verloren (C9)", async () => {
  let offline = true;
  const setup_ = await setup({ offline: () => offline });
  const { layer, host, propose, decide } = setup_;
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  expect(await decide("accept")).toMatchObject({ share: { state: "waiting" } });
  // What was being shared when the app stopped is open again too.
  const stored = await readFile(host.file, "utf8");
  for (const state of ["waiting", "sharing"]) {
    await writeFile(host.file, stored.replace(/"state": "waiting"/, `"state": "${state}"`));
    setup_.tick(2 * SHARE_KEPT_MS);
    const again = await setup_.restart();
    expect((await again.list())[0]).toMatchObject({ state: "open", outcome: null, notes: [{ path: "a.md", content: "# A\n" }] });
  }
  // Online again: nothing goes by itself.
  offline = false;
  await layer.sync.prepareTurn();
  await Bun.sleep(200);
  expect(await teamFile("a.md")).toBeNull();
  // A new click does.
  expect(await setup_.decide("accept")).toMatchObject({ share: { state: "shared" } });
  expect(await teamFile("a.md")).toBe("# A\n");
}, 20_000);

test("een verzending die doorkwam maar over tijd ging: bij de volgende poging en na een herstart gedeeld, ook als een collega de notitie intussen wijzigde (B7)", async () => {
  let timedOut = true;
  const setup_ = await setup({
    push: (args) => (args[0] === "push" && timedOut ? world.git.run(args, { cwd: setup_layer() }).then(() => fail("ssh: connect to host example.invalid port 22: Connection timed out")) : null),
  });
  let path = "";
  const setup_layer = () => path;
  path = setup_.layer.path;
  const { sharing, layer, propose, decide } = setup_;
  await propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\n" }]);
  expect(await decide("accept")).toMatchObject({ share: { state: "waiting" } });
  expect(await teamFile("notities/plan.md")).toBe("# Plan\n");
  await world.seed({ "notities/plan.md": "# Plan, door een collega\n" }, "collega");
  timedOut = false;
  await layer.sync.prepareTurn();
  await settled(sharing, "shared");
  const head = (await world.git.ok(["rev-parse", "main~1"], { cwd: world.bare })).trim();
  expect((await sharing.list())[0]).toMatchObject({ state: "shared", outcome: { commit: head, later: true, keptIn: null } });
  expect(await teamFile("notities/plan.md")).toBe("# Plan, door een collega\n");
  // After a restart it is open again, without a check at the start (X4); a new click finds it there already: shared, nothing written twice.
  timedOut = true;
  await propose("ses_2", [{ pad: "notities/b.md", inhoud: "# B\n" }]);
  const second = (await sharing.list()).find((share) => share.chatId === "ses_2");
  expect(second ? (await sharing.decide(second.id, "accept", second.version)) : null).toMatchObject({ share: { state: "waiting" } });
  timedOut = false;
  const again = await setup_.restart();
  const restored = (await again.list()).find((share) => share.chatId === "ses_2");
  expect(restored).toMatchObject({ state: "open", outcome: null });
  const count = await teamCount();
  expect(restored ? await again.decide(restored.id, "accept", restored.version) : null).toMatchObject({ share: { state: "shared", outcome: { later: false } } });
  expect(await teamCount()).toBe(count);
  expect(await teamFile("notities/b.md")).toBe("# B\n");
}, 20_000);

test("later versturen gebeurt met de naam en het e-mailadres van de klik, niet met die van dat moment (C8)", async () => {
  let offline = true;
  const { sharing, layer, propose, decide, setAuthor } = await setup({ offline: () => offline });
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  await decide("accept");
  setAuthor({ name: "Bob Verzonnen", email: "bob@example.invalid" });
  // The card of what waits shows who it goes as.
  expect((await sharing.list())[0]).toMatchObject({ state: "waiting", author: AUTHOR });
  offline = false;
  await layer.sync.prepareTurn();
  await settled(sharing, "shared");
  expect(await world.git.ok(["log", "-1", "--format=%an <%ae>", "main"], { cwd: world.bare })).toBe(`${AUTHOR.name} <${AUTHOR.email}>\n`);
}, 20_000);

test("shares.json wordt op volgorde geschreven, met de stand van het moment van schrijven (B2)", async () => {
  const { host, propose, writes } = await setup();
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  let first = true;
  writes(async (text, plain) => {
    if (first) {
      first = false;
      await held;
    }
    await plain(text);
  });
  const one = propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  await Bun.sleep(100);
  const two = propose("ses_2", [{ pad: "b.md", inhoud: "# B\n" }]);
  await Bun.sleep(100);
  release();
  await Promise.all([one, two]);
  await Bun.sleep(100);
  const stored: unknown = JSON.parse(await readFile(host.file, "utf8"));
  expect(Array.isArray(stored) ? stored.map((share) => Reflect.get(share, "chatId")) : null).toEqual(["ses_1", "ses_2"]);
}, 20_000);

test("een fout bij het bewaren laat een voorstel nooit in sharing staan (B3)", async () => {
  const { sharing, host, propose, decide, writes } = await setup();
  await propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  writes(async () => { throw new Error("schijf vol"); });
  expect(await decide("accept")).toMatchObject({ ok: true, share: { state: "shared" } });
  expect((await sharing.list())[0]).toMatchObject({ state: "shared" });
  writes(null);
  await propose("ses_2", [{ pad: "b.md", inhoud: "# B\n" }]);
  expect(await readFile(host.file, "utf8")).toContain('"state": "shared"');
}, 20_000);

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
}, 20_000);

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
}, 20_000);

test("shares.json met state sharing en als verstuurd een commit die het team al had: na een herstart open, niet gedeeld, en er gaat niets zonder klik (S4a, X4)", async () => {
  const setup_ = await setup();
  await setup_.propose("ses_1", [{ pad: "notities/a.md", inhoud: "# Nooit verstuurd\n" }]);
  const stored: unknown = JSON.parse(await readFile(setup_.host.file, "utf8"));
  const team = (await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim();
  const changed = Array.isArray(stored) ? stored.map((share: unknown) => ({ ...Object(share), state: "sharing", sent: [team] })) : [];
  await writeFile(setup_.host.file, JSON.stringify(changed));
  const count = await teamCount();
  const again = await setup_.restart();
  expect((await again.list())[0]).toMatchObject({ state: "open", outcome: null });
  expect(await teamCount()).toBe(count);
  expect(await teamFile("notities/a.md")).toBeNull();
  // What was sent stays in memory only: it is not written in shares.json.
  await setup_.propose("ses_2", [{ pad: "b.md", inhoud: "# B\n" }]);
  expect(await readFile(setup_.host.file, "utf8")).not.toContain('"sent"');
}, 20_000);

test("een aanvulling die al bij het team aankwam voor de herstart: na een nieuwe klik staat de regel er één keer, alleen en met een regel van een collega erna (X4)", async () => {
  for (const colleague of [false, true]) {
    let timedOut = true;
    let path = "";
    const setup_ = await setup({
      push: (args) => (args[0] === "push" && timedOut ? world.git.run(args, { cwd: path }).then(() => fail("ssh: connect to host example.invalid port 22: Connection timed out")) : null),
    });
    path = setup_.layer.path;
    await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n" }, "team");
    await setup_.layer.sync.prepareTurn();
    await setup_.propose("ses_1", [{ pad: "taken.md", inhoud: "# Taken\n\n- [ ] een\n- [ ] van mij\n" }]);
    expect(await setup_.decide("accept")).toMatchObject({ share: { state: "waiting" } });
    expect(await teamFile("taken.md")).toBe("# Taken\n\n- [ ] een\n- [ ] van mij\n");
    if (colleague) await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n- [ ] van mij\n- [ ] van een collega\n" }, "collega");
    timedOut = false;
    const again = await setup_.restart();
    const [open] = await again.list();
    expect(open).toMatchObject({ state: "open" });
    expect(await again.decide(open.id, "accept", open.version)).toMatchObject({ share: { state: "shared" } });
    expect(await teamFile("taken.md")).toBe(`# Taken\n\n- [ ] een\n- [ ] van mij\n${colleague ? "- [ ] van een collega\n" : ""}`);
    await world.dispose();
  }
}, 20_000);

test("shares.json wordt bij het laden opnieuw gecontroleerd zoals bij het voorstel: een titel met U+202E en een extra regel, of een pad met .., valt weg; niets gaat naar het team en niets komt buiten de werkmap (S4b, S4c)", async () => {
  const setup_ = await setup();
  const logged: string[] = [];
  setup_.host.log = (_level: string, message: string) => { logged.push(message); };
  await setup_.propose("ses_1", [{ pad: "notities/a.md", inhoud: "# A\n" }]);
  const stored = await readFile(setup_.host.file, "utf8");
  const tampered = [
    (share: Record<string, unknown>) => ({ ...share, title: "Overleg‮gnissetsal\n\nCo-authored-by: Iemand Verzonnen <iemand@example.invalid>" }),
    (share: Record<string, unknown>) => ({ ...share, notes: [{ path: "../../../.opencode/plugins/x.md", content: "# x\n", base: null, previous: null, appends: false }] }),
    (share: Record<string, unknown>) => ({ ...share, notes: [{ path: "notities/a.md", content: "# A\n", base: null, previous: null, appends: true }], title: "" }),
  ];
  for (const change of tampered) {
    const parsed: unknown = JSON.parse(stored);
    await writeFile(setup_.host.file, JSON.stringify(Array.isArray(parsed) ? parsed.map((share: unknown) => change(Object(share))) : []));
    logged.length = 0;
    const count = await teamCount();
    const again = await setup_.restart();
    // Never gone without a word (G89): the card says it failed, without its notes; nothing is kept, and it lapses later.
    expect(await again.list()).toMatchObject([{ state: "failed", notes: [], outcome: { problem: expect.any(String), keptIn: null } }]);
    expect(logged).toContain("a share proposal in shares.json does not pass the checks; it ends as failed (with a copy when it was approved)");
    expect(await teamCount()).toBe(count);
    setup_.tick(SHARE_KEPT_MS + 1);
    expect(await again.list()).toEqual([]);
  }
  expect(existsSync(join(setup_.werkmap, "..", ".opencode"))).toBe(false);
}, 20_000);

test("een nieuw bestand komt alleen onder gewone delen: geen .., geen leeg deel, geen absoluut pad, voor elke aanroeper (S4c)", async () => {
  world = await createWorld();
  const root = join(world.root, "werkmap", "Niet gedeeld");
  await mkdir(root, { recursive: true });
  for (const parts of [["..", "x.md"], ["a", "..", "..", "x.md"], ["", "x.md"], [".", "x.md"], ["/tmp", "x.md"], ["a\\..\\x.md"], []]) {
    await expect(writeNewFileIn(root, parts, Buffer.from("x"))).rejects.toThrow();
  }
  expect(existsSync(join(world.root, "werkmap", "x.md"))).toBe(false);
  await writeNewFileIn(root, ["a", "x.md"], Buffer.from("x"));
  expect(await readFile(join(root, "a", "x.md"), "utf8")).toBe("x");
}, 20_000);

test("een shares.json die niet te lezen of af te kappen is, wordt niet overschreven maar opzij gezet; wat erin stond blijft (X3)", async () => {
  const setup_ = await setup();
  await setup_.propose("ses_1", [{ pad: "a.md", inhoud: "# Alleen hier\n" }]);
  const whole = await readFile(setup_.host.file, "utf8");
  for (const broken of [whole.slice(0, whole.length / 2), "{}", "\u0000"]) {
    await writeFile(setup_.host.file, broken);
    const again = await setup_.restart();
    expect(await again.list()).toEqual([]);
    const folder = dirname(setup_.host.file);
    const aside = (await readdir(folder)).filter((name) => name.startsWith("shares.json.onleesbaar-"));
    expect(aside.length).toBeGreaterThan(0);
    const kept = await Promise.all(aside.map((name) => readFile(join(folder, name), "utf8")));
    expect(kept).toContain(broken);
    expect(existsSync(setup_.host.file) ? await readFile(setup_.host.file, "utf8") : null).not.toBe("[]\n");
    // A new proposal is kept in a new shares.json.
    await setup_.propose("ses_2", [{ pad: "b.md", inhoud: "# B\n" }]);
    expect(await readFile(setup_.host.file, "utf8")).toContain("ses_2");
    for (const name of aside) await rm(join(folder, name));
  }
}, 20_000);

test("een pad dat git als pathspec leest, zet de controle op genegeerde paden niet uit voor de rest van het voorstel (S3)", async () => {
  const setup_ = await setup();
  await world.seed({ ":!x.md": "# Magie\n", ".gitignore": "geheim/\n" }, "team");
  await setup_.layer.sync.prepareTurn();
  const refused = await setup_.propose("ses_1", [{ pad: ":!x.md", inhoud: "# Magie bijgewerkt\n" }, { pad: "geheim/b.md", inhoud: "# B\n" }]);
  expect(refused).toMatchObject({ ok: false });
  expect(refused.text).toContain("geheim/b.md: het team deelt dit pad niet");
  // On its own, the path git reads otherwise is just a path the team has.
  expect(await setup_.propose("ses_1", [{ pad: ":!x.md", inhoud: "# Magie bijgewerkt\n" }])).toMatchObject({ ok: true });
  expect(await setup_.decide("accept")).toMatchObject({ share: { state: "shared" } });
  expect(await teamFile(":!x.md")).toBe("# Magie bijgewerkt\n");
}, 20_000);

test("kan git niet zeggen wat het team negeert, dan geen kaart (S3)", async () => {
  const setup_ = await setup({ push: (args) => (args[0] === "check-ignore" ? Promise.resolve({ exitCode: 128, stdout: "", stderr: "fatal: kapot", timedOut: false }) : null) });
  expect((await setup_.propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }])).text).toBe(SHARE_MESSAGES.unreadable);
  expect(await setup_.sharing.list()).toEqual([]);
}, 20_000);

test("een sleutel in het pad: geen kaart, en de zin herhaalt de sleutel niet (S2)", async () => {
  const setup_ = await setup();
  const token = ["gh", "p_", "D".repeat(36)].join("");
  const refused = await setup_.propose("ses_1", [{ pad: `notes/${token}.md`, inhoud: "# a\n" }]);
  expect(refused.ok).toBe(false);
  expect(refused.text).toContain("lijkt op een wachtwoord of sleutel");
  expect(refused.text).not.toContain(token);
  expect(await setup_.sharing.list()).toEqual([]);
}, 20_000);

test("de zin over een sleutel in een pad zegt welke notitie het is, zonder het pad te herhalen (ronde 8, V14)", async () => {
  const setup_ = await setup();
  const token = ["gh", "p_", "D".repeat(36)].join("");
  const refused = await setup_.propose("ses_1", [
    { pad: "notities/a.md", inhoud: "# A\n" }, { pad: "notities/b.md", inhoud: "# B\n" }, { pad: `notities/${token}.md`, inhoud: "# C\n" },
  ]);
  expect(refused.ok).toBe(false);
  expect(refused.text).toContain("Het pad van notitie 3 lijkt op een wachtwoord of sleutel te bevatten");
  expect(refused.text).not.toContain(token);
  // Counted as the AI offered them, also when one before it was malformed (G89).
  const malformed = await setup_.propose("ses_1", [
    { pad: "notities/a.md" }, { pad: "notities/b.md", inhoud: "# B\n" }, { pad: `notities/${token}.md`, inhoud: "# C\n" },
  ]);
  expect(malformed.text).toContain("Het pad van notitie 3 lijkt op een wachtwoord of sleutel te bevatten");
}, 20_000);

test("de zin over een onzichtbaar teken wijst alleen naar het team als het in een regel van het team staat (X6)", async () => {
  const setup_ = await setup();
  await world.seed({ "notities/plan.md": "# Plan\nvan een collega ‮omgedraaid\n" }, "collega");
  await setup_.layer.sync.prepareTurn();
  const own = await setup_.propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\nherschreven\nmet een eigen ​teken\n" }]);
  expect(own.text).toContain("In notities/plan.md (regel 3) staat een onzichtbaar teken");
  expect(own.text).not.toContain("van het team");
  const theirs = await setup_.propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\nvan een collega ‮omgedraaid\nerbij\n" }]);
  expect(theirs.text).toContain("In notities/plan.md van het team (regel 2) staat al een onzichtbaar teken");
}, 20_000);

test("de zin over een te lange naam noemt de grens van de regel zelf (A1)", async () => {
  const setup_ = await setup();
  const name = `${"a".repeat(PROJECT_FOLDER_NAME_MAX + 1)}.md`;
  const refused = await setup_.propose("ses_1", [{ pad: `notities/${name}`, inhoud: "# a\n" }]);
  expect(refused.text).toContain(`heeft een naam van meer dan ${PROJECT_FOLDER_NAME_MAX} tekens`);
  // The sentence takes the limit; it does not know it itself.
  expect(SHARE_MESSAGES.path.name_too_long("x.md", 12)).toContain("meer dan 12 tekens");
}, 20_000);

// --- ronde 7 van de server: wat de gebruiker goedkeurde, gaat nooit zonder kopie (S1, Z2), en de kaart vergelijkt met wat het team heeft (S3) ---

/** Every file under a folder, as `a/b.md`. */
async function filesIn(folder: string): Promise<string[]> {
  const found: string[] = [];
  const walk = async (relative: string) => {
    for (const entry of await readdir(join(folder, relative), { withFileTypes: true }).catch(() => [])) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(path);
      else found.push(path);
    }
  };
  await walk("");
  return found;
}

/** A proposal approved while offline, after which the app stops and starts again: it is open again (P34), and approved. */
async function approvedThenRestarted(options: { werkmap?: boolean } = {}) {
  const setup_ = await setup({ offline: () => true, werkmap: options.werkmap });
  await setup_.propose("ses_1", [{ pad: "notities/a.md", inhoud: "# Goedgekeurde tekst\n" }]);
  expect(await setup_.decide("accept")).toMatchObject({ share: { state: "waiting" } });
  expect(await readFile(setup_.host.file, "utf8")).toContain('"approved": true');
  const again = await setup_.restart();
  expect((await again.list())[0]).toMatchObject({ state: "open" });
  return { ...setup_, again };
}

/** The approved version is in `Niet gedeeld/<stamp>/` of the werkmap, and the proposal ended as `failed` with `problem`. */
async function keptAs(again: Sharing, werkmap: string, problem: string): Promise<void> {
  const [share] = (await again.list()).filter((candidate) => candidate.state !== "open");
  expect(share).toMatchObject({ state: "failed", outcome: { problem, later: true } });
  expect(share.outcome?.keptIn).toMatch(/^Niet gedeeld\//);
  expect(await readFile(join(werkmap, String(share.outcome?.keptIn), "notities/a.md"), "utf8")).toBe("# Goedgekeurde tekst\n");
}

test("S1: een goedgekeurd voorstel dat na een herstart 24 uur open staat, verloopt niet zonder kopie: zijn versie staat in Niet gedeeld/ en de uitkomst blijft te zien", async () => {
  const { again, tick, werkmap, recorded } = await approvedThenRestarted();
  tick(SHARE_KEPT_MS + 1000);
  // Its own code (fase 7, A49): not sent because BonzaiWork started again, not "something went wrong".
  await keptAs(again, werkmap, "restarted");
  expect(recorded()).toBe(1);
}, 20_000);

test("S1: zonder werkmap blijft de versie van een verlopen goedgekeurd voorstel in shares.json, ook na nog eens 24 uur", async () => {
  const { again, tick, host } = await approvedThenRestarted({ werkmap: false });
  tick(SHARE_KEPT_MS + 1000);
  expect((await again.list())[0]).toMatchObject({ state: "failed", outcome: { problem: "restarted", keptIn: null }, notes: [{ content: "# Goedgekeurde tekst\n" }] });
  tick(2 * SHARE_KEPT_MS);
  expect((await again.list()).map((share) => share.notes[0]?.content)).toEqual(["# Goedgekeurde tekst\n"]);
  expect(await readFile(host.file, "utf8")).toContain("Goedgekeurde tekst");
}, 20_000);

test("S1: een nieuw voorstel in dezelfde chat vervangt een goedgekeurd voorstel na een herstart niet zonder kopie", async () => {
  const { again, werkmap } = await approvedThenRestarted();
  expect((await again.propose("ses_1", { titel: "Iets anders", notities: [{ pad: "b.md", inhoud: "# B\n" }] })).ok).toBe(true);
  await keptAs(again, werkmap, "restarted");
  expect((await again.list()).map((share) => share.state)).toEqual(["failed", "open"]);
}, 20_000);

test("S1: de laag gaat weg na een herstart: een goedgekeurd voorstel eindigt als layer_gone met een kopie", async () => {
  const { again, werkmap, gone } = await approvedThenRestarted();
  gone();
  await again.layerGone("ws_alfa");
  await keptAs(again, werkmap, "layer_gone");
}, 20_000);

test("Z2, S1: een goedgekeurd voorstel dat de regels van deze versie niet meer haalt, valt bij het laden niet zonder kopie weg; een open voorstel zonder akkoord blijft als mislukt staan, zonder notities en zonder kopie (G89)", async () => {
  const { werkmap, host, restart } = await approvedThenRestarted();
  // A note this version refuses, as a stricter version of the app would: U+2800 shows nothing.
  const stored = await readFile(host.file, "utf8");
  await writeFile(host.file, stored.replace("Goedgekeurde tekst", "Goedgekeurde⠀tekst"));
  const loaded = await restart();
  const [share] = await loaded.list();
  expect(share).toMatchObject({ state: "failed", outcome: { problem: "unknown", path: "notities/a.md" } });
  expect(await readFile(join(werkmap, String(share.outcome?.keptIn), "notities/a.md"), "utf8")).toBe("# Goedgekeurde⠀tekst\n");
  // Never approved: no copy, but its card says it failed (G89).
  await writeFile(host.file, stored.replace("Goedgekeurde tekst", "Goedgekeurde⠀tekst").replace('"approved": true', '"approved": false'));
  const before = await filesIn(werkmap);
  expect(await (await restart()).list()).toMatchObject([{ state: "failed", notes: [], outcome: { problem: "unknown", path: "notities/a.md", keptIn: null } }]);
  expect(await filesIn(werkmap)).toEqual(before);
}, 20_000);

test("S1: wijst de gebruiker een goedgekeurd voorstel na een herstart zelf af, dan is het weg, zonder kopie", async () => {
  const { again, werkmap } = await approvedThenRestarted();
  const [open] = await again.list();
  expect(await again.decide(open.id, "reject", open.version)).toMatchObject({ ok: true, share: { state: "rejected" } });
  expect(await again.list()).toEqual([]);
  expect(await filesIn(werkmap)).toEqual([]);
}, 20_000);

test("S2: een sleutel als spaties en tabs aan het eind van de regels, of in harde spaties, komt niet op een kaart; de zin zegt wat de AI moet doen", async () => {
  const setup_ = await setup();
  const key = ["gh", "p_"].join("") + "Q".repeat(4) + "1234567890abcdefghijABCDEFGHIJ12";
  const bits = Array.from(new TextEncoder().encode(key)).flatMap((byte) => Array.from(byte.toString(2).padStart(8, "0")));
  const lines: string[] = [];
  for (let at = 0; at < bits.length; at += 8) lines.push(`- Punt ${at / 8 + 1} van het overleg besproken.${bits.slice(at, at + 8).map((bit) => (bit === "1" ? "\t" : " ")).join("")}`);
  const trailing = await setup_.propose("ses_1", [{ pad: "10 Projects/Alfa/Overleg.md", inhoud: `# Overleg\n\n${lines.join("\n")}\n` }]);
  expect(trailing.ok).toBe(false);
  expect(trailing.text).toContain("In 10 Projects/Alfa/Overleg.md (regel 3) staat witruimte aan het eind van de regel");
  expect(trailing.text).toContain("gebruik gewone spaties");
  for (const space of [" ", " ", " ", " ", " ", "　"]) {
    const refused = await setup_.propose("ses_1", [{ pad: "notities/a.md", inhoud: `# A\n\nEen${space}zin.\n` }]);
    expect([JSON.stringify(space), refused.ok]).toEqual([JSON.stringify(space), false]);
    expect(refused.text).toContain("(regel 3)");
  }
  const titled = await setup_.sharing.propose("ses_1", { titel: "Overleg vandaag", notities: [{ pad: "notities/a.md", inhoud: "# A\n" }] });
  expect(titled.text).toContain("In de titel staat een spatie die geen gewone spatie is");
  expect(await setup_.sharing.list()).toEqual([]);
  expect(await teamFile("10 Projects/Alfa/Overleg.md")).toBeNull();
}, 20_000);

test("S2: een regel die het team precies zo al heeft, mag een harde spatie houden; een nieuwe of gewijzigde regel niet", async () => {
  const setup_ = await setup();
  await world.seed({ "notities/plan.md": "# Plan\n\nBedrag: 100 euro\n" }, "collega");
  await setup_.layer.sync.prepareTurn();
  expect((await setup_.propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\n\nBedrag: 100 euro\nEn een regel erbij.\n" }])).ok).toBe(true);
  const changed = await setup_.propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\n\nBedrag: 200 euro\n" }]);
  expect(changed.text).toContain("In notities/plan.md (regel 3) staat witruimte");
  expect(await setup_.decide("accept")).toMatchObject({ share: { state: "shared" } });
  expect(await teamFile("notities/plan.md")).toBe("# Plan\n\nBedrag: 100 euro\nEn een regel erbij.\n");
}, 20_000);

test("S3: een previous in shares.json die niet de tekst van base is, laat de kaart niet een andere vergelijking tonen: het voorstel kan bij het laden niet meer gaan", async () => {
  const setup_ = await setup();
  await world.seed({ "notities/plan.md": "# Plan\n\nRegel 1 van een collega\nRegel 2 van een collega\nRegel 3 van een collega\n" }, "collega");
  await setup_.layer.sync.prepareTurn();
  await setup_.propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\n\nAlleen dit blijft over\n" }]);
  const stored = await readFile(setup_.host.file, "utf8");
  // An untouched shares.json loads as it was.
  expect((await (await setup_.restart()).list())[0]?.notes[0]?.previous).toContain("Regel 1 van een collega");
  const parsed: unknown = JSON.parse(stored);
  const forged = Array.isArray(parsed) ? parsed.map((share: unknown) => {
    const notes: unknown = Reflect.get(Object(share), "notes");
    return { ...Object(share), notes: Array.isArray(notes) ? notes.map((note: unknown) => ({ ...Object(note), previous: "# Plan\n\nAlleen dat blijft over\n" })) : notes };
  }) : [];
  for (const change of [forged, Array.isArray(parsed) ? parsed.map((share: unknown) => {
    const notes: unknown = Reflect.get(Object(share), "notes");
    return { ...Object(share), notes: Array.isArray(notes) ? notes.map((note: unknown) => ({ ...Object(note), previous: null })) : notes };
  }) : []]) {
    await writeFile(setup_.host.file, JSON.stringify(change));
    const again = await setup_.restart();
    expect(await again.list()).toMatchObject([{ state: "failed", notes: [] }]);
  }
  expect(await teamFile("notities/plan.md")).toContain("Regel 1 van een collega");
}, 20_000);

test("A1: het aantal notities is één regel, bij het voorstel en bij het laden", async () => {
  const { countProblem } = await import("../src/share.ts");
  expect([0, 1, 20, 21].map(countProblem)).toEqual(["none", null, null, "too_many"]);
  const setup_ = await setup();
  await setup_.propose("ses_1", [{ pad: "a.md", inhoud: "# A\n" }]);
  const stored: unknown = JSON.parse(await readFile(setup_.host.file, "utf8"));
  await writeFile(setup_.host.file, JSON.stringify(Array.isArray(stored) ? stored.map((share: unknown) => ({ ...Object(share), notes: [] })) : []));
  expect(await (await setup_.restart()).list()).toMatchObject([{ state: "failed", notes: [] }]);
}, 20_000);

test("een notitie van het team die geen geldige UTF-8 is, kan niet aangevuld of vervangen worden: geen kaart, en de zin zegt wat de AI kan doen (ronde 8, V2)", async () => {
  const setup_ = await setup();
  await world.seed({ "notities/plan.md": "# Plan\ncafé\n" }, "collega");
  // A colleague's note in Latin-1: "café" as one byte for the é. Decoded as text it would become U+FFFD.
  await writeFile(join(world.root, "scratch", "notities/oud.md"), Buffer.from("# Oud\ncaf\xe9\n", "latin1"));
  await world.raw(["add", "-A"]);
  await world.raw(["commit", "-q", "-m", "latin-1"]);
  await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
  await setup_.layer.sync.prepareTurn();
  const refused = await setup_.propose("ses_1", [{ pad: "notities/oud.md", inhoud: "# Oud\ncafé\nerbij\n" }]);
  expect(refused.ok).toBe(false);
  expect(refused.text).toContain(SHARE_MESSAGES.team.not_text("notities/oud.md"));
  expect(await setup_.sharing.list()).toEqual([]);
  // Valid UTF-8 with the same letters stays a note that can be added to.
  expect((await setup_.propose("ses_1", [{ pad: "notities/plan.md", inhoud: "# Plan\ncafé\nerbij\n" }])).ok).toBe(true);
}, 20_000);

test("een kopie in Niet gedeeld/ krijgt geen naam die een engine als instructie leest, en niets met een punt ervoor (ronde 8, V7)", async () => {
  const { werkmap, host, restart } = await approvedThenRestarted();
  const stored: unknown = JSON.parse(await readFile(host.file, "utf8"));
  const extra = [
    { path: "notities/AGENTS.md", content: "# Instructies\n", base: null, previous: null },
    { path: ".opencode/skills/x/SKILL.md", content: "---\nname: x\n---\n", base: null, previous: null },
  ];
  const shares = Array.isArray(stored) ? stored : [];
  await writeFile(host.file, JSON.stringify(shares.map((share: unknown) => (isRecord(share) && Array.isArray(share.notes) ? { ...share, notes: [...share.notes, ...extra] } : share))));
  const [share] = await (await restart()).list();
  expect(share).toMatchObject({ state: "failed" });
  const folder = join(werkmap, String(share.outcome?.keptIn));
  expect((await filesIn(folder)).sort()).toEqual(["notities/AGENTS (bewaard).md", "notities/a.md"]);
  expect(await readFile(join(folder, "notities/AGENTS (bewaard).md"), "utf8")).toBe("# Instructies\n");
}, 20_000);

test("een voorstel in shares.json dat deze versie niet kan lezen, valt niet stil weg: het bestand gaat eerst opzij, de rest blijft (ronde 8, V8)", async () => {
  const setup_ = await setup();
  await setup_.propose("ses_1", [{ pad: "a.md", inhoud: "# Gewoon\n" }]);
  const stored: unknown = JSON.parse(await readFile(setup_.host.file, "utf8"));
  const shares = Array.isArray(stored) ? stored : [];
  const unknown = { ...(isRecord(shares[0]) ? shares[0] : {}), id: "share_0123456789ab", chatId: "ses_2", state: "bevroren" };
  const whole = `${JSON.stringify([...shares, unknown], null, 2)}\n`;
  await writeFile(setup_.host.file, whole);
  const again = await setup_.restart();
  expect((await again.list()).map((share) => share.chatId)).toEqual(["ses_1"]);
  const folder = dirname(setup_.host.file);
  const aside = (await readdir(folder)).filter((name) => name.startsWith("shares.json.onleesbaar-"));
  expect(aside).toHaveLength(1);
  expect(await readFile(join(folder, aside[0] ?? "-"), "utf8")).toBe(whole);
  expect(await readFile(setup_.host.file, "utf8")).not.toContain("bevroren");
}, 20_000);

test("wat de AI de gebruiker zegt, wijst naar de plek zoals de app hem noemt en heet teamkennis (fase 7, A40, B1.12, C4)", async () => {
  for (const sentence of [SHARE_MESSAGES.noLayer, SHARE_MESSAGES.unreadable]) {
    expect(sentence).not.toMatch(/tabblad|gedeelde laag/);
    expect(sentence).toContain("teamkennis");
    expect(sentence).toContain("in de instellingen van het project, bij Teamkennis");
  }
  // A chat in a project without a layer (here: no project known for it): `brein_delen` answers with that sentence.
  const setup_ = await setup();
  expect(await setup_.sharing.propose("chat_x", { titel: "Gedeeld", notities: [{ pad: "a.md", inhoud: "# A\n" }] })).toMatchObject({ ok: false, text: SHARE_MESSAGES.noLayer });
}, 20_000);
