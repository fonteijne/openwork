import { skipToken, useQueries, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useCallback } from "react";

import { copy } from "~/copy";

import { useBackend } from "./context";
import { isShareCommand, ownFilesOnly, personalToday, visibleAttentionItems, visibleBrainList } from "./knowledge";
import { modelDisplayName } from "./models";
import type { AppStatus, AttentionItem, Backend, Brain, BrainHistoryLayer, BrainList, Chat, ModelChoice, Page, Project } from "./types";

export { projectModels, startModel } from "./models";

/** Query keys: one place, so mutations invalidate exactly what they change. */
export const keys = {
  status: ["status"] as const,
  projects: ["projects"] as const,
  summary: (projectId: string) => ["summary", projectId] as const,
  usage: (projectId: string) => ["usage", projectId] as const,
  routines: (projectId: string | null) => ["routines", projectId ?? "all"] as const,
  allRoutines: ["routines"] as const,
  runs: (routineId: string) => ["runs", routineId] as const,
  instructions: (projectId: string) => ["config", projectId, "instructions"] as const,
  skills: (projectId: string, scope: "project" | "global") => ["config", projectId, "skills", scope] as const,
  skill: (projectId: string, name: string) => ["config", projectId, "skill", name] as const,
  commands: (projectId: string, scope: "workspace" | "global") => ["config", projectId, "commands", scope] as const,
  connections: (projectId: string) => ["config", projectId, "connections"] as const,
  /** The personal connections as one project sees them (its switches, its engine's statuses). */
  personalConnections: (projectId: string) => ["config", projectId, "personal-connections"] as const,
  runMode: (projectId: string) => ["config", projectId, "run-mode"] as const,
  folders: (projectId: string) => ["config", projectId, "folders"] as const,
  files: (projectId: string) => ["config", projectId, "files"] as const,
  audit: (projectId: string) => ["config", projectId, "audit"] as const,
  agents: (projectId: string) => ["composer", projectId, "agents"] as const,
  entries: (projectId: string) => ["composer", projectId, "entries"] as const,
  brains: ["brains"] as const,
  /** Without a layer: the key of every history of the project (to invalidate both at once). */
  brainHistory: (projectId: string, layer?: BrainHistoryLayer) => (layer ? (["brains", projectId, "history", layer] as const) : (["brains", projectId, "history"] as const)),
  proposals: ["brain-proposals"] as const,
  shares: ["brain-shares"] as const,
  dreaming: ["brain-dreaming"] as const,
  harness: ["brain-harness"] as const,
  brainAuthor: ["brain-author"] as const,
  reads: (projectId: string) => ["brain-reads", projectId] as const,
  env: ["env"] as const,
  versions: ["versions"] as const,
  /** Every project summary: a decision answered anywhere changes the counts. */
  summaries: ["summary"] as const,
  /** "Voor jou": everything that waits on the person, across projects (ui-ux-overhaul §5). */
  attention: ["attention"] as const,
  /** The personal agent's view of the day: Start hier, Komt eraan, the world's cards. */
  today: ["today"] as const,
  todaySettings: ["today", "settings"] as const,
  /** Recent chats across projects; the limit is appended, so this prefix refreshes every size. */
  recent: ["recent-chats"] as const,
  recordings: (projectId: string | null) => ["recordings", projectId ?? "all"] as const,
  /** Every recording list (all, per project): a review or a new link changes several. */
  allRecordings: ["recordings"] as const,
  recording: (recordingId: string) => ["recording", recordingId] as const,
  members: (projectId: string) => ["members", projectId] as const,
  links: (projectId: string) => ["links", projectId] as const,
  clients: ["clients"] as const,
  /** The first page of one project's sessions, for the cross-project history (`useAllSessions`). */
  sessions: (projectId: string) => ["sessions", projectId] as const,
  /** Every project's sessions page: refresh after pinning, archiving or renaming a session. */
  allSessions: ["sessions"] as const,
};

export function useStatus() {
  const backend = useBackend();
  return useQuery({ queryKey: keys.status, queryFn: () => backend.status(), staleTime: 30_000 });
}

/**
 * Every project, as the app shows them: the personal brain's stored name is data (it stays "Mijn agent" on disk,
 * `PERSONAL_PROJECT_NAME`); the app calls it My agent everywhere (ui-v3 V3-2). Only the first start reads the stored one.
 */
export function useProjects() {
  const backend = useBackend();
  const personalId = usePersonalBrain()?.projectId ?? null;
  const { teamKnowledge } = backend.capabilities;
  const select = useCallback((list: Project[]) => list.map((project) => {
    const name = project.id === personalId ? copy.brain.personalName : project.name;
    const visibility = teamKnowledge ? project.visibility : "private";
    return name === project.name && visibility === project.visibility ? project : { ...project, name, visibility };
  }), [personalId, teamKnowledge]);
  return useQuery({ queryKey: keys.projects, queryFn: () => backend.projects.list(), staleTime: 15_000, select });
}

export function useProject(projectId: string): { project: Project | null; isLoading: boolean; isError: boolean } {
  const projects = useProjects();
  return {
    project: projects.data?.find((entry) => entry.id === projectId) ?? null,
    isLoading: projects.isLoading,
    isError: projects.isError,
  };
}

export function useUsage(projectId: string) {
  const backend = useBackend();
  return useQuery({ queryKey: keys.usage(projectId), queryFn: () => backend.projects.usage(projectId), staleTime: 60_000, enabled: backend.capabilities.usage });
}

export function useRoutines(projectId: string | null) {
  const backend = useBackend();
  return useQuery({
    queryKey: keys.routines(projectId),
    queryFn: () => backend.routines.list(projectId),
    enabled: backend.capabilities.routines,
    refetchInterval: 30_000,
  });
}

export function useRoutineRuns(routineId: string | null) {
  const backend = useBackend();
  return useQuery({
    queryKey: keys.runs(routineId ?? "none"),
    queryFn: () => backend.routines.runs(routineId ?? ""),
    enabled: Boolean(routineId) && backend.capabilities.routines,
    refetchInterval: 15_000,
  });
}

/**
 * The agent a session runs with: My agent, the only one, in every project (ui-v3 V3-5); the project gives its context
 * and its Bonzai Key. That is the harness's agent "agent" (brein-harnas-plan H4, P3), which the harness puts in the
 * engine's config for every project; until the engine lists it there (an older server), the engine's default (null).
 */
export function useSessionAgent(projectId: string | null): string | null {
  const backend = useBackend();
  const on = backend.capabilities.harness && projectId !== null;
  const agents = useQuery({ queryKey: keys.agents(projectId ?? ""), queryFn: () => backend.composer.agents(projectId ?? ""), enabled: on, staleTime: 5 * 60_000 });
  return on && (agents.data ?? []).some((candidate) => candidate.id === "agent") ? "agent" : null;
}

/** Catalogs don't mark every result's origin. Don't reuse an enabled catalog in personal-only mode. */
export function knowledgeKey<T extends readonly unknown[]>(key: T, available: boolean) {
  return available ? key : [...key, "personal-only"];
}

export function useComposerEntries(projectId: string) {
  const backend = useBackend();
  const { teamKnowledge } = backend.capabilities;
  return useQuery({
    queryKey: knowledgeKey(keys.entries(projectId), teamKnowledge),
    queryFn: async () => {
      const entries = await backend.composer.entries(projectId);
      return teamKnowledge ? entries : entries.filter((entry) => !isShareCommand(entry.name));
    },
    staleTime: 60_000,
  });
}

export function modelName(status: AppStatus | undefined, id: string | null): string | null {
  if (!id) return null;
  return status?.models.find((model) => model.id === id)?.name ?? modelDisplayName(id, id);
}

/** "Claude Sonnet · High", or the name alone for a model without a level. */
export function choiceName(status: AppStatus | undefined, choice: ModelChoice | null): string | null {
  const name = modelName(status, choice?.id ?? null);
  return name && choice?.effort ? `${name} · ${copy.ui2.session.model.efforts[choice.effort].label}` : name;
}

/** Can this project chat right now? */
export function projectHasKey(status: AppStatus | undefined, project: Project | null): boolean {
  if (!status || !project) return false;
  return status.keyMode === "user" ? status.user.hasKey : project.key.hasKey;
}

export function useRefresh() {
  const client = useQueryClient();
  return (...queryKeys: readonly (readonly unknown[])[]) => Promise.all(queryKeys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/** Every brain with its status; polled, because sharing happens on the server after a turn. */
function useBrainList<T>(select: (list: BrainList) => T) {
  const backend = useBackend();
  const { brains, teamKnowledge, remotePersonalStorage } = backend.capabilities;
  const visible = useCallback((list: BrainList) => select(visibleBrainList(list, { teamKnowledge, remotePersonalStorage })), [select, teamKnowledge, remotePersonalStorage]);
  return useQuery({ queryKey: keys.brains, queryFn: brains ? () => backend.brains.list() : skipToken, select: visible, refetchInterval: 10_000, staleTime: 5_000 });
}

const brainsOf = (list: BrainList) => list.brains;
const storageOf = (list: BrainList) => list.storage;

export function useBrains() {
  return useBrainList(brainsOf);
}

/** What the server found at its start in its own files (G82, G89), from the same list: empty after a normal start. */
export function useBrainStorage() {
  return useBrainList(storageOf);
}

export function useBrain(projectId: string): Brain | null {
  return useBrains().data?.find((brain) => brain.projectId === projectId) ?? null;
}

export function usePersonalBrain(): Brain | null {
  return useBrains().data?.find((brain) => brain.status.kind === "personal") ?? null;
}

/** The BonzaiWork-onderdelen: what counts in every project (brein-harnas-plan); refreshed with the brains. */
export function useHarness() {
  const backend = useBackend();
  const { harness, teamKnowledge } = backend.capabilities;
  return useQuery({
    queryKey: knowledgeKey(keys.harness, teamKnowledge),
    queryFn: harness ? async () => {
      const info = await backend.brains.harness();
      return teamKnowledge ? info : { ...info, items: info.items.filter((item) => !isShareCommand(item.name)) };
    } : skipToken,
    staleTime: 10_000,
  });
}

/** A brain's history; for a project `layer` picks the own or the shared one (H1), without it the server's default. */
export function useBrainHistory(projectId: string, enabled = true, layer?: BrainHistoryLayer) {
  const backend = useBackend();
  const { brains, teamKnowledge } = backend.capabilities;
  const visible = brains && (layer !== "shared" || teamKnowledge);
  const source = layer ?? (teamKnowledge ? undefined : "own");
  return useQuery({
    queryKey: knowledgeKey(keys.brainHistory(projectId, source), visible),
    queryFn: visible ? () => backend.brains.history(projectId, source) : skipToken,
    enabled: enabled && visible,
    staleTime: 10_000,
  });
}

/** Preferences the AI proposed; the card asks the user (brains plan §7.3). */
export function useProposals() {
  const backend = useBackend();
  return useQuery({ queryKey: keys.proposals, queryFn: () => backend.brains.proposals(), enabled: backend.capabilities.brains, refetchInterval: 5_000 });
}

/**
 * Share proposals of every chat (delen op verzoek, fase 5): the card in its chat, the line after the
 * turn and "Voor jou" read this one list. Polled, because the sharing itself happens on the server.
 */
export function useShares() {
  const backend = useBackend();
  const available = backend.capabilities.brains && backend.capabilities.teamKnowledge;
  return useQuery({ queryKey: knowledgeKey(keys.shares, available), queryFn: available ? () => backend.brains.shares() : skipToken, refetchInterval: 5_000 });
}

export function useBrainAuthor() {
  const backend = useBackend();
  const { brains, teamKnowledge, remotePersonalStorage } = backend.capabilities;
  const available = brains && (teamKnowledge || remotePersonalStorage);
  return useQuery({ queryKey: knowledgeKey(keys.brainAuthor, available), queryFn: available ? () => backend.brains.author() : skipToken });
}

/** Other brains this project consults without asking. */
export function useReads(projectId: string) {
  const backend = useBackend();
  const available = backend.capabilities.brains && backend.capabilities.teamKnowledge;
  return useQuery({ queryKey: knowledgeKey(keys.reads(projectId), available), queryFn: available ? () => backend.brains.reads(projectId) : skipToken, staleTime: 10_000 });
}

/**
 * Everything that waits on the person, across projects: one 10 s poll that replaces the
 * separate summary, routine, brain and proposal clocks on Vandaag (ui-ux-overhaul §9). Off
 * until a project exists; a window focus refreshes it at once.
 */
export function useAttention() {
  const backend = useBackend();
  const projects = useProjects();
  const brains = useBrains();
  const { teamKnowledge, remotePersonalStorage } = backend.capabilities;
  const select = useCallback((items: AttentionItem[]) => visibleAttentionItems(items, { teamKnowledge, remotePersonalStorage }, brains.data ?? []), [teamKnowledge, remotePersonalStorage, brains.data]);
  return useQuery({
    queryKey: keys.attention,
    queryFn: () => backend.attention.list(),
    select,
    enabled: (projects.data?.length ?? 0) > 0,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
    placeholderData: (previous): AttentionItem[] | undefined => previous,
  });
}

/** One limit for every reader, so the palette and Vandaag share one cache and one poll. */
export const RECENT_LIMIT = 24;

/** The newest chats across projects, for the palette and "Terwijl je weg was". */
export function useRecentChats() {
  const backend = useBackend();
  const projects = useProjects();
  return useQuery({
    queryKey: [...keys.recent, RECENT_LIMIT] as const,
    queryFn: () => backend.chats.recent(RECENT_LIMIT),
    enabled: (projects.data?.length ?? 0) > 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    staleTime: 10_000,
  });
}

/**
 * The query keys a resolved item touches. A screen that answers a permission or question,
 * runs or fixes a routine, settles a brain or decides a proposal refreshes these afterwards
 * (`useRefreshAttention`), so the card leaves Vandaag without waiting for the next poll.
 */
export const ATTENTION_KEYS: readonly (readonly unknown[])[] = [keys.attention, keys.recent, keys.summaries, keys.allRoutines, keys.brains, keys.proposals, keys.shares];

/** `const refreshAttention = useRefreshAttention(); await backend.…; await refreshAttention();` */
export function useRefreshAttention() {
  const refresh = useRefresh();
  return () => refresh(...ATTENTION_KEYS);
}

/**
 * What the personal agent has for Vandaag: one 15 s poll (the to-dos are files, read on the
 * server each time). Off where the server has no such routes.
 */
export function useToday() {
  const backend = useBackend();
  return useQuery({
    queryKey: keys.today,
    queryFn: () => backend.today.view(),
    select: backend.capabilities.teamKnowledge ? undefined : personalToday,
    enabled: backend.capabilities.today,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
    placeholderData: (previous) => previous,
  });
}

/** The nightly dream's switch (Instellingen → Agent). */
export function useDreaming() {
  const backend = useBackend();
  return useQuery({ queryKey: keys.dreaming, queryFn: () => backend.brains.dreaming(), enabled: backend.capabilities.brains, staleTime: 30_000 });
}

export function useTodaySettings() {
  const backend = useBackend();
  return useQuery({ queryKey: keys.todaySettings, queryFn: () => backend.today.settings(), enabled: backend.capabilities.today, staleTime: 30_000 });
}

/** After an action on Vandaag: the view, and what a new to-do or a sent reply can change elsewhere. */
export function useRefreshToday() {
  const refresh = useRefresh();
  return () => refresh(keys.today, keys.brains);
}

/** Recorded meetings, newest first; null: all of them. Off where the backend has none. */
export function useRecordings(projectId: string | null) {
  const backend = useBackend();
  return useQuery({
    queryKey: keys.recordings(projectId),
    queryFn: () => backend.recordings.list(projectId),
    enabled: backend.capabilities.recordings,
    // A recording that is still being processed turns into a report on the server.
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}

/** One recording with its transcript. */
export function useRecording(recordingId: string | null) {
  const backend = useBackend();
  return useQuery({
    queryKey: keys.recording(recordingId ?? "none"),
    queryFn: () => backend.recordings.get(recordingId ?? ""),
    enabled: Boolean(recordingId) && backend.capabilities.recordings,
    staleTime: 10_000,
  });
}

/** The project's team. Empty where the backend has no members (the UI shows "Alleen jij"). */
export function useMembers(projectId: string) {
  const backend = useBackend();
  const available = backend.capabilities.members && backend.capabilities.teamKnowledge;
  return useQuery({ queryKey: knowledgeKey(keys.members(projectId), available), queryFn: available ? () => backend.members.list(projectId) : skipToken, staleTime: 60_000 });
}

/** The project's links, newest first. */
export function useLinks(projectId: string) {
  const backend = useBackend();
  return useQuery({ queryKey: keys.links(projectId), queryFn: () => backend.links.list(projectId), enabled: backend.capabilities.links !== false, staleTime: 30_000 });
}

/** Every client used before, for the "Klant" suggestions. */
export function useClients() {
  const backend = useBackend();
  return useQuery({ queryKey: keys.clients, queryFn: () => backend.clients.list(), staleTime: 60_000 });
}

/** The project's files (same cache as the files tab and the reader). */
export function useProjectFiles(projectId: string) {
  const backend = useBackend();
  return useQuery({ queryKey: keys.files(projectId), queryFn: () => backend.config.files(projectId), select: backend.capabilities.teamKnowledge ? undefined : ownFilesOnly, staleTime: 15_000 });
}

export type AllSessions = {
  /** Top-level sessions (archived included, sub-tasks left out), newest first; undefined until the first project answered. */
  data: Chat[] | undefined;
  /** No project has answered yet. */
  isLoading: boolean;
  /** Every project failed (or the project list did). */
  isError: boolean;
  /** Projects whose sessions could not be read; their sessions are missing from `data`. */
  failedProjectIds: string[];
  /** Some project has older sessions than its first page: they are not in `data` (pinned ones are). */
  hasOlder: boolean;
};

/**
 * One project's first page with its pinned sessions that fall outside it added (newest first), so
 * Vastgemaakt keeps a pinned session however many newer ones the project collects (live-2).
 */
export function withPinned(page: Page<Chat>, pinned: readonly Chat[]): Page<Chat> {
  const known = new Set(page.items.map((chat) => chat.id));
  const extra = pinned.filter((chat) => !known.has(chat.id));
  if (!extra.length) return page;
  return { ...page, items: [...page.items, ...extra].sort((a, b) => b.updatedAt - a.updatedAt) };
}

/** A project's first page of sessions plus its pinned sessions beyond that page. */
async function sessionsWithPinned(backend: Backend, projectId: string): Promise<Page<Chat>> {
  const page = await backend.chats.list(projectId, null);
  // Without older pages every pinned session is already on this one.
  if (page.nextCursor === null) return page;
  const pinned = await backend.chats.pinned(projectId, page.items.map((chat) => chat.id)).catch(() => []);
  return withPinned(page, pinned);
}

/**
 * Sessions across every unarchived project except the personal agent, for `#/sessies` and the
 * pinned sessions in the sidebar: the first page of `chats.list` per project (live: the newest 60
 * sessions, sub-tasks included) plus every pinned session beyond it, merged and sorted by
 * `updatedAt`. Older pages are not read; `hasOlder` says when a project has them.
 */
export function useAllSessions(): AllSessions {
  const backend = useBackend();
  const projects = useProjects();
  const brains = useBrains();
  const personal = new Set((brains.data ?? []).filter((brain) => brain.status.kind === "personal").map((brain) => brain.projectId));
  const listed = (projects.data ?? []).filter((project) => project.archivedAt === null && !personal.has(project.id));
  const listedKey = listed.map((project) => project.id).join("\n");
  const projectsReady = projects.data !== undefined;
  // Stable while the project set is: the merged list keeps its identity between renders.
  const combine = useCallback(
    (results: UseQueryResult<Page<Chat>>[]): AllSessions => {
      const ids = listedKey ? listedKey.split("\n") : [];
      const failedProjectIds = ids.flatMap((id, index) => (results[index]?.isError ? [id] : []));
      const answered = results.filter((result) => result.data !== undefined);
      const data = projectsReady && (answered.length > 0 || ids.length === 0)
        ? answered.flatMap((result) => result.data?.items ?? []).filter((chat) => !chat.parentId).sort((a, b) => b.updatedAt - a.updatedAt)
        : undefined;
      return {
        data,
        isLoading: projects.isLoading || (ids.length > 0 && answered.length === 0 && failedProjectIds.length < ids.length),
        isError: projects.isError || (ids.length > 0 && failedProjectIds.length === ids.length),
        failedProjectIds,
        hasOlder: answered.some((result) => (result.data?.nextCursor ?? null) !== null),
      };
    },
    [listedKey, projectsReady, projects.isLoading, projects.isError],
  );
  return useQueries({
    queries: listed.map((project) => ({
      queryKey: keys.sessions(project.id),
      queryFn: (): Promise<Page<Chat>> => sessionsWithPinned(backend, project.id),
      refetchInterval: 30_000,
      refetchOnWindowFocus: true,
      staleTime: 10_000,
    })),
    combine,
  });
}
