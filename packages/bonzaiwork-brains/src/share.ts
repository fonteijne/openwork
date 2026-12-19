import { createHash } from "node:crypto";

import { folderNameProblem, PROJECTS_FOLDER, SHARED_FOLDER, type FolderNameProblem } from "@bonzaiwork/policy";

import { scanForSecrets, type SecretHit } from "./secrets.ts";
import { codePointIn, EMOJI_JOINER, HIDDEN_CHARACTER, INSTRUCTION_NAMES, KEPT_FOLDER, normalPath, pathKey, personalRefuses, PRESENTATION_SELECTOR, unsafePath, visibleText } from "./trust.ts";

/**
 * Delen op verzoek, fase 5: het contract van een deelvoorstel (types, grenzen, het hulpmiddel) en de regels die
 * bij het voorstel én bij het akkoord gelden (de padregel, de grenzen, de geheimen, code voor Obsidian), elk op
 * één plek. De opslag en de stappen staan in `sharing.ts`; wat in de kloon schrijft en verstuurt in
 * `BrainSync.sendToTeam` (sync.ts).
 */

/** Eén notitie zoals hij op de kaart staat en zo naar het team gaat. */
export type ShareNote = {
  /** Pad in de gedeelde laag, `/`-gescheiden, in de vorm die git vastlegt (na de padregel), zonder `_gedeeld/`. */
  path: string;
  /** De volledige nieuwe tekst, UTF-8. */
  content: string;
  /** De blob van dit pad in HEAD van de kloon toen het voorstel kwam; null: het pad bestond niet. */
  base: string | null;
  /** De tekst van die blob, voor het verschil op de kaart; null bij een nieuwe notitie. */
  previous: string | null;
  /** `taken.md`, een hub of `_system/Index.md`: bij een gelijktijdige wijziging blijven beide toevoegingen. */
  appends: boolean;
};

export type ShareState =
  | "open" // wacht op de klik
  | "sharing" // de klik is gegeven, de server is bezig
  | "waiting" // goedgekeurd, maar geen verbinding: wordt later verstuurd
  | "shared" // staat in de hoofdbranch van het team
  | "conflict" // een collega wijzigde een van deze notities net eerder; niets gedeeld
  | "failed" // niets gedeeld, om een andere reden
  | "rejected"; // de gebruiker zei nee, of zei "niet meer delen" terwijl het wachtte

/**
 * Offline is geen probleem maar de toestand "waiting". De codes van een mislukte verbinding komen uit
 * `classifyGitError`; alles wat daar niet `offline`, `unreachable`, `read_only` of `no_access` is, wordt `unknown`.
 * (De foutcodes van de route, zoals `share_changed` en `author_missing`, zijn geen `ShareProblem`: zie `ShareRouteError`.)
 */
export type ShareProblem =
  | "conflict" | "secret" | "too_large" | "unsafe_path" | "not_clean" | "read_only" | "no_access"
  | "layer_gone" | "unknown"
  /**
   * Goedgekeurd in een eerdere looptijd en daarna niet verstuurd: BonzaiWork werd herstart, en het voorstel verliep of
   * een nieuw voorstel in dezelfde chat verving het (fase 7, A49). De eigen versie staat in `keptIn`.
   */
  | "restarted"
  /** In wat het team al had staat een teken dat BonzaiWork niet doorlaat (D2): `path` en `line` zeggen waar. */
  | "hidden_characters";

/** Why a share did not go, as an outcome says it: the problem, and where (the path, and for a secret the line). */
export type ShareFailure = { problem: ShareProblem; path: string | null; line: number | null };

export type ShareOutcome = {
  at: number;
  /** De commit in de hoofdbranch van het team (state "shared"). */
  commit: string | null;
  problem: ShareProblem | null;
  /** Het pad waar het om gaat (conflict, geheim, te groot, onveilig pad), en bij een geheim de regel. */
  path: string | null;
  line: number | null;
  /** Wie de notitie net eerder wijzigde (conflict; `lastAuthor`). */
  by: string | null;
  /** Waar de eigen versies nu staan, relatief aan de werkmap (`NOT_SHARED_FOLDER/<stempel>`); null als er niets is weggeschreven. */
  keptIn: string | null;
  /** De uitkomst kwam na het wachten op verbinding, niet direct na de klik. */
  later: boolean;
};

/** Zo staat een wachtend deelvoorstel in het geheugen en in `<stateDir>/shares.json` van de server. */
export type ShareProposal = {
  /** `share_<12 hex>`. De beslisroute herkent een deelvoorstel aan het voorvoegsel `share_`. */
  id: string;
  /** Het project: het workspace-id van de werkmap, ook het id van de gedeelde laag. */
  workspaceId: string;
  /** De hoofdchat die `brein_delen` aanriep (sub-taak: zijn ouder). */
  chatId: string;
  title: string;
  notes: ShareNote[];
  /** Wanneer het voorstel kwam, of na een herstart weer open kwam (C9, X4). */
  at: number;
  state: ShareState;
  outcome: ShareOutcome | null;
  /**
   * De gebruiker gaf akkoord (klikte "Delen"), ook in een eerdere looptijd (ronde 7, S1). Zo'n voorstel verlaat de lijst
   * nooit zonder kopie van zijn versie in de werkmap (`Sharing`, `retire`). De app ziet dit niet.
   */
  approved: boolean;
  /**
   * Waarop een goedgekeurd voorstel in `waiting` wacht (fase 7, A48): `connection`, geen verbinding met het team;
   * `layer`, de laag is er even niet (de werkmap ontbreekt, de app start). Null in elke andere toestand, en na een
   * herstart (dan staat het voorstel weer open).
   */
  waitingFor: "connection" | "layer" | null;
};

/** Wat de app van een notitie ziet: de server laat `base` (een git-blob) weg. */
export type ShareNoteView = Pick<ShareNote, "path" | "content" | "previous" | "appends">;

/**
 * Wat `GET /bonzaiwork/brains/shares` en het antwoord van de beslisroute per voorstel geven, en wat de app als
 * `ShareProposal` leest (apps/bonzaiwork/src/backend/types.ts). `workspaceId` heet hier `projectId`, zoals de
 * andere routes.
 * - `notes` is leeg na een afwijzing en 24 uur na de uitkomst (inhoud wordt dan niet meer bewaard).
 * - `author`: wie het wordt, uit `registry.author`; null: nog niet ingesteld (dan weigert het akkoord met
 *   `409 author_missing`).
 */
export type ShareProposalView = {
  id: string;
  projectId: string;
  chatId: string;
  title: string;
  notes: ShareNoteView[];
  version: string;
  author: { name: string; email: string } | null;
  at: number;
  state: ShareState;
  outcome: ShareOutcome | null;
  /** Waarop het wacht in `waiting` (fase 7, A48); null in elke andere toestand. */
  waitingFor: "connection" | "layer" | null;
};

/**
 * De fouten van `POST /bonzaiwork/brains/proposals/:proposalId` voor een id met `share_` ervoor
 * (body `{ decision: "accept" | "reject", version: string }`, antwoord `200 { share: ShareProposalView }`; ook bij
 * `conflict`, `failed` en `waiting`: dat is een uitkomst, geen fout van de route).
 */
export type ShareRouteError =
  | "invalid_decision" // 400
  | "version_missing" // 400
  | "proposal_not_found" // 404 (ook: vervangen door een nieuw voorstel)
  | "share_changed" // 409: `version` is niet meer die van het voorstel
  | "share_decided" // 409
  | "author_missing" // 409
  | "read_only"; // 403

/**
 * De grenzen op één plek (R3). Bij het voorstel én bij het akkoord.
 * `titleChars`: de titel is één regel zonder stuurtekens. `requestBytes`: een MCP-verzoek daarboven krijgt een
 * JSON-RPC-fout.
 */
export const SHARE_LIMITS = {
  notes: 20,
  noteBytes: 256 * 1024,
  totalBytes: 1024 * 1024,
  titleChars: 100,
  requestBytes: 2 * 1024 * 1024,
} as const;

/** De map in de werkmap waar eigen versies komen die niet gedeeld zijn: `<werkmap>/Niet gedeeld/<stempel>/<pad>`. De naam is aan de UX-expert. */
export const NOT_SHARED_FOLDER = "Niet gedeeld";

/** De naam van het hulpmiddel in de MCP; de engine toont hem als `breinen_brein_delen`. */
export const SHARE_TOOL_NAME = "brein_delen";

/**
 * Het hulpmiddel `brein_delen` (D1). `mcp.ts` neemt het pas op als het iets doet: de AI mag geen hulpmiddel
 * zien dat nog niets doet. Het doel is altijd de gedeelde laag van het project van de chat die aanroept; de chat
 * komt uit `params._meta["ai.opencode/sessionID"]`, niet uit de argumenten.
 */
export const SHARE_TOOL = {
  name: SHARE_TOOL_NAME,
  description:
    "Bied notities aan voor het team van dit project (de gedeelde laag, die je leest onder _gedeeld/). De gebruiker ziet een kaart met precies deze tekst en beslist; pas daarna schrijft BonzaiWork ze. Schrijf nooit zelf in _gedeeld/. Stop na dit hulpmiddel en wacht op de gebruiker.",
  inputSchema: {
    type: "object",
    properties: {
      titel: { type: "string", description: "Eén regel: wat je deelt. Zo staat het in de geschiedenis van het team" },
      notities: {
        type: "array",
        minItems: 1,
        maxItems: SHARE_LIMITS.notes,
        items: {
          type: "object",
          properties: {
            pad: { type: "string", description: `Pad in de gedeelde laag zoals onder ${SHARED_FOLDER}/, zonder ${SHARED_FOLDER}/ ervoor (bijvoorbeeld ${PROJECTS_FOLDER}/Alfa/Resources/Meetings/2026-12-15 Overleg.md)` },
            inhoud: { type: "string", description: "De volledige tekst van de notitie zoals hij in het team komt" },
          },
          required: ["pad", "inhoud"],
        },
      },
    },
    required: ["titel", "notities"],
  },
};

// --- de regels -----------------------------------------------------------------------------------

/**
 * Een nieuw pad in de gedeelde laag is hoogstens zo lang, in UTF-8-bytes (C10): het strengst van wat de systemen
 * tellen (Windows telt UTF-16-eenheden, Linux en macOS bytes, 255 per naam), en de kloon staat diep in de map van
 * de app.
 */
export const SHARE_PATH_MAX = 200;

/**
 * Een combinerend teken dat in een naam niets zichtbaar toevoegt (ronde 5, S1): op niets (aan het begin van een deel,
 * na een spatie of een leesteken), of direct na hetzelfde teken (dat valt erover). Zo lijkt `Alfa` + zo'n teken op de
 * map `Alfa` van het team. Een accent op een letter (ook los, in NFD) blijft gewoon. VS15 en VS16 niet: of die iets
 * verbergen, zegt `HIDDEN_CHARACTER` (na een emoji kiezen ze hoe hij toont, ronde 7 Z1). Waar een teken op staat, wordt
 * gezocht voorbij zo'n variatieteken: na `❤️` staat een accent op de emoji, dus op niets (ronde 8, V4). De keycap van
 * `1️⃣` blijft gewoon. Het teken ervoor leest `codePointIn`, zodat ook een letter boven U+FFFF telt onder Bun (G123).
 */
const INVISIBLE_MARK = new RegExp(
  `(?!${PRESENTATION_SELECTOR})(?:(?<!${codePointIn(`(?!${PRESENTATION_SELECTOR})[\\p{L}\\p{N}\\p{M}]`)}${PRESENTATION_SELECTOR}?)(?<![0-9#*]\\uFE0F(?=\\u20E3))\\p{M}|(\\p{M})\\1)`,
  "u",
);

/** Waarom een pad geen plek in het team is waar BonzaiWork een notitie mag zetten (`sharedPathRefusal`). */
export type SharedPathRefusal =
  | "hidden_characters" // een teken dat niets toont of de tekst anders toont (`HIDDEN_CHARACTER`, `INVISIBLE_MARK`)
  | "form" // niet in de ene vorm die git vastlegt: leeg, een leeg deel, `.` of `..`, een deel dat op een spatie eindigt
  | `name_${FolderNameProblem}` // een nieuwe naam die niet op elk systeem kan (`folderNameProblem`), met de regel die faalt
  | "name_git" // `git~1`: git weigert die naam overal (de Windows-kortnaam van `.git`)
  | "too_long"
  | "not_note" // geen Markdown
  | "secret" // iets wat op een wachtwoord of sleutel lijkt: het pad komt in de geschiedenis van het team (S2)
  | "hidden" // een deel dat met een punt begint
  | "app_folder" // een map van de engine, van Obsidian, van de app (`_gedeeld`, `_bewaard`, `_tools`)
  | "instructions" // `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md`
  | "harness" // de werkwijzen van het team
  | "system"; // `_system/` behalve `Index.md`

/**
 * De padregel van delen (R5, D6): de regel van het persoonlijke brein (`personalRefuses`, met de naamvergelijking
 * `pathKey` van fase 4) met daarbovenop wat een collega als instructie of werkwijze zou volgen. Zo komt niets wat
 * BonzaiWork deelt bij een collega als skill, commando, agent, plugin, configuratie of instructie terecht.
 * Het pad is zonder `_gedeeld/` (`sharedPath`).
 *
 * `existing`: dit pad staat precies zo in de stand van het team (B6). Dan mag het bijgewerkt worden ook als de naam
 * niet aan de regel voor nieuwe namen voldoet (NFD, een dubbele spatie, te lang): die regel en de lengte vervallen.
 * Ook de controle op geheimen in de naam vervalt: die naam staat al in de geschiedenis van het team. Alles wat een
 * collega als instructie of werkwijze volgt, verborgen namen en onzichtbare tekens blijven geweigerd.
 */
export function sharedPathRefusal(path: string, existing = false): SharedPathRefusal | null {
  if (HIDDEN_CHARACTER.test(path) || INVISIBLE_MARK.test(path)) return "hidden_characters";
  if (!path || !normalPath(path) || (!existing && unsafePath(path))) return "form";
  // Een nieuw pad komt met zijn naam in de geschiedenis van het team; een pad dat het team precies zo heeft, staat er al (P32, ronde 7 Z7).
  if (!existing && secretIn("", path)) return "secret";
  const parts = path.split("/");
  if (parts.some((part) => part.startsWith("."))) return "hidden";
  if (!existing) {
    for (const part of parts) {
      const problem = folderNameProblem(part);
      if (problem) return `name_${problem}`;
      if (part.toLowerCase() === "git~1") return "name_git";
    }
    if (Buffer.byteLength(path) > SHARE_PATH_MAX) return "too_long";
  }
  const keys = pathKey(path).split("/");
  if (keys.some((key) => key === SHARED_FOLDER.toLowerCase() || key === KEPT_FOLDER)) return "app_folder";
  if (keys.some((key) => INSTRUCTION_NAMES.includes(key))) return "instructions";
  if (keys[0] === "harness") return "harness";
  if (keys[0] === "_system" && keys.join("/") !== "_system/index.md") return "system";
  const refused = personalRefuses(path, "100644");
  if (refused === "not_markdown") return "not_note";
  return refused ? "app_folder" : null;
}

/** Het pad zoals de AI het geeft, in de laag: `_gedeeld/` ervoor gaat er één keer af. */
export function sharedPath(given: string): string {
  const prefix = `${SHARED_FOLDER}/`;
  return given.startsWith(prefix) ? given.slice(prefix.length) : given;
}

/**
 * Bij een gelijktijdige wijziging blijven beide toevoegingen (D9): `taken.md` op elke diepte, `_system/Index.md`, en
 * de hub van een project of gebied (`10 Projects/<X>/<X>.md`, `20 Areas/<X>/<X>.md`).
 */
export function appendsTo(path: string): boolean {
  const keys = pathKey(path).split("/");
  if (keys.at(-1) === "taken.md" || keys.join("/") === "_system/index.md") return true;
  return keys.length === 3 && [PROJECTS_FOLDER.toLowerCase(), "20 areas"].includes(keys[0]) && keys[2] === `${keys[1]}.md`;
}

/**
 * Code die een plug-in van Obsidian bij een collega uitvoert (R6, C1, S5), op één plek: een codeblok `dataviewjs`
 * (Dataview), `js-engine` (JS Engine), `meta-bind-js-view` of `meta-bind-button` (Meta Bind: een knop draait bij een
 * klik JavaScript uit de notitie zelf, `inlineJS`, of een commando), wat er ook voor de fence staat (een lijstteken,
 * een citaat, tekst); inline `` `$= `` van Dataview; en `<% … %>` van Templater. Ook in de vorm die een normaliseerder
 * ervan maakt. De grens: andere plug-ins die code uitvoeren (CustomJS) draaien alleen een bestand dat er al staat, en
 * delen kan alleen Markdown zetten; een knop die elders gedefinieerd is (`BUTTON[…]`) staat niet in de notitie.
 * Elk stuk wordt herkend met wat erbij hoort (het blok tot de volgende fence, de inline code, de tag), zodat
 * `runsInObsidian` kan zeggen wat er nieuw is ten opzichte van een tekst die het team al had.
 */
const OBSIDIAN_CODE = [/(?:`{3,}|~{3,})[ \t]*(?:dataviewjs|js-engine|meta-bind-js-view|meta-bind-button)[\s\S]*?(?:`{3,}|~{3,}|$)/gi, /`[ \t]*\$=[^`]*`?/g, /<%[\s\S]*?%>/g];

function obsidianPieces(text: string): Set<string> {
  return new Set([text, text.normalize("NFKC")].flatMap((form) => OBSIDIAN_CODE.flatMap((pattern) => [...form.matchAll(pattern)].map((found) => found[0]))));
}

/** Of `content` code voor Obsidian bevat; met `already` alleen code die daar niet precies zo al stond (een samenvoegsel, C7). */
export function runsInObsidian(content: string, already: string | null = null): boolean {
  const had = already === null ? new Set<string>() : obsidianPieces(already);
  return [...obsidianPieces(content)].some((piece) => !had.has(piece));
}

/**
 * Elke regel (vanaf 1, oplopend, elk één keer) met een teken dat de kaart anders toont dan de bytes die gaan
 * (`HIDDEN_CHARACTER`). Gewoon zijn: een regeleinde, een tab, `\r` direct voor een regeleinde (de regeleinden van
 * een bestaande notitie, `noteText`), en U+200D tussen twee emoji (`EMOJI_JOINER`): elders kan hij een sleutel
 * voor de controle verbergen of een tekst dragen (ronde 5, S1). Ook in een ander schrift gaat hij dus niet mee.
 */
function hiddenLines(content: string): number[] {
  const lines: number[] = [];
  for (const found of content.matchAll(new RegExp(HIDDEN_CHARACTER.source, "gu"))) {
    const at = found.index ?? 0;
    if (found[0] === "\n" || found[0] === "\t" || (found[0] === "\r" && content[at + 1] === "\n")) continue;
    EMOJI_JOINER.lastIndex = at;
    if (found[0] === "\u200d" && EMOJI_JOINER.test(content)) continue;
    const line = content.slice(0, at).split("\n").length;
    if (lines.at(-1) !== line) lines.push(line);
  }
  return lines;
}


/**
 * De tekst zoals hij gaat, vastgelegd bij het voorstel (de kaart toont dit, en dit gaat): regeleinden als `\n`, en
 * één regeleinde aan het eind; was de notitie van het team helemaal `\r\n`, dan houdt hij dat. Een losse `\r` blijft
 * staan en wordt geweigerd (`hiddenLines`). Zo zegt een vergelijking per regel van `previous` en `content` hetzelfde
 * als de bytes.
 */
export function noteText(content: string, previous: string | null): string {
  const lines = content.replace(/\r\n/g, "\n");
  const ended = lines === "" || lines.endsWith("\n") ? lines : `${lines}\n`;
  const crlf = previous !== null && previous.includes("\r\n") && !/(^|[^\r])\n/.test(previous);
  return crlf ? ended.replace(/\n/g, "\r\n") : ended;
}

/**
 * Iets wat op een wachtwoord of sleutel lijkt: in de naam `path`, of in `text` zoals hij is en zoals een lezer hem ziet,
 * zonder wat niets toont (`visibleText`, ronde 5 S1). Met de regel, nooit de gevonden tekst. Voor notities, titels en
 * het bericht dat naar het team gaat.
 */
export function secretIn(path: string, text: string): SecretHit | null {
  return scanForSecrets([{ path, content: text }, { path, content: visibleText(text) }])[0] ?? null;
}

/** Wat een notitie of een voorstel tegenhoudt, met het pad (en bij een geheim of een onzichtbaar teken de regel, nooit de tekst). */
export type NoteProblem =
  /**
   * `team`: het teken staat in een regel die precies zo in de tekst van het team staat, en `line` is die regel daar
   * (D2): wie het daar zette, haalt het weg. Anders staat het in de eigen tekst, op `line` daarvan (X6).
   */
  | { problem: "hidden_characters"; path: string; line: number; team: boolean }
  /** Witruimte die de kaart niet laat zien, in een regel die het voorstel toevoegt of wijzigt (ronde 7, S2). */
  | { problem: "whitespace"; path: string; line: number }
  | { problem: "unsafe_path"; path: string; refusal: SharedPathRefusal }
  | { problem: "too_large"; path: string }
  | { problem: "secret"; path: string; line: number | null; reason: string }
  | { problem: "obsidian"; path: string }
  /** Twee notities op één pad of in één map, in twee schrijfwijzen, of een notitie waar een andere een map heeft (C4). */
  | { problem: "spelling"; path: string; other: string }
  | { problem: "total" };

/**
 * Eén notitie zoals hij gaat: `team` de tekst van het team op dit pad (null: het pad staat er niet; anders mag een naam
 * die het team al heeft, B6); `merged` de tekst is samengevoegd met die van het team (D9): code voor Obsidian die
 * daar al stond, is van het team (C7).
 *
 * `scope` (fase 6, M3), voor een actie zonder kaart: `changes` toetst alleen de regels die de actie toevoegt of wijzigt
 * (een regel waarvan alleen het vakje verandert, is een regel van het team); `restore` toetst de hele oude versie, die
 * nieuw bij het team komt, behalve witruimte aan het eind van een regel: die oude versie is tekst van het team.
 * Zonder `scope` (een kaart): de hele tekst, zoals hij op de kaart staat.
 */
export type CheckedNote = { path: string; content: string; team: string | null; merged: boolean; scope?: "changes" | "restore" };

/**
 * Witruimte die op de kaart niet van een gewone spatie of van niets te onderscheiden is (ronde 7, S2): spaties of tabs
 * aan het eind van een regel, en elke spatie uit `\p{Zs}` die geen U+0020 is (een harde spatie, U+2000 tot en met
 * U+200A, U+202F, U+205F, U+3000). Zo kan een tekst een sleutel dragen die de kaart en de controle op geheimen niet
 * zien. Voor een titel, en voor een regel van een notitie.
 */
const UNSEEN_SPACE = /[ \t]$|(?! )\p{Zs}/u;
/** `UNSEEN_SPACE` zonder het eind van een regel: voor een oude versie van het team die terugkomt (M3). */
const UNSEEN_INNER_SPACE = /(?! )\p{Zs}/u;

/**
 * De eerste regel (vanaf 1) die het voorstel toevoegt of wijzigt en `pattern` heeft; null als er geen is. Een
 * regel die het team precies zo al heeft, gaat niet nieuw mee: die telt niet, anders is een bestaande notitie met een
 * harde spatie niet meer aan te vullen.
 */
function unseenSpaceLine(content: string, team: string | null, pattern = UNSEEN_SPACE): number | null {
  const had = new Set(team?.split(/\r?\n/) ?? []);
  const at = content.split(/\r?\n/).findIndex((line) => !had.has(line) && pattern.test(line));
  return at < 0 ? null : at + 1;
}

/** Het vakje van een taakregel leeg: een regel waarvan alleen het vakje verandert, is dezelfde regel (M3). */
const unboxed = (line: string): string => line.replace(/^(\s*(?:[-*+]|\d+[.)])\s+\[)[ xX](\])/, "$1 $2");

/**
 * Alleen de regels die `content` toevoegt of wijzigt ten opzichte van `team`; elke andere regel leeg, zodat de nummers
 * blijven kloppen. Zo toetsen de regels bij een actie zonder kaart wat de actie doet, niet wat het team al had (M3).
 */
function changedLines(content: string, team: string | null): string {
  const had = new Set((team?.split(/\r?\n/) ?? []).map(unboxed));
  return content.split(/\r?\n/).map((line) => (had.has(unboxed(line)) ? "" : line)).join("\n");
}

/** De padregel, de grens per notitie, onzichtbare tekens, witruimte en de geheimen van één notitie. */
function noteProblem(note: CheckedNote): NoteProblem | null {
  const refusal = sharedPathRefusal(note.path, note.team !== null);
  if (refusal) return { problem: "unsafe_path", path: note.path, refusal };
  if (Buffer.byteLength(note.content) > SHARE_LIMITS.noteBytes) return { problem: "too_large", path: note.path };
  // Een actie zonder kaart: alleen wat ze toevoegt of wijzigt, en dat is dan helemaal van ons (M3).
  const changes = note.scope === "changes";
  const content = changes ? changedLines(note.content, note.team) : note.content;
  const hidden = hiddenLines(content);
  if (hidden.length) {
    // Beide kanten op dezelfde manier in regels: een regel van het team hield anders zijn `\r` (ronde 7, Z8).
    const lines = content.split(/\r?\n/);
    const team = changes ? [] : note.team?.split(/\r?\n/) ?? [];
    const own = hidden.find((line) => !team.includes(lines[line - 1]));
    return own !== undefined
      ? { problem: "hidden_characters", path: note.path, line: own, team: false }
      : { problem: "hidden_characters", path: note.path, line: team.indexOf(lines[hidden[0] - 1]) + 1, team: true };
  }
  const spaced = changes ? unseenSpaceLine(content, null) : unseenSpaceLine(content, note.team, note.scope === "restore" ? UNSEEN_INNER_SPACE : UNSEEN_SPACE);
  if (spaced !== null) return { problem: "whitespace", path: note.path, line: spaced };
  const secret = secretIn(note.path, content);
  if (secret) return { problem: "secret", path: note.path, line: secret.line ?? null, reason: secret.reason };
  return runsInObsidian(content, note.merged ? note.team : null) ? { problem: "obsidian", path: note.path } : null;
}

/**
 * Alle regels voor de notities van een voorstel, op één plek (D4, A3): bij het voorstel, en bij het akkoord op wat er
 * werkelijk geschreven wordt (ook het samenvoegsel van D9, C7): per notitie de padregel, de grens, onzichtbare tekens,
 * geheimen en code voor Obsidian; binnen het voorstel geen pad of map in twee schrijfwijzen (`pathKey`, C4) en geen
 * notitie waar een andere een map heeft; en samen hoogstens `SHARE_LIMITS.totalBytes`.
 */
export function notesProblems(notes: readonly CheckedNote[]): NoteProblem[] {
  const problems: NoteProblem[] = [];
  const seen = new Map<string, { name: string; file: boolean }>();
  for (const note of notes) {
    const problem = noteProblem(note);
    if (problem) {
      problems.push(problem);
      continue;
    }
    const parts = note.path.split("/");
    for (let at = 1; at <= parts.length; at += 1) {
      const name = parts.slice(0, at).join("/");
      const file = at === parts.length;
      const key = pathKey(name);
      const other = seen.get(key);
      if (!other) seen.set(key, { name, file });
      else if (other.name !== name || other.file !== file || file) {
        problems.push({ problem: "spelling", path: note.path, other: other.name });
        break;
      }
    }
  }
  if (notes.reduce((sum, note) => sum + Buffer.byteLength(note.content), 0) > SHARE_LIMITS.totalBytes) problems.push({ problem: "total" });
  return problems;
}

/**
 * Waarom een titel niet kan: leeg, langer dan `SHARE_LIMITS.titleChars`, niet één regel zonder onzichtbare tekens, met
 * witruimte die de kaart niet laat zien (`UNSEEN_SPACE`, ronde 7 S2; en twee spaties achter elkaar, die de kaart als
 * één toont, ronde 8 V3), of met iets wat op een sleutel lijkt (C5).
 */
export function titleProblem(title: string): "empty" | "too_long" | "not_one_line" | "whitespace" | "secret" | null {
  if (!title.trim()) return "empty";
  if (HIDDEN_CHARACTER.test(title)) return "not_one_line";
  if (UNSEEN_SPACE.test(title) || title.includes("  ")) return "whitespace";
  if (Array.from(title.trim()).length > SHARE_LIMITS.titleChars) return "too_long";
  return secretIn("", title) ? "secret" : null;
}

/**
 * Het object-id dat git aan deze tekst geeft (`git hash-object`), in het formaat van `like` (40 tekens SHA-1, 64
 * SHA-256): zo is na te gaan dat `previous` de inhoud van `base` is zonder git (ronde 7, S3).
 */
export function blobId(text: string, like: string): string {
  return createHash(like.length === 64 ? "sha256" : "sha1").update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest("hex");
}

/** Waarom het aantal notities van een voorstel niet kan (R3): geen, of meer dan `SHARE_LIMITS.notes`. Bij het voorstel en bij het laden (A1). */
export function countProblem(count: number): "none" | "too_many" | null {
  if (count < 1) return "none";
  return count > SHARE_LIMITS.notes ? "too_many" : null;
}

/**
 * Een probleem van een notitie als uitkomst die de gebruiker ziet (`ShareOutcome`): bij het akkoord op wat er
 * werkelijk geschreven wordt (sync.ts), en bij het laden van een voorstel waar de gebruiker al akkoord op gaf
 * (sharing.ts, ronde 7 S1). Een sleutel in een pad wordt niet herhaald (S2); een onzichtbaar teken heet alleen
 * `hidden_characters` als het in een regel van het team staat (D2).
 */
export function noteOutcome(problem: NoteProblem): ShareFailure {
  if (problem.problem === "total") return { problem: "too_large", path: null, line: null };
  if (problem.problem === "too_large") return { problem: "too_large", path: problem.path, line: null };
  if (problem.problem === "secret") return { problem: "secret", path: problem.path, line: problem.line };
  // `hidden_characters` says the sign is in the team's note (the app asks a colleague to remove it); one of our own is not.
  if (problem.problem === "hidden_characters" && problem.team) return { problem: "hidden_characters", path: problem.path, line: problem.line };
  if (problem.problem === "unsafe_path" && problem.refusal === "secret") return { problem: "secret", path: null, line: null };
  if (problem.problem === "unsafe_path" || problem.problem === "spelling") return { problem: "unsafe_path", path: problem.path, line: null };
  return { problem: "unknown", path: problem.path, line: null };
}

/**
 * De `version` die de kaart draagt en het akkoord terugstuurt (A5): sha256 (hex) van
 * `JSON.stringify([workspaceId, title, [[path, content, base], …], [name, email] | null])`, de notities in de volgorde
 * van het voorstel. Wat de kaart toont in één getal, ook de naam en het e-mailadres erop: wijzigt de auteur na het
 * tonen, dan geeft het akkoord `409 share_changed` (na `setAuthor` haalt de app het voorstel dus opnieuw op).
 */
export function shareVersion(proposal: Pick<ShareProposal, "workspaceId" | "title"> & { notes: ReadonlyArray<Pick<ShareNote, "path" | "content" | "base">> }, author: { name: string; email: string } | null): string {
  const value = JSON.stringify([proposal.workspaceId, proposal.title, proposal.notes.map((note) => [note.path, note.content, note.base]), author ? [author.name, author.email] : null]);
  return createHash("sha256").update(value).digest("hex");
}

/** Wat de app van een voorstel ziet (`ShareProposalView`). */
export function shareView(proposal: ShareProposal, author: { name: string; email: string } | null): ShareProposalView {
  return {
    id: proposal.id, projectId: proposal.workspaceId, chatId: proposal.chatId, title: proposal.title,
    notes: proposal.notes.map(({ path, content, previous, appends }) => ({ path, content, previous, appends })),
    version: shareVersion(proposal, author), author, at: proposal.at, state: proposal.state, outcome: proposal.outcome,
    waitingFor: proposal.state === "waiting" ? proposal.waitingFor : null,
  };
}
