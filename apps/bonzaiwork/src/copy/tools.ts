/**
 * The steps of a turn in plain English (DESIGN.md C3, C4; werklijst B1.7): sentence first, past tense when done,
 * present tense while running. Engine tool names never reach the screen. Each entry is `[past, present]`, or a
 * function that gives both with the data in its place. Words from the woordenlijst: skills (W19), connections
 * (W20), your agent (W3), project (W2). Reached as `copy.tools`.
 */
type Tense = readonly [past: string, present: string];

export const toolsCopy = {
  builtIn: {
    browser_open: ["Opened the browser", "Opening the browser"],
    browser_act: ["Worked in the browser", "Working in the browser"],
    browser_observe: ["Viewed the web page", "Viewing the web page"],
    browser_extract: ["Collected information from the web page", "Collecting information from the web page"],
    browser_tabs: ["Viewed the tabs", "Viewing the tabs"],
    browser_handoff: ["Handed the browser to you", "Handing the browser to you"],
    openwork_gmail_draft: ["Created a draft in Gmail", "Creating a draft in Gmail"],
    openwork_outlook_draft: ["Created a draft in Outlook", "Creating a draft in Outlook"],
    openwork_drive_upload: ["Uploaded a file to Drive", "Uploading a file to Drive"],
    openwork_execute: ["Used your connections", "Using your connections"],
    execute: ["Used your connections", "Using your connections"],
  } satisfies Record<string, Tense>,
  computer: ["Worked on your computer", "Working on your computer"] satisfies Tense,
  drive: ["Worked with files in Drive", "Working with files in Drive"] satisfies Tense,
  /** A connection's action from a Code Mode script: "Used Linear:" + the action. */
  usedService: (service: string): Tense => [`Used ${service}:`, `Using ${service}:`],
  /** "and 1 other action" after the first action of a script. */
  otherActions: (count: number) => (count === 0 ? "" : count === 1 ? " and 1 other action" : ` and ${count} other actions`),
  searchedService: (service: string | null): Tense => (service ? [`Searched ${service} for`, `Searching ${service} for`] : ["Searched your connections for", "Searching your connections for"]),
  possibilities: "options",
  // The team knowledge tools: another project, or the user's own agent.
  brainsList: ["Viewed other projects", "Viewing other projects"] satisfies Tense,
  brainSearch: (project: string | null): Tense =>
    project ? [`Searched project ${project} for`, `Searching project ${project} for`] : ["Searched your agent for", "Searching your agent for"],
  /** After the note's name: where it was read. */
  brainWhere: (project: string | null) => (project ? ` in project ${project}` : " in My agent"),
  aNote: "a note",
  brainWrite: ["Wrote in My agent:", "Writing in My agent:"] satisfies Tense,
  preference: ["Set a preference", "Setting a preference"] satisfies Tense,
  /** `brein_delen` (A45): an offer to share, never a tool name. A failure says so in its own words. */
  shareOffer: ["Suggested sharing", "Suggesting sharing"] satisfies Tense,
  shareOfferFailed: "Could not suggest sharing",
  read: ["Read", "Reading"] satisfies Tense,
  aFile: "a file",
  /** Writing a file is changing it, as the permission says (C2: one name per action). */
  write: ["Changed", "Changing"] satisfies Tense,
  edit: ["Changed", "Changing"] satisfies Tense,
  files: (count: number) => `${count} files`,
  someFiles: "files",
  shell: ["Ran:", "Running:"] satisfies Tense,
  aCommand: "a command",
  search: ["Searched files for", "Searching files for"] satisfies Tense,
  text: "text",
  list: ["Viewed", "Viewing"] satisfies Tense,
  projectFolder: "the project folder",
  web: ["Opened", "Opening"] satisfies Tense,
  aWebPage: "a web page",
  webSearch: ["Searched the web for", "Searching the web for"] satisfies Tense,
  information: "information",
  subtask: "Subtask:",
  subtaskStarted: "started",
  skill: ["Used the skill", "Using the skill"] satisfies Tense,
  other: ["Used a tool", "Using a tool"] satisfies Tense,
} as const;
