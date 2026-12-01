import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys, projectHasKey, useAttention, useBrainAuthor, useBrains, useProjects, useRecentChats, useRoutines, useStatus, useToday } from "~/backend/queries";
import type { Brain, BrainHistoryEntry, Project } from "~/backend/types";
import { PAGE_COLUMN, PageHeader, PageTitle } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { copy } from "~/copy";
import { SEEN_ALL_EVENT } from "~/lib/shortcuts";
import { cn } from "~/lib/cn";
import { useMediaQuery, WIDE } from "~/lib/use-media";

import { projectChipStatus, useSidebarProjects } from "../projects/use-listed-projects";
import { withWorld } from "../today/model";
import { DayCloseCard, dayCloseShown, FocusLine, StartSection, TodayBlocked } from "../today/today-sections";
import { AttentionSection, useVisibleAttention } from "./attention-section";
import { HomeComposer } from "./home-composer";
import { awayRows, MAX_AWAY_ROWS, nextRoutine, readLastSeen, writeLastSeen } from "./model";
import { BusySection, DaySection, WhileAwaySection } from "./sections";

const t = copy.ui2.home.forYou;

const toHistory = (results: { data: BrainHistoryEntry[] | undefined }[]): (BrainHistoryEntry[] | null)[] => results.map((result) => result.data ?? null);

/** The history of every shared brain, for colleagues' changes in "Terwijl je weg was". */
function useBrainHistories(brains: readonly Brain[]): { brain: Brain; entries: BrainHistoryEntry[] }[] {
  const backend = useBackend();
  const shared = useMemo(() => brains.filter((brain) => brain.status.kind === "project"), [brains]);
  const data = useQueries({
    queries: shared.map((brain) => ({
      queryKey: keys.brainHistory(brain.projectId),
      queryFn: () => backend.brains.history(brain.projectId),
      staleTime: 60_000,
      enabled: backend.capabilities.brains,
    })),
    combine: toHistory,
  });
  return useMemo(() => shared.map((brain, index) => ({ brain, entries: data[index] ?? [] })), [shared, data]);
}

/** ⌘⇧U marks everything as seen (brief §5): the chord lives in the shortcuts table; the shell fires the event. */
function useSeenAll(onSeenAll: () => void) {
  useEffect(() => {
    window.addEventListener(SEEN_ALL_EVENT, onSeenAll);
    return () => window.removeEventListener(SEEN_ALL_EVENT, onSeenAll);
  }, [onSeenAll]);
}

/** "Voor jou" and how many things wait, as the page title (the count is quiet, the sentence is for screen readers). */
function Title(props: { count: number }) {
  return (
    <div className="flex min-w-0 items-baseline gap-3">
      <PageTitle>{t.title}</PageTitle>
      {props.count ? (
        <span className="shrink-0 text-2xl font-semibold tabular-nums text-subtle-foreground" data-testid="home-count">
          <span aria-hidden="true">{props.count}</span>
          <span className="sr-only">{t.waitingCount(props.count)}</span>
        </span>
      ) : null}
    </div>
  );
}

/**
 * Voor jou (`#/`, spec §10.3): a composer to start work, then only the sections with content:
 * the agent's "Start hier" (when it is on), "Wacht op jou" (all decision cards, the focal one
 * first), "Bezig", "Terwijl je weg was" (⌘⇧U) and "Vandaag" (appointments, to-dos due, the agenda
 * line, the next routine). The projects live in the sidebar. No sentence explains the interface (P1).
 */
export function HomePage() {
  const { projects, summaries, isLoading: projectsLoading } = useSidebarProjects();
  const status = useStatus();
  const attention = useAttention();
  const recent = useRecentChats();
  const routines = useRoutines(null);
  const brains = useBrains();
  const author = useBrainAuthor();
  const histories = useBrainHistories(brains.data ?? []);
  const [lastSeenAt, setLastSeenAt] = useState(() => readLastSeen());

  const projectMap = useMemo(() => new Map<string, Project>(projects.map((project) => [project.id, project])), [projects]);
  const brainMap = useMemo(() => new Map<string, Brain>((brains.data ?? []).map((brain) => [brain.projectId, brain])), [brains.data]);
  const routineMap = useMemo(() => new Map((routines.data ?? []).map((routine) => [routine.id, routine])), [routines.data]);
  const next = useMemo(() => nextRoutine(routines.data ?? []), [routines.data]);
  // The personal agent (docs/bonzaiwork/persoonlijke-agent-plan.md §4): off, Voor jou shows the rest.
  const today = useToday();
  const agent = today.data?.enabled ? today.data : null;
  // A to-do can live in any brain, also one that is not in the sidebar (the personal brain).
  const allProjects = useProjects();
  const everyProject = useMemo(() => new Map<string, Project>((allProjects.data ?? []).map((project) => [project.id, project])), [allProjects.data]);
  const items = useMemo(() => (attention.data ? withWorld(attention.data, agent?.items ?? []) : undefined), [attention.data, agent]);
  // The title's count and the section's count read the same list (no hidden projects, no answered cards).
  const { visible, hide } = useVisibleAttention(items, projectMap, brainMap);
  // What stops an agent goes first, in place and by weight (P7). Otherwise closing the day, then the
  // to-do to start with, then the first card: exactly one filled primary on the page.
  const decisionWaits = (visible ?? []).some((item) => item.kind === "permission" || item.kind === "question");
  const closing = agent && !agent.blocked && dayCloseShown(agent.close, agent.done) ? agent.close : null;
  const focal = decisionWaits ? "attention" : closing ? "close" : agent && !agent.blocked && agent.start ? "start" : "attention";
  // A failed poll says so once, with a way to try again (C6): without it the agent's sections would vanish without a word.
  const todayFailed = today.isError && !today.data;
  const recentFailed = recent.isError && !recent.data;
  const away = useMemo(
    () => awayRows({ chats: recent.data ?? [], history: histories, lastSeenAt, ownAuthor: author.data?.author?.name ?? null, limit: MAX_AWAY_ROWS }),
    [recent.data, histories, lastSeenAt, author.data],
  );

  const seenAll = useCallback(() => {
    const now = Date.now();
    writeLastSeen(now);
    setLastSeenAt(now);
  }, []);
  useSeenAll(seenAll);

  // With the personal agent on there is more to show: a second column on a wide window keeps the
  // day (appointments, plan, agenda) beside the work instead of below it.
  const wide = useMediaQuery(WIDE);
  const columns = Boolean(agent) && wide;
  const day = <DaySection agent={agent} nextRoutine={next} projects={projectMap} aside={columns} />;
  const attentionSection = (
    <AttentionSection
      items={visible}
      onHide={hide}
      loading={attention.isLoading}
      error={attention.isError}
      onRetry={() => void attention.refetch()}
      projects={projectMap}
      brains={brainMap}
      routines={routineMap}
      nextRoutine={next}
      focal={focal === "attention"}
      maxCards={agent ? 3 : undefined}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto" data-testid="home-page">
        {/* The app's one page column, so "Voor jou" starts where every other page title starts; on a
            wide window it holds the work and the day side by side (the day keeps 20rem). */}
        <div className={PAGE_COLUMN}>
          <PageHeader title={<Title count={visible?.length ?? 0} />} />
          <div className="flex flex-col gap-10 px-4 pb-16 sm:px-8">
            <HomeComposer projects={projects} loading={projectsLoading} status={(project) => projectChipStatus(projectHasKey(status.data, project), summaries.get(project.id))} />
            <div className={cn(columns ? "grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-x-12" : "flex flex-col")}>
              <div className="flex min-w-0 flex-col gap-10">
                {todayFailed || recentFailed ? (
                  <p className="flex flex-wrap items-center gap-x-3 text-base text-muted-foreground" data-testid="home-load-failed">
                    {todayFailed ? t.agentFailed : t.recentFailed}
                    <Button
                      variant="link"
                      size="md"
                      onClick={() => {
                        if (todayFailed) void today.refetch();
                        if (recentFailed) void recent.refetch();
                      }}
                    >
                      {t.retry}
                    </Button>
                  </p>
                ) : null}
                {agent?.focus ? <FocusLine focus={agent.focus} projects={everyProject} /> : null}
                {agent?.blocked ? <TodayBlocked reason={agent.blocked} /> : null}
                {decisionWaits ? attentionSection : null}
                {closing ? <DayCloseCard close={closing} done={agent?.done ?? []} isFocal={focal === "close"} /> : null}
                {agent && !agent.blocked ? <StartSection view={agent} projects={everyProject} isFocal={focal === "start"} /> : null}
                {decisionWaits ? null : attentionSection}
                <BusySection chats={recent.data ?? []} projects={projectMap} />
                <WhileAwaySection rows={away} projects={projectMap} lastSeenAt={lastSeenAt} onSeenAll={seenAll} />
                {columns ? null : day}
              </div>
              {/* The day stays in view while the work column scrolls; a long day scrolls inside its column. */}
              {columns ? (
                <aside className="sticky top-6 -mx-1 flex max-h-[calc(100dvh-7rem)] min-w-0 flex-col gap-6 overflow-y-auto overscroll-contain px-1 pb-1" data-testid="home-day">
                  {day}
                </aside>
              ) : null}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
