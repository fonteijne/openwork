import { useEffect } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";

import { keys, useRefresh } from "~/backend/queries";
import type { Chat, Page } from "~/backend/types";

/**
 * Every list that shows sessions outside their project's page: the sidebar and Sessies
 * (`keys.allSessions`), the palette's Recent and Voor jou's rows (`keys.recent`), the
 * attention cards with their badge (`keys.attention`) and the project counts (`keys.summaries`).
 * A rename, archive, fork or delete refreshes them all, so none keeps the old session until its poll.
 */
export const SESSION_LIST_KEYS: readonly (readonly unknown[])[] = [keys.allSessions, keys.recent, keys.attention, keys.summaries];

/** `const refreshSessions = useRefreshSessions(); await backend.chats.…; void refreshSessions();` */
export function useRefreshSessions() {
  const refresh = useRefresh();
  return () => refresh(...SESSION_LIST_KEYS);
}

/** Every field of a chat; the check below fails to compile when `Chat` gains one that is not listed. */
const CHAT_FIELDS = [
  "id",
  "projectId",
  "title",
  "untitled",
  "createdAt",
  "updatedAt",
  "model",
  "parentId",
  "groupId",
  "pinned",
  "archived",
  "note",
  "status",
  "revertMessageId",
  "routineId",
  "preview",
] as const satisfies readonly (keyof Chat)[];
const allFieldsListed: Exclude<keyof Chat, (typeof CHAT_FIELDS)[number]> extends never ? true : false = true;
void allFieldsListed;

function sameChat(a: Chat, b: Chat): boolean {
  return CHAT_FIELDS.every((key) => a[key] === b[key]);
}

/**
 * One project's first page of sessions with `chat` as the project's store has it: a new session
 * goes first (the lists sort by `updatedAt`), a known one takes the store's title, status and
 * order. The same page comes back when nothing changed, so the cache does not churn; no page yet
 * stays no page (its first read brings the session along).
 */
export function withSession(page: Page<Chat> | undefined, chat: Chat): Page<Chat> | undefined {
  if (!page) return page;
  const index = page.items.findIndex((item) => item.id === chat.id);
  if (index === -1) return { ...page, items: [chat, ...page.items] };
  const current = page.items[index];
  if (current && sameChat(current, chat)) return page;
  return { ...page, items: page.items.map((item) => (item.id === chat.id ? chat : item)) };
}

/**
 * The open session in the cross-project history (spec §9 live-1): the sidebar's Recente sessies
 * and Vastgemaakt, Sessies and the tabs read `keys.sessions(projectId)`, polled every 30 s. A
 * session made elsewhere (Voor jou, the project home, Nieuw gesprek, a fork) opens here, and the
 * engine names it and runs it through the event stream: mirror each change into that cache, so
 * the row appears, is marked active and follows its title and status at once.
 */
export function useMirrorSession(chat: Chat | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (!chat) return;
    const key = keys.sessions(chat.projectId);
    const page = client.getQueryData<Page<Chat>>(key);
    const next = withSession(page, chat);
    if (next !== page) client.setQueryData<Page<Chat>>(key, next);
  }, [chat, client]);
}

/** A list without the session `chatId`; the same list when it was not in it. */
export function withoutSession<T extends { id: string }>(list: T[], chatId: string): T[] {
  return list.some((item) => item.id === chatId) ? list.filter((item) => item.id !== chatId) : list;
}

/**
 * A deleted session leaves the cached lists at once (logic-3): the palette's Recent and the
 * sidebar would otherwise offer it, and open the "session missing" screen, until their refetch lands.
 */
export function dropSession(client: QueryClient, chat: Pick<Chat, "id" | "projectId">) {
  client.setQueriesData<Chat[]>({ queryKey: keys.recent }, (list) => (list ? withoutSession(list, chat.id) : list));
  client.setQueryData<Page<Chat>>(keys.sessions(chat.projectId), (page) => (page ? { ...page, items: withoutSession(page.items, chat.id) } : page));
}
