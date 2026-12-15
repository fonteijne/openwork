import { PROJECTS_FOLDER } from "./project-folder.ts";

/**
 * What BonzaiWork keeps out of a brain's history and how (plan §4.1, §5.1.1). Nothing here decides
 * what loads in the engine any more: a project's shared layer is checked out whole, and only its
 * text reaches the werkmap through the context layer (context-layer.ts; delen-op-verzoek fase 4).
 */

/**
 * A name that git's patterns cannot hold for certain (a newline, or white space at the end of a
 * part, which git trims from patterns): never an excluded folder, never in a template.
 */
export function unsafePath(path: string): boolean {
  return /[\r\n]/.test(path) || path.split("/").some((part) => /[ \t]$/.test(part));
}

/** A command template runs shell without asking when it contains !`…` (fase 0 §6.2). */
export function commandRunsShell(content: string): boolean {
  return /!`[^`]+`/.test(content);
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
    // The link to a project's shared layer (context-layer.ts, `SHARED_LINK`) directly in a werkmap: no `/` at the
    // end, so it is out both as a link and as a folder (if Git for Windows sees the junction as one).
    `/${PROJECTS_FOLDER}/*/_gedeeld`,
  ];
}

export function withLocalExcludes(current: string, extra: readonly string[] = []): string {
  const start = current.indexOf(EXCLUDE_START);
  const end = current.indexOf(EXCLUDE_END);
  const before = start >= 0 && end > start ? current.slice(0, start) + current.slice(end + EXCLUDE_END.length).replace(/^\n/, "") : current;
  const base = before.trimEnd();
  return `${base ? `${base}\n` : ""}${EXCLUDE_START}\n${[...extra, ...LOCAL_EXCLUDES].join("\n")}\n${EXCLUDE_END}\n`;
}
