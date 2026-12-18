/**
 * The part of the harness that needs no Node (`@bonzaiwork/harness/items`): which file is a second name for which
 * (`HARNESS_ALIASES`), the description in a file's head (`headDescription`) and the list of items made from a set of
 * files (`harnessItemsFrom`). The server (`harnessItems()` in index.ts), `scripts/manifest.mjs` and the app's demo use
 * this one module, so they cannot drift apart. No import of Node, here or in what this file imports.
 */

/**
 * The kind of an item. `template` is a file a brain got from its PARACODE starter (project-brain-template,
 * bonzaiwork-brain), compared with the same fingerprint rule; `harnessItemsFrom` never makes one.
 */
export type HarnessItemKind = "skill" | "command" | "agent" | "template";

export type HarnessItem = {
  kind: HarnessItemKind;
  name: string;
  /** Files of this item: path inside the item (skills) or the one file name, with content. */
  files: ReadonlyMap<string, string>;
  /** The description in the head of the item's entry file (`headDescription`). */
  description: string;
};

/**
 * A second name for a file of the harness (alias → source, paths under `harness/`): one text, two commands (`/share`
 * is `/delen`, delen-op-verzoek fase 5). Only the source is on disk.
 */
const SHARE_COMMAND = "commands/delen.md";
export const HARNESS_ALIASES: ReadonlyMap<string, string> = new Map([["commands/share.md", SHARE_COMMAND]]);

export function isTeamHarnessItem(item: Pick<HarnessItem, "kind" | "name">): boolean {
  const path = `commands/${item.name.toLowerCase()}.md`;
  return item.kind === "command" && (HARNESS_ALIASES.get(path) ?? path) === SHARE_COMMAND;
}

/**
 * The `description:` in the head of a file (between the first two lines `---`): the rest of that line, trimmed, with
 * one quote (`"` or `'`) at each end taken off. Empty when there is none.
 */
export function headDescription(content: string): string {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content);
  const line = match?.[1].split(/\r?\n/).find((entry) => entry.startsWith("description:"));
  return line ? line.slice("description:".length).trim().replace(/^["']|["']$/g, "") : "";
}

/**
 * The items in a set of harness files (path under `harness/` → text, with "/"): a skill per folder
 * `skills/<name>/` (its files by their path inside the folder, its description from `SKILL.md`), a command per
 * `commands/<name>.md` and an agent per `agents/<name>.md`. A second name (`HARNESS_ALIASES`) whose source is there is
 * an item too, with the source's text. Anything else is left out. Sorted by kind, then by name.
 */
export function harnessItemsFrom(input: ReadonlyMap<string, string>): HarnessItem[] {
  const files = new Map(input);
  for (const [alias, source] of HARNESS_ALIASES) {
    const text = files.get(source);
    if (text !== undefined && !files.has(alias)) files.set(alias, text);
  }
  const skills = new Map<string, Map<string, string>>();
  const items: HarnessItem[] = [];
  for (const [path, content] of files) {
    const [kind, name, ...rest] = path.split("/");
    if (kind === "skills" && name && rest.length) {
      const skill = skills.get(name) ?? new Map<string, string>();
      skill.set(rest.join("/"), content);
      skills.set(name, skill);
    } else if ((kind === "commands" || kind === "agents") && name?.endsWith(".md") && rest.length === 0) {
      items.push({ kind: kind === "commands" ? "command" : "agent", name: name.slice(0, -3), files: new Map([[name, content]]), description: headDescription(content) });
    }
  }
  const skillItems = [...skills.entries()].map(([name, skill]): HarnessItem => ({ kind: "skill", name, files: skill, description: headDescription(skill.get("SKILL.md") ?? "") }));
  return [...skillItems, ...items].sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
}
