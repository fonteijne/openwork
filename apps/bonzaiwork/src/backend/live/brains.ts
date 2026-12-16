import { SHARED_FOLDER } from "@bonzaiwork/policy";

import {
  BackendError,
  type Backend,
  type BrainHistoryEntry,
  type BrainErrorData,
  type BrainKind,
  type BrainLink,
  type BrainNotice,
  type BrainState,
  type BrainStatus,
  type DreamingSettings,
  type HarnessInfo,
  type HarnessItem,
  type HarnessItemKind,
  type HistoryKind,
  type PreferenceProposal,
  type ProjectFile,
  type RemoteCheck,
  type RemoteProblem,
  type ShareNote,
  type ShareOutcome,
  type ShareProblem,
  type ShareProposal,
  type ShareState,
  type StorageCode,
  type StorageFile,
  type StorageNotice,
  type UnsharedReason,
} from "../types";

import { enc, type RequestOptions } from "./http";
import { bool, field, list, num, rec, str, strings } from "./read";

/**
 * Brains over BonzaiWork's own routes (packages/bonzaiwork-brains,
 * `/bonzaiwork/brains/*`). Readers check every field; the app shows its own sentence per code, the
 * server's Dutch sentences (status.error, check.message) only behind "Technische details".
 */
type Request = (path: string, options?: RequestOptions) => Promise<unknown>;

const STATES: readonly BrainState[] = ["synced", "syncing", "behind", "ahead", "offline", "conflict", "read_only", "local_only", "error"];
const UNSHARED_REASONS: readonly UnsharedReason[] = ["not_markdown", "too_large", "unreadable_header", "runs_code"];
const PROBLEMS: readonly RemoteProblem[] = ["host_unknown", "host_changed", "no_access", "key_locked", "not_found", "read_only", "rejected", "unreachable", "offline", "ssh_missing", "unknown"];

export function readBrainStatus(value: unknown): BrainStatus | null {
  const state = STATES.find((entry) => entry === str(value, "state"));
  if (!rec(value) || !state) return null;
  const kind: BrainKind = str(value, "kind") === "personal" ? "personal" : "shared";
  return {
    kind,
    state,
    remote: str(value, "remote") ?? null,
    branch: str(value, "branch") ?? "main",
    ahead: num(value, "ahead") ?? 0,
    behind: num(value, "behind") ?? 0,
    lastSyncAt: num(value, "lastSyncAt") ?? null,
    conflictFiles: strings(field(value, "conflictFiles")),
    merging: field(value, "merging") === true,
    error: str(value, "error") ?? null,
    errorCode: str(value, "errorCode") ?? null,
    errorData: readErrorData(field(value, "errorData")),
    repairable: field(value, "repairable") === true,
    fixInNotes: field(value, "fixInNotes") === true,
    unshared: list(value, "unshared").flatMap((item) => {
      const path = str(item, "path");
      const reason = UNSHARED_REASONS.find((entry) => entry === str(item, "reason")) ?? "not_markdown";
      return path ? [{ path, reason }] : [];
    }),
    notices: list(value, "notices").flatMap(readNotice),
    excluded: strings(field(value, "excluded")),
  };
}

function readErrorData(value: unknown): BrainErrorData | null {
  if (!rec(value)) return null;
  const amount = (key: string) => {
    const files = num(field(value, key), "files");
    const bytes = num(field(value, key), "bytes");
    return files !== undefined && bytes !== undefined ? { files, bytes } : undefined;
  };
  const data: BrainErrorData = {};
  const secrets = list(value, "secrets").flatMap((item) => {
    const path = str(item, "path");
    return path ? [{ path }] : [];
  });
  if (secrets.length) data.secrets = secrets;
  const paths = strings(field(value, "paths"));
  if (paths.length) data.paths = paths;
  const path = str(value, "path");
  if (path) data.path = path;
  const refusal = str(value, "refusal");
  if (refusal) data.refusal = refusal;
  const count = num(value, "count");
  if (count !== undefined) data.count = count;
  const found = amount("found");
  if (found) data.found = found;
  const limit = amount("limit");
  if (limit) data.limit = limit;
  const keys = field(value, "hostKeys");
  const host = str(keys, "host");
  if (host) data.hostKeys = { host, offered: strings(field(keys, "offered")), known: strings(field(keys, "known")) };
  return data;
}

function readNotice(value: unknown): BrainNotice[] {
  const code = str(value, "code");
  const folder = str(value, "folder");
  if ((code === "kept_copies" || code === "kept_shared") && folder) return [{ code, folder }];
  if (code === "not_restored" || code === "not_reverted" || code === "revert_conflict") return [{ code }];
  return [];
}

/** How the team knowledge is linked into the werkmap (A27, A29); null for Mijn agent and before the first link. */
export function readBrainLink(value: unknown): BrainLink | null {
  if (!rec(value)) return null;
  const state = str(value, "state");
  const blockedBy = str(value, "blockedBy");
  return {
    state: state === "linked" || state === "blocked" ? state : "unlinked",
    blockedBy: blockedBy === "link_taken" || blockedBy === "config_invalid" ? blockedBy : null,
    skipped: list(value, "skipped").flatMap((item) => {
      const kind = str(item, "kind");
      const name = str(item, "name");
      return (kind === "skill" || kind === "command") && name ? [{ kind, name }] : [];
    }),
  };
}

const STORAGE_FILES: readonly StorageFile[] = ["brains.json", "shares.json", "proposals.json"];
const STORAGE_CODES: readonly StorageCode[] = ["restored", "lost", "kept_aside", "not_saved"];

/** One file of the server's own it could not read at its start (G82, G89); an unknown file or code is left out. */
export function readStorageNotice(value: unknown): StorageNotice[] {
  const file = STORAGE_FILES.find((entry) => entry === str(value, "file"));
  const code = STORAGE_CODES.find((entry) => entry === str(value, "code"));
  if (!file || !code) return [];
  if (code === "not_saved") return [{ file, code }];
  if (file === "brains.json") return code === "restored" || code === "lost" ? [{ file, code }] : [];
  return code === "kept_aside" ? [{ file, code }] : [];
}

const HISTORY_KINDS: readonly HistoryKind[] = ["own", "project_made", "note_restored", "turn_reverted", "setup", "todo_done", "todo_open", "todo_shared"];

/**
 * The files of a project's shared layer, as the server lists them: `_gedeeld/` + the path in the
 * copy. The server leaves out hidden paths; a path with an empty part (`/x`, `a//b`) is left out here.
 */
export function readSharedFiles(value: unknown): ProjectFile[] {
  return list(value, "files").flatMap((entry): ProjectFile[] => {
    const path = str(entry, "path");
    if (!path || path.split("/").includes("")) return [];
    return [{ path: `${SHARED_FOLDER}/${path}`, bytes: num(entry, "bytes") ?? 0, updatedAt: num(entry, "updatedAt") ?? 0, layer: "shared" }];
  });
}

function requireStatus(value: unknown): BrainStatus {
  const status = readBrainStatus(value) ?? readBrainStatus(field(value, "status"));
  if (!status) throw new BackendError("invalid_response", "De server gaf een onleesbare breinstatus terug.");
  return status;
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
      created: strings(field(entry, "created")),
      // A server from before fase 6 does not say it: not the user's own.
      mine: bool(entry, "mine") ?? false,
      kind: HISTORY_KINDS.find((kind) => kind === str(entry, "kind")) ?? null,
    }] : [];
  });
}

const ITEM_KINDS: readonly HarnessItemKind[] = ["skill", "command", "agent"];

function readHarness(value: unknown): HarnessInfo {
  return {
    version: str(value, "version") ?? "",
    items: list(value, "items").flatMap((item): HarnessItem[] => {
      const itemKind = ITEM_KINDS.find((entry) => entry === str(item, "kind"));
      const name = str(item, "name");
      return itemKind && name ? [{ kind: itemKind, name, source: str(item, "source") === "personal" ? "personal" : "bundled", version: str(item, "version") ?? null, description: str(item, "description") ?? "" }] : [];
    }),
    personalId: str(value, "personal") ?? null,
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

const SHARE_STATES: readonly ShareState[] = ["open", "sharing", "waiting", "shared", "conflict", "failed", "rejected"];
const SHARE_PROBLEMS: readonly ShareProblem[] = ["conflict", "secret", "too_large", "unsafe_path", "not_clean", "read_only", "no_access", "layer_gone", "hidden_characters", "restarted", "unknown"];

function readShareOutcome(value: unknown): ShareOutcome | null {
  if (!rec(value)) return null;
  const raw = str(value, "problem");
  // A code the app does not know reads as `unknown` (frontend-contract).
  const problem = raw ? (SHARE_PROBLEMS.find((entry) => entry === raw) ?? "unknown") : null;
  return {
    at: num(value, "at") ?? 0,
    commit: str(value, "commit") ?? null,
    problem,
    path: str(value, "path") ?? null,
    line: num(value, "line") ?? null,
    by: str(value, "by") ?? null,
    keptIn: str(value, "keptIn") ?? null,
    later: bool(value, "later") === true,
  };
}

/** One share proposal, or null when it is not readable (an unknown state is never guessed). */
export function readShare(value: unknown): ShareProposal | null {
  const id = str(value, "id");
  const projectId = str(value, "projectId");
  const chatId = str(value, "chatId");
  const version = str(value, "version");
  const state = SHARE_STATES.find((entry) => entry === str(value, "state"));
  if (!id || !projectId || !chatId || !version || !state) return null;
  const notes = list(value, "notes").flatMap((entry): ShareNote[] => {
    const path = str(entry, "path");
    const content = str(entry, "content");
    return path && content !== undefined ? [{ path, content, previous: str(entry, "previous") ?? null, appends: bool(entry, "appends") === true }] : [];
  });
  const name = str(field(value, "author"), "name");
  const email = str(field(value, "author"), "email");
  return {
    id, projectId, chatId, title: str(value, "title") ?? "", notes, version,
    author: name && email ? { name, email } : null,
    at: num(value, "at") ?? 0,
    state,
    outcome: readShareOutcome(field(value, "outcome")),
    waitingFor: state === "waiting" ? (str(value, "waitingFor") === "layer" ? "layer" : "connection") : null,
  };
}

function readShares(value: unknown): ShareProposal[] {
  return list(value, "shares").flatMap((entry) => readShare(entry) ?? []);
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
    coveredUntil: Number.isFinite(covered) ? covered : null,
    routine: id ? { id, paused: str(routine, "state") !== "active" && str(routine, "state") !== "needs_attention", model: str(routine, "model") ?? null, nextRunAt: num(routine, "nextRunAt") ?? null } : null,
  };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createBrainsClient(req: Request): Backend["brains"] {
  const host = { host: true };
  const brain = (projectId: string) => `/bonzaiwork/brains/${enc(projectId)}`;
  return {
    async list() {
      const payload = await req("/bonzaiwork/brains");
      const brains = list(payload, "brains").flatMap((entry) => {
        const projectId = str(entry, "workspaceId");
        const status = readBrainStatus(field(entry, "status"));
        return projectId && status ? [{ projectId, path: str(entry, "path") ?? "", status, link: readBrainLink(field(entry, "link")) }] : [];
      });
      return { brains, storage: list(payload, "storage").flatMap(readStorageNotice) };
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
    async confirmHostKey(projectId, fingerprints) {
      try {
        // Storing the key updates the brain right away (and Mijn agent sends what waited): give it the time of an update.
        const payload = await req(`${brain(projectId)}/host-key`, { method: "POST", body: { fingerprints }, ...host, timeoutMs: 120_000 });
        const status = readBrainStatus(field(payload, "status"));
        if (!status) throw new BackendError("invalid_response", "De server gaf geen stand van het brein terug.");
        return { kind: "confirmed", status };
      } catch (failure) {
        if (failure instanceof BackendError && failure.code === "host_key_mismatch") return { kind: "mismatch", offered: strings(field(failure.data, "offered")) };
        if (failure instanceof BackendError && failure.code === "host_not_changed") return { kind: "not_changed" };
        throw failure;
      }
    },
    async addShared(projectId, url) {
      const payload = await req(`${brain(projectId)}/shared`, { method: "POST", body: { url }, ...host, timeoutMs: 120_000 });
      const jobId = str(payload, "jobId");
      if (!jobId) throw new BackendError("invalid_response", "De server startte het ophalen niet.");
      return { jobId };
    },
    async job(jobId, signal) {
      // The clone runs on the server; poll briefly so the dialog can keep its place (P11).
      for (;;) {
        signal?.throwIfAborted();
        const payload = await req(`/bonzaiwork/brains/jobs/${enc(jobId)}`, host);
        const state = str(payload, "state");
        if (state === "done" || state === "failed") {
          return { state, problem: str(payload, "problem") ?? null, error: str(payload, "error") ?? null, status: readBrainStatus(field(payload, "status")) };
        }
        await wait(500);
      }
    },
    register: async (projectId, input) => requireStatus(await req(brain(projectId), { method: "PUT", body: input, ...host })),
    unregister: async (projectId) => void (await req(brain(projectId), { method: "DELETE", ...host })),
    reads: async (projectId) => strings(field(await req(`${brain(projectId)}/reads`), "brains")),
    setReads: async (projectId, brains) => strings(field(await req(`${brain(projectId)}/reads`, { method: "PUT", body: { brains }, ...host }), "brains")),
    async prepare(projectId, chatId) {
      const payload = await req(`${brain(projectId)}/pull`, { method: "POST", body: { sessionId: chatId }, timeoutMs: 15_000, ...host });
      const waited = str(payload, "waited");
      return { waited: waited === "fetched" || waited === "timeout" ? waited : "updated", status: readBrainStatus(field(payload, "status")) };
    },
    share: async (projectId) => requireStatus(await req(`${brain(projectId)}/sync`, { method: "POST", timeoutMs: 120_000, ...host })),
    history: async (projectId, layer) => readHistory(await req(`${brain(projectId)}/history${layer ? `?layer=${layer}` : ""}`)),
    async mergeWithAi(projectId) {
      const payload = await req(`${brain(projectId)}/resolve`, { method: "POST", body: { strategy: "ai" }, timeoutMs: 120_000, ...host });
      return { prompt: str(payload, "prompt") ?? null, status: requireStatus(payload) };
    },
    keepMineApart: async (projectId) => requireStatus(await req(`${brain(projectId)}/resolve`, { method: "POST", body: { strategy: "keep-mine-apart" }, timeoutMs: 120_000, ...host })),
    repair: async (projectId) => requireStatus(await req(`${brain(projectId)}/repair`, { method: "POST", ...host })),
    setExcluded: async (projectId, folders) => requireStatus(await req(`${brain(projectId)}/excluded`, { method: "PUT", body: { folders }, ...host })),
    attachRemote: async (projectId, url) => requireStatus(await req(`${brain(projectId)}/remote`, { method: "POST", body: { url }, ...host, timeoutMs: 120_000 })),
    restore: async (projectId, commit, path) => requireStatus(await req(`${brain(projectId)}/restore`, { method: "POST", body: path ? { commit, path } : { commit }, ...host })),
    async restoreShared(projectId, input) {
      // Like accepting a share proposal: sharing can take about three minutes on the server.
      const payload = await req(`${brain(projectId)}/shared/restore`, { method: "POST", body: input, timeoutMs: 240_000, ...host });
      const commit = str(payload, "commit");
      if (!commit) throw new BackendError("invalid_response", "De server gaf een onverwacht antwoord. Probeer het opnieuw.");
      return { commit };
    },
    async author() {
      const payload = await req("/bonzaiwork/brains/settings");
      const read = (key: string) => {
        const value = field(payload, key);
        const name = str(value, "name");
        const email = str(value, "email");
        return name && email ? { name, email } : null;
      };
      // Never a suggestion: the app asks name and e-mail once (C6).
      return { author: read("author") };
    },
    setAuthor: async (author) => void (await req("/bonzaiwork/brains/settings", { method: "PUT", body: author, ...host })),
    proposals: async () => readProposals(await req("/bonzaiwork/brains/proposals")),
    shares: async () => readShares(await req("/bonzaiwork/brains/shares")),
    async decideShare(shareId, decision, version) {
      // Sharing can take about three minutes on the server; wait well beyond that.
      const payload = await req(`/bonzaiwork/brains/proposals/${enc(shareId)}`, { method: "POST", body: { decision, version }, timeoutMs: 240_000, ...host });
      const share = readShare(field(payload, "share"));
      if (!share) throw new BackendError("invalid_response", "De server gaf een onleesbaar deelvoorstel terug.");
      return share;
    },
    harness: async () => readHarness(await req("/bonzaiwork/harness")),
    adoptSkill: async (personalId, fromProjectId, name, move) => void (await req(`${brain(personalId)}/skills/adopt`, { method: "POST", body: { fromWorkspaceId: fromProjectId, name, move }, ...host })),
    savePersonalSkill: async (personalId, input) => void (await req(`${brain(personalId)}/skills/${enc(input.name)}`, { method: "PUT", body: { description: input.description, content: input.content }, ...host })),
    removePersonalSkill: async (personalId, name) => void (await req(`${brain(personalId)}/skills/${enc(name)}`, { method: "DELETE", ...host })),
    decide: async (proposalId, decision, text) => void (await req(`/bonzaiwork/brains/proposals/${enc(proposalId)}`, { method: "POST", body: { decision, ...(text ? { text } : {}) }, ...host })),
    async dreaming() {
      try {
        return readDreaming(await req("/bonzaiwork/brains/dreaming"));
      } catch (error) {
        if (error instanceof BackendError && error.status === 404) return { enabled: false, killed: false, available: false, coveredUntil: null, routine: null };
        throw error;
      }
    },
    setDreaming: async (enabled) => readDreaming(await req("/bonzaiwork/brains/dreaming", { method: "PUT", body: { enabled }, ...host })),
  };
}
