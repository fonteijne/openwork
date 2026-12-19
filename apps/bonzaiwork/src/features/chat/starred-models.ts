import { useCallback, useSyncExternalStore } from "react";

import { useStatus } from "~/backend/queries";
import { parseLocalJson, readLocal, STARRED_MODELS_KEY, subscribeLocal, writeLocalJson } from "~/lib/storage";

const subscribe = (listener: () => void) => subscribeLocal(STARRED_MODELS_KEY, listener);
/** The stored text, a stable snapshot: it changes only when the stars do. */
const snapshot = () => readLocal(STARRED_MODELS_KEY);

/** The stored stars, or null while the person never starred or unstarred one. */
function readStarred(raw: string | null): string[] | null {
  const value = parseLocalJson(raw);
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : null;
}

/**
 * The starred models, the same in every project on this device, and a toggle. Until the person stars or unstars one,
 * the build's preferred models are the starred ones. Starred models come first in the picker and under "Try another
 * model".
 */
export function useStarredModels(): { starred: readonly string[]; toggle: (id: string) => void } {
  const status = useStatus();
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const starred = readStarred(raw) ?? status.data?.preferredModels ?? [];
  const toggle = useCallback(
    (id: string) => writeLocalJson(STARRED_MODELS_KEY, starred.includes(id) ? starred.filter((entry) => entry !== id) : [...starred, id]),
    [starred],
  );
  return { starred, toggle };
}
