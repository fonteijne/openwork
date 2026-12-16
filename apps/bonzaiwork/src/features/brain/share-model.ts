import { useMemo } from "react";

import { useShares } from "~/backend/queries";
import type { Chat, ChatStatus, HistoryAuthor, ShareNote, ShareProblem, ShareProposal } from "~/backend/types";
import { copy } from "~/copy";
import { formatDateTime } from "~/lib/format";

import { TEAM_INDEX, TODO_LIST } from "./model";
import type { DeclinedShare } from "./share-declined";

/**
 * The pure part of the share card (delen op verzoek, fase 5): how a note is named, how a changed
 * note is compared with what the team has now, which proposal belongs to a chat and what the line
 * after the turn says. No React, so it tests in node.
 */

/** A note longer than this many lines is folded on the card; it is never cut and never summarised. */
export const COLLAPSE_LINES = 15;

/** A comparison of two texts is only worked out up to this many cells; beyond it every line counts as changed. */
const MAX_DIFF_CELLS = 4_000_000;
/** Unchanged lines kept around a change in the compact view. */
const CONTEXT_LINES = 2;

/** How a line ends: `\n`, `\r\n`, or not at all (only the last line of a text). */
export type LineEnd = "lf" | "crlf" | "none";
export type Line = { text: string; end: LineEnd };

/**
 * The lines of a text, each with its line ending, so a comparison is honest about the bytes (B8). A
 * line ends at `\n` only: a lone `\r` stays in the line, as the whole note shows it. An empty text has none.
 */
export function splitLines(text: string): Line[] {
  const lines: Line[] = [];
  let start = 0;
  while (start < text.length) {
    const at = text.indexOf("\n", start);
    if (at < 0) {
      lines.push({ text: text.slice(start), end: "none" });
      break;
    }
    const crlf = at > start && text[at - 1] === "\r";
    lines.push({ text: text.slice(start, crlf ? at - 1 : at), end: crlf ? "crlf" : "lf" });
    start = at + 1;
  }
  return lines;
}

const sameLine = (a: Line | undefined, b: Line | undefined) => a !== undefined && b !== undefined && a.text === b.text && a.end === b.end;

export type DiffLine = Line & { kind: "same" | "added" | "removed" };

/**
 * Every line of both texts, in order, each marked as unchanged, removed or added; a line counts as
 * unchanged only with the same line ending. Equal beginning and end are matched first; the part between them is compared line by line. A text too large for that
 * comparison shows all its old lines as removed and all its new ones as added: nothing is left out.
 */
export function diffLines(previous: string, next: string): DiffLine[] {
  const a = splitLines(previous);
  const b = splitLines(next);
  let start = 0;
  while (start < a.length && start < b.length && sameLine(a[start], b[start])) start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && sameLine(a[endA - 1], b[endB - 1])) {
    endA -= 1;
    endB -= 1;
  }
  const head = a.slice(0, start).map((line): DiffLine => ({ kind: "same", ...line }));
  const tail = a.slice(endA).map((line): DiffLine => ({ kind: "same", ...line }));
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  return [...head, ...diffMiddle(midA, midB), ...tail];
}

function diffMiddle(a: Line[], b: Line[]): DiffLine[] {
  const removedAll = () => [...a.map((line): DiffLine => ({ kind: "removed", ...line })), ...b.map((line): DiffLine => ({ kind: "added", ...line }))];
  if (!a.length || !b.length || (a.length + 1) * (b.length + 1) > MAX_DIFF_CELLS) return removedAll();
  // Longest common subsequence of lines, filled from the end so it reads forward.
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i * width + j] = sameLine(a[i], b[j]) ? (table[(i + 1) * width + j + 1] ?? 0) + 1 : Math.max(table[(i + 1) * width + j] ?? 0, table[i * width + j + 1] ?? 0);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const lineA = a[i];
    const lineB = b[j];
    if (lineA && sameLine(lineA, lineB)) {
      out.push({ kind: "same", ...lineA });
      i += 1;
      j += 1;
    } else if (lineA && (table[(i + 1) * width + j] ?? 0) >= (table[i * width + j + 1] ?? 0)) {
      out.push({ kind: "removed", ...lineA });
      i += 1;
    } else {
      if (lineB) out.push({ kind: "added", ...lineB });
      j += 1;
    }
  }
  for (const line of a.slice(i)) out.push({ kind: "removed", ...line });
  for (const line of b.slice(j)) out.push({ kind: "added", ...line });
  return out;
}

/**
 * A line split before the white space it ends in, so a change of only that can be marked (V9): plain
 * spaces and tabs, and any other (a hard space, a thin one, a lone `\r`), which reads the same (Y8).
 * `body + trailing` is the line as it is; `spaces`, `tabs` and `other` count what is in `trailing`.
 */
export function trailingWhitespace(text: string): { body: string; trailing: string; spaces: number; tabs: number; other: number } {
  // From the end, one character at a time: a pattern like /\s*$/ tries again at every white space in the line, and
  // a line with a long stretch of white space in the middle took seconds (A52).
  let start = text.length;
  while (start > 0 && /\s/.test(text.charAt(start - 1))) start -= 1;
  const trailing = text.slice(start);
  const spaces = trailing.split(" ").length - 1;
  const tabs = trailing.split("\t").length - 1;
  return { body: text.slice(0, text.length - trailing.length), trailing, spaces, tabs, other: trailing.length - spaces - tabs };
}

export type DiffRow = DiffLine | { kind: "gap"; lines: number };

/** The compact view of a comparison: the changes with a little around them, and one row for each stretch left out. */
export function diffRows(lines: readonly DiffLine[]): DiffRow[] {
  const near = new Set<number>();
  lines.forEach((line, index) => {
    if (line.kind === "same") return;
    for (let at = Math.max(0, index - CONTEXT_LINES); at <= Math.min(lines.length - 1, index + CONTEXT_LINES); at += 1) near.add(at);
  });
  const rows: DiffRow[] = [];
  let skipped = 0;
  lines.forEach((line, index) => {
    if (line.kind !== "same" || near.has(index)) {
      if (skipped) rows.push({ kind: "gap", lines: skipped });
      skipped = 0;
      rows.push(line);
    } else {
      skipped += 1;
    }
  });
  if (skipped) rows.push({ kind: "gap", lines: skipped });
  return rows;
}

/** How many rows a note takes on the card: the changed lines with their surroundings, or the whole text when it is shown whole (or has nothing to compare with). */
export function noteRowCount(note: ShareNote, whole: boolean): number {
  if (note.previous === null || whole) return splitLines(note.content).length;
  return diffRows(diffLines(note.previous, note.content)).length;
}

/** Whether a note is long enough to be folded on the card, in the view it is shown in. */
export const isFoldable = (note: ShareNote, whole: boolean) => noteRowCount(note, whole) > COLLAPSE_LINES;

/**
 * The notes still folded, in the order they stand on the card: long enough to fold, and not opened by
 * the person. A proposal can only be shared once none is left: what goes is what was seen (U2).
 */
export function foldedNotes(notes: readonly ShareNote[], wholes: ReadonlySet<string>, opened: ReadonlySet<string>): string[] {
  return notes.filter((note) => !opened.has(note.path) && isFoldable(note, wholes.has(note.path))).map((note) => note.path);
}

/** After a share card appeared or changed, this long passes before a click decides it (B3). */
export const CHANGE_WAIT_MS = 1000;

/** What a share card showed: its content (everything on it but the author), the version sent with the decision, and the author. */
export type ShareSeen = { content: string; version: string; author: HistoryAuthor | null };

export function shareSeen(share: ShareProposal): ShareSeen {
  return { content: JSON.stringify([share.id, share.projectId, share.title, share.notes]), version: share.version, author: share.author };
}

const sameAuthor = (a: HistoryAuthor | null, b: HistoryAuthor | null) => a?.name === b?.name && a?.email === b?.email;

export const sameSeen = (a: ShareSeen, b: ShareSeen) => a.content === b.content && a.version === b.version && sameAuthor(a.author, b.author);

/**
 * Whether a card's proposal changed from what it showed, so the person has to look again (B3). The
 * server's version covers the author too: a version that changed only because the author the person
 * entered on this card (`own`) is now set, is no change.
 */
export function shareChanged(shown: ShareSeen, now: ShareSeen, own: HistoryAuthor | null): boolean {
  if (shown.content !== now.content) return true;
  if (sameAuthor(shown.author, now.author)) return shown.version !== now.version;
  return !(shown.author === null && own !== null && sameAuthor(now.author, own));
}

/** A note's place split for the card: the folders (with their closing slash, "" at the top) and the name. Together they are the whole path (U4). */
export function splitPath(path: string): { folder: string; name: string } {
  const at = path.lastIndexOf("/");
  return at < 0 ? { folder: "", name: path } : { folder: path.slice(0, at + 1), name: path.slice(at + 1) };
}

/**
 * What a note is called in the line after sharing and in a sentence about it: its name as it is, without the
 * folders and without ".md" (U5). Literal on purpose, unlike `noteTitle` in model.ts (capital, "-" and "_" as
 * spaces) for the history: the person reads the name that went to the team, sign for sign (W2), and two notes with
 * the same name on different dates stay apart where no path stands under it (juistheid K5).
 */
export const sharedNoteName = (path: string) => splitPath(path).name.replace(/\.md$/i, "");

/**
 * The name on the card's line above a note, where the whole path stands small under it: without the date a dated
 * note starts with ("2026-12-16 Overleg" → "Overleg"; review-2 rij 4). Only there (juistheid K5).
 */
export const cardNoteName = (path: string) => {
  const name = sharedNoteName(path);
  return name.replace(/^\d{4}-\d{2}-\d{2}[ _-]+(?=\S)/, "") || name;
};

export type NoteKind = "new" | "changed" | "appended";

/** New (the team has nothing there), changed, or an addition to a note the team and the person both extend. */
export function noteKind(note: ShareNote): NoteKind {
  if (note.previous === null) return "new";
  return note.appends ? "appended" : "changed";
}

/** When a proposal last moved: its outcome, or else the proposal itself. */
const movedAt = (share: ShareProposal) => share.outcome?.at ?? share.at;

/** The newest proposal of a chat that passes `test`. A proposal belongs to exactly one chat (`chatId`). */
function newestOfChat(shares: readonly ShareProposal[], chatId: string, test: (share: ShareProposal) => boolean): ShareProposal | null {
  let found: ShareProposal | null = null;
  for (const share of shares) {
    if (share.chatId !== chatId || !test(share)) continue;
    if (!found || movedAt(share) > movedAt(found)) found = share;
  }
  return found;
}

/** A chat by its project and its id: an id is only unique within its project (see share-declined.ts). */
const chatKey = (projectId: string, chatId: string) => JSON.stringify([projectId, chatId]);

/** The chats whose share card waits for the user's decision (A39). */
export function chatsWithOpenShare(shares: readonly ShareProposal[]): ReadonlySet<string> {
  return new Set(shares.filter((share) => share.state === "open").map((share) => chatKey(share.projectId, share.chatId)));
}

/** A chat whose share card waits counts as waiting on the user, like a question does (A39); running or failed wins. */
export function chatStatusWithShare(chat: Pick<Chat, "projectId" | "id" | "status">, waiting: ReadonlySet<string>): ChatStatus {
  return chat.status === "idle" && waiting.has(chatKey(chat.projectId, chat.id)) ? "waiting" : chat.status;
}

/** The status of a chat as the sidebar and the chat's own header show it, with a waiting share card (A39). */
export function useChatStatus(chat: Pick<Chat, "projectId" | "id" | "status"> | null | undefined): ChatStatus {
  const shares = useShares();
  const waiting = useMemo(() => chatsWithOpenShare(shares.data ?? []), [shares.data]);
  return chat ? chatStatusWithShare(chat, waiting) : "idle";
}

/** The proposal a chat shows as a card: the newest one still waiting for the click or busy being shared. */
export function shareForChat(shares: readonly ShareProposal[], chatId: string): ShareProposal | null {
  return newestOfChat(shares, chatId, (share) => share.state === "open" || share.state === "sharing");
}

/** A lock someone else can lift (A41): it holds for a newer proposal of the same chat too. */
const LOCKS: ReadonlySet<ShareProblem> = new Set(["read_only", "no_access"]);
/** What the rules refuse in the notes of this one proposal, as for a to-do on Taken: a newer proposal can do without it. */
const REFUSED_BY_RULES: ReadonlySet<ShareProblem> = new Set(["secret", "hidden_characters", "unsafe_path", "too_large"]);

export type ShareNotice = {
  /**
   * `blocked`: nothing went, and it is no failure (neutral ink with a lock, C5): a lock someone else can lift (A41),
   * or what the rules refuse in the notes. `problem`: something went wrong.
   */
  tone: "done" | "waiting" | "problem" | "blocked" | "declined";
  text: string;
  /** Where the person's own copy is now, as a sentence with the moment in their own time; null when nothing was kept. */
  kept: string | null;
  /** Waiting for a connection can still be taken back. */
  canWithdraw: boolean;
};

/** A note in a sentence: by its name, the team's table of contents and to-do list by what they are (W7, W27). */
export function noteRef(path: string): string {
  const ref = copy.share.noteRef;
  if (path === TEAM_INDEX) return ref.index;
  if (path === TODO_LIST) return ref.todos;
  return ref.named(sharedNoteName(path));
}

/** The sentence for a problem; a code this app does not know, or none, reads as "unknown" (never a blank). */
export function problemText(problem: ShareProblem | null, outcome: ShareProposal["outcome"], notes: readonly ShareNote[]): string {
  const path = outcome?.path ?? null;
  // A conflict on a note that was new: the team got a note by that name, nobody changed this one.
  const isNew = problem === "conflict" && path !== null && notes.some((note) => note.path === path && note.previous === null);
  const sentence = isNew ? copy.share.problem.conflictNew : copy.share.problem[problem ?? "unknown"];
  return typeof sentence === "string" ? sentence : sentence({ note: path === null ? null : noteRef(path), by: outcome?.by ?? null });
}

/** "Je eigen kopie staat …" with the moment the outcome came, in the user's own time (A42). */
export function keptText(outcome: ShareProposal["outcome"]): string | null {
  return outcome?.keptIn ? copy.share.keptIn(formatDateTime(outcome.at)) : null;
}

/**
 * What the chat says after the turn about a share that is no longer open: shared, waiting for a
 * connection, or why nothing was shared. Null while the card is still there (open, busy) and after a "no".
 */
export function shareNotice(share: ShareProposal): ShareNotice | null {
  switch (share.state) {
    case "shared":
      // The team's table of contents and to-do list by what they are, not by their file (W27, W7).
      return { tone: "done", text: copy.share.done(share.notes.map((note) => (note.path === TEAM_INDEX || note.path === TODO_LIST ? noteRef(note.path) : sharedNoteName(note.path)))), kept: null, canWithdraw: false };
    case "waiting":
      return { tone: "waiting", text: copy.share.waiting[share.waitingFor ?? "connection"], kept: null, canWithdraw: true };
    case "conflict":
    case "failed": {
      const problem = share.outcome?.problem ?? null;
      const blocked = problem !== null && (LOCKS.has(problem) || REFUSED_BY_RULES.has(problem));
      return { tone: blocked ? "blocked" : "problem", text: problemText(problem, share.outcome, share.notes), kept: keptText(share.outcome), canWithdraw: false };
    }
    case "open":
    case "sharing":
    case "rejected":
      return null;
  }
}

/** The notice for a proposal the person declined: nothing went to the team (U1). */
export const declinedNotice = (declined: Pick<DeclinedShare, "title">): ShareNotice => ({ tone: "declined", text: copy.share.declined(declined.title), kept: null, canWithdraw: false });

/** A line under a turn: what became of one share proposal of the chat. `share` is null for one the person declined (the server dropped it). */
export type ShareLine = { id: string; /** When the proposal was made. */ at: number; notice: ShareNotice; share: ShareProposal | null };

/**
 * The lines the chat shows about its share proposals: shared, waiting, why nothing was shared, and what
 * the person declined (`declined`: those of this chat). A failed attempt is dropped once a newer proposal stands on the card (B12); a
 * wait stays, because it can still be taken back. The server is the truth: a proposal it still lists is
 * not shown as declined, even if this device remembers a "no" for it (another window, Y6).
 */
export function shareLines(shares: readonly ShareProposal[], declined: readonly DeclinedShare[], chatId: string): ShareLine[] {
  const card = shareForChat(shares, chatId);
  const lines: ShareLine[] = [];
  for (const share of shares) {
    if (share.chatId !== chatId) continue;
    const notice = shareNotice(share);
    if (!notice) continue;
    // An attempt that failed, or that the rules refused, is about that proposal only: a newer one takes its place (B12).
    // A lock of the administrator holds for the newer one as well, so it stays.
    const problem = share.outcome?.problem ?? null;
    const replaced = notice.tone === "problem" || (problem !== null && REFUSED_BY_RULES.has(problem));
    if (replaced && card && movedAt(card) > movedAt(share)) continue;
    lines.push({ id: share.id, at: share.at, notice, share });
  }
  for (const entry of declined) {
    if (shares.some((share) => share.id === entry.id)) continue;
    lines.push({ id: entry.id, at: entry.at, notice: declinedNotice(entry), share: null });
  }
  return lines.sort((a, b) => a.at - b.at);
}

/**
 * The lines of each turn on screen, by the turn's index (U1). `starts` holds the first message time of
 * every turn the chat knows, in order, also those hidden after an undo; the first `shown` are on screen.
 * A line belongs to the last turn whose first message came before it, not to the end of the chat, so a
 * later attempt never makes an earlier one read as its own. A line whose turn is hidden after an undo is
 * not shown under another one (V5). A line from before the first turn known belongs to that first turn:
 * an undo only hides turns at the end, so none is hidden before it, and the server's clock and the
 * engine's can differ a little (Y9).
 */
export function linesByTurn(lines: readonly ShareLine[], starts: readonly number[], shown: number): ShareLine[][] {
  const out: ShareLine[][] = starts.slice(0, shown).map(() => []);
  for (const line of lines) {
    let turn = 0;
    starts.forEach((start, index) => {
      if (start <= line.at) turn = index;
    });
    out[turn]?.push(line);
  }
  return out;
}
