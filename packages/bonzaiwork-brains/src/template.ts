import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { appendLog, renderIndexes } from "./okf.ts";
import { isManagedSource } from "./managed.ts";
import { PROJECT_BRAIN_TEMPLATE } from "./project-brain-template.ts";
import { TEMPLATE_FILES } from "./template-files.ts";

/**
 * The brain templates.
 *
 * A project brain starts from the shared PARACODE starter in `templates/project-brain/`, a copy of
 * fonteijne/project-brain-template (scripts/pull-project-brain-template.ts). Its files are written
 * as they are: no placeholders, no OKF bundle. `legacyProject` gives the old team template instead
 * (BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0).
 *
 * The personal brain, and the old team template (plan §6.1, §6.6, §6.7): `AGENTS.md` as the ICM
 * entry, `_meta/`, `_templates/`, an OKF bundle in `knowledge/` and `workflows/`.
 *
 * Writes only what is missing: an existing file is never replaced, an existing `AGENTS.md` gets
 * the routing added below it. The skills and commands are not part of a brain: the app ships them
 * to every project (managed.ts). `skills: true` is the old behaviour, a copy in the brain itself.
 */
export type TemplateKind = "project" | "personal";

export type TemplateOptions = { skills?: boolean; legacyProject?: boolean };

const PROJECT_BRAIN = "project-brain/";

function usesProjectBrain(kind: TemplateKind, options: TemplateOptions): boolean {
  return kind === "project" && !options.legacyProject;
}

/** Where each template file goes in a brain of this kind. */
export function templateTargets(kind: TemplateKind, options: TemplateOptions = {}): Map<string, string> {
  const targets = new Map<string, string>();
  for (const source of TEMPLATE_FILES.keys()) {
    if (usesProjectBrain(kind, options)) {
      if (source.startsWith(PROJECT_BRAIN)) targets.set(source.slice(PROJECT_BRAIN.length), source);
      continue;
    }
    if (!options.skills && isManagedSource(source)) continue;
    if (source.startsWith("common/")) targets.set(source.slice("common/".length), source);
    else if (source.startsWith(kind === "project" ? "team/" : "personal/")) targets.set(source.slice(source.indexOf("/") + 1), source);
    else if (source.startsWith("vendor/")) targets.set(`.opencode/skills/${source.slice("vendor/".length)}`, source);
  }
  return targets;
}

/** `project-brain-template@<commit>`: which starter a project brain was set up from, for its first commit. */
export function projectBrainTemplateLabel(): string {
  const name = PROJECT_BRAIN_TEMPLATE.repository.replace(/\.git$/, "").split("/").filter(Boolean).at(-1) ?? "project-brain-template";
  return `${name}@${PROJECT_BRAIN_TEMPLATE.commit.slice(0, 12)}`;
}

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

const ROUTING_HEADING = "## Waar alles staat";

/** `template`: the starter a project brain came from (null for the personal and the old team template). */
export type TemplateResult = { written: string[]; extendedAgents: boolean; template: string | null };

export async function applyTemplate(root: string, input: { kind: TemplateKind; name: string; description: string; now: Date } & TemplateOptions): Promise<TemplateResult> {
  if (usesProjectBrain(input.kind, input)) return applyProjectBrain(root);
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
 * The PARACODE starter, file for file. An existing `AGENTS.md` stays and gets the starter's router
 * below it (once: its first line marks it), so the agent still finds the Registry and HARNESS.
 */
async function applyProjectBrain(root: string): Promise<TemplateResult> {
  const written: string[] = [];
  let extendedAgents = false;
  for (const [target, source] of templateTargets("project")) {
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
  return { written: written.sort(), extendedAgents, template: projectBrainTemplateLabel() };
}
