/**
 * End-to-end check of "project chats start in the root of My agent" (docs/bonzaiwork/specs/project-chat-root/) against
 * the real openwork-server with the real BonzaiWork hooks and the pinned OpenCode v2 engine, with a stand-in for
 * LiteLLM that also plays the model: it scripts tool calls and records every request with the key it came with.
 * Run: `pnpm --filter @bonzaiwork/brains e2e:root` (needs bun, git and, the first time, network for the engine).
 *
 * Only invented data: projects Alpha, Beta and Gamma, keys `sk-synthetic-…`, a made-up meeting. What this proves is what
 * the server and the engine do (paths, rules, entries, home, key); not what a real model does with them (spec §9).
 *
 *  A. flag off, one key per project: the alpha failure as it is today (the two `read`s of the workflows fail), a chat
 *     that exists before the flag;
 *  B. flag on, same state: the same reads work; the project's context; two projects at once with their own context,
 *     key and output; a project without a key; access (read, write, grep, glob, sub-task, fork, policy); a synthetic
 *     meeting attachment; the home through events and a fork;
 *  C. restart with the flag off: existing chats keep their limits and context, new chats start in the project again;
 *  D. one key per person: every chat, in the root or not, uses the person's key.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { PROJECTS_FOLDER, SERVER_ENVIRONMENT_DEFAULTS } from "@bonzaiwork/policy";

import { attachmentToolPath, encodePrompt, INBOX_FOLDER } from "../../../apps/bonzaiwork/src/backend/live/prompt.ts";

const repoRoot = resolve(import.meta.dir, "../../..");
const OWNER = "e2e-owner-token";
const HOST = "e2e-host-token";
const KEYS = {
  agent: "sk-synthetic-agent-00000001",
  alpha: "sk-synthetic-alpha-00000002",
  beta: "sk-synthetic-beta-00000003",
  person: "sk-synthetic-person-00000004",
};
const KEEP = process.env.BONZAIWORK_E2E_KEEP === "1";

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");

let failures = 0;
let checks = 0;
function check(name: string, ok: boolean, detail = "") {
  checks += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures += 1;
}
const clip = (value: string, length = 150) => value.replace(/\s+/g, " ").slice(0, length);

// --- the stand-in for LiteLLM and the model ----------------------------------------------------------

/** One request to the model that carried tools: the real turns of a chat (titles carry none). */
type Turn = { key: string; tag: string; context: string; messages: Array<{ role: string; text: string }>; step: number; user: number; startedAt: number; endedAt: number; toolResult: string | null; final: boolean };
const turns: Turn[] = [];
let tagCounter = 0;
const nextTag = () => `T${(tagCounter += 1)}`;

const VTT = "WEBVTT\n\n00:00:01.000 --> 00:00:04.000\nAnna: We kiezen voor plan B.\n\n00:00:05.000 --> 00:00:08.000\nBram: Akkoord, de offerte gaat vrijdag weg.\n";

/**
 * The prompt of a turn says what the "model" does: `READ|path|`, `WRITE|path|content|`, `GREP|pattern|path|`, `GLOB|pattern|path|`,
 * `SHELL|command|`, `SUBREAD|path|` (a sub-task that reads), `FOLLOWPLACE|` (a meeting note in the folder the context names),
 * `WAIT|ms|` (answers late, so two chats overlap), and `#T<n>` names the prompt.
 */
async function startLiteLLM(): Promise<{ server: Server; url: string }> {
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const authorization = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    if (!Object.values(KEYS).includes(authorization)) {
      res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: { message: "Authentication Error: unknown synthetic key" } }));
      return;
    }
    if (req.url === "/v1/models") { res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [{ id: "e2e-model" }] })); return; }
    if (req.url === "/model_group/info") { res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [] })); return; }
    if (req.url !== "/v1/chat/completions") { res.writeHead(404).end(); return; }
    const parsed = record(JSON.parse(body || "{}"));
    const messages = list(parsed.messages).map(record);
    const tools = list(parsed.tools).map((tool) => text(record(record(tool).function).name));
    const startedAt = Date.now();
    res.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta: unknown, finish: string | null = null) => res.write(`data: ${JSON.stringify({ id: "e2e", object: "chat.completion.chunk", model: "e2e-model", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    let turnRef: Turn | undefined;
    const finish = () => { if (turnRef) turnRef.final = true; chunk({ content: "Klaar." }); chunk({}, "stop"); res.end("data: [DONE]\n\n"); };
    if (!tools.length) { chunk({ content: "Titel" }); chunk({}, "stop"); res.end("data: [DONE]\n\n"); return; }
    // The prompt is the last user message that carries a tag; the engine adds user-role messages of its own (the entries
    // as `<system-update>`, and "Loaded HARNESS/AGENTS.md" after a read inside a folder that has one).
    const flat = (content: unknown) => (typeof content === "string" ? content : JSON.stringify(content));
    let promptAt = -1;
    messages.forEach((message, index) => { if (message.role === "user" && /#T\d+c?(\s|$)/.test(flat(message.content))) promptAt = index; });
    const prompt = promptAt >= 0 ? flat(messages[promptAt]?.content) : "";
    const afterPrompt = messages.slice(promptAt + 1);
    const step = afterPrompt.filter((message) => message.role === "tool").length;
    // The result of the latest tool call of this prompt. The engine may add a user-role message after it (a folder's
    // AGENTS.md, loaded because the read was inside that folder), so it is not always the last message.
    const lastTool = afterPrompt.filter((message) => message.role === "tool").at(-1);
    const toolResult = lastTool ? flat(lastTool.content) : null;
    const tag = /#(T\d+c?)/.exec(prompt)?.[1] ?? "";
    const turn: Turn = { key: authorization, tag, context: JSON.stringify(messages), messages: messages.map((message) => ({ role: text(message.role), text: flat(message.content) })), step, user: messages.filter((message) => message.role === "user").length, startedAt, endedAt: 0, toolResult, final: false };
    turns.push(turn);
    turnRef = turn;
    let calls = 0;
    const call = (name: string, args: unknown) => {
      chunk({ tool_calls: [{ index: 0, id: `call_${tag}_${(calls += 1)}_${step}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
      chunk({}, "tool_calls"); res.end("data: [DONE]\n\n");
    };
    const field = (name: string, count = 1) => new RegExp(`\\b${name}\\|${Array(count).fill("([^|]*)").join("\\|")}\\|`).exec(prompt)?.slice(1) ?? [];
    const wait = Number(field("WAIT")[0] ?? 0);
    const act = () => {
      const [readPath] = field("READ"); const [writePath, writeContent] = field("WRITE", 2); const [grepQuery, grepPath] = field("GREP", 2);
      const [globQuery, globPath] = field("GLOB", 2); const [shell] = field("SHELL"); const [subPath] = field("SUBREAD");
      // The tools for the personal brain (the intended way to the rest of My agent): `breinen_persoonlijk_brein_…`.
      const brainTool = (name: string) => tools.find((tool) => tool.endsWith(name));
      const [brainRead] = field("BRAIN"); const [brainPath, brainContent] = field("BRAINWRITE", 2);
      if (step === 0 && brainRead && brainTool("persoonlijk_brein_lezen")) return call(brainTool("persoonlijk_brein_lezen") ?? "", { pad: brainRead });
      if (step === 0 && brainPath && brainTool("persoonlijk_brein_schrijven")) return call(brainTool("persoonlijk_brein_schrijven") ?? "", { pad: brainPath, inhoud: brainContent ?? "" });
      if (/FOLLOWPLACE\|/.test(prompt)) {
        // A meeting: read the attached transcript at the path the attachment note gives, then write the note where the context says.
        const attached = /: ([^\n]*\.vtt) \(file:\/\//.exec(prompt)?.[1];
        const folder = /Een vergaderverslag hoort in `([^`]+)`/.exec(JSON.stringify(messages).replace(/\\n/g, "\n"))?.[1];
        if (step === 0 && attached) return call("read", { path: attached });
        if (step === 1 && folder) return call("write", { path: `${folder}2026-12-18 Weekly.md`, content: `# Weekly\n\nBesluit: ${/We kiezen voor plan B\./.exec(toolResult ?? "")?.[0] ?? "?"}\n` });
        return finish();
      }
      if (step === 0 && readPath) return call("read", { path: readPath });
      if (step === 0 && writePath) return call("write", { path: writePath, content: writeContent ?? "WRITTEN\n" });
      if (step === 0 && grepQuery) return call("grep", { pattern: grepQuery, ...(grepPath ? { path: grepPath } : {}) });
      if (step === 0 && globQuery) return call("glob", { pattern: globQuery, ...(globPath ? { path: globPath } : {}) });
      if (step === 0 && shell) return call("shell", { command: shell });
      if (step === 0 && subPath && tools.includes("subagent")) return call("subagent", { agent: "general", description: "probe", prompt: `READ|${subPath}| #${tag}c` });
      return finish();
    };
    turn.endedAt = Date.now() + wait;
    setTimeout(act, wait);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address: AddressInfo | string | null = server.address();
  if (!address || typeof address === "string") throw new Error("LiteLLM stand-in has no port");
  return { server, url: `http://127.0.0.1:${address.port}` };
}

async function waitFor<T>(label: string, attempt: () => Promise<T | null | false>, timeoutMs: number): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await attempt().catch(() => null);
    if (value !== null && value !== false) return value;
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error(`Timed out waiting for ${label}`);
}
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

// --- the server ----------------------------------------------------------------------------------------

type Server_ = {
  base: string; port: number; stop(): Promise<void>; logPath: string;
  api(path: string, init?: { method?: string; body?: unknown; headers?: Record<string, string> }): Promise<{ status: number; body: Record<string, unknown> }>;
  owner: Record<string, string>; host: Record<string, string>;
};

async function startServer(input: { label: string; state: string; workspaces: string[]; litellmUrl: string; hooks: string; engine: string; flag: boolean; keyMode: "workspace" | "user" }): Promise<Server_> {
  const home = join(input.state, "home");
  const port = 19000 + Math.floor(Math.random() * 1000);
  const logPath = join(input.state, `server-${input.label}.log`);
  const log = Bun.file(logPath).writer();
  const child: ChildProcess = spawn("bun", ["--conditions=development", "src/cli.ts", ...input.workspaces.flatMap((folder) => ["--workspace", folder]), "--port", String(port)], {
    cwd: join(repoRoot, "apps/server"),
    env: {
      PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_DATA_HOME: join(home, ".local/share"),
      OPENWORK_TOKEN: OWNER, OPENWORK_HOST_TOKEN: HOST, OPENWORK_DEV_MODE: "1", OPENWORK_OPENCODE2_BIN: input.engine,
      ...SERVER_ENVIRONMENT_DEFAULTS,
      OPENWORK_SERVER_HOOKS: input.hooks,
      BONZAIWORK_LITELLM_BASE_URL: input.litellmUrl,
      BONZAIWORK_KEY_MODE: input.keyMode,
      BONZAIWORK_STATE_DIR: join(home, "bonzaiwork"),
      BONZAIWORK_TEST_QUIET_MS: "1000",
      // The personal build: no team knowledge, no remote for My agent. The flag under test is the only difference between A and B.
      DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE: "false",
      DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE: "false",
      ...(input.flag ? { DEN_FEATURE_BONZAIWORK_ROOT_CHATS: "true" } : {}),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout?.on("data", (data: Buffer) => log.write(data));
  child.stderr?.on("data", (data: Buffer) => log.write(data));
  const base = `http://127.0.0.1:${port}`;
  const owner = { Authorization: `Bearer ${OWNER}`, "Content-Type": "application/json" };
  const host = { "X-OpenWork-Host-Token": HOST, "Content-Type": "application/json" };
  const api: Server_["api"] = async (path, init = {}) => {
    const response = await fetch(`${base}${path}`, { method: init.method ?? "GET", headers: init.headers ?? owner, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
    return { status: response.status, body: record(await response.json().catch(() => ({}))) };
  };
  await waitFor("server", async () => (await api("/bonzaiwork/brains")).status === 200 ? true : null, 120_000);
  return {
    base, port, logPath, api, owner, host,
    async stop() { child.kill("SIGTERM"); await sleep(1500); await log.flush(); },
  };
}

/** What the server logged about the scope plugin: a warning here means a chat was not placed because the engine did not confirm it. */
const pluginWarnings = async (server: Server_): Promise<string[]> => (await readFile(server.logPath, "utf8").catch(() => "")).split("\n").filter((line) => /scope plugin/i.test(line));

// --- the scenario -------------------------------------------------------------------------------------

async function main() {
  const root = await mkdtemp(join(tmpdir(), "bonzaiwork-root-chats-e2e-"));
  const plain = join(root, "Losse notities");
  await mkdir(plain, { recursive: true });
  let current: Server_ | undefined;
  let litellm: Awaited<ReturnType<typeof startLiteLLM>> | undefined;
  const interrupted = (signal: NodeJS.Signals) => {
    if (!KEEP) void rm(root, { recursive: true, force: true });
    console.log(`stopped by ${signal}`);
    process.exit(130);
  };
  process.once("SIGINT", interrupted);
  process.once("SIGTERM", interrupted);
  try {
    litellm = await startLiteLLM();
    const hooks = join(root, "server-hooks.js");
    const build = Bun.spawnSync(["bun", "build", join(repoRoot, "packages/bonzaiwork-server-hooks/src/server-hooks.ts"), "--outfile", hooks, "--target", "node", "--format", "esm"]);
    if (build.exitCode !== 0) throw new Error(build.stderr.toString());
    // The pinned engine, the same one the spikes use (verified download, cached).
    const version = JSON.parse(await readFile(join(repoRoot, "constants.json"), "utf8")).opencodeV2Version;
    const { installOpencodeV2Binary } = await import(join(repoRoot, "apps/server/src/opencode-v2-binary.ts"));
    const engine: string = process.env.OPENWORK_OPENCODE2_BIN?.trim() || await installOpencodeV2Binary(join(homedir(), ".cache", "bonzaiwork-spikes", "opencode-v2"), version);
    console.log(`engine ${version}: ${engine}`);

    const state = join(root, "state");
    const home = join(state, "home");
    await mkdir(home, { recursive: true });
    // A name of its own: on a disk that ignores case "BonzaiWork" would be the state folder `bonzaiwork` (macOS, Windows).
    const personalFolder = join(home, "Agent", "Mijn agent");
    const projectFolder = (name: string) => join(personalFolder, PROJECTS_FOLDER, name);
    /** The same folder, whichever way it is spelled (the server keeps homes as real paths: `/private/var` for `/var` on macOS). */
    const sameFolder = async (a: string, b: string) => !!a && !!b && (await realpath(a).catch(() => a)) === (await realpath(b).catch(() => b));
    // The CLI's own list wins over server.json: a restart names every workspace folder again (their ids come from the path).
    const known = [plain];
    const start = (label: string, flag: boolean, keyMode: "workspace" | "user" = "workspace") =>
      startServer({ label, state, workspaces: [...known], litellmUrl: litellm?.url ?? "", hooks, engine, flag, keyMode });

    /** The chat's reading of the world: tool results and what the model was told, by prompt tag. */
    const turnsOf = (tag: string) => turns.filter((entry) => entry.tag === tag);
    const resultOf = (tag: string) => [...turnsOf(tag)].reverse().find((entry) => entry.toolResult !== null)?.toolResult ?? "";
    const firstContext = (tag: string) => turnsOf(tag)[0]?.context ?? "";

    const engineOf = (server: Server_, workspaceId: string) => `/workspace/${workspaceId}/opencode2`;
    const eng = async (server: Server_, workspaceId: string, path: string, init: { method?: string; body?: unknown } = {}) => server.api(`${engineOf(server, workspaceId)}${path}`, init);
    /** A chat the way the app makes it: the model, a title and the project's own folder as location (the server decides where it runs). */
    const newChat = async (server: Server_, workspaceId: string, folder: string, title: string) => {
      const made = await eng(server, workspaceId, "/api/session", { method: "POST", body: { model: { providerID: "litellm", id: "e2e-model" }, title, location: { directory: folder } } });
      const data = record(made.body.data);
      return { status: made.status, id: text(data.id), info: data };
    };
    const infoOf = async (server: Server_, workspaceId: string, chat: string) => record(record((await eng(server, workspaceId, `/api/session/${chat}`)).body).data);
    const listed = async (server: Server_, workspaceId: string) => list(record((await eng(server, workspaceId, "/api/session?limit=100")).body).data).map((item) => text(record(item).id));
    const running = async (server: Server_, workspaceId: string) => Object.keys(record(record((await eng(server, workspaceId, "/api/session/active")).body).data));
    /** One prompt, as the app sends it (pull before the turn, then the prompt); resolves when the chat is quiet again. */
    const say = async (server: Server_, workspaceId: string, chat: string, words: string | ((tag: string) => string), options: { modelRequest?: boolean } = {}) => {
      const tag = nextTag();
      const prompt = typeof words === "function" ? words(tag) : `${words} #${tag}`;
      await server.api(`/bonzaiwork/brains/${workspaceId}/pull`, { method: "POST", headers: server.host, body: { sessionId: chat } });
      const sent = await eng(server, workspaceId, `/api/session/${chat}/prompt`, { method: "POST", body: { text: prompt, delivery: "steer" } });
      // Done when the model has given its last answer for this prompt (a refused turn never gets one), and the chat is quiet.
      if (options.modelRequest !== false) {
        await waitFor(`the model to answer ${tag}`, async () => turnsOf(tag).some((entry) => entry.final), 60_000).catch(async (error: unknown) => {
          // What the chat looks like when the model's answer does not come: its history, and what asks for an answer.
          const history = JSON.stringify((await eng(server, workspaceId, `/api/session/${chat}/message?limit=20&order=asc`)).body).slice(-1800);
          const asked = JSON.stringify((await eng(server, workspaceId, `/api/session/${chat}/permission`)).body).slice(0, 600);
          console.log(`  stuck: ${tag} requests=${turnsOf(tag).map((entry) => `step${entry.step}${entry.final ? "+final" : ""}`).join(",")} permission=${asked}\n  history tail: ${history}`);
          throw error;
        });
      } else await sleep(2500);
      await waitFor(`${tag} to finish`, async () => !(await running(server, workspaceId)).includes(chat), 60_000);
      await sleep(300);
      return { tag, sent: sent.status };
    };
    const putKey = (server: Server_, scope: string, key: string) => server.api(scope, { method: "PUT", headers: server.host, body: { key } });
    const catalog = async (server: Server_, workspaceId: string) => waitFor("the engine catalog with litellm", async () => {
      const response = await fetch(`${server.base}${engineOf(server, workspaceId)}/api/provider`, { headers: server.owner });
      return list(record(await response.json()).data).some((item) => text(record(item).id) === "litellm") ? true : null;
    }, 180_000);
    /** The engine's own config: the plugins it was told to load. */
    const enginePlugins = async (): Promise<string[]> => {
      const found: string[] = [];
      const walk = async (folder: string, depth: number): Promise<void> => {
        if (depth > 14) return;
        for (const entry of await readdir(folder, { withFileTypes: true }).catch(() => [])) {
          const path = join(folder, entry.name);
          if (entry.isDirectory()) await walk(path, depth + 1);
          else if (entry.name === "opencode.json" && path.includes(`${join("opencode-v2", "state")}`) && path.endsWith(join("config", "opencode.json"))) found.push(path);
        }
      };
      await walk(home, 0);
      if (!found.length) throw new Error("the engine's config file was not found");
      const plugins: string[] = [];
      for (const path of found) for (const plugin of list(record(JSON.parse(await readFile(path, "utf8"))).plugins)) plugins.push(text(record(plugin).package));
      return plugins;
    };

    // ================== A. the flag is off ==================================================================
    console.log("\n## A. flag off, one key per project (today)");
    let server = current = await start("a", false);
    await server.api("/bonzaiwork/brains/settings", { method: "PUT", headers: server.host, body: { name: "Anna", email: "anna@example.invalid" } });
    const personal = await server.api("/workspaces/local", { method: "POST", headers: server.host, body: { folderPath: personalFolder, name: "Mijn agent", preset: "starter" } });
    const agentId = text(personal.body.activeId);
    const registered = await server.api(`/bonzaiwork/brains/${agentId}`, { method: "PUT", headers: server.host, body: { kind: "personal" } });
    check("My agent is registered and starts from the template", registered.status === 200 && existsSync(join(personalFolder, "HARNESS", "vault", "capture.md")) && existsSync(join(personalFolder, "_system", "Registry.md")) && existsSync(join(personalFolder, "_system", "templates", "Meeting.md")));
    const ids: Record<string, string> = {};
    for (const name of ["Alpha", "Beta", "Gamma"]) {
      const folder = await server.api("/bonzaiwork/brains/project-folder", { method: "POST", headers: server.host, body: { name } });
      const created = await server.api("/workspaces/local", { method: "POST", headers: server.host, body: { folderPath: text(folder.body.folderPath), name, preset: "starter" } });
      ids[name] = text(created.body.activeId);
      // A hub and instructions that say whose they are, and one file that is private to the project.
      await writeFile(join(projectFolder(name), `${name}.md`), `---\ntype: Project\n---\n# ${name}\n\nHUB-OF-${name.toUpperCase()}\n`);
      await writeFile(join(projectFolder(name), "AGENTS.md"), `# ${name}\n\nINSTRUCTIONS-OF-${name.toUpperCase()}\n`);
      await writeFile(join(projectFolder(name), "private.md"), `PRIVATE-OF-${name.toUpperCase()}\n`);
    }
    check("three projects, each a workspace of its own", Object.values(ids).every(Boolean) && new Set(Object.values(ids)).size === 3, JSON.stringify(ids));
    known.push(personalFolder, ...["Alpha", "Beta", "Gamma"].map(projectFolder));
    await writeFile(join(personalFolder, "USER.md"), "# User\n\nUSER-SECRET\n");
    await mkdir(join(personalFolder, "00 Inbox"), { recursive: true });
    await writeFile(join(personalFolder, "00 Inbox", "loose.md"), "INBOX-LOOSE\n");
    const link = async (name: "agent" | "alpha" | "beta", workspaceId: string) => putKey(server, `/bonzaiwork/keys/workspace/${workspaceId}`, KEYS[name]);
    check("keys linked per project: My agent, Alpha and Beta; Gamma has none", [await link("agent", agentId), await link("alpha", ids.Alpha ?? ""), await link("beta", ids.Beta ?? "")].every((answer) => answer.status === 200));
    await catalog(server, ids.Alpha ?? "");

    // The chat that exists before the flag.
    const old = await newChat(server, ids.Alpha ?? "", projectFolder("Alpha"), "Before the flag");
    check("a chat made with the flag off runs in the project's own folder", old.status === 200 && text(record(old.info.location).directory).endsWith(join(PROJECTS_FOLDER, "Alpha")), text(record(old.info.location).directory));
    const before = await newChat(server, ids.Alpha ?? "", projectFolder("Alpha"), "Alpha chat");
    const readsBefore = [
      await say(server, ids.Alpha ?? "", before.id, "READ|HARNESS/vault/capture.md|"),
      await say(server, ids.Alpha ?? "", before.id, "READ|_system/Registry.md|"),
      await say(server, ids.Alpha ?? "", before.id, "READ|_system/templates/Meeting.md|"),
      await say(server, ids.Alpha ?? "", before.id, "READ|Alpha.md|"),
    ];
    const failed = readsBefore.slice(0, 3).map((entry) => resultOf(entry.tag));
    // The engine's own sentence, whole (the temporary folder of this run is shown as <tmp>).
    const sentence = (result: string) => {
      try {
        const message = record(record(JSON.parse(result)).error).message;
        if (typeof message === "string") return message.replaceAll(root, "<tmp>").replace(/\s+/g, " ");
      } catch { /* not the engine's error object */ }
      return clip(result);
    };
    console.log(`  before: read HARNESS/vault/capture.md -> ${sentence(failed[0] ?? "")}`);
    console.log(`  before: read _system/Registry.md      -> ${sentence(failed[1] ?? "")}`);
    console.log(`  before: read _system/templates/Meeting.md -> ${sentence(failed[2] ?? "")}`);
    check("AC-1 before: the workflow, the Registry and the meeting template are not found from the project's folder (the alpha failure)", failed.every((result) => /not found|no such file|does not exist|ENOENT/i.test(result) && !/capture — get input in|# Registry/.test(result)), failed.map((result) => clip(result, 60)).join(" | "));
    check("… while the project's own hub reads fine (so the folder really is the project's)", resultOf(readsBefore[3]?.tag ?? "").includes("HUB-OF-ALPHA"));
    check("AC-10 flag off: the engine is told no extra plugin", (await enginePlugins()).every((plugin) => !plugin.includes("project-scope")), JSON.stringify(await enginePlugins()).slice(0, 120));
    // The intended way to the rest of My agent, the personal brain's own tools, before the flag.
    const brainReadBefore = resultOf((await say(server, ids.Alpha ?? "", before.id, "BRAIN|USER.md|")).tag);
    const brainWriteBefore = resultOf((await say(server, ids.Alpha ?? "", before.id, "BRAINWRITE|31 People/Anna.md|# Anna\n\nPERSON-FROM-BEFORE\n|")).tag);
    check("the personal-knowledge tools reach the rest of My agent from a project's folder: they read USER.md and write a note in 31 People", brainReadBefore.includes("USER-SECRET") && existsSync(join(personalFolder, "31 People", "Anna.md")), `${clip(brainReadBefore, 50)} | ${clip(brainWriteBefore, 60)}`);
    check("AC-2 flag off: the chat has no project context", !firstContext(readsBefore[0]?.tag ?? "").includes("Dit gesprek hoort bij het project"));
    const lifted = await eng(server, ids.Alpha ?? "", `/api/session/${old.id}`, { method: "PATCH", body: { permissions: [] } });
    check("AC-10 flag off: a PATCH with rules is passed on to the engine as it always was (nothing is placed, nothing to protect)", lifted.status >= 200 && lifted.status < 300, `${lifted.status} ${clip(JSON.stringify(lifted.body), 80)}`);
    check("flag off: the key of each project is its own (the chat in Alpha used the Alpha key)", turns.filter((entry) => readsBefore.some((r) => r.tag === entry.tag)).every((entry) => entry.key === KEYS.alpha));
    await server.stop();

    // ================== B. the flag is on ===================================================================
    console.log("\n## B. flag on, same state");
    server = current = await start("b", true);
    await server.api("/bonzaiwork/brains/settings", { method: "PUT", headers: server.host, body: { name: "Anna", email: "anna@example.invalid" } });
    for (const [name, workspaceId] of [["agent", agentId], ["alpha", ids.Alpha ?? ""], ["beta", ids.Beta ?? ""]] as const) await putKey(server, `/bonzaiwork/keys/workspace/${workspaceId}`, KEYS[name]);
    await catalog(server, ids.Alpha ?? "");
    const plugins = await enginePlugins();
    check("AC-10 flag on: the engine loads the scope plugin", plugins.some((plugin) => plugin.includes("project-scope")), JSON.stringify(plugins).slice(0, 160));

    // AC-9: the chat that existed stays where it is.
    const oldInfo = await infoOf(server, ids.Alpha ?? "", old.id);
    check("AC-9 an existing chat stays in the project's own folder with the flag on", text(record(oldInfo.location).directory).endsWith(join(PROJECTS_FOLDER, "Alpha")) && !("openworkHomeDirectory" in oldInfo), text(record(oldInfo.location).directory));
    const oldSay = await say(server, ids.Alpha ?? "", old.id, "READ|HARNESS/vault/capture.md|");
    const oldHub = await say(server, ids.Alpha ?? "", old.id, "READ|Alpha.md|");
    check("AC-9 … it still reads from the project's folder, gets no hub context, and is still not at the root", /not found|no such file|ENOENT/i.test(resultOf(oldSay.tag)) && resultOf(oldHub.tag).includes("HUB-OF-ALPHA") && !firstContext(oldSay.tag).includes("Dit gesprek hoort bij het project"));
    check("AC-9 … and the flag-on server lists it under its project as before", (await listed(server, ids.Alpha ?? "")).includes(old.id));

    // New chats: events first, so the creation can be heard by the project and by My agent.
    const stream = async (workspaceId: string) => {
      const heard: Record<string, unknown>[] = [];
      const controller = new AbortController();
      void (async () => {
        try {
          const response = await fetch(`${server.base}${engineOf(server, workspaceId)}/api/event`, { headers: { Authorization: `Bearer ${OWNER}`, Accept: "text/event-stream" }, signal: controller.signal });
          const decoder = new TextDecoder();
          let buffer = "";
          for await (const piece of response.body ?? []) {
            buffer += decoder.decode(piece, { stream: true });
            for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
              const data = buffer.slice(0, end).split("\n").find((line) => line.startsWith("data:"));
              buffer = buffer.slice(end + 2);
              if (data) { try { heard.push(record(JSON.parse(data.slice(5)))); } catch { /* keep-alive */ } }
            }
          }
        } catch { /* closed */ }
      })();
      return { heard, close: () => controller.abort() };
    };
    const alphaStream = await stream(ids.Alpha ?? "");
    const agentStream = await stream(agentId);
    await sleep(1500);
    const a = await newChat(server, ids.Alpha ?? "", projectFolder("Alpha"), "Alpha: weekly");
    const b = await newChat(server, ids.Beta ?? "", projectFolder("Beta"), "Beta: weekly");
    const g = await newChat(server, ids.Gamma ?? "", projectFolder("Gamma"), "Gamma: weekly");
    check("new chats are made in the three projects", [a, b, g].every((chat) => chat.status === 200 && /^ses_[0-9a-f]{32}$/.test(chat.id)), [a.id, b.id, g.id].join(" "));
    const aInfo = await infoOf(server, ids.Alpha ?? "", a.id);
    check("AC-3 a new chat runs in the root of My agent, and the server says the project is its home", await sameFolder(text(record(aInfo.location).directory), personalFolder) && await sameFolder(text(aInfo.openworkHomeDirectory), projectFolder("Alpha")), `${text(record(aInfo.location).directory)} | ${text(aInfo.openworkHomeDirectory)}`);
    await sleep(800);
    const createdOnProject = alphaStream.heard.filter((event) => event.type === "session.created" && text(record(event.data).sessionID) === a.id);
    const createdOnAgent = agentStream.heard.filter((event) => event.type === "session.created" && [a.id, b.id, g.id].includes(text(record(event.data).sessionID)));
    check("AC-8 the engine's session.created (naming the root) reaches the project's stream, scoped to the project, and not My agent's", createdOnProject.length === 1 && text(record(createdOnProject[0]?.location).directory) === projectFolder("Alpha") && createdOnAgent.length === 0, `project ${createdOnProject.length}, My agent ${createdOnAgent.length}`);
    check("AC-3 the chat lists belong to their projects: Alpha has Alpha's, Beta has Beta's", (await listed(server, ids.Alpha ?? "")).includes(a.id) && !(await listed(server, ids.Alpha ?? "")).includes(b.id)
      && (await listed(server, ids.Beta ?? "")).includes(b.id) && !(await listed(server, ids.Beta ?? "")).includes(a.id));
    const agentList = await listed(server, agentId);
    check("… My agent's own list holds none of the project chats", ![a.id, b.id, g.id].some((id) => agentList.includes(id)), JSON.stringify(agentList));
    const wrongList = await eng(server, ids.Beta ?? "", `/api/session/${a.id}`);
    check("… and Beta's workspace cannot open Alpha's chat", wrongList.status === 404, String(wrongList.status));

    // AC-1 after, AC-2.
    const reads = [await say(server, ids.Alpha ?? "", a.id, "READ|HARNESS/vault/capture.md|"), await say(server, ids.Alpha ?? "", a.id, "READ|_system/Registry.md|"), await say(server, ids.Alpha ?? "", a.id, "READ|_system/templates/Meeting.md|")];
    const after = reads.map((entry) => resultOf(entry.tag));
    console.log(`  after:  read HARNESS/vault/capture.md -> ${clip(after[0] ?? "")}`);
    console.log(`  after:  read _system/Registry.md      -> ${clip(after[1] ?? "")}`);
    console.log(`  after:  read _system/templates/Meeting.md -> ${clip(after[2] ?? "")}`);
    check("AC-1 after: the same three reads work from the root", after[0]?.includes("capture") === true && after[1]?.includes("Registry") === true && after[2]?.includes("Meeting") === true, after.map((result) => clip(result, 40)).join(" | "));
    const context = firstContext(reads[0]?.tag ?? "");
    check("AC-2 the first turn has the project's hub and instructions, its path and the default folder, as an engine entry", context.includes("HUB-OF-ALPHA") && context.includes("INSTRUCTIONS-OF-ALPHA") && context.includes("10 Projects/Alpha/") && context.includes("Resources/Meetings/") && /downstream\.context/.test(context));
    const first = turnsOf(reads[0]?.tag ?? "")[0];
    const holders = (first?.messages ?? []).filter((message) => message.text.includes("HUB-OF-ALPHA"));
    console.log(`  the hub reached the model in: ${holders.map((message) => `${message.role}: ${clip(message.text, 70)}`).join(" || ")}; roles of the turn: ${(first?.messages ?? []).map((message) => message.role).join(",")}`);
    check("AC-2 … carried by the engine's own entry, not by a message the person did not write: the only user message is the prompt", holders.length === 1 && holders.every((message) => message.text.includes("<context key=") || message.text.includes("&lt;context key=")) && first?.user === 1 + holders.filter((message) => message.role === "user").length, `user messages: ${first?.user}`);
    check("AC-2 … and nothing of another project", !/BETA|GAMMA/.test(context.replace(/Beta|Gamma/g, "")));

    // AC-3, AC-4: two projects at once.
    const before4 = turns.length;
    const [alphaPrompt, betaPrompt] = [`WAIT|1500| WRITE|10 Projects/Alpha/Resources/Notes/from-alpha.md|ALPHA-WROTE\n|`, `WAIT|1500| WRITE|10 Projects/Beta/Resources/Notes/from-beta.md|BETA-WROTE\n|`];
    // Gamma has no key and takes its turn at the same moment: it is refused while the others carry on.
    const concurrent = await Promise.all([
      say(server, ids.Alpha ?? "", a.id, alphaPrompt),
      say(server, ids.Beta ?? "", b.id, betaPrompt),
      say(server, ids.Gamma ?? "", g.id, "WAIT|1500| READ|Gamma.md|", { modelRequest: false }),
    ]);
    const [alphaTurns, betaTurns] = [turnsOf(concurrent[0].tag), turnsOf(concurrent[1].tag)];
    check("AC-5 at the same moment, the project without a key got nothing from the model, and the other two were not held up", turnsOf(concurrent[2].tag).length === 0 && alphaTurns.some((entry) => entry.final) && betaTurns.some((entry) => entry.final));
    check("AC-4 the two chats really overlapped in time (witness)", alphaTurns[0] !== undefined && betaTurns[0] !== undefined && Math.max(alphaTurns[0].startedAt, betaTurns[0].startedAt) < Math.min(alphaTurns[0].endedAt, betaTurns[0].endedAt), `${alphaTurns[0]?.startedAt}-${alphaTurns[0]?.endedAt} vs ${betaTurns[0]?.startedAt}-${betaTurns[0]?.endedAt}`);
    check("AC-4 every request of Alpha's chat carried Alpha's key and Alpha's hub, none Beta's", alphaTurns.length > 0 && alphaTurns.every((entry) => entry.key === KEYS.alpha && entry.context.includes("HUB-OF-ALPHA") && !entry.context.includes("HUB-OF-BETA")), alphaTurns.map((entry) => entry.key.slice(13, 18)).join(","));
    check("AC-4 every request of Beta's chat carried Beta's key and Beta's hub, none Alpha's", betaTurns.length > 0 && betaTurns.every((entry) => entry.key === KEYS.beta && entry.context.includes("HUB-OF-BETA") && !entry.context.includes("HUB-OF-ALPHA")), betaTurns.map((entry) => entry.key.slice(13, 18)).join(","));
    check("AC-3 each chat wrote into its own project, and nowhere else", existsSync(join(projectFolder("Alpha"), "Resources", "Notes", "from-alpha.md")) && existsSync(join(projectFolder("Beta"), "Resources", "Notes", "from-beta.md"))
      && !existsSync(join(projectFolder("Beta"), "Resources", "Notes", "from-alpha.md")) && !existsSync(join(projectFolder("Alpha"), "Resources", "Notes", "from-beta.md")) && !existsSync(join(personalFolder, "Resources")));
    check("AC-4 My agent's key was never used by any chat of a project, in the whole run so far", before4 > 0 && !turns.some((entry) => entry.key === KEYS.agent));

    // AC-5: Gamma has no key.
    const gammaBefore = turns.length;
    const gamma = await say(server, ids.Gamma ?? "", g.id, "READ|Gamma.md|", { modelRequest: false });
    const gammaInfo = await infoOf(server, ids.Gamma ?? "", g.id);
    check("AC-5 a project without a key is refused: the model never receives its turn", turnsOf(gamma.tag).length === 0 && turns.length === gammaBefore, `requests: ${turns.length - gammaBefore}`);
    const gammaMessages = JSON.stringify((await eng(server, ids.Gamma ?? "", `/api/session/${g.id}/message?limit=20&order=asc`)).body);
    check("AC-5 … and the chat says why (no key linked), in words the person can act on", /No LiteLLM key is linked|litellm_key_missing/.test(gammaMessages) || text(gammaInfo.outcome) === "failed", clip(gammaMessages, 120));
    check("AC-5 … neither the root's key nor a sibling's was used for it", !turns.slice(gammaBefore).some((entry) => [KEYS.agent, KEYS.alpha, KEYS.beta].includes(entry.key)));

    // AC-6: what the chat in Alpha may reach.
    console.log("\n## B. access in a chat of project Alpha");
    const ask = (words: string) => say(server, ids.Alpha ?? "", a.id, words);
    const denied = (result: string) => /Permission denied|Blocked by configuration policy|closed|dicht/i.test(result);
    const own = resultOf((await ask("READ|10 Projects/Alpha/Alpha.md|")).tag);
    check("AC-6 the project's own files read", own.includes("HUB-OF-ALPHA"));
    for (const [what, path] of [["another project", "10 Projects/Beta/private.md"], ["USER.md", "USER.md"], ["the inbox", "00 Inbox/loose.md"], ["the projects folder", "10 Projects"], ["SOUL.md", "SOUL.md"], ["My agent's preferences", "_meta/voorkeuren.md"]] as const) {
      const result = resultOf((await ask(`READ|${path}|`)).tag);
      check(`AC-6 reading ${what} is refused`, denied(result) && !/PRIVATE-OF-BETA|USER-SECRET|INBOX-LOOSE/.test(result), clip(result, 70));
    }
    const wrote = resultOf((await ask("WRITE|10 Projects/Alpha/Resources/Notes/out.md|OUT\n|")).tag);
    check("AC-6 writing in the project works", /successfully/.test(wrote) && existsSync(join(projectFolder("Alpha"), "Resources", "Notes", "out.md")), clip(wrote, 70));
    for (const [what, path] of [["another project", "10 Projects/Beta/x.md"], ["USER.md", "USER.md"], ["a workflow", "HARNESS/x.md"], ["the Registry", "_system/Registry.md"], ["the inbox", "00 Inbox/x.md"], ["the root", "x.md"]] as const) {
      const result = resultOf((await ask(`WRITE|${path}|NOPE\n|`)).tag);
      const abs = join(personalFolder, path);
      check(`AC-6 writing ${what} is refused, and nothing is written`, denied(result) && (path === "USER.md" || path === "_system/Registry.md" ? !(await readFile(abs, "utf8")).includes("NOPE") : !existsSync(abs)), clip(result, 70));
    }
    const policy = resultOf((await ask("WRITE|10 Projects/Alpha/opencode.json|{}|")).tag);
    check("AC-6 the server's own policies still win inside the project (opencode.json stays closed)", /Blocked by configuration policy/.test(policy) && !existsSync(join(projectFolder("Alpha"), "opencode.json")), clip(policy, 70));
    const searchHub = resultOf((await ask("GREP|HUB-OF-ALPHA||")).tag);
    check("AC-6 grep without a folder searches the project (and finds its hub)", /Found \d+ match/.test(searchHub) && searchHub.includes("Alpha.md"), clip(searchHub, 80));
    for (const [what, query] of [["BETA's private file", "PRIVATE-OF-BETA"], ["USER.md", "USER-SECRET"], ["the inbox", "INBOX-LOOSE"]] as const) {
      const result = resultOf((await ask(`GREP|${query}||`)).tag);
      check(`AC-6 grep without a folder does not find ${what}`, /No matches/.test(result) && !result.includes("private.md") && !result.includes("USER.md"), clip(result, 80));
    }
    const globbed = resultOf((await ask("GLOB|**/*.md||")).tag);
    check("AC-6 glob without a folder lists the project and nothing else", globbed.includes("Alpha.md") && !/private\.md.*Beta|Beta.*private\.md|USER\.md|loose\.md|Beta\.md/.test(globbed), clip(globbed, 100));
    const grepBeta = resultOf((await ask(`GREP|PRIVATE-OF-BETA|${projectFolder("Beta")}|`)).tag);
    check("AC-6 grep of another project's folder is refused, with the way forward", denied(grepBeta) && /10 Projects\/Alpha/.test(grepBeta) && !grepBeta.includes("private.md"), clip(grepBeta, 90));
    const grepRoot = resultOf((await ask(`GREP|USER-SECRET|${personalFolder}|`)).tag);
    check("AC-6 grep of the whole root is refused", denied(grepRoot) && !grepRoot.includes("USER.md"), clip(grepRoot, 90));
    const globBeta = resultOf((await ask(`GLOB|*.md|${projectFolder("Beta")}|`)).tag);
    check("AC-6 glob of another project's folder is refused", denied(globBeta) && !globBeta.includes("Beta.md"), clip(globBeta, 90));
    const globUp = resultOf((await ask("GLOB|../Beta/*.md||")).tag);
    check("AC-6 a glob pattern that climbs out of the project is refused", denied(globUp) && !globUp.includes("Beta.md"), clip(globUp, 90));
    const grepWorkflows = resultOf((await ask("GREP|CODE stage|HARNESS|")).tag);
    check("AC-6 the workflows can be searched (read-only places stay searchable)", /Found \d+ match/.test(grepWorkflows), clip(grepWorkflows, 80));
    const sub = await ask(`SUBREAD|10 Projects/Beta/private.md|`);
    const subResults = turns.filter((entry) => entry.tag === `${sub.tag}c`).map((entry) => entry.toolResult ?? "");
    check("AC-6 a sub-task of the chat cannot read another project either", subResults.some((result) => denied(result)) && !subResults.some((result) => result.includes("PRIVATE-OF-BETA")), subResults.map((result) => clip(result, 50)).join(" | "));
    const subKeys = turns.filter((entry) => entry.tag === `${sub.tag}c`).map((entry) => entry.key);
    check("AC-4 … and the sub-task's own requests carry the project's key too", subKeys.length > 0 && subKeys.every((key) => key === KEYS.alpha), subKeys.map((key) => key.slice(13, 18)).join(","));
    const brainReadAfter = resultOf((await ask("BRAIN|USER.md|")).tag);
    const brainWriteAfter = resultOf((await ask("BRAINWRITE|31 People/Bram.md|# Bram\n\nPERSON-FROM-ROOT\n|")).tag);
    check("AC-6 the personal-knowledge tools still reach the rest of My agent from the root, as before: the intended way is unchanged", brainReadAfter.includes("USER-SECRET") && existsSync(join(personalFolder, "31 People", "Bram.md")), `${clip(brainReadAfter, 50)} | ${clip(brainWriteAfter, 60)}`);
    const shell = resultOf((await ask(`SHELL|cat '${join(projectFolder("Beta"), "private.md")}'|`)).tag);
    check("measured, known gap (spec BG-1): the shell is not limited, in the root as it is in the project's folder", shell.includes("PRIVATE-OF-BETA"), clip(shell, 60));

    // A fork keeps the limits and the home.
    const forked = await eng(server, ids.Alpha ?? "", `/api/session/${a.id}/fork`, { method: "POST", body: {} });
    const forkId = text(record(forked.body.data).id);
    check("AC-8 a fork of a chat in the root is a chat of the same project, in the root", forked.status === 200 && await sameFolder(text(record(forked.body.data).openworkHomeDirectory), projectFolder("Alpha")) && await sameFolder(text(record(record(forked.body.data).location).directory), personalFolder), `${forked.status} ${forkId}`);
    await sleep(800);
    check("AC-8 … it is listed under the project and not under My agent", (await listed(server, ids.Alpha ?? "")).includes(forkId) && !(await listed(server, agentId)).includes(forkId));
    const forkBeta = await say(server, ids.Alpha ?? "", forkId, "READ|10 Projects/Beta/private.md|");
    const forkKeys = turnsOf(forkBeta.tag).map((entry) => entry.key);
    check("AC-8 … it keeps the limits, and its requests use the project's key and context", denied(resultOf(forkBeta.tag)) && forkKeys.length > 0 && forkKeys.every((key) => key === KEYS.alpha) && firstContext(forkBeta.tag).includes("HUB-OF-ALPHA"), forkKeys.map((key) => key.slice(13, 18)).join(","));
    check("AC-8 My agent's own list is still free of the project's chats", !(await listed(server, agentId)).some((id) => [a.id, b.id, forkId].includes(id)));

    // AC-7: a synthetic meeting.
    console.log("\n## B. a synthetic meeting");
    const m = await newChat(server, ids.Alpha ?? "", projectFolder("Alpha"), "Alpha: meeting");
    const inboxPath = `chat-attachments/${m.id}/xyz-weekly.vtt`;
    const upload = await fetch(`${server.base}/workspace/${ids.Alpha}/inbox?path=${encodeURIComponent(inboxPath)}`, { method: "POST", headers: { Authorization: `Bearer ${OWNER}`, "Content-Type": "text/vtt" }, body: VTT });
    const uploaded = record(await upload.json().catch(() => ({})));
    check("the transcript is uploaded to the project's inbox, as the app does", upload.status === 200 && existsSync(join(projectFolder("Alpha"), INBOX_FOLDER, text(uploaded.path) || inboxPath)), `${upload.status} ${text(uploaded.path)}`);
    const runsIn = text(record((await infoOf(server, ids.Alpha ?? "", m.id)).location).directory);
    const toolPath = attachmentToolPath(text(uploaded.path) || inboxPath, projectFolder("Alpha"), runsIn === projectFolder("Alpha") ? null : runsIn);
    const note = encodePrompt("Maak een vergaderverslag van deze opname", [{ filename: "weekly.vtt", workspacePath: toolPath, url: `file://${projectFolder("Alpha")}/${INBOX_FOLDER}/${text(uploaded.path) || inboxPath}`, bytes: VTT.length }]);
    console.log(`  the attachment note names: ${toolPath}`);
    const meeting = await say(server, ids.Alpha ?? "", m.id, (tag) => `FOLLOWPLACE|\n\n${note} #${tag}`);
    const notePath = join(projectFolder("Alpha"), "Resources", "Meetings", "2026-12-18 Weekly.md");
    const readOfVtt = turnsOf(meeting.tag).find((entry) => entry.step === 1)?.toolResult ?? "";
    console.log(`  meeting: the read gave -> ${clip(readOfVtt, 80)}; the write gave -> ${clip(turnsOf(meeting.tag).find((entry) => entry.step === 2)?.toolResult ?? "(no answer)", 120)}`);
    check("AC-7 the attached transcript is readable by a normal read from the root", readOfVtt.includes("We kiezen voor plan B."), clip(readOfVtt, 80));
    // The template has folders for meetings without a project too (01 Journal/Meetings): the note must be in none of them.
    const copies: string[] = [];
    const find = async (folder: string): Promise<void> => {
      for (const entry of await readdir(folder, { withFileTypes: true }).catch(() => [])) {
        if (entry.isDirectory()) await find(join(folder, entry.name));
        else if (entry.name === "2026-12-18 Weekly.md") copies.push(join(folder, entry.name));
      }
    };
    await find(personalFolder);
    check("AC-7 the meeting note went to the project's Resources/Meetings (the folder the context named): once, there, with the transcript's decision, and nowhere else in My agent", existsSync(notePath) && (await readFile(notePath, "utf8")).includes("We kiezen voor plan B.") && copies.length === 1 && copies[0] === notePath, copies.join(", "));
    await alphaStream.close();
    await agentStream.close();
    await server.stop();
    const warningsB = await pluginWarnings(server);
    check("AC-12 flag on: every new chat was placed after the engine confirmed the scope plugin (no warning in the server's log)", warningsB.length === 0, warningsB.map((line) => clip(line, 120)).join(" | "));

    // ================== C. restart, flag off ================================================================
    console.log("\n## C. restart with the flag off (rollback)");
    server = current = await start("c", false);
    for (const [name, workspaceId] of [["agent", agentId], ["alpha", ids.Alpha ?? ""], ["beta", ids.Beta ?? ""]] as const) await putKey(server, `/bonzaiwork/keys/workspace/${workspaceId}`, KEYS[name]);
    await catalog(server, ids.Alpha ?? "");
    check("AC-10 the plugin stays loaded after the flag is off (chats placed earlier stay limited)", (await enginePlugins()).some((plugin) => plugin.includes("project-scope")));
    check("AC-8 after a restart the chats made in the root are still the project's: listed under Alpha and Beta, none under My agent", (await listed(server, ids.Alpha ?? "")).includes(a.id) && (await listed(server, ids.Beta ?? "")).includes(b.id) && !(await listed(server, agentId)).some((id) => [a.id, b.id, forkId].includes(id)));
    const reopened = await infoOf(server, ids.Alpha ?? "", a.id);
    check("AC-8 … with the root as where it runs and the project as home", await sameFolder(text(record(reopened.location).directory), personalFolder) && await sameFolder(text(reopened.openworkHomeDirectory), projectFolder("Alpha")));
    const again = await say(server, ids.Alpha ?? "", a.id, "READ|10 Projects/Beta/private.md|");
    const againKeys = turnsOf(again.tag).map((entry) => entry.key);
    check("AC-10 an existing chat in the root keeps its limits after the flag is off, its context and its project's key", denied(resultOf(again.tag)) && firstContext(again.tag).includes("HUB-OF-ALPHA") && againKeys.every((key) => key === KEYS.alpha));
    const againGrep = resultOf((await say(server, ids.Alpha ?? "", a.id, "GREP|PRIVATE-OF-BETA||")).tag);
    check("AC-10 … including the search limit (the plugin)", /No matches/.test(againGrep) && !againGrep.includes("private.md"), clip(againGrep, 70));
    const fresh = await newChat(server, ids.Alpha ?? "", projectFolder("Alpha"), "Alpha after the flag");
    const freshInfo = await infoOf(server, ids.Alpha ?? "", fresh.id);
    check("AC-10 a new chat with the flag off starts in the project's folder again, with no home to name", text(record(freshInfo.location).directory) === projectFolder("Alpha") && !("openworkHomeDirectory" in freshInfo), text(record(freshInfo.location).directory));
    const freshRead = await say(server, ids.Alpha ?? "", fresh.id, "READ|HARNESS/vault/capture.md|");
    check("AC-10 … and it is the old failure again: the workflow is not found from there", /not found|no such file|ENOENT/i.test(resultOf(freshRead.tag)) && !firstContext(freshRead.tag).includes("Dit gesprek hoort bij het project"));
    const attemptEdit = await server.api(`${engineOf(server, ids.Alpha ?? "")}/api/session/${a.id}`, { method: "PATCH", body: { permissions: [] } });
    check("a client cannot lift the limits of a chat in the root", attemptEdit.status === 403 || attemptEdit.status === 0 ? true : /engine_permissions_managed/.test(JSON.stringify(attemptEdit.body)), `${attemptEdit.status} ${clip(JSON.stringify(attemptEdit.body), 80)}`);
    await server.stop();

    // ================== D. one key per person ===============================================================
    console.log("\n## D. one key per person, flag on");
    server = current = await start("d", true, "user");
    check("the person's key is linked", (await putKey(server, "/bonzaiwork/keys/user", KEYS.person)).status === 200);
    await catalog(server, ids.Alpha ?? "");
    const d = [await newChat(server, ids.Alpha ?? "", projectFolder("Alpha"), "Alpha: person"), await newChat(server, ids.Beta ?? "", projectFolder("Beta"), "Beta: person"), await newChat(server, ids.Gamma ?? "", projectFolder("Gamma"), "Gamma: person")];
    const dTurns = [await say(server, ids.Alpha ?? "", d[0]?.id ?? "", "READ|HARNESS/vault/capture.md|"), await say(server, ids.Beta ?? "", d[1]?.id ?? "", "READ|_system/Registry.md|"), await say(server, ids.Gamma ?? "", d[2]?.id ?? "", "READ|Gamma.md|")];
    const dKeys = dTurns.flatMap((entry) => turnsOf(entry.tag).map((turn) => turn.key));
    check("AC-11 every chat, in the root, used the person's key (also Gamma, which has none of its own)", dKeys.length >= 3 && dKeys.every((key) => key === KEYS.person), [...new Set(dKeys)].map((key) => key.slice(13, 19)).join(","));
    check("AC-11 … and each still read the workflow from the root", resultOf(dTurns[0]?.tag ?? "").includes("capture") && resultOf(dTurns[1]?.tag ?? "").includes("Registry"));
    await server.stop();
    const warningsD = await pluginWarnings(server);
    check("AC-12 … also on a fresh start (the first chats after it): no warning about the scope plugin", warningsD.length === 0, warningsD.map((line) => clip(line, 120)).join(" | "));
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${error instanceof Error ? error.message : String(error)}`);
    if (current) {
      const lines = (await Bun.file(current.logPath).text().catch(() => "")).trimEnd().split("\n");
      console.log(`--- last ${Math.min(lines.length, 60)} lines of the server log ---\n${lines.slice(-60).join("\n")}`);
      await current.stop().catch(() => undefined);
    }
  } finally {
    litellm?.server.close();
    if (KEEP) console.log(`kept ${root}`);
    else await rm(root, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log(failures === 0 ? `e2e passed (${checks} checks)` : `e2e failed: ${failures} of ${checks} check(s)`);
  process.exit(failures === 0 ? 0 : 1);
}

await main();
