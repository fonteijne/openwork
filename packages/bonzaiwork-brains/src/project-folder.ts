import { lstat, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";

import { projectFolderName, sameFolderName } from "@bonzaiwork/policy";

import { templateTargets } from "./template.ts";
import { TEMPLATE_FILES } from "./template-files.ts";

/**
 * The werkmap of a project (delen-op-verzoek fase 3, contract B1, B2, B4): a folder in the personal
 * brain, `<personal>/10 Projects/<folder>/`, with its hub `<folder>/<folder>.md` and a line in
 * `_system/Index.md`. Every step only adds what is missing, so a second call (after a first that
 * broke off, or for a hub the user made in Obsidian) goes on where it is and makes nothing twice.
 * Recording it in the personal brain's history is the caller's (server-hooks.ts).
 */
export const PROJECTS_FOLDER = "10 Projects";

const HUB_TEMPLATE = "_system/templates/Project.md";
const INDEX = "_system/Index.md";

export type ProjectFolderInput = {
  /** The personal brain's folder. */
  personalRoot: string;
  name: string;
  description?: string | null;
  /** The project's fixed instructions: `AGENTS.md` in the werkmap, only when it is not there yet. */
  instructions?: string | null;
  /** True when a workspace hangs on this folder already (`comparablePath`). */
  taken(folderPath: string): boolean;
  /** "YYYY-MM-DD" for the hub's dates, in the server's time zone. */
  today: string;
};

export type ProjectFolderResult =
  | { ok: true; folderPath: string; folderName: string; written: string[] }
  | { ok: false; code: "invalid_name" | "name_too_long" | "project_exists" };

/** Today as "YYYY-MM-DD" in a time zone. */
export function dateIn(timezone: string, now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** The first non-empty line of a description, or null. */
function firstLine(description: string | null | undefined): string | null {
  return description?.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? null;
}

/**
 * The hub from the personal brain's own `_system/templates/Project.md`, else the bundled one. Only the
 * date, the title and an empty summary are filled in; any other Templater code stays as it is.
 */
export async function hubContent(personalRoot: string, folderName: string, description: string | null | undefined, today: string): Promise<string> {
  const bundled = TEMPLATE_FILES.get(templateTargets("personal").get(HUB_TEMPLATE) ?? "") ?? "";
  const template = await readFile(join(personalRoot, HUB_TEMPLATE), "utf8").catch(() => bundled);
  const summary = firstLine(description);
  // Functions as replacements: a `$` in the name or the summary is never a pattern.
  const filled = template
    .replace(/<%\s*tp\.date\.now\(\s*["']YYYY-MM-DD["']\s*\)\s*%>/g, () => today)
    .replace(/<%\s*tp\.file\.title\s*%>/g, () => folderName);
  // A JSON string is a valid YAML double-quoted scalar.
  return summary ? filled.replace(/^summary: ""[ \t]*$/m, () => `summary: ${JSON.stringify(summary)}`) : filled;
}

/** A link in the Index to this project: `[[Acme]]`, or a path to its folder or hub in 10 Projects (`[[10 Projects/Acme/Acme|Acme]]`). */
function linksToProject(target: string, folderName: string): boolean {
  const parts = target.split("/").map((part) => part.trim()).filter(Boolean);
  // A path relative to `_system/` (`[[../10 Projects/Acme]]`, `[[./10 Projects/Acme]]`): `.` and `..` at its start do not count.
  const start = parts.findIndex((part) => part !== "." && part !== "..");
  const [first = "", ...rest] = start < 0 ? [] : parts.slice(start);
  if (!rest.length) return sameFolderName(first, folderName);
  // A path elsewhere (`[[20 Areas/Marketing]]`) is another note with the same name.
  return sameFolderName(first, PROJECTS_FOLDER) && rest.length <= 2 && rest.every((part) => sameFolderName(part, folderName));
}

/** `- [[<folder>]]` under `## Projects` (added when the heading is missing); nothing when a link to the folder is there. */
export function withIndexLine(index: string, folderName: string, description: string | null | undefined): string | null {
  const linked = [...index.matchAll(/\[\[([^\]|#]+)[\]|#]/g)].some((match) => linksToProject(match[1] ?? "", folderName));
  if (linked) return null;
  const summary = firstLine(description);
  const line = `- [[${folderName}]]${summary ? ` — ${summary}` : ""}`;
  const lines = index.replace(/\s+$/, "").split("\n");
  const heading = lines.findIndex((entry) => /^##\s+Projects\s*$/.test(entry));
  if (heading < 0) return `${lines.join("\n")}\n\n## Projects\n\n${line}\n`;
  // After the last line of the section that is not empty, else right below the heading.
  let end = heading + 1;
  while (end < lines.length && !/^#{1,2}\s/.test(lines[end] ?? "")) end += 1;
  let last = end - 1;
  while (last > heading && !(lines[last] ?? "").trim()) last -= 1;
  const insert = last === heading ? ["", line] : [line];
  const next = [...lines.slice(0, last + 1), ...insert, ...lines.slice(last + 1)];
  // A blank line between the list and the next heading.
  const at = last + 1 + insert.length;
  if (at < next.length && (next[at] ?? "").trim()) next.splice(at, 0, "");
  return `${next.join("\n")}\n`;
}

/**
 * One werkmap at a time in this process: two requests together would each read `_system/Index.md`
 * and the second write would lose the first one's line.
 */
let queue: Promise<unknown> = Promise.resolve();

export function makeProjectFolder(input: ProjectFolderInput): Promise<ProjectFolderResult> {
  const next = queue.then(() => makeNow(input));
  queue = next.catch(() => undefined);
  return next;
}

async function makeNow(input: ProjectFolderInput): Promise<ProjectFolderResult> {
  const named = projectFolderName(input.name);
  if (!named.ok) return { ok: false, code: named.reason === "too_long" ? "name_too_long" : "invalid_name" };
  // The personal brain's own name ("Mijn agent") is taken: a second one in its 10 Projects would be
  // a project the app shows with the same title.
  if (sameFolderName(named.folderName, basename(input.personalRoot))) return { ok: false, code: "project_exists" };
  const projects = join(input.personalRoot, PROJECTS_FOLDER);
  // An existing folder of the same name is the project's, with its own spelling (B4).
  const entries = await readdir(projects, { withFileTypes: true }).catch(() => []);
  const existing = entries.find((entry) => sameFolderName(entry.name, named.folderName));
  const folderName = existing?.name ?? named.folderName;
  const folderPath = join(projects, folderName);
  // Something that is not a real folder (a link, a file) is never followed or replaced: that could
  // write outside the brain.
  if (existing && !(await lstat(folderPath).catch(() => null))?.isDirectory()) return { ok: false, code: "project_exists" };
  if (input.taken(folderPath)) return { ok: false, code: "project_exists" };
  await mkdir(folderPath, { recursive: true });
  const written: string[] = [];

  const inFolder = await readdir(folderPath).catch((): string[] => []);
  const hasHub = inFolder.some((entry) => sameFolderName(entry, `${folderName}.md`));
  if (!hasHub) {
    await writeFile(join(folderPath, `${folderName}.md`), await hubContent(input.personalRoot, folderName, input.description, input.today));
    written.push(`${PROJECTS_FOLDER}/${folderName}/${folderName}.md`);
  }

  const index = await readFile(join(input.personalRoot, INDEX), "utf8").catch(() => null);
  const nextIndex = index === null ? null : withIndexLine(index, folderName, input.description);
  if (nextIndex !== null) {
    await writeFile(join(input.personalRoot, INDEX), nextIndex);
    written.push(INDEX);
  }

  const instructions = input.instructions?.trim();
  if (instructions && !inFolder.some((entry) => sameFolderName(entry, "AGENTS.md"))) {
    await writeFile(join(folderPath, "AGENTS.md"), `${instructions}\n`);
    written.push(`${PROJECTS_FOLDER}/${folderName}/AGENTS.md`);
  }
  return { ok: true, folderPath, folderName, written };
}
