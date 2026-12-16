/**
 * Copy for the new UI (project area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.project`.
 */
import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "./problems";

export const projectCopy = {
  /** The sand band at the top of every project tab (sketch 01). */
  band: {
    newProject: "Nieuw project",
    /** The switcher's name for assistive tech, and its tooltip with the keys (whole sentences, review-a). */
    switcherLabel: (project: string) => `${project}: project wisselen`,
    switcherTitle: (keys: string) => `Project wisselen · ${keys}`,
  },

  /**
   * Mijn agent has two pages with one name (besluit C5): its gesprekken and bestanden (this page), and its
   * voorkeuren, werkwijzen and geschiedenis. Each points to the other.
   */
  personal: {
    toAgentPage: "Voorkeuren en werkwijzen",
    toProjectPage: "Gesprekken en bestanden",
  },

  /** The big composer on the project home (sketch 01, spec §8: exact wording). */
  composerPlaceholder: (name: string) => `Waar wil je aan werken in ${name}?`,

  /** The two pills under the composer. */
  pills: {
    label: "Project en zichtbaarheid",
    project: (name: string) => `Project: ${name}. Wissel van project`,
    visibility: (label: string) => `Zichtbaarheid: ${label}. Open Leden`,
  },

  /**
   * Who sees a project's gesprekken and bestanden (besluit C3): one of two things, each with its own name and
   * one line. The other is the team knowledge (`teamKnowledge`). "Alleen jij" / "Met je team": one name in every
   * row, pill and choice (never "delen", which is for what goes to the team: W10).
   */
  visibility: {
    private: "Alleen jij",
    team: "Met je team",
    label: "Wie ziet dit project",
    changed: "Aangepast wie dit project ziet",
    restored: "Teruggezet wie dit project ziet",
    /** Why "Met je team" is locked: one sentence in every place that offers it (P4). */
    locked: "Samen in een project werken kan nog niet in deze versie. Vraag je beheerder wanneer het komt.",
    privateBody: "Je gesprekken en bestanden ziet alleen jij.",
    teamBody: "Je gesprekken en bestanden ziet iedereen in het team van het project.",
  },

  /** The other of the two things (besluit C3): where shared notes go, and what comes in from the team. */
  teamKnowledge: {
    /** The pill in the project's head, next to who sees it. */
    pill: (on: boolean) => (on ? `${TEAM_KNOWLEDGE_TITLE} van je team` : `Geen ${TEAM_KNOWLEDGE}`),
    pillLabel: (on: boolean) => (on ? `${TEAM_KNOWLEDGE_TITLE}: ontvangt van en deelt met je team. Open ${TEAM_KNOWLEDGE_TITLE}` : `Geen ${TEAM_KNOWLEDGE}. ${TEAM_KNOWLEDGE_TITLE} toevoegen`),
    on: (project: string) => `${TEAM_KNOWLEDGE_TITLE}: ontvangt van en deelt met het team van ${project}.`,
    off: `Geen ${TEAM_KNOWLEDGE}: dit project ontvangt niets van een team en deelt niets.`,
    /** In "Nieuw project", under the choice where it starts from. */
    newLine: `Van je team: dit project ontvangt de ${TEAM_KNOWLEDGE} van je team en deelt er op jouw verzoek mee.`,
    newLineEmpty: `Leeg project: zonder ${TEAM_KNOWLEDGE}. Je kunt die later toevoegen.`,
  },

  /** The question the newest session left open, as a link under the pills. */
  continue: {
    label: "Verder met:",
    title: (session: string) => `Ga verder in ${session}`,
  },

  // "document" goes: a note is what the agent writes, a file the rest (W6).
  recentDocuments: {
    title: "Recente bestanden",
    open: (title: string) => `${title} openen naast de pagina`,
    failed: "Bestanden laden lukt nu niet.",
  },

  /** The project's sessions under the Sessies tab (spec §10.2). */
  sessions: {
    label: "Gesprekken in dit project",
    empty: "Nog geen gesprekken. Stel hierboven je eerste vraag.",
    emptyFilter: "Nog geen gesprekken in deze groep",
    search: "Zoek in gesprekken",
    noMatches: "Geen gesprekken gevonden",
    filter: "Gesprekken filteren op groep",
    loadMore: "Meer laden",
    loadFailed: "Gesprekken laden lukt nu niet.",
    retry: "Opnieuw proberen",
    archived: (count: number) => `Gearchiveerd (${count})`,
    today: "Vandaag",
    yesterday: "Gisteren",
    routine: "Gestart door een routine",
    pinnedMark: "Vastgemaakt",
    subtasks: (count: number) => (count === 1 ? "1 deeltaak" : `${count} deeltaken`),
  },

  /** Bestanden (spec §10.2): rows that open in the document panel. */
  files: {
    count: (count: number) => (count === 1 ? "1 bestand" : `${count} bestanden`),
    changedIn: (chat: string) => `in ${chat}`,
    /** The heading of the files that come from the project's team knowledge. */
    fromTeam: "Van je team",
    /** The heading of the project's own files (A15). */
    own: "Eigen bestanden",
    /** Where a file of the team comes from, instead of its folder (A15): one sentence everywhere, also in a chat. */
    fromTeamReadOnly: "Van je team · alleen lezen",
    /** After a name that is in both groups, so the two can be told apart (A15). */
    ownOrigin: "eigen bestand",
    teamOrigin: "van je team",
    more: (count: number) => (count === 1 ? "Nog 1 bestand tonen" : `Nog ${count} bestanden tonen`),
    loadFailed: "Bestanden laden lukt nu niet.",
    retry: "Opnieuw proberen",
  },

  /** Updates (spec §10.2): what happened in the project, newest first, grouped per day. */
  updates: {
    title: "Updates",
    label: "Wat er gebeurde in dit project",
    today: "Vandaag",
    yesterday: "Gisteren",
    empty: "Nog niets gebeurd in dit project. Wat jij en de agent hier doen, verschijnt hier.",
    loadFailed: "Niet alles kon geladen worden. Wat er wel is, staat hieronder.",
    more: "Meer tonen",
    sessionStarted: "Gesprek gestart",
    sessionRunning: "Gesprek bezig",
    sessionWaiting: "Gesprek wacht op jou",
    sessionFailed: "Gesprek mislukt",
    sessionUpdated: "Gesprek bijgewerkt",
    session: "Gesprek",
    settingChanged: "Instelling gewijzigd",
    by: (actor: string) => `door ${actor}`,
    routineRun: (name: string) => `Routine ${name}`,
    runOutcome: {
      queued: "staat klaar",
      running: "loopt",
      succeeded: "uitgevoerd",
      failed: "mislukt",
      cancelled: "gestopt",
      skipped: "overgeslagen",
    },
    routines: {
      title: "Routines",
      all: "Alle routines",
      next: (when: string) => `Volgende keer ${when}`,
      none: "Geen geplande routine",
      noneBody: "Laat de agent iets op vaste momenten doen, zoals een weekoverzicht.",
      plan: "Routine plannen",
      runNow: "Nu uitvoeren",
      started: "Gestart",
      openChat: "Gesprek openen",
      back: "Updates",
    },
    brain: TEAM_KNOWLEDGE_TITLE,
  },

  /** Leden (spec §10.2). */
  members: {
    title: "Leden",
    visibilityTitle: "Wie ziet dit project",
    listTitle: "Leden",
    you: "Jij",
    youMarker: "jij",
    roles: { owner: "Eigenaar", member: "Lid" },
    add: "Teamleden uitnodigen",
    addLocked: "Teamleden uitnodigen kan nog niet in deze versie van de app.",
    lockedMark: "Vergrendeld",
    loadFailed: "Leden laden lukt nu niet.",
    retry: "Opnieuw proberen",
    /** The team knowledge on Leden: the same button as in its own group, without a description (A5, P2). */
    brainTitle: TEAM_KNOWLEDGE_TITLE,
    brainAdd: `${TEAM_KNOWLEDGE_TITLE} toevoegen`,
    brainOpen: `${TEAM_KNOWLEDGE_TITLE} openen`,
  },

  /** Links (spec §10.2). */
  links: {
    title: "Links",
    add: "Link toevoegen",
    dialogDescription: "Bewaar een webpagina die bij dit project hoort, zoals een ontwerp, een map of een planning.",
    titleLabel: "Titel",
    titlePlaceholder: "Bijv. Planning in de gedeelde map",
    urlLabel: "Webadres",
    urlPlaceholder: "https://",
    invalid: "Dit is geen geldige link. Gebruik een webadres dat begint met https://.",
    added: "Link toegevoegd",
    removed: "Link verwijderd",
    restored: "Link teruggezet",
    remove: "Verwijderen",
    open: "Openen",
    readOnly: "Dit apparaat is alleen-lezen: links toevoegen of verwijderen kan hier niet.",
    actions: (title: string) => `${title}: acties`,
    deviceOnly: "Alleen op dit apparaat: deze links gaan niet mee naar de server.",
    locked: "Links bewaren kan nog niet in deze versie van de app.",
    empty: "Nog geen links",
    emptyBody: "Bewaar hier de plekken die bij dit project horen, zodat jij en de agent ze terugvinden.",
    loadFailed: "Links laden lukt nu niet.",
    retry: "Opnieuw proberen",
  },

  /** Opnames in a project (spec §10.2); the list and its locked state come from the global area. */
  recordings: {
    title: "Opnames",
  },

  /** Rows added to Instellingen → Project. */
  settings: {
    client: "Klant",
    clientEmpty: "Geen klant",
    clientPlaceholder: "Zoek een klant",
    clientChanged: "Klant aangepast",
    clientRestored: "Klant teruggezet",
  },
} as const;
