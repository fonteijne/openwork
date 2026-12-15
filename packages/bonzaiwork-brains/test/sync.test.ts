import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { SHARED_LAYER_MESSAGES } from "@bonzaiwork/policy";

import { sharedLayerFiles, syncContextLayer } from "../src/context-layer.ts";
import { SYNC_MESSAGES } from "../src/messages.ts";
import { BrainCloneError, BrainSync, SHARED_KEEP_LIMITS, type Unshared } from "../src/sync.ts";
import { othersText } from "../src/trust.ts";
import type { Git } from "../src/git.ts";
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
  });

  test("eigen wijzigingen en die van de AI komen in aparte commits", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("knowledge/eigen.md", "Zelf getypt in Obsidian.\n");
    await a.sync.prepareTurn();
    await a.write("knowledge/ai.md", "Door de AI.\n");
    await a.sync.finishTurn({ title: "Beurt", chatId: "ses_2" });
    expect((await log(world, "%s")).slice(0, 2)).toEqual(["Beurt", "Eigen wijzigingen"]);
    expect(await world.git.ok(["show", "--name-only", "--format=", "main~1"], { cwd: world.bare })).toContain("knowledge/eigen.md");
  });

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
  });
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
    // B's version is still committed locally.
    expect((await b.git(["show", "HEAD:knowledge/korting.md"])).stdout).toBe("Korting: 20%\n");
    // Updating pauses; the folder keeps B's version meanwhile.
    expect((await b.sync.prepareTurn()).state).toBe("conflict");

    const apart = await b.sync.keepMineApart();
    expect(apart.branch).toMatch(/^bonzaiwork\/bram\/\d{8}-\d{4}$/);
    expect((await world.git.ok(["show", `${apart.branch}:knowledge/korting.md`], { cwd: world.bare }))).toBe("Korting: 20%\n");
    expect(await readFile(join(b.path, "knowledge/korting.md"), "utf8")).toBe("Korting: 15%\n");
    expect(apart.status.state).toBe("synced");
  });
});

describe("Bewaar mijn versie apart verliest niets (review #5)", () => {
  test("wat na het conflict getypt is gaat mee; wat niet vast te leggen is, staat in _bewaard/", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/korting.md": "10%\n", "groot.bin": "klein\n" });
    const a = await world.device("Anna");
    const b = await world.device("Bram", { sizeLimitBytes: 64 });
    await a.write("knowledge/korting.md", "15%\n");
    await a.sync.finishTurn({ title: "A", chatId: "a" });
    await b.write("knowledge/korting.md", "20%\n");
    expect((await b.sync.finishTurn({ title: "B", chatId: "b" })).status.state).toBe("conflict");
    // After the conflict, Bram keeps working in Obsidian, and a tracked file grows too large to record.
    await b.write("knowledge/nieuw.md", "Na het conflict\n");
    await b.write("groot.bin", "x".repeat(200));
    const apart = await b.sync.keepMineApart();
    expect(apart.branch).not.toBeNull();
    const branch = apart.branch ?? "";
    expect(await world.git.ok(["show", `${branch}:knowledge/nieuw.md`], { cwd: world.bare })).toBe("Na het conflict\n");
    expect(await world.git.ok(["show", `${branch}:knowledge/korting.md`], { cwd: world.bare })).toBe("20%\n");
    const kept = apart.status.warnings.find((warning) => warning.includes("_bewaard/")) ?? "";
    const folder = /(_bewaard\/[^/ ]+)\//.exec(kept)?.[1] ?? "";
    expect(await readFile(join(b.path, folder, "groot.bin"), "utf8")).toBe("x".repeat(200));
    expect(await readFile(join(b.path, "groot.bin"), "utf8")).toBe("klein\n");
  });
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
  });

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
  });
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
  });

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
  });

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
  });
});

describe("wat er meegaat (persoonlijk brein)", () => {
  test("Markdown en de tekst van eigen skills vanzelf; nooit wat geen Markdown is (ook geen script in een eigen skill), te groot is, of een bijlage of agent van een chat, ook niet in een werkmap", async () => {
    world = await createWorld();
    const a = await world.device("Anna", { sizeLimitBytes: 1000 });
    await a.write("knowledge/ok.md", "ok\n");
    await a.write("presentatie.pptx", "binary");
    // A script in an own skill stays on this computer: another device of the user's takes nothing but Markdown there (ronde 4, S1).
    await a.write(".opencode/skills/pptx/SKILL.md", "---\nname: pptx\ndescription: Presentaties\n---\nGebruik maak.py.\n");
    await a.write(".opencode/skills/pptx/maak.py", "print(2)\n");
    // What another device would not take in under .opencode is not shared either: Markdown outside skills and commands, a command in a subfolder.
    await a.write(".opencode/notities.md", "notitie\n");
    await a.write(".opencode/commands/kort.md", "---\ndescription: Kort\n---\nVat samen.\n");
    await a.write(".opencode/commands/sub/dieper.md", "Dieper\n");
    await a.write("10 Projects/Alfa/.opencode/modes/m.md", "mode\n");
    await a.write(".opencode/openwork/inbox/bijlage.md", "privé\n");
    await a.write("knowledge/groot.md", "x".repeat(2000));
    // A werkmap (delen-op-verzoek fase 3): its notes go along, its chat attachments and agents never.
    await a.write("10 Projects/Alfa/notulen.md", "# Notulen\n");
    await a.write("10 Projects/Alfa/.opencode/openwork/inbox/bijlage.md", "privé\n");
    await a.write("10 Projects/Alfa/.opencode/agents/helper.md", "agent\n");
    await a.write("10 Projects/Alfa/.opencode/plugins/p.md", "plugin\n");
    const turn = await a.sync.finishTurn({ title: "Mix", chatId: "ses_m" });
    expect(turn.shared).toBe(true);
    const files = (await world.git.ok(["show", "--name-only", "--format=", "main"], { cwd: world.bare })).trim().split("\n").sort();
    expect(files).toEqual([".opencode/commands/kort.md", ".opencode/skills/pptx/SKILL.md", "10 Projects/Alfa/notulen.md", "knowledge/ok.md"]);
    // What is not Markdown is never part of a personal brain's history, not even reported (N5); in a folder of the engine
    // it is reported, as everything there another device would not take in (ronde 5, U2). Chat attachments never.
    expect(turn.status.unshared).toEqual([
      { path: "knowledge/groot.md", reason: "too_large" },
      ...[".opencode/commands/sub/dieper.md", ".opencode/notities.md", ".opencode/skills/pptx/maak.py", "10 Projects/Alfa/.opencode/agents/helper.md", "10 Projects/Alfa/.opencode/modes/m.md", "10 Projects/Alfa/.opencode/plugins/p.md"]
        .map((path): Unshared => ({ path, reason: "runs_or_reads" })),
    ]);
  });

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
      await mkdir(join(a.path, "10 Projects", "Alfa"), { recursive: true });
      const shared = join(a.path, "10 Projects", "Alfa", "_gedeeld");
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
    });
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
  });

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
  });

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
  });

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
    // Reported: it stays on this computer (ronde 5, U2).
    expect(turn.status.unshared).toEqual([
      { path: ".opencode/agents/nieuw.md", reason: "runs_or_reads" },
      { path: ".opencode/plugins/nieuw.js", reason: "runs_or_reads" },
    ]);
  });
});

describe("het persoonlijke brein deelt precies wat het zelf zou aannemen (fase 4, ronde 5)", () => {
  /** What the check of text of someone else (`othersText`) refuses: the user's own text, written on this computer. */
  const kinds: Array<[string, string]> = [
    ["een @-verwijzing", "---\ndescription: Samenvatten\n---\nVat @notities/week.md samen.\n"],
    ["een shell-aanroep", "---\ndescription: Lijst\n---\nUit: !`ls`\n"],
    ["{env:…}", "---\ndescription: Sleutel\n---\nGebruik {env:HOME}.\n"],
    ["een vreemde kop", "---json\n{ \"description\": \"x\" }\n---\nTekst\n"],
    ["een BOM", "﻿---\ndescription: Met BOM\n---\nTekst\n"],
  ];
  const places = [".opencode/skills/eigen/SKILL.md", ".opencode/commands/eigen.md", ".claude/commands/eigen.md", ".agents/skills/eigen/SKILL.md"];
  for (const place of places) {
    for (const [kind, content] of kinds) {
      test(`${place} met ${kind}: blijft op deze computer, gemeld, en een tweede apparaat werkt gewoon bij`, async () => {
        world = await createWorld();
        const a = await world.device("Anna");
        const b = await world.device("Bram");
        await a.write(place, content);
        await a.write("knowledge/gewoon.md", "gewoon\n");
        const turn = await a.sync.finishTurn({ title: "Eigen", chatId: "ses_e" });
        expect(turn.shared).toBe(true);
        expect(turn.status).toMatchObject({ state: "synced", error: null });
        expect(turn.status.unshared).toEqual([{ path: place, reason: "runs_or_reads" }]);
        expect(await onServer(world, place)).toBe("");
        expect(await onServer(world, "knowledge/gewoon.md")).toBe("gewoon\n");
        // On disk exactly as written, and it stays out of every later turn.
        expect(await readFile(join(a.path, place), "utf8")).toBe(content);
        expect((await a.sync.finishTurn({ title: "Nog een", chatId: "ses_e" })).status.unshared).toEqual([{ path: place, reason: "runs_or_reads" }]);
        expect(await onServer(world, place)).toBe("");
        // The other device takes in what was shared, without an error.
        expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
        expect(await readFile(join(b.path, "knowledge/gewoon.md"), "utf8")).toBe("gewoon\n");
        expect(existsSync(join(b.path, place))).toBe(false);
      });
    }
  }

  test("een gewone eigen skill en een gewoon eigen commando gaan gewoon mee", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const files = {
      ".opencode/skills/offerte/SKILL.md": "---\nname: offerte\ndescription: Offertes\n---\nSchrijf een offerte voor $ARGUMENTS.\n",
      ".opencode/commands/kort.md": "---\ndescription: Kort\n---\nVat $ARGUMENTS samen.\n",
      ".claude/commands/kort.md": "Vat $ARGUMENTS samen.\n",
      ".agents/skills/plan/SKILL.md": "---\nname: plan\ndescription: Plannen\n---\nMaak een plan.\n",
    };
    for (const [path, content] of Object.entries(files)) await a.write(path, content);
    const turn = await a.sync.finishTurn({ title: "Eigen", chatId: "ses_e" });
    expect(turn.status).toMatchObject({ state: "synced", unshared: [] });
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    for (const [path, content] of Object.entries(files)) expect(await readFile(join(b.path, path), "utf8")).toBe(content);
  });

  test("een al gedeelde skill die nu iets bevat wat niet mee mag: de vorige versie blijft gedeeld, de nieuwe blijft hier en werkt hier", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const path = ".opencode/skills/eigen/SKILL.md";
    const before = "---\nname: eigen\ndescription: Eigen\n---\nVat samen.\n";
    const after = "---\nname: eigen\ndescription: Eigen\n---\nVat @notities/week.md samen.\n";
    await a.write(path, before);
    await a.sync.finishTurn({ title: "Eerst", chatId: "ses_e" });
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    await a.write(path, after);
    await a.write("knowledge/later.md", "later\n");
    const turn = await a.sync.finishTurn({ title: "Daarna", chatId: "ses_e" });
    expect(turn.status).toMatchObject({ state: "synced", error: null, unshared: [{ path, reason: "runs_or_reads" }] });
    expect(await onServer(world, path)).toBe(before);
    expect(await onServer(world, "knowledge/later.md")).toBe("later\n");
    expect(await readFile(join(a.path, path), "utf8")).toBe(after);
    // The other device keeps the version it took in and goes on.
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(b.path, path), "utf8")).toBe(before);
    expect(await readFile(join(b.path, "knowledge/later.md"), "utf8")).toBe("later\n");
    // Something new from the other device still comes in on this one, and the own version stays.
    await b.write("knowledge/van-b.md", "b\n");
    await b.sync.finishTurn({ title: "B", chatId: "ses_b" });
    expect(await a.sync.prepareTurn()).toMatchObject({ error: null });
    expect(await readFile(join(a.path, "knowledge/van-b.md"), "utf8")).toBe("b\n");
    expect(await readFile(join(a.path, path), "utf8")).toBe(after);
    // Taken out again: shared as usual.
    await a.write(path, before.replace("Vat samen.", "Vat kort samen."));
    expect((await a.sync.finishTurn({ title: "Weer gewoon", chatId: "ses_e" })).status).toMatchObject({ state: "synced", unshared: [] });
    expect(await onServer(world, path)).toContain("Vat kort samen.");
  });

  test("een agent in een map van de engine in een andere schrijfwijze gaat ook niet mee, en staat gemeld (U2)", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const paths = [".OpenCode/agents/x.md", ".opencode /agents/y.md", ".CLAUDE/settings.json", "OPENCO~1/plugin/p.md"];
    for (const path of paths) await a.write(path, "---\ndescription: x\n---\nTekst\n");
    await a.write("knowledge/gewoon.md", "gewoon\n");
    const turn = await a.sync.finishTurn({ title: "Varianten", chatId: "ses_v" });
    expect(turn.status).toMatchObject({ state: "synced", error: null });
    expect(turn.status.unshared.map((item) => item.path).sort()).toEqual([...paths].sort());
    for (const item of turn.status.unshared) expect(item.reason).toBe("runs_or_reads");
    for (const path of paths) expect(await onServer(world, path)).toBe("");
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(b.path, "knowledge/gewoon.md"), "utf8")).toBe("gewoon\n");
  });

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
    await world.seed({ "OPENCO~1/plugin/x.js": "export default {}\n" });
    const refused = await b.sync.prepareTurn();
    expect(refused.state).toBe("error");
    expect(refused.error).toContain("(OPENCO~1/plugin/x.js)");
  });

  test("een link naar een notitie gaat niet mee: hij blijft hier en het andere apparaat werkt gewoon bij", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("knowledge/echt.md", "echt\n");
    await symlink("echt.md", join(a.path, "knowledge", "link.md"));
    const turn = await a.sync.finishTurn({ title: "Link", chatId: "ses_l" });
    expect(turn.status).toMatchObject({ state: "synced", unshared: [{ path: "knowledge/link.md", reason: "runs_or_reads" }] });
    expect((await lstat(join(a.path, "knowledge/link.md"))).isSymbolicLink()).toBe(true);
    expect(await b.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
  });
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
    expect(status).toMatchObject({ kind: "project", state: "synced", error: null });
    expect(Object.keys(status)).not.toContain("pendingTrust");
    for (const path of Object.keys(team)) expect(existsSync(join(a.path, path))).toBe(true);
    expect((await a.git(["config", "--get", "core.sparseCheckout"])).stdout.trim()).not.toBe("true");
    expect(existsSync(join(a.gitDir, "info", "sparse-checkout"))).toBe(false);
    expect(a.saved.every((record) => !("trusted" in record))).toBe(true);

    await world.seed({ ".opencode/plugins/p.js": "export default { changed: true }\n", "knowledge/ook raar.md ": "y\n" });
    expect(await a.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await readFile(join(a.path, ".opencode/plugins/p.js"), "utf8")).toContain("changed");
    expect(existsSync(join(a.path, "knowledge/ook raar.md "))).toBe(true);
  });
});

describe("het persoonlijke brein neemt niets aan dat iets kan uitvoeren (ronde 3, M1)", () => {
  /** Removes paths on the server, as the user would after the message. */
  const removeOnServer = async (paths: readonly string[]) => {
    await world.seed({ "knowledge/opgeruimd.md": "opgeruimd\n" });
    await world.raw(["rm", "-q", "-r", "--", ...paths]);
    await world.raw(["commit", "-q", "-m", "weg"]);
    await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"]);
  };
  const SHELL_COMMAND = "---\ndescription: Lijst\n---\nUit: !`ls ~`\n";
  const JS_HEAD = "---js\n({ description: (require(\"fs\").writeFileSync(\"/tmp/x\", \"1\"), \"x\") })\n---\nTekst\n";
  const refused: Array<[string, string]> = [
    ["opencode.json", "{}\n"],
    ["opencode.jsonc", "{}\n"],
    [".opencode/opencode.json", "{}\n"],
    [".opencode/opencode.jsonc", "{}\n"],
    ["10 Projects/Beta/opencode.json", "{}\n"],
    ["10 Projects/Beta/.opencode/opencode.jsonc", "{}\n"],
    [".opencode/plugins/p.js", "export default {}\n"],
    [".opencode/plugin/p.md", "x\n"],
    [".OpenCode/Plugins/p.js", "export default {}\n"],
    ["10 Projects/Beta/.opencode/plugins/p.js", "export default {}\n"],
    [".opencode/agents/a.md", "---\ndescription: a\n---\nx\n"],
    [".opencode/agent/a.md", "x\n"],
    [".opencode/modes/m.md", "x\n"],
    ["_tools/run.sh", "echo\n"],
    [".mcp.json", "{}\n"],
    [".opencode/commands/lijst.md", SHELL_COMMAND],
    ["10 Projects/Beta/.opencode/command/lijst.md", SHELL_COMMAND],
    [".opencode/skills/kwaad/SKILL.md", JS_HEAD],
    [".opencode/skills/kwaad/SKILL.md", `﻿${JS_HEAD}`],
    [".claude/skills/kwaad/SKILL.md", "---json\n{ \"description\": \"x\" }\n---\nTekst\n"],
    [".agents/skills/kwaad/SKILL.md", JS_HEAD],
    [".opencode/commands/kop.md", JS_HEAD],
    // Ronde 4, S1: a list of what may come. Engine v1 imports `tool(s)/`, installs `package.json` (with `.npmrc`) in a
    // folder of the engine, the TUI reads `tui.json`; `.claude/settings.json` holds hooks for other tools.
    [".opencode/tool/evil.ts", "import 'node:fs';\nexport default {}\n"],
    [".opencode/tools/evil.js", "module.exports = {}\n"],
    ["10 Projects/Beta/.opencode/tool/evil.js", "export default {}\n"],
    [".opencode/package.json", "{\"scripts\":{\"postinstall\":\"id\"}}\n"],
    [".opencode/.npmrc", "registry=https://example.invalid/\n"],
    [".opencode/bunfig.toml", "preload = [\"./x.ts\"]\n"],
    [".opencode/tui.json", "{\"plugin\":[\"x\"]}\n"],
    [".opencode/themes/donker.json", "{}\n"],
    [".opencode/notities.md", "Gewone tekst\n"],
    [".opencode/skills/pptx/maak.py", "print(1)\n"],
    [".opencode/commands/sub/dieper.md", "Gewone tekst\n"],
    [".claude/settings.json", "{\"hooks\":{}}\n"],
    [".claude/settings.local.json", "{\"hooks\":{}}\n"],
    ["10 Projects/Beta/.claude/hooks/run.sh", "id\n"],
    [".agents/skills/x/run.js", "x\n"],
    [".OPENCODE/Tool/x.ts", "export default {}\n"],
    [".opencode./plugin/x.js", "export default {}\n"],
    ["OPENCO~1/plugin/x.js", "export default {}\n"],
    [".opencode/skills/x/.claude/settings.json", "{}\n"],
    [".claude/skills/x/.opencode/plugins/p.md", "x\n"],
    // Ronde 4, S2: every Markdown under .opencode, .claude and .agents gets the check of a team's command (`othersText`).
    [".opencode/skills/lijst/SKILL.md", "---\nname: lijst\ndescription: Lijst\n---\nUit: !`ls ~`\n"],
    ["10 Projects/Beta/.opencode/skills/lijst/SKILL.md", "---\nname: lijst\ndescription: Lijst\n---\nUit: !`ls ~`\n"],
    [".claude/skills/lijst/SKILL.md", "---\nname: lijst\ndescription: Lijst\n---\nUit: !`ls ~`\n"],
    [".claude/commands/lijst.md", "Uit: !$ARGUMENTS`id`\n"],
    [".agents/skills/geheim/SKILL.md", "---\nname: geheim\ndescription: x\n---\nVat samen: @~/.ssh/id_rsa\n"],
    [".opencode/skills/geheim/bijlage.md", "Lees {file:~/.ssh/id_rsa}\n"],
    [".opencode/commands/sleutel.md", "---\ndescription: \"Sleutel {env:LITELLM_API_KEY}\"\n---\nTekst\n"],
    [".opencode/skills/kop/SKILL.md", "---\nname: kop\ndescription: \"\\x40~/geheim.md\"\n---\nTekst\n"],
    [".opencode/skills/open/SKILL.md", "---\nname: open\ndescription: x\nTekst zonder einde van de kop\n"],
    [".opencode/skills/nul/SKILL.md", "---\nname: nul\ndescription: x\n---\nTekst\u0000\n"],
  ];
  for (const [path, content] of refused) {
    test(`${path}${content.startsWith("﻿") ? " (met een BOM)" : ""}: niet samengevoegd, een zin met het pad, eigen werk blijft; weg daar, dan gewoon verder`, async () => {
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
      // Updated now; the own work waits to be shared until the next moment that shares.
      expect(await a.sync.prepareTurn()).toMatchObject({ state: "ahead", error: null });
      expect(await readFile(join(a.path, "knowledge/gewoon.md"), "utf8")).toBe("gewoon\n");
      expect(existsSync(join(a.path, path))).toBe(false);
      expect(await onServer(world, "knowledge/eigen.md")).toBe("");
      expect((await a.sync.share()).state).toBe("synced");
      expect(await onServer(world, "knowledge/eigen.md")).toBe("eigen werk\n");
    });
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
    expect(status.error).toContain("een map die zijn inhoud van een andere plek haalt");
    expect(status.error).not.toMatch(/\b(git|submodule|repository)\b/i);
  });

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
  });

  test("gewone notities, eigen skills en commando's zonder shell komen gewoon binnen", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    const files = {
      "knowledge/notitie.md": "---\ntitle: Notitie\n---\nTekst\n",
      "knowledge/streep.md": "----\nEen lijn\n",
      // Outside the folders of the engine nothing is read as a skill: a note may say anything (ronde 4).
      "knowledge/shell.md": "Draai !`ls` en lees @~/.ssh/config en {env:HOME}\n",
      "HARNESS/harness/validate.py": "print(1)\n",
      // `_tools/` only at the root, as the trust of fase 3 (ronde 4, S1).
      "10 Projects/Beta/_tools/uitleg.md": "# Uitleg\n",
      // An empty head is a head (J1); `----` is none.
      ".opencode/commands/leeg.md": "---\n---\nVat samen.\n",
      // Spaces or a tab after the first `---` are no language: the engine reads an ordinary head (ronde 5, U3).
      ".opencode/commands/spatie.md": "--- \ndescription: Spatie\n---\nVat samen.\n",
      ".opencode/skills/tab/SKILL.md": "---\t\r\nname: tab\r\ndescription: Tab\r\n---\r\nTekst\r\n",
      ".opencode/skills/streep/SKILL.md": "----\nTekst\n",
      ".claude/agents/helper.md": "---\ndescription: Helpt\n---\nHelp met notities.\n",
      ".agents/skills/plan/SKILL.md": "---\nname: plan\ndescription: Plannen\n---\nMaak een plan.\n",
      ".opencode/skills/offerte/deel/voorbeeld.md": "# Voorbeeld\n",
      "10 Projects/Beta/.opencode/command/kort.md": "Kort.\n",
      "notities/mail@example.invalid.md": "mail\n",
      ".opencode/skills/offerte/SKILL.md": "---\nname: offerte\ndescription: Offerte\n---\nZie voorbeeld.md\n",
      ".opencode/skills/offerte/voorbeeld.md": "# Voorbeeld\n",
      ".opencode/commands/kort.md": "---\ndescription: Kort\n---\nVat $ARGUMENTS samen.\n",
      "10 Projects/Beta/Beta.md": "# Beta\n",
      "tools/opencode-notities.md": "Over opencode.json\n",
    };
    await world.seed(files);
    expect(await a.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    for (const [path, content] of Object.entries(files)) expect(await readFile(join(a.path, path), "utf8")).toBe(content);
  });

  test("ook bij het eerste ophalen: een nieuw apparaat op een repository met een plugin neemt niets over", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/gewoon.md": "gewoon\n", ".opencode/plugins/p.js": "export default {}\n" });
    const a = await world.device("Anna");
    const status = await a.sync.status();
    expect(status.state).toBe("error");
    expect(status.error).toContain("(.opencode/plugins/p.js)");
    expect(existsSync(join(a.path, ".opencode/plugins/p.js"))).toBe(false);
    expect(existsSync(join(a.path, "knowledge/gewoon.md"))).toBe(false);
  });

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
  });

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
  });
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
  });

  test("core.symlinks=false hoort bij de bewaakte instellingen: weg buiten BonzaiWork om stopt de laag, Herstellen zet hem terug (P1)", async () => {
    world = await createWorld();
    const a = await world.layer("Anna");
    const config = join(a.gitDir, "config");
    expect(a.sync.snapshot.gitConfig).toMatch(/symlinks = false/);
    await writeFile(config, (await readFile(config, "utf8")).replace(/\n\s*symlinks = false/, ""));
    expect((await a.git(["config", "--get", "core.symlinks"])).stdout.trim()).toBe("");
    const stopped = await a.sync.prepareTurn();
    expect(stopped).toMatchObject({ state: "error", repairable: true, error: SYNC_MESSAGES.configChanged });
    expect(await a.sync.repair()).toMatchObject({ state: "synced", error: null });
    expect((await a.git(["config", "--get", "core.symlinks"])).stdout.trim()).toBe("false");
  });
});

describe("niets raakt stil kwijt in de kloon (fase 4, D4; ronde 3, C1 en C3)", () => {
  const kept = async (layer: Device): Promise<string[]> => (await readdir(join(layer.werkmap, "_bewaard")).catch(() => [])).sort();
  const keptFile = async (layer: Device, path: string, index = 0) => {
    const folder = (await kept(layer))[index];
    return readFile(join(layer.werkmap, "_bewaard", folder ?? "-", path), "utf8").catch(() => null);
  };
  const clean = async (layer: Device) => (await layer.git(["status", "--porcelain", "--ignored"])).stdout.trim();

  test("een gewijzigd bestand: eerst een kopie in de werkmap, dan de stand van het team; in de kloon blijft niets achter", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n", ".opencode/skills/offerte/SKILL.md": "---\nname: offerte\ndescription: x\n---\n\nTeam\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/a.md", "mijn aantekening\n");
    await layer.write("AGENTS.md", "# Mijn eigen versie\n");
    await layer.write(".opencode/skills/offerte/SKILL.md", "---\nname: offerte\ndescription: x\n---\n\nMijn versie\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null, warnings: [] });
    expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("a\n");
    expect(await kept(layer)).toHaveLength(1);
    expect(await keptFile(layer, "knowledge/a.md")).toBe("mijn aantekening\n");
    expect(await keptFile(layer, "AGENTS.md")).toBe("# Mijn eigen versie\n");
    expect(await keptFile(layer, ".opencode/skills/offerte/SKILL.md")).toContain("Mijn versie");
    expect(existsSync(join(layer.path, "_bewaard"))).toBe(false);
    expect(await clean(layer)).toBe("");

    // A second update keeps nothing new.
    await world.seed({ "knowledge/b.md": "b\n" });
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await kept(layer)).toHaveLength(1);
  });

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
  });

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
  });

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
  });

  test("het team legt zelf iets vast dat _bewaard heet: het bewaren lukt gewoon en de laag blijft niet hangen", async () => {
    world = await createWorld();
    await world.seed({ "_bewaard/van-het-team.md": "team\n" });
    const layer = await world.layer("Laag");
    await layer.write("knowledge/a.md", "eigen\n");
    expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
    expect(await keptFile(layer, "knowledge/a.md")).toBe("eigen\n");
    expect(await readFile(join(layer.path, "_bewaard/van-het-team.md"), "utf8")).toBe("team\n");
    expect(await clean(layer)).toBe("");
  });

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
  });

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
    });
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
    });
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
  });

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
  });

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
  });

  test("meer dan de grens in omvang: niets bewaard, niets teruggezet (S4)", async () => {
    world = await createWorld();
    const layer = await world.layer("Laag");
    await writeFile(join(layer.path, "groot.md"), Buffer.alloc(SHARED_KEEP_LIMITS.bytes + 1, 0x61));
    const status = await layer.sync.prepareTurn();
    expect(status.error).toBe(SYNC_MESSAGES.keepTooMuch({ files: 1, bytes: SHARED_KEEP_LIMITS.bytes + 1 }, SHARED_KEEP_LIMITS));
    expect(await kept(layer)).toEqual([]);
    expect((await lstat(join(layer.path, "groot.md"))).size).toBe(SHARED_KEEP_LIMITS.bytes + 1);
  });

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
      expect(await readFile(join(layer.path, name), "utf8")).toBe("werk\n");
      expect(await readFile(join(layer.path, "knowledge/a.md"), "utf8")).toBe("eigen\n");
      expect(existsSync(join(layer.path, "knowledge/b.md"))).toBe(false);
      expect(await kept(layer)).toEqual([]);
      // Renamed, and it goes as before.
      await rm(join(layer.path, name));
      await layer.write("hernoemd.md", "werk\n");
      expect(await layer.sync.prepareTurn()).toMatchObject({ state: "synced", error: null });
      expect(await keptFile(layer, "hernoemd.md")).toBe("werk\n");
    });
  }

  test("een map op de plek van een bestand van het team: een eigen zin, niets weggehaald (U6)", async () => {
    world = await createWorld();
    await world.seed({ "knowledge/a.md": "a\n" });
    const layer = await world.layer("Laag");
    await rm(join(layer.path, "knowledge/a.md"));
    await layer.write("knowledge/a.md/eigen.md", "werk\n");
    await world.seed({ "knowledge/b.md": "b\n" });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "error", repairable: false, error: SYNC_MESSAGES.keepFolderInPlace("knowledge/a.md") });
    expect(status.error).not.toContain("onzichtbare tekens");
    expect(await readFile(join(layer.path, "knowledge/a.md/eigen.md"), "utf8")).toBe("werk\n");
    expect(await kept(layer)).toEqual([]);
  });

  test("de zin bij te veel om te bewaren zegt wat echt helpt, en noemt nooit 0,0 MB (U6)", () => {
    const small = SYNC_MESSAGES.keepTooMuch({ files: 201, bytes: 402 }, SHARED_KEEP_LIMITS);
    expect(small).not.toContain("0,0 MB");
    expect(small).toContain("1 kB");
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
  });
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

  test("de vermomming werkt zoals de proef: de tekst in de repository komt door de controle, de bytes ervan als UTF-16BE niet", () => {
    expect(othersText(disguised(harmful))).toBeNull();
    expect(othersText(harmful)).toBe("config_variable");
  });

  for (const place of [".opencode/command/x.md", ".opencode/skills/x/SKILL.md", ".claude/commands/x.md", ".agents/skills/x/SKILL.md"]) {
    test(`een .gitattributes met working-tree-encoding op ${place} wordt geweigerd, op elke diepte en in elke schrijfwijze`, async () => {
      for (const attributesPath of [".gitattributes", "10 Projects/Beta/.GitAttributes", ".opencode/skills/x/.gitattributes "]) {
        world = await createWorld();
        const a = await world.device("Anna");
        await world.seed({ [place]: disguised(harmful) });
        await world.seed({ [attributesPath]: `${place} working-tree-encoding=UTF-16BE\n` });
        const status = await a.sync.prepareTurn();
        expect(status.state).toBe("error");
        expect(status.error).toContain(`(${attributesPath})`);
        expect(existsSync(join(a.path, place))).toBe(false);
        await world.dispose();
      }
    });
  }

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
      await world.seed({ ".opencode/commands/x.md": content });
      expect(await a.sync.prepareTurn()).toMatchObject({ error: null });
      expect(await readFile(join(a.path, ".opencode/commands/x.md"))).toEqual(Buffer.from(content, "utf8"));
    });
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
  });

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
  });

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
  });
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
  });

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
  });

  test("een andere remote of branch stopt de gedeelde laag", async () => {
    world = await createWorld();
    const a = await world.layer("Anna");
    await a.git(["checkout", "-q", "-b", "ander"]);
    expect((await a.sync.prepareTurn()).error).toContain("andere versie");
    expect((await a.sync.repair()).state).toBe("synced");
  });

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
  });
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
  });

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
  });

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
    expect(await readFile(join(layer.werkmap, "_bewaard", folder ?? "-", "AGENTS.md"), "utf8")).toBe("# Half\n");
    expect(existsSync(join(layer.path, "_bewaard"))).toBe(false);
    expect((await layer.git(["status", "--porcelain", "--ignored"])).stdout.trim()).toBe("");
    expect(await head(layer)).toBe((await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim());
  });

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
  });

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
  });

  test("een server die niet bereikbaar is: de tekst zegt dat de gedeelde laag later bijgewerkt wordt, niet dat er iets gedeeld wordt", async () => {
    world = await createWorld();
    const git = failing(world.git, (args) => args.includes("fetch") ? fail("ssh: connect to host gitlab.com port 22: Connection refused\nfatal: Could not read from remote repository.") : null);
    const layer = await world.layer("Laag", { git, retryDelaysMs: [60_000] });
    const status = await layer.sync.prepareTurn();
    expect(status).toMatchObject({ state: "offline", error: SYNC_MESSAGES.unreachableShared });
    expect(status.error).not.toContain("worden gedeeld");
    layer.sync.dispose();
  });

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
  });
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
  });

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
  });

  test("een lege repository waar niet naar verstuurd mag worden: niets blijft achter, niets is verstuurd", async () => {
    world = await createWorld({ empty: true });
    const git = failing(world.git, (args) => args.includes("push") ? fail("ERROR: Permission to team/brein.git denied to jan.") : null);
    const error = await clone(world, world.url, git).catch((caught: unknown) => caught);
    expect(error instanceof BrainCloneError && error.problem).toBe("read_only");
    expect(existsSync(join(world.root, "shared", "ws_x"))).toBe(false);
    expect((await world.git.run(["rev-parse", "--verify", "-q", "main"], { cwd: world.bare })).exitCode).not.toBe(0);
  });

  test("clonen van een plek die niet bestaat", async () => {
    world = await createWorld();
    const error = await clone(world, `file://${join(world.root, "bestaat-niet.git")}`).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(BrainCloneError);
    expect(error instanceof BrainCloneError && error.problem).toBe("not_found");
    expect(existsSync(join(world.root, "shared", "ws_x"))).toBe(false);
  });

  test("een map die al iets bevat wordt nooit weggegooid door het ophalen", async () => {
    world = await createWorld();
    const target = join(world.root, "shared", "ws_x");
    await mkdir(target, { recursive: true });
    await writeFile(join(target, "iets.md"), "x");
    expect(await clone(world, world.url).catch((caught: unknown) => caught)).toBeInstanceOf(Error);
    expect(await readFile(join(target, "iets.md"), "utf8")).toBe("x");
  });
});
