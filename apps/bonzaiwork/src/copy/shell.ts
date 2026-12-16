/**
 * Copy for the new UI (shell area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.shell`.
 */
export const shellCopy = {
  /** The sidebar's main button, the tab bar's "+" and ⌘N: they start a new session (decision 3, label as sketched). */
  newSession: "Nieuw gesprek",
  forYou: "Voor jou",
  tasks: "Taken",
  projects: "Projecten",
  // A chat is a "gesprek", a recorded meeting an "opname" (W5).
  recordings: "Opnames",
  pinned: "Vastgemaakt",
  recentSessions: "Recente gesprekken",
  allSessions: "Alles",
  allSessionsLabel: "Alle sessies",
  settings: "Instellingen",
  search: "Zoeken",
  /** Landmark names: the sidebar column (or drawer) and the list of places in it. */
  sidebarLabel: "Zijbalk",
  navLabel: "Navigatie",
  forYouBadge: (count: number) => `Voor jou, ${count} ${count === 1 ? "wacht" : "wachten"} op jou`,
  tasksBadge: (count: number) => `Taken, ${count} voor vandaag of te laat`,
  recordingsBadge: (count: number) => `Opnames, ${count} te controleren`,
  sessionsFailed: "Sessies laden lukt nu niet",
  /** Some projects' sessions did not load: the list is incomplete; `#/sessies` says which and retries. */
  sessionsPartial: "Niet alle sessies geladen",
  sessionsPartialLabel: "Niet alle sessies geladen. Bekijk alle sessies",
  noRecentSessions: "Je gesprekken verschijnen hier",
  /** Read after a pinned session's title (sr-only), so its status word stays in the row's name. */
  pinnedSuffix: ", vastgemaakt",

  /** The top tab bar: the open sessions (decision 5). */
  tabs: {
    label: "Open sessies",
    /** Each × names its session, so a list of them is not ten times "Tab sluiten" (WCAG 2.4.6). */
    close: (title: string) => `${title} sluiten`,
    closeHint: "Sluit alleen de tab: de sessie blijft bewaard",
    newTab: "Nieuw gesprek",
    sidebarShow: "Zijbalk tonen",
    sidebarHide: "Zijbalk verbergen",
    menu: "Menu openen",
    back: "Terug",
    forward: "Vooruit",
    /** The menu at the end of the bar when not every tab fits. */
    overflow: (count: number) => `Alle open tabs (${count})`,
  },

  gateway: {
    name: "Bonzai Gateway",
    /** Only the key is known: there is no health check yet (missing route), so say no more than that (P4). */
    connected: "Key gekoppeld voor de Bonzai Gateway",
    checking: "Key-status wordt geladen",
    noKey: "Geen key gekoppeld. Koppel er een in Instellingen › Toegang.",
    perProject: "Keys per project. Dit project heeft nog geen key.",
  },

  /** The user menu at the foot of the sidebar (testid `help-menu`). */
  user: {
    menu: (name: string) => `Menu van ${name}`,
    /** Without a known name ("Jij"), "Menu van Jij" would be wrong. */
    menuOwn: "Jouw menu",
    /** The engine stopped: the trigger shows a warning icon, its name says what is wrong (V2). */
    menuFailed: (name: string) => `Menu van ${name}, engine gestopt`,
    menuOwnFailed: "Jouw menu, engine gestopt",
    fallbackName: "Jij",
    agent: "Jouw agent",
    routines: "Routines",
    routinesCount: (count: number) => `Routines (${count} ${count === 1 ? "heeft" : "hebben"} aandacht nodig)`,
    shortcuts: "Sneltoetsen",
    feedback: "Feedback sturen",
    about: "Over BonzaiWork",
  },

  /** `#/nieuw[/:projectId]` (spec §10.5). */
  newSessionPage: {
    title: "Nieuw gesprek",
    placeholderIn: (name: string) => `Waar wil je aan werken in ${name}?`,
    projectPill: (name: string) => `Project: ${name}. Kies een ander project`,
    chooseProject: "Kies een project",
    quickPick: "Begin in",
    recent: "Recente sessies",
    recentEmpty: "Nog geen sessies. Je eerste vraag hierboven start er een.",
    noProjects: "Nog geen projecten",
    noProjectsBody: "Een sessie hoort bij een project. Maak eerst een project aan.",
    newProject: "Nieuw project",
    /** `#/nieuw/<id>` for a project that is gone or archived: say where the session starts instead. */
    missingProject: (name: string) => `Dat project is er niet meer of is gearchiveerd. Je begint in ${name}.`,
  },

  /** `#/sessies`: every session across projects (spec §10.5). */
  sessionsPage: {
    title: "Sessies",
    search: "Zoek een sessie",
    showArchived: "Gearchiveerd tonen",
    groups: { today: "Vandaag", yesterday: "Gisteren", week: "Deze week", earlier: "Eerder" },
    pinned: "Vastgemaakt",
    archived: "Gearchiveerd",
    empty: "Nog geen sessies",
    emptyBody: "Stel een vraag in een project, dan verschijnt de sessie hier.",
    noMatch: (query: string) => `Geen sessie gevonden voor "${query}"`,
    noMatchBody: "Probeer een ander woord, of zoek ook in gearchiveerde sessies.",
    failed: "De sessies konden niet worden geladen",
    failedBody: "Controleer of BonzaiWork verbonden is en probeer het opnieuw.",
    partial: (count: number) => `De sessies van ${count} ${count === 1 ? "project" : "projecten"} konden niet worden geladen.`,
    retry: "Opnieuw proberen",
    unknownProject: "Onbekend project",
    more: (count: number) => `Toon ${count} meer`,
    older: "Hier staan de nieuwste sessies van elk project. Oudere sessies vind je in het project zelf.",
  },

  palette: {
    goTasks: "Naar Taken",
    goRecordings: "Naar Gesprekken",
    goSessions: "Alle sessies",
    newSession: "Nieuw gesprek",
    closeTab: "Tab sluiten",
    /** Moving the open tab without dragging (WCAG 2.5.7); a focused tab also takes Alt+Shift+←/→. */
    moveTabLeft: "Tab naar links",
    moveTabRight: "Tab naar rechts",
  },

  shortcuts: {
    closeTab: "Tab sluiten",
    nextTab: "Volgende tab",
    prevTab: "Vorige tab",
  },
} as const;
