import { isSessionRoute, navigate, type Route } from "~/lib/router";

import { stepTarget } from "./tabs-model";
import { useTabs, type SessionTab } from "./tabs-store";

const sessionRoute = (tab: SessionTab): Route => ({ name: "project", projectId: tab.projectId, chatId: tab.chatId });

/**
 * Closes a session tab (×, middle click, ⌘⇧W). Only the tab goes: the session itself is never archived
 * or settled (decision 5). When it was the open session, the right neighbour opens, else the left one,
 * else the session's project.
 */
export function closeSessionTab(chatId: string, route: Route): void {
  const state = useTabs.getState();
  const closed = state.tabs.find((tab) => tab.chatId === chatId);
  const next = state.close(chatId);
  if (!closed || !isSessionRoute(route) || route.chatId !== chatId) return;
  // Replace, as the session screen's own "close tab" does: back/forward should not return to a closed tab.
  navigate(next ? sessionRoute(next) : { name: "project", projectId: closed.projectId, chatId: null }, { replace: true });
}

/**
 * A session that is gone (deleted with "Verwijderen") leaves the tab bar without navigating: the
 * screen that deleted it decides where the person goes. For the session agent's delete action.
 */
export function forgetSessionTab(chatId: string): void {
  useTabs.getState().drop((tab) => tab.chatId === chatId);
}

/**
 * Moves a tab one place left (-1) or right (1): Alt+Shift+←/→ on a focused tab and the palette, next to
 * drag and drop (WCAG 2.5.7). Returns whether it moved.
 */
export function moveSessionTab(chatId: string, delta: 1 | -1): boolean {
  const state = useTabs.getState();
  const step = stepTarget(state.tabs, chatId, delta);
  if (!step) return false;
  state.move(step.from, step.to);
  return true;
}

/** ⌘⇧] / ⌘⇧[: the next or previous tab, wrapping; from a page that is no session, the first or last tab. */
export function stepSessionTab(route: Route, delta: 1 | -1): void {
  const tabs = useTabs.getState().tabs;
  if (tabs.length === 0) return;
  const index = isSessionRoute(route) ? tabs.findIndex((tab) => tab.chatId === route.chatId) : -1;
  const target = index === -1 ? (delta === 1 ? tabs[0] : tabs.at(-1)) : tabs[(index + delta + tabs.length) % tabs.length];
  if (target) navigate(sessionRoute(target));
}
