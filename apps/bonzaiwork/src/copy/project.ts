/**
 * Copy for the new UI (project area). Same rules as src/copy.ts: English, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.project`.
 */
import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "./problems";

export const projectCopy = {
  /** The sand band at the top of every project tab (sketch 01). */
  band: {
    newProject: "New project",
    /** The switcher's name for assistive tech, and its tooltip with the keys (whole sentences, review-a). */
    switcherLabel: (project: string) => `${project}: switch project`,
    switcherTitle: (keys: string) => `Switch project · ${keys}`,
  },

  /**
   * My agent has two pages with one name (besluit C5): its sessions and files (this page), and its
   * preferences, skills and history. Each points to the other.
   */
  personal: {
    toAgentPage: "Preferences and skills",
    toProjectPage: "Sessions and files",
  },

  /** The big composer on the project home (sketch 01, spec §8: exact wording). */
  composerPlaceholder: (name: string) => `What would you like to work on in ${name}?`,

  /** The two pills under the composer. */
  pills: {
    label: "Project and visibility",
    project: (name: string) => `Project: ${name}. Switch project`,
    visibility: (label: string) => `Visibility: ${label}. Open Members`,
  },

  /**
   * Who sees a project's sessions and files (besluit C3): one of two things, each with its own name and
   * one line. The other is the team knowledge (`teamKnowledge`). "Only you" / "With your team": one name in every
   * row, pill and choice (never "share", which is for what goes to the team: W10).
   */
  visibility: {
    private: "Only you",
    team: "With your team",
    label: "Who can see this project",
    changed: "Changed who can see this project",
    restored: "Restored who can see this project",
    /** Why "With your team" is locked: one sentence in every place that offers it (P4). */
    locked: "Working together in a project is not available in this version yet. Ask your administrator when it will be available.",
    privateBody: "Only you can see your sessions and files.",
    teamBody: "Everyone on the project's team can see your sessions and files.",
  },

  /** The other of the two things (besluit C3): where shared notes go, and what comes in from the team. */
  teamKnowledge: {
    /** The pill in the project's head, next to who sees it. */
    pill: (on: boolean) => (on ? TEAM_KNOWLEDGE_TITLE : `No ${TEAM_KNOWLEDGE}`),
    pillLabel: (on: boolean) => (on ? `${TEAM_KNOWLEDGE_TITLE}: receives from and shares with your team. Open ${TEAM_KNOWLEDGE}` : `No ${TEAM_KNOWLEDGE}. Add ${TEAM_KNOWLEDGE}`),
    on: (project: string) => `Receives from and shares with the team of ${project}.`,
    off: "This project receives nothing from a team and shares nothing.",
    /** In "New project", under the choice where it starts from. */
    newLine: "Get what your team knows; you choose what to share.",
    newLineEmpty: `Without ${TEAM_KNOWLEDGE}; you can add it later.`,
  },

  /** The question the newest session left open, as a link under the pills. */
  continue: {
    label: "Continue with:",
    title: (session: string) => `Continue in ${session}`,
  },

  // "document" goes: a note is what the agent writes, a file the rest (W6).
  recentDocuments: {
    title: "Recent files",
    open: (title: string) => `${title} open beside the page`,
    failed: "Could not load files.",
  },

  /** The project's sessions under the Sessions tab (spec §10.2). */
  sessions: {
    label: "Sessions in this project",
    empty: "No sessions yet. Ask your first question above.",
    emptyFilter: "No sessions in this group yet",
    search: "Search sessions",
    noMatches: "No sessions found",
    filter: "Filter sessions by group",
    loadMore: "Load more",
    loadFailed: "Could not load sessions.",
    retry: "Retry",
    archived: (count: number) => `Archived (${count})`,
    today: "Today",
    yesterday: "Yesterday",
    routine: "Started by a routine",
    pinnedMark: "Pinned",
    subtasks: (count: number) => (count === 1 ? "1 subtask" : `${count} subtasks`),
  },

  /** Files (spec §10.2): rows that open in the document panel. */
  files: {
    count: (count: number) => (count === 1 ? "1 file" : `${count} files`),
    changedIn: (chat: string) => `in ${chat}`,
    /** The heading of the files that come from the project's team knowledge. */
    fromTeam: "From your team",
    /** The heading of the project's own files (A15). */
    own: "Your files",
    /** Where a file of the team comes from, instead of its folder (A15): one sentence everywhere, also in a chat. */
    fromTeamReadOnly: "From your team · read-only",
    /** After a name that is in both groups, so the two can be told apart (A15). */
    ownOrigin: "your file",
    teamOrigin: "from your team",
    more: (count: number) => (count === 1 ? "Show 1 more file" : `Show ${count} more files`),
    loadFailed: "Could not load files.",
    retry: "Retry",
  },

  /** Updates (spec §10.2): what happened in the project, newest first, grouped per day. */
  updates: {
    title: "Updates",
    label: "What happened in this project",
    today: "Today",
    yesterday: "Yesterday",
    empty: "Nothing has happened in this project yet. What you and your agent do here appears here.",
    loadFailed: "Not everything could be loaded. What is available is below.",
    more: "Show more",
    sessionStarted: "Session started",
    sessionRunning: "Session running",
    sessionWaiting: "Session waiting for you",
    sessionFailed: "Session failed",
    sessionUpdated: "Session updated",
    session: "Session",
    settingChanged: "Setting changed",
    by: (actor: string) => `by ${actor}`,
    routineRun: (name: string) => `Routine ${name}`,
    runOutcome: {
      queued: "Queued",
      running: "Running",
      succeeded: "Done",
      failed: "Failed",
      cancelled: "Stopped",
      skipped: "Skipped",
    },
    routines: {
      title: "Routines",
      all: "All routines",
      next: (when: string) => `Next time ${when}`,
      none: "No routine scheduled",
      noneBody: "Have your agent do something at set times, such as a weekly overview.",
      plan: "Schedule routine",
      runNow: "Run now",
      started: "Started",
      openChat: "Open session",
      back: "Updates",
    },
    brain: TEAM_KNOWLEDGE_TITLE,
  },

  /** Members (spec §10.2). */
  members: {
    title: "Members",
    visibilityTitle: "Who can see this project",
    listTitle: "Members",
    you: "You",
    youMarker: "you",
    roles: { owner: "Owner", member: "Member" },
    add: "Invite team members",
    addLocked: "Not available in this version yet. Ask your administrator when it will be available.",
    lockedMark: "Locked",
    loadFailed: "Could not load members.",
    retry: "Retry",
    /** The team knowledge on Members: the same button as in its own group, without a description (A5, P2). */
    brainTitle: TEAM_KNOWLEDGE_TITLE,
    brainAdd: `Add ${TEAM_KNOWLEDGE}`,
    brainOpen: `Open ${TEAM_KNOWLEDGE}`,
  },

  /** Links (spec §10.2). */
  links: {
    title: "Links",
    add: "Add link",
    dialogDescription: "Save a web page that belongs to this project, such as a design, folder or plan.",
    titleLabel: "Title",
    titlePlaceholder: "e.g. Plan in the shared folder",
    urlLabel: "Web address",
    urlPlaceholder: "https://",
    invalid: "This is not a valid link. Use a web address that starts with https://.",
    added: "Link added",
    removed: "Link removed",
    restored: "Link restored",
    remove: "Delete",
    open: "Open",
    readOnly: "This computer is read-only: links cannot be added or deleted here.",
    actions: (title: string) => `${title}: actions`,
    deviceOnly: "Only on this computer: these links are not sent to the server.",
    locked: "Saving links is not available in this version of the app yet.",
    empty: "No links yet",
    emptyBody: "Save the places that belong to this project here, so you and your agent can find them again.",
    loadFailed: "Could not load links.",
    retry: "Retry",
  },

  /** Meetings in a project (spec §10.2); the list and its locked state come from the global area. */
  recordings: {
    title: "Meetings",
  },

  /** Rows added to Settings → Project. */
  settings: {
    client: "Client",
    clientEmpty: "No client",
    clientPlaceholder: "Search for a client",
    clientChanged: "Client changed",
    clientRestored: "Client restored",
  },
} as const;
