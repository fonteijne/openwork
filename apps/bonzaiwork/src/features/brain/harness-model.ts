import { HARNESS_ALIASES } from "@bonzaiwork/harness/items";

import type { HarnessItem } from "~/backend/types";
import { copy } from "~/copy";
import { pick } from "~/lib/pick";

import { humanize } from "../settings/shared";

const commandName = (path: string): string | null => /^commands\/([^/]+)\.md$/.exec(path)?.[1] ?? null;

/**
 * Commands of BonzaiWork that are one command with two names (plan §3, P37): `/delen` and `/share`, from the
 * harness's own list of second names (`HARNESS_ALIASES`). Both stay to type; the lists show them as one werkwijze
 * with both names (A26).
 */
const COMMAND_ALIASES: Readonly<Record<string, string>> = Object.fromEntries(
  [...HARNESS_ALIASES].flatMap(([alias, source]) => {
    const [second, main] = [commandName(alias), commandName(source)];
    return second && main ? [[second, main]] : [];
  }),
);

/** The share command under either of its names (`/delen`, `/share`). */
export function isShareCommand(name: string): boolean {
  return name === "delen" || COMMAND_ALIASES[name] === "delen";
}

/** A harness item with the other names it answers to. */
export type HarnessEntry = HarnessItem & { names: string[] };

/** One entry per werkwijze: an alias of a bundled command joins the command it stands for (A26). */
export function mergeAliases(items: readonly HarnessItem[]): HarnessEntry[] {
  const entries: HarnessEntry[] = items.map((item) => ({ ...item, names: [item.name] }));
  return entries.filter((entry) => {
    const main = entry.kind === "command" && entry.source === "bundled" ? COMMAND_ALIASES[entry.name] : undefined;
    const target = main ? entries.find((other) => other.kind === "command" && other.source === "bundled" && other.name === main) : undefined;
    if (!target) return true;
    target.names.push(entry.name);
    return false;
  });
}

/**
 * The name a person reads for a werkwijze (B1.11), the same in the `/`-menu, the pills and the settings: the app's
 * name for one of Bonzai's own (an alias by the name it stands for), else its name made readable.
 */
export function methodName(name: string): string {
  const main = COMMAND_ALIASES[name] ?? name;
  return pick(copy.settings.methods.names, main) ?? humanize(main);
}

/** What a werkwijze does, next to its name: the app's words for one of Bonzai's own, else its own description. */
export function methodAbout(name: string, description: string | null | undefined): string | null {
  return pick(copy.settings.methods.about, COMMAND_ALIASES[name] ?? name) ?? (description || null);
}
