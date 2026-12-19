import { readLocalJson, writeLocal, writeLocalJson } from "~/lib/storage";

import { serverError } from "../errors";
import type { Backend, Connection, ConnectionStatus, SuggestedConnection } from "../types";

/**
 * Personal connections in the demo (docs/bonzaiwork/specs/personal-connections): the same promises as the server,
 * kept in the browser. A connection is added once, signed in to once, and is in every project unless that project
 * turned it off; off signs nobody out. It keeps its own localStorage key, so the main demo state keeps its version.
 * No real service is contacted: the sign-in is played.
 */

/**
 * What the demo's "Add connection" offers: made-up addresses that nothing answers, the way a build supplies its own
 * (the real list is a build setting and is never kept in the repository).
 */
export const DEMO_SUGGESTED_CONNECTIONS: readonly SuggestedConnection[] = [
  { name: "jira", label: "Jira", url: "https://mcp.example.test/jira/mcp" },
  { name: "confluence", label: "Confluence", url: "https://mcp.example.test/confluence/mcp" },
  { name: "github", label: "GitHub", url: "https://mcp.example.test/github/mcp" },
  { name: "miro", label: "Miro", url: "https://mcp.example.test/miro/mcp" },
  { name: "krea", label: "Krea", url: "https://mcp.example.test/krea/mcp" },
  { name: "brand-docs", label: "Brand docs", url: "https://mcp.example.test/brand-docs/mcp" },
  { name: "sharepoint", label: "SharePoint", url: "https://mcp.example.test/sharepoint/mcp" },
  { name: "figma", label: "Figma", url: "https://mcp.example.test/figma/mcp" },
];

type Stored = { name: string; kind: "remote" | "local"; target: string; signedIn: boolean };
type State = { version: 1; connections: Stored[]; off: Record<string, string[]> };

export type DemoPersonalConnectionsOptions = {
  enabled: boolean;
  empty: boolean;
  /** The demo projects that exist now: a project made later is simply not in `off`, so it has everything on. */
  projects: () => readonly { id: string }[];
  /** Latency like the rest of the demo; tests pass a no-op. */
  wait?: (ms: number, signal?: AbortSignal) => Promise<void>;
};

const delay = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new DOMException("Aborted", "AbortError")); }, { once: true });
  });

const isState = (value: unknown): value is State =>
  typeof value === "object" && value !== null && Reflect.get(value, "version") === 1 && Array.isArray(Reflect.get(value, "connections")) && typeof Reflect.get(value, "off") === "object";

export type DemoPersonalConnections = Backend["personalConnections"] & { reset(): void };

export function createDemoPersonalConnections(options: DemoPersonalConnectionsOptions): DemoPersonalConnections {
  const storageKey = `bonzaiwork.demo.personal-connections.v1.${options.empty ? "leeg" : "vol"}`;
  const pause = options.wait ?? delay;
  const stored = readLocalJson(storageKey);
  let state: State = isState(stored) ? stored : { version: 1, connections: [], off: {} };
  const save = () => writeLocalJson(storageKey, state);
  const unsupported = () => serverError("unsupported", 501, "Personal connections");
  const find = (name: string) => {
    const found = state.connections.find((entry) => entry.name === name);
    if (!found) throw serverError("not_found", 404, name);
    return found;
  };
  const known = (projectId: string) => options.projects().some((project) => project.id === projectId);
  const view = (entry: Stored, projectId: string): Connection => {
    const enabled = !(state.off[projectId] ?? []).includes(entry.name);
    const status: ConnectionStatus = !enabled ? "disabled" : entry.signedIn ? "connected" : "needs_auth";
    return { name: entry.name, kind: entry.kind, target: entry.target, enabled, status, error: null, scope: "personal" };
  };

  return {
    reset() {
      writeLocal(storageKey, null);
      state = { version: 1, connections: [], off: {} };
    },
    async list(projectId) {
      if (!options.enabled) throw unsupported();
      await pause(30);
      return state.connections.map((entry) => view(entry, projectId));
    },
    async add(input) {
      if (!options.enabled) throw unsupported();
      await pause(600);
      if (state.connections.some((entry) => entry.name === input.name)) throw serverError("connection_exists", 409, input.name);
      // A program on this computer needs no sign-in; an online service does.
      state.connections.push({ name: input.name, kind: input.kind, target: input.kind === "remote" ? input.url : input.command, signedIn: input.kind === "local" });
      save();
    },
    async update(name, input) {
      if (!options.enabled) throw unsupported();
      await pause(600);
      const entry = find(name);
      const target = input.kind === "remote" ? input.url : input.command;
      if (entry.kind !== input.kind || entry.target !== target) {
        entry.kind = input.kind;
        entry.target = target;
        entry.signedIn = input.kind === "local";
      }
      save();
    },
    async remove(name) {
      if (!options.enabled) throw unsupported();
      await pause(240);
      find(name);
      state.connections = state.connections.filter((entry) => entry.name !== name);
      // Each project's switch for it goes with it.
      const off: Record<string, string[]> = {};
      for (const [id, names] of Object.entries(state.off)) {
        const rest = names.filter((entry) => entry !== name);
        if (rest.length) off[id] = rest;
      }
      state.off = off;
      save();
    },
    async reconnect(name) {
      if (!options.enabled) throw unsupported();
      await pause(240);
      find(name);
    },
    async setEnabled(projectId, name, enabled) {
      if (!options.enabled) throw unsupported();
      await pause(240);
      find(name);
      if (!known(projectId)) throw serverError("workspace_not_found", 404, projectId);
      const names = new Set(state.off[projectId] ?? []);
      if (enabled) names.delete(name);
      else names.add(name);
      if (names.size) state.off[projectId] = [...names];
      else delete state.off[projectId];
      save();
    },
    async signIn(_projectId, name, { signal, onBrowserOpened }) {
      if (!options.enabled) throw unsupported();
      const entry = find(name);
      if (entry.kind !== "remote") throw serverError("connection_sign_in_unavailable");
      // The browser and its page are played; nobody is contacted.
      signal.throwIfAborted();
      onBrowserOpened();
      await pause(600, signal);
      entry.signedIn = true;
      save();
    },
  };
}
