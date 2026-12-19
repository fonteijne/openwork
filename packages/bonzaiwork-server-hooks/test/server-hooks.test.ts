import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ServerHooksOptions } from "@bonzaiwork/litellm";

import { engineHistoryDatabase } from "../src/engine-history.ts";
import { createCombinedHooks } from "../src/server-hooks.ts";

test("één module met de routes en policies van beide", () => {
  const hooks = createCombinedHooks({ litellm: { settings: { litellmBaseUrl: "https://litellm.example.invalid", defaultModel: null, keyMode: "user", preferredModels: [] } } });
  expect(hooks.allowedProviderIds).toEqual(["litellm"]);
  const paths = hooks.routes.map((route) => `${route.method} ${route.path}`);
  expect(paths).toContain("GET /bonzaiwork/status");
  expect(paths).toContain("POST /bonzaiwork/brains/:workspaceId/pull");
  expect(hooks.enginePolicies()[0]).toEqual({ action: "tool.use", resource: "shell:git *", effect: "deny" });
});

test("the release defaults to local projects and no personal remote, independently of the team switch", async () => {
  const defaults = { teamKnowledge: false, remotePersonalStorage: false };
  const litellm: ServerHooksOptions = { settings: { litellmBaseUrl: "https://litellm.example.invalid", defaultModel: null, keyMode: "user", preferredModels: [] } };
  for (const { environment, expected } of [
    { environment: {}, expected: defaults },
    { environment: { DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE: "true" }, expected: { ...defaults, teamKnowledge: true } },
    { environment: { DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE: "typo" }, expected: defaults },
    { environment: { DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE: "true" }, expected: { ...defaults, remotePersonalStorage: true } },
  ]) {
    const capabilities = createCombinedHooks({ environment, litellm }).routes.find((route) =>
      route.method === "GET" && route.path === "/bonzaiwork/brains/capabilities");
    expect(capabilities?.auth).toBe("client");
    const response = await capabilities?.handle(new Request("http://local/bonzaiwork/brains/capabilities"), {});
    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual(expected);
  }
});

test("engine v2 gets BonzaiWork's own history database, never OpenCode's shared one (#34)", () => {
  const state = mkdtempSync(join(tmpdir(), "bonzaiwork-history-"));
  try {
    const environment = { BONZAIWORK_STATE_DIR: state, HOME: "/home/someone", XDG_DATA_HOME: "/home/someone/.local/share" };
    const hooks = createCombinedHooks({ environment, litellm: { settings: { litellmBaseUrl: "https://litellm.example.invalid", defaultModel: null, keyMode: "user", preferredModels: [] } } });
    const database = hooks.engineHistoryDatabase();
    expect(database).toBe(join(state, "opencode", "opencode.db"));
    expect(database).not.toBe(join(environment.XDG_DATA_HOME, "opencode", "opencode.db"));
    // The engine creates the file; the hook makes sure its folder is there.
    expect(statSync(join(state, "opencode")).isDirectory()).toBe(true);
    expect(existsSync(database)).toBe(false);
  } finally {
    rmSync(state, { recursive: true, force: true });
  }
  // Headless (no Electron entry): under ~/.bonzaiwork, like the brains and routines state.
  expect(engineHistoryDatabase({ HOME: "/home/someone" })).toBe(join("/home/someone", ".bonzaiwork", "opencode", "opencode.db"));
});

test("personal connections are off by default and only the operator lock turns them on", async () => {
  const state = mkdtempSync(join(tmpdir(), "bonzaiwork-connections-flag-"));
  const litellm: ServerHooksOptions = { settings: { litellmBaseUrl: "https://litellm.example.invalid", defaultModel: null, keyMode: "user", preferredModels: [] } };
  try {
    for (const { environment, expected } of [
      { environment: {}, expected: false },
      { environment: { DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS: "true" }, expected: true },
      { environment: { DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS: "false" }, expected: false },
      { environment: { DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS: "typo" }, expected: false },
      // The team and remote switches are separate: they never turn connections on.
      { environment: { DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE: "true", DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE: "true" }, expected: false },
    ]) {
      const hooks = createCombinedHooks({ environment: { ...environment, BONZAIWORK_STATE_DIR: state }, litellm });
      const capabilities = hooks.routes.find((route) => route.method === "GET" && route.path === "/bonzaiwork/connections/capabilities");
      expect(capabilities?.auth).toBe("client");
      expect(await (await capabilities?.handle(new Request("http://local/bonzaiwork/connections/capabilities"), {}))?.json()).toEqual({ personalConnections: expected, suggestions: [] });
      // Off means no entry for any folder, whatever is stored.
      expect(await hooks.engineMcp({ workspaceId: "ws_a", directory: join(state, "a") })).toEqual({});
    }
  } finally {
    rmSync(state, { recursive: true, force: true });
  }
});

test("with the switch on the combined hooks give a folder its personal connections and register no route twice", async () => {
  const state = mkdtempSync(join(tmpdir(), "bonzaiwork-connections-on-"));
  try {
    const hooks = createCombinedHooks({
      environment: { DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS: "true", BONZAIWORK_STATE_DIR: state },
      litellm: { settings: { litellmBaseUrl: "https://litellm.example.invalid", defaultModel: null, keyMode: "user", preferredModels: [] } },
    });
    const add = hooks.routes.find((route) => route.method === "POST" && route.path === "/bonzaiwork/connections");
    expect(add?.auth).toBe("host-token");
    expect(typeof hooks.engineMcp).toBe("function");
    const unique = new Set(hooks.routes.map((route) => `${route.method} ${route.path}`));
    expect(unique.size).toBe(hooks.routes.length);
  } finally {
    rmSync(state, { recursive: true, force: true });
  }
});
