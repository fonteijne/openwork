import { randomBytes } from "node:crypto";
import { lstat, readdir, readFile, readlink, realpath, rename, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { resolveWorkspaceOpencodeConfigPath } from "@openwork/paths";
// The ESM build: bundled with `bun build --target node` (server-hooks.js), the package's UMD main loses `./impl/*`.
import { applyEdits, modify, parse, type ParseError } from "jsonc-parser/lib/esm/main.js";
import { parse as parseYaml } from "yaml";

import { comparablePath, folderContains } from "./brain-activity.ts";
import type { Git } from "./git.ts";
import { commandReferences, commandRunsShell, configVariable } from "./trust.ts";

/**
 * The context layer of a project (delen-op-verzoek fase 4): a chat in a project's werkmap reads the
 * project's shared layer (the clone in `<stateDir>/shared/<id>`) as plain files through one link,
 * `_gedeeld`, and gets the team's instructions, skills and commands through three keys in the
 * werkmap's config. Only what is made of text gets in (`textOnlySkill`, `textOnlyCommand`); the
 * team's agents, plugins and config never do. The AI is kept from writing there by engine rules
 * (`BASE_ENGINE_POLICIES`); the server never writes in the clone through the link.
 */

/** The limits of "only what is made of text" (K2, D13), in one place. */
export const CONTEXT_LAYER_LIMITS = {
  /** A skill's subfolders go at most this many levels deep (`<skill>/a/b/c/x.md`). */
  skillDepth: 3,
  /** Files in one skill, all together. */
  skillFiles: 20,
  /** Bytes of one skill, all files together. */
  skillBytes: 256 * 1024,
  /** Bytes of one command file. */
  commandBytes: 64 * 1024,
  /** Bytes of the team's `AGENTS.md`: larger, and it is not given as instructions. */
  instructionsBytes: 64 * 1024,
  /** Skills of one layer: more are skipped, always the same ones (by folder, then by name). */
  skills: 50,
  /** Commands of one layer, the same way. */
  commands: 50,
  /** Files the route `GET /bonzaiwork/brains/:workspaceId/files` lists at most. */
  listedFiles: 1000,
} as const;

/** The name rule of a skill or command: the team's here, the user's own in server-hooks.ts (as the junctions in downstream-hooks.ts). */
export const ITEM_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

export type SkipReason = "name" | "name_taken" | "link" | "not_text" | "runs_shell" | "reference" | "config_variable" | "too_large" | "too_many" | "no_skill_md";
export type SkippedItem = { kind: "skill" | "command"; name: string; reason: SkipReason };

export type ContextLayerResult = {
  /** linked: `_gedeeld` points at the clone and the config names what passed K2. unlinked: nothing of ours is left. blocked: something of the user's is in the way. */
  state: "linked" | "unlinked" | "blocked";
  /** What is in the way: the user's own `_gedeeld` (not a link to a clone), or a config that is not valid JSONC. */
  blockedBy: "link_taken" | "config_invalid" | null;
  skills: string[];
  commands: string[];
  skipped: SkippedItem[];
};

type Log = (level: "info" | "warn", message: string, fields?: Record<string, unknown>) => void;

/** On Windows a junction: it needs no rights. Elsewhere Node ignores the type and makes a symlink to a folder. */
export function linkType(platform: NodeJS.Platform): "junction" | "dir" {
  return platform === "win32" ? "junction" : "dir";
}

/** A command in the werkmap's config (engine v2 `commands`): the text after the frontmatter, and its description. */
export type ConfigCommand = { template: string; description?: string };

type Wanted = { instructions: string[]; skills: string[]; commands: Record<string, ConfigCommand> };
const NOTHING: Wanted = { instructions: [], skills: [], commands: {} };

/** An entry of `instructions` or `skills` that is ours: a path through `_gedeeld`. */
const ours = (entry: unknown): boolean => typeof entry === "string" && (entry.startsWith(`${SHARED_FOLDER}/`) || entry.startsWith(`${SHARED_FOLDER}\\`));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * A link of ours: `path` is a link (a junction on Windows) whose target lies in `folder` (also one
 * that points nowhere any more). `folder` is `<stateDir>/shared` for any of ours, or one clone. The
 * only place that knows what our link looks like: making, replacing and removing it all ask here.
 */
export async function linkInto(path: string, folder: string, platform: NodeJS.Platform): Promise<boolean> {
  if (!(await lstat(path).catch(() => null))?.isSymbolicLink()) return false;
  const target = await readlink(path).catch(() => null);
  if (target === null) return false;
  // A junction can read back as `\\?\C:\…`.
  const absolute = resolve(dirname(path), target.replace(/^\\\\\?\\/, ""));
  const roots = [folder, await realpath(folder).catch(() => folder)];
  return roots.some((root) => folderContains(root, absolute, platform));
}

/**
 * `_gedeeld` in the werkmap points at the clone. A link of ours to something else (an old clone, or
 * one that points nowhere) is replaced; anything else is the user's and stays as it is ("taken").
 * Removing goes with `unlink` only, never recursively: nothing behind the link is touched.
 */
async function ensureLink(link: string, clone: string, realClone: string, sharedRoot: string, platform: NodeJS.Platform): Promise<"ok" | "taken"> {
  const info = await lstat(link).catch(() => null);
  if (info?.isSymbolicLink()) {
    const real = await realpath(link).catch(() => null);
    if (real && comparablePath(real, platform) === comparablePath(realClone, platform)) return "ok";
    if (!(await linkInto(link, sharedRoot, platform))) return "taken";
    await unlink(link);
  } else if (info) {
    return "taken";
  }
  await symlink(clone, link, linkType(platform));
  return "ok";
}

/** Without a layer: our link goes (with `unlink`); a folder or a link of the user's stays. */
async function removeLink(link: string, sharedRoot: string, platform: NodeJS.Platform): Promise<void> {
  if (await linkInto(link, sharedRoot, platform)) await unlink(link);
}

/** A regular folder (not a link): the clone's `.opencode/skills` and the like. */
async function realFolder(path: string): Promise<boolean> {
  const info = await lstat(path).catch(() => null);
  return Boolean(info?.isDirectory());
}

/** Text: no NUL byte (as `isTextFile` in harness.ts). */
const isText = (content: Buffer): boolean => !content.includes(0);

/**
 * K2 for one skill folder `<clone>/.opencode/skills/<name>/`: `SKILL.md` directly in it, only regular
 * folders and files (no link anywhere), every file Markdown, text and without a shell call
 * (`commandRunsShell`), within the limits, and a `name:` in the head of `SKILL.md` that is missing
 * or the folder's name (V5). One file that fails keeps the whole skill out. The caller checks the
 * folder's name.
 */
async function textOnlySkill(folder: string, name: string): Promise<SkipReason | null> {
  const self = await lstat(folder).catch(() => null);
  if (!self || self.isSymbolicLink()) return "link";
  if (!self.isDirectory()) return "no_skill_md";
  const skill = await lstat(join(folder, "SKILL.md")).catch(() => null);
  if (skill?.isSymbolicLink()) return "link";
  if (!skill?.isFile()) return "no_skill_md";
  let files = 0;
  let bytes = 0;
  async function walk(dir: string, depth: number): Promise<SkipReason | null> {
    const names = (await readdir(dir)).sort();
    for (const name of names) {
      const path = join(dir, name);
      const info = await lstat(path);
      if (info.isSymbolicLink()) return "link";
      if (info.isDirectory()) {
        if (depth + 1 > CONTEXT_LAYER_LIMITS.skillDepth) return "too_large";
        const inner = await walk(path, depth + 1);
        if (inner) return inner;
        continue;
      }
      if (!info.isFile()) return "not_text";
      files += 1;
      bytes += info.size;
      if (files > CONTEXT_LAYER_LIMITS.skillFiles || bytes > CONTEXT_LAYER_LIMITS.skillBytes) return "too_large";
      if (!/\.md$/i.test(name)) return "not_text";
      const content = await readFile(path);
      if (!isText(content)) return "not_text";
      if (commandRunsShell(content.toString("utf8"))) return "runs_shell";
    }
    return null;
  }
  const problem = await walk(folder, 0);
  if (problem) return problem;
  // The engine may take the name from the head: another name could stand in for a skill or command of the app's or the user's.
  const { head } = splitFrontmatter(await readFile(join(folder, "SKILL.md"), "utf8"));
  return head === null || (head.name !== undefined && head.name !== name) ? "name" : null;
}

/** Head and body of a Markdown file. `head` is empty without a head, null for one that is not a YAML mapping. */
function splitFrontmatter(content: string): { head: Record<string, unknown> | null; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(content);
  if (!match) return { head: {}, body: content };
  let head: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = parseYaml(match[1]);
    head = parsed === null || parsed === undefined ? {} : isRecord(parsed) ? parsed : null;
  } catch {
    head = null;
  }
  return { head, body: content.slice(match[0].length) };
}

/**
 * K2 for one command file `<clone>/.opencode/commands/<name>.md`: a regular file (no link), text,
 * within the limit, without a shell call (`commandRunsShell`) and without a reference to a file or
 * an agent (`commandReferences`) and without `{env:…}` or `{file:…}`, which the engine fills in when
 * it loads the config (`configVariable`), in the file and in its description. What passes is the command for the config: the text after
 * the frontmatter and its description; `agent`, `model` and `subtask` are never taken over.
 */
async function textOnlyCommand(file: string): Promise<{ ok: true; command: ConfigCommand } | { ok: false; reason: SkipReason }> {
  const info = await lstat(file).catch(() => null);
  if (!info || info.isSymbolicLink()) return { ok: false, reason: "link" };
  if (!info.isFile()) return { ok: false, reason: "not_text" };
  if (info.size > CONTEXT_LAYER_LIMITS.commandBytes) return { ok: false, reason: "too_large" };
  const content = await readFile(file);
  if (!isText(content)) return { ok: false, reason: "not_text" };
  const text = content.toString("utf8");
  if (commandRunsShell(text)) return { ok: false, reason: "runs_shell" };
  const { head, body } = splitFrontmatter(text);
  const description = typeof head?.description === "string" ? head.description.replace(/\s+/g, " ").trim() || null : null;
  // The description as YAML reads it too: an escape there (`\x40`) is not in the file as it is.
  if (description !== null && commandRunsShell(description)) return { ok: false, reason: "runs_shell" };
  if (commandReferences(text) || (description !== null && commandReferences(description))) return { ok: false, reason: "reference" };
  if (configVariable(text) || (description !== null && configVariable(description))) return { ok: false, reason: "config_variable" };
  return { ok: true, command: { template: body.replace(/^(?:\r?\n)+/, ""), ...(description ? { description } : {}) } };
}

type Scan = { wanted: Wanted; skills: string[]; commands: string[]; skipped: SkippedItem[] };

/** What the clone brings that passes K2. Agents, plugins, config, `_tools/`, `.mcp.json`, `.claude/**` and `CLAUDE.md` are never looked at. */
async function scanClone(clone: string, reserved: ReadonlySet<string>, log: Log): Promise<Scan> {
  const skipped: SkippedItem[] = [];
  const skills = new Map<string, string>();
  const commands = new Map<string, ConfigCommand>();
  const dot = join(clone, ".opencode");
  const openDot = await realFolder(dot);
  if (!openDot && await lstat(dot).catch(() => null)) log("warn", "the shared layer's .opencode is not a folder; no skills or commands", {});

  for (const container of ["skills", "skill"]) {
    const base = join(dot, container);
    if (!openDot || !(await realFolder(base))) {
      if (openDot && await lstat(base).catch(() => null)) log("warn", "a skills folder in the shared layer is a link; its skills are not used", { folder: `.opencode/${container}` });
      continue;
    }
    for (const name of (await readdir(base)).sort()) {
      if (name.startsWith(".")) continue;
      const reason = skills.size >= CONTEXT_LAYER_LIMITS.skills ? "too_many"
        : !ITEM_NAME.test(name) ? "name"
          : reserved.has(name) || skills.has(name) ? "name_taken"
            : await textOnlySkill(join(base, name), name);
      if (reason) skipped.push({ kind: "skill", name, reason });
      else skills.set(name, `${SHARED_FOLDER}/.opencode/${container}/${name}`);
    }
  }

  for (const container of ["commands", "command"]) {
    const base = join(dot, container);
    if (!openDot || !(await realFolder(base))) {
      if (openDot && await lstat(base).catch(() => null)) log("warn", "a commands folder in the shared layer is a link; its commands are not used", { folder: `.opencode/${container}` });
      continue;
    }
    for (const file of (await readdir(base)).sort()) {
      if (!/\.md$/i.test(file)) continue;
      const name = file.slice(0, -3);
      if (commands.size >= CONTEXT_LAYER_LIMITS.commands) { skipped.push({ kind: "command", name, reason: "too_many" }); continue; }
      if (!ITEM_NAME.test(name)) { skipped.push({ kind: "command", name, reason: "name" }); continue; }
      if (reserved.has(name) || commands.has(name)) { skipped.push({ kind: "command", name, reason: "name_taken" }); continue; }
      const checked = await textOnlyCommand(join(base, file));
      if (checked.ok) commands.set(name, checked.command);
      else skipped.push({ kind: "command", name, reason: checked.reason });
    }
  }

  // Only the AGENTS.md at the clone's root, a regular text file within the limit.
  const agents = join(clone, "AGENTS.md");
  const agentsInfo = await lstat(agents).catch(() => null);
  let instructions: string[] = [];
  if (agentsInfo?.isFile() && agentsInfo.size <= CONTEXT_LAYER_LIMITS.instructionsBytes && isText(await readFile(agents))) {
    instructions = [`${SHARED_FOLDER}/AGENTS.md`];
  } else if (agentsInfo) {
    log("info", "the shared layer's AGENTS.md is not given as instructions", { link: agentsInfo.isSymbolicLink(), bytes: agentsInfo.size });
  }

  const skillNames = [...skills.keys()].sort();
  const commandNames = [...commands.keys()].sort();
  return {
    wanted: {
      instructions,
      skills: skillNames.map((name) => skills.get(name) ?? ""),
      commands: Object.fromEntries(commandNames.map((name): [string, ConfigCommand] => [name, commands.get(name) ?? { template: "" }])),
    },
    skills: skillNames,
    commands: commandNames,
    skipped,
  };
}

const FORMAT = { formattingOptions: { insertSpaces: true, tabSize: 2, eol: "\n" } };

/**
 * The three keys in the config upstream uses for the werkmap (the first of `opencode.jsonc`,
 * `opencode.json`, `.opencode/opencode.jsonc`, `.opencode/opencode.json` that exists, else
 * `opencode.jsonc`). Everything else in it stays as it is, comments too. `instructions` and `skills`
 * keep the user's own entries (any not through `_gedeeld/`); `commands` is the server's. Written
 * only when it changes, through a temporary file. "invalid": not JSONC, not an object, a link, or
 * `instructions`/`skills` that are not a list: nothing is written.
 */
async function writeConfig(werkmap: string, wanted: Wanted, log: Log): Promise<"ok" | "invalid"> {
  const file = resolveWorkspaceOpencodeConfigPath(werkmap);
  const info = await lstat(file).catch(() => null);
  if (info && (info.isSymbolicLink() || !info.isFile())) {
    log("warn", "the werkmap's config is not a regular file; the shared layer's keys are not written", { file });
    return "invalid";
  }
  const current = info ? await readFile(file, "utf8") : null;
  let text = current?.trim() ? current : "{}";
  const errors: ParseError[] = [];
  const root: unknown = parse(text, errors, { allowTrailingComma: true, disallowComments: false });
  if (errors.length || !isRecord(root)) {
    log("warn", "the werkmap's config is not valid JSONC; the shared layer's keys are not written", { file });
    return "invalid";
  }
  for (const key of ["instructions", "skills"] as const) {
    const existing = root[key];
    if (existing !== undefined && !Array.isArray(existing)) {
      log("warn", "the werkmap's config has a key of the shared layer that is not a list; nothing is written", { file, key });
      return "invalid";
    }
  }
  const set = (key: string, existing: unknown, next: unknown) => {
    if (JSON.stringify(existing) === JSON.stringify(next)) return;
    text = applyEdits(text, modify(text, [key], next, FORMAT));
  };
  for (const key of ["instructions", "skills"] as const) {
    const existing = root[key];
    // The user's own entries first, ours at the end; the key in one go (the list may be laid out anew).
    const next = [...(Array.isArray(existing) ? existing.filter((entry) => !ours(entry)) : []), ...wanted[key]];
    set(key, existing, next.length ? next : undefined);
  }
  set("commands", root.commands, Object.keys(wanted.commands).length ? wanted.commands : undefined);
  if (current === null && text === "{}") return "ok";
  if (text === current) return "ok";
  const content = current === null && !text.endsWith("\n") ? `${text}\n` : text;
  const temporary = `${file}.tmp-${randomBytes(6).toString("hex")}`;
  try {
    await writeFile(temporary, content, { mode: info ? info.mode & 0o777 : 0o644 });
    await rename(temporary, file);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
  return "ok";
}

/**
 * Brings a project's werkmap in line with its shared layer (delen-op-verzoek fase 4, K5). `clone`
 * null: the layer is gone, so everything this function made goes, and nothing of the user's is
 * touched. Safe to call again and again; it changes only what differs.
 */
export async function syncContextLayer(input: {
  werkmap: string;
  clone: string | null;
  /** Only links into this folder count as ours (`<stateDir>/shared`). */
  sharedRoot: string;
  /** Names of the app's and the personal brain's own skills and commands: a team item of that name is skipped. */
  reserved: ReadonlySet<string>;
  platform: NodeJS.Platform;
  log?: Log;
}): Promise<ContextLayerResult> {
  const log: Log = input.log ?? (() => {});
  const { werkmap, platform, sharedRoot } = input;
  const link = join(werkmap, SHARED_FOLDER);
  const result = (state: ContextLayerResult["state"], blockedBy: ContextLayerResult["blockedBy"] = null, skipped: SkippedItem[] = []): ContextLayerResult =>
    ({ state, blockedBy, skills: [], commands: [], skipped });

  const folder = await lstat(werkmap).catch(() => null);
  if (!folder?.isDirectory()) {
    if (input.clone !== null) log("warn", "the werkmap is not there; the shared layer is not linked", { werkmap });
    return result("unlinked");
  }

  if (input.clone === null) {
    await removeLink(link, sharedRoot, platform);
    return (await writeConfig(werkmap, NOTHING, log)) === "invalid" ? result("blocked", "config_invalid") : result("unlinked");
  }

  // The clone is a real folder directly in `<stateDir>/shared`: a link never points anywhere else.
  const clone = resolve(input.clone);
  const cloneInfo = await lstat(clone).catch(() => null);
  const realClone = await realpath(clone).catch(() => null);
  const realRoot = await realpath(sharedRoot).catch(() => null);
  if (!cloneInfo?.isDirectory() || !realClone || !realRoot || comparablePath(dirname(realClone), platform) !== comparablePath(realRoot, platform)) {
    log("warn", "the clone is not a folder directly in the shared folder; nothing is linked", { clone });
    return result("unlinked");
  }

  if ((await ensureLink(link, clone, realClone, sharedRoot, platform)) === "taken") {
    // The user's own `_gedeeld`: never loaded as the team's instructions.
    log("warn", "the werkmap has its own _gedeeld; the shared layer is not linked", { werkmap });
    await writeConfig(werkmap, NOTHING, log);
    return result("blocked", "link_taken");
  }

  const scan = await scanClone(clone, input.reserved, log);
  for (const item of scan.skipped) log("info", "an item of the shared layer is not used", { ...item });
  if ((await writeConfig(werkmap, scan.wanted, log)) === "invalid") return result("blocked", "config_invalid", scan.skipped);
  return { state: "linked", blockedBy: null, skills: scan.skills, commands: scan.commands, skipped: scan.skipped };
}

export type SharedLayerFile = { path: string; bytes: number; updatedAt: number };

/**
 * The files of a shared layer for the app (K7): what the team recorded (`git ls-files`), as it is
 * on disk now, without following links. A path with a part that starts with a dot is left out.
 * `path` is relative to the clone; `updatedAt` in milliseconds.
 */
export async function sharedLayerFiles(git: Git, clone: string): Promise<SharedLayerFile[]> {
  const listed = (await git.ok(["ls-files", "-z"], { cwd: clone })).split("\0").filter(Boolean);
  const folders = new Map<string, boolean>();
  const plainFolder = async (relative: string): Promise<boolean> => {
    if (!relative) return true;
    const known = folders.get(relative);
    if (known !== undefined) return known;
    const parent = relative.includes("/") ? relative.slice(0, relative.lastIndexOf("/")) : "";
    const info = await lstat(join(clone, relative)).catch(() => null);
    const plain = (await plainFolder(parent)) && Boolean(info?.isDirectory());
    folders.set(relative, plain);
    return plain;
  };
  const files: SharedLayerFile[] = [];
  for (const path of listed) {
    if (files.length >= CONTEXT_LAYER_LIMITS.listedFiles) break;
    if (path.split("/").some((part) => part.startsWith("."))) continue;
    if (!(await plainFolder(path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ""))) continue;
    const info = await lstat(join(clone, path)).catch(() => null);
    if (!info?.isFile()) continue;
    files.push({ path, bytes: info.size, updatedAt: Math.round(info.mtimeMs) });
  }
  return files;
}
