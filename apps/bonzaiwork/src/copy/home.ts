/**
 * Copy for the new UI (home area). Same rules as src/copy.ts: English, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.home`.
 */
export const homeCopy = {
  /** `#/` (spec §10.3). */
  forYou: {
    title: "For you",
    /** Next to the title: how many things wait (screen readers hear the sentence). */
    waitingCount: (count: number) => (count === 1 ? "1 item waiting for you" : `${count} items waiting for you`),
    placeholder: "What would you like to work on?",
    projectPill: (name: string) => `Project: ${name}. Choose another project`,
    chooseProject: "Choose a project",
    searchProject: "Search for a project",
    noProjectMatch: "No project with this name",
    current: "Selected",
    noProjects: "A session belongs to a project. Create a project first.",
    newProject: "New project",
    /** The attention cards: the page is "For you", so the section says what the cards are. */
    waiting: "Waiting for you",
    busy: "Running",
    whileAway: "While you were away",
    /** The day block: meetings, the to-dos for today, the next routine. */
    day: "Today",
    tasksLate: (count: number) => `${count} late`,
    tasksToday: (count: number) => `${count} due today`,
    openTasks: "Go to Tasks",
    /** The line's name for assistive tech, in one sentence (B1.6). */
    tasksLineLabel: (group: string, late: number, today: number) =>
      `${group}: ${[late ? `${late} late` : null, today ? `${today} due today` : null].filter((part) => part !== null).join(", ")}. Go to Tasks`,
    attentionFailed: "Could not load what is waiting for you right now.",
    /** `/today` failed: the agent's sections are missing, not off. */
    agentFailed: "Could not load your agent: Start here, your tasks and your day are missing.",
    /** The recent sessions failed: "Running" and "While you were away" are missing. */
    recentFailed: "Could not load your recent sessions.",
    retry: "Retry",
  },

  /** `#/tasks` (spec §10.3). */
  tasks: {
    title: "Tasks",
    add: "Add task",
    loadFailed: "Could not load your tasks.",
    loading: "Loading tasks",
    /** On a to-do in its bucket that is also the "Start here" card. */
    startHere: "Start here",
    /** The tooltip and reason on the locked "Add task" (P4). */
    addLocked: "Not available in this version yet: update Bonzai to add tasks.",
    retry: "Retry",
    nothingDated: "No tasks dated in the next 30 days.",
    emptyTitle: "No open tasks",
    emptyBody: "Add a task, or mark something as a task in a note: your agent will find it.",
    /** The group of open to-dos without a date or more than 30 days out (A57, review-d 2): they are here too. */
    unlisted: "Without a date or more than 30 days away",
    /** On a to-do of the team in that group, which mixes both (K4). */
    teamTask: "Team task",
    reopen: (text: string) => `Reopen: ${text}`,
    reopened: "Reopened",
    /** A late to-do's day (B1.6). */
    lateDate: (day: string) => `${day} · late`,
    /** Agent off: an empty state that says where to turn it on (P4). */
    offTitle: "Your agent is off",
    offBody: "Tasks come from your notes and projects, and your agent keeps track of them. Turn it on in Settings › For you and Tasks.",
    offAction: "Set up agent",
    /** Turned off for this installation: the person cannot change it. */
    killedTitle: "Tasks are off for this installation",
    killedBody: "Your administrator turned off the personal agent. That is why no tasks appear here.",
    /** The server has no agent routes (live without them). */
    lockedTitle: "Tasks are not available in this version yet",
    lockedBody: "This server does not keep track of tasks yet. Update Bonzai; your tasks will appear here afterwards.",
    lockedReason: "Not available in this version yet",
  },
} as const;
