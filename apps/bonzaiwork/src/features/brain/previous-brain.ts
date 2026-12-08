import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useBackend } from "~/backend/context";
import { keys, useHarness, useProjects } from "~/backend/queries";
import type { Project } from "~/backend/types";
import { copy } from "~/copy";

/**
 * The brain from before the agent brain (brein-harnas-plan H5, fase 4 PR D): its project, renamed
 * once to "<naam> (tot <datum>)" so the list says what it is. The rename happens here, not on the
 * server: names are the app's. Used wherever "Maak je agent" is offered, so the rename is done
 * before a second "Mijn agent" appears.
 */
export function usePreviousBrain(readOnly: boolean): Project | null {
  const backend = useBackend();
  const client = useQueryClient();
  const harness = useHarness();
  const projects = useProjects();
  const previousId = harness.data?.previous?.projectId ?? null;
  const at = harness.data?.previous?.at ?? null;
  const previous = previousId ? ((projects.data ?? []).find((candidate) => candidate.id === previousId) ?? null) : null;
  const renaming = useRef<string | null>(null);
  useEffect(() => {
    if (!previous || readOnly || renaming.current === previous.id || /\(tot [^)]+\)$/.test(previous.name)) return;
    renaming.current = previous.id;
    const date = new Date(at ?? Date.now()).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
    void backend.projects
      .update(previous.id, { name: copy.brain.harness.previousName(previous.name, date) })
      .then(() => client.invalidateQueries({ queryKey: keys.projects }))
      .catch(() => undefined);
  }, [backend, client, previous, at, readOnly]);
  return previous;
}
