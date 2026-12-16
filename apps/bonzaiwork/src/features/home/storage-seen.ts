import type { AttentionItem } from "~/backend/types";
import { readLocal, writeLocal } from "~/lib/storage";

/**
 * Notices about the server's own files that the person closed (G82, G89): `restored` and `kept_aside` are said once.
 * The server keeps listing them until it starts again; once it no longer does, the key is forgotten, so the same
 * trouble after a later start is said again.
 */
const SEEN_KEY = "bonzaiwork.storage-seen.v1";

function readSeen(): string[] {
  try {
    const value: unknown = JSON.parse(readLocal(SEEN_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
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
  if (!seen.includes(key)) writeLocal(SEEN_KEY, JSON.stringify([...seen, key]));
}

/** Forgets what the server no longer lists (`present`: the keys of the storage notices it lists now). */
export function forgetStorageSeen(present: ReadonlySet<string>): void {
  const seen = readSeen();
  const kept = seen.filter((key) => present.has(key));
  if (kept.length !== seen.length) writeLocal(SEEN_KEY, kept.length ? JSON.stringify(kept) : null);
}
