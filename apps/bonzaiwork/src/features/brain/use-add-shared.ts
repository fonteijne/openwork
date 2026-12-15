import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import { BackendError, type CloneJob } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";

/**
 * Why a fetch failed, from its code: the app's own sentence where it has one (the live server and the
 * demo give the same code), else the server's sentence for a git or ssh problem (B12).
 */
export function jobReason(job: Pick<CloneJob, "problem" | "error">): string {
  switch (job.problem) {
    case "not_a_brain":
      return copy.brain.shared.notABrain;
    case "offline":
    case "unreachable":
      return copy.brain.shared.noConnection;
    case "cancelled":
      return copy.brain.shared.cancelled;
    default:
      return job.error ?? copy.errors.generic;
  }
}

/** "done": the layer is linked (also when it was already). "closed": the wait was stopped; the fetch goes on. */
export type AddSharedOutcome = "done" | "failed" | "closed" | "busy";

/**
 * "Gedeelde laag toevoegen" (delen-op-verzoek fase 3, weg c): the server fetches the team's brain
 * into its own folder and links it to the project when it is done. One hook for the window
 * "Nieuw project" and the project's Brein tab, so both say and do the same.
 *
 * `add` starts the fetch (a second call while one runs for the project joins it, on the server) and
 * waits for it. A failed fetch leaves the project without a layer and a sentence in `error`; the
 * next `add` fetches again from scratch. Stopping the wait (the window closed, the page left) does
 * not stop the fetch: the server links the layer by itself when it is done. `projectIsNew`: the
 * project was made a moment ago by the same action, which the sentence then says.
 */
export function useAddShared(projectId: string | null, options: { projectIsNew?: boolean } = {}) {
  const backend = useBackend();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  const { projectIsNew = false } = options;

  const stopWaiting = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
  }, []);
  // Leaving the page stops the wait; nothing is linked or opened afterwards by this hook.
  useEffect(() => stopWaiting, [stopWaiting]);

  const refresh = useCallback(
    (id: string) =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.brains }),
        client.invalidateQueries({ queryKey: keys.brainHistory(id) }),
        client.invalidateQueries({ queryKey: keys.attention }),
      ]),
    [client],
  );

  const add = useCallback(
    async (url: string, target: string | null = projectId): Promise<AddSharedOutcome> => {
      if (!target) return "failed";
      if (pending.current) return "busy";
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError(null);
      const sentence = (reason: string) => (projectIsNew ? copy.brain.shared.failed(reason) : copy.brain.shared.failedHere(reason));
      try {
        const { jobId } = await backend.brains.addShared(target, url);
        const job = await backend.brains.job(jobId, controller.signal);
        if (controller.signal.aborted) return "closed";
        if (job.state !== "done") {
          setError(sentence(jobReason(job)));
          return "failed";
        }
        await refresh(target);
        toast(copy.brain.shared.added);
        return "done";
      } catch (failure) {
        if (controller.signal.aborted) return "closed";
        // The server has it already: that is what was asked for.
        if (failure instanceof BackendError && failure.code === "already_shared") {
          await refresh(target);
          return "done";
        }
        // The server restarted halfway: its job is gone, and so is the half-made fetch.
        if (failure instanceof BackendError && failure.code === "job_not_found") setError(copy.brain.shared.interrupted);
        else setError(projectIsNew ? sentence(errorText(failure)) : errorText(failure));
        return "failed";
      } finally {
        setBusy(false);
        if (pending.current === controller) pending.current = null;
      }
    },
    [backend, projectId, projectIsNew, refresh],
  );

  return { busy, error, clearError: useCallback(() => setError(null), []), add, stopWaiting };
}
