import { useSyncExternalStore } from "react";

import type { BrainHistoryEntry, BrainStatus } from "~/backend/types";
import type { ChipStatus } from "~/components/ui/chip";
import { copy } from "~/copy";
import { relativeTime } from "~/lib/format";
import { readLocalJson, writeLocalJson } from "~/lib/storage";
import { fileName } from "~/lib/tools";


// ---------------------------------------------------------------------------
// State in words
// ---------------------------------------------------------------------------

/** The status in the pill's words (brains plan §8.2); the Details column and the tab share it. */
export function brainStateLabel(status: BrainStatus, now = Date.now()): string {
  const states = copy.brain.states;
  if (status.proposal && status.state === "ahead") return status.proposal.manual ? copy.brain.proposalMake : copy.brain.proposalOpen;
  switch (status.state) {
    case "synced":
      return states.synced(status.lastSyncAt ? relativeTime(status.lastSyncAt, now) : null);
    case "syncing":
      return states.syncing;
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
    case "needs_trust":
      return states.needs_trust;
    case "error":
      return states.error;
  }
}

/**
 * How a stopped brain starts again (issue 23): "Herstellen" puts back what BonzaiWork guards
 * (.git/config, remote, branch, history); every other stop is "Opnieuw proberen", which checks
 * the notes again and shares. Null when nothing is stopped.
 */
export function brainRecovery(status: BrainStatus): "repair" | "retry" | null {
  if (status.state === "error" && status.repairable) return "repair";
  if (status.mode === "read_only") return null;
  return status.state === "error" || status.state === "offline" || status.state === "read_only" ? "retry" : null;
}

export type BrainAttentionKind = "conflict" | "needs_trust" | "error";

/** The one reason the user has to act, or null (brief §8: conflict, trust, error). */
export function attentionKind(status: BrainStatus): BrainAttentionKind | null {
  if (status.state === "conflict") return "conflict";
  if (status.state === "needs_trust" && status.pendingTrust.length) return "needs_trust";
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
  if (attentionKind(status) || status.proposal?.manual) return { status: "waiting", label };
  if (status.state === "read_only") return { status: "locked", label };
  return { status: "idle", label };
}

// ---------------------------------------------------------------------------
// "Nu niet" on the trust card is remembered per device (brief §8, assessment P-7)
// ---------------------------------------------------------------------------

const TRUST_LATER_KEY = "bonzaiwork.brainTrustLater";

/** What the card asked about; a new or changed item asks again (brein-beheer §6). */
export function trustSignature(status: BrainStatus): string {
  return status.pendingTrust.map((item) => item.path).sort().join("|");
}

function trustLaterAll(): Record<string, string> {
  const stored = readLocalJson(TRUST_LATER_KEY);
  const all: Record<string, string> = {};
  if (stored && typeof stored === "object") {
    for (const [projectId, value] of Object.entries(stored)) {
      if (typeof value === "string") all[projectId] = value;
    }
  }
  return all;
}

export function trustDismissed(projectId: string, status: BrainStatus): boolean {
  return status.pendingTrust.length > 0 && trustLaterAll()[projectId] === trustSignature(status);
}

/** The card, the row and the chat dock all read this; a change in one re-renders the others. */
const trustListeners = new Set<() => void>();
let trustVersion = 0;
function notifyTrust() {
  trustVersion += 1;
  for (const listener of trustListeners) listener();
}
function subscribeTrust(listener: () => void) {
  trustListeners.add(listener);
  return () => {
    trustListeners.delete(listener);
  };
}

export function dismissTrust(projectId: string, status: BrainStatus): void {
  writeLocalJson(TRUST_LATER_KEY, { ...trustLaterAll(), [projectId]: trustSignature(status) });
  notifyTrust();
}

export function recallTrust(projectId: string): void {
  const all = trustLaterAll();
  delete all[projectId];
  writeLocalJson(TRUST_LATER_KEY, all);
  notifyTrust();
}

/** Whether the user put this brain's trust question aside; live across every component that asks. */
export function useTrustDismissed(projectId: string, status: BrainStatus | null): boolean {
  useSyncExternalStore(subscribeTrust, () => trustVersion, () => 0);
  return status !== null && trustDismissed(projectId, status);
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

/** Older brains still carry these generated files; a person never changed them. */
const GENERATED = new Set(["knowledge/index.md", "knowledge/log.md"]);

/** "kortingsbeleid" from "knowledge/offertes/kortingsbeleid.md": the note's name as a title. */
export function noteTitle(path: string): string {
  const name = fileName(path).replace(/\.md$/i, "").replace(/[-_]+/g, " ").trim();
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : path;
}

/** The notes a history entry touched, by title, without the generated files. */
export function entryNotes(entry: BrainHistoryEntry): string[] {
  return entry.files.filter((file) => !GENERATED.has(file) && file.endsWith(".md")).map(noteTitle);
}
