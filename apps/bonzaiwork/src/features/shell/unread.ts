import { useEffect, useRef } from "react";
import { create } from "zustand";

import type { Chat } from "~/backend/types";

/**
 * Sessions whose run finished while the person was elsewhere: they show the green "ready" check in the sidebar and
 * the window tabs until they are opened (design system SessionStatus, "Unread Done is calm green and clears on
 * open"). Kept for this run of the app only.
 */
type UnreadState = { done: ReadonlySet<string>; mark(chatId: string): void; clear(chatId: string): void };

export const useUnread = create<UnreadState>((set, get) => ({
  done: new Set(),
  mark: (chatId) => {
    if (get().done.has(chatId)) return;
    set({ done: new Set([...get().done, chatId]) });
  },
  clear: (chatId) => {
    if (!get().done.has(chatId)) return;
    const next = new Set(get().done);
    next.delete(chatId);
    set({ done: next });
  },
}));

/** Watches the sessions' statuses: a run that ends in a session that is not open marks it; opening one clears it. */
export function useTrackUnread(chats: readonly Chat[] | undefined, openChatId: string | null) {
  const previous = useRef(new Map<string, Chat["status"]>());
  const mark = useUnread((state) => state.mark);
  const clear = useUnread((state) => state.clear);

  useEffect(() => {
    if (openChatId) clear(openChatId);
  }, [openChatId, clear]);

  useEffect(() => {
    if (!chats) return;
    const seen = previous.current;
    for (const chat of chats) {
      const before = seen.get(chat.id);
      if (before === "running" && chat.status === "idle" && chat.id !== openChatId) mark(chat.id);
      seen.set(chat.id, chat.status);
    }
  }, [chats, openChatId, mark]);
}
