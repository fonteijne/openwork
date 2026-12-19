/**
 * localStorage that never throws (private windows, blocked site data). Only for
 * per-device conveniences: theme, remembered panel state, drafts.
 */
/** Where the chat keeps what the person declined to share, one key per project and chat; the demo's reset wipes them. */
export const DECLINED_SHARES_PREFIX = "bonzaiwork.share-declined.v1.";
/** The models the person starred, for every project on this device (features/chat/starred-models.ts); the demo's reset wipes them. */
export const STARRED_MODELS_KEY = "bonzaiwork.starred-models.v1";

export function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Told the key of every write and removal made here; `subscribeLocal` filters them. */
const changeListeners = new Set<(key: string) => void>();

export function writeLocal(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Unavailable storage only loses the convenience.
  }
  for (const listener of changeListeners) listener(key);
}

/**
 * Calls `listener` after a key that starts with `prefix` changed: written or removed here, or in
 * another window of the app (the browser's `storage` event). Returns the unsubscribe.
 */
export function subscribeLocal(prefix: string, listener: () => void): () => void {
  const here = (key: string) => {
    if (key.startsWith(prefix)) listener();
  };
  const elsewhere = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(prefix)) listener();
  };
  changeListeners.add(here);
  window.addEventListener("storage", elsewhere);
  return () => {
    changeListeners.delete(here);
    window.removeEventListener("storage", elsewhere);
  };
}

/** Stored JSON text read defensively: anything malformed is null. */
export function parseLocalJson(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function readLocalJson(key: string): unknown {
  return parseLocalJson(readLocal(key));
}

/** Removes every key that starts with `prefix`; its subscribers hear of each. */
export function removeLocalPrefix(prefix: string): void {
  let keys: string[] = [];
  try {
    keys = Object.keys(window.localStorage).filter((key) => key.startsWith(prefix));
  } catch {
    // Unavailable storage holds nothing to remove.
  }
  for (const key of keys) writeLocal(key, null);
}

export function writeLocalJson(key: string, value: unknown): void {
  writeLocal(key, JSON.stringify(value));
}
