/**
 * The steps of a turn in plain Dutch (DESIGN.md C3, C4; werklijst B1.7): sentence first, past tense when done,
 * present tense while running. Engine tool names never reach the screen. Each entry is `[past, present]`, or a
 * function that gives both with the data in its place. Words from the woordenlijst: werkwijze (W19), koppelingen
 * (W20), je agent (W3), project (W2). Reached as `copy.tools`.
 */
type Tense = readonly [past: string, present: string];

export const toolsCopy = {
  builtIn: {
    browser_open: ["Opende de browser", "Opent de browser"],
    browser_act: ["Werkte in de browser", "Werkt in de browser"],
    browser_observe: ["Bekeek de webpagina", "Bekijkt de webpagina"],
    browser_extract: ["Haalde gegevens van de webpagina", "Haalt gegevens van de webpagina"],
    browser_tabs: ["Bekeek de tabbladen", "Bekijkt de tabbladen"],
    browser_handoff: ["Gaf de browser aan jou", "Geeft de browser aan jou"],
    openwork_gmail_draft: ["Maakte een concept in Gmail", "Maakt een concept in Gmail"],
    openwork_outlook_draft: ["Maakte een concept in Outlook", "Maakt een concept in Outlook"],
    openwork_drive_upload: ["Zette een bestand in Drive", "Zet een bestand in Drive"],
    openwork_execute: ["Werkte met je koppelingen", "Werkt met je koppelingen"],
    execute: ["Werkte met je koppelingen", "Werkt met je koppelingen"],
  } satisfies Record<string, Tense>,
  computer: ["Werkte op je computer", "Werkt op je computer"] satisfies Tense,
  drive: ["Werkte met bestanden in Drive", "Werkt met bestanden in Drive"] satisfies Tense,
  /** A connection's action from a Code Mode script: "Gebruikte Linear:" + the action. */
  usedService: (service: string): Tense => [`Gebruikte ${service}:`, `Gebruikt ${service}:`],
  /** "en 1 andere actie" after the first action of a script. */
  otherActions: (count: number) => (count === 0 ? "" : count === 1 ? " en 1 andere actie" : ` en ${count} andere acties`),
  searchedService: (service: string | null): Tense => (service ? [`Zocht in ${service} naar`, `Zoekt in ${service} naar`] : ["Zocht in je koppelingen naar", "Zoekt in je koppelingen naar"]),
  possibilities: "mogelijkheden",
  // The brains tools: another project, or the user's own agent.
  brainsList: ["Bekeek de andere projecten", "Bekijkt de andere projecten"] satisfies Tense,
  brainSearch: (project: string | null): Tense =>
    project ? [`Zocht in het project ${project} naar`, `Zoekt in het project ${project} naar`] : ["Zocht bij je agent naar", "Zoekt bij je agent naar"],
  /** After the note's name: where it was read. */
  brainWhere: (project: string | null) => (project ? ` in het project ${project}` : " bij je agent"),
  aNote: "een notitie",
  brainWrite: ["Schreef bij je agent:", "Schrijft bij je agent:"] satisfies Tense,
  preference: ["Stelde een voorkeur voor", "Stelt een voorkeur voor"] satisfies Tense,
  /** `brein_delen` (A45): an offer to share, never a tool name. A failure says so in its own words. */
  shareOffer: ["Stelde voor om te delen", "Stelt voor om te delen"] satisfies Tense,
  shareOfferFailed: "Voorstel om te delen niet gelukt",
  read: ["Las", "Leest"] satisfies Tense,
  aFile: "een bestand",
  write: ["Schreef", "Schrijft"] satisfies Tense,
  edit: ["Wijzigde", "Wijzigt"] satisfies Tense,
  files: (count: number) => `${count} bestanden`,
  someFiles: "bestanden",
  shell: ["Voerde uit:", "Voert uit:"] satisfies Tense,
  aCommand: "een opdracht",
  search: ["Zocht in bestanden naar", "Zoekt in bestanden naar"] satisfies Tense,
  text: "tekst",
  list: ["Bekeek", "Bekijkt"] satisfies Tense,
  projectFolder: "de projectmap",
  web: ["Opende", "Opent"] satisfies Tense,
  aWebPage: "een webpagina",
  webSearch: ["Zocht op het web naar", "Zoekt op het web naar"] satisfies Tense,
  information: "informatie",
  subtask: "Deeltaak:",
  subtaskStarted: "uitgezet",
  skill: ["Gebruikte de werkwijze", "Gebruikt de werkwijze"] satisfies Tense,
  other: ["Gebruikte een hulpmiddel", "Gebruikt een hulpmiddel"] satisfies Tense,
} as const;
