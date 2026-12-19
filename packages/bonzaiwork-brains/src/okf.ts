import { readdir, readFile } from "node:fs/promises";
import { join, posix } from "node:path";

import { isMap, parseDocument, type Document } from "yaml";

/**
 * Knowledge in OKF v0.2, deterministically: conformance, `generated`, `index.md` and `log.md`.
 * The brains no longer use it; the knowledge base of this repository does
 * (scripts/bonzaiwork/kennisbank.ts and kennisbank-hook.ts).
 * Spec: https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md
 */
export const KNOWLEDGE = "knowledge";
const OKF_VERSION = "0.2";
const RESERVED = new Set(["index.md", "log.md"]);

function isKnowledgePath(path: string): boolean {
  return path.startsWith(`${KNOWLEDGE}/`) && /\.md$/i.test(path);
}

function isReserved(path: string): boolean {
  return RESERVED.has(posix.basename(path).toLowerCase());
}

/** A concept: a non-reserved Markdown file in the bundle. */
export function isConceptPath(path: string): boolean {
  return isKnowledgePath(path) && !isReserved(path);
}

function isReferencePath(path: string): boolean {
  return path.startsWith(`${KNOWLEDGE}/references/`) && !isReserved(path);
}

type Split = { frontmatter: string; body: string } | null;

function split(text: string): Split {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text.replace(/^﻿/, ""));
  return match ? { frontmatter: match[1], body: text.replace(/^﻿/, "").slice(match[0].length) } : null;
}

type Concept = { type: string; title: string | null; description: string | null; status: string | null; data: Record<string, unknown> };

type ConceptProblem = "no_frontmatter" | "invalid_yaml" | "no_type";

/** Why a concept is refused; `line` is the file line of the first YAML error (the opening --- is line 1). */
type ConceptFailure = { ok: false; problem: ConceptProblem; line?: number };

export function parseConcept(text: string): { ok: true; concept: Concept } | ConceptFailure {
  const parts = split(text);
  if (!parts) return { ok: false, problem: "no_frontmatter" };
  const doc = parseDocument(parts.frontmatter);
  if (doc.errors.length) {
    const line = doc.errors[0]?.linePos?.[0]?.line;
    return line ? { ok: false, problem: "invalid_yaml", line: line + 1 } : { ok: false, problem: "invalid_yaml" };
  }
  const value: unknown = doc.toJS();
  if (typeof value !== "object" || value === null || Array.isArray(value)) return { ok: false, problem: "invalid_yaml" };
  const data: Record<string, unknown> = Object.fromEntries(Object.entries(value));
  const type = typeof data.type === "string" ? data.type.trim() : "";
  if (!type) return { ok: false, problem: "no_type" };
  const str = (key: string) => (typeof data[key] === "string" ? String(data[key]).trim() || null : null);
  return { ok: true, concept: { type, title: str("title"), description: str("description"), status: str("status"), data } };
}

function frontmatterDocument(text: string): { doc: Document; body: string } | null {
  const parts = split(text);
  if (!parts) return null;
  const doc = parseDocument(parts.frontmatter);
  return doc.errors.length || !isMap(doc.contents) ? null : { doc, body: parts.body };
}

/**
 * Sets `generated` and keeps every other key, comment and order as it was
 * (the spec asks to preserve unknown keys).
 */
export function withGenerated(text: string, by: string, at: string): string {
  const parsed = frontmatterDocument(text);
  if (!parsed) return text;
  parsed.doc.set("generated", parsed.doc.createNode({ by, at }, { flow: true }));
  return `---\n${parsed.doc.toString({ lineWidth: 0, flowCollectionPadding: false }).trimEnd()}\n---\n${parsed.body}`;
}

// --- index.md ------------------------------------------------------------------

type IndexEntry = { file: string; title: string; description: string | null; type: string };

function sortByTitle<T extends { title: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.title.localeCompare(b.title, "nl"));
}

function folderTitle(name: string): string {
  const spaced = name.replace(/[-_]+/g, " ").trim();
  return spaced ? spaced[0].toUpperCase() + spaced.slice(1) : name;
}

/**
 * One folder's index (spec §8): a section with subfolders and one per type,
 * each entry `* [Title](link) - description`. Only the bundle root carries
 * frontmatter, and only `okf_version`.
 */
export function renderIndex(input: { root: boolean; folders: Array<{ name: string; concepts: number }>; concepts: IndexEntry[] }): string {
  const lines: string[] = [];
  if (input.root) lines.push("---", `okf_version: "${OKF_VERSION}"`, "---");
  const sections: string[] = [];
  if (input.folders.length) {
    sections.push(["# Mappen", "", ...sortByTitle(input.folders.map((folder) => ({ ...folder, title: folderTitle(folder.name) })))
      .map((folder) => `* [${folder.title}](${encodeURI(folder.name)}/index.md) - ${folder.concepts} ${folder.concepts === 1 ? "concept" : "concepten"}`)].join("\n"));
  }
  const types = [...new Set(input.concepts.map((concept) => concept.type))].sort((a, b) => a.localeCompare(b, "nl"));
  for (const type of types) {
    const entries = sortByTitle(input.concepts.filter((concept) => concept.type === type));
    sections.push([`# ${type}`, "", ...entries.map((entry) => `* [${entry.title}](${encodeURI(entry.file)})${entry.description ? ` - ${entry.description}` : ""}`)].join("\n"));
  }
  if (!sections.length) sections.push("# Nog leeg\n\nHier komen de concepten van deze map.");
  return `${[...lines, ...(lines.length ? [""] : []), sections.join("\n\n")].join("\n")}\n`;
}

type Folder = { path: string; concepts: IndexEntry[]; folders: string[]; total: number };

/** Every folder of the bundle with its concepts, read from disk. */
async function scanBundle(root: string, read: (path: string) => Promise<string | null> = (path) => readFile(join(root, path), "utf8").catch(() => null)): Promise<Map<string, Folder>> {
  const folders = new Map<string, Folder>();
  async function walk(relative: string): Promise<number> {
    const entries = await readdir(join(root, relative), { withFileTypes: true }).catch(() => []);
    const folder: Folder = { path: relative, concepts: [], folders: [], total: 0 };
    folders.set(relative, folder);
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith(".")) continue;
      const path = `${relative}/${entry.name}`;
      if (entry.isDirectory()) {
        const count = await walk(path);
        folder.folders.push(entry.name);
        folder.total += count;
      } else if (entry.isFile() && isConceptPath(path)) {
        const text = await read(path);
        const parsed = text === null ? null : parseConcept(text);
        if (!parsed?.ok) continue;
        folder.concepts.push({ file: entry.name, title: parsed.concept.title ?? folderTitle(entry.name.replace(/\.md$/i, "")), description: parsed.concept.description, type: parsed.concept.type });
        folder.total += 1;
      }
    }
    return folder.total;
  }
  await walk(KNOWLEDGE);
  return folders;
}

/** index.md for every folder, as it should be now. */
export async function renderIndexes(root: string): Promise<Map<string, string>> {
  const folders = await scanBundle(root);
  const result = new Map<string, string>();
  for (const folder of folders.values()) {
    const children = folder.folders.map((name) => ({ name, concepts: folders.get(`${folder.path}/${name}`)?.total ?? 0 }));
    result.set(`${folder.path}/index.md`, renderIndex({ root: folder.path === KNOWLEDGE, folders: children, concepts: folder.concepts }));
  }
  return result;
}

// --- log.md ------------------------------------------------------------------

type LogLine = { label: "Creation" | "Update" | "Deprecation" | "Removal"; title: string; link: string; note: string };

const LOG_HEADING = "# Logboek";

type ParsedLog = { heading: string; days: Map<string, string[]> };

function parseLog(text: string): ParsedLog {
  const days = new Map<string, string[]>();
  let heading = LOG_HEADING;
  let current: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    const day = /^##\s+(\d{4}-\d{2}-\d{2})\s*$/.exec(line);
    if (day) { current = day[1]; if (!days.has(current)) days.set(current, []); continue; }
    if (/^#\s/.test(line) && current === null) { heading = line.trim(); continue; }
    if (current && line.trim()) days.get(current)?.push(line.trimEnd());
  }
  return { heading, days };
}

function renderLog(log: ParsedLog): string {
  const days = [...log.days.entries()].filter(([, lines]) => lines.length).sort(([a], [b]) => b.localeCompare(a));
  return `${[log.heading, ...days.map(([day, lines]) => `\n## ${day}\n${lines.join("\n")}`)].join("\n")}\n`;
}

/** Newest first under today's date (spec §9). */
export function appendLog(current: string | null, day: string, lines: readonly LogLine[]): string {
  const log = parseLog(current ?? "");
  const rendered = lines.map((line) => `* **${line.label}**: [${line.title}](${encodeURI(line.link)})${line.note ? ` - ${line.note}` : ""}`);
  log.days.set(day, [...rendered, ...(log.days.get(day) ?? [])]);
  return renderLog(log);
}

// --- the knowledge changes of one commit --------------------------------------

type StagedChange = { path: string; status: "A" | "M" | "D" };

type KnowledgePlan = {
  /** Files to write and stage. */
  write: Map<string, string>;
  /** Changes inside references/ to undo: sources are immutable. */
  restore: string[];
  /** Concepts that are not OKF-conformant: no commit. */
  invalid: Array<{ path: string; problem: ConceptProblem; line?: number }>;
};

/**
 * What to write for the knowledge changes of one commit. `by` is the actor
 * that `generated` names. Reads go through `read` (the work tree).
 */
export async function planKnowledge(input: {
  root: string;
  staged: readonly StagedChange[];
  by: string;
  at: string;
  note: string;
  read?: (path: string) => Promise<string | null>;
  /** Whether the file existed before this commit (HEAD), to tell creation from update. */
  existed: (path: string) => Promise<boolean>;
}): Promise<KnowledgePlan> {
  const read = input.read ?? ((path: string) => readFile(join(input.root, path), "utf8").catch(() => null));
  const write = new Map<string, string>();
  const restore: string[] = [];
  const invalid: KnowledgePlan["invalid"] = [];
  const logLines: LogLine[] = [];
  for (const change of input.staged) {
    if (!isConceptPath(change.path)) continue;
    if (isReferencePath(change.path) && change.status !== "A" && await input.existed(change.path)) {
      restore.push(change.path);
      continue;
    }
    const link = posix.relative(KNOWLEDGE, change.path);
    if (change.status === "D") {
      logLines.push({ label: "Removal", title: folderTitle(posix.basename(change.path, ".md")), link, note: input.note });
      continue;
    }
    const text = await read(change.path);
    if (text === null) continue;
    const parsed = parseConcept(text);
    if (!parsed.ok) { invalid.push({ path: change.path, problem: parsed.problem, ...(parsed.line ? { line: parsed.line } : {}) }); continue; }
    if (isReferencePath(change.path)) {
      logLines.push({ label: "Creation", title: parsed.concept.title ?? link, link, note: input.note });
      continue;
    }
    write.set(change.path, withGenerated(text, input.by, input.at));
    const label = parsed.concept.status === "deprecated" ? "Deprecation" : await input.existed(change.path) ? "Update" : "Creation";
    logLines.push({ label, title: parsed.concept.title ?? folderTitle(posix.basename(change.path, ".md")), link, note: input.note });
  }
  if (invalid.length || logLines.length === 0) return { write: invalid.length ? new Map() : write, restore, invalid };
  const logPath = `${KNOWLEDGE}/log.md`;
  write.set(logPath, appendLog(await read(logPath), input.at.slice(0, 10), logLines));
  return { write, restore, invalid };
}
