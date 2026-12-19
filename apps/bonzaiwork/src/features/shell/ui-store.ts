import { create } from "zustand";

import { isSessionRoute, navigate, routeTab, type Route } from "~/lib/router";
import { readLocal, writeLocal } from "~/lib/storage";

/** A project switcher on the page: the one on the name in the page head, or the project pill on the project home. */
export type SwitcherAnchor = "head" | "pill";

/** App-level UI state that is not data: drawers, dialogs, panel preferences. */
type UiState = {
  drawerOpen: boolean;
  paletteOpen: boolean;
  newProjectOpen: boolean;
  feedbackOpen: boolean;
  /** The ⌘⇧/ sheet with the shortcuts table. */
  shortcutsOpen: boolean;
  /**
   * The project switcher that is open. The project home mounts two (the page head and the pill), so it names one:
   * a click opens only its own menu, and ⌘⇧P opens the one in the head. Only set where a switcher is mounted
   * (`switcherAnchored`); `openSwitcher` opens the palette elsewhere, and a route change clears it.
   */
  switcherOpen: SwitcherAnchor | null;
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
  setSwitcher(open: SwitcherAnchor | null): void;
  /** ⌘⇧P and the palette's "Switch project": the switcher in the page head where the page has one, else the palette (its project rows). */
  openSwitcher(route: Route): void;
  toggleSidebar(): void;
  rememberProject(projectId: string): void;
};

/**
 * Whether the page on `route` mounts the project switcher in its page head (every project tab; the project
 * home also has the project pill). A session and "Nieuw gesprek" have none.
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
    switcherOpen: null,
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
      if (switcherAnchored(route)) set({ switcherOpen: "head", paletteOpen: false });
      else set({ switcherOpen: null, paletteOpen: true });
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
