import {
  BackendError,
  type Backend,
  type BrainCandidate,
  type ChatStart,
  type Workflow,
  type WorkflowStage,
  type BrainHistoryEntry,
  type BrainKind,
  type BrainMode,
  type BrainState,
  type BrainStatus,
  type ConceptView,
  type DreamingSettings,
  type HarnessInfo,
  type HarnessItem,
  type HarnessItemKind,
  type OutdatedItem,
  type TeamRepo,
  type PreferenceProposal,
  type RemoteCheck,
  type RemoteProblem,
  type TrustItem,
} from "../types";

import { enc, type RequestOptions } from "./http";
import { bool, field, list, num, rec, str, strings } from "./read";

/**
 * Brains over BonzaiWork's own routes (packages/bonzaiwork-brains,
 * `/bonzaiwork/brains/*`). Readers check every field; the server's Dutch
 * sentences (status.error, check.message) are shown as they are.
 */
type Request = (path: string, options?: RequestOptions) => Promise<unknown>;

const STATES: readonly BrainState[] = ["synced", "syncing", "behind", "ahead", "offline", "conflict", "read_only", "local_only", "needs_trust", "error"];
const MODES: readonly BrainMode[] = ["auto", "manual", "read_only", "proposal"];
const TRUST_KINDS: readonly TrustItem["kind"][] = ["config", "plugin", "agent", "command", "script", "link"];
const PROBLEMS: readonly RemoteProblem[] = ["host_unknown", "host_changed", "no_access", "key_locked", "not_found", "read_only", "rejected", "unreachable", "offline", "ssh_missing", "unknown"];
const TIERS: readonly ConceptView["tier"][] = ["unverified", "machine", "human", "human_before_change"];
const STATUSES: readonly ConceptView["status"][] = ["draft", "stable", "deprecated"];

export function readBrainStatus(value: unknown): BrainStatus | null {
  const state = STATES.find((entry) => entry === str(value, "state"));
  if (!rec(value) || !state) return null;
  const kind: BrainKind = str(value, "kind") === "personal" ? "personal" : "project";
  return {
    kind,
    state,
    mode: MODES.find((entry) => entry === str(value, "mode")) ?? "auto",
    remote: str(value, "remote") ?? null,
    branch: str(value, "branch") ?? "main",
    ahead: num(value, "ahead") ?? 0,
    behind: num(value, "behind") ?? 0,
    lastSyncAt: num(value, "lastSyncAt") ?? null,
    conflictFiles: strings(field(value, "conflictFiles")),
    conflictBy: str(value, "conflictBy") ?? null,
    merging: field(value, "merging") === true,
    error: str(value, "error") ?? null,
    repairable: field(value, "repairable") === true,
    fixInNotes: field(value, "fixInNotes") === true,
    pendingTrust: list(value, "pendingTrust").flatMap((item): TrustItem[] => {
      const path = str(item, "path");
      const itemKind = TRUST_KINDS.find((entry) => entry === str(item, "kind"));
      return path && itemKind ? [{ path, kind: itemKind, mcpServers: strings(field(item, "mcpServers")) }] : [];
    }),
    unshared: list(value, "unshared").flatMap((item) => {
      const path = str(item, "path");
      const reason: BrainStatus["unshared"][number]["reason"] = str(item, "reason") === "too_large" ? "too_large" : "not_markdown";
      return path ? [{ path, reason }] : [];
    }),
    warnings: strings(field(value, "warnings")),
    excluded: strings(field(value, "excluded")),
    proposal: (() => {
      const proposal = field(value, "proposal");
      const branch = str(proposal, "branch");
      return branch ? { branch, url: str(proposal, "url") ?? null, manual: field(proposal, "manual") === true } : null;
    })(),
    outdated: list(value, "outdated").flatMap((item): OutdatedItem[] => {
      const itemKind = ITEM_KINDS.find((entry) => entry === str(item, "kind"));
      const name = str(item, "name");
      const to = str(item, "to");
      return itemKind && name && to ? [{ kind: itemKind, name, from: str(item, "from") ?? null, to, modified: field(item, "modified") === true, missing: field(item, "missing") === true }] : [];
    }),
  };
}

function requireStatus(value: unknown): BrainStatus {
  const status = readBrainStatus(value) ?? readBrainStatus(field(value, "status"));
  if (!status) throw new BackendError("invalid_response", "De server gaf een onleesbare breinstatus terug.");
  return status;
}

function readConcept(value: unknown): ConceptView | null {
  const tier = TIERS.find((entry) => entry === str(value, "tier"));
  const type = str(value, "type");
  if (!tier || !type) return null;
  const actors = (key: string) => list(value, key).flatMap((entry) => {
    const by = str(entry, "by");
    return by ? [{ by, at: str(entry, "at") ?? null }] : [];
  });
  const generated = field(value, "generated");
  const generatedBy = str(generated, "by");
  return {
    type,
    title: str(value, "title") ?? null,
    description: str(value, "description") ?? null,
    tags: strings(field(value, "tags")),
    status: STATUSES.find((entry) => entry === str(value, "status")) ?? "stable",
    stale: bool(value, "stale") ?? false,
    generated: generatedBy ? { by: generatedBy, at: str(generated, "at") ?? null } : null,
    verified: actors("verified"),
    tier,
    sources: list(value, "sources").map((source) => ({ id: str(source, "id") ?? null, title: str(source, "title") ?? null, resource: str(source, "resource") ?? null })),
  };
}

function readHistory(value: unknown): BrainHistoryEntry[] {
  return list(value, "entries").flatMap((entry) => {
    const commit = str(entry, "commit");
    return commit ? [{
      commit,
      author: str(entry, "author") ?? "",
      at: num(entry, "at") ?? 0,
      title: str(entry, "title") ?? "",
      chatId: str(entry, "chatId") ?? null,
      files: strings(field(entry, "files")),
    }] : [];
  });
}

const ITEM_KINDS: readonly HarnessItemKind[] = ["skill", "command", "agent", "template"];

function readTeamRepo(value: unknown): TeamRepo | null {
  const status = readBrainStatus(field(value, "status"));
  return rec(value) && status ? { remote: str(value, "remote") ?? null, version: str(value, "version") ?? null, status } : null;
}

function readHarness(value: unknown): HarnessInfo {
  const previous = field(value, "previous");
  const previousId = str(previous, "workspaceId");
  return {
    version: str(value, "version") ?? "",
    items: list(value, "items").flatMap((item): HarnessItem[] => {
      const itemKind = ITEM_KINDS.find((entry) => entry === str(item, "kind"));
      const name = str(item, "name");
      const source = str(item, "source");
      return itemKind && name ? [{ kind: itemKind, name, source: source === "personal" ? "personal" : source === "repo" ? "repo" : "bundled", version: str(item, "version") ?? null, description: str(item, "description") ?? "" }] : [];
    }),
    personalId: str(value, "personal") ?? null,
    previous: previousId ? { projectId: previousId, at: num(previous, "at") ?? null } : null,
    repo: readTeamRepo(field(value, "repo")),
  };
}

function readProposals(value: unknown): PreferenceProposal[] {
  return list(value, "proposals").flatMap((entry) => {
    const id = str(entry, "id");
    const preference = str(entry, "preference");
    const rawFile = str(entry, "file");
    const file = rawFile === "USER.md" || rawFile === "SOUL.md" ? rawFile : null;
    // A change to a file this app does not know is left out, never shown as a preference.
    if (rawFile && !file) return [];
    return id && preference ? [{ id, preference, reason: str(entry, "reason") ?? null, at: num(entry, "at") ?? 0, file, replaces: file ? str(entry, "replaces") ?? null : null }] : [];
  });
}

/** An older server without the switch answers 404: then dreaming is not available. */
export function readDreaming(value: unknown): DreamingSettings {
  const routine = field(value, "routine");
  const id = str(routine, "id");
  const at = str(value, "coveredUntil");
  const covered = at ? Date.parse(at) : Number.NaN;
  return {
    enabled: bool(value, "enabled") === true,
    killed: bool(value, "killed") === true,
    available: bool(value, "available") !== false,
    personal: bool(value, "personal") ?? null,
    coveredUntil: Number.isFinite(covered) ? covered : null,
    routine: id ? { id, paused: str(routine, "state") !== "active" && str(routine, "state") !== "needs_attention", model: str(routine, "model") ?? null, nextRunAt: num(routine, "nextRunAt") ?? null } : null,
  };
}

const STAGE_STATES: readonly WorkflowStage["state"][] = ["waiting", "ready", "check", "done", "failed"];
const CHECK_KINDS: readonly WorkflowStage["check"]["kind"][] = ["person", "model", "script"];

export function readWorkflows(value: unknown): Workflow[] {
  return list(value, "workflows").flatMap((entry): Workflow[] => {
    const name = str(entry, "name");
    if (!name) return [];
    const stages = list(entry, "stages").flatMap((item): WorkflowStage[] => {
      const id = str(item, "id");
      const state = STAGE_STATES.find((candidate) => candidate === str(item, "state"));
      if (!id || !state) return [];
      const check = field(item, "check");
      return [{
        id, state, task: str(item, "task") ?? "", outputs: strings(field(item, "outputs")),
        check: { kind: CHECK_KINDS.find((kind) => kind === str(check, "kind")) ?? "person", text: str(check, "text") ?? "" },
        failure: str(item, "failure") ?? null, missing: strings(field(item, "missing")),
      }];
    });
    return [{ name, title: str(entry, "title") ?? name, task: str(entry, "task") ?? "", stages, runs: strings(field(entry, "runs")) }];
  });
}

function readChatStart(value: unknown): ChatStart {
  const prompt = str(value, "prompt");
  if (!prompt) throw new BackendError("invalid_response", "De server gaf geen opdracht voor de chat.");
  return { title: str(value, "title") ?? "", prompt };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createBrainsClient(req: Request, folderFor: (target: { folderPath: string | null; name: string }) => Promise<string>): Backend["brains"] {
  const host = { host: true };
  const brain = (projectId: string) => `/bonzaiwork/brains/${enc(projectId)}`;
  return {
    async list() {
      return list(await req("/bonzaiwork/brains"), "brains").flatMap((entry) => {
        const projectId = str(entry, "workspaceId");
        const status = readBrainStatus(field(entry, "status"));
        return projectId && status ? [{ projectId, path: str(entry, "path") ?? "", status }] : [];
      });
    },
    async checkRemote(url): Promise<RemoteCheck> {
      try {
        const payload = await req("/bonzaiwork/brains/check-remote", { method: "POST", body: { url }, ...host, timeoutMs: 60_000 });
        if (field(payload, "ok") === true) {
          return { ok: true, sshUrl: str(payload, "sshUrl") ?? url, name: str(payload, "name") ?? "", empty: field(payload, "empty") === true };
        }
        const hostInfo = field(payload, "host");
        return {
          ok: false,
          sshUrl: str(payload, "sshUrl") ?? null,
          name: str(payload, "name") ?? null,
          problem: PROBLEMS.find((entry) => entry === str(payload, "problem")) ?? "unknown",
          message: str(payload, "message") ?? "",
          host: rec(hostInfo) ? { name: str(hostInfo, "name") ?? "", fingerprints: strings(field(hostInfo, "fingerprints")) } : null,
        };
      } catch (failure) {
        if (failure instanceof BackendError && failure.code.startsWith("link_")) {
          return { ok: false, sshUrl: null, name: null, problem: "link", message: "", host: null };
        }
        throw failure;
      }
    },
    trustHost: async (url, fingerprints) => void (await req("/bonzaiwork/brains/trust-host", { method: "POST", body: { url, fingerprints }, ...host })),
    async clone(url, target) {
      const folderPath = await folderFor(target);
      const payload = await req("/bonzaiwork/brains/clone", { method: "POST", body: { url, folderPath }, ...host });
      const jobId = str(payload, "jobId");
      if (!jobId) throw new BackendError("invalid_response", "De server startte het ophalen niet.");
      return { jobId, folderPath };
    },
    async job(jobId, signal) {
      // The clone runs on the server; poll briefly so the dialog can keep its place (P11).
      for (;;) {
        signal?.throwIfAborted();
        const payload = await req(`/bonzaiwork/brains/jobs/${enc(jobId)}`, host);
        const state = str(payload, "state");
        if (state === "done" || state === "failed") {
          return { state, error: str(payload, "error") ?? null, status: readBrainStatus(field(payload, "status")) };
        }
        await wait(500);
      }
    },
    register: async (projectId, input) => requireStatus(await req(brain(projectId), { method: "PUT", body: input, ...host })),
    unregister: async (projectId) => void (await req(brain(projectId), { method: "DELETE", ...host })),
    reads: async (projectId) => strings(field(await req(`${brain(projectId)}/reads`), "brains")),
    setReads: async (projectId, brains) => strings(field(await req(`${brain(projectId)}/reads`, { method: "PUT", body: { brains }, ...host }), "brains")),
    workflows: async (projectId) => readWorkflows(await req(`${brain(projectId)}/workflows`)),
    startStage: async (projectId, workflow, stage) => readChatStart(await req(`${brain(projectId)}/workflows/${enc(workflow)}/stages/${enc(stage)}/start`, { method: "POST", body: {}, ...host })),
    checkStage: async (projectId, workflow, stage, verdict, reason) => void (await req(`${brain(projectId)}/workflows/${enc(workflow)}/stages/${enc(stage)}/check`, { method: "POST", body: { verdict, ...(reason ? { reason } : {}) }, ...host })),
    modelCheck: async (projectId, workflow, stage) => readChatStart(await req(`${brain(projectId)}/workflows/${enc(workflow)}/stages/${enc(stage)}/check`, { method: "POST", body: { model: true }, ...host })),
    newRun: async (projectId, workflow, subject) => void (await req(`${brain(projectId)}/workflows/${enc(workflow)}/runs`, { method: "POST", body: { subject }, ...host })),
    async candidate(projectId): Promise<BrainCandidate> {
      const repository = field(await req(`${brain(projectId)}/candidate`, host), "repository");
      return { repository: rec(repository) ? { remote: str(repository, "remote") ?? null, branch: str(repository, "branch") ?? null, ssh: field(repository, "ssh") === true } : null };
    },
    adopt: async (projectId) => requireStatus(await req(`${brain(projectId)}/adopt`, { method: "POST", body: {}, ...host, timeoutMs: 120_000 })),
    publish: async (projectId, url, name) => requireStatus(await req(`${brain(projectId)}/publish`, { method: "POST", body: { url, name }, ...host, timeoutMs: 120_000 })),
    setUp: async (projectId, input) => requireStatus(await req(`${brain(projectId)}/setup`, { method: "POST", body: input, ...host, timeoutMs: 120_000 })),
    async prepare(projectId, chatId) {
      const payload = await req(`${brain(projectId)}/pull`, { method: "POST", body: { sessionId: chatId }, timeoutMs: 15_000, ...host });
      const waited = str(payload, "waited");
      return { waited: waited === "fetched" || waited === "timeout" ? waited : "updated", status: readBrainStatus(field(payload, "status")) };
    },
    share: async (projectId) => requireStatus(await req(`${brain(projectId)}/sync`, { method: "POST", timeoutMs: 120_000, ...host })),
    setMode: async (projectId, mode) => requireStatus(await req(brain(projectId), { method: "PUT", body: { mode }, ...host })),
    history: async (projectId) => readHistory(await req(`${brain(projectId)}/history`)),
    async mergeWithAi(projectId) {
      const payload = await req(`${brain(projectId)}/resolve`, { method: "POST", body: { strategy: "ai" }, timeoutMs: 120_000, ...host });
      return { prompt: str(payload, "prompt") ?? null, status: requireStatus(payload) };
    },
    keepMineApart: async (projectId) => requireStatus(await req(`${brain(projectId)}/resolve`, { method: "POST", body: { strategy: "keep-mine-apart" }, timeoutMs: 120_000, ...host })),
    trust: async (projectId, paths) => requireStatus(await req(`${brain(projectId)}/trust`, { method: "POST", body: { paths }, ...host })),
    repair: async (projectId) => requireStatus(await req(`${brain(projectId)}/repair`, { method: "POST", ...host })),
    setExcluded: async (projectId, folders) => requireStatus(await req(`${brain(projectId)}/excluded`, { method: "PUT", body: { folders }, ...host })),
    attachRemote: async (projectId, url) => requireStatus(await req(`${brain(projectId)}/remote`, { method: "POST", body: { url }, ...host, timeoutMs: 120_000 })),
    restore: async (projectId, commit, path) => requireStatus(await req(`${brain(projectId)}/restore`, { method: "POST", body: path ? { commit, path } : { commit }, ...host })),
    concept: async (projectId, path) => readConcept(field(await req(`${brain(projectId)}/concept?path=${enc(path)}`), "concept")),
    verify: async (projectId, path) => readConcept(field(await req(`${brain(projectId)}/verify`, { method: "POST", body: { path }, ...host }), "concept")),
    async author() {
      const payload = await req("/bonzaiwork/brains/settings");
      const read = (key: string) => {
        const value = field(payload, key);
        const name = str(value, "name");
        const email = str(value, "email");
        return name && email ? { name, email } : null;
      };
      return { author: read("author"), suggested: read("suggested"), existingFolder: bool(payload, "managedSkills") === false };
    },
    setAuthor: async (author) => void (await req("/bonzaiwork/brains/settings", { method: "PUT", body: author, ...host })),
    proposals: async () => readProposals(await req("/bonzaiwork/brains/proposals")),
    harness: async () => readHarness(await req("/bonzaiwork/harness")),
    harnessDiff: async (projectId, kind, name) => str(await req(`${brain(projectId)}/harness/diff?kind=${enc(kind)}&name=${enc(name)}`), "diff") ?? "",
    harnessUpdate: async (projectId, items) => requireStatus(await req(`${brain(projectId)}/harness/update`, { method: "POST", body: { items }, ...host, timeoutMs: 120_000 })),
    harnessRemove: async (projectId, items) => requireStatus(await req(`${brain(projectId)}/harness/remove`, { method: "POST", body: { items }, ...host, timeoutMs: 120_000 })),
    harnessDismiss: async (projectId, items) => requireStatus(await req(`${brain(projectId)}/harness/dismiss`, { method: "POST", body: { items }, ...host })),
    adoptSkill: async (personalId, fromProjectId, name, move) => void (await req(`${brain(personalId)}/skills/adopt`, { method: "POST", body: { fromWorkspaceId: fromProjectId, name, move }, ...host })),
    savePersonalSkill: async (personalId, input) => void (await req(`${brain(personalId)}/skills/${enc(input.name)}`, { method: "PUT", body: { description: input.description, content: input.content }, ...host })),
    removePersonalSkill: async (personalId, name) => void (await req(`${brain(personalId)}/skills/${enc(name)}`, { method: "DELETE", ...host })),
    linkTeamRepo: async (url) => readTeamRepo(field(await req("/bonzaiwork/harness/repo", { method: "PUT", body: { url }, ...host, timeoutMs: 180_000 }), "repo")),
    unlinkTeamRepo: async () => void (await req("/bonzaiwork/harness/repo", { method: "DELETE", ...host })),
    trustTeamRepo: async (paths) => readTeamRepo(field(await req("/bonzaiwork/harness/repo/trust", { method: "POST", body: { paths }, ...host }), "repo")),
    updateTeamRepo: async () => readTeamRepo(field(await req("/bonzaiwork/harness/repo/update", { method: "POST", ...host, timeoutMs: 120_000 }), "repo")),
    decide: async (proposalId, decision, text) => void (await req(`/bonzaiwork/brains/proposals/${enc(proposalId)}`, { method: "POST", body: { decision, ...(text ? { text } : {}) }, ...host })),
    async dreaming() {
      try {
        return readDreaming(await req("/bonzaiwork/brains/dreaming"));
      } catch (error) {
        if (error instanceof BackendError && error.status === 404) return { enabled: false, killed: false, available: false, personal: null, coveredUntil: null, routine: null };
        throw error;
      }
    },
    setDreaming: async (enabled) => readDreaming(await req("/bonzaiwork/brains/dreaming", { method: "PUT", body: { enabled }, ...host })),
  };
}
