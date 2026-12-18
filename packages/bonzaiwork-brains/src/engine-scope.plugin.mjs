// An engine plugin, loaded by the OpenCode v2 engine from a folder the server writes it to (project-root.ts). It has no
// dependencies and is also tested as the text that ships (test/project-root.test.ts).
//
// A conversation that runs in the root of My agent for one project (docs/bonzaiwork/specs/project-chat-root/) carries a
// rule with the action "bonzaiwork.scope" and the project's folder as its resource. The engine's own rules close `read`
// and `edit` outside that folder, but `grep` and `glob` ask only for their pattern, never for the folder they search
// (measured: scripts/bonzaiwork/spikes/brains/root-first-probe.mjs, m7). This plugin closes that gap: it fills the
// folder in when a search names none, and refuses a search of any other folder of My agent. Without that rule it does
// nothing. Sub-tasks and forks carry the rule too (m9), so one conversation's limits hold for all of them.
import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

const SCOPE_ACTION = "bonzaiwork.scope";
const SEARCHES = new Set(["grep", "glob"]);
/** Folders of My agent a chat may read (never write); a search there is fine. */
const READABLE = ["HARNESS", "_system"];
const KEPT = 500;

const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);

/** The project folder (relative to the root, with `/`) a conversation's rules carry, or null. */
export function scopeOf(permissions) {
  if (!Array.isArray(permissions)) return null;
  const rule = permissions.find((entry) => isRecord(entry) && entry.action === SCOPE_ACTION && entry.effect === "allow" && typeof entry.resource === "string" && entry.resource);
  return rule ? rule.resource.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "") : null;
}

/** The real path of a path that may not exist yet: its closest existing folder resolved, the rest as written. */
function real(path) {
  const rest = [];
  let current = resolve(path);
  for (;;) {
    try { return join(realpathSync.native(current), ...rest); }
    catch {
      const parent = dirname(current);
      if (parent === current) return resolve(path);
      rest.unshift(basename(current));
      current = parent;
    }
  }
}

/**
 * What a search in a conversation with this scope may do. `path` is the folder the search names (absent: the folder it
 * runs in). Returns { path } to run it with, or { refuse } with the sentence the model reads. A path outside the root of
 * My agent is not this plugin's business: the engine's own rules apply, as before.
 */
export function decide({ scope, root, path }) {
  const folder = join(root, ...scope.split("/"));
  const closed = `Zoek in de map van dit project (${scope}) of in HARNESS en _system. De rest van My agent is voor dit gesprek dicht.`;
  if (path === undefined || path === null || path === "") return { path: folder };
  const inRoot = relative(real(root), real(isAbsolute(path) ? path : resolve(root, path)));
  if (inRoot === ".." || inRoot.startsWith(`..${sep}`) || isAbsolute(inRoot)) return { path };
  const segments = inRoot === "" ? [] : inRoot.split(sep);
  const inProject = segments.length >= scope.split("/").length && scope.split("/").every((part, index) => segments[index] === part);
  return inProject || (segments.length > 0 && READABLE.includes(segments[0])) ? { path } : { refuse: closed };
}

/** A glob pattern that climbs out of the folder it searches, or starts somewhere else. */
export function climbs(pattern) {
  const value = String(pattern ?? "").replace(/\\/g, "/");
  return value.split("/").includes("..") || /^([A-Za-z]:)?\//.test(value);
}

export default {
  id: "bonzaiwork.project-scope",
  async setup(context) {
    // Per conversation: the folder and the root it runs in, or null (not scoped). Its rules never change after creation.
    const known = new Map();
    const lookup = async (sessionID) => {
      if (known.has(sessionID)) return known.get(sessionID);
      const info = await context.session.get({ sessionID });
      const scope = scopeOf(info?.permissions);
      const root = info?.location?.directory ?? context.location?.directory ?? null;
      const found = scope && root ? { scope, root } : null;
      if (scope && !root) throw new Error("no folder for a scoped conversation");
      if (known.size >= KEPT) known.delete(known.keys().next().value);
      known.set(sessionID, found);
      return found;
    };
    const before = await context.tool.hook("execute.before", async (event) => {
      if (!SEARCHES.has(event.tool) || !isRecord(event.input)) return;
      const found = await lookup(event.sessionID).catch(() => null);
      // Only a search that names no folder is moved: it means "where I am", and where the model is, is the project.
      if (found && (event.input.path === undefined || event.input.path === null || event.input.path === "")) {
        event.input.path = decide({ scope: found.scope, root: found.root, path: undefined }).path;
      }
    });
    const evaluate = await context.permission.hook("evaluate", async (event) => {
      if (!SEARCHES.has(event.action)) return;
      const refuse = (message) => { event.effect = "deny"; event.message = message; };
      let found;
      try { found = await lookup(event.sessionID); }
      catch { return refuse("De grenzen van dit gesprek konden niet worden gelezen; de zoekopdracht is niet uitgevoerd."); }
      if (!found) return;
      const target = event.metadata?.path;
      // Every search of a scoped conversation names its folder by now (execute.before). One that does not is not run.
      if (typeof target !== "string" || !target) return refuse("Het zoekpad is niet bekend; de zoekopdracht is niet uitgevoerd.");
      const verdict = decide({ scope: found.scope, root: found.root, path: target });
      if (verdict.refuse) return refuse(verdict.refuse);
      if (event.action === "glob" && Array.isArray(event.resources) && event.resources.some(climbs)) {
        return refuse("Een zoekpatroon met `..` of een absoluut pad is voor dit gesprek dicht. Zoek in de map van dit project.");
      }
    });
    return async () => { await before.dispose(); await evaluate.dispose(); };
  },
};
