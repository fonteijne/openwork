import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "./problems";

/**
 * Copy for the new UI (global area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.global`.
 */
export const globalCopy = {
  /**
   * Opnames: recorded meetings with a report ("verslag") and a transcript (decision 3). A recorded meeting is an
   * "opname" everywhere, also on its own page; "gesprek" is a chat with the agent (W5).
   */
  recordings: {
    title: "Opnames",
    filtersLabel: "Opnames filteren",
    filters: { all: "Alle", review: "Te controleren", project: "Per project" },
    noProject: "Geen project",
    participants: (count: number) => (count === 1 ? "1 deelnemer" : `${count} deelnemers`),
    status: { processing: "Wordt verwerkt", review: "Te controleren", reviewed: "Gecontroleerd", failed: "Verwerken mislukt" },
    empty: "Nog geen opnames",
    emptyBody: "Je opnames verschijnen hier met een verslag en het transcript.",
    emptyProject: "Nog geen opnames in dit project",
    emptyProjectBody: "Koppel een opname aan dit project vanuit Opnames.",
    noneToReview: "Alles is gecontroleerd",
    noneToReviewBody: "Nieuwe verslagen die je nog moet nakijken verschijnen hier.",
    failed: "Opnames laden lukt nu niet",
    failedBody: "Controleer of BonzaiWork nog draait en probeer het opnieuw.",
    retry: "Opnieuw proberen",
    /** One line with the lock (P2, P4): what is not there yet, and who to ask. */
    locked: "Opnemen kan nog niet in deze versie. Vraag je beheerder wanneer het komt.",
  },

  recording: {
    breadcrumb: "Opnames",
    tabsLabel: "Onderdelen van de opname",
    tabs: { report: "Verslag", transcript: "Transcript" },
    markReviewed: "Markeer als gecontroleerd",
    markedReviewed: "Gemarkeerd als gecontroleerd",
    markUnreviewed: "Toch nog controleren",
    markedUnreviewed: "Weer te controleren",
    assignLabel: "Koppel aan project",
    /** Visible before the picked project on the picker ("Project: Offertes 2026"). */
    assignPrefix: "Project:",
    archived: (name: string) => `${name} (gearchiveerd)`,
    assignNone: "Geen project",
    assigned: (name: string) => `Gekoppeld aan ${name}`,
    unassigned: "Losgekoppeld van het project",
    startSession: "Start een gesprek over deze opname",
    startSessionNeedsProject: "Koppel de opname eerst aan een project",
    startSessionNeedsReport: "Wacht tot het verslag klaar is",
    startSessionBlocked: "Dit project kan nog geen gesprekken starten: koppel eerst een toegangscode in Instellingen → Toegang",
    startSessionNeedsModel: "Dit project heeft nog geen model: kies er een in de projectinstellingen onder Agent",
    startSessionArchived: "Het gekoppelde project is gearchiveerd: zet het terug of koppel de opname aan een ander project",
    /** A chat about a recording that did not start, with why (review-a 9). */
    startFailed: (reason: string) => `Het gesprek starten lukte niet. ${reason}`,
    /** The title of a chat about a recording: "Opname: …" unless the recording's own title already says so. */
    sessionTitle: (title: string) => (/^opname\b/i.test(title.trim()) ? title.trim() : `Opname: ${title.trim()}`),
    /** The first message of a session started from a recording; the report goes along as a Markdown file. */
    sessionPrompt: (title: string, date: string) => `Het verslag van de opname "${title}" (${date}) zit erbij. Wat zijn de belangrijkste vervolgstappen, en wat pak ik als eerste op?`,
    /** The attached report's file name. */
    reportFile: (title: string) => `verslag-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "opname"}.md`,
    processing: "Het verslag wordt gemaakt",
    processingBody: "Dit duurt meestal een paar minuten. Het verslag verschijnt hier vanzelf zodra het klaar is.",
    failedTitle: "Het verwerken van deze opname is mislukt",
    failedBody: "Het verslag kon niet worden gemaakt. Neem de vergadering opnieuw op of vraag je beheerder om hulp.",
    noTranscript: "Er is (nog) geen transcript voor deze opname.",
    transcriptLabel: "Transcript",
    notFound: "Deze opname bestaat niet meer",
    notFoundBody: "Ze is misschien verwijderd. Ga terug naar Opnames.",
    back: "Naar Opnames",
    loadFailed: "De opname laden lukt nu niet",
  },

  /** Nieuw project, sketch 05. */
  newProject: {
    /** The way in is "Nieuw project"; the action inside is "Project maken" (A5, A70, W15). */
    title: "Nieuw project",
    name: "Projectnaam",
    namePlaceholder: "Bijv. Werkplek vernieuwen",
    client: "Klant",
    clientPlaceholder: "Zoek een klant",
    clientsLabel: "Bekende klanten",
    // Who sees it and where it starts from: two things, each with its own name and one line (besluit C3).
    visibility: "Wie ziet dit project",
    more: "Meer opties",
    source: "Begin vanuit",
    cancel: "Annuleren",
    /** Once the project stands (A1): closing leaves it as it is. */
    close: "Sluiten",
    create: "Project maken",
    creating: "Project maken…",
    created: "Project gemaakt",
    /** Made from a team: what came with it (A5, C2); an empty place was set up. */
    createdWithKnowledge: `Project gemaakt, met ${TEAM_KNOWLEDGE}`,
    createdSetUp: `Project gemaakt, ${TEAM_KNOWLEDGE} ingericht`,
    /** After a failed fetch the project stood: the next try only fetched. */
    fetched: `${TEAM_KNOWLEDGE_TITLE} opgehaald`,
    /** Beside the button while the link that failed is still the one in the field (A3): only another link helps. */
    otherLink: "Test eerst een andere link",
    /** What is fixed once the project stands, as plain text (A1). */
    fixed: { name: "Naam", client: "Klant" },
  },

  /** App-instellingen (#/instellingen). */
  settings: {
    routines: "Routines",
    routinesBody: "Taken die je agent vast op een tijdstip uitvoert, voor al je projecten",
    routinesOpen: "Routines openen",
  },
} as const;
