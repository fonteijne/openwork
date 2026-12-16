import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { formatTodoLine, isProseTodo, normalizeHandle, parseTeam, parseTodoLine, proseLines, setDone, type TeamMember } from "./notation.ts";
import type { BrainKind, DueKind, Project, Todo, TodoLayer } from "./types.ts";

/**
 * The to-do index (plan §2.2): every checkbox line in every brain folder, read from disk each
 * time. Plain parsing, no model. Writing changes one line and nothing else in the file.
 */
/**
 * `kept`: the names of the folders where BonzaiWork keeps copies (of what was not shared, of what was changed in a
 * shared layer before it was put back), at any depth; they come from the brains, the one place that names them.
 */
export type BrainFolder = { id: string; name: string; kind: BrainKind; root: string; excluded: readonly string[]; kept: readonly string[]; readOnly: boolean };

/** Where a new to-do goes when no file is named. */
export const TODO_FILE = "taken.md";
/** Parked thoughts, in the personal brain (T5). */
export const INBOX_FILE = "inbox.md";
const TEAM_FILES = ["team.md", "_meta/team.md", "knowledge/team.md"];

const MAX_FILE_BYTES = 512 * 1024;
const MAX_FILES = 5000;
/** Never read: git and the engine's folders (a name with a dot first), node_modules and the templates; nor the brain's `kept` folders. */
const SKIPPED_FOLDERS = new Set(["node_modules", "_templates"]);

export async function markdownFiles(root: string, excluded: readonly string[], kept: readonly string[]): Promise<string[]> {
  const skip = new Set(excluded.map((folder) => folder.replace(/^\/+|\/+$/g, "").toLowerCase()));
  // Compared as `skip` is, without case: on a disk that does not tell case apart `_Bewaard` is `_bewaard` (X8).
  const keptNames = new Set(kept.map((name) => name.toLowerCase()));
  const files: string[] = [];
  async function walk(relative: string): Promise<void> {
    if (files.length >= MAX_FILES) return;
    const entries = await readdir(join(root, relative), { withFileTypes: true }).catch(() => []);
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (entry.name.startsWith(".") || SKIPPED_FOLDERS.has(entry.name) || keptNames.has(entry.name.toLowerCase()) || skip.has(path.toLowerCase())) continue;
        await walk(path);
      } else if (entry.isFile() && /\.md$/i.test(entry.name) && files.length < MAX_FILES) {
        files.push(path);
      }
    }
  }
  await walk("");
  return files;
}

async function readSmall(file: string): Promise<string | null> {
  const info = await stat(file).catch(() => null);
  if (!info || info.size > MAX_FILE_BYTES) return null;
  return readFile(file, "utf8").catch(() => null);
}

export function todoId(brainId: string, path: string, text: string, occurrence: number): string {
  const hash = createHash("sha256").update(`${brainId}\0${path}\0${text.toLowerCase()}`).digest("hex").slice(0, 12);
  return occurrence > 1 ? `${hash}-${occurrence}` : hash;
}

/** Whether a stored id has the shape `todoId` gives: a to-do in a brain, not one from somewhere else. */
export function isTodoId(value: string): boolean {
  return /^[0-9a-f]{12}(-\d+)?$/.test(value);
}

type FileTodo = Omit<Todo, "mine" | "brainName" | "brainKind" | "layer" | "projectId">;

/**
 * A to-do line as the scan read it: its text, owner, date and box, and which of the lines that are exactly so in its
 * file it is (from 1). An action finds this line again, never another one with only the same text (fase 6, M4).
 */
export type TodoLine = Pick<Todo, "text" | "owner" | "due" | "dueKind" | "done"> & { occurrence: number };

const sameLine = (a: Pick<Todo, "text" | "owner" | "due" | "dueKind" | "done">, b: Pick<Todo, "text" | "owner" | "due" | "dueKind" | "done">): boolean =>
  a.text === b.text && a.owner === b.owner && a.due === b.due && a.dueKind === b.dueKind && a.done === b.done;

/** The line of `todo` among the to-dos of its file as one scan read them (`todos` may hold other files too). */
export function lineOf(todos: readonly Pick<Todo, "brainId" | "path" | "line" | "text" | "owner" | "due" | "dueKind" | "done">[], todo: Pick<Todo, "brainId" | "path" | "line" | "text" | "owner" | "due" | "dueKind" | "done">): TodoLine {
  const occurrence = todos.filter((entry) => entry.brainId === todo.brainId && entry.path === todo.path && entry.line <= todo.line && sameLine(entry, todo)).length;
  return { text: todo.text, owner: todo.owner, due: todo.due, dueKind: todo.dueKind, done: todo.done, occurrence: Math.max(1, occurrence) };
}

/** The 1-based number of `wanted` in `text`; null when it is not there (any more). */
function findLine(text: string, wanted: TodoLine): number | null {
  return todosInText("", "", text).filter((entry) => sameLine(entry, wanted))[wanted.occurrence - 1]?.line ?? null;
}

/** `text` with line `number` replaced, or taken out with its line ending (null); every other byte stays. */
function changeLine(text: string, number: number, next: string | null): string {
  const parts = text.split(/(\r?\n)/);
  const index = (number - 1) * 2;
  if (next !== null) parts[index] = next;
  // The line and the line ending after it; the last line without one takes the ending before it.
  else if (index + 1 < parts.length) parts.splice(index, 2);
  else parts.splice(Math.max(0, index - 1), index > 0 ? 2 : 1);
  return parts.join("");
}

/** A project as Vandaag needs it to place the to-dos of the personal brain: its id and its werkmap there. */
type ProjectFolder = Pick<Project, "id" | "folder">;

/**
 * The layer and the project of a to-do (fase 6, T4). In the team's clone the to-do is shared and belongs to that
 * project; in the personal brain it is own, and it belongs to the project whose werkmap holds the file, else to
 * Mijn agent itself (null).
 */
export function placeOf(brain: Pick<BrainFolder, "id" | "kind">, path: string, projects: readonly ProjectFolder[]): { layer: TodoLayer; projectId: string | null } {
  if (brain.kind === "project") return { layer: "shared", projectId: brain.id };
  const lower = path.toLowerCase();
  const project = projects.find((entry) => lower.startsWith(`${entry.folder.replace(/\/+$/, "").toLowerCase()}/`));
  return { layer: "own", projectId: project?.id ?? null };
}

/** Every checkbox line of one file, with the id `todoId` gives it. Exported for the actions on the shared layer. */
export function todosInText(brainId: string, path: string, text: string): FileTodo[] {
  const seen = new Map<string, number>();
  const todos: FileTodo[] = [];
  for (const { line, number } of proseLines(text)) {
    const parsed = parseTodoLine(line);
    if (!parsed) continue;
    const key = parsed.text.toLowerCase();
    const occurrence = (seen.get(key) ?? 0) + 1;
    seen.set(key, occurrence);
    todos.push({ ...parsed, id: todoId(brainId, path, parsed.text, occurrence), brainId, path, line: number });
  }
  return todos;
}

/**
 * The same text with the box of the to-do on `line` ticked or cleared and nothing else changed, line endings included;
 * null when that line is not there (any more) or already stands so (fase 6, T2, M4). Never adds a line.
 */
export function withTodoDone(text: string, line: TodoLine, done: boolean): string | null {
  if (line.done === done) return null;
  const number = findLine(text, line);
  if (number === null) return null;
  const next = setDone(text.split(/\r?\n/)[number - 1] ?? "", done);
  return next === null ? null : changeLine(text, number, next);
}

/**
 * `text` (or a new list) with `line` after it, as a new to-do is appended to `taken.md`. Only empty lines at the end
 * go; the last line keeps its bytes, and the new line takes the line ending of the file (fase 6, N2).
 */
export function appendTodoLine(current: string | null, line: string): string {
  const base = current ?? "# Taken\n";
  const end = base.includes("\r\n") ? "\r\n" : "\n";
  return `${base.replace(/(?:\r?\n[ \t]*)+$/, "")}${end}${/\[[ xX]\]/.test(base) ? "" : end}${line}${end}`;
}

export async function readTeam(root: string): Promise<TeamMember[]> {
  for (const file of TEAM_FILES) {
    const text = await readSmall(join(root, file));
    if (text !== null) return parseTeam(text);
  }
  return [];
}

export type BrainScan = { todos: Todo[]; proseLines: number };

/**
 * One brain's to-dos. `mine`: the line names one of `handles`, or it has no owner and stands in
 * the personal brain. A line without owner in a project brain is team backlog (T3).
 */
export async function scanBrain(brain: BrainFolder, handles: readonly string[], projects: readonly ProjectFolder[] = []): Promise<BrainScan> {
  const own = new Set(handles.map(normalizeHandle));
  const todos: Todo[] = [];
  let prose = 0;
  for (const path of await markdownFiles(brain.root, brain.excluded, brain.kept)) {
    const text = await readSmall(join(brain.root, path));
    if (text === null) continue;
    const where = placeOf(brain, path, projects);
    for (const todo of todosInText(brain.id, path, text)) {
      const mine = todo.owner ? own.has(todo.owner) : brain.kind === "personal";
      todos.push({ ...todo, brainName: brain.name, brainKind: brain.kind, mine, ...where });
    }
    if (path !== INBOX_FILE) for (const { line } of proseLines(text)) if (isProseTodo(line)) prose += 1;
  }
  return { todos, proseLines: prose };
}

export type WriteResult = { ok: true; todo: FileTodo } | { ok: false; reason: "not_found" | "read_only" | "changed" };

/** Ticks or clears one to-do: reads the file, changes that one box (`withTodoDone`) and writes it. */
export async function setTodoDone(brain: BrainFolder, path: string, line: TodoLine, done: boolean): Promise<{ ok: true } | { ok: false; reason: "not_found" | "read_only" | "changed" }> {
  if (brain.readOnly) return { ok: false, reason: "read_only" };
  const file = join(brain.root, path);
  const text = await readSmall(file);
  if (text === null) return { ok: false, reason: "not_found" };
  const next = withTodoDone(text, line, done);
  if (next === null) return { ok: false, reason: "changed" };
  await writeFile(file, next);
  return { ok: true };
}

/** Appends a to-do to `file` (`taken.md` unless named; made when it is not there yet) and gives it back as indexed. */
export async function addTodo(brain: BrainFolder, input: { text: string; owner: string | null; due: string | null; dueKind: DueKind | null }, file = TODO_FILE): Promise<WriteResult> {
  if (brain.readOnly) return { ok: false, reason: "read_only" };
  const target = join(brain.root, file);
  const line = formatTodoLine(input);
  const text = appendTodoLine(await readSmall(target), line);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, text);
  const added = todosInText(brain.id, file, text).filter((entry) => entry.text === parseTodoLine(line)?.text).at(-1);
  return added ? { ok: true, todo: added } : { ok: false, reason: "changed" };
}

/** Takes one to-do line out of its file (fase 6, T5: it now stands at the team); false when it is not there (any more). */
export async function removeTodo(brain: BrainFolder, path: string, line: TodoLine): Promise<boolean> {
  if (brain.readOnly) return false;
  const file = join(brain.root, path);
  const text = await readSmall(file);
  if (text === null) return false;
  const number = findLine(text, line);
  if (number === null) return false;
  await writeFile(file, changeLine(text, number, null));
  return true;
}

export type InboxEntry = { id: string; text: string; line: number };

const inboxId = (line: string) => createHash("sha256").update(line).digest("hex").slice(0, 10);

/** The parked thoughts: every list item of `inbox.md`. */
export async function readInbox(root: string): Promise<InboxEntry[]> {
  const text = await readSmall(join(root, INBOX_FILE));
  if (text === null) return [];
  const entries: InboxEntry[] = [];
  for (const { line, number } of proseLines(text)) {
    const item = /^\s*[-*+]\s+(.*\S)\s*$/.exec(line)?.[1];
    if (item) entries.push({ id: inboxId(line), text: item, line: number });
  }
  return entries;
}

/** "Parkeren" (T5): one line at the end of the inbox, with the moment it was parked. */
export async function parkThought(root: string, thought: string, now: Date): Promise<InboxEntry> {
  const file = join(root, INBOX_FILE);
  const current = (await readSmall(file)) ?? "# Inbox\n\nGeparkeerde gedachten. De avondronde deelt ze in.\n";
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const line = `- ${thought.replace(/\s+/g, " ").trim()} _(geparkeerd ${stamp})_`;
  await writeFile(file, `${current.replace(/\s+$/, "")}\n${/^\s*[-*+]\s+/m.test(current) ? "" : "\n"}${line}\n`);
  const entries = await readInbox(root);
  return entries.at(-1) ?? { id: inboxId(line), text: line.slice(2), line: 0 };
}

/** Removes one parked thought once the evening round filed it. */
export async function removeInboxEntry(root: string, id: string): Promise<boolean> {
  const file = join(root, INBOX_FILE);
  const text = await readSmall(file);
  if (text === null) return false;
  const entry = (await readInbox(root)).find((candidate) => candidate.id === id);
  if (!entry) return false;
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  lines.splice(entry.line - 1, 1);
  await writeFile(file, lines.join(newline));
  return true;
}
