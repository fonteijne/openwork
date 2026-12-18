import { createHash, randomBytes } from "node:crypto";
import { lstat, mkdir, readdir, readFile, readlink, realpath, rename, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";

import { SHARED_FOLDER } from "@bonzaiwork/policy";
import { resolveWorkspaceOpencodeConfigPath, workspaceOpencodeConfigCandidates } from "@openwork/paths";
// The ESM build: bundled with `bun build --target node` (server-hooks.js), the package's UMD main loses `./impl/*`.
import { findNodeAtLocation, getNodeValue, parseTree, type Node, type ParseError } from "jsonc-parser/lib/esm/main.js";

import { comparablePath, folderContains } from "./brain-activity.ts";
import type { Git } from "./git.ts";
import { plainFolder, plainPart, readPlainFile, removeTree, replaceFile } from "./plain-fs.ts";
import { frontmatter, headFields, HIDDEN_CHARACTER, isRecord, othersText } from "./trust.ts";

/**
 * The context layer of a project (delen-op-verzoek fase 4): a chat in a project's werkmap reads the
 * project's shared layer (the clone in `<stateDir>/shared/<id>`) as plain files through one link,
 * `_gedeeld`, and gets the team's instructions, skills and commands through three keys in the
 * werkmap's config. Only what is made of text gets in (`readSkill`, `textOnlyCommand`); the team's
 * agents, plugins and config never do. The AI is kept from writing there by engine rules
 * (`BASE_ENGINE_POLICIES`); the server never writes in the clone through the link.
 *
 * The engine never reads a team's skill from the clone (ronde 3, H1): it parses the head of a
 * `SKILL.md` with gray-matter, which runs a head that starts with `---js` as code. A skill that
 * passes is copied to `<stateDir>/context/<id>/skills/<name>/` (`writeCopies`), the bytes that were
 * checked and nothing else, with a head the server writes itself (`skillFile`); `skills` names the
 * copy. What the team puts in the clone afterwards reaches the engine only through the next check.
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
  /** Characters of a skill's description in the head the server writes: longer is cut. */
  descriptionChars: 1024,
} as const;

/** The name rule of a skill or command: the team's here, the user's own in server-hooks.ts (as the junctions in downstream-hooks.ts). */
export const ITEM_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** A layer's id as a folder name (`<stateDir>/shared/<id>`, `<stateDir>/context/<id>`). */
export const LAYER_ID = /^[A-Za-z0-9_-]+$/;

/**
 * `head`: a head the engine could read otherwise than we do: a file that starts with a byte order
 * mark, a first line that starts with `---` but is not `---` (`---js`, `---json`, `--- x`), a head
 * that does not end in a line `---`, one that is not a YAML mapping, a `description` that is not
 * text, or a second `SKILL.md` in a skill (case does not matter).
 */
export type SkipReason = "name" | "name_taken" | "link" | "not_text" | "runs_shell" | "reference" | "config_variable" | "too_large" | "too_many" | "no_skill_md" | "head";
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
type ConfigCommand = { template: string; description?: string };

type Wanted = { instructions: string[]; skills: string[]; commands: Record<string, ConfigCommand> };
const NOTHING: Wanted = { instructions: [], skills: [], commands: {} };

/** A path through `_gedeeld`: our entry of `instructions`, and never a skill (the engine would read it from the clone). */
const throughLink = (entry: unknown): boolean => typeof entry === "string"
  && entry.replace(/\\/g, "/").replace(/^\.\/+/, "").split("/")[0]?.toLowerCase() === SHARED_FOLDER;

/** An entry of `skills` that is ours: a copy in `<stateDir>/context`, or a path through `_gedeeld` (which goes, whoever wrote it). */
const ourSkill = (entry: unknown, contextRoot: string, platform: NodeJS.Platform): boolean =>
  throughLink(entry) || (typeof entry === "string" && isAbsolute(entry) && folderContains(contextRoot, entry, platform));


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

/** One line of plain text for a head the server writes: no line break or other control or format character, no lone surrogate, at most `max` characters. */
function plainLine(value: string, max: number): string {
  const line = value.replace(new RegExp(HIDDEN_CHARACTER.source, "gu"), " ").replace(/\s+/g, " ").trim();
  return Array.from(line).slice(0, max).join("").trim();
}

/**
 * The `SKILL.md` of a copy (ronde 3, H1): a head the server writes itself, `name` the folder's name
 * and `description` the team's as one quoted line (a JSON string is a YAML double-quoted scalar),
 * then the text of the skill. Nothing the team wrote in its head comes along otherwise, and no text
 * of the team's can break out of the value.
 */
export function skillFile(name: string, description: string, body: string): string {
  const line = plainLine(description, CONTEXT_LAYER_LIMITS.descriptionChars);
  return `---\nname: ${JSON.stringify(name)}\n${line ? `description: ${JSON.stringify(line)}\n` : ""}---\n${body}`;
}

/** A skill that passed K2: its files as they were checked (relative path → bytes), `SKILL.md` as the server wrote it. */
type CheckedSkill = { name: string; files: Map<string, Buffer> };

/**
 * K2 for one skill folder `<clone>/.opencode/<container>/<name>/` (the caller checks the name): only
 * regular folders and files (no link anywhere), every file Markdown that passes the check of text of
 * someone else (`othersText`: engine v1 offers a skill as a command too, so no shell call, no
 * reference, no `{file:…}` or `{env:…}`, no head the engine could read otherwise; ronde 4, S3), within
 * the limits; exactly one file named `SKILL.md` in any case, directly in the folder, whose head is a
 * YAML mapping with a `name` that is missing or the folder's name (V5) and a `description` that is
 * text. One file that fails keeps the whole skill out. Each file is read once (`readPlainFile`): what
 * is checked is what is copied, also when the clone changes meanwhile.
 */
async function readSkill(clone: string, container: string, name: string): Promise<{ ok: true; skill: CheckedSkill } | { ok: false; reason: SkipReason }> {
  const base = [".opencode", container, name];
  const self = await lstat(join(clone, ...base)).catch(() => null);
  if (!self || self.isSymbolicLink()) return { ok: false, reason: "link" };
  if (!self.isDirectory()) return { ok: false, reason: "no_skill_md" };
  const files = new Map<string, Buffer>();
  let bytes = 0;
  let skillMd = false;
  async function walk(parts: readonly string[]): Promise<SkipReason | null> {
    const names = (await readdir(join(clone, ...base, ...parts)).catch(() => null))?.sort();
    if (!names) return "link";
    for (const entry of names) {
      if (!plainPart(entry)) return "not_text";
      const info = await lstat(join(clone, ...base, ...parts, entry)).catch(() => null);
      if (!info || info.isSymbolicLink()) return "link";
      if (info.isDirectory()) {
        if (parts.length + 1 > CONTEXT_LAYER_LIMITS.skillDepth) return "too_large";
        const inner = await walk([...parts, entry]);
        if (inner) return inner;
        continue;
      }
      if (!info.isFile()) return "not_text";
      if (files.size + 1 > CONTEXT_LAYER_LIMITS.skillFiles || bytes + info.size > CONTEXT_LAYER_LIMITS.skillBytes) return "too_large";
      if (!/\.md$/i.test(entry)) return "not_text";
      if (entry.toLowerCase() === "skill.md") {
        if (parts.length || entry !== "SKILL.md") return "head";
        skillMd = true;
      }
      const content = await readPlainFile(clone, [...base, ...parts, entry], CONTEXT_LAYER_LIMITS.skillBytes - bytes);
      // Gone, grown past the limit or swapped for a link since it was listed.
      if (!content) return "link";
      bytes += content.length;
      const risk = othersText(content.toString("utf8"));
      if (risk) return risk;
      files.set([...parts, entry].join("/"), content);
    }
    return null;
  }
  const problem = await walk([]);
  if (problem) return { ok: false, reason: problem };
  const own = files.get("SKILL.md");
  if (!skillMd || !own) return { ok: false, reason: "no_skill_md" };
  const parsed = frontmatter(own.toString("utf8"));
  const head = headFields(parsed);
  if (parsed.kind !== "head" || !head || typeof head.description !== "string") return { ok: false, reason: "head" };
  // The engine takes the name from the head: another name could stand in for a skill or command of the app's or the user's.
  if (head.name !== undefined && head.name !== name) return { ok: false, reason: "name" };
  files.set("SKILL.md", Buffer.from(skillFile(name, head.description, parsed.body), "utf8"));
  return { ok: true, skill: { name, files } };
}

/**
 * K2 for one command file `<clone>/.opencode/commands/<name>.md`: a regular file (no link), within the
 * limit, that passes the check of text of someone else (`othersText`: text, a head that leaves no
 * doubt, no shell call, no reference to a file or an agent, no `{env:…}` or `{file:…}`, which the
 * engine fills in when it loads the config, in the file and in every text of its head). What passes
 * is the command for the config: the text after the frontmatter and its description; `agent`,
 * `model` and `subtask` are never taken over.
 */
async function textOnlyCommand(clone: string, container: string, file: string): Promise<{ ok: true; command: ConfigCommand } | { ok: false; reason: SkipReason }> {
  const info = await lstat(join(clone, ".opencode", container, file)).catch(() => null);
  if (!info || info.isSymbolicLink()) return { ok: false, reason: "link" };
  if (!info.isFile()) return { ok: false, reason: "not_text" };
  if (info.size > CONTEXT_LAYER_LIMITS.commandBytes) return { ok: false, reason: "too_large" };
  const content = await readPlainFile(clone, [".opencode", container, file], CONTEXT_LAYER_LIMITS.commandBytes);
  if (!content) return { ok: false, reason: "link" };
  const text = content.toString("utf8");
  const risk = othersText(text);
  if (risk) return { ok: false, reason: risk };
  const parsed = frontmatter(text);
  const head = headFields(parsed) ?? {};
  const body = parsed.kind === "head" ? parsed.body : text;
  const description = typeof head.description === "string" ? plainLine(head.description, CONTEXT_LAYER_LIMITS.descriptionChars) || null : null;
  return { ok: true, command: { template: body.replace(/^(?:\r?\n)+/, ""), ...(description ? { description } : {}) } };
}

type Scan = { instructions: string[]; skills: CheckedSkill[]; commands: Record<string, ConfigCommand>; skipped: SkippedItem[] };

/** What the clone brings that passes K2. Agents, plugins, config, `_tools/`, `.mcp.json`, `.claude/**` and `CLAUDE.md` are never looked at. */
async function scanClone(clone: string, reserved: ReadonlySet<string>, log: Log): Promise<Scan> {
  const skipped: SkippedItem[] = [];
  const skills = new Map<string, CheckedSkill>();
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
      if (skills.size >= CONTEXT_LAYER_LIMITS.skills) { skipped.push({ kind: "skill", name, reason: "too_many" }); continue; }
      if (!ITEM_NAME.test(name)) { skipped.push({ kind: "skill", name, reason: "name" }); continue; }
      if (reserved.has(name) || skills.has(name)) { skipped.push({ kind: "skill", name, reason: "name_taken" }); continue; }
      const checked = await readSkill(clone, container, name);
      if (checked.ok) skills.set(name, checked.skill);
      else skipped.push({ kind: "skill", name, reason: checked.reason });
    }
  }

  // Only the AGENTS.md at the clone's root, a regular text file within the limit. The engine reads it as plain text (no head).
  const agents = join(clone, "AGENTS.md");
  const agentsInfo = await lstat(agents).catch(() => null);
  let instructions: string[] = [];
  if (agentsInfo?.isFile() && agentsInfo.size <= CONTEXT_LAYER_LIMITS.instructionsBytes && isText(await readFile(agents))) {
    instructions = [`${SHARED_FOLDER}/AGENTS.md`];
  } else if (agentsInfo) {
    log("info", "the shared layer's AGENTS.md is not given as instructions", { link: agentsInfo.isSymbolicLink(), bytes: agentsInfo.size });
  }

  const commands = await scanCommands(clone, reserved, log, skipped);
  return { instructions, skills: [...skills.values()].sort((a, b) => a.name.localeCompare(b.name)), commands, skipped };
}

/** Also used to recognise workspace commands installed before they had an ownership marker. */
async function scanCommands(clone: string, reserved: ReadonlySet<string>, log: Log, skipped: SkippedItem[]): Promise<Record<string, ConfigCommand>> {
  const commands = new Map<string, ConfigCommand>();
  const dot = join(clone, ".opencode");
  const openDot = await realFolder(clone) && await realFolder(dot);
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
      const checked = await textOnlyCommand(clone, container, file);
      if (checked.ok) commands.set(name, checked.command);
      else skipped.push({ kind: "command", name, reason: checked.reason });
    }
  }
  return Object.fromEntries([...commands.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

/** Where the copies of a layer's skills are: `<contextRoot>/<layer>/skills`. */
function skillCopies(contextRoot: string, layer: string): string {
  return join(contextRoot, layer, "skills");
}

/**
 * The copies of a layer's skills that passed (ronde 3, H1): `<contextRoot>/<layer>/skills/<name>/`
 * holds exactly the files of the check, written from memory, through a temporary file and a rename
 * (never through a link); a copy that is the same already is not written again, so the engine sees
 * no change. Copies of other names are not touched here (`pruneCopies`). Returns the names whose
 * copy is in place: none when the folder of the copies cannot be made as a real folder (something of
 * someone else's is in the way).
 */
async function writeCopies(contextRoot: string, layer: string, skills: readonly CheckedSkill[], log: Log): Promise<string[]> {
  if (!skills.length) return [];
  await mkdir(contextRoot, { recursive: true }).catch(() => undefined);
  const root = await lstat(contextRoot);
  const folder = skillCopies(contextRoot, layer);
  if (!root.isDirectory() || await ownFolder(join(contextRoot, layer)) !== "ok" || await ownFolder(folder) !== "ok") {
    log("warn", "the folder for the copies of the team's skills is not a real folder; no skills", { folder });
    return [];
  }
  const written: string[] = [];
  for (const skill of skills) {
    const target = join(folder, skill.name);
    await ownFolder(target);
    // `SKILL.md` last: the engine reads the skill again on a change, and then finds its files.
    const paths = [...skill.files.keys()].sort((a, b) => Number(a === "SKILL.md") - Number(b === "SKILL.md") || a.localeCompare(b));
    for (const path of paths) {
      const parts = path.split("/");
      let at = target;
      for (const part of parts.slice(0, -1)) {
        at = join(at, part);
        await ownFolder(at);
      }
      const content = skill.files.get(path) ?? Buffer.alloc(0);
      const current = await readPlainFile(target, parts);
      if (current?.equals(content)) continue;
      await replaceFile(at, parts[parts.length - 1], content);
    }
    await pruneFolder(target, "", new Set(paths));
    written.push(skill.name);
  }
  return written;
}

/** A folder of ours in `<contextRoot>`: a link or a file in its place is removed itself (`unlink`, never followed) and the folder made. */
async function ownFolder(path: string): Promise<"ok" | "taken"> {
  if (await plainFolder(path) === "ok") return "ok";
  await unlink(path);
  return plainFolder(path);
}

/** Everything in a copy that is not one of its files goes (`removeTree`: never through a link). */
async function pruneFolder(folder: string, prefix: string, keep: ReadonlySet<string>): Promise<void> {
  for (const entry of await readdir(folder)) {
    const relative = prefix ? `${prefix}/${entry}` : entry;
    const info = await lstat(join(folder, entry));
    if (info.isDirectory() && [...keep].some((path) => path.startsWith(`${relative}/`))) await pruneFolder(join(folder, entry), relative, keep);
    else if (!(info.isFile() && keep.has(relative))) await removeTree(join(folder, entry));
  }
}

/** The copies of a layer that are not in `keep` go (all of them for an empty `keep`); never through a link, and not when a folder above them is not a real folder. */
async function pruneCopies(contextRoot: string, layer: string, keep: readonly string[]): Promise<void> {
  const folder = skillCopies(contextRoot, layer);
  for (const path of [contextRoot, join(contextRoot, layer)]) if (!(await lstat(path).catch(() => null))?.isDirectory()) return;
  if (!keep.length) {
    await removeTree(folder);
    return;
  }
  if (!(await lstat(folder).catch(() => null))?.isDirectory()) return;
  for (const entry of await readdir(folder)) if (!keep.includes(entry)) await removeTree(join(folder, entry));
}

/** The layer is gone: its folder in `<contextRoot>` goes, with the copies of its skills (ronde 3, H1). Never through a link. */
export async function removeLayerCopies(contextRoot: string, layer: string): Promise<void> {
  if (!LAYER_ID.test(layer) || !(await lstat(contextRoot).catch(() => null))?.isDirectory()) return;
  await removeTree(join(contextRoot, layer));
}

const PARSE = { allowTrailingComma: true, disallowComments: false } as const;

/** The text without `node` and the separator that came with it: the inverse of `appendChild`, so adding and taking away gives the file back byte for byte. */
function removeChild(text: string, parent: Node, child: Node): string {
  const siblings = parent.children ?? [];
  const index = siblings.indexOf(child);
  const end = child.offset + child.length;
  const previous = siblings[index - 1];
  const next = siblings[index + 1];
  if (previous) return text.slice(0, previous.offset + previous.length) + text.slice(end);
  if (next) return text.slice(0, child.offset) + text.slice(next.offset);
  return text.slice(0, parent.offset + 1) + text.slice(end);
}

/** `content` as the last child of `parent`: right after the last one (`, x` in a list, `,\n  "k": v` in an object), or right after the opening bracket. */
function appendChild(text: string, parent: Node, content: string): string {
  const last = parent.children?.at(-1);
  const at = last ? last.offset + last.length : parent.offset + 1;
  const separator = parent.type === "array" ? (last ? ", " : "") : last ? ",\n  " : "\n  ";
  return text.slice(0, at) + separator + content + text.slice(at);
}

/** One property or list entry as JSON text, indented as one level in the root object. */
const jsonText = (value: unknown): string => JSON.stringify(value, null, 2).replace(/\n/g, "\n  ");

/**
 * The three keys in the config upstream uses for the werkmap (the first of `opencode.jsonc`,
 * `opencode.json`, `.opencode/opencode.jsonc`, `.opencode/opencode.json` that exists, else
 * `opencode.jsonc`). `instructions` keeps the user's own entries (any not through `_gedeeld/`),
 * `skills` too (any not in `contextRoot` and not through `_gedeeld/`); `commands` keeps entries the app did not add.
 * Only our entries are touched, in the text itself (ronde 3, C4): ours go out with the separator
 * that came with them, new ones go after the last entry; a key we add goes after the last key, and
 * one that has nothing left goes. So linking and unlinking give an existing file back byte for byte,
 * comments, indentation and line ends as the user had them. A file the server made itself
 * (`made`) goes again when nothing is left in it. Written only when it changes, through a temporary
 * file. "invalid": not JSONC, not an object, a link, or `instructions`/`skills` that are not a list:
 * nothing is written.
 */
type DetachingConfig = {
  file: string;
  /** The earlier config may have no marker; the link or its own team references identify it. */
  legacyFile: boolean;
  unmarkedTeamConfig?: boolean;
  relativeReferences: boolean;
  roots: readonly string[];
  legacyCommands(): Promise<Record<string, ConfigCommand>>;
};

async function writeConfig(werkmap: string, wanted: Wanted, contextRoot: string, layer: string, platform: NodeJS.Platform, log: Log, detach?: DetachingConfig): Promise<"ok" | "invalid"> {
  const file = detach?.file ?? resolveWorkspaceOpencodeConfigPath(werkmap);
  const info = detach ? await lstatPresent(file) : await lstat(file).catch(() => null);
  if (info && (info.isSymbolicLink() || !info.isFile())) {
    log("warn", "the werkmap's config is not a regular file; the shared layer's keys are not written", { file });
    return "invalid";
  }
  const current = info ? await readFile(file, "utf8") : null;
  const empty = !Object.keys(wanted.commands).length && !wanted.instructions.length && !wanted.skills.length;
  if (current === null) {
    if (empty) return "ok";
    const content: Record<string, unknown> = {};
    if (wanted.instructions.length) content.instructions = wanted.instructions;
    if (wanted.skills.length) content.skills = wanted.skills;
    if (Object.keys(wanted.commands).length) content.commands = wanted.commands;
    await replaceConfig(file, `${JSON.stringify(content, null, 2)}\n`, 0o644);
    await saveConfigState(contextRoot, layer, { file, made: true, keys: Object.keys(content), commands: commandFingerprints(wanted.commands) });
    return "ok";
  }
  const state = await loadConfigState(contextRoot, layer, file);
  let text = current.trim() ? current : "{}";
  const errors: ParseError[] = [];
  const tree = parseTree(text, errors, PARSE);
  if (errors.length || tree?.type !== "object" || (detach && duplicateProperties(tree, ["instructions", "skills", "commands"]))) {
    log("warn", "the werkmap's config is not valid JSONC; the shared layer's keys are not written", { file });
    return "invalid";
  }
  for (const key of ["instructions", "skills"] as const) {
    const value = findNodeAtLocation(tree, [key]);
    if (value && value.type !== "array") {
      log("warn", "the werkmap's config has a key of the shared layer that is not a list; nothing is written", { file, key });
      return "invalid";
    }
  }
  const root = (): Node => parseTree(text, [], PARSE) ?? tree;
  const referencesTeam = (entry: unknown): boolean => typeof entry === "string" && Boolean(detach?.roots.some((folder) => folderContains(folder, resolve(werkmap, entry), platform)));
  const relativeReference = (entry: unknown): boolean => (!detach || detach.relativeReferences) && throughLink(entry);
  const ours = {
    instructions: (entry: unknown) => relativeReference(entry) || referencesTeam(entry),
    skills: (entry: unknown) => relativeReference(entry) || referencesTeam(entry) || (!detach && ourSkill(entry, contextRoot, platform)),
  };
  const managedReferences = ["instructions", "skills"].some((key) =>
    findNodeAtLocation(tree, [key])?.children?.some((entry) => (key === "skills" ? ours.skills : ours.instructions)(getNodeValue(entry))));
  for (const key of ["instructions", "skills"] as const) {
    const list = findNodeAtLocation(root(), [key]);
    const entries = list?.children?.map(getNodeValue) ?? [];
    const own = entries.filter((entry) => ours[key](entry));
    if (JSON.stringify(own) === JSON.stringify(wanted[key]) && own.every((entry, index) => entries.indexOf(entry) === entries.length - own.length + index)) continue;
    // Ours out, last first, each with its own separator.
    for (let index = entries.length - 1; index >= 0; index -= 1) {
      if (!ours[key](entries[index])) continue;
      const fresh = findNodeAtLocation(root(), [key]);
      const child = fresh?.children?.[index];
      if (fresh && child) text = removeChild(text, fresh, child);
    }
    const top = root();
    const left = findNodeAtLocation(top, [key]);
    if (left?.parent && !left.children?.length && !wanted[key].length && state.keys.includes(key)) {
      // The server added the key itself and nothing is left in it: it goes too.
      text = removeChild(text, top, left.parent);
      state.keys = state.keys.filter((name) => name !== key);
      continue;
    }
    for (const entry of wanted[key]) {
      const list = findNodeAtLocation(root(), [key]);
      if (list) {
        text = appendChild(text, list, JSON.stringify(entry));
      } else {
        text = appendChild(text, root(), `${JSON.stringify(key)}: [${JSON.stringify(entry)}]`);
        state.keys = [...new Set([...state.keys, key])];
      }
    }
  }
  const commandNode = findNodeAtLocation(root(), ["commands"]);
  const entries = commandNode?.type === "object" ? commandNode.children ?? [] : [];
  if (detach && commandNode && (duplicateProperties(commandNode) || (state.commands && Object.keys(state.commands).length && commandNode.type !== "object"))) return "invalid";
  const managedCommands = new Map(Object.entries(state.commands ?? {}));
  // An established legacy file may have had its whole commands object written by the app.
  // Without that evidence, only a command from the known clone is a candidate for removal.
  const legacyFile = managedReferences || state.keys.includes("commands") || state.legacy || detach?.legacyFile;
  if (state.commands === null && (legacyFile || (detach?.unmarkedTeamConfig && entries.length))) {
    const legacy = detach && entries.length ? await detach.legacyCommands() : null;
    if (legacyFile && detach && commandNode && commandNode.type !== "object") return "invalid";
    for (const entry of entries) {
      const name: unknown = entry.children?.[0]?.value;
      if (typeof name !== "string") continue;
      const known = commandFingerprint(legacy?.[name]);
      if (!legacyFile && !known) continue;
      const fingerprint = commandFingerprint(getNodeValue(entry.children?.[1] ?? entry));
      if (detach && (!fingerprint || fingerprint !== known)) return "invalid";
      managedCommands.set(name, fingerprint ?? "");
    }
    // The previous writer always removed this key on detach if it had written commands in it.
    if (legacyFile && managedCommands.size && !state.keys.includes("commands")) state.keys.push("commands");
  }
  for (const entry of [...entries].reverse()) {
    const name: unknown = entry.children?.[0]?.value;
    if (typeof name !== "string" || !managedCommands.has(name)) continue;
    const value = commandFingerprint(getNodeValue(entry.children?.[1] ?? entry));
    if (value !== managedCommands.get(name) && (detach || state.commands !== null)) {
      if (detach) return "invalid"; // A changed managed command may still contain team text. Do not overwrite it.
      continue;
    }
    if (value && value === commandFingerprint(wanted.commands[name])) continue;
    const top = root();
    const object = findNodeAtLocation(top, ["commands"]);
    const property = findNodeAtLocation(top, ["commands", name])?.parent;
    if (object && property) text = removeChild(text, object, property);
    managedCommands.delete(name);
  }
  for (const [name, command] of Object.entries(wanted.commands)) {
    const top = root();
    const commands = findNodeAtLocation(top, ["commands"]);
    if (commands && (commands.type !== "object" || findNodeAtLocation(top, ["commands", name]))) continue;
    if (commands) text = appendChild(text, commands, `${JSON.stringify(name)}: ${jsonText(command)}`);
    else {
      text = appendChild(text, top, `"commands": ${jsonText({ [name]: command })}`);
      state.keys = [...new Set([...state.keys, "commands"])];
    }
    managedCommands.set(name, commandFingerprint(command) ?? "");
  }
  const top = root();
  const commands = findNodeAtLocation(top, ["commands"]);
  if (commands?.type === "object" && !commands.children?.length && commands.parent && state.keys.includes("commands")) {
    text = removeChild(text, top, commands.parent);
    state.keys = state.keys.filter((name) => name !== "commands");
  }
  state.commands = Object.fromEntries(managedCommands);
  if (text !== current) {
    // A file the server made, with nothing in it any more: it goes again. Do not remove a user's comments.
    if (!root().children?.length && state.made && !/\/\/|\/\*/.test(text)) await unlink(file);
    else await replaceConfig(file, text, info ? info.mode & 0o777 : 0o644);
  }
  if (!detach) await saveConfigState(contextRoot, layer, state);
  return "ok";
}

/** The werkmap's config, through a temporary file. */
async function replaceConfig(file: string, content: string, mode: number): Promise<void> {
  const temporary = `${file}.tmp-${randomBytes(6).toString("hex")}`;
  try {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(temporary, content, { mode });
    await rename(temporary, file);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
}

/**
 * What the server added to the werkmap's config itself (ronde 3, C4), in `<contextRoot>/<layer>/config.json`:
 * the file, whether the server made it, and the keys it added. Only those go again when nothing of
 * ours is left in them; a key or file that was there before stays, empty or not.
 */
type ConfigState = { file: string; made: boolean; keys: string[]; commands: Record<string, string> | null; legacy?: boolean };

/** A fingerprint means ownership of the exact text, not of a user's edit to it. */
function commandFingerprint(value: unknown): string | null {
  if (!isRecord(value) || typeof value.template !== "string" || Object.keys(value).some((key) => key !== "template" && key !== "description")) return null;
  return createHash("sha256").update(JSON.stringify([value.template, value.description])).digest("hex");
}

function commandFingerprints(commands: Wanted["commands"]): Record<string, string> {
  return Object.fromEntries(Object.entries(commands).map(([name, command]) => [name, commandFingerprint(command) ?? ""]));
}

function duplicateProperties(node: Node, watched?: readonly string[]): boolean {
  const seen = new Set<string>();
  return (node.children ?? []).some((child) => {
    const key: unknown = child.children?.[0]?.value;
    if (typeof key !== "string" || (watched && !watched.includes(key))) return false;
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
}

async function readConfigState(contextRoot: string, layer: string): Promise<Record<string, unknown> | null> {
  const raw = await readPlainFile(join(contextRoot, layer), ["config.json"]);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw.toString("utf8"));
    return isRecord(parsed) ? parsed : null;
  } catch { return null; }
}

async function loadConfigState(contextRoot: string, layer: string, file: string): Promise<ConfigState> {
  const parsed = await readConfigState(contextRoot, layer);
  if (!parsed || parsed.file !== file) return { file, made: false, keys: [], commands: null };
  const keys = Array.isArray(parsed.keys) ? parsed.keys.filter((key): key is string => typeof key === "string") : [];
  const commands = isRecord(parsed.commands)
    ? Object.fromEntries(Object.entries(parsed.commands).filter((entry): entry is [string, string] => typeof entry[1] === "string")) : null;
  return { file, made: parsed.made === true, keys, commands, ...(parsed.legacy === true ? { legacy: true } : {}) };
}

async function saveConfigState(contextRoot: string, layer: string, state: ConfigState): Promise<void> {
  const folder = join(contextRoot, layer);
  const marker = join(folder, "config.json");
  if (!state.made && !state.legacy && !state.keys.length && !Object.keys(state.commands ?? {}).length) {
    if ((await lstat(marker).catch(() => null))?.isFile()) await unlink(marker);
    return;
  }
  await mkdir(contextRoot, { recursive: true }).catch(() => undefined);
  if (!(await lstat(contextRoot).catch(() => null))?.isDirectory() || await ownFolder(folder) !== "ok") return;
  const bytes = Buffer.from(`${JSON.stringify(state)}\n`, "utf8");
  if (!(await readPlainFile(folder, ["config.json"]))?.equals(bytes)) await replaceFile(folder, "config.json", bytes);
}

/**
 * Brings a project's werkmap in line with its shared layer (delen-op-verzoek fase 4, K5). `clone`
 * null: the layer is gone, so everything this function made goes (the copies of its skills too),
 * and nothing of the user's is touched. Safe to call again and again; it changes only what differs.
 *
 * The order keeps the engine from ever seeing a skill that was not checked (ronde 3, H1b): the
 * copies of what passed are written first, then the config names them, and only then do the copies
 * that are no longer wanted go. A run that stops halfway leaves the engine an earlier approved copy,
 * or none.
 */
export async function syncContextLayer(input: {
  werkmap: string;
  clone: string | null;
  /** Only links into this folder count as ours (`<stateDir>/shared`). */
  sharedRoot: string;
  /** `<stateDir>/context`: the copies of every layer's skills; an entry of `skills` in it is ours. */
  contextRoot: string;
  /** The layer's id (`LAYER_ID`): its copies are in `<contextRoot>/<layer>/skills`. */
  layer: string;
  /** Names of the app's and the personal brain's own skills and commands: a team item of that name is skipped. */
  reserved: ReadonlySet<string>;
  platform: NodeJS.Platform;
  log?: Log;
}): Promise<ContextLayerResult> {
  const log: Log = input.log ?? (() => {});
  const { werkmap, platform, sharedRoot, contextRoot, layer } = input;
  if (!LAYER_ID.test(layer)) throw new Error(`not a layer id: ${layer}`);
  const link = join(werkmap, SHARED_FOLDER);
  const result = (state: ContextLayerResult["state"], blockedBy: ContextLayerResult["blockedBy"] = null, skipped: SkippedItem[] = []): ContextLayerResult =>
    ({ state, blockedBy, skills: [], commands: [], skipped });
  const config = (wanted: Wanted) => writeConfig(werkmap, wanted, contextRoot, layer, platform, log);
  /**
   * The one way to empty the layer in a werkmap that is there (J3): our link goes (only with `unlink`),
   * our keys leave its config, and then the copies of the layer's skills go; the user's own `_gedeeld`
   * and config entries stay.
   */
  const clear = async (): Promise<"ok" | "invalid"> => {
    await removeLink(link, sharedRoot, platform);
    const written = await config(NOTHING);
    await removeLayerCopies(contextRoot, layer);
    return written;
  };

  const folder = await lstat(werkmap).catch(() => null);
  if (!folder?.isDirectory()) {
    // No werkmap, so no config to clean: the copies go, and what the server added to its config is remembered for when it is back.
    if (input.clone !== null) log("warn", "the werkmap is not there; the shared layer is not linked", { werkmap });
    await pruneCopies(contextRoot, layer, []);
    return result("unlinked");
  }

  if (input.clone === null) return (await clear()) === "invalid" ? result("blocked", "config_invalid") : result("unlinked");

  // The clone is a real folder directly in `<stateDir>/shared`: a link never points anywhere else.
  const clone = resolve(input.clone);
  const cloneInfo = await lstat(clone).catch(() => null);
  const realClone = await realpath(clone).catch(() => null);
  const realRoot = await realpath(sharedRoot).catch(() => null);
  if (!cloneInfo?.isDirectory() || !realClone || !realRoot || comparablePath(dirname(realClone), platform) !== comparablePath(realRoot, platform)) {
    log("warn", "the clone is not a folder directly in the shared folder; nothing is linked", { clone });
    return (await clear()) === "invalid" ? result("blocked", "config_invalid") : result("unlinked");
  }

  if ((await ensureLink(link, clone, realClone, sharedRoot, platform)) === "taken") {
    // The user's own `_gedeeld`: never loaded as the team's instructions, and never removed (`clear` removes only a link of ours).
    log("warn", "the werkmap has its own _gedeeld; the shared layer is not linked", { werkmap });
    await clear();
    return result("blocked", "link_taken");
  }

  const scan = await scanClone(clone, input.reserved, log);
  for (const item of scan.skipped) log("info", "an item of the shared layer is not used", { ...item });
  const skills = await writeCopies(contextRoot, layer, scan.skills, log);
  // If config precedence changed, clear the original file before recording ownership of the new one.
  const selected = resolveWorkspaceOpencodeConfigPath(werkmap);
  const previous = (await readConfigState(contextRoot, layer))?.file;
  if (typeof previous === "string" && previous !== selected && workspaceOpencodeConfigCandidates(werkmap).includes(previous)) {
    const older = await writeConfig(werkmap, NOTHING, contextRoot, layer, platform, log, {
      file: previous, legacyFile: true, relativeReferences: true, roots: [sharedRoot, contextRoot], legacyCommands: async () => scan.commands,
    });
    if (older !== "ok") return result("blocked", "config_invalid", scan.skipped);
  }
  const written = await config({ instructions: scan.instructions, skills: skills.map((name) => join(skillCopies(contextRoot, layer), name)), commands: scan.commands });
  await pruneCopies(contextRoot, layer, skills);
  if (written === "invalid") return result("blocked", "config_invalid", scan.skipped);
  return { state: "linked", blockedBy: null, skills, commands: Object.keys(scan.commands), skipped: scan.skipped };
}

function missing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

const lstatPresent = (path: string) => lstat(path).catch((error: unknown) => {
  if (missing(error)) return null;
  throw error;
});

async function managedLinkTarget(link: string, roots: readonly string[], platform: NodeJS.Platform): Promise<string | null> {
  if (!(await lstatPresent(link))?.isSymbolicLink()) return null;
  const target = resolve(dirname(link), (await readlink(link)).replace(/^\\\\\?\\/, ""));
  const managed = (path: string) => roots.some((root) => folderContains(root, path, platform));
  if (managed(target)) return target; // A dangling app link still belongs to us.
  const real = await realpath(link).catch((error: unknown) => {
    if (missing(error)) return null;
    throw error;
  });
  return real && managed(real) ? real : null;
}

/** Project paths from managed config markers, including a workspace no longer listed by the host. */
export async function recordedContextFolders(contextRoot: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const entry of await readdir(contextRoot, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory() || !LAYER_ID.test(entry.name)) continue;
    const file = (await readConfigState(contextRoot, entry.name))?.file;
    if (typeof file !== "string" || !isAbsolute(file)) continue;
    const containing = dirname(file);
    const werkmap = basename(containing) === ".opencode" ? dirname(containing) : containing;
    if (workspaceOpencodeConfigCandidates(werkmap).includes(file)) out.set(werkmap, entry.name);
  }
  return out;
}

/** Disables the installed context only, without touching the clone, registration or user's files. */
export async function detachContextLayer(input: {
  werkmap: string;
  layer: string;
  clone: string | null;
  sharedRoot: string;
  contextRoot: string;
  platform: NodeJS.Platform;
  log?: Log;
}): Promise<boolean> {
  const { werkmap, platform, sharedRoot, contextRoot, clone } = input;
  const log = input.log ?? (() => {});
  const folder = await lstatPresent(werkmap);
  if (!folder) return true;
  if (!folder.isDirectory()) return !clone; // Never rewrite through a workspace symlink.
  const paths = [...new Set([sharedRoot, contextRoot, ...(clone ? [clone] : [])])];
  const realPaths = await Promise.all(paths.map((path) => realpath(path).catch((error: unknown) => {
    if (missing(error)) return path;
    throw error;
  })));
  const roots = [...paths, ...realPaths];
  const link = join(werkmap, SHARED_FOLDER);
  const target = await managedLinkTarget(link, roots, platform);
  const layer = input.layer || (target ? basename(target) : "");
  if (!LAYER_ID.test(layer)) return !target;
  const configFiles = workspaceOpencodeConfigCandidates(werkmap);
  const marker = await Promise.all(configFiles.map((file) => loadConfigState(contextRoot, layer, file)));
  const recorded = marker.find((state) => state.made || state.legacy || state.keys.length || state.commands !== null);
  if (!clone && !target && !recorded) return true; // Nothing installed by BonzaiWork in this workspace.
  const legacyFile = target && !recorded ? resolveWorkspaceOpencodeConfigPath(werkmap) : recorded?.legacy ? recorded.file : null;
  if (target) {
    // Keep evidence for retries/restarts if the config does not come clean, but detach the link now.
    if (legacyFile && !recorded) {
      await saveConfigState(contextRoot, layer, { file: legacyFile, made: false, keys: [], commands: null, legacy: true });
      if (!(await loadConfigState(contextRoot, layer, legacyFile)).legacy) return false;
    }
    if (await managedLinkTarget(link, roots, platform)) await unlink(link);
  }
  const legacyClone = clone ?? target;
  let legacy: Promise<Record<string, ConfigCommand>> | undefined;
  const legacyCommands = () => legacy ??= legacyClone ? scanCommands(legacyClone, new Set(), log, []) : Promise.resolve({});
  const relativeReferences = Boolean(target) || !(await lstatPresent(link));
  // An old command-only layer can leave commands without a marker when its
  // link was already removed. Inspect every candidate in that case: config
  // precedence may also have changed since it was written.
  const unmarkedTeamConfig = Boolean(clone && !target && !recorded && relativeReferences);
  const dot = await lstatPresent(join(werkmap, ".opencode"));
  let detached = true;
  for (const file of configFiles) {
    if (dirname(file) !== werkmap && dot && !dot.isDirectory()) {
      if (dot.isSymbolicLink()) detached = false; // The engine could load it; never write through it.
      continue;
    }
    const status = await writeConfig(werkmap, NOTHING, contextRoot, layer, platform, log, { file, legacyFile: file === legacyFile, unmarkedTeamConfig, relativeReferences, roots, legacyCommands });
    if (status !== "ok") detached = false;
  }
  if (!detached) return false; // Keep the marker for a retry and refuse engine access until then.
  // The layer is paused, not removed. Keep its ownership marker so a second
  // detach can still distinguish a local command from a team command of the same name.
  if (target || recorded) await pruneCopies(contextRoot, layer, []);
  return true;
}

type SharedLayerFile = { path: string; bytes: number; updatedAt: number };

/**
 * The files of a shared layer for the app (K7): what the team recorded (`git ls-files`), as it is
 * on disk now, without following links. A path with a part that starts with a dot is left out.
 * `path` is relative to the clone; `updatedAt` in milliseconds.
 */
export async function sharedLayerFiles(git: Git, clone: string): Promise<SharedLayerFile[]> {
  const listed = (await git.ok(["ls-files", "-z"], { cwd: clone })).split("\0").filter(Boolean);
  const folders = new Map<string, boolean>();
  const listedFolder = async (relative: string): Promise<boolean> => {
    if (!relative) return true;
    const known = folders.get(relative);
    if (known !== undefined) return known;
    const parent = relative.includes("/") ? relative.slice(0, relative.lastIndexOf("/")) : "";
    const info = await lstat(join(clone, relative)).catch(() => null);
    const plain = (await listedFolder(parent)) && Boolean(info?.isDirectory());
    folders.set(relative, plain);
    return plain;
  };
  const files: SharedLayerFile[] = [];
  for (const path of listed) {
    if (files.length >= CONTEXT_LAYER_LIMITS.listedFiles) break;
    if (path.split("/").some((part) => part.startsWith("."))) continue;
    if (!(await listedFolder(path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : ""))) continue;
    const info = await lstat(join(clone, path)).catch(() => null);
    if (!info?.isFile()) continue;
    files.push({ path, bytes: info.size, updatedAt: Math.round(info.mtimeMs) });
  }
  return files;
}
