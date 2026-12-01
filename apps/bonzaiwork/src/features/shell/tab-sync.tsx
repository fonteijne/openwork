import { useEffect, useMemo, useRef } from "react";
import { useStore } from "zustand";

import { useBackend } from "~/backend/context";
import { useAllSessions, useProjects, useRecentChats } from "~/backend/queries";
import type { Chat } from "~/backend/types";
import { copy } from "~/copy";
import type { SessionRoute } from "~/lib/router";

import { projectRuntime } from "../project/store";
import { forgetSessionTab } from "./session-tabs";
import { useTabs } from "./tabs-store";

const titleOf = (chat: Pick<Chat, "title" | "untitled">): string => (chat.untitled || !chat.title.trim() ? copy.ui2.shell.untitledTab : chat.title);

/**
 * The open session always has a tab (spec §4): opened when the route shows a session, titled with
 * the best name known (the live chat, the session lists, else "Nieuwe sessie") and renamed as the
 * engine names it. A session that disappears from its project's complete list (deleted) leaves the bar.
 */
export function ActiveSessionTab(props: { route: SessionRoute }) {
  const { projectId, chatId } = props.route;
  const backend = useBackend();
  const runtime = useMemo(() => projectRuntime(backend, projectId), [backend, projectId]);
  const live = useStore(runtime.store, (state) => state.chats[chatId]);
  // The project's list is complete and the chat is not in it: gone, unless it was never there.
  const missing = useStore(runtime.store, (state) => state.chatsState === "ready" && state.nextCursor === null && !state.chats[chatId]);
  const sessions = useAllSessions();
  const recent = useRecentChats();
  const listed = useMemo(
    () => (sessions.data ?? []).find((chat) => chat.id === chatId) ?? (recent.data ?? []).find((chat) => chat.id === chatId),
    [sessions.data, recent.data, chatId],
  );
  const known = live ?? listed;
  const existing = useTabs((state) => state.tabs.find((tab) => tab.chatId === chatId)?.title);
  const title = known ? titleOf(known) : (existing ?? copy.ui2.shell.untitledTab);
  // Only a chat this tab has seen in the list can be gone from it (a new chat may not be listed yet).
  const seen = useRef<string | null>(null);
  if (live) seen.current = chatId;
  const gone = missing && seen.current === chatId;

  useEffect(() => {
    if (gone) forgetSessionTab(chatId);
    else useTabs.getState().open({ projectId, chatId, title });
  }, [projectId, chatId, title, gone]);

  return null;
}

/**
 * Keeps the bar honest for sessions that are not open: a removed or archived project takes its
 * tabs along, and a session renamed elsewhere gets its new title.
 */
export function useTabsHousekeeping(): void {
  const projects = useProjects();
  const sessions = useAllSessions();

  useEffect(() => {
    if (!projects.data) return;
    const live = new Map(projects.data.map((project) => [project.id, project] as const));
    useTabs.getState().drop((tab) => {
      const project = live.get(tab.projectId);
      return !project || project.archivedAt !== null;
    });
  }, [projects.data]);

  useEffect(() => {
    if (!sessions.data) return;
    const byId = new Map(sessions.data.map((chat) => [chat.id, chat] as const));
    const store = useTabs.getState();
    for (const tab of store.tabs) {
      const chat = byId.get(tab.chatId);
      if (chat && !chat.untitled && chat.title.trim() && chat.title !== tab.title) store.rename(tab.chatId, chat.title);
    }
  }, [sessions.data]);
}
