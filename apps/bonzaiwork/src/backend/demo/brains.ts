import { SHARED_FOLDER, SHARED_LAYER_MESSAGES } from "@bonzaiwork/policy";

import {
  BackendError,
  type Backend,
  type Brain,
  type BrainHistoryEntry,
  type BrainState,
  type BrainStatus,
  type DreamingSettings,
  type HarnessInfo,
  type HistoryAuthor,
  type PreferenceProposal,
  type ProjectFile,
} from "../types";
import { copy } from "~/copy";
import { readLocalJson, writeLocalJson } from "~/lib/storage";

import { DEMO_PERSONAL_PATH, DEMO_STATE_DIR } from "./seed";

/**
 * Brains in the demo (brains plan §8.2: "een voorbeeldbrein in elke staat"). The demo plays what
 * the server does (delen-op-verzoek fase 3): a project is a werkmap in Mijn agent, and its shared
 * layer is a clone in BonzaiWork's own folder that only receives.
 *
 * `?brein=<staat>` puts "Offertes 2026" (its shared layer) in that state for design review:
 * offline, fout, instellingen, achter, bezig. `?brein=conflict` gives Mijn agent a
 * private repository and a conflict (only the personal brain shares); `?brein=nietgedeeld` a private
 * repository and files that stay on this computer, one for each reason. `?brein=voorkeur` adds a
 * preference card, `?brein=dromen` the cards of a night's dream (and dreaming switched on),
 * `?brein=dromen-slot` dreaming turned off for the installation.
 *
 * Links to try in "Gedeelde laag toevoegen": `geen-brein` (not a team brain), `onderbroken` (the
 * first fetch is lost, like a restart of the server), `mislukt` (the first fetch has no
 * connection), `onbereikbaar` (the first fetch finds no server), `leeg` or `nieuw` (an empty place,
 * set up by BonzaiWork).
 */

const MIN = 60_000;
const DEMO_PROJECTS_RELATIVE = "10 Projects";

/** How long the demo's fetch takes; the job goes on when the window that started it is closed. */
const FETCH_MS = 1800;

export const DEMO_BRAINS = { service: "p-service", offertes: "p-offertes", personal: "p-mijn-brein" } as const;

/** A file in a shared layer: its path in the copy, and what is in it. */
type LayerFile = { path: string; content: string; updatedAt: number };

type DemoBrains = {
  version: 3;
  brains: Record<string, BrainStatus & { path: string }>;
  history: Record<string, BrainHistoryEntry[]>;
  /** What the team's copy holds, per project with a shared layer (the agent reads it as `_gedeeld/<path>`). */
  layerFiles: Record<string, LayerFile[]>;
  author: HistoryAuthor | null;
  proposals: PreferenceProposal[];
  verified: Record<string, boolean>;
  reads?: Record<string, string[]>;
  /** The nightly dream's switch (off until turned on). */
  dreaming?: { enabled: boolean; coveredUntil: number | null };
  /** The user's own skills in Mijn agent (brein-harnas-plan §1.4). */
  ownSkills?: Array<{ name: string; description: string; content: string }>;
};

const DEMO_HARNESS_VERSION = "1.0.0";
/** The BonzaiWork-onderdelen as the app ships them (packages/bonzaiwork-harness). */
const DEMO_HARNESS: HarnessInfo["items"] = [
  { kind: "skill", name: "brein-mensen", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Iemand opzoeken of bijwerken in 31 People van een brein." },
  { kind: "command", name: "capture", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Iets vastleggen in de inbox van het brein" },
  { kind: "command", name: "triage", source: "bundled", version: DEMO_HARNESS_VERSION, description: "De inbox van het brein verwerken" },
  { kind: "command", name: "retrieve", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Een vraag beantwoorden uit het brein, met bronnen" },
  { kind: "command", name: "review", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Het brein nalopen op verouderde en losse notities" },
  { kind: "command", name: "record-decision", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Een besluit vastleggen als ADR" },
  { kind: "command", name: "express", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Een stuk schrijven uit wat het brein weet" },
  { kind: "command", name: "session-close", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Dit gesprek afsluiten: journaal, taken, open punten" },
  { kind: "command", name: "onthoud", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Leg uit dit gesprek vast wat ook buiten dit project telt" },
  { kind: "agent", name: "agent", source: "bundled", version: DEMO_HARNESS_VERSION, description: "Je agent. Weet wat je over jezelf, je mensen, je projecten en je besluiten hebt vastgelegd." },
];

/** What a `?brein=` switch changes: the shared layer of "Offertes 2026" or Mijn agent itself. */
const SWITCHES: Record<string, { on: "shared" | "personal"; patch: Partial<BrainStatus> }> = {
  conflict: {
    on: "personal",
    patch: { state: "conflict", remote: "git@gitlab.com:bonzai-demo/mijn-agent.git", ahead: 1, behind: 1, conflictFiles: ["knowledge/schrijven/klantmails.md"], conflictBy: "Sanne de Vries", error: "Jij en een ander wijzigden hetzelfde. Er is niets verloren; kies hoe je verder wilt." },
  },
  offline: { on: "shared", patch: { state: "offline", error: SHARED_LAYER_MESSAGES.offline } },
  fout: { on: "shared", patch: { state: "error", error: "De server van dit brein meldt zich anders dan eerst. Bijwerken is gestopt; vraag je beheerder of dit klopt." } },
  instellingen: { on: "shared", patch: { state: "error", repairable: true, error: "De instellingen van dit brein zijn buiten BonzaiWork om veranderd. Bijwerken is gestopt; kies Herstellen." } },
  achter: { on: "shared", patch: { state: "behind", behind: 2 } },
  bezig: { on: "shared", patch: { state: "syncing" } },
  nietgedeeld: {
    on: "personal",
    patch: {
      state: "synced",
      remote: "git@gitlab.com:bonzai-demo/mijn-agent.git",
      unshared: [
        { path: ".opencode/skills/weekoverzicht/SKILL.md", reason: "runs_or_reads" },
        { path: "30 Resources/presentatie.pptx", reason: "not_markdown" },
      ],
    },
  },
};

const HOUR_MS = 60 * MIN;
const DAY_MS = 24 * HOUR_MS;

const AGENTS_TEAM = "# Zo werkt ons team\n\n- Schrijf offertes in de u-vorm en houd ze onder twee pagina's.\n- Kortingen boven 10% gaan eerst langs het team.\n- Noteer wat je afspreekt in de map `knowledge/`.\n";
const INDEX_TEAM = "# Index\n\n| Onderwerp | Notitie |\n|---|---|\n| Kortingen | knowledge/offertes/kortingsbeleid.md |\n| Pakketten | knowledge/producten/pakketten.md |\n";

/** What a team's copy holds when it has something in it. Invented text, like everything in the demo. */
function teamLayerFiles(now: number): LayerFile[] {
  return [
    { path: "AGENTS.md", content: AGENTS_TEAM, updatedAt: now - 30 * DAY_MS },
    { path: "_system/Index.md", content: INDEX_TEAM, updatedAt: now - 3 * HOUR_MS },
    { path: "knowledge/offertes/kortingsbeleid.md", content: "# Kortingsbeleid\n\nTot 10% beslis je zelf. Daarboven overleg je eerst met het team; leg de reden vast in de offerte.\n", updatedAt: now - 3 * HOUR_MS },
    { path: "knowledge/producten/pakketten.md", content: "# Pakketten\n\n| Pakket | Prijs per maand |\n|---|---|\n| Basis | € 19,00 |\n| Plus | € 39,00 |\n", updatedAt: now - 26 * HOUR_MS },
  ];
}

function serviceLayerFiles(now: number): LayerFile[] {
  return [
    { path: "AGENTS.md", content: "# Klantenservice\n\n- Antwoord binnen een werkdag, vriendelijk en kort.\n- Bij twijfel over een retour: vraag het team.\n", updatedAt: now - 40 * DAY_MS },
    { path: "_system/Index.md", content: "# Index\n\n| Onderwerp | Notitie |\n|---|---|\n| Retouren | knowledge/beleid/retouren.md |\n", updatedAt: now - 40 * MIN },
    { path: "knowledge/beleid/retouren.md", content: "# Retourbeleid\n\nKlanten mogen binnen 30 dagen retourneren. Het retourlabel is gratis.\n", updatedAt: now - 40 * MIN },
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
    lastSyncAt: now - 2 * MIN, conflictFiles: [], conflictBy: null, merging: false, error: null, repairable: false, fixInNotes: false, unshared: [], warnings: [], excluded: [],
  };
}

/**
 * The brains the demo starts with. The empty demo (`?demo=leeg`) is the state before the first start:
 * no brain at all, not even the personal one (it is made by the first start, like on a real server).
 * Every other demo has the personal brain "Mijn agent" from the start; there is no demo without it.
 */
function seed(now: number, state: string | null, empty: boolean): DemoBrains {
  const change = state ? SWITCHES[state] : undefined;
  const shared = (projectId: string, remote: string, patch: Partial<BrainStatus>) => ({ ...base(now, sharedPath(projectId), "project", remote), ...patch });
  return {
    version: 3,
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
      // A shared layer only receives: its history is the team's, never a turn of the user's own.
      [DEMO_BRAINS.offertes]: [
        { commit: "a1b2c3d", author: "Ahmed Yilmaz", at: now - 2 * 60 * MIN, title: "Offerte Van Dijk", chatId: null, files: ["knowledge/offertes/van-dijk.md", "knowledge/log.md"] },
        { commit: "b2c3d4e", author: "Sanne de Vries", at: now - 3 * 60 * MIN, title: "Kortingsbeleid bijgewerkt", chatId: null, files: ["knowledge/offertes/kortingsbeleid.md"] },
        { commit: "c3d4e5f", author: "Sanne de Vries", at: now - 26 * 60 * MIN, title: "Pakketten bijgewerkt", chatId: null, files: ["knowledge/producten/pakketten.md"] },
      ],
      [DEMO_BRAINS.service]: [
        { commit: "d4e5f6a", author: "Ahmed Yilmaz", at: now - 40 * MIN, title: "Retourbeleid vastgelegd", chatId: null, files: ["knowledge/beleid/retouren.md"] },
      ],
      [DEMO_BRAINS.personal]: [
        { commit: "e5f6a7b", author: "Jij", at: now - 15 * MIN, title: "Klantmail schrijven", chatId: "c-vandijk", files: ["knowledge/schrijven/klantmails.md"] },
        { commit: "f6a7b8c", author: "Jij", at: now - 2 * 24 * 60 * MIN, title: "Begin geschiedenis", chatId: null, files: ["AGENTS.md", "_meta/voorkeuren.md"] },
      ],
    },
    author: { name: "Jij", email: "jij@voorbeeld.nl" },
    proposals: state === "voorkeur"
      ? [{ id: "pref-demo", preference: "Samenvattingen altijd in drie punten, conclusie eerst.", reason: "Zo vroeg je het bij de klantmail.", at: now - MIN, file: null, replaces: null }]
      : state === "dromen"
        ? [
          { id: "ident-demo-user", preference: "- Werkt vier dagen; op vrijdag geen afspraken.", reason: "Zei je in de chat Weekplanning.", at: now - 6 * 60 * MIN, file: "USER.md", replaces: "- Werkt fulltime." },
          { id: "ident-demo-soul", preference: "- Antwoord eerst, uitleg daarna; geen opsommingen tenzij gevraagd.", reason: "Vroeg je twee keer in Offerte Bakker.", at: now - 6 * 60 * MIN, file: "SOUL.md", replaces: null },
        ]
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
  /** The text of one of them (`_gedeeld/…`), or null. */
  sharedContent(projectId: string, path: string): string | null;
  /** The server's "Eigen wijzigingen" in Mijn agent when a project's werkmap is made (hub and Index line). */
  recordProject(folderName: string): void;
};

export function createDemoBrains(input: { now: number; storageKey: string; search: string; empty: boolean; projectPath: (projectId: string) => string | null }): DemoBrainsApi {
  const switchState = new URLSearchParams(input.search).get("brein");
  const key = `${input.storageKey}.brains.${switchState ?? "normaal"}`;
  const stored = readLocalJson(key);
  const valid = (value: unknown): value is DemoBrains => typeof value === "object" && value !== null && Reflect.get(value, "version") === 3;
  const state: DemoBrains = valid(stored) ? stored : seed(input.now, switchState, input.empty);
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
    return structuredClone(status);
  };
  /** The personal brain whose project exists (a brain without its project is not listed). */
  const listedPersonal = (): string | null =>
    Object.entries(state.brains).find(([projectId, entry]) => entry.kind === "personal" && input.projectPath(projectId) !== null)?.[0] ?? null;
  /** Sharing, resolving, restoring and linking are for the personal brain; a shared layer only receives (409, like the server). */
  const personalOnly = (projectId: string) => {
    const found = brain(projectId);
    if (found.kind === "project") throw new BackendError("receive_only", copy.brain.shared.receiveOnly, 409);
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
    state.brains[projectId] = {
      ...base(at, sharedPath(projectId), "project", sshUrl(url)),
    };
    state.layerFiles = { ...state.layerFiles, [projectId]: empty ? emptyLayerFiles(at) : teamLayerFiles(at) };
    state.history[projectId] = empty
      ? [{ commit: "1a2b3c4", author: state.author?.name ?? "Jij", at, title: "Brein ingericht", chatId: null, files: ["_system/Registry.md", "AGENTS.md"] }]
      : [
        { commit: "2b3c4d5", author: "Sanne de Vries", at: at - 3 * 60 * MIN, title: "Kortingsbeleid bijgewerkt", chatId: null, files: ["knowledge/offertes/kortingsbeleid.md"] },
        { commit: "3c4d5e6", author: "Ahmed Yilmaz", at: at - 26 * 60 * MIN, title: "Pakketten bijgewerkt", chatId: null, files: ["knowledge/producten/pakketten.md"] },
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
    return { state, ahead: 0, behind: 0, error: null, repairable: false, fixInNotes: false, conflictFiles: [], conflictBy: null, merging: false, lastSyncAt: Date.now() };
  };

  return {
    async list(): Promise<Brain[]> {
      await later(120);
      // A brain without its project (the empty demo, a removed project) is not listed.
      return Object.entries(state.brains).flatMap(([projectId, entry]) => (input.projectPath(projectId) === null ? [] : [{ projectId, path: entry.path, status: view(projectId) }]));
    },
    async checkRemote(url) {
      await later(700);
      const name = url.replace(/\.git$/, "").split(/[/:]/).filter(Boolean).at(-1) ?? "";
      if (!/^(https?:\/\/|git@|ssh:\/\/)/.test(url.trim()) || !name) return { ok: false, sshUrl: null, name: null, problem: "link", message: "", host: null };
      if (url.includes("geen-toegang")) return { ok: false, sshUrl: url, name, problem: "no_access", message: "Je account heeft geen toegang tot dit brein. Vraag de beheerder je toe te voegen, of controleer of je SSH-sleutel bij je account staat.", host: null };
      if (url.includes("vergrendeld")) return { ok: false, sshUrl: url, name, problem: "key_locked", message: "Je SSH-sleutel is vergrendeld. Ontgrendel hem in je sleutelhanger of voeg hem toe met ssh-add.", host: null };
      if (!/gitlab\.com|github\.com/.test(url) && !state.verified[`host:${url.split("/")[2] ?? url}`]) {
        return { ok: false, sshUrl: url, name, problem: "host_unknown", message: "De server van dit brein is nog onbekend. Controleer de vingerafdruk en bevestig hem.", host: { name: url.split("/")[2] ?? url, fingerprints: ["256 SHA256:Gm8Kp2c7yQ0iXv1sTbL4N9dWfE3hJ6aR5uZoP8qYwC0 (ED25519)"] } };
      }
      return { ok: true, sshUrl: url.replace(/^https:\/\/([^/]+)\/(.+?)(\.git)?\/?$/, "git@$1:$2.git"), name, empty: /leeg|nieuw/i.test(url) };
    },
    async trustHost(url) {
      await later();
      state.verified[`host:${url.split("/")[2] ?? url}`] = true;
      save();
    },
    async addShared(projectId, url) {
      await later();
      const project = input.projectPath(projectId);
      const personal = listedPersonal();
      if (project === null) throw new BackendError("workspace_not_found", "Dit project bestaat niet meer.", 404);
      if (!personal) throw new BackendError("personal_missing", copy.brain.personalMissing, 409);
      if (state.brains[projectId]?.kind === "project") throw new BackendError("already_shared", copy.brain.shared.already, 409);
      // Only a werkmap in Mijn agent can have one: not Mijn agent itself, not a folder elsewhere.
      if (parentOf(project) !== `${state.brains[personal]?.path ?? DEMO_PERSONAL_PATH}/10 Projects`) {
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
        if (!job) throw new BackendError("job_not_found", copy.brain.shared.interrupted, 404);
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
      state.history[projectId] = [{ commit: "0a1b2c3", author: state.author?.name ?? "Jij", at: Date.now(), title: "Begin geschiedenis", chatId: null, files: [] }];
      save();
      return view(projectId);
    },
    async reads(projectId) {
      await later(80);
      return state.reads?.[projectId] ?? [];
    },
    async setReads(projectId, brains) {
      await later();
      const kept = brains.filter((id) => id !== projectId && state.brains[id]?.kind === "project");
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
      const again = current?.kind === "project" ? ["behind", "offline"].includes(current.state) || (current.state === "error" && !current.repairable) : current?.state === "behind";
      if (again) set(projectId, settled(projectId));
      return { waited: "updated", status: current ? view(projectId) : null };
    },
    async share(projectId) {
      await later(900);
      const current = personalOnly(projectId);
      // "Opnieuw proberen" checks again; a guarded error only lifts with "Herstellen".
      if (current.state === "conflict" || current.repairable) return view(projectId);
      return set(projectId, settled(projectId));
    },
    history: async (projectId) => { await later(150); return structuredClone(state.history[projectId] ?? []); },
    async mergeWithAi(projectId) {
      await later(600);
      const current = personalOnly(projectId);
      const files = current.conflictFiles;
      const by = current.conflictBy ?? "een collega";
      // The demo has no engine to merge with: the chat runs, and the brain counts as merged.
      const status = set(projectId, settled(projectId));
      return {
        prompt: `In dit brein wijzigden jij en ${by} tegelijk dezelfde notities. In deze bestanden staan nu beide versies:\n${files.map((file) => `- \`${file}\``).join("\n")}\n\nVoeg per bestand de twee versies samen tot één goede tekst. Verlies geen informatie.`,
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
    attachRemote: async (projectId, url) => { await later(1200); personalOnly(projectId); return set(projectId, { remote: url, ...settled(projectId), state: "synced" }); },
    async restore(projectId, commit, path) {
      await later();
      personalOnly(projectId);
      const entry = (state.history[projectId] ?? []).find((item) => item.commit === commit);
      state.history[projectId] = [
        { commit: Math.random().toString(16).slice(2, 9), author: state.author?.name ?? "Jij", at: Date.now(), title: path ? `Teruggezet: ${path}` : `Teruggedraaid: ${entry?.title ?? commit}`, chatId: null, files: path ? [path] : entry?.files ?? [] },
        ...(state.history[projectId] ?? []),
      ];
      save();
      return view(projectId);
    },
    author: async () => ({ author: state.author, suggested: state.author ? null : { name: "Jij", email: "jij@voorbeeld.nl" } }),
    setAuthor: async (author) => { await later(); state.author = author; save(); },
    proposals: async () => structuredClone(state.proposals),
    async harness() {
      await later(80);
      const personal = listedPersonal();
      const own = (state.ownSkills ?? []).map((skill) => ({ kind: "skill" as const, name: skill.name, source: "personal" as const, version: null, description: skill.description }));
      // Like the server: the user's own skill wins a name clash with the bundle.
      const items = [...DEMO_HARNESS.filter((item) => !own.some((entry) => entry.kind === item.kind && entry.name === item.name)), ...own];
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
    async decide(proposalId) {
      await later();
      state.proposals = state.proposals.filter((item) => item.id !== proposalId);
      save();
    },
    sharedFiles: (projectId) =>
      state.brains[projectId]?.kind === "project"
        ? (state.layerFiles[projectId] ?? []).map((file) => ({ path: `${SHARED_FOLDER}/${file.path}`, bytes: new TextEncoder().encode(file.content).length, updatedAt: file.updatedAt, layer: "shared" }))
        : [],
    sharedContent: (projectId, path) => (state.brains[projectId]?.kind === "project" ? (state.layerFiles[projectId] ?? []).find((file) => `${SHARED_FOLDER}/${file.path}` === path)?.content ?? null : null),
    recordProject(folderName) {
      const personal = listedPersonal();
      if (!personal) return;
      const entry: BrainHistoryEntry = {
        commit: Math.random().toString(16).slice(2, 9),
        author: state.author?.name ?? "Jij",
        at: Date.now(),
        title: "Eigen wijzigingen",
        chatId: null,
        files: [`${DEMO_PROJECTS_RELATIVE}/${folderName}/${folderName}.md`, "_system/Index.md"],
      };
      state.history[personal] = [entry, ...(state.history[personal] ?? [])];
      save();
    },
  };
}
