import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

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
 * as they are: no placeholders.
 *
 * Writes only what is missing: an existing file is never replaced, an existing `AGENTS.md` gets
 * the starter's router added below it. Skills and commands are not part of a template: the app provides
 * the BonzaiWork-onderdelen to every project (harness.ts), the user's own live in the personal
 * brain under `.opencode/`.
 */
export type TemplateKind = "project" | "personal";

/** Where each kind's starter lives under templates/, and which repository it was pulled from. */
const STARTERS: Record<TemplateKind, { folder: string; source: { repository: string; commit: string } }> = {
  project: { folder: "project-brain/", source: PROJECT_BRAIN_TEMPLATE },
  personal: { folder: "personal-brain/", source: PERSONAL_BRAIN_TEMPLATE },
};

/** Where each template file goes in a brain of this kind. */
export function templateTargets(kind: TemplateKind): Map<string, string> {
  const targets = new Map<string, string>();
  const starter = STARTERS[kind].folder;
  for (const source of TEMPLATE_FILES.keys()) {
    if (source.startsWith(starter)) targets.set(source.slice(starter.length), source);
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

/** `template`: the starter a brain came from, for its first commit. */
export type TemplateResult = { written: string[]; extendedAgents: boolean; template: string };

/**
 * A starter, file for file. An existing `AGENTS.md` stays and gets the starter's router below it
 * (once: its first line marks it), so the agent still finds the Registry and HARNESS.
 */
export async function applyTemplate(root: string, kind: TemplateKind): Promise<TemplateResult> {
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
