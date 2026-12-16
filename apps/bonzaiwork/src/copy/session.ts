/**
 * Copy for the new UI (session area). Same rules as src/copy.ts: Dutch, verb-first (C1), an action keeps
 * its name (C2), no vendor/workspace/MCP words (C3), errors give direction (C6), sentence case (C7).
 * Reached as `copy.ui2.session`.
 */
import { FROM_TEAM_READ_ONLY } from "./problems";

export const sessionCopy = {
  untitled: "Nieuwe sessie",
  breadcrumb: "Waar je bent",
  renameHint: "Dubbelklik om de naam te wijzigen",
  renameLabel: "Naam van de sessie",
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
    title: "Deze sessie bestaat niet meer",
    body: "Misschien is ze verwijderd of naar een ander project verplaatst.",
    toProject: "Naar het project",
    closeTab: "Tab sluiten",
  },
  /** The project's sessions did not load: nothing is known about this one yet. */
  loadFailed: {
    title: "De sessies van dit project konden niet laden",
    body: "Controleer de verbinding en probeer het opnieuw.",
    retry: "Opnieuw proberen",
  },
  tabs: {
    label: "Onderdelen van de sessie",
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
    label: "Sessieacties",
    model: "Model",
    agent: "Werkwijze",
    runMode: "Uitvoermodus",
    runModeProject: "Geldt voor het hele project",
    runModeChanged: (mode: string) => `Uitvoermodus voor het hele project: ${mode}`,
    runModeLocked: "Uitvoermodus kun je hier niet wijzigen.",
    /** Model and werkwijze picked here hold for this session on this device (no server route stores them yet). */
    deviceOnly: "Voor deze sessie, op dit apparaat",
    noModels: "Geen modellen beschikbaar",
    info: "Sessie-info",
  },
  info: {
    title: "Sessie-info",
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
    delivered: "Wat deze sessie opleverde",
  },
  groupPlaceholder: "Bijv. Nieuwe klanten",
  sources: {
    title: "Bronnen bij dit antwoord",
    subtitle: "Bekijk waarop Bonzai de uitwerking heeft gebaseerd.",
    empty: "Bij deze sessie zijn geen bronnen gebruikt.",
    kinds: {
      file: "Projectdocument",
      web: "Webpagina",
      brain: "Brein",
    },
    openDocument: "Open document",
    openPage: "Open webpagina",
    readFile: "Gelezen in deze sessie.",
    wroteFile: "Geschreven of aangepast in deze sessie.",
    searched: (query: string) => `Gezocht op het web naar ${query}.`,
    fromBrain: (brain: string | null) => (brain ? `Uit het brein ${brain}.` : "Uit je persoonlijke brein."),
    webSearch: "Zoekopdracht op het web",
  },
  composer: {
    placeholder: "Stel een vervolgvraag…",
    plus: "Toevoegen",
    addFile: "Bestand toevoegen",
    useSkill: "Skill gebruiken",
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
