/**
 * Copy for the new UI (session area). Same rules as src/copy.ts: English, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.session`.
 */

export const sessionCopy = {
  untitled: "New session",
  breadcrumb: "Where you are",
  renameHint: "Click to rename",
  renameLabel: "Session name",
  /** Who can see the session: only you (V3-7). The pill is a status, not a control. */
  visibility: {
    onlyYou: "Only you",
    hint: "Only you can see this session",
  },
  archived: "Archived",
  /** The session is not (or no longer) in the project. */
  missing: {
    title: "This session no longer exists",
    body: "It may have been deleted or moved to another project.",
    toProject: "Go to project",
    closeTab: "Close tab",
  },
  /** The project's sessions did not load: nothing is known about this one yet. */
  loadFailed: {
    title: "Could not load this project's sessions",
    body: "Check your connection and try again.",
    retry: "Retry",
  },
  showDocument: "Show file",
  hideDocument: "Hide file",
  you: "You",
  assistant: "Bonzai",
  /** "You · 14:12": who said it and when. */
  meta: (who: string, time: string) => `${who} · ${time}`,
  menu: {
    label: "Actions for this session",
    model: "Model",
    /** A model picked here holds for this session on this computer (no server route stores it yet). */
    deviceOnly: "For this session, on this computer",
    noModels: "No models available",
    info: "Session info",
    visibility: "Visibility",
    /** Starts `/share`: the chosen notes go to the project's team knowledge. */
    share: "Share with team…",
  },
  info: {
    title: "Session info",
    status: "Status",
    model: "Model",
    started: "Started",
    updated: "Updated",
    tokens: "Tokens",
    group: "Group",
    noGroup: "No group",
    note: "Note",
    notePlaceholder: "A note for yourself",
    noteSaved: "Note saved",
    routine: "From routine",
    pause: "Pause",
    paused: "Routine paused",
    partOf: "Part of",
    subtasks: "Subtasks",
  },
  document: {
    /** The panel names what it shows as the tab and the list do (W6, review-d 13). */
    pill: "File",
    close: "Close",
    /** Footer of the panel: where the document lives in the project. */
    source: (path: string) => `Source: ${path}`,
    draft: "Draft",
    openBeside: "Open beside reply",
    opened: "Opened",
    openLabel: (title: string) => `${title} open beside the reply`,
    reveal: "Show in folder",
    reload: "Reload",
    label: "Opened file",
    types: {
      md: "Markdown",
      txt: "Text",
      csv: "CSV",
      json: "JSON",
      pdf: "PDF",
      docx: "Word",
      xlsx: "Excel",
      pptx: "PowerPoint",
      html: "Web page",
    },
    delivered: "What this session produced",
  },
  groupPlaceholder: "e.g. New clients",
  sources: {
    title: "Sources for this reply",
    subtitle: "See what Bonzai based this work on.",
    empty: "No sources were used for this session.",
    kinds: {
      file: "File",
      web: "Web page",
      brain: "Project",
    },
    /** The same word as the row's kind (slotronde, review-2 rij 6). */
    openDocument: "Open file",
    openPage: "Open web page",
    readFile: "Read in this session.",
    wroteFile: "Written or changed in this session.",
    searched: (query: string) => `Searched the web for ${query}.`,
    fromBrain: (brain: string | null) => (brain ? `From the project ${brain}.` : "From My agent."),
    webSearch: "Web search",
  },
  composer: {
    placeholder: "Ask a follow-up question…",
    plus: "Add",
    addFile: "Add file",
    useSkill: "Use skill",
    mention: "Add context with @",
    mentionTitle: "Files in this project",
    noFiles: "No files found",
    mentionHint: "Choose with ↑↓, add with ⏎",
    dictation: "Dictate",
    dictationLater: "Dictation will come later, possibly with a local model",
    /** A file that is too big to attach; `names` is a list of file names. */
    tooBig: (names: string) => `${names} is larger than 25 MB. Choose a smaller file.`,
  },
} as const;
