/**
 * The names of personal connections (docs/bonzaiwork/specs/personal-connections): one rule for the app and the
 * server. A personal connection `notion` is `my_notion` in the engine. The engine keys a sign-in by name and
 * address together, so the plain name would silently share an account with a project's own connection of the
 * same name and address (spec M-5). The app's name rule cannot make an underscore, so no project connection
 * made in the app can take a name that starts with the prefix.
 */

export const PERSONAL_CONNECTION_PREFIX = "my_";

/** What a person types: lowercase letters, digits and hyphens, as for a project connection. */
export const PERSONAL_CONNECTION_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;

/** Words that are parts of a route, so never a name. */
const ROUTE_WORDS: ReadonlySet<string> = new Set(["capabilities", "projects"]);

/** Whether `name` may be a personal connection's name. */
export function isPersonalConnectionName(name: string): boolean {
  return PERSONAL_CONNECTION_NAME_PATTERN.test(name) && !ROUTE_WORDS.has(name);
}

/** The name the engine knows a personal connection by. */
export function personalConnectionEngineName(name: string): string {
  return `${PERSONAL_CONNECTION_PREFIX}${name}`;
}

/** The person's name for an engine name, or null when the engine name is not a personal connection's. */
export function personalConnectionNameOf(engineName: string): string | null {
  if (!engineName.startsWith(PERSONAL_CONNECTION_PREFIX)) return null;
  const name = engineName.slice(PERSONAL_CONNECTION_PREFIX.length);
  return isPersonalConnectionName(name) ? name : null;
}
