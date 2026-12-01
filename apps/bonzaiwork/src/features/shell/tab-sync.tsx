import { useEffect, useMemo, useRef } from "react";
import { useStore } from "zustand";

import { useBackend } from "~/backend/context";
import { useAllSessions, useProjects, useRecentChats } from "~/backend/queries";
import { copy } from "~/copy";
import type { SessionRoute } from "~/lib/router";

import { projectRuntime } from "../project/store";
import { sessionTitle } from "../sessions/sessions-model";
import { forgetSessionTab } from "./session-tabs";
import { useTabs } from "./tabs-store";

/**
 * The open session always has a tab (spec §4): opened when the route arrives at a session, titled
 * with the best name known then (the live chat, the session lists, the stored tab, else "Nieuwe
 * sessie") and renamed as the engine names it. Renaming never re-creates a tab: once closed with ×
 * it stays closed. A session the project's complete list does not have (deleted, also elsewhere or
 * while the app was closed) leaves the bar.
 */
export function ActiveSessionTab(props: { route: SessionRoute }) {
  const { projectId, chatId } = props.route;
  const backend = useBackend();
  const runtime = useMemo(() => projectRuntime(backend, projectId), [backend, projectId]);
  const live = useStore(runtime.store, (state) => state.chats[chatId]);
  // The project's list is complete (every page loaded) and the chat is not in it.
  const unlisted = useStore(runtime.store, (state) => state.chatsState === "ready" && state.nextCursor === null && !state.chats[chatId]);
  const sessions = useAllSessions();
  const recent = useRecentChats();
  const listed = useMemo(
    () => (sessions.data ?? []).find((chat) => chat.id === chatId) ?? (recent.data ?? []).find((chat) => chat.id === chatId),
    [sessions.data, recent.data, chatId],
  );
  const known = live ?? listed;
  const knownTitle = known ? sessionTitle(known) : null;
  // A chat this tab has seen live and that left the complete list was deleted; one no list knows either is missing.
  const seen = useRef<string | null>(null);
  if (live) seen.current = chatId;
  const gone = unlisted && (seen.current === chatId || !listed);
  const latestTitle = useRef(knownTitle);
  latestTitle.current = knownTitle;

  // Only when the route arrives: a re-render after × (before the hash moves on) must not bring the tab back.
  useEffect(() => {
    const store = useTabs.getState();
    const stored = store.tabs.find((tab) => tab.chatId === chatId)?.title;
    store.open({ projectId, chatId, title: latestTitle.current ?? stored ?? copy.ui2.session.untitled });
  }, [projectId, chatId]);

  // The engine names the session later: rename only, which does nothing for a closed tab.
  useEffect(() => {
    if (knownTitle !== null) useTabs.getState().rename(chatId, knownTitle);
  }, [chatId, knownTitle]);

  // Declared after the open effect, so a session known to be missing on arrival never keeps a tab.
  useEffect(() => {
    if (gone) forgetSessionTab(chatId);
  }, [chatId, gone]);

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
