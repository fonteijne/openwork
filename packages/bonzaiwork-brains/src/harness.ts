import { mkdir, open, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { brainPaths, HARNESS_VERSION, harnessItems, isTeamHarnessItem, type HarnessItemKind } from "@bonzaiwork/harness";

import { frontmatter, headFields, othersText } from "./trust.ts";

/**
 * The BonzaiWork-onderdelen (docs/bonzaiwork/brein-harnas-plan.md §1.3, fase 4 PR A): the
 * shipped skills, commands and agent, plus the user's own skills and commands
 * from the personal brain, composed into what the engine's config folder
 * holds for every project. A later source wins a name clash (project > own >
 * BonzaiWork; the project's skill wins inside the engine, fase 0 §5).
 */
export type HarnessSource = "bundled" | "personal";

export type HarnessView = {
  kind: HarnessItemKind;
  name: string;
  source: HarnessSource;
  version: string | null;
  description: string;
  /** Folder (skill) or file (command, agent) on disk. */
  path: string;
};

export type ComposedHarness = {
  version: string;
  items: HarnessView[];
  /** Skill name → folder to link into `<OPENCODE_CONFIG_DIR>/skills/<name>`. */
  skills: Record<string, string>;
  /** Command name → file content for `<OPENCODE_CONFIG_DIR>/command/<name>.md` (a copy: fase 0 E4). */
  commands: Record<string, string>;
  /** Agent name → file content for `<OPENCODE_CONFIG_DIR>/agent/<name>.md`. */
  agents: Record<string, string>;
};

/**
 * The description in a head, read the way it is written (`skillFile`) and the way the engine reads it:
 * as YAML (ronde 5, U4). A head that is no valid YAML (`description: Doel: weekoverzicht maken`, written
 * before U4) is read as before, from the line itself (X2).
 */
function frontmatterDescription(content: string): string {
  const fields = headFields(frontmatter(content));
  if (fields) return typeof fields.description === "string" ? fields.description : "";
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content);
  const line = match?.[1].split(/\r?\n/).find((entry) => entry.startsWith("description:"));
  return line ? line.slice("description:".length).trim().replace(/^["']|["']$/g, "") : "";
}

const TEXT_PROBE = 8 * 1024;

/** A text file: no NUL in its first 8 KiB (a script in a skill is text; an image is not). */
export async function isTextFile(path: string): Promise<boolean> {
  const info = await stat(path).catch(() => null);
  if (!info?.isFile()) return false;
  const handle = await open(path, "r");
  try {
    const buffer = Buffer.alloc(Math.min(TEXT_PROBE, info.size));
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return !buffer.subarray(0, bytesRead).includes(0);
  } finally {
    await handle.close();
  }
}

/** Skills and commands in a folder laid out like the harness: `skills/<name>/SKILL.md`, `commands/<name>.md`. */
async function folderItems(base: { skills: string; commands: string }, source: HarnessSource, version: string | null): Promise<HarnessView[]> {
  const items: HarnessView[] = [];
  for (const entry of await readdir(base.skills, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory()) continue;
    const skill = await readFile(join(base.skills, entry.name, "SKILL.md"), "utf8").catch(() => null);
    if (skill === null) continue;
    items.push({ kind: "skill", name: entry.name, source, version, description: frontmatterDescription(skill), path: join(base.skills, entry.name) });
  }
  for (const entry of await readdir(base.commands, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const content = await readFile(join(base.commands, entry.name), "utf8").catch(() => null);
    if (content === null) continue;
    items.push({ kind: "command", name: entry.name.slice(0, -3), source, version, description: frontmatterDescription(content), path: join(base.commands, entry.name) });
  }
  return items;
}

/**
 * The user's own skills and commands in the personal brain (`.opencode/skills/<name>/SKILL.md`,
 * `.opencode/commands/<name>.md`), on this device only; never agents (a chat could write one that
 * then runs everywhere).
 */
export function personalItems(personalRoot: string): Promise<HarnessView[]> {
  return folderItems({ skills: join(personalRoot, ".opencode", "skills"), commands: join(personalRoot, ".opencode", "commands") }, "personal", null);
}

/**
 * Writes the shipped harness to `<state>/harness/<version>/` (only what differs)
 * and removes older versions, so a skill junction always points at a real
 * folder of exactly this version.
 */
export async function materializeHarness(stateDirectory: string, teamKnowledge = true): Promise<string> {
  const base = join(stateDirectory, "harness");
  const target = join(base, HARNESS_VERSION);
  for (const item of harnessItems()) {
    if (item.kind === "template") continue;
    const paths = brainPaths(item);
    for (const [path, content] of item.files) {
      const inside = paths.get(path)?.replace(/^\.opencode\//, "") ?? "";
      const file = join(target, inside);
      if (!teamKnowledge && isTeamHarnessItem(item)) {
        await rm(file, { force: true });
        continue;
      }
      if (await readFile(file, "utf8").catch(() => null) === content) continue;
      await mkdir(dirname(file), { recursive: true, mode: 0o700 });
      await writeFile(file, content, { mode: 0o600 });
    }
  }
  for (const entry of await readdir(base, { withFileTypes: true }).catch(() => [])) {
    if (entry.isDirectory() && entry.name !== HARNESS_VERSION) await rm(join(base, entry.name), { recursive: true, force: true }).catch(() => undefined);
  }
  return target;
}

/** The bundled agent "Agent" with the personal brain's `SOUL.md` as its prompt: the frontmatter stays ours (name, tools), the words are the user's. */
export function withSoul(agent: string, soul: string | null): string {
  if (!soul?.trim()) return agent;
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(agent);
  return `${match ? match[0].trimEnd() : "---\n---"}\n\n${soul.trim()}\n`;
}

/**
 * What of the user's own skills and commands (`personalItems`) the server gives the engine: links
 * for the skills, the text of the commands. Nothing when the engine finds the personal brain itself
 * because every chat runs in it or below it (`engineFindsPersonal`, delen-op-verzoek fase 4): the one
 * place of that rule, with the harness and without it.
 */
export async function personalGiven(items: readonly HarnessView[], personalByEngine: boolean, texts: ReadonlyMap<string, string> = new Map()): Promise<{ skills: Record<string, string>; commands: Record<string, string> }> {
  const skills: Record<string, string> = {};
  const commands: Record<string, string> = {};
  if (personalByEngine) return { skills, commands };
  for (const item of items) {
    if (item.kind === "skill") skills[item.name] = item.path;
    else if (item.kind === "command") commands[item.name] = texts.get(item.path) ?? await readFile(item.path, "utf8").catch(() => "");
  }
  return { skills, commands };
}

/**
 * The user's own command that the server does not give the engine (fase 8, M1): one under the name of a shipped command,
 * in any letters (also a second name such as `share`), which would stand in for `/delen` in every project; and one that
 * does not pass the check for text of the team (`othersText`: a shell call, a reference to a file, a config variable).
 */
const ownRefused = (name: string, text: string, shipped: ReadonlySet<string>): boolean => shipped.has(name.toLowerCase()) || othersText(text) !== null;

/**
 * Bundled items, then the user's own: a later source wins a name clash, except where the server gives the user's own
 * commands and refuses one (`ownRefused`). `personalByEngine`: the engine finds the personal brain's own skills and
 * commands itself, because every chat runs in it or below it (`engineFindsPersonal`, delen-op-verzoek fase 4), and runs
 * them whatever the server does (context-layer-probe C7): they are listed in `items` as they are, a bundled item of the
 * same name makes way, and they are not linked or copied a second time.
 */
export async function composeHarness(input: { stateDirectory: string; personalRoot: string | null; soul?: string | null; personalByEngine?: boolean; teamKnowledge?: boolean }): Promise<ComposedHarness> {
  const root = await materializeHarness(input.stateDirectory, input.teamKnowledge);
  const items: HarnessView[] = [];
  const skills: Record<string, string> = {};
  const commands: Record<string, string> = {};
  const agents: Record<string, string> = {};
  for (const item of harnessItems()) {
    if (item.kind === "template" || (input.teamKnowledge === false && isTeamHarnessItem(item))) continue;
    const path = item.kind === "skill" ? join(root, "skills", item.name) : join(root, item.kind === "command" ? "commands" : "agents", `${item.name}.md`);
    items.push({ kind: item.kind, name: item.name, source: "bundled", version: HARNESS_VERSION, description: item.description, path });
    if (item.kind === "skill") skills[item.name] = path;
    else if (item.kind === "command") commands[item.name] = item.files.get(`${item.name}.md`) ?? "";
    else agents[item.name] = withSoul(item.files.get(`${item.name}.md`) ?? "", input.soul ?? null);
  }
  const byEngine = input.personalByEngine ?? false;
  const shipped = new Set(Object.keys(commands).map((name) => name.toLowerCase()));
  const found = input.personalRoot ? await personalItems(input.personalRoot) : [];
  const texts = new Map(await Promise.all(found.filter((item) => item.kind === "command").map(async (item): Promise<[string, string]> => [item.path, await readFile(item.path, "utf8").catch(() => "")])));
  // Where the engine finds the personal brain itself, it runs the user's own command whatever the server does
  // (context-layer-probe C7): the list says so. Elsewhere only what the server may give counts (`ownRefused`).
  const own = found.filter((item) => (input.teamKnowledge !== false || !isTeamHarnessItem(item))
    && (byEngine || item.kind !== "command" || !ownRefused(item.name, texts.get(item.path) ?? "", shipped)));
  for (const view of own) {
    const index = items.findIndex((item) => item.kind === view.kind && item.name === view.name);
    if (index >= 0) items.splice(index, 1);
    items.push(view);
    if (view.kind === "skill") delete skills[view.name];
    else if (view.kind === "command") delete commands[view.name];
  }
  const given = await personalGiven(own, byEngine, texts);
  Object.assign(skills, given.skills);
  Object.assign(commands, given.commands);
  items.sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
  return { version: HARNESS_VERSION, items, skills, commands, agents };
}
