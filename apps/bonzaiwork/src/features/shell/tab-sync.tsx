import { useEffect, useMemo, useRef, useState } from "react";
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
 * sessie") and renamed as the engine names it. Once closed (×, deleting it) the tab stays closed
 * until the person arrives at the session again. A session the project's complete list does not
 * have leaves the bar: one seen live there was deleted (also elsewhere); one no list knows is
 * missing, but only after the project's list was read again since arriving, because a list read
 * before arriving can predate a session that was just made (a routine run, say).
 */
export function ActiveSessionTab(props: { route: SessionRoute }) {
  const { projectId, chatId } = props.route;
  const key = `${projectId}\n${chatId}`;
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
  const seen = useRef<string | null>(null);
  if (live) seen.current = chatId;
  // A list that already lacked the chat on arrival may be out of date: it counts once read again.
  const arrival = useRef<{ key: string; checked: boolean } | null>(null);
  if (arrival.current?.key !== key) arrival.current = { key, checked: !unlisted };
  const [, setChecks] = useState(0);
  const missing = unlisted && !listed;
  const gone = unlisted && (seen.current === chatId || (missing && arrival.current.checked));
  const wanted = !gone && !missing;
  const latestTitle = useRef(knownTitle);
  latestTitle.current = knownTitle;

  useEffect(() => {
    useTabs.getState().clearClosed(chatId);
    const current = arrival.current;
    if (!current || current.key !== key || current.checked) return;
    let active = true;
    void runtime.reload().finally(() => {
      current.checked = true;
      if (active) setChecks((count) => count + 1);
    });
    return () => {
      active = false;
    };
  }, [runtime, chatId, key]);

  // On arrival and whenever the session turns up again (its list caught up), unless its tab was closed since.
  useEffect(() => {
    const store = useTabs.getState();
    if (!wanted || store.wasClosed(chatId)) return;
    const stored = store.tabs.find((tab) => tab.chatId === chatId)?.title;
    store.open({ projectId, chatId, title: latestTitle.current ?? stored ?? copy.ui2.session.untitled });
  }, [projectId, chatId, wanted]);

  // The engine names the session later: rename only, which does nothing for a closed tab.
  useEffect(() => {
    if (knownTitle !== null) useTabs.getState().rename(chatId, knownTitle);
  }, [chatId, knownTitle]);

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
