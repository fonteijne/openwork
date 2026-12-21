import { createHash, randomBytes } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, rename, rm, symlink, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { isAbsolute, join } from "node:path";

import { ApiError } from "./errors.js";
import { addRoute, type AuthMode, type Route } from "./routes/registry.js";
import { mergeRuntimeProviderUpdate, runtimeStorageDir, writeGlobalRuntimeOpencodeConfig } from "./runtime-opencode-config-store.js";
import { createV2SessionHomes } from "./opencode-v2-session-home.js";
import { externalFetch, loopbackFetch } from "./server-fetch.js";
import type { ServerConfig } from "./types.js";
import { readWorkspaceDefaultModel, type WorkspaceDefaultModel } from "./workspace-default-model.js";

/**
 * Extension point for distributions built on openwork-server.
 *
 * `OPENWORK_SERVER_HOOKS` names an ES module (file URL or absolute path)
 * whose default export returns {@link DownstreamServerHooks}. Without that
 * variable the server behaves exactly as before. The module receives no
 * server internals: only the narrow {@link DownstreamServerHost} below.
 */
export type DownstreamRouteAuth = Extract<AuthMode, "none" | "client" | "host-token">;

export type DownstreamRoute = {
  method: string;
  /** Path pattern; `:name` segments become params, `*` matches the rest of the path. */
  path: string;
  auth: DownstreamRouteAuth;
  handle(request: Request, params: Record<string, string>): Promise<Response>;
};

export type DownstreamProviderUpdate = {
  /** Provider entries to write into the engine-global runtime config; null removes one. */
  providers: Record<string, Record<string, unknown> | null>;
  /** Provider ids the engine must hide, replacing the previous list when given. */
  disabledProviders?: string[];
};

/**
 * A turn starting or ending (engine `session.execution.*`). `workspaceId` is the workspace whose
 * folder is the conversation's home (a sub-task's is its parent's), and each engine event gives
 * exactly one activity: a turn in one workspace is never activity of another, also not of a
 * workspace whose folder holds it. A conversation whose home is no local workspace gives none, and
 * so does an event whose home could not be read after a few tries (logged; the next event tries again).
 */
export type DownstreamSessionActivity = {
  workspaceId: string;
  sessionId: string;
  state: "running" | "idle";
  outcome?: "succeeded" | "failed" | "interrupted";
};

export type DownstreamEnginePermission = { action: string; resource: string; effect: "allow" | "ask" | "deny" };

export type DownstreamEnginePolicy = {
  action: "provider.use" | "tool.use" | "integration.use";
  resource: string;
  effect: "allow" | "deny";
};

/**
 * Where a new conversation of a local workspace runs, when that is not the workspace's own folder.
 * `directory` is the folder the engine runs it in; the conversation's home stays the workspace's folder
 * (opencode-v2-session-home.ts), so its chats, events, attachments and key stay the workspace's.
 */
export type DownstreamSessionPlacement = {
  directory: string;
};

export type DownstreamServerHost = {
  /** The port the server actually bound. */
  port: number;
  readOnly: boolean;
  workspaces(): Array<{ id: string; path: string }>;
  /**
   * The workspace whose folder is an engine conversation's home (engine requests carry
   * `x-opencode-session`); a sub-task belongs to its parent's. Null when the home is no workspace's
   * folder, or when it could not be read.
   */
  workspaceForSession(sessionId: string): Promise<string | null>;
  updateEngineProviders(update: DownstreamProviderUpdate): Promise<boolean>;
  /** Pushes the current runtime config to the running engine (or defers until it runs). */
  reloadEngineProviders(): Promise<void>;
  /** Proxy-aware fetch for traffic that leaves this machine. */
  externalFetch(input: string, init?: RequestInit): Promise<Response>;
  /**
   * Follows turns in the local workspaces, each turn once, under the workspace of its conversation's
   * home (see {@link DownstreamSessionActivity}); per conversation `running` comes before its `idle`.
   * Returns an unsubscribe.
   */
  onSessionActivity(listener: (activity: DownstreamSessionActivity) => void): () => void;
  /**
   * Makes sure turns in this workspace are heard: opens its event stream now (a new workspace
   * otherwise waits up to 5 s) and resolves true once the engine accepted it, false after ~3 s.
   * Only this workspace's own stream passes on its turns, and the engine does not replay events,
   * so call this before a turn starts.
   */
  followSessions(workspaceId: string): Promise<boolean>;
  /**
   * Conversations running now whose home is this workspace's folder (the same meaning as
   * `workspaceId` in {@link DownstreamSessionActivity}; a workspace inside another's folder counts
   * apart), or null when the engine cannot say. A running conversation whose home cannot be read
   * counts in every workspace for up to 10 minutes from the first failed read: better wait too long
   * than commit too early. Calls made together (for several workspaces at once) share one request
   * to the engine.
   */
  runningSessions(workspaceId: string): Promise<string[] | null>;
  /** Title and parent of an engine conversation, or null when unknown. */
  sessionInfo(sessionId: string): Promise<{ id: string; title: string | null; parentId: string | null } | null>;
  /**
   * A call to one local workspace's engine through this server's own proxy (`/workspace/:id/opencode2`),
   * exactly as the app's chats go: start a conversation, send a prompt, answer a permission.
   */
  engineRequest(workspaceId: string, method: string, path: string, body?: unknown): Promise<{ status: number; body: unknown }>;
  /**
   * The model a new chat in a workspace starts on, as the app stored it (`/workspace/:id/default-model`), or null
   * when none is set; background callers start their chats on it.
   */
  workspaceDefaultModel(workspaceId: string): Promise<WorkspaceDefaultModel | null>;
  /** MCP entries in the engine-global runtime config (null removes one); every workspace gets them. */
  updateEngineMcp(servers: Record<string, Record<string, unknown> | null>): Promise<boolean>;
  /**
   * What counts in every conversation of every workspace, sub-tasks included:
   * `AGENTS.md`, one junction per skill in `skills/`, and command and agent
   * files as copies in `command/` and `agent/` of the engine's own config
   * folder, which the engine watches (a changed file behind a link it does not see).
   */
  setEngineGlobalContext(input: { instructions: string | null; skills: Record<string, string>; commands: Record<string, string>; agents: Record<string, string> }): Promise<void>;
  /** The engine's own config folder (OPENCODE_CONFIG_DIR), where the global instructions live. */
  engineConfigDirectory: string;
  /**
   * Rebuilds every folder the engine has loaded with the current config (new policies reach open
   * folders), then registers OpenWork's MCP connections again. Pending questions are cancelled.
   */
  reloadEngineFolders(): Promise<void>;
  /**
   * Registers connections with the engine again now, in every folder it has open for one workspace (or for all
   * of them), and rejects when a connection named in `servers` could not be registered or removed. Only those
   * names are reported, so one workspace's broken connection never fails another's change. Without a running
   * engine there is nothing registered, so it resolves.
   */
  syncEngineMcp(input: { workspaceId?: string; servers: readonly string[]; reconnect?: readonly string[] }): Promise<void>;
  log(level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>): void;
};

export type DownstreamServerHooks = {
  /** When set, only these providers reach the engine, whatever an organization or project configures. */
  allowedProviderIds?: readonly string[];
  routes?: readonly DownstreamRoute[];
  /** Extra engine policies, read on every engine config write; `reloadEngineProviders()` causes one. */
  enginePolicies?(): readonly DownstreamEnginePolicy[];
  /** Extra engine permission rules (`allow`/`ask`/`deny` per tool action), written with the same config. */
  enginePermissions?(): readonly DownstreamEnginePermission[];
  /**
   * The database for engine v2's history when OpenWork's own v2 database holds
   * no chats yet, instead of the one shared with other OpenCode installs. Read
   * once, when v2 first selects its history; an explicit `OPENCODE_DB` wins.
   * Engine v1 is unaffected, so its own fallback for a database v2 converted
   * still applies.
   */
  engineHistoryDatabase?(): string | undefined;
  /** Rejects engine access when a downstream-owned workspace context is not safe to load. */
  assertEngineWorkspace?(workspace: { id: string; path: string }): Promise<void>;
  /**
   * MCP entries a workspace's folder gets besides its own, by engine name. Read on every registration run and
   * never written to any configuration: an entry that is no longer returned is removed from the engine, and a
   * build without this hook never sees it. A workspace's own entry of the same name wins.
   */
  engineMcp?(input: { workspaceId: string; directory: string }): Promise<Record<string, Record<string, unknown>>> | Record<string, Record<string, unknown>>;
  /**
   * Where a new conversation of this local workspace runs; null: in the workspace's own folder, as always.
   * Asked once per new conversation, before it exists. A thrown error also means "in the workspace's own folder".
   */
  sessionPlacement?(workspace: { id: string; path: string }): Promise<DownstreamSessionPlacement | null>;
  /**
   * Text for one instruction entry of a conversation, asked before each turn (prompt, command, generate). `directory`
   * is the folder the engine runs the conversation in. Null: no entry, and nothing changes.
   */
  sessionContext?(input: { workspace: { id: string; path: string }; directory: string }): Promise<string | null>;
  start?(host: DownstreamServerHost): Promise<void>;
};

let active: DownstreamServerHooks | null = null;

export function downstreamServerHooks(): DownstreamServerHooks | null {
  return active;
}

/** Replaces the active hooks; tests and in-process hosts use this instead of the environment variable. */
export function setDownstreamServerHooks(hooks: DownstreamServerHooks | null): void {
  active = hooks;
}

/** The provider allowlist downstream hooks impose, or null when they impose none. */
export function downstreamProviderGate(): ((providerId: string) => boolean) | null {
  const allowed = active?.allowedProviderIds;
  if (!allowed) return null;
  return (providerId) => allowed.includes(providerId);
}

/**
 * Engine policies (`experimental.policies`) for the provider allowlist. The
 * mirror gate only covers providers OpenWork pushes; these also stop
 * providers the engine discovers itself, such as one a project's
 * opencode.json adds. The engine applies the last matching policy and reads
 * this global config after project config, so a project cannot re-allow one.
 */
export function downstreamEnginePolicies(): Array<{ action: string; resource: string; effect: "allow" | "deny" }> {
  const allowed = active?.allowedProviderIds;
  const extra = active?.enginePolicies?.() ?? [];
  return [
    ...(allowed ? [
      { action: "provider.use", resource: "*", effect: "deny" as const },
      ...allowed.map((id) => ({ action: "provider.use", resource: id, effect: "allow" as const })),
    ] : []),
    ...extra.filter((policy) => policy.action !== "provider.use").map((policy) => ({ ...policy })),
  ];
}

/**
 * Engine permission rules from the hooks. They go first: the engine applies
 * the last matching rule, so OpenWork's own rules (agent permissions, the
 * managed execution denials) still win.
 */
export function downstreamEnginePermissions(): DownstreamEnginePermission[] {
  return (active?.enginePermissions?.() ?? []).map((rule) => ({ ...rule }));
}

/** The placement for a new conversation, or null for the workspace's own folder. Throws what the hook throws. */
export async function downstreamSessionPlacement(workspace: { id: string; path: string }): Promise<DownstreamSessionPlacement | null> {
  return (await active?.sessionPlacement?.(workspace)) ?? null;
}

/** The text for the instruction entry of a conversation's next turn, or null for none. Throws what the hook throws. */
export async function downstreamSessionContext(input: { workspace: { id: string; path: string }; directory: string }): Promise<string | null> {
  return (await active?.sessionContext?.(input)) ?? null;
}

/**
 * The environment engine v2 selects its history from
 * (`resolveOpencodeHistoryDatabase`). Without a hook value, or with an
 * explicit `OPENCODE_DB`, it is the process environment, unchanged.
 */
export function downstreamEngineHistoryEnvironment(environment: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  if (environment.OPENCODE_DB?.trim()) return environment;
  const database = active?.engineHistoryDatabase?.()?.trim();
  if (!database) return environment;
  if (!isAbsolute(database)) throw new Error("engineHistoryDatabase must return an absolute path.");
  return { ...environment, OPENCODE_DB: database };
}

/**
 * The extra MCP entries the hooks give a workspace's folder (`engineMcp`). A hook that fails gives none: a
 * connection that cannot be decided is not registered.
 */
export async function downstreamEngineMcp(workspaceId: string, directory: string): Promise<Record<string, Record<string, unknown>>> {
  try {
    return (await active?.engineMcp?.({ workspaceId, directory })) ?? {};
  } catch {
    return {};
  }
}

export async function assertDownstreamEngineWorkspace(workspace: { id: string; path: string }): Promise<void> {
  try {
    await active?.assertEngineWorkspace?.(workspace);
  } catch (error) {
    const code = isRecord(error) && typeof error.code === "string" ? error.code : "workspace_context_unavailable";
    throw new ApiError(503, code, "The workspace context could not be prepared.");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHooksFactory(value: unknown): value is () => unknown {
  return typeof value === "function";
}

function isDownstreamRoute(value: unknown): value is DownstreamRoute {
  return isRecord(value) && typeof value.method === "string" && typeof value.path === "string"
    && (value.auth === "none" || value.auth === "client" || value.auth === "host-token")
    && typeof value.handle === "function";
}

function isDownstreamServerHooks(value: unknown): value is DownstreamServerHooks {
  if (!isRecord(value)) return false;
  const { allowedProviderIds, routes, start, enginePolicies, enginePermissions, engineHistoryDatabase, assertEngineWorkspace, engineMcp, sessionPlacement, sessionContext } = value;
  return (allowedProviderIds === undefined || (Array.isArray(allowedProviderIds) && allowedProviderIds.every((id) => typeof id === "string")))
    && (routes === undefined || (Array.isArray(routes) && routes.every(isDownstreamRoute)))
    && (enginePolicies === undefined || typeof enginePolicies === "function")
    && (enginePermissions === undefined || typeof enginePermissions === "function")
    && (engineHistoryDatabase === undefined || typeof engineHistoryDatabase === "function")
    && (assertEngineWorkspace === undefined || typeof assertEngineWorkspace === "function")
    && (engineMcp === undefined || typeof engineMcp === "function")
    && (sessionPlacement === undefined || typeof sessionPlacement === "function")
    && (sessionContext === undefined || typeof sessionContext === "function")
    && (start === undefined || typeof start === "function");
}

export async function loadDownstreamServerHooks(environment: NodeJS.ProcessEnv = process.env): Promise<DownstreamServerHooks | null> {
  const specifier = environment.OPENWORK_SERVER_HOOKS?.trim();
  if (!specifier) return active;
  const url = isAbsolute(specifier) ? pathToFileURL(specifier).href : specifier;
  const mod: unknown = await import(url);
  const factory = isRecord(mod) ? mod.default : undefined;
  if (!isHooksFactory(factory)) throw new Error("OPENWORK_SERVER_HOOKS must default-export a function returning server hooks.");
  const hooks: unknown = await factory();
  if (!isDownstreamServerHooks(hooks)) throw new Error("OPENWORK_SERVER_HOOKS returned an invalid hooks object.");
  active = hooks;
  return active;
}

/** Registers the active hooks' routes ahead of the built-in ones. */
export function addDownstreamRoutes(routes: Route[]): void {
  for (const route of active?.routes ?? []) {
    const wildcard = route.path.endsWith("/*");
    addRoute(routes, route.method, wildcard ? route.path.slice(0, -2) : route.path, route.auth, (ctx) =>
      route.handle(ctx.request, ctx.params));
    if (wildcard) {
      const registered = routes[routes.length - 1];
      // Same params, plus the remaining path as `*`.
      registered.regex = new RegExp(`${registered.regex.source.slice(0, -1)}/(.+)$`);
      registered.keys = [...registered.keys, "*"];
    }
  }
}

export type DownstreamStartInput = {
  config: ServerConfig;
  port: number;
  engine: {
    connection(): { url: string; password: string } | undefined;
    refreshProviders(): Promise<unknown>;
    /** Registers a folder's MCP connections again; the engine forgets them when it rebuilds a folder. */
    syncWorkspaceMcp?(workspaceId: string, directory: string): Promise<void>;
    /** The same for every folder known for one workspace (or all), awaited, reporting only the named connections. */
    syncKnownMcp?(input: { workspaceId?: string; servers?: readonly string[]; reconnect?: readonly string[] }): Promise<void>;
  };
  markReloadPending(): void;
  logger: { log(level: "info" | "warn" | "error", message: string, attributes?: Record<string, unknown>): void };
  /** Tests: the clock for how long a conversation whose home cannot be read counts as running. */
  now?: () => number;
};

/**
 * The engine's own config folder (OPENCODE_CONFIG_DIR), as managed-opencode-v2.ts
 * lays it out: `<runtime>/opencode-v2/state[/instances/<id>]/config`. The id is
 * engine-v2-preview.ts's engineInstanceId(), repeated here because that module
 * imports this one; test/downstream-hooks.test.ts keeps the two equal.
 */
export function engineConfigDirectory(config: Pick<ServerConfig, "configPath">, environment: NodeJS.ProcessEnv = process.env): string {
  const key = environment.OPENWORK_SERVER_STATE_PATH?.trim() || environment.OPENWORK_ELECTRON_APP_IDENTIFIER?.trim();
  const instance = key ? createHash("sha256").update(key).digest("hex").slice(0, 12) : null;
  return join(runtimeStorageDir(config), "opencode-v2", "state", ...(instance ? ["instances", instance] : []), "config");
}

type EngineConnection = { url: string; password: string };

function engineAuthorization(connection: EngineConnection): string {
  return `Basic ${Buffer.from(`opencode:${connection.password}`).toString("base64")}`;
}

function isRecordValue(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type FollowedStream = {
  abort: AbortController;
  /** The engine accepted the stream: from here on, every turn in the folder is heard. */
  connected: boolean;
  waiters: Set<() => void>;
  /** Ends the pause before the next connection attempt. */
  wake: (() => void) | null;
};

/** Pauses between tries on the path of the events, where a turn whose home is not found goes unheard. */
const SESSION_HOME_RETRY_DELAYS_MS = [250, 1_000];
/**
 * How long a running conversation whose home cannot be read still counts as running in every
 * workspace (`runningSessions`), from its first failed read. Past this it is left out, so one
 * conversation that can never be looked up does not keep every workspace busy for good.
 */
const UNREADABLE_SESSION_BUSY_MS = 10 * 60_000;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The engine's answer (a home, or null for a record without a folder), or why it could not be read. */
type HomeRead = { home: string | null } | { failure: string };

/** One run per key at a time: callers that come while it is under way share it. */
function shared<T>(runs: Map<string, Promise<T>>, key: string, run: () => Promise<T>): Promise<T> {
  const pending = runs.get(key);
  if (pending) return pending;
  const started = run().finally(() => runs.delete(key));
  runs.set(key, started);
  return started;
}

/**
 * Which workspace a conversation belongs to: the one whose folder is its home. `readHome` keeps a
 * home it found (opencode-v2-session-home.ts) and answers it again without the engine; null is
 * the engine's record without a folder (it belongs to no workspace), a throw a failed read. Reads
 * of one conversation that come together share one request. Folders are compared the way the
 * home was stored (`folder`, links resolved).
 *
 * A failed read is not an answer. The events try a few times with pauses (a turn would go unheard);
 * `runningSessions` reads once, and a running conversation it still cannot read counts in every
 * workspace for `UNREADABLE_SESSION_BUSY_MS` from the first failure. That failure is logged once,
 * and again only after a read succeeded.
 */
function createSessionWorkspaces(
  workspaces: () => Array<{ id: string; path: string }>,
  readHome: (sessionId: string) => Promise<string | null>,
  folder: (path: string) => Promise<string>,
  log: DownstreamServerHost["log"],
  now: () => number,
) {
  const reading = new Map<string, Promise<HomeRead>>();
  const retrying = new Map<string, Promise<HomeRead>>();
  /** Conversations whose home could not be read: since their first failure, until a read succeeds. */
  const unreadable = new Map<string, number>();

  const readOnce = (sessionId: string) => shared(reading, sessionId, () => readHome(sessionId).then(
    (home): HomeRead => { unreadable.delete(sessionId); return { home }; },
    (error: unknown): HomeRead => ({ failure: errorMessage(error) }),
  ));

  const readWithRetries = (sessionId: string) => shared(retrying, sessionId, async () => {
    let read = await readOnce(sessionId);
    for (const pause of SESSION_HOME_RETRY_DELAYS_MS) {
      if (!("failure" in read)) break;
      await new Promise((resolve) => setTimeout(resolve, pause));
      read = await readOnce(sessionId);
    }
    return read;
  });

  /** Never rejects. Equal folders only: a workspace inside another's folder is its own workspace. */
  async function workspaceOfHome(read: HomeRead, sessionId: string): Promise<{ workspaceId: string | null } | { unreadableSince: number }> {
    if ("failure" in read) {
      let since = unreadable.get(sessionId);
      if (since === undefined) {
        since = now();
        unreadable.set(sessionId, since);
        log("warn", "Conversation not attributed to a workspace: its home folder could not be read", { session: sessionId, error: read.failure });
      }
      return { unreadableSince: since };
    }
    if (read.home === null) return { workspaceId: null };
    for (const workspace of workspaces()) {
      if (await folder(workspace.path) === read.home) return { workspaceId: workspace.id };
    }
    return { workspaceId: null };
  }

  async function workspaceOf(sessionId: string): Promise<string | null> {
    if (!sessionId.startsWith("ses_")) return null;
    const found = await workspaceOfHome(await readWithRetries(sessionId), sessionId);
    return "workspaceId" in found ? found.workspaceId : null;
  }

  /** Whether a running conversation counts as running in this workspace. */
  async function runsIn(sessionId: string, workspaceId: string): Promise<boolean> {
    if (!sessionId.startsWith("ses_")) return false;
    const found = await workspaceOfHome(await readOnce(sessionId), sessionId);
    if ("workspaceId" in found) return found.workspaceId === workspaceId;
    return now() - found.unreadableSince < UNREADABLE_SESSION_BUSY_MS;
  }

  return { workspaceOf, runsIn };
}

/**
 * One event stream per local workspace (`/api/event`), reconnecting after an
 * engine restart and following workspaces as they come and go.
 *
 * The engine's stream is not per folder: every stream hears every turn. So each
 * stream passes on only the turns of conversations whose home is its own
 * workspace, and a turn reaches the listeners exactly once, under that workspace.
 * That keeps `follow` meaningful: the engine does not replay events, so a turn
 * that runs before its own workspace's stream is connected goes unheard, even if
 * another stream saw it; `follow` opens the stream now and waits for it.
 *
 * Finding the home is asynchronous (and the first time possibly slow), so the
 * events of one conversation are handled in a chain per stream: they wait for the
 * same lookup and reach the listeners in the engine's order, `running` before
 * `idle`. A lookup that fails after its tries is logged (once, until a read
 * succeeds) and that event is not passed on; the next event of the conversation
 * looks again.
 */
function createSessionActivityFeed(
  workspaces: () => Array<{ id: string; path: string }>,
  connection: () => EngineConnection | undefined,
  workspaceOf: (sessionId: string) => Promise<string | null>,
  log: DownstreamServerHost["log"],
) {
  const listeners = new Set<(activity: DownstreamSessionActivity) => void>();
  const streams = new Map<string, FollowedStream>();
  let timer: ReturnType<typeof setInterval> | undefined;

  const emit = (activity: DownstreamSessionActivity) => {
    for (const listener of listeners) {
      try { listener(activity); } catch (error) {
        log("warn", "Session activity listener failed", { error: errorMessage(error) });
      }
    }
  };

  function markConnected(stream: FollowedStream, connected: boolean): void {
    stream.connected = connected;
    if (!connected) return;
    for (const waiter of stream.waiters) waiter();
    stream.waiters.clear();
  }

  async function follow(workspace: { id: string; path: string }, stream: FollowedStream): Promise<void> {
    const { abort } = stream;
    /** Per conversation, the last event still waiting for its workspace: the next one goes after it. */
    const chains = new Map<string, Promise<void>>();
    const pass = (activity: Omit<DownstreamSessionActivity, "workspaceId">) => {
      const { sessionId } = activity;
      const chain = (chains.get(sessionId) ?? Promise.resolve()).then(async () => {
        if (await workspaceOf(sessionId) !== workspace.id || abort.signal.aborted) return;
        emit({ workspaceId: workspace.id, ...activity });
      });
      chains.set(sessionId, chain);
      void chain.finally(() => { if (chains.get(sessionId) === chain) chains.delete(sessionId); });
    };
    while (!abort.signal.aborted) {
      const engine = connection();
      if (engine) {
        try {
          const url = new URL("/api/event", engine.url);
          url.searchParams.set("location[directory]", workspace.path);
          const response = await loopbackFetch(url.toString(), { headers: { authorization: engineAuthorization(engine), accept: "text/event-stream" }, signal: abort.signal });
          if (response.ok && response.body) {
            markConnected(stream, true);
            const decoder = new TextDecoder();
            let buffer = "";
            for await (const chunk of response.body) {
              // SSE allows CRLF line ends; the whole buffer, so a pair split over two chunks joins too.
              buffer = (buffer + decoder.decode(chunk, { stream: true })).replace(/\r\n/g, "\n");
              for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
                const data = buffer.slice(0, end).split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5)).join("\n");
                buffer = buffer.slice(end + 2);
                if (!data) continue;
                let event: unknown;
                try { event = JSON.parse(data); } catch { continue; }
                if (!isRecordValue(event) || typeof event.type !== "string" || !event.type.startsWith("session.execution.")) continue;
                const sessionId = isRecordValue(event.data) && typeof event.data.sessionID === "string" ? event.data.sessionID : null;
                if (!sessionId) continue;
                const kind = event.type.slice("session.execution.".length);
                if (kind === "started") pass({ sessionId, state: "running" });
                else if (kind === "succeeded" || kind === "failed" || kind === "interrupted") {
                  pass({ sessionId, state: "idle", outcome: kind });
                }
              }
            }
          }
        } catch { /* engine restarting or stream closed */ }
        markConnected(stream, false);
      }
      if (!abort.signal.aborted) {
        await new Promise<void>((resolve) => {
          const pause = setTimeout(() => { stream.wake = null; resolve(); }, 2_000);
          stream.wake = () => { clearTimeout(pause); stream.wake = null; resolve(); };
        });
      }
    }
  }

  function reconcile(): void {
    const wanted = new Map(workspaces().map((workspace) => [workspace.id, workspace]));
    for (const [id, stream] of streams) {
      if (!wanted.has(id)) { stream.abort.abort(); stream.wake?.(); streams.delete(id); }
    }
    for (const [id, workspace] of wanted) {
      if (streams.has(id)) continue;
      const stream: FollowedStream = { abort: new AbortController(), connected: false, waiters: new Set(), wake: null };
      streams.set(id, stream);
      void follow(workspace, stream);
    }
  }

  function subscribe(listener: (activity: DownstreamSessionActivity) => void): () => void {
    listeners.add(listener);
    if (!timer) {
      reconcile();
      timer = setInterval(reconcile, 5_000);
      timer.unref?.();
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && timer) {
        clearInterval(timer);
        timer = undefined;
        for (const stream of streams.values()) { stream.abort.abort(); stream.wake?.(); }
        streams.clear();
      }
    };
  }

  /** Opens the workspace's stream now instead of at the next reconcile; true once it is connected. */
  async function followNow(workspaceId: string, timeoutMs: number): Promise<boolean> {
    if (listeners.size === 0) return false;
    reconcile();
    const stream = streams.get(workspaceId);
    if (!stream) return false;
    if (stream.connected) return true;
    stream.wake?.();
    return new Promise<boolean>((resolve) => {
      const waiter = () => { clearTimeout(deadline); resolve(true); };
      const deadline = setTimeout(() => { stream.waiters.delete(waiter); resolve(false); }, timeoutMs);
      stream.waiters.add(waiter);
    });
  }

  return { subscribe, follow: followNow };
}

async function writeFileAtomic(path: string, content: string): Promise<void> {
  const temporary = `${path}.tmp-${randomBytes(6).toString("hex")}`;
  await writeFile(temporary, content, { mode: 0o600 });
  await rename(temporary, path);
}

/** Starts the active hooks once the listener is bound. A failing hook is logged, never fatal. */
export async function startDownstreamServerHooks(input: DownstreamStartInput): Promise<void> {
  const start = active?.start;
  if (!start) return;
  const { config, engine, logger } = input;
  const log: DownstreamServerHost["log"] = (level, message, fields) => logger.log(level, message, fields);
  const localWorkspaces = () => config.workspaces
    .filter((workspace) => workspace.workspaceType === "local")
    .map((workspace) => ({ id: workspace.id, path: workspace.path }));
  const readEngine = async (path: string): Promise<unknown> => {
    const connection = engine.connection();
    if (!connection) throw new Error("The engine is not running");
    const response = await loopbackFetch(new URL(path, connection.url).toString(), { headers: { authorization: engineAuthorization(connection) }, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`Engine returned HTTP ${response.status}`);
    return response.json();
  };
  // The home OpenWork recorded (when the app made the conversation, or when it was first resolved;
  // no engine request), else the one the engine's record and history establish, which is then
  // recorded; a sub-task's is its parent's.
  const homes = createV2SessionHomes(config, readEngine);
  // A workspace folder compares the way a home is stored (`homes.canonical`), but only once it can
  // be resolved: `canonical` keeps its first answer for good, also the unresolved path of a folder
  // that is missing then (an external drive, a folder not made yet), and that would never equal the
  // real path of a home the engine resolves later. A missing folder compares as it is, and is
  // looked up again next time.
  const workspaceFolder = async (path: string): Promise<string> =>
    await realpath(path).then(() => true, () => false) ? homes.canonical(path) : path;
  const sessions = createSessionWorkspaces(
    () => config.workspaces.map((workspace) => ({ id: workspace.id, path: workspace.path })),
    async (sessionId) => await homes.stored(sessionId)
      ?? await homes.resolve(await readEngine(`/api/session/${encodeURIComponent(sessionId)}`)),
    workspaceFolder,
    log,
    input.now ?? Date.now,
  );
  /**
   * Every running conversation of the engine, for every workspace at once. Calls that come while a
   * request is under way share its answer (a brain asks for each workspace in its folder together);
   * a settled answer is never reused, so the next call asks the engine again.
   */
  let activeRead: Promise<string[] | null> | null = null;
  const activeSessions = (): Promise<string[] | null> => {
    activeRead ??= (async () => {
      try {
        // The engine ignores `location[directory]` here: the answer is every running conversation
        // of every folder, without the folder. Which ones are a workspace's is decided per call.
        const payload = await readEngine("/api/session/active");
        const data = isRecordValue(payload) && isRecordValue(payload.data) ? payload.data : null;
        if (!data) return null;
        return Object.entries(data)
          .filter(([, status]) => isRecordValue(status) && ["running", "busy", "retry"].includes(String(status.type)))
          .map(([id]) => id);
      } catch {
        return null;
      }
    })().finally(() => { activeRead = null; });
    return activeRead;
  };
  const activity = createSessionActivityFeed(localWorkspaces, () => engine.connection(), sessions.workspaceOf, log);
  const host: DownstreamServerHost = {
    port: input.port,
    readOnly: config.readOnly,
    workspaces: () => config.workspaces.map((workspace) => ({ id: workspace.id, path: workspace.path })),
    workspaceForSession: sessions.workspaceOf,
    updateEngineProviders: async (update) => {
      let changed = false;
      await writeGlobalRuntimeOpencodeConfig(config, (current) => {
        const provider = mergeRuntimeProviderUpdate(current.provider, update.providers);
        const disabled = update.disabledProviders ?? current.disabled_providers;
        changed = JSON.stringify(provider) !== JSON.stringify(current.provider)
          || JSON.stringify(disabled) !== JSON.stringify(current.disabled_providers);
        return changed ? { ...current, provider, disabled_providers: disabled } : current;
      });
      return changed;
    },
    reloadEngineProviders: async () => {
      if (engine.connection()) {
        try {
          await engine.refreshProviders();
          return;
        } catch { /* deferred below */ }
      }
      input.markReloadPending();
    },
    externalFetch,
    log,
    onSessionActivity: activity.subscribe,
    followSessions: (workspaceId) => activity.follow(workspaceId, 3_000),
    runningSessions: async (workspaceId) => {
      if (!localWorkspaces().some((candidate) => candidate.id === workspaceId)) return null;
      const running = await activeSessions();
      if (!running) return null;
      const here = await Promise.all(running.map((id) => sessions.runsIn(id, workspaceId)));
      return running.filter((_, index) => here[index]);
    },
    // Through the server's own proxy, as the app's chats go: the folder's MCPs and providers are
    // prepared, OpenWork's instructions are set before a prompt, and engine mutations take turns.
    engineRequest: async (workspaceId, method, path, body) => {
      if (!localWorkspaces().some((candidate) => candidate.id === workspaceId)) throw new Error("Unknown local workspace");
      const url = new URL(`/workspace/${encodeURIComponent(workspaceId)}/opencode2${path}`, `http://127.0.0.1:${input.port}`);
      const response = await loopbackFetch(url.toString(), {
        method,
        headers: { authorization: `Bearer ${config.token}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(60_000),
      });
      const text = await response.text();
      let parsed: unknown = text;
      try { parsed = text ? JSON.parse(text) : null; } catch { /* not JSON: the text itself */ }
      return { status: response.status, body: parsed };
    },
    workspaceDefaultModel: async (workspaceId) => (await readWorkspaceDefaultModel(config, workspaceId)).model,
    sessionInfo: async (sessionId) => {
      if (!sessionId.startsWith("ses_")) return null;
      try {
        const payload = await readEngine(`/api/session/${encodeURIComponent(sessionId)}`);
        const session = isRecordValue(payload) && isRecordValue(payload.data) ? payload.data : payload;
        if (!isRecordValue(session)) return null;
        const parent = session.parentID ?? session.parentId;
        return { id: sessionId, title: typeof session.title === "string" ? session.title : null, parentId: typeof parent === "string" ? parent : null };
      } catch {
        return null;
      }
    },
    updateEngineMcp: async (servers) => {
      let changed = false;
      await writeGlobalRuntimeOpencodeConfig(config, (current) => {
        const mcp: Record<string, Record<string, unknown>> = { ...current.mcp };
        for (const [name, entry] of Object.entries(servers)) {
          if (entry === null) delete mcp[name];
          else mcp[name] = entry;
        }
        changed = JSON.stringify(mcp) !== JSON.stringify(current.mcp ?? {});
        const { mcp: _previous, ...rest } = current;
        return changed ? { ...rest, ...(Object.keys(mcp).length ? { mcp } : {}) } : current;
      });
      return changed;
    },
    engineConfigDirectory: engineConfigDirectory(config),
    reloadEngineFolders: async () => {
      const connection = engine.connection();
      if (!connection) throw new Error("The engine is not running");
      const response = await loopbackFetch(new URL("/api/location/reload", connection.url).toString(), {
        method: "POST", headers: { authorization: engineAuthorization(connection) }, signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`Engine returned HTTP ${response.status}`);
      // The rebuild drops the MCP connections OpenWork registered per folder; the upkeep would only
      // notice within its health interval, so a chat in between would miss tools.
      await Promise.all(localWorkspaces().map((workspace) => engine.syncWorkspaceMcp?.(workspace.id, workspace.path)
        .catch((error: unknown) => log("warn", "MCP not registered again after a folder rebuild", { workspace: workspace.id, error: error instanceof Error ? error.message : String(error) }))));
    },
    syncEngineMcp: async (change) => {
      // No engine running: nothing is registered, and the next start registers what the hooks then say.
      if (!engine.connection()) return;
      await engine.syncKnownMcp?.(change);
    },
    setEngineGlobalContext: async ({ instructions, skills, commands, agents }) => {
      const directory = engineConfigDirectory(config);
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const agentsFile = join(directory, "AGENTS.md");
      if (instructions === null) await rm(agentsFile, { force: true });
      else await writeFileAtomic(agentsFile, instructions);
      // skills/: a real folder with one junction per skill (a junction needs no rights on Windows).
      // An older install linked the whole folder, and a `commands` folder next to it; those links make way.
      const skillsDir = join(directory, "skills");
      const existing = await lstat(skillsDir).catch(() => null);
      if (existing?.isSymbolicLink()) await rm(skillsDir, { force: true });
      const oldCommands = await lstat(join(directory, "commands")).catch(() => null);
      if (oldCommands?.isSymbolicLink()) await rm(join(directory, "commands"), { force: true });
      await mkdir(skillsDir, { recursive: true, mode: 0o700 });
      for (const entry of await readdir(skillsDir, { withFileTypes: true }).catch(() => [])) {
        const path = join(skillsDir, entry.name);
        if (!entry.isSymbolicLink()) { log("warn", "Engine skills folder holds something that is not a link; left as it is", { path }); continue; }
        // Every link is made afresh: a skill whose content changed is then noticed too.
        await rm(path, { force: true });
      }
      for (const [name, target] of Object.entries(skills)) {
        if (!/^[a-z0-9][a-z0-9-]{0,63}$/i.test(name)) continue;
        await symlink(target, join(skillsDir, name), "junction").catch((error: unknown) => log("warn", "Engine skill link not made", { name, error: error instanceof Error ? error.message : String(error) }));
      }
      // command/ and agent/: copies; what is not in the input goes, so a removed harness item leaves the engine too.
      for (const [folder, files] of [["command", commands], ["agent", agents]] as const) {
        const dir = join(directory, folder);
        await mkdir(dir, { recursive: true, mode: 0o700 });
        const wanted = new Set(Object.keys(files).filter((name) => /^[a-z0-9][a-z0-9-]{0,63}$/i.test(name)).map((name) => `${name}.md`));
        for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
          if (entry.isFile() && entry.name.endsWith(".md") && !wanted.has(entry.name)) await rm(join(dir, entry.name), { force: true });
        }
        for (const [name, content] of Object.entries(files)) {
          if (!wanted.has(`${name}.md`)) continue;
          const file = join(dir, `${name}.md`);
          if (await readFile(file, "utf8").catch(() => null) !== content) await writeFileAtomic(file, content);
        }
      }
    },
  };
  try {
    await start(host);
  } catch (error) {
    logger.log("error", "Downstream server hooks failed to start", { error: error instanceof Error ? error.message : String(error) });
  }
}
