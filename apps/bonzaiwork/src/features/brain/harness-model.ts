import type { HarnessItem } from "~/backend/types";
import { copy } from "~/copy";
import { pick } from "~/copy/problems";

import { humanize } from "../settings/shared";

/**
 * Commands of BonzaiWork that are one command with two names (plan §3, P37): `/delen` and `/share`. Both stay
 * to type; the lists show them as one werkwijze with both names (A26).
 */
const COMMAND_ALIASES: Readonly<Record<string, string>> = { share: "delen" };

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
 * The name a person reads for a werkwijze (B1.11), the same in the `/`-menu, the pills and the settings: a Dutch
 * name where the werkwijze's own is no plain Dutch word (an alias by the name it stands for), else its name made
 * readable. What it does is its own description.
 */
export function methodName(name: string): string {
  const main = COMMAND_ALIASES[name] ?? name;
  return pick(copy.settings.methods.names, main) ?? humanize(main);
}
