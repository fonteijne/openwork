import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { appendLog, renderIndexes } from "./okf.ts";
import { PERSONAL_BRAIN_TEMPLATE } from "./personal-brain-template.ts";
import { PROJECT_BRAIN_TEMPLATE } from "./project-brain-template.ts";
import { TEMPLATE_FILES } from "./template-files.ts";

/**
 * The brain templates.
 *
 * A new brain starts from a starter, a copy of a template repository bundled with the app
 * (scripts/pull-brain-template.ts): a project brain from the shared PARACODE starter in
 * `templates/project-brain/` (fonteijne/project-brain-template), the personal brain of the main
 * agent from `templates/personal-brain/` (fonteijne/bonzaiwork-brain). A starter's files are written
 * as they are: no placeholders, no OKF bundle. `legacyProject` gives the old team template instead
 * (BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0), `legacyPersonal` the old personal template
 * (BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0).
 *
 * The old personal and team templates (plan §6.1, §6.6, §6.7): `AGENTS.md` as the ICM entry,
 * `_meta/`, `_templates/`, an OKF bundle in `knowledge/` and `workflows/`.
 *
 * Writes only what is missing: an existing file is never replaced, an existing `AGENTS.md` gets
 * the routing added below it. Skills and commands are not part of a template: the app provides
 * the BonzaiWork-onderdelen to every project (harness.ts), the user's own live in the personal
 * brain under `.opencode/`.
 */
export type TemplateKind = "project" | "personal";

export type TemplateOptions = { legacyProject?: boolean; legacyPersonal?: boolean };

/** Where each kind's starter lives under templates/, and which repository it was pulled from. */
const STARTERS: Record<TemplateKind, { folder: string; source: { repository: string; commit: string } }> = {
  project: { folder: "project-brain/", source: PROJECT_BRAIN_TEMPLATE },
  personal: { folder: "personal-brain/", source: PERSONAL_BRAIN_TEMPLATE },
};

function usesStarter(kind: TemplateKind, options: TemplateOptions): boolean {
  return kind === "project" ? !options.legacyProject : !options.legacyPersonal;
}

/** Where each template file goes in a brain of this kind. */
export function templateTargets(kind: TemplateKind, options: TemplateOptions = {}): Map<string, string> {
  const targets = new Map<string, string>();
  const starter = STARTERS[kind].folder;
  for (const source of TEMPLATE_FILES.keys()) {
    if (usesStarter(kind, options)) {
      if (source.startsWith(starter)) targets.set(source.slice(starter.length), source);
      continue;
    }
    if (source.startsWith("common/")) targets.set(source.slice("common/".length), source);
    else if (source.startsWith(kind === "project" ? "team/" : "personal/")) targets.set(source.slice(source.indexOf("/") + 1), source);
  }
  return targets;
}

/** `<repository>@<commit>`: which starter a brain of this kind is set up from, for its first commit. */
export function brainTemplateLabel(kind: TemplateKind): string {
  const { repository, commit } = STARTERS[kind].source;
  const name = repository.replace(/\.git$/, "").split("/").filter(Boolean).at(-1) ?? `${kind}-brain-template`;
  return `${name}@${commit.slice(0, 12)}`;
}

/** `project-brain-template@<commit>`: which starter a project brain was set up from, for its first commit. */
export function projectBrainTemplateLabel(): string {
  return brainTemplateLabel("project");
}

/** The short commit in a first-commit label ("Sjabloon: project-brain-template@7466b05764d2"), if any. */
export function parseTemplateLabel(message: string): { name: string; commit: string } | null {
  const match = /^Sjabloon:\s*([\w.-]+)@([0-9a-f]{7,40})\s*$/m.exec(message);
  return match ? { name: match[1], commit: match[2] } : null;
}

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

const ROUTING_HEADING = "## Waar alles staat";

/** `template`: the starter a brain came from (null for the old personal and team templates). */
export type TemplateResult = { written: string[]; extendedAgents: boolean; template: string | null };

export async function applyTemplate(root: string, input: { kind: TemplateKind; name: string; description: string; now: Date } & TemplateOptions): Promise<TemplateResult> {
  if (usesStarter(input.kind, input)) return applyStarter(root, input.kind);
  const written: string[] = [];
  let extendedAgents = false;
  const values = { name: input.name.trim() || "Brein", description: input.description.trim() || "Waar dit brein over gaat en voor wie." };
  for (const [target, source] of templateTargets(input.kind, input)) {
    const content = fill(TEMPLATE_FILES.get(source) ?? "", values);
    const path = join(root, target);
    const existing = await readFile(path, "utf8").catch(() => null);
    if (existing !== null) {
      // An AGENTS.md of their own stays; the routing is added once below it.
      if (target === "AGENTS.md" && !existing.includes(ROUTING_HEADING)) {
        const routing = content.slice(content.indexOf(ROUTING_HEADING));
        await writeFile(path, `${existing.trimEnd()}\n\n${routing}`);
        extendedAgents = true;
      }
      continue;
    }
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
    written.push(target);
  }
  for (const folder of ["knowledge/references", "workflows"]) await mkdir(join(root, folder), { recursive: true });
  const logPath = join(root, "knowledge/log.md");
  if (!await stat(logPath).catch(() => null)) {
    await writeFile(logPath, appendLog(null, input.now.toISOString().slice(0, 10), [{ label: "Creation", title: "Kennis", link: "index.md", note: "brein ingericht" }]));
    written.push("knowledge/log.md");
  }
  for (const [path, content] of await renderIndexes(root)) {
    const target = join(root, path);
    if (await readFile(target, "utf8").catch(() => null) === content) continue;
    await writeFile(target, content);
    if (!written.includes(path)) written.push(path);
  }
  return { written: written.sort(), extendedAgents, template: null };
}

/**
 * A starter, file for file. An existing `AGENTS.md` stays and gets the starter's router below it
 * (once: its first line marks it), so the agent still finds the Registry and HARNESS.
 */
async function applyStarter(root: string, kind: TemplateKind): Promise<TemplateResult> {
  const written: string[] = [];
  let extendedAgents = false;
  for (const [target, source] of templateTargets(kind)) {
    const content = TEMPLATE_FILES.get(source) ?? "";
    const path = join(root, target);
    const existing = await readFile(path, "utf8").catch(() => null);
    if (existing !== null) {
      const marker = content.split("\n", 1)[0].trim();
      if (target === "AGENTS.md" && marker && !existing.includes(marker)) {
        await writeFile(path, `${existing.trimEnd()}\n\n${content}`);
        extendedAgents = true;
      }
      continue;
    }
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
    written.push(target);
  }
  return { written: written.sort(), extendedAgents, template: brainTemplateLabel(kind) };
}
