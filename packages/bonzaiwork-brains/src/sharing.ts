import { randomBytes } from "node:crypto";
import { lstat, mkdir, rename, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { PROJECT_FOLDER_NAME_MAX } from "@bonzaiwork/policy";

import type { ToolAnswer } from "./mcp.ts";
import { SHARE_MESSAGES } from "./messages.ts";
import { isList, logKeptProblem, plainFolder, putAside, readKeptJson, storageCode, writeNewTree, type StorageCode } from "./plain-fs.ts";
import {
  appendsTo, blobId, countProblem, NOT_SHARED_FOLDER, noteOutcome, notesProblems, noteText, SHARE_LIMITS, sharedPath, sharedPathRefusal, shareVersion,
  shareView, titleProblem, type CheckedNote, type NoteProblem, type ShareNote, type ShareFailure, type ShareOutcome, type ShareProblem, type ShareProposal,
  type ShareProposalView, type ShareRouteError, type ShareState,
} from "./share.ts";
import { stampOf, type Author, type BrainSync, type TeamRefusal, type TeamSend } from "./sync.ts";
import { isRecord, keptPaths } from "./trust.ts";

/**
 * Delen op verzoek, fase 5: the share proposals and what happens with them (D1 to D3, D8 to D15). The AI offers
 * notes with `brein_delen`; the server checks them and freezes them here, in memory, with `shares.json` as the
 * keeping (read only at the start). After that nothing is read from the AI, the disk or the werkmap: on the
 * user's click (`decide`, only with the host's token) exactly these notes go to the team (`BrainSync.sendToTeam`).
 * What is not shared (a conflict, a failure) goes to `<werkmap>/Niet gedeeld/<stamp>/`: nothing is lost.
 */
export type SharingHost = {
  /** `<stateDir>/shares.json`. */
  file: string;
  /** The shared layer of a project (kind `project`) while it is active, or null. */
  layer(workspaceId: string): BrainSync | null;
  /** Whether the project has a shared layer registered, also while it is not active (its werkmap missing for a moment). */
  registered(workspaceId: string): boolean;
  /** The project's werkmap (its workspace's folder), or null when that workspace is gone. */
  werkmap(workspaceId: string): string | null;
  /** The name and e-mail the user set; never a guess from this computer (R9). */
  author(): Author | null;
  readOnly(): boolean;
  /** The workspace the calling chat runs in, and the chat the user sees (a sub-task's parent): from the engine, never from the AI. */
  chatOf(sessionId: string): Promise<{ workspaceId: string | null; chatId: string }>;
  /** Brings a shared layer up to date before a proposal, when that can be done in a few seconds. */
  refresh(workspaceId: string): Promise<void>;
  /** What was kept in a werkmap goes into the personal brain's history (now, or at the next quiet moment). */
  recordPersonal(): Promise<void>;
  log(level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>): void;
  now?(): number;
  /** Tests only: how `shares.json` is written (by default atomically, `0o600`). */
  writeFile?(text: string): Promise<void>;
};

/** The answer of the decision route for a share proposal. */
export type ShareDecision = { ok: true; share: ShareProposalView } | { ok: false; status: 400 | 403 | 404 | 409; code: ShareRouteError };

/** How long a proposal and its outcome are kept (R14): a rejected one goes at once. */
export const SHARE_KEPT_MS = 24 * 60 * 60_000;

const STATES: readonly ShareState[] = ["open", "sharing", "waiting", "shared", "conflict", "failed", "rejected"];
const PROBLEMS: readonly ShareProblem[] = ["conflict", "secret", "too_large", "unsafe_path", "not_clean", "read_only", "no_access", "layer_gone", "unknown", "hidden_characters", "restarted"];

const stringOrNull = (value: unknown): string | null => (typeof value === "string" ? value : null);
const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);

function readNote(value: unknown): ShareNote | null {
  if (!isRecord(value) || typeof value.path !== "string" || typeof value.content !== "string") return null;
  // Whether both additions stay follows from the path, never from the file (D9).
  return { path: value.path, content: value.content, base: stringOrNull(value.base), previous: stringOrNull(value.previous), appends: appendsTo(value.path) };
}

function readOutcome(value: unknown): ShareOutcome | null {
  if (!isRecord(value) || typeof value.at !== "number") return null;
  return {
    at: value.at, commit: stringOrNull(value.commit), problem: PROBLEMS.find((problem) => problem === value.problem) ?? null,
    path: stringOrNull(value.path), line: numberOrNull(value.line), by: stringOrNull(value.by), keptIn: stringOrNull(value.keptIn), later: value.later === true,
  };
}

/** One proposal as `shares.json` keeps it; anything this version does not know is dropped. */
function readShare(value: unknown): ShareProposal | null {
  if (!isRecord(value) || !Array.isArray(value.notes)) return null;
  const state = STATES.find((known) => known === value.state);
  const notes = value.notes.map(readNote);
  if (typeof value.id !== "string" || !value.id.startsWith("share_") || typeof value.workspaceId !== "string" || typeof value.chatId !== "string"
    || typeof value.title !== "string" || typeof value.at !== "number" || !state || state === "rejected") return null;
  const kept = notes.filter((note): note is ShareNote => note !== null);
  if (kept.length !== notes.length) return null;
  return {
    id: value.id, workspaceId: value.workspaceId, chatId: value.chatId, title: value.title, notes: kept, at: value.at, state, outcome: readOutcome(value.outcome),
    approved: value.approved === true, waitingFor: null,
  };
}

/** The sentence for the AI for a problem of a note or of the proposal (D14); `position` is where a path is in the proposal (1 for the first). */
function noteSentence(problem: NoteProblem, position: (path: string) => number): string {
  if (problem.problem === "hidden_characters") return (problem.team ? SHARE_MESSAGES.teamHidden : SHARE_MESSAGES.hiddenCharacters)(problem.path, problem.line);
  if (problem.problem === "unsafe_path") {
    if (problem.refusal === "secret") return SHARE_MESSAGES.pathSecret(position(problem.path));
    if (problem.refusal === "name_too_long") return SHARE_MESSAGES.path.name_too_long(problem.path, PROJECT_FOLDER_NAME_MAX);
    return SHARE_MESSAGES.path[problem.refusal](problem.path);
  }
  if (problem.problem === "too_large") return SHARE_MESSAGES.tooLarge(problem.path, SHARE_LIMITS.noteBytes);
  if (problem.problem === "secret") return SHARE_MESSAGES.secret(problem.path, problem.line, problem.reason);
  if (problem.problem === "whitespace") return SHARE_MESSAGES.whitespace(problem.path, problem.line);
  if (problem.problem === "obsidian") return SHARE_MESSAGES.obsidian(problem.path);
  if (problem.problem === "spelling") return SHARE_MESSAGES.spelling(problem.path, problem.other);
  return SHARE_MESSAGES.total(SHARE_LIMITS.totalBytes);
}

function teamSentence(path: string, refusal: TeamRefusal): string {
  return refusal.kind === "near_name" ? SHARE_MESSAGES.team.near_name(path, refusal.existing) : SHARE_MESSAGES.team[refusal.kind](path);
}

/**
 * What the AI offered, read without trusting its shape: the title, the notes (path without `_gedeeld/`, text as it goes,
 * and `position`: its place in what the AI offered, 1 for the first, also when one before it was malformed; G89), or
 * what is wrong with the offer itself.
 */
function readOffer(args: Record<string, unknown>): { title: string; notes: Array<{ path: string; content: string; position: number }>; problems: string[] } {
  const problems: string[] = [];
  const title = typeof args.titel === "string" ? args.titel.trim() : "";
  const titled = titleProblem(title);
  if (titled) problems.push(titled === "too_long" ? SHARE_MESSAGES.title.too_long(SHARE_LIMITS.titleChars) : SHARE_MESSAGES.title[titled]);
  const given = Array.isArray(args.notities) ? args.notities : [];
  if (countProblem(given.length)) problems.push(SHARE_MESSAGES.count(given.length, SHARE_LIMITS.notes));
  const notes: Array<{ path: string; content: string; position: number }> = [];
  for (const [at, item] of given.slice(0, SHARE_LIMITS.notes).entries()) {
    if (!isRecord(item) || typeof item.pad !== "string" || typeof item.inhoud !== "string") {
      if (!problems.includes(SHARE_MESSAGES.shape)) problems.push(SHARE_MESSAGES.shape);
      continue;
    }
    notes.push({ path: sharedPath(item.pad.trim()), content: noteText(item.inhoud, null), position: at + 1 });
  }
  return { title, notes, problems };
}

/** The notes as they go, for the rules (`notesProblems`): an existing path is one the team had at the proposal (B6). */
const asChecked = (notes: readonly ShareNote[]): CheckedNote[] => notes.map((note) => ({ path: note.path, content: note.content, team: note.previous, merged: false }));

/** Why a proposal leaves the list when nothing more is known, as the outcome the user sees when they had approved it (`retire`). */
const UNKNOWN: ShareFailure = { problem: "unknown", path: null, line: null };

/**
 * Why a proposal leaves the list when it lapsed or a new one of its chat replaced it (fase 7, A49): only one approved in
 * an earlier run is still open then (in this run an approved one is on its way or waiting), so it was not sent because
 * BonzaiWork started again.
 */
const RESTARTED: ShareFailure = { problem: "restarted", path: null, line: null };

/**
 * Why a proposal that can still go does not pass the rules of a proposal (S4), or null: the title, the number of notes,
 * and every note as it goes, with the same functions as `propose`; and every note's `previous` must be the text of its
 * `base`, so that the card compares with what the team has (ronde 7, S3). At the start, on what `shares.json` holds,
 * which this run did not check itself.
 */
function failsChecks(share: ShareProposal): ShareFailure | null {
  if (titleProblem(share.title) !== null || countProblem(share.notes.length) !== null) return UNKNOWN;
  const unbound = share.notes.find((note) => (note.base === null || note.previous === null ? note.base !== note.previous : blobId(note.previous, note.base) !== note.base));
  if (unbound) return { problem: "unknown", path: unbound.path, line: null };
  const [problem] = notesProblems(asChecked(share.notes));
  return problem ? noteOutcome(problem) : null;
}

export function createSharing(host: SharingHost) {
  const now = () => host.now?.() ?? Date.now();
  let shares: ShareProposal[] = [];
  /** Who the user was at the click, per proposal, in this run only: what waits goes as them (C8), and only what was clicked in this run goes (C9). */
  const approvals = new Map<string, Author>();
  /**
   * The commits sent per proposal without an answer (over time, B7), in this run only, never in `shares.json` (X4): a
   * new try first looks whether one of them is the team's already. After a restart the user clicks again; what is at the
   * team by then leaves nothing to write, and is shared.
   */
  const sent = new Map<string, string[]>();

  async function writeAtomically(text: string): Promise<void> {
    await mkdir(dirname(host.file), { recursive: true });
    const temporary = `${host.file}.tmp-${randomBytes(6).toString("hex")}`;
    await writeFile(temporary, text, { mode: 0o600 });
    await rename(temporary, host.file);
  }

  /**
   * `shares.json` is the keeping, memory the truth (B2, B3): writes go one after another, each with what is in memory
   * when it starts, so an older picture never ends up over a newer one. A write that fails is logged and the next one
   * puts it right; it never leaves a proposal halfway.
   */
  let writing: Promise<void> = Promise.resolve();
  /** False when `shares.json` could not be read nor put aside at the start: it is never written over then (X3). */
  let writable = true;
  /** What the start found when `shares.json` could not be read whole (G89): for the app, not only in the log. */
  let notice: StorageCode | null = null;
  function save(): Promise<void> {
    if (!writable) return writing;
    const write = async () => {
      try {
        const text = `${JSON.stringify(shares, null, 2)}\n`;
        await (host.writeFile ? host.writeFile(text) : writeAtomically(text));
      } catch (error) {
        host.log("warn", "shares.json not written; it is written again at the next change", { error: String(error) });
      }
    };
    writing = writing.then(write);
    return writing;
  }

  function put(next: ShareProposal): ShareProposal {
    shares = shares.map((share) => (share.id === next.id ? next : share));
    return next;
  }

  const find = (id: string) => shares.find((share) => share.id === id);

  /**
   * R14: an open proposal and an outcome go 24 hours later (an approved one through `retire`). What is still on its way
   * (sharing, waiting) stays, and so does what could not be shared and could not be kept in the werkmap either (D10):
   * then this is the only copy. An outcome without notes (`retire` at the start, G89) has nothing to lose.
   */
  function expired(share: ShareProposal): boolean {
    if (share.state === "sharing" || share.state === "waiting") return false;
    if ((share.state === "conflict" || share.state === "failed") && !share.outcome?.keptIn && share.notes.length) return false;
    return now() - (share.outcome?.at ?? share.at) > SHARE_KEPT_MS;
  }

  async function prune(): Promise<void> {
    const lapsed = shares.filter(expired);
    if (!lapsed.length) return;
    await retire(lapsed.map((share) => [share, RESTARTED]));
    await save();
  }

  /** Who it goes as: who clicked, once clicked; until then who is set now (the card shows it). */
  const authorOf = (share: ShareProposal): Author | null => approvals.get(share.id) ?? host.author();
  const view = (share: ShareProposal): ShareProposalView => shareView(share, authorOf(share));

  /**
   * The user's own version where it is not lost (D10): every note as `<werkmap>/Niet gedeeld/<stamp>/<path>`, in a
   * folder of its own (never over anything, never through a link, whole or not at all), recorded in the personal
   * brain. The names as in `_bewaard` (`keptPaths`): never one an engine loads as instructions; a note with a part
   * that starts with a dot is left out, as no proposal can have one (`sharedPathRefusal`; ronde 8, V7). Null when
   * that could not be done: the content then stays in `shares.json`.
   */
  async function keep(share: ShareProposal): Promise<string | null> {
    const werkmap = host.werkmap(share.workspaceId);
    try {
      if (!werkmap || !(await lstat(werkmap).catch(() => null))?.isDirectory()) throw new Error("no werkmap");
      const top = join(werkmap, NOT_SHARED_FOLDER);
      if (await plainFolder(top) !== "ok") throw new Error(`${NOT_SHARED_FOLDER} is in the way`);
      const shown = share.notes.filter((note) => !note.path.split("/").some((part) => part.startsWith(".")));
      if (shown.length < share.notes.length) host.log("warn", "notes with a hidden name are not kept in the werkmap", { share: share.id, count: share.notes.length - shown.length });
      const files = shown.map((note): [string[], Buffer] => [note.path.split("/"), Buffer.from(note.content, "utf8")]);
      const folder = await writeNewTree(top, stampOf(now(), true), keptPaths(files));
      await host.recordPersonal().catch((error: unknown) => host.log("warn", "kept share not recorded in the personal brain yet", { error: String(error) }));
      return `${NOT_SHARED_FOLDER}/${basename(folder)}`;
    } catch (error) {
      host.log("warn", "a share that did not go could not be kept in its werkmap; it stays in shares.json", { share: share.id, error: String(error) });
      return null;
    }
  }

  const outcomeOf = (later: boolean): ShareOutcome => ({ at: now(), commit: null, problem: null, path: null, line: null, by: null, keptIn: null, later });

  /**
   * A proposal that ended without going (`retire`, `settle`; its outcome is in the list already): the user's version
   * goes to the werkmap with `keep()`, and its outcome says where. Returns that folder (null: not kept).
   */
  async function keepVersion(share: ShareProposal): Promise<string | null> {
    const keptIn = await keep(share);
    const current = find(share.id);
    if (current?.outcome) put({ ...current, outcome: { ...current.outcome, keptIn } });
    return keptIn;
  }

  /**
   * The one place where a proposal leaves the list other than by the user's own "no" (ronde 7, S1, Z2): it lapsed, a
   * new proposal of its chat replaced it, its layer went, or it no longer passes the rules at the start. One that can
   * still go and that the user approved (`approved`, kept in `shares.json`, also from an earlier run) never goes without
   * a copy: its version goes to the werkmap with `keep()` (without one it stays here, as with every outcome, D10) and it
   * ends as `failed` with `why`, an outcome the user sees. With `explain` (the rules at the start, G89) an open one the
   * user never approved ends as `failed` with `why` too, without its notes and without a copy (the card could not show
   * them as they are), so that its card does not vanish without a word; it lapses like any outcome. Anything else goes,
   * without a copy: one the user never approved, or an outcome that ran its time.
   * Every proposal is taken off the list before anything is awaited, so that it can leave only once.
   */
  async function retire(leaving: ReadonlyArray<readonly [ShareProposal, ShareFailure]>, explain = false): Promise<void> {
    const kept: ShareProposal[] = [];
    for (const [share, why] of leaving) {
      approvals.delete(share.id);
      sent.delete(share.id);
      if (share.approved && (share.state === "open" || share.state === "waiting")) {
        kept.push(put({ ...share, state: "failed", outcome: { ...outcomeOf(true), ...why } }));
      } else if (explain && share.state === "open") {
        put({ ...share, notes: [], state: "failed", outcome: { ...outcomeOf(false), ...why } });
      } else {
        shares = shares.filter((candidate) => candidate.id !== share.id);
      }
    }
    for (const share of kept) {
      const keptIn = await keepVersion(share);
      host.log("warn", "an approved share proposal could not go; the user's version is kept", { share: share.id, problem: share.outcome?.problem ?? null, keptIn });
    }
  }

  /** What `sendToTeam` did, as the outcome of the proposal (and its own version kept where it did not go). */
  async function settle(id: string, done: TeamSend, later: boolean, waitingFor: "connection" | "layer"): Promise<ShareProposal | null> {
    const share = find(id);
    if (!share) return null;
    if (done.state === "waiting") return put({ ...share, state: "waiting", waitingFor });
    approvals.delete(id);
    sent.delete(id);
    const outcome = outcomeOf(later);
    if (done.state === "shared") return put({ ...share, state: "shared", outcome: { ...outcome, commit: done.commit } });
    await keepVersion(done.state === "conflict"
      ? put({ ...share, state: "conflict", outcome: { ...outcome, problem: "conflict", path: done.path, by: done.by } })
      : put({ ...share, state: "failed", outcome: { ...outcome, problem: done.problem, path: done.path, line: done.line } }));
    return find(id) ?? null;
  }

  /**
   * The one way to the team (D15): these notes, with the title on the card, to the shared layer of the project,
   * as who clicked. Checked again there, on what is really written (D4); the text comes from memory, never from disk.
   */
  async function run(id: string, later: boolean): Promise<ShareProposal | null> {
    const share = find(id);
    const author = approvals.get(id);
    if (!share || !author) return share ?? null;
    let done: TeamSend;
    let waitingFor: "connection" | "layer" = "connection";
    try {
      const layer = host.layer(share.workspaceId);
      if (!layer) waitingFor = "layer";
      // Not there now but still registered (its werkmap missing for a moment, starting): it waits, as without a
      // connection, and goes once the layer is back (ronde 8, V13); `layerGone` says when it is gone for good (X2).
      const absent: TeamSend = later || host.registered(share.workspaceId) ? { state: "waiting" } : { state: "failed", problem: "layer_gone", path: null, line: null };
      done = !layer ? absent : await layer.sendToTeam({
        notes: share.notes,
        // The title as on the card; no chat id in the team's history (R2, D12).
        message: `${share.title}\n\nGedeeld via BonzaiWork\n`,
        author,
        sent: sent.get(id) ?? [],
        sending: (commit) => { sent.set(id, [...sent.get(id) ?? [], commit]); },
      });
    } catch (error) {
      host.log("error", "sharing failed", { share: id, error: String(error) });
      done = { state: "failed", problem: "unknown", path: null, line: null };
    }
    const settled = await settle(id, done, later, waitingFor);
    await save();
    host.log("info", "share proposal settled", { share: id, state: settled?.state ?? null, problem: settled?.outcome?.problem ?? null });
    return settled;
  }

  return {
    /**
     * At the start: `shares.json` as it was kept. What was on its way when the server stopped (sharing, waiting) is
     * open again, from now, so that it does not lapse at once (C9, X4): nothing goes without a click of this run, and
     * there is no check at the start.
     */
    async load(): Promise<void> {
      approvals.clear();
      sent.clear();
      // Unreadable or cut off (X3): never written over. It goes aside, with what may be the only copy of a version.
      const kept = await readKeptJson(host.file, stampOf(now(), true), isList);
      shares = [];
      logKeptProblem("shares.json", kept, host.log);
      notice = storageCode(kept);
      if (kept.kind === "stuck") writable = false;
      if (kept.kind !== "read") return;
      const read = kept.value.map(readShare).filter((share): share is ShareProposal => share !== null);
      // What this version cannot read is left out of the list; the file as it was goes aside first, never written over (ronde 8, V8).
      if (read.length < kept.value.length) {
        const aside = await putAside(host.file, stampOf(now(), true));
        logKeptProblem("shares.json", aside, host.log, { left: kept.value.length - read.length });
        notice = storageCode(aside);
        if (aside.kind === "stuck") writable = false;
      }
      const reopened = (share: ShareProposal): ShareProposal => (share.state === "sharing" || share.state === "waiting" ? { ...share, state: "open", at: now() } : share);
      shares = read.map(reopened);
      // What can still go is checked again, as at the proposal; a decided one only keeps the user's version.
      const failing: Array<[ShareProposal, ShareFailure]> = [];
      for (const share of shares) {
        const why = share.state === "open" ? failsChecks(share) : null;
        if (why) failing.push([share, why]);
      }
      for (const [share] of failing) host.log("warn", "a share proposal in shares.json does not pass the checks; it ends as failed (with a copy when it was approved)", { share: share.id });
      await retire(failing, true);
      await prune();
      await save();
    },

    /** `brein_delen` (D1): the chat and the project come from the engine (`sessionId`), never from the AI's arguments. */
    async propose(sessionId: string | null, args: Record<string, unknown>): Promise<ToolAnswer> {
      const refuse = (text: string): ToolAnswer => ({ ok: false, text });
      if (!sessionId) return refuse(SHARE_MESSAGES.noSession);
      if (host.readOnly()) return refuse(SHARE_MESSAGES.readOnly);
      const { workspaceId, chatId } = await host.chatOf(sessionId);
      const layer = workspaceId ? host.layer(workspaceId) : null;
      if (!workspaceId || !layer) return refuse(SHARE_MESSAGES.noLayer);
      const offer = readOffer(args);
      const position = (path: string) => offer.notes.find((note) => note.path === path)?.position ?? 0;
      // Before a path goes to git: the path rule as it holds for any path (a name the team has may stay, B6; A3). What
      // passes it is checked once, below, against the team and on the text as it goes; every problem is said at once.
      const early = offer.notes.map((note) => sharedPathRefusal(note.path, true));
      const passed = offer.notes.filter((_, at) => !early[at]);
      const busy = () => shares.some((share) => share.chatId === chatId && (share.state === "sharing" || share.state === "waiting"));
      if (busy()) return refuse(SHARE_MESSAGES.busy);
      await host.refresh(workspaceId);
      const team = passed.length ? await layer.teamBase(passed.map((note) => note.path)) : [];
      if (!team) return refuse(SHARE_MESSAGES.unreadable);
      const notes: ShareNote[] = passed.flatMap(({ path, content }, at) => (team[at].refusal ? [] : [{
        path, content: noteText(content, team[at].previous), base: team[at].base, previous: team[at].previous, appends: appendsTo(path),
      }]));
      const problems = [
        ...offer.problems,
        ...offer.notes.flatMap((note, at) => { const refusal = early[at]; return refusal ? [noteSentence({ problem: "unsafe_path", path: note.path, refusal }, position)] : []; }),
        ...team.flatMap((found) => (found.refusal ? [teamSentence(found.path, found.refusal)] : [])),
        // On the text as it goes (its line ends can be the team's, B5), with the names the team has (B6).
        ...notesProblems(asChecked(notes)).map((problem) => noteSentence(problem, position)),
      ];
      if (problems.length) return refuse(SHARE_MESSAGES.refused(problems));
      const proposal: ShareProposal = { id: `share_${randomBytes(6).toString("hex")}`, workspaceId, chatId, title: offer.title, notes, at: now(), state: "open", outcome: null, approved: false, waitingFor: null };
      // The chat may have shared meanwhile; else a new proposal replaces the open one of this chat (D2): the old id is gone.
      if (busy()) return refuse(SHARE_MESSAGES.busy);
      const replaced = shares.filter((share) => share.chatId === chatId && share.state === "open");
      shares = [...shares, proposal];
      await retire(replaced.map((share) => [share, RESTARTED]));
      await save();
      host.log("info", "share proposed", { share: proposal.id, notes: notes.length });
      return { ok: true, text: SHARE_MESSAGES.proposed(notes.length, basename(host.werkmap(workspaceId) ?? workspaceId)) };
    },

    /** What the start found when `shares.json` could not be read whole (`StorageCode`); null after an ordinary start. */
    notice: (): StorageCode | null => notice,

    /** Open, on its way and waiting, and what ended in the last 24 hours; of every chat. */
    async list(): Promise<ShareProposalView[]> {
      await prune();
      return shares.map(view);
    },

    /**
     * The user's click (D3, D5): only with the version the card showed. Yes: the server shares and answers when it
     * is done (also a conflict, a failure or waiting is an answer, not an error). No: in `open` and `waiting`; the
     * proposal goes at once, with its content (R14).
     */
    async decide(id: string, decision: "accept" | "reject", version: string): Promise<ShareDecision> {
      await prune();
      if (!version) return { ok: false, status: 400, code: "version_missing" };
      const share = find(id);
      if (!share) return { ok: false, status: 404, code: "proposal_not_found" };
      // The version the card showed covers the notes and the name on it (`shareVersion`).
      if (shareVersion(share, authorOf(share)) !== version) return { ok: false, status: 409, code: "share_changed" };
      if (decision === "reject") {
        if (share.state !== "open" && share.state !== "waiting") return { ok: false, status: 409, code: "share_decided" };
        const shown = view({ ...share, notes: [], state: "rejected" });
        shares = shares.filter((candidate) => candidate.id !== id);
        approvals.delete(id);
        sent.delete(id);
        await save();
        return { ok: true, share: shown };
      }
      if (share.state !== "open") return { ok: false, status: 409, code: "share_decided" };
      if (host.readOnly()) return { ok: false, status: 403, code: "read_only" };
      const author = host.author();
      if (!author) return { ok: false, status: 409, code: "author_missing" };
      // Taken before anything waits: a second click finds it decided.
      approvals.set(id, author);
      put({ ...share, state: "sharing", approved: true });
      await save();
      const settled = await run(id, false);
      return { ok: true, share: view(settled ?? { ...share, notes: [], state: "rejected" }) };
    },

    /**
     * After the layer was brought up to date online: what waited for a connection after a click in this run goes
     * now (D11, step 12), as who clicked.
     */
    async retry(workspaceId: string): Promise<void> {
      for (const share of shares.filter((candidate) => candidate.workspaceId === workspaceId && candidate.state === "waiting")) {
        const current = find(share.id);
        if (current?.state !== "waiting" || !approvals.has(share.id)) continue;
        put({ ...current, state: "sharing" });
        await save();
        await run(share.id, true);
      }
    },

    /**
     * The layer was taken away (R15, after its queue was done): what can still go leaves the list (`retire`): an open
     * proposal never approved without a copy; a waiting one, or one approved in an earlier run, fails (`layer_gone`)
     * with the user's version kept in the werkmap.
     */
    async layerGone(workspaceId: string): Promise<void> {
      const ours = shares.filter((share) => share.workspaceId === workspaceId && (share.state === "open" || share.state === "waiting"));
      if (!ours.length) return;
      await retire(ours.map((share) => [share, { problem: "layer_gone", path: null, line: null }]));
      await save();
    },
  };
}

export type Sharing = ReturnType<typeof createSharing>;
