import { afterEach, expect, test } from "bun:test";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { PROJECTS_FOLDER } from "@bonzaiwork/policy";

import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks, type SessionActivity } from "../src/server-hooks.ts";
import { createWorld, type World } from "./world.ts";

/**
 * Delen op verzoek, fase 6 (uitwerking §3): the two histories of a project, `mine`, restoring a note in the shared
 * layer and the projects for Vandaag, through the real routes, with a bare repository as the team.
 */
let world: World;
let hooks: BrainsServerHooks;
afterEach(async () => {
  hooks?.stop();
  await world?.dispose();
});

type FakeHost = BrainsHost & { workspaceList: Array<{ id: string; path: string }>; emit(activity: SessionActivity): void };

function fakeHost(): FakeHost {
  const listeners = new Set<(activity: SessionActivity) => void>();
  const running = new Map<string, Set<string>>();
  const host: FakeHost = {
    port: 4242, engineConfigDirectory: "/engine/config", readOnly: false, workspaceList: [],
    updateEngineMcp: async () => true,
    setEngineGlobalContext: async () => {},
    workspaces: () => host.workspaceList,
    reloadEngineProviders: async () => {},
    onSessionActivity: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    runningSessions: async (workspaceId) => [...running.get(workspaceId) ?? []],
    followSessions: async () => true,
    sessionInfo: async (id) => ({ id, title: "Een chat", parentId: null }),
    log: () => {},
    emit: (activity) => {
      const chats = running.get(activity.workspaceId) ?? new Set<string>();
      if (activity.state === "running") chats.add(activity.sessionId);
      else chats.delete(activity.sessionId);
      running.set(activity.workspaceId, chats);
      for (const listener of listeners) listener(activity);
    },
  };
  return host;
}

async function call(path: string, init: { method?: string; body?: unknown } = {}): Promise<{ status: number; body: Record<string, unknown> }> {
  const method = init.method ?? "GET";
  const bare = path.split("?")[0];
  const route = hooks.routes.find((candidate) => candidate.method === method && new RegExp(`^${candidate.path.replace(/:[a-zA-Z]+/g, "[^/]+")}$`).test(bare));
  if (!route) throw new Error(`no route ${method} ${path}`);
  const names = [...route.path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1]);
  const values = new RegExp(`^${route.path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`).exec(bare)?.slice(1) ?? [];
  const params = Object.fromEntries(names.map((name, index) => [name, values[index]]));
  const response = await route.handle(new Request(`http://local${path}`, { method, ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }) }), params);
  return { status: response.status, body: await response.json() };
}

const until = async (check: () => Promise<boolean> | boolean, label: string) => {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    if (await check()) return;
    await Bun.sleep(20);
  }
  throw new Error(`timed out: ${label}`);
};

type Entry = { commit: string; author: string; title: string; files: string[]; created: string[] | null; mine: boolean; kind: unknown };
const entriesOf = (body: Record<string, unknown>): Entry[] => {
  const listed: unknown = body.entries;
  if (!Array.isArray(listed)) throw new Error("no entries");
  return listed.map((entry: unknown): Entry => {
    const field = (key: string): unknown => (typeof entry === "object" && entry !== null ? Reflect.get(entry, key) : undefined);
    const files = field("files");
    const created = field("created");
    return {
      commit: String(field("commit")), author: String(field("author")), title: String(field("title")),
      files: Array.isArray(files) ? files.map(String) : [], created: Array.isArray(created) ? created.map(String) : null, mine: field("mine") === true, kind: field("kind"),
    };
  });
};
const teamCount = async () => Number((await world.git.ok(["rev-list", "--count", "main"], { cwd: world.bare })).trim());
const onTeam = async () => (await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim();
const teamFile = async (path: string) => {
  const shown = await world.git.run(["show", `main:${path}`], { cwd: world.bare });
  return shown.exitCode === 0 ? shown.stdout : null;
};

/** A commit on the team by someone with this name and e-mail, outside BonzaiWork. */
async function commitAs(name: string, email: string, files: Record<string, string>, message: string): Promise<void> {
  const scratch = join(world.root, "als");
  await rm(scratch, { recursive: true, force: true });
  await world.git.ok(["clone", "-q", world.url, scratch], { cwd: world.root });
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(scratch, path)), { recursive: true });
    await writeFile(join(scratch, path), content);
  }
  await world.git.ok(["add", "-A"], { cwd: scratch });
  await world.git.ok(["commit", "-q", "-m", message], { cwd: scratch, config: { "user.name": name, "user.email": email } });
  await world.git.ok(["push", "-q", "origin", "HEAD:refs/heads/main"], { cwd: scratch });
}

const PLAN_ONE = "# Plan\n\nEerste versie.\n";
const PLAN_TWO = "# Plan\n\nTweede versie.\n";

/** A personal brain, the projects Alfa (with a shared layer) and Beta (without), and the author set. No chat runs. */
async function started() {
  world = await createWorld();
  await world.seed({ "notities/plan.md": PLAN_ONE, "taken.md": "# Taken\n" });
  // A git that cannot reach the team to send while `offline` exists, as without a network.
  const bin = join(world.root, "bin");
  await mkdir(bin, { recursive: true });
  const real = Bun.which("git") ?? "git";
  await writeFile(join(bin, "git"), `#!/bin/sh\nfor arg in "$@"; do\n  if [ "$arg" = push ] && [ -e "${join(world.root, "offline")}" ]; then echo "ssh: Could not resolve hostname example.invalid: Name or service not known" >&2; exit 128; fi\ndone\nexec "${real}" "$@"\n`, { mode: 0o755 });
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, environment: { PATH: `${bin}:${process.env.PATH ?? ""}`, HOME: world.root } });
  const host = fakeHost();
  await hooks.start(host);
  expect((await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Gebruiker", email: "gebruiker@example.invalid" } })).status).toBe(200);
  const personal = join(world.root, "Mijn agent");
  await mkdir(personal, { recursive: true });
  host.workspaceList = [{ id: "ws_mijn", path: personal }];
  expect((await call("/bonzaiwork/brains/ws_mijn", { method: "PUT", body: { kind: "personal" } })).status).toBe(200);
  for (const [id, name] of [["ws_alfa", "Alfa"], ["ws_beta", "Beta"]]) {
    const made = await call("/bonzaiwork/brains/project-folder", { method: "POST", body: { name } });
    host.workspaceList = [...host.workspaceList, { id, path: String(made.body.folderPath) }];
  }
  const job = await call("/bonzaiwork/brains/ws_alfa/shared", { method: "POST", body: { url: world.url } });
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${String(job.body.jobId)}`)).body.state === "done", "shared layer");
  return { host, personal, clone: join(world.root, "state-app", "shared", "ws_alfa") };
}

const sharedHistory = async () => {
  await hooks.personalAccess.refresh("ws_alfa");
  const listed = await call("/bonzaiwork/brains/ws_alfa/history?layer=shared");
  expect(listed.status).toBe(200);
  return entriesOf(listed.body);
};

test("de eigen geschiedenis van een project: alleen commits die zijn map raakten, met alleen de bestanden daaronder", async () => {
  const { personal } = await started();
  await writeFile(join(personal, PROJECTS_FOLDER, "Alfa", "Notitie.md"), "# Alfa\n");
  await writeFile(join(personal, PROJECTS_FOLDER, "Beta", "Notitie.md"), "# Beta\n");
  await hooks.todayAccess.changed("ws_mijn");
  const both = entriesOf((await call("/bonzaiwork/brains/ws_mijn/history")).body)[0];
  expect(both.files).toEqual(expect.arrayContaining(["10 Projects/Alfa/Notitie.md", "10 Projects/Beta/Notitie.md"]));
  await writeFile(join(personal, PROJECTS_FOLDER, "Beta", "Notitie.md"), "# Beta, gewijzigd\n");
  await hooks.todayAccess.changed("ws_mijn");
  const betaOnly = entriesOf((await call("/bonzaiwork/brains/ws_mijn/history")).body)[0];
  expect(betaOnly.commit).not.toBe(both.commit);
  const own = await call("/bonzaiwork/brains/ws_alfa/history?layer=own");
  expect(own.status).toBe(200);
  const entries = entriesOf(own.body);
  expect(entries.map((entry) => entry.commit)).toContain(both.commit);
  expect(entries.map((entry) => entry.commit)).not.toContain(betaOnly.commit);
  for (const entry of entries) {
    expect(entry.files.length).toBeGreaterThan(0);
    for (const file of entry.files) expect(file.startsWith("10 Projects/Alfa/")).toBe(true);
    expect(entry.mine).toBe(true);
  }
  // The personal brain's own id: its whole history, as before; `layer` does nothing there.
  expect(entriesOf((await call("/bonzaiwork/brains/ws_mijn/history?layer=own")).body)[0].commit).toBe(betaOnly.commit);
}, 20_000);

test("een project zonder laag: eigen werkt, gedeeld geeft 409 not_shared; onbekend is 404 en een andere laag 400", async () => {
  const { personal } = await started();
  await writeFile(join(personal, PROJECTS_FOLDER, "Beta", "Notitie.md"), "# Beta\n");
  await hooks.todayAccess.changed("ws_mijn");
  const own = await call("/bonzaiwork/brains/ws_beta/history?layer=own");
  expect(own.status).toBe(200);
  expect(entriesOf(own.body).length).toBeGreaterThan(0);
  expect(await call("/bonzaiwork/brains/ws_beta/history?layer=shared")).toMatchObject({ status: 409, body: { code: "not_shared" } });
  expect(await call("/bonzaiwork/brains/ws_beta/history")).toMatchObject({ status: 409, body: { code: "not_shared" } });
  expect(await call("/bonzaiwork/brains/ws_gamma/history")).toMatchObject({ status: 404, body: { code: "brain_not_found" } });
  expect(await call("/bonzaiwork/brains/ws_alfa/history?layer=alles")).toMatchObject({ status: 400, body: { code: "invalid_layer" } });
}, 20_000);

test("de gedeelde geschiedenis: mine vergelijkt op e-mailadres (ook bij een andere naam), en er staat geen adres in het antwoord", async () => {
  await started();
  await commitAs("Een andere naam", "GEBRUIKER@example.invalid", { "notities/van-mij.md": "# Van mij\n" }, "Van mij, elders");
  await commitAs("Een collega", "collega@example.invalid", { "notities/van-collega.md": "# Collega\n" }, "Van een collega");
  const entries = await sharedHistory();
  expect(entries.slice(0, 2).map((entry) => [entry.title, entry.author, entry.mine])).toEqual([
    ["Van een collega", "Een collega", false],
    ["Van mij, elders", "Een andere naam", true],
  ]);
  const listed = await call("/bonzaiwork/brains/ws_alfa/history");
  expect(JSON.stringify(listed.body)).not.toContain("@");
  expect(JSON.stringify(listed.body)).not.toContain("email");
}, 20_000);

test("terugzetten in de gedeelde laag: de versie van vóór de commit, in één commit met de vaste titel en de ingestelde auteur", async () => {
  const { clone } = await started();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_TWO }, "Plan bijgewerkt");
  const [top] = await sharedHistory();
  expect(top.title).toBe("Plan bijgewerkt");
  // A commit of the team with its own title has no kind: the app shows the title as it is (fase 7, B1.5).
  expect(top.kind).toBeNull();
  const before = await teamCount();
  const restored = await call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit: top.commit, path: "notities/plan.md", seen: top.commit } });
  expect(restored).toEqual({ status: 200, body: { commit: await onTeam() } });
  expect(await teamCount()).toBe(before + 1);
  expect(await teamFile("notities/plan.md")).toBe(PLAN_ONE);
  expect((await world.git.ok(["log", "-1", "--format=%an|%ae|%s", "main"], { cwd: world.bare })).trim()).toBe("Gebruiker|gebruiker@example.invalid|Notitie teruggezet");
  expect((await world.git.ok(["diff-tree", "-r", "--name-only", "--no-commit-id", "main"], { cwd: world.bare })).trim()).toBe("notities/plan.md");
  expect(await readFile(join(clone, "notities/plan.md"), "utf8")).toBe(PLAN_ONE);
  const [latest] = await sharedHistory();
  expect([latest.title, latest.mine]).toEqual(["Notitie teruggezet", true]);
  // The fixed title of an action has its kind, so that the app makes the line itself with the note's name (B1.5, A34).
  expect([latest.kind, latest.files]).toEqual(["note_restored", ["notities/plan.md"]]);
}, 20_000);

test("terugzetten: een wijziging na seen geeft note_changed, en er gaat niets; een wijziging aan iets anders niet", async () => {
  await started();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_TWO }, "Plan bijgewerkt");
  const [seen] = await sharedHistory();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": "# Plan\n\nDerde versie.\n" }, "Nog eens");
  await sharedHistory();
  const before = await onTeam();
  expect(await call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit: seen.commit, path: "notities/plan.md", seen: seen.commit } }))
    .toMatchObject({ status: 409, body: { code: "note_changed" } });
  expect(await onTeam()).toBe(before);
  // After what was seen, only another note changed: that is no reason to stop.
  const [now] = await sharedHistory();
  await commitAs("Een collega", "collega@example.invalid", { "notities/ander.md": "# Ander\n" }, "Iets anders");
  await sharedHistory();
  expect((await call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit: now.commit, path: "notities/plan.md", seen: now.commit } })).status).toBe(200);
  expect(await teamFile("notities/plan.md")).toBe(PLAN_TWO);
}, 20_000);

test("terugzetten: niets vóór de commit geeft would_remove, een geweigerd pad refused_path, en de verzoeken die niet kloppen", async () => {
  await started();
  await commitAs("Een collega", "collega@example.invalid", { "notities/nieuw.md": "# Nieuw\n" }, "Nieuwe notitie");
  const [created] = await sharedHistory();
  const restore = (body: unknown, project = "ws_alfa") => call(`/bonzaiwork/brains/${project}/shared/restore`, { method: "POST", body });
  const before = await onTeam();
  expect(created.created).toEqual(["notities/nieuw.md"]);
  expect(await restore({ commit: created.commit, path: "notities/nieuw.md", seen: created.commit })).toMatchObject({ status: 409, body: { code: "would_remove" } });
  await commitAs("Een collega", "collega@example.invalid", { "AGENTS.md": "# Team, gewijzigd\n" }, "Instructies gewijzigd");
  const [instructions] = await sharedHistory();
  expect(await restore({ commit: instructions.commit, path: "AGENTS.md", seen: instructions.commit })).toMatchObject({ status: 409, body: { code: "refused_path" } });
  const after = await onTeam();
  expect(after).not.toBe(before);
  expect(await restore({ commit: "0".repeat(40), path: "notities/plan.md", seen: instructions.commit })).toMatchObject({ status: 404, body: { code: "commit_not_found" } });
  expect(await restore({ commit: instructions.commit, path: "notities/plan.md" })).toMatchObject({ status: 400, body: { code: "invalid_body" } });
  expect(await restore({ commit: instructions.commit, path: "../plan.md", seen: instructions.commit })).toMatchObject({ status: 409, body: { code: "refused_path" } });
  expect(await restore({ commit: instructions.commit, path: "notities/plan.md", seen: instructions.commit }, "ws_beta")).toMatchObject({ status: 409, body: { code: "not_shared" } });
  expect(await onTeam()).toBe(after);
}, 20_000);

test("created: de paden die een wijziging nieuw maakte, ook de nieuwe naam bij een andere naam; precies daar geeft terugzetten would_remove", async () => {
  await started();
  const restore = (commit: string, path: string, seen: string) => call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit, path, seen } });
  await commitAs("Een collega", "collega@example.invalid", { "notities/nieuw.md": "# Nieuw\n", "notities/plan.md": PLAN_TWO }, "Nieuw en bijgewerkt");
  const [both] = await sharedHistory();
  expect([[...both.files].sort(), both.created]).toEqual([["notities/nieuw.md", "notities/plan.md"], ["notities/nieuw.md"]]);
  expect(await restore(both.commit, "notities/nieuw.md", both.commit)).toMatchObject({ status: 409, body: { code: "would_remove" } });
  // Another name for the same note: at the new name there was nothing before.
  const scratch = join(world.root, "hernoemen");
  await world.git.ok(["clone", "-q", world.url, scratch], { cwd: world.root });
  await world.git.ok(["mv", "notities/nieuw.md", "notities/hernoemd.md"], { cwd: scratch });
  await world.git.ok(["commit", "-q", "-m", "Andere naam"], { cwd: scratch, config: { "user.name": "Een collega", "user.email": "collega@example.invalid" } });
  await world.git.ok(["push", "-q", "origin", "HEAD:refs/heads/main"], { cwd: scratch });
  const [renamed] = await sharedHistory();
  expect(renamed.files).toContain("notities/hernoemd.md");
  expect(renamed.created).toEqual(["notities/hernoemd.md"]);
  expect(await restore(renamed.commit, "notities/hernoemd.md", renamed.commit)).toMatchObject({ status: 409, body: { code: "would_remove" } });
  // A note the change did not make new goes back.
  expect((await restore(both.commit, "notities/plan.md", renamed.commit)).status).toBe(200);
  const [restored] = await sharedHistory();
  expect([restored.kind, restored.created]).toEqual(["note_restored", []]);
}, 20_000);

test("terugzetten: alleen een wijziging met één ouder die deze notitie raakte; staat de notitie al zo, dan nothing_to_restore (M5)", async () => {
  await started();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_TWO }, "Plan bijgewerkt");
  const [planChange] = await sharedHistory();
  await commitAs("Een collega", "collega@example.invalid", { "notities/ander.md": "# Ander\n" }, "Iets anders");
  const [other] = await sharedHistory();
  const restore = (commit: string, seen: string) => call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit, path: "notities/plan.md", seen } });
  const before = await onTeam();
  // A change that did not touch this note would put back a version from before a later change of it.
  expect(await restore(other.commit, other.commit)).toMatchObject({ status: 404, body: { code: "commit_not_found" } });
  // A merge: which side would go back is not what the user chose.
  const scratch = join(world.root, "samenvoegen");
  await rm(scratch, { recursive: true, force: true });
  await world.git.ok(["clone", "-q", world.url, scratch], { cwd: world.root });
  const as = { "user.name": "Een collega", "user.email": "collega@example.invalid" };
  await world.git.ok(["checkout", "-q", "-b", "zij", `${planChange.commit}~1`], { cwd: scratch });
  await writeFile(join(scratch, "notities/plan.md"), "# Plan\n\nVan de zijtak.\n");
  await world.git.ok(["commit", "-q", "-am", "Zijtak"], { cwd: scratch, config: as });
  await world.git.ok(["checkout", "-q", "main"], { cwd: scratch });
  await world.git.run(["merge", "-q", "--no-edit", "-X", "ours", "zij"], { cwd: scratch, config: as });
  await world.git.ok(["push", "-q", "origin", "HEAD:refs/heads/main"], { cwd: scratch });
  const [merge] = await sharedHistory();
  expect(merge.title).toContain("Merge");
  expect(await restore(merge.commit, merge.commit)).toMatchObject({ status: 404, body: { code: "commit_not_found" } });
  expect(await onTeam()).not.toBe(before);
  const afterMerge = await onTeam();
  // The note stands as it was before the change already: nothing to restore, and no commit of someone else as answer.
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_ONE }, "Plan terug");
  const [back] = await sharedHistory();
  const top = await onTeam();
  expect(top).not.toBe(afterMerge);
  expect(await restore(planChange.commit, back.commit)).toMatchObject({ status: 409, body: { code: "nothing_to_restore" } });
  expect(await onTeam()).toBe(top);
}, 20_000);

test("terugzetten beslist nothing_to_restore op de tekst van het team na het bijwerken, niet op een kloon die achterloopt (N3)", async () => {
  await started();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_TWO }, "Plan bijgewerkt");
  const [planChange] = await sharedHistory();
  const restore = (seen: string) => call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit: planChange.commit, path: "notities/plan.md", seen } });
  // The team put the note back meanwhile; the clone does not know yet: the note is already as it was.
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_ONE }, "Plan terug");
  const top = await onTeam();
  expect(await restore(planChange.commit)).toMatchObject({ status: 409, body: { code: "nothing_to_restore" } });
  expect(await onTeam()).toBe(top);
  // The clone says "already so", but the team changed the note after that: that is a change, not nothing to do.
  const [back] = await sharedHistory();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": "# Plan\n\nDerde versie.\n" }, "Nog eens");
  const third = await onTeam();
  expect(await restore(back.commit)).toMatchObject({ status: 409, body: { code: "note_changed" } });
  expect(await onTeam()).toBe(third);
}, 20_000);

test("terugzetten toetst de hele oude versie, maar witruimte aan het eind van een regel die het team zo had houdt haar niet tegen (M3)", async () => {
  await started();
  const fake = `sk-${"NEP".repeat(10)}`;
  await commitAs("Een collega", "collega@example.invalid", { "notities/adres.md": "# Adres\n\nStraat 1  \nPlaats\n", "notities/oud.md": `# Oud\n\nsleutel ${fake}\n`, "notities/code.md": "# Code\n\n```dataviewjs\ndv.list([1])\n```\n" }, "Eerste versies");
  await commitAs("Een collega", "collega@example.invalid", { "notities/adres.md": "# Adres\n\nStraat 2\nPlaats\n", "notities/oud.md": "# Oud\n\nschoon\n", "notities/code.md": "# Code\n\nschoon\n" }, "Opgeschoond");
  const [top] = await sharedHistory();
  const restore = (path: string) => call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit: top.commit, path, seen: top.commit } });
  expect(await restore("notities/oud.md")).toMatchObject({ status: 409, body: { code: "refused_secret" } });
  expect(await restore("notities/code.md")).toMatchObject({ status: 409, body: { code: "refused_content" } });
  expect((await restore("notities/adres.md")).status).toBe(200);
  expect(await teamFile("notities/adres.md")).toBe("# Adres\n\nStraat 1  \nPlaats\n");
}, 20_000);

test("terugzetten zonder verbinding: 503 offline, de kloon staat op de stand van het team en de lijst van voorstellen is leeg", async () => {
  const { clone } = await started();
  await commitAs("Een collega", "collega@example.invalid", { "notities/plan.md": PLAN_TWO }, "Plan bijgewerkt");
  const [top] = await sharedHistory();
  await writeFile(join(world.root, "offline"), "");
  const before = await onTeam();
  expect(await call("/bonzaiwork/brains/ws_alfa/shared/restore", { method: "POST", body: { commit: top.commit, path: "notities/plan.md", seen: top.commit } }))
    .toMatchObject({ status: 503, body: { code: "offline" } });
  expect(await onTeam()).toBe(before);
  expect((await world.git.ok(["rev-parse", "HEAD"], { cwd: clone })).trim()).toBe(before);
  expect((await world.git.ok(["status", "--porcelain", "--untracked-files=all"], { cwd: clone }))).toBe("");
  expect(await readFile(join(clone, "notities/plan.md"), "utf8")).toBe(PLAN_TWO);
  expect((await call("/bonzaiwork/brains/shares")).body.shares).toEqual([]);
}, 20_000);

test("terugzetten in het persoonlijke brein werkt nog als voorheen (H2)", async () => {
  const { personal } = await started();
  const note = join(personal, PROJECTS_FOLDER, "Alfa", "Notitie.md");
  await writeFile(note, "# Eerst\n");
  await hooks.todayAccess.changed("ws_mijn");
  await writeFile(note, "# Daarna\n");
  await hooks.todayAccess.changed("ws_mijn");
  const [latest, first] = entriesOf((await call("/bonzaiwork/brains/ws_alfa/history?layer=own")).body);
  // The change that made the note has it in `created`: restoring to before it would remove it (fase 7).
  expect([latest.files, latest.created]).toEqual([["10 Projects/Alfa/Notitie.md"], []]);
  expect([first.files, first.created]).toEqual([["10 Projects/Alfa/Notitie.md"], ["10 Projects/Alfa/Notitie.md"]]);
  expect((await call("/bonzaiwork/brains/ws_mijn/restore", { method: "POST", body: { commit: latest.commit, path: "10 Projects/Alfa/Notitie.md" } })).status).toBe(200);
  expect(await readFile(note, "utf8")).toBe("# Eerst\n");
  // The note's name in the title, and the kind with the path in `files` (fase 7, A34, B1.5).
  const [restoredEntry] = entriesOf((await call("/bonzaiwork/brains/ws_mijn/history")).body);
  expect([restoredEntry.title, restoredEntry.kind, restoredEntry.files]).toEqual(["Notitie teruggezet", "note_restored", ["10 Projects/Alfa/Notitie.md"]]);
  // The shared layer only receives through its own route.
  expect(await call("/bonzaiwork/brains/ws_alfa/restore", { method: "POST", body: { commit: latest.commit, path: "notities/plan.md" } })).toMatchObject({ status: 409, body: { code: "receive_only" } });
}, 20_000);

test("todayAccess: projects geeft projecten met en zonder laag, projectOfSession het project van een chat", async () => {
  const { host } = await started();
  expect(await hooks.todayAccess.projects()).toEqual([
    { id: "ws_alfa", name: "Alfa", folder: "10 Projects/Alfa", shared: true },
    { id: "ws_beta", name: "Beta", folder: "10 Projects/Beta", shared: false },
  ]);
  host.emit({ workspaceId: "ws_beta", sessionId: "ses_beta", state: "running" });
  host.emit({ workspaceId: "ws_alfa", sessionId: "ses_alfa", state: "running" });
  host.emit({ workspaceId: "ws_mijn", sessionId: "ses_mijn", state: "running" });
  expect(await hooks.todayAccess.projectOfSession("ses_beta")).toBe("ws_beta");
  expect(await hooks.todayAccess.projectOfSession("ses_alfa")).toBe("ws_alfa");
  expect(await hooks.todayAccess.projectOfSession("ses_mijn")).toBeNull();
  expect(await hooks.todayAccess.projectOfSession("ses_onbekend")).toBeNull();
}, 20_000);
