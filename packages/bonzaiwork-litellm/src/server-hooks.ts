import { randomBytes } from "node:crypto";

import {
  ALLOWED_PROVIDER_IDS,
  HIDDEN_PROVIDER_IDS,
  LITELLM_PROVIDER_ID,
  LOCAL_ROUTE_PREFIX,
  liteLLMProviderEntry,
  pickDefaultModel,
  readSettings,
  type BonzaiworkSettings,
  type LiteLLMModel,
  type ReasoningEffort,
} from "@bonzaiwork/policy";

import {
  MemoryKeyStore,
  PerUserKeyResolver,
  PerWorkspaceKeyResolver,
  registeredKeyStore,
  redactSecrets,
  scopeKey,
  type KeyResolver,
  type KeyScope,
  type KeyStore,
} from "./keys.ts";
import { createLiteLLMProxy, LiteLLMError, listLiteLLMEfforts, listLiteLLMModels, type Fetch } from "./proxy.ts";

/**
 * openwork-server hooks module (OPENWORK_SERVER_HOOKS). These types mirror
 * apps/server/src/downstream-hooks.ts structurally, so this package never
 * imports server internals; the server validates the shape at load time.
 */
type Log = (level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>) => void;

export type ServerHost = {
  port: number;
  readOnly: boolean;
  workspaces(): Array<{ id: string; path: string }>;
  workspaceForSession(sessionId: string): Promise<string | null>;
  updateEngineProviders(update: { providers: Record<string, Record<string, unknown> | null>; disabledProviders?: string[] }): Promise<boolean>;
  reloadEngineProviders(): Promise<void>;
  externalFetch: Fetch;
  log: Log;
};

export type ServerRoute = {
  method: string;
  path: string;
  auth: "none" | "client" | "host-token";
  handle(request: Request, params: Record<string, string>): Promise<Response>;
};

export type ServerHooks = {
  allowedProviderIds: readonly string[];
  routes: readonly ServerRoute[];
  start(host: ServerHost): Promise<void>;
};

export type ServerHooksOptions = {
  settings?: BonzaiworkSettings;
  keyStore?: KeyStore;
  /** Overrides the host's fetch (tests). */
  fetch?: Fetch;
  localToken?: string;
};

const KEY_BODY_LIMIT = 4096;

function json(value: unknown, status = 200): Response {
  return Response.json(value, { status, headers: { "cache-control": "no-store" } });
}

function failure(status: number, code: string, message: string): Response {
  return json({ code, message }, status);
}

async function readKey(request: Request): Promise<string | null> {
  const text = await request.text();
  if (text.length > KEY_BODY_LIMIT) return null;
  try {
    const body: unknown = JSON.parse(text);
    const key = typeof body === "object" && body !== null ? Reflect.get(body, "key") : undefined;
    return typeof key === "string" && /^\S{8,512}$/.test(key.trim()) ? key.trim() : null;
  } catch {
    return null;
  }
}

/** Last four characters only, so settings can show which key is linked without exposing it. */
function keyHint(key: string | null): string | null {
  return key ? `…${key.slice(-4)}` : null;
}

export function createServerHooks(options: ServerHooksOptions = {}): ServerHooks {
  const settings = options.settings ?? readSettings(process.env);
  const store = options.keyStore ?? registeredKeyStore() ?? new MemoryKeyStore();
  const resolver: KeyResolver = settings.keyMode === "workspace" ? new PerWorkspaceKeyResolver(store) : new PerUserKeyResolver(store);
  const localToken = options.localToken ?? `bwk_local_${randomBytes(32).toString("base64url")}`;
  let host: ServerHost | null = null;
  // The server serves routes as soon as it listens; ours wait until start() ran.
  let markStarted = () => {};
  const started = new Promise<void>((resolve) => { markStarted = resolve; });
  const whenStarted = <T extends unknown[]>(handle: (...args: T) => Promise<Response>) => async (...args: T): Promise<Response> => {
    const ready = await Promise.race([started.then(() => true), new Promise<false>((resolve) => setTimeout(resolve, 30_000, false))]);
    return ready ? handle(...args) : failure(503, "starting", "BonzaiWork is still starting.");
  };
  let models: LiteLLMModel[] = [];
  /**
   * The model ids each key offers, by the scope it is linked to (`scopeKey`), from the last refresh. LiteLLM may give
   * keys different models, so a project gets its own key's list (in user mode, everyone gets the person's).
   */
  let modelsByScope = new Map<string, string[]>();
  let lastError: string | null = null;
  let refreshing: Promise<void> = Promise.resolve();

  const fetchImpl: Fetch = (input, init) => {
    if (options.fetch) return options.fetch(input, init);
    if (!host) return Promise.reject(new Error("BonzaiWork server hooks are not started."));
    return host.externalFetch(input, init);
  };
  const log: Log = (level, message, fields) => host?.log(level, message, fields);
  // A conversation never changes workspace, so its owner is looked up once.
  const sessionWorkspaces = new Map<string, string>();
  const workspaceForSession = async (sessionId: string): Promise<string | null> => {
    const known = sessionWorkspaces.get(sessionId);
    if (known) return known;
    const workspaceId = await host?.workspaceForSession(sessionId) ?? null;
    if (workspaceId) {
      if (sessionWorkspaces.size >= 1000) sessionWorkspaces.delete(sessionWorkspaces.keys().next().value ?? "");
      sessionWorkspaces.set(sessionId, workspaceId);
    }
    return workspaceId;
  };
  const proxy = createLiteLLMProxy({ litellmBaseUrl: settings.litellmBaseUrl, localToken, resolver, fetch: fetchImpl, workspaceForSession, log });

  /** The scopes whose key requests use: the person's, or each project's. */
  function keyScopes(active: ServerHost): KeyScope[] {
    if (settings.keyMode === "user") return [{ kind: "user" }];
    return active.workspaces().map((workspace) => ({ kind: "workspace", workspaceId: workspace.id }));
  }

  /** Re-reads each key's models from LiteLLM and rewrites the engine's provider entry with all of them. */
  function refresh(): Promise<void> {
    const run = refreshing.then(async () => {
      const active = host;
      if (!active) return;
      const linked = (await Promise.all(keyScopes(active).map(async (scope) => ({ scope, key: await store.get(scope) }))))
        .flatMap(({ scope, key }) => (key ? [{ scope, key }] : []));
      const keys = [...new Set(linked.map((entry) => entry.key))];
      // One request per key: projects that share a key share its list.
      const listed = new Map<string, LiteLLMModel[]>();
      lastError = null;
      for (const key of keys) {
        try {
          const [ids, efforts] = await Promise.all([
            listLiteLLMModels(settings.litellmBaseUrl, key, fetchImpl),
            // Without them the models still work, only without an effort dial.
            listLiteLLMEfforts(settings.litellmBaseUrl, key, fetchImpl).catch((error: unknown) => {
              active.log("warn", "LiteLLM gave no reasoning levels", { reason: redactSecrets(error instanceof Error ? error.message : String(error), keys) });
              return new Map<string, ReasoningEffort[]>();
            }),
          ]);
          listed.set(key, ids.map((model) => ({ id: model.id, efforts: efforts.get(model.id) ?? [] })));
        } catch (error) {
          lastError = redactSecrets(error instanceof Error ? error.message : String(error), keys);
        }
      }
      modelsByScope = new Map(linked.map(({ scope, key }) => [scopeKey(scope), (listed.get(key) ?? []).map((model) => model.id)]));
      const seen = new Map<string, LiteLLMModel>();
      for (const model of [...listed.values()].flat()) seen.set(model.id, model);
      models = [...seen.values()].sort((a, b) => a.id.localeCompare(b.id));
      if (active.readOnly) return;
      const changed = await active.updateEngineProviders({
        providers: { [LITELLM_PROVIDER_ID]: liteLLMProviderEntry({ port: active.port, localToken, models }) },
        disabledProviders: [...HIDDEN_PROVIDER_IDS],
      });
      if (changed) await active.reloadEngineProviders();
      active.log("info", "LiteLLM provider configured", { models: models.length, keyMode: settings.keyMode, error: lastError ?? undefined });
    });
    refreshing = run.catch(() => undefined);
    return run;
  }

  /** Whether a key is linked there, its last four characters, and the ids of the models it offers. */
  async function keyState(scope: KeyScope) {
    const key = await store.get(scope);
    return { hasKey: Boolean(key), keyHint: keyHint(key), models: modelsByScope.get(scopeKey(scope)) ?? [] };
  }

  async function status(): Promise<Response> {
    const workspaces = await Promise.all((host?.workspaces() ?? []).map(async (workspace) => ({
      id: workspace.id,
      ...await keyState({ kind: "workspace", workspaceId: workspace.id }),
    })));
    return json({
      provider: LITELLM_PROVIDER_ID,
      litellmBaseUrl: settings.litellmBaseUrl,
      keyMode: settings.keyMode,
      keyStorePersistent: store.persistent,
      user: await keyState({ kind: "user" }),
      workspaces,
      models,
      defaultModel: pickDefaultModel(models, settings.defaultModel),
      preferredModels: settings.preferredModels,
      lastError,
    });
  }

  async function putKey(request: Request, scope: KeyScope): Promise<Response> {
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    const key = await readKey(request);
    if (!key) return failure(400, "invalid_key", "Paste a LiteLLM virtual key.");
    try {
      await listLiteLLMModels(settings.litellmBaseUrl, key, fetchImpl);
    } catch (error) {
      if (error instanceof LiteLLMError && (error.status === 401 || error.status === 403)) {
        return failure(400, "key_rejected", "LiteLLM rejected this key.");
      }
      log("warn", "LiteLLM could not validate a key", { reason: redactSecrets(error instanceof Error ? error.message : String(error), [key]) });
      return failure(502, "litellm_unreachable", "LiteLLM could not be reached.");
    }
    await store.set(scope, key);
    await refresh();
    return status();
  }

  async function deleteKey(scope: KeyScope): Promise<Response> {
    if (host?.readOnly) return failure(403, "read_only", "This device is read-only.");
    await store.delete(scope);
    await refresh();
    return status();
  }

  const knownWorkspace = (workspaceId: string) => host?.workspaces().some((workspace) => workspace.id === workspaceId) ?? false;

  const routes: ServerRoute[] = ([
    ...["GET", "POST"].flatMap((method): ServerRoute[] => [
      { method, path: `${LOCAL_ROUTE_PREFIX}/v1/*`, auth: "none", handle: (request, params) => proxy(request, { path: params["*"] ?? "" }) },
      {
        method, path: `${LOCAL_ROUTE_PREFIX}/ws/:workspaceId/v1/*`, auth: "none",
        handle: (request, params) => proxy(request, { path: params["*"] ?? "", workspaceId: params.workspaceId }),
      },
    ]),
    { method: "GET", path: "/bonzaiwork/status", auth: "client", handle: () => status() },
    { method: "POST", path: "/bonzaiwork/models/refresh", auth: "client", handle: async () => { await refresh(); return status(); } },
    { method: "PUT", path: "/bonzaiwork/keys/user", auth: "host-token", handle: (request) => putKey(request, { kind: "user" }) },
    { method: "DELETE", path: "/bonzaiwork/keys/user", auth: "host-token", handle: () => deleteKey({ kind: "user" }) },
    {
      method: "PUT", path: "/bonzaiwork/keys/workspace/:workspaceId", auth: "host-token",
      handle: (request, params) => knownWorkspace(params.workspaceId)
        ? putKey(request, { kind: "workspace", workspaceId: params.workspaceId })
        : Promise.resolve(failure(404, "workspace_not_found", "Workspace not found.")),
    },
    {
      method: "DELETE", path: "/bonzaiwork/keys/workspace/:workspaceId", auth: "host-token",
      handle: (_request, params) => deleteKey({ kind: "workspace", workspaceId: params.workspaceId }),
    },
  ] satisfies ServerRoute[]).map((route) => ({ ...route, handle: whenStarted(route.handle) }));

  return {
    allowedProviderIds: ALLOWED_PROVIDER_IDS,
    routes,
    async start(next) {
      host = next;
      try {
        if (!store.persistent) next.log("warn", "LiteLLM keys are kept in memory only; they are lost when the server stops.");
        await refresh();
      } finally {
        markStarted();
      }
    },
  };
}

export default function serverHooks(): ServerHooks {
  return createServerHooks();
}
