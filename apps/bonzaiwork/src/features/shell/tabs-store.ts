import { create } from "zustand";

import { readLocalJson, writeLocalJson } from "~/lib/storage";

import { closeTab, dropTabs, MAX_TABS, moveTab, openTab, parseStoredTabs, renameTab, type SessionTab } from "./tabs-model";

export { MAX_TABS, type SessionTab } from "./tabs-model";

/** Where the open session tabs live on this device; they come back after a restart (decision 5). */
export const TABS_KEY = "bonzaiwork.tabs.v1";

type TabsState = {
  tabs: SessionTab[];
  /** Adds the tab at the end if missing (or updates its title); never reorders an existing tab. */
  open(tab: SessionTab): void;
  /** Removes the tab; returns where to go when it was the active one: the right neighbour, else the left, else null. */
  close(chatId: string): SessionTab | null;
  rename(chatId: string, title: string): void;
  /** Drops tabs whose chat is known to be gone (deleted, or its project removed/archived). */
  drop(predicate: (tab: SessionTab) => boolean): void;
  move(fromIndex: number, toIndex: number): void;
  /**
   * Whether the person closed this session's tab (×, ⌘⇧W, the session screen, deleting it) since
   * the session was last arrived at. Kept for this run only: the open session's tab must not come
   * back on its own after that.
   */
  wasClosed(chatId: string): boolean;
  /** Arriving at the session again: its tab may open again. */
  clearClosed(chatId: string): void;
};

/**
 * The top tab bar's sessions. Closing a tab only removes it from the bar: it never archives or
 * settles the session (that is a separate action in the session menu).
 */
export const useTabs = create<TabsState>((set, get) => {
  const closed = new Set<string>();
  const commit = (next: SessionTab[]) => {
    if (next === get().tabs) return;
    writeLocalJson(TABS_KEY, next);
    set({ tabs: next });
  };
  return {
    tabs: parseStoredTabs(readLocalJson(TABS_KEY)),
    open: (tab) => commit(openTab(get().tabs, tab, MAX_TABS)),
    close: (chatId) => {
      closed.add(chatId);
      const result = closeTab(get().tabs, chatId);
      commit(result.tabs);
      return result.next;
    },
    rename: (chatId, title) => commit(renameTab(get().tabs, chatId, title)),
    drop: (predicate) => commit(dropTabs(get().tabs, predicate)),
    move: (fromIndex, toIndex) => commit(moveTab(get().tabs, fromIndex, toIndex)),
    wasClosed: (chatId) => closed.has(chatId),
    clearClosed: (chatId) => void closed.delete(chatId),
  };
});
