import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "./problems";

/**
 * Copy for the new UI (global area). Same rules as src/copy.ts: English, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.global`.
 */
export const globalCopy = {
  /**
   * Meetings: recorded meetings with a report ("report") and a transcript (decision 3). A recorded meeting is a
   * "meeting" everywhere, also on its own page; "session" is a chat with the agent (W5).
   */
  recordings: {
    title: "Meetings",
    filtersLabel: "Filter meetings",
    filters: { all: "All", review: "To review", project: "By project" },
    noProject: "No project",
    participants: (count: number) => (count === 1 ? "1 participant" : `${count} participants`),
    status: { processing: "Processing", review: "To review", reviewed: "Reviewed", failed: "Processing failed" },
    empty: "No meetings yet",
    emptyBody: "Your meetings appear here with a report and transcript.",
    emptyProject: "No meetings in this project yet",
    emptyProjectBody: "Link a meeting to this project from Meetings.",
    noneToReview: "Everything is reviewed",
    noneToReviewBody: "New reports you still need to review appear here.",
    failed: "Could not load meetings",
    failedBody: "Check that Bonzai is still running and try again.",
    retry: "Retry",
    /** One line with the lock (P2, P4): what is not there yet, and who to ask. */
    locked: "Recording is not available in this version yet. Ask your administrator when it will be available.",
  },

  recording: {
    breadcrumb: "Meetings",
    tabsLabel: "Meeting sections",
    tabs: { report: "Report", transcript: "Transcript" },
    markReviewed: "Mark as reviewed",
    markedReviewed: "Marked as reviewed",
    markUnreviewed: "Review again",
    markedUnreviewed: "Marked for review",
    assignLabel: "Link to project",
    /** Visible before the picked project on the picker ("Project: Quotes 2026"). */
    assignPrefix: "Project:",
    archived: (name: string) => `${name} (archived)`,
    assignNone: "No project",
    assigned: (name: string) => `Linked to ${name}`,
    unassigned: "Unlinked from project",
    startSession: "Start a session about this meeting",
    startSessionNeedsProject: "Link the meeting to a project first",
    startSessionNeedsReport: "Wait for the report to be ready",
    startSessionBlocked: "This project cannot start sessions yet: enter an access code in Settings → Access",
    startSessionNeedsModel: "This project has no model yet: choose one in the project settings under Agent",
    startSessionArchived: "The linked project is archived: restore it or link the meeting to another project",
    /** A session about a meeting that did not start, with why (review-a 9). */
    startFailed: (reason: string) => `Could not start the session. ${reason}`,
    /** The title of a session about a meeting: "Meeting: …" unless the meeting's own title already says so. */
    sessionTitle: (title: string) => (/^(?:meeting|recording|opname)\b/i.test(title.trim()) ? title.trim() : `Meeting: ${title.trim()}`),
    /** The first message of a session started from a meeting; the report goes along as a Markdown file. */
    sessionPrompt: (title: string, date: string) => `The report from the meeting "${title}" (${date}) is attached. What are the most important next steps, and what should I pick up first?`,
    /** The attached report's file name. */
    reportFile: (title: string) => `report-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "meeting"}.md`,
    processing: "The report is being created",
    processingBody: "This usually takes a few minutes. The report will appear here automatically when it is ready.",
    failedTitle: "Processing this meeting failed",
    failedBody: "The report could not be created. Record the meeting again or ask your administrator for help.",
    noTranscript: "There is no transcript for this meeting yet.",
    transcriptLabel: "Transcript",
    notFound: "This meeting no longer exists",
    notFoundBody: "It may have been deleted. Go back to Meetings.",
    back: "Back to Meetings",
    loadFailed: "Could not load the meeting",
  },

  /** New project, sketch 05. */
  newProject: {
    /** The way in is "New project"; the action inside is "Create project" (A5, A70, W15). */
    title: "New project",
    name: "Project name",
    namePlaceholder: "e.g. Refresh the team setup",
    client: "Client",
    clientPlaceholder: "Search for a client",
    clientsLabel: "Known clients",
    // Who sees it and where it starts from: two things, each with its own name and one line (besluit C3).
    visibility: "Who can see this project",
    more: "More options",
    source: "Start from",
    cancel: "Cancel",
    /** Once the project stands (A1): closing leaves it as it is. */
    close: "Close",
    create: "Create project",
    creating: "Creating project…",
    created: "Project created",
    /** Made from a team: what came with it (A5, C2); an empty place was set up. */
    createdWithKnowledge: `Project created with ${TEAM_KNOWLEDGE}`,
    createdSetUp: `Project created, ${TEAM_KNOWLEDGE} set up`,
    /** Beside the button while the link that failed is still the one in the field (A3): only another link helps. */
    otherLink: "Test a different link first",
    /** What is fixed once the project stands, as plain text (A1). */
    fixed: { name: "Name", client: "Client" },
  },

  /** App settings (#/settings). */
  settings: {
    routines: "Routines",
    routinesBody: "Tasks your agent runs at set times, for all your projects",
    routinesOpen: "Open routines",
  },
} as const;
