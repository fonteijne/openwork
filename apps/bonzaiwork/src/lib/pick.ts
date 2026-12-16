/**
 * The entry of a table for a key (a code, a name), or null when the table has none: a key the app does not know
 * gets the general one at the caller.
 */
export function pick<T>(table: Readonly<Record<string, T>>, code: string | null | undefined): T | null {
  return code !== null && code !== undefined && Object.hasOwn(table, code) ? (table[code] ?? null) : null;
}
