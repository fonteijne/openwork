import { afterEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks, type SessionActivity } from "@bonzaiwork/brains";
import { createTodayHooks, type TodayHooks, type TodayHost } from "@bonzaiwork/today";

/**
 * Delen op verzoek, fase 6 (M7): the real Vandaag on the real brains, as server-hooks.ts puts them together, against a
 * bare repository as the team. Through HTTP: ticking a to-do of the team, sharing an own to-do with its preview and
 * version, and the AI adding a to-do in a chat of a project.
 */
let root: string;
let brains: BrainsServerHooks | null = null;
let today: TodayHooks | null = null;
afterEach(async () => {
  today?.stop();
  brains?.stop();
  today = null;
  brains = null;
  await rm(root, { recursive: true, force: true });
});

const TEAM = "teamlid@example.invalid";

function git(args: readonly string[], cwd: string, email = TEAM): string {
  const done = Bun.spawnSync(["git", "-c", "user.name=Een collega", "-c", `user.email=${email}`, ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  if (done.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${done.stderr.toString()}`);
  return done.stdout.toString();
}

type Host = BrainsHost & TodayHost & { workspaceList: Array<{ id: string; path: string }>; mcp: Array<Record<string, Record<string, unknown> | null>>; emit(activity: SessionActivity): void };

function fakeHost(): Host {
  const listeners = new Set<(activity: SessionActivity) => void>();
  const running = new Map<string, Set<string>>();
  const host: Host = {
    port: 4242, engineConfigDirectory: "/engine/config", readOnly: false, workspaceList: [], mcp: [],
    updateEngineMcp: async (servers) => { host.mcp.push(servers); return true; },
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

const field = (value: unknown, key: string): unknown => (typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined);

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; body: unknown }> {
  const routes = [...(today?.routes ?? []), ...(brains?.routes ?? [])];
  const bare = path.split("?")[0] ?? path;
  const pattern = (route: { path: string }) => new RegExp(`^${route.path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`);
  const route = routes.find((candidate) => candidate.method === method && pattern(candidate).test(bare));
  if (!route) throw new Error(`no route ${method} ${path}`);
  const names = [...route.path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1] ?? "");
  const values = pattern(route).exec(bare)?.slice(1) ?? [];
  const params = Object.fromEntries(names.map((name, index) => [name, decodeURIComponent(values[index] ?? "")]));
  const response = await route.handle(new Request(`http://local${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), params);
  return { status: response.status, body: await response.json().catch(() => null) };
}

const until = async (check: () => Promise<boolean>, label: string) => {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    if (await check()) return;
    await Bun.sleep(20);
  }
  throw new Error(`timed out: ${label}`);
};

async function started() {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-team-actions-"));
  const bare = join(root, "team.git");
  git(["init", "-q", "--bare", "-b", "main", bare], root);
  const seed = join(root, "seed");
  git(["clone", "-q", bare, seed], root);
  const files: Record<string, string> = {
    "_system/Registry.md": "# Registry\n",
    "AGENTS.md": "# Team\n",
    "team.md": "- @gebruiker: Gebruiker <gebruiker@example.invalid>\n- @collega: Een collega <collega@example.invalid>\n",
    "taken.md": "# Taken\n\n- [ ] Offerte nalopen @collega\n- [ ] Planning rondsturen @gebruiker\n",
  };
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(seed, path)), { recursive: true });
    await writeFile(join(seed, path), content);
  }
  git(["add", "-A"], seed);
  git(["commit", "-q", "-m", "Begin"], seed);
  git(["push", "-q", "origin", "HEAD:refs/heads/main"], seed);

  const state = join(root, "state");
  const environment = { PATH: process.env.PATH ?? "", HOME: root };
  brains = createBrainsServerHooks({ stateDirectory: join(state, "brains"), allowFileProtocol: true, quietMs: 50, environment });
  today = createTodayHooks({ brains: brains.todayAccess, stateDirectory: join(state, "today"), environment, reconcileEveryMs: 3_600_000, permissionPollMs: 3_600_000 });
  const host = fakeHost();
  await brains.start(host);
  await today.start(host);
  expect((await call("PUT", "/bonzaiwork/brains/settings", { name: "Gebruiker", email: "gebruiker@example.invalid" })).status).toBe(200);
  const personal = join(root, "Mijn agent");
  await mkdir(personal, { recursive: true });
  host.workspaceList = [{ id: "ws_mijn", path: personal }];
  expect((await call("PUT", "/bonzaiwork/brains/ws_mijn", { kind: "personal" })).status).toBe(200);
  const made = await call("POST", "/bonzaiwork/brains/project-folder", { name: "Alfa" });
  const werkmap = String(field(made.body, "folderPath"));
  host.workspaceList = [...host.workspaceList, { id: "ws_alfa", path: werkmap }];
  const job = await call("POST", "/bonzaiwork/brains/ws_alfa/shared", { url: `file://${bare}` });
  await until(async () => field((await call("GET", `/bonzaiwork/brains/jobs/${String(field(job.body, "jobId"))}`)).body, "state") === "done", "shared layer");
  expect((await call("PUT", "/bonzaiwork/today/settings", { enabled: true })).status).toBe(200);
  const team = {
    count: () => Number(git(["rev-list", "--count", "main"], bare).trim()),
    file: (path: string) => git(["show", `main:${path}`], bare),
    last: () => git(["log", "-1", "--format=%an|%ae|%s", "main"], bare).trim(),
    paths: () => git(["diff-tree", "-r", "--name-only", "--no-commit-id", "main"], bare).trim(),
  };
  return { host, werkmap, team };
}

type Item = { id: string; text: string; layer: string; done: boolean };
const items = async (): Promise<Item[]> => {
  const listed = field((await call("GET", "/bonzaiwork/today/todos")).body, "items");
  return (Array.isArray(listed) ? listed : []).map((entry: unknown) => ({ id: String(field(entry, "id")), text: String(field(entry, "text")), layer: String(field(entry, "layer")), done: field(entry, "done") === true }));
};
const named = async (text: string, layer: string): Promise<Item> => {
  const found = (await items()).find((item) => item.text === text && item.layer === layer);
  if (!found) throw new Error(`no ${layer} to-do ${text}`);
  return found;
};

test("een taak van het team afvinken via HTTP geeft één commit bij het team met de vaste titel, met alleen taken.md", async () => {
  const { team } = await started();
  const before = team.count();
  const todo = await named("Offerte nalopen", "shared");
  const done = await call("POST", `/bonzaiwork/today/todos/${todo.id}/done`, { done: true });
  expect(done.status).toBe(200);
  expect(team.count()).toBe(before + 1);
  expect(team.last()).toBe("Gebruiker|gebruiker@example.invalid|Taak afgevinkt");
  expect(team.paths()).toBe("taken.md");
  expect(team.file("taken.md")).toBe("# Taken\n\n- [x] Offerte nalopen @collega\n- [ ] Planning rondsturen @gebruiker\n");
}, 20_000);

test("een eigen taak delen: de voorvertoning toont de hele regel, delen met die versie zet precies die regel bij het team", async () => {
  const { werkmap, team } = await started();
  const added = await call("POST", "/bonzaiwork/today/todos", { text: "Contract nalezen", projectId: "ws_alfa", due: "2026-12-20" });
  expect(added.status).toBe(201);
  const own = await named("Contract nalezen", "own");
  const preview = await call("GET", `/bonzaiwork/today/todos/${own.id}/share`);
  expect(preview.status).toBe(200);
  const line = String(field(preview.body, "line"));
  const version = String(field(preview.body, "version"));
  expect(line).toBe("- [ ] Contract nalezen @gebruiker 📅 2026-12-20");
  const before = team.count();
  expect(field((await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version: "0".repeat(64) })).body, "code")).toBe("todo_changed");
  expect(team.count()).toBe(before);
  const shared = await call("POST", `/bonzaiwork/today/todos/${own.id}/share`, { version });
  expect(shared.status).toBe(200);
  expect(team.count()).toBe(before + 1);
  expect(team.last()).toBe("Gebruiker|gebruiker@example.invalid|Taak gedeeld");
  expect(team.file("taken.md")).toBe(`# Taken\n\n- [ ] Offerte nalopen @collega\n- [ ] Planning rondsturen @gebruiker\n${line}\n`);
  expect(await readFile(join(werkmap, "taken.md"), "utf8")).not.toContain("Contract nalezen");
  expect(field(field(shared.body, "todo"), "layer")).toBe("shared");
}, 20_000);

test("G94: de voorvertoning weigert wat het delen weigert (een geheim, een onzichtbaar teken, code voor Obsidian), met dezelfde code, vóór de klik", async () => {
  const { team } = await started();
  const before = team.count();
  const cases: Array<[string, string]> = [
    [`Token ghp_${"a1B2c3D4e5".repeat(4)} vervangen`, "refused_secret"],
    ["Planning\u200b doorsturen", "refused_hidden_characters"],
    ["Cijfers `$= dv.el('b', 'x')` nakijken", "refused_content"],
  ];
  for (const [text, code] of cases) {
    expect((await call("POST", "/bonzaiwork/today/todos", { text, projectId: "ws_alfa" })).status).toBe(201);
    const own = await named(text, "own");
    const preview = await call("GET", `/bonzaiwork/today/todos/${own.id}/share`);
    expect([text, preview.status, field(preview.body, "code")]).toEqual([text, 409, code]);
  }
  expect(team.count()).toBe(before);
}, 20_000);

test("de AI die in een chat van een project een taak toevoegt, schrijft in de eigen lijst van dat project en niet bij het team", async () => {
  const { host, werkmap, team } = await started();
  const before = team.count();
  host.emit({ workspaceId: "ws_alfa", sessionId: "ses_alfa", state: "running" });
  const token = String(field(host.mcp.filter((entry) => entry.vandaag).at(-1)?.vandaag?.headers, "authorization"));
  const answer = await call("POST", "/bonzaiwork/today/mcp", {
    jsonrpc: "2.0", id: 1, method: "tools/call",
    params: { name: "taak_toevoegen", arguments: { tekst: "Cijfers nakijken" }, _meta: { "ai.opencode/sessionID": "ses_alfa" } },
  }, { authorization: token });
  const content = field(field(answer.body, "result"), "content");
  expect(String(field(Array.isArray(content) ? content[0] : null, "text"))).toContain("staat in de eigen lijst van Alfa (10 Projects/Alfa/taken.md)");
  expect(await readFile(join(werkmap, "taken.md"), "utf8")).toContain("- [ ] Cijfers nakijken\n");
  expect(team.count()).toBe(before);
  expect(team.file("taken.md")).not.toContain("Cijfers nakijken");
}, 20_000);
