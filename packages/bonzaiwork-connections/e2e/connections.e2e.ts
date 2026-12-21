/**
 * End-to-end check of personal connections against the real openwork-server and the OpenCode v2 engine (downloaded
 * on first run; OPENWORK_OPENCODE2_BIN names a copy), with a stand-in LiteLLM that calls the tool a prompt names,
 * and synthetic MCP services (one with a sign-in). Nothing real is contacted and no profile or installed app is
 * used. Run: `pnpm --filter @bonzaiwork/connections e2e` (needs bun; network only for the first engine download).
 *
 * Every chat goes through the server's own engine proxy for its project, as the app's chats do, so the project that
 * owns a conversation is the one the server knows, not a name in the prompt or the folder it runs in. A connection is
 * registered the way the server registers every connection (Code Mode on), so the stand-in model reaches it as the
 * engine's real models do: a script in the `execute` tool that calls `tools.<name>.<tool>()`.
 *
 * Proves (spec acceptance cases in docs/bonzaiwork/specs/personal-connections/spec.md):
 *  AC-1  one connection, one sign-in: connected in two projects, and in a project made afterwards, and chats call it
 *  AC-3  off in one project: its open chat is not offered the tool, the engine refuses the call, the service sees
 *        none; the other project still calls it
 *  AC-4  off signs nobody out and removes nothing   AC-5  on again: calls again, no second authorization
 *  AC-6  a tool that asks first still asks          AC-7  nothing of a project's own is listed, changed or copied
 *  AC-8  a project's own connection of the same name stays in its project, with its own engine name
 *  AC-10 removed centrally: gone from every project, and no project's configuration ever held a copy
 *  AC-13 flag off: nothing registered anywhere, routes say so, project connections work as before
 *  AC-14 flag on again: the connections return with each project's choice, without signing in
 *  AC-18 no sign-in credential in the store, the log or any project folder
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { SERVER_ENVIRONMENT_DEFAULTS } from "@bonzaiwork/policy";

import { startService } from "../../../scripts/bonzaiwork/spikes/connections/synthetic-service.mjs";

const repoRoot = resolve(import.meta.dir, "../../..");
const KEY_A = "sk-e2e-connections-a-11111111";
const KEY_B = "sk-e2e-connections-b-22222222";
const KEY_C = "sk-e2e-connections-c-33333333";
const OWNER = "e2e-owner-token";
const HOST = "e2e-host-token";
const QUERY_SECRET = "synthetic-query-secret";
/** In an entry of the build's suggestions that is not usable: it must be dropped without a trace in the log. */
const SUGGESTION_SECRET = "synthetic-suggestion-secret";

// JSON readers without casts (AGENTS.md: no `as`).
const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures += 1;
}

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function waitFor<T>(label: string, attempt: () => Promise<T | null>, timeoutMs: number): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await attempt().catch(() => null);
    if (value !== null) return value;
    await sleep(400);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

/** What the stand-in model was asked, request by request: the instructions it was given, and the last tool result. */
type Asked = { instructions: string; lastRole: string; toolResult: string };
const asked: Asked[] = [];

/**
 * A LiteLLM that answers `CALL <name>.<tool>` in the last user message with a script that calls that tool, whether
 * or not the engine told the chat about it (a model that insists on a service it was not given), and anything else,
 * or a tool's result, with "Klaar.".
 */
async function startLiteLLM(): Promise<{ server: Server; url: string }> {
  let calls = 0;
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    if (!(request.headers.authorization ?? "").startsWith("Bearer sk-")) {
      response.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: { message: "invalid key" } }));
      return;
    }
    if (request.url === "/v1/models") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [{ id: "e2e-model" }] }));
      return;
    }
    if (request.url === "/model_group/info") {
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [{ model_group: "e2e-model", supported_reasoning_efforts: [] }] }));
      return;
    }
    if (request.url !== "/v1/chat/completions") {
      response.writeHead(404).end();
      return;
    }
    const parsed = record(JSON.parse(body || "{}"));
    const messages = list(parsed.messages).map(record);
    const last = messages.at(-1) ?? {};
    const lastText = typeof last.content === "string" ? last.content : JSON.stringify(last.content ?? "");
    const instructions = messages.filter((message) => message.role === "system").map((message) => (typeof message.content === "string" ? message.content : JSON.stringify(message.content ?? ""))).join("\n");
    asked.push({ instructions, lastRole: text(last.role), toolResult: last.role === "tool" ? lastText : "" });
    const wanted = last.role === "user" ? /CALL (\S+)/.exec(lastText)?.[1] : undefined;
    response.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta: Record<string, unknown>, finish: string | null = null) =>
      response.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", model: "e2e-model", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    if (wanted) {
      calls += 1;
      chunk({ tool_calls: [{ index: 0, id: `call_${calls}`, type: "function", function: { name: "execute", arguments: JSON.stringify({ code: `return await tools.${wanted}({});` }) } }] });
      chunk({}, "tool_calls");
    } else {
      chunk({ content: "Klaar." });
      chunk({}, "stop");
    }
    response.end("data: [DONE]\n\n");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address: AddressInfo | string | null = server.address();
  if (!address || typeof address === "string") throw new Error("LiteLLM stand-in has no port");
  return { server, url: `http://127.0.0.1:${address.port}` };
}

async function main() {
  const root = await mkdtemp(join(tmpdir(), "bonzaiwork-connections-e2e-"));
  const home = join(root, "home");
  const stateDirectory = join(root, "state");
  const storePath = join(stateDirectory, "personal-connections.json");
  const wsA = join(root, "ws-a");
  const wsB = join(root, "ws-b");
  const wsC = join(root, "ws-c");
  for (const folder of [join(home, ".local/share/opencode"), wsA, wsB]) await mkdir(folder, { recursive: true });

  const litellm = await startLiteLLM();
  const signedIn = await startService("signed-in", { oauth: true });
  const open = await startService("open");
  const own = await startService("own");
  const moved = await startService("moved");

  const hooks = join(root, "hooks.js");
  const build = Bun.spawnSync(["bun", "build", join(import.meta.dir, "hooks-entry.ts"), "--outfile", hooks, "--target", "node", "--format", "esm"]);
  if (build.exitCode !== 0) throw new Error(build.stderr.toString());

  const logPath = join(root, "server.log");
  const log = Bun.file(logPath).writer();
  const auth = { Authorization: `Bearer ${OWNER}` };
  const hostAuth = { ...auth, "X-OpenWork-Host-Token": HOST };
  let server: ChildProcess | undefined;

  async function startServer(workspacePaths: string[], flag: "true" | "false") {
    const port = 19000 + Math.floor(Math.random() * 1000);
    server = spawn("bun", ["--conditions=development", "src/cli.ts", ...workspacePaths.flatMap((path) => ["--workspace", path]), "--port", String(port)], {
      cwd: join(repoRoot, "apps/server"),
      env: {
        ...process.env,
        HOME: home,
        XDG_CONFIG_HOME: join(home, ".config"),
        XDG_DATA_HOME: join(home, ".local/share"),
        OPENWORK_TOKEN: OWNER,
        OPENWORK_HOST_TOKEN: HOST,
        OPENWORK_DEV_MODE: "1",
        OPENWORK_APPROVAL_MODE: "auto",
        ...SERVER_ENVIRONMENT_DEFAULTS,
        OPENWORK_SERVER_HOOKS: hooks,
        BONZAIWORK_LITELLM_BASE_URL: litellm.url,
        BONZAIWORK_KEY_MODE: "workspace",
        BONZAIWORK_STATE_DIR: stateDirectory,
        DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS: flag,
        // What a build bakes in: one usable suggestion, and one that is not (a name the app would refuse).
        BONZAIWORK_SUGGESTED_CONNECTIONS: JSON.stringify([
          { name: "suggested", label: "Suggested", url: signedIn.url },
          { name: "Bad Name", label: "Bad", url: `https://private.example.test/${SUGGESTION_SECRET}` },
        ]),
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    server.stdout?.on("data", (chunk: Buffer) => log.write(chunk));
    server.stderr?.on("data", (chunk: Buffer) => log.write(chunk));
    const base = `http://127.0.0.1:${port}`;
    const workspaces = await waitFor("server", async () => {
      const response = await fetch(`${base}/workspaces`, { headers: auth });
      if (!response.ok) return null;
      const items = list(record(await response.json()).items).map((item) => ({ id: text(record(item).id), path: text(record(item).path) }));
      return workspacePaths.every((path) => items.some((item) => item.path === path)) ? items : null;
    }, 120_000);
    const idFor = (path: string) => workspaces.find((item) => item.path === path)?.id ?? "";
    return { base, idFor };
  }

  type Running = Awaited<ReturnType<typeof startServer>>;
  const engineOf = (run: Running, id: string) => `${run.base}/workspace/${id}/opencode2/api`;

  const linkKey = async (run: Running, id: string, key: string) => {
    const response = await fetch(`${run.base}/bonzaiwork/keys/workspace/${id}`, { method: "PUT", headers: { ...hostAuth, "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
    check(`link a key to ${id}`, response.ok, String(response.status));
  };

  /** The statuses of the connections the engine has in a project's folder, by engine name. */
  const statuses = async (run: Running, id: string): Promise<Record<string, string>> => {
    const response = await fetch(`${engineOf(run, id)}/mcp`, { headers: auth });
    if (!response.ok) return {};
    return Object.fromEntries(list(record(await response.json()).data).map(record).map((entry) => [text(entry.name), text(record(entry.status).status)]));
  };
  const waitStatus = (run: Running, id: string, name: string, wanted: string) =>
    waitFor(`${name} ${wanted} in ${id}`, async () => ((await statuses(run, id))[name] === wanted ? true : null), 60_000).then(() => true, () => false);
  const waitAbsent = (run: Running, id: string, name: string) =>
    waitFor(`${name} gone from ${id}`, async () => (name in (await statuses(run, id)) ? null : true), 30_000).then(() => true, () => false);

  const session = async (run: Running, id: string, directory: string): Promise<string> => {
    const created = await fetch(`${engineOf(run, id)}/session`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ model: { providerID: "litellm", id: "e2e-model" }, location: { directory } }) });
    const body = record(await created.json());
    return text(body.id) || text(record(body.data).id);
  };
  const idles = async (run: Running, id: string, sessionId: string): Promise<number> => {
    const response = await fetch(`${engineOf(run, id)}/session/${sessionId}/message`, { headers: auth });
    return list(record(await response.json()).data).map(record).filter((entry) => entry.type === "idle").length;
  };
  const calls = (service: Awaited<ReturnType<typeof startService>>, tool: string, session?: string) =>
    service.state.calls.filter((call) => call.tool === tool && (session === undefined || call.session === session)).length;

  /** One turn in an open chat. Returns what the model was offered and what came back from the tool. */
  const say = async (run: Running, id: string, sessionId: string, prompt: string) => {
    const before = await idles(run, id, sessionId);
    const from = asked.length;
    await fetch(`${engineOf(run, id)}/session/${sessionId}/prompt`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ text: prompt }) });
    await waitFor("the turn to end", async () => ((await idles(run, id, sessionId)) > before ? true : null), 60_000);
    const turn = asked.slice(from);
    const toolResult = turn.map((entry) => entry.toolResult).join(" ");
    return {
      /** The chat's instructions name the service (`tools.<name>.`). */
      told: (server: string) => turn.some((entry) => entry.instructions.includes(`tools.${server}.`)),
      /** The engine refused the script's call: "Unknown tool '<name>.<tool>'". */
      refused: (call: string) => toolResult.includes(`Unknown tool '${call}'`),
      toolResult,
    };
  };
  /**
   * A service's tools are ready a moment after its connection says "connected": the engine lists them after it
   * connects, and a turn uses what is ready (the same for a project's own connection). So a turn that expects the
   * service to be called is asked again until it is; one that must not be called is never repeated.
   */
  const sayUntilCalled = async (run: Running, id: string, sessionId: string, prompt: string, service: Awaited<ReturnType<typeof startService>>, tool: string) => {
    const before = calls(service, tool, sessionId);
    let turn = await say(run, id, sessionId, prompt);
    for (let attempt = 0; attempt < 15 && calls(service, tool, sessionId) === before; attempt += 1) {
      await sleep(1500);
      turn = await say(run, id, sessionId, prompt);
    }
    return turn;
  };
  const pending = async (run: Running, id: string, sessionId: string): Promise<string[]> => {
    const response = await fetch(`${engineOf(run, id)}/session/${sessionId}/permission`, { headers: auth });
    return list(record(await response.json()).data).map((entry) => text(record(entry).id));
  };

  const central = async (run: Running, method: string, path: string, body?: unknown, host = true) => {
    const response = await fetch(`${run.base}/bonzaiwork/connections${path}`, { method, headers: { ...(host ? hostAuth : auth), "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: record(await response.json().catch(() => ({}))) };
  };
  const names = (body: Record<string, unknown>) => list(body.items).map((item) => text(record(item).name)).sort();

  /** The one sign-in, as the app does it: the engine's integration for the connection, through the project's proxy. */
  const signIn = async (run: Running, id: string, engineName: string): Promise<boolean> => {
    const integrations = list(record(await (await fetch(`${engineOf(run, id)}/integration`, { headers: auth })).json()).data).map(record);
    const integration = integrations.find((entry) => entry.name === engineName && record(entry.metadata).source === "mcp");
    const method = list(integration?.methods).map(record).find((entry) => entry.type === "oauth");
    if (!integration || !method) return false;
    const path = `${engineOf(run, id)}/integration/${text(integration.id)}/connect/oauth`;
    const attempt = record(record(await (await fetch(path, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ methodID: text(method.id) }) })).json()).data);
    await fetch(text(attempt.url), { redirect: "follow" }).then((response) => response.body?.cancel());
    return waitFor("the sign-in to finish", async () => {
      const status = text(record(record(await (await fetch(`${path}/${text(attempt.attemptID)}`, { headers: auth })).json()).data).status);
      return status === "pending" ? null : status;
    }, 30_000).then((status) => status === "complete", () => false);
  };

  /** A project's own configuration: what `GET /workspace/:id/mcp` lists. */
  const projectConfig = async (run: Running, id: string): Promise<string[]> =>
    list(record(await (await fetch(`${run.base}/workspace/${id}/mcp`, { headers: auth })).json()).items).map((item) => text(record(item).name)).sort();


  try {
    // -- Run 1: the switch on --------------------------------------------------------------------------------------
    let run = await startServer([wsA, wsB], "true");
    const A = run.idFor(wsA);
    const B = run.idFor(wsB);
    await linkKey(run, A, KEY_A);
    await linkKey(run, B, KEY_B);
    await waitFor("the model", async () => {
      const response = await fetch(`${engineOf(run, A)}/provider`, { headers: auth });
      return response.ok && list(record(await response.json()).data).some((item) => text(record(item).id) === "litellm") ? true : null;
    }, 180_000);

    check("capabilities say personal connections are on", (await central(run, "GET", "/capabilities", undefined, false)).body.personalConnections === true);
    const suggestions = (await central(run, "GET", "/capabilities", undefined, false)).body.suggestions;
    check("and carry the build's usable suggestion, not the unusable one", JSON.stringify(suggestions) === JSON.stringify([{ name: "suggested", label: "Suggested", url: signedIn.url }]));
    check("a change needs the host token", (await central(run, "POST", "", { name: "svc", kind: "remote", url: signedIn.url }, false)).status === 401);

    // AC-1: add once, sign in once.
    await statuses(run, A);
    await statuses(run, B);
    const added = await central(run, "POST", "", { name: "svc", kind: "remote", url: signedIn.url });
    check("a connection is added once", added.status === 200 && names(added.body).join() === "svc", JSON.stringify(added.body));
    const plain = await central(run, "POST", "", { name: "plain", kind: "remote", url: `${open.url}?key=${QUERY_SECRET}` });
    check("a second personal connection is added", plain.status === 200 && names(plain.body).join() === "plain,svc");
    check("both projects are told it needs a sign-in", await waitStatus(run, A, "my_svc", "needs_auth") && await waitStatus(run, B, "my_svc", "needs_auth"), JSON.stringify(await statuses(run, B)));
    check("the one sign-in finishes", await signIn(run, A, "my_svc"));
    check("then it is connected in the project that signed in", await waitStatus(run, A, "my_svc", "connected"));
    check("and in the other project, without signing in there", await waitStatus(run, B, "my_svc", "connected") && signedIn.state.authorizations === 1, `authorizations ${signedIn.state.authorizations}`);
    check("the other personal connection is connected in both", await waitStatus(run, A, "my_plain", "connected") && await waitStatus(run, B, "my_plain", "connected"));

    const chatA = await session(run, A, wsA);
    const chatB = await session(run, B, wsB);
    await sayUntilCalled(run, A, chatA, "CALL my_svc.ping", signedIn, "ping");
    await sayUntilCalled(run, B, chatB, "CALL my_svc.ping", signedIn, "ping");
    check("a chat in each project uses it", calls(signedIn, "ping", chatA) === 1 && calls(signedIn, "ping", chatB) === 1, `${calls(signedIn, "ping", chatA)}/${calls(signedIn, "ping", chatB)}`);

    // A project made afterwards has it on, connected, without signing in.
    const made = await fetch(`${run.base}/workspaces/local`, { method: "POST", headers: { ...hostAuth, "Content-Type": "application/json" }, body: JSON.stringify({ folderPath: wsC, name: "Project C", preset: "starter" }) });
    check("a project is made afterwards", made.status === 201, String(made.status));
    const C = run.idFor(wsC) || text(record(list(record(await (await fetch(`${run.base}/workspaces`, { headers: auth })).json()).items).find((item) => text(record(item).path) === wsC)).id);
    await linkKey(run, C, KEY_C);
    check("it has the personal connection on and connected, without signing in", await waitStatus(run, C, "my_svc", "connected") && signedIn.state.authorizations === 1);

    // AC-7, AC-10 (part): a personal connection is nowhere in a project's own configuration.
    check("no project's own configuration lists or holds a personal connection", (await Promise.all([A, B, C].map((id) => projectConfig(run, id)))).every((entries) => entries.every((entry) => !entry.startsWith("my_"))));

    // AC-8: a project's own connection of the same name, with its own address, stays in its project.
    const ownAdd = await fetch(`${run.base}/workspace/${B}/mcp`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ name: "svc", config: { type: "remote", url: own.url, enabled: true } }) });
    const ownAdded = ownAdd.ok || text(record(await ownAdd.json().catch(() => ({}))).code) === "mcp_tools_not_ready";
    check("a project connection of the same name is added in one project", ownAdded, String(ownAdd.status));
    check("it is in that project only, beside the personal one under another name", await waitStatus(run, B, "svc", "connected") && !("svc" in await statuses(run, A)) && "my_svc" in await statuses(run, B));
    await sayUntilCalled(run, B, chatB, "CALL svc.ping", own, "ping");
    check("it works there, and the personal service saw nothing of it", calls(own, "ping", chatB) === 1 && calls(signedIn, "ping", chatB) === 1);

    // AC-6: a tool that asks first still asks, whichever way the connection came.
    const sendChat = await session(run, A, wsA);
    await sayUntilCalled(run, A, sendChat, "CALL my_svc.ping", signedIn, "ping");
    await fetch(`${engineOf(run, A)}/session/${sendChat}/prompt`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ text: "CALL my_svc.send" }) });
    const request = await waitFor("the permission request", async () => (await pending(run, A, sendChat))[0] ?? null, 30_000).catch(() => null);
    check("an action that asks first asks before the service is called", request !== null && calls(signedIn, "send") === 0, `pending ${request}`);
    if (request) {
      await fetch(`${engineOf(run, A)}/session/${sendChat}/permission/${request}/reply`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ decision: "once", reply: "once" }) });
      await waitFor("the call after approval", async () => (calls(signedIn, "send", sendChat) === 1 ? true : null), 30_000).catch(() => null);
    }
    check("and the call happens only after the person approves", calls(signedIn, "send", sendChat) === 1);

    // AC-3, AC-4: off in B only.
    const authorizations = signedIn.state.authorizations;
    const turnedOff = await central(run, "PUT", "/projects/" + B + "/svc", { enabled: false });
    check("off in one project is accepted and remembered", turnedOff.status === 200 && JSON.stringify(turnedOff.body.off) === JSON.stringify({ [B]: ["svc"] }), JSON.stringify(turnedOff.body));
    check("by then the engine has removed it from that project", await waitAbsent(run, B, "my_svc"));
    const callsB = calls(signedIn, "ping", chatB);
    const afterOff = await say(run, B, chatB, "CALL my_svc.ping");
    check("a call the model makes in the chat that was open in that project is refused by the engine", afterOff.refused("my_svc.ping"), afterOff.toolResult.slice(0, 120));
    check("and the service never sees it", calls(signedIn, "ping", chatB) === callsB);
    const freshB = await session(run, B, wsB);
    const freshOff = await say(run, B, freshB, "CALL my_svc.ping");
    check("a chat started there afterwards is not told about the service, and is refused too", !freshOff.told("my_svc") && freshOff.refused("my_svc.ping") && calls(signedIn, "ping", freshB) === 0);
    check("its other connections in that project are unaffected", (await statuses(run, B)).my_plain === "connected" && (await statuses(run, B)).svc === "connected");
    const callsA = calls(signedIn, "ping", chatA);
    await sayUntilCalled(run, A, chatA, "CALL my_svc.ping", signedIn, "ping");
    check("the other project still calls it, and is still signed in", calls(signedIn, "ping", chatA) === callsA + 1 && (await statuses(run, A)).my_svc === "connected", `${calls(signedIn, "ping", chatA)} vs ${callsA + 1}`);
    check("turning it off signed nobody out and removed nothing", names((await central(run, "GET", "", undefined, false)).body).join() === "plain,svc" && signedIn.state.authorizations === authorizations);

    // AC-5: on again.
    const turnedOn = await central(run, "PUT", "/projects/" + B + "/svc", { enabled: true });
    check("on again is accepted", turnedOn.status === 200 && JSON.stringify(turnedOn.body.off) === "{}");
    check("it comes back connected without another sign-in", await waitStatus(run, B, "my_svc", "connected") && signedIn.state.authorizations === authorizations);
    await sayUntilCalled(run, B, chatB, "CALL my_svc.ping", signedIn, "ping");
    check("and the same open chat uses it again", calls(signedIn, "ping", chatB) === callsB + 1, `${calls(signedIn, "ping", chatB)} vs ${callsB + 1}`);

    // AC-11: an edit is made once, in My agent, and every project's next turn uses the new address.
    const edited = await central(run, "PUT", "/plain", { kind: "remote", url: `${moved.url}?key=${QUERY_SECRET}` });
    check("an edit is accepted once, for the one connection", edited.status === 200 && names(edited.body).join() === "plain,svc", JSON.stringify(edited.body).slice(0, 200));
    check("it is connected again in both projects", await waitStatus(run, A, "my_plain", "connected") && await waitStatus(run, B, "my_plain", "connected"));
    await sayUntilCalled(run, A, chatA, "CALL my_plain.ping", moved, "ping");
    await sayUntilCalled(run, B, chatB, "CALL my_plain.ping", moved, "ping");
    check("a chat in each project reaches the new address, and the old one is not called any more", calls(moved, "ping", chatA) === 1 && calls(moved, "ping", chatB) === 1 && calls(open, "ping") === 0, `${calls(moved, "ping")} at the new address, ${calls(open, "ping")} at the old`);

    // Remember a choice across the restarts below: B has the personal "svc" off.
    await central(run, "PUT", "/projects/" + B + "/svc", { enabled: false });
    check("a choice about an unknown project or connection is refused", (await central(run, "PUT", "/projects/ws_nowhere/svc", { enabled: false })).status === 404 && (await central(run, "PUT", "/projects/" + A + "/ghost", { enabled: false })).status === 404);
    await new Promise((done) => setTimeout(done, 500));
    server?.kill("SIGTERM");
    await sleep(1500);

    // -- Run 2: the switch off, same data -------------------------------------------------------------------------
    run = await startServer([wsA, wsB, wsC], "false");
    // The server keeps keys in memory only; a restart needs them again.
    for (const [id, key] of [[A, KEY_A], [B, KEY_B], [C, KEY_C]] as const) await linkKey(run, id, key);
    await waitFor("the model", async () => {
      const response = await fetch(`${engineOf(run, A)}/provider`, { headers: auth });
      return response.ok && list(record(await response.json()).data).some((item) => text(record(item).id) === "litellm") ? true : null;
    }, 180_000);
    const capabilitiesOff = (await central(run, "GET", "/capabilities", undefined, false)).body;
    check("with the switch off the capabilities say so", capabilitiesOff.personalConnections === false);
    check("and still carry the build's suggestion: it is the list of any Add connection", JSON.stringify(capabilitiesOff.suggestions) === JSON.stringify([{ name: "suggested", label: "Suggested", url: signedIn.url }]));
    check("and every other route says the feature is off", (await central(run, "GET", "", undefined, false)).status === 404 && (await central(run, "POST", "", { name: "x", kind: "remote", url: open.url })).status === 404 && (await central(run, "PUT", "/projects/" + A + "/svc", { enabled: true })).status === 404);
    const offStatuses = await Promise.all([A, B, C].map((id) => statuses(run, id)));
    check("no personal connection is registered in any project, though the store still holds them", await waitStatus(run, B, "svc", "connected") && offStatuses.every((entry) => !Object.keys(entry).some((name) => name.startsWith("my_"))) && (await stat(storePath)).isFile());
    const chatOff = await session(run, A, wsA);
    const whileOff = await say(run, A, chatOff, "CALL my_svc.ping");
    check("a chat cannot call one while the switch is off", !whileOff.told("my_svc") && whileOff.refused("my_svc.ping") && calls(signedIn, "ping", chatOff) === 0, whileOff.toolResult.slice(0, 160));
    const ownB = await session(run, B, wsB);
    await sayUntilCalled(run, B, ownB, "CALL svc.ping", own, "ping");
    check("a project's own connection works as before", calls(own, "ping", ownB) === 1);
    server?.kill("SIGTERM");
    await sleep(1500);

    // -- Run 3: the switch on again ---------------------------------------------------------------------------------
    run = await startServer([wsA, wsB, wsC], "true");
    for (const [id, key] of [[A, KEY_A], [B, KEY_B], [C, KEY_C]] as const) await linkKey(run, id, key);
    await waitFor("the model", async () => {
      const response = await fetch(`${engineOf(run, A)}/provider`, { headers: auth });
      return response.ok && list(record(await response.json()).data).some((item) => text(record(item).id) === "litellm") ? true : null;
    }, 180_000);
    check("switched on again, the connections return in the projects that had them, without signing in", await waitStatus(run, A, "my_svc", "connected") && await waitStatus(run, C, "my_svc", "connected") && signedIn.state.authorizations === 1);
    await waitStatus(run, B, "my_plain", "connected");
    const back = await statuses(run, B);
    check("and the project that turned one off still has it off", !("my_svc" in back) && back.my_plain === "connected" && JSON.stringify((await central(run, "GET", "", undefined, false)).body.off) === JSON.stringify({ [B]: ["svc"] }), JSON.stringify(back));

    // AC-10: removed centrally.
    const removed = await central(run, "DELETE", "/svc");
    check("a personal connection is removed", removed.status === 200 && names(removed.body).join() === "plain" && JSON.stringify(removed.body.off) === "{}", JSON.stringify(removed.body));
    check("it is gone from every project", (await Promise.all([A, B, C].map((id) => waitAbsent(run, id, "my_svc")))).every(Boolean));
    const chatGone = await session(run, A, wsA);
    const afterRemoval = await say(run, A, chatGone, "CALL my_svc.ping");
    check("a chat cannot call it any more, and the service never sees it", !afterRemoval.told("my_svc") && afterRemoval.refused("my_svc.ping") && calls(signedIn, "ping", chatGone) === 0, afterRemoval.toolResult.slice(0, 160));
    check("the project's own connection of that name is untouched", (await statuses(run, B)).svc === "connected");
    check("no project's own configuration ever listed a personal connection", (await Promise.all([A, B, C].map((id) => projectConfig(run, id)))).every((entries) => entries.every((entry) => !entry.startsWith("my_"))));
    const stored = JSON.parse(await readFile(storePath, "utf8"));
    check("the store keeps only what is left, with nothing about a signed-in service", JSON.stringify(Object.keys(record(record(stored).connections))) === JSON.stringify(["plain"]) && JSON.stringify(record(record(stored).off)) === "{}");

    // AC-18: no sign-in credential outside the engine's own storage.
    server?.kill("SIGTERM");
    await sleep(1000);
    await log.flush();
    const secrets = ["token-signed-in-", "refresh-signed-in", "code-signed-in"];
    const leaks: string[] = [];
    async function scan(path: string, includeQuery: boolean) {
      const info = await stat(path).catch(() => null);
      if (!info) return;
      if (info.isDirectory()) {
        for (const entry of await readdir(path)) await scan(join(path, entry), includeQuery);
        return;
      }
      if (info.size > 50 * 1024 * 1024) return;
      const content = await readFile(path, "latin1");
      for (const secret of includeQuery ? [...secrets, QUERY_SECRET, SUGGESTION_SECRET] : secrets) if (content.includes(secret)) leaks.push(`${path}: ${secret.slice(0, 14)}…`);
    }
    await scan(logPath, true);
    await scan(storePath, false);
    for (const folder of [wsA, wsB, wsC]) await scan(folder, true);
    check("no sign-in credential in the store, the log or any project folder, and no address secret in the log", leaks.length === 0, leaks.join("; "));
    check("the store is owner-only", ((await stat(storePath)).mode & 0o777) === 0o600);
  } finally {
    server?.kill("SIGTERM");
    for (const service of [signedIn, open, own, moved]) service.close();
    litellm.server.close();
    await sleep(1000);
    if (failures === 0) await rm(root, { recursive: true, force: true });
    else console.log(`kept ${root} for inspection`);
  }
  console.log(failures === 0 ? "e2e passed" : `e2e failed: ${failures} check(s)`);
  process.exit(failures === 0 ? 0 : 1);
}

await main();
