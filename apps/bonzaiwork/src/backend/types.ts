/**
 * The BonzaiWork domain and the one interface every screen talks to.
 *
 * Mirrors docs/bonzaiwork/frontend-contract.md (openwork): a project is an
 * OpenWork workspace, a chat is an engine session, a routine is our own
 * scheduled prompt. Two implementations exist: `live/` speaks to the local
 * OpenWork server (+ OpenCode v2 engine + /bonzaiwork routes), `demo/` runs in
 * the browser for previews and design review. Screens never know which one.
 */

import type { ReasoningEffort } from "@bonzaiwork/policy";
import type { ChatStart as TodayChatStart, DayItem, Focus, TodaySettings, Todo, TodayView } from "@bonzaiwork/today/model";

// ---------------------------------------------------------------------------
// App, keys and models
// ---------------------------------------------------------------------------

export type KeyMode = "user" | "workspace";

/** Whether a key is linked, its last four characters, and the ids of the models it offers. */
export type KeyState = { hasKey: boolean; keyHint: string | null; models: string[] };

/** A reasoning level LiteLLM gives a model, from fastest to deepest: a stop of the effort dial. */
export type Effort = ReasoningEffort;

/** A model a key offers, with its levels from LiteLLM; fewer than two means it has no effort dial. */
export type Model = { id: string; name: string; efforts: Effort[] };

/**
 * A model with the level it runs on. The level is null for a model without a dial and for Auto's four, whose slider
 * picks the model, not a level.
 */
export type ModelChoice = { id: string; effort: Effort | null };

export type AppStatus = {
  litellmBaseUrl: string;
  keyMode: KeyMode;
  /** False on Linux without a keychain: keys live in memory until the app stops. */
  keyStorePersistent: boolean;
  user: KeyState;
  /** The models of every linked key; a project gets those its own key offers (`KeyState.models`). */
  models: Model[];
  defaultModel: string | null;
  /** Model ids the build stars before the person stars any, baked in; may include models this key lacks. */
  preferredModels: string[];
  /** Host actions (create/rename/remove projects, keys) are unavailable. */
  readOnly: boolean;
};

/**
 * What this backend can do today. Live mode discovers the §7 routes.
 * Where a feature is part of the installation, permissions can still lock its controls (P4).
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
  /** Local My agent, project folders and history. */
  brains: boolean;
  /** Shared knowledge layers, cross-project reads and sharing selected notes or tasks. */
  teamKnowledge: boolean;
  /** Linking and syncing My agent to the person's own online storage. */
  remotePersonalStorage: boolean;
  /** The personal agent on Vandaag: to-dos, deadlines, mail (docs/bonzaiwork/persoonlijke-agent-plan.md). */
  today: boolean;
  /** Recorded meetings ("Opnames") with transcript and report. */
  recordings: boolean;
  /** Who else works in a project (Leden); without it the UI shows only the person. */
  members: boolean;
  /** A project can be shared with the team ("Delen met team"); without it every project is private. */
  sharing: boolean;
  /** Where project links live: on the server, on this device only, or nowhere. */
  links: "server" | "device" | false;
  /** The BonzaiWork-onderdelen (brein-harnas-plan): the app's skills, commands and the agent "Agent" in every project, own skills in Mijn agent. */
  harness: boolean;
  /**
   * Connections managed once in My agent and on in every project unless a project turns one off
   * (docs/bonzaiwork/specs/personal-connections). Off: connections stay per project.
   */
  personalConnections: boolean;
  /**
   * What "Add connection" offers, in this order: a fixed address each, added in one step. The list is a setting of
   * the build (its addresses are the team's own, so never in the repository); without it the person types an address.
   */
  suggestedConnections: readonly SuggestedConnection[];
};

/** A connection the build suggests: its name (the key), what people call it, and its address. */
export type SuggestedConnection = { name: string; label: string; url: string };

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
  /** The model and level a new session starts on; null when none is stored (then Auto · Executor). */
  defaultModel: ModelChoice | null;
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
  instructions: string | null;
  defaultModel: ModelChoice | null;
  /** Left out or null: no client. */
  client?: string | null;
  /** Left out: "private". "team" only where `capabilities.sharing`. */
  visibility?: ProjectVisibility;
};

/** What the first start needs to make the workspace of Mijn agent (delen-op-verzoek fase 3). */
export type NewPersonalInput = Pick<NewProjectInput, "name" | "color" | "icon" | "defaultModel">;

export type ProjectPatch = Partial<Pick<Project, "name" | "description" | "color" | "icon" | "pinned" | "client" | "visibility">> & {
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
  /** The model and level the engine runs this session on; null before it has one. */
  model: ModelChoice | null;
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
  | { kind: "brain"; projectId: string; state: "conflict" | "error"; at: number }
  /** A file of the server's own that it could not read at its start (G82, G89); `lost` shows at the first start instead. */
  | { kind: "storage"; notice: ShownStorageNotice; at: number }
  | { kind: "proposal"; proposal: PreferenceProposal; at: number }
  /** A share proposal (delen op verzoek, fase 5): one still open, or one whose outcome came while the person was away. */
  | { kind: "share"; share: ShareProposal; at: number }
  /** Something from the world the personal agent found: a mail, a promise, an appointment that starts soon. */
  | { kind: "world"; item: DayItem; at: number };

/** The order "Voor jou" lists the kinds in: what stops an agent first, then what stops a routine, then knowledge. */
// A notice about the server's own files comes right after what stops an agent: it is rare and touches every brain (G82).
export const ATTENTION_ORDER: readonly AttentionItem["kind"][] = ["permission", "question", "storage", "share", "world", "chat_failed", "routine", "brain", "proposal"];
const ROUTINE_REASON_ORDER: readonly Extract<AttentionItem, { kind: "routine" }>["reason"][] = ["needs_attention", "failed", "missed"];

/**
 * Sorts items as the brief lists them: permissions and questions, failed chats, routines that
 * need attention, failed runs, missed runs, brain conflict/error, proposals; newest first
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

/** What "Voor jou" shows of the server's own files (G82, G89): every notice but `lost`, which the first start says. */
export function storageAttention(storage: readonly StorageNotice[], at: number): AttentionItem[] {
  return storage.flatMap((notice): AttentionItem[] => (notice.code === "lost" ? [] : [{ kind: "storage", notice, at }]));
}

/** How long a share's outcome stays on "Voor jou" (and in the chat) after it came. */
export const SHARE_OUTCOME_VISIBLE_MS = 24 * 60 * 60_000;

/**
 * The share proposals "Voor jou" lists (R20): one waiting on the person's click, and one that ended in
 * a conflict or a failure only after waiting for a connection (`outcome.later`), until 24 hours after
 * that outcome. Everything else the person sees in the chat it came from. Both backends use this,
 * so the two lists cannot drift apart. `projects`: the projects that still exist.
 */
export function shareAttention(shares: readonly ShareProposal[], projects: ReadonlySet<string>, now: number): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const share of shares) {
    if (!projects.has(share.projectId)) continue;
    if (share.state === "open") items.push({ kind: "share", share, at: share.at });
    // An outcome that came while away; also a proposal that failed without a click, after a restart (G89: no notes).
    else if ((share.state === "conflict" || share.state === "failed") && share.outcome && (share.outcome.later || share.notes.length === 0) && now - share.outcome.at < SHARE_OUTCOME_VISIBLE_MS) {
      items.push({ kind: "share", share, at: share.outcome.at });
    }
  }
  return items;
}

export type SendInput = {
  text: string;
  model: ModelChoice;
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
  /** "personal": managed in My agent and on in every project unless that project turned it off. */
  scope: "project" | "global" | "personal";
};
/** Where a connection points: an address for an online service, a command line for a local program. */
export type ConnectionTarget = { kind: "remote"; url: string } | { kind: "local"; command: string };
export type NewConnectionInput = ConnectionTarget & { name: string };

export type RunMode = "default" | "approve" | "run-everything";
export type RunModeState = { mode: RunMode | null; supported: boolean; reason: string | null };

export type AuditEntry = { id: string; action: string; summary: string; actor: string; at: number };

/**
 * A file of the project. `layer` "shared": in the project's shared layer, read through the link
 * `_gedeeld/` in the werkmap (its `path` starts with `_gedeeld/`); the agent reads it, nobody writes
 * it here. "own": in the werkmap.
 */
export type ProjectFile = { path: string; bytes: number; updatedAt: number; layer: "own" | "shared" };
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

export type BrainKind = "shared" | "personal";
export type UnsharedReason = "not_markdown" | "too_large" | "unreadable_header" | "runs_code";
export type BrainState = "synced" | "syncing" | "behind" | "ahead" | "offline" | "conflict" | "read_only" | "local_only" | "error";

export type BrainStatus = {
  kind: BrainKind;
  state: BrainState;
  /** SSH form; null for a personal brain with history only. */
  remote: string | null;
  branch: string;
  ahead: number;
  behind: number;
  lastSyncAt: number | null;
  conflictFiles: string[];
  /** Both versions stand in the conflicting notes, for a chat to merge. */
  merging: boolean;
  /** Dutch, from the server: only for behind "Technische details", and as the instruction of a chat that fixes the notes. */
  error: string | null;
  /**
   * Why it stopped, as a code (fase 7, B1.3; the server's `errorCode`): the app picks its own sentence for it
   * (copy/problems.ts), with `errorData` in its places. Null when nothing stopped it.
   */
  errorCode: string | null;
  /** What the sentence of `errorCode` is about; null without. */
  errorData: BrainErrorData | null;
  /** The error is about the folder's git setup: "Herstellen" puts it back; any other error takes "Opnieuw proberen". */
  repairable: boolean;
  /** The error is in the notes themselves (a secret or an unsafe name): "Vraag de agent" opens a chat to fix it. */
  fixInNotes: boolean;
  /**
   * Files that do not share, and why. For a werkwijze of Mijn agent that the filter refuses (A30): `unreadable_header`
   * (its header cannot be read, such as `---yaml` or a mark before it) or `runs_code` (it runs something).
   */
  unshared: { path: string; reason: UnsharedReason }[];
  /** Advice that blocks nothing, as codes (B1.3): the app says each in its own sentence. */
  notices: BrainNotice[];
};

/** The data of a status's `errorCode` (frontend-contract, "Codes voor de zinnen van de app"). */
export type BrainErrorData = {
  secrets?: { path: string }[];
  paths?: string[];
  path?: string;
  refusal?: string;
  count?: number;
  found?: { files: number; bytes: number };
  limit?: { files: number; bytes: number };
  /** `host_changed` (G96): the server, what it offers now and what was known, each a line of `ssh-keygen -l`. */
  hostKeys?: HostKeys;
};

/** `host` as known_hosts names it (`[host]:port` for another port); `offered` empty: the server offered nothing. */
export type HostKeys = { host: string; offered: string[]; known: string[] };

/**
 * The answer to confirming a server's new key (G96): stored, and the brain's status after it; the server offers
 * something else now than what was shown (`mismatch`, nothing changed); or the key had not changed (`not_changed`).
 */
export type HostKeyAnswer = { kind: "confirmed"; status: BrainStatus } | { kind: "mismatch"; offered: string[] } | { kind: "not_changed" };

/** Advice beside a brain (B1.3): copies kept apart (`folder` relative to the brain or the werkmap), or a way back that was not taken. */
export type BrainNotice =
  | { code: "kept_copies" | "kept_shared"; folder: string }
  | { code: "not_restored" | "not_reverted" | "revert_conflict" };

/**
 * How the team knowledge was last linked into the werkmap (A27, A29); null for Mijn agent and before the first link.
 * `blockedBy`: why it is not linked (`link_taken`: an own folder `_gedeeld` is in the way) or not wholly
 * (`config_invalid`: the werkmap's settings file cannot be read).
 */
export type BrainLink = {
  state: "linked" | "unlinked" | "blocked";
  blockedBy: "link_taken" | "config_invalid" | null;
  /** The werkwijzen of the team that are not loaded (A27), by name; why is the server's, behind its log. */
  skipped: { kind: "skill" | "command"; name: string }[];
};

export type HarnessItemKind = "skill" | "command" | "agent";

/** One part of what counts in every project: from BonzaiWork itself, or the user's own (Mijn agent). */
export type HarnessItem = { kind: HarnessItemKind; name: string; source: "bundled" | "personal"; version: string | null; description: string };

export type HarnessInfo = {
  version: string;
  items: HarnessItem[];
  /** The personal brain's project id, when there is one. */
  personalId: string | null;
};

/**
 * personal: the Mijn agent folder (shown on Mijn agent). project: the clone of the shared layer;
 * technical, the app never shows or opens it.
 */
export type Brain = { projectId: string; path: string; status: BrainStatus; link: BrainLink | null };

/** A file of the server's own that it could not (wholly) read at its start (G82, G89). */
export type StorageFile = "brains.json" | "shares.json" | "proposals.json";
/**
 * What the server did with it: `restored` (brains.json: the last good version is used, nothing lost), `lost`
 * (brains.json: no good version, the list is empty; the folders are still there), `kept_aside` (shares.json,
 * proposals.json: put aside, what was in it is not listed), `not_saved` (could not be read or put aside: changes
 * are not kept until a restart).
 */
export type StorageCode = "restored" | "lost" | "kept_aside" | "not_saved";
/** Only the combinations the server sends: `restored` and `lost` are about brains.json, `kept_aside` about the other two. */
export type StorageNotice =
  | { file: "brains.json"; code: "restored" }
  | { file: "brains.json"; code: "lost" }
  | { file: "shares.json" | "proposals.json"; code: "kept_aside" }
  | { file: StorageFile; code: "not_saved" };
/** What Voor jou shows: every notice but `lost`, which the first start says. */
export type ShownStorageNotice = Exclude<StorageNotice, { code: "lost" }>;
/** `GET /bonzaiwork/brains`: every brain, and what the server found at its start in its own files (empty after a normal start). */
export type BrainList = { brains: Brain[]; storage: StorageNotice[] };

/** What made a change, as the server names it (B1.5, A9, A34): the app makes the line from it and the note's name. */
export type HistoryKind = "own" | "project_made" | "note_restored" | "turn_reverted" | "setup" | "todo_done" | "todo_open" | "todo_shared";

/**
 * One change. `mine`: the commit's e-mail is the set author's (the server compares; the address never comes to
 * the app). `kind`: null for a turn of a chat, a share from a card or anything else, whose title shows as it is.
 */
/**
 * One change in a history. `title`: for `turn_reverted` the title of the turn that was undone, without a prefix.
 * `created`: those of `files` the change made new; putting such a note back would remove it (A36).
 */
export type BrainHistoryEntry = { commit: string; author: string; at: number; title: string; chatId: string | null; files: string[]; created: string[]; mine: boolean; kind: HistoryKind | null };

/** Fase 6 (H1): a project's own history (the personal brain under its werkmap) or the shared one (the team's clone). */
export type BrainHistoryLayer = "own" | "shared";

export type RemoteProblem =
  | "host_unknown" | "host_changed" | "no_access" | "key_locked" | "not_found" | "read_only"
  | "rejected" | "unreachable" | "offline" | "ssh_missing" | "unknown";

export type RemoteCheck =
  | { ok: true; sshUrl: string; name: string; empty: boolean }
  | { ok: false; sshUrl: string | null; name: string | null; problem: RemoteProblem | "link"; message: string; host: { name: string; fingerprints: string[] } | null };

/**
 * The job of `brains.addShared` (a fetch of a shared layer); `status` is the shared layer once it is
 * linked. `problem`: why it failed, a code (`not_a_brain`, `cancelled`, or a git/ssh problem such as
 * `offline` or `no_access`). `error`: the sentence to show for it, from the server (or the demo); only
 * `cancelled` has none, the app says that one itself (B12).
 */
export type CloneJob = { state: "running" | "done" | "failed"; problem: string | null; error: string | null; status: BrainStatus | null };

/** The files of the personal brain that say who the user is and who the agent is (in every chat). */
export type IdentityFile = "USER.md" | "SOUL.md";
/**
 * A card the user decides on (brains plan §7.3): a preference (`file` null), or a change to
 * `USER.md` or `SOUL.md` from the nightly dream. `preference` is the proposed text; `replaces` the
 * passage it replaces, or null when it is added at the end.
 */
export type PreferenceProposal = { id: string; preference: string; reason: string | null; at: number; file: IdentityFile | null; replaces: string | null };

export type HistoryAuthor = { name: string; email: string };

/** Where a share proposal stands (delen op verzoek, fase 5): see `ShareProposal`. */
export type ShareState = "open" | "sharing" | "waiting" | "shared" | "conflict" | "failed" | "rejected";
/** Why nothing was shared. Offline is no problem but the state "waiting". `hidden_characters`: the team's note holds a sign BonzaiWork does not let through, invisible or turning the reading direction (`path`, `line`). */
export type ShareProblem = "conflict" | "secret" | "too_large" | "unsafe_path" | "not_clean" | "read_only" | "no_access" | "layer_gone" | "hidden_characters" | "restarted" | "unknown";
/** One note as the card shows it: `path` is in the shared layer, without `_gedeeld/`; `previous` is the team's text now (null: a new note). */
export type ShareNote = { path: string; content: string; previous: string | null; appends: boolean };
export type ShareOutcome = {
  at: number;
  /** The commit in the team's main branch (state "shared"). */
  commit: string | null;
  problem: ShareProblem | null;
  /** The path the problem is about, and for a secret its line. */
  path: string | null;
  line: number | null;
  /** Who changed the note just before (conflict). */
  by: string | null;
  /** Where the user's own versions are now, relative to the werkmap (`Niet gedeeld/<stempel>`); null: nothing was written there. */
  keptIn: string | null;
  /** The outcome came after waiting for a connection, not straight after the click. */
  later: boolean;
};
/**
 * A share proposal (delen op verzoek, fase 5): what the agent offers the team, shown as one card in its own chat
 * and in "Voor jou". What is on the card is what goes: `notes` hold the whole text, and `version` names exactly this.
 */
export type ShareProposal = {
  /** `share_<12 hex>`. */
  id: string;
  projectId: string;
  chatId: string;
  /** The subject in the team's history: the title the agent proposed, not the chat's. */
  title: string;
  /** Empty after a rejection, and 24 hours after the outcome. */
  notes: ShareNote[];
  /** Sent back with the decision; the server refuses (`share_changed`) when it is no longer this proposal's. */
  version: string;
  /** Who it will be shared as; null: not set yet (the decision then fails with `author_missing`). */
  author: HistoryAuthor | null;
  at: number;
  state: ShareState;
  outcome: ShareOutcome | null;
  /** What a proposal in `waiting` waits for (A48): a connection, or the team knowledge that is briefly not there. Null otherwise. */
  waitingFor: "connection" | "layer" | null;
};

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
// Recordings ("Opnames"), members ("Leden") and links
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
    /**
     * A werkmap in the personal brain: `<Mijn agent>/10 Projects/<folder>/` with its hub (contract B1).
     * Errors: invalid_name, name_too_long, project_exists, personal_missing. Without
     * capabilities.brains: unsupported (501).
     */
    create(input: NewProjectInput): Promise<Project>;
    /** First start only: the workspace of Mijn agent at `<default folder>/<name>`. Does not register it. */
    createPersonal(input: NewPersonalInput): Promise<Project>;
    update(projectId: string, patch: ProjectPatch): Promise<Project>;
    setDefaultModel(projectId: string, model: ModelChoice | null): Promise<Project>;
    /**
     * Detaches the project from BonzaiWork; the folder stays on disk. Always brains.unregister first:
     * the shared layer goes (the clone too), also one that is still being fetched.
     */
    remove(projectId: string): Promise<void>;
    summary(projectId: string): Promise<ProjectSummary>;
    usage(projectId: string): Promise<Usage | null>;
    exportUrl(projectId: string): Promise<string | null>;
  };

  chats: {
    list(projectId: string, cursor: string | null): Promise<Page<Chat>>;
    create(projectId: string, input: { model: ModelChoice; title?: string }): Promise<Chat>;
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
    /** Opens the system browser and resolves only when the service confirms sign-in. */
    signInConnection(projectId: string, name: string, options: { signal: AbortSignal; onBrowserOpened: () => void }): Promise<void>;
    runMode(projectId: string): Promise<RunModeState>;
    setRunMode(projectId: string, mode: RunMode): Promise<RunModeState>;
    folders(projectId: string): Promise<string[]>;
    setFolders(projectId: string, folders: string[]): Promise<string[]>;
    files(projectId: string): Promise<ProjectFile[]>;
    /** Text content for a preview; `content` is null for binary or very large files. */
    readFile(projectId: string, path: string, chatId: string | null): Promise<FileContent>;
    audit(projectId: string): Promise<AuditEntry[]>;
  };

  /**
   * Personal connections (docs/bonzaiwork/specs/personal-connections): managed once in My agent, on in every
   * project unless that project turned one off. Every method throws "unsupported" without
   * `capabilities.personalConnections`.
   */
  personalConnections: {
    /** All personal connections as one project sees them: `enabled` is that project's switch, `status` its engine's. */
    list(projectId: string): Promise<Connection[]>;
    add(input: NewConnectionInput): Promise<void>;
    /** Points a personal connection elsewhere for every project; its name and each project's switch stay. */
    update(name: string, input: ConnectionTarget): Promise<void>;
    /** Removes it from every project, with each project's switch for it. */
    remove(name: string): Promise<void>;
    /** Starts a connection that failed again. */
    reconnect(name: string): Promise<void>;
    /** One project's switch. Off removes the tools from that project's chats by their next turn; it signs nobody out. */
    setEnabled(projectId: string, name: string, enabled: boolean): Promise<void>;
    /** The one sign-in, started from My agent's project (`projectId`): it counts for every project. */
    signIn(projectId: string, name: string, options: { signal: AbortSignal; onBrowserOpened: () => void }): Promise<void>;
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
    list(): Promise<BrainList>;
    /** Checks the link and access before cloning ("Verbinding testen"). */
    checkRemote(url: string, kind: BrainKind): Promise<RemoteCheck>;
    /** Stores an unknown host after the user compared its fingerprint. */
    trustHost(url: string, fingerprints: string[], kind: BrainKind): Promise<void>;
    /**
     * G96: trusts the new key of the server of a brain whose status is `host_changed`, with exactly the `offered` the
     * app showed. Errors: brain_not_found, invalid_body.
     */
    confirmHostKey(projectId: string, fingerprints: string[]): Promise<HostKeyAnswer>;
    /**
     * "Gedeelde laag toevoegen": the server fetches the team's brain into its own folder and links it
     * to this project when done. Same jobId while one runs for this project.
     * Errors: link_*, workspace_not_found, personal_missing, not_a_project_folder, already_shared.
     */
    addShared(projectId: string, url: string): Promise<{ jobId: string }>;
    /**
     * Waits for the job; `signal` stops the waiting (the dialog was closed), not the job.
     * 404 job_not_found: interrupted (the server restarted).
     */
    job(jobId: string, signal?: AbortSignal): Promise<CloneJob>;
    /** Makes Mijn agent the personal brain, in its folder. A project gets a shared layer through `addShared`. */
    register(projectId: string): Promise<BrainStatus>;
    /** personal: refused. project: the shared layer goes (the clone is deleted); the project and the werkmap stay. */
    unregister(projectId: string): Promise<void>;
    /** Other brains this project consults without asking (plan §5.2); the server answers for them. */
    reads(projectId: string): Promise<string[]>;
    setReads(projectId: string, brains: string[]): Promise<string[]>;
    /**
     * Before a turn: updates (at most ~5 s). `waited`: "updated", or "fetched" (another chat runs:
     * only looked), or "timeout" (it goes on in the background). `status` says whether it worked
     * (offline, conflict, …): the project's shared layer; for Mijn agent itself the personal brain;
     * else null.
     */
    prepare(projectId: string, chatId: string): Promise<{ waited: "updated" | "fetched" | "timeout"; status: BrainStatus | null }>;
    share(projectId: string): Promise<BrainStatus>;
    /** For a project: `own` or `shared` (the default); for the personal brain `layer` does nothing. */
    history(projectId: string, layer?: BrainHistoryLayer): Promise<BrainHistoryEntry[]>;
    keepMineApart(projectId: string): Promise<BrainStatus>;
    /** "Laat de AI het samenvoegen": both versions go into the notes; `prompt` starts the chat that merges them. */
    mergeWithAi(projectId: string): Promise<{ prompt: string | null; status: BrainStatus }>;
    repair(projectId: string): Promise<BrainStatus>;
    attachRemote(projectId: string, url: string): Promise<BrainStatus>;
    /** With a path: "Zet deze notitie terug"; without: "Draai deze beurt terug". */
    restore(projectId: string, commit: string, path: string | null): Promise<BrainStatus>;
    /**
     * Fase 6 (H3): one note of the shared layer back to its version before `commit`; the team gets it. `seen`: the top
     * entry of the shared history the app showed. Errors: note_changed, would_remove, commit_not_found, not_shared and
     * those of sharing a to-do (offline, author_missing, refused_*, share_failed, …).
     */
    restoreShared(projectId: string, input: { commit: string; path: string; seen: string }): Promise<{ commit: string }>;
    author(): Promise<{ author: HistoryAuthor | null }>;
    setAuthor(author: HistoryAuthor): Promise<void>;
    proposals(): Promise<PreferenceProposal[]>;
    /** Open, busy and waiting share proposals, plus what ended in the last 24 hours; of all chats. */
    shares(): Promise<ShareProposal[]>;
    /**
     * Accept or reject a share proposal; waits until sharing is done (at most ~3 min) and gives the outcome
     * (also a conflict, a failure or "waiting": those are outcomes, not errors). Errors: invalid_decision,
     * version_missing, proposal_not_found (also: replaced), share_changed (also: the author changed; the version covers it), share_decided, author_missing, read_only.
     */
    decideShare(shareId: string, decision: "accept" | "reject", version: string): Promise<ShareProposal>;
    /** The BonzaiWork-onderdelen: what counts in every project now (brein-harnas-plan). */
    harness(): Promise<HarnessInfo>;
    /** "Overal gebruiken": a project's skill goes to Mijn agent; with `move` it leaves the project. */
    adoptSkill(personalId: string, fromProjectId: string, name: string, move: boolean): Promise<void>;
    savePersonalSkill(personalId: string, input: { name: string; description: string; content: string }): Promise<void>;
    removePersonalSkill(personalId: string, name: string): Promise<void>;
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
  AgentRound, CleanupCandidate, ConnectorStatus, DayClose, DayItem, DoneEntry, SentEntry, DayPlan, Focus, Meeting, StartHere, StartReason, TodaySettings, Todo, TodoLayer, TodayView, UpcomingBucket, UpcomingRow,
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
  /** A new to-do in the own list: a project's (`projectId`) or, with null, Mijn agent's. Never in the team's list. */
  addTodo(input: { text: string; projectId: string | null; due: string | null }): Promise<Todo>;
  setDone(todoId: string, done: boolean): Promise<void>;
  /**
   * "Delen met het team" (fase 6, T5), step one: the line exactly as it would go into the team's `taken.md` (box, text,
   * owner, date), and a version of it. Refusals: not_own, no_project, no_layer, refused_too_long, refused_content,
   * refused_secret, refused_hidden_characters.
   */
  shareTodoPreview(todoId: string): Promise<{ line: string; version: string }>;
  /** Step two, after the confirmation: the answer is the team's to-do, with a new id. `todo_changed` when the line is no longer `version`. */
  shareTodo(todoId: string, version: string): Promise<Todo>;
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
    /** The whole body of the answer, for a code that carries more (`host_key_mismatch { offered }`). */
    readonly data: unknown = null,
  ) {
    super(message);
    this.name = "BackendError";
  }
}
