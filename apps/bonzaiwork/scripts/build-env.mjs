/**
 * The build's settings file: where the settings a build bakes into the app are kept, so nobody types them on the
 * command line of every build (the LiteLLM address, the connections "Add connection" suggests, later the update
 * token). This repository is public and those values are the team's own, so the file lives outside it: one copy
 * for every worktree, and `git add -A` cannot pick it up.
 *
 *   BONZAIWORK_BUILD_ENV=/path/to/file   read this file (it must exist)
 *   BONZAIWORK_BUILD_ENV=                read no file
 *   unset                                read ~/.config/bonzaiwork/build.env (or under $XDG_CONFIG_HOME) when it exists
 *
 * The format is Node's own .env format (build.env.example shows it): NAME=value lines, # comments, quoted values,
 * and a quoted value may span several lines. Only BONZAIWORK_* names are read, and a name that is already set in
 * the environment wins, so one build can still override the file. Messages name files and variables, never values.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";

const FILE_VARIABLE = "BONZAIWORK_BUILD_ENV";

/** The file to read, or null when there is none. */
export function buildEnvPath(environment, home = homedir()) {
  const named = environment[FILE_VARIABLE];
  if (named !== undefined) return named.trim() || null;
  const usual = join(environment.XDG_CONFIG_HOME?.trim() || join(home, ".config"), "bonzaiwork", "build.env");
  return existsSync(usual) ? usual : null;
}

/**
 * Puts the file's settings into `environment`, never over a name that is already set, and returns the names it added.
 * Throws when a named file is missing, can be read by other people, or sets anything but BONZAIWORK_* names; nothing
 * is applied then.
 */
export function loadBuildEnv(environment = process.env, home = homedir()) {
  const path = buildEnvPath(environment, home);
  if (!path) return { path: null, added: [] };
  if (!existsSync(path)) throw new Error(`${FILE_VARIABLE} names a file that does not exist: ${path}`);
  if (process.platform !== "win32" && (statSync(path).mode & 0o077) !== 0) {
    throw new Error(`${path} can be read by other people on this computer; make it private with: chmod 600 "${path}"`);
  }
  const values = parseEnv(readFileSync(path, "utf8"));
  const foreign = Object.keys(values).filter((name) => !name.startsWith("BONZAIWORK_"));
  if (foreign.length) throw new Error(`${path} may only set BONZAIWORK_ names; remove ${foreign.join(", ")}.`);
  const added = [];
  for (const [name, value] of Object.entries(values)) {
    if (environment[name] !== undefined) continue;
    environment[name] = value;
    added.push(name);
  }
  return { path, added };
}

/** For the build scripts: loads the file, says which names it added, and stops the build with the reason when it cannot. */
export function applyBuildEnv(environment = process.env) {
  try {
    const { path, added } = loadBuildEnv(environment);
    if (added.length) console.log(`[bonzaiwork] build settings from ${path}: ${added.join(", ")}`);
  } catch (error) {
    console.error(`[bonzaiwork] ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}
