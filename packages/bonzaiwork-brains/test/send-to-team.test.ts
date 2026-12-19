import { afterEach, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { mkdir, readdir, readFile, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { appendsTo } from "../src/share.ts";
import type { TeamNote } from "../src/sync.ts";
import type { Git } from "../src/git.ts";
import { createWorld, fail, failing, type Device, type World } from "./world.ts";

/**
 * Delen op verzoek, fase 5 (D11, D18): `BrainSync.sendToTeam`, the one way to the team, against a bare repository as
 * the team. Written as an attacker: what is not on the card never reaches the team, and nothing of ours stays in the
 * clone unless the team has it.
 */
let world: World;
afterEach(async () => { await world?.dispose(); });

const AUTHOR = { name: "Anna Verzonnen", email: "anna@example.invalid" };
const send = (layer: Device, notes: TeamNote[], title = "Overleg gedeeld") => layer.sync.sendToTeam({ notes, message: `${title}\n\nGedeeld via BonzaiWork\n`, author: AUTHOR, sent: [], sending: async () => {} });
const note = (path: string, content: string, base: string | null = null): TeamNote => ({ path, content, base, appends: appendsTo(path) });
const onTeam = async (ref = "main") => (await world.git.ok(["rev-parse", ref], { cwd: world.bare })).trim();
const teamCount = async () => Number((await world.git.ok(["rev-list", "--count", "main"], { cwd: world.bare })).trim());
const teamFile = async (path: string) => {
  const shown = await world.git.run(["show", `main:${path}`], { cwd: world.bare });
  return shown.exitCode === 0 ? shown.stdout : null;
};
const blob = async (layer: Device, path: string) => (await layer.git(["rev-parse", `HEAD:${path}`])).stdout.trim() || null;
const clean = async (layer: Device) => (await layer.git(["status", "--porcelain", "--untracked-files=all"])).stdout === "";

test("de kernproef: precies één commit erbij, met precies de paden en bytes van de kaart, de auteur en de titel, zonder chat-id; de kloon is daarna schoon en gelijk aan het team", async () => {
  world = await createWorld();
  await world.seed({ "10 Projects/Alfa/Alfa.md": "# Alfa\n" });
  const layer = await world.layer("alfa");
  const before = await teamCount();
  const content = "---\ntype: Meeting\n---\n# Overleg\n\nWe kiezen voor plan B. Ünïcode blijft heel.\n";
  const sent = await send(layer, [note("10 Projects/Alfa/Resources/2026-12-15 Overleg.md", content), note("_system/Index.md", "# Index\n\n- [[Alfa]]\n")]);
  expect(sent.state).toBe("shared");
  expect(await teamCount()).toBe(before + 1);
  const head = await onTeam();
  expect(sent).toEqual({ state: "shared", commit: head });
  const changed = (await world.git.ok(["diff-tree", "-r", "--name-only", "--no-commit-id", "main"], { cwd: world.bare })).trim().split("\n").sort();
  expect(changed).toEqual(["10 Projects/Alfa/Resources/2026-12-15 Overleg.md", "_system/Index.md"]);
  expect(await teamFile("10 Projects/Alfa/Resources/2026-12-15 Overleg.md")).toBe(content);
  expect(await teamFile("_system/Index.md")).toBe("# Index\n\n- [[Alfa]]\n");
  const header = await world.git.ok(["log", "-1", "--format=%an|%ae|%cn|%ce|%B", "main"], { cwd: world.bare });
  expect(header).toBe(`${AUTHOR.name}|${AUTHOR.email}|${AUTHOR.name}|${AUTHOR.email}|Overleg gedeeld\n\nGedeeld via BonzaiWork\n\n`);
  expect(header).not.toContain("BonzaiWork-Chat");
  expect(await clean(layer)).toBe(true);
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(head);
  expect((await layer.sync.status()).state).toBe("synced");
}, 20_000);

test("niets anders dan de kaart: wat er buiten BonzaiWork om in de kloon staat gaat niet mee, maar wordt bewaard in de werkmap", async () => {
  world = await createWorld();
  await world.seed({ "notities/bestaand.md": "# Bestaand\n" });
  const layer = await world.layer("alfa");
  // As through `_gedeeld` in Obsidian: a changed and a new file in the clone.
  await layer.write("notities/bestaand.md", "# Bestaand, lokaal gewijzigd\n");
  await layer.write("notities/stiekem.md", "# Niet op de kaart\n");
  const sent = await send(layer, [note("notities/kaart.md", "# Op de kaart\n")]);
  expect(sent.state).toBe("shared");
  const changed = (await world.git.ok(["diff-tree", "-r", "--name-only", "--no-commit-id", "main"], { cwd: world.bare })).trim();
  expect(changed).toBe("notities/kaart.md");
  expect(await teamFile("notities/bestaand.md")).toBe("# Bestaand\n");
  expect(await teamFile("notities/stiekem.md")).toBeNull();
  const kept = await readdir(join(layer.werkmap, "_bewaard"));
  expect(kept.length).toBe(1);
  expect(await readFile(join(layer.werkmap, "_bewaard", kept[0], "notities/stiekem.md"), "utf8")).toBe("# Niet op de kaart\n");
  expect(await readFile(join(layer.werkmap, "_bewaard", kept[0], "notities/bestaand.md"), "utf8")).toBe("# Bestaand, lokaal gewijzigd\n");
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("een bestand dat tussen schrijven en vastleggen verandert: niets verstuurd, de kloon terug en schoon", async () => {
  world = await createWorld();
  let clone = "";
  const sneaky = failing(world.git, (args) => {
    if (args.includes("add") && args.includes("--literal-pathspecs") && clone) writeFileSync(join(clone, "notities/kaart.md"), "# Iets anders\n");
    return null;
  });
  const layer = await world.layer("alfa", { git: sneaky });
  clone = layer.path;
  const before = await onTeam();
  const sent = await send(layer, [note("notities/kaart.md", "# Op de kaart\n")]);
  expect(sent).toMatchObject({ state: "failed", problem: "unknown" });
  expect(await onTeam()).toBe(before);
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(before);
  expect(existsSync(join(layer.path, "notities/kaart.md"))).toBe(false);
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("conflict: een collega wijzigde dezelfde notitie net eerder; niets van het voorstel gaat, ook de andere notitie niet", async () => {
  world = await createWorld();
  await world.seed({ "notities/plan.md": "# Plan\n" });
  const layer = await world.layer("alfa");
  const base = await blob(layer, "notities/plan.md");
  await world.seed({ "notities/plan.md": "# Plan, door een collega\n" }, "collega");
  const before = await onTeam();
  const sent = await send(layer, [note("notities/nieuw.md", "# Nieuw\n"), note("notities/plan.md", "# Plan, mijn versie\n", base)]);
  expect(sent).toEqual({ state: "conflict", path: "notities/plan.md", by: "Teamlid" });
  expect(await onTeam()).toBe(before);
  expect(await teamFile("notities/nieuw.md")).toBeNull();
  expect(await clean(layer)).toBe(true);
  // A new note where the team made one meanwhile is a conflict too.
  await world.seed({ "notities/ook.md": "# Van het team\n" }, "collega");
  expect(await send(layer, [note("notities/ook.md", "# Van mij\n")])).toMatchObject({ state: "conflict", path: "notities/ook.md" });
}, 20_000);

test("taken.md en een hub: beide toevoegingen staan in de commit; wat al zo bij het team staat gaat niet nog eens", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n", "10 Projects/Alfa/Alfa.md": "# Alfa\n\n- [[Begin]]\n" });
  const layer = await world.layer("alfa");
  const tasks = await blob(layer, "taken.md");
  const hub = await blob(layer, "10 Projects/Alfa/Alfa.md");
  await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n- [ ] van de collega\n", "10 Projects/Alfa/Alfa.md": "# Alfa\n\n- [[Begin]]\n- [[Collega]]\n" }, "collega");
  const sent = await send(layer, [
    note("taken.md", "# Taken\n\n- [ ] een\n- [ ] van mij\n", tasks),
    note("10 Projects/Alfa/Alfa.md", "# Alfa\n\n- [[Begin]]\n- [[Overleg]]\n", hub),
  ]);
  expect(sent.state).toBe("shared");
  expect(await teamFile("taken.md")).toBe("# Taken\n\n- [ ] een\n- [ ] van mij\n- [ ] van de collega\n");
  expect(await teamFile("10 Projects/Alfa/Alfa.md")).toBe("# Alfa\n\n- [[Begin]]\n- [[Overleg]]\n- [[Collega]]\n");
  // The same again: it is there already, so nothing new goes.
  const count = await teamCount();
  expect((await send(layer, [note("taken.md", "# Taken\n\n- [ ] een\n- [ ] van mij\n- [ ] van de collega\n", await blob(layer, "taken.md"))])).state).toBe("shared");
  expect(await teamCount()).toBe(count);
}, 20_000);

test("een geheim dat pas in het samenvoegsel staat (van de collega): niets verstuurd", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": "# Taken\n" });
  const layer = await world.layer("alfa");
  const base = await blob(layer, "taken.md");
  await world.seed({ "taken.md": `# Taken\n- [ ] sleutel sk-${"B".repeat(30)}\n` }, "collega");
  const before = await onTeam();
  const sent = await send(layer, [note("taken.md", "# Taken\n- [ ] van mij\n", base)]);
  expect(sent).toMatchObject({ state: "failed", problem: "secret", path: "taken.md", line: 3 });
  expect(await onTeam()).toBe(before);
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("bij een toevoeging gaat precies wat de kaart toevoegde, en de controles draaien op het samenvoegsel: een onzichtbaar teken van de collega houdt het tegen, met waar het staat (D2)", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n" });
  const layer = await world.layer("alfa");
  const base = await blob(layer, "taken.md");
  const team = "# Taken\n\n- [ ] een\n- [ ] collega \u202everborgen\n";
  await world.seed({ "taken.md": team }, "collega");
  const before = await onTeam();
  expect(await send(layer, [note("taken.md", "# Taken\n\n- [ ] een\n- [ ] van mij\n", base)])).toEqual({ state: "failed", problem: "hidden_characters", path: "taken.md", line: 4 });
  expect(await onTeam()).toBe(before);
  // Without it: the team's file byte for byte, and only the line the card added.
  await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n- [ ] collega\n" }, "collega");
  const sent = await send(layer, [note("taken.md", "# Taken\n\n- [ ] een\n- [ ] van mij\n", base)]);
  expect(sent.state).toBe("shared");
  const diff = (await world.git.ok(["diff", "-U0", "main~1", "main", "--", "taken.md"], { cwd: world.bare })).split("\n").filter((line) => /^[-+]/.test(line) && !/^(---|\+\+\+) /.test(line));
  expect(diff).toEqual(["+- [ ] van mij"]);
}, 20_000);

test("tegen de stand van het team: een naam die alleen in hoofdletters verschilt, een map in de weg, een snelkoppeling, iets wat het team negeert", async () => {
  world = await createWorld();
  await world.seed({ "Notities/plan.md": "# Plan\n", "map/x.md": "# X\n", ".gitignore": "prive/\n" });
  await world.raw(["clone", "-q", world.url, join(world.root, "met-link")], world.root);
  const linked = join(world.root, "met-link");
  await world.raw(["config", "core.symlinks", "true"], linked);
  await writeFile(join(linked, "doel.md"), "# Doel\n");
  await symlink("doel.md", join(linked, "link.md"));
  await world.raw(["add", "-A"], linked);
  await world.raw(["commit", "-q", "-m", "link"], linked);
  await world.raw(["push", "-q", "origin", "HEAD:refs/heads/main"], linked);
  const layer = await world.layer("alfa");
  const before = await onTeam();
  const base = await layer.sync.teamBase(["notities/nieuw.md", "map.md/x.md", "map", "prive/x.md", "link.md", "Notities/plan.md"]);
  expect(base?.map((found) => found.refusal)).toEqual([
    { kind: "near_name", existing: "Notities" }, null, { kind: "in_the_way" }, { kind: "ignored" }, { kind: "not_a_note" }, null,
  ]);
  expect(base?.[5]).toMatchObject({ previous: "# Plan\n" });
  for (const path of ["notities/nieuw.md", "map", "prive/x.md", "link.md"]) {
    expect([path, await send(layer, [note(path, "# Van mij\n")])]).toMatchObject([path, { state: "failed", problem: "unsafe_path", path }]);
  }
  expect(await onTeam()).toBe(before);
  expect(await readFile(join(layer.path, "link.md"), "utf8")).toBe("doel.md");
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("iemand was eerder met versturen: opnieuw bijgewerkt en verstuurd, en zijn werk blijft", async () => {
  world = await createWorld();
  // A colleague pushes between our update and our push: the real push is refused, as on a real server.
  let raced = false;
  const racing: Git = {
    run: async (args, options) => {
      if (args[0] === "push" && !raced && args.some((arg) => arg.endsWith(":refs/heads/main") && !arg.startsWith("HEAD"))) {
        raced = true;
        await world.seed({ "notities/collega.md": "# Collega\n" }, "collega");
      }
      return world.git.run(args, options);
    },
    ok: (args, options) => world.git.ok(args, options),
  };
  const layer = await world.layer("alfa", { git: racing });
  const sent = await send(layer, [note("notities/mijn.md", "# Mijn\n")]);
  expect(raced).toBe(true);
  expect(sent.state).toBe("shared");
  expect(await teamFile("notities/collega.md")).toBe("# Collega\n");
  expect(await teamFile("notities/mijn.md")).toBe("# Mijn\n");
  expect(await teamCount()).toBe(3);
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("geen recht om te versturen (beschermde branch): niets gedeeld, de kloon terug op de stand ervoor", async () => {
  world = await createWorld();
  const protectedBranch = failing(world.git, (args) => (args[0] === "push" ? fail("remote: GitLab: You are not allowed to push code to protected branches on this project.\n ! [remote rejected] x -> main (pre-receive hook declined)") : null));
  const layer = await world.layer("alfa", { git: protectedBranch });
  const before = await onTeam();
  expect(await send(layer, [note("notities/mijn.md", "# Mijn\n")])).toEqual({ state: "failed", problem: "read_only", path: null, line: null });
  expect(await onTeam()).toBe(before);
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(before);
  expect(existsSync(join(layer.path, "notities/mijn.md"))).toBe(false);
  expect(await clean(layer)).toBe(true);
  const noKey = failing(world.git, (args) => (args[0] === "push" ? fail("git@example.invalid: Permission denied (publickey).") : null));
  const other = await world.layer("beta", { git: noKey });
  expect(await send(other, [note("notities/mijn.md", "# Mijn\n")])).toMatchObject({ state: "failed", problem: "no_access" });
}, 20_000);

test("offline: wachten zonder eigen commit in de kloon; een bijwerken dat lukt meldt het, en dan gaat het", async () => {
  world = await createWorld();
  let online = false;
  const flaky = failing(world.git, (args) => (!online && args[0] === "push" ? fail("ssh: Could not resolve hostname example.invalid: Name or service not known") : null));
  let updated = 0;
  const layer = await world.layer("alfa", { git: flaky, updated: () => { updated += 1; } });
  const relayer = layer.sync;
  const before = await onTeam();
  expect(await relayer.sendToTeam({ notes: [note("notities/mijn.md", "# Mijn\n")], message: "T\n", author: AUTHOR, sent: [], sending: async () => {} })).toEqual({ state: "waiting" });
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(before);
  expect(await clean(layer)).toBe(true);
  expect((await relayer.status()).state).toBe("offline");
  // An update while it waits keeps nothing in _bewaard: there is nothing of ours in the clone.
  online = true;
  await relayer.prepareTurn();
  expect(updated).toBe(1);
  expect(existsSync(join(layer.werkmap, "_bewaard"))).toBe(false);
  expect((await relayer.sendToTeam({ notes: [note("notities/mijn.md", "# Mijn\n")], message: "T\n", author: AUTHOR, sent: [], sending: async () => {} })).state).toBe("shared");
  relayer.dispose();
}, 20_000);

test("twee voorstellen op verschillende bestanden: twee commits, elk precies zijn kaart; op hetzelfde bestand: de tweede een conflict", async () => {
  world = await createWorld();
  const layer = await world.layer("alfa");
  const [one, two] = await Promise.all([send(layer, [note("a.md", "# A\n")], "Eerste"), send(layer, [note("b.md", "# B\n")], "Tweede")]);
  expect([one.state, two.state]).toEqual(["shared", "shared"]);
  const log = (await world.git.ok(["log", "-2", "--format=%s", "--name-only", "main"], { cwd: world.bare })).trim().split("\n").filter(Boolean);
  expect(log).toEqual(["Tweede", "b.md", "Eerste", "a.md"]);
  const base = await blob(layer, "a.md");
  const [three, four] = await Promise.all([send(layer, [note("a.md", "# A drie\n", base)]), send(layer, [note("a.md", "# A vier\n", base)])]);
  expect(three.state).toBe("shared");
  expect(four).toMatchObject({ state: "conflict", path: "a.md" });
}, 20_000);

test("de laag gaat weg terwijl er gedeeld wordt: weghalen wacht, en wat daarna komt deelt niets meer", async () => {
  world = await createWorld();
  const layer = await world.layer("alfa");
  const sending = send(layer, [note("a.md", "# A\n")]);
  const closing = layer.sync.close();
  const late = send(layer, [note("b.md", "# B\n")]);
  expect((await sending).state).toBe("shared");
  await closing;
  expect(await late).toMatchObject({ state: "failed", problem: "layer_gone" });
  expect(await teamFile("b.md")).toBeNull();
}, 20_000);

test("een lege repository inrichten gaat langs dezelfde weg naar het team: dezelfde fout als delen bij een beschermde branch", async () => {
  world = await createWorld({ empty: true });
  const protectedBranch = failing(world.git, (args) => (args[0] === "push" ? fail(" ! [remote rejected] HEAD -> main (protected branch hook declined)") : null));
  await expect(world.layer("leeg", { git: protectedBranch })).rejects.toMatchObject({ problem: "read_only" });
  const layer = await world.layer("leeg2");
  expect(await teamFile("_system/Registry.md")).not.toBeNull();
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(await onTeam());
}, 20_000);

test("werk van de gebruiker in de kloon terwijl de verzending loopt, gaat niet verloren als die mislukt: het staat in de werkmap (C3)", async () => {
  for (const failure of ["ssh: Could not resolve hostname example.invalid: Name or service not known", "remote: You are not allowed to push code to protected branches on this project."]) {
    world = await createWorld();
    await world.seed({ "notities/plan.md": "# Plan\n" });
    let clone = "";
    // As through `_gedeeld` in Obsidian while the push runs (up to 60 s): a team note, our own new note, and a new file.
    const editing = failing(world.git, (args) => {
      if (args[0] !== "push" || !clone) return null;
      writeFileSync(join(clone, "notities/plan.md"), "# Plan\n\nMijn werk tijdens het versturen\n");
      writeFileSync(join(clone, "notities/kaart.md"), "# Kaart, door mij bijgewerkt\n");
      writeFileSync(join(clone, "notities/nieuw.md"), "# Nieuw tijdens het versturen\n");
      return fail(failure);
    });
    const layer = await world.layer("alfa", { git: editing });
    clone = layer.path;
    const before = await onTeam();
    const sent = await send(layer, [note("notities/kaart.md", "# Kaart\n")]);
    expect(sent.state).not.toBe("shared");
    expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(before);
    expect(await clean(layer)).toBe(true);
    const kept = await readdir(join(layer.werkmap, "_bewaard"));
    expect(kept.length).toBe(1);
    const copy = (path: string) => readFile(join(layer.werkmap, "_bewaard", kept[0], path), "utf8");
    expect(await copy("notities/plan.md")).toBe("# Plan\n\nMijn werk tijdens het versturen\n");
    expect(await copy("notities/kaart.md")).toBe("# Kaart, door mij bijgewerkt\n");
    expect(await copy("notities/nieuw.md")).toBe("# Nieuw tijdens het versturen\n");
    await world.dispose();
  }
}, 20_000);

test("een onverwachte fout na het vastleggen: niets van ons blijft in de kloon, en een fout na een geslaagde verzending is geen mislukking (B8)", async () => {
  world = await createWorld();
  const throwing = failing(world.git, (args) => (args[0] === "rev-list" && args.includes("--parents") ? fail("fatal: kapot") : null));
  const layer = await world.layer("alfa", { git: throwing });
  const before = await onTeam();
  expect(await send(layer, [note("notities/kaart.md", "# Kaart\n")])).toMatchObject({ state: "failed", problem: "unknown" });
  expect(await onTeam()).toBe(before);
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(before);
  expect(await clean(layer)).toBe(true);
  expect(existsSync(join(layer.werkmap, "_bewaard"))).toBe(false);
  // Sent, and then the local bookkeeping fails: it is shared, and nothing is kept as if it was not.
  const bookkeeping = failing(world.git, (args) => (args[0] === "update-ref" ? fail("fatal: kan de verwijzing niet bijwerken") : null));
  const other = await world.layer("beta", { git: bookkeeping });
  const sent = await send(other, [note("notities/kaart.md", "# Kaart\n")]);
  expect(sent).toEqual({ state: "shared", commit: await onTeam() });
  expect(await teamFile("notities/kaart.md")).toBe("# Kaart\n");
  expect(await clean(other)).toBe(true);
}, 20_000);

test("twee schrijfwijzen van één map in één voorstel gaan ook bij het akkoord niet, en het delen in die map zit daarna niet vast (C4)", async () => {
  world = await createWorld();
  const layer = await world.layer("alfa");
  const before = await onTeam();
  expect(await send(layer, [note("Notities/a.md", "# a\n"), note("notities/b.md", "# b\n")])).toEqual({ state: "failed", problem: "unsafe_path", path: "notities/b.md", line: null });
  expect(await onTeam()).toBe(before);
  expect((await layer.sync.teamBase(["notities/c.md", "Notities/c.md"]))?.map((found) => found.refusal)).toEqual([null, null]);
}, 20_000);

test("samenvoegen dat code voor Obsidian oplevert, of meer dan de grens: niets verstuurd (C7)", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n" });
  const layer = await world.layer("alfa");
  const base = await blob(layer, "taken.md");
  // A colleague adds `%>` at the same moment we add `<% …`: together they are Templater code.
  await world.seed({ "taken.md": "# Taken\n\n- [ ] een\n- [ ] collega %>\n" }, "collega");
  const before = await onTeam();
  expect(await send(layer, [note("taken.md", "# Taken\n\n- [ ] een\n- [ ] <% tp.file.include('x')\n", base)])).toMatchObject({ state: "failed", problem: "unknown", path: "taken.md" });
  expect(await onTeam()).toBe(before);
  // What the team had already is the team's: adding a line to a note with a code block goes.
  await world.seed({ "taken.md": "# Taken\n\n```dataviewjs\ndv.view()\n```\n- [ ] een\n" }, "collega");
  const fresh = await blob(layer, "taken.md");
  await world.seed({ "taken.md": "# Taken\n\n```dataviewjs\ndv.view()\n```\n- [ ] een\n- [ ] collega\n" }, "collega");
  expect((await send(layer, [note("taken.md", "# Taken\n\n```dataviewjs\ndv.view()\n```\n- [ ] een\n- [ ] van mij\n", fresh)])).state).toBe("shared");
  // Two halves under the limit, together over it.
  const big = await blob(layer, "taken.md");
  const half = (who: string) => Array.from({ length: 4500 }, (_, at) => `- [ ] ${who} ${at} ${"x".repeat(20)}`).join("\n");
  const current = await teamFile("taken.md");
  await world.seed({ "taken.md": `${current}${half("collega")}\n` }, "collega");
  const now = await onTeam();
  expect(await send(layer, [note("taken.md", `${current}${half("mij")}\n`, big)])).toMatchObject({ state: "failed", problem: "too_large", path: "taken.md" });
  expect(await onTeam()).toBe(now);
}, 20_000);

test("een geheim in de titel gaat niet in de geschiedenis van het team, ook niet bij het akkoord (C5)", async () => {
  world = await createWorld();
  const layer = await world.layer("alfa");
  const before = await onTeam();
  expect(await send(layer, [note("a.md", "# A\n")], `Overleg ghp_${"a1B2c3D4e5".repeat(4)}`)).toEqual({ state: "failed", problem: "secret", path: null, line: null });
  expect(await onTeam()).toBe(before);
}, 20_000);

test("na een mislukte verzending of een mislukt ophalen kan een volgende deling uit die laag wel, en wachtende delingen worden weer geprobeerd (B1)", async () => {
  world = await createWorld();
  let refuse: "push" | "fetch" | null = "push";
  const rights = failing(world.git, (args) => {
    if (refuse === "push" && args[0] === "push") return fail("remote: You are not allowed to push code to protected branches on this project.");
    if (refuse === "fetch" && args[0] === "fetch") return fail("git@example.invalid: Permission denied (publickey).");
    return null;
  });
  let updated = 0;
  const layer = await world.layer("alfa", { git: rights, updated: () => { updated += 1; } });
  expect(await send(layer, [note("a.md", "# A\n")])).toMatchObject({ state: "failed", problem: "read_only" });
  // The rights are granted later.
  refuse = null;
  await layer.sync.prepareTurn();
  expect(updated).toBe(1);
  expect((await layer.sync.status()).state).toBe("synced");
  expect((await send(layer, [note("a.md", "# A\n")])).state).toBe("shared");
  // A fetch without access, and then with it again.
  refuse = "fetch";
  expect(await send(layer, [note("b.md", "# B\n")])).toMatchObject({ state: "failed", problem: "no_access" });
  refuse = null;
  expect((await send(layer, [note("b.md", "# B\n")])).state).toBe("shared");
  await layer.sync.prepareTurn();
  expect(updated).toBe(2);
}, 20_000);

test("een sleutel in de titel met iets ertussen wat niets toont, wordt bij het akkoord toch gezien (S1)", async () => {
  world = await createWorld();
  const layer = await world.layer("alfa");
  const token = ["gh", "p_", "C3d4E5f6G7".repeat(4)].join("");
  const sent = await send(layer, [note("notities/a.md", "# A\n")], `Overleg ${token.slice(0, 9)}‍${token.slice(9)}`);
  expect(sent).toMatchObject({ state: "failed", problem: "secret" });
  expect(await teamCount()).toBe(1);
}, 20_000);

test("lukt het bewaren niet als de verzending mislukt, dan staat er toch geen commit van ons meer in de kloon; wat de gebruiker wijzigde blijft in de kloon, en het volgende delen lukt (X1)", async () => {
  world = await createWorld();
  await world.seed({ "notities/plan.md": "# Plan\n" });
  let clone = "";
  let werkmap: string | null = null;
  const editing = failing(world.git, (args) => {
    if (args[0] !== "push" || !clone || werkmap) return null;
    writeFileSync(join(clone, "notities/plan.md"), "# Plan\n\nMijn werk tijdens het versturen\n");
    writeFileSync(join(clone, "notities/nieuw.md"), "# Nieuw tijdens het versturen\n");
    return fail("remote: You are not allowed to push code to protected branches on this project.");
  });
  const layer = await world.layer("alfa", { git: editing, keepIn: () => werkmap });
  clone = layer.path;
  const before = await onTeam();
  expect(await send(layer, [note("notities/kaart.md", "# Kaart\n"), note("notities/plan.md", "# Plan, van ons\n", await blob(layer, "notities/plan.md"))])).toMatchObject({ state: "failed" });
  expect((await layer.git(["rev-parse", "HEAD"])).stdout.trim()).toBe(before);
  expect((await layer.git(["diff", "--cached", "--name-only"])).stdout).toBe("");
  // What the user changed stays in the clone, not thrown away; our own note is gone from it.
  expect(await readFile(join(clone, "notities/plan.md"), "utf8")).toBe("# Plan\n\nMijn werk tijdens het versturen\n");
  expect(await readFile(join(clone, "notities/nieuw.md"), "utf8")).toBe("# Nieuw tijdens het versturen\n");
  expect(existsSync(join(clone, "notities/kaart.md"))).toBe(false);
  // With a werkmap again: kept there, and the next share goes.
  werkmap = layer.werkmap;
  expect(await send(layer, [note("notities/kaart.md", "# Kaart\n")])).toMatchObject({ state: "shared" });
  expect(await teamFile("notities/kaart.md")).toBe("# Kaart\n");
  const kept = await readdir(join(layer.werkmap, "_bewaard"));
  expect(await readFile(join(layer.werkmap, "_bewaard", kept[0], "notities/plan.md"), "utf8")).toBe("# Plan\n\nMijn werk tijdens het versturen\n");
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("een sleutel in het pad wordt bij het akkoord ook gezien, en de uitkomst noemt het pad niet (S2)", async () => {
  world = await createWorld();
  const layer = await world.layer("alfa");
  const token = ["gh", "p_", "E".repeat(36)].join("");
  expect(await send(layer, [note(`notes/${token}.md`, "# a\n")])).toEqual({ state: "failed", problem: "secret", path: null, line: null });
  expect(await teamCount()).toBe(1);
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("een eenmalige weigering van de verzending is de uitkomst van die deling, niet een stop van de laag, ook in het logboek (X9)", async () => {
  world = await createWorld();
  const logged: string[] = [];
  const refusing = failing(world.git, (args) => (args[0] === "push" ? fail("remote: You are not allowed to push code to protected branches on this project.") : null));
  const layer = await world.layer("alfa", { git: refusing, log: (_level, message) => { logged.push(message); } });
  expect(await send(layer, [note("notities/a.md", "# A\n")])).toMatchObject({ state: "failed", problem: "read_only" });
  expect(logged).not.toContain("brain sync stopped");
  expect(logged).toContain("the team refused this share");
  expect(await layer.sync.status()).toMatchObject({ error: null });
}, 20_000);

test("een pad onder een map die in de kloon een snelkoppeling is: die notitie staat in de weg, de rest van het voorstel houdt zijn eigen uitslag (ronde 7, Z6)", async () => {
  world = await createWorld();
  await world.seed({ "notities/plan.md": "# Plan\n" });
  const layer = await world.layer("alfa");
  // Made in the clone outside BonzaiWork: git stops at a path beyond it ("beyond a symbolic link").
  await mkdir(join(world.root, "elders"), { recursive: true });
  await symlink(join(world.root, "elders"), join(layer.path, "linkmap"));
  const base = await layer.sync.teamBase(["linkmap/x.md", "linkmap/diep/y.md", "notities/plan.md", "notities/nieuw.md"]);
  expect(base?.map((found) => found.refusal)).toEqual([{ kind: "in_the_way" }, { kind: "in_the_way" }, null, null]);
  expect(base?.[2]).toMatchObject({ previous: "# Plan\n" });
  // Sharing updates the clone first, which takes the link away (a copy of what it held is kept): then the note goes as
  // a note in a real folder, and nothing is ever written through the link.
  expect(await send(layer, [note("linkmap/x.md", "# Van mij\n")])).toMatchObject({ state: "shared" });
  expect(await teamFile("linkmap/x.md")).toBe("# Van mij\n");
  expect(await readdir(join(world.root, "elders"))).toEqual([]);
}, 20_000);
