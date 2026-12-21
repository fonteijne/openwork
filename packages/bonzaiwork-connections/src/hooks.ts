import { realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

import { isPersonalConnectionName, personalConnectionEngineName } from "@bonzaiwork/policy";

import { ConnectionsStore, isWorkspaceId, StoreUnreadableError, type StoredConnection } from "./store.ts";
import { readSuggestions, SUGGESTED_CONNECTIONS_ENV } from "./suggestions.ts";
import { readName, readTarget } from "./validate.ts";

/**
 * Personal connections as openwork-server hooks (docs/bonzaiwork/specs/personal-connections). A connection is
 * managed once and is in every project's engine folder unless that project turned it off. Three parts:
 *
 * - `engineMcp`: the entries the server's per-folder upkeep registers for a project's folder. A connection a
 *   project turned off is not returned, so the upkeep removes it from the engine and the engine neither offers
 *   nor runs it. That, not the app, is what the switch is.
 * - routes: add, edit, remove, reconnect, and a project's switch. Changes are made with the host token.
 * - the flag: without it nothing is returned, so nothing is registered anywhere.
 *
 * The capabilities also carry the connections the build suggests (suggestions.ts), with or without the flag: they
 * are the build's list for any "Add connection", not a personal connection.
 */

export type ConnectionsRoute = {
  method: string;
  path: string;
  auth: "client" | "host-token";
  handle(request: Request, params: Record<string, string>): Promise<Response>;
};

export type ConnectionsHost = {
  readOnly: boolean;
  workspaces(): Array<{ id: string; path: string }>;
  /** `syncEngineMcp` of downstream-hooks.ts: the upkeep now, awaited, rejecting for the named connections. */
  syncEngineMcp(input: { workspaceId?: string; servers: readonly string[]; reconnect?: readonly string[] }): Promise<void>;
  log(level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>): void;
};

export type ConnectionsOptions = {
  /** The release switch (`bonzaiworkPersonalConnections`). Off by default. */
  enabled?: boolean;
  /** `<userData>/bonzaiwork`; BONZAIWORK_STATE_DIR, else ~/.bonzaiwork. */
  stateDirectory?: string;
  environment?: NodeJS.ProcessEnv;
  now?: () => number;
};

export type ConnectionsHooks = {
  enabled: boolean;
  routes: readonly ConnectionsRoute[];
  engineMcp(input: { workspaceId: string; directory: string }): Promise<Record<string, Record<string, unknown>>>;
  start(host: ConnectionsHost): Promise<void>;
};

const BODY_LIMIT = 16 * 1024;

const json = (value: unknown, status = 200): Response => Response.json(value, { status, headers: { "cache-control": "no-store" } });
const failure = (status: number, code: string, message: string): Response => json({ code, message }, status);

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const text = await request.text();
  if (text.length > BODY_LIMIT) return null;
  try {
    const body: unknown = JSON.parse(text);
    return typeof body === "object" && body !== null && !Array.isArray(body) ? Object.fromEntries(Object.entries(body)) : null;
  } catch {
    return null;
  }
}

/** What the engine is given: the same two shapes a project connection has. */
function engineEntry(connection: StoredConnection): Record<string, unknown> {
  return connection.kind === "remote"
    ? { type: "remote", url: connection.url, enabled: true }
    : { type: "local", command: [...connection.command], enabled: true };
}

/** A folder as the server compares it: its real path when it exists, else as written. */
async function canonical(path: string): Promise<string> {
  const resolved = resolve(path);
  return realpath(resolved).catch(() => resolved);
}

export function createConnectionsHooks(options: ConnectionsOptions = {}): ConnectionsHooks {
  const enabled = options.enabled === true;
  const environment = options.environment ?? process.env;
  const { suggestions, problems: suggestionProblems } = readSuggestions(environment[SUGGESTED_CONNECTIONS_ENV]);
  const stateDirectory = options.stateDirectory ?? (environment.BONZAIWORK_STATE_DIR?.trim() || join(homedir(), ".bonzaiwork"));
  const store = new ConnectionsStore(join(stateDirectory, "personal-connections.json"));
  const now = options.now ?? Date.now;
  let host: ConnectionsHost | null = null;
  // Read once. Without the flag the file is never read: nothing here may act on it.
  const ready = enabled ? store.load() : Promise.resolve();

  const disabled = () => failure(404, "feature_disabled", "Personal connections are off.");
  const unreadable = () => failure(503, "connections_store_unreadable", "The personal connections file cannot be read.");
  const readOnly = () => (host?.readOnly ? failure(403, "read_only", "This computer is read-only.") : null);

  /** Projects that run in the same folder as `workspaceId`, itself included (spec BG-1, AC-17). */
  async function sharing(workspaceId: string, directory: string | null): Promise<string[]> {
    const workspaces = host?.workspaces() ?? [];
    const path = directory ?? workspaces.find((workspace) => workspace.id === workspaceId)?.path;
    const ids = new Set([workspaceId]);
    if (path === undefined) return [...ids];
    const folder = await canonical(path);
    for (const workspace of workspaces) if (await canonical(workspace.path) === folder) ids.add(workspace.id);
    return [...ids];
  }

  const view = () => {
    const { connections, off } = store.snapshot();
    return {
      items: [...connections].sort(([a], [b]) => a.localeCompare(b)).map(([name, connection]) => ({
        name,
        kind: connection.kind,
        ...(connection.kind === "remote" ? { url: connection.url } : { command: connection.command }),
        addedAt: connection.addedAt,
      })),
      off: Object.fromEntries([...off].map(([id, names]) => [id, [...names].sort()])),
    };
  };

  /** The upkeep for one connection in every folder. A failure is said to the caller, never hidden. */
  const applyEverywhere = (name: string, extra: { workspaceId?: string; reconnect?: boolean } = {}) =>
    host
      ? host.syncEngineMcp({
          ...(extra.workspaceId === undefined ? {} : { workspaceId: extra.workspaceId }),
          servers: [personalConnectionEngineName(name)],
          ...(extra.reconnect ? { reconnect: [personalConnectionEngineName(name)] } : {}),
        })
      : Promise.resolve();

  /** Runs `act` for a request that changes something: flag, read-only, a readable store, then the store's own errors. */
  async function change(act: () => Promise<Response>): Promise<Response> {
    if (!enabled) return disabled();
    const refused = readOnly();
    if (refused) return refused;
    await ready;
    if (store.unreadable) return unreadable();
    try {
      return await act();
    } catch (error) {
      if (error instanceof StoreUnreadableError) return unreadable();
      host?.log("error", "Personal connections: a change failed", { error: error instanceof Error ? error.name : "unknown" });
      return failure(500, "internal_error", "The change could not be saved.");
    }
  }

  const routes: ConnectionsRoute[] = [
    {
      method: "GET", path: "/bonzaiwork/connections/capabilities", auth: "client",
      handle: async () => json({ personalConnections: enabled, suggestions }),
    },
    {
      method: "GET", path: "/bonzaiwork/connections", auth: "client",
      handle: async () => {
        if (!enabled) return disabled();
        await ready;
        return store.unreadable ? unreadable() : json(view());
      },
    },
    {
      method: "POST", path: "/bonzaiwork/connections", auth: "host-token",
      handle: (request) => change(async () => {
        const body = await readBody(request);
        if (!body) return failure(400, "invalid_body", "The request body is not valid.");
        const name = readName(body.name);
        if (!name.ok) return failure(400, name.code, name.message);
        const { name: _name, ...rest } = body;
        const target = readTarget(rest);
        if (!target.ok) return failure(400, target.code, target.message);
        if (store.snapshot().connections.has(name.value)) return failure(409, "connection_exists", "A personal connection with this name exists.");
        await store.update((draft) => { draft.connections.set(name.value, { ...target.value, addedAt: now() }); });
        // Saved either way: "not ready yet" shows as the connection's own status, as for a project connection.
        await applyEverywhere(name.value).catch(() => host?.log("warn", "Personal connections: a folder did not take a new connection yet"));
        return json(view());
      }),
    },
    {
      method: "PUT", path: "/bonzaiwork/connections/:name", auth: "host-token",
      handle: (request, params) => change(async () => {
        const name = params.name ?? "";
        if (!isPersonalConnectionName(name) || !store.snapshot().connections.has(name)) return failure(404, "not_found", "This connection does not exist.");
        const body = await readBody(request);
        if (!body) return failure(400, "invalid_body", "The request body is not valid.");
        const target = readTarget(body);
        if (!target.ok) return failure(400, target.code, target.message);
        await store.update((draft) => {
          const current = draft.connections.get(name);
          draft.connections.set(name, { ...target.value, addedAt: current?.addedAt ?? now() });
        });
        await applyEverywhere(name).catch(() => host?.log("warn", "Personal connections: a folder did not take a changed connection yet"));
        return json(view());
      }),
    },
    {
      method: "DELETE", path: "/bonzaiwork/connections/:name", auth: "host-token",
      handle: (_request, params) => change(async () => {
        const name = params.name ?? "";
        if (!isPersonalConnectionName(name) || !store.snapshot().connections.has(name)) return failure(404, "not_found", "This connection does not exist.");
        // The definition and every project's choice about it go first: nothing can bring it back.
        await store.update((draft) => {
          draft.connections.delete(name);
          for (const [id, names] of draft.off) {
            names.delete(name);
            if (!names.size) draft.off.delete(id);
          }
        });
        try {
          await applyEverywhere(name);
        } catch {
          return failure(502, "connection_removal_incomplete", "The connection was removed, but not from every project yet.");
        }
        return json(view());
      }),
    },
    {
      method: "POST", path: "/bonzaiwork/connections/:name/reconnect", auth: "host-token",
      handle: (_request, params) => change(async () => {
        const name = params.name ?? "";
        if (!isPersonalConnectionName(name) || !store.snapshot().connections.has(name)) return failure(404, "not_found", "This connection does not exist.");
        try {
          await applyEverywhere(name, { reconnect: true });
        } catch {
          return failure(502, "connection_not_applied", "The connection could not be started again.");
        }
        return json(view());
      }),
    },
    {
      method: "PUT", path: "/bonzaiwork/connections/projects/:workspaceId/:name", auth: "host-token",
      handle: (request, params) => change(async () => {
        const workspaceId = params.workspaceId ?? "";
        const name = params.name ?? "";
        const body = await readBody(request);
        if (!body || typeof body.enabled !== "boolean") return failure(400, "invalid_body", "Say whether the connection is on or off.");
        // The project is the one this server knows by that id; nothing else (a prompt, a folder) decides (AC-16).
        if (!isWorkspaceId(workspaceId) || !(host?.workspaces() ?? []).some((workspace) => workspace.id === workspaceId)) return failure(404, "workspace_not_found", "This project does not exist.");
        if (!isPersonalConnectionName(name) || !store.snapshot().connections.has(name)) return failure(404, "not_found", "This connection does not exist.");
        const turnedOff = store.snapshot().off.get(workspaceId)?.has(name) === true;
        const turnOff = !body.enabled;
        if (turnedOff === turnOff) return json(view());
        await store.update((draft) => {
          const names = draft.off.get(workspaceId) ?? new Set<string>();
          if (turnOff) names.add(name);
          else names.delete(name);
          if (names.size) draft.off.set(workspaceId, names);
          else draft.off.delete(workspaceId);
        });
        // Projects that share this project's folder share its registration: every one of them is brought up to date.
        const sharers = await sharing(workspaceId, null);
        try {
          await applyEverywhere(name, sharers.length > 1 ? {} : { workspaceId });
        } catch {
          if (turnOff) {
            // The engine could not confirm the removal: the connection may still be callable, so it is not shown as off (AC-15).
            await store.update((draft) => {
              const names = draft.off.get(workspaceId) ?? new Set<string>();
              names.delete(name);
              if (names.size) draft.off.set(workspaceId, names);
              else draft.off.delete(workspaceId);
            });
            return failure(502, "connection_not_turned_off", "The connection could not be turned off. Try again.");
          }
          host?.log("warn", "Personal connections: a folder did not take a connection that was turned on yet");
        }
        return json(view());
      }),
    },
  ];

  return {
    enabled,
    routes,
    async engineMcp({ workspaceId, directory }) {
      if (!enabled) return {};
      await ready;
      if (store.unreadable) return {};
      const { connections, off } = store.snapshot();
      if (!connections.size) return {};
      // A connection comes only when no project in this folder has turned it off. Registration is per folder.
      const projects = await sharing(workspaceId, directory);
      const entries: Record<string, Record<string, unknown>> = {};
      for (const [name, connection] of connections) {
        if (projects.some((id) => off.get(id)?.has(name))) continue;
        entries[personalConnectionEngineName(name)] = engineEntry(connection);
      }
      return entries;
    },
    async start(next) {
      host = next;
      // The count only: what the setting holds is a service address.
      if (suggestionProblems.length) next.log("warn", "Suggested connections: some entries were ignored", { ignored: suggestionProblems.length });
      if (!enabled) return;
      await ready;
      next.log(store.unreadable ? "error" : "info", store.unreadable ? "Personal connections: the file cannot be read; none are registered" : `Personal connections: ${store.snapshot().connections.size} stored`);
    },
  };
}
