/**
 * Delen op verzoek, fase 5: het contract van een deelvoorstel (types, grenzen, het hulpmiddel).
 * Dit bestand heeft geen gedrag; de server, de app en het commando bouwen ertegen.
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
  | "layer_gone" | "unknown";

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
  /** sha256 (hex) over {workspaceId, title, notes[path, content, base]}: wat de kaart toont, in één getal. */
  version: string;
  at: number;
  state: ShareState;
  outcome: ShareOutcome | null;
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
            pad: { type: "string", description: "Pad in de gedeelde laag zoals onder _gedeeld/, zonder _gedeeld/ ervoor (bijvoorbeeld 10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg.md)" },
            inhoud: { type: "string", description: "De volledige tekst van de notitie zoals hij in het team komt" },
          },
          required: ["pad", "inhoud"],
        },
      },
    },
    required: ["titel", "notities"],
  },
};
