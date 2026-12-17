import type { AttentionItem, StorageNotice } from "~/backend/types";
import { readLocalJson, writeLocal, writeLocalJson } from "~/lib/storage";

/**
 * Notices about the server's own files that the person closed (G82, G89): `restored` and `kept_aside` are said once.
 * The server keeps listing them until it starts again; once an answer of the brains list no longer does, the key is
 * forgotten, so the same trouble after a later start is said again. A failed answer forgets nothing.
 */
const SEEN_KEY = "bonzaiwork.storage-seen.v1";

/** The key of a notice, on Voor jou and here. */
export const storageKey = (notice: StorageNotice): string => `storage:${notice.file}:${notice.code}`;

function readSeen(): string[] {
  const value = readLocalJson(SEEN_KEY);
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

/** A notice the person closes: one that does not keep the person from anything (not `not_saved`). */
export function closable(item: Extract<AttentionItem, { kind: "storage" }>): boolean {
  return item.notice.code === "restored" || item.notice.code === "kept_aside";
}

export function storageSeen(key: string): boolean {
  return readSeen().includes(key);
}

export function markStorageSeen(key: string): void {
  const seen = readSeen();
  if (!seen.includes(key)) writeLocalJson(SEEN_KEY, [...seen, key]);
}

/** Forgets what the server no longer lists (`present`: the keys of the storage notices in an answer of the brains list). */
export function forgetStorageSeen(present: ReadonlySet<string>): void {
  const seen = readSeen();
  const kept = seen.filter((key) => present.has(key));
  if (kept.length === seen.length) return;
  if (kept.length) writeLocalJson(SEEN_KEY, kept);
  else writeLocal(SEEN_KEY, null);
}
