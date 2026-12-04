import { useCallback, useEffect, useMemo } from "react";
import { create } from "zustand";

import { useAttention, useBrains, useToday } from "~/backend/queries";
import type { AttentionItem, Brain, Project } from "~/backend/types";

import { trustDismissed } from "../brain/model";
import { useSidebarProjects } from "../projects/use-listed-projects";
import { withWorld } from "../today/model";
import { attentionKey, attentionProjectId } from "./model";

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
 * Which decision cards show: not those of projects outside the sidebar, not a trust card the person
 * put off ("Nu niet"), not one just answered (until the poll agrees, or for 20s). The page title's
 * count, the section's count and the sidebar badge all read this list, so they always agree.
 */
export function useVisibleAttention(items: readonly AttentionItem[] | undefined, projects: ReadonlyMap<string, Project>, brains: ReadonlyMap<string, Brain>) {
  const hidden = useHidden((state) => state.hidden);
  const setHidden = useHidden((state) => state.set);

  const visible = useMemo(() => {
    if (!items) return undefined;
    const now = Date.now();
    return items.filter((item) => {
      const projectId = attentionProjectId(item);
      if (projectId && !projects.has(projectId)) return false;
      // "Nu niet" on the trust card is remembered per device (brief §8); the poll still carries the item.
      if (item.kind === "brain" && item.state === "needs_trust") {
        const brain = brains.get(item.projectId);
        if (brain && trustDismissed(item.projectId, brain.status)) return false;
      }
      const until = hidden.get(attentionKey(item));
      return until === undefined || until < now;
    });
  }, [items, projects, brains, hidden]);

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
export function useForYouItems(): { items: AttentionItem[] | undefined; projects: ReadonlyMap<string, Project>; brains: ReadonlyMap<string, Brain> } {
  const attention = useAttention();
  const today = useToday();
  const brainList = useBrains();
  const { projects: listed } = useSidebarProjects();
  const agentItems = today.data?.enabled ? today.data.items : null;
  const items = useMemo(() => (attention.data ? withWorld(attention.data, agentItems ?? []) : undefined), [attention.data, agentItems]);
  const projects = useMemo(() => new Map<string, Project>(listed.map((project) => [project.id, project])), [listed]);
  const brains = useMemo(() => new Map<string, Brain>((brainList.data ?? []).map((brain) => [brain.projectId, brain])), [brainList.data]);
  return { items, projects, brains };
}

/** The sidebar badge of Voor jou: the same count as the page title. */
export function useForYouCount(): number {
  const { items, projects, brains } = useForYouItems();
  return useVisibleAttention(items, projects, brains).visible?.length ?? 0;
}
