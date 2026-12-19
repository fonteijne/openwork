import { useMemo, type ReactNode } from "react";
import { Folder, Mic, Search, Settings, SquareCheck, SquarePen, Sun, TriangleAlert } from "lucide-react";

import { useBackend } from "~/backend/context";
import { projectHasKey, useAllSessions, useShares, useStatus } from "~/backend/queries";
import type { Chat, Project } from "~/backend/types";
import { BrandMark } from "~/components/brand";
import { SessionStatusIcon, sessionGlyph, sessionGlyphWord, type SessionGlyph } from "~/components/session-status";
import { IconButton } from "~/components/ui/icon-button";
import { Skeleton } from "~/components/ui/misc";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { useRecordingsToReview } from "~/features/recordings/model";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { useTaskCount } from "~/features/tasks/model";
import { cn } from "~/lib/cn";
import { href, isSessionRoute, type Route } from "~/lib/router";
import { chord } from "~/lib/shortcuts";

import { chatStatusWithShare, chatsWithOpenShare } from "../brain/share-model";
import { useForYouCount } from "../home/visible";
import { projectChipStatus, useSidebarProjects } from "../projects/use-listed-projects";
import { useUi } from "./ui-store";
import { useTrackUnread, useUnread } from "./unread";
import { UserMenu } from "./user-menu";

const t = copy.ui2.shell;

/** At most this many rows under "Recent sessions"; the rest is on `#/sessies` ("All"). */
export const MAX_RECENT_SESSIONS = 8;

/** Waiting and running sessions rise to the top of Recent sessions (design system SessionStatus); then the newest. */
const RISE: Record<SessionGlyph, number> = { waiting: 0, running: 1, error: 2, ready: 2, idle: 2 };

/**
 * One 34px row (design system SidebarItem): a page icon or a session's status glyph, then the label. Hover is
 * white at 55% on the shell; the open page is the white active chip. A count is a small amber tag: something
 * waits there.
 */
function SidebarRow(props: {
  href: string;
  icon: ReactNode;
  label: string;
  active: boolean;
  count?: number;
  countLabel?: string;
  trailing?: ReactNode;
  srSuffix?: string;
  title?: string;
  testId?: string;
}) {
  const counted = Boolean(props.count) && props.countLabel;
  return (
    <a
      href={props.href}
      aria-current={props.active ? "page" : undefined}
      aria-label={counted ? props.countLabel : undefined}
      title={props.title}
      data-testid={props.testId}
      className={cn(
        "flex h-[34px] min-w-0 items-center gap-[9px] rounded-row border border-transparent px-2.5 text-nav text-ink-shell transition-colors duration-[130ms] hover:bg-shell-hover hover:text-ink pointer-coarse:h-11 [&>svg]:size-[15px] [&>svg]:shrink-0 [&>svg]:stroke-[1.75]",
        props.active && "border-line bg-active-nav text-ink shadow-active-nav hover:bg-active-nav",
      )}
    >
      {props.icon}
      <span className="min-w-0 flex-1 truncate">
        {props.label}
        {/* Heard, not shown, and added to the name rather than replacing it. */}
        {props.srSuffix ? <span className="sr-only">{props.srSuffix}</span> : null}
      </span>
      {props.trailing}
      {props.count ? (
        <span aria-hidden="true" className="min-w-5 rounded-tag bg-waiting-soft px-1.5 text-center text-[11px] leading-5 font-bold text-waiting-ink tabular-nums">
          {props.count}
        </span>
      ) : null}
    </a>
  );
}

/** "Pinned", "Recent sessions": 11px uppercase kicker ink, 22px above. */
function SectionLabel(props: { children: ReactNode; action?: ReactNode; id: string }) {
  return (
    <div className="mt-[22px] mb-1.5 flex h-5 items-center justify-between gap-2 ps-2.5 pe-1">
      <h2 id={props.id} className="section-label">
        {props.children}
      </h2>
      {props.action}
    </div>
  );
}

function SessionRows(props: { chats: readonly { chat: Chat; glyph: SessionGlyph }[]; activeChatId: string | null; pinned?: boolean }) {
  return (
    <>
      {props.chats.map(({ chat, glyph }) => {
        const active = chat.id === props.activeChatId;
        return (
          <li key={chat.id}>
            <SidebarRow
              href={href({ name: "project", projectId: chat.projectId, chatId: chat.id })}
              icon={<SessionStatusIcon status={glyph} selected={active} />}
              label={sessionTitle(chat)}
              title={sessionGlyphWord(glyph) ?? undefined}
              srSuffix={props.pinned ? t.pinnedSuffix : undefined}
              active={active}
            />
          </li>
        );
      })}
    </>
  );
}

/**
 * The 240px sidebar on the shell (design system: Shell, SidebarItem): the product name with search and a new
 * session, the four places, what the person pinned (projects and sessions), the recent sessions, and at the foot
 * Settings and the person's menu. The header shares the 52px horizon of the workspace header.
 */
export function Sidebar(props: { route: Route; projectId: string | null }) {
  const backend = useBackend();
  const status = useStatus();
  const setPalette = useUi((state) => state.setPalette);
  const setNewChat = useUi((state) => state.setNewChat);
  const { pinned: pinnedProjects, summaries, isLoading: projectsLoading } = useSidebarProjects();
  const sessions = useAllSessions();
  const forYou = useForYouCount();
  const taskCount = useTaskCount();
  const toReview = useRecordingsToReview();
  const shares = useShares();
  const waitingShares = useMemo(() => chatsWithOpenShare(shares.data ?? []), [shares.data]);
  const unread = useUnread((state) => state.done);
  const { route } = props;
  const activeChatId = isSessionRoute(route) ? route.chatId : null;
  useTrackUnread(sessions.data, activeChatId);

  const { pinnedSessions, recent } = useMemo(() => {
    const live = (sessions.data ?? [])
      .filter((chat) => !chat.archived)
      .map((chat) => ({ chat, glyph: sessionGlyph(chatStatusWithShare(chat, waitingShares), unread.has(chat.id)) }));
    const unpinned = live.filter((entry) => !entry.chat.pinned);
    return {
      pinnedSessions: live.filter((entry) => entry.chat.pinned),
      // Stable within a rank: the list is already newest first.
      recent: unpinned
        .map((entry, index) => ({ entry, index }))
        .sort((a, b) => RISE[a.entry.glyph] - RISE[b.entry.glyph] || a.index - b.index)
        .map(({ entry }) => entry)
        .slice(0, MAX_RECENT_SESSIONS),
    };
  }, [sessions.data, waitingShares, unread]);

  const projectRow = (project: Project) => {
    // The project's own pages (its home and tabs); inside one of its sessions, that session's row is the open one.
    const open = props.projectId === project.id && !isSessionRoute(route) && route.name !== "new-session";
    const chip = projectChipStatus(projectHasKey(status.data, project), summaries.get(project.id));
    const glyph: SessionGlyph | null = chip === "running" ? "running" : chip === "waiting" ? "waiting" : chip === "failed" ? "error" : null;
    return (
      <li key={project.id}>
        <SidebarRow
          href={href({ name: "project", projectId: project.id, chatId: null })}
          icon={<Folder />}
          label={project.name}
          active={open}
          trailing={glyph ? <SessionStatusIcon status={glyph} /> : null}
        />
      </li>
    );
  };

  const hasPinned = pinnedProjects.length > 0 || pinnedSessions.length > 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-shell">
      <div className="flex h-[52px] shrink-0 items-center gap-2 ps-4 pe-3">
        <a href={href({ name: "home" })} className="flex min-w-0 shrink-0 items-center gap-[7px] rounded-[8px] py-1 pe-1" aria-label={t.home}>
          <BrandMark className="size-[18px] rounded-[5px]" />
          <span className="text-[15px] font-bold tracking-[-0.01em] text-ink">{copy.appName}</span>
        </a>
        {backend.mode === "demo" ? (
          <Tooltip label={copy.boot.demoHint} side="bottom">
            <span tabIndex={0} className="rounded-tag bg-field px-1.5 py-px text-[11px] font-semibold text-ink-muted">
              {copy.boot.demoBadge}
            </span>
          </Tooltip>
        ) : null}
        <div className="flex-1" />
        <Tooltip label={copy.nav.searchHint} shortcut={chord("search")} side="bottom">
          <IconButton variant="chrome" label={t.search} onClick={() => setPalette(true)}>
            <Search />
          </IconButton>
        </Tooltip>
        <Tooltip label={t.newSession} shortcut={chord("newChat")} side="bottom">
          <IconButton
            variant="chrome"
            label={t.newSession}
            pressed={route.name === "new-session"}
            className={route.name === "new-session" ? "text-accent" : undefined}
            onClick={() => setNewChat(true, props.projectId)}
            data-testid="sidebar-new-chat"
          >
            <SquarePen />
          </IconButton>
        </Tooltip>
      </div>

      {/* The list fades out above the foot, so a row cut off there reads as "more below". */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]">
        <nav className="flex flex-col gap-0.5 pt-2.5" aria-label={t.navLabel}>
          <SidebarRow href={href({ name: "home" })} icon={<Sun />} label={t.forYou} active={route.name === "home"} count={forYou} countLabel={t.forYouBadge(forYou)} />
          <SidebarRow href={href({ name: "tasks" })} icon={<SquareCheck />} label={t.tasks} active={route.name === "tasks"} count={taskCount} countLabel={t.tasksBadge(taskCount)} />
          <SidebarRow href={href({ name: "projects" })} icon={<Folder />} label={t.projects} active={route.name === "projects"} />
          <SidebarRow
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
            <ul className="flex flex-col gap-0.5">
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
                  "rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-semibold text-ink-kicker hover:bg-shell-hover hover:text-ink",
                  route.name === "sessions" && "bg-active-nav text-ink shadow-active-nav",
                )}
              >
                {t.allSessions}
              </a>
            }
          >
            {t.recentSessions}
          </SectionLabel>
          {sessions.isLoading || (projectsLoading && !sessions.data) ? (
            <div className="flex flex-col gap-3 px-2.5 pt-2" aria-busy="true">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-36" />
            </div>
          ) : sessions.isError ? (
            <p className="px-2.5 py-1.5 text-caption text-ink-muted">{t.sessionsFailed}</p>
          ) : recent.length === 0 ? (
            <p className="px-2.5 py-1.5 text-caption text-ink-kicker">{t.noRecentSessions}</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              <SessionRows chats={recent} activeChatId={activeChatId} />
            </ul>
          )}
          {sessions.failedProjectIds.length > 0 && !sessions.isError ? (
            <a
              href={href({ name: "sessions" })}
              aria-label={t.sessionsPartialLabel}
              className="mt-1 flex items-center gap-2 rounded-row px-2.5 py-1.5 text-caption text-ink-muted hover:bg-shell-hover hover:text-ink"
            >
              <TriangleAlert className="size-3.5 shrink-0 text-waiting" aria-hidden="true" />
              <span className="min-w-0 truncate">{t.sessionsPartial}</span>
            </a>
          ) : null}
        </section>
      </div>

      <div className="flex shrink-0 flex-col gap-0.5 px-4 pt-1 pb-3">
        <SidebarRow href={href({ name: "settings" })} icon={<Settings />} label={t.settings} active={route.name === "settings"} />
        <UserMenu />
      </div>
    </div>
  );
}
