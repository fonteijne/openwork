import { useCallback, useState } from "react";

import { BackendError } from "~/backend/types";
import { copy } from "~/copy";

import { recordError } from "./recent-errors";

/**
 * One readable sentence for any failure (DESIGN.md C6, T2). Backends write
 * their BackendError messages in Dutch (the live client translates server
 * codes), so those show as written; never raw provider text or stack traces.
 */
export function errorText(error: unknown): string {
  if (error instanceof BackendError) return error.message;
  if (error instanceof TypeError) return copy.errors.server.network;
  return copy.errors.generic;
}

/**
 * The failure of an action, for an `InlineError` beside it (T2): `fail` keeps its sentence, `clear` drops it when the
 * person tries again or the thing it was about goes away.
 */
export function useFailure() {
  const [failure, setFailure] = useState<string | null>(null);
  const fail = useCallback((error: unknown) => {
    const sentence = errorText(error);
    recordError(`failure: ${sentence}`);
    setFailure(sentence);
  }, []);
  const clear = useCallback(() => setFailure(null), []);
  return { failure, fail, clear };
}
