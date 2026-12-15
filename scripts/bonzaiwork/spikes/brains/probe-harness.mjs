/**
 * What the engine probes share (engine-probe.mjs, context-layer-probe.mjs, mcp-session-probe.mjs,
 * kept-copy-probe.mjs): the pinned OpenCode v2 engine started the way managed-opencode-v2.ts starts it
 * (own OPENCODE_CONFIG_DIR, a minimal environment), engine v1 for the probes that measure it too
 * (`createV1Probe`), a stand-in OpenAI-compatible model that scripts tool calls and records each
 * request, the API calls, and the report. OPENCODE_V2_BIN skips the download.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../../../..");
const version = JSON.parse(readFileSync(join(repoRoot, "constants.json"), "utf8")).opencodeV2Version;
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
export const file = async (path, content) => { await mkdir(resolve(path, ".."), { recursive: true }); await writeFile(path, content); };
export const skill = (name, body = name) => `---\nname: ${name}\ndescription: ${name}\n---\n${body}\n`;
export const mcpStub = (extra = {}) => ({ type: "local", command: [process.execPath, join(import.meta.dirname, "mcp-stub.mjs")], codemode: false, ...extra });

async function engineBinary() {
  if (process.env.OPENCODE_V2_BIN) return process.env.OPENCODE_V2_BIN;
  const { installOpencodeV2Binary } = await import(join(repoRoot, "apps/server/src/opencode-v2-binary.ts"));
  return installOpencodeV2Binary(join(homedir(), ".cache", "bonzaiwork-spikes", "opencode-v2"), version);
}

const SUB = () => ["subagent", { agent: "general", description: "probe", prompt: "SUBTASK" }];

/**
 * Starts the stand-in model. "DO_<NAME>" in the last user message makes it call the tool that
 * `scripted[NAME](tools, text)` returns as `[name, args]`. Returns `engineConfig(extra)` for the
 * global opencode.json and `start()`, which launches the engine once the folders are written.
 */
export async function createProbe({ root, home, configDir, scripted }) {
  const requests = [];
  let calls = 0;
  const model = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const parsed = JSON.parse(body || "{}");
    requests.push(parsed);
    const last = (parsed.messages ?? []).at(-1);
    const text = last?.role === "user" ? (typeof last.content === "string" ? last.content : JSON.stringify(last.content)) : "";
    const tools = (parsed.tools ?? []).map((tool) => tool.function?.name ?? "");
    const step = { SUB, ...scripted }[/DO_([A-Z]+)/.exec(text)?.[1] ?? ""];
    const [name, args] = step ? step(tools, text.replaceAll("\\\\", "\\")) : [undefined, undefined];
    response.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta, finish = null) => response.write(`data: ${JSON.stringify({ id: "probe", object: "chat.completion.chunk", model: "m", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    if (name) {
      chunk({ tool_calls: [{ index: 0, id: `call_${++calls}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
      chunk({}, "tool_calls");
    } else {
      chunk({ content: "Klaar." });
      chunk({}, "stop");
    }
    response.end("data: [DONE]\n\n");
  });
  await new Promise((done) => model.listen(0, "127.0.0.1", done));
  const modelUrl = `http://127.0.0.1:${model.address().port}/v1`;

  const engineConfig = (extra = {}) => JSON.stringify({
    $schema: "https://opencode.ai/config.json",
    providers: { standin: { name: "Standin", package: "@opencode/ai/providers/openai-compatible", settings: { baseURL: modelUrl, apiKey: "probe", name: "standin" }, models: { m: { name: "M", capabilities: { tools: true, input: ["text"], output: ["text"] }, limit: { context: 128_000, output: 8_192 } } } } },
    ...extra,
  }, null, 2);

  async function start() {
    const password = "probe";
    await mkdir(home, { recursive: true });
    const child = spawn(await engineBinary(), ["serve", "--hostname", "127.0.0.1", "--port", "0"], {
      env: { PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_DATA_HOME: join(home, ".local/share"), XDG_CACHE_HOME: join(home, ".cache"), XDG_STATE_HOME: join(home, ".local/state"), OPENCODE_PASSWORD: password, OPENCODE_DB: join(root, "opencode.db"), OPENCODE_CONFIG_DIR: configDir, OPENCODE_DISABLE_MODELS_FETCH: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    let url = "";
    for (let attempt = 0; attempt < 240 && !url; attempt += 1) {
      url = /server listening on (http:\/\/\S+)/.exec(output)?.[1] ?? "";
      if (!url) await sleep(250);
    }
    if (!url) throw new Error(`Engine did not start:\n${output.slice(-2000)}`);

    const authorization = `Basic ${Buffer.from(`opencode:${password}`).toString("base64")}`;
    const at = (directory) => `location%5Bdirectory%5D=${encodeURIComponent(directory)}`;
    const address = (directory, path) => `${url}${path}${path.includes("?") ? "&" : "?"}${at(directory)}`;
    async function api(directory, path, method = "GET", body) {
      const response = await fetch(address(directory, path), { method, headers: { authorization, "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await response.text();
      try { return JSON.parse(text); } catch { return text; }
    }
    const entries = async (directory, path) => {
      const payload = await api(directory, path);
      return Array.isArray(payload?.data) ? payload.data : [];
    };
    const listed = async (directory, path) => (await entries(directory, path)).map((entry) => entry.name ?? entry.id);
    // The first read of a folder can answer before the folder has loaded.
    async function settled(directory, path, wanted) {
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const names = await listed(directory, path);
        if (names.includes(wanted)) return names;
        await sleep(250);
      }
      return listed(directory, path);
    }
    const running = async (directory) => Object.values((await api(directory, "/api/session/active"))?.data ?? {}).some((state) => ["running", "busy", "retry"].includes(state?.type));
    async function idle(directory) {
      for (let attempt = 0; attempt < 120 && await running(directory); attempt += 1) await sleep(250);
    }
    async function chat(directory) {
      const session = await api(directory, "/api/session", "POST", { model: { providerID: "standin", id: "m" }, location: { directory } });
      return session?.data?.id ?? session?.id;
    }
    // Skip the title request; the turn's own requests carry the tools.
    const since = (before) => {
      const own = requests.slice(before).filter((request) => request.tools?.length);
      return {
        context: JSON.stringify(own[0]?.messages ?? []),
        later: JSON.stringify(own.at(-1)?.messages ?? []),
        toolResult: JSON.stringify(own.at(-1)?.messages?.filter((message) => message.role === "tool").at(-1)?.content ?? null),
      };
    };
    async function turn(directory, session, text) {
      const before = requests.length;
      await api(directory, `/api/session/${session}/prompt`, "POST", { text, delivery: "steer" });
      await sleep(800);
      await idle(directory);
      return since(before);
    }
    /** One tool call in a fresh chat: it either runs, or stops at a permission request (`asked`). */
    async function attempt(directory, text) {
      const session = await chat(directory);
      const before = requests.length;
      await api(directory, `/api/session/${session}/prompt`, "POST", { text, delivery: "steer" });
      for (let tick = 0; tick < 60; tick += 1) {
        await sleep(250);
        const pending = (await api(directory, `/api/session/${session}/permission`))?.data ?? [];
        if (pending.length) return { asked: pending[0], toolResult: "", later: "" };
        if (tick > 4 && !await running(directory)) break;
      }
      return { asked: null, ...since(before) };
    }
    /** Follows /api/event for one folder, the way the server follows each workspace; `stop()` ends them all. */
    const streams = new AbortController();
    function follow(directory) {
      const seen = [];
      void (async () => {
        try {
          const response = await fetch(address(directory, "/api/event"), { headers: { authorization, accept: "text/event-stream" }, signal: streams.signal });
          const decoder = new TextDecoder();
          let buffer = "";
          for await (const chunk of response.body) {
            buffer += decoder.decode(chunk, { stream: true });
            for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
              const data = buffer.slice(0, end).split("\n").find((line) => line.startsWith("data:"));
              buffer = buffer.slice(end + 2);
              if (data) { try { seen.push(JSON.parse(data.slice(5))); } catch { /* keep-alive */ } }
            }
          }
        } catch { /* stopped */ }
      })();
      return seen;
    }
    /** The context of the sub-task that a "DO_SUB" turn in `session` starts (scripted.SUB below). */
    async function subTask(directory, session) {
      const before = requests.length;
      await turn(directory, session, "DO_SUB");
      await sleep(1500);
      await idle(directory);
      return JSON.stringify(requests.slice(before).find((request) => {
        const context = JSON.stringify(request.messages ?? []);
        return context.includes("SUBTASK") && !context.includes("DO_SUB");
      })?.messages ?? []);
    }
    const stop = () => { streams.abort(); child.kill(); model.close(); };
    return { url, authorization, at, requests, api, entries, listed, settled, idle, chat, turn, attempt, subTask, follow, stop };
  }

  return { engineConfig, start };
}

/** Engine v1: OPENCODE_V1_BIN, else the desktop app's sidecar. The probes skip v1 when it is not there. */
export const v1Bin = process.env.OPENCODE_V1_BIN || join(repoRoot, "apps/desktop/resources/sidecars/opencode");

/**
 * Engine v1, the way the v1 probes start it (mcp-session-probe.mjs, kept-copy-probe.mjs): `serve` in `cwd` with a
 * minimal environment under `home`, and a stand-in model in v1's config format. "DO_<NAME>" in the last user message
 * makes the model call the tool that `scripted[NAME](tools, text)` returns as `[name, args]`, if the engine offers
 * it. `engineConfig(extra)` is the config to write as `<cwd>/opencode.json`; `start()` launches the engine once the
 * folders are written.
 */
export async function createV1Probe({ home, cwd, scripted }) {
  const requests = [];
  let calls = 0;
  const model = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const parsed = JSON.parse(body || "{}");
    requests.push(parsed);
    const last = (parsed.messages ?? []).at(-1);
    const text = last?.role === "user" ? JSON.stringify(last.content) : "";
    const tools = (parsed.tools ?? []).map((entry) => entry.function?.name ?? "");
    const step = scripted[/DO_([A-Z]+)/.exec(text)?.[1] ?? ""];
    const [name, args] = step ? step(tools, text) : [undefined, undefined];
    response.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta, finish = null) => response.write(`data: ${JSON.stringify({ id: "probe", object: "chat.completion.chunk", model: "m", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    if (name && tools.includes(name)) {
      chunk({ tool_calls: [{ index: 0, id: `call_${++calls}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
      chunk({}, "tool_calls");
    } else {
      chunk({ content: "Klaar." });
      chunk({}, "stop");
    }
    response.end("data: [DONE]\n\n");
  });
  await new Promise((done) => model.listen(0, "127.0.0.1", done));

  const engineConfig = (extra = {}) => JSON.stringify({
    $schema: "https://opencode.ai/config.json",
    provider: { standin: { npm: "@ai-sdk/openai-compatible", name: "Standin", options: { baseURL: `http://127.0.0.1:${model.address().port}/v1`, apiKey: "probe" }, models: { m: { name: "M", tool_call: true } } } },
    ...extra,
  }, null, 2);

  async function start() {
    const password = "probe";
    const child = spawn(v1Bin, ["serve", "--hostname", "127.0.0.1", "--port", "0"], {
      cwd,
      env: { PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_DATA_HOME: join(home, ".local/share"), XDG_CACHE_HOME: join(home, ".cache"), XDG_STATE_HOME: join(home, ".local/state"), OPENCODE_SERVER_PASSWORD: password, OPENCODE_DISABLE_MODELS_FETCH: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { output += chunk; });
    let url = "";
    for (let attempt = 0; attempt < 240 && !url; attempt += 1) {
      url = /listening on (http:\/\/\S+)/.exec(output)?.[1] ?? "";
      if (!url) await sleep(250);
    }
    if (!url) throw new Error(`Engine v1 did not start:\n${output.slice(-2000)}`);
    const headers = { authorization: `Basic ${Buffer.from(`opencode:${password}`).toString("base64")}`, "content-type": "application/json" };
    async function api(path, method = "GET", body) {
      const response = await fetch(`${url}${path}${path.includes("?") ? "&" : "?"}directory=${encodeURIComponent(cwd)}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      const text = await response.text();
      try { return JSON.parse(text); } catch { return text; }
    }
    /** One user message in `session`, answered by the stand-in model; v1 answers when the turn is done. */
    const say = (session, text) => api(`/session/${session}/message`, "POST", { model: { providerID: "standin", modelID: "m" }, parts: [{ type: "text", text }] });
    const version = async () => (await api("/global/health"))?.version ?? "1.x";
    const stop = () => { child.kill(); model.close(); };
    return { url, api, say, version, stop };
  }

  return { requests, engineConfig, start };
}

const checks = [];
/** Records one answer; `expected` is what the findings say. */
export const check = (id, question, actual, expected = true) => { checks.push({ id, question, actual, expected }); };
export const blocked = (result) => result.includes("Blocked by configuration policy");

/** Prints every check; a changed answer prints UNEXPECTED and exits 1. */
export function report() {
  let unexpected = 0;
  console.log(`OpenCode ${version}\n`);
  const width = Math.max(...checks.map((entry) => entry.id.length)) + 1;
  for (const { id, question, actual, expected } of checks) {
    const ok = actual === expected;
    if (!ok) unexpected += 1;
    console.log(`${ok ? "ok        " : "UNEXPECTED"}  ${actual ? "ja " : "nee"}  ${id.padEnd(width)} ${question}`);
  }
  process.exit(unexpected ? 1 : 0);
}
