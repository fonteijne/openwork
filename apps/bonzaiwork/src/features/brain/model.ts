import type { BrainHistoryEntry, BrainStatus } from "~/backend/types";
import type { ChipStatus } from "~/components/ui/chip";
import { copy } from "~/copy";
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

/** Colleagues in the history, most recent first, without the user ("Jij" or the configured name). */
export function teamOf(history: readonly BrainHistoryEntry[], me: string | null): string[] {
  const names: string[] = [];
  for (const entry of [...history].sort((a, b) => b.at - a.at)) {
    const author = entry.author.trim();
    if (!author || author === me || author.toLowerCase() === "jij" || names.includes(author)) continue;
    names.push(author);
  }
  return names;
}

/** "kortingsbeleid" from "knowledge/offertes/kortingsbeleid.md": the note's name as a title. */
export function noteTitle(path: string): string {
  const name = fileName(path).replace(/\.md$/i, "").replace(/[-_]+/g, " ").trim();
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : path;
}

/** The notes a history entry touched, by title. */
export function entryNotes(entry: BrainHistoryEntry): string[] {
  return entry.files.filter((file) => file.endsWith(".md")).map(noteTitle);
}
