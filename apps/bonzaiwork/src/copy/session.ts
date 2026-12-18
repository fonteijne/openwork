/**
 * Copy for the new UI (session area). Same rules as src/copy.ts: English, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.session`.
 */

import type { Effort } from "~/backend/types";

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
  menu: {
    label: "Actions for this session",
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
    opened: "Opened in panel",
    openLabel: (title: string) => `${title} open beside the reply`,
    reveal: "Show in folder",
    reload: "Reload",
    label: "Opened file",
    closeTab: (title: string) => `Close ${title}`,
    /** The Browser tab (the browser in the app): its address bar and the page's name for assistive tech. */
    address: "Address",
    page: (title: string) => `Web page: ${title}`,
    resize: "Panel width",
    resizeHint: "Drag to change the width, double-click for the default",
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
    /** The chip of a web search under Worked (ui-v3 stap 4b). */
    webSearch: "Web search",
  },
  /** The model pill and its picker (design-system/components/ModelPicker, ui-v3 V3-8). */
  model: {
    auto: "Auto",
    /** The pill's name for assistive tech: "Model: Auto · Executor". */
    pill: (label: string) => `Model: ${label}`,
    autoDescription: "Bonzai models, from faster to smarter",
    /** Auto greyed out in the list: the key lacks some of the four (`missing` names them, or is null for all four). */
    autoOff: (missing: string | null) =>
      missing ? `Auto needs all four Bonzai models. Your Bonzai Key doesn't offer ${missing}.` : "Auto needs the four Bonzai models, and your Bonzai Key doesn't offer them.",
    models: "Models",
    back: "Back",
    search: "Search models",
    noMatch: "No models found",
    starred: "Starred",
    allModels: "All models",
    star: (name: string) => `Star ${name}`,
    unstar: (name: string) => `Remove the star from ${name}`,
    faster: "Faster",
    smarter: "Smarter",
    slider: "From faster to smarter",
    /** The slider of a model with levels: the effort dial (prototype `aria-label`). */
    effortSlider: "Effort level",
    /** Instead of the dial, for a model with fewer than two levels. */
    noDial: "This model has no effort levels to choose from.",
    /**
     * The levels LiteLLM can give a model (`supported_reasoning_efforts`), the same name and line for every model. The
     * axis of the dial shows its first and last.
     */
    efforts: {
      none: { label: "Off", description: "Answers right away, without thinking first." },
      minimal: { label: "Minimal", description: "Thinks very briefly." },
      low: { label: "Low", description: "Thinks briefly. Good for simple tasks." },
      medium: { label: "Medium", description: "Balances speed and care." },
      high: { label: "High", description: "Thinks longer for harder questions." },
      xhigh: { label: "Extra high", description: "Thinks much longer for complex work." },
      max: { label: "Max", description: "Thinks the most. The slowest and most thorough." },
    } satisfies Record<Effort, { label: string; description: string }>,
    /** In the order of BONZAI_STEPS (backend/models.ts). */
    steps: [
      { label: "Executor", description: "Fast and light, for quick questions, rewrites and simple tasks." },
      { label: "Analyst", description: "Strong at analysis, structuring and comparing sources." },
      { label: "Explorer", description: "Looks further: searches, reads and connects more before it answers." },
      { label: "Architect", description: "Deep reasoning and planning ahead, for complex decisions." },
    ],
  },
  /** Apps the prompt names, as chips on the composer bar (design-system/components/McpChip). */
  apps: {
    connected: (name: string) => `${name} is connected`,
    connecting: (name: string) => `${name} is connecting`,
    connectingShort: (name: string) => `${name}…`,
    signIn: (name: string) => `Sign in to ${name} in this project's connections`,
    off: (name: string) => `${name} is turned off in this project's connections`,
  },
  /** The turn rail at the right edge of the chat (prototype `.turn-rail`). */
  rail: {
    label: "Questions in this session",
    jump: (index: number, text: string) => `Question ${index}: ${text}`,
    untitled: (index: number) => `Question ${index}`,
  },
  /** The tray on top of the composer while the agent works (design-system/components/QueueTray). */
  queue: {
    label: "While your agent works",
    queue: "Queue",
    steps: "Steps",
    subagents: "Subagents",
    empty: "A message you send now waits here until your agent is done.",
    noSteps: "No steps yet",
    sendNow: "Send now",
    sendNowHint: "Your agent takes this into what it is doing now",
    edit: "Edit",
    remove: "Remove",
    collapse: "Collapse",
    expand: "Expand",
    open: "Open",
    /** The send button while the agent works. */
    add: "Add to queue",
  },
  composer: {
    placeholder: "Ask a follow-up, or type @ for context…",
    plus: "Add",
    addFile: "Add file",
    useSkill: "Use skill",
    mentionTitle: "Files in this project",
    noFiles: "No files found",
    mentionHint: "Choose with ↑↓, add with ⏎",
    dictation: "Dictate",
    dictationLater: "Dictation will come later, possibly with a local model",
    /** A file that is too big to attach; `names` is a list of file names. */
    tooBig: (names: string) => `${names} is larger than 25 MB. Choose a smaller file.`,
  },
} as const;
