import { copy } from "~/copy";

import type { Look } from "./look";

/**
 * Starters (assessment I-4, brief §6/§10): a chip under the name that seeds a name suggestion, a
 * look and the project's instructions. Client data only; nothing a template route would add.
 */
export type StarterId = "offertes" | "klantenservice" | "marketing" | "financien";

export type Starter = {
  id: StarterId;
  /** The chip's word and the suggested project name. */
  name: string;
  look: Look;
  /** Seeds the project's AGENTS.md; the person can change it under "Meer" or later in Agent. */
  instructions: string;
};

const words = copy.starters.projects;

export const STARTERS: readonly Starter[] = [
  { id: "offertes", ...words.offertes, look: { icon: "briefcase", color: "jade" } },
  { id: "klantenservice", ...words.klantenservice, look: { icon: "users", color: "blue" } },
  { id: "marketing", ...words.marketing, look: { icon: "megaphone", color: "violet" } },
  { id: "financien", ...words.financien, look: { icon: "chart", color: "amber" } },
];

export function starterById(id: string | null): Starter | null {
  return STARTERS.find((starter) => starter.id === id) ?? null;
}
