import { isTeamHarnessItem } from "@bonzaiwork/harness/items";
import { SHARED_FOLDER, SHARE_QUESTION_HEADER } from "@bonzaiwork/policy";

import type { AttentionItem, Brain, BrainList, BrainStatus, Capabilities, PermissionRequest, ProjectFile, QuestionRequest, SendInput, TodayView, Todo } from "./types";

export type KnowledgeCapabilities = Pick<Capabilities, "teamKnowledge" | "remotePersonalStorage">;

export const NO_KNOWLEDGE: KnowledgeCapabilities = { teamKnowledge: false, remotePersonalStorage: false };

/** Both names of the reserved share command, including typed commands and stale catalog entries. */
export const isShareCommand = (name: string) => isTeamHarnessItem({ kind: "command", name: name.trim().replace(/^\//, "") });

export function isShareText(text: string): boolean {
  const name = /^\/([^\s]+)/.exec(text.trimStart())?.[1];
  return name !== undefined && isShareCommand(name);
}

export function isShareInput(input: Pick<SendInput, "command" | "text" | "skills">): boolean {
  return (input.command ? isShareCommand(input.command) : isShareText(input.text)) || input.skills.some(isShareCommand);
}

/** The reserved mount can be reached from a project or from its parent, My agent. */
export const isTeamPath = (path: string) => path.toLowerCase().split(/[\\/]/).includes(SHARED_FOLDER);
export const ownFilesOnly = (files: ProjectFile[]) => files.filter((file) => file.layer === "own" && !isTeamPath(file.path));

export const isShareQuestion = (request: QuestionRequest) => request.fields.some((field) => field.title === SHARE_QUESTION_HEADER);
export const isTeamTool = (name: string) => /^(breinen_)?(breinen_lijst|brein_lezen|brein_zoeken|brein_delen)$/.test(name);
export const isTeamPermission = (request: PermissionRequest) =>
  isTeamTool(request.action) || request.resources.some(isTeamPath) || (request.scope ? isTeamPath(request.scope) : false);

const localHistoryProblem = (status: BrainStatus) =>
  status.remote === null && (status.state === "error" || status.state === "read_only");

/** Drop remote sync state without hiding a failure to record local history. */
export function visibleBrainStatus(status: BrainStatus, capabilities: KnowledgeCapabilities): BrainStatus | null {
  if (status.kind === "shared") return capabilities.teamKnowledge ? status : null;
  const notices = status.notices.filter(({ code }) =>
    (capabilities.teamKnowledge || code !== "kept_shared") && (capabilities.remotePersonalStorage || code !== "kept_copies"),
  );
  if (capabilities.remotePersonalStorage) return notices.length === status.notices.length ? status : { ...status, notices };
  const showProblem = localHistoryProblem(status);
  return {
    ...status,
    state: showProblem ? status.state : "local_only",
    remote: null,
    ahead: 0,
    behind: 0,
    lastSyncAt: null,
    conflictFiles: [],
    merging: false,
    error: showProblem ? status.error : null,
    errorCode: showProblem ? status.errorCode : null,
    errorData: showProblem ? status.errorData : null,
    repairable: false,
    fixInNotes: showProblem && status.fixInNotes,
    unshared: [],
    notices,
  };
}

export function visibleBrainList(list: BrainList, capabilities: KnowledgeCapabilities): BrainList {
  if (capabilities.teamKnowledge && capabilities.remotePersonalStorage) return list;
  return {
    brains: list.brains.flatMap((brain) => {
      const status = visibleBrainStatus(brain.status, capabilities);
      return status ? [{ ...brain, status, link: status.kind === "shared" ? brain.link : null }] : [];
    }),
    storage: capabilities.teamKnowledge ? list.storage : list.storage.filter(({ file }) => file !== "shares.json"),
  };
}

/** Team decisions and remote storage warnings are capabilities, not just cached attention items. */
export function visibleAttentionItems(items: AttentionItem[], capabilities: KnowledgeCapabilities, brains: readonly Brain[]): AttentionItem[] {
  if (capabilities.teamKnowledge && capabilities.remotePersonalStorage) return items;
  return items.filter((item) => {
    if (item.kind === "brain") {
      const brain = brains.find(({ projectId }) => projectId === item.projectId);
      return brain?.status.kind === "personal"
        ? capabilities.remotePersonalStorage || localHistoryProblem(brain.status)
        : brain?.status.kind === "shared" && capabilities.teamKnowledge;
    }
    if (capabilities.teamKnowledge) return true;
    switch (item.kind) {
      case "share": return false;
      case "question": return !isShareQuestion(item.request);
      case "permission": return !isTeamPermission(item.request);
      case "storage": return item.notice.file !== "shares.json";
      case "world": return item.item.kind !== "commitment" || item.item.source !== "notes";
      default: return true;
    }
  });
}

const ownTodo = (todo: Todo) => todo.layer === "own" && todo.brainKind === "personal";

/** Open and recently completed tasks a Today view can act on. */
export function todayTodoIds(view: TodayView): Set<string> {
  return new Set([
    ...view.upcoming.flatMap((row) => row.kind === "todo" ? [row.todo.id] : []),
    ...view.unlisted.map((todo) => todo.id),
    ...view.done.map((entry) => entry.todoId),
    ...(view.start ? [view.start.todo.id] : []),
    ...(view.close ? [...view.close.open, ...view.close.candidates].map((todo) => todo.id) : []),
  ]);
}

/** Remove also the team to-dos embedded in helpers such as the plan, focus and end-of-day view. */
export function personalToday(view: TodayView): TodayView {
  const result: TodayView = {
    ...view,
    start: view.start && ownTodo(view.start.todo) ? view.start : null,
    upcoming: view.upcoming.filter((row) => row.kind === "meeting" || ownTodo(row.todo)),
    unlisted: view.unlisted.filter(ownTodo),
    items: view.items.filter((item) => item.kind !== "commitment" || item.source !== "notes"),
    done: view.done.filter(({ layer }) => layer === "own"),
    cleanup: view.cleanup.filter(({ brainKind }) => brainKind === "personal"),
    close: view.close && { open: view.close.open.filter(ownTodo), candidates: view.close.candidates.filter(ownTodo) },
  };
  const ids = todayTodoIds(result);
  if (!result.focus?.todoId || !ids.has(result.focus.todoId)) result.focus = null;
  // Never present a partial plan whose approval would affect hidden blocks.
  if (result.plan && (result.plan.top.some((id) => !ids.has(id))
    || result.plan.blocks.some(({ todoId }) => todoId !== null && !ids.has(todoId)))) result.plan = null;
  const todos = [...result.unlisted, ...result.upcoming.flatMap((row) => row.kind === "todo" ? [row.todo] : [])];
  result.counts = {
    ...result.counts,
    mine: todos.filter((todo) => todo.mine).length,
    backlog: todos.filter((todo) => !todo.mine && !todo.owner).length,
  };
  return result;
}
