/**
 * localStorage that never throws (private windows, blocked site data). Only for
 * per-device conveniences: theme, remembered panel state, drafts.
 */
/** Where Mijn agent is made on the first start (Instellingen → Weergave); the live backend reads it. */
export const DEFAULT_FOLDER_KEY = "bonzaiwork.defaultFolder";
/** Where the chat keeps what the person declined to share, one key per project and chat; the demo's reset wipes them. */
export const DECLINED_SHARES_PREFIX = "bonzaiwork.share-declined.v1.";

export function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Unavailable storage only loses the convenience.
  }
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

/** Removes every key that starts with `prefix`. */
export function removeLocalPrefix(prefix: string): void {
  try {
    const storage = window.localStorage;
    for (const key of Object.keys(storage)) if (key.startsWith(prefix)) storage.removeItem(key);
  } catch {
    // Unavailable storage holds nothing to remove.
  }
}

export function writeLocalJson(key: string, value: unknown): void {
  writeLocal(key, JSON.stringify(value));
}
