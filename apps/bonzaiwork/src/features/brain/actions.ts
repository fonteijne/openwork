import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import type { BrainStatus } from "~/backend/types";
import { copy } from "~/copy";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { problemCopy } from "~/copy/problems";
import { errorText } from "~/lib/errors";

import { stoppedSentence } from "./model";

/**
 * Brain actions with one busy flag and one place that refreshes what they
 * change. A failure is a toast in the user's words (DESIGN.md C6); the
 * brain's own state already says what happened.
 */
export function useBrainAction(projectId: string) {
  const backend = useBackend();
  const client = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async <T,>(name: string, task: () => Promise<T>, done?: string): Promise<T | null> => {
    if (busy) return null;
    setBusy(name);
    try {
      const result = await task();
      // A failed push or update comes back as a status, not an error: then say that, never "Gedeeld"
      // (DESIGN.md C2, review #5).
      const failed = statusProblem(result);
      const declined = statusDeclined(result);
      if (failed) reportFailure(failed);
      // Put back only in part, or not at all: the server says why as a notice (B1.3).
      else if (declined) reportFailure(declined, { blocked: true });
      else if (waitedOf(result) === "timeout") toast(copy.brain.updateSlow);
      else if (waitedOf(result) === "fetched") toast(copy.brain.updateLater);
      else if (done) toast(done);
      return result;
    } catch (failure) {
      reportFailure(errorText(failure));
      return null;
    } finally {
      setBusy(null);
      await Promise.all([
        client.invalidateQueries({ queryKey: keys.brains }),
        client.invalidateQueries({ queryKey: keys.brainHistory(projectId) }),
        client.invalidateQueries({ queryKey: keys.attention }),
      ]);
    }
  };
  return { busy, run, brains: backend.brains };
}

/** "Nu bijwerken" says what happened: only looked (another chat runs), or still busy (review #5). */
function waitedOf(value: unknown): string | null {
  return typeof value === "object" && value !== null && "waited" in value && typeof value.waited === "string" ? value.waited : null;
}

function isStatus(value: unknown): value is BrainStatus {
  return typeof value === "object" && value !== null && "state" in value && "error" in value && "unshared" in value;
}

function statusOf(value: unknown): BrainStatus | null {
  return isStatus(value) ? value : typeof value === "object" && value !== null && "status" in value && isStatus(value.status) ? value.status : null;
}

/** The app's own sentence for the status's code when it reports a problem (B1.3); also inside `{ status }`. */
function statusProblem(value: unknown): string | null {
  const status = statusOf(value);
  if (!status) return null;
  const failing = status.state === "error" || status.state === "offline" || status.state === "conflict" || status.state === "read_only";
  return failing ? stoppedSentence(status).sentence : null;
}

/** A way back the server did not take (`not_restored`, `not_reverted`, `revert_conflict`), in the app's sentence. */
function statusDeclined(value: unknown): string | null {
  const notice = statusOf(value)?.notices.find((entry) => entry.code === "not_restored" || entry.code === "not_reverted" || entry.code === "revert_conflict");
  return notice ? problemCopy.notices[notice.code] : null;
}

/** The status in the pill's words (brains plan §8.2). */
export function attention(status: BrainStatus): boolean {
  return status.state === "conflict" || status.state === "error";
}
