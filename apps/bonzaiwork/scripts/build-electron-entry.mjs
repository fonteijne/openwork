/**
 * Builds BonzaiWork's Electron entry into dist-electron/:
 *   main.mjs           the entry (bundled, `electron` external)
 *   server-hooks.js    the openwork-server hooks module (LiteLLM, brains, routines, feedback routes)
 *   build-config.json  settings baked into this build (O3: the LiteLLM URL is fixed per build)
 *
 * Required: BONZAIWORK_LITELLM_BASE_URL. Optional: BONZAIWORK_DEFAULT_MODEL,
 * BONZAIWORK_KEY_MODE (user | workspace), BONZAIWORK_PREFERRED_MODELS
 * (comma-separated LiteLLM model ids; unset keeps the built-in list),
 * BONZAIWORK_SUGGESTED_CONNECTIONS (a JSON list of { name, label, url }: the connections "Add connection"
 * offers, with a fixed address each; unset offers none). The addresses are the team's own, so they are
 * supplied by the build and never kept in the repository: they come from the environment or from the
 * build settings file outside the repository (build-env.mjs; build.env.example shows it).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { applyBuildEnv } from "./build-env.mjs";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(appRoot, "dist-electron");
const repoRoot = resolve(appRoot, "../..");

applyBuildEnv();

// Validates exactly as the app will at runtime (Node 24 strips the TypeScript types).
const { readSettings } = await import(resolve(repoRoot, "packages/bonzaiwork-policy/src/index.ts"));
let settings;
try {
  settings = readSettings(process.env);
} catch (error) {
  console.error(`[bonzaiwork] ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
// The suggested connections are checked as the server will read them; a build with an unusable entry stops here.
const { readSuggestions, SUGGESTED_CONNECTIONS_ENV } = await import(resolve(repoRoot, "packages/bonzaiwork-connections/src/suggestions.ts"));
const suggested = readSuggestions(process.env[SUGGESTED_CONNECTIONS_ENV]);
if (suggested.problems.length) {
  for (const problem of suggested.problems) console.error(`[bonzaiwork] ${problem}`);
  process.exit(1);
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: appRoot, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
run("bun", ["build", "desktop-main/main.ts", "--outfile", "dist-electron/main.mjs", "--target", "node", "--format", "esm", "--external=electron"]);
run("bun", ["build", "../../packages/bonzaiwork-server-hooks/src/server-hooks.ts", "--outfile", "dist-electron/server-hooks.js", "--target", "node", "--format", "esm"]);
writeFileSync(resolve(out, "build-config.json"), `${JSON.stringify({ ...settings, suggestedConnections: suggested.suggestions }, null, 2)}\n`);
console.log(`[bonzaiwork] electron entry built for ${settings.litellmBaseUrl} (${settings.keyMode} keys, ${suggested.suggestions.length} suggested connections)`);
