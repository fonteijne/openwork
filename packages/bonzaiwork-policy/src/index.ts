/**
 * BonzaiWork provider policy (requirement E4): LiteLLM is the default and
 * only model provider. Pure data and functions; the server hooks and the
 * Electron entry apply them.
 */

export const LITELLM_PROVIDER_ID = "litellm";

/** The only providers that may reach the engine. */
export const ALLOWED_PROVIDER_IDS: readonly string[] = [LITELLM_PROVIDER_ID];

/** Built-in OpenWork/OpenCode providers hidden from the engine catalog as well. */
export const HIDDEN_PROVIDER_IDS: readonly string[] = ["openwork", "opencode", "openwork-free"];

/** Loopback route on openwork-server through which the engine reaches LiteLLM. */
export const LOCAL_ROUTE_PREFIX = "/bonzaiwork/litellm";

/**
 * A catalog address that never leaves the machine (TCP discard port). The
 * engines then keep their bundled model catalog; LiteLLM's models come from
 * the provider entry, not from the catalog.
 */
export const OFFLINE_MODELS_URL = "http://127.0.0.1:9/";

/**
 * Where engine v2 looks for Claude Code (upstream #7171, provider
 * `claude-agent`): an absolute path that does not exist. Without it the
 * engine falls back to `claude` on PATH and starts it to check the person's
 * Anthropic login whenever it loads a folder, outside LiteLLM. The engine
 * policy (`provider.use`) keeps `claude-agent` unusable either way; this keeps
 * Claude Code from being started at all. Empty would mean "search PATH".
 */
export const NO_CLAUDE_CODE_PATH = "/nonexistent/bonzaiwork/claude-code-disabled";

/**
 * Server environment that turns off OpenWork's hosted and free models (see
 * apps/server/src/free-auto/settings.ts) and the engines' model-catalog
 * download, which upstream points at models.openworklabs.com
 * (apps/server/src/opencode-models-url.ts). The v1 engine inherits the whole
 * environment; the v2 engine reads only OPENCODE_MODELS_URL and
 * OPENCODE_CLAUDE_PATH from it (apps/server/src/managed-opencode-v2.ts).
 */
export const SERVER_ENVIRONMENT_DEFAULTS: Readonly<Record<string, string>> = {
  OPENWORK_DISABLE_FREE_INFERENCE: "1",
  OPENWORK_DISABLE_HOSTED_MODELS: "1",
  VITE_DISABLE_OPENWORK_MODELS: "1",
  OPENCODE_DISABLE_MODELS_FETCH: "1",
  OPENCODE_MODELS_URL: OFFLINE_MODELS_URL,
  OPENCODE_CLAUDE_PATH: NO_CLAUDE_CODE_PATH,
};

/** Drops trailing slashes without a regex, which backtracks quadratically on long runs of "/" (CodeQL js/polynomial-redos). */
export function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charCodeAt(end - 1) === 47) end -= 1;
  return value.slice(0, end);
}

export function isAllowedProvider(providerId: string): boolean {
  return ALLOWED_PROVIDER_IDS.includes(providerId);
}

/** One key per person (the customer build) or one key per project (our own builds). Both stay (O1). */
export type KeyMode = "user" | "workspace";

/** The key mode a build names; unset means one key per person. Anything else stops the build. */
function readKeyMode(raw: string | undefined): KeyMode {
  const value = raw?.trim() || "user";
  if (value === "user" || value === "workspace") return value;
  throw new Error(`BONZAIWORK_KEY_MODE is "${value}"; use "user" (one key per person) or "workspace" (one key per project).`);
}

/**
 * LiteLLM model ids the app stars until the person stars or unstars a model
 * themselves (stars are on the device, for every project). A build overrides
 * them with BONZAIWORK_PREFERRED_MODELS (comma-separated).
 */
export const PREFERRED_MODEL_IDS: readonly string[] = ["gpt-6-luna", "glm-5", "glm-4.7-flash", "qwen3.8-27b", "gemini-3.8-flash"];

/** Splits a comma-separated id list; unset keeps the built-in list, an empty value means none. */
export function readPreferredModels(raw: string | undefined): string[] {
  if (raw === undefined) return [...PREFERRED_MODEL_IDS];
  const ids = raw.split(",").map((id) => id.trim()).filter(Boolean);
  return [...new Set(ids)];
}

export type BonzaiworkSettings = {
  /** LiteLLM origin plus optional path prefix, without `/v1`. Baked into the build (O3). */
  litellmBaseUrl: string;
  /** Model id within LiteLLM that new chats use; null picks the first listed model. */
  defaultModel: string | null;
  /** Which virtual key a request uses (O1): one per user or one per workspace. */
  keyMode: KeyMode;
  /** LiteLLM model ids the app stars at first, in this order. */
  preferredModels: string[];
};

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Reads the settings the build bakes into the app's environment. Plain HTTP
 * is accepted only for a loopback LiteLLM (local development).
 */
export function readSettings(environment: Record<string, string | undefined>): BonzaiworkSettings {
  const raw = environment.BONZAIWORK_LITELLM_BASE_URL?.trim();
  if (!raw) throw new Error("BONZAIWORK_LITELLM_BASE_URL is not set; it is baked into the build.");
  const url = new URL(raw);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("BONZAIWORK_LITELLM_BASE_URL must not contain credentials, a query or a fragment.");
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname))) {
    throw new Error("BONZAIWORK_LITELLM_BASE_URL must use HTTPS (plain HTTP only for a loopback LiteLLM).");
  }
  const trimmed = trimTrailingSlashes(url.href);
  const litellmBaseUrl = trimmed.endsWith("/v1") ? trimmed.slice(0, -3) : trimmed;
  return {
    litellmBaseUrl,
    defaultModel: environment.BONZAIWORK_DEFAULT_MODEL?.trim() || null,
    keyMode: readKeyMode(environment.BONZAIWORK_KEY_MODE),
    preferredModels: readPreferredModels(environment.BONZAIWORK_PREFERRED_MODELS),
  };
}

/**
 * The reasoning levels LiteLLM knows (`reasoning_effort`), from fastest to deepest. Its model info gives each model
 * the ones it supports (`supported_reasoning_efforts`); the effort dial shows exactly those.
 */
export const REASONING_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];

export function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return REASONING_EFFORTS.some((effort) => effort === value);
}

/** The known levels among `values`, once each and from fastest to deepest; anything else is dropped. */
export function reasoningEfforts(values: readonly unknown[]): ReasoningEffort[] {
  return REASONING_EFFORTS.filter((effort) => values.includes(effort));
}

/** A model a key offers, with its reasoning levels; none means the model has no effort dial. */
export type LiteLLMModel = { id: string; name?: string; efforts: ReasoningEffort[] };

/**
 * The engine-global runtime provider entry (workstream B1). Its apiKey is the
 * server's per-start local token, never a LiteLLM key: the loopback route
 * swaps it for the workspace's virtual key.
 *
 * Each model's variants are exactly its levels; the engine sends the chosen one as `reasoning_effort`, which the
 * loopback route passes on untouched. A model without levels gets an empty list, so engine v2 (the only engine
 * Bonzai runs) offers none of its own.
 */
export function liteLLMProviderEntry(input: { port: number; localToken: string; models: readonly LiteLLMModel[] }): Record<string, unknown> {
  return {
    npm: "@ai-sdk/openai-compatible",
    name: "LiteLLM",
    options: {
      baseURL: `http://127.0.0.1:${input.port}${LOCAL_ROUTE_PREFIX}/v1`,
      apiKey: input.localToken,
    },
    models: Object.fromEntries(input.models.map((model) => [model.id, {
      name: model.name ?? model.id,
      variants: Object.fromEntries(model.efforts.map((effort) => [effort, { reasoningEffort: effort }])),
    }])),
  };
}

/** Picks the configured default when LiteLLM offers it, else the first model. */
export function pickDefaultModel(models: readonly { id: string }[], preferred: string | null): string | null {
  if (preferred && models.some((model) => model.id === preferred)) return preferred;
  return models[0]?.id ?? null;
}

/**
 * The link in a project's werkmap to its shared layer (delen-op-verzoek fase 4): the agent reads the
 * layer through it, the app lists its files under it. The server makes it; Mijn agent's history leaves it out.
 */
export const SHARED_FOLDER = "_gedeeld";

/**
 * The folder in the personal brain that holds the werkmap of each project (delen-op-verzoek fase 3, contract B1):
 * `<personal>/10 Projects/<map>/`. The server makes them there; the app and Vandaag find projects there.
 */
export const PROJECTS_FOLDER = "10 Projects";

/**
 * The name the personal brain's project (and its folder) gets at the first start. This is data, not copy: the folder
 * keeps it, and the app shows the project as "My agent" (`copy.brain.personalName`, ui-v3 V3-2).
 */
export const PERSONAL_PROJECT_NAME = "Mijn agent";

/**
 * The longest text of a to-do: what Vandaag keeps when it adds one (so also what the AI can add), and the longest it
 * shares with the team without `/delen`.
 */
export const TODO_TEXT_MAX = 500;

/**
 * A to-do line that is more than plain text: an image or an embedded note (`![`), or HTML (`<` and a letter, `!`, `/`
 * or `?`). Vandaag does not share such a line without `/delen`.
 */
export const NOT_A_PLAIN_LINE = /!\[|<[A-Za-z!/?]/;

/**
 * The header of the one question `/delen` asks with the question card (delen-op-verzoek fase 5): what goes to the
 * team. The command asks it with exactly this header (`packages/bonzaiwork-harness/harness/commands/delen.md`), so the
 * app can tell that card from any other question.
 */
export const SHARE_QUESTION_HEADER = "Naar het team van dit project";

/**
 * The e-mail address of the author the user sets for what goes to the team: something before and after one `@`,
 * without spaces. The server refuses anything else; the app checks the same before it sends.
 */
export function isAuthorEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+$/.test(value);
}

export { isPersonalConnectionName, PERSONAL_CONNECTION_NAME_PATTERN, PERSONAL_CONNECTION_PREFIX, personalConnectionEngineName, personalConnectionNameOf } from "./personal-connections.ts";
export { folderNameProblem, PROJECT_FOLDER_NAME_MAX, projectFolderName, sameFolderName, type FolderNameProblem, type ProjectFolderName } from "./project-folder-name.ts";
export { SHARED_LAYER_MESSAGES } from "./shared-layer-messages.ts";
export { TEAM_ACTION_TITLES } from "./team-action-titles.ts";
export { teamActionError, type TeamAction, type TeamActionCheck, type TeamActionFailure, type TeamActionKind, type TeamActionProblem, type TeamActionResult, type TeamActionSkip } from "./team-action.ts";
