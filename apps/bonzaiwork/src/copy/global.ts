/**
 * Copy for the new UI (global area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.global`.
 */
export const globalCopy = {
  /** Gesprekken: recorded meetings with a report ("verslag") and a transcript (decision 3). */
  // A recorded meeting is an "opname"; "gesprek" is a chat with the agent (W5).
  recordings: {
    title: "Opnames",
    filtersLabel: "Opnames filteren",
    filters: { all: "Alle", review: "Te controleren", project: "Per project" },
    noProject: "Geen project",
    participants: (count: number) => (count === 1 ? "1 deelnemer" : `${count} deelnemers`),
    status: { processing: "Wordt verwerkt", review: "Te controleren", reviewed: "Gecontroleerd", failed: "Verwerken mislukt" },
    empty: "Nog geen opnames",
    emptyBody: "Opgenomen gesprekken verschijnen hier met een verslag en het transcript.",
    emptyProject: "Nog geen opnames in dit project",
    emptyProjectBody: "Koppel een opname aan dit project vanuit Opnames.",
    noneToReview: "Alles is gecontroleerd",
    noneToReviewBody: "Nieuwe verslagen die je nog moet nakijken verschijnen hier.",
    failed: "Opnames laden lukt nu niet",
    failedBody: "Controleer of BonzaiWork nog draait en probeer het opnieuw.",
    retry: "Opnieuw proberen",
    /** P4: visible, with a lock, why, and where it changes. */
    locked: "Opnemen kan nog niet in deze versie",
    lockedBody: "Zodra je server opnames ondersteunt, zie je hier je opnames met verslag en transcript. Vraag je beheerder wanneer dit komt.",
  },

  recording: {
    breadcrumb: "Gesprekken",
    tabsLabel: "Onderdelen van het gesprek",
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
    startSession: "Start een sessie hierover",
    startSessionNeedsProject: "Koppel het gesprek eerst aan een project",
    startSessionNeedsReport: "Wacht tot het verslag klaar is",
    startSessionBlocked: "Dit project kan nog geen sessies starten: koppel eerst een key in Instellingen → Toegang",
    startSessionNeedsModel: "Dit project heeft nog geen model: kies er een in de projectinstellingen onder Agent",
    startSessionArchived: "Het gekoppelde project is gearchiveerd: zet het terug of koppel het gesprek aan een ander project",
    startFailed: "De sessie starten lukte niet.",
    /** "Gesprek: …" unless the meeting's own title already says so ("Gesprek met Sanne …"). */
    sessionTitle: (title: string) => (/^gesprek\b/i.test(title.trim()) ? title.trim() : `Gesprek: ${title.trim()}`),
    /** The first message of a session started from a recording; the report goes along as a Markdown file. */
    sessionPrompt: (title: string, date: string) => `Het verslag van het gesprek "${title}" (${date}) zit erbij. Wat zijn de belangrijkste vervolgstappen, en wat pak ik als eerste op?`,
    /** The attached report's file name. */
    reportFile: (title: string) => `verslag-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "gesprek"}.md`,
    processing: "Het verslag wordt gemaakt",
    processingBody: "Dit duurt meestal een paar minuten. Het verslag verschijnt hier vanzelf zodra het klaar is.",
    failedTitle: "Het verwerken van dit gesprek is mislukt",
    failedBody: "Het verslag kon niet worden gemaakt. Neem het gesprek opnieuw op of vraag je beheerder om hulp.",
    noTranscript: "Er is (nog) geen transcript voor dit gesprek.",
    transcriptLabel: "Transcript",
    notFound: "Dit gesprek bestaat niet meer",
    notFoundBody: "Het is misschien verwijderd. Ga terug naar Gesprekken.",
    back: "Naar Gesprekken",
    loadFailed: "Het gesprek laden lukt nu niet",
  },

  /** Projecten (#/projecten). */
  projects: {
    visibility: { private: "Alleen jij", team: "Projectteam" },
  },

  /** Nieuw project, sketch 05. */
  newProject: {
    eyebrow: "Projecten / Nieuw",
    title: "Maak een project aan",
    description: "Geef het project een naam. Je kunt het later delen met je team.",
    name: "Projectnaam",
    namePlaceholder: "Bijv. Werkplek vernieuwen",
    client: "Klant",
    clientPlaceholder: "Zoek een klant",
    clientsLabel: "Bekende klanten",
    // Who sees it and where it starts from: two things, each with its own name and one line (besluit C3).
    visibility: "Wie ziet dit project",
    private: "Alleen jij",
    team: "Met je team",
    teamLocked: "Een project met je team kan nog niet in deze versie. Je beheerder zet dit aan zodra de server het ondersteunt.",
    more: "Meer opties",
    source: "Begin vanuit",
    cancel: "Annuleren",
    /** Once the project stands (A1): closing leaves it as it is. */
    close: "Sluiten",
    create: "Project maken",
    creating: "Project maken…",
    created: "Project gemaakt",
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
