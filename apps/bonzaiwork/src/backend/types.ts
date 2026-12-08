/**
 * The BonzaiWork domain and the one interface every screen talks to.
 *
 * Mirrors docs/bonzaiwork/frontend-contract.md (openwork): a project is an
 * OpenWork workspace, a chat is an engine session, a routine is our own
 * scheduled prompt. Two implementations exist: `live/` speaks to the local
 * OpenWork server (+ OpenCode v2 engine + /bonzaiwork routes), `demo/` runs in
 * the browser for previews and design review. Screens never know which one.
 */

import type { ChatStart as TodayChatStart, DayItem, Focus, TodaySettings, Todo, TodayView } from "@bonzaiwork/today/model";

// ---------------------------------------------------------------------------
// App, keys and models
// ---------------------------------------------------------------------------

export type KeyMode = "user" | "workspace";

export type KeyState = { hasKey: boolean; keyHint: string | null };

export type Model = { id: string; name: string };

export type AppStatus = {
  litellmBaseUrl: string;
  keyMode: KeyMode;
  /** False on Linux without a keychain: keys live in memory until the app stops. */
  keyStorePersistent: boolean;
  user: KeyState;
  models: Model[];
  defaultModel: string | null;
  /** Model ids new projects start with, baked into the build; may include models this key lacks. */
  preferredModels: string[];
  /** Host actions (create/rename/remove projects, keys) are unavailable. */
  readOnly: boolean;
};

/**
 * What this backend can do today. Live mode discovers the §7 routes; screens
 * keep a control visible with its reason when a capability is off (P4).
 */
export type Capabilities = {
  routines: boolean;
  /** Real spend from LiteLLM; without it the UI shows tokens only. */
  usage: boolean;
  /** Search in message text; without it search covers titles only. */
  contentSearch: boolean;
  /** Where project metadata (description, color, pins, archive) lives. */
  projectMeta: "server" | "device";
  /** A native folder picker exists (desktop). */
  folderPicker: boolean;
  /** Can reveal a path, or open a folder, in Finder/Explorer. */
  revealPath: boolean;
  /** OS notifications when a routine finishes. */
  notifications: boolean;
  /** Skills and commands for every project can be edited (not only read). */
  globalConfig: boolean;
  /** Brains: projects that are shared git repositories, and the personal brain (§7.5). */
  brains: boolean;
  /** The personal agent on Vandaag: to-dos, deadlines, mail (docs/bonzaiwork/persoonlijke-agent-plan.md). */
  today: boolean;
  /** Recorded meetings ("Gesprekken") with transcript and report. */
  recordings: boolean;
  /** Who else works in a project (Leden); without it the UI shows only the person. */
  members: boolean;
  /** A project can be shared with the team ("Delen met team"); without it every project is private. */
  sharing: boolean;
  /** Where project links live: on the server, on this device only, or nowhere. */
  links: "server" | "device" | false;
  /** The BonzaiWork-onderdelen (brein-harnas-plan): the app's skills, commands and the agent "Agent" in every project, own skills in Mijn agent. */
  harness: boolean;
};

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export const PROJECT_COLORS = ["jade", "sage", "blue", "violet", "amber", "orange", "tomato", "pink", "cyan"] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export const PROJECT_ICONS = [
  "folder",
  "briefcase",
  "file-text",
  "chart",
  "megaphone",
  "users",
  "scale",
  "lightbulb",
  "book",
  "calendar",
  "mail",
  "code",
] as const;
export type ProjectIcon = (typeof PROJECT_ICONS)[number];

/** Who sees a project, recording or session: only the person, or the project team. */
export type ProjectVisibility = "private" | "team";

export type Project = {
  id: string;
  name: string;
  /** Folder on disk. Technical: sidecar, settings and details only. */
  path: string;
  description: string | null;
  color: ProjectColor;
  icon: ProjectIcon;
  pinned: boolean;
  archivedAt: number | null;
  key: KeyState;
  defaultModel: string | null;
  /** null = every model of the key; [] = none chosen yet. */
  allowedModels: string[] | null;
  /** The client ("Klant") the project is for, free text; null without one. */
  client: string | null;
  /** Always "private" where the backend cannot share (`capabilities.sharing`). */
  visibility: ProjectVisibility;
};

export type ProjectSummary = {
  chatCount: number;
  lastActivityAt: number | null;
  runningCount: number;
  waitingCount: number;
  /** Chats whose last turn failed and nobody retried (ui-ux-overhaul §9). */
  failedCount: number;
  /** null when the backend cannot total them cheaply. */
  tokens: { input: number; output: number } | null;
  nextRoutineAt: number | null;
};

export type Usage = {
  period: "month";
  spend: number;
  currency: string;
  maxBudget: number | null;
  budgetResetAt: number | null;
  byModel: { model: string; spend: number; tokens: number }[];
};

export type NewProjectInput = {
  name: string;
  description: string | null;
  color: ProjectColor;
  icon: ProjectIcon;
  /** null = the default folder (~/BonzaiWork/<name>). */
  folderPath: string | null;
  instructions: string | null;
  defaultModel: string | null;
  allowedModels: string[] | null;
  /** Left out or null: no client. */
  client?: string | null;
  /** Left out: "private". "team" only where `capabilities.sharing`. */
  visibility?: ProjectVisibility;
};

export type ProjectPatch = Partial<Pick<Project, "name" | "description" | "color" | "icon" | "pinned" | "allowedModels" | "client" | "visibility">> & {
  archived?: boolean;
};

// ---------------------------------------------------------------------------
// Chats and messages
// ---------------------------------------------------------------------------

export type ChatStatus = "idle" | "running" | "waiting" | "failed";

export type Chat = {
  id: string;
  projectId: string;
  title: string;
  /** The engine has not named the chat yet. */
  untitled: boolean;
  createdAt: number;
  updatedAt: number;
  model: string | null;
  /** Set for sub-tasks the agent started from another chat. */
  parentId: string | null;
  groupId: string | null;
  pinned: boolean;
  archived: boolean;
  note: string | null;
  status: ChatStatus;
  /** Reverted up to (and hiding) this message, restorable. */
  revertMessageId: string | null;
  /** The routine whose run started this chat. */
  routineId: string | null;
  /**
   * The last assistant text as one plain line (~120 characters, markdown stripped), so a row
   * reads as a result ("Week 44: 4 offertes verstuurd, 1 akkoord"). Null when the backend cannot
   * say it cheaply: the live engine's session list carries no text, and reading every chat's
   * history for a list would cost a request per chat (ui-ux-overhaul §9).
   */
  preview: string | null;
};

export type ChatGroup = { id: string; label: string };

export type TokenUsage = { input: number; output: number; reasoning: number; cacheRead: number; cacheWrite: number };

export type ChatErrorKind =
  | "key_missing"
  | "key_rejected"
  | "budget_exceeded"
  | "rate_limited"
  | "litellm_unreachable"
  | "model_unavailable"
  | "unknown";

export type ChatError = { kind: ChatErrorKind; detail: string | null };

export type ToolStatus = "pending" | "running" | "completed" | "error";

export type TextPart = { type: "text"; id: string; text: string };
export type ReasoningPart = { type: "reasoning"; id: string; text: string; startedAt: number; endedAt: number | null };
export type ToolPart = {
  type: "tool";
  id: string;
  /** Engine tool name (read, edit, write, bash, webfetch, grep, glob, task, skill, mcp_*). Never shown raw (C3). */
  tool: string;
  status: ToolStatus;
  input: Record<string, unknown>;
  output: string | null;
  error: string | null;
  startedAt: number | null;
  endedAt: number | null;
  /** For a sub-task: the chat the agent started. */
  childChatId: string | null;
};
export type FilePart = { type: "file"; id: string; filename: string; mime: string; url: string | null };
export type MessagePart = TextPart | ReasoningPart | ToolPart | FilePart;

export type Message = {
  id: string;
  chatId: string;
  role: "user" | "assistant";
  createdAt: number;
  completedAt: number | null;
  parts: MessagePart[];
  model: string | null;
  tokens: TokenUsage | null;
  error: ChatError | null;
};

export type PermissionReply = "once" | "always" | "reject";

export type PermissionRequest = {
  id: string;
  chatId: string;
  /** Engine action: edit, bash, webfetch, external_directory, skill, mcp... */
  action: string;
  resources: string[];
  canAlways: boolean;
  message: string | null;
  /**
   * What "Altijd in dit project" would allow from now on, as the engine words it (a path
   * pattern, a command). Null when the engine gives no pattern: the card then offers no
   * "always" (ui-ux-overhaul §7; DESIGN.md P9: name the risk before asking for consent).
   */
  scope: string | null;
};

export type QuestionField = {
  key: string;
  title: string;
  description: string;
  multiple: boolean;
  custom: boolean;
  options: { value: string; label: string; description: string }[];
};

export type QuestionRequest = { id: string; chatId: string; fields: QuestionField[] };

export type Attachment = { name: string; mime: string; size: number; file: File };

// ---------------------------------------------------------------------------
// Attention: everything that waits on the person, across projects (ui-ux-overhaul §5, §9)
// ---------------------------------------------------------------------------

/**
 * One open decision or failure, as "Voor jou" on Vandaag shows it. `at` is when it started
 * waiting (the chat's last activity, the run's time, the proposal's time), for ordering only.
 */
export type AttentionItem =
  | { kind: "permission"; projectId: string; chatId: string; chatTitle: string; request: PermissionRequest; at: number }
  | { kind: "question"; projectId: string; chatId: string; chatTitle: string; request: QuestionRequest; at: number }
  | { kind: "chat_failed"; projectId: string; chatId: string; chatTitle: string; error: ChatError; at: number }
  | {
      kind: "routine";
      projectId: string;
      routineId: string;
      name: string;
      /** needs_attention: the routine cannot run (fix on the row); failed: its last run failed; missed: the app was closed when it was due. */
      reason: "needs_attention" | "failed" | "missed";
      /** The reason or error in the server's own words (Dutch), when it has one. */
      detail: string | null;
      /** The routine's current model id, so a fix row can show it without a second list call; null for the project's default. */
      model: string | null;
      at: number;
    }
  | { kind: "brain"; projectId: string; state: "conflict" | "needs_trust" | "error" | "outdated"; at: number }
  | { kind: "proposal"; proposal: PreferenceProposal; at: number }
  /** Something from the world the personal agent found: a mail, a promise, an appointment that starts soon. */
  | { kind: "world"; item: DayItem; at: number };

/** The order "Voor jou" lists the kinds in: what stops an agent first, then what stops a routine, then knowledge. */
export const ATTENTION_ORDER: readonly AttentionItem["kind"][] = ["permission", "question", "world", "chat_failed", "routine", "brain", "proposal"];
const ROUTINE_REASON_ORDER: readonly Extract<AttentionItem, { kind: "routine" }>["reason"][] = ["needs_attention", "failed", "missed"];

/**
 * Sorts items as the brief lists them: permissions and questions, failed chats, routines that
 * need attention, failed runs, missed runs, brain conflict/trust/error, proposals; newest first
 * within a group. Both backends sort with this so screens never re-sort.
 */
export function sortAttention(items: AttentionItem[]): AttentionItem[] {
  const rank = (item: AttentionItem) => {
    // Permissions and questions share one group: both stop an agent, newest first.
    if (item.kind === "permission" || item.kind === "question") return 0;
    // An appointment that starts soon goes before the messages and promises: it has a clock.
    if (item.kind === "world") return ATTENTION_ORDER.indexOf("world") * 10 + (item.item.kind === "meeting" ? 0 : item.item.kind === "message" ? 1 : 2);
    const base = ATTENTION_ORDER.indexOf(item.kind) * 10;
    return item.kind === "routine" ? base + ROUTINE_REASON_ORDER.indexOf(item.reason) : base;
  };
  return [...items].sort((a, b) => rank(a) - rank(b) || b.at - a.at);
}

export type SendInput = {
  text: string;
  model: string;
  agent: string | null;
  attachments: Attachment[];
  /** A `/command` picked in the composer; `text` then holds its arguments. */
  command: string | null;
  /** Skills picked in the composer, attached to this message. */
  skills: string[];
};

export type Agent = { id: string; name: string; description: string | null };

export type ComposerEntry = { name: string; description: string | null; kind: "command" | "skill" };

export type ChatSearchHit = { chatId: string; title: string; snippet: string | null };

/** Live updates for one project. Events are hints: screens may refetch. */
export type ProjectEvent =
  | { type: "chat.upserted"; chat: Chat }
  | { type: "chat.deleted"; chatId: string }
  | { type: "chat.status"; chatId: string; status: ChatStatus }
  | { type: "message.upserted"; message: Message }
  | { type: "message.removed"; chatId: string; messageId: string }
  | { type: "part.upserted"; chatId: string; messageId: string; part: MessagePart }
  | { type: "part.delta"; chatId: string; messageId: string; partId: string; delta: string }
  | { type: "history.changed"; chatId: string }
  | { type: "permission.asked"; request: PermissionRequest }
  | { type: "permission.resolved"; chatId: string; requestId: string }
  | { type: "question.asked"; request: QuestionRequest }
  | { type: "question.resolved"; chatId: string; requestId: string }
  | { type: "groups.changed" }
  | { type: "connection"; state: "open" | "reconnecting" };

// ---------------------------------------------------------------------------
// Project configuration
// ---------------------------------------------------------------------------

export type Skill = { name: string; description: string; scope: "project" | "global"; error: string | null };
export type SkillContent = { skill: Skill; content: string };

export type Command = {
  name: string;
  description: string | null;
  template: string;
  scope: "workspace" | "global";
};

export type ConnectionStatus = "connected" | "disabled" | "needs_auth" | "failed" | "pending";
export type Connection = {
  name: string;
  kind: "remote" | "local";
  /** URL for remote, command line for local. Details only. */
  target: string;
  enabled: boolean;
  status: ConnectionStatus;
  error: string | null;
  scope: "project" | "global";
};
/** Where a connection points: an address for an online service, a command line for a local program. */
export type ConnectionTarget = { kind: "remote"; url: string } | { kind: "local"; command: string };
export type NewConnectionInput = ConnectionTarget & { name: string };

export type RunMode = "default" | "approve" | "run-everything";
export type RunModeState = { mode: RunMode | null; supported: boolean; reason: string | null };

export type AuditEntry = { id: string; action: string; summary: string; actor: string; at: number };

export type ProjectFile = { path: string; bytes: number; updatedAt: number };
export type FileContent = { path: string; content: string | null; bytes: number; updatedAt: number | null };

// ---------------------------------------------------------------------------
// Routines (frontend-contract §5.6, §7.4)
// ---------------------------------------------------------------------------

export type RoutineSchedule =
  | { kind: "once"; timezone: string; at: number }
  | { kind: "daily"; timezone: string; hour: number; minute: number }
  | { kind: "weekly"; timezone: string; daysOfWeek: number[]; hour: number; minute: number }
  | { kind: "interval"; timezone: string; everyHours: number; startHour: number; endHour: number; daysOfWeek: number[] };

export type RoutineState = "active" | "inactive" | "needs_attention" | "archived";
export type RoutineRunStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled" | "skipped";

export type RoutineRun = {
  id: string;
  routineId: string;
  trigger: "scheduled" | "manual" | "recovery";
  status: RoutineRunStatus;
  skippedReason: "app_closed" | null;
  chatId: string | null;
  /** When it was due (a skipped run never started). */
  scheduledAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  error: string | null;
};

export type Routine = {
  id: string;
  projectId: string;
  name: string;
  prompt: string;
  model: string | null;
  schedule: RoutineSchedule;
  state: RoutineState;
  needsAttentionReason: string | null;
  nextRunAt: number | null;
  lastRun: RoutineRun | null;
  createdAt: number;
  updatedAt: number;
  /** Shared brains (project ids) this routine reads without asking (brains plan §5.2). */
  brains: string[];
};

export type RoutineInput = Pick<Routine, "projectId" | "name" | "prompt" | "model" | "schedule" | "brains">;
export type RoutinePatch = Partial<RoutineInput> & { state?: Exclude<RoutineState, "needs_attention"> };

// ---------------------------------------------------------------------------
// Brains (docs/bonzaiwork/project-breinen-plan.md §8; frontend-contract §7.5)
// ---------------------------------------------------------------------------

export type BrainKind = "project" | "personal";
export type BrainMode = "auto" | "manual" | "read_only" | "proposal";
/** "Via voorstel": the open merge or pull request; `manual` when the user still has to open it from `url`. */
export type BrainProposal = { branch: string; url: string | null; manual: boolean };
export type BrainState = "synced" | "syncing" | "behind" | "ahead" | "offline" | "conflict" | "read_only" | "local_only" | "needs_trust" | "error";

/** Something a shared brain brings that can run code; it stays out of the folder until trusted (§7.1). */
export type TrustItem = { path: string; kind: "config" | "plugin" | "agent" | "command" | "script" | "link"; mcpServers: string[] };

export type BrainStatus = {
  kind: BrainKind;
  state: BrainState;
  mode: BrainMode;
  /** SSH form; null for a personal brain with history only. */
  remote: string | null;
  branch: string;
  ahead: number;
  behind: number;
  lastSyncAt: number | null;
  conflictFiles: string[];
  conflictBy: string | null;
  /** Both versions stand in the conflicting notes, for a chat to merge. */
  merging: boolean;
  /** Dutch, from the server. */
  error: string | null;
  /** The error is about the folder's git setup: "Herstellen" puts it back; any other error takes "Opnieuw proberen". */
  repairable: boolean;
  /** The error is in the notes themselves (OKF, a stage contract, a secret): "Vraag de agent" opens a chat to fix it. */
  fixInNotes: boolean;
  pendingTrust: TrustItem[];
  unshared: { path: string; reason: "not_markdown" | "too_large" }[];
  warnings: string[];
  excluded: string[];
  proposal: BrainProposal | null;
  /** Files of the brain's starter that are older than this app ships (brein-harnas-plan fase 4 PR B); in a project brain also copies of BonzaiWork's parts or team skills older than what BonzaiWork provides (H3, PR C). */
  outdated: OutdatedItem[];
};

/** `template`: a file of the brain's PARACODE starter (its name is the path in the brain). */
export type HarnessItemKind = "skill" | "command" | "agent" | "template";

/** A file in a brain that is older than the version BonzaiWork ships. */
export type OutdatedItem = {
  kind: HarnessItemKind;
  name: string;
  /** The version the brain's file is or came from (for a starter file: the pull date); null when unknown. */
  from: string | null;
  to: string;
  /** The team changed the file: taking the new version drops their changes (they stay in the history). */
  modified: boolean;
  /** New in the starter; the brain does not have it yet ("Toevoegen"). */
  missing: boolean;
};

/** One part of what counts in every project: from BonzaiWork itself, the team's repository, or the user's own (Mijn agent). */
export type HarnessItem = { kind: HarnessItemKind; name: string; source: "bundled" | "repo" | "personal"; version: string | null; description: string };

/** The team's repository of skills (brein-harnas-plan §2.1, fase 4 PR C): read-only, no project of its own. */
export type TeamRepo = { remote: string | null; version: string | null; status: BrainStatus };

export type HarnessInfo = {
  version: string;
  items: HarnessItem[];
  /** The personal brain's project id, when there is one. */
  personalId: string | null;
  /** The personal brain from before the agent brain, now an ordinary brain project (brein-harnas-plan H5, PR D); `at`: when it switched over. */
  previous: { projectId: string; at: number | null } | null;
  /** "Skills van je team": the linked repository, or null. */
  repo: TeamRepo | null;
};

export type Brain = { projectId: string; path: string; status: BrainStatus };

export type BrainHistoryEntry = { commit: string; author: string; at: number; title: string; chatId: string | null; files: string[] };

export type RemoteProblem =
  | "host_unknown" | "host_changed" | "no_access" | "key_locked" | "not_found" | "read_only"
  | "rejected" | "unreachable" | "offline" | "ssh_missing" | "unknown";

export type RemoteCheck =
  | { ok: true; sshUrl: string; name: string; empty: boolean }
  | { ok: false; sshUrl: string | null; name: string | null; problem: RemoteProblem | "link"; message: string; host: { name: string; fingerprints: string[] } | null };

export type WorkflowStageState = "waiting" | "ready" | "check" | "done" | "failed";
export type WorkflowStage = {
  id: string;
  task: string;
  outputs: string[];
  check: { kind: "person" | "model" | "script"; text: string };
  state: WorkflowStageState;
  failure: string | null;
  missing: string[];
};
/** An ICM workflow in the project folder; its status is what is on disk (plan §6.5). */
export type Workflow = { name: string; title: string; task: string; stages: WorkflowStage[]; runs: string[] };
export type ChatStart = { title: string; prompt: string };

export type BrainCandidate = { repository: { remote: string | null; branch: string | null; ssh: boolean } | null };

export type CloneJob = { state: "running" | "done" | "failed"; error: string | null; status: BrainStatus | null };

export type TrustTier = "unverified" | "machine" | "human" | "human_before_change";

/** A knowledge concept as the sidebar shows it (OKF trust, status, staleness). */
export type ConceptView = {
  type: string;
  title: string | null;
  description: string | null;
  tags: string[];
  status: "draft" | "stable" | "deprecated";
  stale: boolean;
  generated: { by: string; at: string | null } | null;
  verified: { by: string; at: string | null }[];
  tier: TrustTier;
  sources: { id: string | null; title: string | null; resource: string | null }[];
};

/** The files of the personal brain that say who the user is and who the agent is (in every chat). */
export type IdentityFile = "USER.md" | "SOUL.md";
/**
 * A card the user decides on (brains plan §7.3): a preference (`file` null), or a change to
 * `USER.md` or `SOUL.md` from the nightly dream. `preference` is the proposed text; `replaces` the
 * passage it replaces, or null when it is added at the end.
 */
export type PreferenceProposal = { id: string; preference: string; reason: string | null; at: number; file: IdentityFile | null; replaces: string | null };

export type HistoryAuthor = { name: string; email: string };

/**
 * Dromen (docs/bonzaiwork/README.md, S4): every night the agent reads the day's chats in every
 * project and proposes changes to USER.md and SOUL.md as cards. Off until the user turns it on.
 */
export type DreamingSettings = {
  enabled: boolean;
  /** Turned off for this installation (BONZAIWORK_DREAMING=0): the switch shows a lock (P4). */
  killed: boolean;
  /** This server can dream (it runs routines and knows the switch). */
  available: boolean;
  /** Whether the person has an agent (personal brain); null while the server is starting. */
  personal: boolean | null;
  /** Up to when the dreams have read the chats; null before the first good dream. */
  coveredUntil: number | null;
  /** The routine "Agent: dromen" on the Routines page, where its time and model are chosen. */
  routine: { id: string; paused: boolean; model: string | null; nextRunAt: number | null } | null;
};

// ---------------------------------------------------------------------------
// App settings
// ---------------------------------------------------------------------------

export type EnvVar = { key: string; hasValue: boolean };
export type Versions = { app: string; server: string | null; engine: string | null };

// ---------------------------------------------------------------------------
// Feedback (docs/bonzaiwork/feedback.md)
// ---------------------------------------------------------------------------

export type FeedbackReport = {
  id: string;
  /** Operating system and version, e.g. "macOS 15.1 (arm64)". */
  system: string | null;
  /** The redacted text for logs.txt, exactly as it is saved. */
  logs: string;
  /** The window when the person pressed the button (PNG data URL), or null without one. */
  screenshot: string | null;
};

// ---------------------------------------------------------------------------
// Recordings ("Gesprekken"), members ("Leden") and links
// ---------------------------------------------------------------------------

export type RecordingStatus = "processing" | "ready" | "failed";

export type TranscriptLine = {
  /** Seconds from the start of the recording. */
  at: number;
  speaker: string;
  text: string;
};

/** A recorded meeting: not a calendar appointment (`Meeting`) and not an AI chat (`Chat`). */
export type Recording = {
  id: string;
  /** null: not linked to a project yet. */
  projectId: string | null;
  title: string;
  recordedAt: number;
  durationSeconds: number;
  participants: string[];
  visibility: ProjectVisibility;
  status: RecordingStatus;
  /** The report ("verslag") as markdown, null while processing. */
  summary: string | null;
  /** The person checked the report. */
  reviewed: boolean;
};

export type RecordingDetail = Recording & { transcript: TranscriptLine[] };

export type MemberRole = "owner" | "member";

export type Member = { id: string; name: string; email: string | null; role: MemberRole; you: boolean };

export type ProjectLink = { id: string; title: string; url: string; addedAt: number };

// ---------------------------------------------------------------------------
// The interface
// ---------------------------------------------------------------------------

export type Page<T> = { items: T[]; nextCursor: string | null };

/** The live engine behind chats: up, still starting, or copying older chats over first. */
export type EngineState = "ready" | "starting" | "failed";

export interface Backend {
  readonly mode: "demo" | "live";
  readonly capabilities: Capabilities;
  /** Live only: the engine's state, for a banner while it is not ready. */
  readonly engine?: { current(): EngineState; subscribe(listener: () => void): () => void; error(): string | null; retry(): void };

  status(): Promise<AppStatus>;
  keys: {
    linkUser(key: string): Promise<AppStatus>;
    unlinkUser(): Promise<AppStatus>;
    linkProject(projectId: string, key: string): Promise<AppStatus>;
    unlinkProject(projectId: string): Promise<AppStatus>;
    refreshModels(): Promise<AppStatus>;
  };

  projects: {
    list(): Promise<Project[]>;
    create(input: NewProjectInput): Promise<Project>;
    update(projectId: string, patch: ProjectPatch): Promise<Project>;
    setDefaultModel(projectId: string, model: string | null): Promise<Project>;
    /** Detaches the project from BonzaiWork; the folder stays on disk. */
    remove(projectId: string): Promise<void>;
    summary(projectId: string): Promise<ProjectSummary>;
    usage(projectId: string): Promise<Usage | null>;
    exportUrl(projectId: string): Promise<string | null>;
  };

  chats: {
    list(projectId: string, cursor: string | null): Promise<Page<Chat>>;
    create(projectId: string, input: { model: string; title?: string }): Promise<Chat>;
    rename(projectId: string, chatId: string, title: string): Promise<Chat>;
    remove(projectId: string, chatId: string): Promise<void>;
    setPinned(projectId: string, chatId: string, pinned: boolean): Promise<void>;
    /**
     * The project's pinned chats that are not in `except` (the ids of a page already read), so a
     * pinned chat older than the first page of `list` stays in Vastgemaakt. A pinned chat the
     * engine no longer has is left out and unpinned.
     */
    pinned(projectId: string, except: readonly string[]): Promise<Chat[]>;
    setArchived(projectId: string, chatId: string, archived: boolean): Promise<void>;
    setNote(projectId: string, chatId: string, note: string | null): Promise<void>;
    messages(projectId: string, chatId: string): Promise<Message[]>;
    send(projectId: string, chatId: string, input: SendInput): Promise<void>;
    abort(projectId: string, chatId: string): Promise<void>;
    /** A new chat with the history strictly before `beforeMessageId`. */
    fork(projectId: string, chatId: string, beforeMessageId: string | null): Promise<Chat>;
    revert(projectId: string, chatId: string, messageId: string): Promise<void>;
    unrevert(projectId: string, chatId: string): Promise<void>;
    search(projectId: string, query: string): Promise<ChatSearchHit[]>;
    /**
     * The newest top-level, unarchived chats across every unarchived project, newest first
     * (the palette, "Terwijl je weg was"). Cheaper than `list` per project: no run states or
     * groups are read, so `status` is the last known one.
     */
    recent(limit: number): Promise<Chat[]>;
  };

  attention: {
    /**
     * Everything that waits on the person, across projects, already sorted (`sortAttention`).
     * One poll of this replaces the separate summary, routine, brain and proposal clocks.
     * A project that fails to answer leaves its items out; the list itself never fails on it.
     */
    list(): Promise<AttentionItem[]>;
  };

  groups: {
    list(projectId: string): Promise<{ groups: ChatGroup[]; assignments: Record<string, string> }>;
    create(projectId: string, label: string): Promise<ChatGroup>;
    rename(projectId: string, groupId: string, label: string): Promise<void>;
    remove(projectId: string, groupId: string): Promise<void>;
    reorder(projectId: string, groupIds: string[]): Promise<void>;
    assign(projectId: string, chatId: string, groupId: string | null): Promise<void>;
  };

  interactions: {
    permissions(projectId: string, chatId: string): Promise<PermissionRequest[]>;
    replyPermission(projectId: string, chatId: string, requestId: string, reply: PermissionReply): Promise<void>;
    questions(projectId: string, chatId: string): Promise<QuestionRequest[]>;
    /** One answer list per field, in field order (labels or custom text). */
    replyQuestion(projectId: string, chatId: string, requestId: string, answers: string[][]): Promise<void>;
    rejectQuestion(projectId: string, chatId: string, requestId: string): Promise<void>;
  };

  subscribe(projectId: string, listener: (event: ProjectEvent) => void): () => void;

  composer: {
    agents(projectId: string): Promise<Agent[]>;
    entries(projectId: string): Promise<ComposerEntry[]>;
    upload(projectId: string, file: File): Promise<{ path: string }>;
  };

  config: {
    instructions(projectId: string): Promise<string | null>;
    setInstructions(projectId: string, content: string): Promise<void>;
    skills(projectId: string, scope: "project" | "global"): Promise<Skill[]>;
    skill(projectId: string, name: string): Promise<SkillContent>;
    saveSkill(projectId: string, input: { name: string; description: string; content: string }): Promise<void>;
    removeSkill(projectId: string, name: string): Promise<void>;
    commands(projectId: string, scope: "workspace" | "global"): Promise<Command[]>;
    saveCommand(projectId: string, input: { name: string; description: string | null; template: string; scope: "workspace" | "global" }): Promise<void>;
    removeCommand(projectId: string, name: string): Promise<void>;
    connections(projectId: string): Promise<Connection[]>;
    addConnection(projectId: string, input: NewConnectionInput): Promise<void>;
    /** Points an existing project connection elsewhere; its name, on/off state and other settings stay. */
    updateConnection(projectId: string, name: string, input: ConnectionTarget): Promise<void>;
    setConnectionEnabled(projectId: string, name: string, enabled: boolean): Promise<void>;
    removeConnection(projectId: string, name: string): Promise<void>;
    signOutConnection(projectId: string, name: string): Promise<void>;
    runMode(projectId: string): Promise<RunModeState>;
    setRunMode(projectId: string, mode: RunMode): Promise<RunModeState>;
    folders(projectId: string): Promise<string[]>;
    setFolders(projectId: string, folders: string[]): Promise<string[]>;
    files(projectId: string): Promise<ProjectFile[]>;
    /** Text content for a preview; `content` is null for binary or very large files. */
    readFile(projectId: string, path: string, chatId: string | null): Promise<FileContent>;
    audit(projectId: string): Promise<AuditEntry[]>;
  };

  routines: {
    list(projectId: string | null): Promise<Routine[]>;
    create(input: RoutineInput): Promise<Routine>;
    update(routineId: string, patch: RoutinePatch): Promise<Routine>;
    remove(routineId: string): Promise<void>;
    run(routineId: string): Promise<RoutineRun>;
    runs(routineId: string): Promise<RoutineRun[]>;
  };

  brains: {
    list(): Promise<Brain[]>;
    /** Checks the link and access before cloning ("Verbinding testen"). */
    checkRemote(url: string): Promise<RemoteCheck>;
    /** Stores an unknown host after the user compared its fingerprint. */
    trustHost(url: string, fingerprints: string[]): Promise<void>;
    /** Clones into `folderPath`, or into a new folder named after the project in the default folder. */
    clone(url: string, target: { folderPath: string | null; name: string }): Promise<{ jobId: string; folderPath: string }>;
    /** Waits for the clone; `signal` stops the waiting (the dialog was closed), not the clone. */
    job(jobId: string, signal?: AbortSignal): Promise<CloneJob>;
    /** Makes a project a brain: after a clone (`jobId`), or as the personal brain in its folder. */
    register(projectId: string, input: { jobId?: string; kind: BrainKind; mode?: BrainMode; trusted?: string[]; excluded?: string[] }): Promise<BrainStatus>;
    unregister(projectId: string): Promise<void>;
    /** Other brains this project consults without asking (plan §5.2); the server answers for them. */
    reads(projectId: string): Promise<string[]>;
    setReads(projectId: string, brains: string[]): Promise<string[]>;
    workflows(projectId: string): Promise<Workflow[]>;
    /** Throws with the missing inputs when the stage cannot start; otherwise the chat to start. */
    startStage(projectId: string, workflow: string, stage: string): Promise<ChatStart>;
    checkStage(projectId: string, workflow: string, stage: string, verdict: "pass" | "fail", reason: string | null): Promise<void>;
    modelCheck(projectId: string, workflow: string, stage: string): Promise<ChatStart>;
    newRun(projectId: string, workflow: string, subject: string): Promise<void>;
    /** What a project that is not a brain yet can become: its git repository, if it is one. */
    candidate(projectId: string): Promise<BrainCandidate>;
    /** "Als brein synchroniseren": a repository with an SSH link becomes a brain as it is. */
    adopt(projectId: string): Promise<BrainStatus>;
    /** "Deel als nieuw brein": the folder goes into an empty repository. */
    publish(projectId: string, url: string, name: string): Promise<BrainStatus>;
    /** Puts the brain template in an empty shared brain and shares it (plan §6.1). */
    setUp(projectId: string, input: { name: string; description: string }): Promise<BrainStatus>;
    /** Before a turn: updates the project brain and the personal brain (at most ~5 s). */
    /**
     * `waited`: "updated", or "fetched" (another chat runs: only looked), or "timeout" (it goes on in
     * the background). `status` says whether it worked (offline, conflict, …).
     */
    prepare(projectId: string, chatId: string): Promise<{ waited: "updated" | "fetched" | "timeout"; status: BrainStatus | null }>;
    share(projectId: string): Promise<BrainStatus>;
    setMode(projectId: string, mode: BrainMode): Promise<BrainStatus>;
    history(projectId: string): Promise<BrainHistoryEntry[]>;
    keepMineApart(projectId: string): Promise<BrainStatus>;
    /** "Laat de AI het samenvoegen": both versions go into the notes; `prompt` starts the chat that merges them. */
    mergeWithAi(projectId: string): Promise<{ prompt: string | null; status: BrainStatus }>;
    trust(projectId: string, paths: string[]): Promise<BrainStatus>;
    repair(projectId: string): Promise<BrainStatus>;
    setExcluded(projectId: string, folders: string[]): Promise<BrainStatus>;
    attachRemote(projectId: string, url: string): Promise<BrainStatus>;
    /** With a path: "Zet deze notitie terug"; without: "Draai deze beurt terug". */
    restore(projectId: string, commit: string, path: string | null): Promise<BrainStatus>;
    concept(projectId: string, path: string): Promise<ConceptView | null>;
    verify(projectId: string, path: string): Promise<ConceptView | null>;
    /**
     * `existingFolder`: a personal brain may still be made on a notes folder the person already has.
     * Off by default: a personal brain starts clean in a folder BonzaiWork makes.
     */
    author(): Promise<{ author: HistoryAuthor | null; suggested: HistoryAuthor | null; existingFolder: boolean }>;
    setAuthor(author: HistoryAuthor): Promise<void>;
    proposals(): Promise<PreferenceProposal[]>;
    /** The BonzaiWork-onderdelen: what counts in every project now (brein-harnas-plan). */
    harness(): Promise<HarnessInfo>;
    /** "Verschillen bekijken": the brain's file against the version BonzaiWork ships, as a unified diff. */
    harnessDiff(projectId: string, kind: HarnessItemKind, name: string): Promise<string>;
    /** "Bijwerken" / "Versie van BonzaiWork overnemen": the shipped version replaces the file, in one commit. */
    harnessUpdate(projectId: string, items: Array<{ kind: HarnessItemKind; name: string }>): Promise<BrainStatus>;
    /** "Uit het project halen": the copy goes; BonzaiWork (or the team's repository) provides the part from then on. */
    harnessRemove(projectId: string, items: Array<{ kind: HarnessItemKind; name: string }>): Promise<BrainStatus>;
    /** "Zo laten": not again for this version. */
    harnessDismiss(projectId: string, items: Array<{ kind: HarnessItemKind; name: string; to: string }>): Promise<BrainStatus>;
    /** "Overal gebruiken": a project's skill goes to Mijn agent; with `move` it leaves the project. */
    adoptSkill(personalId: string, fromProjectId: string, name: string, move: boolean): Promise<void>;
    savePersonalSkill(personalId: string, input: { name: string; description: string; content: string }): Promise<void>;
    removePersonalSkill(personalId: string, name: string): Promise<void>;
    /** "Skills van je team": link a read-only repository of skills, commands and agents (brein-harnas-plan §2.1). */
    linkTeamRepo(url: string): Promise<TeamRepo | null>;
    unlinkTeamRepo(): Promise<void>;
    trustTeamRepo(paths: string[]): Promise<TeamRepo | null>;
    updateTeamRepo(): Promise<TeamRepo | null>;
    decide(proposalId: string, decision: "accept" | "reject", text: string | null): Promise<void>;
    /** The switch for the nightly dream, in Instellingen → Agent. */
    dreaming(): Promise<DreamingSettings>;
    setDreaming(enabled: boolean): Promise<DreamingSettings>;
  };

  settings: {
    env(): Promise<EnvVar[]>;
    setEnv(key: string, value: string): Promise<void>;
    removeEnv(key: string): Promise<void>;
    versions(): Promise<Versions>;
  };

  desktop: {
    pickFolder(): Promise<string | null>;
    revealPath(path: string): Promise<void>;
    /** Opens the folder itself in Finder/Explorer/the file manager; rejects when the system could not. */
    openFolder(path: string): Promise<void>;
    /** Opens a web page in the person's browser. */
    openUrl(url: string): Promise<void>;
  };

  today: TodayBackend;

  /** Off (`capabilities.recordings`): `list` is empty and `get` throws "unsupported". */
  recordings: {
    /** Newest first; null: every recording, linked or not. */
    list(projectId: string | null): Promise<Recording[]>;
    get(recordingId: string): Promise<RecordingDetail>;
    setReviewed(recordingId: string, reviewed: boolean): Promise<Recording>;
    /** Links the recording to a project, or (null) unlinks it. */
    assign(recordingId: string, projectId: string | null): Promise<Recording>;
  };

  /** Off (`capabilities.members`): `list` is empty and the UI shows only the person. */
  members: {
    list(projectId: string): Promise<Member[]>;
  };

  /** Where they live: `capabilities.links`. */
  links: {
    /** Newest first. */
    list(projectId: string): Promise<ProjectLink[]>;
    /** Rejects (`invalid_url`) a URL that is not http(s). */
    add(projectId: string, input: { title: string; url: string }): Promise<ProjectLink>;
    remove(projectId: string, linkId: string): Promise<void>;
  };

  clients: {
    /** Every client this person used, distinct, sorted (nl). */
    list(): Promise<string[]>;
  };

  feedback: {
    /** Screenshot and redacted logs, taken before the dialog opens; null when this backend has neither. */
    collect(notes: string): Promise<FeedbackReport | null>;
    /** Writes screenshot.png and logs.txt to a new folder in Downloads and returns that folder. */
    save(reportId: string, input: { screenshot: boolean }): Promise<string>;
  };
}

// ---------------------------------------------------------------------------
// Vandaag: the personal agent (docs/bonzaiwork/persoonlijke-agent-plan.md)
// ---------------------------------------------------------------------------

export type {
  AgentRound, CleanupCandidate, ConnectorStatus, DayClose, DayItem, DoneEntry, SentEntry, DayPlan, Focus, Meeting, StartHere, StartReason, TodaySettings, Todo, TodayView, UpcomingBucket, UpcomingRow,
} from "@bonzaiwork/today/model";
/** The local day, and the server's own link check for cards stored before it made it: only a web address opens. */
export { localDate, openableLink } from "@bonzaiwork/today/model";

export type TodaySettingsView = { settings: TodaySettings; /** Turned off for this installation (`BONZAIWORK_TODAY=0`); the switch cannot turn it on. */ killed: boolean };

export type TodayBackend = {
  /** Everything Vandaag shows from the personal agent, in one poll. */
  view(): Promise<TodayView>;
  settings(): Promise<TodaySettingsView>;
  setSettings(patch: Partial<TodaySettings>): Promise<TodaySettingsView>;
  /** Tries the calendar and mail connections now. */
  checkConnectors(): Promise<TodayView["connectors"]>;
  /** A new to-do in a brain's `taken.md`; without a brain, the personal one. */
  addTodo(input: { text: string; brainId: string | null; due: string | null }): Promise<Todo>;
  setDone(todoId: string, done: boolean): Promise<void>;
  /** "Niet nu": the next to-do in "Start hier". */
  skip(todoId: string): Promise<void>;
  /** "Parkeren": the thought goes to the inbox of the personal brain. */
  park(text: string): Promise<void>;
  /** "Start": the to-do becomes the focus; `chat` is what the app starts. With a chat id: remembers the chat. */
  focus(todoId: string, chatId: string | null): Promise<{ focus: Focus; chat: TodayChatStart }>;
  stopFocus(): Promise<void>;
  /** "Versturen": the server sends the reply by mail. `text` null sends the draft as it is. */
  send(key: string, text: string | null): Promise<void>;
  dismiss(key: string): Promise<void>;
  /** Hides the card until tomorrow. */
  later(key: string): Promise<void>;
  /** A found promise becomes a to-do. */
  accept(key: string): Promise<Todo>;
  decidePlan(decision: "approve" | "drop"): Promise<void>;
  /** "Dag afsluiten": tomorrow starts with `todoId` (null: the agent's own choice). */
  closeDay(todoId: string | null): Promise<void>;
  /** The chat that cleans up a brain's to-dos in prose. */
  cleanup(brainId: string): Promise<TodayChatStart>;
  runRound(system: string): Promise<void>;
};

/** A chat Vandaag starts for the person: where, with what title and prompt, on which model (null: the project's). */
export type { TodayChatStart };

/** A failure the UI explains in its own words (DESIGN.md C6, T2). */
export class BackendError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number | null = null,
    /** The server's own (English) sentence, for logs; never shown. */
    readonly detail: string | null = null,
  ) {
    super(message);
    this.name = "BackendError";
  }
}
