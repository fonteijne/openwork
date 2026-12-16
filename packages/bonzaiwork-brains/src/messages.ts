import { SHARED_LAYER_MESSAGES } from "@bonzaiwork/policy";

import type { RemoteProblem } from "./ssh.ts";
import type { Refusal } from "./trust.ts";

/** What came in, in words, and why it is not taken (SYNC_MESSAGES.incomingRefused). */
const RUNS = "want het kan iets uitvoeren op deze computer";
const INCOMING: Record<Exclude<Refusal, "excluded">, { what: string; why: string }> = {
  link: { what: "een snelkoppeling naar een andere plek", why: "want het kan bestanden of gegevens van deze computer aan de AI geven" },
  nested: { what: "een map die zijn inhoud van een andere plek haalt", why: RUNS },
  not_markdown: { what: "een bestand dat geen notitie is", why: "want tussen je apparaten gaan alleen notities heen en weer" },
  engine: { what: "een skill, commando of instelling voor de AI", why: "want die blijven op het apparaat waar ze gemaakt zijn" },
  kept_here: { what: "een bestand in een map die nooit gedeeld wordt", why: "want wat daarin staat, blijft op elk apparaat zoals het daar is" },
  tools: { what: "een hulpmiddel dat iets uitvoert", why: RUNS },
};

/** Bytes as the user reads them: "6 kB", "0,4 MB", "12 MB"; never "0,0 MB" (U6). */
function megabytes(bytes: number): string {
  if (bytes < 100 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} kB`;
  const value = bytes / (1024 * 1024);
  return `${value < 10 ? value.toFixed(1).replace(".", ",") : Math.round(value)} MB`;
}

type Amount = { files: number; bytes: number };
const files = (count: number): string => (count === 1 ? "één bestand" : `${count} bestanden`);

/**
 * What a brain's status says when something stops it (BrainStatus.error).
 * Dutch, what happened plus what to do next (DESIGN.md C6), no git words
 * (C3). The English git/ssh text only goes to the log.
 */
export function remoteProblemMessage(problem: RemoteProblem, platform: NodeJS.Platform = process.platform): string {
  switch (problem) {
    case "host_unknown":
      return "De server van dit brein is nog onbekend. Controleer de vingerafdruk en bevestig hem.";
    case "host_changed":
      return "De server van dit brein meldt zich anders dan eerst. Bijwerken is gestopt; vraag je beheerder of dit klopt.";
    case "no_access":
      return "Je account heeft geen toegang tot dit brein. Vraag de beheerder je toe te voegen, of controleer of je SSH-sleutel bij je account staat.";
    case "key_locked":
      return platform === "win32"
        ? "Je SSH-sleutel is vergrendeld. Zet in Services de 'OpenSSH Authentication Agent' aan en voeg je sleutel toe met ssh-add."
        : "Je SSH-sleutel is vergrendeld. Ontgrendel hem in je sleutelhanger of voeg hem toe met ssh-add.";
    case "not_found":
      return "Dit brein bestaat niet (meer) op deze plek. Controleer de link.";
    case "read_only":
      return "Je kunt dit brein lezen maar niet wijzigen. Je wijzigingen blijven op deze laptop; vraag de beheerder om schrijfrechten.";
    case "rejected":
      return "Iemand anders deelde net een wijziging. Probeer het zo opnieuw.";
    case "unreachable":
      return "De server van dit brein is niet bereikbaar. Je wijzigingen worden gedeeld zodra hij terug is.";
    case "offline":
      return "Geen verbinding. Je wijzigingen worden gedeeld zodra je weer online bent.";
    case "ssh_missing":
      return platform === "win32"
        ? "SSH ontbreekt op deze computer. Zet 'OpenSSH-client' aan via Instellingen > Optionele onderdelen."
        : "SSH ontbreekt op deze computer. Installeer de OpenSSH-client.";
    case "unknown":
      return "Bijwerken lukte niet. Probeer het opnieuw; blijft het misgaan, vraag dan je beheerder.";
  }
}

/**
 * Why fetching a project's shared layer failed (a job's `error`, contract B8): it only receives, so
 * no connection is not about sharing. The sentences the demo gives too are in `@bonzaiwork/policy`.
 * A job only sends when it sets up an empty place with the template: `read_only` is that place
 * refusing it (fase 7, A14), never "your changes".
 */
export function fetchProblemMessage(problem: RemoteProblem, platform: NodeJS.Platform = process.platform): string {
  if (problem === "offline") return SHARED_LAYER_MESSAGES.fetchOffline;
  if (problem === "unreachable") return SHARED_LAYER_MESSAGES.fetchUnreachable;
  if (problem === "read_only") return "De plek van je team laat BonzaiWork niet schrijven; vraag je beheerder om schrijfrechten.";
  if (problem === "unknown") return "Ophalen lukte niet. Probeer het opnieuw; blijft het misgaan, vraag dan je beheerder.";
  return remoteProblemMessage(problem, platform);
}

/**
 * Why testing a link failed (`POST /bonzaiwork/brains/check-remote`, `message`; fase 7, B1.3): nothing is shared or
 * fetched yet, so no connection is said as when fetching, and nothing about changes.
 */
export function checkProblemMessage(problem: RemoteProblem, platform: NodeJS.Platform = process.platform): string {
  if (problem === "offline" || problem === "unreachable") return fetchProblemMessage(problem, platform);
  if (problem === "unknown") return "De link testen lukte niet. Controleer de link en probeer het opnieuw.";
  return remoteProblemMessage(problem, platform);
}

export const SYNC_MESSAGES = {
  // Every file at once, with the kind and the line: a chat fixes them in one go instead of one per round.
  secret: (hits: ReadonlyArray<{ path: string; reason: string; line?: number }>) => {
    const named = hits.map((hit) => `${hit.path} (${hit.line ? `${hit.reason}, regel ${hit.line}` : hit.reason})`);
    return hits.length === 1
      ? `Niet gedeeld: ${named[0]} lijkt een wachtwoord of sleutel te bevatten. Haal het weg en probeer opnieuw.`
      : `Niet gedeeld: ${hits.length} bestanden lijken een wachtwoord of sleutel te bevatten: ${named.join("; ")}. Haal ze weg en probeer opnieuw.`;
  },
  configChanged: "De instellingen van dit brein zijn buiten BonzaiWork om veranderd. Bijwerken is gestopt; kies Herstellen.",
  remoteChanged: "Dit brein wijst naar een andere plek dan waar je het vandaan haalde. Bijwerken is gestopt; kies Herstellen.",
  branchChanged: "Dit brein staat op een andere versie dan de gedeelde. Bijwerken is gestopt; kies Herstellen.",
  historyRewritten: "De gedeelde geschiedenis van dit brein is buiten BonzaiWork om herschreven. Er is niets verstuurd; vraag de beheerder wat er gebeurde.",
  conflict: "Jij en een ander wijzigden hetzelfde. Er is niets verloren; kies hoe je verder wilt.",
  merging: "Beide versies staan in de notities; een chat voegt ze samen. Daarna deelt BonzaiWork weer.",
  mergeUnfinished: (count: number) => `In ${count === 1 ? "één notitie staan" : `${count} notities staan`} nog twee versies. Laat de AI het opnieuw doen, of voeg ze zelf samen.`,
  revertConflict: "Deze beurt is niet zomaar terug te draaien: er is daarna nog aan dezelfde notities gewerkt. Zet de notities een voor een terug.",
  unrelatedRemote: "Deze repository is niet leeg en hoort niet bij dit brein. Kies een lege, private repository.",
  /** Status of a project's shared layer while its server does not answer (it only receives; fase 3). */
  unreachableShared: "De server van dit brein is niet bereikbaar. De gedeelde laag wordt bijgewerkt zodra hij terug is.",
  localChanges: (files: readonly string[]) => `Bijwerken wacht: ${files.slice(0, 3).join(", ")}${files.length > 3 ? ` en ${files.length - 3} meer` : ""} ${files.length === 1 ? "is" : "zijn"} hier gewijzigd en kan niet vastgelegd worden (alleen lezen, of groter dan 10 MB). Zet de wijziging terug of bewaar het bestand elders.`,
  /** A note shared before is no regular file here any more (a link): it is not recorded, and an update waits on it (X1). */
  notAFile: (files: readonly string[]) => `Bijwerken wacht: ${files.slice(0, 3).join(", ")}${files.length > 3 ? ` en ${files.length - 3} meer` : ""} ${files.length === 1 ? "is" : "zijn"} hier geen gewone notitie meer maar een snelkoppeling, en die deelt BonzaiWork niet. Maak er weer een gewone notitie van, of haal de snelkoppeling weg, en probeer het opnieuw.`,
  /** The personal brain did not take in what came from its own repository (ronde 3, M1). */
  incomingRefused: (path: string, refusal: Refusal) => refusal === "excluded"
    // A folder the user excluded on this device (fase 4, ronde 6, F1), where another device made or changed a note (Z1):
    // only what really comes in there stops the brain, so both ways out work and neither destroys anything.
    ? `Bijwerken gestopt: op een ander apparaat is een notitie gemaakt of gewijzigd in een map die je op dit apparaat hebt uitgesloten (${path}). BonzaiWork neemt die hier niet over, want wat in een uitgesloten map staat, gaat niet heen en weer. Er is niets bijgewerkt en niets verloren. Wil je die map op dit apparaat toch delen, haal hem dan weg bij Uitgesloten mappen. Wil je hem nergens delen, sluit dezelfde map dan ook uit op het andere apparaat en deel daar. Probeer het daarna opnieuw.`
    : `Bijwerken gestopt: er kwam ${INCOMING[refusal].what} binnen in je agent (${path}). BonzaiWork neemt dat niet over, ${INCOMING[refusal].why}. Er is niets bijgewerkt en niets verloren. Alleen weghalen helpt niet, want het staat ook in de geschiedenis: zet je privérepo terug naar de stand van vóór dit bestand en probeer het opnieuw.`,
  /** The personal brain did not take in a file larger than what it shares itself (fase 4, ronde 6, F3). */
  incomingTooLarge: (path: string, limit: number) => `Bijwerken gestopt: er kwam een notitie binnen in je agent die groter is dan ${megabytes(limit)} (${path}). BonzaiWork neemt die niet over, want zo grote bestanden deelt BonzaiWork ook zelf niet. Er is niets bijgewerkt en niets verloren. Alleen weghalen helpt niet, want het staat ook in de geschiedenis: zet je privérepo terug naar de stand van vóór dit bestand en probeer het opnieuw.`,
  /** Something of the repository would land on a file of this computer that is not shared, such as one in an excluded folder (W1). */
  incomingOverLocal: (path: string) => `Bijwerken wacht: er komt een notitie binnen op een plek waar op deze computer al iets staat dat niet gedeeld wordt (${path}). Er is niets bijgewerkt en niets overschreven. Verplaats het hier naar een andere plek, of haal de notitie in je privérepo weg, en probeer het opnieuw.`,
  /** "Zet deze notitie terug" for what the personal brain does not share (W1). */
  notRestored: "Dit bestand zet BonzaiWork niet terug: het is geen gewone notitie, het staat in een map die niet gedeeld wordt, of het hoort bij je agent zelf (een skill, commando of instelling), en dat blijft zoals het op deze computer is.",
  /** "Draai deze beurt terug" for a turn that also changed what the personal brain does not share (W1). */
  notReverted: "Deze beurt draait BonzaiWork niet terug: hij veranderde ook iets dat geen gewone notitie is, in een map staat die niet gedeeld wordt, of bij je agent zelf hoort, en dat blijft zoals het op deze computer is. Zet de notities een voor een terug.",
  /** A project's shared layer was changed outside BonzaiWork and no copy could be kept in its werkmap (ronde 3, C1). */
  keepFailed: "Bijwerken wacht: in de gedeelde laag is buiten BonzaiWork om iets gewijzigd, en daar kon geen kopie van bewaard worden in de map _bewaard van het project. Er is niets weggehaald. Zorg dat de projectmap er is en dat er niets anders _bewaard heet, en probeer het opnieuw.",
  /** More was changed in a project's shared layer outside BonzaiWork than it keeps in one go (ronde 4, S4). */
  keepTooMuch: (found: Amount, limit: Amount) => `Bijwerken wacht: in de gedeelde laag is buiten BonzaiWork om meer gewijzigd dan BonzaiWork in één keer bewaart (${found.files > limit.files ? `${files(found.files)}; hoogstens ${files(limit.files)}` : `${files(found.files)}, ${megabytes(found.bytes)}; hoogstens ${files(limit.files)} en ${megabytes(limit.bytes)}`}). Er is niets weggehaald en niets bijgewerkt. Kopieer eerst wat je wilt houden uit _gedeeld naar je eigen map. Haal daarna de gedeelde laag weg bij het project en voeg hem opnieuw toe: dan staat er weer precies wat het team deelt.`,
  /** A file in a project's shared layer that cannot be kept under its name (ronde 4, J2). */
  keepUnsafeName: (path: string) => `Bijwerken wacht: in de gedeelde laag staat buiten BonzaiWork om een bestand met een naam die BonzaiWork niet veilig kan bewaren (${path}). Er is niets weggehaald en niets bijgewerkt. Geef het in _gedeeld een naam zonder \\ of onzichtbare tekens, of haal het weg, en probeer het opnieuw.`,
  /** A folder in a project's shared layer where the team has a file (ronde 5, U6). */
  keepFolderInPlace: (path: string) => `Bijwerken wacht: in de gedeelde laag staat buiten BonzaiWork om een map op de plek van een bestand van het team (${path}). Er is niets weggehaald en niets bijgewerkt. Verplaats die map uit _gedeeld naar je eigen map, of haal hem weg, en probeer het opnieuw.`,
  keptCopies: (folder: string) => `Wat niet gedeeld kon worden, staat bewaard in ${folder}/ (alleen op deze laptop).`,
  /** What was changed in a project's shared layer outside BonzaiWork is kept in its werkmap (fase 7, A28). */
  keptShared: (folder: string) => `Wat je in de map van het team wijzigde, staat bewaard bij je eigen bestanden, in ${folder}/. De teamkennis is weer zoals het team hem deelt.`,
} as const;

/**
 * What `brein_delen` answers the AI (delen-op-verzoek fase 5, D1, D14): one sentence per problem with the path
 * (and for a secret the line, never the text), so that it can fix it and offer again. The user reads none of
 * these; what the user reads is in the app (`copy.ts`), from the codes.
 */
/**
 * What does not fit in one proposal (D4): the user chooses less, or shares in two goes. Never the AI on its own: a new
 * proposal replaces the card that is open in the chat, so a second part would take the first card away unseen.
 */
const NOT_AT_ONCE = "Zeg de gebruiker dat het niet in één keer past: hij kiest minder, of deelt in twee keer, de tweede keer pas als hij over de eerste kaart besliste. Bied niet zelf een deel aan: een nieuw voorstel vervangt de kaart die nu open staat in deze chat.";

/** "de derde notitie": the place of a note in a proposal (at most `SHARE_LIMITS.notes`, 20), as a word. */
const ORDINALS = [
  "eerste", "tweede", "derde", "vierde", "vijfde", "zesde", "zevende", "achtste", "negende", "tiende",
  "elfde", "twaalfde", "dertiende", "veertiende", "vijftiende", "zestiende", "zeventiende", "achttiende", "negentiende", "twintigste",
];

export const SHARE_MESSAGES = {
  proposed: (count: number, project: string) => `De deelkaart staat bij de gebruiker (${count === 1 ? "één notitie" : `${count} notities`} voor het team van ${project}). Stop nu. Schrijf niets meer en zeg niet dat het gedeeld is: dat gebeurt pas als de gebruiker klikt.`,
  noSession: "Ik weet niet uit welke chat dit komt; delen lukt nu niet.",
  // What the AI says on to the user (B1.12): the word of the app for the team's knowledge (C4), and the place as the app names it.
  noLayer: "Dit project deelt nog geen teamkennis. Zeg de gebruiker dat hij teamkennis kan toevoegen in de instellingen van het project, bij Brein.",
  readOnly: "Op dit apparaat kun je niet delen.",
  busy: "Er wordt al iets gedeeld uit deze chat; wacht tot dat klaar is.",
  unreadable: "De teamkennis van dit project kan nu niet gelezen worden. Zeg de gebruiker dat hij kijkt in de instellingen van het project, bij Brein.",
  refused: (problems: readonly string[]) => `Niet aangeboden; er staat geen kaart bij de gebruiker:\n${problems.map((problem) => `- ${problem}`).join("\n")}\nLos op wat je binnen de keuze van de gebruiker kunt oplossen en bied dan alles opnieuw aan met brein_delen; laat niets weg wat de gebruiker koos. Wat je zo niet kunt oplossen, zeg je de gebruiker in deze woorden, en dan stop je.`,
  title: {
    empty: "Geef een titel: één regel die zegt wat je deelt.",
    too_long: (limit: number) => `De titel is langer dan ${limit} tekens.`,
    not_one_line: "De titel is één regel, zonder regeleinden of onzichtbare tekens.",
    whitespace: "In de titel staat een spatie die geen gewone spatie is, twee spaties achter elkaar, of witruimte aan het eind: op de kaart is die niet te zien. Gebruik één gewone spatie tussen woorden en haal de witruimte aan het eind weg.",
    secret: "In de titel staat iets wat op een wachtwoord of sleutel lijkt; de titel komt in de geschiedenis van het team. Haal het weg.",
  },
  count: (given: number, limit: number) => given < 1 ? "Bied minstens één notitie aan." : `Dat zijn meer dan ${limit} notities: zoveel past niet op één kaart. ${NOT_AT_ONCE}`,
  total: (bytes: number) => `De notities zijn samen groter dan ${megabytes(bytes)}: dat past niet op één kaart. ${NOT_AT_ONCE}`,
  /** A request to the brain tools over `SHARE_LIMITS.requestBytes` (B10): it is not even read. */
  request: (bytes: number) => `Dit voorstel is te groot om in één keer te delen (meer dan ${megabytes(bytes)} samen). ${NOT_AT_ONCE}`,
  shape: "Elke notitie heeft een pad en een inhoud, allebei tekst.",
  spelling: (path: string, other: string) => path === other
    ? `${path} staat twee keer in dit voorstel.`
    : `${path} botst met ${other} in dit voorstel: dezelfde naam in een andere schrijfwijze, of een notitie waar een map moet. Gebruik voor één map of notitie overal precies dezelfde schrijfwijze.`,
  teamHidden: (path: string, line: number) => `In ${path} van het team (regel ${line}) staat al een onzichtbaar teken, of een teken dat de leesrichting omdraait. BonzaiWork deelt die notitie zo niet. Zeg de gebruiker dat wie het daar zette het moet weghalen; andere notities kun je wel aanbieden.`,
  whitespace: (path: string, line: number) => `In ${path} (regel ${line}) staat witruimte aan het eind van de regel, of een spatie die geen gewone spatie is: op de kaart is die niet te zien. Haal de witruimte aan het eind van de regel weg, gebruik gewone spaties, en bied opnieuw aan.`,
  hiddenCharacters: (path: string, line: number) => `In ${path} (regel ${line}) staat een onzichtbaar teken, of een teken dat de leesrichting omdraait: op de kaart ziet de tekst er dan anders uit dan wat er naar het team gaat. Haal dat teken weg en bied opnieuw aan.`,
  /**
   * Never the path itself: that would repeat the key (S2). Which note it is, by its place in the proposal (1 for the
   * first), so that the AI knows which path to change (ronde 8, V14).
   */
  pathSecret: (position: number) => `Het pad van de ${ORDINALS[position - 1] ?? `${position}e`} notitie lijkt op een wachtwoord of sleutel te bevatten; het pad komt in de geschiedenis van het team. Kies een andere naam.`,
  path: {
    hidden_characters: (path: string) => `Het pad ${JSON.stringify(path)} bevat een onzichtbaar teken, of een teken dat de leesrichting omdraait. Haal dat teken weg en bied opnieuw aan.`,
    form: (path: string) => `${path} is geen geldig pad: mappen en een naam gescheiden door /, zonder lege delen, . of .., en geen naam die op een spatie eindigt.`,
    name_not_nfc: (path: string) => `${path} bevat een letter met een los accentteken (zoals een e gevolgd door een los accent); schrijf de letter met het accent als één teken.`,
    name_characters: (path: string) => `${path} bevat een teken dat niet in een naam mag: \\ : * ? " < > | # ^ [ ] of een stuurteken. Kies een naam zonder die tekens.`,
    name_spaces: (path: string) => `${path} bevat twee spaties achter elkaar, of een ander soort spatie of tab; gebruik één gewone spatie.`,
    name_edges: (path: string) => `${path} heeft een naam die met een punt of spatie begint of eindigt; haal die weg.`,
    name_no_letters: (path: string) => `${path} heeft een naam zonder letter of cijfer; geef een naam met letters.`,
    name_reserved: (path: string) => `${path} heeft een naam die Windows niet toelaat (zoals aux, con, nul, com1 of conin$); kies een andere naam.`,
    name_too_long: (path: string, limit: number) => `${path} heeft een naam van meer dan ${limit} tekens; kies een kortere naam.`,
    name_git: (path: string) => `${path} heeft een naam die git niet toelaat (git~1); kies een andere naam.`,
    too_long: (path: string) => `${path} is een te lang pad; kies kortere namen.`,
    not_note: (path: string) => `${path} is geen notitie: alleen een .md-bestand kan gedeeld worden.`,
    hidden: (path: string) => `${path} heeft een naam die met een punt begint; zo'n verborgen bestand of map deelt BonzaiWork niet.`,
    app_folder: (path: string) => `${path} staat in een map van de AI, van Obsidian of van BonzaiWork; daar zet BonzaiWork geen notitie.`,
    instructions: (path: string) => `${path} is een bestand met instructies voor de AI van het team; dat deelt BonzaiWork niet.`,
    harness: (path: string) => `${path} staat in HARNESS/, de werkwijzen van het team; die verandert BonzaiWork niet.`,
    system: (path: string) => `${path} staat in _system/; daar kan alleen Index.md een regel krijgen.`,
  },
  team: {
    near_name: (path: string, existing: string) => `${path}: er staat al een notitie met bijna dezelfde naam: ${existing}; gebruik precies die naam.`,
    in_the_way: (path: string) => `${path}: op die plek staat in het team een map, of een bestand waar jouw map zou komen. Kies een andere plek.`,
    ignored: (path: string) => `${path}: het team deelt dit pad niet. Kies een andere plek.`,
    not_a_note: (path: string) => `${path} is in het team geen gewone notitie (bijvoorbeeld een snelkoppeling); die verandert BonzaiWork niet.`,
    not_text: (path: string) => `${path} is in het team geen gewone tekst (niet als UTF-8 te lezen); die vult BonzaiWork niet aan en vervangt hij niet. Kies een ander pad.`,
    too_large: (path: string) => `${path} is in het team te groot om te wijzigen.`,
  },
  tooLarge: (path: string, limit: number) => `${path} is te groot om te delen (meer dan ${megabytes(limit)}); splits hem op.`,
  secret: (path: string, line: number | null, reason: string) => `In ${path}${line ? ` (regel ${line})` : ""} staat iets wat op een ${reason} lijkt; haal het weg.`,
  obsidian: (path: string) => `${path} bevat code die Obsidian bij een collega uitvoert (een codeblok dataviewjs, js-engine, meta-bind-js-view of meta-bind-button, inline $= of <% %> van Templater); haal die weg.`,
} as const;

