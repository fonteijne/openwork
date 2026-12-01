import { useEffect, useRef, useState, type DragEvent, type RefObject } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, KeyRound, Lock, Menu as MenuIcon, MessageSquare, PanelLeft, Plus, X } from "lucide-react";

import { projectHasKey, useProjects, useStatus } from "~/backend/queries";
import { Button } from "~/components/ui/button";
import { Menu, MenuItem } from "~/components/ui/menu";
import { Tooltip } from "~/components/ui/tooltip";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { canGoBack, canGoForward, goBack, goForward, href, isSessionRoute, navigate, type Route } from "~/lib/router";
import { chord, shownChord } from "~/lib/shortcuts";

import { closeSessionTab, moveSessionTab } from "./session-tabs";
import { useTabs, type SessionTab } from "./tabs-store";
import { useUi } from "./ui-store";

const t = copy.ui2.shell;

const PILL =
  "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground [&>svg]:size-3.5 [&>svg]:shrink-0";

/**
 * "Bonzai Gateway" at the right of the bar: whether a key links this app to the gateway; a click
 * goes to Toegang. Only the key is known (there is no health check yet), so the words claim no
 * more than "key gekoppeld" (P4); while the status loads the pill is a quiet lock without words.
 */
function GatewayPill(props: { projectId: string | null }) {
  const status = useStatus();
  const projects = useProjects();
  const data = status.data;
  const project = props.projectId ? ((projects.data ?? []).find((entry) => entry.id === props.projectId) ?? null) : null;
  if (!data) {
    return (
      <a href={href({ name: "settings", group: "toegang" })} aria-label={`${t.gateway.name}: ${t.gateway.checking}`} aria-busy="true" data-testid="gateway-pill" className={PILL}>
        <Lock aria-hidden="true" className="text-subtle-foreground" />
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
      <a
        href={target}
        aria-label={`${t.gateway.name}: ${hint}`}
        data-testid="gateway-pill"
        className={PILL}
      >
        {connected ? <Lock aria-hidden="true" /> : <KeyRound aria-hidden="true" className="text-amber-11" />}
        <span className="max-sm:sr-only">{t.gateway.name}</span>
        {connected ? null : <span className="font-semibold text-foreground max-sm:hidden">{copy.shell.status.locked}</span>}
      </a>
    </Tooltip>
  );
}

function SessionTabItem(props: {
  tab: SessionTab;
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

  return (
    <div
      ref={ref}
      role="listitem"
      className={cn(
        "group/tab relative flex h-8 max-w-56 shrink-0 items-center rounded-lg text-sm transition-colors duration-100",
        active ? "bg-background font-medium text-foreground shadow-card" : "text-muted-foreground hover:bg-hover hover:text-foreground",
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
        title={tab.title}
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
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-lg ps-3 pe-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MessageSquare className={cn("size-4 shrink-0", active ? "text-electric-11" : "text-subtle-foreground")} aria-hidden="true" />
        <span className="min-w-0 truncate">{tab.title}</span>
      </a>
      <Tooltip label={t.tabs.closeHint} shortcut={active ? shownChord("closeTab") : undefined} side="bottom">
        <button
          type="button"
          aria-label={t.tabs.close(tab.title)}
          onClick={close}
          className={cn(
            "me-1 flex size-6 shrink-0 items-center justify-center rounded-md text-subtle-foreground outline-none hover:bg-active hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:opacity-100",
            active ? "opacity-100" : "opacity-0 group-hover/tab:opacity-100",
          )}
        >
          <X className="size-3.5" aria-hidden="true" />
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
function AllTabsMenu(props: { tabs: readonly SessionTab[]; activeChatId: string | null }) {
  const label = t.tabs.overflow(props.tabs.length);
  return (
    <Menu
      align="end"
      trigger={
        <Button variant="quiet" size="icon" aria-label={label} title={label} data-testid="tab-overflow">
          <ChevronDown />
        </Button>
      }
    >
      {props.tabs.map((tab) => (
        <MenuItem
          key={tab.chatId}
          icon={<MessageSquare />}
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
 * The window's top bar (spec §3, sketch 02): the sidebar toggle and ‹ › at the left, the open sessions
 * as tabs (decision 5), "+" for a new session, and the gateway pill at the right. It is the window's
 * drag region in Electron (`data-titlebar="tabs"`); every control in it is a link or a button, so it
 * stays clickable.
 */
export function TabBar(props: { route: Route; projectId: string | null; desktop: boolean; sidebarShown: boolean }) {
  const tabs = useTabs((state) => state.tabs);
  const move = useTabs((state) => state.move);
  const toggleSidebar = useUi((state) => state.toggleSidebar);
  const setDrawer = useUi((state) => state.setDrawer);
  const setNewChat = useUi((state) => state.setNewChat);
  const [dragging, setDragging] = useState<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const edges = useStripEdges(strip, tabs);
  const activeChatId = isSessionRoute(props.route) ? props.route.chatId : null;
  const sidebarLabel = props.desktop ? (props.sidebarShown ? t.tabs.sidebarHide : t.tabs.sidebarShow) : t.tabs.menu;
  const sidebarButton = (
    <Button variant="quiet" size="icon" aria-label={sidebarLabel} aria-expanded={props.desktop ? props.sidebarShown : undefined} onClick={() => (props.desktop ? toggleSidebar() : setDrawer(true))}>
      {props.desktop ? <PanelLeft /> : <MenuIcon />}
    </Button>
  );

  return (
    <div
      data-titlebar="tabs"
      className="flex h-14 shrink-0 items-center gap-1 bg-shell pt-[env(safe-area-inset-top)] ps-2 pe-2 sm:pe-3"
    >
      {/* On a desktop with the sidebar shown, the tabs start where the content card starts. */}
      <div className={cn("flex shrink-0 items-center gap-0.5", props.desktop && props.sidebarShown && "w-[calc(16rem-var(--titlebar-start,0.5rem))]")}>
        {/* Below 1024px the drawer hands focus back to this button when it closes: no tooltip (and no chord) pops up then. */}
        {props.desktop ? (
          <Tooltip label={sidebarLabel} shortcut={chord("sidebar")} side="bottom">
            {sidebarButton}
          </Tooltip>
        ) : (
          sidebarButton
        )}
        <Tooltip label={t.tabs.back} shortcut={chord("back")} side="bottom">
          <Button variant="quiet" size="icon" className="max-sm:hidden" aria-label={t.tabs.back} disabled={!canGoBack()} onClick={goBack}>
            <ChevronLeft />
          </Button>
        </Tooltip>
        <Tooltip label={t.tabs.forward} shortcut={chord("forward")} side="bottom">
          <Button variant="quiet" size="icon" className="max-sm:hidden" aria-label={t.tabs.forward} disabled={!canGoForward()} onClick={goForward}>
            <ChevronRight />
          </Button>
        </Tooltip>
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
        {edges.start || edges.end ? <AllTabsMenu tabs={tabs} activeChatId={activeChatId} /> : null}
        <Tooltip label={t.tabs.newTab} shortcut={chord("newChat")} side="bottom">
          <Button variant="quiet" size="icon" aria-label={t.tabs.newTab} data-testid="tab-new-session" onClick={() => setNewChat(true, props.projectId)}>
            <Plus />
          </Button>
        </Tooltip>
      </div>

      <GatewayPill projectId={props.projectId} />
    </div>
  );
}
