import { randomBytes } from "node:crypto";
import { lstat, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";

import { SHARE_MESSAGES } from "./messages.ts";
import { freshFolder, plainFolder, writeNewFileIn } from "./plain-fs.ts";
import {
  appendsTo, cardVersion, NOT_SHARED_FOLDER, noteProblem, noteText, runsInObsidian, SHARE_LIMITS, sharedPath, shareVersion, shareView, titleProblem,
  type NoteProblem, type ShareNote, type ShareOutcome, type ShareProblem, type ShareProposal, type ShareProposalView,
  type ShareRouteError, type ShareState,
} from "./share.ts";
import { stampOf, type Author, type BrainSync, type TeamRefusal, type TeamSend } from "./sync.ts";
import { isRecord, pathKey } from "./trust.ts";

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
  /** The shared layer of a project (kind `project`), or null. */
  layer(workspaceId: string): BrainSync | null;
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
};

/** The answer to `brein_delen`, for the AI. */
export type ShareToolAnswer = { ok: boolean; text: string };

/** The answer of the decision route for a share proposal. */
export type ShareDecision = { ok: true; share: ShareProposalView } | { ok: false; status: 400 | 403 | 404 | 409; code: ShareRouteError };

/** How long a proposal and its outcome are kept (R14): a rejected one goes at once. */
export const SHARE_KEPT_MS = 24 * 60 * 60_000;

const STATES: readonly ShareState[] = ["open", "sharing", "waiting", "shared", "conflict", "failed", "rejected"];
const PROBLEMS: readonly ShareProblem[] = ["conflict", "secret", "too_large", "unsafe_path", "not_clean", "read_only", "no_access", "layer_gone", "unknown"];

const stringOrNull = (value: unknown): string | null => (typeof value === "string" ? value : null);
const numberOrNull = (value: unknown): number | null => (typeof value === "number" ? value : null);

function readNote(value: unknown): ShareNote | null {
  if (!isRecord(value) || typeof value.path !== "string" || typeof value.content !== "string" || typeof value.appends !== "boolean") return null;
  return { path: value.path, content: value.content, base: stringOrNull(value.base), previous: stringOrNull(value.previous), appends: value.appends };
}

function readOutcome(value: unknown): ShareOutcome | null {
  if (!isRecord(value) || typeof value.at !== "number") return null;
  return {
    at: value.at, commit: stringOrNull(value.commit), problem: PROBLEMS.find((problem) => problem === value.problem) ?? null,
    path: stringOrNull(value.path), line: numberOrNull(value.line), by: stringOrNull(value.by), keptIn: stringOrNull(value.keptIn), later: value.later === true,
  };
}

/** One proposal as `shares.json` keeps it; anything this version does not know is dropped. One that was being shared when the app stopped waits again. */
function readShare(value: unknown): ShareProposal | null {
  if (!isRecord(value) || !Array.isArray(value.notes)) return null;
  const state = STATES.find((known) => known === value.state);
  const notes = value.notes.map(readNote);
  if (typeof value.id !== "string" || !value.id.startsWith("share_") || typeof value.workspaceId !== "string" || typeof value.chatId !== "string"
    || typeof value.title !== "string" || typeof value.version !== "string" || typeof value.at !== "number" || !state || state === "rejected") return null;
  const kept = notes.filter((note): note is ShareNote => note !== null);
  if (kept.length !== notes.length) return null;
  return {
    id: value.id, workspaceId: value.workspaceId, chatId: value.chatId, title: value.title, notes: kept, version: value.version, at: value.at,
    state: state === "sharing" ? "waiting" : state, outcome: readOutcome(value.outcome),
  };
}

/** The sentence for the AI for a problem of a note (D14). */
function noteSentence(problem: NoteProblem): string {
  if (problem.problem === "hidden_characters") return SHARE_MESSAGES.hiddenCharacters(problem.path, problem.line);
  if (problem.problem === "unsafe_path") return SHARE_MESSAGES.path[problem.refusal](problem.path);
  if (problem.problem === "too_large") return SHARE_MESSAGES.tooLarge(problem.path, SHARE_LIMITS.noteBytes);
  return SHARE_MESSAGES.secret(problem.path, problem.line, problem.reason);
}

function teamSentence(path: string, refusal: TeamRefusal): string {
  return refusal.kind === "near_name" ? SHARE_MESSAGES.team.near_name(path, refusal.existing) : SHARE_MESSAGES.team[refusal.kind](path);
}

/** What the AI offered, read without trusting its shape: the title, the notes (path without `_gedeeld/`), or what is wrong. */
function readOffer(args: Record<string, unknown>): { title: string; notes: Array<{ path: string; content: string }>; problems: string[] } {
  const problems: string[] = [];
  const title = typeof args.titel === "string" ? args.titel.trim() : "";
  const titled = titleProblem(title);
  if (titled) problems.push(titled === "too_long" ? SHARE_MESSAGES.title.too_long(SHARE_LIMITS.titleChars) : SHARE_MESSAGES.title[titled]);
  const given = Array.isArray(args.notities) ? args.notities : [];
  if (given.length < 1 || given.length > SHARE_LIMITS.notes) problems.push(SHARE_MESSAGES.count(SHARE_LIMITS.notes));
  const notes: Array<{ path: string; content: string }> = [];
  for (const item of given.slice(0, SHARE_LIMITS.notes)) {
    if (!isRecord(item) || typeof item.pad !== "string" || typeof item.inhoud !== "string") {
      if (!problems.includes(SHARE_MESSAGES.shape)) problems.push(SHARE_MESSAGES.shape);
      continue;
    }
    notes.push({ path: sharedPath(item.pad.trim()), content: noteText(item.inhoud, null) });
  }
  problems.push(...offerProblems(notes));
  return { title, notes, problems };
}

/**
 * The rules for the notes themselves, at the proposal and again at the click (D4): the path rule, the limits, the
 * secrets, code for Obsidian (R6), the total, and no two notes on one path in any spelling.
 */
function offerProblems(notes: ReadonlyArray<{ path: string; content: string }>): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const note of notes) {
    const problem = noteProblem(note.path, note.content);
    if (problem) problems.push(noteSentence(problem));
    else if (runsInObsidian(note.content)) problems.push(SHARE_MESSAGES.obsidian(note.path));
    const key = pathKey(note.path);
    if (seen.has(key)) problems.push(SHARE_MESSAGES.twice(note.path));
    seen.add(key);
  }
  const total = notes.reduce((sum, note) => sum + Buffer.byteLength(note.content), 0);
  if (total > SHARE_LIMITS.totalBytes) problems.push(SHARE_MESSAGES.total(SHARE_LIMITS.totalBytes));
  return problems;
}

export function createSharing(host: SharingHost) {
  const now = () => host.now?.() ?? Date.now();
  let shares: ShareProposal[] = [];

  async function save(): Promise<void> {
    await mkdir(dirname(host.file), { recursive: true });
    const temporary = `${host.file}.tmp-${randomBytes(6).toString("hex")}`;
    await writeFile(temporary, `${JSON.stringify(shares, null, 2)}\n`, { mode: 0o600 });
    await rename(temporary, host.file);
  }

  function put(next: ShareProposal): ShareProposal {
    shares = shares.map((share) => (share.id === next.id ? next : share));
    return next;
  }

  /**
   * R14: an open proposal and an outcome go 24 hours later. What is still on its way (sharing, waiting) stays, and so
   * does what could not be shared and could not be kept in the werkmap either (D10): then this is the only copy.
   */
  function expired(share: ShareProposal): boolean {
    if (share.state === "sharing" || share.state === "waiting") return false;
    if ((share.state === "conflict" || share.state === "failed") && !share.outcome?.keptIn) return false;
    return now() - (share.outcome?.at ?? share.at) > SHARE_KEPT_MS;
  }

  async function prune(): Promise<void> {
    const kept = shares.filter((share) => !expired(share));
    if (kept.length === shares.length) return;
    shares = kept;
    await save();
  }

  const view = (share: ShareProposal): ShareProposalView => shareView(share, host.author());

  /**
   * The user's own version where it is not lost (D10): every note as `<werkmap>/Niet gedeeld/<stamp>/<path>`, in a
   * folder of its own (never over anything, never through a link), recorded in the personal brain. Null when that
   * could not be done: the content then stays in `shares.json`.
   */
  async function keep(share: ShareProposal): Promise<string | null> {
    const werkmap = host.werkmap(share.workspaceId);
    try {
      if (!werkmap || !(await lstat(werkmap).catch(() => null))?.isDirectory()) throw new Error("no werkmap");
      const top = join(werkmap, NOT_SHARED_FOLDER);
      if (await plainFolder(top) !== "ok") throw new Error(`${NOT_SHARED_FOLDER} is in the way`);
      const folder = await freshFolder(top, stampOf(now(), true));
      for (const note of share.notes) await writeNewFileIn(folder, note.path.split("/"), Buffer.from(note.content, "utf8"));
      await host.recordPersonal().catch((error: unknown) => host.log("warn", "kept share not recorded in the personal brain yet", { error: String(error) }));
      return `${NOT_SHARED_FOLDER}/${basename(folder)}`;
    } catch (error) {
      host.log("warn", "a share that did not go could not be kept in its werkmap; it stays in shares.json", { share: share.id, error: String(error) });
      return null;
    }
  }

  /** What `sendToTeam` did, as the outcome of the proposal (and its own version kept where it did not go). */
  async function settle(share: ShareProposal, sent: TeamSend, later: boolean): Promise<ShareProposal> {
    if (sent.state === "waiting") return put({ ...share, state: "waiting" });
    const outcome: ShareOutcome = { at: now(), commit: null, problem: null, path: null, line: null, by: null, keptIn: null, later };
    if (sent.state === "shared") return put({ ...share, state: "shared", outcome: { ...outcome, commit: sent.commit } });
    const keptIn = await keep(share);
    if (sent.state === "conflict") return put({ ...share, state: "conflict", outcome: { ...outcome, problem: "conflict", path: sent.path, by: sent.by, keptIn } });
    return put({ ...share, state: "failed", outcome: { ...outcome, problem: sent.problem, path: sent.path, line: sent.line, keptIn } });
  }

  /**
   * The one writer to the team (D15): these notes, with this title, to the shared layer of this project. Checked
   * again first (D4; the text comes from memory, never from disk). Fase 6 makes the notes of an action itself.
   */
  async function shareToTeam(workspaceId: string, input: { title: string; notes: readonly ShareNote[] }, author: Author): Promise<TeamSend> {
    if (titleProblem(input.title) || !input.notes.length || input.notes.length > SHARE_LIMITS.notes) return { state: "failed", problem: "unknown", path: null, line: null };
    for (const note of input.notes) {
      const problem = noteProblem(note.path, note.content);
      if (problem) return { state: "failed", problem: problem.problem === "hidden_characters" ? "unknown" : problem.problem, path: note.path, line: problem.problem === "unsafe_path" || problem.problem === "too_large" ? null : problem.line };
    }
    // Code for Obsidian in our own text (a colleague's in a note we add to, D9, is the team's already), two notes on
    // one path, too much together: the proposal refused these, so only a caller without a proposal meets them.
    if (offerProblems(input.notes).length) return { state: "failed", problem: "unknown", path: null, line: null };
    const layer = host.layer(workspaceId);
    if (!layer) return { state: "failed", problem: "layer_gone", path: null, line: null };
    // The title as on the card; no chat id in the team's history (R2, D12).
    return layer.sendToTeam({ notes: input.notes, message: `${input.title}\n\nGedeeld via BonzaiWork\n`, author });
  }

  async function run(share: ShareProposal, author: Author, later: boolean): Promise<ShareProposal> {
    let sent: TeamSend;
    try {
      sent = await shareToTeam(share.workspaceId, share, author);
    } catch (error) {
      host.log("error", "sharing failed", { share: share.id, error: String(error) });
      sent = { state: "failed", problem: "unknown", path: null, line: null };
    }
    const settled = await settle(share, sent, later);
    await save();
    host.log("info", "share proposal settled", { share: share.id, state: settled.state, problem: settled.outcome?.problem ?? null });
    return settled;
  }

  return {
    async load(): Promise<void> {
      const raw = await readFile(host.file, "utf8").catch(() => "[]");
      try {
        const parsed: unknown = JSON.parse(raw);
        shares = Array.isArray(parsed) ? parsed.map(readShare).filter((share): share is ShareProposal => share !== null) : [];
      } catch {
        shares = [];
      }
      await prune();
    },

    /** `brein_delen` (D1): the chat and the project come from the engine (`sessionId`), never from the AI's arguments. */
    async propose(sessionId: string | null, args: Record<string, unknown>): Promise<ShareToolAnswer> {
      const refuse = (text: string): ShareToolAnswer => ({ ok: false, text });
      if (!sessionId) return refuse(SHARE_MESSAGES.noSession);
      if (host.readOnly()) return refuse(SHARE_MESSAGES.readOnly);
      const { workspaceId, chatId } = await host.chatOf(sessionId);
      const layer = workspaceId ? host.layer(workspaceId) : null;
      if (!workspaceId || !layer) return refuse(SHARE_MESSAGES.noLayer);
      const offer = readOffer(args);
      if (offer.problems.length) return refuse(SHARE_MESSAGES.refused(offer.problems));
      const busy = () => shares.some((share) => share.chatId === chatId && (share.state === "sharing" || share.state === "waiting"));
      if (busy()) return refuse(SHARE_MESSAGES.busy);
      await host.refresh(workspaceId);
      const team = await layer.teamBase(offer.notes.map((note) => note.path));
      if (!team) return refuse(SHARE_MESSAGES.unreadable);
      const refused = team.flatMap((found) => (found.refusal ? [teamSentence(found.path, found.refusal)] : []));
      if (refused.length) return refuse(SHARE_MESSAGES.refused(refused));
      const notes: ShareNote[] = offer.notes.map((note, at) => ({ ...note, content: noteText(note.content, team[at].previous), base: team[at].base, previous: team[at].previous, appends: appendsTo(note.path) }));
      const proposal: ShareProposal = {
        id: `share_${randomBytes(6).toString("hex")}`, workspaceId, chatId, title: offer.title, notes,
        version: shareVersion({ workspaceId, title: offer.title, notes }), at: now(), state: "open", outcome: null,
      };
      // The chat may have shared meanwhile; else a new proposal replaces the open one of this chat (D2): the old id is gone.
      if (busy()) return refuse(SHARE_MESSAGES.busy);
      shares = [...shares.filter((share) => !(share.chatId === chatId && share.state === "open")), proposal];
      await save();
      host.log("info", "share proposed", { share: proposal.id, notes: notes.length });
      return { ok: true, text: SHARE_MESSAGES.proposed(notes.length, basename(host.werkmap(workspaceId) ?? workspaceId)) };
    },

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
      const share = shares.find((candidate) => candidate.id === id);
      if (!share) return { ok: false, status: 404, code: "proposal_not_found" };
      // The version the card showed covers the notes and the name on it (`cardVersion`).
      if (cardVersion(share, host.author()) !== version) return { ok: false, status: 409, code: "share_changed" };
      if (decision === "reject") {
        if (share.state !== "open" && share.state !== "waiting") return { ok: false, status: 409, code: "share_decided" };
        shares = shares.filter((candidate) => candidate.id !== id);
        await save();
        return { ok: true, share: view({ ...share, notes: [], state: "rejected" }) };
      }
      if (share.state !== "open") return { ok: false, status: 409, code: "share_decided" };
      if (host.readOnly()) return { ok: false, status: 403, code: "read_only" };
      const author = host.author();
      if (!author) return { ok: false, status: 409, code: "author_missing" };
      // Taken before anything waits: a second click finds it decided.
      const sharing = put({ ...share, state: "sharing" });
      await save();
      return { ok: true, share: view(await run(sharing, author, false)) };
    },

    /** After the layer was brought up to date online, and at the start: what waited for a connection goes now (D11, step 12). */
    async retry(workspaceId: string): Promise<void> {
      const author = host.author();
      if (!author) return;
      for (const share of shares.filter((candidate) => candidate.workspaceId === workspaceId && candidate.state === "waiting")) {
        const current = shares.find((candidate) => candidate.id === share.id);
        if (current?.state !== "waiting") continue;
        const sharing = put({ ...current, state: "sharing" });
        await save();
        await run(sharing, author, true);
      }
    },

    /** Every layer that has something waiting. */
    waitingLayers: (): string[] => [...new Set(shares.filter((share) => share.state === "waiting").map((share) => share.workspaceId))],

    /**
     * The layer was taken away (R15, after its queue was done): an open proposal lapses without a copy, a waiting one
     * fails (`layer_gone`) with the user's version kept in the werkmap.
     */
    async layerGone(workspaceId: string): Promise<void> {
      const ours = shares.filter((share) => share.workspaceId === workspaceId);
      if (!ours.length) return;
      shares = shares.filter((share) => share.workspaceId !== workspaceId || share.state !== "open");
      for (const share of ours.filter((candidate) => candidate.state === "waiting")) {
        await settle(share, { state: "failed", problem: "layer_gone", path: null, line: null }, true);
      }
      await save();
    },

    shareToTeam,
  };
}

export type Sharing = ReturnType<typeof createSharing>;
