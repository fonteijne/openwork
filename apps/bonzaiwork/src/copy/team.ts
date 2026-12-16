/**
 * Copy for working with the team without a share card (fase 6): to-dos of the team, sharing an own
 * to-do, the two histories of a project and putting a note of the team back. Same rules as src/copy.ts:
 * Dutch, verb-first (C1), an action keeps its name (C2), plain words and never git (C3), errors say what
 * happened and what to do next (C6), sentence case (C7). Reached as `copy.team`.
 */
export const teamCopy = {
  /** Taken and Vandaag: the to-dos in two groups, by where they stand. */
  groups: { own: "Eigen taken", shared: "Taken van het team" },

  /** A to-do of the team waits five seconds before it goes (T1): the row says so and offers the way back. */
  tick: {
    waitingDone: "Afgevinkt · gaat zo naar het team",
    waitingOpen: "Weer open · gaat zo naar het team",
    sending: "Bezig met sturen naar het team",
    undo: "Ongedaan maken",
    /** For assistive tech, on the button. */
    undoLabel: (text: string) => `Ongedaan maken: ${text}`,
  },

  share: {
    action: "Delen met het team",
    actionLabel: (text: string) => `Delen met het team: ${text}`,
    done: "Gedeeld met het team",
    /** The confirmation shows the whole line as it goes (P9): where to, what, who sees it. */
    confirmTitle: (project: string) => `Delen met het team van ${project}?`,
    confirmState: "Deze regel komt in de takenlijst van het team; iedereen in het team ziet hem. Uit je eigen lijst gaat hij weg.",
    lineLabel: "De regel zoals het team hem krijgt",
    changed: "Deze taak is intussen veranderd. De lijst is bijgewerkt; bekijk hem en deel opnieuw.",
  },

  /** One sentence per answer of the server that did not go ahead (uitwerking §2 and §3). */
  errors: {
    todo_changed: "Deze taak is bij het team intussen veranderd. De lijst is bijgewerkt; kijk of hij nog open staat.",
    note_changed: "Iemand wijzigde deze notitie intussen. Er is niets teruggezet; bekijk eerst de nieuwste versie.",
    offline: "Geen verbinding met het team. Er is niets gestuurd; probeer het opnieuw als je weer online bent.",
    author_missing: "Vul eerst je naam en e-mailadres in bij Instellingen › Breinen. Die ziet je team bij wat je deelt.",
    no_layer: "Dit project heeft geen gedeelde laag. Voeg er een toe op het tabblad Brein van het project.",
    read_only: "Je mag niets naar het team van dit project sturen. Vraag de beheerder van het team dat aan te zetten.",
    no_access: "BonzaiWork heeft geen toegang tot het team van dit project. Vraag de beheerder of je toegang hebt.",
    refused_secret: "Niet gestuurd: in de tekst staat iets wat op een wachtwoord of sleutel lijkt. Haal het weg en probeer het opnieuw.",
    refused_hidden_characters: "Niet gestuurd: in de tekst staat een teken of witruimte die je niet ziet en die BonzaiWork niet doorlaat. Haal het weg en probeer het opnieuw.",
    refused_too_large: "Niet gestuurd: het bestand is te groot om met het team te delen.",
    refused_too_long: "Deze taak is te lang om als één regel te delen. Maak hem korter en probeer het opnieuw.",
    refused_content: "Niet gestuurd: er staat iets in wat BonzaiWork zo niet naar het team stuurt, zoals een plaatje, een ingesloten notitie, opmaak of code. Haal het weg en probeer het opnieuw.",
    not_open: "Een afgevinkte taak wordt niet gedeeld. Zet hem eerst weer open.",
    not_in_list: "Deze taak staat in een andere notitie, niet in de takenlijst van het project. Zo kan hij niet gedeeld worden.",
    refused_path: "Dit bestand stuurt BonzaiWork niet naar het team, dus dit kan hier niet. Vraag een collega het bij het team aan te passen.",
    refused: "Niet gestuurd: BonzaiWork laat deze tekst niet door naar het team.",
    share_failed: "Het lukte niet om dit naar het team te sturen. Er is niets veranderd; probeer het opnieuw.",
    would_remove: "Vóór deze wijziging bestond de notitie nog niet. Terugzetten zou haar weghalen, en dat kan niet.",
    commit_not_found: "Deze wijziging staat niet meer in de geschiedenis van het team, of raakte deze notitie niet. Ververs de pagina en probeer het opnieuw.",
    nothing_to_restore: "Deze notitie staat al zo bij het team. Er is niets teruggezet.",
  },

  /** The Brein tab of a project (H1): the own work in this project, and what the team has. */
  history: {
    // "Geschiedenis" for the notes: yours and the team's (W21).
    own: "Jouw geschiedenis",
    shared: "Geschiedenis van het team",
    you: "Jij",
  },

  /** Putting a note of the team back (H3): asked first, because the team gets it (P8, P9). */
  restore: {
    title: (note: string) => `${note} terugzetten voor het team?`,
    body: "Het team krijgt de versie van vóór deze wijziging. Iedereen in het team ziet dat jij dit deed.",
    confirm: "Terugzetten voor het team",
    done: "Teruggezet voor het team",
  },

  /** Updates (U1): what changed in the team's brain, also by the user. */
  updates: {
    mine: "Jij deelde dit met het team",
    theirs: (name: string) => `${name} deelde dit met het team`,
  },

  /** The quiet line under a turn in Mijn agent, when it has its own place online (C1): never "gedeeld". */
  turn: {
    saving: "Bezig met bewaren",
    saved: "Bewaard in je eigen opslag",
    pending: "Wordt bewaard zodra je weer online bent",
  },
} as const;
