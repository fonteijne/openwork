/**
 * Copy for the new UI (session area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.session`.
 */
import { FROM_TEAM_READ_ONLY } from "./problems";

export const sessionCopy = {
  untitled: "Nieuw gesprek",
  breadcrumb: "Waar je bent",
  renameHint: "Dubbelklik om de naam te wijzigen",
  renameLabel: "Naam van het gesprek",
  /** Who can see the session: the project's visibility; the chip opens the Leden tab. */
  visibility: {
    private: "Alleen jij",
    team: "Projectteam",
    hint: "Wie dit kan zien: bekijk de leden van het project",
  },
  archived: "Gearchiveerd",
  unarchive: "Terugzetten",
  /** The session is not (or no longer) in the project. */
  missing: {
    title: "Dit gesprek bestaat niet meer",
    body: "Misschien is ze verwijderd of naar een ander project verplaatst.",
    toProject: "Naar het project",
    closeTab: "Tab sluiten",
  },
  /** The project's sessions did not load: nothing is known about this one yet. */
  loadFailed: {
    title: "De gesprekken van dit project konden niet laden",
    body: "Controleer de verbinding en probeer het opnieuw.",
    retry: "Opnieuw proberen",
  },
  tabs: {
    label: "Onderdelen van het gesprek",
    answer: "Antwoord",
    sources: "Bronnen",
  },
  showDocument: "Toon document",
  hideDocument: "Verberg document",
  you: "Jij",
  assistant: "Bonzai",
  /** "Jij · 14:12": who said it and when. */
  meta: (who: string, time: string) => `${who} · ${time}`,
  menu: {
    label: "Acties voor dit gesprek",
    model: "Model",
    agent: "Werkwijze",
    runMode: "Uitvoermodus",
    runModeProject: "Geldt voor het hele project",
    runModeChanged: (mode: string) => `Uitvoermodus voor het hele project: ${mode}`,
    runModeLocked: "Uitvoermodus kun je hier niet wijzigen.",
    /** Model and werkwijze picked here hold for this session on this device (no server route stores them yet). */
    deviceOnly: "Voor dit gesprek, op dit apparaat",
    noModels: "Geen modellen beschikbaar",
    info: "Over dit gesprek",
  },
  info: {
    title: "Over dit gesprek",
    status: "Status",
    model: "Model",
    started: "Gestart",
    updated: "Bijgewerkt",
    tokens: "Tokens",
    group: "Groep",
    noGroup: "Geen groep",
    note: "Notitie",
    notePlaceholder: "Een notitie voor jezelf",
    noteSaved: "Notitie bewaard",
    routine: "Uit routine",
    pause: "Pauzeren",
    paused: "Routine gepauzeerd",
    partOf: "Hoort bij",
    subtasks: "Deeltaken",
  },
  document: {
    pill: "Document",
    close: "Sluit",
    /** Footer of the panel: where the document lives in the project. */
    source: (path: string) => `Bron: ${path}`,
    /** A file of the team: read only, never its folder in the project (A15). */
    sourceTeam: FROM_TEAM_READ_ONLY,
    draft: "Concept",
    openBeside: "Open naast antwoord",
    opened: "Geopend",
    openLabel: (title: string) => `${title} openen naast het antwoord`,
    reveal: "Tonen in map",
    reload: "Opnieuw laden",
    label: "Geopend document",
    types: {
      md: "Markdown",
      txt: "Tekst",
      csv: "CSV",
      json: "JSON",
      pdf: "PDF",
      docx: "Word",
      xlsx: "Excel",
      pptx: "PowerPoint",
      html: "Webpagina",
    },
    delivered: "Wat dit gesprek opleverde",
  },
  groupPlaceholder: "Bijv. Nieuwe klanten",
  sources: {
    title: "Bronnen bij dit antwoord",
    subtitle: "Bekijk waarop Bonzai de uitwerking heeft gebaseerd.",
    empty: "Bij dit gesprek zijn geen bronnen gebruikt.",
    kinds: {
      file: "Bestand",
      web: "Webpagina",
      brain: "Project",
    },
    openDocument: "Open notitie",
    openPage: "Open webpagina",
    readFile: "Gelezen in dit gesprek.",
    wroteFile: "Geschreven of aangepast in dit gesprek.",
    searched: (query: string) => `Gezocht op het web naar ${query}.`,
    fromBrain: (brain: string | null) => (brain ? `Uit het project ${brain}.` : "Uit Mijn agent."),
    webSearch: "Zoekopdracht op het web",
  },
  composer: {
    placeholder: "Stel een vervolgvraag…",
    plus: "Toevoegen",
    addFile: "Bestand toevoegen",
    useSkill: "Werkwijze gebruiken",
    mention: "Voeg context toe met @",
    mentionTitle: "Bestanden in dit project",
    noFiles: "Geen bestanden gevonden",
    mentionHint: "Kies met ↑↓, voeg toe met ⏎",
    dictation: "Dicteren",
    dictationLater: "Dicteren komt later, eventueel met een lokaal model",
    /** A file that is too big to attach; `names` is a list of file names. */
    tooBig: (names: string) => `${names} is groter dan 25 MB. Kies een kleiner bestand.`,
  },
} as const;
