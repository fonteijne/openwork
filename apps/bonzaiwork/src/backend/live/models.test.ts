// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createLiveBackend } from "./index";

vi.mock("./desktop", async (importOriginal) => ({ ...(await importOriginal<typeof import("./desktop")>()), homeDirectory: async () => null }));

const FOUR = ["bonzai-executor", "bonzai-analyst", "bonzai-explorer", "bonzai-architect"];

/** A server with three projects on one key; it stores each project's default model, and writes down every change. */
function server(defaults: Record<string, unknown>) {
  const puts: { path: string; body: unknown }[] = [];
  const stored = new Map(Object.entries(defaults));
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const method = init?.method ?? "GET";
    const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
    const ids = [...FOUR, "deep", "glm-5"];
    if (url.pathname === "/bonzaiwork/status") {
      return json({
        keyMode: "workspace",
        user: { hasKey: false, keyHint: null, models: [] },
        workspaces: ["ws_1", "ws_2", "ws_3"].map((id) => ({ id, hasKey: true, keyHint: "…0001", models: ids })),
        models: [...FOUR.map((id) => ({ id, efforts: [] })), { id: "deep", efforts: ["max", "low", "default"] }, { id: "glm-5", efforts: [] }],
        defaultModel: "glm-5",
        preferredModels: ["glm-5", "gpt-6-luna"],
      });
    }
    if (url.pathname === "/workspaces") return json({ items: ["ws_1", "ws_2", "ws_3"].map((id) => ({ id, displayName: id, path: `/projects/${id}`, workspaceType: "local" })) });
    const model = /^\/workspace\/([^/]+)\/default-model$/.exec(url.pathname);
    if (model) {
      const id = model[1] ?? "";
      if (method === "PUT") {
        puts.push({ path: url.pathname, body });
        stored.set(id, Reflect.get(Object(body), "model"));
      }
      return json({ model: stored.get(id) ?? null });
    }
    return json({}, 404);
  }));
  return { puts };
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/?server=http://127.0.0.1:9&token=t&hostToken=h");
});
afterEach(() => vi.unstubAllGlobals());

describe("live: models, levels and the one move to Auto · Executor", () => {
  it("reads each key's models with their levels, and calls Auto's four by their names", async () => {
    server({});
    const backend = await createLiveBackend();
    const status = await backend.status();
    expect(status.models.find((model) => model.id === "deep")).toEqual({ id: "deep", name: "deep", efforts: ["low", "max"] });
    expect(status.models.find((model) => model.id === "bonzai-analyst")?.name).toBe("Auto · Analyst");
    const [first] = await backend.projects.list();
    expect(first?.key.models).toContain("deep");
  });

  it("moves projects on the former automatic pick, or on none, to Auto · Executor once; a hand-picked model stays", async () => {
    // The former pick: the build's default among the preferred models the key offers (glm-5).
    const fake = server({ ws_1: { providerID: "litellm", modelID: "glm-5" }, ws_2: { providerID: "litellm", modelID: "deep", variant: "max" } });
    const backend = await createLiveBackend();
    const projects = await backend.projects.list();
    expect(projects.map((project) => project.defaultModel)).toEqual([
      { id: "bonzai-executor", effort: null },
      { id: "deep", effort: "max" },
      { id: "bonzai-executor", effort: null },
    ]);
    expect(fake.puts).toEqual([
      { path: "/workspace/ws_1/default-model", body: { model: { providerID: "litellm", modelID: "bonzai-executor" } } },
      { path: "/workspace/ws_3/default-model", body: { model: { providerID: "litellm", modelID: "bonzai-executor" } } },
    ]);
    // Once: choosing glm-5 again afterwards is the person's choice.
    await backend.projects.setDefaultModel("ws_1", { id: "glm-5", effort: null });
    expect((await backend.projects.list())[0]?.defaultModel).toEqual({ id: "glm-5", effort: null });
    expect(fake.puts).toHaveLength(3);
  });

  it("stores a project's default with its level", async () => {
    const fake = server({});
    const backend = await createLiveBackend();
    const project = await backend.projects.setDefaultModel("ws_2", { id: "deep", effort: "low" });
    expect(fake.puts.at(-1)).toEqual({ path: "/workspace/ws_2/default-model", body: { model: { providerID: "litellm", modelID: "deep", variant: "low" } } });
    expect(project.defaultModel).toEqual({ id: "deep", effort: "low" });
  });
});
