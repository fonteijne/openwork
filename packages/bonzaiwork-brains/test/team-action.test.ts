import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import type { TeamAction } from "@bonzaiwork/policy";

import { createTeamActions, TEAM_ACTION_ATTEMPTS } from "../src/team-action.ts";
import { restoreSharedNote } from "../src/team-history.ts";
import type { Author } from "../src/sync.ts";
import { createWorld, fail, failing, type Device, type World } from "./world.ts";

/**
 * Delen op verzoek, fase 6 (uitwerking §1, A2, T6, T7): `shareToTeam`, the one way to the team without a card, against
 * a bare repository as the team and a real shared layer. `apply` stands in for what Vandaag gives (6A): it ticks one
 * line, by its text.
 */
let world: World;
afterEach(async () => { await world?.dispose(); });

const USER: Author = { name: "Gebruiker", email: "gebruiker@example.invalid" };
const teamCount = async () => Number((await world.git.ok(["rev-list", "--count", "main"], { cwd: world.bare })).trim());
const onTeam = async () => (await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim();
const teamFile = async (path: string) => {
  const shown = await world.git.run(["show", `main:${path}`], { cwd: world.bare });
  return shown.exitCode === 0 ? shown.stdout : null;
};
const clean = async (layer: Device) => (await layer.git(["status", "--porcelain", "--untracked-files=all"])).stdout === "";
const head = async (layer: Device) => (await layer.git(["rev-parse", "HEAD"])).stdout.trim();

/** Ticks the open to-do with exactly this text; `changed` when there is none (gone, or ticked already). Counts its calls. */
function tick(text: string, before: (call: number) => void = () => {}): TeamAction["apply"] & { calls: number } {
  const apply = Object.assign((current: string | null): ReturnType<TeamAction["apply"]> => {
    apply.calls += 1;
    before(apply.calls);
    if (current === null) return { skip: "changed" };
    const lines = current.split("\n");
    const at = lines.indexOf(`- [ ] ${text}`);
    if (at < 0) return { skip: "changed" };
    lines[at] = `- [x] ${text}`;
    return lines.join("\n");
  }, { calls: 0 });
  return apply;
}

function actions(layer: Device, options: { author?: Author | null; readOnly?: boolean; refresh?: () => Promise<void> } = {}) {
  const refreshed: string[] = [];
  const team = createTeamActions({
    layer: (id) => (id === "alfa" ? layer.sync : null),
    author: () => (options.author === undefined ? USER : options.author),
    readOnly: () => options.readOnly ?? false,
    refresh: async (id) => {
      refreshed.push(id);
      if (options.refresh) await options.refresh();
      else await layer.sync.prepareTurn();
    },
    log: () => {},
  });
  return { ...team, refreshed };
}

/**
 * A colleague outside BonzaiWork who changes a file on the team at once, synchronously: so it can happen inside `apply`,
 * which is pure and synchronous, between our read and our send.
 */
function colleague(root: string, url: string) {
  const dir = join(root, "collega");
  const git = (...args: string[]) => {
    const done = Bun.spawnSync(["git", "-c", "user.name=Een collega", "-c", "user.email=collega@example.invalid", ...args], { cwd: existsSync(dir) ? dir : root, stdout: "pipe", stderr: "pipe" });
    if (done.exitCode !== 0) throw new Error(done.stderr.toString());
  };
  return (path: string, change: (text: string) => string) => {
    if (!existsSync(dir)) git("clone", "-q", url, dir);
    else git("pull", "-q", "--ff-only");
    const file = join(dir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, change(existsSync(file) ? readFileSync(file, "utf8") : ""));
    git("add", "--", path);
    git("commit", "-q", "-m", "Een collega werkte bij");
    git("push", "-q", "origin", "HEAD:refs/heads/main");
  };
}

const TASKS = "# Taken\n\n- [ ] Alfa voorbereiden\n- [ ] Beta nakijken\n";

test("afvinken: precies één commit met één pad, de vaste titel, de ingestelde auteur en geen tekst van de taak", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const layer = await world.layer("alfa");
  const before = await teamCount();
  const team = actions(layer);
  const result = await team.shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply: tick("Alfa voorbereiden") });
  expect(result).toEqual({ ok: true, commit: await onTeam() });
  expect(team.refreshed).toEqual(["alfa"]);
  expect(await teamCount()).toBe(before + 1);
  expect(await teamFile("taken.md")).toBe("# Taken\n\n- [x] Alfa voorbereiden\n- [ ] Beta nakijken\n");
  const changed = (await world.git.ok(["diff-tree", "-r", "--name-only", "--no-commit-id", "main"], { cwd: world.bare })).trim();
  expect(changed).toBe("taken.md");
  const header = await world.git.ok(["log", "-1", "--format=%an|%ae|%B", "main"], { cwd: world.bare });
  expect(header).toBe(`${USER.name}|${USER.email}|Taak afgevinkt\n\nGedeeld via BonzaiWork\n\n`);
  expect(header).not.toContain("voorbereiden");
  expect(await clean(layer)).toBe(true);
  expect(await head(layer)).toBe(await onTeam());
  // Every kind has its own fixed title.
  expect((await team.shareToTeam("alfa", { kind: "todo_open", path: "taken.md", apply: (current) => current?.replace("- [x] Alfa", "- [ ] Alfa") ?? { skip: "changed" } })).ok).toBe(true);
  expect((await world.git.ok(["log", "-1", "--format=%s", "main"], { cwd: world.bare })).trim()).toBe("Taak weer open");
}, 20_000);

test("een collega komt ertussen: de actie leest opnieuw en loopt twee keer; zijn regel en ons vinkje staan er, geen regel dubbel", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const layer = await world.layer("alfa");
  const push = colleague(world.root, world.url);
  const apply = tick("Beta nakijken", (call) => {
    if (call === 1) push("taken.md", (text) => `${text}- [ ] Van een collega\n`);
  });
  const result = await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply });
  expect(result.ok).toBe(true);
  expect(apply.calls).toBe(2);
  const text = await teamFile("taken.md") ?? "";
  expect(text).toBe("# Taken\n\n- [ ] Alfa voorbereiden\n- [x] Beta nakijken\n- [ ] Van een collega\n");
  const lines = text.split("\n").filter(Boolean);
  expect(new Set(lines).size).toBe(lines.length);
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("komt het team er elke keer tussen, dan stopt de actie na drie keer met changed en gaat er niets van ons", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const layer = await world.layer("alfa");
  const push = colleague(world.root, world.url);
  const apply = tick("Beta nakijken", (call) => push("taken.md", (text) => `${text}- [ ] Collega ${call}\n`));
  const result = await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply });
  expect(result).toEqual({ ok: false, reason: "changed", problem: null, path: null, line: null });
  expect(apply.calls).toBe(TEAM_ACTION_ATTEMPTS);
  expect(await teamFile("taken.md")).toContain("- [ ] Beta nakijken\n");
  expect((await world.git.ok(["log", "-1", "--format=%an", "main"], { cwd: world.bare })).trim()).toBe("Een collega");
}, 20_000);

test("twee tegelijk: twee klonen vinken twee regels in hetzelfde bestand af; beide staan afgevinkt, elke regel één keer", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const one = await world.layer("alfa");
  const two = await world.layer("beta");
  const [first, second] = await Promise.all([
    actions(one).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply: tick("Alfa voorbereiden") }),
    createTeamActions({ layer: () => two.sync, author: () => ({ name: "Een collega", email: "collega@example.invalid" }), readOnly: () => false, refresh: async () => {}, log: () => {} })
      .shareToTeam("beta", { kind: "todo_done", path: "taken.md", apply: tick("Beta nakijken") }),
  ]);
  expect([first.ok, second.ok]).toEqual([true, true]);
  expect(await teamFile("taken.md")).toBe("# Taken\n\n- [x] Alfa voorbereiden\n- [x] Beta nakijken\n");
  expect(await clean(one)).toBe(true);
  expect(await clean(two)).toBe(true);
}, 20_000);

test("twee tegelijk, de ander net eerder: de server kan de branch niet meer verzetten (remote rejected, failed to update ref); de actie leest opnieuw en slaagt", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const push = colleague(world.root, world.url);
  let pushes = 0;
  // The first push of ours loses the race the way git says it when two pushes to one branch meet at the server: the
  // other one moved the branch between what the server told us and our update of it (git 2.43, file:// and SSH alike).
  const lost = failing(world.git, (args) => {
    if (args[0] !== "push" || (pushes += 1) > 1) return null;
    push("taken.md", (text) => text.replace("- [ ] Beta nakijken", "- [x] Beta nakijken"));
    return {
      exitCode: 1, timedOut: false,
      stdout: `To ${world.url}\n!\tHEAD:refs/heads/main\t[remote rejected] (failed to update ref)\nDone\n`,
      stderr: "remote: error: cannot lock ref 'refs/heads/main': is at 1111111111111111111111111111111111111111 but expected 2222222222222222222222222222222222222222\nerror: failed to push some refs\n",
    };
  });
  const layer = await world.layer("alfa", { git: lost });
  const apply = tick("Alfa voorbereiden");
  const result = await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply });
  expect(result.ok).toBe(true);
  expect(pushes).toBe(2);
  expect(apply.calls).toBe(2);
  expect(await teamFile("taken.md")).toBe("# Taken\n\n- [x] Alfa voorbereiden\n- [x] Beta nakijken\n");
  expect(await clean(layer)).toBe(true);
  expect(await head(layer)).toBe(await onTeam());
}, 20_000);

test("al afgevinkt door een collega: changed, en er wordt niets gestuurd", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS.replace("- [ ] Alfa", "- [x] Alfa") });
  const layer = await world.layer("alfa");
  const before = await onTeam();
  expect(await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply: tick("Alfa voorbereiden") }))
    .toEqual({ ok: false, reason: "changed", problem: null, path: null, line: null });
  expect(await onTeam()).toBe(before);
  expect(await clean(layer)).toBe(true);
}, 20_000);

test("zonder auteur, op een apparaat dat alleen mag lezen of zonder laag: er gaat niets, en de laag wordt niet eens bijgewerkt", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const layer = await world.layer("alfa");
  const before = await onTeam();
  const action: TeamAction = { kind: "todo_done", path: "taken.md", apply: tick("Alfa voorbereiden") };
  const nobody = actions(layer, { author: null });
  expect(await nobody.shareToTeam("alfa", action)).toMatchObject({ ok: false, reason: "author_missing" });
  expect(nobody.refreshed).toEqual([]);
  const reader = actions(layer, { readOnly: true });
  expect(await reader.shareToTeam("alfa", action)).toMatchObject({ ok: false, reason: "read_only" });
  expect(reader.refreshed).toEqual([]);
  expect(await actions(layer).shareToTeam("gamma", action)).toMatchObject({ ok: false, reason: "no_layer" });
  expect(await onTeam()).toBe(before);
}, 20_000);

test("het team is niet bereikbaar: offline, de kloon staat weer op de stand van het team, en niets in Niet gedeeld/", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const unreachable = failing(world.git, (args) => (args[0] === "push" ? fail("ssh: Could not resolve hostname example.invalid: Name or service not known") : null));
  const layer = await world.layer("alfa", { git: unreachable });
  const before = await onTeam();
  const result = await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply: tick("Alfa voorbereiden") });
  expect(result).toEqual({ ok: false, reason: "offline", problem: null, path: null, line: null });
  expect(await onTeam()).toBe(before);
  expect(await head(layer)).toBe(before);
  expect(await clean(layer)).toBe(true);
  expect(existsSync(join(layer.werkmap, "Niet gedeeld"))).toBe(false);
  expect(existsSync(join(layer.werkmap, "_bewaard"))).toBe(false);
  layer.sync.dispose();
}, 20_000);

test("een geheim in onze inhoud: refused/secret met pad en regel, en er gaat niets; een geheim elders in de tekst van een collega houdt ons vinkje niet tegen (M3)", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const layer = await world.layer("alfa");
  const before = await onTeam();
  const fake = `sk-${"NEP".repeat(10)}`;
  const ours = await actions(layer).shareToTeam("alfa", { kind: "todo_shared", path: "taken.md", apply: (current) => `${current ?? ""}- [ ] sleutel ${fake}\n` });
  expect(ours).toEqual({ ok: false, reason: "refused", problem: "secret", path: "taken.md", line: 5 });
  expect(await onTeam()).toBe(before);
  await world.seed({ "taken.md": `${TASKS}- [ ] sleutel van een collega ${fake}\n` }, "collega");
  const theirs = await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "taken.md", apply: tick("Alfa voorbereiden") });
  expect(theirs.ok).toBe(true);
  expect(await teamFile("taken.md")).toBe(`# Taken\n\n- [x] Alfa voorbereiden\n- [ ] Beta nakijken\n- [ ] sleutel van een collega ${fake}\n`);
  expect(await clean(layer)).toBe(true);
}, 20_000);

/** Ticks the first open to-do of `content` on the team, as Vandaag does: by the whole line, nothing else changes. */
async function tickIn(content: string) {
  world = await createWorld();
  await world.seed({ "taken.md": content });
  const layer = await world.layer("alfa");
  const before = await teamCount();
  const result = await actions(layer).shareToTeam("alfa", {
    kind: "todo_done", path: "taken.md",
    apply: (current) => (current === null ? { skip: "changed" } : current.replace(/- \[ \]/, "- [x]")),
  });
  return { result, after: await teamFile("taken.md"), commits: (await teamCount()) - before };
}

test("toetst bij afvinken alleen de regel die verandert: een spatie aan het eind, een codeblok voor Obsidian, een sleutel of een onzichtbaar teken elders houdt het niet tegen (M3)", async () => {
  const fake = `sk-${"NEP".repeat(10)}`;
  for (const content of [
    "# Taken\n\n- [ ] Bel de leverancier \n",
    "# Taken\n\n- [ ] Bel de leverancier\t\n",
    "# Taken\n\n- [ ] Bel\u00a0de leverancier\n",
    "# Taken\n\n- [ ] Bel de leverancier\n\n```dataviewjs\ndv.list([1])\n```\n",
    `# Taken\n\n- [ ] Bel de leverancier\n\nsleutel ${fake}\n`,
    "# Taken\n\n- [ ] Bel de leverancier\n- [ ] Ander\u200bding\n",
    "# Taken\r\n\r\n- [ ] Bel de leverancier\r\n- [ ] Twee\r\n",
  ]) {
    const { result, after, commits } = await tickIn(content);
    expect([JSON.stringify(content), result.ok, commits]).toEqual([JSON.stringify(content), true, 1]);
    expect(after).toBe(content.replace("- [ ]", "- [x]"));
    await world.dispose();
  }
}, 20_000);

test("wat een actie zelf toevoegt wordt wel getoetst: een eigen onzichtbaar teken of witruimte geeft hidden_characters met de regel, code voor Obsidian content (M3)", async () => {
  world = await createWorld();
  await world.seed({ "taken.md": TASKS });
  const layer = await world.layer("alfa");
  const before = await onTeam();
  const add = (line: string) => actions(layer).shareToTeam("alfa", { kind: "todo_shared", path: "taken.md", apply: (current) => `${current ?? ""}${line}\n` });
  expect(await add("- [ ] Onzichtbaar\u200bteken")).toEqual({ ok: false, reason: "refused", problem: "hidden_characters", path: "taken.md", line: 5 });
  expect(await add("- [ ] Spatie aan het eind ")).toEqual({ ok: false, reason: "refused", problem: "hidden_characters", path: "taken.md", line: 5 });
  expect(await add("- [ ] Harde\u00a0spatie")).toEqual({ ok: false, reason: "refused", problem: "hidden_characters", path: "taken.md", line: 5 });
  expect(await add("- [ ] Code `$= dv.el('b', 'x')`")).toEqual({ ok: false, reason: "refused", problem: "content", path: "taken.md", line: null });
  expect(await onTeam()).toBe(before);
}, 20_000);

test("een pad dat de padregel weigert (A1): refused/unsafe_path, en apply wordt niet aangeroepen", async () => {
  world = await createWorld();
  await world.seed({ "harness/taken.md": TASKS });
  const layer = await world.layer("alfa");
  const apply = tick("Alfa voorbereiden");
  expect(await actions(layer).shareToTeam("alfa", { kind: "todo_done", path: "harness/taken.md", apply }))
    .toEqual({ ok: false, reason: "refused", problem: "unsafe_path", path: "harness/taken.md", line: null });
  expect(apply.calls).toBe(0);
}, 20_000);

test("terugzetten: een collega die pusht ná de controle op seen geeft note_changed, en er gaat niets van ons", async () => {
  world = await createWorld();
  await world.seed({ "notities/plan.md": "# Plan\n\nEerste versie.\n" });
  await world.seed({ "notities/plan.md": "# Plan\n\nTweede versie.\n" }, "Tweede versie");
  const layer = await world.layer("alfa");
  const commit = await onTeam();
  const push = colleague(world.root, world.url);
  const team = actions(layer, {
    refresh: async () => {
      // The check of the route is done; the colleague is first before ours goes.
      push("notities/plan.md", () => "# Plan\n\nDerde versie, van een collega.\n");
      await layer.sync.prepareTurn();
    },
  });
  const answer = await restoreSharedNote({
    layer: () => layer.sync,
    share: (action) => team.shareToTeam("alfa", action),
  }, { commit, path: "notities/plan.md", seen: commit });
  // The layer is brought up to date once, by the action.
  expect(team.refreshed).toEqual(["alfa"]);
  expect(answer).toEqual({ status: 409, body: { code: "note_changed", message: "Not restored: changed." } });
  expect(await teamFile("notities/plan.md")).toBe("# Plan\n\nDerde versie, van een collega.\n");
  expect((await world.git.ok(["log", "-1", "--format=%an", "main"], { cwd: world.bare })).trim()).toBe("Een collega");
  expect(await clean(layer)).toBe(true);
}, 20_000);
