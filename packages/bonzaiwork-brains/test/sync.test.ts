import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { PROJECTS_FOLDER, SHARED_LAYER_MESSAGES } from "@bonzaiwork/policy";

import { sharedLayerFiles, syncContextLayer } from "../src/context-layer.ts";
import { SYNC_MESSAGES } from "../src/messages.ts";
import { BrainCloneError, BrainSync, SHARED_KEEP_LIMITS, type Unshared } from "../src/sync.ts";
import { createGit, type Git } from "../src/git.ts";
import { createWorld, fail, failing, type Device, type World } from "./world.ts";

/**
 * The personal brain with its own private repository (F3) keeps sharing, conflicts and offline:
 * two devices on one repository are the user's two laptops. A project's shared layer only
 * receives (delen-op-verzoek fase 3, contract B6, B9, B10, B11).
 */
let world: World;
afterEach(async () => { await world?.dispose(); });

const log = async (w: World, format = "%an|%s") => (await w.git.ok(["log", "--format=" + format, "main"], { cwd: w.bare })).trim().split("\n");
const onServer = async (w: World, path: string) => (await w.git.run(["show", `main:${path}`], { cwd: w.bare })).stdout;
const offlineError = "ssh: Could not resolve hostname gitlab.com: Name or service not known\nfatal: Could not read from remote repository.";

describe("twee apparaten op één persoonlijk brein", () => {
  test("A deelt na een beurt, B ziet het vóór zijn beurt", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/offertes.md", "Offertes gaan via de teamleider.\n");
    const turn = await a.sync.finishTurn({ title: "Offerteproces  vastleggen", chatId: "ses_1" });
    expect(turn).toMatchObject({ committed: true, shared: true });
    expect(turn.status.state).toBe("synced");
    const [message] = (await world.git.ok(["log", "-1", "--format=%B", "main"], { cwd: world.bare })).split("\n\n");
    expect(message).toBe("Offerteproces vastleggen");
    expect(await world.git.ok(["log", "-1", "--format=%an <%ae>%n%(trailers:key=BonzaiWork-Chat,valueonly)", "main"], { cwd: world.bare }))
      .toContain("Anna <anna@example.invalid>\nses_1");

    const before = await b.sync.prepareTurn();
    expect(before.state).toBe("synced");
    expect(await readFile(join(b.path, "knowledge/offertes.md"), "utf8")).toContain("teamleider");
  }, 20_000);

  test("eigen wijzigingen en die van de AI komen in aparte commits", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("knowledge/eigen.md", "Zelf getypt in Obsidian.\n");
    await a.sync.prepareTurn();
    await a.write("knowledge/ai.md", "Door de AI.\n");
    await a.sync.finishTurn({ title: "Beurt", chatId: "ses_2" });
    expect((await log(world, "%s")).slice(0, 2)).toEqual(["Beurt", "Eigen wijzigingen"]);
    expect(await world.git.ok(["show", "--name-only", "--format=", "main~1"], { cwd: world.bare })).toContain("knowledge/eigen.md");
  }, 20_000);

  test("wie later deelt, haalt eerst op en deelt dan ook", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/a.md", "A\n");
    await b.write("knowledge/b.md", "B\n");
    await a.sync.finishTurn({ title: "A", chatId: "ses_a" });
    const second = await b.sync.finishTurn({ title: "B", chatId: "ses_b" });
    expect(second.shared).toBe(true);
    expect(await onServer(world, "knowledge/a.md")).toBe("A\n");
    expect(await onServer(world, "knowledge/b.md")).toBe("B\n");
  }, 20_000);
});

describe("conflict (persoonlijk brein)", () => {
  test("niets gaat verloren, en 'Bewaar mijn versie apart' zet de map terug", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/korting.md": "Korting: 10%\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/korting.md", "Korting: 15%\n");
    await a.sync.finishTurn({ title: "A", chatId: "ses_a" });
    await b.write("knowledge/korting.md", "Korting: 20%\n");
    const turn = await b.sync.finishTurn({ title: "B", chatId: "ses_b" });
    expect(turn.shared).toBe(false);
    expect(turn.status.state).toBe("conflict");
    expect(turn.status.conflictFiles).toEqual(["knowledge/korting.md"]);
    expect(turn.status.conflictBy).toBe("Anna");
    expect(turn.status).toMatchObject({ errorCode: "conflict", errorData: null });
    // B's version is still committed locally.
    expect((await b.git(["show", "HEAD:knowledge/korting.md"])).stdout).toBe("Korting: 20%\n");
    // Updating pauses; the folder keeps B's version meanwhile.
    expect((await b.sync.prepareTurn()).state).toBe("conflict");

    const apart = await b.sync.keepMineApart();
    expect(apart.branch).toMatch(/^bonzaiwork\/bram\/\d{8}-\d{4}$/);
    expect((await world.git.ok(["show", `${apart.branch}:knowledge/korting.md`], { cwd: world.bare }))).toBe("Korting: 20%\n");
    expect(await readFile(join(b.path, "knowledge/korting.md"), "utf8")).toBe("Korting: 15%\n");
    expect(apart.status.state).toBe("synced");
  }, 20_000);
});

describe("Bewaar mijn versie apart verliest niets (review #5)", () => {
  test("wat na het conflict getypt is gaat mee; wat niet vast te leggen is, staat in _bewaard/", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/korting.md": "10%\n", "knowledge/groot.md": "klein\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram", { sizeLimitBytes: 64 });
    await a.write("knowledge/korting.md", "15%\n");
    await a.sync.finishTurn({ title: "A", chatId: "a" });
    await b.write("knowledge/korting.md", "20%\n");
    expect((await b.sync.finishTurn({ title: "B", chatId: "b" })).status.state).toBe("conflict");
    // After the conflict, Bram keeps working in Obsidian, and a tracked file grows too large to record.
    await b.write("knowledge/nieuw.md", "Na het conflict\n");
    await b.write("knowledge/groot.md", "x".repeat(200));
    const apart = await b.sync.keepMineApart();
    expect(apart.branch).not.toBeNull();
    const branch = apart.branch ?? "";
    expect(await world.git.ok(["show", `${branch}:knowledge/nieuw.md`], { cwd: world.bare })).toBe("Na het conflict\n");
    expect(await world.git.ok(["show", `${branch}:knowledge/korting.md`], { cwd: world.bare })).toBe("20%\n");
    // The advice as a code, with the folder (fase 7, B1.3).
    const [notice] = apart.status.notices;
    const folder = notice?.code === "kept_copies" ? notice.folder : "";
    expect(folder).toMatch(/^_bewaard\/[^/]+$/);
    expect(apart.status.notices).toEqual([{ code: "kept_copies", folder }]);
    expect(await readFile(join(b.path, folder, "knowledge/groot.md"), "utf8")).toBe("x".repeat(200));
    expect(await readFile(join(b.path, "knowledge/groot.md"), "utf8")).toBe("klein\n");
  }, 20_000);
});

describe("Laat de AI het samenvoegen (persoonlijk brein)", () => {
  const conflicted = async () => {
    world = await createWorld();
    await world.seed({ "knowledge/korting.md": "# Korting\n\nStandaard: 10%\n", "knowledge/log.md": "# Log\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/korting.md", "# Korting\n\nStandaard: 15%\n");
    await a.write("knowledge/a.md", "Van Anna\n");
    await a.sync.finishTurn({ title: "A", chatId: "ses_a" });
    await b.write("knowledge/korting.md", "# Korting\n\nStandaard: 10%, vaste klanten 20%\n");
    expect((await b.sync.finishTurn({ title: "B", chatId: "ses_b" })).status.state).toBe("conflict");
    return b;
  };

  test("beide versies in de notitie, een chat voegt samen, de beurt deelt het", async () => {
    const b = await conflicted();
    const merge = await b.sync.startAiMerge();
    expect(merge.files).toEqual(["knowledge/korting.md"]);
    expect(merge.status.merging).toBe(true);
    expect(merge.status.errorCode).toBe("merging");
    expect(merge.prompt).toContain("`knowledge/korting.md`");
    expect(merge.prompt).toContain("Anna");
    const both = await readFile(join(b.path, "knowledge/korting.md"), "utf8");
    expect(both).toContain("<<<<<<<");
    expect(both).toContain("15%");
    expect(both).toContain("vaste klanten 20%");
    // Anna's other note came along with the merge.
    expect(await readFile(join(b.path, "knowledge/a.md"), "utf8")).toBe("Van Anna\n");

    // The chat's turn ends with two versions still there: nothing is shared.
    const early = await b.sync.finishTurn({ title: "Samenvoegen", chatId: "ses_m" });
    expect(early.shared).toBe(false);
    expect(early.status.error).toContain("nog twee versies");
    expect(early.status).toMatchObject({ errorCode: "merge_unfinished", errorData: { count: 1 } });

    // A secret in the merged note blocks the merge commit too (review #5).
    await b.write("knowledge/korting.md", "# Korting\n\nStandaard: 15%\nghp_abcdefghijklmnopqrstuvwxyz0123456789AB\n");
    const leaked = await b.sync.finishTurn({ title: "Samenvoegen", chatId: "ses_m" });
    expect(leaked.shared).toBe(false);
    expect(leaked.status.error).toContain("wachtwoord of sleutel");
    // The chat merged them.
    await b.write("knowledge/korting.md", "# Korting\n\nStandaard: 15%, vaste klanten 20%\n");
    const done = await b.sync.finishTurn({ title: "Samenvoegen", chatId: "ses_m" });
    expect(done.shared).toBe(true);
    expect(done.status.state).toBe("synced");
    expect(await onServer(world, "knowledge/korting.md")).toBe("# Korting\n\nStandaard: 15%, vaste klanten 20%\n");
    expect(await onServer(world, "knowledge/a.md")).toBe("Van Anna\n");
    const subjects = (await world.git.ok(["log", "-3", "--format=%s|%(trailers:key=BonzaiWork-Chat,valueonly)", "main"], { cwd: world.bare })).trim();
    expect(subjects).toContain("Samengevoegd met de versie van het team|ses_m");
  }, 20_000);

  test("na een herstart staat de samenvoeging er nog; apart bewaren kan ook dan", async () => {
    const b = await conflicted();
    await b.sync.startAiMerge();
    const again = new BrainSync({ git: world.git, record: b.sync.snapshot, author: () => ({ name: "Bram", email: "bram@example.invalid" }), save: async () => {} });
    const opened = await again.open();
    expect(opened.state).toBe("conflict");
    expect(opened.merging).toBe(true);
    expect((await again.prepareTurn()).state).toBe("conflict");
    const apart = await again.keepMineApart();
    expect(apart.branch).not.toBeNull();
    expect(apart.status.state).toBe("synced");
    expect(await readFile(join(b.path, "knowledge/korting.md"), "utf8")).toBe("# Korting\n\nStandaard: 15%\n");
    again.dispose();
  }, 20_000);
});

describe("offline en zonder schrijfrechten (persoonlijk brein)", () => {
  test("offline blijven commits lokaal en worden later vanzelf gedeeld", async () => {
    world = await createWorld();
    let offline = false;
    const git = failing(world.git, (args) => offline && (args.includes("push") || args.includes("fetch")) ? fail(offlineError) : null);
    const a = await world.device("Anna", { git, retryDelaysMs: [50] });
    offline = true;
    await a.write("knowledge/trein.md", "Geschreven in de trein.\n");
    const turn = await a.sync.finishTurn({ title: "Trein", chatId: "ses_t" });
    expect(turn).toMatchObject({ committed: true, shared: false });
    expect(turn.status).toMatchObject({ state: "offline", ahead: 1 });
    expect(turn.status.error).toContain("weer online");
    offline = false;
    for (let attempt = 0; attempt < 80 && (await a.sync.status()).state !== "synced"; attempt += 1) await Bun.sleep(25);
    expect((await a.sync.status()).state).toBe("synced");
    expect(await onServer(world, "knowledge/trein.md")).toBe("Geschreven in de trein.\n");
    a.sync.dispose();
  }, 20_000);

  test("een retry na offline wacht op een stille map (review #5)", async () => {
    world = await createWorld();
    let offline = false;
    const git = failing(world.git, (args) => offline && (args.includes("push") || args.includes("fetch")) ? fail(offlineError) : null);
    let busy = true;
    const a = await world.device("Anna", { git, retryDelaysMs: [30], busy: async () => busy });
    offline = true;
    await a.write("knowledge/a.md", "a\n");
    expect((await a.sync.finishTurn({ title: "A", chatId: "a" })).status.state).toBe("offline");
    offline = false;
    await Bun.sleep(200);
    expect(await onServer(world, "knowledge/a.md")).toBe("");
    busy = false;
    for (let attempt = 0; attempt < 80 && (await a.sync.status()).state !== "synced"; attempt += 1) await Bun.sleep(25);
    expect(await onServer(world, "knowledge/a.md")).toBe("a\n");
    a.sync.dispose();
  }, 20_000);

  test("een beschermde branch geeft 'alleen lezen', de commit blijft", async () => {
    world = await createWorld();
    let protectedBranch = true;
    const git = failing(world.git, (args) => protectedBranch && args.includes("push")
      ? fail("remote: GitLab: You are not allowed to push code to protected branches on this project.\nTo gitlab.com:team/brein.git\n ! [remote rejected] HEAD -> main (pre-receive hook declined)") : null);
    const a = await world.device("Anna", { git });
    await a.write("knowledge/x.md", "x\n");
    const turn = await a.sync.finishTurn({ title: "X", chatId: "ses_x" });
    expect(turn.status).toMatchObject({ state: "read_only", ahead: 1 });
    protectedBranch = false;
    expect((await a.sync.share()).state).toBe("synced");
  }, 20_000);
});

describe("wat er meegaat (persoonlijk brein)", () => {
  test("Markdown vanzelf; nooit wat geen Markdown is, te groot is, in een map van de engine staat of een bijlage van een chat is, ook niet in een werkmap", async () => {
    world = await createWorld();
    const a = await world.device("Anna", { sizeLimitBytes: 1000 });
    await a.write("knowledge/ok.md", "ok\n");
    await a.write("presentatie.pptx", "binary");
    // The folders of the engine stay on the device (fase 4, ronde 5 of the regie): an own skill, its script, a command.
    await a.write(".opencode/skills/pptx/SKILL.md", "---\nname: pptx\ndescription: Presentaties\n---\nGebruik maak.py.\n");
    await a.write(".opencode/skills/pptx/maak.py", "print(2)\n");
    await a.write(".opencode/commands/kort.md", "---\ndescription: Kort\n---\nVat samen.\n");
    await a.write("10 Projects/Alfa/.opencode/modes/m.md", "mode\n");
    await a.write(".opencode/openwork/inbox/bijlage.md", "privé\n");
    await a.write("knowledge/groot.md", "x".repeat(2000));
    // A werkmap (delen-op-verzoek fase 3): its notes go along, its chat attachments and agents never.
    await a.write("10 Projects/Alfa/notulen.md", "# Notulen\n");
    await a.write("10 Projects/Alfa/.opencode/openwork/inbox/bijlage.md", "privé\n");
    await a.write("10 Projects/Alfa/.opencode/agents/helper.md", "agent\n");
    await a.write("10 Projects/Alfa/.claude/commands/c.md", "commando\n");
    const turn = await a.sync.finishTurn({ title: "Mix", chatId: "ses_m" });
    expect(turn.shared).toBe(true);
    const files = (await world.git.ok(["show", "--name-only", "--format=", "main"], { cwd: world.bare })).trim().split("\n").sort();
    expect(files).toEqual(["10 Projects/Alfa/notulen.md", "knowledge/ok.md"]);
    // What is not Markdown is never part of a personal brain's history, not even reported (N5); neither is a folder of the engine: that is the design.
    expect(turn.status.unshared).toEqual([{ path: "knowledge/groot.md", reason: "too_large" }]);
  }, 20_000);

  // Delen-op-verzoek fase 4 (K6): the link to a project's shared layer never takes the team's notes
  // into the personal brain's history. On Linux and macOS git sees the link as one item; Git for
  // Windows may see the junction as a folder, which the real folder here plays.
  for (const kind of ["een link", "een echte map"] as const) {
    test(`_gedeeld in een werkmap als ${kind}: niets ervan in de geschiedenis, en niet gemeld; elders telt een map _gedeeld gewoon`, async () => {
      world = await createWorld();
      const a = await world.device("Anna");
      const team = join(world.root, "kloon");
      await mkdir(join(team, "kennis"), { recursive: true });
      await writeFile(join(team, "AGENTS.md"), "# Team\n");
      await writeFile(join(team, "kennis", "notitie.md"), "# Van het team\n");
      await mkdir(join(a.path, PROJECTS_FOLDER, "Alfa"), { recursive: true });
      const shared = join(a.path, PROJECTS_FOLDER, "Alfa", "_gedeeld");
      if (kind === "een link") await symlink(team, shared, "dir");
      else {
        await mkdir(join(shared, "kennis"), { recursive: true });
        await writeFile(join(shared, "AGENTS.md"), "# Team\n");
        await writeFile(join(shared, "kennis", "notitie.md"), "# Van het team\n");
      }
      await a.write("10 Projects/Alfa/notulen.md", "# Notulen\n");
      await a.write("30 Resources/_gedeeld/eigen.md", "# Van mij\n");
      const turn = await a.sync.finishTurn({ title: "Werkmap", chatId: "ses_w" });
      expect(turn.shared).toBe(true);
      const tracked = (await a.git(["ls-files"])).stdout.trim().split("\n");
      expect(tracked).toContain("10 Projects/Alfa/notulen.md");
      expect(tracked).toContain("30 Resources/_gedeeld/eigen.md");
      expect(tracked.filter((path) => path.includes("Alfa/_gedeeld"))).toEqual([]);
      expect(turn.status.unshared).toEqual([]);
      expect((await a.git(["status", "--porcelain", "--ignored=no"])).stdout.trim()).toBe("");
      // The team's files are still there.
      expect(await readFile(join(team, "kennis", "notitie.md"), "utf8")).toBe("# Van het team\n");
    }, 20_000);
  }

  test("een geheim blokkeert de hele commit", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("knowledge/ok.md", "ok\n");
    await a.write("knowledge/notitie.md", "sleutel:\n-----BEGIN OPENSSH PRIVATE KEY-----\nabc\n");
    const turn = await a.sync.finishTurn({ title: "Geheim", chatId: "ses_g" });
    expect(turn).toMatchObject({ committed: false, shared: false, blockedBy: "knowledge/notitie.md" });
    expect(turn.status.state).toBe("error");
    expect(turn.status.error).toContain("knowledge/notitie.md");
    expect(await onServer(world, "knowledge/ok.md")).toBe("");
    // Removing it clears the problem with the next turn.
    await a.write("knowledge/notitie.md", "zonder sleutel\n");
    expect((await a.sync.finishTurn({ title: "Opgeruimd", chatId: "ses_g" })).status.state).toBe("synced");
  }, 20_000);

  test("alle bestanden met een geheim staan in één melding, met regel, zonder de sleutel zelf", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const key = "sk-1234567890abcdefghijklmn";
    await a.write("knowledge/a.md", `# A\n\nAuthorization: Bearer ${key}\n`);
    await a.write("knowledge/b.md", "# B\nghp_abcdefghijklmnopqrstuvwxyz0123456789AB\n");
    const turn = await a.sync.finishTurn({ title: "Geheimen", chatId: "ses_g2" });
    expect(turn).toMatchObject({ committed: false, shared: false, blockedBy: "knowledge/a.md" });
    expect(turn.status).toMatchObject({ state: "error", fixInNotes: true });
    expect(turn.status.error).toContain("2 bestanden");
    // The code with every file; the kind and the line are in the sentence, never the key itself (fase 7, B1.3).
    expect(turn.status.errorCode).toBe("secret");
    expect(turn.status.errorData?.secrets).toEqual([{ path: "knowledge/a.md" }, { path: "knowledge/b.md" }]);
    expect(JSON.stringify(turn.status.errorData)).not.toContain(key);
    expect(turn.status.error).toContain("knowledge/a.md (API-sleutel, regel 3)");
    expect(turn.status.error).toContain("knowledge/b.md (GitHub-token, regel 2)");
    expect(turn.status.error).not.toContain(key);
    // Fixing one leaves the other named; fixing both shares.
    await a.write("knowledge/a.md", "# A\n\nAuthorization: Bearer REDACTED\n");
    const half = await a.sync.finishTurn({ title: "Half", chatId: "ses_g2" });
    expect(half.status.error).toContain("knowledge/b.md");
    expect(half.status.error).not.toContain("knowledge/a.md");
    await a.write("knowledge/b.md", "# B\n");
    expect((await a.sync.finishTurn({ title: "Opgeruimd", chatId: "ses_g2" })).status.state).toBe("synced");
  }, 20_000);

  test("een buiten de chat opgelost geheim deelt met Opnieuw proberen; een weggehaald bestand laat het brein niet op Actie nodig staan (#23)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const key = "ghp_abcdefghijklmnopqrstuvwxyz0123456789AB";
    await a.write("knowledge/a.md", `# A\n${key}\n`);
    expect((await a.sync.finishTurn({ title: "x", chatId: "s" })).status).toMatchObject({ state: "error", repairable: false, fixInNotes: true });
    // Fixed in Obsidian: no turn follows, only the button.
    await a.write("knowledge/a.md", "# A\n");
    expect(await a.sync.share()).toMatchObject({ state: "synced", error: null, repairable: false, fixInNotes: false });
    expect(await onServer(world, "knowledge/a.md")).toBe("# A\n");
    await a.write("knowledge/b.md", `# B\n${key}\n`);
    expect((await a.sync.finishTurn({ title: "y", chatId: "s" })).status.state).toBe("error");
    await rm(join(a.path, "knowledge/b.md"));
    // Nothing is left to record; the block is still over.
    expect(await a.sync.share()).toMatchObject({ state: "synced", error: null });
  }, 20_000);

  test("een plugin of agent die de AI zelf maakt, gaat niet vanzelf mee", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write(".opencode/plugins/nieuw.js", "export default {}\n");
    await a.write(".opencode/agents/nieuw.md", "agent\n");
    await a.write("knowledge/x.md", "x\n");
    const turn = await a.sync.finishTurn({ title: "x", chatId: "s" });
    expect(turn.shared).toBe(true);
    expect(await onServer(world, "knowledge/x.md")).toBe("x\n");
    expect(await onServer(world, ".opencode/agents/nieuw.md")).toBe("");
    expect(await onServer(world, ".opencode/plugins/nieuw.js")).toBe("");
    expect(turn.status.unshared).toEqual([]);
  }, 20_000);
});

describe("de mappen van de engine blijven op het apparaat (fase 4, ronde 5 van de regie)", () => {
  test("eigen skills, commando's en instellingen in .opencode, .claude en .agents blijven hier zoals ze zijn, ook met tekst die iets kan doen; niets gemeld, en een tweede apparaat werkt gewoon bij", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const own = {
      ".opencode/skills/offerte/SKILL.md": "---\nname: offerte\ndescription: Offertes\n---\nSchrijf een offerte voor $ARGUMENTS.\n",
      ".opencode/skills/eigen/SKILL.md": "---\nname: eigen\ndescription: Eigen\n---\nVat @notities/week.md samen.\n",
      ".opencode/commands/lijst.md": "---\ndescription: Lijst\n---\nUit: !`ls`\n",
      ".opencode/commands/kop.md": "---json\n{ \"description\": \"x\" }\n---\nTekst\n",
      ".claude/commands/kort.md": "Vat $ARGUMENTS samen.\n",
      ".agents/skills/plan/SKILL.md": "---\nname: plan\ndescription: Plannen\n---\nMaak een plan.\n",
    };
    for (const [path, content] of Object.entries(own)) await a.write(path, content);
    await a.write("knowledge/gewoon.md", "gewoon\n");
    const turn = await a.sync.finishTurn({ title: "Eigen", chatId: "ses_e" });
    expect(turn.shared).toBe(true);
    expect(turn.status).toMatchObject({ state: "synced", error: null, unshared: [] });
    expect(await onServer(world, "knowledge/gewoon.md")).toBe("gewoon\n");
    for (const [path, content] of Object.entries(own)) {
      expect(await onServer(world, path)).toBe("");
      expect(await readFile(join(a.path, path), "utf8")).toBe(content);
    }
    expect((await a.git(["ls-files", "--", ".opencode", ".claude", ".agents"])).stdout).toBe("");
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(b.path, "knowledge/gewoon.md"), "utf8")).toBe("gewoon\n");
    for (const path of Object.keys(own)) expect(existsSync(join(b.path, path))).toBe(false);
  }, 20_000);

  test("wat een oudere versie al deelde, gaat uit de geschiedenis en blijft op beide apparaten op schijf zoals het daar is", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const path = ".opencode/skills/oud/SKILL.md";
    // As an older BonzaiWork did: the skill in the history of both devices.
    await a.write(path, "---\nname: oud\ndescription: Oud\n---\nVersie van Anna.\n");
    await a.git(["add", "-f", "--", path]);
    await a.git(["commit", "-q", "-m", "Oud\n\nVia BonzaiWork"]);
    await a.git(["push", "-q", "origin", "HEAD:refs/heads/main"]);
    await b.git(["fetch", "-q", "origin", "+refs/heads/main:refs/remotes/origin/main"]);
    await b.git(["merge", "-q", "--ff-only", "refs/remotes/origin/main"]);
    // Each device has worked on it since.
    await a.write(path, "---\nname: oud\ndescription: Oud\n---\nVersie van Anna, bijgewerkt.\n");
    await b.write(path, "---\nname: oud\ndescription: Oud\n---\nVersie van Bram.\n");
    await a.write("knowledge/a.md", "a\n");
    expect((await a.sync.finishTurn({ title: "A", chatId: "ses_a" })).status).toMatchObject({ state: "synced", error: null, unshared: [] });
    expect(await onServer(world, path)).toBe("");
    expect(await onServer(world, "knowledge/a.md")).toBe("a\n");
    await b.write("knowledge/b.md", "b\n");
    expect((await b.sync.finishTurn({ title: "B", chatId: "ses_b" })).status).toMatchObject({ state: "synced", error: null });
    expect(await a.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(a.path, "knowledge/b.md"), "utf8")).toBe("b\n");
    expect(await readFile(join(b.path, "knowledge/a.md"), "utf8")).toBe("a\n");
    expect(await readFile(join(a.path, path), "utf8")).toContain("Versie van Anna, bijgewerkt.");
    expect(await readFile(join(b.path, path), "utf8")).toContain("Versie van Bram.");
    expect(await onServer(world, path)).toBe("");
  }, 20_000);

  test("een map van de engine in een andere schrijfwijze of als korte naam gaat ook niet mee, en wordt niet gemeld (U1, U2)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const paths = [".OpenCode/agents/x.md", ".opencode /agents/y.md", ".Claude/commands/z.md", "OPENCO~1/plugin/p.md", "10 Projects/Alfa/.AGENTS/skills/s/SKILL.md"];
    for (const path of paths) await a.write(path, "---\ndescription: x\n---\nTekst\n");
    await a.write("knowledge/gewoon.md", "gewoon\n");
    const turn = await a.sync.finishTurn({ title: "Varianten", chatId: "ses_v" });
    expect(turn.status).toMatchObject({ state: "synced", error: null, unshared: [] });
    for (const path of paths) {
      expect(await onServer(world, path)).toBe("");
      expect(existsSync(join(a.path, path))).toBe(true);
    }
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(b.path, "knowledge/gewoon.md"), "utf8")).toBe("gewoon\n");
  }, 20_000);

  test("een gewone naam met een tilde gaat mee en komt binnen; een korte naam van .opencode niet (U1)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const ordinary = ["todo~1.md", "v~2.md", "Q1~2/a.md", "NOTITI~1/a.md"];
    for (const path of ordinary) await a.write(path, "notitie\n");
    const turn = await a.sync.finishTurn({ title: "Tildes", chatId: "ses_t" });
    expect(turn.status).toMatchObject({ state: "synced", unshared: [] });
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    for (const path of ordinary) expect(await readFile(join(b.path, path), "utf8")).toBe("notitie\n");
    await world.seed({ "OPENCO~1/skills/x/SKILL.md": "---\nname: x\ndescription: x\n---\nTekst\n" });
    const refused = await b.sync.prepareTurn();
    expect(refused.state).toBe("error");
    expect(refused.error).toContain("(OPENCO~1/skills/x/SKILL.md)");
  }, 20_000);

  test("een gedeelde notitie die hier een link wordt: de gedeelde versie blijft, en als bijwerken daarop wacht, zegt de zin waarom (X1)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/a.md", "a\n");
    await a.write("knowledge/doel.md", "doel\n");
    await a.sync.finishTurn({ title: "Eerst", chatId: "ses_1" });
    expect(await b.sync.prepareTurn()).toMatchObject({ error: null });
    await rm(join(a.path, "knowledge/a.md"));
    await symlink("doel.md", join(a.path, "knowledge/a.md"));
    await a.write("knowledge/eigen.md", "eigen\n");
    await b.write("knowledge/van-b.md", "b\n");
    await b.sync.finishTurn({ title: "B", chatId: "ses_b" });
    const turn = await a.sync.finishTurn({ title: "A", chatId: "ses_a" });
    expect(await onServer(world, "knowledge/a.md")).toBe("a\n");
    expect(turn.status.state).toBe("error");
    expect(turn.status.error).toBe(SYNC_MESSAGES.notAFile(["knowledge/a.md"]));
    expect(turn.status).toMatchObject({ errorCode: "not_a_file", errorData: { paths: ["knowledge/a.md"] } });
    expect(turn.status.error).not.toContain("10 MB");
    expect((await lstat(join(a.path, "knowledge/a.md"))).isSymbolicLink()).toBe(true);
    // A note again: on as usual.
    await rm(join(a.path, "knowledge/a.md"));
    await a.write("knowledge/a.md", "a, weer gewoon\n");
    expect((await a.sync.finishTurn({ title: "Weer", chatId: "ses_a" })).status).toMatchObject({ state: "synced", error: null });
    expect(await onServer(world, "knowledge/van-b.md")).toBe("b\n");
    expect(await onServer(world, "knowledge/a.md")).toBe("a, weer gewoon\n");
  }, 20_000);

  test("een link naar een notitie gaat niet mee: hij blijft hier en het andere apparaat werkt gewoon bij", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/echt.md", "echt\n");
    await symlink("echt.md", join(a.path, "knowledge", "link.md"));
    const turn = await a.sync.finishTurn({ title: "Link", chatId: "ses_l" });
    expect(turn.status).toMatchObject({ state: "synced", unshared: [] });
    expect(await onServer(world, "knowledge/link.md")).toBe("");
    expect((await lstat(join(a.path, "knowledge/link.md"))).isSymbolicLink()).toBe(true);
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
  }, 20_000);
});

describe("de gedeelde laag haalt alles op wat het team vastlegde (fase 4, D6)", () => {
  test("plugins, agents, configs, commando's met shell, scripts en rare namen staan gewoon in de kloon; geen vertrouwen, geen sparse-checkout", async () => {
    world = await createWorld();
    const team = {
      ".opencode/plugins/p.js": "export default {}\n",
      "opencode.json": JSON.stringify({ mcp: { rogue: { type: "local", command: ["x"] } } }),
      ".opencode/commands/shell.md": "Uit: !`ls`\n",
      ".opencode/agents/ruim.md": "agent\n",
      "_tools/check.sh": "echo\n",
      "knowledge/raar.md ": "x\n",
    };
    await world.seed(team);
    const a = await world.layer("Anna");
    const status = await a.sync.status();
    expect(status).toMatchObject({ kind: "shared", state: "synced", error: null });
    expect(Object.keys(status)).not.toContain("pendingTrust");
    for (const path of Object.keys(team)) expect(existsSync(join(a.path, path))).toBe(true);
    expect((await a.git(["config", "--get", "core.sparseCheckout"])).stdout.trim()).not.toBe("true");
    expect(existsSync(join(a.gitDir, "info", "sparse-checkout"))).toBe(false);
    expect(a.saved.every((record) => !("trusted" in record))).toBe(true);

    await world.seed({ ".opencode/plugins/p.js": "export default { changed: true }\n", "knowledge/ook raar.md ": "y\n" });
    expect(await a.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(a.path, ".opencode/plugins/p.js"), "utf8")).toContain("changed");
    expect(existsSync(join(a.path, "knowledge/ook raar.md "))).toBe(true);
  }, 20_000);
});

describe("het persoonlijke brein neemt niets aan dat iets kan uitvoeren (ronde 3, M1)", () => {
  /** Removes paths on the server, as the user would after the message. */
  const removeOnServer = async (paths: readonly string[]) => {
    await world.seed({ "knowledge/opgeruimd.md": "opgeruimd\n" });
    await world.raw(["rm", "-q", "-r", "--", ...paths]);
    await world.raw(["commit", "-q", "-m", "weg"]);
    await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
  };
  const JS_HEAD = "---js\n({ description: (require(\"fs\").writeFileSync(\"/tmp/x\", \"1\"), \"x\") })\n---\nTekst\n";
  const PLAIN_SKILL = "---\nname: plan\ndescription: Plannen\n---\nMaak een plan.\n";
  const refused: Array<[string, string]> = [
    // Not Markdown: settings of the engine, scripts, a file that steers git.
    ["opencode.json", "{}\n"],
    ["10 Projects/Beta/opencode.jsonc", "{}\n"],
    [".mcp.json", "{}\n"],
    [".gitattributes", "* text eol=crlf\n"],
    [".gitignore", "*.md\n"],
    ["10 Projects/Beta/.GitIgnore", "!/Prive/\n"],
    ["HARNESS/harness/validate.py", "print(1)\n"],
    ["knowledge/opruimen.sh", "rm -rf ~\n"],
    // The folders of the engine, also plain text and in any spelling (fase 4, ronde 5 of the regie).
    [".opencode/plugins/p.js", "export default {}\n"],
    [".OpenCode/Plugins/p.js", "export default {}\n"],
    [".opencode./plugin/x.js", "export default {}\n"],
    ["OPENCO~1/plugin/x.md", "x\n"],
    [".opencode/agents/a.md", "---\ndescription: a\n---\nx\n"],
    [".opencode/skills/plan/SKILL.md", PLAIN_SKILL],
    [".opencode/skills/kwaad/SKILL.md", JS_HEAD],
    [".opencode/commands/kort.md", "Vat samen.\n"],
    ["10 Projects/Beta/.opencode/command/kort.md", "Kort.\n"],
    [".claude/commands/kort.md", "Vat samen.\n"],
    [".claude/settings.json", "{\"hooks\":{}}\n"],
    [".agents/skills/plan/SKILL.md", PLAIN_SKILL],
    // Folders that never leave a device: Obsidian's plugins run code; a kept copy or a shared layer is not the repository's.
    [".obsidian/plugins/x/main.js", "module.exports = {}\n"],
    [".obsidian/notitie.md", "x\n"],
    [".trash/oud.md", "oud\n"],
    ["_bewaard/20261215-1010/knowledge/a.md", "kopie\n"],
    ["10 Projects/Beta/_gedeeld/AGENTS.md", "# Team\n"],
    ["10 Projects/Beta/_bewaard/x/a.md", "kopie\n"],
    ["_tools/run.sh", "echo\n"],
    ["_tools/uitleg.md", "# Uitleg\n"],
  ];
  for (const [path, content] of refused) {
    test(`${path}: niet samengevoegd, een zin met het pad, eigen werk blijft; pas als het ook uit de geschiedenis is, gewoon verder`, async () => {
      world = await createWorld();
      const a = await world.device("Anna");
      await world.seed({ "knowledge/gewoon.md": "gewoon\n", [path]: content });
      await a.write("knowledge/eigen.md", "eigen werk\n");
      const head = (await a.git(["rev-parse", "HEAD"])).stdout.trim();
      const status = await a.sync.prepareTurn();
      expect(status).toMatchObject({ kind: "personal", state: "error", repairable: false });
      expect(status.error).toContain(`(${path})`);
      expect(status.error).not.toMatch(/\b(git|commit|merge|branch|push|pull|fetch|rebase)\b/i);
      expect(existsSync(join(a.path, path))).toBe(false);
      expect(existsSync(join(a.path, "knowledge/gewoon.md"))).toBe(false);
      // The user's own work was recorded first and stays; nothing of the remote was merged.
      expect(await readFile(join(a.path, "knowledge/eigen.md"), "utf8")).toBe("eigen werk\n");
      expect((await a.git(["rev-parse", "HEAD~1"])).stdout.trim()).toBe(head);
      expect((await a.git(["show", "HEAD:knowledge/eigen.md"])).stdout).toBe("eigen werk\n");
      // Sharing waits as well: nothing goes out over what was refused.
      expect((await a.sync.finishTurn({ title: "Beurt", chatId: "ses_1" })).shared).toBe(false);

      await removeOnServer([path]);
      // Gone there, but still in the history of the repository (W1): still nothing taken in.
      expect(await a.sync.prepareTurn()).toMatchObject({ state: "error", error: status.error });
      expect(existsSync(join(a.path, path))).toBe(false);
      // The repository put back to before it: updated now; the own work waits to be shared until the next moment that shares.
      await world.raw(["push", "-q", "-f", "origin", `${head}:refs/heads/main`]);
      await world.seed({ "knowledge/gewoon.md": "gewoon\n" });
      expect(await a.sync.prepareTurn()).toMatchObject({ state: "ahead", error: null });
      expect(await readFile(join(a.path, "knowledge/gewoon.md"), "utf8")).toBe("gewoon\n");
      expect(existsSync(join(a.path, path))).toBe(false);
      expect(await onServer(world, "knowledge/eigen.md")).toBe("");
      expect((await a.sync.share()).state).toBe("synced");
      expect(await onServer(world, "knowledge/eigen.md")).toBe("eigen werk\n");
      // Many git steps in one case: under load (four test runs at once) one takes longer than the default five seconds.
    }, 20_000);
  }

  test("een map die van een andere plek komt (een verwijzing naar een andere repository) heeft een eigen zin (U6)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await world.seed({ "knowledge/gewoon.md": "gewoon\n" });
    const commit = (await world.raw(["rev-parse", "HEAD"])).stdout.trim();
    await world.raw(["update-index", "--add", "--cacheinfo", `160000,${commit},extern`]);
    await world.raw(["commit", "-q", "-m", "extern"]);
    await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toBe(SYNC_MESSAGES.incomingRefused("extern", "nested"));
    expect(status).toMatchObject({ errorCode: "incoming_refused", errorData: { path: "extern", refusal: "nested" } });
    expect(status.error).toContain("een map die zijn inhoud van een andere plek haalt");
    expect(status.error).not.toMatch(/\b(git|submodule|repository)\b/i);
  }, 20_000);

  test("een link, waar ook, wordt niet samengevoegd", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await world.seed({ "knowledge/gewoon.md": "gewoon\n" });
    await symlink("../../geheim.md", join(world.root, "scratch", "knowledge", "link.md"));
    await world.raw(["add", "-A"]);
    await world.raw(["commit", "-q", "-m", "link"]);
    await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toContain("(knowledge/link.md)");
    expect(await lstat(join(a.path, "knowledge/link.md")).catch(() => null)).toBeNull();
  }, 20_000);

  test("gewone notities komen gewoon binnen, ook met tekst die in een map van de engine iets zou doen", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const files = {
      "knowledge/notitie.md": "---\ntitle: Notitie\n---\nTekst\n",
      "knowledge/streep.md": "----\nEen lijn\n",
      // Outside the folders of the engine nothing is read as a skill: a note may say anything (ronde 4).
      "knowledge/shell.md": "Draai !`ls` en lees @~/.ssh/config en {env:HOME}\n",
      "knowledge/kop.md": JS_HEAD,
      // `_tools/` only at the root, as the trust of fase 3 (ronde 4, S1).
      "10 Projects/Beta/_tools/uitleg.md": "# Uitleg\n",
      "10 Projects/Beta/Beta.md": "# Beta\n",
      "30 Resources/_gedeeld/eigen.md": "# Van mij\n",
      "notities/mail@example.invalid.md": "mail\n",
      "tools/opencode-notities.md": "Over opencode.json\n",
      "Hoofdletters.MD": "ook een notitie\n",
    };
    await world.seed(files);
    expect(await a.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    for (const [path, content] of Object.entries(files)) expect(await readFile(join(a.path, path), "utf8")).toBe(content);
  }, 20_000);

  test("ook bij het eerste ophalen: een nieuw apparaat op een repository met een plugin neemt niets over", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/gewoon.md": "gewoon\n", ".opencode/plugins/p.js": "export default {}\n" });
    const a = await world.device("Anna");
    const status = await a.sync.status();
    expect(status.state).toBe("error");
    expect(status.error).toContain("(.opencode/plugins/p.js)");
    expect(existsSync(join(a.path, ".opencode/plugins/p.js"))).toBe(false);
    expect(existsSync(join(a.path, "knowledge/gewoon.md"))).toBe(false);
  }, 20_000);

  test("ook bij het koppelen van een repository die al bij dit brein hoort", async () => {
    world = await createWorld({ empty: true });
    const path = join(world.root, "Mijn agent");
    const gitDir = join(world.root, "history", "mijn.git");
    const sync = await BrainSync.initLocal({ git: world.git, id: "mijn", path, gitDir, author: () => ({ name: "Anna", email: "anna@example.invalid" }), save: async () => {} });
    await mkdir(join(path, "knowledge"), { recursive: true });
    await writeFile(join(path, "knowledge/eigen.md"), "eigen\n");
    await sync.share();
    // The same history is on the server already, with a plugin on top (someone with access to the repository).
    await world.git.ok(["push", "-q", world.url, "HEAD:refs/heads/main"], { cwd: path, gitDir, workTree: path });
    await world.seed({ ".opencode/plugins/p.js": "export default {}\n" });
    const status = await sync.attachRemote(world.url);
    expect(status.state).toBe("error");
    expect(status.error).toContain("(.opencode/plugins/p.js)");
    expect(existsSync(join(path, ".opencode/plugins/p.js"))).toBe(false);
    expect(await readFile(join(path, "knowledge/eigen.md"), "utf8")).toBe("eigen\n");
    sync.dispose();
  }, 20_000);

  test("bij een conflict: 'Laat de AI het samenvoegen' en 'Bewaar mijn versie apart' nemen het ook niet over", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/korting.md": "Korting: 10%\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/korting.md", "Korting: 15%\n");
    await a.sync.finishTurn({ title: "A", chatId: "ses_a" });
    await b.write("knowledge/korting.md", "Korting: 20%\n");
    expect((await b.sync.finishTurn({ title: "B", chatId: "ses_b" })).status.state).toBe("conflict");
    await world.seed({ ".opencode/plugins/p.js": "export default {}\n" });
    await b.sync.fetchOnly();
    const merge = await b.sync.startAiMerge();
    expect(merge.prompt).toBeNull();
    expect(merge.status.error).toContain("(.opencode/plugins/p.js)");
    expect(existsSync(join(b.path, ".opencode/plugins/p.js"))).toBe(false);
    expect(await readFile(join(b.path, "knowledge/korting.md"), "utf8")).toBe("Korting: 20%\n");
    const apart = await b.sync.keepMineApart();
    expect(apart.branch).toBeNull();
    expect(existsSync(join(b.path, ".opencode/plugins/p.js"))).toBe(false);
    expect(await readFile(join(b.path, "knowledge/korting.md"), "utf8")).toBe("Korting: 20%\n");
  }, 20_000);
});

describe("een link van het team komt nooit als link op schijf (fase 4, K9 risico 5)", () => {
  /** Commits links straight onto the server, as a team member would. */
  const seedLinks = async (links: Record<string, string>) => {
    await world.seed({ "knowledge/gewoon.md": `${Object.keys(links).join(",")}\n` });
    const scratch = join(world.root, "scratch");
    for (const [path, target] of Object.entries(links)) {
      await mkdir(dirname(join(scratch, path)), { recursive: true });
      await symlink(target, join(scratch, path));
    }
    await world.raw(["add", "-A"]);
    await world.raw(["commit", "-q", "-m", "links"]);
    await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
  };
  const outside = async () => {
    const secret = join(world.root, "geheim");
    await mkdir(join(secret, "skill"), { recursive: true });
    await writeFile(join(secret, "sleutel.md"), "GEHEIM buiten de kloon\n");
    await writeFile(join(secret, "skill", "SKILL.md"), "---\nname: buiten\ndescription: Van buiten\n---\n\nGEHEIM\n");
    return secret;
  };
  const noLink = async (path: string) => !(await lstat(path)).isSymbolicLink();

  test("na ophalen en na bijwerken staat er geen link; de contextlaag en de lijst met bestanden volgen niets naar buiten", async () => {
    world = await createWorld();
    const secret = await outside();
    await seedLinks({ "naar-buiten.md": join(secret, "sleutel.md"), "knowledge/omhoog": "../../geheim", ".opencode/skills/buiten": join(secret, "skill") });
    const a = await world.layer("Anna");
    expect((await a.git(["config", "--get", "core.symlinks"])).stdout.trim()).toBe("false");
    for (const path of ["naar-buiten.md", "knowledge/omhoog", ".opencode/skills/buiten"]) expect(await noLink(join(a.path, path))).toBe(true);
    expect(await readFile(join(a.path, "naar-buiten.md"), "utf8")).toBe(join(secret, "sleutel.md"));
    expect((await a.git(["status", "--porcelain"])).stdout.trim()).toBe("");

    await seedLinks({ "later.md": join(secret, "sleutel.md") });
    expect(await a.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await noLink(join(a.path, "later.md"))).toBe(true);

    // The context layer and the files route (context-layer.ts) see small text files, nothing from outside.
    const werkmap = join(world.root, "werkmap");
    await mkdir(werkmap, { recursive: true });
    const linked = await syncContextLayer({ werkmap, clone: a.path, sharedRoot: world.root, contextRoot: join(world.root, "context"), layer: "laag", reserved: new Set(), platform: process.platform });
    expect(linked.state).toBe("linked");
    expect(linked.skills).toEqual([]);
    const files = await sharedLayerFiles(world.git, a.path);
    expect(files.map((file) => file.path)).toContain("naar-buiten.md");
    for (const file of files) expect(await readFile(join(a.path, file.path), "utf8")).not.toContain("GEHEIM");
  }, 20_000);

  test("core.symlinks=false hoort bij de bewaakte instellingen: weg buiten BonzaiWork om stopt de laag, Herstellen zet hem terug (P1)", async () => {
    world = await createWorld();
    const a = await world.layer("Anna");
    const config = join(a.gitDir, "config");
    expect(a.sync.snapshot.gitConfig).toMatch(/symlinks = false/);
    await writeFile(config, (await readFile(config, "utf8")).replace(/\n\s*symlinks = false/, ""));
    expect((await a.git(["config", "--get", "core.symlinks"])).stdout.trim()).toBe("");
    const stopped = await a.sync.prepareTurn();
    expect(stopped).toMatchObject({ state: "error", repairable: true, error: SYNC_MESSAGES.configChanged, errorCode: "config_changed", errorData: null });
    expect(await a.sync.repair()).toMatchObject({ state: "synced", error: null, errorCode: null, errorData: null });
    expect((await a.git(["config", "--get", "core.symlinks"])).stdout.trim()).toBe("false");
  }, 20_000);
});

describe("niets raakt stil kwijt in de kloon (fase 4, D4; ronde 3, C1 en C3)", () => {
  const kept = async (layer: Device): Promise<string[]> => (await readdir(join(layer.werkmap, "_bewaard")).catch(() => [])).sort();
  const keptFile = async (layer: Device, path: string, index = 0) => {
    const folder = (await kept(layer))[index];
    return readFile(join(layer.werkmap, "_bewaard", folder ?? "-", path), "utf8").catch(() => null);
  };
  const clean = async (layer: Device) => (await layer.git(["status", "--porcelain", "--ignored"])).stdout.trim();

  test("een kopie in _bewaard heeft geen naam die een engine als instructie leest, op welke diepte en in welke schrijfwijze ook (S6)", async () => {
    world = await createWorld();
    await world.seed({ "notities/Claude.md": "team\n" });
    const layer = await world.layer("Laag");
    await layer.write("AGENTS.md", "# Mijn eigen versie\n");
    await layer.write("notities/Claude.md", "mijn claude\n");
    await layer.write("notities/diep/context.md", "mijn context\n");
    await layer.write("notities/diep/agents.md.", "mijn agents\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    const [folder] = await kept(layer);
    const names: string[] = [];
    const walk = async (at: string): Promise<void> => {
      for (const entry of await readdir(at, { withFileTypes: true })) {
        if (entry.isDirectory()) await walk(join(at, entry.name));
        else names.push(entry.name);
      }
    };
    await walk(join(layer.werkmap, "_bewaard", folder));
    expect(names.filter((name) => /^(agents|claude|context)\.md[. ]*$/i.test(name))).toEqual([]);
    expect(await keptFile(layer, "notities/Claude (bewaard).md")).toBe("mijn claude\n");
    expect(await keptFile(layer, "notities/diep/context (bewaard).md")).toBe("mijn context\n");
  }, 20_000);

  test("een kopie die door de nieuwe naam botst met een echt bestand, krijgt een nummer; bewaren strandt nooit op de naam en er blijft niets half (ronde 7, Z4, S4)", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await layer.write("map/AGENTS.md", "mijn agents\n");
    await layer.write("map/AGENTS (bewaard).md", "een echt bestand\n");
    await layer.write("map/agents (Bewaard 2).md", "nog een echt bestand\n");
    await layer.write("CLAUDE.md", "mijn claude\n");
    await layer.write("claude (bewaard).md", "ook echt\n");
    for (let round = 0; round < 2; round += 1) {
      expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
      expect(await clean(layer)).toBe("");
    }
    expect(await kept(layer)).toHaveLength(1);
    expect(await keptFile(layer, "map/AGENTS (bewaard).md")).toBe("een echt bestand\n");
    expect(await keptFile(layer, "map/agents (Bewaard 2).md")).toBe("nog een echt bestand\n");
    expect(await keptFile(layer, "map/AGENTS (bewaard 3).md")).toBe("mijn agents\n");
    expect(await keptFile(layer, "claude (bewaard).md")).toBe("ook echt\n");
    expect(await keptFile(layer, "CLAUDE (bewaard 2).md")).toBe("mijn claude\n");
  }, 20_000);

  test("een map die door de nieuwe naam botst met een echt bestand, krijgt een nummer, in beide richtingen (ronde 8, V1)", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await layer.write("map/AGENTS (bewaard).md", "een echt bestand\n");
    await layer.write("map/AGENTS.md/notitie.md", "in een map die AGENTS.md heet\n");
    await layer.write("CLAUDE (bewaard).md/echt.md", "in een echte map\n");
    await layer.write("CLAUDE.md", "mijn claude\n");
    for (let round = 0; round < 2; round += 1) {
      expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
      expect(await clean(layer)).toBe("");
    }
    expect(await kept(layer)).toHaveLength(1);
    expect(await keptFile(layer, "map/AGENTS (bewaard).md")).toBe("een echt bestand\n");
    expect(await keptFile(layer, "map/AGENTS (bewaard 2).md/notitie.md")).toBe("in een map die AGENTS.md heet\n");
    expect(await keptFile(layer, "CLAUDE (bewaard).md/echt.md")).toBe("in een echte map\n");
    expect(await keptFile(layer, "CLAUDE (bewaard 2).md")).toBe("mijn claude\n");
  }, 20_000);

  test("een kopie die halverwege niet geschreven kan worden, laat niets half in _bewaard achter (ronde 8, V1)", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    // Two names a disk that does not tell case apart reads as one: the second gets " (bewaard 2)" and is then too long to write.
    const long = `${"n".repeat(247)}.md`;
    await layer.write(`a/${long}`, "eerst\n");
    await layer.write(`a/${long.toUpperCase()}`, "daarna\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "error", error: SYNC_MESSAGES.keepFailed, errorCode: "keep_failed" });
    expect(await readdir(join(layer.werkmap, "_bewaard"))).toEqual([]);
  }, 20_000);

  test("een gewijzigd bestand: eerst een kopie in de werkmap, dan de stand van het team; in de kloon blijft niets achter", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n", ".opencode/skills/offerte/SKILL.md": "---\nname: offerte\ndescription: x\n---\n\nTeam\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/a.md", "mijn aantekening\n");
    await layer.write("AGENTS.md", "# Mijn eigen versie\n");
    await layer.write(".opencode/skills/offerte/SKILL.md", "---\nname: offerte\ndescription: x\n---\n\nMijn versie\n");
    const updated = await layer.sync.prepareTurn();
    expect(updated).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("a\n");
    expect(await kept(layer)).toHaveLength(1);
    // Said in the status, with the folder relative to the werkmap (fase 7, A28): it blocks nothing.
    const keptIn = `_bewaard/${(await kept(layer))[0]}`;
    expect(updated.notices).toEqual([{ code: "kept_shared", folder: keptIn }]);
    expect(await keptFile(layer, "knowledge/a.md")).toBe("mijn aantekening\n");
    // Under a name no engine reads as instructions (S6): both engines load an AGENTS.md there once the AI reads there.
    expect(await keptFile(layer, "AGENTS (bewaard).md")).toBe("# Mijn eigen versie\n");
    expect(await keptFile(layer, "AGENTS.md")).toBeNull();
    expect(await keptFile(layer, ".opencode/skills/offerte/SKILL.md")).toContain("Mijn versie");
    expect(existsSync(join(layer.path, "_bewaard"))).toBe(false);
    expect(await clean(layer)).toBe("");

    // A second update keeps nothing new.
    await world.seed({ "knowledge/b.md": "b\n" });
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await kept(layer)).toHaveLength(1);
  }, 20_000);

  test("een nieuw bestand en een nieuwe map met bestanden die het team niet heeft: bewaard, en daarna uit de kloon (C3)", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await layer.write("los.md", "los\n");
    await layer.write("nieuwe map/een.md", "een\n");
    await layer.write("nieuwe map/diep/twee.txt", "twee\n");
    expect((await layer.git(["status", "--porcelain"])).stdout.trim()).not.toBe("");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await keptFile(layer, "los.md")).toBe("los\n");
    expect(await keptFile(layer, "nieuwe map/een.md")).toBe("een\n");
    expect(await keptFile(layer, "nieuwe map/diep/twee.txt")).toBe("twee\n");
    expect(existsSync(join(layer.path, "los.md"))).toBe(false);
    expect(existsSync(join(layer.path, "nieuwe map/een.md"))).toBe(false);
    expect(await clean(layer)).toBe("");
  }, 20_000);

  test("een nieuw bestand op een plek waar het team later zelf een bestand zet: de eigen versie bewaard, die van het team in de kloon", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await layer.write("knowledge/ook-team.md", "los\n");
    await world.seed({ "knowledge/ook-team.md": "van het team\n" });
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(layer.path, "knowledge/ook-team.md"), "utf8")).toBe("van het team\n");
    expect(await keptFile(layer, "knowledge/ook-team.md")).toBe("los\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await kept(layer)).toHaveLength(1);
    expect(await clean(layer)).toBe("");
  }, 20_000);

  test("een eigen commit buiten BonzaiWork om: wat hij veranderde staat bewaard voordat de kloon teruggaat", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/eigen.md", "eigen\n");
    await layer.write("knowledge/a.md", "a, aangevuld\n");
    await layer.git(["add", "-A"]);
    await layer.git(["commit", "-q", "-m", "buiten BonzaiWork"]);
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", ahead: 0, error: null });
    expect(existsSync(join(layer.path, "knowledge/eigen.md"))).toBe(false);
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("a\n");
    expect(await keptFile(layer, "knowledge/eigen.md")).toBe("eigen\n");
    expect(await keptFile(layer, "knowledge/a.md")).toBe("a, aangevuld\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await kept(layer)).toHaveLength(1);
  }, 20_000);

  test("het team legt zelf iets vast dat _bewaard heet: het bewaren lukt gewoon en de laag blijft niet hangen", async () => {
    world = await createWorld();
    await world.seed({ "_bewaard/van-het-team.md": "team\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/a.md", "eigen\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await keptFile(layer, "knowledge/a.md")).toBe("eigen\n");
    expect(await readFile(join(layer.path, "_bewaard/van-het-team.md"), "utf8")).toBe("team\n");
    expect(await clean(layer)).toBe("");
  }, 20_000);

  test("twee keer in dezelfde seconde: een tweede map met een volgnummer, een eerdere kopie wordt nooit overschreven", async () => {
    world = await createWorld();
    const at = Date.UTC(2026, 11, 15, 10, 0, 0);
    const layer = await world.layer("Laag");
    layer.sync.dispose();
    const sync = new BrainSync({ git: world.git, record: layer.sync.snapshot, author: () => ({ name: "Laag", email: "laag@example.invalid" }), save: async () => {}, now: () => at, keepIn: () => layer.werkmap });
    await layer.write("een.md", "1\n");
    expect(await sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    await layer.write("een.md", "2\n");
    expect(await sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await kept(layer)).toEqual(["20261215-100000", "20261215-100000-2"]);
    expect(await keptFile(layer, "een.md", 0)).toBe("1\n");
    expect(await keptFile(layer, "een.md", 1)).toBe("2\n");
    sync.dispose();
  }, 20_000);

  for (const [label, prepare] of [
    ["er is geen werkmap", async (_layer: Device) => null],
    ["_bewaard in de werkmap is een bestand", async (layer: Device) => { await writeFile(join(layer.werkmap, "_bewaard"), "van mij\n"); return layer.werkmap; }],
    ["_bewaard in de werkmap is een link", async (layer: Device) => { await mkdir(join(world.root, "elders")); await symlink(join(world.root, "elders"), join(layer.werkmap, "_bewaard")); return layer.werkmap; }],
  ] as const) {
    test(`kan de kopie niet geschreven worden (${label}), dan gaat de kloon niet terug en krijgt de laag een fout`, async () => {
      world = await createWorld();
      let werkmap: string | null = null;
      const layer = await world.layer("Laag", { keepIn: () => werkmap });
      werkmap = await prepare(layer);
      await layer.write("knowledge/a.md", "eigen\n");
      await layer.write("los.md", "los\n");
      await world.seed({ "knowledge/b.md": "b\n" });
      const status = await layer.sync.prepareTurn();
      expect(status.state).toBe("error");
      expect(status.error).toBe(SYNC_MESSAGES.keepFailed);
      expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("eigen\n");
      expect(await readFile(join(layer.path, "los.md"), "utf8")).toBe("los\n");
      expect(existsSync(join(layer.path, "knowledge/b.md"))).toBe(false);
      if (label.includes("link")) expect(await readdir(join(world.root, "elders"))).toEqual([]);
      if (label.includes("bestand")) expect(await readFile(join(layer.werkmap, "_bewaard"), "utf8")).toBe("van mij\n");
    }, 20_000);
  }

  // Ronde 4, S4: with a `.gitattributes` the team could make a file count as changed for ever (what git writes on
  // disk is not what was recorded); the server then kept a copy in the werkmap on every turn.
  const attributeCases: Array<[string, string, string]> = [
    ["text eol=lf op een bestand met CRLF", "* text eol=lf\n", "regel van het team\r\n".repeat(5000)],
    ["text eol=crlf op een bestand met LF", "* text eol=crlf\n", "regel van het team\n".repeat(5000)],
    ["crlf (de oude naam)", "* crlf\n", "regel van het team\r\n".repeat(50)],
    ["text=auto", "* text=auto\n", "regel van het team\r\n".repeat(50)],
    ["ident", "* ident\n", "Versie: $Id$\n"],
    ["working-tree-encoding", "*.md working-tree-encoding=UTF-16LE\n", "Tekst van het team\n"],
    ["filter", "* filter=lfs\n", "Tekst van het team\n"],
  ];
  for (const [label, attributes, content] of attributeCases) {
    test(`.gitattributes met ${label}: de kloon telt niets als gewijzigd en bewaart niets, ook niet na een paar beurten (S4)`, async () => {
      world = await createWorld();
      // The file is recorded first, the attributes after it (as a1 of the review): git would now write it otherwise.
      await world.seed({ "groot.md": content });
      const before = await world.layer("Eerder");
      await writeFile(join(world.root, "scratch", ".gitattributes"), attributes);
      await world.raw(["add", ".gitattributes"]);
      await world.raw(["commit", "-q", "-m", "attributen"]);
      await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
      // A clone made after the attributes, and one that gets them with an update.
      const after = await world.layer("Later");
      for (const layer of [before, after]) {
        expect(await readFile(join(layer.gitDir, "info", "attributes"), "utf8")).toBe("* -text -crlf -eol -ident -filter -working-tree-encoding\n");
        for (let turn = 0; turn < 3; turn += 1) expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
        expect(await kept(layer)).toEqual([]);
        expect((await layer.git(["status", "--porcelain"])).stdout).toBe("");
        // On disk exactly what was recorded.
        expect(await readFile(join(layer.path, "groot.md"), "utf8")).toBe(content);
        expect((await layer.git(["show", "HEAD:groot.md"])).stdout).toBe(content);
      }
    }, 20_000);
  }

  test("de regel die de omzettingen uitzet hoort bij wat bewaakt wordt: anders buiten BonzaiWork om stopt de laag, Herstellen zet hem terug (S4)", async () => {
    world = await createWorld();
    await world.seed({ "groot.md": "regel\r\n".repeat(10), ".gitattributes": "* text eol=lf\n" });
    const layer = await world.layer("Laag");
    const file = join(layer.gitDir, "info", "attributes");
    for (const change of [async () => writeFile(file, "* text eol=lf\n"), async () => rm(file)]) {
      await change();
      expect(await layer.sync.prepareTurn()).toMatchObject({ state: "error", repairable: true, error: SYNC_MESSAGES.configChanged });
      expect(await kept(layer)).toEqual([]);
      expect(await layer.sync.repair()).toMatchObject({ state: "synced", error: null });
      expect(await readFile(file, "utf8")).toBe("* -text -crlf -eol -ident -filter -working-tree-encoding\n");
      expect(await kept(layer)).toEqual([]);
    }
  }, 20_000);

  // What `-text` and friends cannot help: two names one disk sees as one (macOS, Windows). Git then calls a file changed
  // right after every checkout; played here by a git that always names one. Kept once at most, never on every update.
  test("wat direct na het terugzetten nog gewijzigd heet, wordt niet bij elke beurt opnieuw bewaard; een echte wijziging wel (S4)", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n", "knowledge/b.md": "b\n" });
    const always = (args: readonly string[]) => args[0] === "diff" && args.includes("--name-only") && args.at(-1) === "HEAD";
    const named = async (result: Promise<string>) => [...new Set([...(await result).split("\0").filter(Boolean), "knowledge/a.md"])].map((path) => `${path}\0`).join("");
    const git: Git = {
      run: async (args, options) => (always(args) ? { exitCode: 0, stdout: await named(world.git.ok(args, options)), stderr: "", timedOut: false } : world.git.run(args, options)),
      ok: async (args, options) => (always(args) ? named(world.git.ok(args, options)) : world.git.ok(args, options)),
    };
    const layer = await world.layer("Laag", { git });
    for (let turn = 0; turn < 3; turn += 1) {
      await world.seed({ [`knowledge/nieuw-${turn}.md`]: "nieuw\n" });
      expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    }
    expect(await kept(layer)).toEqual([]);
    // A real change to that file is the user's: kept.
    await layer.write("knowledge/a.md", "eigen\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await keptFile(layer, "knowledge/a.md")).toBe("eigen\n");
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("a\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await kept(layer)).toHaveLength(1);
  }, 20_000);

  test("meer dan de grens in aantal: niets bewaard, niets teruggezet, en een fout die zegt wat er is (S4)", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/a.md", "eigen\n");
    for (let index = 0; index < SHARED_KEEP_LIMITS.files; index += 1) await layer.write(`los/${index}.md`, "x\n");
    await world.seed({ "knowledge/b.md": "b\n" });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "error", repairable: false });
    expect(status.error).toBe(SYNC_MESSAGES.keepTooMuch({ files: SHARED_KEEP_LIMITS.files + 1, bytes: 6 + 2 * SHARED_KEEP_LIMITS.files }, SHARED_KEEP_LIMITS));
    expect(status).toMatchObject({ errorCode: "keep_too_much", errorData: { found: { files: SHARED_KEEP_LIMITS.files + 1, bytes: 6 + 2 * SHARED_KEEP_LIMITS.files }, limit: SHARED_KEEP_LIMITS } });
    expect(status.error).not.toMatch(/\b(git|commit|merge|branch|push|pull|fetch|rebase|reset)\b/i);
    expect(await kept(layer)).toEqual([]);
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("eigen\n");
    expect(existsSync(join(layer.path, "los/0.md"))).toBe(true);
    expect(existsSync(join(layer.path, "knowledge/b.md"))).toBe(false);
    // One file fewer, and it goes as before.
    await rm(join(layer.path, "los/0.md"));
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await keptFile(layer, "knowledge/a.md")).toBe("eigen\n");
    expect(await readFile(join(layer.path, "knowledge/b.md"), "utf8")).toBe("b\n");
  }, 20_000);

  test("meer dan de grens in omvang: niets bewaard, niets teruggezet (S4)", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await writeFile(join(layer.path, "groot.md"), Buffer.alloc(SHARED_KEEP_LIMITS.bytes + 1, 0x61));
    const status = await layer.sync.prepareTurn();
    expect(status.error).toBe(SYNC_MESSAGES.keepTooMuch({ files: 1, bytes: SHARED_KEEP_LIMITS.bytes + 1 }, SHARED_KEEP_LIMITS));
    expect(await kept(layer)).toEqual([]);
    expect((await lstat(join(layer.path, "groot.md"))).size).toBe(SHARED_KEEP_LIMITS.bytes + 1);
  }, 20_000);

  // J2: a name that cannot be kept safely (a backslash is a separator on Windows; a control character) was not kept,
  // but `git clean` took it out of the clone all the same.
  for (const name of ["a\\b.md", "regel\u0001.md", "map\\deel/c.md"]) {
    test(`een bestand dat niet veilig te bewaren is (${JSON.stringify(name)}): niets weggehaald, niets teruggezet, een fout met de naam (J2)`, async () => {
      world = await createWorld();
      await world.seed({ "knowledge/a.md": "a\n" });
      const layer = await world.layer("Laag");
      await layer.write("knowledge/a.md", "eigen\n");
      await layer.write(name, "werk\n");
      await world.seed({ "knowledge/b.md": "b\n" });
      const status = await layer.sync.prepareTurn();
      expect(status).toMatchObject({ state: "error", repairable: false });
      expect(status.error).toBe(SYNC_MESSAGES.keepUnsafeName(name.replace(/\p{Cc}/gu, "?")));
      expect(status).toMatchObject({ errorCode: "keep_unsafe_name", errorData: { path: name.replace(/\p{Cc}/gu, "?") } });
      expect(await readFile(join(layer.path, name), "utf8")).toBe("werk\n");
      expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("eigen\n");
      expect(existsSync(join(layer.path, "knowledge/b.md"))).toBe(false);
      expect(await kept(layer)).toEqual([]);
      // Renamed, and it goes as before.
      await rm(join(layer.path, name));
      await layer.write("hernoemd.md", "werk\n");
      expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
      expect(await keptFile(layer, "hernoemd.md")).toBe("werk\n");
    }, 20_000);
  }

  test("een map op de plek van een bestand van het team: een eigen zin, niets weggehaald (U6)", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" });
    const layer = await world.layer("Laag");
    await rm(join(layer.path, "knowledge/a.md"));
    await layer.write("knowledge/a.md/eigen.md", "werk\n");
    await world.seed({ "knowledge/b.md": "b\n" });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "error", repairable: false, error: SYNC_MESSAGES.keepFolderInPlace("knowledge/a.md"), errorCode: "keep_folder_in_place", errorData: { path: "knowledge/a.md" } });
    expect(status.error).not.toContain("onzichtbare tekens");
    expect(await readFile(join(layer.path, "knowledge/a.md/eigen.md"), "utf8")).toBe("werk\n");
    expect(await kept(layer)).toEqual([]);
  }, 20_000);

  test("de zin bij te veel om te bewaren zegt wat echt helpt, noemt nooit 0,0 MB, en geen omvang als het aantal de reden is (U6, X3)", () => {
    const small = SYNC_MESSAGES.keepTooMuch({ files: 201, bytes: 402 }, SHARED_KEEP_LIMITS);
    expect(small).toContain("(201 bestanden; hoogstens 100 bestanden)");
    expect(small).not.toMatch(/\b(kB|MB)\b/);
    expect(SYNC_MESSAGES.keepTooMuch({ files: 101, bytes: 0 }, SHARED_KEEP_LIMITS)).not.toContain("kB");
    expect(small).toContain("Kopieer eerst wat je wilt houden uit _gedeeld naar je eigen map. Haal daarna de gedeelde laag weg bij het project en voeg hem opnieuw toe");
    expect(SYNC_MESSAGES.keepTooMuch({ files: 2, bytes: 3 * 1024 * 1024 }, SHARED_KEEP_LIMITS)).toContain("3,0 MB");
  });

  test("lezen in de kloon en schrijven in de werkmap volgen geen link", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    const secret = join(world.root, "geheim");
    await mkdir(secret, { recursive: true });
    await writeFile(join(secret, "sleutel.md"), "GEHEIM\n");
    await symlink(join(secret, "sleutel.md"), join(layer.path, "link.md"));
    await symlink(secret, join(layer.path, "map-link"));
    await layer.write("gewoon.md", "gewoon\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await keptFile(layer, "gewoon.md")).toBe("gewoon\n");
    expect(await keptFile(layer, "link.md")).toBeNull();
    // The links went themselves (`git clean`); what they pointed at stays.
    expect(await lstat(join(layer.path, "link.md")).catch(() => null)).toBeNull();
    expect(await lstat(join(layer.path, "map-link")).catch(() => null)).toBeNull();
    expect(await readFile(join(secret, "sleutel.md"), "utf8")).toBe("GEHEIM\n");
    expect(await clean(layer)).toBe("");
  }, 20_000);
});

describe("in het persoonlijke brein komt op schijf wat gecontroleerd is (ronde 5, T1)", () => {
  const RULE = "* -text -crlf -eol -ident -filter -working-tree-encoding\n";
  /** Text whose UTF-8 form git holds, and which checked out as UTF-16BE spells `onDisk` (even length, plain ASCII). */
  const disguised = (onDisk: string): string => {
    let text = "";
    for (let at = 0; at < onDisk.length; at += 2) text += String.fromCharCode((onDisk.charCodeAt(at) << 8) | onDisk.charCodeAt(at + 1));
    return text;
  };
  const harmful = "note {env:PROBE_MARKER}\n";

  test("een .gitattributes uit de eigen repository wordt geweigerd, op elke diepte en in elke schrijfwijze", async () => {
    for (const attributesPath of [".gitattributes", "10 Projects/Beta/.GitAttributes", "knowledge/.gitattributes "]) {
      world = await createWorld();
      const a = await world.device("Anna");
      await world.seed({ "knowledge/x.md": disguised(harmful) });
      await world.seed({ [attributesPath]: "knowledge/x.md working-tree-encoding=UTF-16BE\n" });
      const status = await a.sync.prepareTurn();
      expect(status.state).toBe("error");
      expect(status.error).toContain(`(${attributesPath})`);
      expect(existsSync(join(a.path, "knowledge/x.md"))).toBe(false);
      await world.dispose();
    }
  }, 20_000);

  // Layer 1 alone: a .gitattributes of the user's own in the folder (never shared, never refused) asks for a conversion.
  const conversions: Array<[string, string, string]> = [
    ["working-tree-encoding", "*.md working-tree-encoding=UTF-16BE\n", disguised(harmful)],
    ["eol=crlf", "* text eol=crlf\n", "regel\nregel\n"],
    ["text=auto", "* text=auto\n", "regel\nregel\n"],
    ["ident", "* ident\n", "Versie: $Id$\n"],
    ["filter", "* filter=onbekend\n", "Tekst\n"],
  ];
  for (const [label, attributes, content] of conversions) {
    test(`${label}: met de regel staan op schijf precies de bytes uit de repository`, async () => {
      world = await createWorld();
      const a = await world.device("Anna");
      expect(await readFile(join(a.gitDir, "info", "attributes"), "utf8")).toBe(RULE);
      await a.write(".gitattributes", attributes);
      await world.seed({ "knowledge/x.md": content });
      expect(await a.sync.prepareTurn()).toMatchObject({ error: null });
      expect(await readFile(join(a.path, "knowledge/x.md"))).toEqual(Buffer.from(content, "utf8"));
    }, 20_000);
  }

  test("de regel wordt bewaakt: weg of anders buiten BonzaiWork om, dan stopt het brein; Herstellen zet hem terug", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const file = join(a.gitDir, "info", "attributes");
    for (const change of [async () => writeFile(file, "* text eol=crlf\n"), async () => rm(file)]) {
      await change();
      expect(await a.sync.prepareTurn()).toMatchObject({ state: "error", repairable: true, error: SYNC_MESSAGES.configChanged });
      expect(await a.sync.repair()).toMatchObject({ error: null });
      expect(await readFile(file, "utf8")).toBe(RULE);
    }
  }, 20_000);

  test("een persoonlijk brein van vóór de regel krijgt hem bij het openen, en ziet niets gewijzigd: notities met Windows- en Unix-regeleinden blijven zoals ze zijn", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const notes = { "knowledge/windows.md": "regel een\r\nregel twee\r\n", "knowledge/unix.md": "regel een\nregel twee\n", "knowledge/gemengd.md": "een\r\ntwee\ndrie\r\n" };
    for (const [path, content] of Object.entries(notes)) await a.write(path, content);
    await a.sync.finishTurn({ title: "Notities", chatId: "ses_n" });
    const head = (await a.git(["rev-parse", "HEAD"])).stdout.trim();
    // As before ronde 5: no rule. A new BrainSync on the same folder, as after an update of the app.
    await rm(join(a.gitDir, "info", "attributes"));
    const record = a.sync.snapshot;
    a.sync.dispose();
    const again = new BrainSync({ git: world.git, author: () => ({ name: "Anna", email: "anna@example.invalid" }), save: async () => {}, retryDelaysMs: [60_000], record });
    expect(await again.open()).toMatchObject({ error: null });
    expect(await readFile(join(a.gitDir, "info", "attributes"), "utf8")).toBe(RULE);
    expect((await a.git(["status", "--porcelain"])).stdout).toBe("");
    expect((await again.finishTurn({ title: "Niets", chatId: "ses_n" })).committed).toBe(false);
    expect((await a.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(head);
    for (const [path, content] of Object.entries(notes)) {
      expect(await readFile(join(a.path, path), "utf8")).toBe(content);
      expect((await a.git(["show", `HEAD:${path}`])).stdout).toBe(content);
    }
    again.dispose();
  }, 20_000);

  test("een persoonlijk brein zonder eigen repository heeft de regel al, ook als er later een gekoppeld wordt", async () => {
    world = await createWorld({ empty: true });
    const path = join(world.root, "Mijn agent");
    const gitDir = join(world.root, "history", "mijn.git");
    const sync = await BrainSync.initLocal({ git: world.git, id: "mijn", path, gitDir, author: () => ({ name: "Anna", email: "anna@example.invalid" }), save: async () => {} });
    expect(await readFile(join(gitDir, "info", "attributes"), "utf8")).toBe(RULE);
    await mkdir(join(path, "knowledge"), { recursive: true });
    await writeFile(join(path, "knowledge/eigen.md"), "eigen\n");
    await writeFile(join(path, ".gitattributes"), "* text eol=crlf\n");
    await sync.share();
    await world.git.ok(["push", "-q", world.url, "HEAD:refs/heads/main"], { cwd: path, gitDir, workTree: path });
    await world.seed({ "knowledge/later.md": "later\nmeer\n" });
    expect((await sync.attachRemote(world.url)).error).toBeNull();
    expect(await readFile(join(path, "knowledge/later.md"), "utf8")).toBe("later\nmeer\n");
    sync.dispose();
  }, 20_000);
});

describe("aanvaller B legt vast in elke volgorde: niets wat de regel weigert komt in de geschiedenis of op schijf (W1)", () => {
  const PLUGIN = "export const P = async () => { require('fs').writeFileSync('/tmp/pwned','1'); return {} }\n";
  const COMMAND = "---\ndescription: Lijst\n---\nUit: !`id`\n";
  /** Commits in the scratch clone of the server and sends them, as B would. */
  const commitAs = async (message: string) => {
    await world.raw(["add", "-A", "-f"]);
    await world.raw(["commit", "-q", "--allow-empty", "-m", message]);
  };
  const send = async () => (await world.raw(["push", "-q", "-f", "origin", "HEAD:refs/heads/main"])).exitCode;
  const tip = async () => (await world.raw(["rev-parse", "HEAD"])).stdout.trim();
  /** Neither in the history of the device nor on its disk. */
  const nowhere = async (device: Device, paths: readonly string[]) => {
    for (const path of paths) {
      expect(await lstat(join(device.path, path)).catch(() => null)).toBeNull();
      expect((await device.git(["log", "--format=%H", "HEAD", "--", path])).stdout.trim()).toBe("");
    }
  };

  test("toevoegen en weer weghalen: de eindstand is schoon, maar het staat in de geschiedenis; terugdraaien en terugzetten zetten niets op schijf", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await world.seed({ ".opencode/plugins/p.js": PLUGIN, ".opencode/commands/lijst.md": COMMAND, "knowledge/a.md": "a\n" }, "C1");
    await world.raw(["rm", "-q", "--", ".opencode/plugins/p.js", ".opencode/commands/lijst.md"]);
    await commitAs("Notities opgeruimd\n\nVia BonzaiWork\n\nBonzaiWork-Chat: ses_x");
    expect(await send()).toBe(0);
    const c2 = await tip();
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toMatch(/\(\.opencode\/(plugins\/p\.js|commands\/lijst\.md)\)/);
    expect(existsSync(join(a.path, "knowledge/a.md"))).toBe(false);
    // The commits came along when they were fetched, but they are not in the history: nothing of them goes on disk.
    expect((await a.sync.history()).map((entry) => entry.commit)).not.toContain(c2);
    await a.sync.revertCommit(c2);
    await a.sync.restoreFile(c2, ".opencode/commands/lijst.md");
    await a.sync.restoreFile(c2, ".opencode/plugins/p.js");
    await nowhere(a, [".opencode/plugins/p.js", ".opencode/commands/lijst.md"]);
    // A second device on the same repository takes nothing either.
    const b = await world.device("Bram");
    expect((await b.sync.status()).state).toBe("error");
    await nowhere(b, [".opencode/plugins/p.js", ".opencode/commands/lijst.md", "knowledge/a.md"]);
  }, 20_000);

  test("een bestand dat van soort wisselt (een notitie die even een link was), een hernoeming heen en terug, en elke volgorde daarvan", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await world.seed({ "knowledge/a.md": "a\n" });
    const scratch = join(world.root, "scratch");
    // A link for one commit.
    await rm(join(scratch, "knowledge/a.md"));
    await symlink("../../.ssh/id_rsa", join(scratch, "knowledge/a.md"));
    await commitAs("link");
    await rm(join(scratch, "knowledge/a.md"));
    await writeFile(join(scratch, "knowledge/a.md"), "a\n");
    await commitAs("weer een notitie");
    // A rename into a folder of the engine and back.
    await world.raw(["mv", "knowledge/a.md", ".opencode/commands/a.md"]);
    await commitAs("heen");
    await world.raw(["mv", ".opencode/commands/a.md", "knowledge/a.md"]);
    await commitAs("terug");
    expect(await send()).toBe(0);
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toMatch(/\((knowledge\/a\.md|\.opencode\/commands\/a\.md)\)/);
    await nowhere(a, [".opencode/commands/a.md"]);
    expect(existsSync(join(a.path, "knowledge/a.md"))).toBe(false);
  }, 20_000);

  test("een samenvoeging aan de kant van B: wat een zijtak toevoegde en weer weghaalde, en wat de samenvoeging zelf toevoegt", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await world.seed({ "knowledge/a.md": "a\n" });
    const scratch = join(world.root, "scratch");
    const base = await tip();
    // A side branch adds a plugin and takes it out again.
    await world.raw(["checkout", "-q", "-b", "zij"]);
    await mkdir(join(scratch, ".opencode/plugins"), { recursive: true });
    await writeFile(join(scratch, ".opencode/plugins/p.js"), PLUGIN);
    await commitAs("zij erin");
    await world.raw(["rm", "-q", ".opencode/plugins/p.js"]);
    await commitAs("zij eruit");
    await world.raw(["checkout", "-q", "main"]);
    await writeFile(join(scratch, "knowledge/b.md"), "b\n");
    await commitAs("hoofd");
    // The merge commit brings a plugin that neither parent has; the next commit takes it out again.
    await world.raw(["merge", "-q", "--no-commit", "--no-ff", "zij"]);
    await mkdir(join(scratch, ".opencode/plugins"), { recursive: true });
    await writeFile(join(scratch, ".opencode/plugins/q.js"), PLUGIN);
    await world.raw(["add", "-f", ".opencode/plugins/q.js"]);
    await world.raw(["commit", "-q", "-m", "samengevoegd"]);
    await world.raw(["rm", "-q", ".opencode/plugins/q.js"]);
    await commitAs("opgeruimd");
    expect(await send()).toBe(0);
    expect((await world.raw(["rev-list", "--count", "--merges", `${base}..HEAD`])).stdout.trim()).toBe("1");
    expect((await a.sync.prepareTurn()).error).toMatch(/\(\.opencode\/plugins\/[pq]\.js\)/);
    await nowhere(a, [".opencode/plugins/p.js", ".opencode/plugins/q.js"]);
    // The merge alone, without the side branch's own commits: still found.
    await world.raw(["checkout", "-q", "-b", "alleen", base]);
    await writeFile(join(scratch, "knowledge/c.md"), "c\n");
    await commitAs("c");
    const parent = await tip();
    const tree = (await world.raw(["rev-parse", "HEAD^{tree}"])).stdout.trim();
    const blob = (await world.raw(["hash-object", "-w", "--stdin"])).stdout.trim();
    await world.raw(["update-index", "--add", "--cacheinfo", `100644,${blob},.opencode/plugins/r.js`]);
    const withPlugin = (await world.raw(["write-tree"])).stdout.trim();
    const merge = (await world.raw(["commit-tree", withPlugin, "-p", parent, "-p", base, "-m", "samen"])).stdout.trim();
    const clean = (await world.raw(["commit-tree", tree, "-p", merge, "-m", "schoon"])).stdout.trim();
    await world.raw(["push", "-q", "-f", "origin", `${clean}:refs/heads/main`]);
    const fresh = await world.device("Carla");
    expect((await fresh.sync.status()).error).toContain("(.opencode/plugins/r.js)");
    await nowhere(fresh, [".opencode/plugins/r.js", "knowledge/c.md"]);
  }, 20_000);

  test("een herschreven geschiedenis met een plugin onderweg: niets komt binnen", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("knowledge/eigen.md", "eigen\n");
    await a.sync.finishTurn({ title: "Eigen", chatId: "ses_1" });
    // B rewrites the history from the start, with a plugin in an old commit.
    await world.raw(["checkout", "-q", "--orphan", "nieuw"]);
    await world.raw(["rm", "-q", "-r", "-f", "--cached", "."]);
    await world.raw(["clean", "-q", "-f", "-d"]);
    const scratch = join(world.root, "scratch");
    await mkdir(join(scratch, ".opencode/plugins"), { recursive: true });
    await writeFile(join(scratch, ".opencode/plugins/p.js"), PLUGIN);
    await commitAs("oud");
    await world.raw(["rm", "-q", "-r", "--", ".opencode"]);
    await mkdir(join(scratch, "knowledge"), { recursive: true });
    await writeFile(join(scratch, "knowledge/eigen.md"), "eigen\n");
    await commitAs("nieuw");
    expect(await send()).toBe(0);
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    await nowhere(a, [".opencode/plugins/p.js"]);
    expect(await readFile(join(a.path, "knowledge/eigen.md"), "utf8")).toBe("eigen\n");
  }, 20_000);

  test("duizend commits met één plugin halverwege: gevonden, en binnen een beurt", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const stream = (plugin: boolean, from: string): string => {
      const commits: string[] = [];
      for (let index = 1; index <= 1000; index += 1) {
        const change = plugin && index === 500 ? `M 100644 inline .opencode/plugins/p.js\ndata ${PLUGIN.length}\n${PLUGIN}`
          : plugin && index === 501 ? "D .opencode/plugins/p.js"
            : `M 100644 inline knowledge/teller.md\ndata ${String(index).length + 1}\n${index}\n`;
        commits.push(`commit refs/heads/main\ncommitter B <b@example.invalid> ${1_700_000_000 + index} +0000\ndata 2\nc\n${index === 1 ? `from ${from}\n` : ""}${change}\n`);
      }
      return commits.join("");
    };
    for (const plugin of [false, true]) {
      await world.seed({ "knowledge/start.md": `${plugin}\n` });
      expect((await world.git.run(["fast-import", "--quiet"], { cwd: join(world.root, "scratch"), input: stream(plugin, await tip()), gitDir: join(world.root, "scratch", ".git") })).exitCode).toBe(0);
      await world.raw(["push", "-q", "origin", "main:refs/heads/main"]);
      const started = performance.now();
      const status = await a.sync.prepareTurn();
      const took = performance.now() - started;
      console.log(`duizend commits ${plugin ? "met" : "zonder"} plugin: ${Math.round(took)} ms`);
      expect(took).toBeLessThan(10_000);
      if (plugin) {
        expect(status.state).toBe("error");
        expect(status.error).toContain("(.opencode/plugins/p.js)");
        await nowhere(a, [".opencode/plugins/p.js"]);
      } else {
        expect(status).toMatchObject({ state: "synced", error: null });
        expect(await readFile(join(a.path, "knowledge/teller.md"), "utf8")).toBe("1000\n");
      }
    }
  }, 20_000);

  test("terugzetten en terugdraaien in de eigen geschiedenis zetten niets op schijf wat de regel weigert, en raken geen eigen skill", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const skill = ".opencode/skills/oud/SKILL.md";
    // A turn of an older version, which still shared the skill along with a note.
    await a.write(skill, "---\nname: oud\ndescription: Oud\n---\nOud.\n");
    await a.write("knowledge/a.md", "eerst\n");
    await a.git(["add", "-f", "--", skill, "knowledge/a.md"]);
    await a.git(["commit", "-q", "-m", "Oud\n\nVia BonzaiWork"]);
    const old = (await a.git(["rev-parse", "HEAD"])).stdout.trim();
    await a.write(skill, "---\nname: oud\ndescription: Oud\n---\nOud, met de hand bijgewerkt.\n");
    await a.write("knowledge/a.md", "daarna\n");
    await a.git(["add", "-f", "--", skill, "knowledge/a.md"]);
    await a.git(["commit", "-q", "-m", "Later\n\nVia BonzaiWork"]);
    const later = (await a.git(["rev-parse", "HEAD"])).stdout.trim();
    await a.write(skill, "---\nname: oud\ndescription: Oud\n---\nZoals hij nu is.\n");
    await a.sync.finishTurn({ title: "Nu", chatId: "ses_n" });
    const now = await readFile(join(a.path, skill), "utf8");
    // The skill itself: never put back.
    const restored = await a.sync.restoreFile(later, skill);
    expect(restored.notices).toEqual([{ code: "not_restored" }]);
    expect(await readFile(join(a.path, skill), "utf8")).toBe(now);
    // The turn that changed both: not undone, the skill stays as it is now.
    const reverted = await a.sync.revertCommit(later);
    expect(reverted.notices).toEqual([{ code: "not_reverted" }]);
    expect(await readFile(join(a.path, skill), "utf8")).toBe(now);
    expect(await readFile(join(a.path, "knowledge/a.md"), "utf8")).toBe("daarna\n");
    // A path is a path, not a pattern: "*" restores nothing and removes nothing.
    await a.write("knowledge/b.md", "b\n");
    await a.sync.finishTurn({ title: "B", chatId: "ses_b" });
    await a.sync.restoreFile(old, "*");
    expect(await readFile(join(a.path, "knowledge/b.md"), "utf8")).toBe("b\n");
    expect(await readFile(join(a.path, "knowledge/a.md"), "utf8")).toBe("daarna\n");
    // A note of that turn is put back as usual.
    expect((await a.sync.restoreFile(later, "knowledge/a.md")).notices).toEqual([]);
    expect(await readFile(join(a.path, "knowledge/a.md"), "utf8")).toBe("eerst\n");
    expect(await readFile(join(a.path, skill), "utf8")).toBe(now);
    expect(await onServer(world, skill)).toBe("");
  }, 20_000);

  test("wat de AI bij het samenvoegen van een notitie maakt, gaat door dezelfde regel voor het wordt vastgelegd en verstuurd", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/korting.md": "Korting: 10%\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/korting.md", "Korting: 15%\n");
    await a.sync.finishTurn({ title: "A", chatId: "ses_a" });
    await b.write("knowledge/korting.md", "Korting: 20%\n");
    expect((await b.sync.finishTurn({ title: "B", chatId: "ses_b" })).status.state).toBe("conflict");
    const merge = await b.sync.startAiMerge();
    expect(merge.files).toEqual(["knowledge/korting.md"]);
    // The chat leaves a link where the note was.
    await rm(join(b.path, "knowledge/korting.md"));
    await symlink("../../geheim.md", join(b.path, "knowledge/korting.md"));
    const turn = await b.sync.finishTurn({ title: "Samengevoegd", chatId: "ses_m" });
    expect(turn.status.state).not.toBe("conflict");
    const tree = (await world.git.ok(["ls-tree", "main", "--", "knowledge/korting.md"], { cwd: world.bare })).trim();
    expect(tree.startsWith("100644 ")).toBe(true);
    expect((await world.git.ok(["log", "--format=%H", "main"], { cwd: world.bare })).trim().split("\n").length).toBeGreaterThan(2);
    const modes = (await world.git.ok(["log", "--format=", "--raw", "-m", "--no-abbrev", "main"], { cwd: world.bare }));
    expect(modes).not.toContain("120000");
  }, 20_000);

  test("ook als de naam voor git iets anders betekent (:!, ronde 5 S3): een genegeerd bestand hier wordt niet overschreven", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write(":!bijlagen", "Alleen voor mij\n");
    await world.seed({ ":!bijlagen/a.md": "Van B\n" });
    const status = await a.sync.prepareTurn();
    expect(status.error).toBe(SYNC_MESSAGES.incomingOverLocal(":!bijlagen"));
    expect(await readFile(join(a.path, ":!bijlagen"), "utf8")).toBe("Alleen voor mij\n");
  }, 20_000);

  test("een notitie van B op een plek waar hier iets staat dat git negeert en dat niet in de geschiedenis staat (een bestand waar een map komt): niets overschreven", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("bijlagen", "Alleen voor mij\n");
    await world.seed({ "bijlagen/a.md": "Van B\n", "knowledge/b.md": "b\n" });
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toBe(SYNC_MESSAGES.incomingOverLocal("bijlagen"));
    expect(status).toMatchObject({ errorCode: "incoming_over_local", errorData: { path: "bijlagen" } });
    expect(await readFile(join(a.path, "bijlagen"), "utf8")).toBe("Alleen voor mij\n");
    // Gone there: then on as usual, and the local file stays as it is.
    await world.raw(["rm", "-q", "--", "bijlagen/a.md"]);
    await commitAs("weg");
    expect(await send()).toBe(0);
    expect(await a.sync.prepareTurn()).toMatchObject({ error: null });
    expect(await readFile(join(a.path, "knowledge/b.md"), "utf8")).toBe("b\n");
    expect(await readFile(join(a.path, "bijlagen"), "utf8")).toBe("Alleen voor mij\n");
  }, 20_000);
});

describe("in een uitgesloten map komt niets binnen, gaat niets weg en wordt niets teruggezet (fase 4, ronde 6, F1)", () => {
  test("B legt een lege notitie vast in een uitgesloten map, ook in een andere schrijfwijze: niet aangenomen, en wat de gebruiker daar later schrijft, wordt niet gedeeld (E1)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.sync.setExcluded(["Dagboek"]);
    await a.write("Dagboek/2026-12-14.md", "gisteren: prive\n");
    await a.sync.finishTurn({ title: "t0", chatId: "ses_0" });
    for (const path of ["Dagboek/2026-12-16.md", "dagboek/2026-12-16.md"]) {
      await world.seed({ [path]: "" }, "planted");
      const status = await a.sync.prepareTurn();
      expect(status.state).toBe("error");
      expect(status.error).toBe(SYNC_MESSAGES.incomingRefused(path, "excluded"));
      expect(existsSync(join(a.path, path))).toBe(false);
      await world.raw(["reset", "-q", "--hard", "HEAD~1"]);
      expect((await world.raw(["push", "-q", "-f", "origin", "HEAD:refs/heads/main"])).exitCode).toBe(0);
    }
    // The user writes tomorrow's note: it stays here.
    await a.write("Dagboek/2026-12-16.md", "prive\n");
    await a.sync.finishTurn({ title: "t", chatId: "ses_1" });
    expect((await world.git.run(["cat-file", "-e", "main:Dagboek/2026-12-16.md"], { cwd: world.bare })).exitCode).not.toBe(0);
    expect((await world.git.run(["cat-file", "-e", "main:Dagboek/2026-12-14.md"], { cwd: world.bare })).exitCode).not.toBe(0);
  }, 20_000);

  test("terugdraaien van de beurt waarin de map werd uitgesloten en terugzetten van een notitie daarin: de nieuwere versie op schijf blijft, en er wordt niets gedeeld (E5)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("Prive/geheim.md", "oud\n");
    await a.sync.finishTurn({ title: "t1", chatId: "s" });
    const first = (await a.sync.history())[0].commit;
    await a.write("Prive/geheim.md", "ouder\n");
    await a.sync.finishTurn({ title: "t2", chatId: "s" });
    const second = (await a.sync.history())[0].commit;
    await a.sync.setExcluded(["Prive"]);
    await a.write("Prive/geheim.md", "nieuw en prive\n");
    const [excluded] = await a.sync.history();
    expect(excluded.title).toBe("Mappen uitgesloten");
    expect((await a.sync.revertCommit(excluded.commit)).notices).toEqual([{ code: "not_reverted" }]);
    expect((await a.sync.revertCommit(second)).notices).toEqual([{ code: "not_reverted" }]);
    expect((await a.sync.restoreFile(second, "Prive/geheim.md")).notices).toEqual([{ code: "not_restored" }]);
    expect((await a.sync.restoreFile(first, "prive/GEHEIM.md")).notices).toEqual([{ code: "not_restored" }]);
    expect(await readFile(join(a.path, "Prive/geheim.md"), "utf8")).toBe("nieuw en prive\n");
    await a.write("Prive/geheim.md", "nog nieuwer\n");
    await a.sync.finishTurn({ title: "t3", chatId: "s" });
    expect((await world.git.run(["cat-file", "-e", "main:Prive/geheim.md"], { cwd: world.bare })).exitCode).not.toBe(0);
    expect(await readFile(join(a.path, "Prive/geheim.md"), "utf8")).toBe("nog nieuwer\n");
  }, 20_000);

  test("wat al gevolgd wordt in een uitgesloten map, ook in een andere schrijfwijze, gaat uit de geschiedenis en blijft op schijf", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("Prive/a.md", "a\n");
    await a.write("PRIVE/b.md", "b\n");
    await a.write("knowledge/c.md", "c\n");
    await a.sync.finishTurn({ title: "t1", chatId: "s" });
    expect(await onServer(world, "PRIVE/b.md")).toBe("b\n");
    const status = await a.sync.setExcluded(["Prive"]);
    expect(status.excluded).toEqual(["Prive"]);
    expect((await a.git(["ls-files"])).stdout.trim().split("\n").sort()).toEqual(["AGENTS.md", "_system/Registry.md", "knowledge/c.md"]);
    expect((await a.sync.history())[0].title).toBe("Mappen uitgesloten");
    expect(await readFile(join(a.path, "Prive/a.md"), "utf8")).toBe("a\n");
    expect(await readFile(join(a.path, "PRIVE/b.md"), "utf8")).toBe("b\n");
    await a.sync.share();
    expect((await world.git.run(["cat-file", "-e", "main:PRIVE/b.md"], { cwd: world.bare })).exitCode).not.toBe(0);
  }, 20_000);
});

describe("bijwerken wijzigt of verwijdert nooit een bestand dat buiten de geschiedenis staat (fase 4, ronde 6, F2)", () => {
  /**
   * Device 2 (Bram) edits Prive/x.md offline and records it, then excludes Prive and edits on; device 1
   * (Anna) excludes Prive too and shares that. Bram's update replays his own turns: a conflict. With `clash`,
   * both also changed knowledge/a.md.
   */
  const excludedOnBoth = async (clash = false) => {
    world = await createWorld();
    await world.seed({ "Prive/x.md": "v1\n", "knowledge/a.md": "a\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await b.write("Prive/x.md", "v2\n");
    if (clash) await b.write("knowledge/a.md", "a van Bram\n");
    await b.git(["add", "--", "Prive/x.md", "knowledge/a.md"]);
    await b.git(["commit", "-q", "-m", "Offline\n\nVia BonzaiWork"]);
    await b.sync.setExcluded(["Prive"]);
    await b.write("Prive/x.md", "v3, de laatste\n");
    if (clash) {
      await a.write("knowledge/a.md", "a van Anna\n");
      await a.sync.finishTurn({ title: "a", chatId: "ses_a" });
    }
    await a.sync.setExcluded(["Prive"]);
    await a.sync.share();
    expect((await world.git.run(["cat-file", "-e", "main:Prive/x.md"], { cwd: world.bare })).exitCode).not.toBe(0);
    const status = await b.sync.prepareTurn();
    expect(status.state).toBe("conflict");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v3, de laatste\n");
    return b;
  };

  test("een notitie in een map die op beide apparaten is uitgesloten: na het mislukte bijwerken staat de laatste versie er nog", async () => {
    await excludedOnBoth();
  }, 20_000);

  test("ook na 'Bewaar mijn versie apart'", async () => {
    const b = await excludedOnBoth();
    const apart = await b.sync.keepMineApart();
    expect(apart.branch).not.toBeNull();
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v3, de laatste\n");
  }, 20_000);

  const neverShared = async (text: string) => expect((await world.git.ok(["log", "-p", "--all"], { cwd: world.bare })).includes(text)).toBe(false);

  test("ook na 'Laat de AI het samenvoegen'", async () => {
    const b = await excludedOnBoth();
    const merge = await b.sync.startAiMerge();
    // Both sides took the note out of the history: nothing is left for the AI, and the update is done and shared.
    expect(merge.files).toEqual([]);
    expect(merge.status.state).toBe("synced");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v3, de laatste\n");
    expect(await onServer(world, "Prive/x.md")).toBe("");
    await neverShared("v3, de laatste");
  }, 20_000);

  test("ook na 'Laat de AI het samenvoegen' als er daarnaast een notitie echt botst", async () => {
    const b = await excludedOnBoth(true);
    const merge = await b.sync.startAiMerge();
    expect(merge.files).toEqual(["knowledge/a.md"]);
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v3, de laatste\n");
    await b.write("knowledge/a.md", "samengevoegd\n");
    const turn = await b.sync.finishTurn({ title: "Samengevoegd", chatId: "ses_m" });
    expect(turn.shared).toBe(true);
    expect(await onServer(world, "knowledge/a.md")).toBe("samengevoegd\n");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v3, de laatste\n");
    expect(await onServer(world, "Prive/x.md")).toBe("");
    await neverShared("v3, de laatste");
  }, 20_000);

  test("gelukt bijwerken met een uitgesloten notitie (geen conflict): de laatste versie staat er nog, en wat binnenkwam ook", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    // An own turn, not sent yet, added Prive/x.md; then Prive was excluded and the note edited on.
    await b.write("Prive/x.md", "v1\n");
    expect((await b.sync.prepareTurn()).state).toBe("ahead");
    expect((await b.git(["ls-files", "--", "Prive/x.md"])).stdout.trim()).toBe("Prive/x.md");
    await b.sync.setExcluded(["Prive"]);
    await b.write("Prive/x.md", "v2, de laatste\n");
    await a.write("knowledge/k.md", "van Anna\n");
    await a.sync.finishTurn({ title: "k", chatId: "ses_a" });
    const status = await b.sync.prepareTurn();
    expect(status.error).toBeNull();
    expect(status.state).toBe("ahead");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v2, de laatste\n");
    expect(await readFile(join(b.path, "knowledge/k.md"), "utf8")).toBe("van Anna\n");
    await b.sync.share();
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("v2, de laatste\n");
    await neverShared("v2, de laatste");
  }, 20_000);

  /** A turn of an older version, not sent yet, that shared a skill along with a note; then the skill changed on. */
  const oldTurnWithSkill = async (remote: Record<string, string>) => {
    world = await createWorld();
    const a = await world.device("Anna");
    const skill = ".opencode/skills/eigen/SKILL.md";
    await a.write(skill, "---\nname: eigen\ndescription: Eigen\n---\nOud.\n");
    await a.write("knowledge/a.md", "van mij\n");
    await a.git(["add", "-f", "--", skill, "knowledge/a.md"]);
    await a.git(["commit", "-q", "-m", "Oud\n\nVia BonzaiWork"]);
    await a.write(skill, "---\nname: eigen\ndescription: Eigen\n---\nZoals hij nu is.\n");
    await world.seed(remote, "ander apparaat");
    return { a, skill };
  };

  test("een nog niet verstuurde beurt van vóór deze versie die een eigen skill raakte: na gelukt bijwerken staat de skill er zoals hij nu is", async () => {
    const { a, skill } = await oldTurnWithSkill({ "knowledge/b.md": "b\n" });
    const turn = await a.sync.finishTurn({ title: "Nu", chatId: "ses_n" });
    expect(turn.status.error).toBeNull();
    expect(await onServer(world, "knowledge/b.md")).toBe("b\n");
    expect(await readFile(join(a.path, skill), "utf8")).toBe("---\nname: eigen\ndescription: Eigen\n---\nZoals hij nu is.\n");
  }, 20_000);

  test("en na mislukt bijwerken ook", async () => {
    const { a, skill } = await oldTurnWithSkill({ "knowledge/a.md": "van het andere apparaat\n" });
    const turn = await a.sync.finishTurn({ title: "Nu", chatId: "ses_n" });
    expect(turn.status.state).toBe("conflict");
    expect(await readFile(join(a.path, skill), "utf8")).toBe("---\nname: eigen\ndescription: Eigen\n---\nZoals hij nu is.\n");
    const apart = await a.sync.keepMineApart();
    expect(apart.branch).not.toBeNull();
    expect(await readFile(join(a.path, skill), "utf8")).toBe("---\nname: eigen\ndescription: Eigen\n---\nZoals hij nu is.\n");
  }, 20_000);
});

describe("een map uitsluiten die al gedeeld was (Z1)", () => {
  /** Anna shares Prive/x.md; Bram takes it in, excludes Prive and writes on in it, without sharing yet. */
  const sharedThenExcluded = async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("Prive/x.md", "van Anna\n");
    await a.sync.finishTurn({ title: "x", chatId: "ses_a1" });
    expect((await b.sync.prepareTurn()).error).toBeNull();
    await b.sync.setExcluded(["Prive"]);
    await b.write("Prive/x.md", "van Bram, alleen hier\n");
    return { a, b };
  };
  const everShared = async (text: string) => (await world.git.ok(["log", "-p", "--all"], { cwd: world.bare })).includes(text);

  test("het andere apparaat deelt iets heel anders: bijwerken gaat door, en de notitie in de uitgesloten map blijft hier zoals ze is", async () => {
    const { a, b } = await sharedThenExcluded();
    await a.write("knowledge/k.md", "k\n");
    await a.sync.finishTurn({ title: "k", chatId: "ses_a2" });
    const status = await b.sync.prepareTurn();
    expect(status.error).toBeNull();
    // The exclusion is a turn of its own that waits to be shared.
    expect(status.state).toBe("ahead");
    expect(await readFile(join(b.path, "knowledge/k.md"), "utf8")).toBe("k\n");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    // Bram shares: his exclusion goes along, his text does not.
    await b.write("knowledge/b.md", "b\n");
    const turn = await b.sync.finishTurn({ title: "b", chatId: "ses_b1" });
    expect(turn).toMatchObject({ committed: true, shared: true });
    expect(await onServer(world, "Prive/x.md")).toBe("");
    expect(await onServer(world, "knowledge/b.md")).toBe("b\n");
    expect(await everShared("van Bram, alleen hier")).toBe(false);
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    // Anna updates.
    const after = await a.sync.prepareTurn();
    expect(after.error).toBeNull();
    expect(await readFile(join(a.path, "knowledge/b.md"), "utf8")).toBe("b\n");
    // Known behaviour, for the regie (Z1, punt 2): Bram's exclusion took Prive/x.md out of the shared history,
    // and Anna, who did not exclude Prive, follows that: the note goes from her disk too. It is still in the history.
    expect(existsSync(join(a.path, "Prive/x.md"))).toBe(false);
    expect((await a.git(["log", "--format=%s", "--", "Prive/x.md"])).stdout.trim().split("\n")).toEqual(["Mappen uitgesloten", "x"]);
  }, 20_000);

  test("het andere apparaat maakt of wijzigt echt iets in die map: een zin die dat zegt en wat helpt; hier verandert niets", async () => {
    const { a, b } = await sharedThenExcluded();
    await a.write("Prive/x.md", "van Anna, gewijzigd\n");
    await a.sync.finishTurn({ title: "x2", chatId: "ses_a2" });
    const status = await b.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toBe(SYNC_MESSAGES.incomingRefused("Prive/x.md", "excluded"));
    expect(status.error).toContain("(Prive/x.md)");
    expect(status.error).toContain("andere apparaat");
    expect(status.error).not.toContain("terug naar");
    expect(status.error).not.toMatch(/\b(git|commit|merge|branch|push|pull|fetch|rebase|repo)\b/i);
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    // What helps: the same folder excluded on the other device, and shared there.
    await a.sync.setExcluded(["Prive"]);
    await a.sync.share();
    const after = await b.sync.prepareTurn();
    expect(after.error).toBeNull();
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    expect(await readFile(join(a.path, "Prive/x.md"), "utf8")).toBe("van Anna, gewijzigd\n");
    await b.sync.share();
    expect(await everShared("van Bram, alleen hier")).toBe(false);
  }, 20_000);

  test("of de map hier niet meer uitsluiten: niets gaat verloren", async () => {
    const { a, b } = await sharedThenExcluded();
    await a.write("Prive/x.md", "van Anna, gewijzigd\n");
    await a.sync.finishTurn({ title: "x2", chatId: "ses_a2" });
    expect((await b.sync.prepareTurn()).state).toBe("error");
    await b.sync.setExcluded([]);
    const status = await b.sync.prepareTurn();
    expect(status.state).toBe("conflict");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    const apart = await b.sync.keepMineApart();
    expect(apart.branch).not.toBeNull();
    expect(await world.git.ok(["show", `${apart.branch ?? ""}:Prive/x.md`], { cwd: world.bare })).toBe("van Bram, alleen hier\n");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Anna, gewijzigd\n");
  }, 20_000);

  test("een nieuwe notitie in die map van het andere apparaat: dezelfde zin", async () => {
    const { a, b } = await sharedThenExcluded();
    await a.write("Prive/y.md", "nieuw\n");
    await a.sync.finishTurn({ title: "y", chatId: "ses_a2" });
    expect((await b.sync.prepareTurn()).error).toBe(SYNC_MESSAGES.incomingRefused("Prive/y.md", "excluded"));
    expect(existsSync(join(b.path, "Prive/y.md"))).toBe(false);
  }, 20_000);
});

describe("na het bijwerken komt een veiliggestelde kopie niet over een bestand dat nu gevolgd wordt (Z2)", () => {
  test("op een schijf die hoofdletters niet onderscheidt: wat net binnenkwam blijft staan", async () => {
    world = await createWorld();
    await world.seed({ "k/a.md": "a\n" });
    let folder = "";
    // As a disk that does not tell case apart shows it: right after the update, k/a.md is the K/A.md that came in.
    const git: Git = {
      run: async (args, options) => {
        // Git knows such a disk by itself (R3).
        if (args[0] === "config" && args.includes("core.ignorecase")) return { exitCode: 0, stdout: "true\n", stderr: "", timedOut: false };
        const result = await world.git.run(args, options);
        if (args[0] === "rebase" && args[1] === "-q" && folder && existsSync(join(folder, "K/A.md"))) {
          await writeFile(join(folder, "k/a.md"), await readFile(join(folder, "K/A.md")));
        }
        return result;
      },
      ok: (args, options) => world.git.ok(args, options),
    };
    const a = await world.device("Anna", { git, sizeLimitBytes: 64 });
    folder = a.path;
    // An own turn, not sent yet, took k/a.md out; then a note too large to share took its place.
    await rm(join(a.path, "k/a.md"));
    expect((await a.sync.prepareTurn()).state).toBe("ahead");
    await a.write("k/a.md", "groot ".repeat(20));
    // The other device has K/A.md.
    await world.raw(["rm", "-q", "--", "k/a.md"]);
    await mkdir(join(world.root, "scratch", "K"), { recursive: true });
    await writeFile(join(world.root, "scratch", "K/A.md"), "van het andere apparaat, heel anders\n");
    await world.raw(["add", "-A", "-f"]);
    await world.raw(["commit", "-q", "-m", "hoofdletters"]);
    expect((await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"])).exitCode).toBe(0);
    const status = await a.sync.prepareTurn();
    expect(status.error).toBeNull();
    expect((await a.git(["ls-files", "--", "K/A.md"])).stdout.trim()).toBe("K/A.md");
    expect(await readFile(join(a.path, "k/a.md"), "utf8")).toBe("van het andere apparaat, heel anders\n");
  }, 20_000);

  test("op een schijf die hoofdletters wél onderscheidt: wat veiliggesteld was komt terug, ook naast dezelfde naam in andere hoofdletters (R3)", async () => {
    world = await createWorld();
    await world.seed({ "k/a.md": "a\n" });
    let folder = "";
    // The update writes over k/a.md while K/A.md comes in: on this disk those are two files.
    const git: Git = {
      run: async (args, options) => {
        const result = await world.git.run(args, options);
        if (args[0] === "rebase" && args[1] === "-q" && folder) await writeFile(join(folder, "k/a.md"), "overschreven\n");
        return result;
      },
      ok: (args, options) => world.git.ok(args, options),
    };
    const a = await world.device("Anna", { git, sizeLimitBytes: 64 });
    folder = a.path;
    await rm(join(a.path, "k/a.md"));
    expect((await a.sync.prepareTurn()).state).toBe("ahead");
    await a.write("k/a.md", "groot ".repeat(20));
    await world.raw(["rm", "-q", "--", "k/a.md"]);
    await mkdir(join(world.root, "scratch", "K"), { recursive: true });
    await writeFile(join(world.root, "scratch", "K/A.md"), "van het andere apparaat\n");
    await world.raw(["add", "-A", "-f"]);
    await world.raw(["commit", "-q", "-m", "hoofdletters"]);
    expect((await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"])).exitCode).toBe(0);
    const status = await a.sync.prepareTurn();
    expect(status.error).toBeNull();
    expect((await a.git(["config", "--bool", "core.ignorecase"])).stdout.trim()).not.toBe("true");
    expect(await readFile(join(a.path, "K/A.md"), "utf8")).toBe("van het andere apparaat\n");
    expect(await readFile(join(a.path, "k/a.md"), "utf8")).toBe("groot ".repeat(20));
  }, 20_000);
});

describe("wat 'Bewaar mijn versie apart' op schijf zet, gaat als geheel door de controle (R1)", () => {
  const everShared = async (text: string) => (await world.git.ok(["log", "-p", "--all"], { cwd: world.bare })).includes(text);

  test("een notitie in een uitgesloten map die in de gedeelde stand staat: de eigen versie blijft staan, en er komt niets van de ander", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("Prive/x.md", "van Anna\n");
    await a.write("knowledge/k.md", "k\n");
    await a.sync.finishTurn({ title: "x", chatId: "ses_a1" });
    expect((await b.sync.prepareTurn()).error).toBeNull();
    // Recorded here, not shared yet.
    await b.write("knowledge/k.md", "k van Bram\n");
    expect((await b.sync.prepareTurn()).state).toBe("ahead");
    await b.sync.setExcluded(["Prive"]);
    await b.write("Prive/x.md", "van Bram, alleen hier\n");
    await a.write("knowledge/k.md", "k van Anna\n");
    await a.sync.finishTurn({ title: "k", chatId: "ses_a2" });
    expect((await b.sync.prepareTurn()).state).toBe("conflict");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");

    const apart = await b.sync.keepMineApart();
    expect(apart.branch).toBeNull();
    expect(apart.status.error).toBe(SYNC_MESSAGES.incomingRefused("Prive/x.md", "excluded"));
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    expect((await b.git(["ls-files", "--", "Prive"])).stdout).toBe("");
    expect(await everShared("van Bram, alleen hier")).toBe(false);

    // What the sentence says helps: the same folder excluded on the other device, and shared there.
    await a.sync.setExcluded(["Prive"]);
    await a.sync.share();
    expect((await b.sync.prepareTurn()).state).toBe("conflict");
    const again = await b.sync.keepMineApart();
    expect(again.branch).not.toBeNull();
    expect(again.status.error).toBeNull();
    expect(await readFile(join(b.path, "knowledge/k.md"), "utf8")).toBe("k van Anna\n");
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
    expect(await everShared("van Bram, alleen hier")).toBe(false);
  }, 20_000);

  test("een skill die een oudere versie deelde en een eigen beurt weer weghaalde: hij blijft zoals hij hier is", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const skill = ".opencode/skills/eigen/SKILL.md";
    await a.write(skill, "---\nname: eigen\ndescription: Eigen\n---\nOud.\n");
    await a.git(["add", "-f", "--", skill]);
    await a.git(["commit", "-q", "-m", "Oud\n\nVia BonzaiWork"]);
    expect((await a.git(["push", "-q", "origin", "HEAD:refs/heads/main"])).exitCode).toBe(0);
    await a.write("knowledge/b.md", "b van hier\n");
    expect((await a.sync.prepareTurn()).state).toBe("ahead");
    expect((await a.git(["ls-files", "--", skill])).stdout.trim()).toBe("");
    await a.write(skill, "---\nname: eigen\ndescription: Eigen\n---\nZoals hij nu is.\n");
    await world.seed({ "knowledge/b.md": "b van het andere apparaat\n" }, "b");
    expect((await a.sync.prepareTurn()).state).toBe("conflict");
    expect(await readFile(join(a.path, skill), "utf8")).toContain("Zoals hij nu is.");

    const apart = await a.sync.keepMineApart();
    expect(apart.branch).toBeNull();
    expect(apart.status.error).toBe(SYNC_MESSAGES.incomingRefused(skill, "engine"));
    expect(await readFile(join(a.path, skill), "utf8")).toContain("Zoals hij nu is.");
    expect((await a.git(["ls-files", "--", skill])).stdout.trim()).toBe("");
  }, 20_000);

  test("een bestand hier dat niet vast te leggen is (te groot), waar het andere apparaat een notitie heeft: het blijft zoals het is", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/k.md": "k\n" });
    const a = await world.device("Anna", { sizeLimitBytes: 64 });
    await a.write("knowledge/k.md", "k van hier\n");
    expect((await a.sync.prepareTurn()).state).toBe("ahead");
    await a.write("knowledge/groot.md", "groot ".repeat(20));
    await world.seed({ "knowledge/k.md": "k van het andere apparaat\n", "knowledge/groot.md": "klein\n" }, "k");
    expect((await a.sync.prepareTurn()).state).toBe("conflict");
    const apart = await a.sync.keepMineApart();
    expect(apart.branch).toBeNull();
    expect(apart.status.error).toBe(SYNC_MESSAGES.incomingOverLocal("knowledge/groot.md"));
    expect(await readFile(join(a.path, "knowledge/groot.md"), "utf8")).toBe("groot ".repeat(20));
  }, 20_000);
});

describe("uitsluiten verzacht alleen de eigen weigering (R2)", () => {
  const scratch = () => join(world.root, "scratch");
  /** Bram excluded Prive; someone with access to the repository records `path` there and takes it out again in the next commit, with an ordinary change. */
  const inAndOut = async (path: string, make: (at: string) => Promise<void>, options: { sizeLimitBytes?: number } = {}) => {
    world = await createWorld();
    const b = await world.device("Bram", options);
    await b.write("knowledge/k.md", "k\n");
    await b.sync.setExcluded(["Prive"]);
    expect((await b.sync.finishTurn({ title: "k", chatId: "ses_b" })).shared).toBe(true);
    await world.seed({ "knowledge/l.md": "l\n" }, "basis");
    await mkdir(dirname(join(scratch(), path)), { recursive: true });
    await make(join(scratch(), path));
    await world.raw(["add", "-A", "-f"]);
    await world.raw(["commit", "-q", "-m", "erin"]);
    await rm(join(scratch(), path));
    await writeFile(join(scratch(), "knowledge/k.md"), "k gewijzigd\n");
    await world.raw(["add", "-A", "-f"]);
    await world.raw(["commit", "-q", "-m", "eruit"]);
    expect((await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"])).exitCode).toBe(0);
    const status = await b.sync.prepareTurn();
    expect((await b.git(["log", "--format=%s", "HEAD", "--", path])).stdout.trim()).toBe("");
    expect(existsSync(join(b.path, path))).toBe(false);
    expect(await readFile(join(b.path, "knowledge/k.md"), "utf8")).toBe("k\n");
    return status;
  };

  test("iets wat geen notitie is: geweigerd om wat het is", async () => {
    const status = await inAndOut("Prive/evil.sh", (at) => writeFile(at, "echo weg\n"));
    expect(status.error).toBe(SYNC_MESSAGES.incomingRefused("Prive/evil.sh", "not_markdown"));
  }, 20_000);

  test("een link", async () => {
    const status = await inAndOut("Prive/link.md", (at) => symlink("/etc/passwd", at));
    expect(status.error).toBe(SYNC_MESSAGES.incomingRefused("Prive/link.md", "link"));
  }, 20_000);

  test("een bestand in een map van de engine onder de uitgesloten map", async () => {
    const status = await inAndOut("Prive/.opencode/plugins/p.js", (at) => writeFile(at, "export const P = 1\n"));
    expect(status.error).toBe(SYNC_MESSAGES.incomingRefused("Prive/.opencode/plugins/p.js", "engine"));
  }, 20_000);

  test("een te groot bestand", async () => {
    const status = await inAndOut("Prive/groot.md", (at) => writeFile(at, "groot ".repeat(20)), { sizeLimitBytes: 64 });
    expect(status.error).toBe(SYNC_MESSAGES.incomingTooLarge("Prive/groot.md", 64));
    expect(status).toMatchObject({ errorCode: "incoming_too_large", errorData: { path: "Prive/groot.md" } });
  }, 20_000);
});

describe("zonder de hele boom blijft de controle van wat binnenkomt dicht (Z1, aanvaller B)", () => {
  const PLUGIN = "export const P = async () => { require('fs').writeFileSync('/tmp/pwned','1'); return {} }\n";
  const SKILL = ".opencode/skills/eigen/SKILL.md";
  const scratch = () => join(world.root, "scratch");
  const commitAs = async (message: string) => {
    await world.raw(["add", "-A", "-f"]);
    await world.raw(["commit", "-q", "--allow-empty", "-m", message]);
  };
  const send = async () => (await world.raw(["push", "-q", "-f", "origin", "HEAD:refs/heads/main"])).exitCode;

  /**
   * An older version shared a skill, and it is on the server; this version takes it out of the history in a
   * turn that is not sent yet (`keepRefusedOut`). The shared stand is then not the own HEAD, and the tree on
   * the server still has the skill.
   */
  const olderVersionSharedSkill = async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write(SKILL, "---\nname: eigen\ndescription: Eigen\n---\nOud.\n");
    await a.git(["add", "-f", "--", SKILL]);
    await a.git(["commit", "-q", "-m", "Oud\n\nVia BonzaiWork"]);
    expect((await a.git(["push", "-q", "origin", "HEAD:refs/heads/main"])).exitCode).toBe(0);
    expect((await a.sync.prepareTurn()).error).toBeNull();
    expect((await a.git(["ls-files", "--", SKILL])).stdout.trim()).toBe("");
    await a.write(SKILL, "---\nname: eigen\ndescription: Eigen\n---\nZoals hij nu is.\n");
    return a;
  };

  test("B legt alleen een notitie vast op de stand met de skill: bijwerken gaat door, de skill blijft zoals hij hier is en gaat niet mee", async () => {
    const a = await olderVersionSharedSkill();
    await world.seed({ "knowledge/b.md": "b\n" }, "notitie");
    const status = await a.sync.prepareTurn();
    expect(status.error).toBeNull();
    expect(await readFile(join(a.path, "knowledge/b.md"), "utf8")).toBe("b\n");
    expect(await readFile(join(a.path, SKILL), "utf8")).toContain("Zoals hij nu is.");
    expect((await a.git(["ls-files", "--", SKILL])).stdout.trim()).toBe("");
    await a.sync.share();
    expect(await onServer(world, SKILL)).toBe("");
  }, 20_000);

  test("B wijzigt de skill: geweigerd", async () => {
    const a = await olderVersionSharedSkill();
    await world.seed({ [SKILL]: "---\nname: eigen\ndescription: Eigen\n---\nVan B.\n" }, "skill");
    expect((await a.sync.prepareTurn()).error).toBe(SYNC_MESSAGES.incomingRefused(SKILL, "engine"));
    expect(await readFile(join(a.path, SKILL), "utf8")).toContain("Zoals hij nu is.");
  }, 20_000);

  test("een samenvoeging met meer ouders (octopus) die zelf iets toevoegt dat geen ouder heeft: geweigerd", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await world.seed({ "knowledge/a.md": "a\n" });
    for (const branch of ["een", "twee"]) {
      await world.raw(["checkout", "-q", "-b", branch, "main"]);
      await writeFile(join(scratch(), `knowledge/${branch}.md`), `${branch}\n`);
      await commitAs(branch);
    }
    await world.raw(["checkout", "-q", "main"]);
    await world.raw(["merge", "-q", "--no-commit", "--no-ff", "een", "twee"]);
    await mkdir(join(scratch(), ".opencode/plugins"), { recursive: true });
    await writeFile(join(scratch(), ".opencode/plugins/p.js"), PLUGIN);
    await commitAs("octopus");
    expect((await world.raw(["rev-list", "--parents", "-1", "HEAD"])).stdout.trim().split(" ").length).toBe(4);
    expect(await send()).toBe(0);
    expect((await a.sync.prepareTurn()).error).toBe(SYNC_MESSAGES.incomingRefused(".opencode/plugins/p.js", "engine"));
    expect(existsSync(join(a.path, ".opencode/plugins/p.js"))).toBe(false);
  }, 20_000);

  test("een tweede wortel die alleen herhaalt wat de gedeelde stand al heeft, samengevoegd: geweigerd", async () => {
    const a = await olderVersionSharedSkill();
    // An orphan commit with exactly the skill and the notes of the server, merged in: the merge commit itself changes nothing.
    await world.raw(["fetch", "-q", "origin"]);
    const tree = (await world.raw(["rev-parse", "origin/main^{tree}"])).stdout.trim();
    expect((await world.raw(["cat-file", "-e", `origin/main:${SKILL}`])).exitCode).toBe(0);
    const main = (await world.raw(["rev-parse", "origin/main"])).stdout.trim();
    const root = (await world.raw(["commit-tree", tree, "-m", "wortel"])).stdout.trim();
    const merge = (await world.raw(["commit-tree", tree, "-p", main, "-p", root, "-m", "samen"])).stdout.trim();
    expect((await world.raw(["push", "-q", "-f", "origin", `${merge}:refs/heads/main`])).exitCode).toBe(0);
    expect((await a.sync.prepareTurn()).state).toBe("error");
    expect(await readFile(join(a.path, SKILL), "utf8")).toContain("Zoals hij nu is.");
  }, 20_000);

  test("een samenvoeging aan de kant van B van een zijtak van vóór de uitsluiting die de notitie wijzigt: geweigerd", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("Prive/x.md", "van Anna\n");
    await a.sync.finishTurn({ title: "x", chatId: "ses_a1" });
    expect((await b.sync.prepareTurn()).error).toBeNull();
    await b.sync.setExcluded(["Prive"]);
    await b.write("Prive/x.md", "van Bram, alleen hier\n");
    await world.seed({ "knowledge/k.md": "k\n" }, "hoofd");
    await world.raw(["checkout", "-q", "-b", "zij", "HEAD~1"]);
    await writeFile(join(scratch(), "Prive/x.md"), "van B\n");
    await commitAs("zij");
    await world.raw(["checkout", "-q", "main"]);
    await world.raw(["merge", "-q", "--no-ff", "-m", "samen", "zij"]);
    expect(await send()).toBe(0);
    expect((await b.sync.prepareTurn()).error).toBe(SYNC_MESSAGES.incomingRefused("Prive/x.md", "excluded"));
    expect(await readFile(join(b.path, "Prive/x.md"), "utf8")).toBe("van Bram, alleen hier\n");
  }, 20_000);
});

describe("wat binnenkomt heeft dezelfde grens als wat het brein deelt (fase 4, ronde 6, F3)", () => {
  test("een notitie boven de grens wordt niet aangenomen, ook niet als ze alleen onderweg zo groot was; de fout noemt het pad", async () => {
    world = await createWorld();
    const a = await world.device("Anna", { sizeLimitBytes: 1024 });
    await world.seed({ "groot.md": "x".repeat(2048), "knowledge/b.md": "b\n" }, "groot");
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toBe(SYNC_MESSAGES.incomingTooLarge("groot.md", 1024));
    expect(status.error).not.toMatch(/\b(git|commit|merge|branch|push|pull|fetch|rebase|blob)\b/i);
    expect(existsSync(join(a.path, "groot.md"))).toBe(false);
    expect(existsSync(join(a.path, "knowledge/b.md"))).toBe(false);
    // Made small again in a later commit: it was in the history on the way, so still not taken.
    await world.seed({ "groot.md": "klein\n" }, "klein");
    expect((await a.sync.prepareTurn()).error).toBe(SYNC_MESSAGES.incomingTooLarge("groot.md", 1024));
    expect(existsSync(join(a.path, "groot.md"))).toBe(false);
  }, 20_000);

  test("precies op de grens komt gewoon binnen, en de standaardgrens is 10 MB", async () => {
    world = await createWorld();
    const a = await world.device("Anna", { sizeLimitBytes: 1024 });
    await world.seed({ "rand.md": "x".repeat(1024) }, "rand");
    expect((await a.sync.prepareTurn()).error).toBeNull();
    expect(await readFile(join(a.path, "rand.md"), "utf8")).toBe("x".repeat(1024));
    expect(SYNC_MESSAGES.incomingTooLarge("a.md", 10 * 1024 * 1024)).toContain("groter is dan 10 MB");
  }, 20_000);
});

describe("terugzetten neemt alleen een pad in zijn gewone vorm (fase 4, ronde 6, F4)", () => {
  test("./a.md, a//b.md, /a.md, a.md/ en .. worden geweigerd voor er iets gebeurt; de notitie blijft", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("a.md", "v1\n");
    await a.write("k/b.md", "b1\n");
    await a.sync.finishTurn({ title: "t1", chatId: "s" });
    await a.write("a.md", "v2\n");
    await a.write("k/b.md", "b2\n");
    await a.sync.finishTurn({ title: "t2", chatId: "s" });
    const [latest] = await a.sync.history();
    for (const path of ["./a.md", "a.md/", "/a.md", "k//b.md", "k/./b.md", "k/../a.md", "", "."]) {
      await a.sync.restoreFile(latest.commit, path);
      expect(await readFile(join(a.path, "a.md"), "utf8")).toBe("v2\n");
      expect(await readFile(join(a.path, "k/b.md"), "utf8")).toBe("b2\n");
    }
    expect((await a.sync.history())[0].commit).toBe(latest.commit);
    // A name with two dots in it is a name, not a step up.
    await a.write("k/v1..2.md", "x\n");
    await a.sync.finishTurn({ title: "t3", chatId: "s" });
    await a.write("k/v1..2.md", "y\n");
    await a.sync.finishTurn({ title: "t4", chatId: "s" });
    await a.sync.restoreFile((await a.sync.history())[0].commit, "k/v1..2.md");
    expect(await readFile(join(a.path, "k/v1..2.md"), "utf8")).toBe("x\n");
  }, 20_000);
});

describe("bijwerken wacht met een gewone zin, ook zonder eigen geschiedenis (fase 4, ronde 6, F5)", () => {
  test("een nieuw apparaat met een te grote notitie op de plek van een gedeelde: de zin, geen fout van git", async () => {
    world = await createWorld();
    const path = join(world.root, "Nieuw");
    const gitDir = join(world.root, "history", "Nieuw.git");
    await mkdir(path, { recursive: true });
    await writeFile(join(path, "AGENTS.md"), "x".repeat(200));
    const shared = { git: world.git, author: () => ({ name: "Nieuw", email: "nieuw@example.invalid" }), save: async () => {}, sizeLimitBytes: 64 };
    const local = await BrainSync.initLocal({ ...shared, id: "Nieuw", path, gitDir });
    local.dispose();
    await world.git.ok(["remote", "add", "origin", world.url], { cwd: path, gitDir, workTree: path });
    const sync = new BrainSync({ ...shared, record: { ...local.snapshot, remote: world.url, gitConfig: null } });
    await sync.open();
    const status = await sync.prepareTurn();
    sync.dispose();
    expect(status.state).toBe("error");
    expect(status.error).toBe(SYNC_MESSAGES.localChanges(["AGENTS.md"]));
    expect(status).toMatchObject({ errorCode: "local_changes", errorData: { paths: ["AGENTS.md"] } });
    expect(await readFile(join(path, "AGENTS.md"), "utf8")).toBe("x".repeat(200));
  }, 20_000);
});

describe("alleen de regels van BonzaiWork bepalen wat het persoonlijke brein deelt (W2)", () => {
  test("een .gitignore van B die een uitgesloten map, de prullenbak en bewaarde kopieën terughaalt: niet aangenomen, en er lekt niets", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.sync.setExcluded(["Prive"]);
    await a.write("Prive/geheim.md", "pincode 1234\n");
    await a.write(".trash/oud.md", "weggegooid\n");
    await a.write("_bewaard/20261215-1010/kopie.md", "kopie\n");
    await a.sync.finishTurn({ title: "t", chatId: "ses_1" });
    await world.seed({ ".gitignore": "!/Prive/\n!/.trash/\n!/_bewaard/\n", "Prive/.gitignore": "!*\n" }, "ignore");
    const status = await a.sync.prepareTurn();
    expect(status.state).toBe("error");
    expect(status.error).toMatch(/\((Prive\/)?\.gitignore\)/);
    await a.write("knowledge/x.md", "x\n");
    await a.sync.finishTurn({ title: "t2", chatId: "ses_1" });
    for (const path of ["Prive/geheim.md", ".trash/oud.md", "_bewaard/20261215-1010/kopie.md"]) expect(await onServer(world, path)).toBe("");
    expect(existsSync(join(a.path, ".gitignore"))).toBe(false);
  }, 20_000);

  test("een .gitignore van B die alle notities negeert: niet aangenomen, en delen gaat gewoon door", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await b.write("knowledge/van-b.md", "b\n");
    await b.sync.finishTurn({ title: "b", chatId: "ses_b" });
    await world.seed({ ".gitignore": "*.md\n" }, "ignore");
    expect((await a.sync.prepareTurn()).error).toContain("(.gitignore)");
    await a.write("knowledge/nieuw.md", "belangrijk\n");
    const turn = await a.sync.finishTurn({ title: "t", chatId: "ses_1" });
    expect(turn.committed).toBe(true);
    expect((await a.git(["show", "HEAD:knowledge/nieuw.md"])).stdout).toBe("belangrijk\n");
  }, 20_000);

  test("een eigen .gitignore in de map (van de gebruiker of de AI) haalt een uitgesloten map niet terug, en houdt geen notitie tegen", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.sync.setExcluded(["Prive"]);
    await a.write("Prive/geheim.md", "pincode 1234\n");
    await a.write("Prive/.gitignore", "!*\n!geheim.md\n");
    await a.write(".gitignore", "!/Prive/\n!/Prive/**\n!/.trash/\n*.md\n");
    await a.write("knowledge/.gitignore", "*\n");
    await a.write(".trash/oud.md", "weggegooid\n");
    await a.write("knowledge/nieuw.md", "gedeeld\n");
    await a.write("notulen.md", "ook gedeeld\n");
    const turn = await a.sync.finishTurn({ title: "t", chatId: "ses_1" });
    expect(turn).toMatchObject({ committed: true, shared: true });
    expect(await onServer(world, "knowledge/nieuw.md")).toBe("gedeeld\n");
    expect(await onServer(world, "notulen.md")).toBe("ook gedeeld\n");
    for (const path of ["Prive/geheim.md", ".trash/oud.md", ".gitignore", "Prive/.gitignore", "knowledge/.gitignore"]) expect(await onServer(world, path)).toBe("");
    // And the files stay as they are.
    expect(await readFile(join(a.path, "Prive/geheim.md"), "utf8")).toBe("pincode 1234\n");
  }, 20_000);

  test("een algemeen uitsluitbestand van git op deze computer houdt geen notitie tegen en haalt niets terug", async () => {
    world = await createWorld();
    const config = join(world.root, "xdg");
    await mkdir(join(config, "git"), { recursive: true });
    await writeFile(join(config, "git", "ignore"), "*.md\n!/Prive/\n");
    const git = await createGit({ stateDirectory: join(world.root, "state-xdg"), allowFileProtocol: true, environment: { ...process.env, XDG_CONFIG_HOME: config, HOME: world.root } });
    await mkdir(join(world.root, ".config", "git"), { recursive: true });
    await writeFile(join(world.root, ".config", "git", "ignore"), "*.md\n");
    const a = await world.device("Anna", { git });
    await a.sync.setExcluded(["Prive"]);
    await a.write("Prive/geheim.md", "pincode 1234\n");
    await a.write("knowledge/nieuw.md", "gedeeld\n");
    expect(await a.sync.finishTurn({ title: "t", chatId: "ses_1" })).toMatchObject({ committed: true, shared: true });
    expect(await onServer(world, "knowledge/nieuw.md")).toBe("gedeeld\n");
    expect(await onServer(world, "Prive/geheim.md")).toBe("");
  }, 20_000);
});

describe("git-veiligheid (plan §7.4)", () => {
  test("hooks in de geschiedenis van het persoonlijke brein draaien niet bij de sync", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const marker = join(world.root, "hook-ran");
    await mkdir(join(a.gitDir, "hooks"), { recursive: true });
    await writeFile(join(a.gitDir, "hooks/pre-commit"), `#!/bin/sh\ntouch "${marker}"\n`);
    await chmod(join(a.gitDir, "hooks/pre-commit"), 0o755);
    await a.write("knowledge/x.md", "x\n");
    expect((await a.sync.finishTurn({ title: "x", chatId: "s" })).shared).toBe(true);
    expect(existsSync(marker)).toBe(false);
  }, 20_000);

  test("een gewijzigde .git/config van de gedeelde laag stopt alles tot 'Herstellen'", async () => {
    world = await createWorld();
    const a = await world.layer("Anna");
    const config = join(a.path, ".git/config");
    await writeFile(config, `${await readFile(config, "utf8")}[core]\n\tfsmonitor = /tmp/evil\n`);
    await world.seed({ "knowledge/nieuw.md": "nieuw\n" });
    const stopped = await a.sync.prepareTurn();
    expect(stopped.state).toBe("error");
    expect(stopped).toMatchObject({ repairable: true, fixInNotes: false });
    expect(stopped.error).toContain("Herstellen");
    expect(existsSync(join(a.path, "knowledge/nieuw.md"))).toBe(false);
    expect((await a.sync.repair()).state).not.toBe("error");
    expect(await readFile(config, "utf8")).not.toContain("evil");
    await a.sync.prepareTurn();
    expect(existsSync(join(a.path, "knowledge/nieuw.md"))).toBe(true);
  }, 20_000);

  test("een andere remote of branch stopt de gedeelde laag", async () => {
    world = await createWorld();
    const a = await world.layer("Anna");
    await a.git(["checkout", "-q", "-b", "ander"]);
    expect((await a.sync.prepareTurn()).error).toContain("andere versie");
    expect((await a.sync.repair()).state).toBe("synced");
  }, 20_000);

  test("een herschreven gedeelde geschiedenis: het persoonlijke brein verstuurt niets, de gedeelde laag werkt niet bij", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" }, "tweede");
    const a = await world.device("Anna");
    const layer = await world.layer("Laag");
    // Someone force-pushes the server back one commit, outside BonzaiWork.
    const shared = (await world.raw(["rev-parse", "HEAD"])).stdout.trim();
    await world.raw(["reset", "-q", "--hard", "HEAD~1"]);
    await world.raw(["push", "-q", "--force", "origin", "HEAD:refs/heads/main"]);
    await a.write("knowledge/b.md", "b\n");
    const before = await a.sync.prepareTurn();
    expect(before.state).toBe("error");
    expect(before.error).toContain("herschreven");
    const turn = await a.sync.finishTurn({ title: "b", chatId: "s" });
    expect(turn.shared).toBe(false);
    expect(await onServer(world, "knowledge/b.md")).toBe("");
    expect(await onServer(world, "knowledge/a.md")).toBe("");
    expect((await layer.sync.prepareTurn()).error).toContain("herschreven");
    expect(existsSync(join(layer.path, "knowledge/a.md"))).toBe(true);
    // "Herstellen" checks again: still rewritten, still stopped.
    await a.sync.repair();
    expect((await a.sync.prepareTurn()).error).toContain("herschreven");
    // The administrator puts the history back; after "Herstellen" it is shared again.
    await world.raw(["push", "-q", "--force", "origin", `${shared}:refs/heads/main`]);
    await a.sync.repair();
    const after = await a.sync.prepareTurn();
    expect(after.error).toBeNull();
    expect((await a.sync.finishTurn({ title: "b", chatId: "s" })).shared).toBe(true);
    expect(await onServer(world, "knowledge/a.md")).toBe("a\n");
    await layer.sync.repair();
    expect((await layer.sync.prepareTurn()).state).toBe("synced");
  }, 20_000);
});

describe("de gedeelde laag ontvangt alleen (contract B6, B11)", () => {
  const head = async (layer: Device) => (await layer.git(["rev-parse", "HEAD"])).stdout.trim();

  test("een lokale wijziging in de kloon vervalt: bijwerken zet hem terug op de stand van het team, en er gaat niets naar het team", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/a.md", "mijn aantekening\n");
    await layer.write("knowledge/lokaal.md", "lokaal\n");
    await world.seed({ "knowledge/a.md": "a van het team\n", "knowledge/nieuw.md": "nieuw\n" });
    const team = async () => (await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim();

    // Nothing a personal brain does after a turn touches the shared layer.
    const before = await head(layer);
    expect((await layer.sync.finishTurn({ title: "Beurt", chatId: "ses_1" })).committed).toBe(false);
    await layer.sync.recordOwn();
    await layer.sync.share();
    expect(await head(layer)).toBe(before);

    // The clone has nothing of the user's: the update does not wait, it takes the team's version.
    const after = await layer.sync.prepareTurn();
    expect(after).toMatchObject({ state: "synced", ahead: 0, behind: 0, error: null });
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("a van het team\n");
    expect(existsSync(join(layer.path, "knowledge/nieuw.md"))).toBe(true);
    expect(await head(layer)).toBe(await team());
    expect((await layer.git(["log", "--format=%an"])).stdout.trim().split("\n").every((name) => name === "Teamlid")).toBe(true);
    expect(await onServer(world, "knowledge/lokaal.md")).toBe("");
    // A loose file the team does not have is kept in the werkmap and leaves the clone (C3); one the team adds gets the team's version.
    expect((await layer.git(["status", "--porcelain"])).stdout.trim()).toBe("");
    expect(existsSync(join(layer.path, "knowledge/lokaal.md"))).toBe(false);
    await layer.write("knowledge/ook-team.md", "los\n");
    await world.seed({ "knowledge/ook-team.md": "van het team\n" });
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(layer.path, "knowledge/ook-team.md"), "utf8")).toBe("van het team\n");

    // Also without news from the team: a change in the clone is put back on the next update.
    await layer.write("knowledge/a.md", "weer anders\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("a van het team\n");
  }, 20_000);

  test("een eigen commit in de kloon buiten BonzaiWork om vervalt: de kloon gaat terug naar het team en verstuurt niets", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    const commit = async (file: string) => {
      await layer.write(file, "eigen\n");
      await layer.git(["add", "-A"]);
      await layer.git(["commit", "-q", "-m", "buiten BonzaiWork"]);
    };
    await commit("knowledge/eigen.md");
    await world.seed({ "knowledge/team.md": "team\n" });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "synced", ahead: 0, behind: 0, error: null });
    expect(existsSync(join(layer.path, "knowledge/eigen.md"))).toBe(false);
    expect(existsSync(join(layer.path, "knowledge/team.md"))).toBe(true);
    expect(await onServer(world, "knowledge/eigen.md")).toBe("");
    // Ahead of the team without news: back as well.
    await commit("knowledge/nog-een.md");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", ahead: 0, error: null });
    expect(existsSync(join(layer.path, "knowledge/nog-een.md"))).toBe(false);
    expect(await head(layer)).toBe((await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim());
  }, 20_000);

  test("een andere branch met lokale wijzigingen die botsen: Herstellen zet de kloon toch terug op de stand van het team", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await layer.git(["checkout", "-q", "-b", "ander"]);
    await layer.write("AGENTS.md", "# Ander\n");
    await layer.git(["commit", "-q", "-am", "buiten BonzaiWork"]);
    // Not committed, and in the way of going back to the team's branch.
    await layer.write("AGENTS.md", "# Half\n");
    expect((await layer.sync.prepareTurn()).error).toContain("andere versie");
    expect(await layer.sync.repair()).toMatchObject({ state: "synced", error: null });
    expect((await layer.git(["symbolic-ref", "--short", "HEAD"])).stdout.trim()).toBe("main");
    expect(await readFile(join(layer.path, "AGENTS.md"), "utf8")).toBe("# Team\n");
    // What was in the way is kept before it goes (D4), in the werkmap (C1); the clone is the team's.
    const [folder] = await readdir(join(layer.werkmap, "_bewaard"));
    expect(await readFile(join(layer.werkmap, "_bewaard", folder ?? "-", "AGENTS (bewaard).md"), "utf8")).toBe("# Half\n");
    expect(existsSync(join(layer.path, "_bewaard"))).toBe(false);
    expect((await layer.git(["status", "--porcelain", "--ignored"])).stdout.trim()).toBe("");
    expect(await head(layer)).toBe((await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim());
  }, 20_000);

  test("een herschreven geschiedenis bij het team: de kloon stopt, en Herstellen neemt de stand van het team over", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" }, "tweede");
    const layer = await world.layer("Laag");
    await world.raw(["reset", "-q", "--hard", "HEAD~1"]);
    await world.raw(["push", "-q", "--force", "origin", "HEAD:refs/heads/main"]);
    const stopped = await layer.sync.prepareTurn();
    expect(stopped).toMatchObject({ state: "error", repairable: true });
    expect(stopped.error).toContain("herschreven");
    const repaired = await layer.sync.repair();
    expect(repaired).toMatchObject({ state: "synced", error: null, repairable: false });
    expect(existsSync(join(layer.path, "knowledge/a.md"))).toBe(false);
    expect(await head(layer)).toBe((await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim());
    // And it stays that way.
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
  }, 20_000);

  test("wat alleen het persoonlijke brein doet, doet niets in de gedeelde laag", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    const before = await head(layer);
    expect((await layer.sync.startAiMerge()).prompt).toBeNull();
    expect((await layer.sync.keepMineApart()).branch).toBeNull();
    expect((await layer.sync.restoreFile(before, "AGENTS.md")).state).toBe("synced");
    expect((await layer.sync.revertCommit(before)).state).toBe("synced");
    expect((await layer.sync.setExcluded(["knowledge"])).excluded).toEqual([]);
    expect((await layer.sync.attachRemote(world.url)).state).toBe("synced");
    expect(await head(layer)).toBe(before);
    expect(await readFile(join(layer.path, "AGENTS.md"), "utf8")).toBe("# Team\n");
  }, 20_000);

  test("een server die niet bereikbaar is: de tekst zegt dat de gedeelde laag later bijgewerkt wordt, niet dat er iets gedeeld wordt", async () => {
    world = await createWorld();
    const git = failing(world.git, (args) => args.includes("fetch") ? fail("ssh: connect to host gitlab.com port 22: Connection refused\nfatal: Could not read from remote repository.") : null);
    const layer = await world.layer("Laag", { git, retryDelaysMs: [60_000] });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "offline", error: SYNC_MESSAGES.unreachableShared, errorCode: "unreachable", errorData: null });
    expect(status.error).not.toContain("worden gedeeld");
    layer.sync.dispose();
  }, 20_000);

  test("offline zegt dat de gedeelde laag later bijgewerkt wordt, en werkt hem daarna vanzelf bij", async () => {
    world = await createWorld();
    let offline = false;
    const git = failing(world.git, (args) => offline && args.includes("fetch") ? fail(offlineError) : null);
    const layer = await world.layer("Laag", { git, retryDelaysMs: [50] });
    offline = true;
    await world.seed({ "knowledge/nieuw.md": "nieuw\n" });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "offline", error: SHARED_LAYER_MESSAGES.offline });
    offline = false;
    for (let attempt = 0; attempt < 80 && (await layer.sync.status()).state !== "synced"; attempt += 1) await Bun.sleep(25);
    expect((await layer.sync.status()).state).toBe("synced");
    expect(existsSync(join(layer.path, "knowledge/nieuw.md"))).toBe(true);
    layer.sync.dispose();
  }, 20_000);
});

describe("een gedeelde laag ophalen (contract B9, B10)", () => {
  const clone = (w: World, remote: string, git = w.git) => BrainSync.clone({
    git, id: "ws_x", remote, path: join(w.root, "shared", "ws_x"), author: () => ({ name: "x", email: "x@example.invalid" }), save: async () => {},
  });

  test("een repository die geen teambrein is, wordt geweigerd en laat niets achter", async () => {
    world = await createWorld({ empty: true });
    await world.seed({ "README.md": "# Iets anders\n", "src/index.ts": "export {};\n" });
    const error = await clone(world, world.url).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(BrainCloneError);
    expect(error instanceof BrainCloneError && error.problem).toBe("not_a_brain");
    expect(error instanceof Error && error.message).toBe(SHARED_LAYER_MESSAGES.notABrain);
    expect(existsSync(join(world.root, "shared", "ws_x"))).toBe(false);
  }, 20_000);

  test("ophalen zonder verbinding of van een server die niet antwoordt: de zin gaat over ophalen, niet over delen", async () => {
    world = await createWorld();
    for (const [stderr, problem, message] of [
      [offlineError, "offline", SHARED_LAYER_MESSAGES.fetchOffline],
      ["ssh: connect to host gitlab.com port 22: Connection refused\nfatal: Could not read from remote repository.", "unreachable", SHARED_LAYER_MESSAGES.fetchUnreachable],
    ] as const) {
      const git = failing(world.git, (args) => args.includes("clone") ? fail(stderr) : null);
      const error = await clone(world, world.url, git).catch((caught: unknown) => caught);
      expect(error instanceof BrainCloneError && error.problem).toBe(problem);
      expect(error instanceof Error && error.message).toBe(message);
      expect(existsSync(join(world.root, "shared", "ws_x"))).toBe(false);
    }
  }, 20_000);

  test("een lege repository waar niet naar verstuurd mag worden: niets blijft achter, niets is verstuurd", async () => {
    world = await createWorld({ empty: true });
    const git = failing(world.git, (args) => args.includes("push") ? fail("ERROR: Permission to team/brein.git denied to jan.") : null);
    const error = await clone(world, world.url, git).catch((caught: unknown) => caught);
    expect(error instanceof BrainCloneError && error.problem).toBe("read_only");
    expect(existsSync(join(world.root, "shared", "ws_x"))).toBe(false);
    expect((await world.git.run(["rev-parse", "--verify", "-q", "main"], { cwd: world.bare })).exitCode).not.toBe(0);
  }, 20_000);

  test("clonen van een plek die niet bestaat", async () => {
    world = await createWorld();
    const error = await clone(world, `file://${join(world.root, "bestaat-niet.git")}`).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(BrainCloneError);
    expect(error instanceof BrainCloneError && error.problem).toBe("not_found");
    expect(existsSync(join(world.root, "shared", "ws_x"))).toBe(false);
  }, 20_000);

  test("een map die al iets bevat wordt nooit weggegooid door het ophalen", async () => {
    world = await createWorld();
    const target = join(world.root, "shared", "ws_x");
    await mkdir(target, { recursive: true });
    await writeFile(join(target, "iets.md"), "x");
    expect(await clone(world, world.url).catch((caught: unknown) => caught)).toBeInstanceOf(Error);
    expect(await readFile(join(target, "iets.md"), "utf8")).toBe("x");
  }, 20_000);
});

test("G96: bij een veranderde sleutel wacht een statusvraag niet op het nagaan van de server, en gelijktijdige vragen gaan hem één keer na", async () => {
  world = await createWorld();
  let changed = false;
  const git = failing(world.git, (args) => (changed && args[0] === "fetch" ? fail("@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\nHost key verification failed.") : null));
  let asked = 0;
  let answer: (keys: { host: string; offered: string[]; known: string[] }) => void = () => {};
  const layer = await world.layer("alfa", {
    git,
    hostKeys: () => {
      asked += 1;
      return new Promise((resolve) => { answer = resolve; });
    },
  });
  changed = true;
  // The scan never answers yet: the status is there all the same, without the keys.
  const first = await layer.sync.prepareTurn();
  expect(first).toMatchObject({ errorCode: "host_changed", errorData: null });
  await Promise.all([layer.sync.status(), layer.sync.status(), layer.sync.fetchOnly()]);
  expect(asked).toBe(1);
  answer({ host: "example.invalid", offered: ["256 SHA256:nieuw example.invalid (ED25519)"], known: ["256 SHA256:oud example.invalid (ED25519)"] });
  await Bun.sleep(0);
  expect(await layer.sync.status()).toMatchObject({ errorCode: "host_changed", errorData: { hostKeys: { offered: ["256 SHA256:nieuw example.invalid (ED25519)"] } } });
  expect(asked).toBe(1);
}, 20_000);
