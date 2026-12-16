import { copy } from "~/copy";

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
  else if (options.host) throw new BackendError("read_only", copy.errors.server.read_only, 403);
  if (options.json) result.set("Content-Type", "application/json");
  return result;
}

/**
 * The app's own sentence per code (B1.1): the general ones in `copy.errors.server`, the ones that belong to a
 * screen in that screen's copy. The server's sentence (`userMessage`, then `message`) stays on `detail`, for
 * behind "Technische details", and is only shown for a code the app does not know (B1.2).
 */
const SERVER_MESSAGES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(copy.errors.server).flatMap(([code, sentence]) => (typeof sentence === "string" ? [[code, sentence]] : []))),
  // The project model (delen-op-verzoek fase 3): the server sends only the code; the demo says the same.
  invalid_name: copy.newProject.nameInvalid,
  name_too_long: copy.newProject.nameTooLong,
  project_exists: copy.newProject.nameTaken,
  personal_missing: copy.brain.personalMissing,
  already_shared: copy.brain.shared.already,
  not_a_project_folder: copy.brain.shared.notAProjectFolder,
  receive_only: copy.brain.shared.receiveOnly,
  job_not_found: copy.brain.shared.problems.sentences.interrupted,
  proposal_not_found: copy.brain.proposal.gone,
  version_missing: copy.share.errors.changed,
  share_changed: copy.share.errors.changed,
  share_decided: copy.share.errors.decided,
  author_missing: copy.share.errors.authorMissing,
  // The team actions without a card (fase 6): one sentence per code, as the screens say it.
  ...Object.fromEntries(Object.entries(copy.team.errors).filter(([code]) => code !== "author_missing")),
};

/** The app's sentence for a code, or null when it has none. */
export function serverMessage(code: string): string | null {
  return Object.hasOwn(SERVER_MESSAGES, code) ? (SERVER_MESSAGES[code] ?? null) : null;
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
  options.signal?.addEventListener("abort", () => controller.abort(), { once: true });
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
    throw new BackendError("network", copy.errors.server.unreachable, null);
  } finally {
    clearTimeout(timer);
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
    const message = serverMessage(code) ?? said ?? copy.errors.server.refused(response.status);
    throw new BackendError(code, message, response.status, detail);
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
