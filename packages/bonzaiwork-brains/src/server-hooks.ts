import { randomBytes } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { cp, mkdir, readdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

import { HARNESS_VERSION, harnessItems } from "@bonzaiwork/harness";
import { isAuthorEmail, PROJECTS_FOLDER, SHARED_FOLDER } from "@bonzaiwork/policy";

import { detachContextLayer, ITEM_NAME, LAYER_ID, linkInto, recordedContextFolders, removeLayerCopies, sharedLayerFiles, skillFile, syncContextLayer, type ContextLayerResult, type SkippedItem } from "./context-layer.ts";
import { createDreaming, DREAM_READ_ACTION, type DreamRoutines } from "./dream.ts";
import { createGit, type Git } from "./git.ts";
import { composeHarness, isTextFile, personalGiven, personalItems, type HarnessView } from "./harness.ts";
import { handleMcpRequest, type PersonalAccess, type TeamBrain } from "./mcp.ts";
import { composeInstructions, engineFindsPersonal, IDENTITY_FILES, isCloudFolder, PREFERENCES_FILE, type IdentityFile } from "./personal.ts";
import { answerBrainReads } from "./answers.ts";
import { comparablePath, createBrainActivity, folderContains, type QuietTurn } from "./brain-activity.ts";
import { applyTemplate } from "./template.ts";
import { markRootChatsUsed, projectContext, projectFolderIn, rootPlacement, scopePluginLatch, scopePluginState, writeScopePlugin, type RootPlacement } from "./project-root.ts";
import { checkProblemMessage, fetchProblemMessage } from "./messages.ts";
import { dateIn, makeProjectFolder } from "./project-folder.ts";
import { BrainRegistry } from "./registry.ts";
import { parseRemote, type RemoteLink } from "./remote.ts";
import { NOT_SHARED_FOLDER } from "./share.ts";
import { createSharing } from "./sharing.ts";
import { createTeamActions } from "./team-action.ts";
import { brainHistory, projectsOf, restoreSharedNote, type ProjectEntry, type RouteAnswer } from "./team-history.ts";
import { checkConnection, ensureKnownHosts, hostKeyChange, hostKnown, scanHostKeys, sshCommand, trustHostKeys, type SshOptions } from "./ssh.ts";
import { isList, logKeptProblem, readKeptJson, storageCode, type StorageCode } from "./plain-fs.ts";
import { BrainCloneError, BrainSync, PROJECT_MADE, stampOf, type Author, type BrainRecord, type BrainStatus, type OwnRecord } from "./sync.ts";
import { isRecord, KEPT_FOLDER } from "./trust.ts";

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
// Every chat of the user: only the dream's own chat is answered by the server (dream.ts).
const DREAM_PERMISSION: EnginePermission = { action: DREAM_READ_ACTION, resource: "*", effect: "ask" };
export const ENGINE_PERMISSIONS: readonly EnginePermission[] = [
  { action: "breinen_brein_zoeken", resource: "*", effect: "ask" },
  { action: "breinen_brein_lezen", resource: "*", effect: "ask" },
  DREAM_PERMISSION,
];
const PERSONAL_ENGINE_PERMISSIONS: readonly EnginePermission[] = [
  DREAM_PERMISSION,
  ...["brein_zoeken", "brein_lezen", "breinen_lijst", "brein_delen"].map((tool): EnginePermission => ({ action: `breinen_${tool}`, resource: "*", effect: "deny" })),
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
  /** The zone the dream's night and a new project's hub dates are in; the laptop's own by default. */
  timezone?: string;
  /** How long after the start a night missed while the app was closed is dreamt (default 2 min). */
  dreamCatchUpAfterMs?: number;
  /** The BonzaiWork-onderdelen (brein-harnas-plan): shipped skills, commands and the agent "Agent" in every project. BONZAIWORK_HARNESS=0 turns it off. */
  harness?: boolean;
  /** Whether team layers, team actions and their engine context are available. */
  teamKnowledge?: boolean;
  /** Whether the personal brain may link and sync to a private Git remote. */
  remotePersonalStorage?: boolean;
  /** The home folder the engine stops at (`engineFindsPersonal`); the laptop's own by default. */
  homeDirectory?: string;
  /**
   * New chats in a project run in the root of My agent, with the project's hub as context (docs/bonzaiwork/specs/project-chat-root/).
   * Off by default; never with team knowledge.
   */
  projectRootChats?: boolean;
  /** How long a new chat waits for the engine to say whether the scope plugin runs (default 5 s); a slower engine counts as "no". */
  pluginCheckMs?: number;
};

/**
 * Plan §7.4, laag 1: the AI runs no git and writes nothing in .git (fase 0 §6.4). Delen-op-verzoek
 * fase 4 (K4, D2, D3): nothing is written in a project's shared layer through `_gedeeld`, from the
 * werkmap or from Mijn agent (`10 Projects/X/_gedeeld/…`), nor in any opencode.json(c), where the
 * server names the layer's instructions, skills and commands; and a chat reads another project's
 * layer only through the brain tools: its own `_gedeeld/…` (no `/` before it) stays readable. Searching
 * another layer from a werkmap beside it is closed too (`external_directory`), as is the list of a
 * `_gedeeld` from Mijn agent; searching from Mijn agent has no rule (measured, fase 4). A guard rail:
 * the shell gets past.
 */
const LOCAL_ENGINE_POLICIES: readonly EnginePolicy[] = [
  { action: "tool.use", resource: "shell:git *", effect: "deny" },
  { action: "tool.use", resource: "edit:.git/*", effect: "deny" },
  { action: "tool.use", resource: "edit:*/.git/*", effect: "deny" },
  { action: "tool.use", resource: "edit:opencode.json*", effect: "deny" },
  { action: "tool.use", resource: "edit:*/opencode.json*", effect: "deny" },
];
export const BASE_ENGINE_POLICIES: readonly EnginePolicy[] = [
  ...LOCAL_ENGINE_POLICIES,
  // Nothing of the team runs (fase 8, H1): a shell command that names `_gedeeld` is closed. A guard rail next to the rule
  // in the instructions (APP_RULES): `cd _gedeeld && …`, `_GEDEELD` and a pattern the shell expands get past
  // (context-layer-probe.mjs, C6).
  { action: "tool.use", resource: `shell:*${SHARED_FOLDER}*`, effect: "deny" },
  { action: "tool.use", resource: `edit:${SHARED_FOLDER}/*`, effect: "deny" },
  { action: "tool.use", resource: `edit:*/${SHARED_FOLDER}/*`, effect: "deny" },
  { action: "tool.use", resource: `read:*/${SHARED_FOLDER}/*`, effect: "deny" },
  // Searching (grep, glob) checks `read` on its pattern, not its path; with a path outside the chat it asks `external_directory`.
  { action: "tool.use", resource: `external_directory:*/${SHARED_FOLDER}/*`, effect: "deny" },
  // The list of a `_gedeeld` itself, from Mijn agent (`10 Projects/X/_gedeeld`): the path of the folder is not under `*/_gedeeld/*`.
  { action: "tool.use", resource: `read:*/${SHARED_FOLDER}`, effect: "deny" },
];

class TeamContextBlocked extends Error {
  readonly code = "team_context_blocked";

  constructor() { super("The managed team context could not be detached. This workspace cannot be used by the agent until it is detached."); }
}

const BODY_LIMIT = 64 * 1024;
/** How long a finished job can still be asked about. */
const JOB_KEPT_MS = 60 * 60_000;
/** How long a new chat waits for the engine to confirm the scope plugin (measured: a location lists it about 300 ms after its first request), and how often it asks. */
const SCOPE_PLUGIN_CHECK_MS = 5_000;
const SCOPE_PLUGIN_POLL_MS = 250;

/** One folder, however it is written (`comparablePath`). */
export function samePath(a: string, b: string, platform: NodeJS.Platform): boolean {
  return comparablePath(a, platform) === comparablePath(b, platform);
}

function json(value: unknown, status = 200): Response {
  return Response.json(value, { status, headers: { "cache-control": "no-store" } });
}

function failure(status: number, code: string, message: string, extra: Record<string, unknown> = {}): Response {
  return json({ code, message, ...extra }, status);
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

/**
 * Fetching a project's shared layer (`POST /:workspaceId/shared`); it registers itself when done
 * (contract B8). `cancelled`: the shared layer was taken away while it ran (`unregister`); it then
 * registers nothing, or what it registered is taken away, and it ends as cancelled. `registering`:
 * set once it registers, so `unregister` waits for that and then takes it away; it fails when the
 * layer could not be written to brains.json (its record is then out of memory again). `over`: the
 * job has ended and its folder is clean.
 */
type Job = {
  state: "running" | "done" | "failed"; workspaceId: string; error: string | null; problem: string | null; status: BrainStatus | null;
  cancelled: boolean; registering: Promise<void> | null; over: Promise<void>;
};

export function createBrainsServerHooks(options: BrainsHooksOptions = {}) {
  const environment = options.environment ?? process.env;
  const platform = options.platform ?? process.platform;
  const teamKnowledge = options.teamKnowledge ?? true;
  const remotePersonalStorage = options.remotePersonalStorage ?? true;
  const projectRootChats = (options.projectRootChats ?? false) && !teamKnowledge;
  const stateDirectory = options.stateDirectory ?? (environment.BONZAIWORK_STATE_DIR?.trim() || join(homedir(), ".bonzaiwork"));
  const gitDirectory = options.gitDirectory ?? (environment.BONZAIWORK_GIT_DIRECTORY?.trim() || undefined);
  // The two BONZAIWORK_TEST_* variables exist for e2e/brains.e2e.ts; a packaged build never sets them.
  const quietMs = options.quietMs ?? (Number(environment.BONZAIWORK_TEST_QUIET_MS) || 15_000);
  const allowFileProtocol = options.allowFileProtocol ?? environment.BONZAIWORK_TEST_FILE_REMOTES === "1";
  const prepareTimeoutMs = options.prepareTimeoutMs ?? 5_000;
  // The BonzaiWork-onderdelen come from the app (harness.ts). BONZAIWORK_HARNESS=0 is the switch
  // back to the old setup of skills: the personal brain's own skills folder counts in every
  // project, nothing else.
  const harnessEnabled = options.harness ?? environment.BONZAIWORK_HARNESS?.trim() !== "0";
  const home = options.homeDirectory ?? homedir();
  const sshOptions: SshOptions = { knownHostsFile: join(stateDirectory, "known_hosts"), platform, environment, ...options.ssh };
  const registry = new BrainRegistry(join(stateDirectory, "brains.json"));
  // The plugin that keeps the searches of a chat in the root inside its project is loaded when chats are placed, and
  // stays loaded once they have been: a chat that was placed keeps running in the root after the flag is turned off.
  // An installation that never used the flag has an engine config exactly as before.
  let scopePlugin: { package: string } | null = null;
  let scopePluginProblem: string | null = null;
  let rootChatsReady = projectRootChats;
  if (projectRootChats || existsSync(scopePluginLatch(stateDirectory))) {
    try {
      scopePlugin = writeScopePlugin(stateDirectory);
      if (projectRootChats) markRootChatsUsed(stateDirectory);
    } catch (error) {
      // Without the plugin a chat in the root could search the whole of My agent: then no chat is placed.
      rootChatsReady = false;
      scopePluginProblem = String(error);
    }
  }
  // The upstream engine proxy can receive requests while the server is starting. Never let one
  // into a potentially linked workspace before the registry has been read.
  let setContextReady = (_ready: boolean) => {};
  const contextReady = new Promise<boolean>((resolve) => { setContextReady = resolve; });
  /** The copies of the team's skills (context-layer.ts, ronde 3 H1): `<stateDir>/context/<id>/skills/<name>`, outside every clone and werkmap. */
  const contextRoot = join(stateDirectory, "context");
  const sharedRoot = join(stateDirectory, "shared");

  let host: BrainsHost | null = null;
  let git: Git | null = null;
  const syncs = new Map<string, BrainSync>();
  const jobs = new Map<string, Job>();
  // Which brain a turn belongs to, and when every chat in it is quiet (brain-activity.ts). Only the
  // personal brain: no chat runs in a shared layer, a turn in a werkmap is the personal brain's (B5).
  const activity = createBrainActivity({
    host: () => host,
    brains: () => {
      const own = personal()?.snapshot;
      return own ? [{ id: own.id, path: own.path }] : [];
    },
    platform,
    quietMs,
    announcedGraceMs: options.announcedGraceMs ?? 10_000,
    quiet: (turn) => finish(turn),
  });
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
  const timezone = options.timezone ?? (Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Amsterdam");

  /** A round of `fetchQuietBrains` runs. */
  let fetching = false;

  /**
   * Periodic: a shared layer is brought up to date at once, no chat writes in it (contract B11, V6).
   * The personal brain only looks, and waits while a chat runs. A tick while the last round still runs is
   * skipped: rounds that queue up behind each other in a brain make everything else there wait (G123).
   */
  async function fetchQuietBrains(): Promise<void> {
    if (fetching) return;
    fetching = true;
    try {
      for (const [id, sync] of syncs) {
        const { kind, remote } = sync.snapshot;
        if (kind === "shared") {
          if (!teamKnowledge) continue;
          await updateLayer(id, sync).catch((error: unknown) => log("warn", "periodic update of a shared layer failed", { brain: id, error: String(error) }));
          continue;
        }
        if (!remotePersonalStorage || !remote || (await activity.engineRunning(id))?.length) continue;
        await sync.fetchOnly().catch((error: unknown) => log("warn", "periodic brain fetch failed", { brain: id, error: String(error) }));
      }
    } finally {
      fetching = false;
    }
  }
  const mcpToken = `bwb_${randomBytes(32).toString("base64url")}`;
  /**
   * The personal brain was written through its tools: by one of these chats (the ones that ran at
   * that moment; the tools do not say which chat calls them). Their quiet moment records it under
   * their title. `personalUnheard`: written while no chat was known to run.
   */
  const personalWriters = new Set<string>();
  let personalUnheard = false;
  /** The user's own change (Vandaag, a skill) while chats ran: "Eigen wijzigingen" once all are quiet. */
  let personalOwnPending = false;
  let globalContext = "";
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
    timezone,
    now: () => Date.now(),
    catchUpFrom: () => startedAt + (options.dreamCatchUpAfterMs ?? 2 * 60_000),
    log: (level, message, fields) => log(level, message, fields),
  });

  /** What the engine's config folder holds now, for `GET /bonzaiwork/harness`. */
  let harnessItemsView: HarnessView[] = [];
  let markStarted = () => {};
  const started = new Promise<void>((resolve) => { markStarted = resolve; });
  const whenStarted = (handle: BrainsRoute["handle"]): BrainsRoute["handle"] => async (request, params) => {
    const ready = await Promise.race([started.then(() => true), new Promise<false>((resolve) => setTimeout(resolve, 30_000, false))]);
    return ready && git ? handle(request, params) : failure(503, "starting", "BonzaiWork is still starting.");
  };
  const log: Log = (level, message, fields) => host?.log(level, message, fields);

  /**
   * Whether the engine runs the scope plugin where a chat in the root will run: asked of the engine itself, not assumed
   * from the config that was written. The first question for a location is answered with an empty list while it
   * starts (about 300 ms), so an empty or incomplete list is asked again, up to the budget; a plugin the engine reports
   * as failed is an answer at once. Fails closed: whatever is still unclear at the end counts as "no".
   */
  async function scopePluginRunning(workspaceId: string): Promise<boolean> {
    const ask = host?.engineRequest;
    const deadline = Date.now() + (options.pluginCheckMs ?? SCOPE_PLUGIN_CHECK_MS);
    let unclear = ask ? "no answer from the engine" : "the engine cannot be asked";
    while (ask && Date.now() < deadline) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const answer = await Promise.race([
          ask.call(host, workspaceId, "GET", "/api/plugin"),
          new Promise<null>((resolve) => { timer = setTimeout(resolve, Math.max(1, deadline - Date.now()), null); }),
        ]);
        if (answer === null) break;
        const state = answer.status === 200 ? scopePluginState(answer.body) : { state: "waiting" as const, reason: `the engine answered ${answer.status}` };
        if (state.state === "active") return true;
        if (state.state === "failed") {
          log("warn", "The engine could not start the project scope plugin; this chat starts in its project's folder", { workspace: workspaceId, error: state.error });
          return false;
        }
        unclear = state.reason;
      } catch (error) {
        unclear = String(error);
      } finally {
        clearTimeout(timer);
      }
      await new Promise((resolve) => setTimeout(resolve, Math.min(SCOPE_PLUGIN_POLL_MS, Math.max(1, deadline - Date.now()))));
    }
    log("warn", "The project scope plugin is not confirmed running in the engine; this chat starts in its project's folder", { workspace: workspaceId, reason: unclear });
    return false;
  }

  // Never from the git config of this computer (fase 7, C6): without a set author, BonzaiWork records as itself.
  const author = (): Author => registry.author ?? { name: "BonzaiWork", email: "bonzaiwork@localhost" };

  function syncFor(record: BrainRecord, checkedOut?: ReadonlyMap<string, string>): BrainSync {
    if (!git) throw new Error("brains not started");
    return new BrainSync({
      git, record, author, checkedOut, remotePersonalStorage, save: (next) => registry.upsert(next), log, platform, busy: async () => chatsWriteIn(record),
      // A key of the server that changed: what it offers now and what was known, for the user to compare (G96).
      hostKeys: async (remote) => {
        const parsed = parseRemote(remote);
        return parsed.ok ? hostKeyChange(parsed.link, sshOptions) : null;
      },
      // A shared layer keeps what was changed in it outside BonzaiWork in its project's werkmap (ronde 3, C1).
      keepIn: () => (record.kind === "shared" ? host?.workspaces().find((workspace) => workspace.id === record.id)?.path ?? null : null),
      // Online again: what waited to be shared with this layer's team goes now (delen-op-verzoek fase 5, D11).
      ...(record.kind === "shared" ? { updated: () => { void sharing.retry(record.id).catch((error: unknown) => log("warn", "waiting share not retried", { brain: record.id, error: String(error) })); } } : {}),
    });
  }

  /**
   * A chat runs that may write in this brain: for the personal brain any chat (its tools reach it
   * from every project). No chat writes in a shared layer: it never waits (contract B11).
   */
  function chatsWriteIn(record: Pick<BrainRecord, "kind">): boolean {
    return record.kind === "personal" && activity.anyRunning();
  }

  const personal = (): BrainSync | undefined => [...syncs.values()].find((sync) => sync.snapshot.kind === "personal");

  /**
   * Other brains only through the brains MCP (plan §5.2, fase 0 §6.6): without a rule the AI reads
   * and writes any folder outside its project with read/write/edit. Every brain folder, the personal
   * brain and the engine's config folder get a deny with the absolute path; inside a folder the
   * engine uses relative paths, so the chats in that brain itself are not touched. A guard rail:
   * grep with the path and the shell still get past.
   */
  function disabledTeamFolders(): string[] {
    if (teamKnowledge) return [];
    const paths = [sharedRoot, contextRoot, ...registry.brains.filter((record) => record.kind === "shared").map((record) => record.path)];
    return [...new Set(paths.flatMap((path) => {
      try { return [path, realpathSync(path)]; }
      catch { return [path]; }
    }))];
  }

  function closedFolders(): string[] {
    const folders = [...[...syncs.values()].map((sync) => sync.snapshot.path), ...disabledTeamFolders(), ...(host?.engineConfigDirectory ? [host.engineConfigDirectory] : [])];
    return [...new Set(folders.flatMap(absoluteFolder))].sort();
  }

  /** A rule's resource for everything in `folder`; Windows paths can reach the engine with either separator. */
  function absoluteFolder(folder: string): string[] {
    const clean = folder.replace(/[*?]/g, "").replace(/[\\/]+$/, "");
    return clean.includes("\\") ? [`${clean}\\*`, `${clean.replace(/\\/g, "/")}/*`] : [`${clean}/*`];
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

  /**
   * The personal brain's workflows and system files (`HARNESS/`, `_system/`: the Registry, the Index, the templates). Its
   * `AGENTS.md` sends a chat there from every project, and a chat reads them with the plain read tool on their absolute
   * path: closed with the rest of the brain, the chat stopped before it could follow a workflow. The brain tools read
   * their Markdown all the same, so this opens no notes of the user's (besides Markdown there is only the template's
   * validator); editing stays closed. After the denies: the last matching rule wins.
   */
  function personalWorkflowFolders(): string[] {
    const root = personal()?.snapshot.path;
    return root ? ["HARNESS", "_system"].flatMap((folder) => absoluteFolder(join(root, folder))) : [];
  }

  function enginePolicies(): EnginePolicy[] {
    // The preferences file (plan §7.3). The path is relative to the project folder and counts in every
    // project (fase 0 §6.4); the shell still gets past.
    const own = personal();
    return [
      ...(teamKnowledge ? BASE_ENGINE_POLICIES : LOCAL_ENGINE_POLICIES),
      ...(own ? [{ action: "tool.use", resource: `edit:${PREFERENCES_FILE}`, effect: "deny" } satisfies EnginePolicy] : []),
      ...closedFolders().flatMap((folder): EnginePolicy[] => [
        { action: "tool.use", resource: `read:${folder}`, effect: "deny" },
        { action: "tool.use", resource: `edit:${folder}`, effect: "deny" },
      ]),
      ...[...managedSkillFolders(), ...personalWorkflowFolders()].map((folder): EnginePolicy => ({ action: "tool.use", resource: `read:${folder}`, effect: "allow" })),
      ...[...new Set(disabledTeamFolders().flatMap(absoluteFolder))].flatMap((folder): EnginePolicy[] => [
        { action: "tool.use", resource: `read:${folder}`, effect: "deny" },
        { action: "tool.use", resource: `read:${folder.slice(0, -2)}`, effect: "deny" },
        { action: "tool.use", resource: `external_directory:${folder}`, effect: "deny" },
        { action: "tool.use", resource: `shell:*${folder.slice(0, -2)}*`, effect: "deny" },
      ]),
      // The app's own folder (delen-op-verzoek fase 5, R12): the AI's tools write nothing there: not in the share
      // proposals, the preferences cards, brains.json, the clones or the copies of the team's skills (ronde 3, H1),
      // whose attachments it reads without a rule (measured, C4 `c4.state.*` and `c4.copy.*`).
      // The clones and the copies of the team's skills are there too: no shell command that names the folder (H1, C6).
      ...absoluteFolder(stateDirectory).flatMap((folder): EnginePolicy[] => [
        { action: "tool.use", resource: `edit:${folder}`, effect: "deny" },
        { action: "tool.use", resource: `shell:*${folder.slice(0, -2)}*`, effect: "deny" },
      ]),
    ];
  }

  /**
   * Instructions, skills, commands and the agent in every chat (plan §5.1; fase 0 §5; brein-harnas-plan
   * §1.3): app rules plus the personal AGENTS.md, preferences, SOUL.md and USER.md; the shipped
   * BonzaiWork-onderdelen and then the user's own skills and commands from the personal brain (a
   * later source wins a name). The agent "Agent" speaks with the personal brain's `SOUL.md`. What
   * the engine finds by itself in a personal brain in the home folder (its `AGENTS.md`, skills and
   * commands) is not given a second time (delen-op-verzoek fase 4, K3, D9). Returns whether the
   * engine got something new.
   */
  async function refreshGlobalContext(): Promise<boolean> {
    if (!host) return false;
    const root = personal()?.snapshot.path ?? null;
    const instructions = await composeInstructions(root, home, { teamKnowledge, remotePersonalStorage });
    const personalByEngine = root !== null && engineFindsPersonal(root, home);
    personalWarning = instructions.warning;
    let context: EngineGlobalContext;
    if (harnessEnabled) {
      const soul = root ? (await readFile(join(root, "SOUL.md"), "utf8").catch(() => "")).trim() || null : null;
      const composed = await composeHarness({ stateDirectory, personalRoot: root, soul, personalByEngine, teamKnowledge });
      harnessItemsView = composed.items;
      context = { instructions: instructions.text, skills: composed.skills, commands: composed.commands, agents: composed.agents };
    } else {
      // Without the harness: only the user's own skills, as before (plan §5.1).
      const { skills } = await personalGiven(root ? await personalItems(root) : [], personalByEngine);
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

  /** The user's own change in the personal brain: recorded now, or as their own once every chat is quiet. */
  async function ownChange(own: BrainSync, record?: OwnRecord): Promise<void> {
    if (!chatsWriteIn(own.snapshot)) await own.share(record);
    // Once every chat is quiet, as the user's own change: the chats' work may be in it too.
    else personalOwnPending = true;
  }

  /** After the user changed their own skills: recorded in the personal brain's history and live in the engine. */
  async function personalChanged(own: BrainSync): Promise<void> {
    await ownChange(own);
    await refreshGlobalContext();
  }

  /** Brein-harnas-plan §1.4: the user's own skills in the personal brain, from the Agent page or "Overal gebruiken" in a project. */
  async function personalSkill(request: Request, workspaceId: string, name: string): Promise<Response> {
    const own = known(workspaceId);
    if (!own || own.snapshot.kind !== "personal") return failure(404, "not_personal_brain", "Only the personal brain holds your own skills.");
    if (!ITEM_NAME.test(name)) return failure(400, "invalid_name", "A skill name is lowercase letters, digits and hyphens.");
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
    // The head as safe YAML (a colon in the description is no new key), as the engine and the Agent page read it.
    const file = content.startsWith("---") ? content : skillFile(name, description || name, `\n${content.trimEnd()}\n`);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "SKILL.md"), file);
    await personalChanged(own);
    return json({ ok: true, status: await own.status() });
  }

  /** "Overal gebruiken": a project's skill goes to the personal brain; with `move` it leaves the project. */
  async function adoptSkill(request: Request, workspaceId: string): Promise<Response> {
    const own = known(workspaceId);
    if (!own || own.snapshot.kind !== "personal") return failure(404, "not_personal_brain", "Only the personal brain holds your own skills.");
    const body = (await readBody(request)) ?? {};
    const name = text(body, "name") ?? "";
    const fromId = text(body, "fromWorkspaceId") ?? "";
    const from = host?.workspaces().find((workspace) => workspace.id === fromId);
    if (!from || !ITEM_NAME.test(name)) return failure(400, "invalid_body", "Send fromWorkspaceId and the skill name.");
    const source = join(from.path, ".opencode", "skills", name);
    if (!await readFile(join(source, "SKILL.md"), "utf8").catch(() => null)) return failure(404, "skill_not_found", "That project has no skill of that name.");
    const target = join(own.snapshot.path, ".opencode", "skills", name);
    await rm(target, { recursive: true, force: true });
    // Text files only: a skill's scripts come along on this computer, a stray binary does not. It stays on this device (ronde 5).
    await cp(source, target, { recursive: true, filter: async (path) => (await stat(path)).isDirectory() || isTextFile(path) });
    // A werkmap is in the personal brain: the move is recorded there with the rest.
    if (body.move === true) await rm(source, { recursive: true, force: true });
    await personalChanged(own);
    return json({ ok: true, status: await own.status() });
  }

  /** False when `proposals.json` could not be read nor put aside at the start: it is never written over then (ronde 7, R1). */
  let proposalsWritable = true;
  /** What the start found when `proposals.json` could not be read (G89; `StorageCode`). */
  let proposalsFound: StorageCode | null = null;

  async function saveProposals(): Promise<void> {
    if (!proposalsWritable) return;
    await mkdir(dirname(proposalsFile), { recursive: true });
    const temporary = `${proposalsFile}.tmp-${randomBytes(6).toString("hex")}`;
    await writeFile(temporary, `${JSON.stringify(proposals, null, 2)}\n`, { mode: 0o600 });
    await rename(temporary, proposalsFile);
  }

  /** `proposals.json` as it was kept; one that cannot be read is put aside, never written over with an empty list (R1). */
  async function loadProposals(): Promise<void> {
    const kept = await readKeptJson(proposalsFile, stampOf(Date.now(), true), isList);
    logKeptProblem("proposals.json", kept, log);
    proposalsFound = storageCode(kept);
    if (kept.kind === "stuck") proposalsWritable = false;
    proposals = kept.kind === "read" ? kept.value.flatMap((item: unknown): PreferenceProposal[] => {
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
  }

  /** The last part of a folder path. */
  const folderOf = (path: string): string | null => path.split(/[\\/]/).filter(Boolean).at(-1) ?? null;

  /**
   * A brain for the tools and Vandaag. A project's shared layer is named after its werkmap (the
   * project's folder in the personal brain); its description is the first paragraph of the clone's
   * AGENTS.md, and `root` is the clone. The personal brain: the heading of its AGENTS.md, else its
   * folder. A starter's router ("AGENTS.md — PARA + CODE Brain Router", then a quoted note) names the
   * file, not the brain: then there is no description.
   */
  async function describeBrain(sync: BrainSync): Promise<TeamBrain> {
    const { id, kind, path, lastSyncAt } = sync.snapshot;
    const agents = await readFile(join(path, "AGENTS.md"), "utf8").catch(() => "");
    const heading = /^#\s+(.+)$/m.exec(agents)?.[1]?.trim();
    const title = heading && !heading.includes("{{") && !/^agents\.md\b/i.test(heading) ? heading : null;
    const description = agents.replace(/^#\s+.+$/m, "").trim().split(/\n\s*\n/)[0]?.replace(/\s+/g, " ").trim() ?? "";
    const werkmap = kind === "shared" ? host?.workspaces().find((workspace) => workspace.id === id)?.path : undefined;
    const name = kind === "shared" ? (werkmap ? folderOf(werkmap) : null) ?? title ?? id : title ?? folderOf(path) ?? id;
    return { id, name, description: /^[#|>]/.test(description) ? "" : description.slice(0, 300), root: path, lastSyncAt };
  }

  const access: PersonalAccess = {
    teamKnowledge,
    teamBrains: () => teamKnowledge ? Promise.all([...syncs.values()].filter((sync) => sync.snapshot.kind === "shared").map(describeBrain)) : Promise.resolve([]),
    // A shared layer before it is read: brought up to date at once, no chat writes in it (B11).
    refresh: async (id) => {
      const sync = syncs.get(id);
      if (!sync || (sync.snapshot.kind === "shared" ? !teamKnowledge : (await activity.engineRunning(id))?.length)) return;
      const updated = sync.snapshot.kind === "shared" ? updateLayer(id, sync) : sync.prepareTurn();
      await Promise.race([updated, new Promise((resolve) => setTimeout(resolve, 3_000))]);
    },
    root: () => personal()?.snapshot.path ?? null,
    wrote: () => {
      const live = activity.liveSessions();
      for (const id of live) personalWriters.add(id);
      if (!live.length) personalUnheard = true;
    },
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
    share: async (sessionId, args) => teamKnowledge ? sharing.propose(sessionId, args) : { ok: false, text: "Teamkennis staat uit." },
  };

  /**
   * The workspace a chat runs in, as the events, the pull or the engine tell, and the chat the user sees (a
   * sub-task's parent). Only from the engine: the AI has no say in it (delen-op-verzoek fase 5, D1).
   */
  async function chatOf(sessionId: string): Promise<{ workspaceId: string | null; chatId: string }> {
    const { id: chatId } = await rootChat(sessionId);
    let workspaceId = activity.workspaceOf(sessionId) ?? activity.workspaceOf(chatId);
    for (const [id, sync] of syncs) {
      if (workspaceId) break;
      if (sync.snapshot.kind !== "shared") continue;
      const live = await host?.runningSessions(id).catch(() => null);
      if (live?.includes(sessionId) || live?.includes(chatId)) workspaceId = id;
    }
    return { workspaceId, chatId };
  }

  /** The shared layer of a project while it is active; the same for a share proposal and an action without a card. */
  const sharedLayer = (id: string): BrainSync | null => {
    const sync = teamKnowledge ? syncs.get(id) : undefined;
    return sync?.snapshot.kind === "shared" ? sync : null;
  };
  const readOnly = () => host?.readOnly ?? true;

  /** The projects (fase 6): the same check as `addShared` (team-history.ts). */
  const projects = () => {
    const own = personal();
    return projectsOf(
      host?.workspaces() ?? [],
      (path) => own !== undefined && samePath(dirname(path), join(own.snapshot.path, PROJECTS_FOLDER), platform),
      (id) => sharedLayer(id) !== null,
    );
  };
  const answer = ({ status, body }: RouteAnswer): Response => json(body, status);

  // Delen op verzoek, fase 5: share proposals and the one way to the team (sharing.ts).
  const sharing = createSharing({
    file: join(stateDirectory, "shares.json"),
    layer: sharedLayer,
    registered: (id) => teamKnowledge && registry.find(id)?.kind === "shared",
    werkmap: (id) => host?.workspaces().find((workspace) => workspace.id === id)?.path ?? null,
    author: () => registry.author,
    readOnly,
    chatOf,
    refresh: (id) => access.refresh(id),
    recordPersonal: async () => {
      const own = personal();
      if (own) await ownChange(own);
    },
    log: (level, message, fields) => log(level, message, fields),
  });

  // Delen op verzoek, fase 6: the one way to the team without a card (team-action.ts), for Vandaag and for restoring.
  const teamActions = createTeamActions({
    layer: sharedLayer,
    author: () => registry.author,
    readOnly,
    refresh: (id) => access.refresh(id),
    log: (level, message, fields) => log(level, message, fields),
  });

  /**
   * Accepted: a preference goes into _meta/voorkeuren.md, a change to USER.md or SOUL.md replaces
   * its passage (or is added at the end); either counts from the next turn.
   */
  async function decide(id: string, decision: "accept" | "reject", edited: string | null): Promise<Response> {
    const proposal = proposals.find((item) => item.id === id);
    if (!proposal) return failure(404, "proposal_not_found", "Proposal not found.");
    proposals = proposals.filter((item) => item.id !== id);
    await saveProposals();
    const own = personal();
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

  /** Writes the engine config again when the policies changed (a brain came or went). */
  async function refreshPolicies(): Promise<void> {
    const signature = JSON.stringify(enginePolicies());
    if (signature === policySignature || !host) return;
    policySignature = signature;
    await host.reloadEngineProviders().catch((error: unknown) => log("warn", "Engine policies not reloaded", { error: String(error) }));
    // The first write is what every folder opens with; later changes need a rebuild of open ones.
    if (appliedFolders === null) appliedFolders = JSON.stringify(closedFolders());
    else void reloadFoldersWhenQuiet();
  }

  /**
   * The folder of the personal brain was removed or renamed outside BonzaiWork (Finder): the server made it anew at
   * its start, empty but for the werkmappen of the projects. It begins again with the template. A folder that still
   * holds something stays as it is: a template file the user threw away does not come back. Hidden entries
   * (`.DS_Store`) do not count.
   */
  async function beginAgainWhenGone(root: string): Promise<void> {
    if (host?.readOnly) return;
    const entries = await readdir(root).catch((): string[] => []);
    if (entries.some((name) => name !== PROJECTS_FOLDER && !name.startsWith("."))) return;
    const template = await applyTemplate(root, "personal");
    log("info", "personal brain folder was gone: begun again with the template", { template: template.template });
  }

  /**
   * Starts a brain from its record; the record's path is never changed (contract B5). A shared layer is linked into
   * its werkmap; a personal brain whose folder is gone begins again (`beginAgainWhenGone`).
   */
  async function activate(record: BrainRecord, checkedOut?: ReadonlyMap<string, string>): Promise<BrainSync> {
    if (record.kind === "personal") await beginAgainWhenGone(record.path).catch((error: unknown) => log("warn", "personal brain not begun again with the template", { brain: record.id, error: String(error) }));
    const sync = syncFor(record, checkedOut);
    syncs.set(record.id, sync);
    activity.refresh();
    await sync.open().catch((error: unknown) => log("warn", "Brain could not be opened", { brain: record.id, error: String(error) }));
    if (record.kind === "shared") await relink(record.id);
    return sync;
  }

  /** One run at a time per werkmap: linking and unlinking never cross. */
  const linking = new Map<string, Promise<unknown>>();
  function serial<T>(id: string, run: () => Promise<T>): Promise<T> {
    const next = (linking.get(id) ?? Promise.resolve()).catch(() => undefined).then(run);
    const settled = next.catch(() => undefined);
    linking.set(id, settled);
    void settled.then(() => { if (linking.get(id) === settled) linking.delete(id); });
    return next;
  }

  /** The names a team's skill or command may not take: the app's own, and the personal brain's own. */
  async function reservedNames(): Promise<Set<string>> {
    const names = new Set(harnessItems().filter((item) => item.kind === "skill" || item.kind === "command").map((item) => item.name));
    const root = personal()?.snapshot.path;
    if (root) for (const item of await personalItems(root)) names.add(item.name);
    return names;
  }

  /**
   * How each project's layer was last linked into its werkmap (fase 7, A27, A29), for `GET /bonzaiwork/brains`: whether
   * something of the user's is in the way, and which of the team's skills and commands were skipped. Why is in the log
   * only (`syncContextLayer`): the app names no reason.
   */
  const links = new Map<string, Pick<ContextLayerResult, "state" | "blockedBy"> & { skipped: Array<Pick<SkippedItem, "kind" | "name">> }>();

  /**
   * A shared layer brought up to the team's version at once (no chat writes in it, B11) and linked again into its
   * werkmap (`relink`), also when updating failed: the one way a layer is brought up to date.
   */
  async function updateLayer(id: string, sync: BrainSync): Promise<BrainStatus> {
    try {
      return await sync.prepareTurn();
    } finally {
      await relink(id);
    }
  }

  /**
   * Brings a project's werkmap in line with its shared layer (context-layer.ts, K5): `_gedeeld` and
   * the three keys of its config. Read at the moment it runs: a layer that is gone by then is not
   * linked again. Never throws; what it did is logged.
   */
  function relink(id: string): Promise<void> {
    return serial(id, async () => {
      const sync = syncs.get(id);
      const werkmap = host?.workspaces().find((workspace) => workspace.id === id)?.path;
      if (sync?.snapshot.kind !== "shared" || !werkmap || !LAYER_ID.test(id)) return;
      const result = await syncContextLayer({
        werkmap, clone: sync.snapshot.path, sharedRoot, contextRoot, layer: id, reserved: await reservedNames(), platform,
        log: (level, message, fields) => log(level, message, { brain: id, ...fields }),
      });
      links.set(id, { state: result.state, blockedBy: result.blockedBy, skipped: result.skipped.map(({ kind, name }) => ({ kind, name })) });
      if (result.state !== "linked") log("warn", "shared layer not linked into its werkmap", { brain: id, blockedBy: result.blockedBy });
    }).catch((error: unknown) => log("warn", "shared layer not linked into its werkmap", { brain: id, error: String(error) }));
  }

  /**
   * The layer goes: the link in its werkmap goes first (only with `unlink`), with the three keys. A
   * werkmap whose workspace is gone already is found by its link: a `_gedeeld` directly in
   * `10 Projects/<map>/` of the personal brain that points at this clone.
   */
  function unlinkLayer(id: string): Promise<void> {
    links.delete(id);
    return serial(id, async () => {
      const clone = sharedFolder(id);
      const known = host?.workspaces().find((workspace) => workspace.id === id)?.path;
      const werkmappen = known ? [known] : [];
      const root = personal()?.snapshot.path;
      if (!known && root) {
        const projects = join(root, PROJECTS_FOLDER);
        for (const entry of await readdir(projects, { withFileTypes: true }).catch(() => [])) {
          if (entry.isDirectory() && await linkInto(join(projects, entry.name, SHARED_FOLDER), clone, platform)) werkmappen.push(join(projects, entry.name));
        }
      }
      for (const werkmap of werkmappen) {
        await syncContextLayer({ werkmap, clone: null, sharedRoot, contextRoot, layer: id, reserved: new Set(), platform, log: (level, message, fields) => log(level, message, { brain: id, ...fields }) });
      }
      // Also when no werkmap is found any more: the copies of the layer's skills go with it.
      await removeLayerCopies(contextRoot, id);
    }).catch((error: unknown) => log("warn", "shared layer not unlinked from its werkmap", { brain: id, error: String(error) }));
  }

  type Workspace = { id: string; path: string };
  const blockedContexts = new Map<string, Workspace>();
  const canonicalWorkspace = (path: string) => realpath(path).catch(() => path);

  const isDisabledTeamPath = async (path: string): Promise<boolean> => {
    const real = await canonicalWorkspace(path);
    return disabledTeamFolders().some((root) => folderContains(root, path, platform) || folderContains(root, real, platform));
  };

  async function detachWorkspace(workspace: Workspace): Promise<void> {
    const path = await canonicalWorkspace(workspace.path);
    const key = comparablePath(path, platform);
    await serial(`detach:${key}`, async () => {
      try {
        const record = registry.find(workspace.id);
        const clone = record?.kind === "shared" ? record.path : null;
        const detached = await detachContextLayer({
          werkmap: workspace.path, layer: workspace.id, clone, sharedRoot, contextRoot, platform,
          log: (level, message, fields) => log(level, message, { brain: workspace.id, ...fields }),
        });
        if (!detached) throw new TeamContextBlocked();
        blockedContexts.delete(key);
      } catch {
        blockedContexts.set(key, workspace);
        log("warn", "Managed team context could not be detached", { workspace: workspace.id });
        throw new TeamContextBlocked();
      }
    });
  }

  async function assertWorkspaceContext(workspace: Workspace): Promise<void> {
    if (teamKnowledge) return;
    if (!await contextReady) throw new TeamContextBlocked();
    const path = await canonicalWorkspace(workspace.path);
    if (await isDisabledTeamPath(workspace.path)) throw new TeamContextBlocked();
    const registered = host?.workspaces().find(({ id }) => id === workspace.id);
    // The proxy also checks the actual execution directory. It may differ from the workspace;
    // never rewrite its config just because the request supplies a registered workspace's id.
    if (registered && samePath(await canonicalWorkspace(registered.path), path, platform)) await detachWorkspace(registered);
    for (const [blocked, candidate] of blockedContexts) {
      if (folderContains(blocked, path, platform) || folderContains(path, blocked, platform)) await detachWorkspace(candidate);
    }
  }

  /** Startup and reconcile: detach linked folders even if a project is no longer a workspace. */
  async function detachDormantContexts(workspaces: readonly Workspace[]): Promise<void> {
    const activePaths = new Set(await Promise.all(workspaces.map(async ({ path }) => comparablePath(await canonicalWorkspace(path), platform))));
    const known = await recordedContextFolders(contextRoot);
    for (const workspace of workspaces) {
      if (!await isDisabledTeamPath(workspace.path)) await detachWorkspace(workspace).catch(() => undefined);
    }
    for (const record of registry.brains) {
      if (record.kind !== "personal") continue;
      const projects = join(record.path, PROJECTS_FOLDER);
      for (const entry of await readdir(projects, { withFileTypes: true }).catch(() => [])) {
        const path = join(projects, entry.name);
        if (entry.isDirectory() && !activePaths.has(comparablePath(await canonicalWorkspace(path), platform))) {
          await detachWorkspace({ id: known.get(path) ?? "", path }).catch(() => undefined);
        }
      }
    }
  }

  /** Brains of a workspace that went, until what ran in their queue is done (a share can take a minute): not started again before that. */
  const closing = new Map<string, Promise<void>>();
  /** Layers being taken away by the route (`unregister`): `reconcile` never starts them again meanwhile (ronde 8, V11). */
  const unregistering = new Set<string>();

  /**
   * Brains follow their workspace: one that is gone stops, one that (re)appears starts. A brain that stops finishes
   * what runs in its queue first (R15), without holding up the others (X2); only when its record is gone too is the
   * layer gone for its proposals (B4), as when it is taken away by the route: a workspace missing from the list once
   * takes nothing away.
   */
  async function reconcile(detach = true): Promise<void> {
    if (!host) return;
    const available = host.workspaces();
    if (!teamKnowledge && detach) await detachDormantContexts(available);
    const workspaces = new Set(available.map((workspace) => workspace.id));
    for (const [id, sync] of [...syncs]) {
      if (workspaces.has(id)) continue;
      syncs.delete(id);
      const closed = sync.close()
        .then(async () => { if (!registry.find(id)) await sharing.layerGone(id); })
        .catch((error: unknown) => log("warn", "brain not stopped cleanly", { brain: id, error: String(error) }))
        .finally(() => closing.delete(id));
      closing.set(id, closed);
    }
    for (const record of registry.brains) {
      if (!teamKnowledge && (record.kind === "shared" || await isDisabledTeamPath(record.path))) continue;
      if (workspaces.has(record.id) && !syncs.has(record.id) && !closing.has(record.id) && !unregistering.has(record.id)) await activate(record);
    }
    activity.refresh();
    await activity.pruneAll();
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

  /**
   * Every chat in the personal brain's folder is quiet (brain-activity.ts): the turn is recorded
   * there under the chat's title. What a chat elsewhere wrote in it through its tools is recorded
   * under that chat's title too; what the user changed meanwhile waits for all chats.
   */
  async function finish({ scope, chatId, sessions }: QuietTurn): Promise<void> {
    const scoped = syncs.get(scope);
    const sync = scoped?.snapshot.kind === "personal" ? scoped : undefined;
    const { id: chat, title } = await rootChat(chatId);
    const own = personal();
    const wrote = personalUnheard || [...sessions].some((id) => personalWriters.has(id));
    for (const id of sessions) personalWriters.delete(id);
    try {
      if (sync) await sync.finishTurn({ title, chatId: chat });
      if (own && (own === sync || wrote)) personalUnheard = false;
      if (own && own !== sync && wrote) await own.finishTurn({ title, chatId: chat });
      if (own && personalOwnPending && !activity.anyRunning() && !activity.quietPending()) {
        personalOwnPending = false;
        await own.recordOwn();
      }
      await refreshPolicies();
      await refreshGlobalContext();
    } catch (error) {
      log("error", "Brain could not record a turn", { brain: scope, error: String(error) });
    }
  }

  // --- routes ----------------------------------------------------------------

  const known = (workspaceId: string) => syncs.get(workspaceId);
  const notABrain = () => failure(404, "brain_not_found", "This project is not a brain.");

  const featureDisabled = (feature: string) => failure(404, "feature_disabled", `${feature} is turned off on this server.`);
  const teamDisabled = () => featureDisabled("Team knowledge");
  const personalRemoteDisabled = () => featureDisabled("Remote personal storage");
  const teamOnly = (handle: BrainsRoute["handle"]): BrainsRoute["handle"] => (request, params) =>
    teamKnowledge ? handle(request, params) : Promise.resolve(teamDisabled());

  // The SSH check/trust routes serve both workflows; unscoped old clients work only when both are on.
  function remoteKindAllowed(body: Record<string, unknown> | null): Response | null {
    if (body?.kind === "personal") return remotePersonalStorage ? null : personalRemoteDisabled();
    if (body?.kind === "shared") return teamKnowledge ? null : teamDisabled();
    if (body?.kind !== undefined) return failure(400, "invalid_body", "Send kind personal or shared.");
    return teamKnowledge && remotePersonalStorage ? null : featureDisabled("Unscoped remote access");
  }

  async function checkRemote(request: Request): Promise<Response> {
    const body = await readBody(request);
    const refused = remoteKindAllowed(body);
    if (refused) return refused;
    const url = body ? text(body, "url") : null;
    const parsed = parseRemote(url ?? "");
    if (!parsed.ok) return failure(400, `link_${parsed.reason}`, "This is not a repository link.");
    if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
    const check = await checkConnection(git, parsed.link, { ...sshOptions, cwd: stateDirectory });
    if (check.ok) return json({ ok: true, sshUrl: parsed.link.sshUrl, name: parsed.link.name, defaultBranch: check.defaultBranch, empty: check.empty });
    log("info", "Brain connection check failed", { problem: check.problem, detail: check.detail });
    return json({
      ok: false, sshUrl: parsed.link.sshUrl, name: parsed.link.name, problem: check.problem, message: checkProblemMessage(check.problem, platform),
      ...(check.host ? { host: { name: parsed.link.host, port: parsed.link.port, fingerprints: check.host.fingerprints } } : {}),
    });
  }

  /** The fingerprints the user saw, as sent: none when the body has none. */
  const shownFingerprints = (body: Record<string, unknown> | null): string[] =>
    body && Array.isArray(body.fingerprints) ? body.fingerprints.filter((value): value is string => typeof value === "string") : [];

  /**
   * The one way a server's keys are stored (`trust-host`, `host-key`): only when a fresh scan shows exactly the
   * fingerprints the user confirmed; otherwise nothing changes and the answer says what the server offers now.
   */
  async function confirmHost(link: RemoteLink, confirmed: readonly string[]): Promise<Response | null> {
    const scan = await scanHostKeys(link, sshOptions);
    if (!scan || scan.fingerprints.join("\n") !== confirmed.join("\n")) {
      return failure(409, "host_key_mismatch", "The server now shows a different key than the one confirmed.", { offered: scan?.fingerprints ?? [] });
    }
    await trustHostKeys(sshOptions.knownHostsFile, scan.lines);
    return null;
  }

  /** An unknown server, after the user compared its fingerprints ("Verbinding testen"). */
  async function trustHost(request: Request): Promise<Response> {
    const body = await readBody(request);
    const refused = remoteKindAllowed(body);
    if (refused) return refused;
    const url = body ? text(body, "url") : null;
    const confirmed = shownFingerprints(body);
    const parsed = parseRemote(url ?? "");
    if (!parsed.ok || confirmed.length === 0) return failure(400, "invalid_body", "Send the link and the fingerprints that were shown.");
    // Only an unknown server: a key that changed is compared with the known one, through `host-key` (G96).
    if (await hostKnown(parsed.link, sshOptions)) return failure(409, "host_known", "BonzaiWork knows a key for this server already.");
    return await confirmHost(parsed.link, confirmed) ?? json({ ok: true });
  }

  /**
   * The server of a brain offers another key than the one known (`host_changed`, G96): the user confirms the new one, with
   * the fingerprints the status showed. Only in that state, and only for the server of this brain's own record: never by
   * itself. Then the brain is brought up to date at once; the personal brain also sends what waited when no chat runs.
   */
  async function confirmChangedHost(request: Request, workspaceId: string): Promise<Response> {
    const sync = known(workspaceId);
    if (!sync) return notABrain();
    if (sync.snapshot.kind === "personal" && !remotePersonalStorage) return personalRemoteDisabled();
    const before = await sync.status();
    const parsed = parseRemote(sync.snapshot.remote ?? "");
    if (before.errorCode !== "host_changed" || !parsed.ok) return failure(409, "host_not_changed", "This brain's server key did not change.");
    const confirmed = shownFingerprints(await readBody(request));
    if (confirmed.length === 0) return failure(400, "invalid_body", "Send the fingerprints that were shown.");
    const refused = await confirmHost(parsed.link, confirmed);
    if (refused) return refused;
    log("info", "changed server key confirmed", { brain: workspaceId });
    if (sync.snapshot.kind === "shared") {
      await updateLayer(workspaceId, sync);
    } else {
      await sync.fetchOnly();
      if (!chatsWriteIn(sync.snapshot)) await sync.share();
    }
    return json({ status: await sync.status() });
  }

  function jobView(id: string, job: Job) {
    return { jobId: id, state: job.state, error: job.error, problem: job.problem, status: job.status };
  }

  /**
   * Adds the personal brain (the workspace of Mijn agent): the history in `<stateDir>/history`, the
   * template where it is missing. A project's shared layer comes through `/shared` (contract B8).
   */
  async function register(request: Request, workspaceId: string): Promise<Response> {
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    const body = await readBody(request);
    // Only the personal brain: a project's shared layer comes through `/shared` (contract B8).
    if (!body || body.kind !== "personal") return failure(400, "invalid_body", "Send kind personal.");
    const workspace = host?.workspaces().find((candidate) => candidate.id === workspaceId);
    if (!workspace) return failure(404, "workspace_not_found", "Workspace not found.");
    if (!teamKnowledge && await isDisabledTeamPath(workspace.path)) {
      const error = new TeamContextBlocked();
      return failure(503, error.code, error.message);
    }
    if (!teamKnowledge && registry.find(workspaceId)?.kind === "shared") return teamDisabled();
    let sync = known(workspaceId);
    if (sync?.snapshot.kind !== "personal") {
      if (personal() || sync) return failure(409, "personal_exists", "There is a personal brain already.");
      if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
      const created = await BrainSync.initLocal({
        git, id: workspaceId, path: workspace.path, remotePersonalStorage, gitDir: join(stateDirectory, "history", `${workspaceId}.git`),
        author, save: (next) => registry.upsert(next), log, platform,
      });
      await applyTemplate(workspace.path, "personal");
      await registry.upsert(created.snapshot);
      created.dispose();
      sync = await activate(created.snapshot);
      if (!chatsWriteIn(sync.snapshot)) await sync.share();
    }
    const status = await sync.status();
    await refreshPolicies();
    await refreshGlobalContext();
    return json({ workspaceId, status });
  }

  /**
   * The werkmap of a new project in the personal brain (contract B1, B2, B4), recorded there as the
   * user's own change: now, or at the next quiet moment while a chat runs. The app then makes the
   * workspace on `folderPath` with the upstream `POST /workspaces/local`.
   */
  async function projectFolder(request: Request): Promise<Response> {
    const body = await readBody(request);
    if (!body) return failure(400, "invalid_body", "Expected a JSON object.");
    const own = personal();
    if (!own) return failure(409, "personal_missing", "There is no personal brain yet.");
    const made = await makeProjectFolder({
      personalRoot: own.snapshot.path,
      name: typeof body.name === "string" ? body.name : "",
      description: text(body, "description"),
      instructions: text(body, "instructions"),
      taken: (folderPath) => host?.workspaces().some((workspace) => samePath(workspace.path, folderPath, platform)) ?? false,
      today: dateIn(timezone),
    });
    if (!made.ok) {
      if (made.code === "project_exists") return failure(409, made.code, "A workspace uses this folder already.");
      if (made.code === "name_too_long") return failure(400, made.code, "The name is too long for a folder.");
      return failure(400, made.code, "No folder can be made from this name.");
    }
    if (made.written.length) await ownChange(own, PROJECT_MADE);
    log("info", "project folder ready", { written: made.written.length });
    return json({ folderPath: made.folderPath });
  }

  /** Where a project's shared layer lives: BonzaiWork's own folder (contract B7). */
  const sharedFolder = (workspaceId: string) => join(sharedRoot, workspaceId);

  /**
   * "Gedeelde laag toevoegen" (contract B8): a job fetches the team's brain into
   * `<stateDir>/shared/<id>` and registers it itself when done. A folder there without a record is
   * left from an interrupted job, and goes first.
   */
  async function addShared(request: Request, workspaceId: string): Promise<Response> {
    const body = await readBody(request);
    const url = body ? text(body, "url") : null;
    const local = allowFileProtocol && url?.startsWith("file://") ? url : null;
    const parsed = parseRemote(url ?? "");
    if (!local && !parsed.ok) return failure(400, `link_${parsed.ok ? "invalid" : parsed.reason}`, "This is not a repository link.");
    const workspace = host?.workspaces().find((candidate) => candidate.id === workspaceId);
    if (!workspace || !LAYER_ID.test(workspaceId)) return failure(404, "workspace_not_found", "Workspace not found.");
    const own = personal();
    if (!own) return failure(409, "personal_missing", "There is no personal brain yet.");
    if (!samePath(dirname(workspace.path), join(own.snapshot.path, PROJECTS_FOLDER), platform)) {
      return failure(409, "not_a_project_folder", `Only a project folder directly in the personal brain's ${PROJECTS_FOLDER} gets a shared layer.`);
    }
    const running = [...jobs.entries()].find(([, job]) => job.workspaceId === workspaceId && job.state === "running" && !job.cancelled);
    if (running) return json({ jobId: running[0] }, 202);
    if (registry.find(workspaceId)) return failure(409, "already_shared", "This project has a shared layer already.");
    if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
    const remote = local ?? (parsed.ok ? parsed.link.sshUrl : "");
    const jobId = `job_${randomBytes(8).toString("hex")}`;
    // A job that was cancelled may still be cleaning the same folder: this one starts after it.
    const before = [...jobs.values()].filter((job) => job.workspaceId === workspaceId && job.state === "running").map((job) => job.over);
    let end = () => {};
    const job: Job = { state: "running", workspaceId, error: null, problem: null, status: null, cancelled: false, registering: null, over: new Promise<void>((resolve) => { end = resolve; }) };
    jobs.set(jobId, job);
    const current = git;
    void (async () => {
      const path = sharedFolder(workspaceId);
      try {
        await Promise.all(before);
        await rm(path, { recursive: true, force: true });
        const cloned = await BrainSync.clone({ git: current, id: workspaceId, remote, path, author, save: async () => {}, log, platform });
        const record = cloned.snapshot;
        // What git calls changed right after the checkout goes along to the layer the registry starts (U5).
        const checkedOut = cloned.checkout;
        cloned.dispose();
        // Only for a project that is still there and still wants it: never a layer for a later
        // project on the same folder (the same workspace id).
        if (job.cancelled || !host?.workspaces().some((entry) => entry.id === workspaceId)) {
          job.cancelled = true;
          throw new Error("cancelled");
        }
        job.registering = (async () => {
          try {
            await registry.upsert(record);
          } catch (error) {
            // Not in brains.json: its record goes from memory too (even if that cannot be written),
            // so no record is left without its clone.
            if (registry.find(workspaceId) === record) await registry.remove(workspaceId).catch(() => undefined);
            throw error;
          }
          // Registered: the layer is there, whatever comes next.
          await activate(record, checkedOut).catch((error: unknown) => log("error", "shared layer registered, but not started", { brain: workspaceId, error: String(error) }));
        })();
        await job.registering;
        if (!job.cancelled) {
          await refreshPolicies().catch((error: unknown) => log("warn", "policies not refreshed after a shared layer", { error: String(error) }));
          job.status = await known(workspaceId)?.status().catch(() => null) ?? null;
        }
        // Taken away while it registered (`unregister` removed it): it ends like a job cancelled before.
        if (job.cancelled) {
          job.state = "failed";
          job.problem = "cancelled";
          job.status = null;
        } else {
          job.state = "done";
        }
      } catch (error) {
        // Not registered: nothing is left behind.
        await rm(path, { recursive: true, force: true }).catch(() => undefined);
        job.state = "failed";
        job.problem = job.cancelled ? "cancelled" : error instanceof BrainCloneError ? error.problem : "unknown";
        // The sentence for this failed fetch (the app shows it); a cancelled one the app says itself.
        job.error = job.cancelled ? null : error instanceof BrainCloneError ? error.message : fetchProblemMessage("unknown", platform);
        if (!job.cancelled && !(error instanceof BrainCloneError)) log("error", "shared layer not added", { brain: workspaceId, error: String(error) });
      }
      end();
      const forget = setTimeout(() => { if (jobs.get(jobId) === job) jobs.delete(jobId); }, JOB_KEPT_MS);
      forget.unref?.();
    })();
    return json({ jobId }, 202);
  }

  /** "Breinen die dit project zonder vragen mag raadplegen" (plan §5.2, §8.2). */
  async function reads(request: Request, workspaceId: string): Promise<Response> {
    if (!host?.workspaces().some((entry) => entry.id === workspaceId)) return failure(404, "workspace_not_found", "Workspace not found.");
    if (request.method === "PUT") {
      if (host.readOnly) return failure(403, "read_only", "This device is read-only.");
      const body = await readBody(request);
      const brains = Array.isArray(body?.brains) ? body.brains.filter((entry): entry is string => typeof entry === "string") : null;
      if (!brains) return failure(400, "invalid_body", "Send brains: workspace ids.");
      await registry.setReads(workspaceId, brains.filter((id) => syncs.get(id)?.snapshot.kind === "shared"));
    }
    return json({ brains: registry.reads(workspaceId) });
  }

  /** Answers brain-read questions in running chats of projects that may consult those brains. */
  async function answerProjectReads(): Promise<void> {
    await dreaming.answerQuestions().catch((error: unknown) => log("warn", "dream question not answered", { error: String(error) }));
    if (!teamKnowledge || !host?.engineRequest) return;
    for (const [workspaceId, allowed] of Object.entries(registry.allReads)) {
      for (const sessionId of activity.sessionsIn(workspaceId)) {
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

  /**
   * The shared layer goes (contract B7): the clone is deleted; the project and its werkmap stay. The
   * personal brain is required (delen-op-verzoek V1): every chat works from it, so it is refused.
   * Meanwhile `reconcile` leaves the layer alone (`unregistering`, ronde 8 V11).
   */
  async function unregister(workspaceId: string): Promise<Response> {
    const sync = known(workspaceId);
    const record = registry.find(workspaceId);
    if (sync?.snapshot.kind === "personal" || record?.kind === "personal") {
      const userMessage = "Je agent kun je niet loskoppelen: elke chat in BonzaiWork werkt ermee.";
      return failure(409, "personal_required", "The personal brain cannot be disconnected.", { userMessage });
    }
    unregistering.add(workspaceId);
    try {
      // A job that fetches this layer registers nothing any more and clears its own folder; one that
      // is registering already is waited for, and then taken away like any layer.
      const fetching = [...jobs.values()].filter((job) => job.workspaceId === workspaceId && job.state === "running");
      for (const job of fetching) job.cancelled = true;
      // A job that did not register (or could not) clears its own folder.
      const clearing = (await Promise.all(fetching.map((job) => job.registering?.then(() => true, () => false) ?? false))).includes(false);
      const found = known(workspaceId);
      syncs.delete(workspaceId);
      // What runs in the layer's queue (sharing above all) finishes first (R15); nothing new starts there. Also when
      // `reconcile` took it away already and closes it in the background (ronde 7, Z5): git may still work in the clone.
      await found?.close();
      await closing.get(workspaceId);
      await registry.remove(workspaceId);
      await sharing.layerGone(workspaceId);
      // Only BonzaiWork's own folder is deleted, never a folder an older version registered. The link
      // in the werkmap goes first, with `unlink`: the clone is never deleted through it.
      if (LAYER_ID.test(workspaceId)) await unlinkLayer(workspaceId);
      if (LAYER_ID.test(workspaceId) && !clearing) await rm(sharedFolder(workspaceId), { recursive: true, force: true });
      activity.refresh();
      await refreshPolicies();
      return json({ ok: true });
    } finally {
      unregistering.delete(workspaceId);
    }
  }

  async function list(): Promise<Response> {
    // `link`: a project's layer as last linked into its werkmap (A27, A29); null for the personal brain and before that.
    const brains = await Promise.all([...syncs.entries()].map(async ([workspaceId, sync]) => ({
      workspaceId, path: sync.snapshot.path, status: await sync.status(), link: sync.snapshot.kind === "shared" ? links.get(workspaceId) ?? null : null,
    })));
    // `storage` (G82, G89): what the start found in a file of the server that could not be read, as a code per file.
    const found: Array<[string, StorageCode | null]> = [["brains.json", registry.notice()], ["shares.json", teamKnowledge ? sharing.notice() : null], ["proposals.json", proposalsFound]];
    const storage = found.flatMap(([file, code]) => (code ? [{ file, code }] : []));
    return json({ brains, storage });
  }

  /**
   * UserPromptSubmit (plan §2): waits at most ~5 s, then the turn goes on (contract B11).
   * - The project's shared layer is brought up to date at once: no chat writes in it.
   * - The personal brain records the user's own changes and updates, but only fetches while another
   *   chat in its folder (a werkmap, or Mijn agent itself) runs.
   * `status` is the shared layer of this workspace, for Mijn agent itself the personal brain, else
   * null; `personal` is the personal brain unless that is `status` already.
   */
  async function pull(request: Request, workspaceId: string): Promise<Response> {
    const workspace = host?.workspaces().find(({ id }) => id === workspaceId);
    if (workspace) {
      try { await assertWorkspaceContext(workspace); }
      catch (error) {
        if (error instanceof TeamContextBlocked) return failure(503, error.code, error.message);
        throw error;
      }
    }
    const body = (await readBody(request)) ?? {};
    const sessionId = text(body, "sessionId");
    // A rebuild of the engine folders happens between turns, never into one: this turn waits for it.
    await reloadFoldersWhenQuiet(sessionId);
    const found = known(workspaceId);
    const shared = found?.snapshot.kind === "shared" ? found : undefined;
    const own = personal();
    if (!shared && !own) return notABrain();
    // The engine does not replay events: the turn is only heard when the folder's stream is open
    // before the prompt goes out (a project made a moment ago has none yet).
    const following = host?.followSessions?.(workspaceId) ?? Promise.resolve(true);
    if (sessionId) activity.announce(workspaceId, sessionId);
    // Never update the personal brain while another chat in its folder runs (plan §4.2); fetching
    // is fine. Asking the engine counts within the limit, and only for a workspace in its folder. An
    // answer that comes after the limit is too late to merge on: the turn has started and writes,
    // and what ran is the picture of that moment. Then it only fetches.
    let others: string[] = [];
    let late = false;
    const scope = activity.brainOf(workspaceId);
    const personalWork = !own ? Promise.resolve(null)
      : scope === own.id ? activity.engineRunning(scope).then((live) => {
        others = live?.filter((id) => id !== sessionId) ?? [];
        return others.length || late ? own.fetchOnly() : own.prepareTurn();
      })
        : own.prepareTurn();
    // Linked again within the wait, before the turn: the team's new skill counts in this turn.
    const sharedWork = shared ? updateLayer(workspaceId, shared) : Promise.resolve(null);
    const both = Promise.all([sharedWork, personalWork]);
    const timeout = new Promise<null>((resolve) => setTimeout(() => { late = true; resolve(null); }, prepareTimeoutMs));
    const [done, heard] = await Promise.all([Promise.race([both, timeout]), following]);
    if (!heard) log("warn", "The engine's events for this project are not followed yet; the periodic check records the turn", { brain: workspaceId });
    void both.then(() => refreshPolicies()).catch(() => undefined);
    // Also when updating failed or took too long: the local version of the preferences counts (plan §5.1).
    if (await refreshGlobalContext()) await new Promise((resolve) => setTimeout(resolve, 500));
    const sharedStatus = shared ? done?.[0] ?? await shared.status() : null;
    const personalStatus = own ? done?.[1] ?? await own.status() : null;
    const itself = !shared && own?.id === workspaceId;
    return json({
      status: shared ? sharedStatus : itself ? personalStatus : null,
      personal: itself ? null : personalStatus,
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

  /** Sharing, resolving, restoring, linking and excluding are the personal brain's; a shared layer only receives. */
  function personalOnly(workspaceId: string, run: (sync: BrainSync) => Promise<unknown>): Promise<Response> {
    if (known(workspaceId)?.snapshot.kind === "shared") return Promise.resolve(failure(409, "receive_only", "A project's shared layer only receives."));
    return act(workspaceId, run);
  }

  async function settings(request: Request): Promise<Response> {
    if (request.method === "PUT") {
      const body = await readBody(request);
      const name = body ? text(body, "name") : null;
      const email = body ? text(body, "email") : null;
      if (!name || !email || !isAuthorEmail(email)) return failure(400, "invalid_author", "Fill in a name and an e-mail address.");
      await registry.setAuthor({ name, email });
    }
    return json({ author: registry.author });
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
        });
      },
    },
    { method: "GET", path: "/bonzaiwork/brains/proposals", auth: "client", handle: async () => json({ proposals }) },
    // Delen op verzoek, fase 5: the share proposals of every chat (sharing.ts).
    { method: "GET", path: "/bonzaiwork/brains/shares", auth: "client", handle: teamOnly(async () => json({ shares: await sharing.list() })) },
    {
      method: "POST", path: "/bonzaiwork/brains/proposals/:proposalId", auth: "host-token",
      handle: async (request, params) => {
        if (params.proposalId.startsWith("share_") && !teamKnowledge) return teamDisabled();
        const body = (await readBody(request)) ?? {};
        const decision = body.decision === "accept" ? "accept" : body.decision === "reject" ? "reject" : null;
        if (!decision) return failure(400, "invalid_decision", "Send accept or reject.");
        // A share proposal (`share_…`) is decided on the same route, with the version its card showed (D3).
        if (params.proposalId.startsWith("share_")) {
          const decided = await sharing.decide(params.proposalId, decision, text(body, "version") ?? "");
          return decided.ok ? json({ share: decided.share }) : failure(decided.status, decided.code, decided.code);
        }
        return decide(params.proposalId, decision, text(body, "text") || null);
      },
    },
    { method: "POST", path: "/bonzaiwork/brains/check-remote", auth: "host-token", handle: (request) => checkRemote(request) },
    { method: "POST", path: "/bonzaiwork/brains/trust-host", auth: "host-token", handle: (request) => trustHost(request) },
    // POST /bonzaiwork/brains/:workspaceId/host-key   {fingerprints: string[]}   (G96)
    //   The new key of a brain's server, confirmed with `status.errorData.hostKeys.offered` as shown. 200 {status}.
    //   Errors: 404 brain_not_found, 409 host_not_changed, 400 invalid_body, 409 host_key_mismatch {offered}.
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/host-key", auth: "host-token", handle: (request, params) => confirmChangedHost(request, params.workspaceId) },
    {
      method: "GET", path: "/bonzaiwork/brains/jobs/:jobId", auth: "host-token",
      handle: teamOnly(async (_request, params) => {
        const job = jobs.get(params.jobId);
        return job ? json(jobView(params.jobId, job)) : failure(404, "job_not_found", "Job not found.");
      }),
    },
    // Before /:workspaceId, which would take "project-folder" or "dreaming" for a workspace id.
    // Delen op verzoek, fase 3 (contract B1, B8). Both are `writable()` and wait for `whenStarted`.
    //
    // POST /bonzaiwork/brains/project-folder   {name: string, description?: string | null, instructions?: string | null}
    //   Makes the werkmap of a project in the personal brain: `<Mijn agent>/10 Projects/<folder>/`
    //   (project-folder.ts). The app then creates the workspace with the upstream
    //   `POST /workspaces/local`. 200 {folderPath}. Errors: 400 invalid_name, 400 name_too_long,
    //   409 project_exists (a workspace hangs on that folder already), 409 personal_missing.
    { method: "POST", path: "/bonzaiwork/brains/project-folder", auth: "host-token", handle: (request) => projectFolder(request) },
    // POST /bonzaiwork/brains/:workspaceId/shared   {url: string}
    //   "Gedeelde laag toevoegen": a job fetches the team's brain into `<stateDir>/shared/<workspaceId>`
    //   and registers it itself when done (an empty repository is set up with the template and sent
    //   to the branch). Poll with GET /bonzaiwork/brains/jobs/:jobId. 202 {jobId} (a running job for
    //   this id answers with the same jobId). Errors: 400 link_*, 404 workspace_not_found,
    //   409 personal_missing, 409 not_a_project_folder (the workspace is not a direct subfolder of
    //   `<personal>/10 Projects`), 409 already_shared.
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/shared", auth: "host-token", handle: teamOnly((request, params) => addShared(request, params.workspaceId)) },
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
    { method: "DELETE", path: "/bonzaiwork/brains/:workspaceId", auth: "host-token", handle: (_request, params) => teamKnowledge || known(params.workspaceId)?.snapshot.kind === "personal" ? unregister(params.workspaceId) : Promise.resolve(teamDisabled()) },
    { method: "GET", path: "/bonzaiwork/brains/:workspaceId/status", auth: "client", handle: (_request, params) => act(params.workspaceId, (sync) => sync.status()) },
    // GET /bonzaiwork/brains/:workspaceId/files   (delen-op-verzoek fase 4, K7)
    //   The files of a project's shared layer, as the werkmap shows them under `_gedeeld/`: what the
    //   team recorded (git ls-files), as on disk now, links not followed, no part starting with a
    //   dot, at most 1000. 200 {files: Array<{path, bytes, updatedAt}>}, `path` relative to the
    //   layer (without `_gedeeld/`), `updatedAt` in ms. Errors: 404 brain_not_found, 409 not_shared
    //   (the personal brain).
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/files", auth: "client",
      handle: teamOnly(async (_request, params) => {
        const sync = known(params.workspaceId);
        if (!sync) return notABrain();
        if (sync.snapshot.kind !== "shared") return failure(409, "not_shared", "Only a project's shared layer lists its files here.");
        if (!git) return failure(503, "starting", "BonzaiWork is still starting.");
        return json({ files: await sharedLayerFiles(git, sync.snapshot.path) });
      }),
    },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/pull", auth: "host-token", handle: (request, params) => pull(request, params.workspaceId) },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/sync", auth: "host-token", handle: (_request, params) => remotePersonalStorage ? personalOnly(params.workspaceId, (sync) => sync.share()) : Promise.resolve(personalRemoteDisabled()) },
    // Fase 6 (H1, U1): `?layer=own|shared` for a project, and `mine` per entry without the e-mail (team-history.ts).
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/history", auth: "client",
      handle: async (request, params) => {
        const layer = new URL(request.url).searchParams.get("layer");
        if (!teamKnowledge && layer === "shared") return teamDisabled();
        return answer(await brainHistory({
          workspaceId: params.workspaceId, layer, personal: personal() ?? null,
          shared: sharedLayer(params.workspaceId), project: projects().find((project) => project.id === params.workspaceId)?.folder ?? null, author: registry.author,
        }));
      },
    },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/resolve", auth: "host-token",
      handle: async (request, params) => {
        if (!remotePersonalStorage) return personalRemoteDisabled();
        const body = await readBody(request);
        // "ai": both versions go into the notes; the app starts a chat with `prompt` (plan §4.5).
        if (body?.strategy === "ai") return personalOnly(params.workspaceId, (sync) => sync.startAiMerge());
        if (body?.strategy !== "keep-mine-apart") return failure(400, "unsupported_strategy", "Use keep-mine-apart or ai.");
        return personalOnly(params.workspaceId, (sync) => sync.keepMineApart());
      },
    },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/repair", auth: "host-token",
      handle: (_request, params) => act(params.workspaceId, async (sync) => {
        const status = await sync.repair();
        if (sync.snapshot.kind === "shared") await relink(params.workspaceId);
        return status;
      }),
    },
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/remote", auth: "host-token",
      handle: async (request, params) => {
        const sync = known(params.workspaceId);
        if (!sync) return notABrain();
        if (sync.snapshot.kind === "shared") return failure(409, "receive_only", "A project's shared layer only receives.");
        if (!remotePersonalStorage) return personalRemoteDisabled();
        if (isCloudFolder(sync.snapshot.path, home)) return failure(409, "cloud_folder", "This folder is synced by a cloud service already.");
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
        return personalOnly(params.workspaceId, async (sync) => {
          const status = path ? await sync.restoreFile(commit, path) : await sync.revertCommit(commit);
          await refreshGlobalContext();
          return status;
        });
      },
    },
    // POST /bonzaiwork/brains/:workspaceId/shared/restore   {commit, path, seen}   (fase 6, H3)
    //   Puts one note of the shared layer back to its version before `commit`, as an action without a card
    //   (`shareToTeam`, "Notitie teruggezet"; team-history.ts).
    {
      method: "POST", path: "/bonzaiwork/brains/:workspaceId/shared/restore", auth: "host-token",
      handle: teamOnly(async (request, params) => answer(await restoreSharedNote({
        layer: () => sharedLayer(params.workspaceId),
        share: (action) => teamActions.shareToTeam(params.workspaceId, action),
      }, await readBody(request)))),
    },
    {
      method: "GET", path: "/bonzaiwork/brains/:workspaceId/reads", auth: "client",
      handle: teamOnly((request, params) => reads(request, params.workspaceId)),
    },
    { method: "PUT", path: "/bonzaiwork/brains/:workspaceId/reads", auth: "host-token", handle: teamOnly((request, params) => reads(request, params.workspaceId)) },
    { method: "POST", path: "/bonzaiwork/brains/:workspaceId/skills/adopt", auth: "host-token", handle: (request, params) => adoptSkill(request, params.workspaceId) },
    { method: "PUT", path: "/bonzaiwork/brains/:workspaceId/skills/:name", auth: "host-token", handle: (request, params) => personalSkill(request, params.workspaceId, params.name) },
    { method: "DELETE", path: "/bonzaiwork/brains/:workspaceId/skills/:name", auth: "host-token", handle: (request, params) => personalSkill(request, params.workspaceId, params.name) },
  ] satisfies BrainsRoute[]).map((route) => ({ ...route, handle: whenStarted(writable(route)) }));
  // The MCP routes first: `/bonzaiwork/brains/mcp` must never match `/bonzaiwork/brains/:workspaceId`.
  routes.unshift(...mcpRoutes.map((route) => ({ ...route, handle: whenStarted(route.handle) })), {
    method: "GET", path: "/bonzaiwork/brains/capabilities", auth: "client",
    handle: async () => json({ teamKnowledge, remotePersonalStorage }),
  });

  return {
    routes,
    assertWorkspaceContext,
    enginePolicies,
    enginePermissions: () => teamKnowledge ? ENGINE_PERMISSIONS : PERSONAL_ENGINE_PERMISSIONS,
    /**
     * Where a new chat in this project runs (project-root.ts): the root of My agent, with the rules that keep it in its
     * project. Null for everything else, and always null while the flag is off.
     */
    sessionPlacement: async (workspace: { id: string; path: string }): Promise<RootPlacement | null> => {
      if (!projectRootChats || !rootChatsReady) return null;
      const placement = await rootPlacement({ root: personal()?.snapshot.path ?? null, workspacePath: workspace.path, samePath: (a, b) => samePath(a, b, platform), platform });
      if (!placement) return null;
      // A chat in the root is kept in its project by the rules and by the plugin: without the plugin its searches would
      // reach all of My agent. So the chat is only placed when the engine reports the plugin as running in the root.
      const where = personal()?.snapshot.id;
      if (!where || !(await scopePluginRunning(where))) return null;
      return placement;
    },
    /**
     * The context of a chat that runs in the root for this workspace's project: asked before each turn, also when the
     * flag has been turned off since (the chat is still in the root). Null for any other chat.
     */
    sessionContext: async (input: { workspace: { id: string; path: string }; directory: string }): Promise<string | null> => {
      const root = personal()?.snapshot.path;
      if (!root) return null;
      // The engine names the folder as it was given to it, a link may be written differently: compare the real folders.
      const [where, home] = await Promise.all([realpath(input.directory).catch(() => input.directory), realpath(root).catch(() => root)]);
      if (!samePath(where, home, platform)) return null;
      const project = projectFolderIn(root, input.workspace.path, (a, b) => samePath(a, b, platform));
      return project ? projectContext({ workspacePath: input.workspace.path, project }) : null;
    },
    enginePlugins: (): Array<{ package: string }> => scopePlugin ? [scopePlugin] : [],
    /** Chats were placed here (the flag is on, or was): their rules are the server's alone. */
    managesSessionRules: (): boolean => scopePlugin !== null,
    /** Routines: answer a run's brain-read questions for the brains it names. */
    answerBrainReads: async (workspaceId: string, sessionId: string, allowed: readonly string[]) => {
      if (!teamKnowledge || !host?.engineRequest) return 0;
      return answerBrainReads({ request: host.engineRequest, workspaceId, sessionId, allowed, brains: access.teamBrains, log: (message, fields) => log("info", message, fields) });
    },
    /**
     * Vandaag (docs/bonzaiwork/persoonlijke-agent-plan.md): every brain folder on this laptop, who
     * writes here, and "BonzaiWork changed this folder outside a chat".
     */
    todayAccess: {
      teamKnowledge,
      // A shared layer only receives: its to-dos are read, never ticked here (fase 6 shows them).
      // Where BonzaiWork keeps copies (D1): a copy of `taken.md` there is no to-do of its own.
      brains: async () => Promise.all([...syncs.values()].map(async (sync) => ({ ...(await describeBrain(sync)), kind: sync.snapshot.kind, kept: [KEPT_FOLDER, NOT_SHARED_FOLDER], readOnly: sync.snapshot.kind === "shared" }))),
      author,
      /** Fase 6: every workspace whose folder sits directly in `<personal>/10 Projects/`, with or without a layer. */
      projects: async (): Promise<ProjectEntry[]> => projects(),
      /** Fase 6: the project of the engine session (its root chat), from the engine; null for Mijn agent or unknown. */
      projectOfSession: async (sessionId: string): Promise<string | null> => {
        const { workspaceId } = await chatOf(sessionId).catch(() => ({ workspaceId: null }));
        return workspaceId && projects().some((project) => project.id === workspaceId) ? workspaceId : null;
      },
      share: teamActions.shareToTeam,
      /** G94: the rules of `share` on the layer as it is, for the preview of sharing an own to-do. */
      check: teamActions.checkToTeam,
      /**
       * The user's own change in the personal brain: recorded now when no chat runs, else as the
       * user's own once every chat is quiet. Nothing is recorded in a shared layer.
       */
      changed: async (id: string): Promise<void> => {
        const sync = syncs.get(id);
        if (!sync || sync.snapshot.kind !== "personal") return;
        if (chatsWriteIn(sync.snapshot)) {
          personalOwnPending = true;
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
      if (scopePluginProblem) log("warn", "The project scope plugin could not be written; new chats start in their project's folder", { error: scopePluginProblem });
      startedAt = Date.now();
      try {
        const loaded = await registry.load();
        logKeptProblem("brains.json", loaded, log);
        if (!teamKnowledge) await detachDormantContexts(next.workspaces());
        git = await createGit({
          gitDirectory, stateDirectory: join(stateDirectory, "git"), environment, platform,
          sshCommand: sshCommand(sshOptions), allowFileProtocol,
        });
        if (teamKnowledge || remotePersonalStorage) await ensureKnownHosts(sshOptions.knownHostsFile);
        await loadProposals();
        if (teamKnowledge) await sharing.load();
        await dreaming.load();
        await reconcile(false);
        await refreshGlobalContext();
        setContextReady(true);
        // The engine reaches the brain tools in every project through this one entry (plan §5.2).
        await next.updateEngineMcp({
          breinen: { type: "remote", url: `http://127.0.0.1:${next.port}/bonzaiwork/brains/mcp`, headers: { authorization: `Bearer ${mcpToken}` }, codemode: false },
        });
        stopActivity = next.onSessionActivity((event) => {
          dreaming.onActivity(event);
          activity.onActivity(event);
        });
        reconcileTimer = setInterval(() => { void reconcile().catch(() => undefined); }, options.reconcileEveryMs ?? 10_000);
        reconcileTimer.unref?.();
        readsTimer = setInterval(() => { void answerProjectReads(); }, options.readsEveryMs ?? 1_500);
        readsTimer.unref?.();
        folderReloadTimer = setInterval(() => { void reloadFoldersWhenQuiet().catch(() => undefined); }, options.folderReloadEveryMs ?? 5_000);
        folderReloadTimer.unref?.();
        if (teamKnowledge || remotePersonalStorage) {
          fetchTimer = setInterval(() => { void fetchQuietBrains(); }, fetchEveryMs);
          fetchTimer.unref?.();
        }
      } catch (error) {
        next.log("error", "Brains failed to start", { error: error instanceof Error ? error.message : String(error) });
      } finally {
        setContextReady(false);
        markStarted();
      }
    },
    /** Tests: stop timers and streams. */
    stop() {
      stopActivity?.();
      if (reconcileTimer) clearInterval(reconcileTimer);
      if (fetchTimer) clearInterval(fetchTimer);
      if (folderReloadTimer) clearInterval(folderReloadTimer);
      if (readsTimer) clearInterval(readsTimer);
      activity.stop();
      for (const sync of syncs.values()) sync.dispose();
    },
  };
}

export type BrainsServerHooks = ReturnType<typeof createBrainsServerHooks>;
