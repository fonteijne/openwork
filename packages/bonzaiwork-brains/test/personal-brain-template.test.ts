import { afterEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

import { PERSONAL_BRAIN_TEMPLATE } from "../src/personal-brain-template.ts";
import { createGit } from "../src/git.ts";
import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks } from "../src/server-hooks.ts";
import { TEMPLATE_FILES } from "../src/template-files.ts";
import { applyTemplate, brainTemplateLabel, templateTargets } from "../src/template.ts";

const cleanup: string[] = [];
let hooks: BrainsServerHooks | undefined;
afterEach(async () => {
  hooks?.stop();
  hooks = undefined;
  for (const path of cleanup.splice(0)) await rm(path, { recursive: true, force: true });
});

async function temp(prefix: string): Promise<string> {
  const path = await mkdtemp(join(tmpdir(), prefix));
  cleanup.push(path);
  return path;
}

/** The starter as a new personal brain gets it: path in the brain → content. */
const starter = new Map([...templateTargets("personal")].map(([target, source]) => [target, TEMPLATE_FILES.get(source) ?? ""]));

async function listFiles(root: string, dir = root): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await listFiles(root, path));
    else found.push(relative(root, path).split(sep).join("/"));
  }
  return found.sort();
}

type Context = { instructions: string | null; skills: Record<string, string> };

function fakeHost(workspaces: Array<{ id: string; path: string }>): BrainsHost & { context: Context | null } {
  const host: BrainsHost & { context: Context | null } = {
    port: 4242, readOnly: false, context: null,
    workspaces: () => workspaces,
    reloadEngineProviders: async () => {},
    onSessionActivity: () => () => {},
    runningSessions: async () => [],
    sessionInfo: async (id) => ({ id, title: "Chat", parentId: null }),
    updateEngineMcp: async () => true,
    setEngineGlobalContext: async (input) => { host.context = input; },
    log: () => {},
  };
  return host;
}

describe("persoonlijk-brein-sjabloon", () => {
  test("het meegeleverde sjabloon komt uit fonteijne/bonzaiwork-brain", () => {
    expect(PERSONAL_BRAIN_TEMPLATE.repository).toBe("https://github.com/fonteijne/bonzaiwork-brain");
    expect(PERSONAL_BRAIN_TEMPLATE.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(brainTemplateLabel("personal")).toBe(`bonzaiwork-brain@${PERSONAL_BRAIN_TEMPLATE.commit.slice(0, 12)}`);
    for (const path of ["AGENTS.md", "CLAUDE.md", "SOUL.md", "USER.md", "_system/Registry.md", "HARNESS/MAP.md", "HARNESS/harness/validate.py", "00 Inbox/.gitkeep"]) {
      expect(starter.has(path)).toBe(true);
    }
    // Finder litter in the template repository is left out when it is pulled.
    expect([...starter.keys()].some((path) => path.endsWith(".DS_Store"))).toBe(false);
  });

  test("een lege map krijgt het sjabloon zoals het is, ook wat geen Markdown is", async () => {
    const root = await temp("personal-brain-");
    const result = await applyTemplate(root, { kind: "personal", name: "Mijn agent", description: "", now: new Date("2026-12-04T10:00:00Z") });
    expect(result).toEqual({ written: [...starter.keys()].sort(), extendedAgents: false, template: brainTemplateLabel("personal") });
    expect(await listFiles(root)).toEqual([...starter.keys()].sort());
    for (const [path, content] of starter) expect(await readFile(join(root, path), "utf8")).toBe(content);
    // No OKF bundle and no placeholders filled in.
    expect(existsSync(join(root, "knowledge"))).toBe(false);
    expect(await readFile(join(root, "AGENTS.md"), "utf8")).not.toContain("Mijn agent");
    expect((await applyTemplate(root, { kind: "personal", name: "Mijn agent", description: "", now: new Date() })).written).toEqual([]);
  });

  test("de agent heet naar zijn map, niet naar de kop van de router", async () => {
    const state = await temp("state-");
    const vault = join(state, "Mijn agent");
    const host = fakeHost([{ id: "ws_mijn", path: vault }]);
    hooks = createBrainsServerHooks({ stateDirectory: state, environment: { PATH: process.env.PATH ?? "", HOME: state } });
    await hooks.start(host);
    const register = hooks.routes.find((route) => route.method === "PUT" && route.path === "/bonzaiwork/brains/:workspaceId");
    const response = await register?.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ kind: "personal" }) }), { workspaceId: "ws_mijn" });
    expect(response?.status).toBe(200);
    expect(await readFile(join(vault, "AGENTS.md"), "utf8")).toStartWith("# AGENTS.md — PARA + CODE Brain Router");
    expect(await hooks.todayAccess.brains()).toEqual([expect.objectContaining({ id: "ws_mijn", name: "Mijn agent", description: "", kind: "personal" })]);
  });

  test("Mijn agent krijgt het sjabloon in één commit die het sjabloon noemt", async () => {
    const state = await temp("state-");
    const vault = join(state, "Mijn agent");
    const host = fakeHost([{ id: "ws_mijn", path: vault }]);
    hooks = createBrainsServerHooks({ stateDirectory: state, environment: { PATH: process.env.PATH ?? "", HOME: state } });
    await hooks.start(host);
    const register = hooks.routes.find((route) => route.method === "PUT" && route.path === "/bonzaiwork/brains/:workspaceId");
    const response = await register?.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ kind: "personal" }) }), { workspaceId: "ws_mijn" });
    expect(response?.status).toBe(200);
    const git = await createGit({ stateDirectory: join(state, "check") });
    const where = { cwd: vault, gitDir: join(state, "history", "ws_mijn.git"), workTree: vault };
    expect((await git.ok(["log", "--format=%s"], where)).trim().split("\n")).toEqual(["Brein ingericht"]);
    expect(await git.ok(["log", "-1", "--format=%B"], where)).toContain(`Sjabloon: ${brainTemplateLabel("personal")}`);
    expect(await git.ok(["show", "HEAD:SOUL.md"], where)).toBe(starter.get("SOUL.md") ?? "");
  });

  test("BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0: een nieuw persoonlijk brein krijgt het oude sjabloon", async () => {
    const state = await temp("state-");
    const vault = await temp("vault-");
    const host = fakeHost([{ id: "ws_mijn", path: vault }]);
    hooks = createBrainsServerHooks({ stateDirectory: state, environment: { PATH: process.env.PATH ?? "", HOME: state, BONZAIWORK_PERSONAL_BRAIN_TEMPLATE: "0" } });
    await hooks.start(host);
    const register = hooks.routes.find((route) => route.method === "PUT" && route.path === "/bonzaiwork/brains/:workspaceId");
    const response = await register?.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ kind: "personal" }) }), { workspaceId: "ws_mijn" });
    expect(response?.status).toBe(200);
    expect(existsSync(join(vault, "_meta/voorkeuren.md"))).toBe(true);
    expect(existsSync(join(vault, "knowledge/index.md"))).toBe(true);
    expect(existsSync(join(vault, "SOUL.md"))).toBe(false);
    expect(host.context?.instructions).toContain("# Mijn agent");
    expect(host.context?.instructions).not.toContain("PARA + CODE");
  });
});
