import { useSyncExternalStore } from "react";

import { SHARE_OUTCOME_VISIBLE_MS, type ShareProposal } from "~/backend/types";
import { DECLINED_SHARES_PREFIX, parseLocalJson, readLocal, writeLocal } from "~/lib/storage";

/**
 * What the person declined to share, kept on this device (delen op verzoek, fase 5, U1). The server
 * drops a declined proposal at once, so the chat itself remembers that this attempt was held back and
 * that nothing went to the team: the line under the turn of the proposal stays after a restart. It stays
 * as long as the server keeps an outcome ("Gedeeld" goes after that too); older is cleared when read (V6).
 */
export type DeclinedShare = { id: string; title: string; /** When the proposal was made: it picks the turn the line belongs to. */ at: number; /** When it was declined: it ends the line. */ decidedAt: number };

/** One key per project and chat: a chat id is only unique within its project. */
const key = (projectId: string, chatId: string) => `${DECLINED_SHARES_PREFIX}${projectId}/${chatId}`;

const isDeclined = (value: unknown): value is DeclinedShare =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, "id") === "string" &&
  typeof Reflect.get(value, "title") === "string" &&
  typeof Reflect.get(value, "at") === "number" &&
  typeof Reflect.get(value, "decidedAt") === "number";

const fresh = (entry: DeclinedShare, now: number) => now - entry.decidedAt < SHARE_OUTCOME_VISIBLE_MS;

const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; list: readonly DeclinedShare[] }>();

/**
 * The declined proposals of a chat that are still to be shown. The same array while the stored text is
 * the same and nothing in it expired, so a subscribed component does not render in a loop; an expired
 * entry is removed from the storage here.
 */
export function readDeclined(projectId: string, chatId: string): readonly DeclinedShare[] {
  const storageKey = key(projectId, chatId);
  const now = Date.now();
  const raw = readLocal(storageKey);
  const cached = snapshots.get(storageKey);
  if (cached && cached.raw === raw && cached.list.every((entry) => fresh(entry, now))) return cached.list;
  const parsed = parseLocalJson(raw);
  const valid = Array.isArray(parsed) ? parsed.filter(isDeclined) : [];
  const list = valid.filter((entry) => fresh(entry, now));
  let kept = raw;
  if (list.length !== valid.length) {
    kept = list.length ? JSON.stringify(list) : null;
    writeLocal(storageKey, kept);
  }
  snapshots.set(storageKey, { raw: kept, list });
  return list;
}

/** Remembers a proposal the person declined, from the server's answer to the decision. */
export function rememberDeclined(share: Pick<ShareProposal, "id" | "chatId" | "projectId" | "title" | "at">): void {
  const next: DeclinedShare = { id: share.id, title: share.title, at: share.at, decidedAt: Date.now() };
  const list = [...readDeclined(share.projectId, share.chatId).filter((entry) => entry.id !== share.id), next];
  writeLocal(key(share.projectId, share.chatId), JSON.stringify(list));
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function useDeclinedShares(projectId: string, chatId: string): readonly DeclinedShare[] {
  return useSyncExternalStore(subscribe, () => readDeclined(projectId, chatId));
}
