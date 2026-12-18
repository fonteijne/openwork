import { randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { readName, readTarget, type ConnectionTarget } from "./validate.ts";

/**
 * The store of personal connections: `<state>/personal-connections.json`, owner-only. It holds each connection's
 * name, kind and address or command, and the projects that turned one off. It never holds a sign-in: those stay in
 * the engine's own credential store, and nothing here reads them. It is not in My agent's Git, and not in the
 * engine's shared configuration, which an older build would register for every project (spec §2.1).
 */

export type StoredConnection = ConnectionTarget & { addedAt: number };
export type StoreData = {
  connections: Map<string, StoredConnection>;
  /** Project id → names of the connections that project turned off. */
  off: Map<string, Set<string>>;
};

const VERSION = 1;
const WORKSPACE_ID = /^[A-Za-z0-9_-]{1,128}$/;

export const isWorkspaceId = (value: string): boolean => WORKSPACE_ID.test(value);

export class StoreUnreadableError extends Error {
  constructor() {
    super("The personal connections file cannot be read.");
    this.name = "StoreUnreadableError";
  }
}

const empty = (): StoreData => ({ connections: new Map(), off: new Map() });

function clone(data: StoreData): StoreData {
  return { connections: new Map(data.connections), off: new Map([...data.off].map(([id, names]) => [id, new Set(names)])) };
}

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : null;

/** The data in a file's text, or null when the text is not a store this version understands. */
export function parseStore(text: string): StoreData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const root = record(parsed);
  const connections = record(root?.connections);
  const off = record(root?.off);
  if (!root || root.version !== VERSION || !connections || !off) return null;
  const data = empty();
  for (const [name, entry] of Object.entries(connections)) {
    const fields = record(entry);
    if (!fields || !readName(name).ok || typeof fields.addedAt !== "number") return null;
    const { addedAt, ...rest } = fields;
    const target = readTarget(rest);
    if (!target.ok) return null;
    data.connections.set(name, { ...target.value, addedAt: typeof addedAt === "number" ? addedAt : 0 });
  }
  for (const [workspaceId, names] of Object.entries(off)) {
    if (!isWorkspaceId(workspaceId) || !Array.isArray(names) || names.some((name) => typeof name !== "string")) return null;
    // A name that is no longer a connection is dropped; it can never matter again.
    const known = new Set(names.filter((name): name is string => typeof name === "string" && data.connections.has(name)));
    if (known.size) data.off.set(workspaceId, known);
  }
  return data;
}

export function serializeStore(data: StoreData): string {
  const connections = Object.fromEntries([...data.connections].sort(([a], [b]) => a.localeCompare(b)).map(([name, connection]) => [name, connection]));
  const off = Object.fromEntries([...data.off].filter(([, names]) => names.size).sort(([a], [b]) => a.localeCompare(b)).map(([id, names]) => [id, [...names].sort()]));
  return `${JSON.stringify({ version: VERSION, connections, off }, null, 2)}\n`;
}

export class ConnectionsStore {
  #data = empty();
  #unreadable = false;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly path: string) {}

  /** A missing file is an empty store. A file that cannot be read or understood is kept as it is, never overwritten. */
  async load(): Promise<void> {
    let text: string;
    try {
      text = await readFile(this.path, "utf8");
    } catch (failure) {
      const missing = typeof failure === "object" && failure !== null && "code" in failure && failure.code === "ENOENT";
      this.#unreadable = !missing;
      this.#data = empty();
      return;
    }
    const data = parseStore(text);
    this.#unreadable = data === null;
    this.#data = data ?? empty();
  }

  /** True when the file exists but cannot be used: nothing is registered and no change is accepted. */
  get unreadable(): boolean {
    return this.#unreadable;
  }

  /** A copy; changing it changes nothing. Empty while the file is unreadable. */
  snapshot(): StoreData {
    return this.#unreadable ? empty() : clone(this.#data);
  }

  /** Applies `change` to a copy, writes it atomically, and only then keeps it. Changes take turns. */
  update(change: (draft: StoreData) => void): Promise<StoreData> {
    const run = async (): Promise<StoreData> => {
      if (this.#unreadable) throw new StoreUnreadableError();
      const draft = clone(this.#data);
      change(draft);
      const temporary = `${this.path}.tmp-${randomBytes(6).toString("hex")}`;
      await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
      try {
        await writeFile(temporary, serializeStore(draft), { mode: 0o600 });
        await rename(temporary, this.path);
        await chmod(this.path, 0o600).catch(() => undefined);
      } catch (failure) {
        await rm(temporary, { force: true });
        throw failure;
      }
      this.#data = draft;
      return clone(draft);
    };
    const next = this.#queue.catch(() => undefined).then(run);
    this.#queue = next;
    return next;
  }
}
