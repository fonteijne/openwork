/**
 * The names people recognise for the connections a build suggests. That list is a setting of the build (spec
 * personal-connections, AC-9), so the app learns it once at start, from the server's capabilities, and the backends
 * hand it over here. `connectionLabel` and the chat's tool steps read it; nothing else writes it.
 */
let suggested: ReadonlyMap<string, string> = new Map();

export function setSuggestedServiceLabels(entries: readonly { name: string; label: string }[]): void {
  suggested = new Map(entries.map((entry) => [entry.name, entry.label]));
}

/** What people call the suggested connection `name`, if the build suggests it. */
export function suggestedServiceLabel(name: string): string | undefined {
  return suggested.get(name);
}
