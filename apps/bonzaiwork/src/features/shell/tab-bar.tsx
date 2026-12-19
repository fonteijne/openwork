import { useEffect, useMemo, useRef, useState, type DragEvent, type RefObject } from "react";
import { ChevronDown, PanelLeft, Plus, X } from "lucide-react";

import { projectHasKey, useAllSessions, useProjects, useShares, useStatus } from "~/backend/queries";
import { SessionStatusIcon, sessionGlyph, sessionGlyphWord, type SessionGlyph } from "~/components/session-status";
import { IconButton } from "~/components/ui/icon-button";
import { Menu, MenuItem } from "~/components/ui/menu";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { windowButtonsOnRight } from "~/lib/platform";
import { href, isSessionRoute, navigate, type Route } from "~/lib/router";
import { chord, shownChord } from "~/lib/shortcuts";

import { chatStatusWithShare, chatsWithOpenShare } from "../brain/share-model";
import { closeSessionTab, moveSessionTab } from "./session-tabs";
import { useTabs, type SessionTab } from "./tabs-store";
import { useUi } from "./ui-store";
import { useUnread } from "./unread";

const t = copy.ui2.shell;

/**
 * "● Bonzai Gateway" (prototype): whether a key links this app to the gateway; a click goes to Access. Only the key
 * is known (there is no health check yet), so the words claim no more than that (P4). The dot is green with a key,
 * amber without one and kicker grey while the status loads; the word next to it and the tooltip carry the state.
 */
function GatewayPill(props: { projectId: string | null }) {
  const status = useStatus();
  const projects = useProjects();
  const data = status.data;
  const project = props.projectId ? ((projects.data ?? []).find((entry) => entry.id === props.projectId) ?? null) : null;
  const pill = "flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-label text-ink-shell transition-colors duration-150 hover:bg-shell-hover hover:text-ink";
  if (!data) {
    return (
      <a href={href({ name: "settings", group: "toegang" })} aria-label={`${t.gateway.name}: ${t.gateway.checking}`} aria-busy="true" data-testid="gateway-pill" className={pill}>
        <span aria-hidden="true" className="size-[7px] rounded-full bg-ink-kicker/60" />
        <span className="max-sm:sr-only">{t.gateway.name}</span>
      </a>
    );
  }
  // One key for the person, or (workspace key mode) a key per project: the open project's, else any.
  const connected =
    data.keyMode === "user" ? data.user.hasKey : project ? projectHasKey(data, project) : (projects.data ?? []).some((entry) => projectHasKey(data, entry));
  const hint = connected ? t.gateway.connected : data.keyMode === "user" ? t.gateway.noKey : t.gateway.perProject;
  const target = data.keyMode === "user" || !project ? href({ name: "settings", group: "toegang" }) : href({ name: "project-settings", projectId: project.id, group: "toegang", section: null });
  return (
    <Tooltip label={hint} side="bottom">
      <a href={target} aria-label={`${t.gateway.name}: ${hint}`} data-testid="gateway-pill" className={pill}>
        <span aria-hidden="true" className={cn("size-[7px] rounded-full", connected ? "bg-done" : "bg-waiting")} />
        <span className="max-sm:sr-only">{t.gateway.name}</span>
        {connected ? null : <span className="text-waiting-ink max-sm:hidden">{copy.shell.status.locked}</span>}
      </a>
    </Tooltip>
  );
}

/** The status glyph of every open tab's session, from the sessions list (with share cards and unread completions). */
function useTabGlyphs(): ReadonlyMap<string, SessionGlyph> {
  const sessions = useAllSessions();
  const shares = useShares();
  const unread = useUnread((state) => state.done);
  return useMemo(() => {
    const waiting = chatsWithOpenShare(shares.data ?? []);
    return new Map((sessions.data ?? []).map((chat) => [chat.id, sessionGlyph(chatStatusWithShare(chat, waiting), unread.has(chat.id))]));
  }, [sessions.data, shares.data, unread]);
}

/**
 * One session tab (design system WindowTab): status glyph, title and close, 34px tall, 96–210px wide. The open one
 * is the white active chip, and its idle glyph turns blue. Title and close are sibling buttons; close shows on the
 * open tab, on hover and on focus.
 */
function SessionTabItem(props: {
  tab: SessionTab;
  glyph: SessionGlyph;
  index: number;
  active: boolean;
  route: Route;
  dragging: number | null;
  onDragStart: (index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
}) {
  const { tab, active } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);

  // The open session's tab is always in view, also after the bar scrolled or a tab was added at the end.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  const close = () => closeSessionTab(tab.chatId, props.route);
  const dragOver = (event: DragEvent) => {
    if (props.dragging === null || props.dragging === props.index) return;
    event.preventDefault();
    setOver(true);
  };
  const word = sessionGlyphWord(props.glyph);

  return (
    <div
      ref={ref}
      role="listitem"
      className={cn(
        "group/tab relative flex h-[34px] min-w-24 max-w-[210px] flex-[0_1_200px] items-center rounded-row border border-transparent text-label transition-[background-color,color,box-shadow] duration-[140ms]",
        active ? "border-line bg-active-nav text-ink shadow-active-nav" : "text-ink-muted hover:bg-shell-hover hover:text-ink",
        over && "ring-2 ring-ring",
        props.dragging === props.index && "opacity-60",
      )}
      onDragOver={dragOver}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        props.onDrop(props.index);
      }}
    >
      <a
        href={href({ name: "project", projectId: tab.projectId, chatId: tab.chatId })}
        aria-current={active ? "page" : undefined}
        title={word ? `${tab.title} · ${word}` : tab.title}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          props.onDragStart(props.index);
        }}
        onDragEnd={props.onDragEnd}
        // Alt+Shift+←/→ moves the focused tab, for anyone who does not drag (WCAG 2.5.7).
        aria-keyshortcuts="Alt+Shift+ArrowLeft Alt+Shift+ArrowRight"
        data-tab-chat={tab.chatId}
        onKeyDown={(event) => {
          if (!event.altKey || !event.shiftKey || event.metaKey || event.ctrlKey) return;
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          // In a right-to-left layout the strip runs the other way.
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          const delta = (event.key === "ArrowRight") !== rtl ? 1 : -1;
          if (!moveSessionTab(tab.chatId, delta)) return;
          // Moving the node can drop focus: put it back on the same tab.
          const chatId = tab.chatId;
          window.requestAnimationFrame(() => {
            const link = document.querySelector<HTMLElement>(`[data-tab-chat="${CSS.escape(chatId)}"]`);
            if (link && document.activeElement !== link) link.focus();
            link?.scrollIntoView({ block: "nearest", inline: "nearest" });
          });
        }}
        // A middle click closes the tab, as in a browser; mousedown would start auto-scroll.
        onMouseDown={(event) => {
          if (event.button === 1) event.preventDefault();
        }}
        onAuxClick={(event) => {
          if (event.button !== 1) return;
          event.preventDefault();
          close();
        }}
        className="flex h-full min-w-0 flex-1 items-center gap-[7px] rounded-row ps-2.5 pe-1 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <SessionStatusIcon status={props.glyph} selected={active} />
        {/* The title fades at its end instead of an ellipsis (prototype), so a long title still reads as one. */}
        <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap [mask-image:linear-gradient(to_right,#000_84%,transparent_100%)]">{tab.title}</span>
      </a>
      <Tooltip label={t.tabs.closeHint} shortcut={active ? shownChord("closeTab") : undefined} side="bottom">
        <button
          type="button"
          aria-label={t.tabs.close(tab.title)}
          onClick={close}
          className={cn(
            "me-1.5 flex size-[18px] shrink-0 items-center justify-center rounded-[5px] text-ink-kicker outline-none hover:bg-field hover:text-ink focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-8 pointer-coarse:opacity-100",
            active ? "opacity-100" : "opacity-0 group-hover/tab:opacity-100",
          )}
        >
          <X className="size-3" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  );
}

/** Which ends of the tab strip hide tabs: drives the edge fades and the "all tabs" menu. */
function useStripEdges(ref: RefObject<HTMLDivElement | null>, tabs: readonly SessionTab[]) {
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const strip = ref.current;
    if (!strip) {
      setEdges({ start: false, end: false });
      return;
    }
    const update = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      const left = Math.abs(strip.scrollLeft);
      const start = max > 1 && left > 1;
      const end = max > 1 && left < max - 1;
      setEdges((previous) => (previous.start === start && previous.end === end ? previous : { start, end }));
    };
    update();
    strip.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    return () => {
      strip.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [ref, tabs]);
  return edges;
}

/** Soft edges where tabs continue out of sight, so a cut-off title reads as "more this way". */
function fadeClass(edges: { start: boolean; end: boolean }): string | false {
  if (edges.start && edges.end) return "[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]";
  if (edges.end) return "[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]";
  if (edges.start) return "[mask-image:linear-gradient(to_right,transparent,black_2rem)]";
  return false;
}

/** Every open tab in one menu, for when they do not all fit in the bar. */
function AllTabsMenu(props: { tabs: readonly SessionTab[]; glyphs: ReadonlyMap<string, SessionGlyph>; activeChatId: string | null }) {
  const label = t.tabs.overflow(props.tabs.length);
  return (
    <Menu
      align="end"
      trigger={
        <IconButton variant="chrome" label={label} title={label} data-testid="tab-overflow">
          <ChevronDown />
        </IconButton>
      }
    >
      {props.tabs.map((tab) => (
        <MenuItem
          key={tab.chatId}
          icon={<SessionStatusIcon status={props.glyphs.get(tab.chatId) ?? "idle"} />}
          checked={tab.chatId === props.activeChatId}
          onClick={() => navigate({ name: "project", projectId: tab.projectId, chatId: tab.chatId })}
        >
          {tab.title}
        </MenuItem>
      ))}
    </Menu>
  );
}

/**
 * The 50px window bar on the shell (prototype; design system WindowTab): the open sessions as tabs, "+" for a new
 * session, and the Gateway pill. On a desktop with the sidebar shown the tabs start where the workspace starts;
 * below 920px a menu button opens the sidebar. The Gateway pill sits at the right, or at the left where the system
 * draws its own window buttons at the right (Windows, Linux; V3-15). It is the window's drag region in Electron
 * (`data-titlebar="tabs"`); every control in it is a link or a button, so it stays clickable.
 */
export function TabBar(props: { route: Route; projectId: string | null; desktop: boolean; sidebarShown: boolean }) {
  const tabs = useTabs((state) => state.tabs);
  const move = useTabs((state) => state.move);
  const setDrawer = useUi((state) => state.setDrawer);
  const setNewChat = useUi((state) => state.setNewChat);
  const [dragging, setDragging] = useState<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const edges = useStripEdges(strip, tabs);
  const glyphs = useTabGlyphs();
  const activeChatId = isSessionRoute(props.route) ? props.route.chatId : null;
  const pillLeft = windowButtonsOnRight();

  return (
    <div data-titlebar="tabs" className="flex h-[50px] shrink-0 items-center gap-1 bg-shell pt-[env(safe-area-inset-top)] ps-2 pe-2 sm:pe-3">
      {/* With the sidebar shown, the tabs start where the workspace starts; the macOS buttons sit in this space. */}
      <div
        className={cn(
          "flex shrink-0 items-center gap-1",
          props.desktop && props.sidebarShown && "w-[calc(var(--bw-sidebar-width)-var(--titlebar-start,0.5rem))]",
        )}
      >
        {props.desktop ? null : (
          <IconButton variant="chrome" label={t.openSidebar} onClick={() => setDrawer(true)}>
            <PanelLeft />
          </IconButton>
        )}
        {pillLeft ? <GatewayPill projectId={props.projectId} /> : null}
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1">
        {tabs.length > 0 ? (
          <div
            ref={strip}
            role="list"
            aria-label={t.tabs.label}
            // A mouse wheel scrolls the strip sideways, so hidden tabs are reachable without a trackpad.
            onWheel={(event) => {
              if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY;
            }}
            className={cn("flex min-w-0 items-center gap-1 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", fadeClass(edges))}
          >
            {tabs.map((tab, index) => (
              <SessionTabItem
                key={tab.chatId}
                tab={tab}
                glyph={glyphs.get(tab.chatId) ?? "idle"}
                index={index}
                active={tab.chatId === activeChatId}
                route={props.route}
                dragging={dragging}
                onDragStart={setDragging}
                onDragEnd={() => setDragging(null)}
                onDrop={(to) => {
                  if (dragging !== null && dragging !== to) move(dragging, to);
                  setDragging(null);
                }}
              />
            ))}
          </div>
        ) : null}
        {edges.start || edges.end ? <AllTabsMenu tabs={tabs} glyphs={glyphs} activeChatId={activeChatId} /> : null}
        <Tooltip label={t.tabs.newTab} shortcut={chord("newChat")} side="bottom">
          <IconButton variant="chrome" label={t.tabs.newTab} data-testid="tab-new-session" onClick={() => setNewChat(true, props.projectId)}>
            <Plus />
          </IconButton>
        </Tooltip>
      </div>

      {pillLeft ? null : <GatewayPill projectId={props.projectId} />}
    </div>
  );
}
