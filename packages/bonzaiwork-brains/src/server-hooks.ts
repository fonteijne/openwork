import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";

import { HARNESS_VERSION, itemKey, type HarnessItemKind } from "@bonzaiwork/harness";

import { createDreaming, DREAM_READ_ACTION, type DreamRoutines } from "./dream.ts";
import { createGit, type Git } from "./git.ts";
import {
  composeHarness, currentTemplate, isTextFile, itemVersions, outdatedItems, personalItems, providedBy, readTeamHarness, removeItems, templateFileVersions, templateTarget,
  unifiedDiff, updateItems, updateTemplateFiles, type HarnessView, type TeamHarness,
} from "./harness.ts";
import { handleMcpRequest, type PersonalAccess, type TeamBrain } from "./mcp.ts";
import { composeInstructions, IDENTITY_FILES, isCloudFolder, PREFERENCES_FILE, type IdentityFile } from "./personal.ts";
import { isParacodeBrain } from "./paracode.ts";
import { answerBrainReads } from "./answers.ts";
import { brainTemplateLabel } from "./template.ts";
import { isTemplateItem } from "./template-items.ts";
import { listWorkflows, modelCheckPrompt, newRun, recordCheck, startStage } from "./workflows.ts";
import { remoteProblemMessage } from "./messages.ts";
import { BrainRegistry } from "./registry.ts";
import { createProposalService, type ProposalService } from "./proposals.ts";
import { parseRemote } from "./remote.ts";
import { checkConnection, ensureKnownHosts, scanHostKeys, sshCommand, trustHostKeys, type SshOptions } from "./ssh.ts";
import { BrainCloneError, BrainSync, type Author, type BrainKind, type BrainMode, type BrainRecord, type BrainStatus } from "./sync.ts";

/**
 * openwork-server hooks for brains (plan §3, §8.1). The types mirror
 * apps/server/src/downstream-hooks.ts structurally, so this package never
 * imports server internals.
 */
type Log = (level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>) => void;

export type SessionActivity = { workspaceId: string; sessionId: string; state: "running" | "idle"; outcome?: "succeeded" | "failed" | "interrupted" };
export type EnginePolicy = { action: "provider.use" | "tool.use" | "integration.use"; resource: string; effect: "allow" | "deny" };
/**
 * Reading another brain asks first (plan §5.2, N2). The engine names the action
 * `<server>_<tool>`; the resource is always `*`, so the UI reads the brain from
 * the tool call (fase 0 §4.3).
 */
export type EnginePermission = { action: string; resource: string; effect: "allow" | "deny" | "ask" };
export const ENGINE_PERMISSIONS: readonly EnginePermission[] = [
  { action: "breinen_brein_zoeken", resource: "*", effect: "ask" },
  { action: "breinen_brein_lezen", resource: "*", effect: "ask" },
  // Every chat of the user: only the dream's own chat is answered by the server (dream.ts).
  { action: DREAM_READ_ACTION, resource: "*", effect: "ask" },
];

export type BrainsHost = {
  port: number;
  readOnly: boolean;
  workspaces(): Array<{ id: string; path: string }>;
  reloadEngineProviders(): Promise<void>;
  onSessionActivity(listener: (activity: SessionActivity) => void): () => void;
  runningSessions(workspaceId: string): Promise<string[] | null>;
  /** Opens the workspace's event stream now and waits until it is connected (downstream-hooks.ts). */
  followSessions?(workspaceId: string): Promise<boolean>;
  sessionInfo(sessionId: string): Promise<{ id: string; title: string | null; parentId: string | null } | null>;
  updateEngineMcp(servers: Record<string, Record<string, unknown> | null>): Promise<boolean>;
  /**
   * What counts in every chat of every project (plan §5.1; brein-harnas-plan §1.2): the global
   * instructions, one junction per skill, and command and agent files as copies (fase 0 E4).
   */
  setEngineGlobalContext(input: EngineGlobalContext): Promise<void>;
  /** OPENCODE_CONFIG_DIR: the global instructions; closed to the ordinary tools like a brain. */
  engineConfigDirectory?: string;
  /** Rebuilds the engine's loaded folders with the current config and registers their MCPs again. */
  reloadEngineFolders?(): Promise<void>;
  /** A call to a workspace's engine through the server's own proxy (downstream-hooks.ts). */
  engineRequest?(workspaceId: string, method: string, path: string, body?: unknown): Promise<{ status: number; body: unknown }>;
  log: Log;
};

export type EngineGlobalContext = {
  instructions: string | null;
  /** Skill name → folder (a junction in `<OPENCODE_CONFIG_DIR>/skills/<name>`). */
  skills: Record<string, string>;
  /** Command name → content of `<OPENCODE_CONFIG_DIR>/command/<name>.md`. */
  commands: Record<string, string>;
  /** Agent name → content of `<OPENCODE_CONFIG_DIR>/agent/<name>.md`. */
  agents: Record<string, string>;
};

/**
 * A card the user decides on (plan §7.3): a preference the AI proposed with voorkeur_voorstellen
 * (`file` null), or a change to `USER.md` or `SOUL.md` from identiteit_voorstellen. `preference` is
 * the proposed text; `replaces` the passage it replaces, or null to add it at the end.
 */
export type PreferenceProposal = { id: string; preference: string; reason: string | null; at: number; file: IdentityFile | null; replaces: string | null };

export type BrainsRoute = {
  method: string;
  path: string;
  auth: "none" | "client" | "host-token";
  handle(request: Request, params: Record<string, string>): Promise<Response>;
};

export type BrainsHooksOptions = {
  /** userData/bonzaiwork; BONZAIWORK_STATE_DIR, else ~/.bonzaiwork (headless). */
  stateDirectory?: string;
  /** The shipped dugite-native folder; BONZAIWORK_GIT_DIRECTORY, else git from PATH. */
  gitDirectory?: string;
  environment?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  /** Quiet time after the last chat in a project stops, before sharing (plan §4.3). */
  quietMs?: number;
  /** How long a turn waits for the update before it goes on (plan §2). */
  prepareTimeoutMs?: number;
  proposals?: ProposalService;
  /** How often running chats of projects with "zonder vragen" brains are checked for questions. */
  readsEveryMs?: number;
  /** How often a pending rebuild of the engine folders checks whether all chats are quiet. */
  folderReloadEveryMs?: number;
  /** How often quiet brains look for the team's changes, so the pill can say so (fase 2). */
  fetchEveryMs?: number;
  /** How often workspaces and running chats are checked against the host (default 10 s). */
  reconcileEveryMs?: number;
  /** How long a turn announced by the pull may take to show up as running in the engine (default 10 s). */
  announcedGraceMs?: number;
  /** Tests only. */
  allowFileProtocol?: boolean;
  ssh?: Partial<SshOptions>;
  /** The routines (@bonzaiwork/routines): the nightly dream is one (dream.ts). */
  routines?: DreamRoutines;
  /** The zone the dream's night is in; the laptop's own by default. */
  timezone?: string;
  /** How long after the start a night missed while the app was closed is dreamt (default 2 min). */
  dreamCatchUpAfterMs?: number;
  /** The BonzaiWork-onderdelen (brein-harnas-plan): shipped skills, commands and the agent "Agent" in every project. BONZAIWORK_HARNESS=0 turns it off. */
  harness?: boolean;
};

/** Plan §7.4, laag 1: the AI runs no git and writes nothing in .git (fase 0 §6.4). */
export const BASE_ENGINE_POLICIES: readonly EnginePolicy[] = [
  { action: "tool.use", resource: "shell:git *", effect: "deny" },
  { action: "tool.use", resource: "edit:.git/*", effect: "deny" },
  { action: "tool.use", resource: "edit:*/.git/*", effect: "deny" },
];

const BODY_LIMIT = 64 * 1024;
const MODES: readonly BrainMode[] = ["auto", "manual", "read_only", "proposal"];
const KINDS: readonly BrainKind[] = ["project", "personal"];

/**
 * One folder, however it is written. On Windows the app may build `C:\\Users\\x\\BonzaiWork/Sales`
 * while the server keeps backslashes, and case does not matter there (docs/bonzaiwork/windows.md).
 */
export function samePath(a: string, b: string, platform: NodeJS.Platform): boolean {
  const normal = (path: string) => {
    const trimmed = path.replace(/[\\/]+$/, "");
    return platform === "win32" ? trimmed.replace(/\//g, "\\").toLowerCase() : trimmed;
  };
  return normal(a) === normal(b);
}

function json(value: unknown, status = 200): Response {
  return Response.json(value, { status, headers: { "cache-control": "no-store" } });
}

function failure(status: number, code: string, message: string, extra: Record<string, unknown> = {}): Response {
  return json({ code, message, ...extra }, status);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > BODY_LIMIT) return null;
  if (!text) return {};
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const text = (body: Record<string, unknown>, key: string): string | null => typeof body[key] === "string" ? String(body[key]).trim() : null;

/** Name and e-mail from the user's own git config, as a suggestion (plan §4.1, step 6). */
function suggestedAuthor(environment: NodeJS.ProcessEnv): Author | null {
  const read = (key: string) => {
    const result = spawnSync("git", ["config", "--global", "--get", key], { env: environment, encoding: "utf8", timeout: 3_000, windowsHide: true });
    return result.status === 0 ? result.stdout.trim() : "";
  };
  const name = read("user.name");
  const email = read("user.email");
  return name && email ? { name, email } : null;
}

type Job = { state: "running" | "done" | "failed"; path: string; error: string | null; problem: string | null; sync: BrainSync | null; status: BrainStatus | null };

export function createBrainsServerHooks(options: BrainsHooksOptions = {}) {
  const environment = options.environment ?? process.env;
  const platform = options.platform ?? process.platform;
  const stateDirectory = options.stateDirectory ?? environment.BONZAIWORK_STATE_DIR?.trim() ?? join(homedir(), ".bonzaiwork");
  const gitDirectory = options.gitDirectory ?? (environment.BONZAIWORK_GIT_DIRECTORY?.trim() || undefined);
  // The two BONZAIWORK_TEST_* variables exist for e2e/brains.e2e.ts; a packaged build never sets them.
  const quietMs = options.quietMs ?? (Number(environment.BONZAIWORK_TEST_QUIET_MS) || 15_000);
  const allowFileProtocol = options.allowFileProtocol ?? environment.BONZAIWORK_TEST_FILE_REMOTES === "1";
  const prepareTimeoutMs = options.prepareTimeoutMs ?? 5_000;
  // The BonzaiWork-onderdelen come from the app (harness.ts). BONZAIWORK_HARNESS=0 is the switch
  // back to the old setup as a whole: the personal brain's own skills folder counts in every
  // project, nothing else, and a new personal brain gets the old OKF/ICM template.
  const harnessEnabled = options.harness ?? environment.BONZAIWORK_HARNESS?.trim() !== "0";
  const sshOptions: SshOptions = { knownHostsFile: join(stateDirectory, "known_hosts"), platform, environment, ...options.ssh };
  const registry = new BrainRegistry(join(stateDirectory, "brains.json"));

  let host: BrainsHost | null = null;
  let git: Git | null = null;
  const syncs = new Map<string, BrainSync>();
  const jobs = new Map<string, Job>();
  const running = new Map<string, Set<string>>();
  const lastChat = new Map<string, string>();
  /** Turns the pull announced that no event has confirmed yet, with the time of the pull. */
  const announced = new Map<string, number>();
  const announcedGraceMs = options.announcedGraceMs ?? 10_000;
  const quietTimers = new Map<string, ReturnType<typeof setTimeout>>();
  let policySignature = "";
  /** The closed folders the open engine folders were built with; null until the first write. */
  let appliedFolders: string | null = null;
  let folderReloadTimer: ReturnType<typeof setInterval> | null = null;
  let reloading: Promise<void> | null = null;
  let readsTimer: ReturnType<typeof setInterval> | null = null;
  let startedAt = Date.now();

  /**
   * A folder the engine has open keeps the policies it was built with. When the closed folders
   * change (a brain added or removed), the loaded folders are rebuilt with
   * `/api/location/reload`, but only when no chat runs: the rebuild cancels open questions.
   */
  /** Rebuilds when the closed folders changed and no chat runs except `except` (the turn about to start). */
  function reloadFoldersWhenQuiet(except: string | null = null): Promise<void> {
    if (reloading) return reloading;
    if (!host?.reloadEngineFolders || appliedFolders === JSON.stringify(closedFolders())) return Promise.resolve();
    const current = host;
    const run = (async () => {
      for (const workspace of current.workspaces()) {
        // null: a workspace that is not local (or an engine that cannot say): nothing to wait for there.
        const running = await current.runningSessions(workspace.id);
        if (running?.some((id) => id !== except)) return;
      }
      const wanted = JSON.stringify(closedFolders());
      await current.reloadEngineFolders?.();
      appliedFolders = wanted;
      await brainToolsBack(current);
      log("info", "engine folders rebuilt for the closed brain folders", {});
    })().catch((error: unknown) => log("warn", "engine folders not rebuilt", { error: String(error) }))
      .finally(() => { reloading = null; });
    reloading = run;
    return run;
  }

  /** After a rebuild: the brain tools are connected again in every folder (at most ~10 s). */
  async function brainToolsBack(current: BrainsHost): Promise<void> {
    if (!current.engineRequest) return;
    const deadline = Date.now() + 10_000;
    await Promise.all(current.workspaces().map(async (workspace) => {
      while (Date.now() < deadline) {
        const listed = await current.engineRequest?.(workspace.id, "GET", "/api/mcp").catch(() => null);
        const body: unknown = listed?.body;
        const data: unknown = typeof body === "object" && body !== null && !Array.isArray(body) ? Reflect.get(body, "data") : body;
        const entries: unknown[] = Array.isArray(data) ? data : [];
        const connected = entries.some((entry) => typeof entry === "object" && entry !== null && Reflect.get(entry, "name") === "breinen"
          && JSON.stringify(Reflect.get(entry, "status") ?? null).includes('"connected"'));
        if (connected) return;
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }));
  }


  let stopActivity: (() => void) | null = null;
  let reconcileTimer: ReturnType<typeof setInterval> | null = null;
  let fetchTimer: ReturnType<typeof setInterval> | null = null;
  const fetchEveryMs = options.fetchEveryMs ?? 10 * 60_000;
  // "Via voorstel": GitLab through push options, GitHub through the user's own gh (plan §4.4).
  const proposalService = options.proposals ?? createProposalService({ environment, platform });

  /** Periodic fetch: only looks, never changes the folder; a brain with a running chat waits. */
  async function fetchQuietBrains(): Promise<void> {
    for (const [id, sync] of syncs) {
      if (!sync.snapshot.remote || (await host?.runningSessions(id))?.length) continue;
      await sync.fetchOnly().catch((error: unknown) => log("warn", "periodic brain fetch failed", { brain: id, error: String(error) }));
    }
    await updateTeamRepo();
  }

  /** The team repository has no chats: it is brought up to date (read-only, so never a commit) and the engine gets the result. */
  async function updateTeamRepo(): Promise<BrainStatus | null> {
    if (!harnessRepo) return null;
    const status = await harnessRepo.prepareTurn().catch((error: unknown) => { log("warn", "team skills not updated", { error: String(error) }); return null; });
    await refreshGlobalContext();
    await refreshPolicies();
    return status ?? await harnessRepo.status();
  }
  const mcpToken = `bwb_${randomBytes(32).toString("base64url")}`;
  let personalDirty = false;
  let globalContext = "";
  /** The team's repository of skills (brein-harnas-plan §2.1, fase 4 PR C): a read-only clone in the state folder, no workspace. */
  const repoRoot = join(stateDirectory, "harness-repo");
  let harnessRepo: BrainSync | null = null;
  let teamHarness: TeamHarness | null = null;
  let personalWarning: string | null = null;
  const proposalsFile = join(stateDirectory, "proposals.json");
  let proposals: PreferenceProposal[] = [];
  // The nightly dream (dream.ts): proposes changes to USER.md and SOUL.md from the day's chats.
  // Off until the user turns it on in Instellingen → Agent (stored in dreams.json);
  // BONZAIWORK_DREAMING=0 turns it off for the whole installation: the routine goes and its tool refuses.
  const dreaming = createDreaming({
    file: join(stateDirectory, "dreams.json"),
    killed: environment.BONZAIWORK_DREAMING?.trim() === "0",
    routines: options.routines ?? null,
    host: () => host,
    personal: () => personal()?.snapshot.id ?? null,
    personalConnected: () => (ready ? registry.brains.some((brain) => brain.kind === "personal") : null),
    timezone: options.timezone ?? (Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Amsterdam"),
    now: () => Date.now(),
    catchUpFrom: () => startedAt + (options.dreamCatchUpAfterMs ?? 2 * 60_000),
    log: (level, message, fields) => log(level, message, fields),
  });

  let ready = false;
  /** What the engine's config folder holds now, for `GET /bonzaiwork/harness`. */
  let harnessItemsView: HarnessView[] = [];
  // New project brains start from the shared PARACODE starter (templates/project-brain/, pulled from
  // fonteijne/project-brain-template). BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0 is the switch back to the
  // old OKF/ICM team template.
  const legacyProjectTemplate = environment.BONZAIWORK_PROJECT_BRAIN_TEMPLATE?.trim() === "0";
  // A new personal brain (the main agent's) starts from the bonzaiwork-brain starter
  // (templates/personal-brain/, pulled from fonteijne/bonzaiwork-brain). BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0
  // is the switch back to the old OKF/ICM personal template, and so is BONZAIWORK_HARNESS=0:
  // that is the old setup of skills and the personal brain as a whole.
  const legacyPersonalTemplate = environment.BONZAIWORK_PERSONAL_BRAIN_TEMPLATE?.trim() === "0" || !harnessEnabled;
  let markStarted = () => {};
  const started = new Promise<void>((resolve) => { markStarted = resolve; });
  const whenStarted = (handle: BrainsRoute["handle"]): BrainsRoute["handle"] => async (request, params) => {
    const ready = await Promise.race([started.then(() => true), new Promise<false>((resolve) => setTimeout(resolve, 30_000, false))]);
    return ready && git ? handle(request, params) : failure(503, "starting", "BonzaiWork is still starting.");
  };
  const log: Log = (level, message, fields) => host?.log(level, message, fields);

  const author = (): Author => registry.author ?? suggestedAuthor(environment) ?? { name: "BonzaiWork", email: "bonzaiwork@localhost" };

  function syncFor(record: BrainRecord): BrainSync {
    if (!git) throw new Error("brains not started");
    return new BrainSync({ git, record, author, save: (next) => registry.upsert(next), log, platform, proposals: proposalService, busy: async () => chatsWriteIn(record), legacyProjectTemplate, legacyPersonalTemplate,
      inspect: (current, origin) => (harnessEnabled ? outdatedItems(current.path, { kind: current.kind, dismissed: registry.dismissed(current.id), setup: origin.setup, repo: teamHarness }) : Promise.resolve([])) });
  }

  /** A chat runs that may write in this brain: its own project, or for the personal brain any project. */
  function chatsWriteIn(record: Pick<BrainRecord, "id" | "kind">): boolean {
    if (record.kind === "personal") return [...running.values()].some((set) => set.size > 0);
    return (running.get(record.id)?.size ?? 0) > 0;
  }

  const personal = (): BrainSync | undefined => [...syncs.values()].find((sync) => sync.snapshot.kind === "personal");

  /**
   * Brein-harnas-plan H5, fase 4 PR D (P2), once: the personal brain from before the agent brain (the
   * old template with `_meta/voorkeuren.md`) becomes an ordinary brain project. Same folder, history
   * (`gitDir` outside it), private repository and excluded folders; nothing is removed. Mijn agent then
   * starts afresh from the bonzaiwork-brain starter. A personal brain that already is a PARACODE
   * brain stays what it is.
   */
  async function migratePersonal(): Promise<void> {
    const current = registry.brains.find((record) => record.kind === "personal") ?? null;
    const previous = current && !await isParacodeBrain(current.path) ? current : null;
    if (previous) await registry.upsert({ ...previous, kind: "project" });
    await registry.setHarness({ ...registry.harness, migratedAt: Date.now(), previousPersonal: previous?.id ?? null });
    if (previous) log("info", "The personal brain from before the agent brain is a project now", { brain: previous.id });
  }

  /** What moves from the previous personal brain into the new one (Vandaag's files, today/scan.ts). */
  const CARRIED: ReadonlyArray<[file: string, heading: string]> = [["taken.md", "Taken"], ["inbox.md", "Inbox"]];

  /**
   * PR D: the tasks and inbox of the previous personal brain move into the new one, once, when it is
   * made. They move rather than copy: open lines without owner in a project brain count as team
   * backlog on Taken, so a copy would show every task twice. The old brain records the move as the
   * user's own commit (its history keeps the old text), and the new brain may read the old one
   * without asking, for "Overnemen uit je vorige brein".
   */
  async function carryOverPersonal(fresh: BrainSync): Promise<void> {
    const { previousPersonal, carriedAt } = registry.harness;
    const old = previousPersonal ? syncs.get(previousPersonal) : undefined;
    if (!old || carriedAt !== null) return;
    if (chatsWriteIn(old.snapshot)) {
      log("info", "Tasks and inbox not moved yet: a chat runs in the previous brain", { brain: old.id });
      return;
    }
    // What the user changed since the last turn goes into the history first.
    await old.recordOwn().catch((error: unknown) => log("warn", "Open changes of the previous brain not recorded", { error: String(error) }));
    const moved = new Map<string, string>();
    let applied = false;
    const date = new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
    await old.applyHarness("Taken en inbox verhuisd naar Mijn agent", async () => {
      applied = true;
      const changed: string[] = [];
      for (const [file, heading] of CARRIED) {
        const text = await readFile(join(old.snapshot.path, file), "utf8").catch(() => "");
        const body = text.replace(/^#[^\n]*\n+/, "").trim();
        if (!body) continue;
        moved.set(file, body);
        await writeFile(join(old.snapshot.path, file), `# ${heading}\n\nVerhuisd naar Mijn agent op ${date}.\n`);
        changed.push(file);
      }
      return changed;
    });
    if (!applied) {
      log("warn", "Tasks and inbox not moved: the previous brain is read-only or needs repair", { brain: old.id });
      return;
    }
    for (const [file, heading] of CARRIED) {
      const body = moved.get(file);
      if (!body) continue;
      // The starter's file is a heading at most; the old lines go below it.
      const current = await readFile(join(fresh.snapshot.path, file), "utf8").catch(() => "");
      await writeFile(join(fresh.snapshot.path, file), `${current.trimEnd() || `# ${heading}`}\n\n${body}\n`);
    }
    await registry.setReads(fresh.id, [...registry.reads(fresh.id), old.id]);
    await registry.setHarness({ ...registry.harness, carriedAt: Date.now() });
    if (moved.size) log("info", "Tasks and inbox moved from the previous personal brain", { files: [...moved.keys()] });
  }

  /**
   * Other brains only through the brains MCP (plan §5.2, fase 0 §6.6): without a rule the AI reads
   * and writes any folder outside its project with read/write/edit. Every brain folder, the personal
   * brain and the engine's config folder get a deny with the absolute path; inside a folder the
   * engine uses relative paths, so the chats in that brain itself are not touched. A guard rail:
   * grep with the path and the shell still get past.
   */
  function closedFolders(): string[] {
    const folders = [...[...syncs.values()].map((sync) => sync.snapshot.path), ...(host?.engineConfigDirectory ? [host.engineConfigDirectory] : []), ...(harnessRepo ? [repoRoot] : [])];
    return [...new Set(folders.flatMap((folder) => {
      const clean = folder.replace(/[*?]/g, "").replace(/[\\/]+$/, "");
      // Windows paths can reach the engine with either separator.
      return clean.includes("\\") ? [`${clean}\\*`, `${clean.replace(/\\/g, "/")}/*`] : [`${clean}/*`];
    }))].sort();
  }

  /**
   * The app's own skills sit in the closed config folder, and a skill reads its attachments with
   * the plain read tool on that path (measured: without this the read is refused). The last
   * matching rule wins, so this allow comes after the denies; editing stays closed.
   */
  function managedSkillFolders(): string[] {
    const config = host?.engineConfigDirectory;
    if (!harnessEnabled || !config) return [];
    const clean = config.replace(/[*?]/g, "").replace(/[\\/]+$/, "");
    return clean.includes("\\") ? [`${clean}\\skills\\*`, `${clean.replace(/\\/g, "/")}/skills/*`] : [`${clean}/skills/*`];
  }

  function enginePolicies(): EnginePolicy[] {
    const mcp = [...new Set([...syncs.values()].flatMap((sync) => sync.untrustedMcpServers))].sort();
    // Excluded folders and the preferences file (plan §5.1.1, §7.3). Paths are relative to the
    // project folder and count in every project (fase 0 §6.4); grep and bash still get past.
    const own = personal();
    // Also the brain from before the agent brain (PR D): its excluded folders stay closed.
    const folders = [...new Set([...syncs.values()].flatMap((sync) => sync.snapshot.excluded))];
    const escape = (path: string) => path.replace(/[*?]/g, "");
    return [
      ...BASE_ENGINE_POLICIES,
      ...(own ? [{ action: "tool.use", resource: `edit:${PREFERENCES_FILE}`, effect: "deny" } satisfies EnginePolicy] : []),
      ...closedFolders().flatMap((folder): EnginePolicy[] => [
        { action: "tool.use", resource: `read:${folder}`, effect: "deny" },
        { action: "tool.use", resource: `edit:${folder}`, effect: "deny" },
      ]),
      ...managedSkillFolders().map((folder): EnginePolicy => ({ action: "tool.use", resource: `read:${folder}`, effect: "allow" })),
      ...folders.flatMap((folder): EnginePolicy[] => [
        { action: "tool.use", resource: `read:${escape(folder)}/*`, effect: "deny" },
        { action: "tool.use", resource: `edit:${escape(folder)}/*`, effect: "deny" },
      ]),
      ...mcp.map((name): EnginePolicy => ({ action: "integration.use", resource: `mcp:${name}`, effect: "deny" })),
    ];
  }

  /**
   * Instructions, skills, commands and the agent in every chat (plan §5.1; fase 0 §5; brein-harnas-plan
   * §1.3): app rules plus the personal AGENTS.md, preferences, SOUL.md and USER.md; the shipped
   * BonzaiWork-onderdelen and then the user's own skills and commands from the personal brain (a
   * later source wins a name). The agent "Agent" speaks with the personal brain's `SOUL.md`.
   * Returns whether the engine got something new.
   */
  async function refreshGlobalContext(): Promise<boolean> {
    if (!host) return false;
    const root = personal()?.snapshot.path ?? null;
    const instructions = await composeInstructions(root);
    personalWarning = instructions.truncated ? "Je persoonlijke instructies zijn groter dan 32 KiB en worden ingekort meegestuurd. Maak ze korter." : null;
    let context: EngineGlobalContext;
    if (harnessEnabled) {
      const soul = root ? (await readFile(join(root, "SOUL.md"), "utf8").catch(() => "")).trim() || null : null;
      teamHarness = harnessRepo ? await readTeamHarness(repoRoot) : null;
      const composed = await composeHarness({ stateDirectory, personalRoot: root, repo: teamHarness, soul });
      harnessItemsView = composed.items;
      context = { instructions: instructions.text, skills: composed.skills, commands: composed.commands, agents: composed.agents };
    } else {
      // Without the harness: only the user's own skills, as before (plan §5.1).
      const skills: Record<string, string> = {};
      if (root) for (const item of await personalItems(root)) if (item.kind === "skill") skills[item.name] = item.path;
      harnessItemsView = [];
      context = { instructions: instructions.text, skills, commands: {}, agents: {} };
    }
    // A changed skill behind an existing junction is included through its modification time.
    const stamps = await Promise.all(Object.values(context.skills).map((folder) => skillStamp(folder)));
    const signature = JSON.stringify([context, stamps]);
    if (signature === globalContext) return false;
    await host.setEngineGlobalContext(context);
    globalContext = signature;
    return true;
  }

  /** Newest modification time in a skill folder (a few levels of files is enough). */
  async function skillStamp(folder: string): Promise<number> {
    let newest = 0;
    async function walk(dir: string, depth: number): Promise<void> {
      for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) { if (depth < 3) await walk(path, depth + 1); continue; }
        const info = await stat(path).catch(() => null);
        if (info && info.mtimeMs > newest) newest = info.mtimeMs;
      }
    }
    await walk(folder, 0);
    return newest;
  }

  const SKILL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

  /** After the user changed their own skills: recorded in the personal brain's history and live in the engine. */
  async function personalChanged(own: BrainSync): Promise<void> {
    if (!chatsWriteIn(own.snapshot)) await own.share();
    else personalDirty = true;
    await refreshGlobalContext();
  }

  /** Brein-harnas-plan §1.4: the user's own skills in the personal brain, from the Agent page or "Overal gebruiken" in a project. */
  async function personalSkill(request: Request, workspaceId: string, name: string): Promise<Response> {
    const own = known(workspaceId);
    if (!own || own.snapshot.kind !== "personal") return failure(404, "not_personal_brain", "Only the personal brain holds your own skills.");
    if (!SKILL_NAME.test(name)) return failure(400, "invalid_name", "A skill name is lowercase letters, digits and hyphens.");
    const folder = join(own.snapshot.path, ".opencode", "skills", name);
    if (request.method === "DELETE") {
      await rm(folder, { recursive: true, force: true });
      await personalChanged(own);
      return json({ ok: true, status: await own.status() });
    }
    const body = (await readBody(request)) ?? {};
    const content = text(body, "content") ?? "";
    const description = (text(body, "description") ?? "").replace(/\s+/g, " ");
    if (!content) return failure(400, "invalid_body", "Send content (and a description).");
    const file = content.startsWith("---") ? content : `---\nname: ${name}\ndescription: ${description || name}\n---\n\n${content.trimEnd()}\n`;
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "SKILL.md"), file);
    await personalChanged(own);
    return json({ ok: true, status: await own.status() });
  }

  type ItemRef = { kind: HarnessItemKind; name: string };
  const ITEM_KINDS: readonly HarnessItemKind[] = ["skill", "command", "agent", "template"];

  /** A valid item reference: a skill, command or agent name, or for `template` a governed path inside the brain. */
  function itemRef(kind: unknown, rawName: unknown): ItemRef | null {
    const found = ITEM_KINDS.find((candidate) => candidate === kind);
    const name = typeof rawName === "string" ? rawName.trim().replace(/\\/g, "/") : "";
    if (!found) return null;
    if (found === "template") return isTemplateItem(name) && !name.split("/").some((part) => part === "..") ? { kind: found, name } : null;
    return SKILL_NAME.test(name) ? { kind: found, name } : null;
  }

  function itemRefs(body: Record<string, unknown>): ItemRef[] {
    const items = Array.isArray(body.items) ? body.items : [];
    return items.flatMap((item): ItemRef[] => {
      if (!isRecord(item)) return [];
      const ref = itemRef(item.kind, item.name);
      return ref ? [ref] : [];
    });
  }

  /** The commit message of "Bijwerken" for copies: the team's version when the team provides every one, else BonzaiWork's. */
  async function updateMessage(copies: readonly ItemRef[]): Promise<string> {
    const provided = await Promise.all(copies.map((item) => providedBy(item.kind, item.name, teamHarness)));
    const repoVersion = teamHarness?.manifest.version ?? null;
    const allFromTeam = provided.length > 0 && provided.every((entry) => entry?.source === "repo");
    return allFromTeam && repoVersion ? `Skills van je team bijgewerkt naar ${repoVersion}` : `BonzaiWork-onderdelen bijgewerkt naar ${HARNESS_VERSION}`;
  }

  /**
   * Brein-harnas-plan fase 4 PR B and C (H3): "Bijwerken", "Uit het project halen" and "Zo laten" for
   * outdated copies of BonzaiWork-onderdelen or team skills in a project brain, and "Bijwerken"/
   * "Toevoegen" and "Zo laten" for the files of a brain's PARACODE starter (project brains and Mijn
   * agent). Never silent: one commit of the user's own.
   */
  async function harnessAction(request: Request, workspaceId: string, action: "update" | "remove" | "dismiss"): Promise<Response> {
    const sync = known(workspaceId);
    if (!sync) return notABrain();
    const items = itemRefs((await readBody(request)) ?? {});
    if (!items.length) return failure(400, "invalid_body", "Send items: [{ kind, name }].");
    const copies = items.filter((item) => item.kind !== "template");
    const files = items.filter((item) => item.kind === "template").map((item) => item.name);
    if (copies.length && sync.snapshot.kind !== "project") return failure(409, "not_project_brain", "Only a project brain holds copies of BonzaiWork-onderdelen.");
    if (files.length && action === "remove") return failure(400, "invalid_body", "A template file is updated or left as it is, never removed.");
    const target = templateTarget(sync.snapshot.kind);
    if (action === "dismiss") {
      // "Zo laten" for the version that provides the item now (the team's, the bundle's or the baked starter's).
      const current = await sync.status();
      const fallback = (kind: HarnessItemKind) => (kind === "template" ? currentTemplate(target)?.pulledOn ?? HARNESS_VERSION : teamHarness?.manifest.version ?? HARNESS_VERSION);
      await registry.dismiss(workspaceId, Object.fromEntries(items.map((item) => [itemKey(item.kind, item.name), current.outdated.find((entry) => entry.kind === item.kind && entry.name === item.name)?.to ?? fallback(item.kind)])));
      return json({ changed: [], status: await sync.status() });
    }
    const message = action === "remove"
      ? "BonzaiWork-onderdelen uit het project gehaald; BonzaiWork levert ze"
      : copies.length ? await updateMessage(copies) : `Sjabloon bijgewerkt naar ${brainTemplateLabel(sync.snapshot.kind)}`;
    const result = await sync.applyHarness(message, async () => [
      ...(action === "update" ? await updateItems(sync.snapshot.path, copies, teamHarness) : await removeItems(sync.snapshot.path, copies, teamHarness)),
      ...(action === "update" ? await updateTemplateFiles(sync.snapshot.path, target, files) : []),
    ]);
    await refreshPolicies();
    return json(result);
  }

  async function harnessDiff(request: Request, workspaceId: string): Promise<Response> {
    const sync = known(workspaceId);
    if (!sync) return notABrain();
    const url = new URL(request.url);
    const ref = itemRef(url.searchParams.get("kind"), url.searchParams.get("name"));
    if (!ref) return failure(400, "invalid_item", "Send kind and name.");
    const versions = ref.kind === "template"
      ? await templateFileVersions(sync.snapshot.path, templateTarget(sync.snapshot.kind), ref.name)
      : await itemVersions(sync.snapshot.path, ref.kind, ref.name, teamHarness);
    if (!versions) return failure(404, "item_not_found", "This brain has no copy of that item.");
    return json({ kind: ref.kind, name: ref.name, to: versions.to, diff: unifiedDiff(versions.copy, versions.shipped) });
  }

  /** The team repository for `GET /bonzaiwork/harness`. */
  async function repoView(): Promise<Record<string, unknown> | null> {
    if (!harnessRepo) return null;
    return { remote: harnessRepo.snapshot.remote, version: teamHarness?.manifest.version ?? null, status: await harnessRepo.status() };
  }

  /** Brein-harnas-plan §2.1 (fase 4 PR C): link, trust, update and unlink the team's repository of skills. */
  async function teamRepo(request: Request, action: "link" | "unlink" | "trust" | "update"): Promise<Response> {
    if (!harnessEnabled) return failure(404, "harness_off", "The BonzaiWork-onderdelen are off on this server.");
    if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
    if (action === "link") {
      if (harnessRepo) return failure(409, "repo_exists", "There is a team repository already; unlink it first.");
      const body = (await readBody(request)) ?? {};
      const url = text(body, "url") ?? "";
      const local = allowFileProtocol && url.startsWith("file://") ? url : null;
      const parsed = parseRemote(url);
      if (!local && !parsed.ok) return failure(400, "link_invalid", "This is not a repository link.");
      const remote = local ?? (parsed.ok ? parsed.link.sshUrl : "");
      await rm(repoRoot, { recursive: true, force: true });
      let made: BrainSync;
      try {
        made = await BrainSync.clone({ git, id: "harness-repo", kind: "project", mode: "read_only", remote, path: repoRoot, author, save: (next) => registry.setHarness({ ...registry.harness, repo: next }), log, platform, trustLayout: "harness" });
      } catch (error) {
        await rm(repoRoot, { recursive: true, force: true });
        if (error instanceof BrainCloneError) return failure(409, error.problem, error.message, { userMessage: error.message });
        throw error;
      }
      harnessRepo = made;
      await harnessRepo.open();
      await registry.setHarness({ ...registry.harness, repo: harnessRepo.snapshot });
      await refreshGlobalContext();
      await refreshPolicies();
      return json({ repo: await repoView() });
    }
    if (!harnessRepo) return failure(404, "repo_not_found", "There is no team repository.");
    if (action === "unlink") {
      harnessRepo.dispose();
      harnessRepo = null;
      teamHarness = null;
      await rm(repoRoot, { recursive: true, force: true });
      await registry.setHarness({ ...registry.harness, repo: null });
      await refreshGlobalContext();
      await refreshPolicies();
      return json({ repo: null });
    }
    if (action === "trust") {
      const body = (await readBody(request)) ?? {};
      const paths = Array.isArray(body.paths) ? body.paths.filter((value): value is string => typeof value === "string") : [];
      await harnessRepo.trust(paths);
      await refreshGlobalContext();
      await refreshPolicies();
      return json({ repo: await repoView() });
    }
    await updateTeamRepo();
    return json({ repo: await repoView() });
  }

  async function adoptSkill(request: Request, workspaceId: string): Promise<Response> {
    const own = known(workspaceId);
    if (!own || own.snapshot.kind !== "personal") return failure(404, "not_personal_brain", "Only the personal brain holds your own skills.");
    const body = (await readBody(request)) ?? {};
    const name = text(body, "name") ?? "";
    const fromId = text(body, "fromWorkspaceId") ?? "";
    const from = host?.workspaces().find((workspace) => workspace.id === fromId);
    if (!from || !SKILL_NAME.test(name)) return failure(400, "invalid_body", "Send fromWorkspaceId and the skill name.");
    const source = join(from.path, ".opencode", "skills", name);
    if (!await readFile(join(source, "SKILL.md"), "utf8").catch(() => null)) return failure(404, "skill_not_found", "That project has no skill of that name.");
    const target = join(own.snapshot.path, ".opencode", "skills", name);
    await rm(target, { recursive: true, force: true });
    // Text files only: a skill's scripts and notes travel, a stray binary does not (N5 stays for the rest).
    await cp(source, target, { recursive: true, filter: async (path) => (await stat(path)).isDirectory() || isTextFile(path) });
    if (body.move === true) {
      await rm(source, { recursive: true, force: true });
      // A project brain records the move as the user's own change, like a to-do ticked on Vandaag.
      const project = known(fromId);
      if (project && project.snapshot.kind === "project" && !chatsWriteIn(project.snapshot)) await project.recordOwn();
    }
    await personalChanged(own);
    return json({ ok: true, status: await own.status() });
  }

  async function saveProposals(): Promise<void> {
    await mkdir(dirname(proposalsFile), { recursive: true });
    const temporary = `${proposalsFile}.tmp-${randomBytes(6).toString("hex")}`;
    await writeFile(temporary, `${JSON.stringify(proposals, null, 2)}\n`, { mode: 0o600 });
    await rename(temporary, proposalsFile);
  }

  async function loadProposals(): Promise<void> {
    const raw = await readFile(proposalsFile, "utf8").catch(() => "[]");
    try {
      const parsed: unknown = JSON.parse(raw);
      proposals = Array.isArray(parsed) ? parsed.flatMap((item: unknown): PreferenceProposal[] => {
        if (typeof item !== "object" || item === null) return [];
        const id: unknown = Reflect.get(item, "id");
        const preference: unknown = Reflect.get(item, "preference");
        const reason: unknown = Reflect.get(item, "reason");
        const at: unknown = Reflect.get(item, "at");
        const file: unknown = Reflect.get(item, "file");
        const replaces: unknown = Reflect.get(item, "replaces");
        const identity = IDENTITY_FILES.find((name) => name === file) ?? null;
        // A change to a file this version does not know is dropped, never applied to the preferences.
        if (file !== undefined && file !== null && !identity) return [];
        return typeof id === "string" && typeof preference === "string"
          ? [{ id, preference, reason: typeof reason === "string" ? reason : null, at: typeof at === "number" ? at : Date.now(), file: identity, replaces: identity && typeof replaces === "string" ? replaces : null }] : [];
      }) : [];
    } catch {
      proposals = [];
    }
  }

  /**
   * Name and first paragraph from a brain's AGENTS.md (the old templates write both). A starter's
   * router ("AGENTS.md — PARA + CODE Brain Router", then a quoted note) names the file, not the
   * brain: then the folder is the name and there is no description.
   */
  async function describeBrain(sync: BrainSync): Promise<TeamBrain> {
    const { id, path, lastSyncAt } = sync.snapshot;
    const agents = await readFile(join(path, "AGENTS.md"), "utf8").catch(() => "");
    const heading = /^#\s+(.+)$/m.exec(agents)?.[1]?.trim();
    const title = heading && !heading.includes("{{") && !/^agents\.md\b/i.test(heading) ? heading : null;
    const description = agents.replace(/^#\s+.+$/m, "").trim().split(/\n\s*\n/)[0]?.replace(/\s+/g, " ").trim() ?? "";
    const folder = path.split(/[\\/]/).filter(Boolean).at(-1) ?? id;
    return { id, name: title ?? folder, description: /^[#|>]/.test(description) ? "" : description.slice(0, 300), root: path, lastSyncAt };
  }

  const access: PersonalAccess = {
    teamBrains: () => Promise.all([...syncs.values()].filter((sync) => sync.snapshot.kind === "project").map(describeBrain)),
    refresh: async (id) => {
      const sync = syncs.get(id);
      if (!sync || (await host?.runningSessions(id))?.length) return;
      await Promise.race([sync.prepareTurn(), new Promise((resolve) => setTimeout(resolve, 3_000))]);
    },
    root: () => personal()?.snapshot.path ?? null,
    excluded: () => personal()?.snapshot.excluded ?? [],
    wrote: () => { personalDirty = true; },
    propose: async (preference, reason, target) => {
      const file = target?.file ?? null;
      const replaces = target?.replaces ?? null;
      // The same change twice (a dream that read the same chat again) is one card.
      const same = proposals.find((item) => item.file === file && item.replaces === replaces && item.preference === preference);
      if (same) return same.id;
      const proposal: PreferenceProposal = { id: `${file ? "ident" : "pref"}_${randomBytes(6).toString("hex")}`, preference, reason, at: Date.now(), file, replaces };
      proposals = [...proposals, proposal];
      await saveProposals();
      return proposal.id;
    },
    dreamChats: () => dreaming.read(),
  };

  /**
   * Accepted: a preference goes into _meta/voorkeuren.md, a change to USER.md or SOUL.md replaces
   * its passage (or is added at the end); either counts from the next turn.
   */
  async function decide(id: string, decision: "accept" | "reject", edited: string | null): Promise<Response> {
    const proposal = proposals.find((item) => item.id === id);
    if (!proposal) return failure(404, "proposal_not_found", "Proposal not found.");
    const own = personal();
    if (decision === "accept" && !own) {
      // Between the switch-over of the old brain (PR D) and "Maak je agent": the card stays.
      const userMessage = "Maak eerst je agent; het voorstel blijft staan.";
      return failure(409, "personal_missing", "There is no personal brain to write in.", { userMessage, proposals });
    }
    proposals = proposals.filter((item) => item.id !== id);
    await saveProposals();
    if (decision === "accept" && own && proposal.file) {
      const file = join(own.snapshot.path, proposal.file);
      const current = await readFile(file, "utf8").catch(() => null);
      const next = (edited ?? proposal.preference).trim();
      let content: string;
      if (proposal.replaces !== null) {
        // The user (or another card) changed the passage since: never write over that.
        if (current === null || current.split(proposal.replaces).length !== 2) {
          const message = `${proposal.file} is veranderd sinds dit voorstel; het voorstel is vervallen.`;
          return failure(409, "proposal_stale", message, { userMessage: message, proposals });
        }
        content = current.replace(proposal.replaces, () => next);
      } else {
        content = current === null ? `${next}\n` : `${current.trimEnd()}\n\n${next}\n`;
      }
      await writeFile(file, content);
      if (!chatsWriteIn(own.snapshot)) await own.share();
      await refreshGlobalContext();
    } else if (decision === "accept" && own) {
      const file = join(own.snapshot.path, PREFERENCES_FILE);
      const current = await readFile(file, "utf8").catch(() => "# Mijn voorkeuren\n");
      const line = `- ${(edited ?? proposal.preference).replace(/\s+/g, " ").trim()}`;
      const next = /^## Geleerd\s*$/m.test(current)
        ? current.replace(/^## Geleerd\s*$/m, (heading) => `${heading}\n\n${line}`).replace(/\n\n\n+/g, "\n\n")
        : `${current.trimEnd()}\n\n## Geleerd\n\n${line}\n`;
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, next);
      // A running chat may be writing in the vault: then the quiet moment after it records this too.
      if (!chatsWriteIn(own.snapshot)) await own.share();
      await refreshGlobalContext();
    }
    return json({ ok: true, proposals });
  }

  /** Writes the engine config again when the policies changed (untrusted MCPs come and go). */
  async function refreshPolicies(): Promise<void> {
    const signature = JSON.stringify(enginePolicies());
    if (signature === policySignature || !host) return;
    policySignature = signature;
    await host.reloadEngineProviders().catch((error: unknown) => log("warn", "Engine policies not reloaded", { error: String(error) }));
    // The first write is what every folder opens with; later changes need a rebuild of open ones.
    if (appliedFolders === null) appliedFolders = JSON.stringify(closedFolders());
    else void reloadFoldersWhenQuiet();
  }

  async function activate(record: BrainRecord, path: string): Promise<BrainSync> {
    const sync = syncFor({ ...record, path });
    syncs.set(record.id, sync);
    await sync.open().catch((error: unknown) => log("warn", "Brain could not be opened", { brain: record.id, error: String(error) }));
    return sync;
  }

  /** Brains follow their workspace: one that is gone stops, one that (re)appears starts. */
  async function reconcile(): Promise<void> {
    if (!host) return;
    const workspaces = new Map(host.workspaces().map((workspace) => [workspace.id, workspace.path]));
    for (const [id, sync] of syncs) {
      if (!workspaces.has(id)) { sync.dispose(); syncs.delete(id); }
    }
    for (const record of registry.brains) {
      const path = workspaces.get(record.id);
      if (path && !syncs.has(record.id)) await activate(record, path);
    }
    for (const workspaceId of running.keys()) await pruneRunning(workspaceId).catch(() => undefined);
    await refreshPolicies();
    await dreaming.reconcile().catch((error: unknown) => log("warn", "Dream routine not reconciled", { error: String(error) }));
  }

  // --- the Stop hook (plan §3.3) ---------------------------------------------

  /** The chat the user sees: a sub-task's turn is recorded under its parent, so the app finds it. */
  async function rootChat(sessionId: string): Promise<{ id: string; title: string }> {
    const info = await host?.sessionInfo(sessionId);
    if (info?.parentId) return rootChat(info.parentId);
    return { id: sessionId, title: info?.title ?? "Chat" };
  }

  function onActivity(activity: SessionActivity): void {
    dreaming.onActivity(activity);
    // Every project counts: a chat anywhere may write in the personal brain.
    if (!syncs.has(activity.workspaceId) && !personal() && !registry.reads(activity.workspaceId).length) return;
    const set = running.get(activity.workspaceId) ?? new Set<string>();
    running.set(activity.workspaceId, set);
    const timer = quietTimers.get(activity.workspaceId);
    if (timer) { clearTimeout(timer); quietTimers.delete(activity.workspaceId); }
    announced.delete(activity.sessionId);
    if (activity.state === "running") {
      set.add(activity.sessionId);
      return;
    }
    set.delete(activity.sessionId);
    lastChat.set(activity.workspaceId, activity.sessionId);
    if (set.size === 0) {
      quietSoon(activity.workspaceId);
      return;
    }
    void pruneRunning(activity.workspaceId).catch(() => undefined);
  }

  /**
   * An idle event can be missed (the engine restarted, the feed reconnects without replay): ask the
   * engine which chats really run, so a project never stays "running" for good (review #5). Runs on
   * every idle event and every reconcile. Only ids known before the question can go: a chat that
   * starts while it is asked stays.
   */
  async function pruneRunning(workspaceId: string): Promise<void> {
    const set = running.get(workspaceId);
    if (!set?.size) return;
    // A turn the pull just announced may not run in the engine yet: it is not over before it began.
    const since = Date.now() - announcedGraceMs;
    const asked = [...set].filter((id) => (announced.get(id) ?? 0) < since);
    if (!asked.length) return;
    const live = await host?.runningSessions(workspaceId);
    if (!live) return;
    const gone = asked.filter((id) => !live.includes(id));
    if (!gone.length) return;
    for (const id of gone) { set.delete(id); announced.delete(id); }
    // Its turn ended unheard: record it like any other.
    const latest = gone.at(-1);
    if (latest) lastChat.set(workspaceId, latest);
    if (set.size === 0 && !quietTimers.has(workspaceId)) quietSoon(workspaceId);
  }

  /**
   * The pull comes right before a turn: the turn counts as running from here, so that when its
   * events are missed after all, the periodic check (pruneRunning) still records it.
   */
  function announceTurn(workspaceId: string, sessionId: string): void {
    const set = running.get(workspaceId) ?? new Set<string>();
    running.set(workspaceId, set);
    if (set.has(sessionId)) return;
    set.add(sessionId);
    announced.set(sessionId, Date.now());
  }

  function quietSoon(workspaceId: string): void {
    const quiet = setTimeout(() => {
      quietTimers.delete(workspaceId);
      void finish(workspaceId);
    }, quietMs);
    quiet.unref?.();
    quietTimers.set(workspaceId, quiet);
  }

  async function finish(workspaceId: string): Promise<void> {
    const sync = syncs.get(workspaceId);
    const chatId = lastChat.get(workspaceId);
    if (!chatId) return;
    // The engine may know of a run the event stream missed.
    const busy = await host?.runningSessions(workspaceId);
    if (busy && busy.length > 0) return;
    const { id: chat, title } = await rootChat(chatId);
    try {
      if (sync) await sync.finishTurn({ title, chatId: chat });
      // What a chat elsewhere wrote in the personal brain is recorded under that chat too.
      const own = personal();
      if (own && own !== sync && personalDirty) {
        personalDirty = false;
        await own.finishTurn({ title, chatId: chat });
      }
      if (sync?.snapshot.kind === "personal") personalDirty = false;
      await refreshPolicies();
      await refreshGlobalContext();
    } catch (error) {
      log("error", "Brain could not record a turn", { brain: workspaceId, error: String(error) });
    }
  }

  // --- routes ----------------------------------------------------------------

  const known = (workspaceId: string) => syncs.get(workspaceId);
  const notABrain = () => failure(404, "brain_not_found", "This project is not a brain.");

  async function checkRemote(request: Request): Promise<Response> {
    const body = await readBody(request);
    const url = body ? text(body, "url") : null;
    const parsed = parseRemote(url ?? "");
    if (!parsed.ok) return failure(400, `link_${parsed.reason}`, "This is not a repository link.");
    if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
    const check = await checkConnection(git, parsed.link, { ...sshOptions, cwd: stateDirectory });
    if (check.ok) return json({ ok: true, sshUrl: parsed.link.sshUrl, name: parsed.link.name, defaultBranch: check.defaultBranch, empty: check.empty });
    log("info", "Brain connection check failed", { problem: check.problem, detail: check.detail });
    return json({
      ok: false, sshUrl: parsed.link.sshUrl, name: parsed.link.name, problem: check.problem, message: remoteProblemMessage(check.problem, platform),
      ...(check.host ? { host: { name: parsed.link.host, port: parsed.link.port, fingerprints: check.host.fingerprints } } : {}),
    });
  }

  /** Stores a host key only if a fresh scan shows the fingerprints the user confirmed. */
  async function trustHost(request: Request): Promise<Response> {
    const body = await readBody(request);
    const url = body ? text(body, "url") : null;
    const confirmed = body && Array.isArray(body.fingerprints) ? body.fingerprints.filter((value): value is string => typeof value === "string") : [];
    const parsed = parseRemote(url ?? "");
    if (!parsed.ok || confirmed.length === 0) return failure(400, "invalid_body", "Send the link and the fingerprints that were shown.");
    const scan = await scanHostKeys(parsed.link, sshOptions);
    if (!scan || scan.fingerprints.join("\n") !== confirmed.join("\n")) {
      return failure(409, "host_key_mismatch", "The server now shows a different key than the one confirmed.");
    }
    await trustHostKeys(sshOptions.knownHostsFile, scan.lines);
    return json({ ok: true });
  }

  async function clone(request: Request): Promise<Response> {
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    const body = await readBody(request);
    const url = body ? text(body, "url") : null;
    const folderPath = body ? text(body, "folderPath") : null;
    const local = allowFileProtocol && url?.startsWith("file://") ? url : null;
    const parsed = parseRemote(url ?? "");
    if (!local && !parsed.ok) return failure(400, `link_${parsed.ok ? "invalid" : parsed.reason}`, "This is not a repository link.");
    if (!folderPath || !isAbsolute(folderPath)) return failure(400, "invalid_folder", "Choose a folder.");
    const remote = local ?? (parsed.ok ? parsed.link.sshUrl : "");
    const id = `job_${randomBytes(8).toString("hex")}`;
    const job: Job = { state: "running", path: folderPath, error: null, problem: null, sync: null, status: null };
    jobs.set(id, job);
    void (async () => {
      try {
        if (!git) throw new Error("not started");
        const sync = await BrainSync.clone({ git, id, kind: "project", mode: "auto", remote, path: folderPath, author, save: async () => {}, log, platform });
        job.sync = sync;
        job.status = await sync.open();
        job.state = "done";
      } catch (error) {
        job.state = "failed";
        job.problem = error instanceof BrainCloneError ? error.problem : "unknown";
        job.error = error instanceof BrainCloneError ? error.message : remoteProblemMessage("unknown", platform);
      }
      // A clone nobody registers (the dialog was closed) is let go after an hour; the folder stays.
      const forget = setTimeout(() => {
        if (jobs.get(id) !== job) return;
        job.sync?.dispose();
        jobs.delete(id);
      }, 60 * 60_000);
      forget.unref?.();
    })();
    return json({ jobId: id, sshUrl: remote }, 202);
  }

  function jobView(id: string, job: Job) {
    return { jobId: id, state: job.state, path: job.path, error: job.error, problem: job.problem, status: job.status };
  }

  async function register(request: Request, workspaceId: string): Promise<Response> {
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    const body = await readBody(request);
    if (!body) return failure(400, "invalid_body", "Expected a JSON object.");
    const workspace = host?.workspaces().find((candidate) => candidate.id === workspaceId);
    if (!workspace) return failure(404, "workspace_not_found", "Workspace not found.");
    const mode = MODES.find((candidate) => candidate === body.mode) ?? "auto";
    const kind = KINDS.find((candidate) => candidate === body.kind) ?? "project";
    const trusted = Array.isArray(body.trusted) ? body.trusted.filter((value): value is string => typeof value === "string") : [];
    const jobId = text(body, "jobId");
    let sync = known(workspaceId);
    if (jobId) {
      const job = jobs.get(jobId);
      if (!job || job.state !== "done" || !job.sync) return failure(409, "clone_not_ready", "The brain is not cloned yet.");
      if (!samePath(job.path, workspace.path, platform)) return failure(409, "folder_mismatch", "The workspace is not the cloned folder.");
      sync?.dispose();
      job.sync.dispose();
      if (kind === "personal" && personal()) return failure(409, "personal_exists", "There is a personal brain already.");
      const record: BrainRecord = { ...job.sync.snapshot, id: workspaceId, kind, mode };
      await registry.upsert(record);
      jobs.delete(jobId);
      sync = await activate(record, workspace.path);
    } else if (!sync && kind === "personal") {
      if (personal()) return failure(409, "personal_exists", "There is a personal brain already.");
      if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
      const excluded = Array.isArray(body.excluded) ? body.excluded.filter((value): value is string => typeof value === "string") : [];
      // The folder that was disconnected before: its record comes back as it was, so a linked
      // private repository and the excluded folders are not lost.
      const former = registry.formerPersonal;
      if (former?.id === workspaceId && former.kind === "personal" && former.gitDir && samePath(former.path, workspace.path, platform)
        && (await stat(former.gitDir).catch(() => null))?.isDirectory()) {
        const record: BrainRecord = { ...former, excluded: excluded.length ? excluded : former.excluded };
        await registry.upsert(record);
        sync = await activate(record, workspace.path);
        if (!chatsWriteIn(record)) await sync.share();
        await refreshPolicies();
        await refreshGlobalContext();
        return json({ workspaceId, status: await sync.status() });
      }
      const created = await BrainSync.initLocal({
        git, id: workspaceId, path: workspace.path, gitDir: join(stateDirectory, "history", `${workspaceId}.git`), excluded,
        author, save: (next) => registry.upsert(next), log, platform,
      });
      await registry.upsert(created.snapshot);
      created.dispose();
      sync = await activate(created.snapshot, workspace.path);
      // The starter, in a first commit that names it ("Sjabloon: …"): the template check reads that later.
      await sync.setUp({ name: text(body, "name") || "Mijn agent", description: "" });
      await carryOverPersonal(sync);
      if (!chatsWriteIn(sync.snapshot)) await sync.share();
      await refreshGlobalContext();
    } else if (!sync) {
      return failure(400, "invalid_body", "Send the jobId of a clone, or kind personal.");
    } else if (kind === "personal" && sync.snapshot.kind !== "personal") {
      // The brain from before the agent brain (PR D), or any project brain: it does not become the agent's.
      const userMessage = "Deze map is al een brein; maak je agent in een nieuwe map.";
      return failure(409, "brain_exists", "This folder is a brain already.", { userMessage });
    } else if (sync.snapshot.mode !== mode) {
      await sync.setMode(mode);
    }
    const status = trusted.length ? await sync.trust(trusted) : await sync.status();
    await refreshPolicies();
    if ((sync?.snapshot.kind ?? kind) === "personal") await refreshGlobalContext();
    return json({ workspaceId, status });
  }

  /** What a project that is not a brain yet can become (projectinstellingen → Brein). */
  async function candidate(workspaceId: string): Promise<Response> {
    const workspace = host?.workspaces().find((entry) => entry.id === workspaceId);
    if (!workspace || !git) return failure(404, "workspace_not_found", "Workspace not found.");
    const base = { cwd: workspace.path };
    const inside = await git.run(["rev-parse", "--git-dir"], base);
    if (inside.exitCode !== 0 || inside.stdout.trim() !== ".git") return json({ repository: null });
    const remote = (await git.run(["remote", "get-url", "origin"], base)).stdout.trim() || null;
    const branch = (await git.run(["symbolic-ref", "--short", "-q", "HEAD"], base)).stdout.trim() || null;
    return json({ repository: { remote, branch, ssh: remote !== null && /^(git@|ssh:\/\/)/.test(remote) } });
  }

  /** "Als brein synchroniseren" and "Deel als nieuw brein" (plan §4.1, fase 2). */
  async function become(request: Request, workspaceId: string, how: "adopt" | "publish"): Promise<Response> {
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    const workspace = host?.workspaces().find((entry) => entry.id === workspaceId);
    if (!workspace) return failure(404, "workspace_not_found", "Workspace not found.");
    if (known(workspaceId)) return failure(409, "already_brain", "This project is a brain already.");
    if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
    const body = (await readBody(request)) ?? {};
    const options = { git, id: workspaceId, path: workspace.path, author, save: (next: BrainRecord) => registry.upsert(next), log, platform };
    let made: BrainSync;
    try {
      if (how === "adopt") {
        made = await BrainSync.adopt({ ...options, mode: MODES.find((candidate) => candidate === body.mode) ?? "auto", allowFileProtocol });
      } else {
        const parsed = parseRemote(text(body, "url") ?? "");
        const local = allowFileProtocol && text(body, "url")?.startsWith("file://") ? text(body, "url") : null;
        if (!local && !parsed.ok) return failure(400, "link_invalid", "This is not a repository link.");
        made = await BrainSync.publish({ ...options, remote: local ?? (parsed.ok ? parsed.link.sshUrl : "") });
      }
    } catch (error) {
      if (error instanceof BrainCloneError) return failure(409, error.problem, error.message, { userMessage: error.message });
      throw error;
    }
    await registry.upsert(made.snapshot);
    made.dispose();
    const sync = await activate(made.snapshot, workspace.path);
    const status = how === "publish"
      ? await sync.firstShare({ name: text(body, "name") || workspace.path.split(/[\\/]/).filter(Boolean).at(-1) || "Brein", description: text(body, "description") ?? "" })
      : await sync.prepareTurn();
    await refreshPolicies();
    return json({ workspaceId, status });
  }

  /** Workflows run in any project folder that has them (plan §6.5); status comes from disk. */
  async function workflows(request: Request, params: Record<string, string>, action: "list" | "run" | "start" | "check"): Promise<Response> {
    const workspace = host?.workspaces().find((entry) => entry.id === params.workspaceId);
    if (!workspace) return failure(404, "workspace_not_found", "Workspace not found.");
    const root = workspace.path;
    const name = params.name ?? "";
    const stage = params.stage ?? "";
    if (action === "list") return json({ workflows: await listWorkflows(root) });
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    const body = (await readBody(request)) ?? {};
    if (action === "run") {
      const run = await newRun(root, name, text(body, "subject") ?? "", new Date());
      return json({ run, workflows: await listWorkflows(root) });
    }
    if (action === "start") {
      const started = await startStage(root, name, stage);
      if (!started.ok) {
        const userMessage = started.reason === "missing_input" ? `Deze invoer ontbreekt of is leeg: ${started.missing.join(", ")}` : "Deze stap kan nog niet starten.";
        return json({ code: started.reason, message: userMessage, userMessage, missing: started.missing }, 409);
      }
      return json(started);
    }
    if (body.model === true) {
      const prompt = await modelCheckPrompt(root, name, stage);
      return prompt ? json({ prompt, title: `Controle: ${stage.replace(/^\d{2}_/, "")}` }) : failure(404, "stage_not_found", "Stage not found.");
    }
    const verdict = body.verdict === "pass" || body.verdict === "fail" ? body.verdict : null;
    if (!verdict) return failure(400, "invalid_verdict", "Send verdict pass or fail.");
    const checked = await recordCheck(root, name, stage, { verdict, reason: text(body, "reason") ?? null, by: author().name, at: new Date() });
    return checked ? json({ stage: checked }) : failure(404, "stage_not_found", "Stage not found.");
  }

  /** "Breinen die dit project zonder vragen mag raadplegen" (plan §5.2, §8.2). */
  async function reads(request: Request, workspaceId: string): Promise<Response> {
    if (!host?.workspaces().some((entry) => entry.id === workspaceId)) return failure(404, "workspace_not_found", "Workspace not found.");
    if (request.method === "PUT") {
      if (host.readOnly) return failure(403, "read_only", "This device is read-only.");
      const body = await readBody(request);
      const brains = Array.isArray(body?.brains) ? body.brains.filter((entry): entry is string => typeof entry === "string") : null;
      if (!brains) return failure(400, "invalid_body", "Send brains: workspace ids.");
      await registry.setReads(workspaceId, brains.filter((id) => syncs.get(id)?.snapshot.kind === "project"));
    }
    return json({ brains: registry.reads(workspaceId) });
  }

  /** Answers brain-read questions in running chats of projects that may consult those brains. */
  async function answerProjectReads(): Promise<void> {
    await dreaming.answerQuestions().catch((error: unknown) => log("warn", "dream question not answered", { error: String(error) }));
    if (!host?.engineRequest) return;
    for (const [workspaceId, allowed] of Object.entries(registry.allReads)) {
      for (const sessionId of running.get(workspaceId) ?? []) {
        await answerBrainReads({ request: host.engineRequest, workspaceId, sessionId, allowed, brains: access.teamBrains, log: (message, fields) => log("info", message, fields) })
          .catch((error: unknown) => log("warn", "brain read question not answered", { error: String(error) }));
      }
    }
  }

  /**
   * Everything that changes a folder, the history or a chat needs the host token (the desktop
   * app), never a viewer token, and nothing changes on a read-only device (review #5).
   */
  function writable(route: BrainsRoute): BrainsRoute["handle"] {
    if (route.method === "GET") return route.handle;
    return (request, params) => (host?.readOnly ? Promise.resolve(failure(403, "read_only", "This device is read-only.")) : route.handle(request, params));
  }

  async function unregister(workspaceId: string): Promise<Response> {
    const sync = known(workspaceId);
    if (sync?.snapshot.kind === "personal") return disconnectPersonal(sync);
    sync?.dispose();
    syncs.delete(workspaceId);
    await registry.remove(workspaceId);
    await refreshPolicies();
    return json({ ok: true });
  }

  /**
   * "Loskoppelen": the personal brain stops counting in every chat. The folder, its notes and its
   * history stay where they are and the project stays a plain project; nothing is deleted. Never
   * while a chat runs: any chat may be writing in it.
   */
  async function disconnectPersonal(sync: BrainSync): Promise<Response> {
    for (const id of [...running.keys()]) await pruneRunning(id).catch(() => undefined);
    if (chatsWriteIn(sync.snapshot)) {
      const userMessage = "Er loopt nog een chat. Wacht tot die klaar is en koppel je brein dan los.";
      return failure(409, "chat_running", "A chat is still running.", { userMessage });
    }
    // What is still open goes into the history first, so connecting again starts from a clean state.
    await sync.recordOwn().catch((error: unknown) => log("warn", "Open changes not recorded before disconnecting", { error: String(error) }));
    const record = sync.snapshot;
    sync.dispose();
    syncs.delete(record.id);
    await registry.disconnectPersonal(record);
    personalDirty = false;
    // App rules only, no personal skills: from the next turn, in every project.
    await refreshGlobalContext();
    await refreshPolicies();
    return json({ ok: true });
  }

  async function list(): Promise<Response> {
    const brains = await Promise.all([...syncs.entries()].map(async ([workspaceId, sync]) => ({ workspaceId, path: sync.snapshot.path, status: await sync.status() })));
    return json({ brains });
  }

  /** UserPromptSubmit (plan §2): waits at most ~5 s, then the turn goes on. */
  async function pull(request: Request, workspaceId: string): Promise<Response> {
    const body = (await readBody(request)) ?? {};
    const sessionId = text(body, "sessionId");
    // A rebuild of the engine folders happens between turns, never into one: this turn waits for it.
    await reloadFoldersWhenQuiet(sessionId);
    const sync = known(workspaceId);
    const own = personal();
    if (!sync && !own) return notABrain();
    // The engine does not replay events: the turn is only heard when the folder's stream is open
    // before the prompt goes out (a project made a moment ago has none yet).
    const following = host?.followSessions?.(workspaceId) ?? Promise.resolve(true);
    if (sessionId) announceTurn(workspaceId, sessionId);
    const others = (await host?.runningSessions(workspaceId))?.filter((id) => id !== sessionId) ?? [];
    // Never update while another chat in this project runs (plan §4.2); fetching is fine.
    const work = sync ? (others.length ? sync.fetchOnly() : sync.prepareTurn()) : Promise.resolve(null);
    const personalWork = own && own !== sync ? own.prepareTurn() : Promise.resolve(null);
    const both = Promise.all([work, personalWork]);
    const timeout = new Promise<null>((resolve) => setTimeout(resolve, prepareTimeoutMs, null));
    const [done, heard] = await Promise.all([Promise.race([both, timeout]), following]);
    if (!heard) log("warn", "The engine's events for this project are not followed yet; the periodic check records the turn", { brain: workspaceId });
    void both.then(() => refreshPolicies()).catch(() => undefined);
    // Also when updating failed or took too long: the local version of the preferences counts (plan §5.1).
    if (await refreshGlobalContext()) await new Promise((resolve) => setTimeout(resolve, 500));
    return json({
      status: sync ? (done?.[0] ?? await sync.status()) : null,
      personal: own ? (own === sync ? null : done?.[1] ?? await own.status()) : null,
      warning: personalWarning,
      waited: done === null ? "timeout" : others.length ? "fetched" : "updated",
    });
  }

  async function act(workspaceId: string, run: (sync: BrainSync) => Promise<unknown>): Promise<Response> {
    const sync = known(workspaceId);
    if (!sync) return notABrain();
    const result = await run(sync);
    await refreshPolicies();
    return json(result);
  }

  async function settings(request: Request): Promise<Response> {
    if (request.method === "PUT") {
      const body = await readBody(request);
      const name = body ? text(body, "name") : null;
      const email = body ? text(body, "email") : null;
      if (!name || !email || !/^[^\s@]+@[^\s@]+$/.test(email)) return failure(400, "invalid_author", "Fill in a name and an e-mail address.");
      await registry.setAuthor({ name, email });
    }
    return json({ author: registry.author, suggested: registry.author ? null : suggestedAuthor(environment), managedSkills: harnessEnabled });
  }

  const mcpRoutes = ["POST", "GET", "DELETE"].map((method): BrainsRoute => ({
    method, path: "/bonzaiwork/brains/mcp", auth: "none", handle: (request) => handleMcpRequest(request, mcpToken, access),
  }));

  const routes: BrainsRoute[] = ([
    {
      method: "GET", path: "/bonzaiwork/harness", auth: "client",
      handle: async () => {
        if (!harnessEnabled) return failure(404, "harness_off", "The BonzaiWork-onderdelen are off on this server.");
        return json({
          version: HARNESS_VERSION,
          items: harnessItemsView.map(({ kind, name, source, version, description }) => ({ kind, name, source, version, description })),
          personal: personal()?.snapshot.id ?? null,
          // The brain from before the agent brain, while it is still a brain (PR D).
          previous: registry.harness.previousPersonal && syncs.has(registry.harness.previousPersonal)
            ? { workspaceId: registry.harness.previousPersonal, at: registry.harness.migratedAt } : null,
          repo: await repoView(),
        });
      },
    },
    { method: "PUT", path: "/bonzaiwork/harness/repo", auth: "host-token", handle: (request) => teamRepo(request, "link") },
    { method: "DELETE", path: "/bonzaiwork/harness/repo", auth: "host-token", handle: (request) => teamRepo(request, "unlink") },
    { method: "POST", path: "/bonzaiwork/harness/repo/trust", auth: "host-token", handle: (request) => teamRepo(request, "trust") },
    { method: "POST", path: "/bonzaiwork/harness/repo/update", auth: "host-token", handle: (request) => teamRepo(request, "update") },
    { method: "GET", path: "/bonzaiwork/brains/proposals", auth: "client", handle: async () => json({ proposals }) },
    {
      method: "POST", path: "/bonzaiwork/brains/proposals/:proposalId", auth: "host-token",
      handle: async (request, params) => {
        const body = (await readBody(request)) ?? {};
        const decision = body.decision === "accept" ? "accept" : body.decision === "reject" ? "reject" : null;
        if (!decision) return failure(400, "invalid_decision", "Send accept or reject.");
        return decide(params.proposalId, decision, text(body, "text") || null);
      },
    },
    { method: "POST", path: "/bonzaiwork/brains/check-remote", auth: "host-token", handle: (request) => checkRemote(request) },
    { method: "POST", path: "/bonzaiwork/brains/trust-host", auth: "host-token", handle: (request) => trustHost(request) },
    { method: "POST", path: "/bonzaiwork/brains/clone", auth: "host-token", handle: (request) => clone(request) },
    {
      method: "GET", path: "/bonzaiwork/brains/jobs/:jobId", auth: "host-token",
      handle: async (_request, params) => {
        const job = jobs.get(params.jobId);
        return job ? json(jobView(params.jobId, job)) : failure(404, "job_not_found", "Job not found.");
      },
    },
    // Before /:workspaceId, which would take "dreaming" for a workspace id.
    { method: "GET", path: "/bonzaiwork/brains/dreaming", auth: "client", handle: async () => json(dreaming.view()) },
    {
      method: "PUT", path: "/bonzaiwork/brains/dreaming", auth: "host-token",
      handle: async (request) => {
        const body = await readBody(request);
        if (typeof body?.enabled !== "boolean") return failure(400, "invalid_body", "Send enabled: true or false.");
        if (body.enabled && dreaming.view().killed) {
          return failure(409, "dreaming_killed", "Dreaming is turned off for this installation (BONZAIWORK_DREAMING=0).", { userMessage: "Dromen is uitgezet voor deze installatie." });
        }
        return json(await dreaming.setEnabled(body.enabled));
      },
    },
    { method: "GET", path: "/bonzaiwork/brains/settings", auth: "client", handle: (request) => settings(request) },
    { method: "PUT", path: "/bonzaiwork/brains/settings", auth: "host-token", handle: (request) => settings(request) },
    { method: "GET", path: "/bonzaiwork/brains", auth: "client", handle: () => list() },
    { method: "PUT", path: "/bonzaiwork/brains/:workspaceId", auth: "host-token", handle: (request, params) => register(request, params.workspaceId) },
    { method: "DELETE", path: "/bonzaiwork/brains/:workspaceId", auth: "host-token", handle: (_request, params) => unregister(params.workspaceId) },
    { method: "GET", path: "/bonzaiwork/brains/:workspaceId/status", auth: "client", handle: (_request, params) => act(params.workspaceId, (sync) => sync.status()) },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/pull", auth: "host-token", handle: (request, params) => pull(request, params.workspaceId) },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/sync", auth: "host-token", handle: (_request, params) => act(params.workspaceId, (sync) => sync.share()) },
    { method: "GET", path: "/bonzaiwork/brains/:workspaceId/history", auth: "client", handle: (_request, params) => act(params.workspaceId, async (sync) => ({ entries: await sync.history() })) },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/resolve", auth: "host-token",
      handle: async (request, params) => {
        const body = await readBody(request);
        // "ai": both versions go into the notes; the app starts a chat with `prompt` (plan §4.5).
        if (body?.strategy === "ai") return act(params.workspaceId, (sync) => sync.startAiMerge());
        if (body?.strategy !== "keep-mine-apart") return failure(400, "unsupported_strategy", "Use keep-mine-apart or ai.");
        return act(params.workspaceId, (sync) => sync.keepMineApart());
      },
    },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/trust", auth: "host-token",
      handle: async (request, params) => {
        const body = await readBody(request);
        const paths = body && Array.isArray(body.paths) ? body.paths.filter((value): value is string => typeof value === "string") : [];
        return act(params.workspaceId, (sync) => sync.trust(paths));
      },
    },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/repair", auth: "host-token", handle: (_request, params) => act(params.workspaceId, (sync) => sync.repair()) },
    {
      method: "PUT", path: "/bonzaiwork/brains/:workspaceId/excluded", auth: "host-token",
      handle: async (request, params) => {
        const body = (await readBody(request)) ?? {};
        const folders = Array.isArray(body.folders) ? body.folders.filter((value): value is string => typeof value === "string") : [];
        return act(params.workspaceId, (sync) => sync.setExcluded(folders));
      },
    },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/remote", auth: "host-token",
      handle: async (request, params) => {
        const sync = known(params.workspaceId);
        if (!sync) return notABrain();
        if (isCloudFolder(sync.snapshot.path)) return failure(409, "cloud_folder", "This folder is synced by a cloud service already.");
        const body = (await readBody(request)) ?? {};
        const parsed = parseRemote(text(body, "url") ?? "");
        const local = allowFileProtocol && text(body, "url")?.startsWith("file://") ? text(body, "url") : null;
        if (!local && !parsed.ok) return failure(400, "link_invalid", "This is not a repository link.");
        try {
          return await act(params.workspaceId, (brain) => brain.attachRemote(local ?? (parsed.ok ? parsed.link.sshUrl : "")));
        } catch (error) {
          if (error instanceof BrainCloneError) return failure(409, error.problem, error.message, { userMessage: error.message });
          throw error;
        }
      },
    },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/restore", auth: "host-token",
      handle: async (request, params) => {
        const body = (await readBody(request)) ?? {};
        const commit = text(body, "commit") ?? "";
        const path = text(body, "path");
        return act(params.workspaceId, async (sync) => {
          const status = path ? await sync.restoreFile(commit, path) : await sync.revertCommit(commit);
          await refreshGlobalContext();
          return status;
        });
      },
    },
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/workflows", auth: "client",
      handle: (request, params) => workflows(request, params, "list"),
    },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/workflows/:name/runs", auth: "host-token", handle: (request, params) => workflows(request, params, "run") },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/workflows/:name/stages/:stage/start", auth: "host-token", handle: (request, params) => workflows(request, params, "start") },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/workflows/:name/stages/:stage/check", auth: "host-token", handle: (request, params) => workflows(request, params, "check") },
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/reads", auth: "client",
      handle: (request, params) => reads(request, params.workspaceId),
    },
    { method: "PUT", path: "/bonzaiwork/brains/:workspaceId/reads", auth: "host-token", handle: (request, params) => reads(request, params.workspaceId) },
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/candidate", auth: "host-token",
      handle: (_request, params) => candidate(params.workspaceId),
    },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/adopt", auth: "host-token", handle: (request, params) => become(request, params.workspaceId, "adopt") },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/publish", auth: "host-token", handle: (request, params) => become(request, params.workspaceId, "publish") },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/setup", auth: "host-token",
      handle: async (request, params) => {
        const body = (await readBody(request)) ?? {};
        return act(params.workspaceId, (sync) => sync.setUp({ name: text(body, "name") ?? "", description: text(body, "description") ?? "" }));
      },
    },
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/concept", auth: "client",
      handle: async (request, params) => {
        const path = new URL(request.url).searchParams.get("path") ?? "";
        return act(params.workspaceId, async (sync) => ({ concept: await sync.concept(path) }));
      },
    },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/harness/update", auth: "host-token", handle: (request, params) => harnessAction(request, params.workspaceId, "update") },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/harness/remove", auth: "host-token", handle: (request, params) => harnessAction(request, params.workspaceId, "remove") },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/harness/dismiss", auth: "host-token", handle: (request, params) => harnessAction(request, params.workspaceId, "dismiss") },
    { method: "GET", path: "/bonzaiwork/brains/:workspaceId/harness/diff", auth: "client", handle: (request, params) => harnessDiff(request, params.workspaceId) },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/skills/adopt", auth: "host-token", handle: (request, params) => adoptSkill(request, params.workspaceId) },
    { method: "PUT", path: "/bonzaiwork/brains/:workspaceId/skills/:name", auth: "host-token", handle: (request, params) => personalSkill(request, params.workspaceId, params.name) },
    { method: "DELETE", path: "/bonzaiwork/brains/:workspaceId/skills/:name", auth: "host-token", handle: (request, params) => personalSkill(request, params.workspaceId, params.name) },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/verify", auth: "host-token",
      handle: async (request, params) => {
        const body = (await readBody(request)) ?? {};
        return act(params.workspaceId, (sync) => sync.verify(text(body, "path") ?? ""));
      },
    },
  ] satisfies BrainsRoute[]).map((route) => ({ ...route, handle: whenStarted(writable(route)) }));
  // The MCP routes first: `/bonzaiwork/brains/mcp` must never match `/bonzaiwork/brains/:workspaceId`.
  routes.unshift(...mcpRoutes.map((route) => ({ ...route, handle: whenStarted(route.handle) })));

  return {
    routes,
    enginePolicies,
    enginePermissions: () => ENGINE_PERMISSIONS,
    /** Routines: answer a run's brain-read questions for the brains it names. */
    answerBrainReads: async (workspaceId: string, sessionId: string, allowed: readonly string[]) => {
      if (!host?.engineRequest) return 0;
      return answerBrainReads({ request: host.engineRequest, workspaceId, sessionId, allowed, brains: access.teamBrains, log: (message, fields) => log("info", message, fields) });
    },
    /**
     * Vandaag (docs/bonzaiwork/persoonlijke-agent-plan.md): every brain folder on this laptop, who
     * writes here, and "BonzaiWork changed this folder outside a chat".
     */
    todayAccess: {
      brains: async () => Promise.all([...syncs.values()].map(async (sync) => ({ ...(await describeBrain(sync)), kind: sync.snapshot.kind, excluded: sync.snapshot.excluded ?? [], readOnly: sync.snapshot.mode === "read_only" }))),
      author,
      /** Whether a personal brain is connected; null while the brains are still starting. */
      personalConnected: (): boolean | null => (ready ? registry.brains.some((brain) => brain.kind === "personal") : null),
      /** Recorded now when no chat writes in the brain; otherwise the end of that chat's turn records it. */
      changed: async (id: string): Promise<void> => {
        const sync = syncs.get(id);
        if (!sync) return;
        if (chatsWriteIn(sync.snapshot)) {
          if (sync.snapshot.kind === "personal") personalDirty = true;
          return;
        }
        await sync.recordOwn().catch((error: unknown) => log("warn", "Brain change from Vandaag not recorded", { brain: id, error: String(error) }));
      },
    },
    /** Tests: the tools without the engine. */
    personalAccess: access,
    /** Tests: the nightly dream without the clock. */
    dreaming,
    async start(next: BrainsHost) {
      host = next;
      startedAt = Date.now();
      try {
        git = await createGit({
          gitDirectory, stateDirectory: join(stateDirectory, "git"), environment, platform,
          sshCommand: sshCommand(sshOptions), allowFileProtocol,
        });
        await ensureKnownHosts(sshOptions.knownHostsFile);
        await registry.load();
        ready = true;
        // Once, with the agent brain's starter in use; with the old personal template kept, later.
        if (!legacyPersonalTemplate && registry.harness.migratedAt === null) await migratePersonal();
        if (harnessEnabled && registry.harness.repo) {
          harnessRepo = new BrainSync({ git, record: { ...registry.harness.repo, path: repoRoot, mode: "read_only" }, author, save: (next) => registry.setHarness({ ...registry.harness, repo: next }), log, platform, trustLayout: "harness" });
          await harnessRepo.open().catch((error: unknown) => log("warn", "team skills repository could not be opened", { error: String(error) }));
        }
        await loadProposals();
        await dreaming.load();
        await reconcile();
        await refreshGlobalContext();
        // The engine reaches the brain tools in every project through this one entry (plan §5.2).
        await next.updateEngineMcp({
          breinen: { type: "remote", url: `http://127.0.0.1:${next.port}/bonzaiwork/brains/mcp`, headers: { authorization: `Bearer ${mcpToken}` }, codemode: false },
        });
        stopActivity = next.onSessionActivity(onActivity);
        reconcileTimer = setInterval(() => { void reconcile().catch(() => undefined); }, options.reconcileEveryMs ?? 10_000);
        reconcileTimer.unref?.();
        readsTimer = setInterval(() => { void answerProjectReads(); }, options.readsEveryMs ?? 1_500);
        readsTimer.unref?.();
        folderReloadTimer = setInterval(() => { void reloadFoldersWhenQuiet().catch(() => undefined); }, options.folderReloadEveryMs ?? 5_000);
        folderReloadTimer.unref?.();
        fetchTimer = setInterval(() => { void fetchQuietBrains(); }, fetchEveryMs);
        fetchTimer.unref?.();
      } catch (error) {
        next.log("error", "Brains failed to start", { error: error instanceof Error ? error.message : String(error) });
      } finally {
        markStarted();
      }
    },
    /** Tests: stop timers and streams. */
    stop() {
      stopActivity?.();
      harnessRepo?.dispose();
      if (reconcileTimer) clearInterval(reconcileTimer);
      if (fetchTimer) clearInterval(fetchTimer);
      if (folderReloadTimer) clearInterval(folderReloadTimer);
      if (readsTimer) clearInterval(readsTimer);
      for (const timer of quietTimers.values()) clearTimeout(timer);
      for (const sync of syncs.values()) sync.dispose();
    },
  };
}

export type BrainsServerHooks = ReturnType<typeof createBrainsServerHooks>;
