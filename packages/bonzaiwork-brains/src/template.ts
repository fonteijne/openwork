import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { AGENT_BRAIN_TEMPLATE } from "./agent-brain-template.ts";
import { appendLog, renderIndexes } from "./okf.ts";
import { PROJECT_BRAIN_TEMPLATE } from "./project-brain-template.ts";
import { TEMPLATE_FILES } from "./template-files.ts";
import type { BrainTemplateTarget } from "./template-items.ts";

/**
 * The brain templates.
 *
 * A project brain starts from the shared PARACODE starter in `templates/project-brain/`, a copy of
 * fonteijne/project-brain-template; the personal brain (Mijn agent) from `templates/agent-brain/`, a
 * copy of fonteijne/bonzaiwork-brain (scripts/pull-brain-template.ts). Their files are written as
 * they are: no placeholders, no OKF bundle, no skill copies (the app provides the BonzaiWork-
 * onderdelen to every project). `legacy` gives the old templates instead
 * (BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0): `AGENTS.md` as the ICM entry, `_meta/`, `_templates/`, an
 * OKF bundle in `knowledge/` and `workflows/`, and the OKF skills and commands as copies.
 *
 * Writes only what is missing: an existing file is never replaced, an existing `AGENTS.md` gets
 * the routing added below it.
 */
export type TemplateKind = "project" | "personal";

export type TemplateOptions = { legacy?: boolean };

const STARTERS: Record<TemplateKind, { target: BrainTemplateTarget; source: { repository: string; commit: string } }> = {
  project: { target: "project-brain", source: PROJECT_BRAIN_TEMPLATE },
  personal: { target: "agent-brain", source: AGENT_BRAIN_TEMPLATE },
};

/** Which starter a brain of this kind gets: null for the old templates. */
export function starterFor(kind: TemplateKind, options: TemplateOptions = {}): BrainTemplateTarget | null {
  return options.legacy ? null : STARTERS[kind].target;
}

/** Where each template file goes in a brain of this kind. */
export function templateTargets(kind: TemplateKind, options: TemplateOptions = {}): Map<string, string> {
  const targets = new Map<string, string>();
  const starter = starterFor(kind, options);
  for (const source of TEMPLATE_FILES.keys()) {
    if (starter) {
      if (source.startsWith(`${starter}/`)) targets.set(source.slice(starter.length + 1), source);
      continue;
    }
    if (source.startsWith("common/")) targets.set(source.slice("common/".length), source);
    else if (source.startsWith(kind === "project" ? "team/" : "personal/")) targets.set(source.slice(source.indexOf("/") + 1), source);
    else if (source.startsWith("vendor/")) targets.set(`.opencode/skills/${source.slice("vendor/".length)}`, source);
  }
  return targets;
}

/** `<repository>@<commit>`: which starter a brain was set up from, for its first commit. */
export function templateLabel(target: BrainTemplateTarget): string {
  const source = target === "project-brain" ? PROJECT_BRAIN_TEMPLATE : AGENT_BRAIN_TEMPLATE;
  const name = source.repository.replace(/\.git$/, "").split("/").filter(Boolean).at(-1) ?? target;
  return `${name}@${source.commit.slice(0, 12)}`;
}

export const projectBrainTemplateLabel = (): string => templateLabel("project-brain");
export const agentBrainTemplateLabel = (): string => templateLabel("agent-brain");

/** The short commit in a first-commit label ("Sjabloon: project-brain-template@7466b05764d2"), if any. */
export function parseTemplateLabel(message: string): { name: string; commit: string } | null {
  const match = /^Sjabloon:\s*([\w.-]+)@([0-9a-f]{7,40})\s*$/m.exec(message);
  return match ? { name: match[1], commit: match[2] } : null;
}

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}

const ROUTING_HEADING = "## Waar alles staat";

/** `template`: the starter the brain came from (null for the old templates). */
export type TemplateResult = { written: string[]; extendedAgents: boolean; template: string | null };

export async function applyTemplate(root: string, input: { kind: TemplateKind; name: string; description: string; now: Date } & TemplateOptions): Promise<TemplateResult> {
  const starter = starterFor(input.kind, input);
  if (starter) return applyStarter(root, input.kind, starter);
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
 * A PARACODE starter, file for file. An existing `AGENTS.md` stays and gets the starter's router
 * below it (once: its first line marks it), so the agent still finds the Registry and HARNESS.
 */
async function applyStarter(root: string, kind: TemplateKind, starter: BrainTemplateTarget): Promise<TemplateResult> {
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
  return { written: written.sort(), extendedAgents, template: templateLabel(starter) };
}
