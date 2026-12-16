import { SHARED_FOLDER } from "@bonzaiwork/policy";

/**
 * One whole sentence per code of the server (fase 7, B1.3): the server says what went wrong with a code, and
 * the app picks its own sentence here. The server's own sentence only shows behind "Technische details". Same
 * rules as src/copy.ts: Dutch, plain words and never git (C3), what happened plus what to do next (C6).
 *
 * `TEAM_KNOWLEDGE` is the one word for the knowledge of a team that a project receives (besluit C4): change it
 * here and every sentence follows.
 */
export const TEAM_KNOWLEDGE = "teamkennis";
/** The word at the start of a sentence or as a title. */
export const TEAM_KNOWLEDGE_TITLE = `${TEAM_KNOWLEDGE.charAt(0).toUpperCase()}${TEAM_KNOWLEDGE.slice(1)}`;

const ACCESS_LOCKED = "Je toegang tot de server van je team staat op slot op deze computer. Vraag je beheerder om je toegang te ontgrendelen.";
const MISSING_PART = "Op deze computer ontbreekt een onderdeel waarmee BonzaiWork de server van je team bereikt. Vraag je beheerder om hulp.";

export const problemCopy = {
  /**
   * Testing a link (`check-remote`): `problem` of the answer, or `link` when it is no link at all. `blocked`
   * says who can change it; those show in neutral ink with a lock, not in red (DESIGN.md C5, P4).
   */
  link: {
    sentences: {
      link: "Plak de link die je van je beheerder kreeg; hij begint met https://",
      no_access: "Je hebt geen toegang tot wat op deze link staat. Je beheerder kan je toegang geven.",
      key_locked: ACCESS_LOCKED,
      read_only: "Je kunt lezen wat op deze link staat, maar niet wijzigen. Je beheerder kan je schrijfrechten geven.",
      not_found: "Op deze link staat niets. Controleer de link, of vraag je beheerder om de goede.",
      unreachable: "De server van deze link is niet bereikbaar. Probeer het later opnieuw.",
      offline: "Er is geen verbinding. Controleer of je online bent en test de link opnieuw.",
      host_changed: "De server van deze link meldt zich met een andere code dan op deze computer bekend is. Je beheerder moet dit eerst op deze computer in orde maken; daarna kun je de link opnieuw testen.",
      ssh_missing: MISSING_PART,
    } satisfies Record<string, string>,
    /** Problems that are a lock, not a failure. */
    blocked: ["no_access", "key_locked", "read_only", "host_changed"] as readonly string[],
    general: "De link testen lukte niet. Probeer het opnieuw.",
  },

  /** Why adding or setting up the team knowledge failed (a job's `problem`): one verb, toevoegen, everywhere (C2). */
  fetch: {
    sentences: {
      offline: "Er is geen verbinding. Controleer of je online bent en probeer het opnieuw.",
      unreachable: "De server van je team is niet bereikbaar. Probeer het later opnieuw.",
      not_a_brain: `Op deze link staat geen ${TEAM_KNOWLEDGE}. Plak de link die je van je beheerder kreeg.`,
      not_found: "Op deze link staat niets (meer). Kies een andere link.",
      no_access: "Je hebt geen toegang tot wat op deze link staat. Vraag je beheerder je toegang te geven.",
      key_locked: ACCESS_LOCKED,
      /** An empty place that refuses what BonzaiWork sets up there (A14). */
      read_only: "Op deze link laat je team BonzaiWork niet schrijven; vraag je beheerder om schrijfrechten.",
      host_unknown: "BonzaiWork kent de server van deze link nog niet. Test de link opnieuw, en vertrouw de server alleen als je beheerder zegt dat het de goede is.",
      host_changed: "De server van je team meldt zich anders dan eerst. Vraag je beheerder of dat klopt.",
      rejected: "Iemand anders wijzigde net iets bij je team. Probeer het zo opnieuw.",
      ssh_missing: MISSING_PART,
      cancelled: `Het toevoegen is gestopt: de ${TEAM_KNOWLEDGE} of het project werd intussen weggehaald.`,
      /** The server restarted halfway (`job_not_found`): its job is gone. */
      interrupted: "Het toevoegen werd onderbroken. Probeer het opnieuw.",
    } satisfies Record<string, string>,
    general: "Toevoegen lukte niet. Probeer het opnieuw.",
  },

  /**
   * What stops the team knowledge of a project, or Mijn agent (a status's `problem`). The card's title says that
   * it stopped; these say why and what to do.
   */
  status: {
    sentences: {
      host_changed: "De server meldt zich met een andere code dan BonzaiWork kende. Vraag je beheerder of dat klopt; tot dan wordt er niets bijgewerkt.",
      host_unknown: "BonzaiWork kent de server van je team op deze computer niet meer. Vraag je beheerder of het de goede is; tot dan wordt er niets bijgewerkt.",
      /** Usually someone else was first; it can also last (the server keeps refusing): then the administrator helps. */
      rejected: "De wijziging werd net geweigerd, meestal omdat iemand anders tegelijk iets wijzigde. Opnieuw proberen helpt meestal; blijft het misgaan, vraag dan je beheerder om hulp.",
      config_changed: "De instellingen zijn buiten BonzaiWork om veranderd. Herstellen zet ze terug; je notities blijven staan.",
      remote_changed: "Deze map wijst naar een andere plek dan waar hij vandaan kwam. Herstellen zet de plek terug; je notities blijven staan.",
      branch_changed: "Deze map staat op een andere versie dan die van je team. Herstellen zet hem terug; je notities blijven staan.",
      history_rewritten: "De geschiedenis van je team is buiten BonzaiWork om veranderd. Er is niets verstuurd; vraag je beheerder wat er gebeurde.",
      no_access: "Je hebt via deze link geen toegang meer. Vraag je beheerder je toegang te geven.",
      key_locked: ACCESS_LOCKED,
      not_found: "Op deze link staat niets meer. Vraag je beheerder waar het naartoe is.",
      read_only: "Via deze link kun je lezen maar niet wijzigen. Vraag je beheerder om schrijfrechten.",
      unreachable: "De server is niet bereikbaar. Bijwerken gaat vanzelf verder zodra hij terug is.",
      offline: "Geen verbinding. Bijwerken gaat vanzelf verder als je weer online bent.",
      ssh_missing: MISSING_PART,
    } satisfies Record<string, string>,
    general: "Bijwerken lukte niet. Probeer het opnieuw.",
  },

  /**
   * Codes whose sentence names data of the server (`errorData`): the place, the count, the limit. A note is named
   * by its name, never its folder or file name (B2).
   */
  statusWithData: {
    secret: (notes: readonly string[]) =>
      notes.length === 1
        ? `Niet gedeeld: in ${notes[0]} staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent het weg te halen.`
        : `Niet gedeeld: in ${notes.length} notities staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent het weg te halen.`,
    /** The same in Mijn agent, which shares with nobody: it keeps its notes in your own storage (review-c 4). */
    secretOwn: (notes: readonly string[]) =>
      notes.length === 1
        ? `Niet bewaard in je eigen opslag: in ${notes[0]} staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent het weg te halen.`
        : `Niet bewaard in je eigen opslag: in ${notes.length} notities staat iets wat op een wachtwoord of sleutel lijkt. Vraag de agent het weg te halen.`,
    merge_unfinished: (count: number) =>
      `In ${count === 1 ? "1 notitie" : `${count} notities`} staan nog twee versies. Laat de agent het opnieuw doen, of voeg ze zelf samen.`,
    local_changes: (note: string) => `Bijwerken wacht: ${note} is hier gewijzigd, maar kan niet mee. Zet de wijziging terug of bewaar het bestand ergens anders.`,
    not_a_file: (note: string) => `Bijwerken wacht: ${note} is hier geen gewone notitie meer. Maak er weer een gewone notitie van en probeer het opnieuw.`,
    incoming_refused: (note: string) => `Bijwerken gestopt: van een ander apparaat kwam ${note} binnen, en dat neemt BonzaiWork niet over. Er is niets verloren. Zet je eigen opslag terug naar de stand van daarvoor en probeer het opnieuw.`,
    incoming_excluded: (note: string) => `Bijwerken gestopt: op een ander apparaat is ${note} gewijzigd, in een map die je hier hebt uitgesloten. Er is niets verloren. Sluit de map op beide apparaten uit, of op geen van beide, en probeer het opnieuw.`,
    incoming_too_large: (note: string) => `Bijwerken gestopt: van een ander apparaat kwam ${note} binnen, en die is te groot. Er is niets verloren. Zet je eigen opslag terug naar de stand van daarvoor en probeer het opnieuw.`,
    incoming_over_local: (note: string) => `Bijwerken wacht: ${note} komt binnen op een plek waar hier al iets anders staat. Er is niets overschreven. Verplaats wat hier staat en probeer het opnieuw.`,
    keep_failed: `Bijwerken wacht: wat je in de map van het team wijzigde, kon BonzaiWork niet bewaren bij je eigen bestanden. Er is niets weggehaald. Probeer het opnieuw; blijft het misgaan, vraag dan je beheerder.`,
    /** Too many files, or (`keep_too_much_size`) too much at once: the server's data says which (`found`, `limit`). */
    keep_too_much: (files: number, limit: number) =>
      `Bijwerken wacht: in de map van het team is meer gewijzigd dan BonzaiWork in één keer bewaart (${files} bestanden, hoogstens ${limit}). Er is niets weggehaald. Kopieer wat je wilt houden naar je eigen bestanden, haal de ${TEAM_KNOWLEDGE} weg en voeg die opnieuw toe.`,
    keep_too_much_size: (size: string, limit: string) =>
      `Bijwerken wacht: in de map van het team is meer gewijzigd dan BonzaiWork in één keer bewaart (${size}, hoogstens ${limit}). Er is niets weggehaald. Kopieer wat je wilt houden naar je eigen bestanden, haal de ${TEAM_KNOWLEDGE} weg en voeg die opnieuw toe.`,
    keep_unsafe_name: (note: string) => `Bijwerken wacht: in de map van het team staat ${note}, met een naam die BonzaiWork niet veilig kan bewaren. Geef het een andere naam of haal het weg, en probeer het opnieuw.`,
    keep_folder_in_place: (note: string) => `Bijwerken wacht: in de map van het team staat een map op de plek van ${note}. Verplaats die map naar je eigen bestanden en probeer het opnieuw.`,
  },

  /** Advice that blocks nothing (a status's `notices`). A folder with kept copies has its own button to open it. */
  notices: {
    kept_copies: "Wat niet gedeeld kon worden, staat bewaard bij je eigen bestanden, alleen op deze computer.",
    kept_shared: `Wat je in de map van het team wijzigde, staat bewaard bij je eigen bestanden. De ${TEAM_KNOWLEDGE} is weer zoals het team die deelt.`,
    not_restored: "Dit bestand zet BonzaiWork niet terug: het is geen gewone notitie, of het hoort bij je agent zelf. Het blijft zoals het is.",
    not_reverted: "Deze wijziging maakt BonzaiWork niet ongedaan: ze raakte ook iets wat geen gewone notitie is. Zet de notities een voor een terug.",
    revert_conflict: "Deze wijziging is niet zomaar ongedaan te maken: daarna is nog aan dezelfde notities gewerkt. Zet de notities een voor een terug.",
  },

  /**
   * A file of the server's own it could not (wholly) read at its start (`storage` of the brains list, G82, G89): per
   * code a title and one sentence with what to do now, per file. `lost` is said at the first start, not on Voor jou.
   */
  storage: {
    titles: {
      restored: `Mijn agent en je ${TEAM_KNOWLEDGE} zijn hersteld`,
      kept_aside: {
        "shares.json": "Open voorstellen om te delen zijn weg",
        "proposals.json": "Open voorstellen voor je voorkeuren zijn weg",
      },
      not_saved: "Wijzigingen worden niet bewaard",
    },
    restored: `BonzaiWork kon niet lezen welke ${TEAM_KNOWLEDGE} bij je projecten hoort en hoe Mijn agent is ingesteld. Het gebruikt de laatste goede versie; er is niets verloren.`,
    kept_aside: {
      "shares.json": "Je open voorstellen om te delen waren niet meer te lezen en zijn weg. Wil je nog iets delen, vraag het de agent opnieuw.",
      "proposals.json": "Open voorstellen voor je voorkeuren waren niet meer te lezen en zijn weg. Je voorkeuren zelf staan er nog.",
    },
    not_saved: {
      "brains.json": `BonzaiWork kan nu niet bewaren welke ${TEAM_KNOWLEDGE} bij je projecten hoort en hoe Mijn agent is ingesteld. Start de app opnieuw; wat je tot dan aan je ${TEAM_KNOWLEDGE} of Mijn agent verandert, is daarna weg. Blijft deze melding staan, vraag dan je beheerder om hulp.`,
      "shares.json": "BonzaiWork kan de voorstellen om te delen nu niet bewaren. Start de app opnieuw; wat je tot dan beslist, is daarna weg. Blijft deze melding staan, vraag dan je beheerder om hulp.",
      "proposals.json": "BonzaiWork kan de voorstellen voor je voorkeuren nu niet bewaren. Start de app opnieuw; wat je tot dan beslist, is daarna weg. Blijft deze melding staan, vraag dan je beheerder om hulp.",
    },
    /** At the first start, after `lost`: the folders are still there, so adding again brings everything back. */
    lost: `BonzaiWork kon niet lezen welke ${TEAM_KNOWLEDGE} bij je projecten hoort en hoe Mijn agent is ingesteld. Je mappen en notities staan er nog. Maak hieronder een project; Mijn agent maakt BonzaiWork daarbij weer zelf. Voeg daarna bij je projecten de ${TEAM_KNOWLEDGE} opnieuw toe; dan is alles terug.`,
  },

  /** Why the team knowledge is not (wholly) in the project (a brain's `link.blockedBy`, A29). */
  linkBlocked: {
    link_taken: `Er staat al een eigen map met de naam ${SHARED_FOLDER} in dit project. Geef die map een andere naam; daarna komt de ${TEAM_KNOWLEDGE} erbij.`,
    config_invalid: `De instellingen van dit project zijn onleesbaar, dus werkwijzen en afspraken van je team doen nog niet mee. Vraag de agent de instellingen van dit project te herstellen.`,
  },
} as const;
