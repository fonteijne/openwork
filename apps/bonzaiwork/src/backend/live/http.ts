import { copy } from "~/copy";

import { sentenceFor } from "../errors";
import { serverError } from "../errors";
import { BackendError } from "../types";

import { str } from "./read";

export type Connection = {
  baseUrl: string;
  token: string;
  hostToken: string | null;
  /** Resolves once the engine serves requests; rejects with a readable error when it cannot. */
  whenStarting?: () => Promise<void>;
};

export type RequestOptions = {
  method?: string;
  body?: unknown;
  form?: FormData;
  /** Host actions need the host token (create/rename/remove projects, keys, env). */
  host?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
};

function trim(baseUrl: string) {
  return baseUrl.replace(/\/+$/, "");
}

export function headers(connection: Connection, options: { host?: boolean; json?: boolean } = {}): Headers {
  const result = new Headers({ Accept: "application/json" });
  result.set("Authorization", `Bearer ${connection.token}`);
  if (connection.hostToken) result.set("X-OpenWork-Host-Token", connection.hostToken);
  else if (options.host) throw serverError("read_only", 403);
  if (options.json) result.set("Content-Type", "application/json");
  return result;
}



/**
 * One JSON request to the local server. Failures become BackendErrors with the
 * server's code and a Dutch sentence, never a stack trace or provider body.
 */
export async function request(connection: Connection, path: string, options: RequestOptions = {}): Promise<unknown> {
  // The server can answer before its engine (or BonzaiWork's hooks) is up.
  // Those 503s mean nothing was done, so the request waits and tries again:
  // with the backend's readiness check when it has one, else with a backoff.
  const started = Date.now();
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await attemptRequest(connection, path, options);
    } catch (failure) {
      const starting = failure instanceof BackendError && failure.status === 503 && STARTING_CODES.has(failure.code);
      if (!starting || options.signal?.aborted) throw failure;
      if (connection.whenStarting) {
        if (attempt >= 2) throw failure;
        await connection.whenStarting();
      } else {
        if (Date.now() - started > STARTING_PATIENCE_MS) throw failure;
        await new Promise((resolve) => setTimeout(resolve, Math.min(500 * 2 ** attempt, 2_000)));
      }
    }
  }
}

const STARTING_CODES = new Set(["engine_v2_preview_not_running", "starting"]);
const STARTING_PATIENCE_MS = 45_000;

async function attemptRequest(connection: Connection, path: string, options: RequestOptions): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 30_000);
  const abort = () => controller.abort();
  if (options.signal?.aborted) abort();
  else options.signal?.addEventListener("abort", abort, { once: true });
  let response: Response;
  try {
    response = await fetch(`${trim(connection.baseUrl)}${path}`, {
      method: options.method ?? "GET",
      headers: headers(connection, { host: options.host, json: options.body !== undefined }),
      body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
      signal: controller.signal,
    });
  } catch (failure) {
    if (failure instanceof BackendError) throw failure;
    throw serverError("network");
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
  }
  const text = response.status === 204 ? "" : await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }
  if (!response.ok) {
    // Most routes send { code, message }; a few send only { error: "some_code" }.
    const bare = str(payload, "error");
    const code = str(payload, "code") ?? str(payload, "name") ?? (bare && /^[a-z0-9_]+$/.test(bare) ? bare : null) ?? (response.status === 404 ? "not_found" : "request_failed");
    // The server's own sentence, for behind "Technische details" (B1.2).
    const said = str(payload, "userMessage") ?? null;
    const detail = said ?? str(payload, "message") ?? str(payload, "error");
    // First the app's sentence for the code; the server's only for a code the app does not know.
    const message = sentenceFor(code) ?? said ?? copy.errors.server.refused(response.status);
    throw new BackendError(code, message, response.status, detail, payload);
  }
  return payload;
}

/** True when the route exists (anything but 404/405). */
export async function probe(connection: Connection, path: string): Promise<boolean> {
  try {
    await request(connection, path, { timeoutMs: 5_000 });
    return true;
  } catch (failure) {
    return failure instanceof BackendError && failure.status !== null && failure.status !== 404 && failure.status !== 405;
  }
}

export const enc = encodeURIComponent;
