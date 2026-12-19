import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { MemoryKeyStore, PerUserKeyResolver, PerWorkspaceKeyResolver, redactSecrets } from "../src/keys.ts";
import { createLiteLLMProxy } from "../src/proxy.ts";
import { createServerHooks, type ServerHost } from "../src/server-hooks.ts";

const USER_KEY = "sk-user-virtual-key-0001";
const WORKSPACE_KEY = "sk-workspace-virtual-key-0002";
const ROOT_KEY = "sk-root-virtual-key-0003";
const LOCAL = "bwk_local_test-token-value";

type Seen = { url: string; authorization: string | undefined; body: string };
const seen: Seen[] = [];
let litellm: Server;
let baseUrl = "";

beforeAll(async () => {
  litellm = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    seen.push({ url: req.url ?? "", authorization: req.headers.authorization, body });
    const key = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    if (![USER_KEY, WORKSPACE_KEY, ROOT_KEY].includes(key)) {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: `Authentication Error, Invalid proxy server token passed. Received API Key = ${key}` } }));
      return;
    }
    if (req.url === "/v1/models") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: [{ id: key === USER_KEY ? "gpt-4o-mini" : "claude-sonnet" }] }));
      return;
    }
    if (req.url === "/model_group/info") {
      // Some LiteLLM versions refuse the model info to a key that may only call models (LiteLLM #37810).
      if (key === WORKSPACE_KEY) {
        res.writeHead(403, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { message: `Key ${key} may not read model info` } }));
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: [{ model_group: "gpt-4o-mini", supported_reasoning_efforts: ["high", "low", "default", "medium", "low"] }, { model_group: "text-only", supported_reasoning_efforts: null }] }));
      return;
    }
    if (req.url === "/v1/chat/completions") {
      res.writeHead(200, { "content-type": "text/event-stream", "x-litellm-key-spend": "0.1" });
      res.write("data: first\n\n");
      // The second chunk arrives only after the first was read by the client: proves no buffering.
      setTimeout(() => { res.write("data: second\n\n"); res.end("data: [DONE]\n\n"); }, 150);
      return;
    }
    if (req.url === "/v1/audio/transcriptions") {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: `upstream failed for key ${key}` } }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((resolve) => litellm.listen(0, "127.0.0.1", resolve));
  const address: AddressInfo | string | null = litellm.address();
  if (!address || typeof address === "string") throw new Error("no port");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(() => { litellm.close(); });

async function proxyWith(store = new MemoryKeyStore(), mode: "user" | "workspace" = "user") {
  const resolver = mode === "user" ? new PerUserKeyResolver(store) : new PerWorkspaceKeyResolver(store);
  return { store, handle: createLiteLLMProxy({ litellmBaseUrl: baseUrl, localToken: LOCAL, resolver, fetch: (input, init) => fetch(input, init) }) };
}

function engineRequest(path: string, init: RequestInit = {}, token = LOCAL) {
  return new Request(`http://127.0.0.1/bonzaiwork/litellm/v1/${path}`, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...init.headers } });
}

describe("LiteLLM proxy", () => {
  test("rejects requests without the local token", async () => {
    const { store, handle } = await proxyWith();
    await store.set({ kind: "user" }, USER_KEY);
    const response = await handle(engineRequest("models", {}, "wrong"), { path: "models" });
    expect(response.status).toBe(401);
  });

  test("only forwards known OpenAI-compatible endpoints", async () => {
    const { store, handle } = await proxyWith();
    await store.set({ kind: "user" }, USER_KEY);
    expect((await handle(engineRequest("key/generate", { method: "POST", body: "{}" }), { path: "key/generate" })).status).toBe(404);
  });

  test("swaps the local token for the user's virtual key", async () => {
    const { store, handle } = await proxyWith();
    await store.set({ kind: "user" }, USER_KEY);
    const response = await handle(engineRequest("models"), { path: "models" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: [{ id: "gpt-4o-mini" }] });
    expect(seen.at(-1)?.authorization).toBe(`Bearer ${USER_KEY}`);
  });

  test("per-workspace keys: each workspace reaches LiteLLM with its own key", async () => {
    const { store, handle } = await proxyWith(new MemoryKeyStore(), "workspace");
    await store.set({ kind: "workspace", workspaceId: "ws_a" }, USER_KEY);
    await store.set({ kind: "workspace", workspaceId: "ws_b" }, WORKSPACE_KEY);
    await handle(engineRequest("models"), { path: "models", workspaceId: "ws_a" });
    expect(seen.at(-1)?.authorization).toBe(`Bearer ${USER_KEY}`);
    await handle(engineRequest("models"), { path: "models", workspaceId: "ws_b" });
    expect(seen.at(-1)?.authorization).toBe(`Bearer ${WORKSPACE_KEY}`);
    const missing = await handle(engineRequest("models"), { path: "models", workspaceId: "ws_c" });
    // Engine requests name the conversation; the proxy maps it to its workspace.
    const viaSession = createLiteLLMProxy({
      litellmBaseUrl: baseUrl, localToken: LOCAL, resolver: new PerWorkspaceKeyResolver(store), fetch: (input, init) => fetch(input, init),
      workspaceForSession: async (sessionId) => (sessionId === "ses_b" ? "ws_b" : null),
    });
    await viaSession(engineRequest("models", { headers: { "x-opencode-session": "ses_b" } }), { path: "models" });
    expect(seen.at(-1)?.authorization).toBe(`Bearer ${WORKSPACE_KEY}`);
    expect(missing.status).toBe(401);
    expect((await missing.json()).error.code).toBe("litellm_key_missing");
  });

  test("streams SSE without buffering and drops LiteLLM's key headers", async () => {
    const { store, handle } = await proxyWith();
    await store.set({ kind: "user" }, USER_KEY);
    const response = await handle(engineRequest("chat/completions", { method: "POST", body: JSON.stringify({ stream: true }) }), { path: "chat/completions" });
    expect(response.headers.get("content-type")).toBe("text/event-stream");
    expect(response.headers.get("x-litellm-key-spend")).toBeNull();
    const reader = response.body!.getReader();
    const first = await reader.read();
    expect(new TextDecoder().decode(first.value)).toBe("data: first\n\n");
    let rest = "";
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) rest += new TextDecoder().decode(chunk.value);
    expect(rest).toContain("data: second");
    expect(seen.at(-1)?.body).toBe(JSON.stringify({ stream: true }));
  });

  test("LiteLLM errors reach the engine without the key", async () => {
    const { store, handle } = await proxyWith();
    await store.set({ kind: "user" }, USER_KEY);
    const response = await handle(engineRequest("audio/transcriptions", { method: "POST", body: "audio" }), { path: "audio/transcriptions" });
    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).not.toContain(USER_KEY);
    expect(text).toContain("[redacted]");
  });
});

// A chat that starts in the root of My agent for one project (docs/bonzaiwork/specs/project-chat-root/): the engine asks
// for inference with the chat's id, and the conversation's home (not where the engine runs it) says whose key it is.
describe("a chat that runs in the root of My agent", () => {
  // The three workspaces: My agent itself (its own key), project Alpha (its own key), project Gamma (no key).
  const homes: Record<string, string | null> = { ses_alpha: "ws_alpha", ses_beta: "ws_beta", ses_gamma: "ws_gamma", ses_agent: "ws_agent", ses_unknown: null };
  async function projects(mode: "user" | "workspace" = "workspace") {
    const store = new MemoryKeyStore();
    await store.set({ kind: "workspace", workspaceId: "ws_agent" }, ROOT_KEY);
    await store.set({ kind: "workspace", workspaceId: "ws_alpha" }, USER_KEY);
    await store.set({ kind: "workspace", workspaceId: "ws_beta" }, WORKSPACE_KEY);
    await store.set({ kind: "user" }, USER_KEY);
    const resolver = mode === "user" ? new PerUserKeyResolver(store) : new PerWorkspaceKeyResolver(store);
    return createLiteLLMProxy({ litellmBaseUrl: baseUrl, localToken: LOCAL, resolver, fetch: (input, init) => fetch(input, init), workspaceForSession: async (id) => homes[id] ?? null });
  }
  const turn = (session: string, marker: string, headers: Record<string, string> = {}) =>
    engineRequest("chat/completions", { method: "POST", body: JSON.stringify({ stream: true, marker }), headers: { "x-opencode-session": session, ...headers } });
  const drain = async (response: Response) => { await response.text(); return response; };

  test("two projects at once: each request carries its own project's key, never the root's or the other's", async () => {
    const handle = await projects();
    const before = seen.length;
    const responses = await Promise.all([
      drain(await handle(turn("ses_alpha", "alpha-1"), { path: "chat/completions" })),
      drain(await handle(turn("ses_beta", "beta-1"), { path: "chat/completions" })),
      drain(await handle(turn("ses_alpha", "alpha-2"), { path: "chat/completions" })),
      drain(await handle(turn("ses_beta", "beta-2"), { path: "chat/completions" })),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200, 200]);
    const keyOf = (marker: string) => seen.slice(before).find((entry) => entry.body.includes(`"marker":"${marker}"`))?.authorization;
    expect([keyOf("alpha-1"), keyOf("alpha-2")]).toEqual([`Bearer ${USER_KEY}`, `Bearer ${USER_KEY}`]);
    expect([keyOf("beta-1"), keyOf("beta-2")]).toEqual([`Bearer ${WORKSPACE_KEY}`, `Bearer ${WORKSPACE_KEY}`]);
    expect(seen.slice(before).some((entry) => entry.authorization === `Bearer ${ROOT_KEY}`)).toBe(false);
  });

  test("a project without a key is refused; no request reaches LiteLLM with another workspace's key", async () => {
    const handle = await projects();
    const before = seen.length;
    const refused = await handle(turn("ses_gamma", "gamma"), { path: "chat/completions" });
    expect(refused.status).toBe(401);
    expect((await refused.json()).error.code).toBe("litellm_key_missing");
    expect(seen.length).toBe(before);
  });

  test("a chat whose home cannot be told has no key in the per-project mode, rather than the root's or a sibling's", async () => {
    const handle = await projects();
    const before = seen.length;
    const refused = await handle(turn("ses_unknown", "unknown"), { path: "chat/completions" });
    expect(refused.status).toBe(401);
    expect((await refused.json()).error.code).toBe("litellm_key_missing");
    expect(seen.length).toBe(before);
  });

  test("what the request says about a workspace does not choose the key", async () => {
    const handle = await projects();
    const before = seen.length;
    const misleading = await handle(
      engineRequest("chat/completions", { method: "POST", body: JSON.stringify({ stream: true, marker: "forged", workspaceId: "ws_agent", metadata: { workspace: "ws_agent" } }),
        headers: { "x-opencode-session": "ses_alpha", "x-workspace-id": "ws_agent", "x-openwork-workspace-id": "ws_agent", "x-opencode-directory": "/the/root" } }),
      { path: "chat/completions" },
    );
    await misleading.text();
    expect(seen.slice(before).find((entry) => entry.body.includes('"marker":"forged"'))?.authorization).toBe(`Bearer ${USER_KEY}`);
  });

  test("with one key per person every chat uses it, in the root or not", async () => {
    const handle = await projects("user");
    const before = seen.length;
    for (const session of ["ses_alpha", "ses_gamma", "ses_unknown", "ses_agent"]) await (await handle(turn(session, `person-${session}`), { path: "chat/completions" })).text();
    expect(seen.slice(before).map((entry) => entry.authorization)).toEqual(Array(4).fill(`Bearer ${USER_KEY}`));
  });
});

describe("redactSecrets", () => {
  test("removes given secrets and key-shaped strings", () => {
    expect(redactSecrets("a secret-value b", ["secret-value"])).toBe("a [redacted] b");
    expect(redactSecrets("key sk-abcdef123456 used", [])).toBe("key [redacted] used");
  });
});

describe("server hooks", () => {
  function fakeHost(updates: unknown[], workspaceIds = ["ws_a"]): ServerHost {
    return {
      port: 9999,
      readOnly: false,
      workspaces: () => workspaceIds.map((id) => ({ id, path: `/tmp/${id}` })),
      workspaceForSession: async () => "ws_a",
      updateEngineProviders: async (update) => { updates.push(update); return true; },
      reloadEngineProviders: async () => {},
      externalFetch: (input, init) => fetch(input, init),
      log: () => {},
    };
  }

  test("routes wait until the hooks have started", async () => {
    const hooks = createServerHooks({ settings: { litellmBaseUrl: baseUrl, defaultModel: null, keyMode: "workspace", preferredModels: [] }, keyStore: new MemoryKeyStore(), localToken: LOCAL });
    const putKey = hooks.routes.find((route) => route.method === "PUT" && route.path === "/bonzaiwork/keys/workspace/:workspaceId")!;
    const early = putKey.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ key: WORKSPACE_KEY }) }), { workspaceId: "ws_a" });
    await hooks.start(fakeHost([]));
    expect((await early).status).toBe(200);
  });

  test("allows only litellm and writes the provider entry with LiteLLM's models", async () => {
    const updates: unknown[] = [];
    const store = new MemoryKeyStore();
    const hooks = createServerHooks({ settings: { litellmBaseUrl: baseUrl, defaultModel: null, keyMode: "user", preferredModels: ["glm-5", "gpt-4o-mini"] }, keyStore: store, localToken: LOCAL });
    expect(hooks.allowedProviderIds).toEqual(["litellm"]);
    await hooks.start(fakeHost(updates));
    const putKey = hooks.routes.find((route) => route.method === "PUT" && route.path === "/bonzaiwork/keys/user")!;

    const rejected = await putKey.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ key: "sk-not-a-real-key-999" }) }), {});
    expect(rejected.status).toBe(400);
    expect(await rejected.text()).not.toContain("sk-not-a-real-key-999");

    const accepted = await putKey.handle(new Request("http://x", { method: "PUT", body: JSON.stringify({ key: USER_KEY }) }), {});
    expect(accepted.status).toBe(200);
    const status = await accepted.json();
    expect(JSON.stringify(status)).not.toContain(USER_KEY);
    expect(status.user).toEqual({ hasKey: true, keyHint: "…0001", models: ["gpt-4o-mini"] });
    expect(status.defaultModel).toBe("gpt-4o-mini");
    expect(status.preferredModels).toEqual(["glm-5", "gpt-4o-mini"]);
    // The model's levels from LiteLLM's model info, once each and from fastest to deepest.
    expect(status.models).toEqual([{ id: "gpt-4o-mini", efforts: ["low", "medium", "high"] }]);
    expect(updates.at(-1)).toEqual({
      providers: {
        litellm: {
          npm: "@ai-sdk/openai-compatible", name: "LiteLLM", options: { baseURL: "http://127.0.0.1:9999/bonzaiwork/litellm/v1", apiKey: LOCAL },
          models: { "gpt-4o-mini": { name: "gpt-4o-mini", variants: { low: { reasoningEffort: "low" }, medium: { reasoningEffort: "medium" }, high: { reasoningEffort: "high" } } } },
        },
      },
      disabledProviders: ["openwork", "opencode", "openwork-free"],
    });
    expect(JSON.stringify(updates)).not.toContain(USER_KEY);
  });

  test("each key keeps its own model list: a project sees what its key offers, the engine gets them all", async () => {
    const store = new MemoryKeyStore();
    await store.set({ kind: "workspace", workspaceId: "ws_a" }, USER_KEY);
    await store.set({ kind: "workspace", workspaceId: "ws_b" }, WORKSPACE_KEY);
    await store.set({ kind: "workspace", workspaceId: "ws_c" }, WORKSPACE_KEY);
    const updates: unknown[] = [];
    const logs: unknown[] = [];
    const hooks = createServerHooks({ settings: { litellmBaseUrl: baseUrl, defaultModel: null, keyMode: "workspace", preferredModels: [] }, keyStore: store, localToken: LOCAL });
    const before = seen.length;
    await hooks.start({ ...fakeHost(updates, ["ws_a", "ws_b", "ws_c", "ws_d"]), log: (...entry) => { logs.push(entry); } });
    // Two keys, two requests: projects that share a key share its list.
    expect(seen.slice(before).filter((entry) => entry.url === "/v1/models")).toHaveLength(2);
    // A key that may not read the model info still gets its models, without levels.
    expect(JSON.stringify(logs)).toContain("LiteLLM gave no reasoning levels");
    expect(JSON.stringify(logs)).not.toContain(WORKSPACE_KEY);
    const statusRoute = hooks.routes.find((route) => route.path === "/bonzaiwork/status")!;
    const status = await (await statusRoute.handle(new Request("http://x"), {})).json();
    expect(status.workspaces).toEqual([
      { id: "ws_a", hasKey: true, keyHint: "…0001", models: ["gpt-4o-mini"] },
      { id: "ws_b", hasKey: true, keyHint: "…0002", models: ["claude-sonnet"] },
      { id: "ws_c", hasKey: true, keyHint: "…0002", models: ["claude-sonnet"] },
      { id: "ws_d", hasKey: false, keyHint: null, models: [] },
    ]);
    expect(status.user).toEqual({ hasKey: false, keyHint: null, models: [] });
    expect(status.models).toEqual([{ id: "claude-sonnet", efforts: [] }, { id: "gpt-4o-mini", efforts: ["low", "medium", "high"] }]);
    // No levels is an empty list, so the engine offers none of its own.
    expect(updates.at(-1)).toMatchObject({ providers: { litellm: { models: { "claude-sonnet": { name: "claude-sonnet", variants: {} }, "gpt-4o-mini": { name: "gpt-4o-mini" } } } } });
    expect(JSON.stringify(status)).not.toContain(WORKSPACE_KEY);
  });
});
