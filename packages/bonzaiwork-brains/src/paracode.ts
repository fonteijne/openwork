import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

/**
 * PARACODE before a commit (brein-harnas-plan fase 3, 3.2.5): the core of the starter's own
 * `HARNESS/harness/validate.py`, on the files a turn changed. Required fields, enums, dates, tags,
 * the fields a type requires, filenames and the top-level folder a type belongs in. Owner routes
 * (`primary_project`, `area`) need every record and stay with the validator in the brain. A finding
 * is a warning: it never blocks, the AI gets one go at fixing it, and the brain's own validator
 * remains the judge. Python is not required (fase 0 §6.9).
 */
export type ParacodeWarning = { path: string; warning: string };

type Scalar = string;
type Value = Scalar | Scalar[] | Record<string, Scalar | Scalar[]>;
type Frontmatter = Record<string, Value>;

export type ParacodeSchema = {
  required: string[];
  enums: Record<string, string[]>;
  contentRoots: string[];
  typeRoots: Record<string, string>;
  typeRequired: Record<string, string[]>;
  dates: string[];
  tags: string[];
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const NON_EMPTY = ["type", "status", "code_stage", "created", "updated", "summary", "lang"];
const FILENAME_RULES: Record<string, [RegExp, string]> = {
  journal: [/^\d{4}-\d{2}-\d{2}\.md$/, "JJJJ-MM-DD.md"],
  meeting: [/^\d{4}-\d{2}-\d{2} Meeting - .+\.md$/, "JJJJ-MM-DD Meeting - Titel.md"],
  source: [/^Source - .+\.md$/, "Source - Titel.md"],
  decision: [/^ADR-\d{4} .+\.md$/, "ADR-NNNN Titel.md"],
};
const DECISION_TO_STATUS: Record<string, string> = { proposed: "draft", accepted: "active", deprecated: "archived", superseded: "superseded" };

function scalar(text: string): string {
  const trimmed = text.trim();
  return trimmed.length >= 2 && trimmed[0] === trimmed.at(-1) && (trimmed[0] === '"' || trimmed[0] === "'") ? trimmed.slice(1, -1) : trimmed;
}

function parseValue(text: string): Scalar | Scalar[] {
  const trimmed = text.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    return inner ? inner.split(",").map(scalar) : [];
  }
  return scalar(trimmed);
}

/** The starter's YAML subset: scalars, flow lists, block lists and one level of nested mappings. */
export function parseSubsetYaml(lines: readonly string[]): Frontmatter {
  const data: Record<string, Value | null> = {};
  let key: string | null = null;
  for (const raw of lines) {
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    const indent = raw.length - raw.trimStart().length;
    const line = raw.trim();
    if (indent === 0) {
      const colon = line.indexOf(":");
      if (colon < 0) throw new Error(`regel is geen veld: ${line}`);
      key = line.slice(0, colon).trim();
      const rest = line.slice(colon + 1);
      data[key] = rest.trim() ? parseValue(rest) : null;
      continue;
    }
    if (key === null) throw new Error(`ingesprongen regel zonder veld: ${line}`);
    const current = data[key];
    if (line.startsWith("- ")) {
      if (current !== null && !Array.isArray(current)) throw new Error(`lijst en waarden door elkaar onder ${key}`);
      data[key] = [...(current ?? []), scalar(line.slice(2))];
    } else if (line.includes(":")) {
      if (current !== null && (Array.isArray(current) || typeof current === "string")) throw new Error(`lijst en waarden door elkaar onder ${key}`);
      const colon = line.indexOf(":");
      data[key] = { ...(current ?? {}), [line.slice(0, colon).trim()]: parseValue(line.slice(colon + 1)) };
    } else {
      throw new Error(`regel is geen veld: ${line}`);
    }
  }
  return Object.fromEntries(Object.entries(data).map(([name, value]) => [name, value ?? ""]));
}

/** The frontmatter of a note; null when it has none; throws when it is not closed or does not parse. */
export function readFrontmatter(content: string): Frontmatter | null {
  const lines = content.split(/\r?\n/);
  if (lines[0]?.trim() !== "---") return null;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end < 0) throw new Error("frontmatter is niet afgesloten");
  return parseSubsetYaml(lines.slice(1, end));
}

const isEmpty = (value: Value | undefined): boolean => value === undefined || value === "" || (Array.isArray(value) && value.length === 0);
const list = (value: Value | undefined): string[] | null => (Array.isArray(value) ? value : null);
const mapping = (value: Value | undefined): Record<string, string> => {
  if (!value || typeof value === "string" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
};
const lists = (value: Value | undefined): Record<string, string[]> => {
  if (!value || typeof value === "string" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, Array.isArray(item) ? item : [item]]));
};

/** The ```yaml schema block of `_system/Registry.md`, or null when the brain has none that reads. */
export function parseSchema(registry: string): ParacodeSchema | null {
  const lines = registry.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === "```yaml schema");
  if (start < 0) return null;
  const end = lines.findIndex((line, index) => index > start && line.trim() === "```");
  if (end < 0) return null;
  try {
    const data = parseSubsetYaml(lines.slice(start + 1, end));
    const contentRoots = list(data.content_roots) ?? [];
    if (!contentRoots.length) return null;
    return {
      required: list(data.required) ?? [],
      enums: lists(data.enums),
      contentRoots,
      typeRoots: mapping(data.type_roots),
      typeRequired: lists(data.type_required),
      dates: list(data.dates) ?? [],
      tags: list(data.tags) ?? [],
    };
  } catch {
    return null;
  }
}

/** A PARACODE brain: it has the Registry and the HARNESS map (the two starters both do). */
export async function isParacodeBrain(root: string): Promise<boolean> {
  const [registry, map] = await Promise.all([stat(join(root, "_system", "Registry.md")).catch(() => null), stat(join(root, "HARNESS", "MAP.md")).catch(() => null)]);
  return Boolean(registry?.isFile() && map?.isFile());
}

export async function readSchema(root: string): Promise<ParacodeSchema | null> {
  const registry = await readFile(join(root, "_system", "Registry.md"), "utf8").catch(() => null);
  return registry === null ? null : parseSchema(registry);
}

/** The content root a path is in, or null for `_system/`, `HARNESS/`, the root files and dot folders. */
function contentRoot(path: string, schema: ParacodeSchema): string | null {
  const first = path.split("/")[0] ?? "";
  return schema.contentRoots.find((folder) => folder === first) ?? null;
}

/** The checks of validate.py's check_note on one note; the messages name the field or the rule. */
export function checkNote(path: string, content: string, schema: ParacodeSchema): string[] {
  const findings: string[] = [];
  let fm: Frontmatter | null;
  try {
    fm = readFrontmatter(content);
  } catch (error) {
    return [`frontmatter leest niet (${error instanceof Error ? error.message : String(error)})`];
  }
  if (fm === null) return ["geen frontmatter; elke notitie begint met de velden uit _system/Registry.md"];
  for (const field of schema.required) if (!(field in fm)) findings.push(`verplicht veld '${field}' ontbreekt`);
  for (const field of NON_EMPTY) if (field in fm && isEmpty(fm[field])) findings.push(`verplicht veld '${field}' is leeg`);
  for (const [field, allowed] of Object.entries(schema.enums)) {
    const value = fm[field];
    if (isEmpty(value)) continue;
    if (typeof value !== "string" || !allowed.includes(value)) findings.push(`'${field}: ${Array.isArray(value) ? value.join(", ") : String(value)}' staat niet in de Registry (${allowed.join(", ")})`);
  }
  for (const field of schema.dates) {
    const value = fm[field];
    if (!isEmpty(value) && (typeof value !== "string" || !DATE.test(value))) findings.push(`'${field}' moet JJJJ-MM-DD zijn`);
  }
  const tags = fm.tags;
  if (tags !== undefined && !Array.isArray(tags)) findings.push("'tags' moet een lijst zijn");
  for (const tag of list(tags) ?? []) if (!schema.tags.includes(tag)) findings.push(`tag '${tag}' staat niet in de Registry`);
  const type = typeof fm.type === "string" ? fm.type : "";
  for (const field of schema.typeRequired[type] ?? []) if (!(field in fm)) findings.push(`type '${type}' vraagt het veld '${field}'`);
  if (type === "resource" && isEmpty(fm.resource_kind) && isEmpty(fm.primary_project) && isEmpty(fm.area)) findings.push("een gedeelde 'resource' vraagt een 'resource_kind'");
  const name = path.split("/").at(-1) ?? path;
  const rule = FILENAME_RULES[type];
  if (rule && !rule[0].test(name)) findings.push(`bestandsnaam moet '${rule[1]}' volgen`);
  const root = schema.typeRoots[type];
  if (type && root && contentRoot(path, schema) && !path.startsWith(`${root}/`)) findings.push(`type '${type}' hoort in '${root}/'`);
  if ((type === "project" || type === "area") && root) {
    const parts = path.split("/");
    const stem = name.replace(/\.md$/i, "");
    if (parts.length !== 3 || parts[1] !== stem) findings.push(`een ${type === "project" ? "project" : "area"}-hub heet '${root}/<Naam>/<Naam>.md'`);
  }
  if (type === "person" && root && path.split("/").length !== 2) findings.push(`een persoon staat direct in '${root}/'`);
  if (fm.status === "superseded" && isEmpty(fm.superseded_by)) findings.push("status 'superseded' vraagt 'superseded_by'");
  if (type === "decision") {
    const decision = typeof fm.decision_status === "string" ? fm.decision_status : "";
    const expected = DECISION_TO_STATUS[decision];
    if (expected && fm.status !== expected) findings.push(`decision_status '${decision}' hoort bij status '${expected}'`);
    if (decision === "accepted" && isEmpty(fm.decided_on)) findings.push("een aangenomen besluit vraagt 'decided_on'");
    if (decision === "accepted" && isEmpty(fm.derived_from)) findings.push("een aangenomen besluit vraagt bewijs in 'derived_from'");
  }
  return findings;
}

/**
 * The warnings for the Markdown files a turn changed in a PARACODE brain: only notes under a content
 * root count (the Registry, HARNESS and the root files have no frontmatter of this kind).
 */
export async function checkParacode(root: string, files: ReadonlyArray<{ path: string; content: string }>): Promise<ParacodeWarning[]> {
  const schema = await readSchema(root);
  if (!schema) return [];
  const warnings: ParacodeWarning[] = [];
  for (const file of files) {
    const path = file.path.replace(/\\/g, "/");
    if (!/\.md$/i.test(path) || !contentRoot(path, schema) || path.split("/").some((part) => part.startsWith("."))) continue;
    for (const finding of checkNote(path, file.content, schema)) warnings.push({ path, warning: finding });
  }
  return warnings;
}
