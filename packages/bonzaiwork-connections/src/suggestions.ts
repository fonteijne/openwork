import { readAddress, readName } from "./validate.ts";

/**
 * The connections a build suggests in "Add connection": each has a fixed name, a label and an address, and one tap
 * adds it (docs/bonzaiwork/specs/personal-connections, AC-9). They are addresses of the team's own services, so
 * they are a build setting like the LiteLLM address and never part of the repository: a JSON list of
 * `{ name, label, url }` in BONZAIWORK_SUGGESTED_CONNECTIONS when the app is built. The build validates it with this
 * file, bakes it into build-config.json, and the desktop entry hands it to the server, which serves it with the
 * capabilities. Without it there are no suggestions and "Add connection" asks for an address.
 */
export const SUGGESTED_CONNECTIONS_ENV = "BONZAIWORK_SUGGESTED_CONNECTIONS";

export type SuggestedConnection = { name: string; label: string; url: string };

/** What was usable, and what was not. A problem names the entry's place in the list, never its content. */
export type SuggestionsRead = { suggestions: SuggestedConnection[]; problems: string[] };

const SUGGESTIONS_MAX = 24;
const LABEL_MAX = 40;
const CONTROL = /[\u0000-\u001F\u007F]/u;
const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(["localhost", "127.0.0.1", "[::1]"]);
const FIELDS: ReadonlySet<string> = new Set(["name", "label", "url"]);

type Entry = { ok: true; value: SuggestedConnection } | { ok: false; problem: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function readEntry(value: unknown, seen: ReadonlySet<string>): Entry {
  if (!isRecord(value)) return { ok: false, problem: "is not an object" };
  if (Object.keys(value).some((key) => !FIELDS.has(key))) return { ok: false, problem: "has a field other than name, label and url" };
  const name = readName(value.name);
  if (!name.ok) return { ok: false, problem: "has no valid name" };
  if (seen.has(name.value)) return { ok: false, problem: "repeats an earlier name" };
  const label = typeof value.label === "string" ? value.label.trim() : "";
  if (!label || label.length > LABEL_MAX || CONTROL.test(label)) return { ok: false, problem: `has no label of 1 to ${LABEL_MAX} characters` };
  const address = readAddress(value.url);
  if (!address.ok) return { ok: false, problem: "has no valid address" };
  // The address is read once more only for its scheme: a service is reached over https, plain http only on this computer.
  const parsed = new URL(address.value);
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && LOOPBACK_HOSTS.has(parsed.hostname))) return { ok: false, problem: "must use https" };
  return { ok: true, value: { name: name.value, label, url: address.value } };
}

/** The usable suggestions of a build setting, in the given order; unset or blank is none. Never throws. */
export function readSuggestions(raw: string | undefined): SuggestionsRead {
  const text = raw?.trim();
  if (!text) return { suggestions: [], problems: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { suggestions: [], problems: [`${SUGGESTED_CONNECTIONS_ENV} is not valid JSON.`] };
  }
  if (!Array.isArray(parsed)) return { suggestions: [], problems: [`${SUGGESTED_CONNECTIONS_ENV} must be a JSON list.`] };
  const suggestions: SuggestedConnection[] = [];
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const [index, entry] of parsed.entries()) {
    if (index >= SUGGESTIONS_MAX) {
      problems.push(`Only the first ${SUGGESTIONS_MAX} suggestions are used.`);
      break;
    }
    const read = readEntry(entry, seen);
    if (!read.ok) {
      problems.push(`Suggestion ${index + 1} ${read.problem}.`);
      continue;
    }
    seen.add(read.value.name);
    suggestions.push(read.value);
  }
  return { suggestions, problems };
}
