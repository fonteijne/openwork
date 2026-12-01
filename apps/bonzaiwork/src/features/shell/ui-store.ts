import { create } from "zustand";

import { isSessionRoute, navigate, routeTab, type Route } from "~/lib/router";
import { readLocal, writeLocal } from "~/lib/storage";
import { WIDE } from "~/lib/use-media";

/** App-level UI state that is not data: drawers, dialogs, panel preferences. */
type UiState = {
  drawerOpen: boolean;
  paletteOpen: boolean;
  newProjectOpen: boolean;
  feedbackOpen: boolean;
  /** The ⌘⇧/ sheet with the shortcuts table. */
  shortcutsOpen: boolean;
  /**
   * The project switcher menu in the project header (⌘⇧P). Only set where a switcher is mounted
   * (`switcherAnchored`); `openSwitcher` opens the palette elsewhere, and a route change clears it.
   */
  switcherOpen: boolean;
  /** The sidebar column is hidden on desktop (⌘/), remembered per device. */
  sidebarCollapsed: boolean;
  /** The project the person worked in last; the home composer starts there. */
  lastProjectId: string | null;
  /** The agenda panel is shown: as an overlay, or as a column when pinned on a wide screen. */
  agendaOpen: boolean;
  /** The agenda opens as a column of its own on wide screens; remembered per device. */
  agendaPinned: boolean;
  setDrawer(open: boolean): void;
  setPalette(open: boolean): void;
  setNewProject(open: boolean): void;
  /**
   * "Nieuw gesprek" (⌘N, the sidebar button, the tab bar's "+"): opens `#/nieuw`, in `projectId` when
   * given. Kept under its old name for pages that still call `setNewChat(true)`; `false` does nothing.
   */
  setNewChat(open: boolean, projectId?: string | null): void;
  setFeedback(open: boolean): void;
  setShortcuts(open: boolean): void;
  setSwitcher(open: boolean): void;
  /** ⌘⇧P and the palette's "Project wisselen": the switcher where the page has one, else the palette (its project rows). */
  openSwitcher(route: Route): void;
  toggleSidebar(): void;
  rememberProject(projectId: string): void;
  /** Open or close the agenda. `wide` stays for the callers: no Details column competes with a pinned agenda any more. */
  setAgenda(open: boolean, wide: boolean): void;
  toggleAgenda(wide: boolean): void;
  setAgendaPinned(pinned: boolean, wide: boolean): void;
};

/**
 * Whether the page on `route` mounts the project switcher (the project pill on the project home, the
 * chevron in the band on the other tabs). A session and "Nieuw gesprek" have none.
 */
export function switcherAnchored(route: Route): boolean {
  return routeTab(route) !== null && !isSessionRoute(route);
}

/** `bonzaiwork.agenda`: "open" (a pinned column that is shown), "pinned" (hidden), nothing (overlay). */
const AGENDA_KEY = "bonzaiwork.agenda";
const SIDEBAR_KEY = "bonzaiwork.sidebar";
const LAST_PROJECT_KEY = "bonzaiwork.lastProject";
const storedAgenda = readLocal(AGENDA_KEY);
const wideNow = () => typeof window !== "undefined" && window.matchMedia(WIDE).matches;

function rememberAgenda(pinned: boolean, open: boolean) {
  writeLocal(AGENDA_KEY, pinned ? (open ? "open" : "pinned") : null);
}

/**
 * Where focus was when the person opened the agenda (click or shortcut), so closing puts it back.
 * Not state: nothing renders from it.
 */
let agendaReturnFocus: HTMLElement | null = null;
export function takeAgendaReturnFocus(): HTMLElement | null {
  const element = agendaReturnFocus;
  agendaReturnFocus = null;
  return element;
}
export const peekAgendaReturnFocus = () => agendaReturnFocus;

export const useUi = create<UiState>((set, get) => {
  return {
    drawerOpen: false,
    paletteOpen: false,
    newProjectOpen: false,
    feedbackOpen: false,
    shortcutsOpen: false,
    switcherOpen: false,
    sidebarCollapsed: readLocal(SIDEBAR_KEY) === "collapsed",
    lastProjectId: readLocal(LAST_PROJECT_KEY),
    // A pinned column comes back after a restart; an overlay never opens by itself (plan §7.6).
    agendaOpen: storedAgenda === "open" && wideNow(),
    agendaPinned: storedAgenda === "open" || storedAgenda === "pinned",
    setDrawer: (open) => set({ drawerOpen: open }),
    setPalette: (open) => set({ paletteOpen: open }),
    setNewProject: (open) => set({ newProjectOpen: open, drawerOpen: false }),
    setNewChat: (open, projectId = null) => {
      if (!open) return;
      set({ drawerOpen: false, paletteOpen: false });
      navigate({ name: "new-session", projectId });
    },
    setFeedback: (open) => set({ feedbackOpen: open, drawerOpen: false, paletteOpen: false }),
    setShortcuts: (open) => set({ shortcutsOpen: open, drawerOpen: false, paletteOpen: false }),
    setSwitcher: (open) => set({ switcherOpen: open }),
    openSwitcher: (route) => {
      if (switcherAnchored(route)) set({ switcherOpen: true, paletteOpen: false });
      else set({ switcherOpen: false, paletteOpen: true });
    },
    toggleSidebar: () => {
      const next = !get().sidebarCollapsed;
      writeLocal(SIDEBAR_KEY, next ? "collapsed" : null);
      set({ sidebarCollapsed: next });
    },
    rememberProject: (projectId) => {
      if (get().lastProjectId === projectId) return;
      writeLocal(LAST_PROJECT_KEY, projectId);
      set({ lastProjectId: projectId });
    },
    setAgenda: (open) => {
      const { agendaOpen, agendaPinned } = get();
      if (open === agendaOpen) return;
      if (open && typeof document !== "undefined" && document.activeElement instanceof HTMLElement && document.activeElement !== document.body) agendaReturnFocus = document.activeElement;
      if (agendaPinned) rememberAgenda(true, open);
      set({ agendaOpen: open });
    },
    toggleAgenda: (wide) => get().setAgenda(!get().agendaOpen, wide),
    setAgendaPinned: (pinned) => {
      rememberAgenda(pinned, get().agendaOpen);
      set({ agendaPinned: pinned });
    },
  };
});
