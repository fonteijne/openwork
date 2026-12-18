import { useBackend } from "~/backend/context";
import { useBrains } from "~/backend/queries";

/**
 * Where `/delen` can go, the one rule for the `/` menu and the buttons under the input (A40, P4; laatste ronde,
 * review-2 rij 1 en 2): `hidden` on Mijn agent, which shares with nobody; `locked` in a project without team
 * knowledge (the menu shows it with a lock and the way to add it); else `open`.
 */
export function useShareCommand(projectId: string): "open" | "locked" | "hidden" {
  const backend = useBackend();
  const brains = useBrains();
  if (!backend.capabilities.teamKnowledge) return "hidden";
  if (!backend.capabilities.brains || brains.data === undefined) return "open";
  const own = brains.data.filter((brain) => brain.projectId === projectId);
  if (own.some((brain) => brain.status.kind === "personal")) return "hidden";
  return own.some((brain) => brain.status.kind === "shared") ? "open" : "locked";
}
