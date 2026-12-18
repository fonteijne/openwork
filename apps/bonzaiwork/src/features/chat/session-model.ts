import { isReasoningEffort } from "@bonzaiwork/policy";

import { fitChoice } from "~/backend/models";
import type { Message, Model, ModelChoice, ProjectFile, ToolPart } from "~/backend/types";
import { projectRelativePath } from "~/lib/file-links";
import { fileName, stepFiles, touchedFiles } from "~/lib/tools";

/**
 * Pure helpers of the session view (UI v2, spec §10.1): document titles and types, the sources
 * ("Bronnen") a session used, and the `@` file mention in the composer.
 */

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

/** The file name without its extension: "schermen-prd.md" → "schermen-prd". */
export function baseName(path: string): string {
  const name = fileName(path);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

/** The extension in lower case, without the dot; "" when there is none. */
export function extensionOf(path: string): string {
  const name = fileName(path);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

const MARKDOWN_EXTENSIONS = new Set(["md", "markdown", "mdx"]);

/** A web page: it opens in the panel's Browser tab, the browser in the app (ui-v3 V3-9). */
export function isHtmlPath(path: string): boolean {
  return documentTypeKey(path) === "html";
}

export function isMarkdownPath(path: string): boolean {
  return MARKDOWN_EXTENSIONS.has(extensionOf(path));
}

const LEADING_H1 = /^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\r?\n|$)/;
/** A block of fields at the very top of a note ("---", "type: meeting", "---"): data for tools, not text to read. */
const FRONTMATTER = /^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

/** The Markdown without its block of fields at the top; the reading view never shows those (A16). */
export function withoutFrontmatter(content: string): string {
  return content.replace(FRONTMATTER, "");
}

/** The text of a Markdown document's first line when that line is an `# h1`; null otherwise. */
export function leadingHeading(content: string | null | undefined): string | null {
  if (!content) return null;
  const match = LEADING_H1.exec(withoutFrontmatter(content));
  const title = match?.[1]?.replace(/[*_`]/g, "").trim();
  return title ? title : null;
}

/** "Scherm-PRD nieuwe werkplek": the document's first `# h1`, else its file name without the extension. */
/** A web page's own title (`<title>`), or null. */
function pageTitle(content: string | null | undefined): string | null {
  const found = content?.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim();
  return found ? found : null;
}

export function documentTitle(path: string, content: string | null | undefined): string {
  if (isMarkdownPath(path)) return leadingHeading(content) ?? baseName(path);
  if (isHtmlPath(path)) return pageTitle(content) ?? baseName(path);
  return baseName(path);
}

/**
 * The first sentence-like paragraph of a Markdown text (no heading, list, quote, table or code),
 * stripped of inline markup and cut at `max` characters: one description line for a source.
 */
export function documentSummary(content: string | null | undefined, max = 160): string | null {
  if (!content) return null;
  let fenced = false;
  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      fenced = !fenced;
      continue;
    }
    if (fenced || !line) continue;
    if (/^(#|>|[-*+] |\d+[.)] |\||<|!\[|---|\*\*\*$)/.test(line)) continue;
    // "**Datum:** maandag" style key lines say little about the document.
    if (/^\*\*[^*]+:\*\*/.test(line)) continue;
    const plain = line
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_`~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (plain.length < 12) continue;
    return plain.length > max ? `${plain.slice(0, max - 1).trimEnd()}…` : plain;
  }
  return null;
}

const TYPE_LABELS: Record<string, "md" | "txt" | "csv" | "json" | "pdf" | "docx" | "xlsx" | "pptx" | "html"> = {
  md: "md",
  markdown: "md",
  mdx: "md",
  txt: "txt",
  text: "txt",
  csv: "csv",
  json: "json",
  pdf: "pdf",
  doc: "docx",
  docx: "docx",
  xls: "xlsx",
  xlsx: "xlsx",
  ppt: "pptx",
  pptx: "pptx",
  htm: "html",
  html: "html",
};

/** The key of a known document type, for the copy table; null for anything else (shown as its extension). */
export function documentTypeKey(path: string): "md" | "txt" | "csv" | "json" | "pdf" | "docx" | "xlsx" | "pptx" | "html" | null {
  return TYPE_LABELS[extensionOf(path)] ?? null;
}

// ---------------------------------------------------------------------------
// Delivered documents
// ---------------------------------------------------------------------------

/**
 * The project-relative paths of the documents these messages wrote or changed, in the order the
 * engine reports them; paths outside the project are left out (they cannot open in the panel).
 */
export function deliveredDocuments(messages: readonly Message[], projectPath: string): string[] {
  const paths: string[] = [];
  for (const file of touchedFiles(messages)) {
    if (!file.changed) continue;
    const relative = projectRelativePath(file.path, projectPath);
    if (relative && !paths.includes(relative)) paths.push(relative);
  }
  return paths;
}

/** "Toon document": the document the newest turn that delivered one wrote; null when the session wrote none. */
export function latestDocument(turns: readonly (readonly Message[])[], projectPath: string): string | null {
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const turn = turns[index];
    if (!turn) continue;
    const delivered = deliveredDocuments(turn, projectPath);
    if (delivered.length) return delivered[0] ?? null;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Sources ("Bronnen")
// ---------------------------------------------------------------------------

export type SessionSource =
  | { kind: "file"; key: string; at: number; path: string; changed: boolean }
  | { kind: "web"; key: string; at: number; url: string; title: string | null; summary: string | null }
  | { kind: "websearch"; key: string; at: number; query: string }
  | { kind: "brain"; key: string; at: number; note: string; brain: string | null };

function text(input: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = input[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

const BRAIN_READS = new Set(["breinen_brein_lezen", "breinen_persoonlijk_brein_lezen"]);

/** The engine's name for `brein_delen`: a finished call has put a share proposal for this chat on the server. */
const SHARE_TOOL = "breinen_brein_delen";

/** How many share proposals the agent made in these messages: one per finished `brein_delen` call (U1). */
export function sharesOffered(messages: readonly Message[]): number {
  return messages.reduce((count, message) => count + message.parts.filter((part) => part.type === "tool" && part.tool === SHARE_TOOL && part.status === "completed").length, 0);
}

/** Only a real web address opens in the browser. */
function webUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function sourceOf(part: ToolPart, message: Message, projectPath: string): SessionSource[] {
  const at = part.endedAt ?? part.startedAt ?? message.createdAt;
  if (BRAIN_READS.has(part.tool)) {
    const note = text(part.input, "pad");
    if (!note) return [];
    const brain = text(part.input, "brein");
    return [{ kind: "brain", key: `brain:${brain ?? ""}:${note}`, at, note, brain }];
  }
  if (part.tool === "webfetch" || part.tool === "fetch") {
    const url = webUrl(text(part.input, "url"));
    if (!url) return [];
    return [{ kind: "web", key: `web:${url}`, at, url, title: leadingHeading(part.output), summary: documentSummary(part.output) }];
  }
  if (part.tool === "websearch" || part.tool === "web_search") {
    const query = text(part.input, "query", "q");
    return query ? [{ kind: "websearch", key: `search:${query}`, at, query }] : [];
  }
  if (!stepFiles(part).length) return [];
  // touchedFiles knows which tools read and which change: ask it about this one step.
  return touchedFiles([{ ...message, parts: [part] }]).flatMap((file) => {
    const path = projectRelativePath(file.path, projectPath);
    return path ? [{ kind: "file" as const, key: `file:${path}`, at, path, changed: file.changed }] : [];
  });
}

/**
 * What the session's answers were based on, newest first: project documents the agent read or wrote,
 * web pages it opened or searched, and brain notes it read. Derived from the completed tool steps
 * (there is no sources model on the server yet); each source once, with its newest moment.
 */
export function sessionSources(messages: readonly Message[], projectPath: string): SessionSource[] {
  const sources = new Map<string, SessionSource>();
  for (const message of messages) {
    if (message.role !== "assistant") continue;
    for (const part of message.parts) {
      if (part.type !== "tool" || part.status !== "completed") continue;
      for (const source of sourceOf(part, message, projectPath)) {
        const previous = sources.get(source.key);
        if (!previous) {
          sources.set(source.key, source);
          continue;
        }
        const changed = source.kind === "file" && previous.kind === "file" ? source.changed || previous.changed : false;
        const next = source.at >= previous.at ? source : previous;
        sources.set(source.key, next.kind === "file" ? { ...next, changed } : next);
      }
    }
  }
  const rank = (source: SessionSource) => (source.kind === "file" && source.changed ? 0 : 1);
  return [...sources.values()].sort((a, b) => b.at - a.at || rank(a) - rank(b));
}

// ---------------------------------------------------------------------------
// Apps named in the prompt (design-system/components/McpChip, ui-v3 V3-9)
// ---------------------------------------------------------------------------

/** Parts of a connection's name that name a maker or a kind, not the app: "google-drive" is Drive, "exact-online" Exact. */
const GENERIC_PARTS = new Set(["google", "microsoft", "online", "cloud", "server", "service", "local", "files", "remote"]);

/** The words a connection answers to: its whole name, and each part of four letters or more that is not generic. */
function connectionWords(name: string): string[] {
  const lower = name.toLowerCase();
  const parts = lower.split(/[\s._-]+/).filter((part) => part.length >= 4 && !GENERIC_PARTS.has(part));
  return [...new Set([lower, ...parts])];
}

/** The project's connections the prompt names, as whole words, each once, in the project's order. */
export function namedConnections<C extends { name: string }>(text: string, connections: readonly C[]): C[] {
  const lower = text.toLowerCase();
  const words = new Set(lower.split(/[^\p{L}\p{N}_-]+/u).filter(Boolean));
  return connections.filter((connection) => connectionWords(connection.name).some((word) => words.has(word)));
}

// ---------------------------------------------------------------------------
// The `@` mention in the composer
// ---------------------------------------------------------------------------

export type MentionToken = { start: number; end: number; query: string };

/** The `@word` the caret is in, when the `@` starts a word; null otherwise. */
export function mentionAt(value: string, caret: number): MentionToken | null {
  const before = value.slice(0, caret);
  const match = /(^|\s)@([^\s@]*)$/.exec(before);
  if (!match) return null;
  const query = match[2] ?? "";
  const start = caret - query.length - 1;
  return { start, end: caret, query };
}

/** Replaces the token with `@path ` and returns the new text and where the caret goes. */
export function insertMention(value: string, token: MentionToken, path: string): { text: string; caret: number } {
  const inserted = `@${path} `;
  const rest = value.slice(token.end).replace(/^\s+/, "");
  return { text: `${value.slice(0, token.start)}${inserted}${rest}`, caret: token.start + inserted.length };
}

/** Is every character of `needle` in `haystack`, in order? */
function subsequence(needle: string, haystack: string): boolean {
  let position = 0;
  for (const char of haystack) {
    if (char === needle[position]) position += 1;
    if (position === needle.length) return true;
  }
  return needle.length === 0;
}

/**
 * Project files for the `@` list: the newest first when there is no query; otherwise ranked by
 * how the name matches (start, anywhere, in the path, letters in order). At most `max`.
 */
export function mentionFiles(files: readonly ProjectFile[], query: string, max = 8): ProjectFile[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...files].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, max);
  const scored: { file: ProjectFile; score: number }[] = [];
  for (const file of files) {
    const name = fileName(file.path).toLowerCase();
    const path = file.path.toLowerCase();
    const score = name.startsWith(needle) ? 0 : name.includes(needle) ? 1 : path.includes(needle) ? 2 : subsequence(needle, name) ? 3 : -1;
    if (score >= 0) scored.push({ file, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || b.file.updatedAt - a.file.updatedAt || a.file.path.localeCompare(b.file.path, "nl"))
    .slice(0, max)
    .map((entry) => entry.file);
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Per-session choices (model, werkwijze), kept on this device
// ---------------------------------------------------------------------------

/** The model and level picked in the session; null = the session's own (or the project default). */
export type SessionChoice = { model: ModelChoice | null };

export const NO_CHOICE: SessionChoice = { model: null };

/** Where a session's choice is kept on this device (no server route stores it per session yet). */
export function sessionChoiceKey(chatId: string): string {
  return `bonzaiwork.session-choice.v1.${chatId}`;
}

/** Reads a stored choice defensively: anything malformed counts as no choice. */
export function parseSessionChoice(raw: unknown): SessionChoice {
  const model = typeof raw === "object" && raw !== null ? Reflect.get(raw, "model") : undefined;
  // Before levels (18 December 2026) a choice was the model id alone.
  if (typeof model === "string") return { model: model ? { id: model, effort: null } : null };
  const id = typeof model === "object" && model !== null ? Reflect.get(model, "id") : undefined;
  const effort = typeof model === "object" && model !== null ? Reflect.get(model, "effort") : undefined;
  return { model: typeof id === "string" && id ? { id, effort: isReasoningEffort(effort) ? effort : null } : null };
}

/**
 * The choice that still applies: a model that is no longer offered falls back to the default, and a level the model
 * no longer has to the stop its dial starts at.
 */
export function effectiveChoice(choice: SessionChoice, models: readonly Model[]): SessionChoice {
  return { model: fitChoice(models, choice.model) };
}
