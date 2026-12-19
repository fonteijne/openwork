import { existsSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import { isAllowedProvider, isAuthorEmail, isReasoningEffort, liteLLMProviderEntry, NOT_A_PLAIN_LINE, pickDefaultModel, PREFERRED_MODEL_IDS, readPreferredModels, readSettings, REASONING_EFFORTS, reasoningEfforts, SERVER_ENVIRONMENT_DEFAULTS, TEAM_ACTION_TITLES, TODO_TEXT_MAX, trimTrailingSlashes } from "../src/index.ts";

describe("provider policy", () => {
  test("only litellm is allowed", () => {
    expect(isAllowedProvider("litellm")).toBe(true);
    for (const id of ["anthropic", "openai", "opencode", "openwork", "openwork-free", "lpr_x", "rogue"]) {
      expect(isAllowedProvider(id)).toBe(false);
    }
  });

  test("provider entry points at the loopback route and never carries a LiteLLM key", () => {
    const entry = liteLLMProviderEntry({ port: 8787, localToken: "bwk_local_abc", models: [{ id: "gpt-4o-mini", efforts: [] }] });
    expect(entry).toEqual({
      npm: "@ai-sdk/openai-compatible",
      name: "LiteLLM",
      options: { baseURL: "http://127.0.0.1:8787/bonzaiwork/litellm/v1", apiKey: "bwk_local_abc" },
      models: { "gpt-4o-mini": { name: "gpt-4o-mini", variants: {} } },
    });
  });

  test("a model's variants are exactly its reasoning levels, each sent as reasoning_effort", () => {
    const entry = liteLLMProviderEntry({ port: 1, localToken: "t", models: [{ id: "deep", efforts: ["none", "high", "max"] }] });
    expect(Reflect.get(entry, "models")).toEqual({ deep: { name: "deep", variants: { none: { reasoningEffort: "none" }, high: { reasoningEffort: "high" }, max: { reasoningEffort: "max" } } } });
  });

  test("reasoning levels are LiteLLM's seven, once each, from fastest to deepest", () => {
    expect(reasoningEfforts(["max", "low", "default", "low", 3, "Medium", "xhigh"])).toEqual(["low", "xhigh", "max"]);
    expect(REASONING_EFFORTS).toEqual(["none", "minimal", "low", "medium", "high", "xhigh", "max"]);
    expect(isReasoningEffort("minimal")).toBe(true);
    expect(isReasoningEffort("default")).toBe(false);
  });

  test("the engines' model catalog stays on this machine", () => {
    expect(SERVER_ENVIRONMENT_DEFAULTS.OPENCODE_DISABLE_MODELS_FETCH).toBe("1");
    expect(new URL(SERVER_ENVIRONMENT_DEFAULTS.OPENCODE_MODELS_URL ?? "").hostname).toBe("127.0.0.1");
  });

  test("engine v2 never finds Claude Code", () => {
    // Empty would make the engine search PATH for `claude`.
    const path = SERVER_ENVIRONMENT_DEFAULTS.OPENCODE_CLAUDE_PATH ?? "";
    expect(path.startsWith("/")).toBe(true);
    expect(existsSync(path)).toBe(false);
  });

  test("settings require HTTPS except for a loopback LiteLLM", () => {
    expect(readSettings({ BONZAIWORK_LITELLM_BASE_URL: "https://llm.example.org/v1/" }).litellmBaseUrl).toBe("https://llm.example.org");
    expect(readSettings({ BONZAIWORK_LITELLM_BASE_URL: "http://127.0.0.1:4000" }).litellmBaseUrl).toBe("http://127.0.0.1:4000");
    expect(() => readSettings({ BONZAIWORK_LITELLM_BASE_URL: "http://llm.example.org" })).toThrow();
    expect(() => readSettings({ BONZAIWORK_LITELLM_BASE_URL: "https://user:pw@llm.example.org" })).toThrow();
    expect(() => readSettings({})).toThrow();
    expect(readSettings({ BONZAIWORK_LITELLM_BASE_URL: "https://x.org", BONZAIWORK_KEY_MODE: "workspace" }).keyMode).toBe("workspace");
  });

  test("a build names one key per person or one per project, and stops on anything else", () => {
    const keyMode = (value: string | undefined) => readSettings({ BONZAIWORK_LITELLM_BASE_URL: "https://x.org", BONZAIWORK_KEY_MODE: value }).keyMode;
    expect(keyMode(undefined)).toBe("user");
    expect(keyMode(" ")).toBe("user");
    expect(keyMode("user")).toBe("user");
    expect(keyMode(" workspace ")).toBe("workspace");
    // "project" used to give one key per person without a word.
    for (const value of ["project", "Workspace", "per-user"]) expect(() => keyMode(value)).toThrow(`BONZAIWORK_KEY_MODE is "${value}"`);
  });

  test("trailing slashes are trimmed in linear time", () => {
    expect(trimTrailingSlashes("https://x.org///")).toBe("https://x.org");
    expect(trimTrailingSlashes("///")).toBe("");
    expect(trimTrailingSlashes("https://x.org/v1")).toBe("https://x.org/v1");
    // The input shape that makes /\/+$/ backtrack quadratically.
    const hostile = `${"/".repeat(200_000)}x`;
    const started = performance.now();
    expect(trimTrailingSlashes(hostile)).toBe(hostile);
    expect(performance.now() - started).toBeLessThan(100);
  });

  test("default model falls back to the first listed model", () => {
    expect(pickDefaultModel([{ id: "a" }, { id: "b" }], "b")).toBe("b");
    expect(pickDefaultModel([{ id: "a" }], "missing")).toBe("a");
    expect(pickDefaultModel([], null)).toBeNull();
  });

  test("preferred models default to the built-in list and a build can override them", () => {
    expect(readSettings({ BONZAIWORK_LITELLM_BASE_URL: "https://x.org" }).preferredModels).toEqual(["gpt-6-luna", "glm-5", "glm-4.7-flash", "qwen3.8-27b", "gemini-3.8-flash"]);
    expect(readPreferredModels(undefined)).toEqual([...PREFERRED_MODEL_IDS]);
    expect(readPreferredModels(" b , a,,b ")).toEqual(["b", "a"]);
    expect(readPreferredModels("")).toEqual([]);
  });
});

test("de vaste titels van een actie zonder kaart staan op één plek, voor de server en de demo (fase 6, T6)", () => {
  expect(TEAM_ACTION_TITLES).toEqual({ todo_done: "Taak afgevinkt", todo_open: "Taak weer open", todo_shared: "Taak gedeeld", note_restored: "Notitie teruggezet" });
});

test("een taak is hooguit 500 tekens, en een plaatje, een ingesloten notitie of HTML is geen gewone regel", () => {
  expect(TODO_TEXT_MAX).toBe(500);
  for (const line of ["- [ ] Zie ![[schets.png]]", "- [ ] <b>Vet</b>", "- [ ] <!-- x -->", "- [ ] </div>", "- [ ] <?php"]) expect(NOT_A_PLAIN_LINE.test(line)).toBe(true);
  for (const line of ["- [ ] Prijs < 10 euro", "- [ ] 3<4", "- [ ] Zie [[Plan]]", "- [ ] Wauw!"]) expect(NOT_A_PLAIN_LINE.test(line)).toBe(false);
});

test("het e-mailadres van de auteur: één @, iets ervoor en erna, geen spaties", () => {
  for (const email of ["gebruiker@example.invalid", "a@b", "voor.naam+team@sub.example.invalid"]) expect(isAuthorEmail(email)).toBe(true);
  for (const email of ["a@b@c", "geen-adres", "@example.invalid", "gebruiker@", "een collega@example.invalid", "a@b c", ""]) expect(isAuthorEmail(email)).toBe(false);
});
