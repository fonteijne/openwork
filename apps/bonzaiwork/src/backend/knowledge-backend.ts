import { serverError } from "./errors";
import { isShareCommand, isTeamPath, personalToday, todayTodoIds, visibleBrainList, visibleBrainStatus, type KnowledgeCapabilities } from "./knowledge";
import type { Backend, BrainKind, TodayBackend } from "./types";

export const knowledgeUnavailable = () => serverError("unsupported", 501);

/** The demo and live adapters enforce the same limits, including calls made outside the UI. */
export function limitBrains(brains: Backend["brains"], capabilities: KnowledgeCapabilities, verified = true): Backend["brains"] {
  const { teamKnowledge, remotePersonalStorage } = capabilities;
  const requireKind = (kind: BrainKind) => {
    if (!(kind === "shared" ? teamKnowledge : remotePersonalStorage)) throw knowledgeUnavailable();
  };
  // These routes take either kind. In a mixed installation, look up the target instead of
  // inferring its kind from the caller or enabling a private remote with the team capability.
  const requireRemoteProject = async (projectId: string) => {
    if (teamKnowledge && remotePersonalStorage) return;
    if (!teamKnowledge && !remotePersonalStorage) throw knowledgeUnavailable();
    const brain = (await brains.list()).brains.find((entry) => entry.projectId === projectId);
    if (!brain) throw knowledgeUnavailable();
    requireKind(brain.status.kind);
  };
  return {
    ...brains,
    list: async () => visibleBrainList(await brains.list(), capabilities),
    async checkRemote(url, kind) {
      requireKind(kind);
      return brains.checkRemote(url, kind);
    },
    async trustHost(url, fingerprints, kind) {
      requireKind(kind);
      await brains.trustHost(url, fingerprints, kind);
    },
    async confirmHostKey(projectId, fingerprints) {
      await requireRemoteProject(projectId);
      return brains.confirmHostKey(projectId, fingerprints);
    },
    async addShared(projectId, url) {
      requireKind("shared");
      return brains.addShared(projectId, url);
    },
    async job(jobId, signal) {
      requireKind("shared");
      return brains.job(jobId, signal);
    },
    async unregister(projectId) {
      requireKind("shared");
      await brains.unregister(projectId);
    },
    reads: async (projectId) => teamKnowledge ? brains.reads(projectId) : [],
    async setReads(projectId, reads) {
      requireKind("shared");
      return brains.setReads(projectId, reads);
    },
    async prepare(projectId, chatId) {
      if (!chatId) await requireRemoteProject(projectId);
      // The new server still prepares local context before a turn. An unverified/legacy server's
      // pull could fetch or push a remote, so don't request it without the capabilities contract.
      if (!verified) return { waited: "updated", status: null };
      const result = await brains.prepare(projectId, chatId);
      return { ...result, status: result.status && visibleBrainStatus(result.status, capabilities) };
    },
    async share(projectId) {
      requireKind("personal");
      return brains.share(projectId);
    },
    history: async (projectId, layer) => !teamKnowledge && layer === "shared" ? [] : brains.history(projectId, layer ?? (teamKnowledge ? undefined : "own")),
    async mergeWithAi(projectId) {
      requireKind("personal");
      return brains.mergeWithAi(projectId);
    },
    async keepMineApart(projectId) {
      requireKind("personal");
      return brains.keepMineApart(projectId);
    },
    async repair(projectId) {
      await requireRemoteProject(projectId);
      return brains.repair(projectId);
    },
    async attachRemote(projectId, url) {
      requireKind("personal");
      return brains.attachRemote(projectId, url);
    },
    async restore(projectId, commit, path) {
      if (!teamKnowledge && path !== null && isTeamPath(path)) throw knowledgeUnavailable();
      const status = visibleBrainStatus(await brains.restore(projectId, commit, path), capabilities);
      if (!status) throw serverError("invalid_response");
      return status;
    },
    async restoreShared(projectId, input) {
      requireKind("shared");
      return brains.restoreShared(projectId, input);
    },
    shares: async () => teamKnowledge ? brains.shares() : [],
    async decideShare(shareId, decision, version) {
      requireKind("shared");
      return brains.decideShare(shareId, decision, version);
    },
    async harness() {
      const info = await brains.harness();
      return teamKnowledge ? info : { ...info, items: info.items.filter((item) => !isShareCommand(item.name)) };
    },
    async adoptSkill(personalId, projectId, name, move) {
      if (!teamKnowledge && isShareCommand(name)) throw knowledgeUnavailable();
      await brains.adoptSkill(personalId, projectId, name, move);
    },
    async savePersonalSkill(projectId, input) {
      if (!teamKnowledge && isShareCommand(input.name)) throw knowledgeUnavailable();
      await brains.savePersonalSkill(projectId, input);
    },
    async decide(proposalId, decision, text) {
      // The server uses one route for both preference and share decisions.
      if (proposalId.startsWith("share_")) requireKind("shared");
      await brains.decide(proposalId, decision, text);
    },
  };
}

export function limitToday(today: TodayBackend, teamKnowledge: boolean): TodayBackend {
  if (teamKnowledge) return today;
  const view = async () => personalToday(await today.view());
  const requireOwnTodo = async (id: string) => {
    if (!todayTodoIds(await view()).has(id)) throw serverError("todo_not_found", 404);
  };
  return {
    ...today,
    view,
    shareTodoPreview: async () => { throw knowledgeUnavailable(); },
    shareTodo: async () => { throw knowledgeUnavailable(); },
    async setDone(id, done) {
      await requireOwnTodo(id);
      await today.setDone(id, done);
    },
    async focus(id, chatId) {
      await requireOwnTodo(id);
      return today.focus(id, chatId);
    },
    async skip(id) {
      await requireOwnTodo(id);
      await today.skip(id);
    },
    async closeDay(id) {
      if (id) await requireOwnTodo(id);
      await today.closeDay(id);
    },
    async decidePlan(decision) {
      if (!(await view()).plan) throw knowledgeUnavailable();
      await today.decidePlan(decision);
    },
    async cleanup(brainId) {
      if (!(await view()).cleanup.some((candidate) => candidate.brainId === brainId)) throw knowledgeUnavailable();
      return today.cleanup(brainId);
    },
  };
}
