import { useSyncExternalStore } from "react";

import type { ShareProposal } from "~/backend/types";
import { readLocal, writeLocal } from "~/lib/storage";

/**
 * What the person declined to share, kept on this device (delen op verzoek, fase 5, U1). The server
 * drops a declined proposal at once, so the chat itself remembers that this attempt was held back and
 * that nothing went to the team: the line under the turn of the proposal stays after a restart.
 */
export type DeclinedShare = { id: string; chatId: string; projectId: string; title: string; /** When the proposal was made: it picks the turn the line belongs to. */ at: number; decidedAt: number };

/** At most this many per chat; the oldest go first. */
const KEEP = 20;

const key = (chatId: string) => `bonzaiwork.share-declined.v1.${chatId}`;

const isDeclined = (value: unknown): value is DeclinedShare =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, "id") === "string" &&
  typeof Reflect.get(value, "chatId") === "string" &&
  typeof Reflect.get(value, "projectId") === "string" &&
  typeof Reflect.get(value, "title") === "string" &&
  typeof Reflect.get(value, "at") === "number" &&
  typeof Reflect.get(value, "decidedAt") === "number";

/** Stored text read defensively: anything malformed counts as nothing declined. */
export function parseDeclined(raw: string | null): DeclinedShare[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isDeclined) : [];
  } catch {
    return [];
  }
}

const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; list: readonly DeclinedShare[] }>();

/** The same array while the stored text is the same, so a subscribed component does not render in a loop. */
function snapshot(chatId: string): readonly DeclinedShare[] {
  const raw = readLocal(key(chatId));
  const cached = snapshots.get(chatId);
  if (cached && cached.raw === raw) return cached.list;
  const list = parseDeclined(raw);
  snapshots.set(chatId, { raw, list });
  return list;
}

/** Remembers a proposal the person declined, from the server's answer to the decision. */
export function rememberDeclined(share: Pick<ShareProposal, "id" | "chatId" | "projectId" | "title" | "at">): void {
  const next: DeclinedShare = { id: share.id, chatId: share.chatId, projectId: share.projectId, title: share.title, at: share.at, decidedAt: Date.now() };
  const list = [...snapshot(share.chatId).filter((entry) => entry.id !== share.id), next].slice(-KEEP);
  writeLocal(key(share.chatId), JSON.stringify(list));
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function useDeclinedShares(chatId: string): readonly DeclinedShare[] {
  return useSyncExternalStore(subscribe, () => snapshot(chatId));
}
