import { sentenceFor, serverError } from "../errors";
import { isShareCommand, isShareInput, isShareQuestion, isTeamPath, isTeamPermission, NO_KNOWLEDGE, visibleAttentionItems } from "../knowledge";
import { knowledgeUnavailable, limitBrains, limitToday } from "../knowledge-backend";
import {
  BackendError,
  PROJECT_COLORS,
  shareAttention,
  sortAttention,
  storageAttention,
  type AppStatus,
  type AttentionItem,
  type BrainList,
  type AuditEntry,
  type Backend,
  type Capabilities,
  type Chat,
  type ChatError,
  type ChatStatus,
  type Connection as ConnectionEntry,
  type ConnectionStatus,
  type KeyState,
  type ModelChoice,
  type NewProjectInput,
  type PermissionRequest,
  type Project,
  type ProjectEvent,
  type ProjectFile,
  type ProjectSummary,
  type QuestionRequest,
  type Routine,
  type RoutineRun,
  type RoutineSchedule,
  type RunMode,
  type Usage,
  type EngineState,
} from "../types";

import { createTodayClient } from "./today";
import { createBrainsClient, readSharedFiles } from "./brains";
import { createLiveExtras } from "./extras";
import { normalizeClient } from "../links";
import { autoChoice, formerAutomaticModel, modelDisplayName, projectModels } from "../models";
import { keepPersonalProject } from "../personal";
import { hasDesktopBridge, homeDirectory, openExternal, openFolder, pickDirectory, readServerInfo, restartServer, revealItem } from "./desktop";
import { resolveDefaultFolder } from "./default-folder";
import { engine, createTranslator, followEvents, PROVIDER_ID, type EngineTarget, type NativeSession } from "./engine";
import { enc, probe, request, type Connection } from "./http";
import { deviceMetaStore, EMPTY_META, serverMetaStore, type MetaStore, type ProjectMeta } from "./meta";
import { attachmentToolPath, encodePrompt, INBOX_FOLDER, type PromptAttachment } from "./prompt";
import { bool, data, field, items, list, num, rec, str, strings, suggestedConnections } from "./read";
import { isReasoningEffort, personalConnectionEngineName, projectFolderName, reasoningEfforts, SHARED_FOLDER } from "@bonzaiwork/policy";
import { setSuggestedServiceLabels } from "~/lib/service-labels";
import { readLocalJson, writeLocalJson } from "~/lib/storage";

/**
 * The live backend: the local OpenWork server the desktop shell starts, its
 * OpenCode v2 engine per workspace, and BonzaiWork's own `/bonzaiwork` routes
 * (packages/bonzaiwork-litellm). Routes from frontend-contract §7 that are not
 * built yet are probed once; without them metadata lives on this device and
 * routines show their locked state (DESIGN.md P4).
 */

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** The projects whose default model was looked at for the one move to Auto · Executor, on this device. */
const MOVED_TO_AUTO_KEY = "bonzaiwork.moved-to-auto.v1";
/** MCP config fields that belong to one kind only: an online service's address and sign-in, a program's command and environment. */
const KIND_FIELDS = new Set(["url", "headers", "oauth", "command", "environment"]);

/** What a connection shows: its switch first, then what the engine says about it. The same for a project's and a personal one. */
function connectionStatus(enabled: boolean, live: { status: string } | undefined): ConnectionStatus {
  if (!enabled) return "disabled";
  if (live?.status === "connected" || live?.status === "needs_auth" || live?.status === "failed") return live.status;
  return live?.status === "needs_client_registration" ? "needs_auth" : "pending";
}

/** A command as people read it: parts with a space are quoted. */
const commandText = (parts: readonly string[]) => parts.map((part) => (/\s/.test(part) ? `"${part}"` : part)).join(" ");

async function resolveConnection(): Promise<Connection> {
  if (hasDesktopBridge()) {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const info = await readServerInfo();
      if (info) return info;
      if (attempt === 0) {
        const restarted = await restartServer();
        if (restarted) return restarted;
      }
      await wait(500);
    }
    throw serverError("network");
  }
  // Development in a plain browser: `?server=…&token=…[&hostToken=…]`. Never in a build.
  const params = new URLSearchParams(window.location.search);
  const baseUrl = import.meta.env.DEV ? params.get("server") : null;
  const token = import.meta.env.DEV ? params.get("token") : null;
  if (!baseUrl || !token) throw serverError("network");
  return { baseUrl, token, hostToken: params.get("hostToken") };
}

type Workspace = { id: string; name: string; path: string };

/** The files of a project come in pages of this many (the server's most), up to this many pages. */
const FILE_PAGE = 1000;
const FILE_PAGES = 20;

/** The name and folder OpenWork's desktop shell gives the workspace it makes on a first launch (apps/desktop/electron/workspace-store.mjs). */
const UPSTREAM_STARTER = "OpenWork Chat";

/** Whether a workspace is the one OpenWork's desktop shell makes by itself: hidden, it is not the user's (A18). */
export function isUpstreamStarter(name: string, path: string): boolean {
  return name === UPSTREAM_STARTER && path.replace(/[\\/]+$/, "").split(/[\\/]/).at(-1) === UPSTREAM_STARTER;
}

type ServerStatus = { app: AppStatus; workspaceKeys: Map<string, KeyState> };

function readKey(value: unknown): KeyState {
  return { hasKey: field(value, "hasKey") === true, keyHint: str(value, "keyHint") ?? null, models: strings(field(value, "models")) };
}

function readStatus(payload: unknown, readOnly: boolean): ServerStatus {
  const workspaceKeys = new Map<string, KeyState>();
  for (const entry of list(payload, "workspaces")) {
    const id = str(entry, "id");
    if (id) workspaceKeys.set(id, readKey(entry));
  }
  return {
    app: {
      litellmBaseUrl: str(payload, "litellmBaseUrl") ?? "",
      keyMode: str(payload, "keyMode") === "workspace" ? "workspace" : "user",
      keyStorePersistent: field(payload, "keyStorePersistent") !== false,
      user: readKey(field(payload, "user")),
      models: list(payload, "models").flatMap((model) => {
        const id = str(model, "id");
        return id ? [{ id, name: modelDisplayName(id, str(model, "name") ?? id), efforts: reasoningEfforts(list(model, "efforts")) }] : [];
      }),
      defaultModel: str(payload, "defaultModel") ?? null,
      preferredModels: strings(field(payload, "preferredModels")),
      readOnly,
    },
    workspaceKeys,
  };
}

function colorFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PROJECT_COLORS[hash % PROJECT_COLORS.length] ?? "jade";
}

function readSchedule(value: unknown): RoutineSchedule | null {
  const kind = str(value, "kind");
  const timezone = str(value, "timezone") ?? "UTC";
  if (kind === "once") {
    const at = num(value, "at");
    return at === undefined ? null : { kind, timezone, at };
  }
  const hour = num(value, "hour") ?? 9;
  const minute = num(value, "minute") ?? 0;
  const days = list(value, "daysOfWeek").filter((day): day is number => typeof day === "number");
  if (kind === "daily") return { kind, timezone, hour, minute };
  if (kind === "weekly") return { kind, timezone, daysOfWeek: days, hour, minute };
  if (kind === "interval") return { kind, timezone, everyHours: num(value, "everyHours") ?? 1, startHour: num(value, "startHour") ?? 0, endHour: num(value, "endHour") ?? 24, daysOfWeek: days };
  return null;
}

const RUN_STATUSES = ["queued", "running", "succeeded", "failed", "cancelled", "skipped"] as const;
const ROUTINE_STATES = ["active", "inactive", "needs_attention", "archived"] as const;

function readRun(value: unknown): RoutineRun | null {
  const id = str(value, "id");
  const routineId = str(value, "routineId");
  if (!id || !routineId) return null;
  const status = RUN_STATUSES.find((entry) => entry === str(value, "status")) ?? "queued";
  const trigger = str(value, "trigger");
  return {
    id,
    routineId,
    trigger: trigger === "manual" || trigger === "recovery" ? trigger : "scheduled",
    status,
    skippedReason: str(value, "skippedReason") === "app_closed" ? "app_closed" : null,
    chatId: str(value, "chatId") ?? null,
    scheduledAt: num(value, "scheduledAt") ?? num(value, "startedAt") ?? 0,
    startedAt: num(value, "startedAt") ?? null,
    finishedAt: num(value, "finishedAt") ?? null,
    error: sentenceFor(str(value, "error") ?? null),
  };
}

function readRoutine(value: unknown): Routine | null {
  const id = str(value, "id");
  const projectId = str(value, "workspaceId") ?? str(value, "projectId");
  const schedule = readSchedule(field(value, "schedule"));
  if (!id || !projectId || !schedule) return null;
  return {
    id,
    projectId,
    name: str(value, "name") ?? "",
    prompt: str(value, "prompt") ?? "",
    model: str(value, "model") ?? null,
    schedule,
    state: ROUTINE_STATES.find((entry) => entry === str(value, "state")) ?? "inactive",
    needsAttentionReason: sentenceFor(str(value, "needsAttentionReason") ?? null),
    nextRunAt: num(value, "nextRunAt") ?? null,
    lastRun: readRun(field(value, "lastRun")),
    createdAt: num(value, "createdAt") ?? 0,
    updatedAt: num(value, "updatedAt") ?? 0,
    brains: strings(field(value, "brains")),
  };
}

type FailedChat = { projectId: string; at: number; error: ChatError | null };

const ERROR_KINDS: readonly ChatError["kind"][] = ["key_missing", "key_rejected", "budget_exceeded", "rate_limited", "litellm_unreachable", "model_unavailable", "unknown"];

/**
 * Chats whose last turn failed, remembered on this device per server. The engine's session
 * list says nothing about failures, so without this a failed chat reads as idle after a restart
 * and Vandaag cannot list it (assessment P-2). An entry goes when the chat runs again, is
 * deleted, or its history no longer ends in a failure.
 */
function failedChatStore(host: string) {
  const key = `bonzaiwork.failedChats.${host}`;
  const read = (): Record<string, FailedChat> =>
    Object.fromEntries(
      Object.entries(rec(readLocalJson(key)) ?? {}).flatMap(([chatId, entry]): [string, FailedChat][] => {
        const projectId = str(entry, "projectId");
        const at = num(entry, "at");
        const kind = ERROR_KINDS.find((candidate) => candidate === str(field(entry, "error"), "kind"));
        return projectId && at !== undefined ? [[chatId, { projectId, at, error: kind ? { kind, detail: str(field(entry, "error"), "detail") ?? null } : null }]] : [];
      }),
    );
  const entries = read();
  const write = () => writeLocalJson(key, entries);
  return {
    has: (chatId: string) => chatId in entries,
    ofProject: (projectId: string) => Object.entries(entries).filter(([, entry]) => entry.projectId === projectId),
    set(chatId: string, projectId: string, error: ChatError | null) {
      entries[chatId] = { projectId, at: entries[chatId]?.at ?? Date.now(), error: error ?? entries[chatId]?.error ?? null };
      write();
    },
    remove(chatId: string) {
      if (!(chatId in entries)) return;
      delete entries[chatId];
      write();
    },
  };
}

const AGENT_NAMES: Record<string, { name: string; description: string }> = {
  build: { name: "Build", description: "Works directly in your files" },
  plan: { name: "Plan", description: "Thinks along and makes a plan, without changing anything" },
  agent: { name: "My agent", description: "Knows what you recorded about yourself, your people, your projects and your decisions" },
};

export async function createLiveBackend(): Promise<Backend> {
  // whenStarting: a request that meets "engine not running" waits for engineReady() (below).
  const connection: Connection = { ...(await resolveConnection()), whenStarting: () => engineReady() };
  const [metaOnServer, routinesOnServer, brainsOnServer, todayOnServer, harnessOnServer, connectionsOnServer, knowledge] = await Promise.all([
    probe(connection, "/bonzaiwork/projects"), probe(connection, "/bonzaiwork/routines"), probe(connection, "/bonzaiwork/brains"),
    probe(connection, "/bonzaiwork/today/settings"), probe(connection, "/bonzaiwork/harness"),
    // The release switch and the build's suggested connections live on the server; an older server has no such
    // route: the switch is off and nothing is suggested.
    request(connection, "/bonzaiwork/connections/capabilities", { timeoutMs: 5_000 }).then(
      (payload) => ({ on: bool(payload, "personalConnections") === true, suggestions: suggestedConnections(payload) }),
      () => ({ on: false, suggestions: [] }),
    ),
    request(connection, "/bonzaiwork/brains/capabilities", { timeoutMs: 5_000 }).then((payload) => {
      const teamKnowledge = bool(payload, "teamKnowledge");
      const remotePersonalStorage = bool(payload, "remotePersonalStorage");
      return teamKnowledge !== undefined && remotePersonalStorage !== undefined ? { teamKnowledge, remotePersonalStorage } : null;
    }, () => null),
  ]);
  const meta: MetaStore = metaOnServer ? serverMetaStore(connection) : deviceMetaStore(new URL(connection.baseUrl).host);
  const desktop = hasDesktopBridge();
  const capabilities: Capabilities = {
    routines: routinesOnServer,
    usage: metaOnServer,
    contentSearch: metaOnServer,
    projectMeta: metaOnServer ? "server" : "device",
    folderPicker: desktop,
    revealPath: desktop,
    notifications: false,
    globalConfig: false,
    brains: brainsOnServer,
    ...(knowledge ?? NO_KNOWLEDGE),
    today: todayOnServer,
    // No recordings, team or sharing routes on the server yet (ontbrekende-server-routes.md).
    recordings: false,
    members: false,
    sharing: false,
    links: metaOnServer ? "server" : "device",
    harness: brainsOnServer && harnessOnServer,
    personalConnections: connectionsOnServer.on,
    suggestedConnections: connectionsOnServer.suggestions,
  };
  setSuggestedServiceLabels(capabilities.suggestedConnections);

  const workspaces = new Map<string, Workspace>();
  /** Live run state per chat, from the event stream; list reads and the attention poll keep it fresh. */
  const liveStatus = new Map<string, ChatStatus>();
  /** Which project a chat belongs to, so a reconcile only touches that project's chats. */
  const projectOfChat = new Map<string, string>();
  /** The chat of each routine's last run, filled whenever the routines are listed (the 10 s poll). */
  const routineOfChat = new Map<string, string>();
  /** When this device first saw a request wait: a stable `at`, so cards keep their order between polls. */
  const firstSeen = new Map<string, number>();
  const assignmentsByProject = new Map<string, Record<string, string>>();
  const failed = failedChatStore(new URL(connection.baseUrl).host);
  /** The last known status of a chat outside a list read: the stream's, else a remembered failure. */
  const knownStatus = (chatId: string): ChatStatus => {
    const live = liveStatus.get(chatId);
    if (live && live !== "idle") return live;
    return failed.has(chatId) ? "failed" : "idle";
  };
  let lastStatus: ServerStatus | null = null;

  const host = { host: true };
  const req = (path: string, options: Parameters<typeof request>[2] = {}) => request(connection, path, options);
  const unsupported = (what: string) => serverError("unsupported", 501, what);
  /** Skills for every project live in Mijn agent. A server with brains always has it; one without says so. */
  async function personalAgentId(what: string): Promise<string> {
    if (!capabilities.harness) throw unsupported(what);
    const personal = (await brains.list()).brains.find((brain) => brain.status.kind === "personal");
    if (!personal) throw serverError("personal_missing", 404);
    return personal.projectId;
  }
  /** Without brains on the server there is no personal brain to keep. */
  const keepPersonal = (projectId: string) => (capabilities.brains ? keepPersonalProject(projectId, async () => (await brains.list()).brains) : Promise.resolve());
  const brains = limitBrains(createBrainsClient(req), capabilities, knowledge !== null);
  const methodAvailable = (name: string) => capabilities.teamKnowledge || !isShareCommand(name);
  /**
   * The shared layer's files. The route answers 404 for a project without a layer and 409 for the
   * personal brain: then, as for a server that cannot list them, there are none.
   */
  async function sharedFilesOf(projectId: string): Promise<ProjectFile[]> {
    if (!capabilities.teamKnowledge) return [];
    try {
      return readSharedFiles(await req(`/bonzaiwork/brains/${enc(projectId)}/files`));
    } catch {
      return [];
    }
  }

  // -------------------------------------------------------------------------
  // Engine readiness
  // -------------------------------------------------------------------------

  /**
   * Chats run on the OpenCode v2 engine. On a profile that still has OpenWork
   * v1 history, the server may keep v2 off; until it serves, every engine
   * request answers 503. BonzaiWork only uses v2, so it switches the v2 process
   * on (nothing else: no chat routing) and waits until it serves. Since upstream
   * v0.18.65 the engine converts older history itself while it starts; the
   * status has no migration state and there is no migrate route to call.
   */
  let engineState: EngineState = "ready";
  const engineListeners = new Set<() => void>();
  const setEngineState = (next: EngineState) => {
    if (next === engineState) return;
    engineState = next;
    for (const listener of engineListeners) listener();
  };
  let readiness: Promise<void> | null = null;
  // After a failure, requests fail at once with that reason until retryEngine().
  let engineFailure: BackendError | null = null;
  function engineReady(): Promise<void> {
    if (engineFailure) return Promise.reject(engineFailure);
    readiness ??= waitForEngine().finally(() => {
      readiness = null;
    });
    return readiness;
  }
  function retryEngine(): void {
    engineFailure = null;
    void engineReady().catch(() => undefined);
  }

  async function waitForEngine(): Promise<void> {
    const direct: Connection = { ...connection, whenStarting: undefined };
    const begun = Date.now();
    let switchedOn = false;
    try {
      for (;;) {
        const status = await request(direct, "/experimental/engine-v2-preview/status", { timeoutMs: 10_000 });
        if (field(status, "running") === true) {
          setEngineState("ready");
          return;
        }
        setEngineState("starting");
        if (field(status, "enabled") !== true && !switchedOn) {
          switchedOn = true;
          await request(direct, "/experimental/engine-v2-preview", { method: "PUT", body: { enabled: true }, timeoutMs: 10_000 }).catch(() => null);
        }
        const lastError = str(status, "lastError");
        // Starting can install the engine binary first; give it time before calling it failed.
        if (lastError && Date.now() - begun > 20_000) throw serverError("engine_failed", 503, lastError);
        if (Date.now() - begun > 120_000) throw serverError("engine_failed", 503, "Not running after two minutes.");
        await wait(1_500);
      }
    } catch (failure) {
      engineFailure = failure instanceof BackendError ? failure : serverError("engine_failed", 503);
      setEngineState("failed");
      throw engineFailure;
    }
  }

  /** "npx -y \"my server\"" → ["npx", "-y", "my server"]: spaces split, quotes keep a part whole. */
  function commandParts(command: string): string[] {
    return command.match(/"[^"]*"|\S+/g)?.map((part) => part.replace(/^"|"$/g, "")) ?? [];
  }

  /**
   * The server saves a connection change first and then waits for its tools.
   * "Not ready yet" therefore still means saved: the list shows the live
   * status (starting, failed, needs sign-in) from there.
   */
  async function connectionChange(pending: Promise<unknown>): Promise<void> {
    try {
      await pending;
    } catch (failure) {
      if (!(failure instanceof BackendError && failure.code === "mcp_tools_not_ready")) throw failure;
    }
  }

  // -------------------------------------------------------------------------
  // Lookups
  // -------------------------------------------------------------------------

  async function listWorkspaces(): Promise<Workspace[]> {
    const payload = await req("/workspaces");
    const result = items(payload).flatMap((entry) => {
      const id = str(entry, "id");
      const path = str(entry, "path");
      const type = str(entry, "workspaceType");
      if (!id || !path || (type && type !== "local")) return [];
      const name = str(entry, "displayName") || str(entry, "name") || path;
      // The desktop shell of OpenWork makes its own first workspace on a first launch; it is no project of BonzaiWork (A18, G41).
      if (isUpstreamStarter(name, path)) return [];
      return [{ id, name, path }];
    });
    workspaces.clear();
    for (const workspace of result) workspaces.set(workspace.id, workspace);
    return result;
  }

  async function workspace(projectId: string): Promise<Workspace> {
    const found = workspaces.get(projectId) ?? (await listWorkspaces()).find((entry) => entry.id === projectId);
    if (!found) throw serverError("workspace_not_found", 404);
    return found;
  }

  async function target(projectId: string): Promise<EngineTarget> {
    const found = await workspace(projectId);
    return { connection, workspaceId: found.id, directory: found.path };
  }

  async function fetchStatus(): Promise<ServerStatus> {
    lastStatus = readStatus(await req("/bonzaiwork/status"), !connection.hostToken);
    return lastStatus;
  }

  /** The project's default model with its level, as the server stores it for background chats too. */
  async function defaultModel(projectId: string): Promise<ModelChoice | null> {
    const payload = await req(`/workspace/${enc(projectId)}/default-model`).catch(() => null);
    const model = field(payload, "model");
    const id = str(model, "modelID");
    const variant = str(model, "variant");
    return id ? { id, effort: isReasoningEffort(variant) ? variant : null } : null;
  }

  async function storeDefaultModel(projectId: string, model: ModelChoice | null) {
    const body = model ? { providerID: PROVIDER_ID, modelID: model.id, ...(model.effort ? { variant: model.effort } : {}) } : null;
    await req(`/workspace/${enc(projectId)}/default-model`, { method: "PUT", body: { model: body } });
  }

  /**
   * Once per project on this device: a default still on the model the app used to pick by itself, or none, moves to
   * Auto · Executor when the project's key offers the four (decided 18 December 2026). Someone who picked that same
   * model by hand moves too. A project whose key offers no models yet waits for a later list.
   */
  async function moveToAutoOnce(projects: Project[], status: AppStatus): Promise<Project[]> {
    const done = new Set(strings(readLocalJson(MOVED_TO_AUTO_KEY)));
    const before = done.size;
    const former = formerAutomaticModel(status);
    const moved = await Promise.all(
      projects.map(async (project) => {
        const models = projectModels(status, project);
        if (done.has(project.id) || !models.length) return project;
        const auto = autoChoice(models);
        if (!auto || (project.defaultModel && project.defaultModel.id !== former)) {
          done.add(project.id);
          return project;
        }
        try {
          await storeDefaultModel(project.id, auto);
          done.add(project.id);
          return { ...project, defaultModel: auto };
        } catch {
          // Tried again at the next list.
          return project;
        }
      }),
    );
    if (done.size !== before) writeLocalJson(MOVED_TO_AUTO_KEY, [...done]);
    return moved;
  }

  function toProject(entry: Workspace, projectMeta: ProjectMeta, key: KeyState | undefined, model: ModelChoice | null): Project {
    return {
      id: entry.id,
      name: entry.name,
      path: entry.path,
      description: projectMeta.description,
      color: projectMeta.color ?? colorFor(entry.id),
      icon: projectMeta.icon ?? "folder",
      pinned: projectMeta.pinned,
      archivedAt: projectMeta.archivedAt,
      key: key ?? { hasKey: false, keyHint: null, models: [] },
      defaultModel: model,
      client: projectMeta.client,
      // Nothing can be shared without a sharing backend: never pretend it is.
      visibility: "private",
    };
  }

  async function projectById(projectId: string): Promise<Project> {
    const [entry, projectMeta, status, model] = await Promise.all([workspace(projectId), meta.get(projectId), lastStatus ?? fetchStatus(), defaultModel(projectId)]);
    return toProject(entry, projectMeta, status.workspaceKeys.get(projectId), model);
  }

  function toChat(projectId: string, session: NativeSession, projectMeta: ProjectMeta, status: ChatStatus): Chat {
    return {
      id: session.id,
      projectId,
      title: session.title,
      untitled: session.untitled,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      model: session.model,
      parentId: session.parentId,
      groupId: assignmentsByProject.get(projectId)?.[session.id] ?? null,
      pinned: projectMeta.pinnedChatIds.includes(session.id),
      archived: projectMeta.archivedChatIds.includes(session.id),
      note: projectMeta.chatNotes[session.id] ?? null,
      status,
      revertMessageId: session.revertMessageId,
      // Known for the last run of each routine (the list carries no older run chats).
      routineId: routineOfChat.get(session.id) ?? null,
      // The engine's session carries no text; reading every history would cost a request per chat.
      preview: null,
    };
  }

  type ActiveRequests = { states: Map<string, ChatStatus>; permissions: PermissionRequest[]; questions: QuestionRequest[] };

  /** Running chats with their open permissions and questions; a chat with one waits on the person. */
  async function activeRequests(engineTarget: EngineTarget): Promise<ActiveRequests> {
    const active = await engine.activeSessions(engineTarget).catch(() => new Set<string>());
    const result: ActiveRequests = { states: new Map(), permissions: [], questions: [] };
    await Promise.all(
      [...active].map(async (id) => {
        const [permissions, questions] = await Promise.all([engine.permissions(engineTarget, id).catch(() => []), engine.questions(engineTarget, id).catch(() => [])]);
        result.permissions.push(...permissions);
        result.questions.push(...questions);
        result.states.set(id, permissions.length || questions.length ? "waiting" : "running");
      }),
    );
    return result;
  }

  async function runStates(engineTarget: EngineTarget): Promise<Map<string, ChatStatus>> {
    const states = (await activeRequests(engineTarget)).states;
    if (engineTarget.workspaceId) await syncStates(engineTarget, engineTarget.workspaceId, states);
    return states;
  }

  /**
   * The engine's word on which chats of one project run is authoritative: write it into
   * `liveStatus` and drop a running/waiting entry the engine no longer has (its stream may be
   * parked or the window hidden). A chat that stopped running while nobody listened is read once:
   * an error on its last message makes it a remembered failure (Voor jou, `failedCount`).
   */
  async function syncStates(engineTarget: EngineTarget, projectId: string, states: ReadonlyMap<string, ChatStatus>): Promise<void> {
    const ended: string[] = [];
    for (const [id, state] of liveStatus) {
      if (projectOfChat.get(id) !== projectId || states.has(id) || (state !== "running" && state !== "waiting")) continue;
      liveStatus.delete(id);
      if (!failed.has(id)) ended.push(id);
    }
    for (const [id, state] of states) {
      liveStatus.set(id, state);
      projectOfChat.set(id, projectId);
    }
    await Promise.all(
      ended.map(async (id) => {
        const last = (await engine.messages(engineTarget, id).catch(() => [])).at(-1);
        if (last?.role === "assistant" && last.error) failed.set(id, projectId, last.error);
      }),
    );
  }

  /** Projects as the overview and Vandaag see them: every unarchived workspace with its metadata. */
  async function liveProjects(): Promise<{ entry: Workspace; projectMeta: ProjectMeta }[]> {
    const [entries, metas] = await Promise.all([listWorkspaces(), meta.all()]);
    return entries.flatMap((entry) => {
      const projectMeta = metas.get(entry.id) ?? EMPTY_META;
      return projectMeta.archivedAt === null ? [{ entry, projectMeta }] : [];
    });
  }

  /**
   * What waits in one project: the open permissions and questions of its running chats, and
   * the chats this device remembers as failed. Each chat is read once for its title; a failed
   * chat's error is read from its history the first time and remembered.
   */
  async function attentionOf(entry: Workspace, projectMeta: ProjectMeta): Promise<AttentionItem[]> {
    const engineTarget: EngineTarget = { connection, workspaceId: entry.id, directory: entry.path };
    const requests = await activeRequests(engineTarget);
    await syncStates(engineTarget, entry.id, requests.states);
    const live = new Set([...requests.permissions, ...requests.questions].map((request) => request.id));
    for (const id of firstSeen.keys()) if (id.startsWith(`${entry.id}:`) && !live.has(id.slice(entry.id.length + 1))) firstSeen.delete(id);
    const seenAt = (requestId: string): number => {
      const key = `${entry.id}:${requestId}`;
      const known = firstSeen.get(key);
      if (known !== undefined) return known;
      const now = Date.now();
      firstSeen.set(key, now);
      return now;
    };
    const titles = new Map<string, string>();
    const title = async (chatId: string): Promise<string | null> => {
      const known = titles.get(chatId);
      if (known !== undefined) return known;
      const session = await engine.getSession(engineTarget, chatId).catch(() => null);
      if (!session) return null;
      titles.set(chatId, session.title || "Nieuwe chat");
      return session.title || "Nieuwe chat";
    };
    const items: AttentionItem[] = [];
    const waiting = [...requests.permissions.map((request) => ({ kind: "permission" as const, request })), ...requests.questions.map((request) => ({ kind: "question" as const, request }))];
    await Promise.all(
      waiting.map(async ({ kind, request }) => {
        if (projectMeta.archivedChatIds.includes(request.chatId)) return;
        const chatTitle = await title(request.chatId);
        if (chatTitle === null) return;
        const at = seenAt(request.id);
        if (kind === "permission") items.push({ kind, projectId: entry.id, chatId: request.chatId, chatTitle, request, at });
        else items.push({ kind, projectId: entry.id, chatId: request.chatId, chatTitle, request, at });
      }),
    );
    await Promise.all(
      failed.ofProject(entry.id).map(async ([chatId, remembered]) => {
        if (projectMeta.archivedChatIds.includes(chatId)) return;
        if (requests.states.has(chatId)) {
          failed.remove(chatId);
          return;
        }
        const session = await engine.getSession(engineTarget, chatId).catch(() => null);
        if (!session) {
          failed.remove(chatId);
          return;
        }
        let error = remembered.error;
        if (!error) {
          const last = (await engine.messages(engineTarget, chatId).catch(() => [])).at(-1);
          if (last?.role !== "assistant" || !last.error) {
            // Retried elsewhere, or never failed: not ours to show.
            failed.remove(chatId);
            return;
          }
          error = last.error;
          failed.set(chatId, entry.id, error);
        }
        items.push({ kind: "chat_failed", projectId: entry.id, chatId, chatTitle: session.title || "Nieuwe chat", error, at: Math.max(remembered.at, session.updatedAt) });
      }),
    );
    return items;
  }

  /** Vandaag's list across projects: a project that fails to answer leaves its items out. */
  async function attentionList(): Promise<AttentionItem[]> {
    const projects = await liveProjects();
    const live = new Set(projects.map(({ entry }) => entry.id));
    const [perProject, routines, brainList, proposals, shares] = await Promise.all([
      Promise.all(projects.map(({ entry, projectMeta }) => attentionOf(entry, projectMeta).catch((): AttentionItem[] => []))),
      routinesList(null).catch((): Routine[] => []),
      capabilities.brains ? brains.list().catch((): BrainList => ({ brains: [], storage: [] })) : Promise.resolve<BrainList>({ brains: [], storage: [] }),
      capabilities.brains ? brains.proposals().catch(() => []) : Promise.resolve([]),
      capabilities.teamKnowledge ? brains.shares().catch(() => []) : Promise.resolve([]),
    ]);
    const items = perProject.flat();
    for (const routine of routines) {
      if (!live.has(routine.projectId) || routine.state === "archived") continue;
      const run = routine.lastRun;
      if (routine.state === "needs_attention") {
        items.push({ kind: "routine", projectId: routine.projectId, routineId: routine.id, name: routine.name, reason: "needs_attention", detail: routine.needsAttentionReason, model: routine.model, at: routine.updatedAt });
      } else if (run?.status === "failed") {
        items.push({ kind: "routine", projectId: routine.projectId, routineId: routine.id, name: routine.name, reason: "failed", detail: run.error, model: routine.model, at: run.finishedAt ?? run.scheduledAt });
      } else if (run?.status === "skipped" && run.skippedReason === "app_closed") {
        items.push({ kind: "routine", projectId: routine.projectId, routineId: routine.id, name: routine.name, reason: "missed", detail: null, model: routine.model, at: run.scheduledAt });
      }
    }
    for (const brain of brainList.brains) {
      const state = brain.status.state;
      if (!live.has(brain.projectId) || (state !== "conflict" && state !== "error")) continue;
      items.push({ kind: "brain", projectId: brain.projectId, state, at: brain.status.lastSyncAt ?? Date.now() });
    }
    items.push(...storageAttention(brainList.storage, Date.now()));
    for (const proposal of proposals) items.push({ kind: "proposal", proposal, at: proposal.at });
    items.push(...shareAttention(shares, live, Date.now()));
    return sortAttention(visibleAttentionItems(items, capabilities, brainList.brains));
  }

  /** Makes the workspace for a local folder and stores its details; shared by `create` and `createPersonal`. */
  async function createWorkspaceAt(
    folderPath: string,
    input: Pick<NewProjectInput, "name" | "description" | "color" | "icon" | "defaultModel"> & { client?: string | null },
  ): Promise<Project> {
    const payload = await req("/workspaces/local", { method: "POST", body: { folderPath, name: input.name.trim(), preset: "starter" }, ...host });
    const listed = await listWorkspaces();
    const id = str(payload, "activeId") ?? listed.find((entry) => entry.path.replace(/[\\/]+$/, "") === folderPath.replace(/[\\/]+$/, ""))?.id;
    if (!id) throw serverError("done_unread", null, "The project was made, but its id did not come back.");
    await meta.patch(id, { description: input.description, color: input.color, icon: input.icon, client: normalizeClient(input.client) });
    if (input.defaultModel) await storeDefaultModel(id, input.defaultModel).catch(() => null);
    return projectById(id);
  }

  /** Where a new project's folder goes (`resolveDefaultFolder`). */
  async function defaultFolder(): Promise<string> {
    const known = workspaces.size ? [...workspaces.values()] : await listWorkspaces();
    return resolveDefaultFolder({ known: known.map((entry) => entry.path), desktopHome: homeDirectory });
  }

  async function uploadToInbox(projectId: string, file: File, path: string): Promise<string> {
    const form = new FormData();
    form.append("file", file);
    form.append("path", path);
    const payload = await req(`/workspace/${enc(projectId)}/inbox`, { method: "POST", form, timeoutMs: 120_000 });
    return str(payload, "path") ?? path;
  }

  async function routinesList(projectId: string | null): Promise<Routine[]> {
    if (!routinesOnServer) return [];
    const query = projectId ? `?workspaceId=${enc(projectId)}` : "";
    const routines = items(await req(`/bonzaiwork/routines${query}`)).flatMap((entry) => readRoutine(entry) ?? []);
    for (const routine of routines) if (routine.lastRun?.chatId) routineOfChat.set(routine.lastRun.chatId, routine.id);
    return routines;
  }

  // -------------------------------------------------------------------------
  // The interface
  // -------------------------------------------------------------------------

  const backend: Backend = {
    mode: "live",
    capabilities,
    engine: {
      current: () => engineState,
      error: () => engineFailure?.message ?? null,
      retry: retryEngine,
      subscribe(listener) {
        engineListeners.add(listener);
        return () => engineListeners.delete(listener);
      },
    },

    async status() {
      return (await fetchStatus()).app;
    },

    keys: {
      linkUser: async (key) => readStatus(await req("/bonzaiwork/keys/user", { method: "PUT", body: { key }, ...host }), !connection.hostToken).app,
      unlinkUser: async () => readStatus(await req("/bonzaiwork/keys/user", { method: "DELETE", ...host }), !connection.hostToken).app,
      linkProject: async (projectId, key) => {
        lastStatus = readStatus(await req(`/bonzaiwork/keys/workspace/${enc(projectId)}`, { method: "PUT", body: { key }, ...host }), !connection.hostToken);
        return lastStatus.app;
      },
      unlinkProject: async (projectId) => {
        lastStatus = readStatus(await req(`/bonzaiwork/keys/workspace/${enc(projectId)}`, { method: "DELETE", ...host }), !connection.hostToken);
        return lastStatus.app;
      },
      refreshModels: async () => {
        lastStatus = readStatus(await req("/bonzaiwork/models/refresh", { method: "POST", timeoutMs: 60_000 }), !connection.hostToken);
        return lastStatus.app;
      },
    },

    projects: {
      async list() {
        const [entries, status, metas] = await Promise.all([listWorkspaces(), fetchStatus(), meta.all()]);
        const models = await Promise.all(entries.map((entry) => defaultModel(entry.id)));
        const projects = entries.map((entry, index) => toProject(entry, metas.get(entry.id) ?? EMPTY_META, status.workspaceKeys.get(entry.id), models[index] ?? null));
        return moveToAutoOnce(projects, status.app);
      },
      async create(input) {
        // The server makes the werkmap in Mijn agent (with its hub and AGENTS.md); only then does the workspace exist.
        if (!capabilities.brains) throw unsupported("Making a project");
        const payload = await req("/bonzaiwork/brains/project-folder", {
          method: "POST",
          body: { name: input.name.trim(), description: input.description, instructions: input.instructions },
          ...host,
        });
        const folderPath = str(payload, "folderPath");
        if (!folderPath) throw serverError("invalid_response", null, "No folder path for the new project.");
        return createWorkspaceAt(folderPath, input);
      },
      async createPersonal(input) {
        const folder = projectFolderName(input.name);
        if (!folder.ok) throw serverError("invalid_name", 400);
        return createWorkspaceAt(`${await defaultFolder()}/${folder.folderName}`, { ...input, description: null });
      },
      async update(projectId, patch) {
        if (patch.archived) await keepPersonal(projectId);
        // `visibility` is dropped: every live project is private until the server can share (caps.sharing).
        const { name, archived, visibility: _visibility, client, ...rest } = patch;
        if (name) await req(`/workspaces/${enc(projectId)}/display-name`, { method: "PATCH", body: { displayName: name }, ...host });
        const metaPatch: Partial<ProjectMeta> = { ...rest };
        if (client !== undefined) metaPatch.client = normalizeClient(client);
        if (archived !== undefined) metaPatch.archivedAt = archived ? Date.now() : null;
        if (Object.keys(metaPatch).length) await meta.patch(projectId, metaPatch);
        if (name) await listWorkspaces();
        return projectById(projectId);
      },
      async setDefaultModel(projectId, model) {
        await storeDefaultModel(projectId, model);
        return projectById(projectId);
      },
      async remove(projectId) {
        await keepPersonal(projectId);
        // The shared layer goes first (its clone is deleted), also one that is still being fetched (the
        // server cancels that job); a project without one gets an ok. The werkmap stays on disk.
        if (capabilities.teamKnowledge) await brains.unregister(projectId);
        await req(`/workspaces/${enc(projectId)}`, { method: "DELETE", ...host });
        await meta.remove(projectId);
        workspaces.delete(projectId);
      },
      async summary(projectId): Promise<ProjectSummary> {
        if (metaOnServer) {
          const payload = await req(`/bonzaiwork/projects/${enc(projectId)}/summary`).catch(() => null);
          if (payload) {
            const tokens = rec(field(payload, "tokens"));
            return {
              chatCount: num(payload, "chatCount") ?? 0,
              lastActivityAt: num(payload, "lastActivityAt") ?? null,
              runningCount: num(payload, "runningCount") ?? 0,
              waitingCount: num(payload, "waitingCount") ?? 0,
              failedCount: num(payload, "failedCount") ?? 0,
              tokens: tokens ? { input: num(tokens, "input") ?? 0, output: num(tokens, "output") ?? 0 } : null,
              nextRoutineAt: num(payload, "nextRoutineAt") ?? null,
            };
          }
        }
        const engineTarget = await target(projectId);
        const [page, states, projectMeta, routines] = await Promise.all([engine.listSessions(engineTarget, null, 100), runStates(engineTarget), meta.get(projectId), routinesList(projectId).catch(() => [])]);
        const top = page.sessions.filter((session) => !session.parentId && !projectMeta.archivedChatIds.includes(session.id));
        const nextRuns = routines.filter((routine) => routine.state === "active" && routine.nextRunAt).map((routine) => routine.nextRunAt ?? Infinity);
        return {
          chatCount: top.length,
          lastActivityAt: page.sessions.length ? Math.max(...page.sessions.map((session) => session.updatedAt)) : null,
          runningCount: [...states.values()].filter((state) => state === "running").length,
          waitingCount: [...states.values()].filter((state) => state === "waiting").length,
          failedCount: top.filter((session) => !states.has(session.id) && failed.has(session.id)).length,
          tokens: null,
          nextRoutineAt: nextRuns.length ? Math.min(...nextRuns) : null,
        };
      },
      async usage(projectId): Promise<Usage | null> {
        if (!metaOnServer) return null;
        const payload = await req(`/bonzaiwork/projects/${enc(projectId)}/usage?period=month`).catch(() => null);
        if (!payload) return null;
        return {
          period: "month",
          spend: num(payload, "spend") ?? 0,
          currency: str(payload, "currency") ?? "EUR",
          maxBudget: num(payload, "maxBudget") ?? null,
          budgetResetAt: num(payload, "budgetResetAt") ?? null,
          byModel: list(payload, "byModel").flatMap((entry) => (str(entry, "model") ? [{ model: str(entry, "model") ?? "", spend: num(entry, "spend") ?? 0, tokens: num(entry, "tokens") ?? 0 }] : [])),
        };
      },
      async exportUrl(projectId) {
        const payload = await req(`/workspace/${enc(projectId)}/export`, { timeoutMs: 60_000 });
        return URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      },
    },

    chats: {
      async list(projectId, cursor) {
        const engineTarget = await target(projectId);
        const [page, states, projectMeta, groups] = await Promise.all([
          engine.listSessions(engineTarget, cursor),
          cursor ? Promise.resolve(new Map<string, ChatStatus>()) : runStates(engineTarget),
          meta.get(projectId),
          cursor ? Promise.resolve(null) : backend.groups.list(projectId).catch(() => null),
        ]);
        if (groups) assignmentsByProject.set(projectId, groups.assignments);
        for (const session of page.sessions) projectOfChat.set(session.id, projectId);
        return { items: page.sessions.map((session) => toChat(projectId, session, projectMeta, states.get(session.id) ?? knownStatus(session.id))), nextCursor: page.next };
      },
      async create(projectId, input) {
        const engineTarget = await target(projectId);
        const session = await engine.createSession(engineTarget, input.model, input.title);
        return toChat(projectId, session, await meta.get(projectId), "idle");
      },
      async rename(projectId, chatId, title) {
        const engineTarget = await target(projectId);
        const session = (await engine.renameSession(engineTarget, chatId, title)) ?? (await engine.getSession(engineTarget, chatId));
        return toChat(projectId, session, await meta.get(projectId), knownStatus(chatId));
      },
      async remove(projectId, chatId) {
        await engine.deleteSession(await target(projectId), chatId);
        failed.remove(chatId);
        liveStatus.delete(chatId);
        const projectMeta = await meta.get(projectId);
        const { [chatId]: _note, ...chatNotes } = projectMeta.chatNotes;
        await meta.patch(projectId, { pinnedChatIds: projectMeta.pinnedChatIds.filter((id) => id !== chatId), archivedChatIds: projectMeta.archivedChatIds.filter((id) => id !== chatId), chatNotes });
      },
      async setPinned(projectId, chatId, pinned) {
        const projectMeta = await meta.get(projectId);
        await meta.patch(projectId, { pinnedChatIds: pinned ? [...new Set([...projectMeta.pinnedChatIds, chatId])] : projectMeta.pinnedChatIds.filter((id) => id !== chatId) });
      },
      async pinned(projectId, except) {
        const projectMeta = await meta.get(projectId);
        const skip = new Set(except);
        const wanted = projectMeta.pinnedChatIds.filter((id) => !skip.has(id));
        if (!wanted.length) return [];
        const engineTarget = await target(projectId);
        const gone = new Set<string>();
        const sessions = await Promise.all(
          wanted.map((id) =>
            engine.getSession(engineTarget, id).catch((failure: unknown) => {
              if (failure instanceof BackendError && failure.status === 404) gone.add(id);
              // Any other failure leaves this one chat out until the next poll; the list still answers.
              return null;
            }),
          ),
        );
        if (gone.size) {
          const latest = await meta.get(projectId);
          await meta.patch(projectId, { pinnedChatIds: latest.pinnedChatIds.filter((id) => !gone.has(id)) }).catch(() => undefined);
        }
        return sessions.flatMap((session) => {
          if (!session) return [];
          projectOfChat.set(session.id, projectId);
          return [toChat(projectId, session, projectMeta, knownStatus(session.id))];
        });
      },
      async setArchived(projectId, chatId, archived) {
        // The v2 engine cannot archive (V2_SESSION_ARCHIVE_UNAVAILABLE): BonzaiWork keeps the list.
        const projectMeta = await meta.get(projectId);
        await meta.patch(projectId, { archivedChatIds: archived ? [...new Set([...projectMeta.archivedChatIds, chatId])] : projectMeta.archivedChatIds.filter((id) => id !== chatId) });
      },
      async setNote(projectId, chatId, note) {
        const projectMeta = await meta.get(projectId);
        const { [chatId]: _old, ...rest } = projectMeta.chatNotes;
        await meta.patch(projectId, { chatNotes: note ? { ...rest, [chatId]: note } : rest });
      },
      messages: async (projectId, chatId) => engine.messages(await target(projectId), chatId),
      async send(projectId, chatId, input) {
        if (!capabilities.teamKnowledge && isShareInput(input)) throw knowledgeUnavailable();
        const engineTarget = await target(projectId);
        const attachments: PromptAttachment[] = [];
        // A chat that runs in the root of My agent reads its files from there: the path in the note starts at that folder.
        const runsIn = input.attachments.length ? (await engine.getSession(engineTarget, chatId).catch(() => null))?.runsIn ?? null : null;
        for (const attachment of input.attachments) {
          const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
          const inboxPath = await uploadToInbox(projectId, attachment.file, `chat-attachments/${chatId}/${unique}-${attachment.name}`);
          const inProject = `${INBOX_FOLDER}/${inboxPath}`;
          attachments.push({ filename: attachment.name, workspacePath: attachmentToolPath(inboxPath, engineTarget.directory, runsIn), url: `file://${engineTarget.directory.replace(/\\/g, "/")}/${inProject}`, bytes: attachment.size });
        }
        // Prepare local context even with both remote capabilities off. Unlike a sync failure,
        // stale managed team context must stop the turn before the engine receives the prompt.
        if (capabilities.brains) await brains.prepare(projectId, chatId).catch((failure: unknown) => {
          if (failure instanceof BackendError && failure.code === "team_context_blocked") throw failure;
        });
        await engine.setModel(engineTarget, chatId, input.model);
        if (input.agent) await engine.setAgent(engineTarget, chatId, input.agent);
        const text = encodePrompt(input.text, attachments);
        if (input.command) await engine.command(engineTarget, chatId, input.command, text);
        else await engine.prompt(engineTarget, chatId, text, input.skills);
        liveStatus.set(chatId, "running");
        projectOfChat.set(chatId, projectId);
        failed.remove(chatId);
      },
      async abort(projectId, chatId) {
        await engine.interrupt(await target(projectId), chatId);
        // Stopped is idle, not failed (C5); a parked stream would otherwise leave it "running".
        liveStatus.set(chatId, "idle");
      },
      async fork(projectId, chatId, beforeMessageId) {
        const session = await engine.fork(await target(projectId), chatId, beforeMessageId);
        return toChat(projectId, session, await meta.get(projectId), "idle");
      },
      revert: async (projectId, chatId, messageId) => void (await engine.revert(await target(projectId), chatId, messageId)),
      unrevert: async (projectId, chatId) => void (await engine.unrevert(await target(projectId), chatId)),
      async search(projectId, query) {
        if (!metaOnServer) return [];
        const payload = await req(`/bonzaiwork/projects/${enc(projectId)}/chats/search?q=${enc(query)}`).catch(() => null);
        return items(payload).flatMap((entry) => {
          const chatId = str(entry, "chatId");
          return chatId ? [{ chatId, title: str(entry, "title") ?? "", snippet: str(entry, "snippet") ?? null }] : [];
        });
      },
      async recent(limit) {
        if (limit <= 0) return [];
        const pages = await Promise.all(
          (await liveProjects()).map(async ({ entry, projectMeta }) => {
            // The newest page per project and the engine's run states: Bezig and "Terwijl je weg
            // was" must not trust a stream that may be parked (window hidden, runtime released).
            const engineTarget: EngineTarget = { connection, workspaceId: entry.id, directory: entry.path };
            const [page, states] = await Promise.all([
              engine.listSessions(engineTarget, null, limit).catch(() => ({ sessions: [], next: null })),
              runStates(engineTarget).catch(() => null),
            ]);
            for (const session of page.sessions) projectOfChat.set(session.id, entry.id);
            return page.sessions
              .filter((session) => !session.parentId && !projectMeta.archivedChatIds.includes(session.id))
              .map((session) => toChat(entry.id, session, projectMeta, states?.get(session.id) ?? knownStatus(session.id)));
          }),
        );
        return pages.flat().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
      },
    },

    attention: {
      list: attentionList,
    },

    groups: {
      async list(projectId) {
        const payload = await req(`/workspace/${enc(projectId)}/session-groups`);
        const state = field(payload, "state");
        const groups = list(state, "groups").flatMap((group) => (str(group, "id") && str(group, "label") !== undefined ? [{ id: str(group, "id") ?? "", label: str(group, "label") ?? "" }] : []));
        const assignments = Object.fromEntries(Object.entries(rec(field(state, "assignments")) ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
        assignmentsByProject.set(projectId, assignments);
        return { groups, assignments };
      },
      async create(projectId, label) {
        const payload = await req(`/workspace/${enc(projectId)}/session-groups`, { method: "POST", body: { label } });
        const group = list(field(payload, "state"), "groups").at(-1);
        return { id: str(group, "id") ?? "", label: str(group, "label") ?? label };
      },
      rename: async (projectId, groupId, label) => void (await req(`/workspace/${enc(projectId)}/session-groups/${enc(groupId)}`, { method: "PATCH", body: { label } })),
      remove: async (projectId, groupId) => void (await req(`/workspace/${enc(projectId)}/session-groups/${enc(groupId)}`, { method: "DELETE" })),
      reorder: async (projectId, groupIds) => void (await req(`/workspace/${enc(projectId)}/session-groups/reorder`, { method: "PATCH", body: { groupIds } })),
      async assign(projectId, chatId, groupId) {
        await req(`/workspace/${enc(projectId)}/session-groups/assignments/${enc(chatId)}`, { method: "PATCH", body: { groupId } });
        const assignments = { ...(assignmentsByProject.get(projectId) ?? {}) };
        if (groupId) assignments[chatId] = groupId;
        else delete assignments[chatId];
        assignmentsByProject.set(projectId, assignments);
      },
    },

    interactions: {
      async permissions(projectId, chatId) {
        const requests = await engine.permissions(await target(projectId), chatId);
        return capabilities.teamKnowledge ? requests : requests.filter((request) => !isTeamPermission(request));
      },
      async replyPermission(projectId, chatId, requestId, reply) {
        const engineTarget = await target(projectId);
        if (!capabilities.teamKnowledge && reply !== "reject") {
          const request = (await engine.permissions(engineTarget, chatId)).find((item) => item.id === requestId);
          if (!request || isTeamPermission(request)) throw knowledgeUnavailable();
        }
        await engine.replyPermission(engineTarget, chatId, requestId, reply);
      },
      async questions(projectId, chatId) {
        const requests = await engine.questions(await target(projectId), chatId);
        return capabilities.teamKnowledge ? requests : requests.filter((request) => !isShareQuestion(request));
      },
      async replyQuestion(projectId, chatId, requestId, answers) {
        const engineTarget = await target(projectId);
        if (!capabilities.teamKnowledge) {
          const request = (await engine.questions(engineTarget, chatId)).find((item) => item.id === requestId);
          if (!request) throw serverError("question_answered", 404);
          if (isShareQuestion(request)) throw knowledgeUnavailable();
        }
        await engine.replyQuestion(engineTarget, chatId, requestId, answers);
      },
      rejectQuestion: async (projectId, chatId, requestId) => engine.replyQuestion(await target(projectId), chatId, requestId, null),
    },

    subscribe(projectId, listener) {
      let stop: (() => void) | null = null;
      let cancelled = false;
      const emit = (event: ProjectEvent) => {
        if (!capabilities.teamKnowledge && (
          (event.type === "permission.asked" && isTeamPermission(event.request)) ||
          (event.type === "question.asked" && isShareQuestion(event.request))
        )) return;
        if (event.type === "chat.status") {
          liveStatus.set(event.chatId, event.status);
          projectOfChat.set(event.chatId, projectId);
          if (event.status === "failed") failed.set(event.chatId, projectId, null);
          else if (event.status !== "idle") failed.remove(event.chatId);
        }
        if (event.type === "chat.deleted") failed.remove(event.chatId);
        try {
          listener(event);
        } catch {
          // One broken listener must not end the stream.
        }
      };
      void target(projectId).then(
        (engineTarget) => {
          if (cancelled) return;
          const translate = createTranslator(engineTarget.directory);
          stop = followEvents(
            engineTarget,
            (raw) => {
              const { events, refresh } = translate(raw);
              for (const event of events) emit(event);
              for (const chatId of refresh) {
                void Promise.all([engine.getSession(engineTarget, chatId), meta.get(projectId)]).then(
                  ([session, projectMeta]) => emit({ type: "chat.upserted", chat: toChat(projectId, session, projectMeta, knownStatus(chatId)) }),
                  () => {},
                );
              }
            },
            (state) => emit({ type: "connection", state }),
          );
        },
        () => emit({ type: "connection", state: "reconnecting" }),
      );
      return () => {
        cancelled = true;
        stop?.();
      };
    },

    composer: {
      async agents(projectId) {
        const agents = await engine.agents(await target(projectId)).catch(() => []);
        return agents.map((agent) => ({ id: agent.id, name: AGENT_NAMES[agent.id]?.name ?? agent.id.charAt(0).toUpperCase() + agent.id.slice(1), description: AGENT_NAMES[agent.id]?.description ?? agent.description }));
      },
      async entries(projectId) {
        const catalog = await engine.commands(await target(projectId));
        const names = new Set(catalog.commands.map((command) => command.name));
        return [
          ...catalog.commands.filter(({ name }) => methodAvailable(name)).map((command) => ({ ...command, kind: "command" as const })),
          ...catalog.skills.filter(({ name }) => methodAvailable(name) && !names.has(name)).map((skill) => ({ ...skill, kind: "skill" as const })),
        ];
      },
      upload: async (projectId, file) => ({ path: `.opencode/openwork/inbox/${await uploadToInbox(projectId, file, file.name)}` }),
    },

    config: {
      async instructions(projectId) {
        try {
          return str(await req(`/workspace/${enc(projectId)}/files/content?path=AGENTS.md`), "content") ?? null;
        } catch (failure) {
          if (failure instanceof BackendError && failure.status === 404) return null;
          throw failure;
        }
      },
      setInstructions: async (projectId, content) => void (await req(`/workspace/${enc(projectId)}/files/content`, { method: "POST", body: { path: "AGENTS.md", content, force: true } })),
      async skills(projectId, scope) {
        const payload = await req(`/workspace/${enc(projectId)}/skills?includeGlobal=true`);
        return items(payload).flatMap((entry) => {
          const name = str(entry, "name");
          const entryScope = str(entry, "scope") === "global" ? "global" : "project";
          const path = str(entry, "path");
          if (!capabilities.teamKnowledge && path && isTeamPath(path)) return [];
          return name && methodAvailable(name) && entryScope === scope ? [{ name, description: str(entry, "description") ?? "", scope: entryScope, error: str(entry, "error") ?? null }] : [];
        });
      },
      async skill(projectId, name) {
        if (!methodAvailable(name)) throw knowledgeUnavailable();
        const payload = await req(`/workspace/${enc(projectId)}/skills/${enc(name)}?includeGlobal=true`);
        const item = field(payload, "item");
        const path = str(item, "path");
        if (!capabilities.teamKnowledge && path && isTeamPath(path)) throw knowledgeUnavailable();
        return { skill: { name: str(item, "name") ?? name, description: str(item, "description") ?? "", scope: str(item, "scope") === "global" ? "global" : "project", error: str(item, "error") ?? null }, content: str(payload, "content") ?? "" };
      },
      async saveSkill(scopeId, input) {
        if (!methodAvailable(input.name)) throw knowledgeUnavailable();
        // Skills for every project live in Mijn agent (brein-harnas-plan §1.4).
        if (scopeId === "global") {
          await brains.savePersonalSkill(await personalAgentId("Editing skills for every project"), input);
          return;
        }
        await req(`/workspace/${enc(scopeId)}/skills`, { method: "POST", body: { name: input.name, content: input.content, description: input.description } });
      },
      async removeSkill(scopeId, name) {
        if (scopeId === "global") {
          await brains.removePersonalSkill(await personalAgentId("Deleting skills for every project"), name);
          return;
        }
        await req(`/workspace/${enc(scopeId)}/skills/${enc(name)}`, { method: "DELETE" });
      },
      async commands(projectId, scope) {
        const payload = await req(`/workspace/${enc(projectId)}/commands?scope=${scope}`);
        return items(payload).flatMap((entry) => {
          const name = str(entry, "name");
          return name && methodAvailable(name) ? [{ name, description: str(entry, "description") ?? null, template: str(entry, "template") ?? "", scope }] : [];
        });
      },
      async saveCommand(scopeId, input) {
        if (!methodAvailable(input.name)) throw knowledgeUnavailable();
        if (scopeId === "global" || input.scope === "global") throw unsupported("Editing commands for every project");
        await req(`/workspace/${enc(scopeId)}/commands`, { method: "POST", body: { name: input.name, description: input.description ?? undefined, template: input.template } });
      },
      async removeCommand(scopeId, name) {
        if (scopeId === "global") throw unsupported("Deleting commands for every project");
        await req(`/workspace/${enc(scopeId)}/commands/${enc(name)}`, { method: "DELETE" });
      },
      async connections(projectId) {
        const [payload, statuses] = await Promise.all([req(`/workspace/${enc(projectId)}/mcp`), engine.mcpStatus(await target(projectId)).catch(() => new Map<string, { status: string; error: string | null }>())]);
        return items(payload).flatMap((entry): ConnectionEntry[] => {
          const name = str(entry, "name");
          if (!name || name === "openwork-cloud") return [];
          const config = field(entry, "config");
          const remote = str(config, "type") === "remote" || Boolean(str(config, "url"));
          const enabled = bool(config, "enabled") !== false;
          const live = statuses.get(name);
          const status = connectionStatus(enabled, live);
          return [{
            name,
            kind: remote ? "remote" : "local",
            target: remote ? str(config, "url") ?? "" : commandText(strings(field(config, "command"))),
            enabled,
            status,
            error: status === "failed" ? live?.error ?? null : null,
            scope: str(entry, "source") === "config.global" ? "global" : "project",
          }];
        });
      },
      async addConnection(projectId, input) {
        const config = input.kind === "remote" ? { type: "remote", url: input.url, enabled: true } : { type: "local", command: commandParts(input.command), enabled: true };
        await connectionChange(req(`/workspace/${enc(projectId)}/mcp`, { method: "POST", body: { name: input.name, config } }));
      },
      async updateConnection(projectId, name, input) {
        // The server replaces the whole entry, so start from what is saved: headers, environment,
        // sign-in settings and on/off survive. Fields of the other kind go when the kind changes.
        const entry = items(await req(`/workspace/${enc(projectId)}/mcp`)).find((item) => str(item, "name") === name);
        if (!entry) throw serverError("not_found", 404, name);
        const current = rec(field(entry, "config")) ?? {};
        const wasRemote = str(current, "type") === "remote" || Boolean(str(current, "url"));
        const sameKind = wasRemote === (input.kind === "remote");
        const kept = Object.fromEntries(Object.entries(current).filter(([key]) => sameKind || !KIND_FIELDS.has(key)));
        const config = input.kind === "remote" ? { ...kept, type: "remote", url: input.url } : { ...kept, type: "local", command: commandParts(input.command) };
        await connectionChange(req(`/workspace/${enc(projectId)}/mcp`, { method: "POST", body: { name, config } }));
      },
      setConnectionEnabled: (projectId, name, enabled) => connectionChange(req(`/workspace/${enc(projectId)}/mcp/${enc(name)}/enabled`, { method: "POST", body: { enabled } })),
      removeConnection: (projectId, name) => connectionChange(req(`/workspace/${enc(projectId)}/mcp/${enc(name)}`, { method: "DELETE" })),
      async signInConnection(projectId, name, { signal, onBrowserOpened }) {
        await engine.signInMcp(await target(projectId), name, signal, async (url) => {
          await openExternal(url);
          if (!signal.aborted) onBrowserOpened();
        });
      },
      async runMode(projectId) {
        const payload = await req(`/workspace/${enc(projectId)}/permissions/mode`);
        const mode = str(payload, "mode");
        // The server's reason is English and technical; the screen says it in its own words.
        return { mode: mode === "default" || mode === "approve" || mode === "run-everything" ? mode : null, supported: field(payload, "supported") !== false, reason: null };
      },
      async setRunMode(projectId, mode: RunMode) {
        const payload = await req(`/workspace/${enc(projectId)}/permissions/mode`, { method: "PUT", body: { mode } });
        const next = str(payload, "mode");
        return { mode: next === "default" || next === "approve" || next === "run-everything" ? next : mode, supported: field(payload, "supported") !== false, reason: null };
      },
      folders: async (projectId) => strings(field(await req(`/workspace/${enc(projectId)}/authorized-folders`), "folders")),
      async setFolders(projectId, folders) {
        return strings(field(await req(`/workspace/${enc(projectId)}/authorized-folders`, { method: "PUT", body: { folders } }), "folders"));
      },
      async files(projectId) {
        const session = await req(`/workspace/${enc(projectId)}/files/sessions`, { method: "POST", body: { write: false, ttlSeconds: 60 } });
        const sessionId = str(field(session, "session"), "id");
        if (!sessionId) return [];
        try {
          // The server sends at most 1000 at once and says when there are more: ask on from the last one (A17, G40).
          const entries: unknown[] = [];
          let after: string | null = null;
          for (let page = 0; page < FILE_PAGES; page += 1) {
            const query = new URLSearchParams({ includeDirs: "false", excludeHeavyDirectories: "true", limit: String(FILE_PAGE) });
            if (after) query.set("after", after);
            const snapshot = await req(`/files/sessions/${enc(sessionId)}/catalog/snapshot?${query.toString()}`);
            entries.push(...items(snapshot));
            after = field(snapshot, "truncated") === true ? (str(snapshot, "nextAfter") ?? null) : null;
            if (!after) break;
          }
          // A platform that follows the link would list the shared layer here too; it is added below, once.
          const own = entries.flatMap((entry): ProjectFile[] => {
            const path = str(entry, "path");
            if (!path || str(entry, "kind") === "dir" || path.split("/").some((segment) => segment.startsWith(".")) || path.startsWith(`${SHARED_FOLDER}/`) || (!capabilities.teamKnowledge && isTeamPath(path))) return [];
            return [{ path, bytes: num(entry, "size") ?? 0, updatedAt: num(entry, "mtimeMs") ?? 0, layer: "own" }];
          });
          return [...own, ...(await sharedFilesOf(projectId))];
        } finally {
          void req(`/files/sessions/${enc(sessionId)}`, { method: "DELETE" }).catch(() => null);
        }
      },
      async readFile(projectId, path, chatId) {
        if (!capabilities.teamKnowledge && isTeamPath(path)) throw knowledgeUnavailable();
        const query = new URLSearchParams({ path });
        if (chatId) query.set("session", chatId);
        try {
          const payload = await req(`/workspace/${enc(projectId)}/files/content?${query.toString()}`);
          return { path, content: str(payload, "content") ?? null, bytes: num(payload, "bytes") ?? 0, updatedAt: num(payload, "updatedAt") ?? null };
        } catch (failure) {
          if (failure instanceof BackendError && (failure.status === 400 || failure.status === 413)) return { path, content: null, bytes: 0, updatedAt: null };
          throw failure;
        }
      },
      async audit(projectId): Promise<AuditEntry[]> {
        return items(await req(`/workspace/${enc(projectId)}/audit?limit=50`)).flatMap((entry) => {
          const id = str(entry, "id");
          if (!id) return [];
          const actor = str(field(entry, "actor"), "type");
          return [{ id, action: str(entry, "action") ?? "", summary: str(entry, "summary") ?? "", actor: actor === "host" || actor === "owner" ? "Jij" : actor === "agent" ? "Agent" : "App", at: num(entry, "timestamp") ?? 0 }];
        });
      },
    },

    // Connections managed once in My agent (docs/bonzaiwork/specs/personal-connections). The server decides
    // what a project's folder gets; here only its routes are called, and its release switch is the capability.
    personalConnections: {
      async list(projectId) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        const [payload, statuses] = await Promise.all([req("/bonzaiwork/connections"), engine.mcpStatus(await target(projectId)).catch(() => new Map<string, { status: string; error: string | null }>())]);
        const off = new Set(strings(field(field(payload, "off"), projectId)));
        return list(payload, "items").flatMap((entry): ConnectionEntry[] => {
          const name = str(entry, "name");
          if (!name) return [];
          const remote = str(entry, "kind") === "remote";
          const enabled = !off.has(name);
          const live = statuses.get(personalConnectionEngineName(name));
          const status = connectionStatus(enabled, live);
          return [{
            name,
            kind: remote ? "remote" : "local",
            target: remote ? str(entry, "url") ?? "" : commandText(strings(field(entry, "command"))),
            enabled,
            status,
            error: status === "failed" ? live?.error ?? null : null,
            scope: "personal",
          }];
        });
      },
      async add(input) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        const body = input.kind === "remote" ? { name: input.name, kind: input.kind, url: input.url } : { name: input.name, kind: input.kind, command: commandParts(input.command) };
        await req("/bonzaiwork/connections", { method: "POST", body, ...host });
      },
      async update(name, input) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        const body = input.kind === "remote" ? { kind: input.kind, url: input.url } : { kind: input.kind, command: commandParts(input.command) };
        await req(`/bonzaiwork/connections/${enc(name)}`, { method: "PUT", body, ...host });
      },
      async remove(name) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        await req(`/bonzaiwork/connections/${enc(name)}`, { method: "DELETE", ...host });
      },
      async reconnect(name) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        await req(`/bonzaiwork/connections/${enc(name)}/reconnect`, { method: "POST", ...host });
      },
      async setEnabled(projectId, name, enabled) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        await req(`/bonzaiwork/connections/projects/${enc(projectId)}/${enc(name)}`, { method: "PUT", body: { enabled }, ...host });
      },
      async signIn(projectId, name, { signal, onBrowserOpened }) {
        if (!capabilities.personalConnections) throw unsupported("Personal connections");
        await engine.signInMcp(await target(projectId), personalConnectionEngineName(name), signal, async (url) => {
          await openExternal(url);
          if (!signal.aborted) onBrowserOpened();
        });
      },
    },

    routines: {
      list: (projectId) => routinesList(projectId),
      async create(input) {
        if (!routinesOnServer) throw unsupported("Routines");
        const routine = readRoutine(await req("/bonzaiwork/routines", { method: "POST", body: { workspaceId: input.projectId, name: input.name, prompt: input.prompt, model: input.model, schedule: input.schedule, brains: capabilities.teamKnowledge ? input.brains : [] }, ...host }));
        if (!routine) throw serverError("done_unread", null, "The saved routine did not come back.");
        return routine;
      },
      async update(routineId, patch) {
        if (!routinesOnServer) throw unsupported("Routines");
        const { projectId, brains: reads, ...rest } = patch;
        const routine = readRoutine(await req(`/bonzaiwork/routines/${enc(routineId)}`, { method: "PATCH", body: { ...rest, ...(projectId ? { workspaceId: projectId } : {}), ...(capabilities.teamKnowledge && reads !== undefined ? { brains: reads } : {}) }, ...host }));
        if (!routine) throw serverError("done_unread", null, "The saved routine did not come back.");
        return routine;
      },
      async remove(routineId) {
        if (!routinesOnServer) throw unsupported("Routines");
        await req(`/bonzaiwork/routines/${enc(routineId)}`, { method: "DELETE", ...host });
      },
      async run(routineId) {
        if (!routinesOnServer) throw unsupported("Routines");
        const run = readRun(data(await req(`/bonzaiwork/routines/${enc(routineId)}/run`, { method: "POST", ...host })));
        if (!run) throw serverError("done_unread", null, "The run of the routine did not come back.");
        return run;
      },
      async runs(routineId) {
        if (!routinesOnServer) return [];
        return items(await req(`/bonzaiwork/routines/${enc(routineId)}/runs`)).flatMap((entry) => readRun(entry) ?? []);
      },
    },

    brains,

    settings: {
      async env() {
        return items(await req("/env?includeValues=false", host)).flatMap((entry) => {
          const key = str(entry, "key");
          return key ? [{ key, hasValue: field(entry, "hasValue") !== false }] : [];
        });
      },
      setEnv: async (key, value) => void (await req("/env", { method: "PUT", body: { key, value }, ...host })),
      removeEnv: async (key) => void (await req(`/env/${enc(key)}`, { method: "DELETE", ...host })),
      async versions() {
        const [health, first] = await Promise.all([req("/health", { timeoutMs: 5_000 }).catch(() => null), listWorkspaces().then((entries) => entries[0] ?? null).catch(() => null)]);
        const engineVersion = first ? await engine.info({ connection, workspaceId: first.id, directory: first.path }).catch(() => null) : null;
        return { app: __APP_VERSION__, server: str(health, "version") ?? null, engine: engineVersion };
      },
    },

    desktop: {
      pickFolder: () => pickDirectory("Folder for this project"),
      revealPath: (path) => revealItem(path),
      openFolder: (path) => openFolder(path),
      openUrl: (url) => openExternal(url),
    },

    today: limitToday(createTodayClient(req, { available: todayOnServer }), capabilities.teamKnowledge),

    ...createLiveExtras(meta),

    feedback: {
      async collect(notes) {
        try {
          const report = await req("/bonzaiwork/feedback/collect", { method: "POST", body: { notes }, ...host });
          const id = str(report, "id");
          return id ? { id, system: str(report, "system") ?? null, logs: str(report, "logs") ?? "", screenshot: str(report, "screenshot") ?? null } : null;
        } catch (failure) {
          // A server without the feedback routes, or no host token (a browser or read-only device):
          // GitHub still opens, without files.
          if (failure instanceof BackendError && (failure.status === 403 || failure.status === 404 || failure.status === 405)) return null;
          throw failure;
        }
      },
      async save(reportId, input) {
        const saved = await req(`/bonzaiwork/feedback/${enc(reportId)}/save`, { method: "POST", body: { screenshot: input.screenshot }, ...host });
        const folder = str(saved, "folder");
        if (!folder) throw serverError("invalid_response", null, "No folder for the uploaded files.");
        return folder;
      },
    },
  };

  // Make sure the engine is on before the first chat needs it; failures surface on that request.
  void engineReady().catch(() => undefined);
  return backend;
}
