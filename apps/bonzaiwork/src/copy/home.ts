/**
 * Copy for the new UI (home area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.home`.
 */
export const homeCopy = {
  /** `#/` (spec §10.3). */
  forYou: {
    title: "Voor jou",
    /** Next to the title: how many things wait (screen readers hear the sentence). */
    waitingCount: (count: number) => (count === 1 ? "1 wacht op jou" : `${count} wachten op jou`),
    placeholder: "Waar wil je aan werken?",
    projectPill: (name: string) => `Project: ${name}. Kies een ander project`,
    chooseProject: "Kies een project",
    searchProject: "Zoek een project",
    noProjectMatch: "Geen project met deze naam",
    current: "Gekozen",
    noProjects: "Een sessie hoort bij een project. Maak eerst een project aan.",
    newProject: "Nieuw project",
    startFailed: "De sessie kon niet starten.",
    /** The attention cards: the page is "Voor jou", so the section says what the cards are. */
    waiting: "Wacht op jou",
    busy: "Bezig",
    whileAway: "Terwijl je weg was",
    /** The day block: meetings, the to-dos for today, the agenda line, the next routine. */
    day: "Vandaag",
    tasksTitle: "Taken",
    tasksLate: (count: number) => `${count} te laat`,
    tasksToday: (count: number) => `${count} voor vandaag`,
    openTasks: "Naar Taken",
    attentionFailed: "Wat op je wacht laden lukt nu niet.",
    /** `/today` failed: the agent's sections are missing, not off. */
    agentFailed: "Je agent laden lukt nu niet: Start hier, je taken en je dag ontbreken.",
    /** The recent sessions failed: "Bezig" and "Terwijl je weg was" are missing. */
    recentFailed: "Je recente sessies laden lukt nu niet.",
    retry: "Opnieuw proberen",
  },

  /** `#/taken` (spec §10.3). */
  tasks: {
    title: "Taken",
    add: "Taak toevoegen",
    loadFailed: "Je taken laden lukt nu niet.",
    loading: "Taken laden",
    /** On a to-do in its bucket that is also the "Start hier" card. */
    startHere: "Start hier",
    /** The tooltip and reason on the locked "Taak toevoegen" (P4). */
    addLocked: "Nog niet in deze versie: werk BonzaiWork bij om taken toe te voegen.",
    retry: "Opnieuw proberen",
    nothingDated: "Geen taken met een datum in de komende 30 dagen.",
    emptyTitle: "Geen open taken",
    emptyBody: "Voeg een taak toe, of zet er een als checkbox in een brein: je agent vindt hem.",
    /** Open to-dos the view does not list (no date, or more than 30 days out). */
    undated: (count: number) => (count === 1 ? "1 taak zonder datum of verder weg staat in je breinen." : `${count} taken zonder datum of verder weg staan in je breinen.`),
    openAgent: "Agent openen",
    doneToday: "Klaar vandaag",
    reopen: (text: string) => `Weer openzetten: ${text}`,
    reopened: "Weer open",
    lateSuffix: "te laat",
    /** Agent off: an empty state that says where to turn it on (P4). */
    offTitle: "Je agent staat uit",
    offBody: "Taken komen uit je breinen en worden bijgehouden door je persoonlijke agent. Zet hem aan in Instellingen › Agent.",
    offAction: "Agent instellen",
    /** Turned off for this installation: the person cannot change it. */
    killedTitle: "Taken staan uit voor deze installatie",
    killedBody: "Je beheerder heeft de persoonlijke agent uitgezet. Daarom zijn hier geen taken te zien.",
    /** The server has no agent routes (live without them). */
    lockedTitle: "Taken kan nog niet in deze versie",
    lockedBody: "Deze server houdt nog geen taken bij. Werk BonzaiWork bij; daarna verschijnen je taken hier.",
    lockedReason: "Nog niet in deze versie",
  },
} as const;
