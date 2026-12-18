/**
 * All user-facing copy (Dutch), in one place so a later i18n pass has one
 * source. DESIGN.md: verb-first labels (C1), an action keeps its name (C2),
 * people manage "projecten" and "connecties", not workspaces or MCP (C3),
 * errors say what happened and what to do next (C6), sentence case (C7).
 */
import { PROJECT_FOLDER_NAME_MAX } from "@bonzaiwork/policy";

import type { ChatErrorKind, HistoryKind, ProjectIcon, ShareProposal } from "./backend/types";
import { globalCopy } from "./copy/global";
import { homeCopy } from "./copy/home";
import { projectCopy } from "./copy/project";
import { sessionCopy } from "./copy/session";
import { shellCopy } from "./copy/shell";
import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE, problemCopy } from "./copy/problems";
import { teamCopy } from "./copy/team";
import { serverErrorCopy } from "./copy/server";
import { startersCopy } from "./copy/starters";
import { toolsCopy } from "./copy/tools";

/** A command with all its names: "/delen of /share" (A26). One function for every place that shows it. */
const commandNames = (names: readonly string[]) => names.map((name) => `/${name}`).join(" or ");

/** The fix for a model the Bonzai Key no longer offers, by one name wherever it is offered (C2). */
const CHOOSE_ANOTHER_MODEL = "Choose another model";

/** The model a new session or routine of a project starts with, by one name in every place that shows it (C2). */
const DEFAULT_MODEL = "Default model";

/** A list that shows part of its items: the button that shows the rest (a label starts with its verb). */
const showMore = (count: number) => `Show ${count} more`;

/** What a share problem names: the note as it reads in a sentence (null: none), and who changed it before. */
export type ShareProblemData = { note: string | null; by: string | null };

/** "De planner", "De planner en Een collega", "De planner, Een collega en Jij". */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;
}

const PROJECT_REMOVE_BODY = "The folder and all files stay on your computer. You will no longer see this project’s sessions and routines here.";

export const copy = {
  appName: "Bonzai",

  /** Moments and durations in words (lib/format.ts, routines/grouping.ts; laatste ronde, review-2 rij 7, 8). */
  time: {
    justNow: "just now",
    /** "vandaag 09:00": a moment near now, with its time. */
    today: (time: string) => `today ${time}`,
    tomorrow: (time: string) => `tomorrow ${time}`,
    yesterday: (time: string) => `yesterday ${time}`,
    /** "vandaag om 09:00": when a routine ran or runs. */
    todayAt: (time: string) => `today at ${time}`,
    tomorrowAt: (time: string) => `tomorrow at ${time}`,
    yesterdayAt: (time: string) => `yesterday at ${time}`,
    dateAt: (date: string, time: string) => `${date} at ${time}`,
    /** A duration: "8s", "1m 19s", "2h 5m". */
    seconds: (seconds: number) => `${seconds}s`,
    minutes: (minutes: number, seconds: number) => (seconds ? `${minutes}m ${seconds}s` : `${minutes}m`),
    hours: (hours: number, minutes: number) => (minutes ? `${hours}h ${minutes}m` : `${hours}h`),
  },

  boot: {
    connecting: "Connecting to Bonzai",
    unavailable: "The local server is not responding",
    retry: "Retry",
    demoBadge: "Demo",
    demoHint: "Sample data in this browser. Nothing is sent to a server.",
    engineStarting: "The AI service is starting. The first time takes a moment.",
  },

  nav: {
    projects: "Projects",
    search: "Search",
    searchHint: "Search projects, sessions and actions",
    back: "Back",
  },

  // Voor jou (brief §5): the first screen. No sentences that explain the interface (P1).
  home: {
    more: showMore,
    stop: "Stop",
    /** The name of "Stoppen" for assistive tech: which chat it stops (review-d 1). */
    stopLabel: (title: string) => `Stop: ${title}`,
    since: (time: string) => `since ${time}`,
    allSeen: "All caught up",
    nextRoutine: (when: string) => `Next routine ${when}`,
    nothingWaiting: "Nothing is waiting for you",
    nothingWaitingNext: (when: string) => `Nothing is waiting for you · next routine ${when}`,
    /** The agent wants to read another brain (brains plan §5.2); the engine names no file. */
    brainRead: "Read another project",
    openRoutine: "Open routine",
    /** The way to the brain that stopped: the team knowledge of a project, or My agent (W1, W3). */
    openBrain: `Open ${TEAM_KNOWLEDGE}`,
    openPersonal: "Open My agent",
    yourBrain: "My agent",
    /** Under a routine run: a chat exists to open. */
    routineChat: "routine",
    /** A brain changed by a colleague: "Een collega: Kortingsbeleid bijgewerkt". */
    brainChange: (author: string, title: string) => `${author}: ${title}`,
    /** Toast after "Opnieuw" on a failed chat (C2). */
    retried: "Started again",
    /** Toast after "Nu uitvoeren" on a routine (C2). */
    routineStarted: "Started",
    conflictFiles: (count: number) => (count === 1 ? "1 note" : `${count} notes`),
    /** Spoken once when a chat leaves Bezig (a hidden live region). */
    busyEnded: (title: string, status: "idle" | "waiting" | "failed") => (status === "waiting" ? `${title} waiting for you` : status === "failed" ? `${title} failed` : `${title} is done`),
    busyNow: "Running",
    stopped: "Stopped",
  },

  // The personal agent on Voor jou and Taken (docs/bonzaiwork/persoonlijke-agent-plan.md).
  today: {
    startHere: "Start here",
    start: "Start",
    started: "Started",
    /** Ticking a to-do: one word everywhere (A56, W9). */
    done: "Check off",
    doneToast: "Checked off",
    /**
     * The state line of "Start hier" in one sentence (B1.6): where it stands, whether it is a to-do of the team
     * (ticking it goes to the team, A56), why this one, and when it is due.
     */
    startState: (where: string, team: boolean, why: string, due: string | null) =>
      [team ? `${where}, task from the team` : where, why, due].filter((part) => part !== null).join(" · "),
    notNow: "Not now",
    nothingOpen: "No open tasks for you",
    firstStep: (step: string) => `First step: ${step}`,
    /** Why this to-do, when the agent wrote no sentence of its own. */
    reasons: {
      chosen: "Chosen by you yesterday",
      overdue: "Overdue",
      today: "Due today",
      waiting_due: "You are waiting for this and the date has passed",
      plan: "From your day plan",
      soon: "This week",
      oldest: "Open the longest",
    },
    due: (date: string) => `by ${date}`,
    waitingUntil: (date: string) => `wait until ${date}`,
    parked: (count: number) => (count === 1 ? "1 parked" : `${count} parked`),
    noKey: "This project has no Bonzai Key or model yet; connect one to start.",
    focus: (title: string) => `You were working on ${title}`,
    focusStop: "Stop",
    focusStopped: "Stopped",
    park: "Park",
    parkedToast: "Parked",
    parkTitle: "Park a thought",
    parkPlaceholder: "What is on your mind?",
    parkRequired: "Write what you want to park first.",
    parkOff: "Turn on your agent first (Settings › For you and Tasks) to park thoughts.",
    /** The ticked to-dos of today (W9), on Vandaag and on Taken; the count follows in the same line. */
    doneToday: (count: number) => `Checked off today · ${count}`,
    focusMinutes: (minutes: number) => (minutes < 1 ? "just started" : minutes === 1 ? "1 minute" : `${minutes} minutes`),
    focusBreak: "time for a break",
    /** Past a block of work (B1.6). */
    focusOver: (minutes: number) => `${minutes === 1 ? "1 minute" : `${minutes} minutes`} · time for a break`,
    sentToday: (count: number) => `Sent today · ${count}`,
    sentTo: (source: string, name: string) => `${source} to ${name}`,
    close: {
      title: "Close the day",
      /** The card's state line in one place (B1.6). */
      state: (done: number, carries: number) =>
        `${done === 0 ? "Nothing checked off" : done === 1 ? "1 task checked off" : `${done} tasks checked off`} · ${carries === 0 ? "nothing moves forward" : carries === 1 ? "1 moves to tomorrow" : `${carries} move to tomorrow`}`,
      tomorrow: "Tomorrow you start with",
      button: "Close the day",
      closed: "Day closed",
    },
    addTodo: "Add task",
    added: "Added",
    add: {
      what: "What needs to happen?",
      brain: "Project",
      personalBrain: "My agent",
      date: "Date",
      save: "Add",
      required: "Write what needs to happen.",
    },
    plan: {
      title: (count: number) => (count === 1 ? "Day plan · 1 block" : `Day plan · ${count} blocks`),
      approve: "Approve",
      waiting: "Waiting for you",
      approved: "Approved",
      drop: "Discard",
      dropped: "Discarded",
      block: (start: string, end: string) => `${start}–${end}`,
    },
    cleanup: {
      line: (count: number, brain: string) => (count === 1 ? `1 task in ${brain} isn’t on your task list yet` : `${count} tasks in ${brain} aren’t on your task list yet`),
      start: "Clean up",
    },
    buckets: { late: "Overdue", today: "Today", week: "This week", later: "Later" },
    allDay: "all day",
    checkOff: (text: string) => `Check off: ${text}`,
    message: {
      mail: "Mail",
      from: (name: string) => `from ${name}`,
      /** The state line of a card with a reply: action, data, risk (P9). */
      sendsMail: (name: string) => `Sends this reply by email to ${name} · cannot be undone`,
      reply: "Your reply",
      review: "Review reply",
      send: "Send",
      sent: "Sent",
      later: "Later",
      laterToast: "Again tomorrow",
      /** For a card with a reply: the person answered it themselves, outside BonzaiWork, or has no answer to give. */
      handled: "Handled",
      seen: "Read",
      open: "Open in Outlook",
    },
    meeting: {
      label: "Meeting starts soon",
      prep: "Preparation",
      startsIn: (minutes: number) => (minutes <= 0 ? "has started" : minutes === 1 ? "in 1 minute" : `in ${minutes} minutes`),
      seen: "Seen",
      open: "Open in Outlook",
      with: (name: string) => `from ${name}`,
    },
    commitment: {
      mine: (person: string | null) => (person ? `You promised this to ${person}` : "You promised this"),
      theirs: (person: string | null) => (person ? `${person} promised this to you` : "This was promised to you"),
      label: "Promise found",
      add: "Add",
      added: "Added",
      ignore: "Ignore",
      source: { mail: "from mail", notes: "from your notes" },
    },
    settings: {
      group: "For you and Tasks",
      enable: "Your agent works on For you and Tasks",
      onPage: "Tasks, mail and daily rounds",
      killed: "Turned off by your administrator; only they can turn it on.",
      unavailable: "Not in this version yet · update Bonzai",
      sources: "Connections",
      calendar: "Outlook calendar",
      mail: "Outlook mail",
      states: { off: "Off", ok: "Working", not_configured: "Not set up", error: "Not working" },
      test: "Test connections",
      tested: "Tested",
      ms365Command: "Instruction or address for Microsoft 365",
      ms365Placeholder: "Command that starts the server, or the address or a server that is already running",
      commandEmpty: "Not set up",
      model: "Model for rounds",
      modelRequired: "Enter a model name.",
      handle: "You @name in tasks",
      handleFound: (names: string) => `Recognized as ${names}`,
      handleEmpty: "From team.md or your name",
      hours: "Working hours",
      hoursValue: (start: number, end: number) => `${start}:00–${end}:00`,
      rounds: "Rounds",
      next: (when: string) => `Next ${when}`,
      paused: "Paused",
      runNow: "Run now",
      ran: "Started",
      sendRule: "Your agent only reads. You send it with one click on the card.",
    },
  },

  // The shell (brief §4): sidebar, bottom tab bar, help menu, shortcuts.
  shell: {
    today: "For you",
    routines: "Routines",
    /** Mijn agent: one name for its two pages (besluit C5, W3). */
    brain: "My agent",
    settings: "Settings",
    allProjects: "All projects",
    newProject: "New project",
    status: {
      locked: "No Bonzai Key",
      idle: "Done",
      /** The sidebar's short form: the project name keeps its room in the 256px column. */
      waitingShort: "Waiting",
    },
    shortcutsTitle: "Keyboard shortcuts",
    feedback: "Send feedback",
    version: (app: string) => `Version ${app}`,
    /** The version with the server's and the engine's (B1.6): one line in the menu. */
    versionLine: (app: string, detail: string) => (detail ? `Version ${app} · ${detail}` : `Version ${app}`),
    versions: (server: string | null, engine: string | null) => [server ? `server ${server}` : null, engine ? `AI service ${engine}` : null].filter(Boolean).join(" · "),
    engine: {
      ready: "AI service ready",
      starting: "AI service starting",
      failed: "AI service stopped",
      /** The menu item to start it again (B1.6). */
      failedRetry: "AI service stopped · Retry",
    },
    switchProject: "Switch project",
    notFoundTitle: "This page does not exist",
    /** What happened, under the bar's title; the action says where to go (C6, P2: not the title twice). */
    notFoundBody: "This link is no longer valid",
    notFoundAction: "Go to For you",
    shortcuts: {
      home: "For you",
      search: "Search",
      newChat: "New session",
      newProject: "New project",
      switchProject: "Switch project",
      project: (slot: number) => `Pinned project ${slot}`,
      projects: "Pinned projects 1 through 9",
      sidebar: "Toggle sidebar",
      settings: "Settings",
      back: "Back",
      forward: "Forward",
      shortcuts: "Show keyboard shortcuts",
      seenAll: "All caught up",
      park: "Park a thought",
      cardKeys: "⏎ · esc · 1–9",
      cardOnly: "Only on the focused card",
    },
    appSettingsGroups: {
      toegang: "Access",
      weergave: "Appearance",
      agent: "For you and Tasks",
      breinen: "My agent",
      alle: "All projects",
      technisch: "Technical",
    },
  },

  // A project as a container with tabs (brief §6).
  project: {
    tabs: {
      // A chat is a "gesprek", a recorded meeting an "opname" (W5).
      sessions: "Sessions",
      recordings: "Meetings",
      files: "Files",
      updates: "Updates",
      members: "Members",
      links: "Links",
      settings: "Settings",
      // The v1 tab names, still used by rows that point at the old tabs.
      work: "Work",
      routines: "Routines",
      brain: TEAM_KNOWLEDGE_TITLE,
    },
    tabsLabel: "Project sections",
    forYou: "For you",
    upload: "Upload",
    showFolder: "Show folder",
    filesEmpty: "No files in this project yet",
    changed: (when: string) => `Changed ${when}`,
    notFound: "This project no longer exists",
    notFoundAction: "All projects",
    settingsGroups: {
      project: "Project",
      agent: "Agent",
      toegang: "Access",
      brein: TEAM_KNOWLEDGE_TITLE,
      technisch: "Technical",
    },
    work: {
      routineChat: "Routine",
    },
    files: {
      label: "Files in this project",
      folderRoot: "Project folder",
      uploading: "Uploading…",
      uploaded: (count: number) => (count === 1 ? "1 file uploaded" : `${count} files uploaded`),
    },
    reader: {
      noPreview: (size: string | null) => `No preview is available for this file${size ? ` (${size})` : ""}.`,
    },
    details: {
      usageTokens: (input: string, output: string) => `${input} in · ${output} out`,
      reveal: "Show in folder",
    },
  },

  // Cards in "Voor jou", one per kind (brief §5, T4, P9).
  attention: {
    /** The state line of a preference card on Voor jou (B1.6): what kind, why, when. */
    proposalState: (kind: string, reason: string | null, when: string) => [kind, reason, when].filter((part) => part !== null).join(" · "),
    openChat: "Open session",
    more: showMore,
    permission: {
      allow: "Allow",
      /** "Always allow" holds for the project: its name between brackets (ui-v3 V3-9). */
      always: (project: string) => `Always allow (${project})`,
      deny: "Deny",
      allowed: "Allowed",
      denied: "Denied",
      reversible: "can be undone",
      notReversible: "cannot be undone",
      /** Who sees a change to a file (P9): nothing goes to the team without Share with team. */
      onlyYou: "only you see the change",
    },
    question: {
      answer: "Confirm",
      answered: "Confirmed",
    },
    chatFailed: {
      title: (reason: string) => `Failed: ${reason}`,
      retry: "Retry",
      /** The failure in the user's words after "Mislukt: " (T2, C6); never a vendor name (C3). */
      reason: {
        key_missing: "this project has no Bonzai Key yet",
        key_rejected: "this project’s Bonzai Key was rejected",
        budget_exceeded: "the Bonzai Key’s budget is used up",
        rate_limited: "too many requests at once",
        litellm_unreachable: "the AI service is not reachable",
        model_unavailable: "the model is not available for this Bonzai Key",
        unknown: "the response failed",
      } satisfies Record<ChatErrorKind, string>,
      /** The fix next to "Opnieuw", where one exists (C6: what happened + the next action). */
      fix: {
        key_missing: "Connect Bonzai Key",
        key_rejected: "Replace Bonzai Key",
        budget_exceeded: "View Bonzai Key",
        model_unavailable: CHOOSE_ANOTHER_MODEL,
        rate_limited: null,
        litellm_unreachable: null,
        unknown: null,
      } satisfies Record<ChatErrorKind, string | null>,
    },
    routine: {
      attention: "Needs attention",
      missed: (time: string) => `The app was closed at ${time}`,
      failed: "Failed",
      runNow: "Run now",
      started: "Started",
      chooseModel: CHOOSE_ANOTHER_MODEL,
      linkKey: "Connect Bonzai Key",
    },
    brain: {
      /** Only Mijn agent with its own place online has a conflict: the other side is the user on another device (A31). */
      conflict: "The same note was changed on another device",
      error: "Updating stopped",
      repair: "Restore",
      askAgent: "Ask your agent",
      askAgentTitle: "Restore notes",
      /**
       * What the app asks the agent, in the app's own words (laatste ronde, review-1 rij 1). Something like a password:
       * which notes, by path (the agent needs it), and what to do. Any other problem in the notes: the server's sentence
       * for the agent. `own`: Mijn agent, which shares with nobody, keeps the notes in your own storage; a project sends
       * them to the team (no "brein").
       */
      askAgentPrompt: (own: boolean, problem: { secrets: readonly string[] } | { said: string }) => {
        const stopped = own ? "Bonzai no longer stores my notes in my own storage." : "Nothing from this project is sent to the team.";
        const done = own ? "stores them in my own storage" : "sends them to the team";
        const what =
          "secrets" in problem
            ? `In ${listNames(problem.secrets.map((path) => `'${path}'`))} there is something that looks like a password or key. ${stopped}\n\nRemove it.`
            : `${stopped} Bonzai reports: "${problem.said}"\n\nRestore this in the named notes.`;
        return `${what} Change only what is needed and remove nothing else. Then briefly say what you changed. Bonzai checks the notes again when you are done and ${done} if everything is correct.`;
      },
    },
    proposal: {
      title: "Add to your preferences",
      add: "Add",
      reject: "Deny",
      added: "Added",
    },
    // A change to USER.md or SOUL.md from the nightly dream.
    identity: {
      title: { "USER.md": "Update who you are", "SOUL.md": "Update how your agent works" },
      update: "Update",
      updated: "Updated",
    },
  },

  onboarding: {
    linking: "Connecting…",
    notPersistent: "Bonzai Keys stay in memory only until the app stops.",
    title: "What are you working on?",
    /** The first start makes the agent and the first project: one action, the name of making a project (A5, W15). */
    begin: "Create project",
    beginning: "Creating project…",
    /** Where the first start finds no folder to put the agent and the project in (a server reached from a browser). */
    noFolder: "Bonzai does not yet know where your agent and projects may be stored on this computer. Open Bonzai on your own computer, or ask your administrator to set a folder.",
    /** A server without the brains: every project is a folder in Mijn agent, so the first start cannot run there. */
    noBrains: "This server cannot create your agent, and without an agent there can be no project. Open Bonzai on your own computer, or ask your administrator to update the server.",
  },

  keys: {
    link: "Connect Bonzai Key",
    unlinked: "Bonzai Key disconnected",
    linkedToast: "Bonzai Key connected",
    show: "Show Bonzai Key",
    hide: "Hide Bonzai Key",
    projectMissing: "This project has no Bonzai Key yet",
    userMissing: "No Bonzai Key is connected yet",
    confirmUnlink: "Disconnect Bonzai Key?",
    confirmUnlinkBody: "Sessions and routines in this project stop until you connect a new Bonzai Key.",
  },

  projects: {
    title: "Projects",
    new: "New project",
    searchPlaceholder: "Search for a project",
    sortLabel: "Sort",
    sortActivity: "Last active",
    sortName: "Name",
    emptyTitle: "Start with your first project",
    noMatches: (query: string) => `No project found for "${query}"`,
    rename: "Rename",
    pin: "Pin",
    unpin: "Unpin",
    archive: "Archive",
    unarchive: "Restore",
    archived: "Project archived",
    restored: "Project restored",
    settings: "Project settings",
    remove: "Remove from Bonzai",
    removeTitle: (name: string) => `${name} remove from Bonzai?`,
    /** With a shared layer the confirmation says that it leaves this computer too, and nothing changes for the team. */
    removeBodyFor: (shared: boolean) => (shared ? `${PROJECT_REMOVE_BODY} Your team’s ${TEAM_KNOWLEDGE} will be removed from this computer. Nothing changes for your team.` : PROJECT_REMOVE_BODY),
    removeConfirm: "Remove from Bonzai",
    removed: "Project removed from Bonzai",
    chats: (count: number) => (count === 1 ? "1 session" : `${count} sessions`),
    noChats: "No sessions yet",
    rowActions: "Project actions",
    /** "4 sessies · 23 minuten geleden": the second line when nothing needs the person. */
    activity: (chats: string, when: string) => `${chats} · ${when}`,
    archivedCount: (count: number) => `Archived (${count})`,
    archivedAt: (when: string) => `Archived ${when}`,
    pinned: "Pinned",
    /** Routine reasons after the routine's name on the second line. */
    routineReason: {
      needs_attention: "needs attention",
      failed: "failed",
      missed: "missed",
    },
  },

  newProject: {
    name: "Name",
    namePlaceholder: "For example, Quotes 2026",
    nameRequired: "Give the project a name.",
    // A project is a folder in Mijn agent (delen-op-verzoek fase 3): these three answer what the server
    // refuses (invalid_name, name_too_long, project_exists). The failure carries them (live: SERVER_MESSAGES
    // in live/http.ts; the demo throws them); the form only picks the field (errorFor).
    nameInvalid: "This name cannot be used for a folder. Use letters or numbers.",
    nameTooLong: `This name is too long. Keep it to ${PROJECT_FOLDER_NAME_MAX} characters or fewer.`,
    nameTaken: "A project with this name already exists, perhaps among the archived projects. Choose another name.",
    // Where a new project starts from: in view, above the link (G31).
    sourceNew: "Empty project",
    sourceTeam: `With ${TEAM_KNOWLEDGE}`,
    team: {
      empty: `There is nothing at this link yet. Bonzai sets up ${TEAM_KNOWLEDGE} here.`,
    },
    /** Opens the look popover; the tile next to the name is the trigger. */
    look: "Color and icon",
    lookFor: (name: string) => `Color and icon for ${name || "the project"}`,
    color: "Color",
    icon: "Icon",
    starters: "Start with",
    key: "Bonzai Key",
    keyHint: "Your administrator gave this to you.",
    keyPlaceholder: "sk-…",
    keyRequired: "Paste the Bonzai Key your administrator gave you.",
    keyRejected: "This Bonzai Key is rejected. Ask your administrator for a new one.",
    keyUnreachable: "The AI service is not reachable. Try again later.",
    keyNotPersistent: "Bonzai Keys stay in memory only until the app stops.",
    /** The server row on the first run, behind "Technische details": the URL stays for the smoke test, out of the default view. */
    server: "Server",
    technical: "Technical details",
    instructions: "Standing instructions",
    instructionsPlaceholder: "For example, write formally. Use our house style.",
  },

  colors: {
    jade: "Jade",
    sage: "Gray",
    blue: "Blue",
    violet: "Violet",
    amber: "Amber",
    orange: "Orange",
    tomato: "Red",
    pink: "Pink",
    cyan: "Cyan",
  },

  // Project icons by name (new-project form, look picker).
    icons: {
      folder: "Folder",
      briefcase: "Briefcase",
      "file-text": "Document",
      chart: "Chart",
      megaphone: "Megaphone",
      users: "People",
      scale: "Scale",
      lightbulb: "Lightbulb",
      book: "Book",
      calendar: "Calendar",
      mail: "Email",
      code: "Code",
    } satisfies Record<ProjectIcon, string>,

  chatList: {
    searchContent: "Search titles and messages",
    searchTitles: "Search titles",
    newGroup: "New group",
    groupName: "Group name",
    renameGroup: "Rename group",
    removeGroup: "Delete group",
    removeGroupTitle: "Delete group?",
    removeGroupBody: "The sessions in this group remain, without a group.",
    moveTo: "Move to group",
    noGroup: "No group",
    routineChat: "Started by a routine",
    all: "All",
    /** Name for the ⋯ menu of the selected group: "Social: Groep beheren". */
    groupMenu: (label: string) => `${label}: Manage group`,
  },

  chat: {
    actions: "Actions for this session",
    rename: "Rename",
    renamed: "Name changed",
    pin: "Pin",
    unpin: "Unpin",
    archive: "Archive",
    archived: "Session archived",
    unarchive: "Unarchive",
    restored: "Session unarchived",
    fork: "Make a copy to continue",
    forked: "Copy made",
    remove: "Delete",
    removeTitle: "Delete session?",
    removeBody: "This session and all messages will be deleted permanently. Files in the project folder remain.",
    removeConfirm: "Delete session",
    removed: "Session deleted",
    composerPlaceholder: "Ask something or give an instruction",
    send: "Send",
    stop: "Stop",
    removeAttachment: (name: string) => `${name} delete`,
    dropHere: "Drop to add to your message",
    commandHint: "Choose with ↑↓, confirm with ⏎",
    /** In the slash menu (W19): how a werkwijze starts. */
    skillBadge: "Your agent chooses",
    /** Beside a werkwijze you start yourself in the `/`-menu: the command to type. */
    commandBadge: (name: string) => `/${name}`,
    thinking: "Thinking",
    thought: "Thought",
    technicalDetails: "Technical details",
    input: "Input",
    output: "Output",
    forkFromHere: "Continue from here in a copy",
    revertToHere: "Undo back to here",
    revertedBanner: "Part of this session was undone, including file changes.",
    restore: "Restore",
    restored2: "Restored",
    reverted: "Undone",
    jumpToLatest: "Jump to latest",
    openSubtask: "Open subtask",
    loadFailed: "This session could not be loaded.",
    /** The toast: that it did not go, and why (B1.6). */
    sendFailedWith: (reason: string) => `Your message was not sent. ${reason}`,
    /** A new chat that did not start, with why (review-a 9). */
    newChatFailedWith: (reason: string) => `The session could not be started. ${reason}`,
    /** On the failed-send toast of a first message: the same text and attachments again (C2). */
    resend: "Resend",
    retry: "Retry",
    reconnecting: "Reconnecting…",
    /** One spoken sentence per turn change (a hidden live region; WCAG 4.1.3). */
    announce: {
      running: (step: string | null) => (step ? `Running: ${step}` : "Running"),
      done: (steps: number) => (steps ? `Done · ${steps} ${steps === 1 ? "step" : "steps"}` : "Done"),
      waitingPermission: "Waiting for you: permission",
      waitingQuestion: "Waiting for you: question",
    },
    composer: {
      /** A permission or question is open: the card is the focal element, not the field (T4). */
      decisionPending: "Confirm a choice above first",
      permissionPending: "Choose above whether this is allowed first",
      /** The agent is working: ⏎ adds the message to the queue, ⌘⏎ gives it to the agent now (QueueTray). */
      queue: "Add a message to the queue…",
      skillsTitle: "Skills",
      /** `/share` in a project without team knowledge (A40): why, and the way to add it. */
      shareLocked: "This project is not sharing anything with a team yet",
      shareLockedAction: `Add ${TEAM_KNOWLEDGE}`,
      noSkills: "No skills in this project",
    },
    message: {
      /** The small toolbar on your own message, on hover. */
      actions: "Actions for your message",
      /** On a message of your own (brief §8): the editor opens with this text as the instruction. */
      routineFromHere: "Turn this into a routine",
    },
    turn: {
      label: "Reply",
      /** The fold while a turn runs: earlier steps behind one row (T1). */
      stepsDone: (count: number) => (count === 1 ? "1 step" : `${count} steps`),
      /** "Worked · 42s · 3 steps · 2 sources" (design-system/components/WorkedTrace). */
      worked: (duration: string | null, steps: number, sources = 0) =>
        ["Worked", duration, steps === 1 ? "1 step" : `${steps} steps`, sources ? (sources === 1 ? "1 source" : `${sources} sources`) : null].filter(Boolean).join(" · "),
      /** A later run of steps in the same reply: no second "Worked", only what it did. */
      workedMore: (duration: string | null, steps: number, sources = 0) =>
        [steps === 1 ? "1 more step" : `${steps} more steps`, duration, sources ? (sources === 1 ? "1 source" : `${sources} sources`) : null].filter(Boolean).join(" · "),
      sources: "Sources",
      /** A file the agent changed, as the locator on its source chip. */
      sourceChanged: "changed",
      /** A failed step the agent did again, with success: ↻ in the log. */
      retriedStep: "done again",
      /** Stopping is the person's decision, not a failure (C5). */
      stoppedByYou: "Stopped by you",
      continue: "Continue",
      continuePrompt: "Continue where you left off.",
      /** A decision made in this session, kept beside its turn: a denial can be reviewed again, an answer updated (V3-9). */
      deniedLine: (label: string) => `You denied: ${label}`,
      reviewAgain: "Review again",
      reviewAgainPrompt: (label: string) => `I denied your request for this step: ${label}. Ask me again, I want to review it.`,
      answeredLine: (answer: string) => `You chose: ${answer}`,
      update: "Update",
      updatePrefill: (question: string) => `About “${question}”: `,
      declined: "denied by you",
      stopped: "stopped",
      failed: "failed",
      copy: "Copy",
      copied: "Copied",
      rerun: "Run again with another model",
      /** The footer button that opens the list for `rerun`. */
      rerunShort: "Try another model",
      rerunStarted: "Started again in a copy",
      retried: "Started again",
      technicalDetails: "Technical details",
    },
    /** The inline cards of a reply (design-system PlanCard, DiffCard, SubagentCard). */
    cards: {
      plan: "Plan",
      planProgress: (done: number, total: number) => `${done} / ${total} done`,
      planDone: "Done:",
      planNow: "Now",
      planOpen: "To do:",
      changed: "Changed",
      view: "View",
      /** Undo on a change undoes the session from there on, and says so first (ui-v3 V3-9). */
      undo: "Undo",
      undoTitle: "Undo this change and everything after it, also later changes to files?",
      removed: "Removed:",
      added: "Added:",
      showAllLines: (more: number) => (more === 1 ? "Show 1 more line" : `Show ${more} more lines`),
      subagents: (count: number) => `Subagents (${count})`,
      subagentDone: "Done",
      subagentRunning: "Working",
      open: "Open",
    },
    /** Common step failures with the next action; the raw text stays under "Technische details". */
    stepFix: {
      locked: "Unlock the file and try again",
      missing: "Check whether the file still exists",
      access: "Give Bonzai access to this folder",
      signIn: (service: string | null) => (service ? `Sign in to ${service}` : "Sign in to the connection"),
      timeout: "Try again later",
      tooLarge: "Choose a smaller file or part of it",
    },
  },

  permission: {
    title: "Your agent requests permission",
    allow: "Allow",
    deny: "Deny",
    actions: {
      edit: "Change files",
      write: "Change files",
      bash: "Run an instruction on your computer",
      shell: "Run an instruction on your computer",
      webfetch: "Open a web page",
      websearch: "Search the web",
      external_directory: "Work outside the project folder",
      skill: "Use a skill",
      mcp: "Use a connection",
      task: "Start a subtask",
      doom_loop: "Keep repeating the same step",
      gmail_create_draft_with_attachments: "Create a draft with attachments in Gmail",
      outlook_create_draft_with_attachments: "Create a draft with attachments in Outlook",
      drive_upload_file: "Put a file in Google Drive",
      drive_pull_file: "Get a file from Google Drive",
      drive_push_file: "Send a file to Google Drive",
    } as Record<string, string>,
    fallbackAction: "Perform an action",
    more: (count: number) => `and ${count} more`,
  },

  question: {
    title: "Your agent has a question",
    /** The kicker over a question that has no topic of its own (ClarifyCard). */
    kicker: "Question",
    /** The badge of an option the agent marked as its advice. */
    recommended: "Recommended",
    otherPlaceholder: "Say it in your own words",
    /** Closing a question ends the agent's turn: nothing is chosen and nothing follows (the final wording is for fase 7). */
    skip: "Stop",
    /** The question of `/delen`: its "no" says what it does (A43, W11). */
    skipShare: "Do not share",
    /** The own answer beside the options (A51): a short, plain name. */
    other: "Something else",
  },


  settings: {
    save: "Save",
    saved: "Saved",
    delete: "Delete",
    /** The name of the button that deletes one setting, read aloud: the setting first. */
    deleteEntry: (key: string) => `${key} delete`,
    add: "Add",
    name: "Name",
    runModes: {
      default: { label: "Ask about sensitive actions", hint: "Changes outside the project folder and instructions on your computer require permission first." },
      approve: { label: "Always ask first", hint: "Every change and instruction waits for your confirmation." },
      "run-everything": { label: "Run everything yourself", hint: "Your agent asks nothing. Useful for routines, with more risk." },
    },
    runModeUnsupported: "With the current service, your agent asks for permission for each action. A fixed skill by project is not available yet.",
    foldersUnsupported: "With the current service, your agent can also read and write outside the project folder. A list or allowed folders is not available yet.",
    // The tab with the name for the team and Mijn agent (W29).
    appSections: {
      brains: "My agent",
    },
    themes: { system: "System", light: "Light", dark: "Dark" },
    languageValue: "Dutch",
    languageLocked: "More languages will follow later",
    envHint: "For example, tokens for connections. Values stay on this computer and are not shown here.",
    envEmpty: "No variables yet",
    envKey: "Name",
    /** An example name for a variable (B1.9). */
    envKeyPlaceholder: "BIJV_API_TOKEN",
    envValue: "Value",
    envSet: "Stored",
    envRemoved: "Variable deleted",
    versionApp: "App",
    versionServer: "Local server",
    versionEngine: "AI service",
    updates: "Updates",
    updatesLocked: "Automatic updates will come with the first signed release",
    demoReset: "Restart demo",
    demoResetTitle: "Restart demo?",
    demoResetBody: "All sample projects, sessions and routines return to their starting state.",
    readOnly: "This device is read-only. Ask this computer’s administrator for access.",
    /** The four groups of the project settings and the six of the app settings (brief §3). */
    groups: { project: "Project", agent: "Agent", toegang: "Access", brein: TEAM_KNOWLEDGE_TITLE, technisch: "Technical" },
    groupsLabel: "Settings for this project",
    appGroups: { toegang: "Access", weergave: "Appearance", agent: "For you and Tasks", breinen: "My agent", alle: "For all projects", technisch: "Technical" },
    appGroupsLabel: "App settings",
    keyAttention: "No Bonzai Key connected",
    // Overzicht: one row per concern, the current state right, the group as link (S2, P1).
    overview: "Overview",
    overviewOpen: (group: string) => `${group} open`,
    overviewRows: {
      key: "Bonzai Key",
      usage: "Usage",
      runMode: "What your agent may do",
      connections: "Connections",
      defaultModel: DEFAULT_MODEL,
      instructions: "Instructions",
      methods: "Skills",
      folder: "Folder",
    },
    none: "None",
    lines: (count: number) => (count === 1 ? "1 line" : `${count} lines`),
    changes: (count: number) => (count === 1 ? "1 change" : `${count} changes`),
    /** One count of werkwijzen (W19): how they start does not matter here. */
    methodsCount: (skills: number, commands: number) => (skills + commands === 0 ? "" : skills + commands === 1 ? "1 skill" : `${skills + commands} skills`),
    connectionsSummary: (connected: number, attention: number) => {
      const parts: string[] = [];
      if (connected) parts.push(connected === 1 ? "1 connected" : `${connected} connected`);
      if (attention) parts.push(attention === 1 ? "1 needs attention" : `${attention} need attention`);
      return parts.join(" · ");
    },
    // Project
    project: {
      name: "Name",
      nameChanged: "Name changed",
      nameRestored: "Name restored",
      nameEmpty: "Give the project a name.",
      look: "Appearance",
      lookChoose: "Choose color and icon",
      lookSaved: "Appearance changed",
      description: "Description",
      descriptionChanged: "Description changed",
      descriptionRestored: "Description restored",
      descriptionEmpty: "No description",
      descriptionPlaceholder: "What is this project about?",
      folder: "Folder",
      more: "More",
      export: "Export",
      exportAction: "Export",
      remove: "Remove from Bonzai",
      edit: "Edit",
      save: "Save",
      done: "Done",
    },
    // Agent
    instructions: {
      title: "Instructions",
      placeholder: "What should your agent know in every session of this project? For example: write formally, mention amounts including tax.",
      savedJustNow: "Saved just now",
      saving: "Saving…",
      unsaved: "Not saved yet",
      undo: "Undo",
      undone: "Restored",
      starters: "Quick add",
      starterChips: ["Write formally", "Mention amounts including tax", "Answer briefly and clearly", "Ask follow-up questions when something is unclear"],
    },
    models: {
      title: "Model",
      defaultModel: DEFAULT_MODEL,
      /** Settings → Access: what the Bonzai Key offers, and checking it again. */
      onKey: "Models",
      count: (total: number) => (total === 1 ? "1 model" : `${total} models`),
      empty: "This Bonzai Key does not offer any models yet",
      recheck: "Check again",
      rechecked: "Models checked again",
    },
    methods: {
      /**
       * The name of each of Bonzai's own werkwijzen (B1.11): one place for the `/`-menu, the pills under the input and
       * the settings. The command itself stays as it is to type.
       */
      names: {
        capture: "Capture",
        triage: "Triage",
        retrieve: "Retrieve",
        review: "Review",
        "record-decision": "Record decision",
        express: "Write",
        "session-close": "Close session",
        delen: "Share with team",
        onthoud: "Remember",
        "brein-mensen": "People",
        /** The agent itself, among the werkwijzen: what it keeps, not a second "Agent" (review-c 3). */
        agent: "What your agent keeps",
      } satisfies Record<string, string>,
      /**
       * What each of them does, wherever its name is shown. The `description:` in its own file is for the agent, in the
       * agent's language (V3-2); a werkwijze that is not listed here shows that description.
       */
      about: {
        capture: "Note something down to work out later",
        triage: "Work out what you noted down and put it in the right place",
        retrieve: "Answer a question from your notes and show where it is written",
        review: "Check your notes for what is out of date or belongs nowhere",
        "record-decision": "Record a decision, with why and who made it",
        express: "Write a piece from what your notes know",
        "session-close": "Close this session: what happened, the tasks and what is still open",
        delen: "Share something from this session with the project’s team: you choose what goes and see it first",
        onthoud: "Keep what in this session also counts outside this project",
        "brein-mensen": "Look someone up or update them: who they are, what you agreed with them, or something to remember about them",
        agent: "Knows what you recorded about yourself, your people, your projects and your decisions, and keeps it up to date",
      } satisfies Record<string, string>,
      title: "Skills",
      new: "New skill",
      newSkill: "Skill chosen by your agent",
      newCommand: "Skill you type with /name",
      skillChip: "Your agent chooses",
      commandChip: commandNames,
      empty: "No skills in this project yet",
      emptyGlobal: "No skills for all projects yet",
      locked: "Skills for all projects appear once there is a project",
      readOnly: "You can edit per project; here you see what applies to all projects",
      edit: "Edit",
      delete: "Delete",
      skillTitle: "New skill",
      commandTitle: "New skill to type",
      titleLabel: "Title",
      titlePlaceholder: "For example, Write a quote",
      titleRequired: "Give the skill a title.",
      savedAs: (slug: string) => `Saved as ${slug}`,
      when: "When does your agent use this?",
      whenPlaceholder: "For example: for every new quote",
      steps: "Steps",
      stepsStarter: "1. First step\n2. Second step\n",
      template: "Instruction",
      templateHint: "$ARGUMENTS is replaced by what you type after /name",
      templateRequired: "Write the skill instruction.",
      typed: (slug: string) => `You type /${slug} in the session`,
      saved: "Skill saved",
      removeTitle: (title: string) => `${title} delete?`,
      removeBody: "The skill disappears from this project. Sessions that used it remain.",
      removed: "Skill deleted",
    },
    // Toegang
    key: {
      title: "Bonzai Key",
      label: "Bonzai Key",
      placeholder: "sk-…",
      link: "Connect Bonzai Key",
      linked: (hint: string) => `Connected ${hint}`,
      missing: "No Bonzai Key",
      replace: "Replace",
      unlink: "Disconnect",
      personal: "Your Bonzai Key",
      personalOpen: "Open app settings",
      where: "Your administrator gave you the Bonzai Key",
      more: "More about the Bonzai Key",
    },
    usage: {
      title: "Usage",
      thisMonth: "This month",
      of: (spend: string, budget: string) => `${spend} from ${budget}`,
      locked: "Per-project usage will be available once the app can retrieve it from the Bonzai Key",
    },
    runMode: {
      title: "What your agent may do",
      question: "How much may your agent do?",
      short: { default: "Ask about sensitive", approve: "Always ask", "run-everything": "Run everything" },
    },
    folders: {
      title: "Folders outside this project",
      add: "Add folder",
      empty: "Project folder only",
      remove: (path: string) => `Stop allowing ${path}`,
      placeholder: "/Users/you/Documents",
      pathLabel: "Folder",
    },
    // Linked services (W20).
    connections: {
      title: "Connections",
      /** Catalog names that are more than a product name (settings/connections.tsx). */
      atlassian: "Jira and Confluence",
      add: "Add connection",
      added: "Connection added",
      empty: "No connections in this project yet",
      signIn: "Sign in again",
      signInInBrowser: (name: string) => `Finish signing in to ${name} in your browser`,
      signInFailed: "Sign-in didn’t finish. Choose Sign in again to retry.",
      signInExpired: "Sign-in expired. Choose Sign in again to retry.",
      signInUnavailable: "This connection doesn’t offer browser sign-in. Check how it’s set up.",
      retry: "Retry",
      retried: "Started again",
      edit: "Edit",
      editTitle: (name: string) => `${name} edit`,
      updated: "Connection updated",
      nameFixed: "The name stays the same. To use another name, add a new connection.",
      technical: "Technical details",
      remove: "Delete",
      removeTitle: (name: string) => `${name} delete?`,
      removeBody: "Your agent can no longer use this service in this project.",
      removed: "Connection deleted",
      catalog: "Choose a service",
      other: "Another service",
      name: "Name",
      kind: "Type",
      remote: "Online service",
      local: "Program on this computer",
      url: "Address",
      command: "Instruction",
      /** Examples of the form, in the fields of a new connection. */
      urlPlaceholder: "https://…",
      commandPlaceholder: "npx -y …",
      nameHint: "Lowercase letters and hyphens, for example my-crm",
      status: { connected: "Connected", disabled: "Off", needs_auth: "Sign-in required", failed: "Failed", pending: "Connecting…" },
      toggle: (name: string, on: boolean) => `${name}: ${on ? "on" : "off"}`,
      /** Connections managed once in My agent and on in every project unless a project turns one off (docs/bonzaiwork/specs/personal-connections). */
      personal: {
        /** Said before anything is connected (the add screen) and in the empty list: how far a new connection reaches (P9). */
        reach: "Available in all your projects, including new ones. You can turn it off in any project’s settings.",
        /** Said beside it: what does not move. */
        staysInProject: "Connections you already set up in a project stay in that project.",
        /** The edit screen: a change is not for one project. */
        editReach: "This changes the connection in all your projects.",
        empty: "No connections yet",
        removeBody: "Your agent can no longer use this service in any project.",
        /** The group in a project's settings, and its way to the place where they are managed. */
        group: "From My agent",
        groupEmpty: "No connections in My agent yet",
        manage: "Manage in My agent",
        lockedOn: "Always on in My agent",
        signInInAgent: "Sign in from My agent",
        toggle: (name: string, on: boolean) => `${name} in this project: ${on ? "on" : "off"}`,
      },
    },
    // Other projects as a source for the agent (W2).
    brains: {
      title: "Other projects",
      none: `No other projects with ${TEAM_KNOWLEDGE} on this computer`,
    },
    // Technisch
    technical: {
      title: "Technical",
      path: "Folder",
      engine: "AI service",
      server: "Local server",
      plugins: "Plugins",
      pluginsLocked: "Plugins are coming in a future version",
      activity: "Activity log",
      activityEmpty: "No configuration changes yet",
      demo: "Demo",
    },
    // App settings
    app: {
      title: "Settings",
      access: "Access",
      projectKeys: "Bonzai Keys by project",
      projectKeyOpen: (project: string) => `Bonzai Key of ${project}`,
      appearance: "Appearance",
      theme: "Theme",
      language: "Language",
      server: "Server",
      env: "Personal variables",
      envInvalid: "Use uppercase letters, numbers and _, and enter a value.",
      about: "Versions",
    },
  },

  routines: {
    title: "Routines",
    projectTitle: (project: string) => `Routines in ${project}`,
    new: "New routine",
    create: "Create routine",
    created: "Routine created",
    save: "Save changes",
    saved: "Routine saved",
    locked: "Routines will be available once the planner is in this version of the app",
    namePlaceholder: "For example, Weekly quote overview",
    project: "Project",
    prompt: "Instruction",
    model: "Model",
    modelDefault: DEFAULT_MODEL,
    /** "Default model (Auto · Executor)": a routine on it follows the project's default, whatever that is now. */
    modelDefaultNamed: (name: string) => `${DEFAULT_MODEL} (${name})`,
    schedule: "When",
    at: "Time",
    date: "Date",
    days: "Days",
    every: "Every",
    /** How often in a day (B1.8): the option in the editor, and the start of the schedule in words. */
    hoursOption: (hours: number) => (hours === 1 ? "Every hour" : `${hours} hours`),
    everyHours: (hours: number) => (hours === 1 ? "Every hour" : `Every ${hours} hours`),
    /** The words of a schedule (`describeSchedule`): "Every weekday at 09:00", "Every 2 hours between 09:00 and 17:00 on weekdays". */
    scheduleWords: {
      dayNames: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      dayShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      /** "Monday, Wednesday and Friday". */
      list: (words: readonly string[]) => (words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`),
      everyDay: "every day",
      everyWeekday: "every weekday",
      everyWeekend: "every weekend",
      every: (days: string) => `every ${days}`,
      weekend: "weekend",
      at: (when: string, time: string) => `${when} at ${time}`,
      /** The date of a one-time run comes from the formatter as "Tue 4 Nov, 10:00". */
      once: (date: string, time: string) => (time ? `Once on ${date} at ${time}` : `Once on ${date}`),
      between: (from: string, to: string) => ` between ${from} and ${to}`,
      onWeekdays: " on weekdays",
      on: (days: string) => ` on ${days}`,
      zone: (zone: string) => ` (${zone})`,
    },
    between: "Between",
    and: "and",
    timezone: "Time zone",
    brains: "Projects this routine may read without asking",
    brainsHint: "Read-only. The routine asks you first about other projects, then waits.",
    never: "Not run yet",
    paused: "Paused",
    runNow: "Run now",
    /** Why Run now waits: a routine without a model of its key cannot run (P4). */
    runNeedsModel: `${CHOOSE_ANOTHER_MODEL} first`,
    pause: "Pause",
    resume: "Resume",
    resumed: "Routine resumed",
    pausedToast: "Routine paused",
    archive: "Archive",
    archived: "Routine archived",
    unarchive: "Restore",
    edit: "Edit",
    remove: "Delete",
    removeTitle: (name: string) => `Delete routine ${name}?`,
    removeBody: "The routine and its history disappear. Sessions it created remain in the project.",
    removed: "Routine deleted",
    historyEmpty: "This routine has not run yet",
    openChat: "Open session",
    needsAttention: "Needs attention",
    triggers: { scheduled: "Scheduled", manual: "Manual", recovery: "Caught up" },
    runStatus: {
      failed: "Failed",
      skipped: "Missed",
    },
    nameRequired: "Give the routine a name.",
    promptRequired: "Write the routine instruction.",
    daysRequired: "Choose at least one day.",
    pastOnce: "Choose a time in the future.",
    /** Group headings, in the order the list shows them (brief §8). */
    groups: {
      attention: "Attention",
      missed: "Missed",
      today: "Today",
      later: "Later",
      paused: "Paused",
      archived: "Archived",
    },
    /** The missed state: when the app was closed, and the one place the rule is explained (P1). */
    missedAt: (when: string) => `The app was closed ${when}`,
    missedRule: "Routines run only while Bonzai is open",
    /** Next-run words: "Volgende ma 9 nov 08:30". */
    next: (when: string) => `Next ${when}`,
    noNext: "No next run",
    /** The model this routine named is gone from the key (C3: never the id). */
    modelGone: "No longer available",
    /** A run with a chat but no result sentence yet. */
    finished: "Done",
    running: "Running",
    queued: "In the queue",
    cancelled: "Stopped",
    results: "Results",
    /** Detail rows (S2). */
    active: "Active",
    /** The detail's focal line when nothing needs the person (P7). */
    nextFocal: (when: string) => `Next time ${when}`,
    pausedFocal: "Paused: this routine is not running",
    archivedFocal: "Archived: this routine is not running",
    /** Unknown id in the hash (P-11, C6). */
    notFound: "This routine no longer exists",
    allRoutines: "All routines",
    chooseModel: CHOOSE_ANOTHER_MODEL,
    editor: {
      /** Segmented labels that fit on one line (assessment P-4). */
      kinds: { once: "One-time", daily: "Daily", weekly: "Fixed days", interval: "Several per day" },
      /** Under "Wanneer": the next three moments as one line. */
      upcoming: "Next up",
      noUpcoming: "This schedule has no next run",
      moreOptions: "More options",
      /** The name: suggested from the first words of the opdracht until the person edits it. */
      name: "Name",
      nameHint: "This is the routine’s name in the list",
      promptPlaceholder: "What needs to happen? For example: make an overview of all quotes sent this week, with amount and status.",
      projectRequired: "Choose a project.",
    },
    empty: {
      title: "Let work happen automatically",
      /** The starter rows carry the invitation (C6); one line, no explanation of the interface. */
      pick: "Start with one of these, or write your own instruction",
      own: "Write your own routine",
    },
  },

  feedback: {
    title: "Send feedback",
    category: "Feedback type",
    bug: "Something went wrong",
    idea: "I have an idea",
    bugLabel: "What went wrong?",
    bugPlaceholder: "For example: I clicked Send and the session got stuck.",
    ideaLabel: "What would you like?",
    ideaPlaceholder: "For example: a button to save a session as a PDF.",
    attachTitle: "Include",
    screenshot: "Include screenshot",
    screenshotAlt: "Bonzai screenshot",
    noScreenshot: "No screenshot available",
    showLogs: "View logs",
    /** The head of the report the window collects, and the heading above the app's last errors (review-1 rij 8). */
    notesHead: (version: string, screen: string) => `Bonzai ${version}, screen: ${screen}`,
    recentErrors: "Latest errors in the app:",
    collecting: "Collecting logs…",
    attachHint: "We put the screenshot and logs in a folder in Downloads; drag them into the form on GitHub. We remove keys, passwords and email addresses.",
    unavailable: "The screenshot and logs are not available here. Describe the error as precisely as possible.",
    githubHint: "You finish the report on GitHub. Sign in there with your GitHub account.",
    submit: "Continue on GitHub",
    submitAnyway: "Continue on GitHub anyway",
    saveFailed: "The files were not saved. Continue anyway and add a screenshot yourself.",
    savedTitle: "Almost done",
    savedBody: (folder: string) => `The form is open in your browser. Drag the files from the ${folder} folder into the form and click Create.`,
    openFolder: "Open folder",
    done: "Done",
    opened: "Form opened in your browser",
  },

  palette: {
    goSettings: "Go to settings",
    toggleTheme: "Switch theme",
    placeholder: "Search for a session, project or action, or type what you want to do",
    groups: {
      waiting: "Waiting for you",
      busy: "Running",
      recent: "Recent",
      content: "In messages",
      projects: "Projects",
      routines: "Routines",
      settings: "Settings",
      actions: "Actions",
    },
    /** The typed intent when nothing matched: ⏎ starts a session with the query as its first message. */
    startChat: (project: string) => `Start a session in ${project}:`,
    /** Read to assistive tech on that row: "Begin een sessie in Offertes 2026: <query>". */
    startChatLabel: (project: string, query: string) => `Start a session in ${project}: ${query}`,
    /** The intent row while the session is being made. */
    starting: "Starting session",
    /** State words on rows. */
    state: {
      question: "Question",
      missed: "Missed",
      paused: "Paused",
      attention: "Needs attention",
    },
    /** Settings rows: "Instellingen › Toegang", "Offertes 2026 › Instellingen › Agent". */
    crumb: (parts: readonly string[]) => parts.join(" › "),
    /** Words a settings group answers to, so "connecties" finds Toegang. */
    settingsKeywords: {
      toegang: ["bonzai key", "key", "connections", "access", "run mode", "folders"],
      weergave: ["theme", "dark", "light", "font size", "appearance"],
      agent: ["agent", "personal agent", "tasks", "outlook", "mail", "day plan", "rounds"],
      breinen: ["team knowledge", "knowledge", "team"],
      alle: ["projects", "archive"],
      technisch: ["service", "plugins", "log", "version", "path"],
    },
    actions: {
      goBrain: "Go to your agent",
      goAllProjects: "All projects",
      goRoutines: "Go to routines",
      sidebar: "Toggle sidebar",
    },
    hints: {
      open: "open",
      choose: "choose",
      close: "close",
      run: "run now",
    },
    /** "Naar Voor jou": the palette row for ⌘0 (brief §4). */
    goHome: "Go to For you",
  },

  brain: {
    // The nightly dream's switch in Instellingen → Agent (README S4): what it does for the person (I4).
    dreaming: {
      group: "Dreaming",
      enable: "Your agent dreams at night",
      about: "Every night your agent reads that day’s sessions in all your projects. What it learns about you and how it should work appears as a proposal on For you. It is added to USER.md or SOUL.md only after you click.",
      killed: "Turned off by your administrator; only they can turn it on.",
      unavailable: "Not in this version yet · update Bonzai",
      read: "Read",
      readUntil: (when: string) => `Sessions through ${when}`,
      notYet: "Not dreamed yet",
      schedule: "Time and model",
      next: (when: string, model: string | null) => (model ? `Next ${when} · ${model}` : `Next ${when}`),
      paused: "Paused",
      change: "Edit",
    },
    // Status pill (brains plan §8.2). No git words: "ophalen", "delen", "geschiedenis" (C3).
    states: {
      synced: (when: string | null) => (when ? `Updated ${when}` : "Updated"),
      syncing: "Sharing",
      /** A shared layer only receives. */
      syncingShared: "Updating",
      behind: (count: number) => `${count} ${count === 1 ? "new change" : "new changes"} from the team`,
      ahead: (count: number) => `${count} ${count === 1 ? "change" : "changes"} not shared yet`,
      offline: (count: number) => (count ? `${count} ${count === 1 ? "change" : "changes"} not shared yet` : "No connection"),
      conflict: "Action needed",
      read_only: "Read-only",
      local_only: "Only on this computer",
      error: "Action needed",
      /** A server with another code that nobody here can confirm (G96): the administrator first, or it is being checked. */
      waitsForAdmin: "Waiting for your administrator",
      checking: "Being checked",
    },
    retry: "Retry",
    updated: "Updated",
    updateSlow: "Updating takes a moment; it continues in the background.",
    updateLater: "New changes retrieved. The folder will update when the other session is done.",
    /** Mijn agent shares with nobody: trying again keeps the notes in your own storage (laatste ronde, review-1 rij 2). */
    keptOwn: "Kept in your own storage",
    historyEmpty: "No changes yet.",
    historyEmptyProject: "No changes in this project’s notes yet.",
    unsharedReason: { not_markdown: "not a note", too_large: "larger than 10 MB" },
    /** One file that does not share, with why (B1.6): "prijslijst.xlsx (geen notitie)". */
    unsharedFile: (name: string, reason: string) => `${name} (${reason})`,
    /** A werkwijze of Mijn agent that does not go along, with the reason (A30). */
    methodNotShared: {
      unreadable_header: (name: string) => `${name} does not go to your other devices because Bonzai cannot read the beginning of this skill. Ask your agent to save the skill again.`,
      runs_code: (name: string) => `${name} does not go to your other devices because this skill runs something on this computer.`,
    },
    // Conflict card (§4.5).
    keepMineApart: "Keep my version separate",
    mergeWithAi: "Ask your agent to combine them",
    mergeAgain: "Try again with your agent",
    mergeChatTitle: "Combine versions",
    mergingTitle: "Both versions are in the notes",
    /** After "Bewaar mijn versie apart": where the own version is, and which one the agent uses (A31). */
    keptApart: (note: string) => `Your own copy is kept separately as '${note} (your version)'. Your agent continues with the version from your other device.`,
    keptApartAll: "Your own copy is kept separately, with '(your version)' after the name. Your agent continues with the version from your other device.",
    // Preference card (§7.3).
    proposalTitle: "Add to your preferences",
    proposalAdd: "Add",
    proposalEdit: "Edit",
    proposalReject: "Deny",
    proposalAdded: "Added to your preferences",
    // The link to the team knowledge (new project from a team, "Teamkennis toevoegen"). Why a test failed: copy/problems.ts.
    link: `Link to the ${TEAM_KNOWLEDGE}`,
    linkPlaceholder: "https://gitlab.com/team/knowledge",
    testing: "Test",
    connectionOk: "Connection works",
    connectionEmpty: "Connection works. There is nothing at this link yet.",
    /** An unknown server (A12): one line with the risk; the code itself behind "Technische details" (P3, P9). */
    host: (host: string) => `Bonzai does not know the server ${host} yet. Trust it only if your administrator says it is the right one.`,
    hostConfirm: "Trust server",
    hostCode: "Server code",
    /**
     * A server that presents itself with another code than before (G96, `host_changed`): the same words as an unknown
     * server, for the team knowledge of a project and for Mijn agent's own place online. The codes go in the
     * confirmation, so they are seen before anything is trusted (P8, P9).
     */
    hostChanged: {
      state: (host: string) => `The server ${host} reports a different code from the one Bonzai knew. Trust it only if your administrator says the new code is correct.`,
      /** Nothing was offered: there is nothing to confirm, the administrator has to look (G96). */
      nothingOffered: (host: string) => `The server ${host} reports itself differently from before and gives no code now. Ask your administrator to check the server; nothing will update until then.`,
      /** `errorData` is null while the server checks the keys in the background (a few seconds; G96). */
      checking: "The server reports a different code from the one Bonzai knew. Bonzai is requesting the code now; nothing will update until then.",
      title: (host: string) => `Trust server ${host}?`,
      body: "Trust this server only if your administrator gave you the same code. Bonzai will then use this server again; the code Bonzai knew will expire.",
      offered: "Code the server gives now",
      known: "Code Bonzai knew",
      /** `409 host_key_mismatch`: the server offers something else than what was shown. */
      mismatch: "The server now gives a different code from the one you just saw. Nothing has been trusted; compare the new code again.",
      trusted: "Server trusted",
    },
    /** Next to a button that waits for the link (A7): why it is off. */
    linkWaits: {
      empty: "First paste the link your administrator gave you",
      untested: "Test the link first: press Enter",
      testing: "Testing…",
      failed: "The link must work first",
      host: "Trust the server first",
      /** The server presents itself with another code than this computer knows (G96): the administrator first. */
      changed: "Your administrator must check the server first",
    },
    // Settings (§8.2).
    never: "Not yet",
    // The team knowledge of a project (W1, besluit C4): what a project receives from its team (fase 3).
    // One verb per flow, in the button, while busy and in the toast (A5, DESIGN.md C2).
    shared: {
      title: TEAM_KNOWLEDGE_TITLE,
      add: `Add ${TEAM_KNOWLEDGE}`,
      adding: "Add…",
      added: `${TEAM_KNOWLEDGE_TITLE} added`,
      /** An empty place: Bonzai sets it up (A4). */
      setUp: `Set up ${TEAM_KNOWLEDGE}`,
      settingUp: "Setting up…",
      setUpDone: `${TEAM_KNOWLEDGE_TITLE} set up`,
      /** The new-project window once the project stands and only adding the team knowledge is left (A1): its title. */
      standsWithout: (project: string) => `${project} is ready, without ${TEAM_KNOWLEDGE}`,
      addAgain: "Add again",
      setUpAgain: "Set up again",
      // Why a fetch failed: per code in copy/problems.ts (B1.3, B1.4).
      problems: problemCopy.fetch,
      // What the server refuses about the team knowledge (also SERVER_MESSAGES in live/http.ts).
      already: `This project already has ${TEAM_KNOWLEDGE}.`,
      notAProjectFolder: `Only a project in My agent can receive ${TEAM_KNOWLEDGE}.`,
      receiveOnly: `The ${TEAM_KNOWLEDGE} is receive-only; you cannot send anything here.`,
      remove: `Remove ${TEAM_KNOWLEDGE}`,
      /** The row's button; the row is labelled "Team knowledge" (S2), and the confirmation asks (review-2 row 31). */
      removeLabel: TEAM_KNOWLEDGE_TITLE,
      removeAction: "Remove",
      removeTitle: (project: string) => `Remove ${TEAM_KNOWLEDGE} from ${project}?`,
      /** What goes, what stays, whether the team notices, and the way back (A22, P9). */
      removeBody: `Your team knowledge is removed from this project; your own work remains. Your team will not notice. You can add it again later with the link your administrator gave you.`,
      removed: `${TEAM_KNOWLEDGE_TITLE} removed`,
      /** The state line: who the team knowledge comes from. */
      from: (names: string[]) => `from ${listNames(names)}`,
      fromTeam: "from your team",
      /** No connection (A23): the last update, and that it goes on by itself. */
      offline: (when: string | null) =>
        when ? `No connection. Last updated ${when}. Updating continues automatically when you are online again.` : "No connection. Updating continues automatically when you are online again.",
      /** What the team's filter does not load (A27, P16): for many reasons, so the sentence names none; the names are behind Technische details. */
      skipped: (count: number) =>
        count === 1
          ? "1 skill from your team could not be loaded by Bonzai because it does not meet Bonzai’s requirements for a skill. Someone on your team can update it."
          : `${count} skills from your team could not be loaded by Bonzai because they do not meet Bonzai’s requirements for a skill. Someone on your team can update them.`,
    },
    personalMissing: "Your agent is not ready yet. Refresh the page and try again.",
    // Mijn agent's own place online (W25), with what goes there and who sees it (A32, P9).
    privateRepo: "Own storage",
    privateRepoLabel: "Link to your own storage",
    /** The example in that field: your own place, not the team's (review-d 11). */
    privateRepoPlaceholder: "https://gitlab.com/your-name/my-agent",
    privateRepoNone: "None; everything stays on this computer",
    privateRepoState: "All My agent notes go to this place; anyone with access to it can see them.",
    /** The same before linking, with what cannot be undone yet (review-d 12, P9). */
    privateRepoLinkNote: "All My agent notes go to this place; anyone with access to it can see them. Disconnecting is not available in this version yet.",
    privateRepoLinked: "Connected",
    privateRepoActions: "Actions for your own storage",
    privateRepoUnlink: "Disconnect",
    privateRepoUnlinkLocked: "Not available in this version yet. Ask your administrator when it will be available.",
    privateRepoCloud: "This folder already syncs through a cloud service",
    /** The menu item for one note (B1.6): one sentence with a place for its name. */
    restoreNoteNamed: (note: string) => `Restore note ${note} to before this change`,
    openChat: "Open the session",
    /** A whole turn is undone, one note is put back (W13); each keeps its own word in the toast (A33, DESIGN.md C2). */
    revertTurn: "Undo this change",
    restored: "Restored",
    reverted: "Undone",
    // Author (app settings).
    authorTitle: "Name and email shown with what you share",
    authorName: "Name",
    authorEmail: "E-mail",
    authorSaved: "Saved",
    /** A name typed but not saved yet (A47). */
    authorUnsaved: "Not saved yet. Your team sees this name with what you share.",
    // Personal brain (onboarding §5.1).
    personalTitle: "My agent",
    personalOpen: "Open",
    personalName: "My agent",
    // Reading another brain (§5.2).
    readTitle: (brain: string) => `May Bonzai read the ${brain} project?`,
    readBody: "Read-only. Anything the AI uses appears in this project with its source.",
    readAlways: "Always in this session",
    reads: "Projects this project may consult without asking",
    readsHint: "Read-only, with the source included. Your agent asks you first about other projects.",
    otherBrain: "another project",
    locked: "These features require a newer version of the app.",
    tab: {
      /** The accessible name of the tab's content. */
      label: `${TEAM_KNOWLEDGE_TITLE} from this project`,
      /** "gedeeld met De planner en Een collega" after the state word; names come from the history. */
      sharedWith: (names: string[]) => `shared with ${listNames(names)}`,
      /** The state line as one whole: the state, then who it comes from or goes to (review-b 1). */
      stateLine: (state: string, who: string) => `${state} · ${who}`,
      sharedAlone: "still yours alone",
      localOnly: "only on this computer",
      updateNow: "Update now",
      /** While it runs, and why it is off (review-d 7, P4): it cannot help while bijwerken stopped. */
      updating: "Updating…",
      updateStopped: "Updating stopped; see the message below.",
      shareNow: "Share changes",
      unsharedRow: (count: number) => (count === 1 ? "1 file does not share" : `${count} files do not share`),
    },
    attention: {
      /** Names the card for assistive tech. */
      label: "Action needed",
      openBrain: `Open ${TEAM_KNOWLEDGE}`,
      openPersonal: "Open My agent",
      conflictState: (files: number) => `${files === 1 ? "1 note" : `${files} notes`}. Nothing is lost and your sessions continue normally.`,
      mergingState: "Both versions are in the notes · waiting to be combined",
      merging: "Merging started",
      repairing: "Restored",
    },
    proposal: {
      label: "Proposal for your preferences",
      state: "Counts in every project after this · remove later from your agent",
      yourBrain: "My agent",
      rejected: "Denied",
      /** A preference or share proposal that is no longer there (replaced, expired): one sentence for the code `proposal_not_found`. */
      gone: "This proposal no longer exists. Check whether there is a new proposal.",
    },
    // A change to USER.md or SOUL.md from the nightly dream (S4): one card per change.
    identity: {
      label: { "USER.md": "Proposal for who you are", "SOUL.md": "Proposal for how your agent works" },
      title: { "USER.md": "Update who you are", "SOUL.md": "Update how your agent works" },
      state: "Counts in every session after this · edit later with your agent",
      /** With the reason the dream gave (B1.6). */
      stateWith: (reason: string) => `${reason} · Counts in every session after this · edit later with your agent`,
      now: "Now",
      becomes: "Becomes",
      added: "Added",
      update: "Update",
      updated: (file: string) => `${file} updated`,
    },
    history: {
      title: "History",
      older: (count: number) => `Older changes (${count})`,
      actions: "Actions for this change",
      /** The quiet line under a change (B1.6): who, when and the notes. Loose facts, so dots between them (DESIGN.md C7). */
      meta: (who: string, when: string, notes: readonly string[]) => [`${who} · ${when}`, notes.length ? listNames([...notes]) : null].filter((part) => part !== null).join(" · "),
      /**
       * A change BonzaiWork made, named by its kind (A9, A34, B1.5): the line from the kind and the note's name.
       * `own` is a change by hand outside a chat; `turn_reverted` takes the turn's title.
       */
      kinds: {
        own: () => "Edited by hand",
        project_made: () => "Project created",
        note_restored: (note: string | null) => (note ? `${note} restored` : "Note restored"),
        turn_reverted: (turn: string | null) => (turn ? `Undone: ${turn}` : "Change undone"),
        setup: () => `${TEAM_KNOWLEDGE_TITLE} set up`,
        todo_done: () => "Task checked off",
        todo_open: () => "Task reopened",
        todo_shared: () => "Task shared",
      } satisfies Record<HistoryKind, (name: string | null) => string>,
      /** The team's to-do list by its own name, not as a note (A38, W7). */
      todoList: "Team task list",
    },
    technical: {
      title: "Technical details",
      link: "Link",
      /** Mijn agent's own place as the server stores it: only here, behind Technische details (A21). */
      address: "Address",
      folder: "Folder",
      lastSync: "Last shared",
      /** The shared layer receives only: its last moment is an update, not a share. */
      lastUpdate: "Last updated",
    },
    retest: "Test again",
    // The BonzaiWork-onderdelen (brein-harnas-plan): what counts in every project. No "harnas" in view (C3).
    harness: {
      title: "Skills",
      fromBonzai: (version: string | null) => (version ? `From Bonzai ${version}` : "From Bonzai"),
      fromYou: "From you",
      /** How it starts; a command with two names shows both, "/delen of /share" (A26). */
      kinds: { skill: "Your agent chooses", command: commandNames, agent: "Always on" },
      newSkill: "New skill",
      edit: "Edit",
      remove: "Delete",
      emptyOwn: "No personal skills yet. Choose Use everywhere for a skill in a project, or create one here.",
      removeTitle: (name: string) => `${name} remove from your agent?`,
      removeBody: "The skill disappears from every project. Your agent keeps its history.",
      removed: "Skill deleted",
      saved: "Skill saved",
      // "Overal gebruiken" in a project's Werkwijzen (brein-harnas-plan §1.4).
      everywhere: "Use everywhere",
      everywhereTitle: (name: string) => `${name} use everywhere?`,
      everywhereBody: "The skill is added to My agent and then counts in every project. Choose whether it also stays in this project.",
      everywhereKeep: "Keep here",
      everywhereMove: "Remove here",
      everywhereDone: "Now in My agent and counted in every project",
    },
    personal: {
      label: "My agent",
      preferences: "Preferences",
      preferencesRow: "Your preferences",
      preferencesNone: "No preferences saved yet. Ask your agent to remember what you prefer.",
      preferencesOpen: "Open",
      privacy: "Private",
      chats: "Sessions",
      chatsNone: "No sessions with your agent yet. Choose New session to start one.",
      privateRepoLink: "Connect",
      /** The personal brain is required (delen-op-verzoek V1): its project stays, and it stays a brain. */
      required: "You cannot remove or archive your agent: every Bonzai session uses it.",
      /** The server's own words for "Loskoppelen" (bonzaiwork-brains server-hooks.ts); the demo says the same. */
      requiredBrain: "You cannot disconnect your agent: every Bonzai session uses it.",
    },
  },

  /**
   * Sharing notes with the team of a project (delen op verzoek, fase 5): the card in the chat that
   * proposed it, the line after the turn, and "Voor jou". One place for every sentence, in plain words:
   * "het team", "notitie", never git (C3). The final wording is for fase 7.
   */
  share: {
    label: "Share with team",
    title: (project: string) => `Share with the team of ${project}`,
    /** The state line: what the team's history will say, and as whom. */
    as: (name: string, email: string) => `As ${name} (${email})`,
    notes: (count: number) => (count === 1 ? "1 note" : `${count} notes`),
    /**
     * The folders a team brain has from the start, by their place in it (the project-brain template), said as a place
     * in plain Dutch (slotronde, review-2 rij 4): "bij <plek> van het team". Only there (juistheid K6); deeper down see
     * `deepFolders`.
     */
    folders: {
      "00 Inbox": "the inbox",
      "01 Journal": "the journal",
      "01 Journal/Meetings": "the meetings",
      "02 Sources": "the sources",
      "10 Projects": "the projects",
      "20 Areas": "the areas",
      "30 Resources": "the resources",
      "30 Resources/Concepts": "the concepts",
      "30 Resources/Methods": "the skills",
      "30 Resources/ADRs": "the decisions",
      "30 Resources/Outputs": "the outputs",
      "30 Resources/Prompts": "the prompts",
      "31 People": "the people",
    } satisfies Record<string, string>,
    /**
     * A folder with one of these names deeper down (a `Meetings` in a project of the team) is called what the other
     * places call it, not by its English name (G107). Any other folder deeper down keeps its own name.
     */
    deepFolders: {
      Meetings: "the meetings",
    } satisfies Record<string, string>,
    /**
     * One line above each note in plain words (besluit C1): what it is and where it lands at the team. The path
     * follows small under it; the text itself stays the only, literal block.
     */
    noteWhat: {
      new: (name: string, place: string | null) => (place ? `New note '${name}', with ${place} from the team` : `New note '${name}' with the team`),
      changed: (name: string) => `Change in '${name}' from the team`,
      appended: (name: string) => `Added to '${name}' from the team`,
      index: (lines: number) => `Added to the team’s table of contents: ${lines === 1 ? "one line" : `${lines} lines`}`,
      todos: (lines: number) => `Added to the team’s task list: ${lines === 1 ? "one task" : `${lines} tasks`}`,
    },
    /** What the team keeps, said before the click (A54, besluit C2): the name stays in the history, and nothing comes back. */
    lasting: "Your team sees this name and address, including in history later. You cannot retrieve it: you can update a note later or restore an earlier version.",
    /** Reads before a changed note's lines: what the colours mean, for assistive tech too. */
    added: "Added",
    removed: "Removed",
    /** After a changed line that does not end the usual way, so a change of only the line ending shows (B8). */
    lineEnd: { crlf: "Windows line ending", none: "no line ending" },
    /** After a changed line that ends in white space, so a change of only that shows (V9); `other` is any other kind, such as a hard space (Y8). */
    trailing: (spaces: number, tabs: number, other: number) => {
      const parts = [
        spaces ? (spaces === 1 ? "1 space" : `${spaces} spaces`) : null,
        tabs ? (tabs === 1 ? "1 tab" : `${tabs} tabs`) : null,
        other ? (other === 1 ? "1 other type of space" : `${other} other types of spaces`) : null,
      ].filter((part) => part !== null);
      const last = parts.pop();
      return `ends with ${parts.length ? `${parts.join(", ")} and ${last}` : last}`;
    },
    unchangedLines: (count: number) => (count === 1 ? "1 line unchanged" : `${count} lines unchanged`),
    empty: "This note is empty.",
    showWhole: "Show whole note",
    showChanges: "Show changes only",
    showAll: "Show all",
    showLess: "Show less",
    /** Next to "Delen" while a note is still folded: the click goes to the first one (U2). */
    viewFirst: (count: number) => `Review all notes first: ${count} collapsed`,
    share: "Share",
    reject: "Do not share",
    sharing: "Sharing…",
    /** Afzien of intrekken: one name for not sharing (review-c). */
    withdraw: "Do not share",
    review: "Review and decide",
    /** Name and email show in what the team sees: asked on the card when they are not set, never filled in beforehand (R9, C6). */
    authorName: "Name",
    authorEmail: "E-mail",
    /** Under a field that keeps "Delen" or "Opslaan" off (A46). */
    authorNameMissing: "Enter your name",
    authorEmailInvalid: "Enter an email address containing @",
    /**
     * Under the card, once a click ended in an outcome that is not "shared": the user's own copy, in the folder
     * Niet gedeeld of the project, with the moment in the user's own time (W26, A42).
     */
    keptIn: (when: string) => `Your own copy is in your project, under Not shared (${when}).`,
    // After the turn, in the chat.
    /** Names the notes: all of one or two, else the first two and how many more (U5). */
    done: (names: readonly string[]) => {
      const [first, second] = names;
      if (first === undefined) return "Shared with team";
      if (second === undefined) return `Shared with team: ${first}`;
      if (names.length === 2) return `Shared with team: ${first} and ${second}`;
      return `Shared with team: ${first}, ${second} and ${names.length - 2} more`;
    },
    /** After "Niet delen": the chat keeps saying that nothing went to the team (U1). */
    declined: (title: string) => (title ? `Not shared: ${title}. Nothing was sent to the team.` : "Not shared. Nothing was sent to the team."),
    /** What a proposal waits for (A48): a connection, or the team knowledge that is briefly not there. */
    waiting: {
      connection: "Waiting for a connection. It will be shared when you are online again.",
      layer: `Wait until the ${TEAM_KNOWLEDGE} of this project is reachable again. It will then be shared automatically.`,
    },
    /** A note in a sentence about it: by its name, never its folder (B2); the team's own lists by what they are (W7, W27). */
    noteRef: { named: (name: string) => `'${name}'`, index: "the table of contents", todos: "the task list" },
    /** Why nothing was shared, per code (B1.3). */
    problem: {
      unsafe_path: (outcome: ShareProblemData) => `Not shared: ${outcome.note ?? "a note"} cannot be placed there with the team. Ask your agent to choose another place.`,
      too_large: (outcome: ShareProblemData) => `Not shared: ${outcome.note ?? "a note"} is too large to share.`,
      secret: (outcome: ShareProblemData) =>
        `Not shared: in ${outcome.note ?? "one of the notes"} there is something that looks like a password or key. Ask your agent to remove it and share again.`,
      not_clean: `Not shared: the ${TEAM_KNOWLEDGE} of this project could not be updated. Check Settings › ${TEAM_KNOWLEDGE_TITLE} of the project.`,
      /** A lock, not a failure (A41, DESIGN.md C5): who can change it. */
      read_only: "Not shared: you cannot share anything with this project’s team. The team administrator can enable it.",
      no_access: "Not shared: Bonzai has no access to this project’s team. The team administrator can give you access.",
      /** No button to let the agent merge (besluit C7): the sentence says what to do. */
      conflict: (outcome: ShareProblemData) =>
        `Not shared: ${outcome.by ?? "someone on your team"} changed ${outcome.note ?? "one of these notes"} just before. Ask your agent to combine both versions and share again.`,
      /** The same for a note that was new: nobody changed it, the team got one by that name meanwhile (review-c 11). */
      conflictNew: (outcome: ShareProblemData) =>
        outcome.note
          ? `Not shared: the team already has a note called ${outcome.note}. Ask your agent to combine both versions and share again.`
          : "Not shared: the team already has a note with this name. Ask your agent to combine both versions and share again.",
      layer_gone: `Not shared: this project no longer has ${TEAM_KNOWLEDGE}.`,
      /** The sign is in the team's note (an addition to a file a colleague edited): a colleague removes it, not the agent. */
      hidden_characters: (outcome: ShareProblemData) =>
        `Not shared: ${outcome.note ?? "a note"} from the team holds a character that Bonzai does not allow: you cannot see it, or it reverses the reading direction. Ask someone on your team to remove it there.`,
      /** Approved before BonzaiWork restarted, and not sent after it (A49). */
      restarted: "Not shared: Bonzai was restarted before the proposal could be sent. Ask your agent to share again with /share.",
      unknown: "Sharing failed. Nothing was shared. Try again.",
    },
    // What the server answers to a click that cannot go ahead: the sentences of SERVER_MESSAGES in live/http.ts, which the demo throws too.
    errors: {
      changed: "This proposal has changed. Review it again.",
      decided: "This proposal has already been handled.",
    },
    /** A share on a project's row and in the palette. */
    need: (share: Pick<ShareProposal, "state" | "title">) => (share.state === "open" ? `Share with team · ${share.title}` : `Not shared · ${share.title}`),
  },

  // Words the primitives own: fixed statuses and progress (brief §12).
  ui: {
    status: {
      /** The agent is working (electric, pulsing). */
      running: "Running",
      /** The agent waits for a decision (amber). */
      waiting: "Waiting for you",
      /** The turn ended in an error (red). */
      failed: "Failed",
      /** A capability is blocked by policy or a missing key (lock, neutral ink; P4, C5). */
      locked: "Locked",
    },
    progress: {
      /** Read to assistive tech while a bar has no value yet. */
      indeterminate: "Running",
    },
    /** The icon button next to a folder path: opens that folder in the system's file manager. */
    openFolder: {
      finder: "Open in Finder",
      explorer: "Open in Explorer",
      files: "Open in file manager",
      failed: "This folder did not open. Check whether it still exists.",
    },
  },

  common: {
    close: "Close",
    cancel: "Cancel",
    undo: "Undo",
    loading: "Loading",
    more: "More",
    details: "Details",
    optional: "optional",
  },

  errors: {
    /** Per code of the local server (B1.1). */
    server: serverErrorCopy,
    generic: "Something went wrong. Try again.",
    /** The turn's failure as a sentence with its fix (T2, C3: never a routing name). */
    chat: {
      key_missing: { text: "This project has no Bonzai Key yet", action: "Connect Bonzai Key" },
      key_rejected: { text: "The project’s Bonzai Key was rejected", action: "Replace Bonzai Key" },
      budget_exceeded: { text: "The Bonzai Key’s budget is used up", action: "Increase budget" },
      rate_limited: { text: "The server is receiving too many requests for a moment", action: "Retry" },
      litellm_unreachable: { text: "The server is not reachable", action: "Retry" },
      model_unavailable: { text: "This model is not available for this Bonzai Key", action: CHOOSE_ANOTHER_MODEL },
      unknown: { text: "The response failed", action: "Retry" },
    } satisfies Record<ChatErrorKind, { text: string; action: string }>,
  },

  /** Working with the team without a share card (fase 6). */
  team: teamCopy,

  /** The steps of a turn (B1.7). */
  tools: toolsCopy,

  /** The starters of a project and of a routine (B1.10). */
  starters: startersCopy,

  /** The new UI (docs/bonzaiwork/ui-v2.md): one file per area so parallel work does not collide. */
  ui2: {
    shell: shellCopy,
    session: sessionCopy,
    project: projectCopy,
    home: homeCopy,
    global: globalCopy,
  },
} as const;
