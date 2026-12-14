import type { Brain, Project } from "~/backend/types";

/**
 * Whether the first start still has to run (the gate in app.tsx): the personal brain is missing, or
 * there is no project besides it. Where the server has no brains (`brainsOn` false) there is no
 * personal brain to wait for and the rule is the old one: no project. While a list is still unknown
 * (loading, or failed) the answer is no: a hiccup must not send a person back to the first screen.
 */
export function needsFirstStart(input: { brains: readonly Brain[] | undefined; projects: readonly Project[] | undefined; brainsOn: boolean }): boolean {
  if (!input.projects) return false;
  if (!input.brainsOn) return input.projects.length === 0;
  if (!input.brains) return false;
  const personal = input.brains.find((brain) => brain.status.kind === "personal");
  if (!personal) return true;
  return input.projects.every((project) => project.id === personal.projectId);
}
