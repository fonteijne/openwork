import { useMemo, type ReactNode } from "react";
import { Check, Folder, MessageSquare, Mic, Plus, Search, Settings, Sun, TriangleAlert } from "lucide-react";

import { useBackend } from "~/backend/context";
import { projectHasKey, useAllSessions, useShares, useStatus } from "~/backend/queries";
import type { Chat, Project } from "~/backend/types";
import { BrandMark } from "~/components/brand";
import { Button } from "~/components/ui/button";
import { StatusChip, type ChipStatus } from "~/components/ui/chip";
import { Skeleton } from "~/components/ui/misc";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { useRecordingsToReview } from "~/features/recordings/model";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { useTaskCount } from "~/features/tasks/model";
import { cn } from "~/lib/cn";
import { href, isSessionRoute, type Route } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { chatsWithOpenShare, chatStatusWithShare } from "../brain/share-model";
import { useForYouCount } from "../home/visible";
import { projectChipStatus, useSidebarProjects } from "../projects/use-listed-projects";
import { useUi } from "./ui-store";
import { UserMenu } from "./user-menu";

const t = copy.ui2.shell;

/** At most this many rows under "Recente sessies"; the rest is on `#/sessies` ("Alles"). */
export const MAX_RECENT_SESSIONS = 8;

/** Short words in the 256px column ("Wacht", not "Wacht op jou"); failed and locked show their icon, the word on hover (V2). */
function statusWord(status: ChipStatus): string | undefined {
  if (status === "locked") return copy.shell.status.locked;
  if (status === "waiting") return copy.shell.status.waitingShort;
  return undefined;
}

function RowStatus(props: { status: ChipStatus }) {
  if (props.status === "idle") return null;
  return <StatusChip status={props.status} label={statusWord(props.status)} wordHidden={props.status === "failed" || props.status === "locked"} className="shrink-0 text-[11px]" />;
}

/** One sidebar row (spec §3): h-9, 16px icon, 16px label; the open page is a white pill in semibold. */
function NavRow(props: { href: string; icon: ReactNode; label: string; active: boolean; count?: number; countLabel?: string; trailing?: ReactNode; srSuffix?: string; testId?: string }) {
  const counted = Boolean(props.count) && props.countLabel;
  return (
    <a
      href={props.href}
      aria-current={props.active ? "page" : undefined}
      aria-label={counted ? props.countLabel : undefined}
      data-testid={props.testId}
      className={cn(
        "flex h-9 min-w-0 items-center gap-3 rounded-full px-3 text-base text-foreground transition-colors duration-100 hover:bg-hover pointer-coarse:h-11 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
        // A hairline ring keeps the white pill apart from the near-black shell in dark mode (light: barely there).
        props.active && "bg-background font-semibold shadow-card hover:bg-background dark:bg-stone-3 dark:hover:bg-stone-3 [&>svg]:text-foreground",
      )}
    >
      {props.icon}
      <span className="min-w-0 flex-1 truncate">
        {props.label}
        {/* Heard, not shown, and added to the name rather than replacing it: the trailing status stays in it. */}
        {props.srSuffix ? <span className="sr-only">{props.srSuffix}</span> : null}
      </span>
      {props.trailing}
      {props.count ? (
        <span aria-hidden="true" className="min-w-5 rounded-full bg-amber-3 px-1.5 text-center text-[11px] leading-5 font-semibold text-amber-11 tabular-nums">
          {props.count}
        </span>
      ) : null}
    </a>
  );
}

function SectionLabel(props: { children: ReactNode; action?: ReactNode; id: string }) {
  return (
    <div className="mt-6 mb-1 flex h-6 items-center justify-between gap-2 ps-3 pe-1">
      <h2 id={props.id} className="text-xs font-medium text-subtle-foreground">
        {props.children}
      </h2>
      {props.action}
    </div>
  );
}

function sessionStatus(chat: Chat, shares: ReadonlySet<string>): ChipStatus {
  return chatStatusWithShare(chat.status, chat.id, shares);
}

function SessionRows(props: { chats: readonly Chat[]; activeChatId: string | null; pinned?: boolean }) {
  // A share card that waits for the decision counts as "Wacht", like a question (A39).
  const shares = useShares();
  const waiting = useMemo(() => chatsWithOpenShare(shares.data ?? []), [shares.data]);
  return (
    <>
      {props.chats.map((chat) => (
        <li key={chat.id}>
          <NavRow
            href={href({ name: "project", projectId: chat.projectId, chatId: chat.id })}
            icon={<MessageSquare />}
            label={sessionTitle(chat)}
            srSuffix={props.pinned ? t.pinnedSuffix : undefined}
            active={chat.id === props.activeChatId}
            trailing={<RowStatus status={sessionStatus(chat, waiting)} />}
          />
        </li>
      ))}
    </>
  );
}

/**
 * The stone sidebar (sketch 02, spec §3): brand, "Nieuw gesprek", the four places with their
 * badges, what the person pinned (projects and sessions), the recent sessions, and at the foot
 * Instellingen and the person's menu.
 */
export function Sidebar(props: { route: Route; projectId: string | null }) {
  const backend = useBackend();
  const status = useStatus();
  const setPalette = useUi((state) => state.setPalette);
  const setNewChat = useUi((state) => state.setNewChat);
  const { pinned: pinnedProjects, summaries, isLoading: projectsLoading } = useSidebarProjects();
  const sessions = useAllSessions();
  // The same filtered list as the page title (hidden projects, put-off and just-answered cards left out).
  const forYou = useForYouCount();
  const taskCount = useTaskCount();
  const toReview = useRecordingsToReview();
  const { route } = props;
  const activeChatId = isSessionRoute(route) ? route.chatId : null;

  const { pinnedSessions, recent } = useMemo(() => {
    const live = (sessions.data ?? []).filter((chat) => !chat.archived);
    return {
      pinnedSessions: live.filter((chat) => chat.pinned),
      recent: live.filter((chat) => !chat.pinned).slice(0, MAX_RECENT_SESSIONS),
    };
  }, [sessions.data]);

  const projectRow = (project: Project) => {
    // The project's own pages (its home and tabs); inside one of its sessions, that session's row is the open one.
    const open = props.projectId === project.id && !isSessionRoute(route) && route.name !== "new-session";
    return (
      <li key={project.id}>
        <NavRow
          href={href({ name: "project", projectId: project.id, chatId: null })}
          icon={<Folder />}
          label={project.name}
          active={open}
          trailing={<RowStatus status={projectChipStatus(projectHasKey(status.data, project), summaries.get(project.id))} />}
        />
      </li>
    );
  };

  const hasPinned = pinnedProjects.length > 0 || pinnedSessions.length > 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-shell">
      <div className="flex shrink-0 items-center gap-2 ps-4 pe-2 pt-3 pb-2">
        <a href={href({ name: "home" })} className="flex shrink-0 items-center gap-2.5 rounded-full py-1 pe-1" aria-label={copy.appName}>
          <BrandMark className="size-7" />
          <span className="text-lg font-semibold tracking-tight text-foreground">{copy.appName}</span>
        </a>
        {backend.mode === "demo" ? (
          <Tooltip label={copy.boot.demoHint} side="bottom">
            <span tabIndex={0} className="rounded-full bg-electric-3 px-2 py-px text-[11px] font-semibold text-electric-11">
              {copy.boot.demoBadge}
            </span>
          </Tooltip>
        ) : null}
        <div className="flex-1" />
        <Tooltip label={copy.nav.searchHint} shortcut={chord("search")} side="bottom">
          <Button variant="quiet" size="icon-sm" aria-label={t.search} onClick={() => setPalette(true)}>
            <Search />
          </Button>
        </Tooltip>
      </div>

      <div className="shrink-0 px-2 pb-1">
        <Tooltip label={t.newSession} shortcut={chord("newChat")} side="right">
          <Button
            variant="ghost"
            size="lg"
            className="w-full justify-start gap-2.5 bg-background px-4 text-base font-semibold text-electric-11 shadow-card hover:bg-background hover:text-electric-10"
            onClick={() => setNewChat(true, props.projectId)}
            data-testid="sidebar-new-chat"
          >
            <Plus />
            {t.newSession}
          </Button>
        </Tooltip>
      </div>

      {/* The list fades out above the foot, so a row cut off there reads as "more below". */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]">
        <nav className="flex flex-col gap-px pt-3" aria-label={t.navLabel}>
          <NavRow href={href({ name: "home" })} icon={<Sun />} label={t.forYou} active={route.name === "home"} count={forYou} countLabel={t.forYouBadge(forYou)} />
          <NavRow href={href({ name: "tasks" })} icon={<Check />} label={t.tasks} active={route.name === "tasks"} count={taskCount} countLabel={t.tasksBadge(taskCount)} />
          <NavRow href={href({ name: "projects" })} icon={<Folder />} label={t.projects} active={route.name === "projects"} />
          <NavRow
            href={href({ name: "recordings" })}
            icon={<Mic />}
            label={t.recordings}
            active={route.name === "recordings" || route.name === "recording"}
            count={toReview}
            countLabel={t.recordingsBadge(toReview)}
          />
        </nav>

        {hasPinned ? (
          <section aria-labelledby="sidebar-pinned">
            <SectionLabel id="sidebar-pinned">{t.pinned}</SectionLabel>
            <ul className="flex flex-col gap-px">
              {pinnedProjects.map(projectRow)}
              <SessionRows chats={pinnedSessions} activeChatId={activeChatId} pinned />
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="sidebar-recent">
          <SectionLabel
            id="sidebar-recent"
            action={
              <a
                href={href({ name: "sessions" })}
                title={t.allSessionsLabel}
                aria-current={route.name === "sessions" ? "page" : undefined}
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium text-muted-foreground hover:bg-hover hover:text-foreground",
                  route.name === "sessions" && "bg-background text-foreground",
                )}
              >
                {t.allSessions}
              </a>
            }
          >
            {t.recentSessions}
          </SectionLabel>
          {sessions.isLoading || (projectsLoading && !sessions.data) ? (
            <div className="flex flex-col gap-3 px-3 pt-2" aria-busy="true">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-36" />
            </div>
          ) : sessions.isError ? (
            <p className="px-3 py-1.5 text-sm text-muted-foreground">{t.sessionsFailed}</p>
          ) : recent.length === 0 ? (
            <p className="px-3 py-1.5 text-sm text-subtle-foreground">{t.noRecentSessions}</p>
          ) : (
            <ul className="flex flex-col gap-px">
              <SessionRows chats={recent} activeChatId={activeChatId} />
            </ul>
          )}
          {sessions.failedProjectIds.length > 0 && !sessions.isError ? (
            <a
              href={href({ name: "sessions" })}
              aria-label={t.sessionsPartialLabel}
              className="mt-1 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:bg-hover hover:text-foreground"
            >
              <TriangleAlert className="size-3.5 shrink-0 text-amber-11" aria-hidden="true" />
              <span className="min-w-0 truncate">{t.sessionsPartial}</span>
            </a>
          ) : null}
        </section>
      </div>

      <div className="flex shrink-0 flex-col gap-px px-2 pt-1 pb-3">
        <NavRow href={href({ name: "settings" })} icon={<Settings />} label={t.settings} active={route.name === "settings"} />
        <UserMenu />
      </div>
    </div>
  );
}
