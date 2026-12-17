import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "./problems";

/**
 * Copy for working with the team without a share card (fase 6): the team's tasks, sharing your own
 * task, the two histories of a project and putting a team note back. Same rules as src/copy.ts:
 * English, verb-first (C1), an action keeps its name (C2), plain words and never git (C3), errors say what
 * happened and what to do next (C6), sentence case (C7). Reached as `copy.team`.
 */
export const teamCopy = {
  /** Tasks and Today: the tasks in two groups, by where they stand. */
  groups: { own: "Your tasks", shared: "Team tasks" },

  /** A team task waits five seconds before it goes (T1): the row says so and offers the way back. */
  tick: {
    waitingDone: "Checked off, going to the team shortly",
    waitingOpen: "Reopened, going to the team shortly",
    sending: "Sending to the team",
    /** After the five seconds, once the team has it (A64). */
    doneForTeam: "Checked off for the team",
    reopenedForTeam: "Reopened for the team",
    /** Closes the line that says why it did not go (A58). */
    dismiss: "Close",
    undo: "Undo",
    /** For assistive tech, on the button. */
    undoLabel: (text: string) => `Undo: ${text}`,
    /**
     * What did not happen, said the way the user went (juistheid K4): ticked off (`done`) or opened again. With the
     * task's text where no row shows it (the toast), without it in the row itself; then why (`causes`).
     */
    failed: (done: boolean, cause: string, text: string | null) => {
      const what = done ? (text === null ? "Not checked off" : `'${text}' was not checked off`) : text === null ? "Not reopened" : `'${text}' was not reopened`;
      return `${what}: ${cause}`;
    },
    /** Why a tick did not go, per code (A59, A62, W10): the end of `failed`. A code without an entry keeps its sentence from `errors`. */
    causes: {
      offline: "there is no connection to the team. Try again when you are online.",
      refused_secret: "this task contains something that looks like a password or access code. Ask your agent to change the task.",
      refused_hidden_characters: "this task contains a character you cannot see and Bonzai will not allow. Ask your agent to change the task.",
      refused_content: "this task contains something Bonzai will not send to the team as written. Ask your agent to change the task.",
      refused: "Bonzai will not send this text to the team. Ask your agent to change the task.",
      share_failed: "this could not be sent to the team. Try again.",
      refused_too_large: "the team's task list is too large to change. Ask someone on your team to make the list smaller.",
      refused_path: "Bonzai will not send this task list to the team. Ask someone on your team to change the task there.",
    } satisfies Partial<Record<string, string>>,
    /** The team's task changed under the tick: which one, which way, and what to do (slotronde, review-2 rij 8; K4). */
    changed: (text: string, done: boolean) =>
      done
        ? `Not checked off: '${text}' changed on the team. Check the list to see whether the task is still open.`
        : `Not reopened: '${text}' changed on the team. Check the list to see whether the task is checked off.`,
    /** Locks, not failures (C5): what keeps it from going, with the button that helps beside it (slotronde, review-2 rij 9, 12). */
    authorMissing: (done: boolean) => `${done ? "Not checked off" : "Not reopened"}: your team does not have your name yet.`,
    noLayer: (project: string, done: boolean) => `${done ? "Not checked off" : "Not reopened"}: ${project} no longer has ${TEAM_KNOWLEDGE}.`,
  },

  share: {
    action: "Share with team",
    /** The word beside the icon on a row (A63). */
    short: "Share",
    actionLabel: (text: string) => `Share with team: ${text}`,
    done: "Shared with team",
    /** The confirmation shows the whole line as it goes (P9): where to, what, who sees it. */
    confirmTitle: (project: string) => `Share with the team of ${project}?`,
    lineLabel: "The task as the team will receive it",
    /**
     * The state under the line, as one whole (review-d 3, 4): where it goes and who sees it, how the team sees the
     * owner the line names (besluit C1; `owner` null: the line names none), and that it does not come back (C2).
     */
    confirmLine: (owner: { handle: string; name: string | null; you: boolean } | null) => {
      const who = owner === null ? "" : owner.you ? (owner.name ? ` Your team sees ${owner.handle} as ${owner.name}.` : "") : ` ${owner.handle} remains the owner of this task for the team.`;
      return `This task goes to the team's task list; everyone on the team can see it. It leaves your own list.${who} You cannot bring it back to your own list; you can change or check it off with the team later.`;
    },
    /** The own task changed under the click: which one, and what to do (slotronde, review-2 rij 8). */
    changed: (text: string) => `Not shared: '${text}' changed in the meantime. Review the task and share it again.`,
    /** No name for the team yet: a lock, with "Fill in name" (slotronde, review-2 rij 9). */
    authorMissing: "Not shared: your team does not have your name yet.",
    /** A line that cannot go as it is (A60), and the title when the project lost its team knowledge (review-d 6). */
    noLayerTitle: (project: string) => `${project} no longer has ${TEAM_KNOWLEDGE}`,
  },

  /**
   * A task the team's filter refuses, when sharing it (A60) or checking it off for the team (A59): the title of the session
   * with the agent that changes it (the button is `askAgent`), and what the session asks.
   */
  changeTodo: "Change task",
  changeTodoPrompt: (text: string, action: "share" | "tick") =>
    action === "share"
      ? `Bonzai cannot share this task with the team as written:\n\n${text}\n\nChange the task in this project's own task list so it can be shared.`
      : `Bonzai cannot check off this team task because it contains something that will not be sent to the team as written:\n\n${text}\n\nChange the task in the team's task list so it can be checked off afterwards.`,

  /**
   * One sentence per answer of the server that did not go ahead (uitwerking §2 and §3). The sentences that
   * depend on what the user did start with what did not happen (A62, W10): see `refused`.
   */
  errors: {
    todo_changed: "This task changed on the team in the meantime. The list is updated; check whether it is still open.",
    note_changed: "Someone changed this note in the meantime. Nothing was put back; review the newest version first.",
    offline: "There is no connection to the team. Nothing changed; try again when you are online.",
    /** One sentence for both places that ask (A61): the project has no team knowledge any more. */
    no_layer: `This project is no longer connected to a team: it has no ${TEAM_KNOWLEDGE}. Add it in Settings › ${TEAM_KNOWLEDGE_TITLE} for the project.`,
    read_only: "You cannot send anything to this project's team. The team administrator can turn that on.",
    no_access: "Bonzai has no access to this project's team. The team administrator can grant you access.",
    refused_secret: "Not shared: the text contains something that looks like a password or access code. Remove it and try again.",
    refused_hidden_characters: "Not shared: the text contains a character or space you cannot see and Bonzai will not allow. Remove it and try again.",
    refused_too_large: "Not shared: the file is too large to share with the team.",
    refused_too_long: "This task is too long to share as one line. Make it shorter and try again.",
    refused_content: "Not shared: it contains something Bonzai will not send to the team as written, such as an image, embedded note, formatting or code. Remove it and try again.",
    not_open: "A checked-off task is not shared. Reopen it first.",
    not_in_list: "This task is in another note, not in the project's task list. It cannot be shared this way.",
    refused_path: "Bonzai will not send this file to the team, so this cannot be done here. Ask someone on your team to change it there.",
    refused: "Not shared: Bonzai will not send this text to the team.",
    share_failed: "This could not be sent to the team. Nothing changed; try again.",
    would_remove: "This note did not exist before this change. Putting it back would remove it, which is not allowed.",
    commit_not_found: "This change is no longer in the team's history, or did not affect this note. Reload the page and try again.",
    nothing_to_restore: "This note is already the same on the team. Nothing was put back.",
  },

  /**
   * The same answers, said per action (A59, A62, W10): what did not happen comes first, and what the user can do
   * there. A code without an entry here keeps its sentence from `errors`.
   */
  refused: {
    share: {
      offline: "Not shared: there is no connection to the team. Try again when you are online.",
      refused_secret: "Not shared: this task contains something that looks like a password or access code. Ask your agent to change the task.",
      refused_hidden_characters: "Not shared: this task contains a character you cannot see and Bonzai will not allow. Ask your agent to change the task.",
      refused_content: "Not shared: this task contains something Bonzai will not send to the team as written. Ask your agent to change the task.",
      refused: "Not shared: Bonzai will not send this text to the team. Ask your agent to change the task.",
      refused_too_long: "Not shared: this task is too long to share as one line. Ask your agent to make the task shorter.",
      share_failed: "Not shared: this could not be sent to the team. Try again.",
    },
    restore: {
      offline: "Not put back: there is no connection to the team. Try again when you are online.",
      share_failed: "Not put back: this could not be sent to the team. Try again.",
      refused_secret: "Not put back: that version contains something that looks like a password or access code.",
    },
  } satisfies Record<"share" | "restore", Partial<Record<string, string>>>,

  retry: "Retry",
  /**
   * Before anything goes to the team without a name (A37, A46): the short sentence beside the button that fills it
   * in. The code `author_missing` has its sentence in `copy.errors.server`.
   */
  authorFirst: "Enter your name and email address first. Your team sees it when you share or put something back.",
  authorAction: "Enter name",
  /** A task the team's filter refuses, when checking or sharing it: a session with the agent to change it (A59, A60). */
  askAgent: "Ask your agent",

  /** The Team knowledge tab of a project (H1): your work in this project, and what the team has. */
  history: {
    // "History" for the notes: yours and the team's (W21).
    own: "Your history",
    shared: "Team history",
    you: "You",
  },

  /** Putting a note of the team back (H3): asked first, because the team gets it (P8, P9). */
  restore: {
    title: (note: string) => `Put ${note} back for the team?`,
    body: "The team will get the version from before this change. Everyone on the team will see that you did this. You can put it back again later.",
    /** The team's task list by its own name (A38, W7), and what happens to the own list (besluit C2). */
    todosTitle: "Put the team's task list back?",
    todosBody:
      "The team will get the task list from before this change: anything checked off, shared or reopened afterwards will be as it was then. A task you shared will not return to your own list.",
    confirm: "Put back for the team",
    done: "Put back for the team",
    /** A change that made the note: going back would remove it (A36). Shown on the item itself, with a lock. */
    madeIt: "This change created the note; putting it back would remove it. Change the note if you want to remove something.",
    /** The server refused for that reason (A36, review-c 9): a lock, not a failure, with what helps. */
    wouldRemove: (note: string) => `Not put back: ${note} did not exist before this change. If you want to remove something, change the note instead.`,
    /** After someone changed the note meanwhile (A35): the note by name, and the way to the newest version. */
    changed: (note: string) => `Not put back: someone changed ${note} in the meantime. Review the newest version first.`,
    viewNewest: "View newest version",
  },

  /** Updates (U1): what changed in the team's knowledge, also by the user. */
  updates: {
    mine: "You shared this with the team",
    theirs: (name: string) => `${name} shared this with the team`,
  },

  /** The quiet line under a turn in My agent, when it has its own place online (C1): never "shared". */
  turn: {
    saving: "Saving",
    saved: "Saved in your own files",
    pending: "Will be saved when you are online again",
  },
} as const;
