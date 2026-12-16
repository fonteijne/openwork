import { PROJECTS_FOLDER, SHARED_FOLDER } from "@bonzaiwork/policy";
import { parse as parseYaml } from "yaml";


/**
 * What BonzaiWork keeps out of a brain's history and how (plan §4.1, §5.1.1), the one rule of what the
 * personal brain shares with and takes in from its own repository (`personalRefuses`), and when text of
 * someone else would make the engine do something that is not text (`othersText`): a project's shared
 * layer is checked out whole, and only its text reaches the werkmap through the context layer
 * (context-layer.ts; delen-op-verzoek fase 4).
 */

/**
 * A name that git's patterns cannot hold for certain (a newline, or white space at the end of a
 * part, which git trims from patterns): never an excluded folder, never in a template.
 */
export function unsafePath(path: string): boolean {
  return /[\r\n]/.test(path) || path.split("/").some((part) => /[ \t]$/.test(part));
}

/**
 * A relative path in the one form git records it (F4): not empty, no `/` at the start or the end, no empty
 * part, no `.` or `..` part. Anything else is refused before it is looked up, so that the path looked up is
 * the path compared.
 */
export function normalPath(path: string): boolean {
  return path.split("/").every((part) => part !== "" && part !== "." && part !== "..");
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

/**
 * What shows nothing at all, whatever it is to Unicode (delen-op-verzoek fase 5, C2, ronde 5 S1): every
 * `Default_Ignorable_Code_Point` (zero-width characters, the joiner U+200D, the grapheme joiner U+034F, the
 * variation selectors, Khmer U+17B4/U+17B5, the Hangul fillers, tags, …), and what is not one but shows as blank
 * all the same: the blank braille pattern U+2800, the Khitan filler U+16FE4 and the null notehead U+1D159.
 */
const SHOWS_NOTHING = "\\p{Default_Ignorable_Code_Point}\\u2800\\u{16FE4}\\u{1D159}";

/** An emoji (`Extended_Pictographic` that is an emoji now, not a code point kept for later): VS15 and VS16 choose how it shows. */
const EMOJI = "(?=\\p{Extended_Pictographic})\\p{Emoji}";

/**
 * VS15 and VS16 (U+FE0E, U+FE0F): where they choose how an emoji shows, and where they hide something, is decided in one
 * place, `HIDDEN_CHARACTER`. A rule that looks at combining marks (share.ts `INVISIBLE_MARK`) leaves them to it (ronde 7, Z1).
 */
export const PRESENTATION_SELECTOR = "[\\uFE0E\\uFE0F]";

/**
 * A character that shows nothing, or shows text otherwise than it is: control characters, format characters
 * (direction overrides and isolates U+202A–202E and U+2066–2069, zero-width U+200B, U+200D, U+2060, U+FEFF), lone
 * surrogates, line and paragraph separators, the two non-characters, and everything that shows nothing
 * (`SHOWS_NOTHING`), in which a text can be hidden that a reader decodes again. Except U+FE0E and U+FE0F directly
 * after an emoji, and U+FE0F in a keycap (`1️⃣`): there they choose how it shows. The one class for text of someone
 * else that the server writes in a line of its own (context-layer.ts) or that a card shows (delen, fase 5); the
 * joiner between two emoji is let through only in the text of a note (`hiddenLines` in share.ts).
 */
export const HIDDEN_CHARACTER = new RegExp(
  `(?!${PRESENTATION_SELECTOR})[\\p{Cc}\\p{Cf}\\p{Cs}\\p{Zl}\\p{Zp}\\uFFFE\\uFFFF${SHOWS_NOTHING}]|(?<!${EMOJI})(?<![0-9#*](?=\\uFE0F\\u20E3))${PRESENTATION_SELECTOR}`,
  "u",
);

/** U+200D between two emoji (a family, a profession, a flag), the first one with its VS16 or skin tone: it makes one picture of them. */
export const EMOJI_JOINER = new RegExp(`(?<=${EMOJI}(?:\\uFE0F|\\p{Emoji_Modifier})?)\\u200D(?=${EMOJI})`, "uy");

/** The text without what shows nothing (`SHOWS_NOTHING`): what a reader sees, for a check that must see what they see. */
export function visibleText(text: string): string {
  return text.replace(new RegExp(`[${SHOWS_NOTHING}]`, "gu"), "");
}

/** A plain object (not null, not an array): what JSON or YAML gives for a mapping. */
export function isRecord(value: unknown): value is Record<string, unknown> {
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
 * fase 4, ronde 4, S2 and S3): a command or any Markdown file of a skill of the team (context-layer.ts).
 * One check for both, because engine v1 offers every skill as a command too.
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

/**
 * Why the personal brain neither shares a file with its own repository nor takes it in from there
 * (`personalRefuses`).
 */
export type Refusal = "link" | "nested" | "not_markdown" | "engine" | "kept_here" | "excluded" | "tools";

/** The folders the engine reads skills, commands, agents, plugins and settings from. */
export const ENGINE_FOLDERS = [".opencode", ".claude", ".agents"];

/**
 * A part of a path the way a file system may read it: case does not count (macOS, Windows), Windows
 * drops dots and spaces at the end, and a normaliser can drop invisible format characters or fold a
 * full-width letter.
 */
function nameKey(part: string): string {
  return part.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/[. ]+$/, "").toLowerCase();
}

/** A Windows short name: up to six characters of the name (or two and four hex digits), `~` and a number, up to three of the extension. */
const SHORT_NAME = /^([^. ]{1,6})~\d{1,6}(?:\.([^.]{1,3}))?$/;

/**
 * The folder of the engine a part of a path can be a Windows short name of (`OPENCO~1` for `.opencode`), so
 * that it is treated as that folder (ronde 5, U1). Only the folders of the engine (ronde 6, F6): an ordinary
 * folder such as `Git~1`, `Trash~2` or `Obsidi~1` is shared as what it is, and an ordinary name with a tilde
 * (`todo~1.md`, `Q1~2`) is no short name of any of them either.
 */
function folderNameOf(key: string): string | null {
  const short = SHORT_NAME.exec(key);
  if (!short || short[2]) return null;
  const start = short[1];
  const hashed = start.length === 6 && /^[0-9a-f]{4}$/.test(start.slice(2));
  return ENGINE_FOLDERS.find((name) => {
    const long = name.replace(/^\.+/, "");
    return long.startsWith(start) || hashed && long.startsWith(start.slice(0, 2));
  }) ?? null;
}

/** The parts of a path the way the rule compares them: one place for case, Unicode, trailing dots and short names. */
function pathKeys(path: string): string[] {
  return path.split("/").map(nameKey).map((key) => folderNameOf(key) ?? key);
}

/**
 * A part of a path (`pathKeys`) that a disk may read as the fixed `name` (lower case): the same key, or a Windows short
 * name of it (`VOORKE~1.MD` for `voorkeuren.md`): the start of the name without dots and spaces (or two characters and
 * four hex digits), and the start of its extension.
 */
function partIs(key: string, name: string): boolean {
  if (key === name) return true;
  const short = SHORT_NAME.exec(key);
  if (!short) return false;
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name).replace(/[. ]/g, "");
  const extension = dot > 0 ? name.slice(dot + 1) : "";
  const start = short[1];
  const hashed = start.length === 6 && /^[0-9a-f]{4}$/.test(start.slice(2));
  return (base.startsWith(start) || (hashed && base.startsWith(start.slice(0, 2)))) && (short[2] ? extension.startsWith(short[2]) : extension === "");
}

/** `path` is the file `fixed` (relative, with "/") as a disk that reads names alike may read it (`pathKey`, short names; slotronde, 5). */
export function pathIs(path: string, fixed: string): boolean {
  const keys = pathKeys(path);
  const names = fixed.toLowerCase().split("/");
  return keys.length === names.length && keys.every((key, at) => partIs(key, names[at] ?? ""));
}

/** A path as the rule compares it (`pathKeys`): two paths with the same key are one file on a disk that reads them alike. */
export function pathKey(path: string): string {
  return pathKeys(path).join("/");
}

/** In (or at) one of the folders the user excluded on this device (`BrainRecord.excluded`), compared as the rule compares. */
function inExcluded(keys: readonly string[], excluded: readonly string[]): boolean {
  return excluded.some((folder) => {
    const trimmed = folder.replace(/^\/+|\/+$/g, "");
    if (!trimmed) return false;
    const folderKeys = pathKeys(trimmed);
    return folderKeys.length <= keys.length && folderKeys.every((key, at) => key === keys[at]);
  });
}

/**
 * The one rule of the personal brain for its own repository, the same for what it shares and what it
 * takes in, by path and kind only: what goes between the user's devices are notes, text (fase 4, ronde
 * 5 of the regie). The folders of the engine stay on the device where they are, and keep working there.
 * Refused, at any depth, in any case (and for a Windows short name of a folder of the engine):
 * 1. anything that is not a regular file (a link, mode 120000; a reference to another repository, 160000);
 * 2. anything that is not Markdown (`opencode.json`, `.mcp.json`, `.gitattributes`, `.gitignore`, a script);
 * 3. anything in a folder `.opencode`, `.claude` or `.agents`, or with that name;
 * 4. anything in a folder that never leaves a device: `ALWAYS_EXCLUDED_FOLDERS` (Obsidian's settings and
 *    plugins among them) at any depth, `_bewaard` at the root, `_gedeeld` and `_bewaard` in a werkmap;
 * 5. anything in a folder the user excluded on this device (`excluded`, "Uitgesloten mappen"; fase 4, ronde 6,
 *    F1): nothing comes in there, nothing leaves, and nothing there is put on disk or overwritten;
 * 6. `_tools/` at the root, where the trust of fase 3 looked.
 */
export function personalRefuses(path: string, mode: string, excluded: readonly string[]): Refusal | null {
  if (mode === "160000") return "nested";
  if (mode !== "100644" && mode !== "100755") return "link";
  const keys = pathKeys(path);
  if (keys.some((key) => ENGINE_FOLDERS.includes(key))) return "engine";
  if (inExcluded(keys, excluded)) return "excluded";
  if (keys.some((key) => ALWAYS_EXCLUDED_FOLDERS.includes(key))) return "kept_here";
  if (keys.length > 1 && keys[0] === KEPT_FOLDER) return "kept_here";
  if (keys.length > 3 && keys[0] === PROJECTS_FOLDER.toLowerCase() && (keys[2] === SHARED_FOLDER.toLowerCase() || keys[2] === KEPT_FOLDER)) return "kept_here";
  if (keys.length > 1 && keys[0] === "_tools") return "tools";
  if (!keys[keys.length - 1].endsWith(".md")) return "not_markdown";
  return null;
}

/** A refusal for what a file is (`link`, `nested`), not for where it is: a version shared before stays shared. */
export function refusedForKind(refusal: Refusal): boolean {
  return refusal === "link" || refusal === "nested";
}

/** Local copies of work a reset would otherwise overwrite (sync.ts `keepMineApart`, `keepShared`); excluded from sharing. */
export const KEPT_FOLDER = "_bewaard";

/** The names an engine loads as instructions, at any depth (v1 all three, v2 `AGENTS.md`), as `pathKey` reads a part. */
export const INSTRUCTION_NAMES = ["agents.md", "claude.md", "context.md"];

/**
 * The name a part of a path gets in a copy kept in a werkmap (sync.ts `keepShared`): as it is, except a name an engine
 * loads as instructions (`INSTRUCTION_NAMES`), which gets " (bewaard)" before its extension. Both engines load an
 * `AGENTS.md` in `_bewaard/<stamp>/` once the AI reads there (ronde 5, S6, `kept-copy-probe.mjs`); skills, commands,
 * agents, plugins and settings there they do not load. `number` 2 and up: the name when that one is taken in the copy
 * already (ronde 7, Z4), " (bewaard <number>)" before the extension; never a name an engine loads either.
 */
export function keptName(part: string, number = 1): string {
  if (number === 1 && !INSTRUCTION_NAMES.includes(pathKey(part))) return part;
  const mark = number === 1 ? " (bewaard)" : ` (bewaard ${number})`;
  const dot = part.lastIndexOf(".");
  return dot > 0 ? `${part.slice(0, dot)}${mark}${part.slice(dot)}` : `${part}${mark}`;
}

/**
 * Where each file goes in a copy kept in a werkmap (sync.ts `keepShared`, sharing.ts `keep`), all decided before anything
 * is written: never a name an engine loads as instructions (`keptName`, S6), and in every folder every name its own,
 * files and folders together and also as a disk that does not tell case apart reads it (`pathKey`). A name that is taken
 * gets a number (`AGENTS (bewaard 2).md`), a folder as well as a file (ronde 7 Z4, ronde 8 V1), so that keeping never
 * fails on a name; files whose names stay as they are go first, so that only a new name gets a number. Folders that
 * `pathKey` reads as one stay one folder.
 */
export function keptPaths<T>(files: ReadonlyArray<readonly [readonly string[], T]>): Array<[string[], T]> {
  /** Per target folder: the names in it (`pathKey`), and per source folder below it the name it got. */
  type Folder = { names: Set<string>; folders: Map<string, [string, Folder]> };
  const top: Folder = { names: new Set(), folders: new Map() };
  const claim = (folder: Folder, part: string): string => {
    for (let number = 1; ; number += 1) {
      const name = keptName(part, number);
      if (folder.names.has(pathKey(name))) continue;
      folder.names.add(pathKey(name));
      return name;
    }
  };
  const unchanged = (parts: readonly string[]) => parts.every((part) => keptName(part) === part);
  const ordered = [...files.filter(([parts]) => unchanged(parts)), ...files.filter(([parts]) => !unchanged(parts))];
  return ordered.map(([parts, content]): [string[], T] => {
    const target: string[] = [];
    let folder = top;
    for (const part of parts.slice(0, -1)) {
      let below = folder.folders.get(pathKey(part));
      if (!below) {
        below = [claim(folder, part), { names: new Set(), folders: new Map() }];
        folder.folders.set(pathKey(part), below);
      }
      target.push(below[0]);
      folder = below[1];
    }
    return [[...target, claim(folder, parts[parts.length - 1])], content];
  });
}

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

/** Never part of a personal brain, whatever the user ticks (plan §5.1.1), and never taken in (`personalRefuses`). */
export const ALWAYS_EXCLUDED_FOLDERS = [".obsidian", ".trash", ".logseq", ".git"];

/**
 * A personal brain keeps history of Markdown only (N5), outside the folders the user excluded;
 * attachments never make the history big. The folders of the engine are left out whole, so that git
 * does not walk them on every turn (`node_modules`); what is recorded is decided by `personalRefuses`.
 */
export function personalExcludes(excluded: readonly string[]): string[] {
  const folders = [...ALWAYS_EXCLUDED_FOLDERS, ...excluded]
    .map((folder) => folder.replace(/^\/+|\/+$/g, ""))
    .filter((folder) => folder && !folder.includes(".."));
  return [
    "*", "!*/", "!*.md",
    ...ENGINE_FOLDERS.map((folder) => `**/${folder}/`),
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
