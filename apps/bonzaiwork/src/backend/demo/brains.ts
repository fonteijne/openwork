import { PROJECTS_FOLDER, SHARED_FOLDER, SHARED_LAYER_MESSAGES, TEAM_ACTION_TITLES, type TeamActionKind } from "@bonzaiwork/policy";

import {
  BackendError,
  SHARE_OUTCOME_VISIBLE_MS,
  type Backend,
  type Brain,
  type BrainHistoryEntry,
  type BrainList,
  type BrainState,
  type BrainStatus,
  type DreamingSettings,
  type HistoryAuthor,
  type HostKeys,
  type PreferenceProposal,
  type ProjectFile,
  type ShareNote,
  type ShareOutcome,
  type ShareProposal,
  type StorageNotice,
} from "../types";
import { copy } from "~/copy";
import { readLocalJson, writeLocalJson } from "~/lib/storage";

import { DEMO_PERSONAL_PATH, DEMO_STATE_DIR } from "./seed";
import { DEMO_HARNESS, DEMO_HARNESS_VERSION } from "./harness";
import { authorMissingError, ownHistory, restoreRefusal, restoreSwitchError, teamActionEntry } from "./team-layer";

/**
 * Brains in the demo (brains plan §8.2: "een voorbeeldbrein in elke staat"). The demo plays what
 * the server does (delen-op-verzoek fase 3): a project is a werkmap in Mijn agent, and its shared
 * layer is a clone in BonzaiWork's own folder that only receives.
 *
 * `?brein=<staat>` puts "Offertes 2026" (its shared layer) in that state for design review:
 * offline, fout, instellingen, achter, bezig. `?brein=conflict` gives Mijn agent a
 * private repository and a conflict (only the personal brain shares). `?brein=voorkeur` adds a
 * preference card, `?brein=dromen` the cards of a night's dream (and dreaming switched on),
 * `?brein=dromen-slot` dreaming turned off for the installation, `?brein=geheim` something like a password in
 * Mijn agent's notes (the card with "Vraag de agent").
 *
 * `?delen=<uitkomst>` decides what a click on a share card ends in (delen op verzoek, fase 5): `conflict`
 * (a colleague changed a note just before), `wacht` (no connection: it waits, and ends in a conflict after
 * a while), `geweigerd` (no right to send to the team), `geheim` (something that looks like a password), and
 * `naam` (no name and email set: the card asks for them). Without it the click shares. `herstart` starts with a
 * proposal that failed without a click after a restart (G89): no notes, no copy.
 *
 * Links to try in "Gedeelde laag toevoegen": `geen-brein` (not a team brain), `onderbroken` (the
 * first fetch is lost, like a restart of the server), `mislukt` (the first fetch has no
 * connection), `onbereikbaar` (the first fetch finds no server), `leeg` or `nieuw` (an empty place,
 * set up by BonzaiWork).
 */

const MIN = 60_000;

/** How long the demo's fetch takes; the job goes on when the window that started it is closed. */
const FETCH_MS = 1800;

export const DEMO_BRAINS = { service: "p-service", offertes: "p-offertes", personal: "p-mijn-brein" } as const;

/** A file in a shared layer: its path in the copy, and what is in it. */
type LayerFile = { path: string; content: string; updatedAt: number };

/** What the demo agent offers with `brein_delen`: a whole new text, or one line added to what the team has. */
export type DemoShareOffer = {
  title: string;
  notes: Array<{ path: string; content: string } | { path: string; append: string }>;
};

/** A share proposal as the demo keeps it: the author and the version are worked out when it is listed; `waitUntil` ends a wait for a connection. */
type DemoShare = Omit<ShareProposal, "author" | "version"> & { waitUntil: number | null };

type DemoBrains = {
  /** 8: the shared layer is of kind `shared` (G37); an older demo state starts over. */
  version: 8;
  brains: Record<string, BrainStatus & { path: string }>;
  /** Newest first; `mine` is the user's own change, as the server says it (fase 6). */
  history: Record<string, BrainHistoryEntry[]>;
  /** What the team's copy holds, per project with a shared layer (the agent reads it as `_gedeeld/<path>`). */
  layerFiles: Record<string, LayerFile[]>;
  /**
   * The versions the demo keeps, like the server's history (A66): per project and change, the text of each note
   * it touched after it (null: gone). Only for changes made in the demo; a seeded change has none.
   */
  versions?: Record<string, Record<string, Record<string, string | null>>>;
  author: HistoryAuthor | null;
  proposals: PreferenceProposal[];
  shares: DemoShare[];
  verified: Record<string, boolean>;
  reads?: Record<string, string[]>;
  /** The nightly dream's switch (off until turned on). */
  dreaming?: { enabled: boolean; coveredUntil: number | null };
  /** The user's own skills in Mijn agent (brein-harnas-plan §1.4). */
  ownSkills?: Array<{ name: string; description: string; content: string }>;
};


/** What the demo's server offers and knew (G96): invented codes, each a line of `ssh-keygen -l`. */
const DEMO_HOST_KEYS: HostKeys = {
  host: "gitlab.com",
  offered: ["256 SHA256:Q7dKx2mVb9LrT4wNc8pHs1yFe6ZuJ3aGo5iEk0tXnRw gitlab.com (ED25519)"],
  known: ["256 SHA256:eUXGGm1YGsMAS7vkcx6JOJdOGHPem5gQp4taiCfCLB8 gitlab.com (ED25519)"],
};
/** What the server offers at the confirmation with `?brein=sleutel-anders`: not what the card showed. */
const DEMO_OTHER_KEY = "256 SHA256:Hb3nV8qLw2YtR6sKd9mPf1cXz4uEa7gJo0iTk5yNrWe gitlab.com (ED25519)";

/**
 * The server's own sentence for `host_changed` (`remoteProblemMessage` in packages/bonzaiwork-brains/src/messages.ts,
 * which needs Node, so it is copied here word for word; brains.test.ts keeps them equal). The app shows it behind
 * "Technische details" only.
 */
export const SERVER_HOST_CHANGED =
  "De server van dit brein meldt zich met een andere sleutel dan eerst. Bijwerken is gestopt tot je de nieuwe vingerafdruk controleert en bevestigt; vraag je beheerder of hij klopt.";

function hostChanged(hostKeys: HostKeys): Partial<BrainStatus> {
  return { state: "error", errorCode: "host_changed", errorData: { hostKeys }, error: SERVER_HOST_CHANGED };
}

/**
 * What a `?brein=` switch changes: the shared layer of "Offertes 2026" or Mijn agent itself. `server` is how the demo's
 * server answers about a changed key (G96): it offers yet another key at the confirmation (`other_key`), or checks the
 * keys for a few seconds first (`checking`).
 */
const SWITCHES: Record<string, { on: "shared" | "personal"; patch: Partial<BrainStatus>; server?: "other_key" | "checking" }> = {
  conflict: {
    on: "personal",
    // Only Mijn agent with its own place online has a conflict: the other side is the user on another device (A31).
    patch: { state: "conflict", remote: "git@gitlab.com:bonzai-demo/mijn-agent.git", ahead: 1, behind: 1, conflictFiles: ["30 Resources/Klantmails.md"], errorCode: "conflict", error: "Jij en een ander wijzigden hetzelfde. Er is niets verloren; kies hoe je verder wilt." },
  },
  // The same codes as the server (B1.3); `error` is the server's sentence, which the app only shows behind "Technische details".
  offline: { on: "shared", patch: { state: "offline", errorCode: "offline", error: SHARED_LAYER_MESSAGES.offline } },
  // A changed key the server could not check (`errorData` stays null, G96).
  fout: { on: "shared", patch: { ...hostChanged(DEMO_HOST_KEYS), errorData: null } },
  instellingen: { on: "shared", patch: { state: "error", repairable: true, errorCode: "config_changed", error: "De instellingen van dit brein zijn buiten BonzaiWork om veranderd. Bijwerken is gestopt; kies Herstellen." } },
  // Something like a password in Mijn agent's notes: the card offers "Vraag de agent" (A67, G10).
  geheim: {
    on: "personal",
    patch: {
      state: "error", remote: "git@gitlab.com:bonzai-demo/mijn-agent.git", fixInNotes: true, errorCode: "secret",
      errorData: { secrets: [{ path: "30 Resources/Klantmails.md" }] },
      error: "Niet gedeeld: 30 Resources/Klantmails.md (een sleutel, regel 4) lijkt een wachtwoord of sleutel te bevatten. Haal het weg en probeer opnieuw.",
    },
  },
  // A server that presents itself with another key (G96): `sleutel` for the team knowledge of "Offertes 2026",
  // `sleutel-eigen` for Mijn agent's own place online, `sleutel-anders` (yet another key at the confirmation:
  // host_key_mismatch), `sleutel-leeg` (no key offered: nothing to confirm) and `sleutel-nagaan` (the keys are checked
  // for a few seconds first). `fout` is a change the server could not check.
  sleutel: { on: "shared", patch: hostChanged(DEMO_HOST_KEYS) },
  "sleutel-eigen": { on: "personal", patch: { ...hostChanged(DEMO_HOST_KEYS), remote: "git@gitlab.com:bonzai-demo/mijn-agent.git" } },
  "sleutel-anders": { on: "shared", patch: hostChanged(DEMO_HOST_KEYS), server: "other_key" },
  "sleutel-leeg": { on: "shared", patch: hostChanged({ ...DEMO_HOST_KEYS, offered: [] }) },
  "sleutel-nagaan": { on: "shared", patch: hostChanged(DEMO_HOST_KEYS), server: "checking" },
  achter: { on: "shared", patch: { state: "behind", behind: 2 } },
  bezig: { on: "shared", patch: { state: "syncing" } },
};

/**
 * `?opslag=<geval>`: what the server says it found at its start in a file of its own (G82, G89). `hersteld`
 * (brains.json unreadable, the last good version used), `kwijt` (brains.json unreadable without a good version: no brain
 * is listed, the first start opens), `delen-opzij` and `voorkeuren-opzij` (shares.json or proposals.json put aside),
 * `niet-bewaard` (brains.json could not be put aside: nothing is kept until a restart).
 */
const STORAGE_SWITCHES: Record<string, readonly StorageNotice[]> = {
  hersteld: [{ file: "brains.json", code: "restored" }],
  kwijt: [{ file: "brains.json", code: "lost" }],
  "delen-opzij": [{ file: "shares.json", code: "kept_aside" }],
  "voorkeuren-opzij": [{ file: "proposals.json", code: "kept_aside" }],
  "niet-bewaard": [{ file: "brains.json", code: "not_saved" }],
};

const HOUR_MS = 60 * MIN;
/** How long the demo's server checks the keys of a changed server in the background (`?brein=sleutel-nagaan`). */
const HOST_CHECK_MS = 8_000;
const DAY_MS = 24 * HOUR_MS;

/** How long a click on the share card takes, and how long a wait for a connection lasts before it ends. */
const SHARE_MS = 1000;
const WAIT_MS = 12_000;
const NOT_SHARED_FOLDER = "Niet gedeeld";

/** The notes the team's seeded history began with. */
const SEEDED_NOTES = ["30 Resources/Kortingsbeleid.md", "30 Resources/Pakketten.md", "30 Resources/Offertesjabloon.md"];

const AGENTS_TEAM = "# Zo werkt ons team\n\n- Schrijf offertes in de u-vorm en houd ze onder twee pagina's.\n- Kortingen boven 10% gaan eerst langs het team.\n- Noteer wat je afspreekt in de map `30 Resources/`.\n";
const INDEX_TEAM = "# Index\n\n| Onderwerp | Notitie |\n|---|---|\n| Kortingen | 30 Resources/Kortingsbeleid.md |\n| Pakketten | 30 Resources/Pakketten.md |\n";

/** What a team's copy holds when it has something in it. Invented text, like everything in the demo. */
function teamLayerFiles(now: number): LayerFile[] {
  return [
    { path: "AGENTS.md", content: AGENTS_TEAM, updatedAt: now - 30 * DAY_MS },
    { path: "_system/Index.md", content: INDEX_TEAM, updatedAt: now - 3 * HOUR_MS },
    { path: "30 Resources/Kortingsbeleid.md", content: "# Kortingsbeleid\n\nTot 10% beslis je zelf. Daarboven overleg je eerst met het team; leg de reden vast in de offerte.\n", updatedAt: now - 3 * HOUR_MS },
    { path: "30 Resources/Pakketten.md", content: "# Pakketten\n\n| Pakket | Prijs per maand |\n|---|---|\n| Basis | € 19,00 |\n| Plus | € 39,00 |\n", updatedAt: now - 26 * HOUR_MS },
  ];
}

function serviceLayerFiles(now: number): LayerFile[] {
  return [
    { path: "AGENTS.md", content: "# Klantenservice\n\n- Antwoord binnen een werkdag, vriendelijk en kort.\n- Bij twijfel over een retour: vraag het team.\n", updatedAt: now - 40 * DAY_MS },
    { path: "_system/Index.md", content: "# Index\n\n| Onderwerp | Notitie |\n|---|---|\n| Retouren | 30 Resources/Retourbeleid.md |\n", updatedAt: now - 40 * MIN },
    { path: "30 Resources/Retourbeleid.md", content: "# Retourbeleid\n\nKlanten mogen binnen 30 dagen retourneren. Het retourlabel is gratis.\n", updatedAt: now - 40 * MIN },
  ];
}

/** A place BonzaiWork just set up: the two files it makes. */
function emptyLayerFiles(now: number): LayerFile[] {
  return [
    { path: "AGENTS.md", content: "# Dit brein\n\nHier komen de afspraken van het team te staan.\n", updatedAt: now },
    { path: "_system/Registry.md", content: "# Register\n\nNog niets vastgelegd.\n", updatedAt: now },
  ];
}

function base(now: number, path: string, kind: BrainStatus["kind"], remote: string | null): BrainStatus & { path: string } {
  return {
    path, kind, state: remote ? "synced" : "local_only", remote, branch: "main", ahead: 0, behind: 0,
    lastSyncAt: now - 2 * MIN, conflictFiles: [], merging: false, error: null, errorCode: null, errorData: null,
    repairable: false, fixInNotes: false, unshared: [], notices: [], excluded: [],
  };
}

/**
 * The brains the demo starts with. The empty demo (`?demo=leeg`) is the state before the first start:
 * no brain at all, not even the personal one (it is made by the first start, like on a real server).
 * Every other demo has the personal brain "Mijn agent" from the start; there is no demo without it.
 */
function seed(now: number, state: string | null, empty: boolean, delen: string | null, noAuthor: boolean): DemoBrains {
  const change = state ? SWITCHES[state] : undefined;
  const shared = (projectId: string, remote: string, patch: Partial<BrainStatus>) => ({ ...base(now, sharedPath(projectId), "shared", remote), ...patch });
  return {
    version: 8,
    brains: empty ? {} : {
      [DEMO_BRAINS.service]: shared(DEMO_BRAINS.service, "git@gitlab.com:bonzai-demo/klantenservice.git", {}),
      [DEMO_BRAINS.offertes]: shared(DEMO_BRAINS.offertes, "git@gitlab.com:bonzai-demo/offertes.git", change?.on === "shared" ? change.patch : {}),
      [DEMO_BRAINS.personal]: { ...base(now, DEMO_PERSONAL_PATH, "personal", null), lastSyncAt: null, excluded: ["Dagboek"], ...(change?.on === "personal" ? change.patch : {}) },
    },
    layerFiles: empty ? {} : {
      [DEMO_BRAINS.offertes]: teamLayerFiles(now),
      [DEMO_BRAINS.service]: serviceLayerFiles(now),
    },
    history: empty ? {} : {
      // The shared history is the team's (fase 6): every change, the user's own ones too (`mine`). Paths as a brain lays them out now.
      [DEMO_BRAINS.offertes]: [
        { commit: "a1b2c3d", author: "Een collega", at: now - 2 * 60 * MIN, title: "Offertesjabloon bijgewerkt", chatId: null, files: ["30 Resources/Offertesjabloon.md", "_system/Index.md"], created: [], mine: false, kind: null },
        { commit: "b2c3d4e", author: "De boekhouder", at: now - 3 * 60 * MIN, title: "Kortingsbeleid bijgewerkt", chatId: null, files: ["30 Resources/Kortingsbeleid.md"], created: [], mine: false, kind: null },
        { commit: "c3d4e5f", author: "De boekhouder", at: now - 26 * 60 * MIN, title: "Pakketten bijgewerkt", chatId: null, files: ["30 Resources/Pakketten.md"], created: [], mine: false, kind: null },
        { commit: "c4d5e6f", author: "Een collega", at: now - 2 * DAY_MS, title: TEAM_ACTION_TITLES.todo_done, chatId: null, files: ["taken.md"], created: [], mine: false, kind: "todo_done" },
        // Where the team's notes began: undoing this change would remove them (A36).
        { commit: "c0d1e2f", author: "Een collega", at: now - 30 * DAY_MS, title: "Teamkennis ingericht", chatId: null, files: [...SEEDED_NOTES, "_system/Index.md", "AGENTS.md", "taken.md"], created: [...SEEDED_NOTES, "_system/Index.md", "AGENTS.md", "taken.md"], mine: false, kind: "setup" },
      ],
      [DEMO_BRAINS.service]: [
        { commit: "d4e5f6a", author: "Een collega", at: now - 40 * MIN, title: "Retourbeleid gedeeld", chatId: null, files: ["30 Resources/Retourbeleid.md"], created: ["30 Resources/Retourbeleid.md"], mine: false, kind: null },
        { commit: "d5e6f7a", author: "Jij", at: now - 3 * 24 * 60 * MIN, title: TEAM_ACTION_TITLES.todo_shared, chatId: null, files: ["taken.md"], created: [], mine: true, kind: "todo_shared" },
      ],
      // Mijn agent: a project's own history is the part of this one under its werkmap (`10 Projects/<map>/`).
      [DEMO_BRAINS.personal]: [
        { commit: "e5f6a7b", author: "Jij", at: now - 15 * MIN, title: "Eigen wijzigingen", chatId: null, files: ["30 Resources/Klantmails.md"], created: [], mine: true, kind: "own" },
        { commit: "e6f7a8b", author: "Jij", at: now - 25 * MIN, title: "Prijsindexatie doorgerekend", chatId: "c-index", files: ["10 Projects/Offertes 2026/prijslijst-2027.md", "_system/Index.md"], created: [], mine: true, kind: null },
        { commit: "e7a8b9c", author: "Jij", at: now - 6 * 24 * 60 * MIN, title: "Antwoorden op veelgestelde vragen", chatId: "c-faq", files: ["10 Projects/Klantenservice/faq/antwoorden-oktober.md", "10 Projects/Klantenservice/Klantenservice.md"], created: ["10 Projects/Klantenservice/faq/antwoorden-oktober.md"], mine: true, kind: null },
        { commit: "f6a7b8c", author: "Jij", at: now - 2 * 24 * 60 * MIN, title: "Begin geschiedenis", chatId: null, files: ["AGENTS.md", "USER.md"], created: ["AGENTS.md", "USER.md"], mine: true, kind: null },
      ],
    },
    // The empty demo has no name yet: the app asks it once (A68, C6). `?taak=geen-auteur` has none either, so the app
    // shows "Naam invullen" before the click, as it does for a real server (laatste ronde, review-2 rij 4).
    author: delen === "naam" || empty || noAuthor ? null : { name: "Jij", email: "jij@voorbeeld.nl" },
    proposals: state === "voorkeur"
      ? [{ id: "pref-demo", preference: "Samenvattingen altijd in drie punten, conclusie eerst.", reason: "Zo vroeg je het bij de klantmail.", at: now - MIN, file: null, replaces: null }]
      : state === "dromen"
        ? [
          { id: "ident-demo-user", preference: "- Werkt vier dagen; op vrijdag geen afspraken.", reason: "Zei je in de chat Weekplanning.", at: now - 6 * 60 * MIN, file: "USER.md", replaces: "- Werkt fulltime." },
          { id: "ident-demo-soul", preference: "- Antwoord eerst, uitleg daarna; geen opsommingen tenzij gevraagd.", reason: "Vroeg je twee keer in de offerte voor de bakkerij.", at: now - 6 * 60 * MIN, file: "SOUL.md", replaces: null },
        ]
        : [],
    // `?delen=herstart`: an open proposal that no longer met the rules after a restart (G89): failed without a click,
    // no notes and no copy, so the chat and Voor jou say why, without a button.
    shares: delen === "herstart"
      ? [{
        id: "share_0000demo0001", projectId: DEMO_BRAINS.offertes, chatId: "c-index", title: "Prijsindexatie 2027", notes: [], at: now - 30 * MIN, state: "failed", waitingFor: null, waitUntil: null,
        outcome: { at: now - 5 * MIN, commit: null, problem: "secret", path: null, line: null, by: null, keptIn: null, later: false },
      }]
      : [],
    verified: {},
    dreaming: state === "dromen" ? { enabled: true, coveredUntil: now - 6 * 60 * MIN } : { enabled: false, coveredUntil: null },
    ownSkills: [{ name: "klantmail-schrijven", description: "Een klantmail in mijn toon, kort en zonder jargon", content: "# Klantmail\n\n1. Begin met de kern.\n2. Eén vraag per mail.\n" }],
  };
}

const parentOf = (path: string) => path.replace(/[\\/]+$/, "").split(/[\\/]/).slice(0, -1).join("/");

const later = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

/** Where the clone of a project's shared layer lives: BonzaiWork's own folder, never a workspace. */
const sharedPath = (projectId: string) => `${DEMO_STATE_DIR}/shared/${projectId}`;

/** A fetch of a shared layer: it runs by itself and links the layer when it is done, like the server's job (same problem codes). */
type Job = { projectId: string; url: string; state: "running" | "done" | "failed"; problem: string | null; error: string | null; status: BrainStatus | null };

export type DemoBrainsApi = Backend["brains"] & {
  /** The files of the project's shared layer as the agent reads them (`_gedeeld/…`); none while it has no layer. */
  sharedFiles(projectId: string): ProjectFile[];
  /** The project has a shared layer (a fetched team repository) that a share can go into. */
  hasSharedLayer(projectId: string): boolean;
  /** The project is Mijn agent, which shares with nobody. */
  isPersonal(projectId: string): boolean;
  /**
   * "10 Projects/<map>" for a project whose folder sits directly in Mijn agent's `10 Projects/` (its werkmap,
   * where its own list and own history live); null otherwise, Mijn agent itself too. The one place the demo
   * works this out (A4).
   */
  projectFolder(projectId: string): string | null;
  /**
   * Whether a note at `path` in the project's shared layer is not this chat's: the team has it and this chat
   * never offered it, or another chat offered it. `/delen` then names its note differently (V8).
   */
  takenPath(projectId: string, chatId: string, path: string): boolean;
  /** The text of one of them (`_gedeeld/…`), or null. */
  sharedContent(projectId: string, path: string): string | null;
  /** The server's "Eigen wijzigingen" in Mijn agent when a project's werkmap is made (hub and Index line). */
  recordProject(folderName: string): void;
  /** A team action without a card (fase 6): one entry in the project's shared history, with the fixed title and `mine`. */
  recordTeamAction(projectId: string, kind: TeamActionKind, path: string): void;
  /**
   * What the agent's `brein_delen` does: a share proposal for this chat, with the team's text now as `previous`.
   * Refuses (BackendError) when the project has no shared layer. An open proposal of the same chat is replaced.
   */
  offerShare(projectId: string, chatId: string, offer: DemoShareOffer): ShareProposal;
};

export function createDemoBrains(input: { now: number; storageKey: string; search: string; empty: boolean; projectPath: (projectId: string) => string | null }): DemoBrainsApi {
  const params = new URLSearchParams(input.search);
  const switchState = params.get("brein");
  const server = SWITCHES[switchState ?? ""]?.server ?? null;
  const shareSwitch = params.get("delen");
  const noAuthor = params.get("taak") === "geen-auteur";
  // What the server found at its start in its own files (G82, G89); `kwijt` also starts without any brain, like the server.
  const storageSwitch = params.get("opslag");
  const storage: readonly StorageNotice[] = STORAGE_SWITCHES[storageSwitch ?? ""] ?? [];
  const lost = storage.some((notice) => notice.code === "lost");
  const key = `${input.storageKey}.brains.${switchState ?? "normaal"}${shareSwitch ? `.delen-${shareSwitch}` : ""}${noAuthor ? ".geen-auteur" : ""}${storageSwitch ? `.opslag-${storageSwitch}` : ""}`;
  const stored = readLocalJson(key);
  const valid = (value: unknown): value is DemoBrains => typeof value === "object" && value !== null && Reflect.get(value, "version") === 8;
  const fresh = () => {
    const seeded = seed(input.now, switchState, input.empty, shareSwitch, noAuthor);
    return lost ? { ...seeded, brains: {} } : seeded;
  };
  const state: DemoBrains = valid(stored) ? stored : fresh();
  const save = () => writeLocalJson(key, state);
  // In memory, like the server's: a reload loses a running fetch ("job_not_found").
  const jobs = new Map<string, Job>();
  const running = new Map<string, string>();
  // Links that fail once and then work, so a second attempt can be shown.
  const failedOnce = new Set<string>();

  /** Like the server: the routine "Agent: dromen" exists while dreaming is on, next at 03:00. */
  const dreamingView = (): DreamingSettings => {
    const killed = switchState === "dromen-slot";
    const enabled = !killed && Boolean(state.dreaming?.enabled);
    const next = new Date(input.now);
    next.setHours(3, 0, 0, 0);
    if (next.getTime() <= input.now) next.setDate(next.getDate() + 1);
    return {
      enabled, killed, available: true,
      coveredUntil: state.dreaming?.coveredUntil ?? null,
      routine: enabled ? { id: "r-dromen", paused: false, model: "gpt-6-luna", nextRunAt: next.getTime() } : null,
    };
  };

  const brain = (projectId: string) => {
    const found = state.brains[projectId];
    if (!found) throw new BackendError("brain_not_found", "Dit project is geen brein.", 404);
    return found;
  };
  const view = (projectId: string): BrainStatus => {
    const { path: _path, ...status } = brain(projectId);
    // Like the server, the keys are checked in the background first: until then `errorData` is null (G96).
    if (server === "checking" && status.errorCode === "host_changed" && Date.now() - input.now < HOST_CHECK_MS) return structuredClone({ ...status, errorData: null });
    return structuredClone(status);
  };
  /** The personal brain whose project exists (a brain without its project is not listed). */
  const listedPersonal = (): string | null =>
    Object.entries(state.brains).find(([projectId, entry]) => entry.kind === "personal" && input.projectPath(projectId) !== null)?.[0] ?? null;
  /** Sharing, resolving, restoring and linking are for the personal brain; a shared layer only receives (409, like the server). */
  const personalOnly = (projectId: string) => {
    const found = brain(projectId);
    if (found.kind === "shared") throw new BackendError("receive_only", copy.brain.shared.receiveOnly, 409);
    return found;
  };
  const sshUrl = (url: string) => url.replace(/^https:\/\/([^/]+)\/(.+?)(\.git)?\/?$/, "git@$1:$2.git");
  /** The end of a fetch: what the server's job does when `git clone` is done. */
  const finishJob = (jobId: string) => {
    const job = jobs.get(jobId);
    if (!job || job.state !== "running") return;
    const { projectId, url } = job;
    running.delete(projectId);
    /** Like the server: the code, and the sentence for it (a cancelled fetch has none: the app says it). */
    const fail = (problem: string, error: string | null) => {
      job.state = "failed";
      job.problem = problem;
      job.error = error;
    };
    // Like the server: a project that went, or a layer taken away meanwhile, gets nothing linked.
    if (input.projectPath(projectId) === null) {
      fail("cancelled", null);
      return;
    }
    if (/onderbroken/i.test(url) && !failedOnce.has(url)) {
      // The server restarted: the job is gone, nothing was linked.
      failedOnce.add(url);
      jobs.delete(jobId);
      return;
    }
    if (/mislukt/i.test(url) && !failedOnce.has(url)) {
      failedOnce.add(url);
      fail("offline", SHARED_LAYER_MESSAGES.fetchOffline);
      return;
    }
    if (/onbereikbaar/i.test(url) && !failedOnce.has(url)) {
      failedOnce.add(url);
      fail("unreachable", SHARED_LAYER_MESSAGES.fetchUnreachable);
      return;
    }
    if (/geen-brein/i.test(url)) {
      fail("not_a_brain", SHARED_LAYER_MESSAGES.notABrain);
      return;
    }
    const empty = /leeg|nieuw/i.test(url);
    const at = Date.now();
    // Just fetched or set up: updated now, not some minutes ago (A8). The link as it was pasted (A21).
    state.brains[projectId] = {
      ...base(at, sharedPath(projectId), "shared", sshUrl(url)),
      lastSyncAt: at,
    };
    state.layerFiles = { ...state.layerFiles, [projectId]: empty ? emptyLayerFiles(at) : teamLayerFiles(at) };
    state.history[projectId] = empty
      ? [{ commit: "1a2b3c4", author: state.author?.name ?? "Jij", at, title: "Teamkennis ingericht", chatId: null, files: ["_system/Registry.md", "AGENTS.md"], created: ["_system/Registry.md", "AGENTS.md"], mine: true, kind: "setup" }]
      : [
        { commit: "2b3c4d5", author: "De boekhouder", at: at - 3 * 60 * MIN, title: "Kortingsbeleid bijgewerkt", chatId: null, files: ["30 Resources/Kortingsbeleid.md"], created: [], mine: false, kind: null },
        { commit: "3c4d5e6", author: "Een collega", at: at - 26 * 60 * MIN, title: "Pakketten bijgewerkt", chatId: null, files: ["30 Resources/Pakketten.md"], created: [], mine: false, kind: null },
        { commit: "4d5e6f7", author: "Een collega", at: at - 30 * DAY_MS, title: "Teamkennis ingericht", chatId: null, files: [...SEEDED_NOTES, "_system/Index.md", "AGENTS.md"], created: [...SEEDED_NOTES, "_system/Index.md", "AGENTS.md"], mine: false, kind: "setup" },
      ];
    save();
    job.state = "done";
    job.status = view(projectId);
  };
  const set = (projectId: string, patch: Partial<BrainStatus>) => {
    Object.assign(brain(projectId), patch);
    save();
    return view(projectId);
  };
  const settled = (projectId: string): Partial<BrainStatus> => {
    const current = brain(projectId);
    const state: BrainState = current.remote ? "synced" : "local_only";
    return { state, ahead: 0, behind: 0, error: null, errorCode: null, errorData: null, repairable: false, fixInNotes: false, conflictFiles: [], merging: false, lastSyncAt: Date.now() };
  };

  // -------------------------------------------------------------------------
  // Share proposals (delen op verzoek, fase 5): what the server does, played with the clock
  // -------------------------------------------------------------------------

  /** The project has a shared layer: one comparison, for every place that asks (W8). */
  const hasLayer = (projectId: string) => state.brains[projectId]?.kind === "shared";
  /** "10 Projects/<map>" for a project whose folder sits directly in Mijn agent's `10 Projects/`; null otherwise (Mijn agent itself too). */
  const projectFolder = (projectId: string): string | null => {
    const path = input.projectPath(projectId);
    const personal = listedPersonal();
    if (path === null || personal === null || personal === projectId) return null;
    const home = `${state.brains[personal]?.path ?? DEMO_PERSONAL_PATH}/${PROJECTS_FOLDER}`;
    return parentOf(path) === home ? `${PROJECTS_FOLDER}/${path.split(/[\\/]/).at(-1) ?? ""}` : null;
  };
  const layerText = (projectId: string, path: string): string | null => (state.layerFiles[projectId] ?? []).find((file) => file.path === path)?.content ?? null;
  /** The folder name as the server writes it (A42): the moment in UTC, to the second; the app shows the moment in the user's own time. */
  const stampOf = (at: number) => new Date(at).toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  const problemNote = (share: DemoShare, prefer: (note: ShareNote) => boolean) => share.notes.find(prefer) ?? share.notes.find((note) => !note.appends) ?? share.notes[0];

  /** Ends a wait that ran out and drops an outcome once it no longer shows (a rejection is dropped at once). */
  const settleShares = () => {
    const now = Date.now();
    let changed = false;
    for (const share of state.shares) {
      if (share.state !== "waiting" || share.waitUntil === null || share.waitUntil > now) continue;
      share.state = "conflict";
      share.waitUntil = null;
      share.waitingFor = null;
      share.outcome = outcomeOf(share, "conflict", now, true);
      changed = true;
    }
    const kept = state.shares.filter((share) => !(share.outcome && now - share.outcome.at > SHARE_OUTCOME_VISIBLE_MS));
    if (kept.length !== state.shares.length) {
      state.shares = kept;
      changed = true;
    }
    if (changed) save();
  };

  /** Keeps the text of what a change touched, after it (A66). */
  const keepVersion = (projectId: string, commit: string, texts: Record<string, string | null>) => {
    state.versions = { ...state.versions, [projectId]: { ...state.versions?.[projectId], [commit]: texts } };
  };
  /**
   * The text of a note just before `commit`, from the versions the demo kept: the newest older change that
   * touched it and has a kept version. Undefined when the demo does not know it (a seeded change).
   */
  const textBefore = (projectId: string, history: readonly BrainHistoryEntry[], commit: string, path: string): string | null | undefined => {
    const index = history.findIndex((entry) => entry.commit === commit);
    for (const older of history.slice(index + 1)) {
      if (!older.files.includes(path)) continue;
      const kept = state.versions?.[projectId]?.[older.commit];
      return kept && path in kept ? kept[path] : undefined;
    }
    return undefined;
  };

  /** The outcome of a share that did not go: where the own versions are, and what it was about. */
  function outcomeOf(share: DemoShare, problem: "conflict" | "read_only" | "secret", at: number, later: boolean): ShareOutcome {
    // Like the server, never on the team's table of contents or to-do list: two additions there are always merged (A42).
    const noted = problemNote(share, (note) => note.previous !== null && !note.appends);
    return {
      at, commit: null, problem, later,
      path: problem === "read_only" ? null : (noted?.path ?? null),
      line: problem === "secret" ? 3 : null,
      by: problem === "conflict" ? "De boekhouder" : null,
      keptIn: `${NOT_SHARED_FOLDER}/${stampOf(at)}`,
    };
  }

  /**
   * A proposal's text never changes under its id (a new offer gets a new id), so the id stands for the
   * text; like on the server the version also covers the author, so setting a name changes it.
   */
  const versionOf = (share: DemoShare) => JSON.stringify([share.id, state.author?.name ?? null, state.author?.email ?? null]);
  const viewShare = (share: DemoShare): ShareProposal => {
    const { waitUntil: _waitUntil, ...rest } = share;
    return structuredClone({ ...rest, version: versionOf(share), author: state.author });
  };

  return {
    async list(): Promise<BrainList> {
      await later(120);
      // A brain without its project (the empty demo, a removed project) is not listed.
      const brains: Brain[] = Object.entries(state.brains).flatMap(([projectId, entry]) => (input.projectPath(projectId) === null ? [] : [{ projectId, path: entry.path, status: view(projectId), link: entry.kind === "shared" ? { state: "linked" as const, blockedBy: null, skipped: [] } : null }]));
      return { brains, storage: [...storage] };
    },
    async checkRemote(url) {
      await later(700);
      const name = url.replace(/\.git$/, "").split(/[/:]/).filter(Boolean).at(-1) ?? "";
      if (!/^(https?:\/\/|git@|ssh:\/\/)/.test(url.trim()) || !name) return { ok: false, sshUrl: null, name: null, problem: "link", message: "", host: null };
      if (url.includes("geen-toegang")) return { ok: false, sshUrl: url, name, problem: "no_access", message: "Je account heeft geen toegang tot dit brein. Vraag de beheerder je toe te voegen, of controleer of je SSH-sleutel bij je account staat.", host: null };
      // A server that presents itself with another key than BonzaiWork knows: no way to confirm it while adding (G96).
      if (url.includes("veranderd")) return { ok: false, sshUrl: url, name, problem: "host_changed", message: "De server meldt zich anders dan eerst.", host: null };
      if (url.includes("vergrendeld")) return { ok: false, sshUrl: url, name, problem: "key_locked", message: "Je SSH-sleutel is vergrendeld. Ontgrendel hem in je sleutelhanger of voeg hem toe met ssh-add.", host: null };
      if (!/gitlab\.com|github\.com/.test(url) && !state.verified[`host:${url.split("/")[2] ?? url}`]) {
        return { ok: false, sshUrl: url, name, problem: "host_unknown", message: "De server van dit brein is nog onbekend. Controleer de vingerafdruk en bevestig hem.", host: { name: url.split("/")[2] ?? url, fingerprints: ["256 SHA256:Gm8Kp2c7yQ0iXv1sTbL4N9dWfE3hJ6aR5uZoP8qYwC0 (ED25519)"] } };
      }
      return { ok: true, sshUrl: url.replace(/^https:\/\/([^/]+)\/(.+?)(\.git)?\/?$/, "git@$1:$2.git"), name, empty: /leeg|nieuw/i.test(url) };
    },
    async trustHost(url) {
      await later();
      const host = `host:${url.split("/")[2] ?? url}`;
      // Like the server: only a server BonzaiWork has no key for yet (a second click, a second window).
      if (state.verified[host]) throw new BackendError("host_known", copy.errors.server.refused(409), 409);
      state.verified[host] = true;
      save();
    },
    async confirmHostKey(projectId, fingerprints) {
      await later(600);
      const found = brain(projectId);
      if (!fingerprints.length) throw new BackendError("invalid_body", copy.errors.server.refused(400), 400);
      const keys = found.errorCode === "host_changed" ? (found.errorData?.hostKeys ?? null) : null;
      const settle = () => {
        Object.assign(found, { state: "synced", errorCode: null, errorData: null, error: null, lastSyncAt: Date.now() });
        save();
      };
      // Nothing ever happens by itself: a key that had not changed is read again.
      if (!keys) return { kind: "not_changed" };
      // The server offers yet another key than the card showed; nothing changes.
      if (server === "other_key" && keys.offered[0] !== DEMO_OTHER_KEY) {
        found.errorData = { hostKeys: { ...keys, offered: [DEMO_OTHER_KEY] } };
        save();
        return { kind: "mismatch", offered: [DEMO_OTHER_KEY] };
      }
      if (fingerprints.join("\n") !== keys.offered.join("\n")) return { kind: "mismatch", offered: [...keys.offered] };
      settle();
      return { kind: "confirmed", status: view(projectId) };
    },
    async addShared(projectId, url) {
      await later();
      const project = input.projectPath(projectId);
      const personal = listedPersonal();
      if (project === null) throw new BackendError("workspace_not_found", "Dit project bestaat niet meer.", 404);
      if (!personal) throw new BackendError("personal_missing", copy.brain.personalMissing, 409);
      if (hasLayer(projectId)) throw new BackendError("already_shared", copy.brain.shared.already, 409);
      // Only a werkmap in Mijn agent can have one: not Mijn agent itself, not a folder elsewhere.
      if (projectFolder(projectId) === null) {
        throw new BackendError("not_a_project_folder", copy.brain.shared.notAProjectFolder, 409);
      }
      // One fetch at a time per project: asking again joins the one that runs.
      const going = running.get(projectId);
      if (going && jobs.get(going)?.state === "running") return { jobId: going };
      const jobId = `job-${Math.random().toString(36).slice(2, 10)}`;
      jobs.set(jobId, { projectId, url, state: "running", problem: null, error: null, status: null });
      running.set(projectId, jobId);
      setTimeout(() => finishJob(jobId), FETCH_MS);
      return { jobId };
    },
    async job(jobId, signal) {
      for (;;) {
        signal?.throwIfAborted();
        const job = jobs.get(jobId);
        if (!job) throw new BackendError("job_not_found", copy.brain.shared.problems.sentences.interrupted, 404);
        if (job.state !== "running") return { state: job.state, problem: job.problem, error: job.error, status: job.status ? structuredClone(job.status) : null };
        await later(200);
      }
    },
    async register(projectId, registration) {
      await later();
      // Like the server: one personal brain, and registering the one that is already it changes nothing.
      if (listedPersonal() === projectId) return view(projectId);
      if (listedPersonal()) throw new BackendError("personal_exists", "Je hebt al een persoonlijk brein.", 409);
      const path = input.projectPath(projectId);
      if (path === null) throw new BackendError("workspace_not_found", "Dit project bestaat niet.", 404);
      state.brains[projectId] = { ...base(Date.now(), path, "personal", null), excluded: registration.excluded ?? [] };
      state.history[projectId] = [{ commit: "0a1b2c3", author: state.author?.name ?? "Jij", at: Date.now(), title: "Begin geschiedenis", chatId: null, files: [], created: [], mine: true, kind: null }];
      save();
      return view(projectId);
    },
    async reads(projectId) {
      await later(80);
      return state.reads?.[projectId] ?? [];
    },
    async setReads(projectId, brains) {
      await later();
      const kept = brains.filter((id) => id !== projectId && hasLayer(id));
      state.reads = { ...state.reads, [projectId]: kept };
      save();
      return kept;
    },
    async unregister(projectId) {
      await later();
      // The personal brain is not optional: nothing in the app takes it away, and the server refuses it too.
      // A project that is no brain: like the server, nothing happens.
      if (state.brains[projectId]?.kind === "personal") throw new BackendError("personal_required", copy.brain.personal.requiredBrain, 409);
      // The shared layer goes and its clone with it; the project and its werkmap stay.
      delete state.brains[projectId];
      delete state.history[projectId];
      delete state.layerFiles?.[projectId];
      // A fetch that runs for it links nothing any more (the server's job is cancelled).
      const going = jobs.get(running.get(projectId) ?? "");
      if (going?.state === "running") Object.assign(going, { state: "failed", problem: "cancelled", error: null });
      running.delete(projectId);
      save();
    },
    async prepare(projectId) {
      await later(150);
      const current = state.brains[projectId];
      // A shared layer only receives: whatever stopped it (no connection, an error to try again) is tried again here.
      // Like the server, a server that presents itself differently stays stopped (A24).
      const again = current?.kind === "shared"
        ? ["behind", "offline"].includes(current.state) || (current.state === "error" && !current.repairable && current.errorCode !== "host_changed")
        : current?.state === "behind";
      if (again) set(projectId, settled(projectId));
      // Brought up to date: "Bijgewerkt zojuist" (A25).
      else if (current?.kind === "shared" && current.state === "synced") set(projectId, { lastSyncAt: Date.now() });
      return { waited: "updated", status: current ? view(projectId) : null };
    },
    async share(projectId) {
      await later(900);
      const current = personalOnly(projectId);
      // "Opnieuw proberen" checks again; a guarded error only lifts with "Herstellen".
      if (current.state === "conflict" || current.repairable) return view(projectId);
      return set(projectId, settled(projectId));
    },
    async history(projectId, layer) {
      await later(150);
      // A project (a werkmap in Mijn agent) has two (H1): its own, under the werkmap, and the team's (the default).
      const folder = projectFolder(projectId);
      if (folder === null) return structuredClone(state.history[projectId] ?? []);
      if (layer === "own") {
        const personal = listedPersonal();
        if (!personal) throw new BackendError("personal_missing", copy.brain.personalMissing, 409);
        return ownHistory(structuredClone(state.history[personal] ?? []), folder);
      }
      if (!hasLayer(projectId)) throw new BackendError("not_shared", copy.team.errors.no_layer, 409);
      // `?terugzetten=weghalen`: the history does not say what each change made, so the app offers it, and the
      // refusal comes from the server, only at the change that made the note (`restoreRefusal`).
      const unsaid = new URLSearchParams(input.search).get("terugzetten") === "weghalen";
      return structuredClone(state.history[projectId] ?? []).map((entry) => (unsaid ? { ...entry, created: [] } : entry));
    },
    async mergeWithAi(projectId) {
      await later(600);
      const current = personalOnly(projectId);
      const files = current.conflictFiles;
      // The demo has no engine to merge with: the chat runs, and the brain counts as merged.
      const status = set(projectId, settled(projectId));
      return {
        prompt: `Op dit apparaat en op een ander apparaat zijn tegelijk dezelfde notities gewijzigd. In deze bestanden staan nu beide versies:\n${files.map((file) => `- \`${file}\``).join("\n")}\n\nVoeg per bestand de twee versies samen tot één goede tekst. Verlies geen informatie.`,
        status,
      };
    },
    async keepMineApart(projectId) {
      await later(900);
      personalOnly(projectId);
      return set(projectId, settled(projectId));
    },
    repair: async (projectId) => { await later(); return set(projectId, settled(projectId)); },
    setExcluded: async (projectId, folders) => { await later(); personalOnly(projectId); return set(projectId, { excluded: folders }); },
    attachRemote: async (projectId, url) => { await later(1200); personalOnly(projectId); return set(projectId, { remote: sshUrl(url), ...settled(projectId), state: "synced" }); },
    async restore(projectId, commit, path) {
      await later();
      personalOnly(projectId);
      const entry = (state.history[projectId] ?? []).find((item) => item.commit === commit);
      state.history[projectId] = [
        { commit: Math.random().toString(16).slice(2, 9), author: state.author?.name ?? "Jij", at: Date.now(), title: path ? `${(path.split("/").at(-1) ?? path).replace(/\.md$/i, "")} teruggezet` : (entry?.title ?? commit), chatId: null, files: path ? [path] : entry?.files ?? [], created: [], mine: true, kind: path ? "note_restored" : "turn_reverted" },
        ...(state.history[projectId] ?? []),
      ];
      save();
      return view(projectId);
    },
    async restoreShared(projectId, restore) {
      await later(SHARE_MS);
      if (!restore.commit || !restore.path || !restore.seen) throw new BackendError("invalid_body", copy.errors.generic, 400);
      if (!hasLayer(projectId)) throw new BackendError("not_shared", copy.team.errors.no_layer, 409);
      const history = state.history[projectId] ?? [];
      const refused = restoreRefusal(history, restore) ?? restoreSwitchError(input.search);
      if (refused) throw refused;
      if (!state.author) throw authorMissingError();
      // One commit with the fixed title (T6). The note gets the text it had before, when the demo kept it (A66).
      const at = Date.now();
      // A note the team no longer had comes back in its files, and this change makes it again (K5, juistheid K1).
      // Without the text from before, the demo writes nothing, so it says it made nothing either.
      const files = state.layerFiles[projectId] ?? [];
      const gone = !files.some((file) => file.path === restore.path);
      const before = textBefore(projectId, history, restore.commit, restore.path);
      const entry = teamActionEntry("note_restored", restore.path, state.author.name, at, gone && typeof before === "string");
      if (typeof before === "string") {
        const next = { path: restore.path, content: before, updatedAt: at };
        state.layerFiles = { ...state.layerFiles, [projectId]: gone ? [...files, next] : files.map((file) => (file.path === restore.path ? next : file)) };
        keepVersion(projectId, entry.commit, { [restore.path]: before });
      }
      state.history[projectId] = [entry, ...history];
      save();
      return { commit: entry.commit };
    },
    // Never a suggestion, like the server (C6): the app asks name and e-mail once.
    author: async () => ({ author: state.author }),
    setAuthor: async (author) => { await later(); state.author = author; save(); },
    proposals: async () => structuredClone(state.proposals),
    async harness() {
      await later(80);
      const personal = listedPersonal();
      const own = (state.ownSkills ?? []).map((skill) => ({ kind: "skill" as const, name: skill.name, source: "personal" as const, version: null, description: skill.description }));
      // Like the server: the user's own skill wins a name clash with the bundle.
      const items = [...DEMO_HARNESS.filter((item) => !own.some((entry) => entry.kind === item.kind && entry.name === item.name)), ...own].sort(
        (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name),
      );
      return { version: DEMO_HARNESS_VERSION, items, personalId: personal };
    },
    async adoptSkill(_personalId, _fromProjectId, name, _move) {
      await later(300);
      state.ownSkills = [...(state.ownSkills ?? []).filter((skill) => skill.name !== name), { name, description: "Overgenomen uit een project", content: "# Overgenomen\n" }];
      save();
    },
    async savePersonalSkill(_personalId, input) {
      await later(200);
      state.ownSkills = [...(state.ownSkills ?? []).filter((skill) => skill.name !== input.name), input];
      save();
    },
    async removePersonalSkill(_personalId, name) {
      await later(200);
      state.ownSkills = (state.ownSkills ?? []).filter((skill) => skill.name !== name);
      save();
    },
    dreaming: async () => dreamingView(),
    async setDreaming(enabled) {
      await later();
      if (switchState === "dromen-slot") throw new BackendError("dreaming_killed", "Dromen is uitgezet voor deze installatie.", 409);
      state.dreaming = { enabled, coveredUntil: state.dreaming?.coveredUntil ?? null };
      save();
      return dreamingView();
    },
    async shares() {
      await later(120);
      settleShares();
      return state.shares.map(viewShare);
    },
    async decideShare(shareId, decision, version) {
      await later(150);
      settleShares();
      const found = state.shares.find((share) => share.id === shareId);
      if (!found) throw new BackendError("proposal_not_found", copy.brain.proposal.gone, 404);
      // Rejecting is allowed while it is open or waiting for a connection; nothing else can still be decided.
      if (found.state !== "open" && !(found.state === "waiting" && decision === "reject")) throw new BackendError("share_decided", copy.share.errors.decided, 409);
      if (versionOf(found) !== version) throw new BackendError("share_changed", copy.share.errors.changed, 409);
      if (decision === "reject") {
        state.shares = state.shares.filter((share) => share.id !== shareId);
        save();
        return { ...viewShare(found), state: "rejected", notes: [], outcome: null };
      }
      if (!state.author) throw new BackendError("author_missing", copy.errors.server.author_missing, 409);
      found.state = "sharing";
      save();
      await later(SHARE_MS);
      const at = Date.now();
      if (shareSwitch === "wacht") {
        Object.assign(found, { state: "waiting", outcome: null, waitingFor: "connection", waitUntil: at + WAIT_MS });
      } else if (shareSwitch === "conflict" || shareSwitch === "geweigerd" || shareSwitch === "geheim") {
        const problem = shareSwitch === "conflict" ? "conflict" : shareSwitch === "geheim" ? "secret" : "read_only";
        Object.assign(found, { state: problem === "conflict" ? "conflict" : "failed", outcome: outcomeOf(found, problem, at, false), waitingFor: null, waitUntil: null });
      } else {
        const commit = Math.random().toString(16).slice(2, 9).padEnd(7, "0");
        const files = [...(state.layerFiles[found.projectId] ?? [])];
        for (const note of found.notes) {
          const next = { path: note.path, content: note.content, updatedAt: at };
          const index = files.findIndex((file) => file.path === note.path);
          if (index >= 0) files[index] = next;
          else files.push(next);
        }
        state.layerFiles = { ...state.layerFiles, [found.projectId]: files };
        state.history[found.projectId] = [{ commit, author: state.author.name, at, title: found.title, chatId: null, files: found.notes.map((note) => note.path), created: found.notes.flatMap((note) => (note.previous === null ? [note.path] : [])), mine: true, kind: null }, ...(state.history[found.projectId] ?? [])];
        keepVersion(found.projectId, commit, Object.fromEntries(found.notes.map((note) => [note.path, note.content])));
        // A share updates the team knowledge too: "Bijgewerkt zojuist" (A8).
        const layer = state.brains[found.projectId];
        if (layer) layer.lastSyncAt = at;
        Object.assign(found, { state: "shared", outcome: { at, commit, problem: null, path: null, line: null, by: null, keptIn: null, later: false }, waitingFor: null, waitUntil: null });
      }
      save();
      return viewShare(found);
    },
    offerShare(projectId, chatId, offer) {
      if (!hasLayer(projectId)) throw new BackendError("no_shared_layer", "Dit project heeft geen gedeelde laag. Zeg de gebruiker dat hij er een kan toevoegen op het tabblad Brein.", 409);
      // A line the team's file already has is not added again: a second share from the same chat leaves the Index as it is (U7).
      const notes = offer.notes.flatMap((note): ShareNote[] => {
        const previous = layerText(projectId, note.path);
        if ("append" in note) {
          const before = previous ?? "";
          if (before.split("\n").some((line) => line.trim() === note.append.trim())) return [];
          return [{ path: note.path, content: `${before}${before === "" || before.endsWith("\n") ? "" : "\n"}${note.append}\n`, previous, appends: true }];
        }
        return [{ path: note.path, content: note.content, previous, appends: false }];
      });
      // One open proposal per chat: a new one replaces it.
      state.shares = state.shares.filter((share) => !(share.chatId === chatId && share.state === "open"));
      const id = `share_${Math.random().toString(16).slice(2, 14).padEnd(12, "0")}`;
      const share: DemoShare = {
        id, projectId, chatId, title: offer.title, notes,
        at: Date.now(), state: "open", outcome: null, waitingFor: null, waitUntil: null,
      };
      state.shares.push(share);
      save();
      return viewShare(share);
    },
    async decide(proposalId) {
      await later();
      state.proposals = state.proposals.filter((item) => item.id !== proposalId);
      save();
    },
    hasSharedLayer: hasLayer,
    isPersonal: (projectId) => state.brains[projectId]?.kind === "personal",
    projectFolder,
    takenPath(projectId, chatId, path) {
      const offered = (mine: boolean) => state.shares.some((share) => share.projectId === projectId && (share.chatId === chatId) === mine && share.notes.some((note) => note.path === path));
      return offered(false) || (layerText(projectId, path) !== null && !offered(true));
    },
    sharedFiles: (projectId) =>
      hasLayer(projectId)
        ? (state.layerFiles[projectId] ?? []).map((file) => ({ path: `${SHARED_FOLDER}/${file.path}`, bytes: new TextEncoder().encode(file.content).length, updatedAt: file.updatedAt, layer: "shared" }))
        : [],
    sharedContent: (projectId, path) => (hasLayer(projectId) ? (state.layerFiles[projectId] ?? []).find((file) => `${SHARED_FOLDER}/${file.path}` === path)?.content ?? null : null),
    recordProject(folderName) {
      const personal = listedPersonal();
      if (!personal) return;
      const entry: BrainHistoryEntry = {
        commit: Math.random().toString(16).slice(2, 9),
        author: state.author?.name ?? "Jij",
        at: Date.now(),
        title: "Project gemaakt",
        chatId: null,
        files: [`${PROJECTS_FOLDER}/${folderName}/${folderName}.md`, "_system/Index.md"],
        created: [`${PROJECTS_FOLDER}/${folderName}/${folderName}.md`],
        mine: true,
        // Made by BonzaiWork when the project's werkmap was made, not by hand (A9): the app names it.
        kind: "project_made",
      };
      state.history[personal] = [entry, ...(state.history[personal] ?? [])];
      save();
    },
    recordTeamAction(projectId, kind, path) {
      // The to-dos checked the layer before they record (demo/today.ts).
      // The to-do list lives in the demo's Vandaag, not in the layer's files: it was made when no change had it yet.
      const made = !(state.history[projectId] ?? []).some((entry) => entry.files.includes(path));
      state.history[projectId] = [teamActionEntry(kind, path, state.author?.name ?? "Jij", Date.now(), made), ...(state.history[projectId] ?? [])];
      save();
    },
  };
}
