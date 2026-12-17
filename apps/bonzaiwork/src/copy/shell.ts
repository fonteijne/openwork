/**
 * Copy for the new UI (shell area). Same rules as src/copy.ts: English, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.shell`.
 */
export const shellCopy = {
  /** The sidebar's main button, the tab bar's "+" and ⌘N: they start a new session (decision 3, label as sketched). */
  newSession: "New session",
  forYou: "For you",
  tasks: "Tasks",
  projects: "Projects",
  // A chat is a "session", a recorded meeting a "meeting" (W5).
  recordings: "Meetings",
  pinned: "Pinned",
  recentSessions: "Recent sessions",
  allSessions: "All",
  allSessionsLabel: "All sessions",
  settings: "Settings",
  search: "Search",
  /** Landmark names: the sidebar column (or drawer) and the list of places in it. */
  sidebarLabel: "Sidebar",
  navLabel: "Navigation",
  forYouBadge: (count: number) => `For you, ${count} ${count === 1 ? "item waiting" : "items waiting"} for you`,
  tasksBadge: (count: number) => `Tasks, ${count} due today or late`,
  recordingsBadge: (count: number) => `Meetings, ${count} to review`,
  sessionsFailed: "Could not load sessions",
  /** Some projects' sessions did not load: the list is incomplete; `#/sessions` says which and retries. */
  sessionsPartial: "Not all sessions loaded",
  sessionsPartialLabel: "Not all sessions loaded. View all sessions",
  noRecentSessions: "Your sessions appear here",
  /** Read after a pinned session's title (sr-only), so its status word stays in the row's name. */
  pinnedSuffix: ", pinned",
  /** The session status glyph's word (design system SessionStatus): its accessible name and tooltip. Idle has none. */
  status: { running: "Running", waiting: "Waiting for you", ready: "Done", error: "Failed" },
  /** The sidebar header: the product name links home; below 920px the window bar's menu button opens the sidebar. */
  home: "Bonzai, go to For you",
  openSidebar: "Open sidebar",

  /** The top tab bar: the open sessions (decision 5). */
  tabs: {
    label: "Open sessions",
    /** Each × names its session, so a list of them is not ten times "Close tab" (WCAG 2.4.6). */
    close: (title: string) => `Close ${title}`,
    closeHint: "Close only the tab: the session stays saved",
    newTab: "New session",
    sidebarShow: "Show sidebar",
    sidebarHide: "Hide sidebar",
    menu: "Open menu",
    back: "Back",
    forward: "Forward",
    /** The menu at the end of the bar when not every tab fits. */
    overflow: (count: number) => `All open tabs (${count})`,
  },

  gateway: {
    name: "Bonzai Gateway",
    /** Only the key is known: there is no health check yet (missing route), so say no more than that (P4). */
    connected: "Access code connected",
    checking: "Loading access code status",
    noKey: "No access code connected. Connect one in Settings › Access.",
    perProject: "One access code per project. This project does not have one yet.",
  },

  /** The user menu at the foot of the sidebar (testid `help-menu`). */
  user: {
    menu: (name: string) => `Menu for ${name}`,
    /** Without a known name ("You"), "Menu for You" would be wrong. */
    menuOwn: "Your menu",
    /** The agent stopped: the trigger shows a warning icon, its name says what is wrong (V2). */
    menuFailed: (name: string) => `Menu for ${name}, agent stopped`,
    menuOwnFailed: "Your menu, agent stopped",
    fallbackName: "You",
    agent: "My agent",
    routines: "Routines",
    routinesCount: (count: number) => `Routines (${count} ${count === 1 ? "needs" : "need"} attention)`,
    shortcuts: "Keyboard shortcuts",
    feedback: "Send feedback",
    about: "About Bonzai",
  },

  /** `#/new[/:projectId]` (spec §10.5). */
  newSessionPage: {
    title: "New session",
    placeholderIn: (name: string) => `What would you like to work on in ${name}?`,
    projectPill: (name: string) => `Project: ${name}. Choose another project`,
    chooseProject: "Choose a project",
    quickPick: "Start in",
    recent: "Recent sessions",
    recentEmpty: "No sessions yet. Your first question above starts one.",
    noProjects: "No projects yet",
    noProjectsBody: "A session belongs to a project. Create a project first.",
    newProject: "New project",
    /** `#/new/<id>` for a project that is gone or archived: say where the session starts instead. */
    missingProject: (name: string) => `That project no longer exists or is archived. You will start in ${name}.`,
  },

  /** `#/sessions`: every session across projects (spec §10.5). */
  sessionsPage: {
    title: "Sessions",
    search: "Search for a session",
    showArchived: "Show archived",
    groups: { today: "Today", yesterday: "Yesterday", week: "This week", earlier: "Earlier" },
    pinned: "Pinned",
    archived: "Archived",
    empty: "No sessions yet",
    emptyBody: "Ask a question in a project, and the session will appear here.",
    noMatch: (query: string) => `No session found for "${query}"`,
    noMatchBody: "Try another word, or search archived sessions too.",
    failed: "Could not load sessions",
    failedBody: "Check that Bonzai is connected and try again.",
    partial: (count: number) => `The sessions from ${count} ${count === 1 ? "project could" : "projects could"} not be loaded.`,
    retry: "Retry",
    unknownProject: "Unknown project",
    more: (count: number) => `Show ${count} more`,
    older: "Here are the newest sessions from each project. Find older sessions in the project itself.",
  },

  palette: {
    goTasks: "Go to Tasks",
    goRecordings: "Go to Meetings",
    goSessions: "All sessions",
    newSession: "New session",
    closeTab: "Close tab",
    /** Moving the open tab without dragging (WCAG 2.5.7); a focused tab also takes Alt+Shift+←/→. */
    moveTabLeft: "Move tab left",
    moveTabRight: "Move tab right",
  },

  shortcuts: {
    closeTab: "Close tab",
    nextTab: "Next tab",
    prevTab: "Previous tab",
  },
} as const;
