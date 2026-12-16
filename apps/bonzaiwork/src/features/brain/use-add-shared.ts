import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import { BackendError, type CloneJob } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { pick } from "~/copy/problems";
import { errorText } from "~/lib/errors";

/**
 * Why a fetch failed, in the app's own sentence for its code (B1.3, B1.4), in the verb of the place that asked
 * (`verb`: "Nieuw project" fetches, a project's settings add; C2). `detail` is what the server (or the demo)
 * said, for behind "Technische details" only. `code`: the problem, so the place can say what helps.
 */
export type AddSharedError = { sentence: string; detail: string | null; code: string | null };

/** The verb of the place that adds the team knowledge (C2). */
export type AddSharedVerb = "fetch" | "add";

export function fetchProblem(job: Pick<CloneJob, "problem" | "error">, verb: AddSharedVerb = "fetch"): AddSharedError {
  const table = copy.brain.shared.problems;
  const own = verb === "add" ? pick<string>(table.add, job.problem) : null;
  const sentence = own ?? pick(table.sentences, job.problem) ?? (verb === "add" ? table.add.general : table.general);
  return { sentence, detail: job.problem === "cancelled" ? null : job.error, code: job.problem };
}

/** "done": the layer is linked (also when it was already). "closed": the wait was stopped; the fetch goes on. */
export type AddSharedOutcome = "done" | "failed" | "closed" | "busy";

/**
 * "Teamkennis toevoegen" (delen-op-verzoek fase 3, weg c): the server fetches the team knowledge into its
 * own folder and links it to the project when it is done. One hook for the window "Nieuw project" and the
 * project's Teamkennis group, so both say and do the same.
 *
 * `add` starts the fetch (a second call while one runs for the project joins it, on the server) and waits
 * for it. A failed fetch leaves the project without team knowledge and its reason in `error`; the next
 * `add` fetches again from scratch. Stopping the wait (the window closed, the page left) does not stop the
 * fetch: the server links it by itself when it is done, and the list of brains is asked again right then,
 * so the team knowledge shows at once and not at the next poll (A13).
 */
export function useAddShared(projectId: string | null, verb: AddSharedVerb) {
  const backend = useBackend();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AddSharedError | null>(null);
  const pending = useRef<AbortController | null>(null);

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
    async (url: string, options: { target?: string | null; empty?: boolean; toast?: boolean } = {}): Promise<AddSharedOutcome> => {
      const target = options.target ?? projectId;
      if (!target) return "failed";
      if (pending.current) return "busy";
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError(null);
      let jobId: string | null = null;
      try {
        ({ jobId } = await backend.brains.addShared(target, url));
        const job = await backend.brains.job(jobId, controller.signal);
        if (controller.signal.aborted) {
          void refresh(target);
          return "closed";
        }
        if (job.state !== "done") {
          setError(fetchProblem(job, verb));
          return "failed";
        }
        await refresh(target);
        if (options.toast !== false) toast(options.empty ? copy.brain.shared.setUpDone : copy.brain.shared.added);
        return "done";
      } catch (failure) {
        if (controller.signal.aborted) {
          // Nobody waits any more, but the fetch goes on: once it ends, the list shows it (A13).
          if (jobId) void backend.brains.job(jobId).then(() => refresh(target), () => undefined);
          return "closed";
        }
        // The server has it already: that is what was asked for.
        if (failure instanceof BackendError && failure.code === "already_shared") {
          await refresh(target);
          return "done";
        }
        // The server restarted halfway: its job is gone, and so is the half-made fetch.
        if (failure instanceof BackendError && failure.code === "job_not_found") setError(fetchProblem({ problem: "interrupted", error: null }, verb));
        else setError({ sentence: errorText(failure), detail: null, code: failure instanceof BackendError ? failure.code : null });
        return "failed";
      } finally {
        setBusy(false);
        if (pending.current === controller) pending.current = null;
      }
    },
    [backend, projectId, refresh, verb],
  );

  return { busy, error, clearError: useCallback(() => setError(null), []), add, stopWaiting };
}
