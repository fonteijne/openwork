import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, readdir, readFile, readlink, rm, stat, symlink, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { SHARED_LAYER_MESSAGES, TEAM_ACTION_TITLES } from "@bonzaiwork/policy";

import { GitError, type Git, type GitRunOptions } from "./git.ts";
import { applyTemplate } from "./template.ts";
import { fetchProblemMessage, remoteProblemMessage, SYNC_MESSAGES } from "./messages.ts";
import { scanForSecrets, type SecretHit } from "./secrets.ts";
import { classifyGitError, type HostKeys, type RemoteProblem } from "./ssh.ts";
import { plainFolder, plainPart, readPlainFile, replaceFile, writeNewFile, writeNewTree } from "./plain-fs.ts";
import { blobId, noteOutcome, notesProblems, secretIn, SHARE_LIMITS, type CheckedNote, type ShareFailure, type ShareNote, type ShareProblem } from "./share.ts";
import { KEPT_FOLDER, keptPaths, normalPath, pathKey, personalExcludes, personalRefuses, refusedForKind, unsafePath, withLocalExcludes, type Refusal } from "./trust.ts";

/**
 * One brain's synchronisation (plan §2, §4). Git work for a brain never overlaps; every operation
 * waits for the previous one. The AI never runs git; this does.
 *
 * Two kinds (delen-op-verzoek fase 3, contract B6):
 * - `personal`: the Mijn agent folder. Recorded per turn, and shared by itself when it has its own
 *   private remote (F3); its conflicts are the user's own.
 * - `shared`: the shared layer of a project, a clone in BonzaiWork's own folder that only
 *   receives. It is fetched and fast-forwarded, never recorded in and never sent from; the one
 *   exception is setting up an empty repository with the template (`clone`, B9). Everything the
 *   team recorded is in it (delen-op-verzoek fase 4, D6): the context layer (context-layer.ts)
 *   links only text out of it into the werkmap, and a link of the team never lands as a link
 *   (`core.symlinks=false`).
 */
export type BrainKind = "shared" | "personal";
export type BrainState = "synced" | "syncing" | "behind" | "ahead" | "offline" | "conflict" | "read_only" | "local_only" | "error";

/** What BonzaiWork keeps per brain (userData/bonzaiwork/brains.json, never in the repo). */
export type BrainRecord = {
  /** Workspace id: of Mijn agent (personal), or of the project's werkmap (project). Key in brains.json, reads, routines, the app's projectId. */
  id: string;
  /** personal: recorded per turn, own remote optional (F3). shared: the project's shared layer, a clone that only receives. */
  kind: BrainKind;
  /** The git work tree. personal: the Mijn agent folder. shared: `<stateDir>/shared/<id>`, never a workspace, no chat runs in it. Never overwritten. */
  path: string;
  /** personal: `<stateDir>/history/<id>.git` (plan §5.1.1); shared: null (`<path>/.git`). */
  gitDir: string | null;
  /** SSH form; shared: always set. personal: null is history only, nothing is ever sent (local_only). */
  remote: string | null;
  branch: string;
  /** origin/<branch> at the last successful sync: must stay an ancestor of HEAD (plan §7.4, laag 2). */
  lastSyncedRemote: string | null;
  lastSyncAt: number | null;
  /** The .git/config BonzaiWork expects (plan §7.4, laag 4). */
  gitConfig: string | null;
  /** Personal brain: folders the AI never reads or changes (plan §5.1.1); shared: []. */
  excluded: string[];
};

/** Why a new file of the personal brain stays on this computer: not Markdown, or over the size limit. */
export type Unshared = { path: string; reason: "not_markdown" | "too_large" };

/** A project (the shared layer) is only ever synced, syncing, behind, offline or error. */
export type BrainStatus = {
  kind: BrainKind;
  state: BrainState;
  remote: string | null;
  branch: string;
  ahead: number;
  behind: number;
  lastSyncAt: number | null;
  conflictFiles: string[];
  /** Who made the other change in a conflict. */
  conflictBy: string | null;
  /** Both versions are in the conflict files for a chat to merge ("Laat de AI het samenvoegen"). */
  merging: boolean;
  /** Dutch; the English git/ssh text only goes to the log. */
  error: string | null;
  /**
   * The error is about what BonzaiWork guards (`.git/config`, the remote, the branch, the
   * history): "Herstellen" puts it back. Any other error is retried with "Opnieuw proberen".
   */
  repairable: boolean;
  /** The error is in the notes themselves (a secret): a chat can fix it. */
  fixInNotes: boolean;
  /** New files that were not shared by themselves (plan §4.3). */
  unshared: Unshared[];
  /**
   * The code of `error` (fase 7, B1.3): the app chooses its own sentence by it, with `errorData` in its places; `error`
   * stays the server's sentence, for a code the app does not know. Null when there is no error.
   */
  errorCode: StatusErrorCode | null;
  /** What the sentence of `errorCode` is about (per code in docs/bonzaiwork/frontend-contract.md); null without. */
  errorData: StatusErrorData | null;
  /** Advice that blocks nothing (copies kept apart, a revert that could not be done), as codes (fase 7, B1.3): the app makes the sentence. */
  notices: StatusNotice[];
  /** Personal brain: folders the AI does not open. */
  excluded: string[];
};

export type Author = { name: string; email: string };

/**
 * Why a brain's status reports a problem (fase 7, B1.3). A problem of the connection is its `RemoteProblem`; the rest
 * is about the brain itself. One code per sentence of `SYNC_MESSAGES` and `remoteProblemMessage`.
 */
export type StatusErrorCode =
  | RemoteProblem
  | "config_changed" | "remote_changed" | "branch_changed" | "history_rewritten"
  | "conflict" | "merging" | "merge_unfinished" | "secret"
  | "local_changes" | "not_a_file"
  | "incoming_refused" | "incoming_too_large" | "incoming_over_local"
  | "keep_failed" | "keep_too_much" | "keep_unsafe_name" | "keep_folder_in_place";

/** An amount of files and bytes (`keep_too_much`). */
export type StatusAmount = { files: number; bytes: number };

/** The data of an `errorCode`; only what that code's sentence names is there. */
export type StatusErrorData = {
  /** `secret`: every file with something that looks like a password or key (the kind and the line are in `error` and the log). */
  secrets?: Array<{ path: string }>;
  /** `local_changes`, `not_a_file`: every file the update waits on. */
  paths?: string[];
  /** `incoming_refused`, `incoming_too_large`, `incoming_over_local`, `keep_unsafe_name`, `keep_folder_in_place`. */
  path?: string;
  /** `incoming_refused`: what came in (`Refusal` of trust.ts). */
  refusal?: Refusal;
  /** `merge_unfinished`: how many notes still hold two versions. */
  count?: number;
  /** `keep_too_much`: what was found, and what is kept at most. */
  found?: StatusAmount;
  limit?: StatusAmount;
  /**
   * `host_changed` (G96): the server's name as known_hosts writes it, the keys it offers now and the keys known for it, each
   * as `ssh-keygen -l` writes a fingerprint. The user confirms one of `offered` with the `host-key` route; nothing else
   * lifts it.
   */
  hostKeys?: HostKeys;
};

/**
 * Advice that blocks nothing, as a code (fase 7, B1.3). `kept_copies`: the personal brain kept copies before going back
 * to the shared version ("Bewaar mijn versie apart"); `kept_shared`: what was changed in a project's shared layer
 * outside BonzaiWork is kept in its werkmap (A28); both with `folder`, relative to the brain or werkmap. `not_restored`,
 * `not_reverted`, `revert_conflict`: a restore or revert in the personal brain that was not done.
 */
export type StatusNotice =
  | { code: "kept_copies" | "kept_shared"; folder: string }
  | { code: "not_restored" | "not_reverted" | "revert_conflict" };

/**
 * What kind of commit a line of the history is (fase 7, B1.5, A9, A34), so that the app makes the line itself from
 * the kind and the note's name (`files`); null: a turn of a chat, a share from a card, or anything else, whose title
 * the app shows as it is.
 * - Personal brain, from the `BonzaiWork-Kind` trailer BonzaiWork writes: `own` (the user's own change outside a chat),
 *   `project_made` (a new project's werkmap), `note_restored` ("Zet deze notitie terug"), `turn_reverted` ("Draai
 *   deze beurt terug").
 * - Shared layer, from the fixed titles of BonzaiWork (what goes to the team is not changed for this): `setup` (an
 *   empty place set up with the template), and the actions without a card (`TEAM_ACTION_TITLES`).
 */
export type HistoryKind = "own" | "project_made" | "note_restored" | "turn_reverted" | "setup" | "todo_done" | "todo_open" | "todo_shared";

/**
 * A line of "Geschiedenis". `title`: the commit's title; for `turn_reverted` the title of the turn that was undone, without
 * the prefix the commit has (`REVERTED_PREFIX`). `files`: what the commit changed. `created`: those of `files` the commit
 * made new (fase 7): there was nothing at that path before it, so restoring a note to before it would remove it
 * (`would_remove`).
 */
export type HistoryEntry = { commit: string; author: string; at: number; title: string; chatId: string | null; files: string[]; created: string[]; kind: HistoryKind | null };

const PERSONAL_KINDS: readonly HistoryKind[] = ["own", "project_made", "note_restored", "turn_reverted"];

/** The kinds of the actions on a shared layer without a card: the keys of `TEAM_ACTION_TITLES`. */
const SHARED_KINDS: readonly (keyof typeof TEAM_ACTION_TITLES)[] = ["todo_done", "todo_open", "todo_shared", "note_restored"];

/** The kind of a commit (`HistoryKind`): in the personal brain only its trailer counts, in a shared layer only a fixed title. */
export function historyKind(input: { title: string; trailer: string | null; receives: boolean }): HistoryKind | null {
  if (!input.receives) return PERSONAL_KINDS.find((kind) => kind === input.trailer) ?? null;
  if (input.title === SETUP_TITLE) return "setup";
  return SHARED_KINDS.find((kind) => TEAM_ACTION_TITLES[kind] === input.title) ?? null;
}

/** A commit BonzaiWork makes in the personal brain outside a chat: its title and its kind (`HistoryKind`). */
export type OwnRecord = { title: string; kind: "own" | "project_made" };

/** The user's own changes since the last turn (Obsidian, Finder, Vandaag). */
const OWN_CHANGES: OwnRecord = { title: "Eigen wijzigingen", kind: "own" };

/** A new project's werkmap (fase 7, A9): its hub, its line in the Index and its instructions. */
export const PROJECT_MADE: OwnRecord = { title: "Project gemaakt", kind: "project_made" };

/** The first commit of an empty place, set up with the template: its fixed title in the team's history. */
const SETUP_TITLE = "Brein ingericht";

/**
 * The start of the title of a commit that undid a turn ("Draai deze beurt terug"): `Teruggedraaid: <title of the turn>`.
 * Only here: the history takes it off again, so the app gets the title of the turn and names the line itself.
 */
const REVERTED_PREFIX = "Teruggedraaid: ";

/** A commit message of the personal brain with its kind as a trailer, after "Via BonzaiWork". */
const ownMessage = (title: string, kind: HistoryKind): string => `${title}\n\nVia BonzaiWork\n\nBonzaiWork-Kind: ${kind}\n`;

/** "Plan" for "10 Projects/Alfa/Plan.md": the name of a note as the user knows it. */
const noteName = (path: string): string => (path.split("/").pop() ?? path).replace(/\.md$/i, "");
/**
 * An entry as the history route gives it (fase 6, H1, U1): `mine` when the commit's e-mail is the set author's, without
 * case; the address itself never goes to the app.
 */
export type BrainHistoryEntry = HistoryEntry & { mine: boolean };

/**
 * A note's version before a commit of the team (`teamVersion`, fase 6 H3): its text, and the team's text now
 * (`current`; `there`: the path is in the team's version now, also when it cannot be read as a note).
 */
export type TeamVersion =
  | { state: "found"; text: string; current: string | null; there: boolean }
  | { state: "commit_not_found" | "changed" | "would_remove" | "too_large" | "not_a_note" | "unreadable" };

export type BrainSyncOptions = {
  git: Git;
  record: BrainRecord;
  author: () => Author;
  save: (record: BrainRecord) => Promise<void>;
  log?: (level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>) => void;
  now?: () => number;
  /** Waits before sharing again after being offline; the last one repeats. */
  retryDelaysMs?: readonly number[];
  sizeLimitBytes?: number;
  platform?: NodeJS.Platform;
  /** True while a chat may write in this folder: background work waits (plan §4.2). */
  busy?: () => Promise<boolean>;
  /**
   * A project's shared layer: the werkmap of its project, where a copy goes of what was changed in
   * the clone outside BonzaiWork before the clone goes back to the team's version (ronde 3, C1).
   * Null: there is none now, and the clone is not put back.
   */
  keepIn?: () => string | null;
  /**
   * A shared layer: what was still called changed right after its clone was made (`checkedOut` of the
   * BrainSync that `clone` returned), when the app starts the layer anew from its record (ronde 5, U5).
   */
  checkedOut?: ReadonlyMap<string, string>;
  /**
   * A shared layer was brought up to the team's version, online (delen-op-verzoek fase 5, D11 step 12): what
   * waited for a connection is tried again. Called inside the brain's queue: never wait on its work there.
   */
  updated?: () => void;
  /** The keys of the server of `remote` when its key changed (`StatusErrorData.hostKeys`, G96); null when it cannot say. */
  hostKeys?: (remote: string) => Promise<HostKeys | null>;
};

/** Plan §7.4: what guard() checks before any git work; only "Herstellen" lifts these. */
const GUARDED = ["config", "remote", "branch", "history"] as const;

/** What is wrong in the brain itself, not in the connection: a fetch that works does not lift it (A5: the one list). */
const LOCAL_CAUSES = [...GUARDED, "secret", "git", "local", "incoming"] as const;

/**
 * The server's key (`host_unknown`, `host_changed`): a fetch that works proves the key is the one confirmed, for the
 * personal brain too, whose other problems of the connection only a push lifts (G96).
 */
const HOST_CAUSES: readonly ErrorCause[] = ["host_unknown", "host_changed"];

/** Why a brain stopped: the connection (`RemoteProblem`), or the brain itself (`LOCAL_CAUSES`). */
type ErrorCause = RemoteProblem | (typeof LOCAL_CAUSES)[number];

const isCause = (causes: readonly ErrorCause[], cause: ErrorCause): boolean => causes.includes(cause);

/** What a problem says: the server's sentence, its code and the data of that code (fase 7, B1.3). */
type Said = { message: string; code: StatusErrorCode; data?: StatusErrorData };

type Problem =
  | ({ kind: "offline" } & Said)
  | ({ kind: "read_only" } & Said)
  | ({ kind: "conflict"; files: string[]; by: string | null; merging?: boolean } & Said)
  | ({ kind: "error"; cause: ErrorCause } & Said);

/** A secret in a problem: the sentence and the files as data. */
const secretSaid = (hits: readonly SecretHit[]): Said => ({
  message: SYNC_MESSAGES.secret(hits), code: "secret", data: { secrets: hits.map((hit) => ({ path: hit.path })) },
});


export type TurnResult = { committed: boolean; shared: boolean; blockedBy?: string };

/**
 * A note for the team (delen-op-verzoek fase 5): its path in the layer, its whole text, and what it builds on; for an
 * action without a card also which lines the rules check (`scope`, fase 6 M3).
 */
export type TeamNote = Pick<ShareNote, "path" | "content" | "base" | "appends"> & Pick<CheckedNote, "scope">;

/** Why a note cannot go where it would go in the team's version now (`teamPaths`). */
export type TeamRefusal = { kind: "near_name"; existing: string } | { kind: "in_the_way" | "ignored" | "not_a_note" | "not_text" | "too_large" };

/** What the team has at a path now: its object (null: nothing), its text, and why a note cannot go there. */
export type TeamPath = { path: string; base: string | null; previous: string | null; refusal: TeamRefusal | null };

/** What `sendToTeam` did. Nothing of it stays in the clone unless it is the team's now (`shared`). */
export type TeamSend =
  | { state: "shared"; commit: string }
  | { state: "waiting" }
  | { state: "conflict"; path: string; by: string | null }
  | ({ state: "failed" } & ShareFailure);

/**
 * What `sendToTeam` sends: the notes, the commit message (the title on the card), the author of the click, the
 * commits sent before in this run without an answer (B7), and what is told a commit before it goes (`sending`).
 */
export type TeamSendInput = { notes: readonly TeamNote[]; message: string; author: Author; sent: readonly string[]; sending: (commit: string) => void };

/** A note as it will be written: its path, its text, and the object git gives that text. */
type Planned = { path: string; content: string; object: string };

const failed = (problem: ShareProblem, path: string | null = null, line: number | null = null): TeamSend => ({ state: "failed", problem, path, line });

/** What a failed fetch or push of a share means for the user (A6, the one conversion): only these reach them as themselves. */
const shareProblemOf = (cause: ErrorCause): ShareProblem => (cause === "read_only" || cause === "no_access" ? cause : "unknown");

/**
 * What a shared layer keeps at most in one go of what was changed in it outside BonzaiWork (ronde 4,
 * S4): more, and nothing is kept and nothing put back, with an error that says so. Never silently
 * lost, and never the disk filled without the user knowing.
 */
export const SHARED_KEEP_LIMITS = { files: 100, bytes: 10 * 1024 * 1024 } as const;

/**
 * The brain's own `info/attributes`: no conversion between what was recorded and what is on disk,
 * whatever a `.gitattributes` says (this file wins over it). A shared layer (ronde 4, S4): otherwise a
 * file could count as changed for ever, and a copy of it would be kept on every update. The personal
 * brain (ronde 5, T1): what lands on disk is what was recorded, whatever a `.gitattributes` of the
 * user's own in the folder asks. Written before anything is checked out, guarded with the config
 * (`guard`) and put back by "Herstellen".
 */
const NO_CONVERSIONS = "* -text -crlf -eol -ident -filter -working-tree-encoding\n";

const CONFLICT_MARKER = /^(<{7}|>{7})( |$)|^={7}$/m;

/** The fixed instruction for "Laat de AI het samenvoegen" (plan §4.5). */
export function mergePrompt(files: readonly string[], by: string | null): string {
  const other = by ?? "een collega";
  return [
    `In dit brein wijzigden jij en ${other} tegelijk dezelfde notities. In deze bestanden staan nu beide versies:`,
    ...files.map((file) => `- \`${file}\``),
    "",
    `Jouw versie staat tussen \`<<<<<<<\` en \`=======\`, die van ${other} tussen \`=======\` en \`>>>>>>>\`.`,
    "Voeg per bestand de twee versies samen tot één goede tekst. Verlies geen informatie: neem alles over wat in een van beide staat. Spreken ze elkaar echt tegen, zet dan beide erin met een korte opmerking.",
    "Haal alle markeringen weg en verander verder niets. Zeg aan het eind in één zin wat je samenvoegde.",
  ].join("\n");
}

const MAX_PUSH_ATTEMPTS = 3;
/** How long a scan of a server whose key changed stays the answer (`hostKeysNow`). */
const HOST_SCAN_KEPT_MS = 60_000;
const DEFAULT_RETRY_DELAYS = [30_000, 120_000, 300_000, 900_000];
const SIZE_LIMIT = 10 * 1024 * 1024;
const SECRET_SCAN_LIMIT = 1024 * 1024;

function splitNul(text: string): string[] {
  return text.split("\0").filter(Boolean);
}

/** What was on disk outside the history before own turns were replayed (`keepOutside`). */
type Outside = { kind: "file"; content: Buffer; mode: number } | { kind: "link"; target: string };

/** A file as git records it: its path and mode. */
type TreeEntry = { path: string; mode: string };

/** An added or changed file of a raw diff, with the object it gets. */
type RawEntry = TreeEntry & { object: string };

/** The added and changed files of a raw diff (`-z --no-renames`), with the mode and object they get. */
function rawEntries(output: string): RawEntry[] {
  const fields = splitNul(output);
  const entries: RawEntry[] = [];
  for (let at = 0; at + 1 < fields.length; at += 2) {
    const [, mode, , object, status] = fields[at].split(" ");
    if (status !== "D" && mode && object) entries.push({ path: fields[at + 1], mode, object });
  }
  return entries;
}

export class BrainSync {
  private record: BrainRecord;
  private readonly git: Git;
  private queue: Promise<unknown> = Promise.resolve();
  private busy = false;
  private problem: Problem | null = null;
  private unshared: Unshared[] = [];
  private notices: StatusNotice[] = [];
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryIndex = 0;
  /** The last scan of the server's keys while its key changed (`hostKeysNow`). */
  private hostScan: { at: number; running: boolean; keys: HostKeys | null } | null = null;
  private disposed = false;

  constructor(private readonly options: BrainSyncOptions) {
    this.record = { ...options.record };
    this.checkedOut = new Map(options.checkedOut ?? []);
    this.git = options.git;
  }

  get id(): string { return this.record.id; }
  get snapshot(): BrainRecord { return { ...this.record }; }

  private get gitDir(): string { return this.record.gitDir ?? join(this.record.path, ".git"); }

  private opts(extra: Partial<GitRunOptions> = {}): GitRunOptions {
    return {
      cwd: this.record.path,
      ...(this.record.gitDir ? { gitDir: this.record.gitDir, workTree: this.record.path } : {}),
      ...extra,
    };
  }

  private run(args: readonly string[], extra?: Partial<GitRunOptions>) { return this.git.run(args, this.opts(extra)); }
  private ok(args: readonly string[], extra?: Partial<GitRunOptions>) { return this.git.ok(args, this.opts(extra)); }

  private log(level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>): void {
    this.options.log?.(level, message, { brain: this.record.id, ...fields });
  }

  private now(): number { return this.options.now?.() ?? Date.now(); }

  private lock<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(async () => {
      this.busy = true;
      try { return await task(); } finally { this.busy = false; }
    });
    this.queue = next.catch(() => undefined);
    return next;
  }

  private async persist(patch: Partial<BrainRecord>): Promise<void> {
    this.record = { ...this.record, ...patch };
    await this.options.save(this.snapshot);
  }

  private async readConfig(): Promise<string | null> {
    return readFile(join(this.gitDir, "config"), "utf8").catch(() => null);
  }

  /** After BonzaiWork itself changed .git/config (clone, `core.symlinks`, repair). */
  private async rememberConfig(): Promise<void> {
    await this.persist({ gitConfig: await this.readConfig() });
  }

  /** A problem only "Herstellen" lifts: guard() stops every git action until then. */
  /** The shared layer of a project: it only receives (contract B6). */
  private get receives(): boolean {
    return this.record.kind === "shared";
  }

  private get repairable(): boolean {
    return this.problem?.kind === "error" && isCause(GUARDED, this.problem.cause);
  }

  private author(): Record<string, string> {
    const { name, email } = this.options.author();
    return { "user.name": name, "user.email": email };
  }

  private fail(cause: RemoteProblem | "git", stderr: string): Problem {
    const problem: Problem = cause === "offline" || cause === "unreachable"
      ? { kind: "offline", code: cause, message: !this.receives ? remoteProblemMessage(cause, this.options.platform) : cause === "offline" ? SHARED_LAYER_MESSAGES.offline : SYNC_MESSAGES.unreachableShared }
      : cause === "read_only"
        ? { kind: "read_only", code: "read_only", message: remoteProblemMessage("read_only", this.options.platform) }
        : { kind: "error", cause, code: cause === "git" ? "unknown" : cause, message: remoteProblemMessage(cause === "git" ? "unknown" : cause, this.options.platform) };
    this.log(problem.kind === "offline" ? "info" : "warn", "brain sync stopped", { cause, stderr: stderr.trim().slice(-500) });
    return problem;
  }

  /**
   * Plan §7.4, lagen 2 en 4: before any git work, `.git/config`, the remote
   * and the branch are what BonzaiWork left. Anything else could run code
   * (filters, includes) or send work elsewhere, so nothing runs.
   */
  private async guard(): Promise<boolean> {
    if (this.repairable) return false;
    const config = await this.readConfig();
    if (this.record.gitConfig !== null && config !== this.record.gitConfig) {
      this.problem = { kind: "error", cause: "config", code: "config_changed", message: SYNC_MESSAGES.configChanged };
      this.log("warn", "brain .git/config changed outside BonzaiWork");
      return false;
    }
    if (await readFile(this.attributesFile, "utf8").catch(() => null) !== NO_CONVERSIONS) {
      this.problem = { kind: "error", cause: "config", code: "config_changed", message: SYNC_MESSAGES.configChanged };
      this.log("warn", "brain info/attributes changed outside BonzaiWork");
      return false;
    }
    if (this.record.remote) {
      const url = await this.run(["remote", "get-url", "origin"]);
      if (url.stdout.trim() !== this.record.remote) {
        this.problem = { kind: "error", cause: "remote", code: "remote_changed", message: SYNC_MESSAGES.remoteChanged };
        return false;
      }
    }
    const head = await this.run(["symbolic-ref", "--short", "-q", "HEAD"]);
    if (head.stdout.trim() !== this.record.branch) {
      this.problem = { kind: "error", cause: "branch", code: "branch_changed", message: SYNC_MESSAGES.branchChanged };
      return false;
    }
    return true;
  }

  private async hasCommit(ref: string): Promise<boolean> {
    return (await this.run(["rev-parse", "--verify", "-q", `${ref}^{commit}`])).exitCode === 0;
  }

  private async revParse(ref: string): Promise<string | null> {
    const result = await this.run(["rev-parse", "--verify", "-q", `${ref}^{commit}`]);
    return result.exitCode === 0 ? result.stdout.trim() : null;
  }

  private async isAncestor(ancestor: string, of: string): Promise<boolean> {
    return (await this.run(["merge-base", "--is-ancestor", ancestor, of])).exitCode === 0;
  }

  private remoteRef(): string { return `refs/remotes/origin/${this.record.branch}`; }

  /** The paths in a commit's tree. */
  private async treePaths(ref: string): Promise<string[]> {
    return splitNul(await this.ok(["ls-tree", "-r", "-z", "--name-only", "--full-tree", ref]));
  }

  /** The files in a commit's tree, with their mode and object. */
  private async treeEntries(ref: string): Promise<RawEntry[]> {
    const entries: RawEntry[] = [];
    for (const entry of splitNul(await this.ok(["ls-tree", "-r", "-z", "--full-tree", ref]))) {
      const match = /^(\d+) \w+ ([0-9a-f]+)\t(.+)$/s.exec(entry);
      if (match) entries.push({ path: match[3], mode: match[1], object: match[2] });
    }
    return entries;
  }

  /** The rule of the personal brain (`personalRefuses`) with the folders the user excluded on this device. */
  private refuses(path: string, mode: string): Refusal | null {
    return personalRefuses(path, mode, this.record.excluded);
  }

  private get excludeFile(): string { return join(this.gitDir, "info", "exclude"); }

  /**
   * Which new files git lists. The personal brain: only BonzaiWork's own rules (`info/exclude`), never a
   * `.gitignore` at any depth, of the user, the AI or the repository (W2): such a file weighs more for git
   * than `info/exclude` and could bring an excluded folder back or hold notes back. (The user's global
   * ignore file weighs less, and every path already has a rule there.) A shared layer: as git sees it.
   */
  private untrackedFiles(): Promise<string> {
    return this.ok(["ls-files", "-z", "--others", ...(this.receives ? ["--exclude-standard"] : [`--exclude-from=${this.excludeFile}`])]);
  }

  private async writeLocalExcludes(): Promise<void> {
    const file = this.excludeFile;
    await mkdir(dirname(file), { recursive: true });
    const extra = this.record.kind === "personal" ? personalExcludes(this.record.excluded) : [];
    await writeFile(file, withLocalExcludes(await readFile(file, "utf8").catch(() => ""), extra));
  }

  private get attributesFile(): string { return join(this.gitDir, "info", "attributes"); }

  /** What is on disk is what was recorded, byte for byte (`NO_CONVERSIONS`). */
  private async writeAttributes(): Promise<void> {
    await mkdir(dirname(this.attributesFile), { recursive: true });
    await writeFile(this.attributesFile, NO_CONVERSIONS);
  }

  /** What was changed in the work tree since the last commit, and the new files git does not ignore. */
  private async localChanges(): Promise<{ changed: string[]; untracked: string[] }> {
    return {
      changed: await this.hasCommit("HEAD") ? splitNul(await this.ok(["diff", "--name-only", "-z", "HEAD"])) : [],
      untracked: splitNul(await this.untrackedFiles()),
    };
  }

  /**
   * A shared layer: what git still calls changed right after the clone was put to the team's version,
   * with what was on disk then (ronde 4, S4). That is no work of the user's but what this disk cannot
   * hold as recorded (two names the disk sees as one, on macOS or Windows): it is not kept again on
   * every update, as long as it stays as it was. In memory only; after a restart one copy can be kept.
   */
  private checkedOut: Map<string, string>;

  /** What `checkedOut` holds now, to start the same shared layer anew without losing it (`BrainSyncOptions.checkedOut`). */
  get checkout(): ReadonlyMap<string, string> { return new Map(this.checkedOut); }

  private async fingerprint(path: string): Promise<string> {
    const content = await readPlainFile(this.record.path, path.split("/"));
    return content ? createHash("sha256").update(content).digest("hex") : "-";
  }

  private async rememberCheckout(): Promise<void> {
    const { changed } = await this.localChanges();
    this.checkedOut = new Map(await Promise.all(changed.map(async (path): Promise<[string, string]> => [path, await this.fingerprint(path)])));
    if (changed.length) this.log("warn", "shared layer differs from the team's version right after it was put back", { count: changed.length });
  }

  /** The changed files of a shared layer, without what was so right after the last checkout and still is (`checkedOut`). */
  private async changedSinceCheckout(): Promise<string[]> {
    const changed: string[] = [];
    for (const path of (await this.localChanges()).changed) {
      if (this.checkedOut.get(path) !== await this.fingerprint(path)) changed.push(path);
    }
    return changed;
  }

  /** Excluded folders of a personal brain; their files leave the history from now on, not the folder. */
  setExcluded(folders: readonly string[]): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.receives) return this.statusNow();
      // Plain folder names only: no glob, no `:` magic, no `.` or `..` part (that is the whole brain,
      // review #5; `normalPath`); and git reads them literally.
      const excluded = [...new Set(folders.map((folder) => folder.trim().replace(/^\/+|\/+$/g, "")).filter((folder) => normalPath(folder) && !/[*?[\]:\\]/.test(folder) && !unsafePath(folder)))].sort();
      await this.persist({ excluded });
      await this.writeLocalExcludes();
      for (const folder of excluded) await this.run(["--literal-pathspecs", "rm", "-r", "-q", "--cached", "--ignore-unmatch", "--", folder]);
      // The rule decides last (F1): also what is there in another spelling of an excluded folder leaves the history, never the disk.
      await this.keepRefusedOut();
      if (await this.hasCommit("HEAD") && (await this.run(["diff", "--cached", "--quiet"])).exitCode === 1) {
        await this.ok(["commit", "-q", "--no-verify", "-m", "Mappen uitgesloten\n\nVia BonzaiWork"], { config: this.author() });
      }
      return this.statusNow();
    });
  }

  // --- recording --------------------------------------------------------------

  /**
   * Stages what goes along by itself (plan §4.3): changed or deleted files
   * that were shared already, and new Markdown. Other new files and files
   * over the size limit are reported, never staged; `include` names new files
   * that go along anyway (the template BonzaiWork just wrote). In the personal
   * brain the rule decides last (`keepRefusedOut`).
   */
  private async stage(include: ReadonlySet<string> = new Set()): Promise<{ staged: boolean; secrets?: SecretHit[] }> {
    const limit = this.options.sizeLimitBytes ?? SIZE_LIMIT;
    const tracked = splitNul(await this.ok(["ls-files", "-z", "--modified", "--deleted"]));
    const untrackedFiles = splitNul(await this.untrackedFiles());
    const unshared: Unshared[] = [];
    const add: string[] = [];
    const tooLarge = async (path: string) => {
      const info = await stat(join(this.record.path, path)).catch(() => null);
      return info !== null && info.size > limit;
    };
    for (const path of [...new Set(tracked)]) {
      if (await tooLarge(path)) unshared.push({ path, reason: "too_large" });
      else add.push(path);
    }
    for (const path of untrackedFiles) {
      if (!/\.md$/i.test(path) && !include.has(path)) unshared.push({ path, reason: "not_markdown" });
      else if (await tooLarge(path)) unshared.push({ path, reason: "too_large" });
      else add.push(path);
    }
    if (add.length) {
      // Exactly these paths, also where an ignore file would hold one back (`-f`): what is listed was chosen above.
      await this.ok(["--literal-pathspecs", "add", "-A", "-f", "--pathspec-from-file=-", "--pathspec-file-nul"], { input: `${add.join("\0")}\0` });
    }
    if (!this.receives) await this.keepRefusedOut();
    this.unshared = unshared;
    const staged = splitNul(await this.ok(["diff", "--cached", "--name-only", "-z", "--diff-filter=AM"]));
    const files = await Promise.all(staged.map(async (path) => {
      const size = Number((await this.run(["cat-file", "-s", `:${path}`])).stdout.trim());
      const content = size <= SECRET_SCAN_LIMIT ? (await this.run(["show", `:${path}`])).stdout : null;
      return { path, content };
    }));
    const secrets = scanForSecrets(files);
    if (secrets.length) {
      await this.run(["reset", "-q"]);
      return { staged: false, secrets };
    }
    return { staged: (await this.run(["diff", "--cached", "--quiet"])).exitCode === 1 };
  }

  /**
   * The personal brain records only what its rule lets through (`personalRefuses`, the same rule as for
   * what it takes in), whatever git staged: what it refuses leaves the index, never the disk. A file in
   * a folder of the engine, also one shared before, leaves the history from now on and stays here as it
   * is (fase 4, ronde 5 of the regie). A note shared before that is now a link here keeps its shared
   * version (`refusedForKind`).
   */
  private async keepRefusedOut(): Promise<void> {
    const refused: Array<{ path: string; refusal: Refusal }> = [];
    for (const line of splitNul(await this.ok(["ls-files", "-z", "--stage"]))) {
      const match = /^(\d+) [0-9a-f]+ 0\t(.+)$/s.exec(line);
      const refusal = match ? this.refuses(match[2], match[1]) : null;
      if (match && refusal) refused.push({ path: match[2], refusal });
    }
    if (!refused.length) return;
    const shared = new Set<string>();
    if (refused.some((found) => refusedForKind(found.refusal)) && await this.hasCommit("HEAD")) {
      for (const entry of await this.treeEntries("HEAD")) if (!this.refuses(entry.path, entry.mode)) shared.add(entry.path);
    }
    const back = refused.filter((found) => refusedForKind(found.refusal) && shared.has(found.path)).map((found) => found.path);
    const out = refused.filter((found) => !back.includes(found.path)).map((found) => found.path);
    if (back.length) await this.ok(["--literal-pathspecs", "reset", "-q", "--pathspec-from-file=-", "--pathspec-file-nul"], { input: `${back.join("\0")}\0` });
    if (out.length) await this.ok(["--literal-pathspecs", "rm", "-q", "--cached", "--pathspec-from-file=-", "--pathspec-file-nul"], { input: `${out.join("\0")}\0` });
    this.log("info", "personal brain keeps files out of its history", { files: refused.map((found) => `${found.path} (${found.refusal})`) });
  }

  private async commit(message: string, include: readonly string[] = []): Promise<{ committed: boolean; blockedBy?: string }> {
    this.notices = [];
    const { staged, secrets } = await this.stage(new Set(include));
    if (secrets?.length) {
      this.problem = { kind: "error", cause: "secret", ...secretSaid(secrets) };
      return { committed: false, blockedBy: secrets[0].path };
    }
    // The checks passed: an earlier block is over, also when the fix left nothing new to record
    // (the file was put back or removed), or the brain stays stopped on a solved problem (#23).
    if (this.problem?.kind === "error" && this.problem.cause === "secret") this.problem = null;
    if (!staged) return { committed: false };
    await this.ok(["commit", "-q", "--no-verify", "-F", "-"], { input: message, config: this.author() });
    return { committed: true };
  }

  /** The user's own changes since the last turn (Obsidian, Finder), in a commit of their own. */
  private commitOwn(record: OwnRecord = OWN_CHANGES): Promise<{ committed: boolean; blockedBy?: string }> {
    return this.commit(ownMessage(record.title, record.kind));
  }

  // --- updating ---------------------------------------------------------------

  private async fetch(): Promise<boolean> {
    const result = await this.run(["fetch", "--quiet", "--no-tags", "origin", `+refs/heads/${this.record.branch}:${this.remoteRef()}`], { timeoutMs: 30_000 });
    // A remote without commits yet has no branch to fetch.
    if ((result.exitCode === 0 && !result.timedOut) || /couldn't find remote ref/i.test(result.stderr)) {
      // A shared layer reached its team: a problem of the connection is over (B1). What is wrong here stays.
      if (this.receives && (this.problem?.kind === "read_only" || (this.problem?.kind === "error" && !isCause(LOCAL_CAUSES, this.problem.cause)))) this.problem = null;
      if (this.problem?.kind === "error" && isCause(HOST_CAUSES, this.problem.cause)) this.problem = null;
      return true;
    }
    this.problem = this.fail(classifyGitError(result.stderr, result.timedOut), result.stderr);
    if (this.problem.kind === "offline") this.scheduleRetry();
    return false;
  }

  private async integrate(): Promise<void> {
    const remote = await this.revParse(this.remoteRef());
    if (!remote) return;
    // Plan §7.4, laag 2: what was shared before must still be in what is shared now.
    const last = this.record.lastSyncedRemote;
    if (last && last !== remote && !await this.isAncestor(last, remote)) {
      this.problem = { kind: "error", cause: "history", code: "history_rewritten", message: SYNC_MESSAGES.historyRewritten };
      this.log("warn", "brain remote history was rewritten", { last, remote });
      return;
    }
    if (this.problem?.kind === "error" && (this.problem.cause === "local" || this.problem.cause === "incoming")) this.problem = null;
    const head = await this.revParse("HEAD");
    // The shared layer has nothing of the user's: a change, a new file or a commit made in it
    // outside BonzaiWork (in Obsidian through `_gedeeld`) goes back to the team's version, and
    // nothing is ever sent. Never silently (D4, C1): a copy goes to `<werkmap>/_bewaard/<stamp>/`
    // first; without it the clone is not put back. Afterwards the clone is exactly the team's (C3).
    if (this.receives) {
      const { untracked } = await this.localChanges();
      const changed = await this.changedSinceCheckout();
      if (head !== remote || changed.length || untracked.length) {
        const own = head && !await this.isAncestor(head, remote) ? await this.ownCommitPaths(remote) : [];
        if (!await this.keepShared([...changed, ...untracked, ...own])) return;
        const reset = await this.run(["reset", "-q", "--hard", this.remoteRef()]);
        if (reset.exitCode !== 0) {
          this.problem = this.fail("git", reset.stderr);
          return;
        }
        if (!await this.cleanShared(untracked)) return;
        await this.rememberCheckout();
      }
      await this.persist({ lastSyncedRemote: remote });
      return;
    }
    // Changes that were not recorded (alleen-lezen, or too large): never stashed and popped, which
    // can leave a half-merged folder that says "bijgewerkt" (review #5).
    const unrecorded = head ? splitNul(await this.ok(["diff", "--name-only", "-z", "HEAD"])) : [];
    if (head && await this.isAncestor(remote, head)) {
      await this.persist({ lastSyncedRemote: remote });
      return;
    }
    if (!await this.incomingAllowed(head, remote)) return;
    if (!head || await this.isAncestor(head, remote)) {
      const merged = await this.run(["merge", "--ff-only", "-q", this.remoteRef()]);
      if (merged.exitCode !== 0) {
        // Git refuses to overwrite a changed file and names it, in a list or, without a commit yet, in one line
        // (F5); nothing in the folder changed.
        const named = merged.stderr.split("\n").flatMap((line) => /^\t/.test(line) ? [line.trim()] : /^error: Untracked working tree file '(.+)' would be overwritten/.exec(line)?.slice(1) ?? []);
        this.problem = { kind: "error", cause: "local", ...await this.waitsOn(named.length ? named : unrecorded) };
        this.log("info", "brain update waits for local changes", { files: named });
        return;
      }
      await this.persist({ lastSyncedRemote: remote });
      return;
    }
    if (unrecorded.length) {
      this.problem = { kind: "error", cause: "local", ...await this.waitsOn(unrecorded) };
      return;
    }
    // Replaying the own turns writes over, and an abort removes, what they touched that is now outside the
    // history (F2): an excluded note, a skill an older version shared. It is put back as it was, whatever happens.
    const outside = await this.keepOutside(remote);
    try {
      const rebased = await this.run(["rebase", "-q", this.remoteRef()], { config: this.author() });
      if (rebased.exitCode !== 0) {
        const files = await this.conflictFiles();
        const by = await this.lastAuthor(files);
        await this.run(["rebase", "--abort"]);
        this.problem = { kind: "conflict", code: "conflict", message: SYNC_MESSAGES.conflict, files, by };
        this.log("info", "brain update needs the user", { files });
        return;
      }
    } finally {
      await this.putBackOutside(outside);
    }
    await this.persist({ lastSyncedRemote: remote });
  }

  /**
   * What the own turns that were not sent yet (`HEAD` not in `remote`) touched and that is on disk now but
   * not in the history (F2): the bytes and mode of a regular file, or where a link points, read without
   * following a link. Replaying those turns would write over it or remove it; `putBackOutside` puts it back.
   */
  private async keepOutside(remote: string): Promise<Map<string, Outside>> {
    const kept = new Map<string, Outside>();
    const own = await this.ok(["rev-list", "HEAD", "--not", remote]);
    if (!own.trim()) return kept;
    const touched = new Set(splitNul(await this.ok(["diff-tree", "--stdin", "-r", "-m", "-z", "--root", "--no-renames", "--no-commit-id", "--name-only"], { input: own })));
    const tracked = new Set(splitNul(await this.ok(["ls-files", "-z"])));
    for (const path of touched) {
      if (tracked.has(path)) continue;
      const parts = path.split("/");
      const info = await lstat(join(this.record.path, ...parts)).catch(() => null);
      if (info?.isSymbolicLink()) {
        kept.set(path, { kind: "link", target: await readlink(join(this.record.path, ...parts)) });
      } else if (info?.isFile()) {
        const content = await readPlainFile(this.record.path, parts);
        if (content) kept.set(path, { kind: "file", content, mode: info.mode & 0o777 });
        else this.log("warn", "a file outside the history could not be kept before an update", { path });
      }
    }
    if (kept.size) this.log("info", "files outside the history kept before replaying own turns", { count: kept.size });
    return kept;
  }

  /**
   * Puts back what `keepOutside` kept, exactly, where it differs now: never through a link (a link in the way
   * goes itself, a folder on the way must be a real folder), never over a folder, and never over a file the
   * history follows now: on a disk that does not tell case apart (git's own `core.ignorecase`) also in another
   * spelling (`pathKey`), since that file just came in from the other side (Z2); on one that does, only the
   * same name, since another spelling is another file (R3).
   */
  private async putBackOutside(kept: ReadonlyMap<string, Outside>): Promise<void> {
    if (!kept.size) return;
    // Never a throw here (it runs in a `finally`): without the list, everything is put back as before.
    const listed = await this.run(["ls-files", "-z"]);
    const caseBlind = (await this.run(["config", "--bool", "core.ignorecase"])).stdout.trim() === "true";
    const key = (path: string) => caseBlind ? pathKey(path) : path;
    const tracked = new Set(listed.exitCode === 0 ? splitNul(listed.stdout).map(key) : []);
    for (const [path, outside] of kept) {
      if (tracked.has(key(path))) {
        this.log("warn", "a file outside the history was not put back after an update: the history follows it now", { path });
        continue;
      }
      try {
        const parts = path.split("/");
        let folder = this.record.path;
        for (const part of parts.slice(0, -1)) {
          folder = join(folder, part);
          if (await plainFolder(folder) !== "ok") throw new Error("a folder on the way is not a folder");
        }
        const target = join(folder, parts[parts.length - 1]);
        const now = await lstat(target).catch(() => null);
        if (outside.kind === "link") {
          if (now?.isSymbolicLink() && await readlink(target) === outside.target) continue;
        } else if (now?.isFile() && (now.mode & 0o777) === outside.mode) {
          const content = await readPlainFile(this.record.path, parts);
          if (content?.equals(outside.content)) continue;
        }
        if (now?.isDirectory()) throw new Error("a folder is in the way");
        if (now) await unlink(target);
        if (outside.kind === "link") await symlink(outside.target, target);
        else {
          await writeNewFile(target, outside.content);
          await chmod(target, outside.mode);
        }
      } catch (error) {
        this.log("error", "a file outside the history could not be put back after an update", { path, error: String(error) });
      }
    }
  }

  /**
   * The personal brain takes in from its own repository only what its rule lets through
   * (`personalRefuses`, the same rule as for what it shares), checked before any merge (W1): every commit
   * on the way, against each of its parents (also a merge of the other side's, with any number of
   * parents; a root against nothing), so that nothing the rule refuses ever enters the history, not even
   * for one commit that a later one takes out again. The whole tree that comes in only without a shared
   * history (Z1): with one, what no commit on the way added or changed is in every shared stand as it is
   * in the tree that comes in, and the merge leaves such a file as it is here; refusing it would stop the
   * brain on what was in its own history already (a note of a folder excluded after it was shared).
   * A folder the user excluded on this device goes by what lands here (`landing`): nothing new comes in
   * there and nothing there is overwritten; what came and went again on the way changes nothing here.
   * Found: nothing is merged, and the brain stops with a sentence that names the path. Nor does anything
   * land on a file of this computer that is not in the history (one in an excluded folder): git would
   * write over it without asking.
   *
   * `way` is how the remote's version comes on disk. "merge": merged, fast-forwarded or with the own turns
   * replayed on it (a fast-forward lands everything that differs, and each of those a commit on the way
   * changed). "whole": put on disk as a whole ("Bewaar mijn versie apart", R1): everything that differs from
   * `head` lands, also what no commit on the way touched, and git writes over any file there that is not in
   * the history, also one it does not ignore.
   */
  private async incomingAllowed(head: string | null, remote: string, way: "merge" | "whole" = "merge"): Promise<boolean> {
    const commits = await this.ok(["rev-list", remote, ...(head ? ["--not", head] : [])]);
    const changes = rawEntries(commits.trim() ? await this.ok(["diff-tree", "--stdin", "-r", "-m", "-z", "--root", "--no-renames", "--no-commit-id"], { input: commits }) : "");
    const { landing, written } = await this.landing(head, remote, changes, way);
    const found = await this.refusedIncoming(head, remote, changes, landing);
    if (found) {
      const limitBytes = this.options.sizeLimitBytes ?? SIZE_LIMIT;
      const said: Said = found.refusal === "too_large"
        ? { code: "incoming_too_large", message: SYNC_MESSAGES.incomingTooLarge(found.path, limitBytes), data: { path: found.path } }
        : { code: "incoming_refused", message: SYNC_MESSAGES.incomingRefused(found.path, found.refusal), data: { path: found.path, refusal: found.refusal } };
      this.problem = { kind: "error", cause: "incoming", ...said };
      this.log("warn", "personal brain did not take in what came from its repository", { path: found.path, refusal: found.refusal });
      return false;
    }
    const local = await this.landsOnUnshared(written, way);
    if (local) {
      this.problem = { kind: "error", cause: "incoming", code: "incoming_over_local", message: SYNC_MESSAGES.incomingOverLocal(local), data: { path: local } };
      this.log("warn", "personal brain did not take in what would land on an unshared file", { path: local });
      return false;
    }
    return true;
  }

  /**
   * The files the merge writes from what comes in (`landing`): what differs from `head` in the tree that comes
   * in and was added or changed by a commit on the way (`changes`). What differs and no commit on the way
   * touched, the own turns changed: the merge keeps the own version. Replaying them writes it for a moment all
   * the same (`written`); a file or link there that is outside the history, `keepOutside` puts back as it was.
   * Put on disk as a whole (`way` "whole"), everything that differs lands and is written.
   */
  private async landing(head: string | null, remote: string, changes: readonly RawEntry[], way: "merge" | "whole"): Promise<{ landing: RawEntry[]; written: RawEntry[] }> {
    if (!head) {
      const tree = await this.treeEntries(remote);
      return { landing: tree, written: tree };
    }
    const changed = new Set(changes.map((entry) => entry.path));
    const differs = rawEntries(await this.ok(["diff-tree", "-r", "-z", "--no-renames", "--no-commit-id", head, remote]));
    if (way === "whole") return { landing: differs, written: differs };
    const landing = differs.filter((entry) => changed.has(entry.path));
    const written = [...landing];
    for (const entry of differs) {
      if (changed.has(entry.path)) continue;
      const info = await lstat(join(this.record.path, ...entry.path.split("/"))).catch(() => null);
      if (!info?.isFile() && !info?.isSymbolicLink()) written.push(entry);
    }
    return { landing, written };
  }

  /**
   * What lands is checked too (`landing`): put on disk as a whole, that holds what no commit on the way touched.
   * An excluded folder softens only its own refusal (R2): what does not land there is let through only when the
   * rule lets it through without the excluded folders; anything else is refused for what it is.
   */
  private async refusedIncoming(head: string | null, remote: string, changes: readonly RawEntry[], landing: readonly RawEntry[]): Promise<{ path: string; refusal: Refusal | "too_large" } | null> {
    const shared = head !== null && (await this.run(["merge-base", head, remote])).exitCode === 0;
    const lands = new Set(landing.map((entry) => entry.path));
    for (const entry of [...(shared ? [] : await this.treeEntries(remote)), ...changes, ...landing]) {
      let refusal = this.refuses(entry.path, entry.mode);
      if (refusal === "excluded") refusal = personalRefuses(entry.path, entry.mode, []) ?? (lands.has(entry.path) ? "excluded" : null);
      if (refusal) return { path: entry.path, refusal };
    }
    const large = await this.tooLargeIncoming([...changes, ...landing]);
    return large ? { path: large, refusal: "too_large" } : null;
  }

  /**
   * The first file that comes in larger than what the brain shares itself (`sizeLimitBytes`; F3), in any
   * commit on the way: what is in the tree that comes in and not in this history, came in with one of them.
   * By the size git keeps of each object, without reading what is in it.
   */
  private async tooLargeIncoming(changes: readonly RawEntry[]): Promise<string | null> {
    const objects = [...new Set(changes.map((entry) => entry.object))];
    if (!objects.length) return null;
    const limit = this.options.sizeLimitBytes ?? SIZE_LIMIT;
    const sizes = new Map<string, number>();
    for (const line of (await this.ok(["cat-file", "--batch-check=%(objectname) %(objectsize)"], { input: `${objects.join("\n")}\n` })).split("\n")) {
      const [object, size] = line.split(" ");
      if (object && size) sizes.set(object, Number(size));
    }
    return changes.find((entry) => (sizes.get(entry.object) ?? 0) > limit)?.path ?? null;
  }

  /**
   * A path of what comes in where this computer has something that is not in the history and that git
   * ignores (a note in an excluded folder; a file where a folder comes): git would write over it or
   * remove it without asking. What git does not ignore, it refuses to overwrite by itself, except when the
   * remote's version is put on disk as a whole (`way` "whole", R1): then every such path counts.
   */
  private async landsOnUnshared(entries: readonly TreeEntry[], way: "merge" | "whole"): Promise<string | null> {
    const landing = entries.map((entry) => entry.path);
    if (!landing.length) return null;
    const tracked = new Set(splitNul(await this.ok(["ls-files", "-z"])));
    const present: string[] = [];
    const lands = new Set(landing);
    for (const path of new Set(landing.flatMap((path) => path.split("/").map((_, at, parts) => parts.slice(0, at + 1).join("/"))))) {
      if (!tracked.has(path) && await lstat(join(this.record.path, path)).then((info) => !info.isDirectory() || lands.has(path), () => false)) present.push(path);
    }
    if (!present.length) return null;
    if (way === "whole") return present[0];
    // Unknown whether git ignores them: then every such path counts, as when it does (ronde 5, S3).
    const ignored = await this.ignoredPaths(present);
    return ignored ? present.find((path) => ignored.has(path)) ?? null : present[0];
  }

  /**
   * Which of these paths the ignore rules keep out, each read as a path, never as a pattern (`./` first: `:!x.md` and
   * `:(glob)…` are names here, ronde 5 S3). Null when git could not say (any exit other than 0 or 1): then nothing is
   * known about any of them.
   */
  private async ignoredPaths(paths: readonly string[]): Promise<Set<string> | null> {
    if (!paths.length) return new Set();
    const checked = await this.run(["check-ignore", "--no-index", "--stdin", "-z"], { input: `${paths.map((path) => `./${path}`).join("\0")}\0` });
    if (checked.exitCode !== 0 && checked.exitCode !== 1) return null;
    return new Set(splitNul(checked.stdout).map((path) => path.replace(/^\.\//, "")));
  }

  /**
   * Why an update waits on changes here that were not recorded, in one sentence: a note shared before
   * that is a link here (X1, `refusedForKind`), or else a file that could not be recorded.
   */
  private async waitsOn(files: readonly string[]): Promise<Said> {
    // Without a commit yet nothing here was shared before, so nothing is a note that became a link (F5).
    const here = await this.hasCommit("HEAD") ? rawEntries(await this.ok(["diff", "--raw", "-z", "--no-renames", "HEAD"])) : [];
    const links = here.filter((entry) => {
      const refusal = files.includes(entry.path) ? this.refuses(entry.path, entry.mode) : null;
      return refusal !== null && refusedForKind(refusal);
    }).map((entry) => entry.path);
    return links.length
      ? { code: "not_a_file", message: SYNC_MESSAGES.notAFile(links), data: { paths: links } }
      : { code: "local_changes", message: SYNC_MESSAGES.localChanges(files), data: { paths: [...files] } };
  }

  private async conflictFiles(): Promise<string[]> {
    return splitNul((await this.run(["diff", "--name-only", "-z", "--diff-filter=U"])).stdout);
  }

  private async lastAuthor(files: readonly string[] = []): Promise<string | null> {
    const result = await this.run(["log", "-1", "--format=%an", this.remoteRef(), "--", ...files]);
    return result.stdout.trim() || null;
  }

  /**
   * Brings the folder up to date; in the personal brain local work is recorded first, nothing is
   * lost (plan §4.2). The shared layer is never recorded in (contract B6).
   */
  private async update(): Promise<void> {
    if (this.problem?.kind === "conflict") return;
    if (!this.receives) {
      const own = await this.commitOwn();
      if (own.blockedBy) return;
    }
    // Without a remote there is nothing to fetch: history only (local_only).
    if (!this.record.remote) return;
    if (!await this.fetch()) return;
    if (this.problem?.kind === "offline") this.problem = null;
    await this.integrate();
    if (this.receives && !this.problem) this.options.updated?.();
  }

  // --- sharing ----------------------------------------------------------------

  private scheduleRetry(): void {
    if (this.retryTimer || this.disposed) return;
    const delays = this.options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS;
    const delay = delays[Math.min(this.retryIndex, delays.length - 1)];
    this.retryIndex += 1;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.retry();
    }, delay);
    this.retryTimer.unref?.();
  }

  /**
   * Back online: the personal brain shares what waited, the shared layer is brought up to date.
   * Never while a chat writes in the folder; a failure tries again later, not never.
   */
  private async retry(): Promise<void> {
    try {
      if (await this.options.busy?.()) {
        this.scheduleRetry();
        return;
      }
      if (this.receives) await this.prepareTurn();
      else await this.share();
    } catch (error) {
      this.log("warn", "brain retry failed", { error: error instanceof Error ? error.message : String(error) });
      this.scheduleRetry();
    }
  }

  private clearRetry(): void {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.retryIndex = 0;
  }

  /** The personal brain's commits to its own remote. */
  private async push(): Promise<boolean> {
    if (this.receives || !this.record.remote || !await this.hasCommit("HEAD")) return false;
    for (let attempt = 0; attempt < MAX_PUSH_ATTEMPTS; attempt += 1) {
      const head = await this.revParse("HEAD");
      if (!head) return false;
      const last = this.record.lastSyncedRemote;
      if (last && !await this.isAncestor(last, head)) {
        this.problem = { kind: "error", cause: "history", code: "history_rewritten", message: SYNC_MESSAGES.historyRewritten };
        this.log("warn", "brain history no longer contains the last synced commit", { last, head });
        return false;
      }
      const remote = await this.revParse(this.remoteRef());
      if (remote === head) return true;
      const result = await this.run(["push", "--quiet", "--porcelain", "origin", `HEAD:refs/heads/${this.record.branch}`], { timeoutMs: 60_000 });
      if (result.exitCode === 0 && !result.timedOut) {
        await this.run(["update-ref", this.remoteRef(), head]);
        await this.persist({ lastSyncedRemote: head, lastSyncAt: this.now() });
        this.problem = null;
        this.clearRetry();
        return true;
      }
      const output = `${result.stdout}\n${result.stderr}`;
      const cause = classifyGitError(output, result.timedOut);
      if (cause !== "rejected") {
        this.problem = this.fail(cause, output);
        if (this.problem.kind === "offline") this.scheduleRetry();
        return false;
      }
      // Someone was first: take their work and try again.
      if (!await this.fetch()) return false;
      await this.integrate();
      if (this.problem) return false;
    }
    this.problem = this.fail("rejected", "push rejected after retries");
    return false;
  }

  // --- the moments of plan §2 -------------------------------------------------

  /**
   * UserPromptSubmit: just before a turn. Records the user's own changes and updates the folder;
   * in the personal brain never while another chat runs (the caller checks). The shared layer is
   * updated at once: no chat writes in it (contract B11).
   */
  prepareTurn(): Promise<BrainStatus> {
    return this.lock(async () => {
      if (await this.guard()) await this.update();
      return this.statusNow();
    });
  }

  /** Periodic or on opening: fetch only, so the status can say "behind". */
  fetchOnly(): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.record.remote && await this.guard() && await this.fetch() && this.problem?.kind === "offline") this.problem = null;
      return this.statusNow();
    });
  }

  /** Stop: every chat in the brain is quiet. Records the turn and, with a remote, shares it (personal only). */
  finishTurn(turn: { title: string; chatId: string }): Promise<TurnResult & { status: BrainStatus }> {
    return this.lock(async () => {
      if (this.receives || !await this.guard()) return { committed: false, shared: false, status: await this.statusNow() };
      const title = turn.title.replace(/\s+/g, " ").trim() || "Chat";
      // A merge in progress is finished first, and only when no file holds two versions any more.
      if (await this.mergeInProgress() && !await this.finishMerge(turn.chatId)) return { committed: false, shared: false, status: await this.statusNow() };
      const result = await this.commit(`${title}\n\nVia BonzaiWork\n\nBonzaiWork-Chat: ${turn.chatId}\n`);
      let shared = false;
      if (!result.blockedBy && this.problem?.kind !== "conflict") shared = await this.push();
      return { ...result, shared, status: await this.statusNow() };
    });
  }

  /**
   * A change BonzaiWork made itself outside a chat (a to-do ticked on Vandaag): recorded now as the
   * user's own, and shared when the personal brain has a remote.
   */
  recordOwn(): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.receives || !await this.guard()) return this.statusNow();
      const own = await this.commitOwn();
      if (!own.blockedBy && this.problem?.kind !== "conflict") await this.push();
      return this.statusNow();
    });
  }

  /** The personal brain's "Opnieuw proberen", a change outside a chat (`record`: what it is), and the offline retry. */
  share(record: OwnRecord = OWN_CHANGES): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.receives || !await this.guard()) return this.statusNow();
      if (this.problem?.kind === "conflict" && !(this.problem.merging && await this.finishMerge(null))) return this.statusNow();
      if (this.problem?.kind === "read_only" || this.problem?.kind === "offline") this.problem = null;
      const own = await this.commitOwn(record);
      if (!own.blockedBy) await this.push();
      return this.statusNow();
    });
  }

  /**
   * "Laat de AI het samenvoegen" (plan §4.5): merges the team's version without
   * committing, so both versions stand in the conflicting notes (between
   * <<<<<<< and >>>>>>>). A chat merges them; the turn's end finishes the merge.
   */
  startAiMerge(): Promise<{ files: string[]; by: string | null; prompt: string | null; status: BrainStatus }> {
    return this.lock(async () => {
      if (this.receives || this.problem?.kind !== "conflict") return { files: [], by: null, prompt: null, status: await this.statusNow() };
      if (!await this.mergeInProgress()) {
        // What the user typed since the conflict is recorded first: git will not merge over it (review #5).
        const conflict = this.problem;
        const own = await this.commitOwn();
        if (own.blockedBy) return { files: [], by: null, prompt: null, status: await this.statusNow() };
        this.problem = conflict;
        const remote = await this.revParse(this.remoteRef());
        if (remote && !await this.incomingAllowed(await this.revParse("HEAD"), remote)) return { files: [], by: null, prompt: null, status: await this.statusNow() };
        const merged = await this.run(["merge", "--no-ff", "--no-commit", "-q", this.remoteRef()], { config: this.author() });
        if (merged.exitCode !== 0 && !await this.mergeInProgress()) {
          this.problem = { kind: "error", cause: "local", ...await this.waitsOn(splitNul(await this.ok(["diff", "--name-only", "-z", "HEAD"]))) };
          return { files: [], by: null, prompt: null, status: await this.statusNow() };
        }
      }
      const files = await this.conflictFiles();
      const by = this.problem.by ?? await this.lastAuthor(files);
      if (!files.length) {
        await this.finishMerge(null);
        await this.push();
        return { files: [], by, prompt: null, status: await this.statusNow() };
      }
      this.problem = { kind: "conflict", code: "merging", message: SYNC_MESSAGES.merging, files, by, merging: true };
      this.log("info", "brain conflict handed to a chat", { files });
      return { files, by, prompt: mergePrompt(files, by), status: await this.statusNow() };
    });
  }

  private async mergeInProgress(): Promise<boolean> {
    return (await stat(join(this.gitDir, "MERGE_HEAD")).catch(() => null)) !== null;
  }

  /** Commits the merge once no conflicting note still holds two versions; false while one does. */
  private async finishMerge(chatId: string | null): Promise<boolean> {
    const files = await this.conflictFiles();
    const left: string[] = [];
    const merged: Array<{ path: string; content: string | null }> = [];
    for (const file of files) {
      const content = await readFile(join(this.record.path, file), "utf8").catch(() => "");
      if (CONFLICT_MARKER.test(content)) left.push(file);
      merged.push({ path: file, content: content.length <= SECRET_SCAN_LIMIT ? content : null });
    }
    const by = this.problem?.kind === "conflict" ? this.problem.by : null;
    if (left.length) {
      this.problem = { kind: "conflict", code: "merge_unfinished", message: SYNC_MESSAGES.mergeUnfinished(left.length), data: { count: left.length }, files: left, by, merging: true };
      return false;
    }
    // The chat rewrote these notes: the same secrets check as every other commit (plan §7.2).
    const secrets = scanForSecrets(merged);
    if (secrets.length) {
      this.problem = { kind: "conflict", ...secretSaid(secrets), files: secrets.map((hit) => hit.path), by, merging: true };
      return false;
    }
    if (files.length) await this.ok(["--literal-pathspecs", "add", "--", ...files]);
    // What the chat made of them goes through the same rule as every other commit (W1).
    await this.keepRefusedOut();
    const trailer = chatId ? `\n\nBonzaiWork-Chat: ${chatId}` : "";
    await this.ok(["commit", "-q", "--no-verify", "-m", `Samengevoegd met de versie van het team\n\nVia BonzaiWork${trailer}\n`], { config: this.author() });
    await this.persist({ lastSyncedRemote: await this.revParse(this.remoteRef()) });
    this.problem = null;
    this.log("info", "brain merge finished", { files });
    return true;
  }

  /**
   * "Bewaar mijn versie apart" (plan §4.5): the local commits go to a branch
   * of their own on the server, the folder returns to the shared version.
   */
  keepMineApart(): Promise<{ branch: string | null; status: BrainStatus }> {
    return this.lock(async () => {
      if (this.receives || this.problem?.kind !== "conflict") return { branch: null, status: await this.statusNow() };
      if (await this.mergeInProgress()) await this.run(["merge", "--abort"]);
      const { name, email } = this.options.author();
      const who = (email.split("@")[0] || name).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gebruiker";
      const stamp = stampOf(this.now(), false);
      const branch = `bonzaiwork/${who}/${stamp}`;
      // What the user typed since the conflict goes along (review #5): nothing is lost.
      const conflict = this.problem;
      const own = await this.commitOwn();
      if (own.blockedBy) return { branch: null, status: await this.statusNow() };
      this.problem = conflict;
      // The remote's version comes in by the reset below, whole (R1): checked like every merge (M1), before anything is sent.
      const remote = await this.revParse(this.remoteRef());
      if (remote && !await this.incomingAllowed(await this.revParse("HEAD"), remote, "whole")) return { branch: null, status: await this.statusNow() };
      const pushed = await this.run(["push", "--quiet", "origin", `HEAD:refs/heads/${branch}`], { timeoutMs: 60_000 });
      if (pushed.exitCode !== 0) {
        this.log("warn", "could not keep the local version apart", { stderr: pushed.stderr.trim().slice(-300) });
        return { branch: null, status: await this.statusNow() };
      }
      // A reset never goes over work that could not be recorded: a copy goes to _bewaard/ first.
      const kept = await this.keepCopies(stamp);
      await this.ok(["reset", "-q", "--hard", this.remoteRef()]);
      await this.persist({ lastSyncedRemote: await this.revParse(this.remoteRef()) });
      this.problem = null;
      if (kept) this.notices = [...this.notices, { code: "kept_copies", folder: kept }];
      return { branch, status: await this.statusNow() };
    });
  }

  /**
   * The personal brain, before a reset to the shared version: changed tracked files that were not
   * recorded (too large) and untracked files the shared version would overwrite are copied to
   * `_bewaard/<stamp>/` (never shared). Returns that folder, or null when nothing needed keeping.
   */
  private async keepCopies(stamp: string): Promise<string | null> {
    const { changed, untracked } = await this.localChanges();
    const incoming = new Set(await this.treePaths(this.remoteRef()));
    const paths = [...new Set([...changed, ...untracked.filter((path) => incoming.has(path))])];
    const folder = `${KEPT_FOLDER}/${stamp}`;
    let copied = 0;
    for (const path of paths) {
      const content = await readFile(join(this.record.path, path)).catch(() => null);
      if (content === null) continue;
      await mkdir(dirname(join(this.record.path, folder, path)), { recursive: true });
      await writeFile(join(this.record.path, folder, path), content);
      copied += 1;
    }
    if (copied) this.log("info", "kept copies before a reset", { count: copied });
    return copied ? folder : null;
  }

  /**
   * A copy of these paths of the shared layer (what was changed or added in the clone outside
   * BonzaiWork) in the werkmap of its project, `<werkmap>/_bewaard/<stamp>/<path>` (ronde 3, C1): read
   * from the clone without following a link, written in the werkmap only in a folder of its own that
   * was not there before (`<stamp>-2`, `-3`, … when it was): an earlier copy is never written over.
   * Nothing of it stays in the clone. A path that is gone, or that is or goes through a link, has
   * nothing of its own to keep (a link goes itself, never what it points at).
   *
   * False, with a problem that says why, and the clone stays as it is: when a file cannot be kept
   * under its name (J2), when there is more than `SHARED_KEEP_LIMITS` (S4), or when the copy could not
   * be made (no werkmap, or something in the way there). So whatever goes from the clone afterwards
   * was kept first.
   */
  private async keepShared(paths: readonly string[]): Promise<boolean> {
    const keep: Array<{ parts: string[]; size: number }> = [];
    let bytes = 0;
    for (const path of [...new Set(paths)].sort()) {
      // A folder git lists whole (another repository in the clone): `git clean -f` leaves it, so nothing to keep.
      if (path.endsWith("/")) continue;
      const parts = path.split("/");
      const found = await this.sharedFile(parts);
      if (found === "nothing") continue;
      if (found === "unsafe" || found === "folder") {
        const shown = path.replace(/\p{Cc}/gu, "?");
        this.problem = found === "folder"
          ? { kind: "error", cause: "local", code: "keep_folder_in_place", message: SYNC_MESSAGES.keepFolderInPlace(shown), data: { path: shown } }
          : { kind: "error", cause: "local", code: "keep_unsafe_name", message: SYNC_MESSAGES.keepUnsafeName(shown), data: { path: shown } };
        this.log("warn", "shared layer not put back: a changed path cannot be kept", { path, found });
        return false;
      }
      keep.push({ parts, size: found.size });
      bytes += found.size;
    }
    if (!keep.length) return true;
    if (keep.length > SHARED_KEEP_LIMITS.files || bytes > SHARED_KEEP_LIMITS.bytes) {
      const found = { files: keep.length, bytes };
      const limit = { ...SHARED_KEEP_LIMITS };
      this.problem = { kind: "error", cause: "local", code: "keep_too_much", message: SYNC_MESSAGES.keepTooMuch(found, limit), data: { found, limit } };
      this.log("warn", "shared layer not put back: more was changed than is kept in one go", { files: keep.length, bytes });
      return false;
    }
    const werkmap = this.options.keepIn?.() ?? null;
    try {
      if (!werkmap || !(await lstat(werkmap).catch(() => null))?.isDirectory()) throw new Error("no werkmap");
      const kept = join(werkmap, KEPT_FOLDER);
      if (await plainFolder(kept) !== "ok") throw new Error("_bewaard is in the way");
      const contents: Array<[string[], Buffer]> = [];
      for (const { parts, size } of keep) {
        // Read once, as it was counted; changed meanwhile is no copy, and then nothing goes.
        const content = await readPlainFile(this.record.path, parts, size);
        if (!content) throw new Error("a file changed while it was kept");
        contents.push([parts, content]);
      }
      const folder = await writeNewTree(kept, stampOf(this.now(), true), keptPaths(contents));
      this.log("warn", "shared layer had changes of its own; a copy is kept in the werkmap before they are put back", { folder, count: contents.length });
      // Said in the status until the server stops (A28): the latest copy, relative to the werkmap; it blocks nothing.
      const shown = `${KEPT_FOLDER}/${basename(folder)}`;
      this.notices = [...this.notices.filter((notice) => notice.code !== "kept_shared"), { code: "kept_shared", folder: shown }];
      return true;
    } catch (error) {
      this.problem = { kind: "error", cause: "local", code: "keep_failed", message: SYNC_MESSAGES.keepFailed };
      this.log("warn", "shared layer not put back: no copy could be kept", { werkmap, error: String(error) });
      return false;
    }
  }

  /**
   * What a path in the clone holds to keep: its size for a regular file under real folders; "nothing"
   * when it is gone or it or a folder on its way is a link; "unsafe" for a name that cannot be kept
   * as it is (`plainPart`: a backslash, a control character) or for something that is no file or folder;
   * "folder" for a folder where the team has a file (U6).
   */
  private async sharedFile(parts: readonly string[]): Promise<{ size: number } | "nothing" | "unsafe" | "folder"> {
    let at = this.record.path;
    for (const [index, part] of parts.entries()) {
      if (!plainPart(part)) return "unsafe";
      at = join(at, part);
      const info = await lstat(at).catch(() => null);
      if (!info || info.isSymbolicLink()) return "nothing";
      if (index < parts.length - 1) {
        if (!info.isDirectory()) return "nothing";
      } else {
        return info.isFile() ? { size: info.size } : info.isDirectory() ? "folder" : "unsafe";
      }
    }
    return "nothing";
  }

  /** After the reset: the new files that were kept go from the clone (`git clean`: never through a link, never outside the clone); what git ignores stays. */
  private async cleanShared(untracked: readonly string[]): Promise<boolean> {
    if (!untracked.length) return true;
    const cleaned = await this.run(["--literal-pathspecs", "clean", "-f", "-q", "--", ...untracked]);
    if (cleaned.exitCode === 0) return true;
    this.problem = this.fail("git", cleaned.stderr);
    return false;
  }

  /** What commits of the shared layer's own, made outside BonzaiWork, changed (all of it without a common history). */
  private async ownCommitPaths(remote: string): Promise<string[]> {
    const since = await this.run(["diff", "--name-only", "-z", `${remote}...HEAD`]);
    return since.exitCode === 0 ? splitNul(since.stdout) : splitNul(await this.ok(["ls-files", "-z"]));
  }

  // --- sending to the team (delen-op-verzoek fase 5) ----------------------------------------------

  /**
   * The one way anything goes to the team (R18): this commit, by its hash, to the team's branch; never with force.
   * Sent: `origin/<branch>` is it, and the record says so.
   */
  private async pushToTeam(commit: string): Promise<{ pushed: true } | { pushed: false; cause: RemoteProblem; output: string }> {
    const result = await this.run(["push", "--quiet", "--porcelain", "origin", `${commit}:refs/heads/${this.record.branch}`], { timeoutMs: 60_000 });
    if (result.exitCode === 0 && !result.timedOut) {
      // It is the team's now, whatever happens to the bookkeeping here (B8): the next update puts that right.
      try {
        await this.ok(["update-ref", this.remoteRef(), commit]);
        await this.persist({ lastSyncedRemote: commit, lastSyncAt: this.now() });
      } catch (error) {
        this.log("warn", "sent to the team, but the clone's own bookkeeping failed; the next update puts it right", { error: String(error) });
      }
      return { pushed: true };
    }
    const output = `${result.stdout}\n${result.stderr}`;
    return { pushed: false, cause: classifyGitError(output, result.timedOut), output };
  }

  /** The object git would give this text, without writing it (`write`: written, for `merge-file`). */
  private async blobOf(content: string, write = false): Promise<string> {
    return (await this.ok(["hash-object", ...(write ? ["-w"] : []), "--stdin"], { input: content })).trim();
  }

  /**
   * What the team has at these paths now (HEAD of the clone, which only ever is the team's version), and why a
   * note cannot go there (D6 against the team's version): a name that differs from what is there only in the way
   * a disk may read it (`pathKey`), a folder where the note goes or a file where a folder of it goes, a file this
   * disk cannot hold as it was recorded (`checkedOut`), a path the team's ignore rules keep out, something that is
   * no plain note (a link lands as text here: writing it would change where it points), or a note too large to
   * change. Never read from disk.
   */
  private async teamPaths(paths: readonly string[]): Promise<TeamPath[] | null> {
    const tree = await this.hasCommit("HEAD") ? await this.treeEntries("HEAD") : [];
    const files = new Map(tree.map((entry) => [entry.path, entry]));
    const folders = new Set(tree.flatMap((entry) => entry.path.split("/").slice(0, -1).map((_, at, parts) => parts.slice(0, at + 1).join("/"))));
    const spellings = new Map<string, Set<string>>();
    for (const name of [...files.keys(), ...folders]) {
      const key = pathKey(name);
      spellings.set(key, (spellings.get(key) ?? new Set()).add(name));
    }
    // A folder on the way that is a link in the clone (made there outside BonzaiWork): git stops at a path beyond it
    // and then says nothing about any path. Such a note is in the way; git is asked about the others (ronde 7, Z6).
    const beyondLink = new Set<string>();
    for (const path of paths) if (await this.beyondLink(path)) beyondLink.add(path);
    const ignored = await this.ignoredPaths(paths.filter((path) => !beyondLink.has(path)));
    if (!ignored) return null;
    const found: TeamPath[] = [];
    for (const path of paths) {
      const parts = path.split("/");
      let refusal: TeamRefusal | null = beyondLink.has(path) ? { kind: "in_the_way" } : null;
      for (let at = 1; at <= parts.length && !refusal; at += 1) {
        const prefix = parts.slice(0, at).join("/");
        const other = [...spellings.get(pathKey(prefix)) ?? []].find((name) => name !== prefix);
        if (other) refusal = { kind: "near_name", existing: other };
        else if (at < parts.length && files.has(prefix)) refusal = { kind: "in_the_way" };
      }
      const entry = files.get(path);
      if (!refusal && (folders.has(path) || this.checkedOut.has(path))) refusal = { kind: "in_the_way" };
      if (!refusal && ignored.has(path)) refusal = { kind: "ignored" };
      if (!refusal && entry && entry.mode !== "100644") refusal = { kind: "not_a_note" };
      let previous: string | null = null;
      if (!refusal && entry) {
        const size = Number((await this.ok(["cat-file", "-s", entry.object])).trim());
        if (size > SHARE_LIMITS.noteBytes) refusal = { kind: "too_large" };
        else previous = await this.ok(["cat-file", "blob", entry.object]);
        // Read as text, bytes that are no valid UTF-8 become U+FFFD: what would go would replace the team's bytes, and
        // the card would compare with another text. Only when the text is exactly the object, it is the team's (ronde 8, V2).
        if (previous !== null && blobId(previous, entry.object) !== entry.object) {
          refusal = { kind: "not_text" };
          previous = null;
        }
      }
      found.push({ path, base: entry?.object ?? null, previous, refusal });
    }
    return found;
  }

  /** Whether a folder on the way to `path` in the clone is a link (a folder that is not there ends the way: nothing beyond it). */
  private async beyondLink(path: string): Promise<boolean> {
    const parts = path.split("/");
    for (let at = 1; at < parts.length; at += 1) {
      const info = await lstat(join(this.record.path, ...parts.slice(0, at))).catch(() => null);
      if (!info) return false;
      if (info.isSymbolicLink()) return true;
    }
    return false;
  }

  /**
   * A proposal: what the team has at these paths now (`teamPaths`). Null when the layer cannot be read now (what
   * BonzaiWork guards changed, it was taken away, or git could not say what its ignore rules keep out).
   */
  teamBase(paths: readonly string[]): Promise<TeamPath[] | null> {
    return this.lock(async () => (this.receives && !this.disposed && await this.guard() ? this.teamPaths(paths) : null));
  }

  /**
   * Sends exactly these notes to the team's branch, in one commit (delen-op-verzoek fase 5, D11), and nothing else:
   * written from memory, the approved paths recorded and no others, each object in the index and the commit
   * checked against the text in memory, and that commit sent by its hash. Updated first (what was changed in the
   * clone outside BonzaiWork goes to `<werkmap>/_bewaard/` first, as with every update) and checked clean. A note
   * the team changed since its `base` is a conflict, and then nothing goes (R4), unless it `appends`: then both
   * additions stay (`git merge-file --union`, on objects, never in the work tree), and what comes of it goes
   * through the same checks. Someone was first: updated and tried again, at most three times. Whatever happens,
   * no commit of ours stays in the clone unless it is the team's now: it only receives (P12).
   */
  sendToTeam(input: TeamSendInput): Promise<TeamSend> {
    return this.lock(async () => {
      if (this.disposed) return failed("layer_gone");
      if (!this.receives || !await this.guard()) return failed("not_clean");
      // The title on the card goes into the team's history too (C5).
      if (secretIn("", input.message)) return failed("secret");
      // What is in the clone of ours while it is not the team's: put back on any error, also one nobody expected (B8).
      let written: { before: string; plan: Planned[] } | null = null;
      try {
        for (let attempt = 0; attempt < MAX_PUSH_ATTEMPTS; attempt += 1) {
          if (!await this.fetch()) return this.problem?.kind === "offline" ? { state: "waiting" } : failed(this.connectionProblem());
          if (this.problem?.kind === "offline") this.problem = null;
          await this.integrate();
          if (this.problem) return failed("not_clean");
          const before = await this.revParse("HEAD");
          const { untracked } = await this.localChanges();
          if (!before || before !== await this.revParse(this.remoteRef()) || untracked.length || (await this.changedSinceCheckout()).length) return failed("not_clean");
          // Sent before, and it did arrive (it only took too long to say so, B7): that is the share, not a conflict.
          const arrived = await this.arrived(input.sent, before);
          if (arrived) return { state: "shared", commit: arrived };
          const plan = await this.planNotes(input.notes);
          if (!Array.isArray(plan)) return plan;
          if (!plan.length) return { state: "shared", commit: before };
          written = { before, plan };
          const commit = await this.recordNotes(plan, before, input);
          if (typeof commit !== "string") {
            written = null;
            return commit;
          }
          // Known before it goes: if the answer never comes, the next try in this run can tell (B7).
          input.sending(commit);
          const sent = await this.pushToTeam(commit);
          if (sent.pushed) {
            written = null;
            this.problem = null;
            this.clearRetry();
            this.log("info", "shared with the team", { files: plan.length });
            return { state: "shared", commit };
          }
          written = null;
          if (!await this.backTo(before, plan)) return failed("not_clean");
          if (sent.cause === "rejected") continue;
          if (sent.cause === "offline" || sent.cause === "unreachable") {
            this.problem = this.fail(sent.cause, sent.output);
            this.scheduleRetry();
            return { state: "waiting" };
          }
          // A refusal of this one push is its outcome, not a state of the layer: it still receives, and the next
          // share or update is not held back by it (B1), nor is it logged as if the layer stopped (X9).
          this.log("warn", "the team refused this share", { cause: sent.cause, stderr: sent.output.trim().slice(-500) });
          return failed(shareProblemOf(sent.cause));
        }
        this.log("warn", "sharing gave up: someone else was first every time", { attempts: MAX_PUSH_ATTEMPTS });
        return failed("unknown");
      } catch (error) {
        this.log("error", "sharing stopped by an unexpected error", { error: error instanceof Error ? error.message : String(error) });
        const left = written;
        if (left) await this.backTo(left.before, left.plan).catch((again: unknown) => this.log("error", "the clone could not be put back after an error", { error: String(again) }));
        return failed("unknown");
      }
    });
  }

  /** The first of these commits that is in the team's history (`remote`), if any. */
  private async arrived(commits: readonly string[], remote: string): Promise<string | null> {
    for (const commit of commits) {
      if (/^[0-9a-f]{40,64}$/.test(commit) && await this.hasCommit(commit) && await this.isAncestor(commit, remote)) return commit;
    }
    return null;
  }

  /** The code of the problem a fetch left (`shareProblemOf`). */
  private connectionProblem(): ShareProblem {
    if (this.problem?.kind === "read_only") return "read_only";
    return this.problem?.kind === "error" ? shareProblemOf(this.problem.cause) : "unknown";
  }

  /**
   * What each note becomes against the team's version now (D8, D9), checked again (D4): the text to write, or the
   * conflict or problem that stops it all. A note that is there already as it would be written is left out.
   */
  private async planNotes(notes: readonly TeamNote[]): Promise<Planned[] | TeamSend> {
    const team = await this.teamPaths(notes.map((note) => note.path));
    if (!team) return failed("unknown");
    const plan: Array<Planned & CheckedNote> = [];
    for (const [at, note] of notes.entries()) {
      const { refusal, base: current, previous } = team[at];
      if (refusal) return failed(refusal.kind === "too_large" ? "too_large" : "unsafe_path", note.path);
      let content = note.content;
      let object = await this.blobOf(content);
      let merged = false;
      if (current !== note.base && current !== object) {
        if (!note.appends || current === null) return { state: "conflict", path: note.path, by: await this.lastAuthor([note.path]) };
        const union = await this.run(["merge-file", "--union", "-p", "--object-id", await this.blobOf(content, true), note.base ?? await this.blobOf("", true), current]);
        if (union.exitCode !== 0) return failed("unknown", note.path);
        content = union.stdout;
        object = await this.blobOf(content);
        // Code for Obsidian the team had already is the team's; what the merge makes new is not (C7).
        merged = true;
      }
      if (object === current) continue;
      plan.push({ path: note.path, content, object, team: previous, merged, scope: note.scope });
    }
    // The same rules as at the proposal, on what is really written now (A3, D4): also the merge, the total, two spellings.
    // A hidden character is usually the team's own text, in a note both added to (D2): `notesProblems` says where it is.
    const [problem] = notesProblems(plan);
    if (!problem) return plan.map(({ path, content, object }) => ({ path, content, object }));
    const outcome = noteOutcome(problem);
    return failed(outcome.problem, outcome.path, outcome.line);
  }

  /**
   * Writes the notes (never through a link, every folder on the way a real folder), records exactly these paths
   * and checks the index and the commit against the objects in memory (D11, steps 6 to 10). Anything else: the
   * clone goes back to `before`, and the problem.
   */
  private async recordNotes(plan: readonly Planned[], before: string, input: { message: string; author: Author }): Promise<string | TeamSend> {
    const paths = plan.map((note) => note.path);
    const stop = async (problem: ShareProblem, reason: string, path: string | null = null): Promise<TeamSend> => {
      this.log("error", "sharing stopped: what would be recorded is not what was approved", { reason, path });
      return await this.backTo(before, plan) ? failed(problem, path) : failed("not_clean");
    };
    for (const note of plan) {
      const parts = note.path.split("/");
      let folder = this.record.path;
      for (const part of parts.slice(0, -1)) {
        folder = join(folder, part);
        if (await plainFolder(folder) !== "ok") return stop("unsafe_path", "a folder on the way is no folder", note.path);
      }
      const name = parts[parts.length - 1];
      if ((await lstat(join(folder, name)).catch(() => null))?.isDirectory()) return stop("unsafe_path", "a folder is in the way", note.path);
      await replaceFile(folder, name, Buffer.from(note.content, "utf8"));
    }
    const added = await this.run(["--literal-pathspecs", "add", "--", ...paths]);
    if (added.exitCode !== 0) return stop("unknown", "add failed");
    const staged = splitNul(await this.ok(["diff", "--cached", "--name-only", "-z"]));
    if (staged.length !== paths.length || !paths.every((path) => staged.includes(path))) return stop("unknown", "other paths in the index");
    for (const note of plan) {
      const [entry = ""] = splitNul(await this.ok(["--literal-pathspecs", "ls-files", "-s", "-z", "--", note.path]));
      if (entry !== `100644 ${note.object} 0\t${note.path}`) return stop("unknown", "the index holds other text", note.path);
    }
    const committed = await this.run(["commit", "-q", "--no-verify", "-F", "-"], { input: input.message, config: { "user.name": input.author.name, "user.email": input.author.email } });
    const commit = committed.exitCode === 0 ? await this.revParse("HEAD") : null;
    if (!commit) return stop("unknown", "no commit");
    const parents = (await this.ok(["rev-list", "--parents", "-n", "1", commit])).trim().split(" ").slice(1);
    const fields = splitNul(await this.ok(["diff-tree", "-r", "-z", "--no-renames", before, commit]));
    const changes = new Map<string, string>();
    for (let at = 0; at + 1 < fields.length; at += 2) {
      const [, mode, , object, status] = fields[at].split(" ");
      changes.set(fields[at + 1], `${status === "A" || status === "M" ? mode : "-"} ${object}`);
    }
    if (parents.join(" ") !== before || changes.size !== plan.length || !plan.every((note) => changes.get(note.path) === `100644 ${note.object}`)) {
      return stop("unknown", "the commit holds something else");
    }
    return commit;
  }

  /**
   * Nothing of ours stays: the clone back to `before`, and what we wrote that the team does not have gone from it.
   * What the user changed in the clone meanwhile (through `_gedeeld`, while it was sent: up to a minute) is kept
   * first, as every update keeps it (`keepShared`, C3): everything that differs from `before` other than our own
   * notes as we wrote them. Our commit goes whatever happens (X1): when that copy could not be made, HEAD and the
   * index go back to `before` all the same and only our own notes leave the work tree; what the user changed stays
   * in the clone, as before the send, for the next update to keep. False then.
   */
  private async backTo(before: string, plan: readonly Planned[]): Promise<boolean> {
    const ours = new Map(plan.map((note) => [note.path, Buffer.from(note.content, "utf8")]));
    const { untracked } = await this.localChanges();
    const theirs: string[] = [];
    for (const path of [...await this.changedSinceCheckout(), ...untracked]) {
      const mine = ours.get(path);
      if (mine && (await readPlainFile(this.record.path, path.split("/")))?.equals(mine)) continue;
      theirs.push(path);
    }
    const team = new Set(await this.treePaths(before));
    await this.ok(["reset", "-q", before]);
    const kept = !theirs.length || await this.keepShared(theirs);
    const left = kept ? [...ours.keys()] : [...ours.keys()].filter((path) => !theirs.includes(path));
    if (kept) await this.ok(["reset", "-q", "--hard", before]);
    else if (left.some((path) => team.has(path))) await this.ok(["--literal-pathspecs", "checkout", "-q", before, "--", ...left.filter((path) => team.has(path))]);
    const gone = [...new Set(left.filter((path) => !team.has(path)).concat(kept ? untracked : []))];
    if (gone.length) await this.ok(["--literal-pathspecs", "clean", "-f", "-q", "--", ...gone]);
    return kept;
  }

  /** "Herstellen": puts back the remote, branch and config BonzaiWork expects. */
  repair(): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.record.gitConfig !== null) await writeFile(join(this.gitDir, "config"), this.record.gitConfig);
      await this.writeAttributes();
      if (this.record.remote) await this.run(["remote", "set-url", "origin", this.record.remote]);
      const head = await this.run(["symbolic-ref", "--short", "-q", "HEAD"]);
      // The shared layer has nothing of its own to keep: local changes in the way do not stop it,
      // but a copy of them is kept first in the werkmap (D4, C1); without that copy nothing changes.
      let kept = true;
      if (head.stdout.trim() !== this.record.branch) {
        if (this.receives) {
          const { untracked } = await this.localChanges();
          this.problem = null;
          kept = await this.keepShared([...await this.changedSinceCheckout(), ...untracked]);
        }
        if (kept) await this.run(["checkout", "-q", ...(this.receives ? ["--force"] : []), this.record.branch]);
        if (kept && this.receives) await this.rememberCheckout();
      }
      await this.rememberConfig();
      if (!kept) return this.statusNow();
      // The personal brain: a rewritten history is checked again on the next update; it stays
      // stopped until the shared history contains what was shared before (the administrator put it
      // back). The shared layer has nothing of its own to protect: it takes the team's version now.
      if (this.problem?.kind === "error") this.problem = null;
      if (this.receives) {
        await this.persist({ lastSyncedRemote: null });
        if (await this.guard()) await this.update();
      }
      return this.statusNow();
    });
  }

  /** Read-only, so it does not wait: "syncing" while an operation runs. */
  status(): Promise<BrainStatus> {
    return this.statusNow(this.busy);
  }

  dispose(): void {
    this.disposed = true;
    this.clearRetry();
  }

  /** Disposes once what runs or waits in this brain's queue now is done: a layer is taken away only after that (R15). */
  close(): Promise<void> {
    return this.lock(async () => this.dispose());
  }

  /** A turn of this brain's own history: only those are put back or undone. */
  private async ownTurn(commit: string): Promise<boolean> {
    return /^[0-9a-f]{7,64}$/.test(commit) && await this.hasCommit(commit) && await this.isAncestor(commit, "HEAD");
  }

  /**
   * "Zet deze notitie terug" (personal): the file as it was before `commit`, as a commit of its own. Only
   * a regular file the rule lets through (W1): never a link, a skill or a setting of the engine, which
   * stay as they are on this computer. The path is a path, never a pattern, and only in its plain form
   * (`normalPath`, F4): looked up and compared as one and the same.
   */
  restoreFile(commit: string, path: string): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.receives || !normalPath(path) || !await this.guard()) return this.statusNow();
      await this.commitOwn();
      this.notices = [];
      if (!await this.ownTurn(commit)) return this.statusNow();
      const before = splitNul(await this.ok(["--literal-pathspecs", "ls-tree", "-z", `${commit}^`, "--", path]).catch(() => ""))
        .map((entry) => /^(\d+) \w+ [0-9a-f]+\t(.+)$/s.exec(entry)).find((match) => match?.[2] === path);
      if (this.refuses(path, before?.[1] ?? "100644")) {
        this.notices = [{ code: "not_restored" }];
        this.log("info", "personal brain does not put back what its rule refuses", { path });
        return this.statusNow();
      }
      if (before) await this.ok(["--literal-pathspecs", "checkout", `${commit}^`, "--", path]);
      else await this.run(["--literal-pathspecs", "rm", "-q", "--", path]);
      if ((await this.run(["diff", "--cached", "--quiet"])).exitCode === 1) {
        await this.ok(["commit", "-q", "--no-verify", "-F", "-"], { input: ownMessage(`${noteName(path)} teruggezet`, "note_restored"), config: this.author() });
        await this.push();
      }
      return this.statusNow();
    });
  }

  /**
   * "Draai deze beurt terug" (personal): undoes one commit with a new one; history keeps both. Not a
   * turn that changed anything the rule refuses (W1): undoing it would put that on disk, or overwrite
   * or remove what is there now. Known before the work tree is touched, from the commit itself.
   */
  revertCommit(commit: string): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.receives || !await this.guard()) return this.statusNow();
      await this.commitOwn();
      this.notices = [];
      if (!await this.ownTurn(commit)) return this.statusNow();
      const changed = splitNul(await this.ok(["diff-tree", "-r", "-z", "--root", "--no-renames", "--no-commit-id", commit]));
      for (let at = 0; at + 1 < changed.length; at += 2) {
        const [source, target] = changed[at].replace(/^:/, "").split(" ");
        if ([source, target].some((mode) => mode !== "000000" && this.refuses(changed[at + 1], mode))) {
          this.notices = [{ code: "not_reverted" }];
          this.log("info", "personal brain does not undo a turn that changed what its rule refuses", { path: changed[at + 1] });
          return this.statusNow();
        }
      }
      const subject = (await this.run(["log", "-1", "--format=%s", commit])).stdout.trim();
      const reverted = await this.run(["revert", "--no-commit", commit], { config: this.author() });
      if (reverted.exitCode !== 0) {
        await this.run(["revert", "--abort"]);
        this.notices = [{ code: "revert_conflict" }];
        return this.statusNow();
      }
      await this.ok(["commit", "-q", "--no-verify", "-F", "-"], { input: ownMessage(`${REVERTED_PREFIX}${subject}`, "turn_reverted"), config: this.author() });
      await this.push();
      return this.statusNow();
    });
  }

  /**
   * Links a private repository to the personal brain that had history only (plan §5.1): add the
   * origin and send the history; from then on it shares by itself. The repository must be empty or
   * have this history.
   */
  attachRemote(remote: string): Promise<BrainStatus> {
    return this.lock(async () => {
      if (this.receives || this.record.remote || !await this.guard()) return this.statusNow();
      // Only an empty repository, or one with this brain's own history (review #5): a mistyped link
      // to a team brain must never receive private notes, nor bring its plugins into the vault.
      const listed = await this.run(["ls-remote", "--heads", remote], { timeoutMs: 60_000 });
      if (listed.exitCode !== 0 || listed.timedOut) {
        const problem = classifyGitError(listed.stderr, listed.timedOut);
        throw new BrainCloneError(problem, remoteProblemMessage(problem, this.options.platform));
      }
      const empty = !listed.stdout.trim();
      if (!empty) {
        const fetched = await this.run(["fetch", "--quiet", "--no-tags", remote, `+refs/heads/${this.record.branch}:refs/bonzaiwork/attach`], { timeoutMs: 60_000 });
        const related = fetched.exitCode === 0 && await this.hasCommit("HEAD")
          && (await this.run(["merge-base", "HEAD", "refs/bonzaiwork/attach"])).exitCode === 0;
        await this.run(["update-ref", "-d", "refs/bonzaiwork/attach"]);
        if (!related) throw new BrainCloneError("unrelated_history", SYNC_MESSAGES.unrelatedRemote);
      }
      await this.commitOwn();
      await this.ok(["remote", "add", "origin", remote]);
      await this.persist({ remote, lastSyncedRemote: null });
      await this.rememberConfig();
      if (await this.fetch()) {
        if (await this.hasCommit(this.remoteRef())) await this.integrate();
        if (!this.problem) await this.push();
      }
      return this.statusNow();
    });
  }

  /**
   * Latest commits for "Geschiedenis": who (with the e-mail, which the route compares and leaves out, fase 6 U1), what,
   * when, from which chat. `under`: only the commits that changed something in that folder, with only its files (the
   * own history of a project, H1); a path, never a pattern. A file the commit made new (`A`, or the new name of a
   * rename) is in `created` too: its first parent has nothing at that path, as `teamVersion` and `restoreFile` see it.
   */
  async history(limit = 30, under: string | null = null): Promise<Array<HistoryEntry & { email: string }>> {
    if (!await this.hasCommit("HEAD")) return [];
    // Record separator first: --name-only prints each commit's files after its header.
    const format = "%x1e%H%x1f%an%x1f%ae%x1f%at%x1f%s%x1f%(trailers:key=BonzaiWork-Chat,valueonly,separator=)%x1f%(trailers:key=BonzaiWork-Kind,valueonly,separator=)";
    const output = await this.ok([
      "--literal-pathspecs", "log", `-n${Math.max(1, Math.min(limit, 200))}`, `--format=${format}`, "--name-status", "HEAD",
      ...(under === null ? [] : ["--", under]),
    ]);
    return output.split("\x1e").map((chunk) => chunk.replace(/^\n+/, "")).filter(Boolean).map((chunk) => {
      const [header, ...rest] = chunk.split("\n");
      const [commit, author, email, at, title, chat, kind] = header.split("\x1f");
      // One line per file: its status, a tab and its path; a rename or copy has the old path and the new one.
      const files: string[] = [];
      const created: string[] = [];
      for (const line of rest.join("\n").split("\n").filter(Boolean)) {
        const [status = "", ...paths] = line.split("\t");
        const path = paths.at(-1);
        if (!path) continue;
        files.push(path);
        if (/^[ARC]/.test(status)) created.push(path);
      }
      const chatId = chat?.trim() || null;
      const entryKind = chatId ? null : historyKind({ title, trailer: kind?.trim() || null, receives: this.receives });
      const shown = entryKind === "turn_reverted" && title.startsWith(REVERTED_PREFIX) ? title.slice(REVERTED_PREFIX.length) : title;
      return { commit, author, email, at: Number(at) * 1000, title: shown, chatId, files, created, kind: entryKind };
    });
  }

  /**
   * Restoring a note in the shared layer (fase 6, H3, A3): the version of `path` before `commit`, and the team's text
   * now (`current`, null: not there), read in one go from HEAD of the clone. `commit` must be in the team's history
   * (`commit_not_found`); `seen`, what the user saw on top of the history, too, and nothing after it may have changed
   * the note (`changed`). No version before `commit` (`would_remove`): restoring never removes a file. A version that
   * is no plain note, too large or no valid UTF-8 is not read. Never from disk; only a full commit id.
   */
  teamVersion(commit: string, path: string, seen: string): Promise<TeamVersion> {
    return this.lock(async (): Promise<TeamVersion> => {
      if (!this.receives || this.disposed || !await this.guard() || !normalPath(path)) return { state: "unreadable" };
      const full = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
      const head = await this.revParse("HEAD");
      if (!head || !full.test(commit) || !await this.hasCommit(commit) || !await this.isAncestor(commit, head)) return { state: "commit_not_found" };
      // Only a change with one parent that changed this very note (M5): anything else would undo something else.
      const parents = (await this.ok(["rev-list", "--parents", "-n", "1", commit])).trim().split(/\s+/);
      const touched = parents.length === 2 ? await this.run(["--literal-pathspecs", "diff", "--quiet", "--no-renames", `${commit}^`, commit, "--", path]) : null;
      if (touched?.exitCode !== 1) return { state: "commit_not_found" };
      if (!full.test(seen) || !await this.hasCommit(seen) || !await this.isAncestor(seen, head)) return { state: "changed" };
      const later = await this.run(["--literal-pathspecs", "log", "--format=%H", `${seen}..${head}`, "--", path]);
      if (later.exitCode !== 0) return { state: "unreadable" };
      if (later.stdout.trim()) return { state: "changed" };
      const entryAt = async (ref: string): Promise<{ mode: string; object: string } | null> => {
        const listed = await this.run(["--literal-pathspecs", "ls-tree", "-z", ref, "--", path]);
        const found = splitNul(listed.exitCode === 0 ? listed.stdout : "").map((entry) => /^(\d+) \w+ ([0-9a-f]+)\t(.+)$/s.exec(entry)).find((match) => match?.[3] === path);
        return found ? { mode: found[1], object: found[2] } : null;
      };
      const textOf = async (object: string): Promise<string | null> => {
        const text = await this.ok(["cat-file", "blob", object]);
        return blobId(text, object) === object ? text : null;
      };
      const before = await this.hasCommit(`${commit}^`) ? await entryAt(`${commit}^`) : null;
      if (!before) return { state: "would_remove" };
      if (before.mode !== "100644") return { state: "not_a_note" };
      if (Number((await this.ok(["cat-file", "-s", before.object])).trim()) > SHARE_LIMITS.noteBytes) return { state: "too_large" };
      const text = await textOf(before.object);
      if (text === null) return { state: "not_a_note" };
      const now = await entryAt(head);
      // What is there now and cannot be read as a note is refused by `teamBase` later; it is never equal to the old text.
      const current = now && now.mode === "100644" && Number((await this.ok(["cat-file", "-s", now.object])).trim()) <= SHARE_LIMITS.noteBytes ? await textOf(now.object) : null;
      return { state: "found", text, current, there: now !== null };
    });
  }

  private async statusNow(busy = false): Promise<BrainStatus> {
    let ahead = 0;
    let behind = 0;
    if (await this.hasCommit("HEAD")) {
      if (await this.hasCommit(this.remoteRef())) {
        const counts = (await this.run(["rev-list", "--left-right", "--count", `HEAD...${this.remoteRef()}`])).stdout.trim().split(/\s+/);
        ahead = Number(counts[0]) || 0;
        behind = Number(counts[1]) || 0;
      } else if (this.record.remote) {
        ahead = Number((await this.run(["rev-list", "--count", "HEAD"])).stdout.trim()) || 0;
      }
    }
    const problem = this.problem;
    const hostKeys = this.hostKeysNow();
    // The shared layer has nothing to send and no conflict of its own: a problem is an error or offline.
    const state: BrainState = busy && !problem ? "syncing"
      : problem?.kind === "offline" ? "offline"
        : problem && this.receives ? "error"
          : problem?.kind === "conflict" ? "conflict"
            : problem?.kind === "error" ? "error"
              : problem?.kind === "read_only" ? "read_only"
                  : this.receives ? (behind ? "behind" : "synced")
                    : !this.record.remote ? "local_only"
                      : ahead ? "ahead" : behind ? "behind" : "synced";
    return {
      kind: this.record.kind,
      state,
      remote: this.record.remote,
      branch: this.record.branch,
      ahead,
      behind,
      lastSyncAt: this.record.lastSyncAt,
      conflictFiles: problem?.kind === "conflict" ? problem.files : [],
      conflictBy: problem?.kind === "conflict" ? problem.by : null,
      merging: problem?.kind === "conflict" && problem.merging === true,
      error: problem?.message ?? null,
      errorCode: problem?.code ?? null,
      errorData: problem?.data ?? (hostKeys ? { hostKeys } : null),
      repairable: this.repairable,
      fixInNotes: problem?.kind === "error" && problem.cause === "secret",
      unshared: this.unshared,
      notices: [...this.notices],
      excluded: [...this.record.excluded],
    };
  }

  /**
   * What the server offers and what was known when its key changed (G96): asked in the background, never inside the
   * brain's queue, one scan at a time, and kept for a while (`HOST_SCAN_KEPT_MS`). Null until the first scan answered:
   * the status never waits for it. Confirming (`host-key`) scans afresh.
   */
  private hostKeysNow(): HostKeys | null {
    if (this.problem?.code !== "host_changed" || !this.record.remote || !this.options.hostKeys) {
      this.hostScan = null;
      return null;
    }
    const scan = this.hostScan;
    if (scan && (scan.running || this.now() - scan.at < HOST_SCAN_KEPT_MS)) return scan.keys;
    const next = { at: this.now(), running: true, keys: scan?.keys ?? null };
    this.hostScan = next;
    void this.options.hostKeys(this.record.remote).catch(() => null).then((keys) => {
      next.running = false;
      next.at = this.now();
      if (keys) next.keys = keys;
    });
    return next.keys;
  }

  /** Called once after loading a brain: its local excludes, and a merge a chat was still doing. */
  open(): Promise<BrainStatus> {
    return this.lock(async () => {
      await this.writeLocalExcludes();
      // A personal brain from before ronde 5 has no rule yet (T1): it gets it now, before any git work. It turns
      // conversions off, the safe way; a rule that differs is not overwritten but stops the brain (`guard`).
      if (!this.receives && await readFile(this.attributesFile, "utf8").catch(() => null) === null) {
        await this.writeAttributes();
        this.log("info", "personal brain info/attributes written");
      }
      if (await this.mergeInProgress()) {
        const files = await this.conflictFiles();
        this.problem = { kind: "conflict", code: "merging", message: SYNC_MESSAGES.merging, files, by: await this.lastAuthor(files), merging: true };
      }
      await this.guard();
      return this.statusNow();
    });
  }

  // --- adding a brain ---------------------------------------------------------

  /**
   * A personal brain in a folder that stays where it is (plan §5.1.1): the
   * history lives outside it (`gitDir`, in userData), no `.git` in the
   * vault, Markdown only, nothing ever sent until a remote is linked.
   */
  static async initLocal(input: Omit<BrainSyncOptions, "record"> & { id: string; path: string; gitDir: string; excluded?: readonly string[] }): Promise<BrainSync> {
    await mkdir(input.path, { recursive: true });
    await mkdir(dirname(input.gitDir), { recursive: true });
    const fresh = await readdir(input.gitDir).catch(() => null) === null;
    const sync = new BrainSync({
      ...input,
      record: {
        id: input.id, kind: "personal", path: input.path, gitDir: input.gitDir, remote: null, branch: "main",
        lastSyncedRemote: null, lastSyncAt: null, gitConfig: null, excluded: [...(input.excluded ?? [])],
      },
    });
    if (fresh) await sync.ok(["init", "-q", "-b", "main"]);
    await sync.writeLocalExcludes();
    // Before anything is recorded, merged or checked out, also before a repository is linked later (T1).
    await sync.writeAttributes();
    await sync.rememberConfig();
    return sync;
  }

  /**
   * The shared layer of a project (plan §4.1; contract B9, B10): a full clone without checkout,
   * with `core.symlinks=false` (a link of the team lands as a small text file, fase 4), then the
   * checkout of everything. Always kind "shared", in a folder of BonzaiWork's own that is absent
   * or empty.
   *
   * - A repository without `_system/Registry.md` is not a brain of the template: `not_a_brain`.
   * - An empty repository is set up with the project brain template, recorded as "Brein ingericht"
   *   and sent to the branch: the only thing that goes to the team in fase 3. So a shared layer
   *   always has a branch on the remote.
   *
   * On failure the folder is gone: nothing half is left behind.
   */
  static async clone(input: Omit<BrainSyncOptions, "record"> & { id: string; remote: string; path: string; timeoutMs?: number }): Promise<BrainSync> {
    const existing = await readdir(input.path).catch(() => null);
    // The caller clears its own folder first (server-hooks.ts); anything else is never removed here.
    if (existing?.length || (existing === null && await stat(input.path).catch(() => null))) throw new Error(`clone target is not empty: ${input.path}`);
    const parent = dirname(input.path);
    await mkdir(parent, { recursive: true });
    const cloned = await input.git.run(["clone", "--quiet", "--no-checkout", "--config", "core.symlinks=false", "--origin", "origin", input.remote, input.path], { cwd: parent, timeoutMs: input.timeoutMs ?? 600_000 });
    if (cloned.exitCode !== 0 || cloned.timedOut) {
      await rm(input.path, { recursive: true, force: true });
      const problem = classifyGitError(cloned.stderr, cloned.timedOut);
      input.log?.("warn", "brain clone failed", { problem, stderr: cloned.stderr.trim().slice(-500) });
      throw new BrainCloneError(problem, fetchProblemMessage(problem, input.platform));
    }
    try {
      const base = { cwd: input.path };
      const head = await input.git.run(["symbolic-ref", "--short", "-q", "refs/remotes/origin/HEAD"], base);
      const branch = head.stdout.trim().replace(/^origin\//, "") || "main";
      const sync = new BrainSync({
        ...input,
        record: { id: input.id, kind: "shared", path: input.path, gitDir: null, remote: input.remote, branch, lastSyncedRemote: null, lastSyncAt: null, gitConfig: null, excluded: [] },
      });
      await sync.writeLocalExcludes();
      // Before anything is checked out: the team's `.gitattributes` never makes a file differ from what was recorded (S4).
      await sync.writeAttributes();
      const remoteRef = `refs/remotes/origin/${branch}`;
      if (await sync.hasCommit(remoteRef)) {
        // Delen (fase 5) writes notes by the brain's own Registry.md (plan §3, step 4).
        if ((await input.git.run(["cat-file", "-e", `${remoteRef}:_system/Registry.md`], base)).exitCode !== 0) {
          throw new BrainCloneError("not_a_brain", SHARED_LAYER_MESSAGES.notABrain);
        }
        await input.git.ok(["checkout", "-q", "--no-track", "-B", branch, remoteRef], base);
        await sync.rememberCheckout();
        await sync.persist({ lastSyncedRemote: (await input.git.ok(["rev-parse", remoteRef], base)).trim(), lastSyncAt: input.now?.() ?? Date.now() });
      } else {
        await input.git.ok(["symbolic-ref", "HEAD", `refs/heads/${branch}`], base);
        const template = await applyTemplate(input.path, "project");
        const recorded = await sync.commit(setupMessage(SETUP_TITLE, template.template), template.written);
        if (!recorded.committed) throw new BrainCloneError("unknown", fetchProblemMessage("unknown", input.platform));
        // The same way to the team as sharing (R18).
        const pushed = await sync.pushToTeam((await input.git.ok(["rev-parse", "HEAD"], base)).trim());
        if (!pushed.pushed) {
          input.log?.("warn", "setting up an empty brain failed", { problem: pushed.cause, stderr: pushed.output.trim().slice(-500) });
          throw new BrainCloneError(pushed.cause, fetchProblemMessage(pushed.cause, input.platform));
        }
        input.log?.("info", "empty brain set up with the template", { template: template.template });
      }
      await sync.rememberConfig();
      return sync;
    } catch (error) {
      await rm(input.path, { recursive: true, force: true });
      if (error instanceof BrainCloneError) throw error;
      if (error instanceof GitError) input.log?.("error", "brain clone setup failed", { stderr: error.result.stderr.trim().slice(-500) });
      throw new BrainCloneError("unknown", fetchProblemMessage("unknown", input.platform));
    }
  }
}

/** `YYYYMMDD-HHMM` (UTC), with seconds when two copies in one minute must not meet: a folder name under `_bewaard/`. */
export function stampOf(at: number, seconds: boolean): string {
  return new Date(at).toISOString().slice(0, seconds ? 19 : 16).replace(/[-:]/g, "").replace("T", "-");
}

/** The first commit of a brain; it names the starter the brain was set up from. */
function setupMessage(title: string, template: string): string {
  return `${title}\n\nSjabloon: ${template}\nVia BonzaiWork\n`;
}

export class BrainCloneError extends Error {
  constructor(readonly problem: RemoteProblem | "not_a_brain" | "unrelated_history", message: string) {
    super(message);
    this.name = "BrainCloneError";
  }
}
