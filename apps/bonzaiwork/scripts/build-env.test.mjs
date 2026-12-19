// Run with: node --test apps/bonzaiwork/scripts/build-env.test.mjs
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { buildEnvPath, loadBuildEnv } from "./build-env.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SECRET = "https://secret-value.example.test/never-in-a-message";
const folders = [];

function folder() {
  const dir = mkdtempSync(join(tmpdir(), "bonzaiwork-build-env-"));
  folders.push(dir);
  return dir;
}

function write(dir, text, mode = 0o600) {
  const path = join(dir, "build.env");
  writeFileSync(path, text);
  chmodSync(path, mode);
  return path;
}

afterEach(() => {
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("where the build settings file is", () => {
  test("BONZAIWORK_BUILD_ENV names it; an empty value means no file", () => {
    assert.equal(buildEnvPath({ BONZAIWORK_BUILD_ENV: "/somewhere/build.env" }, "/home/nobody"), "/somewhere/build.env");
    assert.equal(buildEnvPath({ BONZAIWORK_BUILD_ENV: "" }, "/home/nobody"), null);
    assert.equal(buildEnvPath({ BONZAIWORK_BUILD_ENV: "  " }, "/home/nobody"), null);
  });

  test("without a name it is the usual place under the home folder, when the file is there", () => {
    const home = folder();
    assert.equal(buildEnvPath({}, home), null);
    mkdirSync(join(home, ".config", "bonzaiwork"), { recursive: true });
    const usual = write(join(home, ".config", "bonzaiwork"), "BONZAIWORK_KEY_MODE=user\n");
    assert.equal(buildEnvPath({}, home), usual);
  });

  test("XDG_CONFIG_HOME moves the usual place", () => {
    const home = folder();
    const config = folder();
    mkdirSync(join(config, "bonzaiwork"), { recursive: true });
    const moved = write(join(config, "bonzaiwork"), "BONZAIWORK_KEY_MODE=user\n");
    assert.equal(buildEnvPath({ XDG_CONFIG_HOME: config }, home), moved);
  });
});

describe("loading the settings", () => {
  test("reads plain, quoted and multi-line values and comments, and says which names it added", () => {
    const path = write(
      folder(),
      [
        "# a comment",
        "BONZAIWORK_LITELLM_BASE_URL=https://litellm.example.test",
        'BONZAIWORK_PREFERRED_MODELS="a, b"   # trailing comment',
        "BONZAIWORK_SUGGESTED_CONNECTIONS='[",
        '  { "name": "tickets", "label": "Tickets", "url": "https://mcp.example.test/tickets/mcp" },',
        '  { "name": "wiki", "label": "Wiki", "url": "https://mcp.example.test/wiki/mcp" }',
        "]'",
        "",
      ].join("\n"),
    );
    const environment = { BONZAIWORK_BUILD_ENV: path };
    const loaded = loadBuildEnv(environment);
    assert.equal(loaded.path, path);
    assert.deepEqual(loaded.added, ["BONZAIWORK_LITELLM_BASE_URL", "BONZAIWORK_PREFERRED_MODELS", "BONZAIWORK_SUGGESTED_CONNECTIONS"]);
    assert.equal(environment.BONZAIWORK_LITELLM_BASE_URL, "https://litellm.example.test");
    assert.equal(environment.BONZAIWORK_PREFERRED_MODELS, "a, b");
    assert.deepEqual(JSON.parse(environment.BONZAIWORK_SUGGESTED_CONNECTIONS).map((entry) => entry.name), ["tickets", "wiki"]);
  });

  test("a name already set in the environment wins, even when it is set to nothing", () => {
    const path = write(folder(), "BONZAIWORK_KEY_MODE=workspace\nBONZAIWORK_PREFERRED_MODELS=a,b\nBONZAIWORK_DEFAULT_MODEL=model-a\n");
    const environment = { BONZAIWORK_BUILD_ENV: path, BONZAIWORK_KEY_MODE: "user", BONZAIWORK_PREFERRED_MODELS: "" };
    const loaded = loadBuildEnv(environment);
    assert.deepEqual(loaded.added, ["BONZAIWORK_DEFAULT_MODEL"]);
    assert.equal(environment.BONZAIWORK_KEY_MODE, "user");
    assert.equal(environment.BONZAIWORK_PREFERRED_MODELS, "");
  });

  test("no file is no change", () => {
    const environment = { BONZAIWORK_BUILD_ENV: "" };
    assert.deepEqual(loadBuildEnv(environment, folder()), { path: null, added: [] });
    assert.deepEqual(environment, { BONZAIWORK_BUILD_ENV: "" });
  });

  test("a named file that is not there stops the build", () => {
    const missing = join(folder(), "nowhere.env");
    assert.throws(() => loadBuildEnv({ BONZAIWORK_BUILD_ENV: missing }), /BONZAIWORK_BUILD_ENV names a file that does not exist/);
  });

  test("a file other people can read stops the build, without showing a value", { skip: process.platform === "win32" }, () => {
    const path = write(folder(), `BONZAIWORK_LITELLM_BASE_URL=${SECRET}\n`, 0o644);
    const environment = { BONZAIWORK_BUILD_ENV: path };
    assert.throws(
      () => loadBuildEnv(environment),
      (error) => error.message.includes("chmod 600") && !error.message.includes(SECRET),
    );
    assert.equal(environment.BONZAIWORK_LITELLM_BASE_URL, undefined);
  });

  test("a name that is not BONZAIWORK_* stops the build, names it and applies nothing", () => {
    const path = write(folder(), `BONZAIWORK_LITELLM_BASE_URL=${SECRET}\nNODE_OPTIONS=${SECRET}\nGH_TOKEN=${SECRET}\n`);
    const environment = { BONZAIWORK_BUILD_ENV: path };
    assert.throws(
      () => loadBuildEnv(environment),
      (error) => error.message.includes("NODE_OPTIONS") && error.message.includes("GH_TOKEN") && !error.message.includes(SECRET),
    );
    assert.deepEqual(environment, { BONZAIWORK_BUILD_ENV: path });
  });
});

describe("the example file", () => {
  const example = readFileSync(join(repoRoot, "apps/bonzaiwork/build.env.example"), "utf8");

  test("is read by the build as written, with a good LiteLLM address and a good list", async () => {
    const { readSettings } = await import(join(repoRoot, "packages/bonzaiwork-policy/src/index.ts"));
    const { readSuggestions } = await import(join(repoRoot, "packages/bonzaiwork-connections/src/suggestions.ts"));
    const values = parseEnv(example);
    assert.equal(readSettings(values).litellmBaseUrl, "https://litellm.example.test");
    const suggested = readSuggestions(values.BONZAIWORK_SUGGESTED_CONNECTIONS);
    assert.deepEqual(suggested.problems, []);
    assert.deepEqual(suggested.suggestions.map((entry) => entry.name), ["tickets", "wiki"]);
  });

  test("holds only made-up addresses", () => {
    const hosts = [...example.matchAll(/https?:\/\/([^/\s"'<>]+)/g)].map((match) => match[1]);
    assert.ok(hosts.length > 0);
    for (const host of hosts) assert.ok(host.endsWith("example.test"), `the example names a real-looking host (${host.length} characters)`);
  });
});
