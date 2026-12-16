import type { HarnessItem } from "../types";

/**
 * The BonzaiWork-onderdelen in the demo, read from the files of the harness itself (packages/bonzaiwork-harness):
 * each name and its `description:`, never a copy of them, so the demo says what the server says. `/share` is
 * `/delen` under a second name, as the harness manifest has it.
 */
const FILES = import.meta.glob<string>("../../../../../packages/bonzaiwork-harness/harness/**/*.md", { query: "?raw", import: "default", eager: true });
const MANIFEST = import.meta.glob("../../../../../packages/bonzaiwork-harness/harness.json", { import: "version", eager: true });

/** The version the harness ships now; an unchanged copy in a brain is that version. */
export const DEMO_HARNESS_VERSION = Object.values(MANIFEST).find((value): value is string => typeof value === "string") ?? "";

const ALIASES: Readonly<Record<string, string>> = { share: "delen" };

/** The `description:` in a file's head. */
export function headDescription(text: string): string {
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
  return /^description:\s*(.+)$/m.exec(head)?.[1]?.trim() ?? "";
}

function itemOf(path: string, text: string): HarnessItem[] {
  const match = /\/harness\/(agents|commands|skills)\/(.+)$/.exec(path);
  if (!match) return [];
  const [, folder = "", rest = ""] = match;
  const base = { source: "bundled" as const, version: DEMO_HARNESS_VERSION, description: headDescription(text) };
  if (folder === "skills") return rest.endsWith("/SKILL.md") ? [{ ...base, kind: "skill", name: rest.slice(0, -"/SKILL.md".length) }] : [];
  if (!rest.endsWith(".md") || rest.includes("/")) return [];
  const name = rest.slice(0, -".md".length);
  if (folder === "agents") return [{ ...base, kind: "agent", name }];
  return [{ ...base, kind: "command", name }, ...Object.entries(ALIASES).flatMap(([alias, main]) => (main === name ? [{ ...base, kind: "command" as const, name: alias }] : []))];
}

const ORDER: Readonly<Record<HarnessItem["kind"], number>> = { skill: 0, command: 1, agent: 2 };

export const DEMO_HARNESS: readonly HarnessItem[] = Object.entries(FILES)
  .flatMap(([path, text]) => itemOf(path, text))
  .sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.name.localeCompare(b.name));
