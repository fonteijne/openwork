/**
 * All user-facing copy (Dutch), in one place so a later i18n pass has one
 * source. DESIGN.md: verb-first labels (C1), an action keeps its name (C2),
 * people manage "projecten" and "connecties", not workspaces or MCP (C3),
 * errors say what happened and what to do next (C6), sentence case (C7).
 */
import { PROJECT_FOLDER_NAME_MAX } from "@bonzaiwork/policy";

import type { ChatErrorKind, HistoryKind, ProjectIcon, ShareProposal } from "./backend/types";
import { globalCopy } from "./copy/global";
import { homeCopy } from "./copy/home";
import { projectCopy } from "./copy/project";
import { sessionCopy } from "./copy/session";
import { shellCopy } from "./copy/shell";
import { TEAM_KNOWLEDGE, TEAM_KNOWLEDGE_TITLE, problemCopy } from "./copy/problems";
import { teamCopy } from "./copy/team";
import { serverErrorCopy } from "./copy/server";
import { startersCopy } from "./copy/starters";
import { toolsCopy } from "./copy/tools";

/** A command with all its names: "/delen of /share" (A26). One function for every place that shows it. */
const commandNames = (names: readonly string[]) => names.map((name) => `/${name}`).join(" of ");

/** What a share problem names: the note as it reads in a sentence (null: none), and who changed it before. */
export type ShareProblemData = { note: string | null; by: string | null };

/** "De planner", "De planner en Een collega", "De planner, Een collega en Jij". */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} en ${names.at(-1) ?? ""}`;
}

const PROJECT_REMOVE_BODY = "De map en alle bestanden blijven op je computer staan. Gesprekken en routines van dit project zie je hier niet meer.";

export const copy = {
  appName: "BonzaiWork",

  /** Moments and durations in words (lib/format.ts, routines/grouping.ts; laatste ronde, review-2 rij 7, 8). */
  time: {
    justNow: "zojuist",
    /** "vandaag 09:00": a moment near now, with its time. */
    today: (time: string) => `vandaag ${time}`,
    tomorrow: (time: string) => `morgen ${time}`,
    yesterday: (time: string) => `gisteren ${time}`,
    /** "vandaag om 09:00": when a routine ran or runs. */
    todayAt: (time: string) => `vandaag om ${time}`,
    tomorrowAt: (time: string) => `morgen om ${time}`,
    yesterdayAt: (time: string) => `gisteren om ${time}`,
    dateAt: (date: string, time: string) => `${date} om ${time}`,
    /** A duration: "8 s", "1 min 19 s", "2 u 5 min". */
    seconds: (seconds: number) => `${seconds} s`,
    minutes: (minutes: number, seconds: number) => (seconds ? `${minutes} min ${seconds} s` : `${minutes} min`),
    hours: (hours: number, minutes: number) => (minutes ? `${hours} u ${minutes} min` : `${hours} u`),
  },

  boot: {
    connecting: "Verbinden met je werkplek",
    unavailable: "De lokale server reageert niet",
    retry: "Opnieuw proberen",
    demoBadge: "Demo",
    demoHint: "Voorbeeldgegevens in deze browser. Er gaat niets naar een server.",
    engineStarting: "De AI-engine start op. De eerste keer duurt dat even.",
  },

  nav: {
    projects: "Projecten",
    search: "Zoeken",
    searchHint: "Zoek projecten, gesprekken en acties",
    back: "Terug",
  },

  // Voor jou (brief §5): the first screen. No sentences that explain the interface (P1).
  home: {
    more: (count: number) => `Nog ${count}`,
    stop: "Stoppen",
    /** The name of "Stoppen" for assistive tech: which chat it stops (review-d 1). */
    stopLabel: (title: string) => `Stoppen: ${title}`,
    since: (time: string) => `sinds ${time}`,
    allSeen: "Alles gezien",
    nextRoutine: (when: string) => `Volgende routine ${when}`,
    nothingWaiting: "Niets wacht op je",
    nothingWaitingNext: (when: string) => `Niets wacht op je · volgende routine ${when}`,
    /** The agent wants to read another brain (brains plan §5.2); the engine names no file. */
    brainRead: "Een ander project lezen",
    openRoutine: "Routine openen",
    /** The way to the brain that stopped: the team knowledge of a project, or Mijn agent (W1, W3). */
    openBrain: `${TEAM_KNOWLEDGE_TITLE} openen`,
    openPersonal: "Mijn agent openen",
    yourBrain: "Mijn agent",
    /** Under a routine run: a chat exists to open. */
    routineChat: "routine",
    /** A brain changed by a colleague: "Een collega: Kortingsbeleid bijgewerkt". */
    brainChange: (author: string, title: string) => `${author}: ${title}`,
    /** Toast after "Opnieuw" on a failed chat (C2). */
    retried: "Opnieuw gestart",
    /** Toast after "Nu uitvoeren" on a routine (C2). */
    routineStarted: "Gestart",
    conflictFiles: (count: number) => (count === 1 ? "1 notitie" : `${count} notities`),
    /** Spoken once when a chat leaves Bezig (a hidden live region). */
    busyEnded: (title: string, status: "idle" | "waiting" | "failed") => (status === "waiting" ? `${title} wacht op jou` : status === "failed" ? `${title} is mislukt` : `${title} is klaar`),
    busyNow: "Bezig",
    stopped: "Gestopt",
  },

  // The personal agent on Voor jou and Taken (docs/bonzaiwork/persoonlijke-agent-plan.md).
  today: {
    startHere: "Start hier",
    start: "Start",
    started: "Gestart",
    /** Ticking a to-do: one word everywhere (A56, W9). */
    done: "Afvinken",
    doneToast: "Afgevinkt",
    /**
     * The state line of "Start hier" in one sentence (B1.6): where it stands, whether it is a to-do of the team
     * (ticking it goes to the team, A56), why this one, and when it is due.
     */
    startState: (where: string, team: boolean, why: string, due: string | null) =>
      [team ? `${where}, taak van het team` : where, why, due].filter((part) => part !== null).join(" · "),
    notNow: "Niet nu",
    nothingOpen: "Geen open taken voor jou",
    firstStep: (step: string) => `Eerste stap: ${step}`,
    /** Why this to-do, when the agent wrote no sentence of its own. */
    reasons: {
      chosen: "Gisteren zelf gekozen",
      overdue: "Te laat",
      today: "Moet vandaag",
      waiting_due: "Je wacht hierop en de datum is voorbij",
      plan: "Uit je dagplan",
      soon: "Deze week",
      oldest: "Staat het langst open",
    },
    due: (date: string) => `vóór ${date}`,
    waitingUntil: (date: string) => `wacht tot ${date}`,
    parked: (count: number) => (count === 1 ? "1 geparkeerd" : `${count} geparkeerd`),
    noKey: "Dit project heeft nog geen toegangscode of model; koppel er een om te starten.",
    focus: (title: string) => `Je was bezig met ${title}`,
    focusStop: "Stoppen",
    focusStopped: "Gestopt",
    park: "Parkeren",
    parkedToast: "Geparkeerd",
    parkTitle: "Gedachte parkeren",
    parkPlaceholder: "Wat schiet je te binnen?",
    parkRequired: "Schrijf eerst wat je wilt parkeren.",
    parkOff: "Zet eerst je agent aan (Instellingen › Voor jou en Taken) om gedachten te parkeren.",
    /** The ticked to-dos of today (W9), on Vandaag and on Taken; the count follows in the same line. */
    doneToday: (count: number) => `Afgevinkt vandaag · ${count}`,
    focusMinutes: (minutes: number) => (minutes < 1 ? "net begonnen" : minutes === 1 ? "1 minuut" : `${minutes} minuten`),
    focusBreak: "tijd voor een pauze",
    /** Past a block of work (B1.6). */
    focusOver: (minutes: number) => `${minutes === 1 ? "1 minuut" : `${minutes} minuten`} · tijd voor een pauze`,
    sentToday: (count: number) => `Vandaag verstuurd · ${count}`,
    sentTo: (source: string, name: string) => `${source} aan ${name}`,
    close: {
      title: "Dag afsluiten",
      /** The card's state line in one place (B1.6). */
      state: (done: number, carries: number) =>
        `${done === 0 ? "Niets afgevinkt" : done === 1 ? "1 taak afgevinkt" : `${done} taken afgevinkt`} · ${carries === 0 ? "niets schuift door" : carries === 1 ? "1 schuift door naar morgen" : `${carries} schuiven door naar morgen`}`,
      tomorrow: "Morgen begin je met",
      button: "Dag afsluiten",
      closed: "Dag afgesloten",
    },
    addTodo: "Taak toevoegen",
    added: "Toegevoegd",
    add: {
      what: "Wat moet er gebeuren?",
      brain: "Project",
      personalBrain: "Mijn agent",
      date: "Datum",
      save: "Toevoegen",
      required: "Schrijf wat er moet gebeuren.",
    },
    plan: {
      title: (count: number) => (count === 1 ? "Dagplan · 1 blok" : `Dagplan · ${count} blokken`),
      approve: "Goedkeuren",
      waiting: "wacht op jou",
      approved: "Goedgekeurd",
      drop: "Weggooien",
      dropped: "Weggegooid",
      block: (start: string, end: string) => `${start}–${end}`,
    },
    cleanup: {
      line: (count: number, brain: string) => (count === 1 ? `1 taak in ${brain} staat nog als gewone tekst` : `${count} taken in ${brain} staan nog als gewone tekst`),
      start: "Opruimen",
    },
    buckets: { late: "Te laat", today: "Vandaag", week: "Deze week", later: "Later" },
    allDay: "hele dag",
    checkOff: (text: string) => `Afvinken: ${text}`,
    message: {
      mail: "Mail",
      from: (name: string) => `van ${name}`,
      /** The state line of a card with a reply: action, data, risk (P9). */
      sendsMail: (name: string) => `Stuurt dit antwoord per mail aan ${name} · niet terug te halen`,
      reply: "Jouw antwoord",
      review: "Antwoord bekijken",
      send: "Versturen",
      sent: "Verstuurd",
      later: "Later",
      laterToast: "Morgen weer",
      /** For a card with a reply: the person answered it themselves, outside BonzaiWork, or has no answer to give. */
      handled: "Afgehandeld",
      seen: "Gelezen",
      open: "Openen in Outlook",
    },
    meeting: {
      label: "Afspraak begint zo",
      prep: "Voorbereiding",
      startsIn: (minutes: number) => (minutes <= 0 ? "is begonnen" : minutes === 1 ? "over 1 minuut" : `over ${minutes} minuten`),
      seen: "Gezien",
      open: "Openen in Outlook",
      with: (name: string) => `van ${name}`,
    },
    commitment: {
      mine: (person: string | null) => (person ? `Jij beloofde dit aan ${person}` : "Jij beloofde dit"),
      theirs: (person: string | null) => (person ? `${person} beloofde je dit` : "Dit is je beloofd"),
      label: "Belofte gevonden",
      add: "Toevoegen",
      added: "Toegevoegd",
      ignore: "Negeren",
      source: { mail: "uit mail", notes: "uit je notities" },
    },
    settings: {
      group: "Voor jou en Taken",
      enable: "Je agent werkt op Voor jou en Taken",
      onPage: "Taken, mail en de dagelijkse rondes",
      killed: "Uitgezet door je beheerder; alleen die kan het aanzetten.",
      unavailable: "Nog niet in deze versie · werk BonzaiWork bij",
      sources: "Koppelingen",
      calendar: "Outlook-agenda",
      mail: "Outlook-mail",
      states: { off: "Uit", ok: "Werkt", not_configured: "Nog niet ingesteld", error: "Werkt niet" },
      test: "Koppelingen testen",
      tested: "Getest",
      ms365Command: "Opdracht of adres voor Microsoft 365",
      ms365Placeholder: "Opdracht die de server start, of het adres van een server die al draait",
      commandEmpty: "Niet ingesteld",
      model: "Model voor de rondes",
      modelRequired: "Vul de naam van een model in.",
      handle: "Je @naam in taken",
      handleFound: (names: string) => `Herkend als ${names}`,
      handleEmpty: "Uit team.md of je naam",
      hours: "Werktijd",
      hoursValue: (start: number, end: number) => `${start}:00–${end}:00`,
      rounds: "Rondes",
      next: (when: string) => `Volgende ${when}`,
      paused: "Gepauzeerd",
      runNow: "Nu uitvoeren",
      ran: "Gestart",
      sendRule: "De agent leest alleen. Versturen doe jij, met één klik op de kaart.",
    },
  },

  // The shell (brief §4): sidebar, bottom tab bar, help menu, shortcuts.
  shell: {
    today: "Voor jou",
    routines: "Routines",
    /** Mijn agent: one name for its two pages (besluit C5, W3). */
    brain: "Mijn agent",
    settings: "Instellingen",
    allProjects: "Alle projecten",
    newProject: "Nieuw project",
    status: {
      locked: "Geen toegangscode",
      idle: "Klaar",
      /** The sidebar's short form: the project name keeps its room in the 256px column. */
      waitingShort: "Wacht",
    },
    shortcutsTitle: "Sneltoetsen",
    feedback: "Feedback sturen",
    version: (app: string) => `Versie ${app}`,
    /** The version with the server's and the engine's (B1.6): one line in the menu. */
    versionLine: (app: string, detail: string) => (detail ? `Versie ${app} · ${detail}` : `Versie ${app}`),
    versions: (server: string | null, engine: string | null) => [server ? `server ${server}` : null, engine ? `engine ${engine}` : null].filter(Boolean).join(" · "),
    engine: {
      ready: "Engine klaar",
      starting: "Engine start op",
      failed: "Engine gestopt",
      /** The menu item to start it again (B1.6). */
      failedRetry: "Engine gestopt · Opnieuw proberen",
    },
    switchProject: "Project wisselen",
    notFoundTitle: "Deze pagina bestaat niet",
    /** What happened, under the bar's title; the action says where to go (C6, P2: not the title twice). */
    notFoundBody: "Deze link klopt niet meer",
    notFoundAction: "Naar Voor jou",
    shortcuts: {
      home: "Voor jou",
      search: "Zoeken",
      newChat: "Nieuw gesprek",
      newProject: "Nieuw project",
      switchProject: "Project wisselen",
      project: (slot: number) => `Vastgezet project ${slot}`,
      projects: "Vastgezet project 1 tot en met 9",
      sidebar: "Zijbalk in- of uitklappen",
      settings: "Instellingen",
      back: "Terug",
      forward: "Vooruit",
      shortcuts: "Sneltoetsen tonen",
      seenAll: "Alles gezien",
      park: "Gedachte parkeren",
      cardKeys: "⏎ · esc · 1–9",
      cardOnly: "Alleen op de gefocuste kaart",
    },
    appSettingsGroups: {
      toegang: "Toegang",
      weergave: "Weergave",
      agent: "Voor jou en Taken",
      breinen: "Mijn agent",
      alle: "Alle projecten",
      technisch: "Technisch",
    },
  },

  // A project as a container with tabs (brief §6).
  project: {
    tabs: {
      // A chat is a "gesprek", a recorded meeting an "opname" (W5).
      sessions: "Gesprekken",
      recordings: "Opnames",
      files: "Bestanden",
      updates: "Updates",
      members: "Leden",
      links: "Links",
      settings: "Instellingen",
      // The v1 tab names, still used by rows that point at the old tabs.
      work: "Werk",
      routines: "Routines",
      brain: TEAM_KNOWLEDGE_TITLE,
    },
    tabsLabel: "Projectonderdelen",
    forYou: "Voor jou",
    upload: "Uploaden",
    showFolder: "Map tonen",
    filesEmpty: "Nog geen bestanden in dit project",
    changed: (when: string) => `Gewijzigd ${when}`,
    notFound: "Dit project bestaat niet meer",
    notFoundAction: "Alle projecten",
    settingsGroups: {
      project: "Project",
      agent: "Agent",
      toegang: "Toegang",
      brein: TEAM_KNOWLEDGE_TITLE,
      technisch: "Technisch",
    },
    work: {
      routineChat: "Routine",
    },
    files: {
      label: "Bestanden in dit project",
      folderRoot: "Projectmap",
      uploading: "Uploaden…",
      uploaded: (count: number) => (count === 1 ? "1 bestand geüpload" : `${count} bestanden geüpload`),
    },
    reader: {
      noPreview: (size: string | null) => `Voor dit bestand is geen voorbeeld beschikbaar${size ? ` (${size})` : ""}.`,
    },
    details: {
      usageTokens: (input: string, output: string) => `${input} in · ${output} uit`,
      reveal: "Tonen in map",
    },
  },

  // Cards in "Voor jou", one per kind (brief §5, T4, P9).
  attention: {
    /** The state line of a preference card on Voor jou (B1.6): what kind, why, when. */
    proposalState: (kind: string, reason: string | null, when: string) => [kind, reason, when].filter((part) => part !== null).join(" · "),
    openChat: "Gesprek openen",
    more: (count: number) => `Nog ${count}`,
    permission: {
      allow: "Toestaan",
      always: "Altijd in dit project",
      deny: "Weigeren",
      allowed: "Toegestaan",
      denied: "Geweigerd",
      reversible: "ongedaan te maken",
      notReversible: "niet ongedaan te maken",
    },
    question: {
      answer: "Beantwoorden",
      answered: "Beantwoord",
    },
    chatFailed: {
      title: (reason: string) => `Mislukt: ${reason}`,
      retry: "Opnieuw proberen",
      /** The failure in the user's words after "Mislukt: " (T2, C6); never a vendor name (C3). */
      reason: {
        key_missing: "dit project heeft nog geen toegangscode",
        key_rejected: "de toegangscode van dit project is geweigerd",
        budget_exceeded: "het budget van de toegangscode is op",
        rate_limited: "te veel verzoeken tegelijk",
        litellm_unreachable: "de AI-dienst is niet bereikbaar",
        model_unavailable: "het model is niet beschikbaar voor deze toegangscode",
        unknown: "het antwoord is mislukt",
      } satisfies Record<ChatErrorKind, string>,
      /** The fix next to "Opnieuw", where one exists (C6: what happened + the next action). */
      fix: {
        key_missing: "Toegangscode koppelen",
        key_rejected: "Toegangscode vervangen",
        budget_exceeded: "Toegangscode bekijken",
        model_unavailable: "Ander model kiezen",
        rate_limited: null,
        litellm_unreachable: null,
        unknown: null,
      } satisfies Record<ChatErrorKind, string | null>,
    },
    routine: {
      attention: "Heeft aandacht nodig",
      missed: (time: string) => `De app was dicht om ${time}`,
      failed: "Mislukt",
      runNow: "Nu uitvoeren",
      started: "Gestart",
      chooseModel: "Kies model",
      linkKey: "Toegangscode koppelen",
    },
    brain: {
      /** Only Mijn agent with its own place online has a conflict: the other side is the user on another device (A31). */
      conflict: "Op een ander apparaat is dezelfde notitie gewijzigd",
      error: "Bijwerken is gestopt",
      repair: "Herstellen",
      askAgent: "Vraag de agent",
      askAgentTitle: "Notities herstellen",
      /**
       * What the app asks the agent, in the app's own words (laatste ronde, review-1 rij 1). Something like a password:
       * which notes, by path (the agent needs it), and what to do. Any other problem in the notes: the server's sentence
       * for the agent. `own`: Mijn agent, which shares with nobody, keeps the notes in your own storage; a project sends
       * them to the team (no "brein").
       */
      askAgentPrompt: (own: boolean, problem: { secrets: readonly string[] } | { said: string }) => {
        const stopped = own ? "BonzaiWork bewaart mijn notities niet meer in mijn eigen opslag." : "Uit dit project gaat niets meer naar het team.";
        const done = own ? "bewaart ze in mijn eigen opslag" : "stuurt ze naar het team";
        const what =
          "secrets" in problem
            ? `In ${listNames(problem.secrets.map((path) => `'${path}'`))} staat iets wat op een wachtwoord of sleutel lijkt. ${stopped}\n\nHaal het weg.`
            : `${stopped} BonzaiWork meldt: "${problem.said}"\n\nHerstel dit in de genoemde notities.`;
        return `${what} Pas alleen aan wat nodig is en verwijder verder niets. Zeg daarna kort wat je veranderde. BonzaiWork controleert de notities opnieuw zodra je klaar bent en ${done} als alles klopt.`;
      },
    },
    proposal: {
      title: "Toevoegen aan je voorkeuren",
      add: "Toevoegen",
      reject: "Weigeren",
      added: "Toegevoegd",
    },
    // A change to USER.md or SOUL.md from the nightly dream.
    identity: {
      title: { "USER.md": "Bijwerken wie je bent", "SOUL.md": "Bijwerken hoe je agent werkt" },
      update: "Bijwerken",
      updated: "Bijgewerkt",
    },
  },

  onboarding: {
    linking: "Koppelen…",
    notPersistent: "Toegangscodes blijven alleen in het geheugen tot de app stopt.",
    title: "Waar werk je aan?",
    /** The first start makes the agent and the first project: one action, the name of making a project (A5, W15). */
    begin: "Project maken",
    beginning: "Project maken…",
    /** Where the first start finds no folder to put the agent and the project in (a server reached from a browser). */
    noFolder: "BonzaiWork weet nog niet waar op deze computer je agent en je projecten mogen komen. Open BonzaiWork op je eigen computer, of vraag je beheerder een map in te stellen.",
    /** A server without the brains: every project is a folder in Mijn agent, so the first start cannot run there. */
    noBrains: "Deze server kan je agent niet maken, en zonder agent kan er geen project komen. Open BonzaiWork op je eigen computer, of vraag je beheerder de server bij te werken.",
  },

  keys: {
    link: "Toegangscode koppelen",
    unlinked: "Toegangscode ontkoppeld",
    linkedToast: "Toegangscode gekoppeld",
    show: "Toegangscode tonen",
    hide: "Toegangscode verbergen",
    projectMissing: "Dit project heeft nog geen toegangscode",
    userMissing: "Er is nog geen toegangscode gekoppeld",
    confirmUnlink: "Toegangscode ontkoppelen?",
    confirmUnlinkBody: "Gesprekken en routines in dit project stoppen tot je een nieuwe toegangscode koppelt.",
  },

  projects: {
    title: "Projecten",
    new: "Nieuw project",
    searchPlaceholder: "Zoek een project",
    sortLabel: "Sorteren",
    sortActivity: "Laatst actief",
    sortName: "Naam",
    emptyTitle: "Begin met je eerste project",
    noMatches: (query: string) => `Geen project gevonden voor "${query}"`,
    rename: "Naam wijzigen",
    pin: "Vastzetten",
    unpin: "Losmaken",
    archive: "Archiveren",
    unarchive: "Terugzetten",
    archived: "Project gearchiveerd",
    restored: "Project teruggezet",
    settings: "Projectinstellingen",
    remove: "Uit BonzaiWork halen",
    removeTitle: (name: string) => `${name} uit BonzaiWork halen?`,
    /** With a shared layer the confirmation says that it leaves this computer too, and nothing changes for the team. */
    removeBodyFor: (shared: boolean) => (shared ? `${PROJECT_REMOVE_BODY} De ${TEAM_KNOWLEDGE} van je team gaat van deze computer af. Bij je team verandert er niets.` : PROJECT_REMOVE_BODY),
    removeConfirm: "Uit BonzaiWork halen",
    removed: "Project uit BonzaiWork gehaald",
    chats: (count: number) => (count === 1 ? "1 gesprek" : `${count} gesprekken`),
    noChats: "Nog geen gesprekken",
    rowActions: "Projectacties",
    /** "4 sessies · 23 minuten geleden": the second line when nothing needs the person. */
    activity: (chats: string, when: string) => `${chats} · ${when}`,
    archivedCount: (count: number) => `Gearchiveerd (${count})`,
    archivedAt: (when: string) => `Gearchiveerd ${when}`,
    pinned: "Vastgezet",
    /** Routine reasons after the routine's name on the second line. */
    routineReason: {
      needs_attention: "heeft aandacht nodig",
      failed: "mislukt",
      missed: "gemist",
    },
  },

  newProject: {
    name: "Naam",
    namePlaceholder: "Bijv. Offertes 2026",
    nameRequired: "Geef het project een naam.",
    // A project is a folder in Mijn agent (delen-op-verzoek fase 3): these three answer what the server
    // refuses (invalid_name, name_too_long, project_exists). The failure carries them (live: SERVER_MESSAGES
    // in live/http.ts; the demo throws them); the form only picks the field (errorFor).
    nameInvalid: "Van deze naam kan geen map gemaakt worden. Gebruik letters of cijfers.",
    nameTooLong: `Deze naam is te lang. Houd hem op ${PROJECT_FOLDER_NAME_MAX} tekens of minder.`,
    nameTaken: "Er is al een project met deze naam, misschien bij de gearchiveerde. Kies een andere naam.",
    // Where a new project starts from: in view, above the link (G31).
    sourceNew: "Leeg project",
    sourceTeam: `Met ${TEAM_KNOWLEDGE}`,
    team: {
      empty: `Op deze link staat nog niets. BonzaiWork richt er de ${TEAM_KNOWLEDGE} in.`,
    },
    /** Opens the look popover; the tile next to the name is the trigger. */
    look: "Kleur en icoon",
    lookFor: (name: string) => `Kleur en icoon van ${name || "het project"}`,
    color: "Kleur",
    icon: "Icoon",
    starters: "Begin met",
    key: "Toegangscode",
    keyHint: "Je kreeg deze van je beheerder.",
    keyPlaceholder: "sk-…",
    keyRequired: "Plak de toegangscode die je van je beheerder kreeg.",
    keyRejected: "Deze toegangscode wordt geweigerd. Vraag je beheerder om een nieuwe.",
    keyUnreachable: "De AI-dienst is niet bereikbaar. Probeer het zo opnieuw.",
    keyNotPersistent: "Toegangscodes blijven alleen in het geheugen tot de app stopt.",
    /** The server row on the first run, behind "Technische details": the URL stays for the smoke test, out of the default view. */
    server: "Server",
    technical: "Technische details",
    model: "AI voor dit project",
    instructions: "Vaste instructies",
    instructionsPlaceholder: "Bijv. Schrijf in de u-vorm. Gebruik onze huisstijl.",
  },

  colors: {
    jade: "Jade",
    sage: "Grijs",
    blue: "Blauw",
    violet: "Violet",
    amber: "Amber",
    orange: "Oranje",
    tomato: "Rood",
    pink: "Roze",
    cyan: "Cyaan",
  },

  // Project icons by name (new-project form, look picker).
    icons: {
      folder: "Map",
      briefcase: "Koffer",
      "file-text": "Document",
      chart: "Grafiek",
      megaphone: "Megafoon",
      users: "Mensen",
      scale: "Weegschaal",
      lightbulb: "Lamp",
      book: "Boek",
      calendar: "Kalender",
      mail: "E-mail",
      code: "Code",
    } satisfies Record<ProjectIcon, string>,

  chatList: {
    searchContent: "Zoek in titels en berichten",
    searchTitles: "Zoek in titels",
    newGroup: "Nieuwe groep",
    groupName: "Naam van de groep",
    renameGroup: "Groep hernoemen",
    removeGroup: "Groep verwijderen",
    removeGroupTitle: "Groep verwijderen?",
    removeGroupBody: "De gesprekken in deze groep blijven bestaan, zonder groep.",
    moveTo: "Verplaatsen naar groep",
    noGroup: "Geen groep",
    routineChat: "Gestart door een routine",
    all: "Alle",
    /** Name for the ⋯ menu of the selected group: "Social: Groep beheren". */
    groupMenu: (label: string) => `${label}: Groep beheren`,
  },

  chat: {
    modelsMissing: "Er staat geen model aan in dit project",
    modelsPick: "Modellen kiezen",
    actions: "Acties voor dit gesprek",
    rename: "Naam wijzigen",
    renamed: "Naam gewijzigd",
    pin: "Vastmaken",
    unpin: "Losmaken",
    archive: "Archiveren",
    archived: "Gesprek gearchiveerd",
    unarchive: "Terugzetten",
    restored: "Gesprek teruggezet",
    fork: "Kopie maken om verder te gaan",
    forked: "Kopie gemaakt",
    remove: "Verwijderen",
    removeTitle: "Gesprek verwijderen?",
    removeBody: "Dit gesprek en alle berichten verdwijnen definitief. Bestanden in de projectmap blijven staan.",
    removeConfirm: "Gesprek verwijderen",
    removed: "Gesprek verwijderd",
    composerPlaceholder: "Vraag iets of geef een opdracht",
    send: "Versturen",
    stop: "Stoppen",
    removeAttachment: (name: string) => `${name} verwijderen`,
    dropHere: "Laat los om toe te voegen aan je bericht",
    commandHint: "Kies met ↑↓, bevestig met ⏎",
    /** In the slash menu (W19): how a werkwijze starts. */
    skillBadge: "Agent kiest zelf",
    /** Beside a werkwijze you start yourself in the `/`-menu: the command to type. */
    commandBadge: (name: string) => `/${name}`,
    thinking: "Aan het denken",
    thought: "Nagedacht",
    technicalDetails: "Technische details",
    input: "Invoer",
    output: "Uitvoer",
    forkFromHere: "Vanaf hier verder in een kopie",
    revertToHere: "Terugdraaien tot hier",
    revertedBanner: "Een deel van dit gesprek is teruggedraaid, inclusief bestandswijzigingen.",
    restore: "Herstellen",
    restored2: "Hersteld",
    reverted: "Teruggedraaid",
    jumpToLatest: "Naar nieuwste bericht",
    openSubtask: "Deeltaak openen",
    loadFailed: "Dit gesprek kon niet worden geladen.",
    /** The toast: that it did not go, and why (B1.6). */
    sendFailedWith: (reason: string) => `Je bericht is niet verstuurd. ${reason}`,
    /** A new chat that did not start, with why (review-a 9). */
    newChatFailedWith: (reason: string) => `Het gesprek kon niet worden gestart. ${reason}`,
    /** On the failed-send toast of a first message: the same text and attachments again (C2). */
    resend: "Opnieuw versturen",
    retry: "Opnieuw proberen",
    reconnecting: "Verbinding herstellen…",
    /** One spoken sentence per turn change (a hidden live region; WCAG 4.1.3). */
    announce: {
      running: (step: string | null) => (step ? `Bezig: ${step}` : "Bezig"),
      done: (steps: number) => (steps ? `Klaar · ${steps} ${steps === 1 ? "stap" : "stappen"}` : "Klaar"),
      waitingPermission: "Wacht op jou: toestemming",
      waitingQuestion: "Wacht op jou: vraag",
    },
    composer: {
      /** A permission or question is open: the card is the focal element, not the field (T4). */
      decisionPending: "Beantwoord eerst de vraag hierboven",
      permissionPending: "Kies eerst hierboven of dit mag",
      /** The agent is working: a message steers it, ⌘⏎ waits for the end (T5). */
      steer: "Stuur bij: de agent neemt dit mee",
      steerHint: "bijsturen",
      afterHint: "na afloop",
      skillsTitle: "Werkwijzen",
      /** `/delen` in a project without team knowledge (A40): why, and the way to add it. */
      shareLocked: "Dit project deelt nog niets met een team",
      shareLockedAction: `${TEAM_KNOWLEDGE_TITLE} toevoegen`,
      noSkills: "Geen werkwijzen in dit project",
      queued: "Wordt verstuurd zodra de agent klaar is",
      cancelQueued: "Annuleren",
    },
    message: {
      /** On a message of your own (brief §8): the editor opens with this text as the opdracht. */
      routineFromHere: "Maak hier een routine van",
    },
    turn: {
      label: "Antwoord",
      /** The fold while a turn runs: earlier steps behind one row (T1). */
      stepsDone: (count: number) => (count === 1 ? "1 stap" : `${count} stappen`),
      worked: (duration: string | null, steps: number) => {
        const count = steps === 1 ? "1 stap" : `${steps} stappen`;
        return duration ? `Gewerkt ${duration} · ${count}` : count;
      },
      /** Stopping is the person's decision, not a failure (C5). */
      stoppedByYou: (duration: string | null, steps: number) => {
        const count = steps === 1 ? "1 stap" : `${steps} stappen`;
        return [`Gestopt door jou`, duration, count].filter(Boolean).join(" · ");
      },
      continue: "Ga verder",
      continuePrompt: "Ga verder waar je gebleven was.",
      declined: "door jou geweigerd",
      stopped: "gestopt",
      failed: "mislukt",
      copy: "Kopieer",
      copied: "Gekopieerd",
      rerun: "Nogmaals met ander model",
      rerunStarted: "Nogmaals gestart in een kopie",
      retried: "Opnieuw gestart",
      technicalDetails: "Technische details",
    },
    /** Common step failures with the next action; the raw text stays under "Technische details". */
    stepFix: {
      locked: "Ontgrendel het bestand en probeer het opnieuw",
      missing: "Controleer of het bestand nog bestaat",
      access: "Geef BonzaiWork toegang tot deze map",
      signIn: (service: string | null) => (service ? `Log opnieuw in bij ${service}` : "Log opnieuw in bij de koppeling"),
      timeout: "Probeer het later opnieuw",
      tooLarge: "Kies een kleiner bestand of een deel ervan",
    },
  },

  permission: {
    title: "De agent vraagt toestemming",
    allow: "Toestaan",
    deny: "Weigeren",
    actions: {
      edit: "Bestanden wijzigen",
      write: "Een bestand schrijven",
      bash: "Een opdracht uitvoeren op je computer",
      shell: "Een opdracht uitvoeren op je computer",
      webfetch: "Een webpagina openen",
      websearch: "Op het web zoeken",
      external_directory: "Buiten de projectmap werken",
      skill: "Een werkwijze gebruiken",
      mcp: "Een koppeling gebruiken",
      task: "Een deeltaak starten",
      doom_loop: "Dezelfde stap blijven herhalen",
      gmail_create_draft_with_attachments: "Een concept met bijlagen maken in Gmail",
      outlook_create_draft_with_attachments: "Een concept met bijlagen maken in Outlook",
      drive_upload_file: "Een bestand in Google Drive zetten",
      drive_pull_file: "Een bestand uit Google Drive ophalen",
      drive_push_file: "Een bestand naar Google Drive sturen",
    } as Record<string, string>,
    fallbackAction: "Een actie uitvoeren",
    more: (count: number) => `en ${count} meer`,
  },

  question: {
    title: "De agent heeft een vraag",
    otherPlaceholder: "Zeg het in je eigen woorden",
    /** Closing a question ends the agent's turn: nothing is chosen and nothing follows (the final wording is for fase 7). */
    skip: "Stoppen",
    /** The question of `/delen`: its "no" says what it does (A43, W11). */
    skipShare: "Niet delen",
    /** The own answer beside the options (A51): a short, plain name. */
    other: "Iets anders",
  },


  settings: {
    save: "Opslaan",
    saved: "Opgeslagen",
    delete: "Verwijderen",
    /** The name of the button that deletes one setting, read aloud: the setting first. */
    deleteEntry: (key: string) => `${key} verwijderen`,
    add: "Toevoegen",
    name: "Naam",
    defaultModelNone: "Automatisch kiezen",
    runModes: {
      default: { label: "Vragen bij gevoelige acties", hint: "Wijzigingen buiten de projectmap en opdrachten op je computer vragen eerst toestemming." },
      approve: { label: "Altijd eerst vragen", hint: "Elke wijziging en elke opdracht wacht op jouw akkoord." },
      "run-everything": { label: "Alles zelf uitvoeren", hint: "De agent vraagt niets. Handig voor routines, met meer risico." },
    },
    runModeUnsupported: "Met de huidige engine vraagt de agent zelf per actie om toestemming. Een vaste werkwijze per project kan nog niet.",
    foldersUnsupported: "Met de huidige engine kan de agent ook buiten de projectmap lezen en schrijven. Een lijst met toegestane mappen werkt nog niet.",
    // The tab with the name for the team and Mijn agent (W29).
    appSections: {
      brains: "Mijn agent",
    },
    themes: { system: "Systeem", light: "Licht", dark: "Donker" },
    languageValue: "Nederlands",
    languageLocked: "Meer talen volgen later",
    envHint: "Bijvoorbeeld tokens voor koppelingen. Waarden blijven op deze computer en zijn hier niet zichtbaar.",
    envEmpty: "Nog geen variabelen",
    envKey: "Naam",
    /** An example name for a variable (B1.9). */
    envKeyPlaceholder: "BIJV_API_TOKEN",
    envValue: "Waarde",
    envSet: "Bewaard",
    envRemoved: "Variabele verwijderd",
    versionApp: "App",
    versionServer: "Lokale server",
    versionEngine: "Engine",
    updates: "Updates",
    updatesLocked: "Automatisch bijwerken komt met de eerste ondertekende release",
    demoReset: "Demo opnieuw beginnen",
    demoResetTitle: "Demo opnieuw beginnen?",
    demoResetBody: "Alle voorbeeldprojecten, gesprekken en routines gaan terug naar de beginstand.",
    readOnly: "Dit apparaat is alleen-lezen. Vraag de beheerder van deze computer om toegang.",
    /** The four groups of the project settings and the six of the app settings (brief §3). */
    groups: { project: "Project", agent: "Agent", toegang: "Toegang", brein: TEAM_KNOWLEDGE_TITLE, technisch: "Technisch" },
    groupsLabel: "Instellingen van dit project",
    appGroups: { toegang: "Toegang", weergave: "Weergave", agent: "Voor jou en Taken", breinen: "Mijn agent", alle: "Voor alle projecten", technisch: "Technisch" },
    appGroupsLabel: "App-instellingen",
    keyAttention: "Geen toegangscode gekoppeld",
    // Overzicht: one row per concern, the current state right, the group as link (S2, P1).
    overview: "Overzicht",
    overviewOpen: (group: string) => `${group} openen`,
    overviewRows: {
      key: "Toegangscode",
      usage: "Verbruik",
      runMode: "Wat de agent zelf mag",
      connections: "Koppelingen",
      defaultModel: "AI voor dit project",
      models: "Modellen",
      instructions: "Instructies",
      methods: "Werkwijzen",
      folder: "Map",
    },
    none: "Nog geen",
    lines: (count: number) => (count === 1 ? "1 regel" : `${count} regels`),
    changes: (count: number) => (count === 1 ? "1 wijziging" : `${count} wijzigingen`),
    /** One count of werkwijzen (W19): how they start does not matter here. */
    methodsCount: (skills: number, commands: number) => (skills + commands === 0 ? "" : skills + commands === 1 ? "1 werkwijze" : `${skills + commands} werkwijzen`),
    connectionsSummary: (connected: number, attention: number) => {
      const parts: string[] = [];
      if (connected) parts.push(connected === 1 ? "1 verbonden" : `${connected} verbonden`);
      if (attention) parts.push(attention === 1 ? "1 heeft aandacht nodig" : `${attention} hebben aandacht nodig`);
      return parts.join(" · ");
    },
    // Project
    project: {
      name: "Naam",
      nameChanged: "Naam gewijzigd",
      nameRestored: "Naam teruggezet",
      nameEmpty: "Geef het project een naam.",
      look: "Uiterlijk",
      lookChoose: "Kleur en icoon kiezen",
      lookSaved: "Uiterlijk gewijzigd",
      description: "Beschrijving",
      descriptionChanged: "Beschrijving gewijzigd",
      descriptionRestored: "Beschrijving teruggezet",
      descriptionEmpty: "Geen beschrijving",
      descriptionPlaceholder: "Waar gaat dit project over?",
      folder: "Map",
      more: "Meer",
      export: "Exporteren",
      exportAction: "Exporteren",
      remove: "Uit BonzaiWork halen",
      edit: "Bewerken",
      save: "Opslaan",
      done: "Klaar",
    },
    // Agent
    instructions: {
      title: "Instructies",
      placeholder: "Wat moet de agent in elk gesprek van dit project weten? Bijvoorbeeld: schrijf in de u-vorm, noem bedragen inclusief btw.",
      savedJustNow: "Opgeslagen zojuist",
      saving: "Opslaan…",
      unsaved: "Nog niet opgeslagen",
      undo: "Ongedaan maken",
      undone: "Teruggezet",
      starters: "Snel toevoegen",
      starterChips: ["Schrijf in de u-vorm", "Noem bedragen inclusief btw", "Antwoord kort en concreet", "Vraag door als iets onduidelijk is"],
    },
    models: {
      title: "Model",
      defaultModel: "AI voor dit project",
      defaultModelNone: "Automatisch kiezen",
      inProject: "Modellen in dit project",
      all: (total: number) => `Alle (${total})`,
      some: (chosen: number, total: number) => `${chosen} van ${total}`,
      none: "Geen",
      choose: "Kiezen",
      allOfKey: "Alle modellen van de toegangscode",
      preferred: "Voorkeur",
      preferredOn: "Voorkeursmodellen aan",
      preferredDone: "Voorkeursmodellen aangezet",
      noneHint: "Zet minstens één model aan om gesprekken te starten",
      empty: "Deze toegangscode biedt nog geen modellen",
      recheck: "Opnieuw controleren",
      rechecked: "Modellen opnieuw gecontroleerd",
      idLabel: (id: string) => `Technische naam: ${id}`,
    },
    methods: {
      /**
       * A Dutch name for a werkwijze of BonzaiWork whose own name is no plain Dutch word (B1.11): one place for the
       * `/`-menu, the pills under the input and the settings. What it does is the `description:` in its own file.
       * The command itself stays as it is to type.
       */
      names: {
        capture: "Vastleggen",
        triage: "Ordenen",
        retrieve: "Opzoeken",
        review: "Nalopen",
        "record-decision": "Besluit vastleggen",
        express: "Schrijven",
        "session-close": "Gesprek afsluiten",
        "brein-mensen": "Mensen",
        /** The agent itself, among the werkwijzen: what it keeps, not a second "Agent" (review-c 3). */
        agent: "Wat je agent bijhoudt",
      } satisfies Record<string, string>,
      title: "Werkwijzen",
      new: "Nieuwe werkwijze",
      newSkill: "Werkwijze die de agent zelf kiest",
      newCommand: "Werkwijze die jij typt met /naam",
      skillChip: "Agent kiest zelf",
      commandChip: commandNames,
      empty: "Nog geen werkwijzen in dit project",
      emptyGlobal: "Nog geen werkwijzen voor alle projecten",
      locked: "Werkwijzen voor alle projecten verschijnen zodra er een project is",
      readOnly: "Bewerken kan per project; hier zie je wat in alle projecten geldt",
      edit: "Bewerken",
      delete: "Verwijderen",
      skillTitle: "Nieuwe werkwijze",
      commandTitle: "Nieuwe werkwijze om te typen",
      titleLabel: "Titel",
      titlePlaceholder: "Bijvoorbeeld Offerte schrijven",
      titleRequired: "Geef de werkwijze een titel.",
      savedAs: (slug: string) => `Opgeslagen als ${slug}`,
      when: "Wanneer gebruikt de agent dit?",
      whenPlaceholder: "Bijvoorbeeld: bij elke nieuwe offerte",
      steps: "Stappen",
      stepsStarter: "1. Eerste stap\n2. Tweede stap\n",
      template: "Opdracht",
      templateHint: "$ARGUMENTS wordt vervangen door wat je na /naam typt",
      templateRequired: "Schrijf de opdracht van de werkwijze.",
      typed: (slug: string) => `Je typt /${slug} in het gesprek`,
      saved: "Werkwijze opgeslagen",
      removeTitle: (title: string) => `${title} verwijderen?`,
      removeBody: "De werkwijze verdwijnt uit dit project. Gesprekken die haar gebruikten blijven staan.",
      removed: "Werkwijze verwijderd",
    },
    // Toegang
    key: {
      title: "Toegangscode",
      label: "Toegangscode",
      placeholder: "sk-…",
      link: "Toegangscode koppelen",
      linked: (hint: string) => `Gekoppeld ${hint}`,
      missing: "Geen toegangscode",
      replace: "Vervangen",
      unlink: "Ontkoppelen",
      personal: "Persoonlijke toegangscode",
      personalOpen: "App-instellingen openen",
      where: "Je kreeg de toegangscode van je beheerder",
      more: "Meer bij de toegangscode",
    },
    usage: {
      title: "Verbruik",
      thisMonth: "Deze maand",
      of: (spend: string, budget: string) => `${spend} van ${budget}`,
      locked: "Verbruik per project komt beschikbaar zodra de app het bij de toegangscode kan opvragen",
    },
    runMode: {
      title: "Wat de agent zelf mag",
      question: "Hoeveel mag de agent zelf doen?",
      short: { default: "Vragen bij gevoelig", approve: "Altijd vragen", "run-everything": "Alles zelf" },
    },
    folders: {
      title: "Mappen buiten dit project",
      add: "Map toevoegen",
      empty: "Alleen de projectmap",
      remove: (path: string) => `${path} niet meer toestaan`,
      placeholder: "/Users/jij/Documenten",
      pathLabel: "Pad van de map",
    },
    // Linked services (W20).
    connections: {
      title: "Koppelingen",
      /** Catalog names that are more than a product name (settings/connections.tsx). */
      atlassian: "Jira en Confluence",
      add: "Koppeling toevoegen",
      added: "Koppeling toegevoegd",
      empty: "Nog geen koppelingen in dit project",
      signIn: "Opnieuw inloggen",
      signedOut: "Uitgelogd · log in bij het volgende gebruik",
      retry: "Opnieuw proberen",
      retried: "Opnieuw gestart",
      edit: "Aanpassen",
      editTitle: (name: string) => `${name} aanpassen`,
      updated: "Koppeling aangepast",
      nameFixed: "De naam blijft hetzelfde. Wil je een andere naam, voeg dan een nieuwe koppeling toe.",
      technical: "Technische details",
      remove: "Verwijderen",
      removeTitle: (name: string) => `${name} verwijderen?`,
      removeBody: "De agent kan deze dienst daarna niet meer gebruiken in dit project.",
      removed: "Koppeling verwijderd",
      catalog: "Kies een dienst",
      other: "Andere dienst",
      name: "Naam",
      kind: "Soort",
      remote: "Online dienst",
      local: "Programma op deze computer",
      url: "Adres",
      command: "Opdracht",
      nameHint: "Kleine letters en streepjes, bijvoorbeeld mijn-crm",
      status: { connected: "Verbonden", disabled: "Uit", needs_auth: "Inloggen nodig", failed: "Mislukt", pending: "Verbinden…" },
      toggle: (name: string, on: boolean) => `${name}: ${on ? "aan" : "uit"}`,
    },
    // Other projects as a source for the agent (W2).
    brains: {
      title: "Andere projecten",
      none: `Geen andere projecten met ${TEAM_KNOWLEDGE} op deze computer`,
    },
    // Technisch
    technical: {
      title: "Technisch",
      path: "Pad",
      engine: "Engine",
      server: "Lokale server",
      plugins: "Plugins",
      pluginsLocked: "Plugins komen in een volgende versie",
      activity: "Activiteitenlog",
      activityEmpty: "Nog geen wijzigingen in de configuratie",
      demo: "Demo",
    },
    // App settings
    app: {
      title: "Instellingen",
      access: "Toegang",
      projectKeys: "Toegangscodes per project",
      projectKeyOpen: (project: string) => `Toegangscode van ${project}`,
      appearance: "Weergave",
      theme: "Thema",
      language: "Taal",
      server: "Server",
      env: "Persoonlijke variabelen",
      envInvalid: "Gebruik hoofdletters, cijfers en _, en vul een waarde in.",
      about: "Versies",
    },
  },

  routines: {
    title: "Routines",
    projectTitle: (project: string) => `Routines in ${project}`,
    new: "Nieuwe routine",
    create: "Routine maken",
    created: "Routine gemaakt",
    save: "Wijzigingen opslaan",
    saved: "Routine opgeslagen",
    locked: "Routines komen beschikbaar zodra de planner in deze versie van de app zit",
    namePlaceholder: "Bijv. Weekoverzicht offertes",
    project: "Project",
    prompt: "Opdracht",
    model: "Model",
    modelDefault: "Standaardmodel van het project",
    schedule: "Wanneer",
    at: "Tijd",
    date: "Datum",
    days: "Dagen",
    every: "Elke",
    /** How often in a day (B1.8): the option in the editor, and the start of the schedule in words. */
    hoursOption: (hours: number) => (hours === 1 ? "Elk uur" : `${hours} uur`),
    everyHours: (hours: number) => (hours === 1 ? "Elk uur" : `Elke ${hours} uur`),
    between: "Tussen",
    and: "en",
    timezone: "Tijdzone",
    brains: "Projecten die deze routine zonder vragen mag lezen",
    brainsHint: "Alleen lezen. Andere projecten vraagt de routine eerst aan jou, en dan wacht hij.",
    never: "Nog niet gedraaid",
    paused: "Gepauzeerd",
    runNow: "Nu uitvoeren",
    pause: "Pauzeren",
    resume: "Hervatten",
    resumed: "Routine hervat",
    pausedToast: "Routine gepauzeerd",
    archive: "Archiveren",
    archived: "Routine gearchiveerd",
    unarchive: "Terugzetten",
    edit: "Bewerken",
    remove: "Verwijderen",
    removeTitle: (name: string) => `Routine ${name} verwijderen?`,
    removeBody: "De routine en haar historie verdwijnen. Gesprekken die ze maakte blijven in het project staan.",
    removed: "Routine verwijderd",
    historyEmpty: "Deze routine heeft nog niet gedraaid",
    openChat: "Gesprek openen",
    needsAttention: "Heeft aandacht nodig",
    triggers: { scheduled: "Gepland", manual: "Handmatig", recovery: "Ingehaald" },
    runStatus: {
      failed: "Mislukt",
      skipped: "Gemist",
    },
    nameRequired: "Geef de routine een naam.",
    promptRequired: "Schrijf de opdracht voor de routine.",
    daysRequired: "Kies minstens één dag.",
    pastOnce: "Kies een moment in de toekomst.",
    /** Group headings, in the order the list shows them (brief §8). */
    groups: {
      attention: "Aandacht",
      missed: "Gemist",
      today: "Vandaag",
      later: "Later",
      paused: "Gepauzeerd",
      archived: "Gearchiveerd",
    },
    /** The missed state: when the app was closed, and the one place the rule is explained (P1). */
    missedAt: (when: string) => `De app was ${when} dicht`,
    missedRule: "Routines draaien alleen terwijl BonzaiWork open is",
    /** Next-run words: "Volgende ma 9 nov 08:30". */
    next: (when: string) => `Volgende ${when}`,
    noNext: "Geen volgende keer",
    /** The model this routine named is gone from the key (C3: never the id). */
    modelGone: "Niet meer beschikbaar",
    /** A run with a chat but no result sentence yet. */
    finished: "Klaar",
    running: "Bezig",
    queued: "In de wachtrij",
    cancelled: "Gestopt",
    results: "Resultaten",
    /** Detail rows (S2). */
    active: "Actief",
    /** The detail's focal line when nothing needs the person (P7). */
    nextFocal: (when: string) => `Volgende keer ${when}`,
    pausedFocal: "Gepauzeerd: deze routine draait niet",
    archivedFocal: "Gearchiveerd: deze routine draait niet",
    /** Unknown id in the hash (P-11, C6). */
    notFound: "Deze routine bestaat niet meer",
    allRoutines: "Alle routines",
    chooseModel: "Kies model",
    editor: {
      /** Segmented labels that fit on one line (assessment P-4). */
      kinds: { once: "Eenmalig", daily: "Dagelijks", weekly: "Vaste dagen", interval: "Meerdere per dag" },
      /** Under "Wanneer": the next three moments as one line. */
      upcoming: "Eerstvolgende",
      noUpcoming: "Dit schema heeft geen volgende keer",
      moreOptions: "Meer opties",
      /** The name: suggested from the first words of the opdracht until the person edits it. */
      name: "Naam",
      nameHint: "Zo heet de routine in de lijst",
      promptPlaceholder: "Wat moet er gebeuren? Bijv. Maak een overzicht van alle offertes die deze week zijn verstuurd, met bedrag en status.",
      projectRequired: "Kies een project.",
    },
    empty: {
      title: "Laat werk vanzelf gebeuren",
      /** The starter rows carry the invitation (C6); one line, no explanation of the interface. */
      pick: "Begin met een van deze, of schrijf je eigen opdracht",
      own: "Eigen routine schrijven",
    },
  },

  feedback: {
    title: "Feedback sturen",
    category: "Soort feedback",
    bug: "Er gaat iets mis",
    idea: "Ik heb een idee",
    bugLabel: "Wat ging er mis?",
    bugPlaceholder: "Bijvoorbeeld: ik klikte op Versturen en het gesprek bleef hangen.",
    ideaLabel: "Wat zou je willen?",
    ideaPlaceholder: "Bijvoorbeeld: een knop om een gesprek als PDF te bewaren.",
    attachTitle: "Meesturen",
    screenshot: "Screenshot meesturen",
    screenshotAlt: "Screenshot van BonzaiWork",
    noScreenshot: "Geen screenshot beschikbaar",
    showLogs: "Logs bekijken",
    /** The head of the report the window collects, and the heading above the app's last errors (review-1 rij 8). */
    notesHead: (version: string, screen: string) => `BonzaiWork ${version}, scherm: ${screen}`,
    recentErrors: "Laatste fouten in de app:",
    collecting: "Logs verzamelen…",
    attachHint: "We zetten screenshot en logs in een map in Downloads; die sleep je in het formulier op GitHub. Sleutels, wachtwoorden en e-mailadressen halen we eruit.",
    unavailable: "Screenshot en logs zijn hier niet beschikbaar. Beschrijf de fout zo precies mogelijk.",
    githubHint: "Je maakt de melding zelf af op GitHub. Daar log je in met je GitHub-account.",
    submit: "Verder op GitHub",
    submitAnyway: "Toch verder op GitHub",
    saveFailed: "De bestanden zijn niet opgeslagen. Ga toch verder en voeg zelf een screenshot toe.",
    savedTitle: "Bijna klaar",
    savedBody: (folder: string) => `Het formulier staat open in je browser. Sleep de bestanden uit de map ${folder} naar het formulier en klik op Create.`,
    openFolder: "Map openen",
    done: "Klaar",
    opened: "Formulier geopend in je browser",
  },

  palette: {
    goSettings: "Naar instellingen",
    toggleTheme: "Thema wisselen",
    placeholder: "Zoek een gesprek, project of actie, of typ wat je wilt doen",
    groups: {
      waiting: "Wacht op jou",
      busy: "Bezig",
      recent: "Recent",
      content: "In berichten",
      projects: "Projecten",
      routines: "Routines",
      settings: "Instellingen",
      actions: "Acties",
    },
    /** The typed intent when nothing matched: ⏎ starts a session with the query as its first message. */
    startChat: (project: string) => `Begin een gesprek in ${project}:`,
    /** Read to assistive tech on that row: "Begin een sessie in Offertes 2026: <query>". */
    startChatLabel: (project: string, query: string) => `Begin een gesprek in ${project}: ${query}`,
    /** The intent row while the session is being made. */
    starting: "Gesprek wordt gestart",
    /** State words on rows. */
    state: {
      question: "Vraag",
      missed: "Gemist",
      paused: "Gepauzeerd",
      attention: "Heeft aandacht nodig",
    },
    /** Settings rows: "Instellingen › Toegang", "Offertes 2026 › Instellingen › Agent". */
    crumb: (parts: readonly string[]) => parts.join(" › "),
    /** Words a settings group answers to, so "connecties" finds Toegang. */
    settingsKeywords: {
      toegang: ["toegangscode", "key", "koppelingen", "connecties", "toegang", "uitvoermodus", "mappen"],
      weergave: ["thema", "donker", "licht", "lettergrootte", "weergave"],
      agent: ["agent", "persoonlijke agent", "taken", "outlook", "mail", "dagplan", "rondes"],
      breinen: ["brein", "breinen", "kennis", "team"],
      alle: ["projecten", "archief"],
      technisch: ["engine", "plugins", "log", "versie", "pad"],
    },
    actions: {
      goBrain: "Naar je agent",
      goAllProjects: "Alle projecten",
      goRoutines: "Naar routines",
      sidebar: "Zijbalk in- of uitklappen",
    },
    hints: {
      open: "openen",
      choose: "kiezen",
      close: "sluiten",
      run: "nu uitvoeren",
    },
    /** "Naar Voor jou": the palette row for ⌘0 (brief §4). */
    goHome: "Naar Voor jou",
  },

  brain: {
    // The nightly dream's switch in Instellingen → Agent (README S4): what it does for the person (I4).
    dreaming: {
      group: "Dromen",
      enable: "Je agent droomt 's nachts",
      about: "Elke nacht leest je agent de gesprekken van die dag, in al je projecten. Wat daaruit blijkt over jou en over hoe je agent moet werken, komt als voorstel op Voor jou. Pas na jouw klik staat het in USER.md of SOUL.md.",
      killed: "Uitgezet door je beheerder; alleen die kan het aanzetten.",
      unavailable: "Nog niet in deze versie · werk BonzaiWork bij",
      read: "Gelezen",
      readUntil: (when: string) => `Gesprekken tot ${when}`,
      notYet: "Nog niet gedroomd",
      schedule: "Tijd en model",
      next: (when: string, model: string | null) => (model ? `Volgende ${when} · ${model}` : `Volgende ${when}`),
      paused: "Gepauzeerd",
      change: "Aanpassen",
    },
    // Status pill (brains plan §8.2). No git words: "ophalen", "delen", "geschiedenis" (C3).
    states: {
      synced: (when: string | null) => (when ? `Bijgewerkt ${when}` : "Bijgewerkt"),
      syncing: "Bezig met delen",
      /** A shared layer only receives. */
      syncingShared: "Bezig met bijwerken",
      behind: (count: number) => `${count} ${count === 1 ? "nieuwe wijziging" : "nieuwe wijzigingen"} van het team`,
      ahead: (count: number) => `${count} ${count === 1 ? "wijziging" : "wijzigingen"} nog niet gedeeld`,
      offline: (count: number) => (count ? `${count} ${count === 1 ? "wijziging" : "wijzigingen"} nog niet gedeeld` : "Geen verbinding"),
      conflict: "Actie nodig",
      read_only: "Alleen lezen",
      local_only: "Alleen op deze computer",
      error: "Actie nodig",
      /** A server with another code that nobody here can confirm (G96): the administrator first, or it is being checked. */
      waitsForAdmin: "Wacht op je beheerder",
      checking: "Wordt nagekeken",
    },
    retry: "Opnieuw proberen",
    updated: "Bijgewerkt",
    updateSlow: "Bijwerken duurt even; het gaat op de achtergrond door.",
    updateLater: "Nieuwe wijzigingen opgehaald. De map wordt bijgewerkt als het andere gesprek klaar is.",
    /** Mijn agent shares with nobody: trying again keeps the notes in your own storage (laatste ronde, review-1 rij 2). */
    keptOwn: "Bewaard in je eigen opslag",
    historyEmpty: "Nog geen wijzigingen.",
    historyEmptyProject: "Nog geen wijzigingen in je notities van dit project.",
    unsharedReason: { not_markdown: "geen notitie", too_large: "groter dan 10 MB" },
    /** One file that does not share, with why (B1.6): "prijslijst.xlsx (geen notitie)". */
    unsharedFile: (name: string, reason: string) => `${name} (${reason})`,
    /** A werkwijze of Mijn agent that does not go along, with the reason (A30). */
    methodNotShared: {
      unreadable_header: (name: string) => `${name} gaat niet mee naar je andere apparaten, want BonzaiWork kan het begin van deze werkwijze niet lezen. Laat de agent de werkwijze opnieuw opslaan.`,
      runs_code: (name: string) => `${name} gaat niet mee naar je andere apparaten, want deze werkwijze voert iets uit op deze computer.`,
    },
    // Conflict card (§4.5).
    keepMineApart: "Bewaar mijn versie apart",
    mergeWithAi: "Laat de agent het samenvoegen",
    mergeAgain: "Opnieuw met de agent",
    mergeChatTitle: "Versies samenvoegen",
    mergingTitle: "Beide versies staan in de notities",
    /** After "Bewaar mijn versie apart": where the own version is, and which one the agent uses (A31). */
    keptApart: (note: string) => `Je eigen kopie staat apart als '${note} (jouw versie)'. Je agent werkt verder met de versie van je andere apparaat.`,
    keptApartAll: "Je eigen kopie staat apart, met '(jouw versie)' achter de naam. Je agent werkt verder met de versie van je andere apparaat.",
    // Preference card (§7.3).
    proposalTitle: "Toevoegen aan je voorkeuren",
    proposalAdd: "Toevoegen",
    proposalEdit: "Aanpassen",
    proposalReject: "Weigeren",
    proposalAdded: "Toegevoegd aan je voorkeuren",
    // The link to the team knowledge (new project from a team, "Teamkennis toevoegen"). Why a test failed: copy/problems.ts.
    link: `Link naar de ${TEAM_KNOWLEDGE}`,
    linkPlaceholder: "https://gitlab.com/team/kennis",
    testing: "Testen",
    connectionOk: "Verbinding werkt",
    connectionEmpty: "Verbinding werkt. Op deze link staat nog niets.",
    /** An unknown server (A12): one line with the risk; the code itself behind "Technische details" (P3, P9). */
    host: (host: string) => `BonzaiWork kent de server ${host} nog niet. Vertrouw hem alleen als je beheerder zegt dat het de goede is.`,
    hostConfirm: "Server vertrouwen",
    hostCode: "Code van de server",
    /**
     * A server that presents itself with another code than before (G96, `host_changed`): the same words as an unknown
     * server, for the team knowledge of a project and for Mijn agent's own place online. The codes go in the
     * confirmation, so they are seen before anything is trusted (P8, P9).
     */
    hostChanged: {
      state: (host: string) => `De server ${host} meldt zich met een andere code dan BonzaiWork kende. Vertrouw hem alleen als je beheerder zegt dat de nieuwe code de goede is.`,
      /** Nothing was offered: there is nothing to confirm, the administrator has to look (G96). */
      nothingOffered: (host: string) => `De server ${host} meldt zich anders dan BonzaiWork hem kende en geeft nu geen code. Vraag je beheerder de server na te kijken; tot dan wordt er niets bijgewerkt.`,
      /** `errorData` is null while the server checks the keys in the background (a few seconds; G96). */
      checking: "De server meldt zich met een andere code dan BonzaiWork kende. BonzaiWork vraagt de code nu op; tot dan wordt er niets bijgewerkt.",
      title: (host: string) => `Server ${host} vertrouwen?`,
      body: "Vertrouw deze server alleen als je beheerder je dezelfde code gaf. Daarna werkt BonzaiWork weer met deze server; de code die BonzaiWork kende vervalt.",
      offered: "Code die de server nu geeft",
      known: "Code die BonzaiWork kende",
      /** `409 host_key_mismatch`: the server offers something else than what was shown. */
      mismatch: "De server geeft nu een andere code dan je net zag. Er is nog niets vertrouwd; vergelijk de nieuwe code opnieuw.",
      trusted: "Server vertrouwd",
    },
    /** Next to a button that waits for the link (A7): why it is off. */
    linkWaits: {
      empty: "Plak eerst de link die je van je beheerder kreeg",
      untested: "Test eerst de link: druk op Enter",
      testing: "Bezig met testen…",
      failed: "Eerst moet de link werken",
      host: "Vertrouw eerst de server",
      /** The server presents itself with another code than this computer knows (G96): the administrator first. */
      changed: "Eerst moet je beheerder de server nakijken",
    },
    // Settings (§8.2).
    never: "Nog niet",
    // The team knowledge of a project (W1, besluit C4): what a project receives from its team (fase 3).
    // One verb per flow, in the button, while busy and in the toast (A5, DESIGN.md C2).
    shared: {
      title: TEAM_KNOWLEDGE_TITLE,
      add: `${TEAM_KNOWLEDGE_TITLE} toevoegen`,
      adding: "Toevoegen…",
      added: `${TEAM_KNOWLEDGE_TITLE} toegevoegd`,
      /** An empty place: BonzaiWork sets it up (A4). */
      setUp: `${TEAM_KNOWLEDGE_TITLE} inrichten`,
      settingUp: "Inrichten…",
      setUpDone: `${TEAM_KNOWLEDGE_TITLE} ingericht`,
      /** The new-project window once the project stands and only adding the team knowledge is left (A1): its title. */
      standsWithout: (project: string) => `${project} staat klaar, zonder ${TEAM_KNOWLEDGE}`,
      addAgain: "Opnieuw toevoegen",
      setUpAgain: "Opnieuw inrichten",
      // Why a fetch failed: per code in copy/problems.ts (B1.3, B1.4).
      problems: problemCopy.fetch,
      // What the server refuses about the team knowledge (also SERVER_MESSAGES in live/http.ts).
      already: `Dit project heeft al ${TEAM_KNOWLEDGE}.`,
      notAProjectFolder: `Alleen een project in Mijn agent kan ${TEAM_KNOWLEDGE} krijgen.`,
      receiveOnly: `De ${TEAM_KNOWLEDGE} ontvangt alleen; hier kun je niets naartoe sturen.`,
      remove: `${TEAM_KNOWLEDGE_TITLE} weghalen`,
      /** The row's button; the row is labelled "Teamkennis" (S2), and the confirmation asks (review-2 rij 31). */
      removeLabel: TEAM_KNOWLEDGE_TITLE,
      removeAction: "Weghalen",
      removeTitle: (project: string) => `${TEAM_KNOWLEDGE_TITLE} weghalen uit ${project}?`,
      /** What goes, what stays, whether the team notices, and the way back (A22, P9). */
      removeBody: `De kennis van je team verdwijnt uit dit project; je eigen werk blijft. Je team merkt niets. Later weer toevoegen kan met de link die je van je beheerder kreeg.`,
      removed: `${TEAM_KNOWLEDGE_TITLE} weggehaald`,
      /** The state line: who the team knowledge comes from. */
      from: (names: string[]) => `van ${listNames(names)}`,
      fromTeam: "van je team",
      /** No connection (A23): the last update, and that it goes on by itself. */
      offline: (when: string | null) =>
        when ? `Geen verbinding. Laatst bijgewerkt ${when}. Bijwerken gaat vanzelf verder als je weer online bent.` : "Geen verbinding. Bijwerken gaat vanzelf verder als je weer online bent.",
      /** What the team's filter does not load (A27, P16): for many reasons, so the sentence names none; the names are behind Technische details. */
      skipped: (count: number) =>
        count === 1
          ? "1 werkwijze van je team laadt BonzaiWork niet, omdat ze niet voldoet aan wat BonzaiWork van een werkwijze vraagt. Iemand van je team kan haar aanpassen."
          : `${count} werkwijzen van je team laadt BonzaiWork niet, omdat ze niet voldoen aan wat BonzaiWork van een werkwijze vraagt. Iemand van je team kan ze aanpassen.`,
    },
    personalMissing: "Je agent is nog niet klaar. Ververs de pagina en probeer het opnieuw.",
    excluded: "Uitgesloten mappen",
    excludedPlaceholder: "Dagboek, Gezondheid",
    // Mijn agent's own place online (W25), with what goes there and who sees it (A32, P9).
    privateRepo: "Eigen opslag",
    privateRepoLabel: "Link naar je eigen opslag",
    /** The example in that field: your own place, not the team's (review-d 11). */
    privateRepoPlaceholder: "https://gitlab.com/jouw-naam/mijn-agent",
    privateRepoNone: "Geen; alles blijft op deze computer",
    privateRepoState: "Je notities (behalve de uitgesloten mappen) gaan naar deze plek; wie toegang heeft tot die plek, ziet ze.",
    /** The same before linking, with what cannot be undone yet (review-d 12, P9). */
    privateRepoLinkNote: "Je notities (behalve de uitgesloten mappen) gaan naar deze plek; wie toegang heeft tot die plek, ziet ze. Ontkoppelen kan in deze versie nog niet.",
    privateRepoLinked: "Gekoppeld",
    privateRepoActions: "Acties voor je eigen opslag",
    privateRepoUnlink: "Ontkoppelen",
    privateRepoUnlinkLocked: "Kan nog niet in deze versie. Vraag je beheerder wanneer het komt.",
    privateRepoCloud: "Deze map synchroniseert al via een clouddienst",
    /** The menu item for one note (B1.6): one sentence with a place for its name. */
    restoreNoteNamed: (note: string) => `Notitie ${note} terugzetten naar vóór deze wijziging`,
    openChat: "Open het gesprek",
    /** A whole turn is undone, one note is put back (W13); each keeps its own word in the toast (A33, DESIGN.md C2). */
    revertTurn: "Maak deze wijziging ongedaan",
    restored: "Teruggezet",
    reverted: "Ongedaan gemaakt",
    // Author (app settings).
    authorTitle: "Naam en e-mail bij wat je deelt",
    authorName: "Naam",
    authorEmail: "E-mail",
    authorSaved: "Opgeslagen",
    /** A name typed but not saved yet (A47). */
    authorUnsaved: "Nog niet opgeslagen. Je team ziet deze naam bij wat je deelt.",
    // Personal brain (onboarding §5.1).
    personalTitle: "Je agent",
    personalOpen: "Openen",
    personalName: "Mijn agent",
    // Reading another brain (§5.2).
    readTitle: (brain: string) => `Mag BonzaiWork in het project ${brain} kijken?`,
    readBody: "Alleen lezen. Wat de AI gebruikt, komt met de bron erbij in dit project.",
    readAlways: "Altijd in dit gesprek",
    reads: "Projecten die dit project zonder vragen mag raadplegen",
    readsHint: "Alleen lezen, met de bron erbij. Andere projecten vraagt de agent eerst aan jou.",
    otherBrain: "een ander project",
    locked: "Deze onderdelen hebben een nieuwere versie van de app nodig.",
    tab: {
      /** The accessible name of the tab's content. */
      label: `${TEAM_KNOWLEDGE_TITLE} van dit project`,
      /** "gedeeld met De planner en Een collega" after the state word; names come from the history. */
      sharedWith: (names: string[]) => `gedeeld met ${listNames(names)}`,
      /** The state line as one whole: the state, then who it comes from or goes to (review-b 1). */
      stateLine: (state: string, who: string) => `${state} · ${who}`,
      sharedAlone: "nog alleen van jou",
      localOnly: "alleen op deze computer",
      updateNow: "Nu bijwerken",
      /** While it runs, and why it is off (review-d 7, P4): it cannot help while bijwerken stopped. */
      updating: "Bijwerken…",
      updateStopped: "Bijwerken is gestopt; zie de melding hieronder.",
      shareNow: "Wijzigingen delen",
      unsharedRow: (count: number) => (count === 1 ? "1 bestand deelt niet mee" : `${count} bestanden delen niet mee`),
    },
    attention: {
      /** Names the card for assistive tech. */
      label: "Actie nodig",
      openBrain: `${TEAM_KNOWLEDGE_TITLE} openen`,
      openPersonal: "Mijn agent openen",
      conflictState: (files: number) => `${files === 1 ? "1 notitie" : `${files} notities`}. Er is niets verloren en je gesprekken werken gewoon door.`,
      mergingState: "Beide versies staan in de notities · nog samen te voegen",
      merging: "Samenvoegen gestart",
      repairing: "Hersteld",
    },
    proposal: {
      label: "Voorstel voor je voorkeuren",
      state: "Telt daarna mee in elk project · later te verwijderen bij je agent",
      yourBrain: "Mijn agent",
      rejected: "Geweigerd",
      /** A preference or share proposal that is no longer there (replaced, expired): one sentence for the code `proposal_not_found`. */
      gone: "Dit voorstel bestaat niet meer. Kijk of er een nieuw voorstel staat.",
    },
    // A change to USER.md or SOUL.md from the nightly dream (S4): one card per change.
    identity: {
      label: { "USER.md": "Voorstel voor wie je bent", "SOUL.md": "Voorstel voor hoe je agent werkt" },
      title: { "USER.md": "Bijwerken wie je bent", "SOUL.md": "Bijwerken hoe je agent werkt" },
      state: "Telt daarna mee in elk gesprek · later aan te passen bij je agent",
      /** With the reason the dream gave (B1.6). */
      stateWith: (reason: string) => `${reason} · Telt daarna mee in elk gesprek · later aan te passen bij je agent`,
      now: "Nu",
      becomes: "Wordt",
      added: "Komt erbij",
      update: "Bijwerken",
      updated: (file: string) => `${file} bijgewerkt`,
    },
    history: {
      title: "Geschiedenis",
      older: (count: number) => `Oudere wijzigingen (${count})`,
      actions: "Acties voor deze wijziging",
      /** The quiet line under a change (B1.6): who, when and the notes. Loose facts, so dots between them (DESIGN.md C7). */
      meta: (who: string, when: string, notes: readonly string[]) => [`${who} · ${when}`, notes.length ? listNames([...notes]) : null].filter((part) => part !== null).join(" · "),
      /**
       * A change BonzaiWork made, named by its kind (A9, A34, B1.5): the line from the kind and the note's name.
       * `own` is a change by hand outside a chat; `turn_reverted` takes the turn's title.
       */
      kinds: {
        own: () => "Zelf aangepast",
        project_made: () => "Project gemaakt",
        note_restored: (note: string | null) => (note ? `${note} teruggezet` : "Notitie teruggezet"),
        turn_reverted: (turn: string | null) => (turn ? `Ongedaan gemaakt: ${turn}` : "Wijziging ongedaan gemaakt"),
        setup: () => `${TEAM_KNOWLEDGE_TITLE} ingericht`,
        todo_done: () => "Taak afgevinkt",
        todo_open: () => "Taak weer open",
        todo_shared: () => "Taak gedeeld",
      } satisfies Record<HistoryKind, (name: string | null) => string>,
      /** The team's to-do list by its own name, not as a note (A38, W7). */
      todoList: "Takenlijst van het team",
    },
    technical: {
      title: "Technische details",
      link: "Link",
      /** Mijn agent's own place as the server stores it: only here, behind Technische details (A21). */
      address: "Adres",
      folder: "Map",
      lastSync: "Laatst gedeeld",
      /** The shared layer receives only: its last moment is an update, not a share. */
      lastUpdate: "Laatst bijgewerkt",
    },
    retest: "Opnieuw testen",
    // The BonzaiWork-onderdelen (brein-harnas-plan): what counts in every project. No "harnas" in view (C3).
    harness: {
      title: "Werkwijzen",
      fromBonzai: (version: string | null) => (version ? `Van BonzaiWork ${version}` : "Van BonzaiWork"),
      fromYou: "Van jou",
      /** How it starts; a command with two names shows both, "/delen of /share" (A26). */
      kinds: { skill: "Agent kiest zelf", command: commandNames, agent: "Altijd aan" },
      newSkill: "Nieuwe werkwijze",
      edit: "Bewerken",
      remove: "Verwijderen",
      emptyOwn: "Nog geen eigen werkwijzen. Kies in een project bij een werkwijze Overal gebruiken, of maak er hier een.",
      removeTitle: (name: string) => `${name} bij je agent weghalen?`,
      removeBody: "De werkwijze verdwijnt uit elk project. De geschiedenis van je agent houdt haar.",
      removed: "Werkwijze verwijderd",
      saved: "Werkwijze opgeslagen",
      // "Overal gebruiken" in a project's Werkwijzen (brein-harnas-plan §1.4).
      everywhere: "Overal gebruiken",
      everywhereTitle: (name: string) => `${name} overal gebruiken?`,
      everywhereBody: "De werkwijze komt bij Mijn agent en telt daarna in elk project. Kies of ze ook in dit project blijft staan.",
      everywhereKeep: "Hier laten staan",
      everywhereMove: "Hier weghalen",
      everywhereDone: "Staat nu bij Mijn agent en telt in elk project",
    },
    personal: {
      label: "Je agent",
      preferences: "Voorkeuren",
      preferencesRow: "Je voorkeuren",
      preferencesNone: "Nog geen voorkeuren vastgelegd",
      preferencesOpen: "Openen",
      privacy: "Privé",
      chats: "Gesprekken",
      chatsNone: "Nog geen gesprekken met je agent",
      excludedSave: "Opslaan",
      privateRepoLink: "Koppelen",
      /** The personal brain is required (delen-op-verzoek V1): its project stays, and it stays a brain. */
      required: "Je agent kun je niet weghalen of archiveren: elke chat in BonzaiWork werkt ermee.",
      /** The server's own words for "Loskoppelen" (bonzaiwork-brains server-hooks.ts); the demo says the same. */
      requiredBrain: "Je agent kun je niet loskoppelen: elke chat in BonzaiWork werkt ermee.",
    },
  },

  /**
   * Sharing notes with the team of a project (delen op verzoek, fase 5): the card in the chat that
   * proposed it, the line after the turn, and "Voor jou". One place for every sentence, in plain words:
   * "het team", "notitie", never git (C3). The final wording is for fase 7.
   */
  share: {
    label: "Delen met het team",
    title: (project: string) => `Delen met het team van ${project}`,
    /** The state line: what the team's history will say, and as whom. */
    as: (name: string, email: string) => `Als ${name} (${email})`,
    notes: (count: number) => (count === 1 ? "1 notitie" : `${count} notities`),
    /**
     * The folders a team brain has from the start, by their place in it (the project-brain template), said as a place
     * in plain Dutch (slotronde, review-2 rij 4): "bij <plek> van het team". Only there (juistheid K6); deeper down see
     * `deepFolders`.
     */
    folders: {
      "00 Inbox": "de inbox",
      "01 Journal": "het logboek",
      "01 Journal/Meetings": "de vergaderingen",
      "02 Sources": "de bronnen",
      "10 Projects": "de projecten",
      "20 Areas": "de aandachtsgebieden",
      "30 Resources": "de naslag",
      "30 Resources/Concepts": "de begrippen",
      "30 Resources/Methods": "de werkwijzen",
      "30 Resources/ADRs": "de besluiten",
      "30 Resources/Outputs": "de resultaten",
      "30 Resources/Prompts": "de opdrachten",
      "31 People": "de mensen",
    } satisfies Record<string, string>,
    /**
     * A folder with one of these names deeper down (a `Meetings` in a project of the team) is called what the other
     * places call it, not by its English name (G107). Any other folder deeper down keeps its own name.
     */
    deepFolders: {
      Meetings: "de vergaderingen",
    } satisfies Record<string, string>,
    /**
     * One line above each note in plain words (besluit C1): what it is and where it lands at the team. The path
     * follows small under it; the text itself stays the only, literal block.
     */
    noteWhat: {
      new: (name: string, place: string | null) => (place ? `Nieuwe notitie '${name}', bij ${place} van het team` : `Nieuwe notitie '${name}' bij het team`),
      changed: (name: string) => `Wijziging in '${name}' van het team`,
      appended: (name: string) => `Komt erbij in '${name}' van het team`,
      index: (lines: number) => `Komt erbij in de inhoudsopgave van het team: ${lines === 1 ? "één regel" : `${lines} regels`}`,
      todos: (lines: number) => `Komt erbij in de takenlijst van het team: ${lines === 1 ? "één taak" : `${lines} taken`}`,
    },
    /** What the team keeps, said before the click (A54, besluit C2): the name stays in the history, and nothing comes back. */
    lasting: "Je team ziet deze naam en dit adres, ook later in de geschiedenis. Terughalen kan niet: je kunt een notitie later aanpassen, of terugzetten naar een eerdere versie.",
    /** Reads before a changed note's lines: what the colours mean, for assistive tech too. */
    added: "Erbij",
    removed: "Weg",
    /** After a changed line that does not end the usual way, so a change of only the line ending shows (B8). */
    lineEnd: { crlf: "regeleinde van Windows", none: "geen regeleinde" },
    /** After a changed line that ends in white space, so a change of only that shows (V9); `other` is any other kind, such as a hard space (Y8). */
    trailing: (spaces: number, tabs: number, other: number) => {
      const parts = [
        spaces ? (spaces === 1 ? "1 spatie" : `${spaces} spaties`) : null,
        tabs ? (tabs === 1 ? "1 tab" : `${tabs} tabs`) : null,
        other ? (other === 1 ? "1 ander soort spatie" : `${other} andere soorten spaties`) : null,
      ].filter((part) => part !== null);
      const last = parts.pop();
      return `eindigt op ${parts.length ? `${parts.join(", ")} en ${last}` : last}`;
    },
    unchangedLines: (count: number) => (count === 1 ? "1 regel ongewijzigd" : `${count} regels ongewijzigd`),
    empty: "Deze notitie is leeg.",
    showWhole: "Hele notitie tonen",
    showChanges: "Alleen wijzigingen tonen",
    showAll: "Alles tonen",
    showLess: "Minder tonen",
    /** Next to "Delen" while a note is still folded: the click goes to the first one (U2). */
    viewFirst: (count: number) => `Bekijk eerst alle notities: nog ${count} ingeklapt`,
    share: "Delen",
    reject: "Niet delen",
    sharing: "Bezig met delen…",
    /** Afzien of intrekken: one name for not sharing (review-c). */
    withdraw: "Niet delen",
    review: "Bekijken en beslissen",
    /** In the dock under Bronnen, where the card itself is not (V3); the button is `review`. */
    pending: (title: string) => `Een voorstel om te delen met het team wacht op jou: ${title}`,
    /** Name and email show in what the team sees: asked on the card when they are not set, never filled in beforehand (R9, C6). */
    authorName: "Naam",
    authorEmail: "E-mail",
    /** Under a field that keeps "Delen" or "Opslaan" off (A46). */
    authorNameMissing: "Vul je naam in",
    authorEmailInvalid: "Vul een e-mailadres met @ in",
    /**
     * Under the card, once a click ended in an outcome that is not "shared": the user's own copy, in the folder
     * Niet gedeeld of the project, with the moment in the user's own time (W26, A42).
     */
    keptIn: (when: string) => `Je eigen kopie staat in je project, bij Niet gedeeld (${when}).`,
    // After the turn, in the chat.
    /** Names the notes: all of one or two, else the first two and how many more (U5). */
    done: (names: readonly string[]) => {
      const [first, second] = names;
      if (first === undefined) return "Gedeeld met het team";
      if (second === undefined) return `Gedeeld met het team: ${first}`;
      if (names.length === 2) return `Gedeeld met het team: ${first} en ${second}`;
      return `Gedeeld met het team: ${first}, ${second} en nog ${names.length - 2} andere`;
    },
    /** After "Niet delen": the chat keeps saying that nothing went to the team (U1). */
    declined: (title: string) => (title ? `Niet gedeeld: ${title}. Er is niets naar het team gegaan.` : "Niet gedeeld. Er is niets naar het team gegaan."),
    /** What a proposal waits for (A48): a connection, or the team knowledge that is briefly not there. */
    waiting: {
      connection: "Wacht op verbinding. Wordt gedeeld zodra je weer online bent.",
      layer: `Wacht tot de ${TEAM_KNOWLEDGE} van dit project weer bereikbaar is. Wordt daarna vanzelf gedeeld.`,
    },
    /** A note in a sentence about it: by its name, never its folder (B2); the team's own lists by what they are (W7, W27). */
    noteRef: { named: (name: string) => `'${name}'`, index: "de inhoudsopgave", todos: "de takenlijst" },
    /** Why nothing was shared, per code (B1.3). */
    problem: {
      unsafe_path: (outcome: ShareProblemData) => `Niet gedeeld: ${outcome.note ?? "een notitie"} kan niet op die plek bij het team staan. Vraag de agent een andere plek te kiezen.`,
      too_large: (outcome: ShareProblemData) => `Niet gedeeld: ${outcome.note ?? "een notitie"} is te groot om te delen.`,
      secret: (outcome: ShareProblemData) =>
        `Niet gedeeld: in ${outcome.note ?? "een van de notities"} staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent het weg te halen en deel opnieuw.`,
      not_clean: `Niet gedeeld: de ${TEAM_KNOWLEDGE} van dit project kon niet worden bijgewerkt. Kijk bij Instellingen › ${TEAM_KNOWLEDGE_TITLE} van het project.`,
      /** A lock, not a failure (A41, DESIGN.md C5): who can change it. */
      read_only: "Niet gedeeld: je mag niets delen met het team van dit project. De beheerder van het team kan dat aanzetten.",
      no_access: "Niet gedeeld: BonzaiWork heeft geen toegang tot het team van dit project. De beheerder van het team kan je toegang geven.",
      /** No button to let the agent merge (besluit C7): the sentence says what to do. */
      conflict: (outcome: ShareProblemData) =>
        `Niet gedeeld: ${outcome.by ?? "iemand van je team"} wijzigde ${outcome.note ?? "een van deze notities"} net eerder. Vraag de agent beide samen te voegen en deel opnieuw.`,
      /** The same for a note that was new: nobody changed it, the team got one by that name meanwhile (review-c 11). */
      conflictNew: (outcome: ShareProblemData) =>
        outcome.note
          ? `Niet gedeeld: bij het team staat intussen al een notitie ${outcome.note} met deze naam. Vraag de agent beide samen te voegen en deel opnieuw.`
          : "Niet gedeeld: bij het team staat intussen al een notitie met deze naam. Vraag de agent beide samen te voegen en deel opnieuw.",
      layer_gone: `Niet gedeeld: dit project heeft geen ${TEAM_KNOWLEDGE} meer.`,
      /** The sign is in the team's note (an addition to a file a colleague edited): a colleague removes it, not the agent. */
      hidden_characters: (outcome: ShareProblemData) =>
        `Niet gedeeld: in ${outcome.note ?? "een notitie"} van het team staat een teken dat BonzaiWork niet doorlaat: je ziet het niet, of het draait de leesrichting om. Vraag iemand van je team het daar weg te halen.`,
      /** Approved before BonzaiWork restarted, and not sent after it (A49). */
      restarted: "Niet gedeeld: BonzaiWork werd herstart voordat het voorstel kon gaan. Vraag de agent opnieuw te delen met /delen.",
      unknown: "Delen lukte niet. Er is niets gedeeld. Probeer het opnieuw.",
    },
    // What the server answers to a click that cannot go ahead: the sentences of SERVER_MESSAGES in live/http.ts, which the demo throws too.
    errors: {
      changed: "Dit voorstel is intussen veranderd. Bekijk het opnieuw.",
      decided: "Dit voorstel is al afgehandeld.",
    },
    /** A share on a project's row and in the palette. */
    need: (share: Pick<ShareProposal, "state" | "title">) => (share.state === "open" ? `Delen met het team · ${share.title}` : `Niet gedeeld · ${share.title}`),
  },

  // Words the primitives own: fixed statuses and progress (brief §12).
  ui: {
    status: {
      /** The agent is working (electric, pulsing). */
      running: "Bezig",
      /** The agent waits for a decision (amber). */
      waiting: "Wacht op jou",
      /** The turn ended in an error (red). */
      failed: "Mislukt",
      /** A capability is blocked by policy or a missing key (lock, neutral ink; P4, C5). */
      locked: "Vergrendeld",
    },
    progress: {
      /** Read to assistive tech while a bar has no value yet. */
      indeterminate: "Bezig",
    },
    /** The icon button next to a folder path: opens that folder in the system's file manager. */
    openFolder: {
      finder: "Openen in Finder",
      explorer: "Openen in Verkenner",
      files: "Openen in bestandsbeheer",
      failed: "Deze map is niet geopend. Controleer of hij nog bestaat.",
    },
  },

  common: {
    close: "Sluiten",
    cancel: "Annuleren",
    undo: "Ongedaan maken",
    loading: "Laden",
    more: "Meer",
    details: "Details",
    optional: "optioneel",
  },

  errors: {
    /** Per code of the local server (B1.1). */
    server: serverErrorCopy,
    generic: "Er ging iets mis. Probeer het opnieuw.",
    /** The turn's failure as a sentence with its fix (T2, C3: never a routing name). */
    chat: {
      key_missing: { text: "Dit project heeft nog geen toegangscode", action: "Toegangscode koppelen" },
      key_rejected: { text: "De toegangscode van dit project is geweigerd", action: "Toegangscode vervangen" },
      budget_exceeded: { text: "Het budget van de toegangscode is op", action: "Budget verhogen" },
      rate_limited: { text: "De server krijgt even te veel verzoeken", action: "Opnieuw proberen" },
      litellm_unreachable: { text: "De server is niet bereikbaar", action: "Opnieuw proberen" },
      model_unavailable: { text: "Dit model is niet beschikbaar voor deze toegangscode", action: "Ander model kiezen" },
      unknown: { text: "Het antwoord is mislukt", action: "Opnieuw proberen" },
    } satisfies Record<ChatErrorKind, { text: string; action: string }>,
  },

  /** Working with the team without a share card (fase 6). */
  team: teamCopy,

  /** The steps of a turn (B1.7). */
  tools: toolsCopy,

  /** The starters of a project and of a routine (B1.10). */
  starters: startersCopy,

  /** The new UI (docs/bonzaiwork/ui-v2.md): one file per area so parallel work does not collide. */
  ui2: {
    shell: shellCopy,
    session: sessionCopy,
    project: projectCopy,
    home: homeCopy,
    global: globalCopy,
  },
} as const;
