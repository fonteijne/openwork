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
  type TrustItem,
} from "../types";
import { copy } from "~/copy";
import { readLocalJson, writeLocalJson } from "~/lib/storage";

/**
 * Brains in the demo (brains plan §8.2: "een voorbeeldbrein in elke staat").
 * `?brein=<staat>` puts "Offertes 2026" in that state for design review:
 * conflict, offline, vertrouwen, alleen-lezen, fout, instellingen, achter, niet-gedeeld, bezig.
 * `?brein=voorkeur` adds a preference card, `?brein=dromen` the cards of a night's dream (and
 * dreaming switched on), `?brein=dromen-slot` dreaming turned off for the installation.
 */

const MIN = 60_000;

export const DEMO_BRAINS = { service: "p-service", offertes: "p-offertes", personal: "p-mijn-brein" } as const;

type DemoBrains = {
  version: 1;
  brains: Record<string, BrainStatus & { path: string }>;
  history: Record<string, BrainHistoryEntry[]>;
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

const SWITCHES: Record<string, Partial<BrainStatus>> = {
  voorstel: { state: "ahead", ahead: 2, mode: "proposal", proposal: { branch: "bonzaiwork/jij/20261030-1412", url: "https://github.com/bonzai-demo/offertes/pull/12", manual: false } },
  "zonder-gh": { state: "ahead", ahead: 1, mode: "proposal", proposal: { branch: "bonzaiwork/jij/20261030-1412", url: "https://github.com/bonzai-demo/offertes/compare/main...bonzaiwork%2Fjij%2F20261030-1412?expand=1", manual: true } },
  conflict: { state: "conflict", ahead: 1, behind: 1, conflictFiles: ["knowledge/offertes/kortingsbeleid.md"], conflictBy: "Sanne de Vries", error: "Jij en een ander wijzigden hetzelfde. Er is niets verloren; kies hoe je verder wilt." },
  offline: { state: "offline", ahead: 3, error: "Geen verbinding. Je wijzigingen worden gedeeld zodra je weer online bent." },
  vertrouwen: {
    state: "needs_trust",
    pendingTrust: [
      { path: "opencode.json", kind: "config", mcpServers: ["prijzen-api"] },
      { path: ".opencode/plugins/offerte-nummer.js", kind: "plugin", mcpServers: [] },
    ],
  },
  "alleen-lezen": { state: "read_only", ahead: 1, error: "Je kunt dit brein lezen maar niet wijzigen. Je wijzigingen blijven op deze laptop; vraag de beheerder om schrijfrechten." },
  fout: { state: "error", error: "De server van dit brein meldt zich anders dan eerst. Synchroniseren is gestopt; vraag je beheerder of dit klopt." },
  instellingen: { state: "error", repairable: true, error: "De instellingen van dit brein zijn buiten BonzaiWork om veranderd. Synchroniseren is gestopt; kies Herstellen." },
  achter: { state: "behind", behind: 2 },
  "niet-gedeeld": { state: "synced", unshared: [{ path: "offerte-van-dijk.pptx", reason: "not_markdown" }, { path: "scan-contract.md", reason: "too_large" }] },
  bezig: { state: "syncing" },
};

function base(now: number, path: string, kind: BrainStatus["kind"], remote: string | null): BrainStatus & { path: string } {
  return {
    path, kind, state: remote ? "synced" : "local_only", mode: "auto", remote, branch: "main", ahead: 0, behind: 0,
    lastSyncAt: now - 2 * MIN, conflictFiles: [], conflictBy: null, merging: false, error: null, repairable: false, fixInNotes: false, pendingTrust: [], unshared: [], warnings: [], excluded: [], proposal: null,
  };
}

/**
 * The brains the demo starts with. The empty demo (`?demo=leeg`) is the state before the first start:
 * no brain at all, not even the personal one (it is made by the first start, like on a real server).
 * Every other demo has the personal brain "Mijn agent" from the start; there is no demo without it.
 */
function seed(now: number, home: string, state: string | null, empty: boolean): DemoBrains {
  const offertes = { ...base(now, `${home}/Offertes 2026`, "project", "git@gitlab.com:bonzai-demo/offertes.git"), ...(state ? SWITCHES[state] : {}) };
  return {
    version: 1,
    brains: empty ? {} : {
      [DEMO_BRAINS.service]: base(now, `${home}/Klantenservice`, "project", "git@gitlab.com:bonzai-demo/klantenservice.git"),
      [DEMO_BRAINS.offertes]: offertes,
      [DEMO_BRAINS.personal]: { ...base(now, `${home}/Mijn agent`, "personal", null), lastSyncAt: null, excluded: ["Dagboek"] },
    },
    history: empty ? {} : {
      [DEMO_BRAINS.offertes]: [
        { commit: "a1b2c3d", author: "Jij", at: now - 2 * MIN, title: "Offerte Van Dijk", chatId: "c-vandijk", files: ["knowledge/offertes/van-dijk.md", "knowledge/log.md"] },
        { commit: "b2c3d4e", author: "Sanne de Vries", at: now - 3 * 60 * MIN, title: "Kortingsbeleid bijgewerkt", chatId: null, files: ["knowledge/offertes/kortingsbeleid.md"] },
        { commit: "c3d4e5f", author: "Jij", at: now - 26 * 60 * MIN, title: "Eigen wijzigingen", chatId: null, files: ["knowledge/producten/pakketten.md"] },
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

const later = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export function createDemoBrains(input: { now: number; home: string; storageKey: string; search: string; empty: boolean; projectPath: (projectId: string) => string | null }): Backend["brains"] {
  const switchState = new URLSearchParams(input.search).get("brein");
  const key = `${input.storageKey}.brains.${switchState ?? "normaal"}`;
  const stored = readLocalJson(key);
  const valid = (value: unknown): value is DemoBrains => typeof value === "object" && value !== null && Reflect.get(value, "version") === 1;
  const state: DemoBrains = valid(stored) ? stored : seed(input.now, input.home, switchState, input.empty);
  const save = () => writeLocalJson(key, state);
  const jobs = new Map<string, { url: string; path: string }>();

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
    async clone(url, target) {
      await later();
      const jobId = `job-${Date.now().toString(36)}`;
      const folderPath = target.folderPath?.trim() || `${input.home}/${target.name.trim() || "Brein"}`;
      jobs.set(jobId, { url, path: folderPath });
      return { jobId, folderPath };
    },
    async addShared() {
      await later();
      // Fase 3 (contract §7, 3B): the demo plays the job later.
      throw new BackendError("not_implemented", "Fase 3: nog niet gebouwd.", 501);
    },
    async job(jobId) {
      await later(1600);
      const job = jobs.get(jobId);
      if (!job) return { state: "failed", error: "Ophalen lukte niet. Probeer het opnieuw.", status: null };
      return {
        state: "done", error: null,
        status: { ...base(Date.now(), job.path, "project", job.url), state: "needs_trust", pendingTrust: [{ path: "opencode.json", kind: "config", mcpServers: ["crm"] }] },
      };
    },
    async register(projectId, registration) {
      await later();
      if (registration.kind === "personal") {
        // Like the server: one personal brain, and registering the one that is already it changes nothing.
        if (listedPersonal() === projectId) return view(projectId);
        if (listedPersonal()) throw new BackendError("personal_exists", "Je hebt al een persoonlijk brein.", 409);
        if (input.projectPath(projectId) === null) throw new BackendError("workspace_not_found", "Dit project bestaat niet.", 404);
      }
      const path = input.projectPath(projectId) ?? `${input.home}/${projectId}`;
      const job = registration.jobId ? jobs.get(registration.jobId) : undefined;
      const remote = registration.kind === "personal" ? null : (job?.url ?? "git@gitlab.com:bonzai-demo/nieuw.git");
      const pendingTrust: TrustItem[] = job && !registration.trusted?.includes("opencode.json") ? [{ path: "opencode.json", kind: "config", mcpServers: ["crm"] }] : [];
      const fresh = base(Date.now(), path, registration.kind, remote);
      state.brains[projectId] = {
        ...fresh,
        state: pendingTrust.length ? "needs_trust" : fresh.state,
        mode: registration.mode ?? "auto",
        excluded: registration.excluded ?? [],
        pendingTrust,
      };
      state.history[projectId] = [{ commit: "0a1b2c3", author: state.author?.name ?? "Jij", at: Date.now(), title: registration.kind === "personal" ? "Begin geschiedenis" : "Opgehaald", chatId: null, files: [] }];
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
    async candidate(projectId) {
      await later(150);
      // The demo's "Website-teksten" is a clone of a team repository; the others are plain folders.
      return { repository: projectId === "p-website" ? { remote: "git@github.com:bonzai-demo/website.git", branch: "main", ssh: true } : null };
    },
    async adopt(projectId) {
      await later(700);
      const path = input.projectPath(projectId) ?? `${input.home}/${projectId}`;
      state.brains[projectId] = base(Date.now(), path, "project", "git@github.com:bonzai-demo/website.git");
      state.history[projectId] = [];
      save();
      return view(projectId);
    },
    async publish(projectId, url) {
      await later(900);
      const path = input.projectPath(projectId) ?? `${input.home}/${projectId}`;
      state.brains[projectId] = base(Date.now(), path, "project", url.replace(/^https:\/\/([^/]+)\/(.+?)(\.git)?\/?$/, "git@$1:$2.git"));
      state.history[projectId] = [{ commit: "1a2b3c4", author: state.author?.name ?? "Jij", at: Date.now(), title: "Brein gedeeld", chatId: null, files: [] }];
      save();
      return view(projectId);
    },
    async setUp(projectId) {
      await later();
      return view(projectId);
    },
    async unregister(projectId) {
      await later();
      // The personal brain is not optional: nothing in the app takes it away, and the server refuses it too.
      // A project that is no brain: like the server, nothing happens.
      if (state.brains[projectId]?.kind === "personal") throw new BackendError("personal_required", copy.brain.personal.requiredBrain, 409);
      delete state.brains[projectId];
      save();
    },
    async prepare(projectId) {
      await later(150);
      const current = state.brains[projectId];
      if (current?.state === "behind") set(projectId, settled(projectId));
      return { waited: "updated", status: current ? view(projectId) : null };
    },
    async share(projectId) {
      await later(900);
      const current = brain(projectId);
      // "Opnieuw proberen" checks again; a guarded error only lifts with "Herstellen".
      if (current.state === "conflict" || current.repairable) return view(projectId);
      return set(projectId, settled(projectId));
    },
    setMode: async (projectId, mode) => { await later(); return set(projectId, { mode, state: mode === "read_only" ? "read_only" : brain(projectId).remote ? "synced" : "local_only" }); },
    history: async (projectId) => { await later(150); return structuredClone(state.history[projectId] ?? []); },
    async mergeWithAi(projectId) {
      await later(600);
      const current = brain(projectId);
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
      return set(projectId, settled(projectId));
    },
    trust: async (projectId, paths) => {
      await later();
      const pendingTrust = brain(projectId).pendingTrust.filter((item) => !paths.includes(item.path));
      return set(projectId, { pendingTrust, ...(pendingTrust.length ? {} : settled(projectId)) });
    },
    repair: async (projectId) => { await later(); return set(projectId, settled(projectId)); },
    setExcluded: async (projectId, folders) => { await later(); return set(projectId, { excluded: folders }); },
    attachRemote: async (projectId, url) => { await later(1200); return set(projectId, { remote: url, ...settled(projectId), state: "synced" }); },
    async restore(projectId, commit, path) {
      await later();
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
  };
}
