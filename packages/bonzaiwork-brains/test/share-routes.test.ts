import { afterEach, expect, test } from "bun:test";
import { join } from "node:path";

import { createBrainsServerHooks, type BrainsHost, type BrainsServerHooks } from "../src/server-hooks.ts";
import { BRAIN_TOOLS } from "../src/mcp.ts";
import { NOT_SHARED_FOLDER, SHARE_LIMITS, SHARE_TOOL, SHARE_TOOL_NAME } from "../src/share.ts";
import { createWorld, type World } from "./world.ts";

let world: World;
let hooks: BrainsServerHooks;
afterEach(async () => {
  hooks?.stop();
  await world?.dispose();
});

const host: BrainsHost = {
  port: 4242,
  engineConfigDirectory: "/engine/config",
  readOnly: false,
  updateEngineMcp: async () => true,
  setEngineGlobalContext: async () => {},
  workspaces: () => [],
  reloadEngineProviders: async () => {},
  onSessionActivity: () => () => {},
  runningSessions: async () => [],
  followSessions: async () => true,
  sessionInfo: async (id) => ({ id, title: "Chat", parentId: null }),
  log: () => {},
};

async function call(path: string, method: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
  const route = hooks.routes.find((candidate) => candidate.method === method && new RegExp(`^${candidate.path.replace(/:[a-zA-Z]+/g, "[^/]+")}$`).test(path));
  if (!route) throw new Error(`no route ${method} ${path}`);
  const names = [...route.path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1]);
  const values = new RegExp(`^${route.path.replace(/:[a-zA-Z]+/g, "([^/]+)")}$`).exec(path)?.slice(1) ?? [];
  const params = Object.fromEntries(names.map((name, index) => [name, values[index]]));
  const request = new Request(`http://local${path}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const response = await route.handle(request, params);
  return { status: response.status, body: await response.json() };
}

async function started() {
  world = await createWorld({});
  hooks = createBrainsServerHooks({ stateDirectory: join(world.root, "state-app"), allowFileProtocol: true, environment: { PATH: process.env.PATH ?? "", HOME: world.root } });
  await hooks.start(host);
}

test("the share list route answers an empty list for everyone who may read", async () => {
  await started();
  const route = hooks.routes.find((candidate) => candidate.method === "GET" && candidate.path === "/bonzaiwork/brains/shares");
  expect(route?.auth).toBe("client");
  expect(await call("/bonzaiwork/brains/shares", "GET")).toEqual({ status: 200, body: { shares: [] } });
});

test("a share id on the decision route is not found, for accept and reject, and a preference id still is too", async () => {
  await started();
  const route = hooks.routes.find((candidate) => candidate.method === "POST" && candidate.path === "/bonzaiwork/brains/proposals/:proposalId");
  expect(route?.auth).toBe("host-token");
  for (const decision of ["accept", "reject"]) {
    const answer = await call("/bonzaiwork/brains/proposals/share_0123456789ab", "POST", { decision, version: "abc" });
    expect(answer.status).toBe(404);
    expect(answer.body).toMatchObject({ code: "proposal_not_found" });
  }
  expect((await call("/bonzaiwork/brains/proposals/share_0123456789ab", "POST", { decision: "maybe" })).body).toMatchObject({ code: "invalid_decision" });
});

test("the tool is a contract only: the AI is not offered it yet, and the limits live in one place", () => {
  expect(BRAIN_TOOLS.map((tool) => tool.name)).not.toContain(SHARE_TOOL_NAME);
  expect(SHARE_TOOL.name).toBe("brein_delen");
  expect(SHARE_TOOL.inputSchema.properties.notities.maxItems).toBe(SHARE_LIMITS.notes);
  expect(SHARE_LIMITS).toMatchObject({ notes: 20, noteBytes: 256 * 1024, totalBytes: 1024 * 1024 });
  expect(NOT_SHARED_FOLDER).toBe("Niet gedeeld");
});
