import { copy } from "~/copy";
import { BackendError, type Brain } from "./types";

/**
 * The personal brain's project stays: the app has no way to remove it or take it out of the list
 * (delen-op-verzoek §3a). Both backends ask this before removing or archiving a project; the server
 * itself only refuses "Loskoppelen".
 */
export async function keepPersonalProject(projectId: string, brains: () => Promise<readonly Brain[]>): Promise<void> {
  const personal = (await brains()).find((brain) => brain.status.kind === "personal");
  if (personal?.projectId === projectId) throw new BackendError("personal_required", copy.brain.personal.required, 409);
}
