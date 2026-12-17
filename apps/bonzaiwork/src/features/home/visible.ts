import { useCallback, useEffect, useMemo } from "react";
import { create } from "zustand";

import { useAttention, useBrainStorage, useToday } from "~/backend/queries";
import type { AttentionItem, Project } from "~/backend/types";

import { useSidebarProjects } from "../projects/use-listed-projects";
import { withWorld } from "../today/model";
import { attentionKey, attentionProjectId } from "./model";
import { forgetStorageSeen, storageKey, storageSeen } from "./storage-seen";

/** A card that was answered stays gone until the poll agrees, or for this long when it does not. */
const HIDE_MS = 20_000;

/**
 * The answered cards, shared by the page and the sidebar badge: answering a card on Voor jou
 * lowers the badge at once, not only after the next poll.
 */
const useHidden = create<{ hidden: ReadonlyMap<string, number>; set(next: ReadonlyMap<string, number>): void }>((set) => ({
  hidden: new Map(),
  set: (next) => set({ hidden: next }),
}));

/**
 * Which decision cards show: not those of projects outside the sidebar, not one just answered (until the poll agrees, or for 20s). The page title's
 * count, the section's count and the sidebar badge all read this list, so they always agree.
 */
export function useVisibleAttention(items: readonly AttentionItem[] | undefined, projects: ReadonlyMap<string, Project>) {
  const hidden = useHidden((state) => state.hidden);
  const setHidden = useHidden((state) => state.set);

  const visible = useMemo(() => {
    if (!items) return undefined;
    const now = Date.now();
    return items.filter((item) => {
      const projectId = attentionProjectId(item);
      if (projectId && !projects.has(projectId)) return false;
      // A notice about the server's own files that was closed is said once (G82, G89).
      if (item.kind === "storage" && storageSeen(attentionKey(item))) return false;
      const until = hidden.get(attentionKey(item));
      return until === undefined || until < now;
    });
  }, [items, projects, hidden]);

  // A closed notice the server no longer lists is forgotten: the same trouble after a later start is said again. Only
  // from an answer of the brains list itself: a poll that failed keeps the last answer, and so forgets nothing (M2).
  const storage = useBrainStorage().data;
  useEffect(() => {
    if (storage) forgetStorageSeen(new Set(storage.map(storageKey)));
  }, [storage]);

  // A hidden key the poll no longer carries can be forgotten.
  useEffect(() => {
    if (!hidden.size || !items) return;
    const present = new Set(items.map(attentionKey));
    const next = new Map([...hidden].filter(([key, until]) => present.has(key) && until > Date.now()));
    if (next.size !== hidden.size) setHidden(next);
  }, [items, hidden, setHidden]);

  const hide = useCallback((key: string) => setHidden(new Map(useHidden.getState().hidden).set(key, Date.now() + HIDE_MS)), [setHidden]);
  return { visible, hide };
}

/** Everything Voor jou shows as waiting: the backend's decisions plus the personal agent's cards, when it is on. */
export function useForYouItems(): { items: AttentionItem[] | undefined; projects: ReadonlyMap<string, Project> } {
  const attention = useAttention();
  const today = useToday();
  const { projects: listed } = useSidebarProjects();
  const agentItems = today.data?.enabled ? today.data.items : null;
  const items = useMemo(() => (attention.data ? withWorld(attention.data, agentItems ?? []) : undefined), [attention.data, agentItems]);
  const projects = useMemo(() => new Map<string, Project>(listed.map((project) => [project.id, project])), [listed]);
  return { items, projects };
}

/** The sidebar badge of Voor jou: the same count as the page title. */
export function useForYouCount(): number {
  const { items, projects } = useForYouItems();
  return useVisibleAttention(items, projects).visible?.length ?? 0;
}
