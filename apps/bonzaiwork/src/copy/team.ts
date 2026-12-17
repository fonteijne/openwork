import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE } from "./problems";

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
    waitingDone: "Afgevinkt, gaat zo naar het team",
    waitingOpen: "Weer open, gaat zo naar het team",
    sending: "Bezig met sturen naar het team",
    /** After the five seconds, once the team has it (A64). */
    doneForTeam: "Afgevinkt voor het team",
    reopenedForTeam: "Weer open voor het team",
    /** Closes the line that says why it did not go (A58). */
    dismiss: "Sluiten",
    undo: "Ongedaan maken",
    /** For assistive tech, on the button. */
    undoLabel: (text: string) => `Ongedaan maken: ${text}`,
    /**
     * What did not happen, said the way the user went (juistheid K4): ticked off (`done`) or opened again. With the
     * to-do's text where no row shows it (the toast), without it in the row itself; then why (`causes`).
     */
    failed: (done: boolean, cause: string, text: string | null) => {
      const what = done ? (text === null ? "Niet afgevinkt" : `'${text}' is niet afgevinkt`) : text === null ? "Niet weer open gezet" : `'${text}' is niet weer open gezet`;
      return `${what}: ${cause}`;
    },
    /** Why a tick did not go, per code (A59, A62, W10): the end of `failed`. A code without an entry keeps its sentence from `errors`. */
    causes: {
      offline: "geen verbinding met het team. Probeer het opnieuw als je weer online bent.",
      refused_secret: "in deze taak staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent de taak aan te passen.",
      refused_hidden_characters: "in deze taak staat een teken dat je niet ziet en dat BonzaiWork niet doorlaat. Vraag de agent de taak aan te passen.",
      refused_content: "in deze taak staat iets wat BonzaiWork zo niet naar het team stuurt. Vraag de agent de taak aan te passen.",
      refused: "BonzaiWork laat deze tekst niet door naar het team. Vraag de agent de taak aan te passen.",
      share_failed: "het lukte niet om dit naar het team te sturen. Probeer het opnieuw.",
      refused_too_large: "de takenlijst van het team is te groot om aan te passen. Vraag iemand van je team de lijst kleiner te maken.",
      refused_path: "deze takenlijst stuurt BonzaiWork niet naar het team. Vraag iemand van je team de taak bij het team aan te passen.",
    } satisfies Partial<Record<string, string>>,
    /** The team's to-do changed under the tick: which one, which way, and what to do (slotronde, review-2 rij 8; K4). */
    changed: (text: string, done: boolean) =>
      done
        ? `Niet afgevinkt: '${text}' is bij het team veranderd. Kijk in de lijst of de taak nog open staat.`
        : `Niet weer open gezet: '${text}' is bij het team veranderd. Kijk in de lijst of de taak nog afgevinkt staat.`,
    /** Locks, not failures (C5): what keeps it from going, with the button that helps beside it (slotronde, review-2 rij 9, 12). */
    authorMissing: (done: boolean) => `${done ? "Niet afgevinkt" : "Niet weer open gezet"}: je team ziet nog geen naam van je.`,
    noLayer: (project: string, done: boolean) => `${done ? "Niet afgevinkt" : "Niet weer open gezet"}: ${project} heeft geen ${TEAM_KNOWLEDGE} meer.`,
  },

  share: {
    action: "Delen met het team",
    /** The word beside the icon on a row (A63). */
    short: "Delen",
    actionLabel: (text: string) => `Delen met het team: ${text}`,
    done: "Gedeeld met het team",
    /** The confirmation shows the whole line as it goes (P9): where to, what, who sees it. */
    confirmTitle: (project: string) => `Delen met het team van ${project}?`,
    lineLabel: "De taak zoals het team hem krijgt",
    /**
     * The state under the line, as one whole (review-d 3, 4): where it goes and who sees it, how the team sees the
     * owner the line names (besluit C1; `owner` null: the line names none), and that it does not come back (C2).
     */
    confirmLine: (owner: { handle: string; name: string | null; you: boolean } | null) => {
      const who = owner === null ? "" : owner.you ? (owner.name ? ` Je team ziet ${owner.handle} als ${owner.name}.` : "") : ` Bij het team blijft ${owner.handle} de eigenaar van deze taak.`;
      return `Deze taak komt in de takenlijst van het team; iedereen in het team ziet hem. Uit je eigen lijst gaat hij weg.${who} Terughalen naar je eigen lijst kan niet; bij het team kun je de taak later aanpassen of afvinken.`;
    },
    /** The own to-do changed under the click: which one, and what to do (slotronde, review-2 rij 8). */
    changed: (text: string) => `Niet gedeeld: '${text}' is intussen veranderd. Bekijk de taak en deel opnieuw.`,
    /** No name for the team yet: a lock, with "Naam invullen" (slotronde, review-2 rij 9). */
    authorMissing: "Niet gedeeld: je team ziet nog geen naam van je.",
    /** A line that cannot go as it is (A60), and the title when the project lost its team knowledge (review-d 6). */
    noLayerTitle: (project: string) => `${project} heeft geen ${TEAM_KNOWLEDGE} meer`,
  },

  /**
   * A to-do the team's filter refuses, when sharing it (A60) or ticking it for the team (A59): the title of the chat
   * with the agent that changes it (the button is `askAgent`), and what the chat asks.
   */
  changeTodo: "Taak aanpassen",
  changeTodoPrompt: (text: string, action: "share" | "tick") =>
    action === "share"
      ? `Deze taak kan BonzaiWork zo niet met het team delen:\n\n${text}\n\nPas de taak in de eigen takenlijst van dit project aan, zodat ze wel gedeeld kan worden.`
      : `Deze taak van het team kan BonzaiWork niet afvinken, omdat er iets in staat wat zo niet naar het team gaat:\n\n${text}\n\nPas de taak in de takenlijst van het team aan, zodat ze het daarna wel kan.`,

  /**
   * One sentence per answer of the server that did not go ahead (uitwerking §2 and §3). The sentences that
   * depend on what the user did start with what did not happen (A62, W10): see `refused`.
   */
  errors: {
    todo_changed: "Deze taak is bij het team intussen veranderd. De lijst is bijgewerkt; kijk of hij nog open staat.",
    note_changed: "Iemand wijzigde deze notitie intussen. Er is niets teruggezet; bekijk eerst de nieuwste versie.",
    offline: "Geen verbinding met het team. Er is niets veranderd; probeer het opnieuw als je weer online bent.",
    /** One sentence for both places that ask (A61): the project has no team knowledge any more. */
    no_layer: `Dit project is niet meer verbonden met een team: het heeft geen ${TEAM_KNOWLEDGE}. Voeg die toe bij Instellingen › ${TEAM_KNOWLEDGE_TITLE} van het project.`,
    read_only: "Je mag niets naar het team van dit project sturen. De beheerder van het team kan dat aanzetten.",
    no_access: "BonzaiWork heeft geen toegang tot het team van dit project. De beheerder van het team kan je toegang geven.",
    refused_secret: "Niet gedeeld: in de tekst staat iets wat op een wachtwoord of sleutel lijkt. Haal het weg en probeer het opnieuw.",
    refused_hidden_characters: "Niet gedeeld: in de tekst staat een teken of witruimte die je niet ziet en die BonzaiWork niet doorlaat. Haal het weg en probeer het opnieuw.",
    refused_too_large: "Niet gedeeld: het bestand is te groot om met het team te delen.",
    refused_too_long: "Deze taak is te lang om als één regel te delen. Maak hem korter en probeer het opnieuw.",
    refused_content: "Niet gedeeld: er staat iets in wat BonzaiWork zo niet naar het team stuurt, zoals een plaatje, een ingesloten notitie, opmaak of code. Haal het weg en probeer het opnieuw.",
    not_open: "Een afgevinkte taak wordt niet gedeeld. Zet hem eerst weer open.",
    not_in_list: "Deze taak staat in een andere notitie, niet in de takenlijst van het project. Zo kan hij niet gedeeld worden.",
    refused_path: "Dit bestand stuurt BonzaiWork niet naar het team, dus dit kan hier niet. Vraag iemand van je team het bij het team aan te passen.",
    refused: "Niet gedeeld: BonzaiWork laat deze tekst niet door naar het team.",
    share_failed: "Het lukte niet om dit naar het team te sturen. Er is niets veranderd; probeer het opnieuw.",
    would_remove: "Vóór deze wijziging bestond de notitie nog niet. Terugzetten zou haar weghalen, en dat kan niet.",
    commit_not_found: "Deze wijziging staat niet meer in de geschiedenis van het team, of raakte deze notitie niet. Ververs de pagina en probeer het opnieuw.",
    nothing_to_restore: "Deze notitie staat al zo bij het team. Er is niets teruggezet.",
  },

  /**
   * The same answers, said per action (A59, A62, W10): what did not happen comes first, and what the user can do
   * there. A code without an entry here keeps its sentence from `errors`.
   */
  refused: {
    share: {
      offline: "Niet gedeeld: geen verbinding met het team. Probeer het opnieuw als je weer online bent.",
      refused_secret: "Niet gedeeld: in deze taak staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent de taak aan te passen.",
      refused_hidden_characters: "Niet gedeeld: in deze taak staat een teken dat je niet ziet en dat BonzaiWork niet doorlaat. Vraag de agent de taak aan te passen.",
      refused_content: "Niet gedeeld: in deze taak staat iets wat BonzaiWork zo niet naar het team stuurt. Vraag de agent de taak aan te passen.",
      refused: "Niet gedeeld: BonzaiWork laat deze tekst niet door naar het team. Vraag de agent de taak aan te passen.",
      refused_too_long: "Niet gedeeld: deze taak is te lang om als één regel te delen. Vraag de agent de taak korter te maken.",
      share_failed: "Niet gedeeld: het lukte niet om dit naar het team te sturen. Probeer het opnieuw.",
    },
    restore: {
      offline: "Niet teruggezet: geen verbinding met het team. Probeer het opnieuw als je weer online bent.",
      share_failed: "Niet teruggezet: het lukte niet om dit naar het team te sturen. Probeer het opnieuw.",
      refused_secret: "Niet teruggezet: in die versie staat iets wat op een wachtwoord of sleutel lijkt.",
    },
  } satisfies Record<"share" | "restore", Partial<Record<string, string>>>,

  retry: "Opnieuw proberen",
  /**
   * Before anything goes to the team without a name (A37, A46): the short sentence beside the button that fills it
   * in. The code `author_missing` has its sentence in `copy.errors.server`.
   */
  authorFirst: "Vul eerst je naam en e-mailadres in. Die ziet je team bij wat je deelt of terugzet.",
  authorAction: "Naam invullen",
  /** A to-do the team's filter refuses, when ticking or sharing it: a chat with the agent to change it (A59, A60). */
  askAgent: "Vraag de agent",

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
    body: "Het team krijgt de versie van vóór deze wijziging. Iedereen in het team ziet dat jij dit deed. Je kunt het later weer terugzetten.",
    /** The team's to-do list by its own name (A38, W7), and what happens to the own list (besluit C2). */
    todosTitle: "Takenlijst van het team terugzetten?",
    todosBody:
      "Het team krijgt de takenlijst van vóór deze wijziging: wat daarna is afgevinkt, gedeeld of weer geopend, staat weer zoals het toen stond. Een taak die je deelde, komt niet terug in je eigen lijst.",
    confirm: "Terugzetten voor het team",
    done: "Teruggezet voor het team",
    /** A change that made the note: going back would remove it (A36). Shown on the item itself, with a lock. */
    madeIt: "Deze wijziging maakte de notitie; terugzetten zou haar weghalen. Pas de notitie aan als je iets wilt weghalen.",
    /** The server refused for that reason (A36, review-c 9): a lock, not a failure, with what helps. */
    wouldRemove: (note: string) => `Niet teruggezet: ${note} bestond vóór deze wijziging nog niet. Wil je iets eruit halen, pas de notitie dan aan.`,
    /** After someone changed the note meanwhile (A35): the note by name, and the way to the newest version. */
    changed: (note: string) => `Niet teruggezet: iemand wijzigde ${note} intussen. Bekijk eerst de nieuwste versie.`,
    viewNewest: "Bekijk de nieuwste versie",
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
