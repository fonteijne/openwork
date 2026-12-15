import { SHARED_FOLDER } from "@bonzaiwork/policy";

import { PROJECTS_FOLDER } from "./project-folder.ts";

/**
 * What BonzaiWork keeps out of a brain's history and how (plan §4.1, §5.1.1), and when a team's
 * command would make the engine do something that is not text (`commandRunsShell`): a project's
 * shared layer is checked out whole, and only its text reaches the werkmap through the context
 * layer (context-layer.ts; delen-op-verzoek fase 4).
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

/**
 * The language gray-matter (the engine's parser for skills, commands and agents) takes from the
 * first line of a head: what follows `---` there, after a byte order mark. Empty is YAML; any other
 * picks another parser, and `js` or `javascript` runs the head as code (`eval`). Null: no head
 * (`----` is none for gray-matter either).
 */
export function headLanguage(content: string): string | null {
  const text = content.startsWith("﻿") ? content.slice(1) : content;
  if (!text.startsWith("---") || text.charAt(3) === "-") return null;
  return text.slice(3, text.search(/\r?\n|$/)).trim();
}

/** What a personal brain does not take in from its own repository (`incomingRisk`, `incomingContentRisk`). */
export type IncomingRisk = "config" | "plugin" | "agent" | "tools" | "mcp" | "link" | "command" | "head";

/**
 * What can make the engine or the server run something, by name and kind, wherever it is in the
 * tree (delen-op-verzoek fase 4, ronde 3, M1): a link (mode 120000); `opencode.json(c)` in any folder
 * (the root, `.opencode/`, a werkmap); `.mcp.json`; `.opencode/plugin(s)/`, `.opencode/agent(s)/` and
 * `.opencode/mode(s)/`; `_tools/`. At least what the trust of fase 3 held back (`riskKind`).
 * Case does not matter: on macOS and Windows `.OpenCode/Plugins/x.js` is the same file.
 */
export function incomingRisk(path: string, mode: string): IncomingRisk | null {
  if (mode === "120000") return "link";
  const lower = `/${path.toLowerCase()}`;
  const name = lower.slice(lower.lastIndexOf("/") + 1);
  if (name === "opencode.json" || name === "opencode.jsonc") return "config";
  if (name === ".mcp.json") return "mcp";
  if (/\/\.opencode\/plugins?\//.test(lower)) return "plugin";
  if (/\/\.opencode\/(?:agents?|modes?)\//.test(lower)) return "agent";
  if (lower.includes("/_tools/")) return "tools";
  return null;
}

/** A file whose content `incomingContentRisk` checks: Markdown in a folder the engine reads skills, commands or agents from. */
export function incomingContentChecked(path: string): boolean {
  return /\.md$/i.test(path) && path.toLowerCase().split("/").slice(0, -1).some((part) => part === ".opencode" || part === ".claude" || part === ".agents");
}

/**
 * What the content of such a file can make the engine run: a head in another language than YAML
 * (`headLanguage`: `---js` is code), or a command that runs shell (`commandRunsShell`), as the trust
 * of fase 3 held back.
 */
export function incomingContentRisk(path: string, content: string): IncomingRisk | null {
  if (headLanguage(content)) return "head";
  if (/(?:^|\/)\.opencode\/commands?\//i.test(path) && commandRunsShell(content)) return "command";
  return null;
}

const EXCLUDE_START ="# >>> BonzaiWork (beheerd, niet gedeeld)";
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

/** The user's own skills and commands in a personal brain: text files there travel too (brein-harnas-plan §1.4). */
export const PERSONAL_HARNESS_FOLDERS = [".opencode/skills/", ".opencode/commands/"];

export function isPersonalHarnessPath(path: string): boolean {
  const lower = path.toLowerCase();
  return PERSONAL_HARNESS_FOLDERS.some((folder) => lower.startsWith(folder));
}

/**
 * A personal brain keeps history of Markdown only (N5), outside the folders
 * the user excluded; attachments never make the history big. Its own skills
 * and commands are the exception: a script in a skill goes with it.
 */
export function personalExcludes(excluded: readonly string[]): string[] {
  const folders = [...ALWAYS_EXCLUDED_FOLDERS, ...excluded]
    .map((folder) => folder.replace(/^\/+|\/+$/g, ""))
    .filter((folder) => folder && !folder.includes(".."));
  return [
    "*", "!*/", "!*.md", ...PERSONAL_HARNESS_FOLDERS.map((folder) => `!/${folder}**`), ...[...new Set(folders)].map((folder) => `/${folder.replace(/[\\*?[\]!#]/g, (char) => `\\${char}`)}/`),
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
