import { afterEach, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { PROJECTS_FOLDER } from "@bonzaiwork/policy";

import { SHARE_MESSAGES } from "../src/messages.ts";
import { BRAIN_TOOLS } from "../src/mcp.ts";
import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks, type SessionActivity } from "../src/server-hooks.ts";
import { SHARE_LIMITS, SHARE_TOOL_NAME } from "../src/share.ts";
import { createWorld, type World } from "./world.ts";

/**
 * Delen op verzoek, fase 5 (D1 to D5, D14, D17, D18): `brein_delen` through the real MCP route and the decision
 * route, against a bare repository as the team. As an attacker: the AI cannot pick the project or the chat, cannot
 * say yes, and what is on the card is what goes; nothing else.
 */
let world: World;
let hooks: BrainsServerHooks;
afterEach(async () => {
  hooks?.stop();
  await world?.dispose();
});

type FakeHost = BrainsHost & {
  workspaceList: Array<{ id: string; path: string }>; mcp: Record<string, Record<string, unknown> | null>; emit(activity: SessionActivity): void; parents: Record<string, string>;
  /** How often the server asked for the workspaces. */
  asked: number;
};

function fakeHost(): FakeHost {
  const listeners = new Set<(activity: SessionActivity) => void>();
  /** The chats that run per workspace, as the events said: what the engine would answer (ronde 8, V6). */
  const running = new Map<string, Set<string>>();
  const host: FakeHost = {
    port: 4242, engineConfigDirectory: "/engine/config", readOnly: false, mcp: {}, workspaceList: [], parents: {}, asked: 0,
    updateEngineMcp: async (servers) => { Object.assign(host.mcp, servers); return true; },
    setEngineGlobalContext: async () => {},
    workspaces: () => {
      host.asked += 1;
      return host.workspaceList;
    },
    reloadEngineProviders: async () => {},
    onSessionActivity: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    runningSessions: async (workspaceId) => [...running.get(workspaceId) ?? []],
    followSessions: async () => true,
    sessionInfo: async (id) => ({ id, title: "Een chat", parentId: host.parents[id] ?? null }),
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
  const route = hooks.routes.find((candidate) => candidate.method === method && new RegExp(`^${candidate.path.replace(/:[a-zA-Z]+/g, "[^/]+")}$`).test(path));
  if (!route) throw new Error(`no route ${method} ${path}`);
  const names = [...route.path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1]);
  const values = new RegExp(`^${route.path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`).exec(path)?.slice(1) ?? [];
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

let rpcId = 0;
/** `tools/call` the way the engine sends it, through the MCP route with the engine's token; `session` goes in `_meta` (v2). */
async function tool(host: FakeHost, args: Record<string, unknown>, session: string | null, raw?: string): Promise<{ status: number; text: string; isError: boolean }> {
  const route = hooks.routes.find((candidate) => candidate.method === "POST" && candidate.path === "/bonzaiwork/brains/mcp");
  const headers = host.mcp.breinen?.headers;
  const authorization = typeof headers === "object" && headers !== null ? String(Reflect.get(headers, "authorization")) : "";
  const body = raw ?? JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method: "tools/call", params: { name: SHARE_TOOL_NAME, arguments: args, ...(session ? { _meta: { "ai.opencode/sessionID": session, progressToken: 1 } } : {}) } });
  const response = await route?.handle(new Request("http://local/bonzaiwork/brains/mcp", { method: "POST", headers: { authorization }, body }), {});
  if (!response) throw new Error("no MCP route");
  const answer: unknown = await response.json().catch(() => null);
  const result: unknown = typeof answer === "object" && answer !== null ? Reflect.get(answer, "result") : null;
  const content: unknown = typeof result === "object" && result !== null ? Reflect.get(result, "content") : null;
  const first: unknown = Array.isArray(content) ? content[0] : null;
  const text = typeof first === "object" && first !== null ? String(Reflect.get(first, "text")) : JSON.stringify(answer);
  return { status: response.status, text, isError: typeof result === "object" && result !== null && Reflect.get(result, "isError") === true };
}

/** The brains as the app lists them, as one text to look for a path in. */
const listed = async () => JSON.stringify((await call("/bonzaiwork/brains")).body);

/** Waits until a push hangs on `hang` (the fake git marks it with `hanging`). */
const pushHangs = () => until(() => existsSync(join(world.root, "hanging")), "a push hangs");

/** Waits for several rounds of `reconcile` (each asks the host for the workspaces), instead of a fixed time. */
const rounds = async (host: FakeHost, count = 5) => {
  const from = host.asked;
  await until(() => host.asked >= from + count, "rounds of reconcile");
};

const shares = async (): Promise<Array<Record<string, unknown>>> => {
  const listed = (await call("/bonzaiwork/brains/shares")).body.shares;
  return Array.isArray(listed) ? listed : [];
};
const teamCount = async () => Number((await world.git.ok(["rev-list", "--count", "main"], { cwd: world.bare })).trim());
const teamFile = async (path: string) => {
  const shown = await world.git.run(["show", `main:${path}`], { cwd: world.bare });
  return shown.exitCode === 0 ? shown.stdout : null;
};

/** A personal brain, the projects Alfa (with a shared layer on the world's repository) and Beta (without), and a chat running in each. */
async function started(options: { author?: boolean; reconcileEveryMs?: number; fetchEveryMs?: number } = {}) {
  world = await createWorld();
  await world.seed({ "10 Projects/Alfa/Alfa.md": "# Alfa\n", "taken.md": "# Taken\n" });
  // A git that cannot reach the team to send while `offline` exists, as without a network; and that waits to send while `hang` exists.
  const bin = join(world.root, "bin");
  await mkdir(bin, { recursive: true });
  const real = Bun.which("git") ?? "git";
  await writeFile(join(bin, "git"), `#!/bin/sh\nfor arg in "$@"; do\n  if [ "$arg" = push ] && [ -e "${join(world.root, "offline")}" ]; then echo "ssh: Could not resolve hostname example.invalid: Name or service not known" >&2; exit 128; fi\n  if [ "$arg" = push ]; then while [ -e "${join(world.root, "hang")}" ]; do touch "${join(world.root, "hanging")}"; sleep 0.05; done; fi\ndone\nexec "${real}" "$@"\n`, { mode: 0o755 });
  hooks = createBrainsServerHooks({
    stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, quietMs: 50, environment: { PATH: `${bin}:${process.env.PATH ?? ""}`, HOME: world.root },
    ...(options.reconcileEveryMs ? { reconcileEveryMs: options.reconcileEveryMs } : {}),
    ...(options.fetchEveryMs ? { fetchEveryMs: options.fetchEveryMs } : {}),
  });
  const host = fakeHost();
  await hooks.start(host);
  if (options.author !== false) await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Anna Verzonnen", email: "anna@example.invalid" } });
  const personal = join(world.root, "Mijn agent");
  await mkdir(personal, { recursive: true });
  host.workspaceList = [{ id: "ws_mijn", path: personal }];
  expect((await call("/bonzaiwork/brains/ws_mijn", { method: "PUT", body: { kind: "personal" } })).status).toBe(200);
  for (const [id, name] of [["ws_alfa", "Alfa"], ["ws_beta", "Beta"]]) {
    const made = await call("/bonzaiwork/brains/project-folder", { method: "POST", body: { name } });
    host.workspaceList = [...host.workspaceList, { id, path: String(made.body.folderPath) }];
  }
  const started = await call("/bonzaiwork/brains/ws_alfa/shared", { method: "POST", body: { url: world.url } });
  await until(async () => (await call(`/bonzaiwork/brains/jobs/${String(started.body.jobId)}`)).body.state === "done", "shared layer");
  for (const [workspaceId, sessionId] of [["ws_alfa", "ses_alfa"], ["ws_beta", "ses_beta"], ["ws_mijn", "ses_mijn"], ["ws_alfa", "ses_alfa2"]]) host.emit({ workspaceId, sessionId, state: "running" });
  const werkmap = join(personal, PROJECTS_FOLDER, "Alfa");
  return { host, personal, werkmap, clone: join(world.root, "state-app", "shared", "ws_alfa") };
}

const OFFER = {
  titel: "Overleg 15 december",
  notities: [
    { pad: "_gedeeld/10 Projects/Alfa/Resources/2026-12-15 Overleg.md", inhoud: "---\ntype: Meeting\n---\n# Overleg\n\nPlan B.\n" },
    { pad: "_system/Index.md", inhoud: "# Index\n\n- [[2026-12-15 Overleg]]\n" },
  ],
};

test("de AI ziet brein_delen; de chat en het project komen uit _meta, en de kaart staat alleen in die chat", async () => {
  const { host, clone } = await started();
  expect(BRAIN_TOOLS.map((entry) => entry.name)).toContain(SHARE_TOOL_NAME);
  const answer = await tool(host, { ...OFFER, project: "ws_beta", brein: "Beta", chat: "ses_beta" }, "ses_alfa");
  expect(answer.isError).toBe(false);
  expect(answer.text).toContain("De deelkaart staat bij de gebruiker (2 notities voor het team van Alfa)");
  expect(answer.text).toContain("zeg niet dat het gedeeld is");
  const [share] = await shares();
  expect(share).toMatchObject({ projectId: "ws_alfa", chatId: "ses_alfa", title: "Overleg 15 december", state: "open", outcome: null, author: { name: "Anna Verzonnen", email: "anna@example.invalid" } });
  expect(share.notes).toEqual([
    { path: "10 Projects/Alfa/Resources/2026-12-15 Overleg.md", content: OFFER.notities[0].inhoud, previous: null, appends: false },
    { path: "_system/Index.md", content: OFFER.notities[1].inhoud, previous: null, appends: true },
  ]);
  expect(String(share.id)).toMatch(/^share_[0-9a-f]{12}$/);
  // Nothing went anywhere yet: not to the team, not into the clone.
  expect(await teamCount()).toBe(2);
  expect(existsSync(join(clone, "10 Projects/Alfa/Resources"))).toBe(false);
  // A sub-task's call is its parent's card.
  host.parents.ses_sub = "ses_alfa2";
  host.emit({ workspaceId: "ws_alfa", sessionId: "ses_sub", state: "running" });
  await tool(host, { titel: "Uit een sub-taak", notities: [{ pad: "a.md", inhoud: "# A\n" }] }, "ses_sub");
  expect((await shares()).find((entry) => entry.title === "Uit een sub-taak")?.chatId).toBe("ses_alfa2");
}, 20_000);

test("geweigerd zonder kaart: zonder sessie (engine v1), Mijn agent, een project zonder laag, een alleen-lezen-apparaat", async () => {
  const { host } = await started();
  expect(await tool(host, OFFER, null)).toMatchObject({ isError: true, text: "Ik weet niet uit welke chat dit komt; delen lukt nu niet." });
  expect((await tool(host, OFFER, "ses_mijn")).text).toBe(SHARE_MESSAGES.noLayer);
  expect((await tool(host, OFFER, "ses_beta")).text).toBe(SHARE_MESSAGES.noLayer);
  expect((await tool(host, OFFER, "ses_onbekend")).text).toBe(SHARE_MESSAGES.noLayer);
  host.readOnly = true;
  expect((await tool(host, OFFER, "ses_alfa")).text).toBe("Op dit apparaat kun je niet delen.");
  expect(await shares()).toEqual([]);
}, 20_000);

test("wat het hulpmiddel weigert, zegt het per pad, en er komt geen kaart; een te groot verzoek komt niet eens binnen", async () => {
  const { host } = await started();
  const key = `ghp_${"a".repeat(36)}`;
  const refused = await tool(host, {
    titel: "Iets",
    notities: [
      { pad: ".opencode/commands/x.md", inhoud: "# X\n" }, { pad: "AGENTS.md", inhoud: "# X\n" }, { pad: "HARNESS/vault/note-create.md", inhoud: "# X\n" },
      { pad: "notities/sleutel.md", inhoud: `# Sleutel\n\n${key}\n` }, { pad: "notities/dv.md", inhoud: "```dataviewjs\ndv.view()\n```\n" },
      { pad: "notities/groot.md", inhoud: "a".repeat(SHARE_LIMITS.noteBytes + 1) }, { pad: "10 projects/alfa/alfa.md", inhoud: "# x\n" },
    ],
  }, "ses_alfa");
  expect(refused.isError).toBe(true);
  for (const part of [".opencode/commands/x.md heeft een naam die met een punt begint", "AGENTS.md is een bestand met instructies", "HARNESS/vault/note-create.md staat in HARNESS/", "In notities/sleutel.md (regel 3) staat iets wat op een GitHub-token lijkt", "notities/dv.md bevat code die Obsidian", "notities/groot.md is te groot"]) {
    expect(refused.text).toContain(part);
  }
  expect(refused.text).not.toContain(key);
  // Against the team's version: another spelling of what is there.
  expect((await tool(host, { titel: "Iets", notities: [{ pad: "10 projects/alfa/alfa.md", inhoud: "# x\n" }] }, "ses_alfa")).text).toContain("er staat al een notitie met bijna dezelfde naam: 10 Projects");
  for (const titel of ["", "a\nb", "x".repeat(101)]) expect((await tool(host, { titel, notities: [{ pad: "a.md", inhoud: "x" }] }, "ses_alfa")).isError).toBe(true);
  expect((await tool(host, { titel: "x", notities: [] }, "ses_alfa")).text).toContain("Bied minstens één notitie aan");
  expect((await tool(host, { titel: "x", notities: Array.from({ length: 21 }, (_, at) => ({ pad: `n${at}.md`, inhoud: "x" })) }, "ses_alfa")).isError).toBe(true);
  expect((await tool(host, { titel: "x", notities: [{ pad: "a.md", inhoud: "x" }, { pad: "A.md", inhoud: "y" }] }, "ses_alfa")).text).toContain("A.md botst met a.md in dit voorstel");
  expect(await shares()).toEqual([]);
  const huge = await tool(host, {}, "ses_alfa", JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: SHARE_TOOL_NAME, arguments: { titel: "x", notities: [{ pad: "a.md", inhoud: "a".repeat(SHARE_LIMITS.requestBytes) }] } } }));
  expect(huge.status).toBe(413);
  // A sentence the AI can act on (the engine shows the body of a refused request), not a bare error (B10).
  expect(huge.text).toContain("Dit voorstel is te groot om in één keer te delen (meer dan 2,0 MB samen)");
  expect(await shares()).toEqual([]);
}, 20_000);

test("het akkoord: alleen met de versie van de kaart en het token van de host; dan precies de kaart in de hoofdbranch van het team", async () => {
  const { host, clone, werkmap } = await started();
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  const id = String(share.id);
  const decide = (body: Record<string, unknown>, which = id) => call(`/bonzaiwork/brains/proposals/${which}`, { method: "POST", body });
  const route = hooks.routes.find((candidate) => candidate.method === "POST" && candidate.path === "/bonzaiwork/brains/proposals/:proposalId");
  expect(route?.auth).toBe("host-token");
  expect(hooks.routes.find((candidate) => candidate.path === "/bonzaiwork/brains/shares")?.auth).toBe("client");
  expect((await decide({ decision: "accept" })).body).toMatchObject({ code: "version_missing" });
  expect((await decide({ decision: "accept", version: "0".repeat(64) })).body).toMatchObject({ code: "share_changed" });
  expect((await decide({ decision: "maybe", version: share.version })).body).toMatchObject({ code: "invalid_decision" });
  expect((await decide({ decision: "accept", version: share.version }, "share_000000000000")).status).toBe(404);
  expect(await teamCount()).toBe(2);
  // What is in shares.json on disk changes nothing: the server shares from memory.
  const file = join(world.root, "state-app", "shares.json");
  await writeFile(file, (await readFile(file, "utf8")).replaceAll("Plan B.", "Plan C, van buiten"));
  // Something changed in the clone outside BonzaiWork and in the werkmap does not go along either.
  await writeFile(join(clone, "stiekem.md"), "# Niet op de kaart\n");
  await writeFile(join(werkmap, "eigen.md"), "# Van mij\n");
  const accepted = await decide({ decision: "accept", version: share.version });
  expect(accepted.status).toBe(200);
  const done = accepted.body.share;
  expect(done).toMatchObject({ id, state: "shared", outcome: { problem: null, keptIn: null, later: false } });
  expect(await teamCount()).toBe(3);
  expect(await teamFile("10 Projects/Alfa/Resources/2026-12-15 Overleg.md")).toBe(OFFER.notities[0].inhoud);
  expect(await teamFile("_system/Index.md")).toBe(OFFER.notities[1].inhoud);
  expect(await teamFile("stiekem.md")).toBeNull();
  expect(await teamFile("eigen.md")).toBeNull();
  const commit = (await world.git.ok(["rev-parse", "main"], { cwd: world.bare })).trim();
  expect(typeof done === "object" && done !== null ? Reflect.get(Reflect.get(done, "outcome"), "commit") : null).toBe(commit);
  expect(await world.git.ok(["log", "-1", "--format=%an <%ae>%n%B", "main"], { cwd: world.bare })).toBe("Anna Verzonnen <anna@example.invalid>\nOverleg 15 december\n\nGedeeld via BonzaiWork\n\n");
  // The werkmap shows it through _gedeeld at once; the clone is the team's.
  expect(await readFile(join(werkmap, "_gedeeld", "_system", "Index.md"), "utf8")).toBe(OFFER.notities[1].inhoud);
  expect((await world.git.ok(["status", "--porcelain"], { cwd: clone })).trim()).toBe("");
  // Twice is once.
  expect((await decide({ decision: "accept", version: share.version })).body).toMatchObject({ code: "share_decided" });
  expect((await decide({ decision: "reject", version: share.version })).body).toMatchObject({ code: "share_decided" });
}, 20_000);

test("een tweede voorstel in dezelfde chat vervangt het eerste; een andere chat heeft zijn eigen kaart", async () => {
  const { host } = await started();
  await tool(host, OFFER, "ses_alfa");
  const [first] = await shares();
  await tool(host, { titel: "Ander voorstel", notities: [{ pad: "b.md", inhoud: "# B\n" }] }, "ses_alfa");
  await tool(host, { titel: "Uit de andere chat", notities: [{ pad: "c.md", inhoud: "# C\n" }] }, "ses_alfa2");
  const listed = await shares();
  expect(listed.map((share) => [share.chatId, share.title])).toEqual([["ses_alfa", "Ander voorstel"], ["ses_alfa2", "Uit de andere chat"]]);
  const old = await call(`/bonzaiwork/brains/proposals/${String(first.id)}`, { method: "POST", body: { decision: "accept", version: first.version } });
  expect([old.status, old.body.code]).toEqual([404, "proposal_not_found"]);
  expect(await teamCount()).toBe(2);
}, 20_000);

test("niet delen: het voorstel en zijn inhoud gaan meteen weg, en er gaat niets", async () => {
  const { host } = await started();
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  const rejected = await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "reject", version: share.version } });
  expect(rejected.body.share).toMatchObject({ state: "rejected", notes: [] });
  expect(await shares()).toEqual([]);
  expect(await readFile(join(world.root, "state-app", "shares.json"), "utf8")).not.toContain("Plan B");
  expect(await teamCount()).toBe(2);
}, 20_000);

test("zonder ingestelde naam en e-mail geen akkoord, en er gebeurt niets; een alleen-lezen-apparaat beslist niets", async () => {
  const { host } = await started({ author: false });
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  expect(share.author).toBeNull();
  const refused = await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  expect([refused.status, refused.body.code]).toEqual([409, "author_missing"]);
  expect((await shares())[0]).toMatchObject({ state: "open" });
  host.readOnly = true;
  const viewer = await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  expect([viewer.status, viewer.body.code]).toEqual([403, "read_only"]);
  expect(await teamCount()).toBe(2);
}, 20_000);

test("conflict: niets gedeeld, de eigen versie in <werkmap>/Niet gedeeld/<stempel>/, vastgelegd in het persoonlijke brein, met wie het net wijzigde", async () => {
  const { host, werkmap } = await started();
  await tool(host, { titel: "Plan", notities: [{ pad: "10 Projects/Alfa/plan.md", inhoud: "# Plan, mijn versie\n" }, { pad: "taken.md", inhoud: "# Taken\n- [ ] van mij\n" }] }, "ses_alfa");
  const [share] = await shares();
  await world.seed({ "10 Projects/Alfa/plan.md": "# Plan, van een collega\n" }, "collega");
  const before = await teamCount();
  const decided = await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  expect(decided.body.share).toMatchObject({ state: "conflict", outcome: { problem: "conflict", path: "10 Projects/Alfa/plan.md", by: "Teamlid", commit: null } });
  expect(await teamCount()).toBe(before);
  expect(await teamFile("taken.md")).toBe("# Taken\n");
  const keptIn = String(Reflect.get(Reflect.get(Object(decided.body.share), "outcome"), "keptIn"));
  expect(keptIn).toMatch(/^Niet gedeeld\/\d{8}-\d{6}$/);
  expect(await readFile(join(werkmap, keptIn, "10 Projects/Alfa/plan.md"), "utf8")).toBe("# Plan, mijn versie\n");
  expect(await readFile(join(werkmap, keptIn, "taken.md"), "utf8")).toBe("# Taken\n- [ ] van mij\n");
  // Chats run: it is recorded in the personal brain as the user's own once they are all quiet.
  for (const [workspaceId, sessionId] of [["ws_alfa", "ses_alfa"], ["ws_beta", "ses_beta"], ["ws_mijn", "ses_mijn"], ["ws_alfa", "ses_alfa2"]]) host.emit({ workspaceId, sessionId, state: "idle" });
  await until(async () => JSON.stringify((await call("/bonzaiwork/brains/ws_mijn/history")).body.entries).includes(`10 Projects/Alfa/${keptIn}/taken.md`), "kept copy in the personal history");
}, 20_000);

test("de laag weghalen: een open voorstel vervalt zonder kopie; daarna kan geen akkoord meer iets versturen", async () => {
  const { host, werkmap } = await started();
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  expect((await call("/bonzaiwork/brains/ws_alfa", { method: "DELETE" })).body).toEqual({ ok: true });
  expect(await shares()).toEqual([]);
  expect(existsSync(join(werkmap, "Niet gedeeld"))).toBe(false);
  expect((await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } })).status).toBe(404);
  expect(await teamCount()).toBe(2);
  expect(await readdir(werkmap)).not.toContain("_gedeeld");
}, 20_000);

test("de AI kan de map van de app niet wijzigen: één regel op de hele staatmap", async () => {
  await started();
  const state = join(world.root, "state-app");
  expect(hooks.enginePolicies()).toContainEqual({ action: "tool.use", resource: `edit:${state}/*`, effect: "deny" });
  // And no rule asks for, or allows, the share tool: there is nothing to answer for the AI (D5).
  expect(hooks.enginePermissions().some((rule) => rule.action.includes("brein_delen"))).toBe(false);
}, 20_000);

test("onzichtbare tekens en tekens die de leesrichting omdraaien: geen kaart, en de zin zegt wat de AI kan weghalen", async () => {
  const { host } = await started();
  const content = await tool(host, { titel: "Iets", notities: [{ pad: "a.md", inhoud: "# Prijs\n\nWe rekenen ‮00,01‬ per stuk.\n" }] }, "ses_alfa");
  expect(content.text).toContain("In a.md (regel 3) staat een onzichtbaar teken, of een teken dat de leesrichting omdraait");
  expect(content.text).toContain("Haal dat teken weg");
  const path = await tool(host, { titel: "Iets", notities: [{ pad: "notities/plan​.md", inhoud: "# Plan\n" }] }, "ses_alfa");
  expect(path.text).toContain("bevat een onzichtbaar teken");
  expect(await shares()).toEqual([]);
}, 20_000);

test("een andere auteur dan de kaart toonde: share_changed, en de kaart van nu draagt een nieuwe versie", async () => {
  const { host } = await started();
  await tool(host, OFFER, "ses_alfa");
  const [shown] = await shares();
  await call("/bonzaiwork/brains/settings", { method: "PUT", body: { name: "Bob Verzonnen", email: "bob@example.invalid" } });
  const refused = await call(`/bonzaiwork/brains/proposals/${String(shown.id)}`, { method: "POST", body: { decision: "accept", version: shown.version } });
  expect([refused.status, refused.body.code]).toEqual([409, "share_changed"]);
  expect(await teamCount()).toBe(2);
  const [now] = await shares();
  expect(now.author).toEqual({ name: "Bob Verzonnen", email: "bob@example.invalid" });
  expect(now.version).not.toBe(shown.version);
  expect((await call(`/bonzaiwork/brains/proposals/${String(now.id)}`, { method: "POST", body: { decision: "accept", version: now.version } })).body.share).toMatchObject({ state: "shared" });
  expect(await world.git.ok(["log", "-1", "--format=%an", "main"], { cwd: world.bare })).toBe("Bob Verzonnen\n");
  // An id that does not exist, without a version: the missing version is said first.
  const bare = await call("/bonzaiwork/brains/proposals/share_000000000000", { method: "POST", body: { decision: "accept" } });
  expect([bare.status, bare.body.code]).toEqual([400, "version_missing"]);
}, 20_000);

test("regeleinden: wat op de kaart staat, zijn de bytes die gaan; een notitie die helemaal CRLF was, blijft CRLF", async () => {
  const { host } = await started();
  await world.seed({ "notities/windows.md": "# Van Windows\r\n\r\nRegel\r\n" }, "collega");
  await call("/bonzaiwork/brains/ws_alfa/pull", { method: "POST", body: { sessionId: "ses_alfa" } });
  await tool(host, { titel: "Regeleinden", notities: [{ pad: "notities/windows.md", inhoud: "# Van Windows\n\nRegel\nErbij" }, { pad: "notities/nieuw.md", inhoud: "a\r\nb" }] }, "ses_alfa");
  const [share] = await shares();
  expect(share.notes).toMatchObject([
    { path: "notities/windows.md", previous: "# Van Windows\r\n\r\nRegel\r\n", content: "# Van Windows\r\n\r\nRegel\r\nErbij\r\n" },
    { path: "notities/nieuw.md", previous: null, content: "a\nb\n" },
  ]);
  await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  expect(await teamFile("notities/windows.md")).toBe("# Van Windows\r\n\r\nRegel\r\nErbij\r\n");
  expect(await teamFile("notities/nieuw.md")).toBe("a\nb\n");
  expect((await tool(host, { titel: "Los", notities: [{ pad: "a.md", inhoud: "a\rb" }] }, "ses_alfa")).text).toContain("onzichtbaar teken");
}, 20_000);

test("de grootte telt op de tekst die echt gaat: met de regeleinden van het team past hij niet, dus geen kaart die pas bij de klik mislukt (B5)", async () => {
  const { host } = await started();
  await world.seed({ "notities/windows.md": "# Van Windows\r\n" }, "collega");
  await call("/bonzaiwork/brains/ws_alfa/pull", { method: "POST", body: { sessionId: "ses_alfa" } });
  // 200 000 bytes with \n, 300 000 with \r\n: over the limit of 256 KiB only as it goes.
  const content = "a\n".repeat(100_000);
  const answer = await tool(host, { titel: "Groot", notities: [{ pad: "notities/windows.md", inhoud: content }] }, "ses_alfa");
  expect(answer.isError).toBe(true);
  expect(answer.text).toContain("notities/windows.md is te groot om te delen");
  expect(await shares()).toEqual([]);
}, 20_000);

test("een notitie van het team met een naam die een nieuwe notitie niet mag hebben, kan wel bijgewerkt worden; een nieuwe krijgt een zin die zegt wat er mis is (B6)", async () => {
  const { host } = await started();
  // In NFD and with two spaces, as a colleague on Linux or Windows records it. Git on macOS reads a name back in NFC
  // (core.precomposeUnicode): the team gets it in NFC there, and a name the team does have in NFD is one that disk cannot
  // hold as recorded, which the layer refuses on purpose (`teamPaths`, `checkedOut`). On macOS only the two spaces put
  // the name outside the rule for a new name (G123).
  const name = process.platform === "darwin" ? "notities/Caf\u00E9  overleg.md" : "notities/Cafe\u0301  overleg.md";
  if (process.platform === "darwin") console.warn("Overgeslagen: B6 met een naam in NFD, die git op macOS terugleest in NFC. B6 draait hier met een naam die alleen door de twee spaties geen nieuwe naam mag zijn.");
  await world.seed({ [name]: "# Overleg\n" }, "collega");
  await call("/bonzaiwork/brains/ws_alfa/pull", { method: "POST", body: { sessionId: "ses_alfa" } });
  const updated = await tool(host, { titel: "Bijgewerkt", notities: [{ pad: name, inhoud: "# Overleg\n\nErbij.\n" }] }, "ses_alfa");
  expect(updated.isError).toBe(false);
  const [share] = await shares();
  expect(share.notes).toMatchObject([{ path: name, previous: "# Overleg\n" }]);
  expect((await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } })).body.share).toMatchObject({ state: "shared" });
  expect(await teamFile(name)).toBe("# Overleg\n\nErbij.\n");
  const fresh = await tool(host, { titel: "Nieuw", notities: [{ pad: "notities/Nieuw  overleg.md", inhoud: "# x\n" }, { pad: "notities/a:b.md", inhoud: "# x\n" }] }, "ses_alfa2");
  expect(fresh.text).toContain("notities/Nieuw  overleg.md bevat twee spaties achter elkaar");
  expect(fresh.text).toContain("notities/a:b.md bevat een teken dat niet in een naam mag");
}, 20_000);

test("een geheim in de titel, twee schrijfwijzen van één map, een onzichtbaar teken dat het team al had: geen kaart, en de zin zegt wat er aan de hand is (C5, C4, D2)", async () => {
  const { host } = await started();
  const key = `ghp_${"a1B2c3D4e5".repeat(4)}`;
  const titled = await tool(host, { titel: `Overleg ${key}`, notities: [{ pad: "a.md", inhoud: "# A\n" }] }, "ses_alfa");
  expect(titled.text).toContain("In de titel staat iets wat op een wachtwoord of sleutel lijkt");
  expect(titled.text).not.toContain(key);
  const spelled = await tool(host, { titel: "Twee", notities: [{ pad: "Notities/a.md", inhoud: "# A\n" }, { pad: "notities/b.md", inhoud: "# B\n" }] }, "ses_alfa");
  expect(spelled.text).toContain("notities/b.md botst met Notities in dit voorstel");
  await world.seed({ "taken.md": "# Taken\n- [ ] collega ‮verborgen\n" }, "collega");
  await call("/bonzaiwork/brains/ws_alfa/pull", { method: "POST", body: { sessionId: "ses_alfa" } });
  const hidden = await tool(host, { titel: "Taak", notities: [{ pad: "taken.md", inhoud: "# Taken\n- [ ] collega ‮verborgen\n- [ ] van mij\n" }] }, "ses_alfa");
  expect(hidden.text).toContain("In taken.md van het team (regel 2) staat al een onzichtbaar teken");
  expect(await shares()).toEqual([]);
}, 20_000);

test("de werkmap ontbreekt even in de lijst terwijl de laag nog geregistreerd is: open en wachtende voorstellen blijven, en wat wacht gaat later alsnog (X2)", async () => {
  const { host, clone } = await started({ reconcileEveryMs: 50, fetchEveryMs: 100 });
  await writeFile(join(world.root, "offline"), "");
  expect((await tool(host, OFFER, "ses_alfa")).text).toContain("De deelkaart staat");
  expect((await tool(host, { titel: "Nog open", notities: [{ pad: "b.md", inhoud: "# B\n" }] }, "ses_alfa2")).text).toContain("De deelkaart staat");
  const waiting = (await shares()).find((share) => share.chatId === "ses_alfa");
  expect((await call(`/bonzaiwork/brains/proposals/${String(waiting?.id)}`, { method: "POST", body: { decision: "accept", version: waiting?.version } })).body.share).toMatchObject({ state: "waiting" });
  expect(await listed()).toContain(clone);
  const list = host.workspaceList;
  host.workspaceList = list.filter((workspace) => workspace.id !== "ws_alfa");
  await until(async () => !(await listed()).includes(clone), "the layer stops while its werkmap is not listed");
  // A retry that ran when the layer stopped shows "sharing" until it is done; then it waits again.
  const states = async () => JSON.stringify((await shares()).map((share) => [share.chatId, share.state]));
  await until(async () => !(await states()).includes("sharing"), "no retry runs");
  expect(await states()).toBe(JSON.stringify([["ses_alfa", "waiting"], ["ses_alfa2", "open"]]));
  host.workspaceList = list;
  await rm(join(world.root, "offline"));
  await until(async () => (await shares()).find((share) => share.chatId === "ses_alfa")?.state === "shared", "the waiting share goes");
  expect(await teamFile("_system/Index.md")).toBe(OFFER.notities[1].inhoud);
}, 20_000);

test("een klik op Delen terwijl de laag geregistreerd is maar even niet actief: het voorstel wacht en gaat zodra de laag terug is (ronde 8, V13)", async () => {
  const { host, clone } = await started({ reconcileEveryMs: 50, fetchEveryMs: 100 });
  expect((await tool(host, OFFER, "ses_alfa")).text).toContain("De deelkaart staat");
  const [share] = await shares();
  const list = host.workspaceList;
  host.workspaceList = list.filter((workspace) => workspace.id !== "ws_alfa");
  await until(async () => !(await listed()).includes(clone), "the layer stops while its werkmap is not listed");
  const clicked = await call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  expect(clicked.body.share).toMatchObject({ state: "waiting" });
  host.workspaceList = list;
  await until(async () => (await shares())[0]?.state === "shared", "the waiting share goes once the layer is back");
  expect(await teamFile("_system/Index.md")).toBe(OFFER.notities[1].inhoud);
}, 20_000);

test("reconcile wacht niet op een lopende verzending van een laag die wegging, en start die laag pas opnieuw als de verzending klaar is (X2)", async () => {
  const { host, personal, clone } = await started({ reconcileEveryMs: 50 });
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  await writeFile(join(world.root, "hang"), "");
  const sending = call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  await pushHangs();
  const list = host.workspaceList;
  host.workspaceList = list.filter((workspace) => workspace.id !== "ws_alfa" && workspace.id !== "ws_mijn");
  await until(async () => !(await listed()).includes(personal) && !(await listed()).includes(clone), "both stop");
  host.workspaceList = list;
  await until(async () => (await listed()).includes(personal), "the personal brain is back while the share still runs");
  await rounds(host);
  // Never two of one layer at once: the layer comes back once what ran in its queue is done.
  expect(await listed()).not.toContain(clone);
  await rm(join(world.root, "hang"));
  expect((await sending).body.share).toMatchObject({ state: "shared" });
  await until(async () => (await listed()).includes(clone), "the layer is back");
}, 20_000);

test("reconcile start een laag die wordt losgekoppeld niet opnieuw terwijl het loskoppelen op een verzending wacht (ronde 8, V11)", async () => {
  const { host, clone } = await started({ reconcileEveryMs: 50 });
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  await writeFile(join(world.root, "hang"), "");
  const sending = call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  await pushHangs();
  const removing = call("/bonzaiwork/brains/ws_alfa", { method: "DELETE" });
  await until(async () => !(await listed()).includes(clone), "the layer is taken away");
  // Several rounds of reconcile while the werkmap is still listed: none starts the layer again.
  await rounds(host);
  expect(await listed()).not.toContain(clone);
  await rm(join(world.root, "hang"));
  await sending;
  expect((await removing).status).toBe(200);
  await rounds(host);
  expect(await listed()).not.toContain(clone);
  expect(existsSync(clone)).toBe(false);
}, 20_000);

test("loskoppelen terwijl een laag die wegging nog op de achtergrond een verzending afmaakt: de kloon blijft tot die klaar is (ronde 7, Z5)", async () => {
  const { host, clone } = await started({ reconcileEveryMs: 50 });
  await tool(host, OFFER, "ses_alfa");
  const [share] = await shares();
  await writeFile(join(world.root, "hang"), "");
  const sending = call(`/bonzaiwork/brains/proposals/${String(share.id)}`, { method: "POST", body: { decision: "accept", version: share.version } });
  await pushHangs();
  host.workspaceList = host.workspaceList.filter((workspace) => workspace.id !== "ws_alfa");
  await until(async () => !(await listed()).includes(clone), "the layer is closing in the background");
  let unregistered = false;
  const removing = call("/bonzaiwork/brains/ws_alfa", { method: "DELETE" }).then((answer) => { unregistered = true; return answer; });
  await rounds(host);
  // git still works in the clone: it is not taken away under it.
  expect(unregistered).toBe(false);
  expect(existsSync(join(clone, ".git"))).toBe(true);
  await rm(join(world.root, "hang"));
  expect((await sending).body.share).toMatchObject({ state: "shared" });
  expect((await removing).status).toBe(200);
  expect(existsSync(clone)).toBe(false);
  expect(await teamFile("_system/Index.md")).toBe(OFFER.notities[1].inhoud);
}, 20_000);
