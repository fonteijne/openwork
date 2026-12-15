import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { parse as parseYaml } from "yaml";

import { PROJECTS_FOLDER } from "./project-folder.ts";

/**
 * What BonzaiWork keeps out of a brain's history and how (plan §4.1, §5.1.1), what the personal brain
 * takes in from its own repository (`incomingRisk`), and when text of someone else would make the
 * engine do something that is not text (`othersText`): a project's shared layer is checked out whole,
 * and only its text reaches the werkmap through the context layer (context-layer.ts; delen-op-verzoek
 * fase 4).
 */

/**
 * A name that git's patterns cannot hold for certain (a newline, or white space at the end of a
 * part, which git trims from patterns): never an excluded folder, never in a template.
 */
export function unsafePath(path: string): boolean {
  return /[\r\n]/.test(path) || path.split("/").some((part) => /[ \t]$/.test(part));
}

/**
 * The text as the engine may see it, and as a normaliser would: as it is, and in NFKC without
 * invisible format characters (a full-width `！` is `!` there, a zero-width space is gone). A NUL
 * is never in text (`isText`); it marks an argument below, so one in the input goes first.
 */
function textForms(content: string): string[] {
  const plain = content.replaceAll("\0", "");
  return [plain, plain.normalize("NFKC").replace(/\p{Cf}/gu, "")];
}

/**
 * `$1..$N` and `$ARGUMENTS` (and `$0`), which the engine fills in before it looks any further: with
 * nothing for an argument not given, with the user's own text otherwise. Each becomes one NUL, a
 * run of them one; until nothing changes, so a `$` and what follows an argument count as one too.
 */
function markArguments(text: string): string {
  let marked = text;
  for (;;) {
    const next = marked.replace(/\$\0*(?:ARGUMENTS|\d+)/g, "\0").replace(/\0+/g, "\0");
    if (next === marked) return marked;
    marked = next;
  }
}

/**
 * A command template could run shell without asking (fase 0 §6.2; delen-op-verzoek fase 4, V1).
 * The engine first fills in the arguments, then runs every !`…`. So, in the text as it is and as a
 * normaliser sees it (`textForms`), with the arguments marked (`markArguments`):
 * - a `!` directly followed by a backtick, also with only arguments between them (empty ones
 *   vanish), also without a closing backtick;
 * - a `!` directly followed by an argument: the user's text can start with a backtick;
 * - an argument directly followed by a backtick, with a backtick or an argument anywhere after that
 *   one: the user's text can end in `!`.
 */
export function commandRunsShell(content: string): boolean {
  return textForms(content).some((text) => {
    const marked = markArguments(text);
    if (text.includes("!`") || marked.replaceAll("\0", "").includes("!`") || marked.includes("!\0")) return true;
    for (let at = marked.indexOf("\0`"); at >= 0; at = marked.indexOf("\0`", at + 1)) {
      const rest = marked.slice(at + 2);
      if (rest.includes("`") || rest.includes("\0")) return true;
    }
    return false;
  });
}

/** The engine's rule for a reference in a command (engine v1, `ConfigMarkdown.FILE_REGEX`): not in a word, not after a backtick. */
const REFERENCE = /(?<![\w`])@(\.?[^\s`,.]*(?:\.[^\s`,.]+)*)/g;

/** A reference the engine follows: an `@` alone (`@ `, `@,`) names nothing and is left as it is. */
const hasReference = (text: string): boolean => Array.from(text.matchAll(REFERENCE)).some((match) => Boolean(match[1]));

/**
 * A command template could bring a file into the message or call an agent (delen-op-verzoek fase 4,
 * V2): `@pad` (`@~/.ssh/id_rsa`, `@../x.md`) or `@naam`. An e-mail address is no reference. As with
 * the shell (`commandRunsShell`), in every form of the text and with the arguments filled in: a
 * reference with empty arguments, an argument directly before an `@` and a name (the user's text
 * can end in a space), or an `@` directly before an argument (the user's text is the path).
 */
export function commandReferences(content: string): boolean {
  return textForms(content).some((text) => {
    const marked = markArguments(text);
    return hasReference(text) || hasReference(marked.replaceAll("\0", "")) || /\0@[^\s`,]/.test(marked) || marked.includes("@\0");
  });
}

/**
 * Text that the engine fills in when it loads a config file: `{env:NAAM}` and `{file:pad}`, anywhere
 * in the file's text, also in a command's template or description (`ConfigVariable.substitute`;
 * `~/`, absolute and relative paths). Team text with it would put the user's files or environment
 * in a command. In every form of the text, in any case, also without a closing brace.
 */
export function configVariable(content: string): boolean {
  return textForms(content).some((text) => /\{(?:env|file):/i.test(text));
}

/** The head of a Markdown file as gray-matter (the engine's parser) finds it, or "bad" for one it could read otherwise. */
export type Head = { kind: "none"; body: string } | { kind: "head"; yaml: string; body: string } | { kind: "bad" };

/**
 * The head of a Markdown file, split the way gray-matter splits it, and only when that leaves no
 * doubt (ronde 3, H1; the one place that knows how the engine reads the first line of a head):
 * gray-matter strips a byte order mark, takes what follows `---` on the first line as the language
 * of the head (`---js` is run with `eval`, `---json` is parsed as JSON; `----` is no head), and ends
 * the head at the first line that starts with `---`, whatever follows it there, also directly after
 * the first line (an empty head). So "bad": a byte order mark, a first line that starts with `---`
 * but is not `---` (spaces or tabs after it are no language, ronde 5 U3) or `----…`, a head without
 * an end, or one that ends in a line that is not exactly `---`. A file whose first line does not start with `---` has no head for gray-matter either.
 */
export function frontmatter(text: string): Head {
  if (text.startsWith("﻿")) return { kind: "bad" };
  const firstEnd = text.indexOf("\n");
  const first = (firstEnd < 0 ? text : text.slice(0, firstEnd)).replace(/\r$/, "");
  if (!first.startsWith("---") || first.charAt(3) === "-") return { kind: "none", body: text };
  if (!/^---[ \t]*$/.test(first) || firstEnd < 0) return { kind: "bad" };
  // From the newline that ends the first line: gray-matter looks for "\n---" there, that newline included.
  const rest = text.slice(firstEnd);
  const close = rest.indexOf("\n---");
  if (close < 0) return { kind: "bad" };
  const after = rest.slice(close + 1);
  const lineEnd = after.indexOf("\n");
  const closing = (lineEnd < 0 ? after : after.slice(0, lineEnd)).replace(/\r$/, "");
  if (closing !== "---") return { kind: "bad" };
  return { kind: "head", yaml: rest.slice(1, close).replace(/\r$/, ""), body: lineEnd < 0 ? "" : after.slice(lineEnd + 1) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The head as a YAML mapping: empty without a head (or an empty one), null for a bad head or one that is not a mapping. */
export function headFields(head: Head): Record<string, unknown> | null {
  if (head.kind === "bad") return null;
  if (head.kind === "none" || !head.yaml.replace(/^\s*#[^\n]*$/gm, "").trim()) return {};
  try {
    const value: unknown = parseYaml(head.yaml);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

/** Every text in a head: keys and values, at any depth (an escape like `\x40` is in the value, not in the file as it is). */
function headTexts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(headTexts);
  if (isRecord(value)) return Object.entries(value).flatMap(([key, inner]) => [key, ...headTexts(inner)]);
  return [];
}

/** Why text of someone else is not taken (`othersText`). */
export type TextRisk = "not_text" | "head" | "runs_shell" | "reference" | "config_variable";

/**
 * Text of someone else that the engine may read as a skill, a command or an agent (delen-op-verzoek
 * fase 4, ronde 4, S2 and S3): a command or any Markdown file of a skill of the team, and every
 * Markdown file under `.opencode`, `.claude` or `.agents` that the personal brain takes in from its
 * own repository. One check for all of them, because engine v1 offers every skill as a command too.
 * Refused: a NUL (not text); a head the engine could read otherwise than we do (`frontmatter`), or
 * one that is not a YAML mapping; a shell call (`commandRunsShell`); a reference to a file or an
 * agent (`commandReferences`); `{file:…}` or `{env:…}` (`configVariable`). The last three in the text
 * as it is and in every text of the head as YAML reads it.
 */
export function othersText(text: string): TextRisk | null {
  if (text.includes("\0")) return "not_text";
  const fields = headFields(frontmatter(text));
  if (!fields) return "head";
  const texts = [text, ...headTexts(fields)];
  if (texts.some(commandRunsShell)) return "runs_shell";
  if (texts.some(commandReferences)) return "reference";
  if (texts.some(configVariable)) return "config_variable";
  return null;
}

/** What a personal brain does not take in from its own repository (`incomingRisk`, `othersText`). */
export type IncomingRisk = "link" | "nested" | "config" | "mcp" | "attributes" | "tools" | "plugin" | "agent" | "engine_file" | TextRisk;

/** The folders the engine reads skills, commands, agents, plugins and settings from, in any case. */
const ENGINE_FOLDERS = new Set([".opencode", ".claude", ".agents"]);

/**
 * A part of a path the way a file system may read it: case does not count (macOS, Windows), Windows
 * drops dots and spaces at the end, and a normaliser can drop invisible format characters or fold a
 * full-width letter.
 */
function nameKey(part: string): string {
  return part.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/[. ]+$/, "").toLowerCase();
}

/** Names the rule below looks for; on a disk that makes Windows short names, each can also be read by one. */
const ENGINE_NAMES = [...ENGINE_FOLDERS, "opencode.json", "opencode.jsonc", ".mcp.json", ".gitattributes"];

/** A Windows short name: up to six characters of the name (or two and four hex digits), `~` and a number, up to three of the extension. */
const SHORT_NAME = /^([^. ]{1,6})~\d{1,6}(?:\.([^.]{1,3}))?$/;

/**
 * The name of the engine a part of a path can be a Windows short name of (`OPENCO~1` for `.opencode`,
 * `MCP~1.JSO` for `.mcp.json`), so that it is treated as that name (ronde 5, U1). An ordinary name with
 * a tilde (`todo~1.md`, `Q1~2`) is no short name of any of them, and stays what it is.
 */
function engineNameOf(key: string): string | null {
  const short = SHORT_NAME.exec(key);
  if (!short) return null;
  const [, start, extension = ""] = short;
  const hashed = start.length === 6 && /^[0-9a-f]{4}$/.test(start.slice(2));
  return ENGINE_NAMES.find((name) => {
    const long = name.replace(/^\.+/, "");
    const dot = long.lastIndexOf(".");
    const base = dot > 0 ? long.slice(0, dot) : long;
    const ext = dot > 0 ? long.slice(dot + 1) : "";
    return (base.startsWith(start) || hashed && base.startsWith(start.slice(0, 2))) && ext.slice(0, 3) === extension;
  }) ?? null;
}

/**
 * What the personal brain takes in from its own repository, by path and kind (delen-op-verzoek fase
 * 4, ronde 4, S1): a list of what may come, so that something new an engine loads is not a new way in.
 * Refused, at any depth and in any case:
 * 1. anything that is not a regular file (a link, mode 120000, or a reference to another repository);
 *    a part that Windows could read as one of the names below (a short name like `OPENCO~1`) counts as that name;
 * 2. `opencode.json`, `opencode.jsonc` and `.mcp.json`, in any folder; and `.gitattributes`, which could
 *    make what lands on disk differ from what was checked (ronde 5, T1);
 * 3. anything under a folder `.opencode`, except Markdown under `skill/` or `skills/` and Markdown
 *    directly in `command/` or `commands/`;
 * 4. anything under a folder `.claude` or `.agents` that is not Markdown;
 * 5. `_tools/` at the root, where the trust of fase 3 looked;
 * and of the Markdown that 3 and 4 let through, what `othersText` refuses (`incomingTextChecked`).
 */
export function incomingRisk(path: string, mode: string): IncomingRisk | null {
  if (mode === "160000") return "nested";
  if (mode !== "100644" && mode !== "100755") return "link";
  const keys = path.split("/").map(nameKey).map((key) => engineNameOf(key) ?? key);
  const name = keys[keys.length - 1];
  if (name === "opencode.json" || name === "opencode.jsonc") return "config";
  if (name === ".mcp.json") return "mcp";
  if (name === ".gitattributes") return "attributes";
  if (keys.length > 1 && keys[0] === "_tools") return "tools";
  const markdown = name.endsWith(".md");
  for (let at = 0; at < keys.length - 1; at += 1) {
    if (!ENGINE_FOLDERS.has(keys[at])) continue;
    const rest = keys.slice(at + 1);
    if (keys[at] !== ".opencode") {
      if (!markdown) return "engine_file";
      continue;
    }
    const allowed = markdown && ((rest[0] === "skill" || rest[0] === "skills") && rest.length > 1 || (rest[0] === "command" || rest[0] === "commands") && rest.length === 2);
    if (allowed) continue;
    if (rest[0] === "plugin" || rest[0] === "plugins") return "plugin";
    if (/^(?:agents?|modes?)$/.test(rest[0])) return "agent";
    if (rest[0] === "tool" || rest[0] === "tools") return "tools";
    return "engine_file";
  }
  return null;
}

/** A file that `incomingRisk` lets through and whose text `othersText` checks: Markdown under `.opencode`, `.claude` or `.agents`. */
function incomingTextChecked(path: string): boolean {
  const keys = path.split("/").map(nameKey).map((key) => engineNameOf(key) ?? key);
  return keys[keys.length - 1].endsWith(".md") && keys.slice(0, -1).some((key) => ENGINE_FOLDERS.has(key));
}

/**
 * The one rule of the personal brain for a file of its own repository: by path and kind
 * (`incomingRisk`), then, for Markdown in a folder of the engine, by its text (`othersText`). What
 * it refuses to take in it does not share either (ronde 5), so the user's own text never stops
 * another device of theirs. `text` is read only when the text counts.
 */
export async function personalRefuses(path: string, mode: string, text: () => Promise<string>): Promise<IncomingRisk | null> {
  return incomingRisk(path, mode) ?? (incomingTextChecked(path) ? othersText(await text()) : null);
}

/** Where the excludes of the personal brain can hide a file of a folder of the engine, in any case (`ls-files` pathspecs). */
export const ENGINE_FOLDER_PATHSPECS = [...ENGINE_FOLDERS].map((folder) => `:(glob,icase)**/${folder}/**`);

/**
 * A file the excludes of the personal brain keep out of its history that is reported as staying on
 * this computer (ronde 5, U2): one in a folder of the engine (a script in an own skill, an agent, a
 * command in a subfolder). Not what is never the user's work to share: chat attachments, what the
 * engine installs (`node_modules`), the folders that are never part of it or that the user excluded,
 * and a project's shared layer and the copies kept of it.
 */
export function reportedAsKeptHere(path: string, excluded: readonly string[]): boolean {
  const keys = path.split("/").map(nameKey).map((key) => engineNameOf(key) ?? key);
  const engine = keys.findIndex((key) => ENGINE_FOLDERS.has(key));
  if (engine < 0 || engine === keys.length - 1) return false;
  if (keys.includes("node_modules")) return false;
  if (keys[engine] === ".opencode" && keys[engine + 1] === "openwork") return false;
  if (keys[0] === KEPT_FOLDER || keys[0] === PROJECTS_FOLDER.toLowerCase() && (keys[2] === KEPT_FOLDER || keys[2] === SHARED_FOLDER.toLowerCase())) return false;
  return ![...ALWAYS_EXCLUDED_FOLDERS, ...excluded].some((folder) => {
    const inside = folder.replace(/^\/+|\/+$/g, "");
    return inside !== "" && (path === inside || path.startsWith(`${inside}/`));
  });
}

/** Local copies of work a reset would otherwise overwrite (sync.ts `keepMineApart`, `keepShared`); excluded from sharing. */
export const KEPT_FOLDER = "_bewaard";

const EXCLUDE_START = "# >>> BonzaiWork (beheerd, niet gedeeld)";
const EXCLUDE_END = "# <<< BonzaiWork";

/**
 * Local-only ignores in .git/info/exclude (plan §4.1): chat attachments, OS
 * clutter, and new risky files, so an AI-made plugin is
 * never shared by itself. Tracked files there still update via `add -u`.
 * Chat attachments, agents and plugins count in every folder, not only at the root: a werkmap in
 * the personal brain (`10 Projects/<map>/`) has its own (delen-op-verzoek fase 3).
 */
export const LOCAL_EXCLUDES = [
  "**/.opencode/openwork/inbox/",
  ".DS_Store",
  "Thumbs.db",
  "/_bewaard/",
  "**/.opencode/plugin/",
  "**/.opencode/plugins/",
  "**/.opencode/agent/",
  "**/.opencode/agents/",
  "/_tools/",
  "/opencode.json",
  "/opencode.jsonc",
  "/.opencode/opencode.json",
  "/.opencode/opencode.jsonc",
];

/** Never part of a personal brain, whatever the user ticks (plan §5.1.1). */
export const ALWAYS_EXCLUDED_FOLDERS = [".obsidian", ".trash", ".logseq", ".git"];

/**
 * A personal brain keeps history of Markdown only (N5), outside the folders the user excluded;
 * attachments never make the history big. Under `.opencode` only what another device of the user's
 * takes in (`incomingRisk`, ronde 4 S1): Markdown in `skill(s)/` and directly in `command(s)/`; a
 * script in an own skill stays on this computer.
 */
export function personalExcludes(excluded: readonly string[]): string[] {
  const folders = [...ALWAYS_EXCLUDED_FOLDERS, ...excluded]
    .map((folder) => folder.replace(/^\/+|\/+$/g, ""))
    .filter((folder) => folder && !folder.includes(".."));
  return [
    "*", "!*/", "!*.md",
    "**/.opencode/*", "!**/.opencode/skill/", "!**/.opencode/skills/", "!**/.opencode/command/", "!**/.opencode/commands/", "**/.opencode/command/*/", "**/.opencode/commands/*/",
    ...[...new Set(folders)].map((folder) => `/${folder.replace(/[\\*?[\]!#]/g, (char) => `\\${char}`)}/`),
    // The link to a project's shared layer (`SHARED_FOLDER`, context-layer.ts) directly in a werkmap: no `/` at the
    // end, so it is out both as a link and as a folder (if Git for Windows sees the junction as one).
    `/${PROJECTS_FOLDER}/*/${SHARED_FOLDER}`,
    // Copies of the shared layer that were changed outside BonzaiWork (sync.ts `keepShared`): the team's
    // text, kept on this laptop only, like `_gedeeld` itself.
    `/${PROJECTS_FOLDER}/*/_bewaard/`,
  ];
}

export function withLocalExcludes(current: string, extra: readonly string[] = []): string {
  const start = current.indexOf(EXCLUDE_START);
  const end = current.indexOf(EXCLUDE_END);
  const before = start >= 0 && end > start ? current.slice(0, start) + current.slice(end + EXCLUDE_END.length).replace(/^\n/, "") : current;
  const base = before.trimEnd();
  return `${base ? `${base}\n` : ""}${EXCLUDE_START}\n${[...extra, ...LOCAL_EXCLUDES].join("\n")}\n${EXCLUDE_END}\n`;
}
