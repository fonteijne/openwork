import type { BrainHistoryEntry, BrainStatus } from "~/backend/types";
import type { ChipStatus } from "~/components/ui/chip";
import { copy } from "~/copy";
import { pick, problemCopy } from "~/copy/problems";
import { relativeTime } from "~/lib/format";
import { fileName } from "~/lib/tools";


// ---------------------------------------------------------------------------
// State in words
// ---------------------------------------------------------------------------

/** The status in the pill's words (brains plan §8.2); the Details column and the tab share it. */
export function brainStateLabel(status: BrainStatus, now = Date.now()): string {
  const states = copy.brain.states;
  switch (status.state) {
    case "synced":
      return states.synced(status.lastSyncAt ? relativeTime(status.lastSyncAt, now) : null);
    case "syncing":
      // A shared layer only receives: it is brought up to date, never shared.
      return status.kind === "project" ? states.syncingShared : states.syncing;
    case "behind":
      return states.behind(status.behind);
    case "ahead":
      return states.ahead(status.ahead);
    case "offline":
      return states.offline(status.ahead);
    case "conflict":
      return states.conflict;
    case "read_only":
      return states.read_only;
    case "local_only":
      return states.local_only;
    case "error":
      return states.error;
  }
}

/**
 * How a stopped brain starts again (issue 23): "Herstellen" puts back what BonzaiWork guards
 * (.git/config, remote, branch, history); every other stop is "Opnieuw proberen", which checks
 * the notes again and shares (a shared layer: updates). Null when nothing is stopped.
 */
export function brainRecovery(status: BrainStatus): "repair" | "retry" | null {
  if (status.state === "error" && status.repairable) return "repair";
  // A server that presents itself differently stays stopped whatever is tried again: the administrator decides (A24).
  if (status.problem === "host_changed") return null;
  return status.state === "error" || status.state === "offline" || status.state === "read_only" ? "retry" : null;
}

export type BrainAttentionKind = "conflict" | "error";

/** The one reason the user has to act, or null (brief §8: conflict, error). */
export function attentionKind(status: BrainStatus): BrainAttentionKind | null {
  // Only Mijn agent has own work to clash with; a shared layer never makes commits of its own.
  if (status.state === "conflict" && status.kind === "personal") return "conflict";
  if (status.state === "error") return "error";
  return null;
}

/**
 * The state as a `StatusChip` (icon + word, never hue alone; V2, C5): amber while a decision is
 * open, electric while sharing, red on an error, a lock for read-only, otherwise a neutral word.
 */
export function brainChip(status: BrainStatus, now = Date.now()): { status: ChipStatus; label: string } {
  const label = brainStateLabel(status, now);
  if (status.state === "syncing") return { status: "running", label };
  if (status.state === "error") return { status: "failed", label };
  if (attentionKind(status)) return { status: "waiting", label };
  if (status.state === "read_only") return { status: "locked", label };
  return { status: "idle", label };
}

// ---------------------------------------------------------------------------
// Team and history
// ---------------------------------------------------------------------------

/** Colleagues in the history, most recent first, without the user (the server marks the user's own: `mine`). */
export function teamOf(history: readonly BrainHistoryEntry[]): string[] {
  const names: string[] = [];
  for (const entry of [...history].sort((a, b) => b.at - a.at)) {
    const author = entry.author.trim();
    if (!author || entry.mine || names.includes(author)) continue;
    names.push(author);
  }
  return names;
}

/** "kortingsbeleid" from "knowledge/offertes/kortingsbeleid.md": the note's name as a title. */
export function noteTitle(path: string): string {
  const name = fileName(path).replace(/\.md$/i, "").replace(/[-_]+/g, " ").trim();
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : path;
}

/**
 * Files BonzaiWork and the AI keep for themselves, never notes of the user: the system folder, the instructions
 * for the AI, the agent's own files and the team's werkwijzen (A10). Paths as a brain lays them out, also under a
 * project's werkmap.
 */
const SYSTEM_PARTS = new Set(["_system", "HARNESS", "_meta"]);
const SYSTEM_FILES = new Set(["AGENTS.md", "USER.md", "SOUL.md"]);

export function isSystemFile(path: string): boolean {
  const parts = path.split("/");
  return parts.some((part) => SYSTEM_PARTS.has(part)) || SYSTEM_FILES.has(parts.at(-1) ?? "");
}

/** The notes of a history entry: what the user or the agent wrote, not the files BonzaiWork keeps (A10). */
export function entryNoteFiles(entry: BrainHistoryEntry): string[] {
  return entry.files.filter((file) => file.endsWith(".md") && !isSystemFile(file));
}

/** The notes a history entry touched, by title. */
export function entryNotes(entry: BrainHistoryEntry): string[] {
  return entryNoteFiles(entry).map(noteTitle);
}

/**
 * The link to show for a place online, as the user pasted it (A21): the server's copy of it when it keeps one,
 * else the stored address in the https form people paste from their browser. The stored form (git@…) only
 * shows behind "Technische details".
 */
export function linkOf(status: Pick<BrainStatus, "link" | "remote">): string | null {
  if (status.link) return status.link;
  if (!status.remote) return null;
  const ssh = /^git@([^:]+):(.+?)(?:\.git)?$/.exec(status.remote);
  return ssh ? `https://${ssh[1]}/${ssh[2]}` : status.remote;
}

/**
 * Why a brain stopped, in the app's own sentence for the status's code (B1.3); `detail` is the server's
 * sentence, for behind "Technische details" only. A status without a known code gets the general sentence.
 */
export function stoppedSentence(status: Pick<BrainStatus, "problem" | "error">): { sentence: string; detail: string | null } {
  const known = pick(problemCopy.status.sentences, status.problem);
  return { sentence: known ?? problemCopy.status.general, detail: status.error };
}
