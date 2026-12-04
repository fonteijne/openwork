import { create } from "zustand";

import { isSessionRoute, navigate, routeTab, type Route } from "~/lib/router";
import { readLocal, writeLocal } from "~/lib/storage";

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
};

/**
 * Whether the page on `route` mounts the project switcher (the project pill on the project home, the
 * chevron in the band on the other tabs). A session and "Nieuw gesprek" have none.
 */
export function switcherAnchored(route: Route): boolean {
  return routeTab(route) !== null && !isSessionRoute(route);
}

const SIDEBAR_KEY = "bonzaiwork.sidebar";
const LAST_PROJECT_KEY = "bonzaiwork.lastProject";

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
  };
});
