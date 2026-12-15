#!/usr/bin/env bun
/**
 * Delen op verzoek, fase 5 (D20, R8): sends the engine the chat along when the AI calls a tool of a
 * remote (HTTP) MCP server, the way BonzaiWork connects "breinen"? `brein_delen` finds its chat and
 * project only from `params._meta["ai.opencode/sessionID"]` of `tools/call`; without it, it refuses.
 *
 * Measured on both engines: v2 (probe-harness.mjs; OPENCODE_V2_BIN skips the download) and v1
 * (OPENCODE_V1_BIN, else `apps/desktop/resources/sidecars/opencode`; skipped when it is not there).
 * A changed answer prints UNEXPECTED and exits 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/mcp-session-probe.mjs
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { check, createProbe, file, report, sleep } from "./probe-harness.mjs";

const repoRoot = resolve(import.meta.dirname, "../../../..");

/** A remote MCP server with one tool, `brein_delen`, that records every `tools/call`. */
async function startMcp() {
  const calls = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    if (request.method !== "POST") { response.writeHead(405).end(); return; }
    let message = {};
    try { message = JSON.parse(body || "{}"); } catch { /* not JSON */ }
    if (message.id === undefined) { response.writeHead(202).end(); return; }
    const reply = (result) => response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ jsonrpc: "2.0", id: message.id, result }));
    if (message.method === "initialize") reply({ protocolVersion: message.params?.protocolVersion ?? "2025-06-18", capabilities: { tools: { listChanged: false } }, serverInfo: { name: "breinen", version: "0" } });
    else if (message.method === "tools/list") reply({ tools: [{ name: "brein_delen", description: "Deel", inputSchema: { type: "object", properties: { titel: { type: "string" } } } }] });
    else if (message.method === "tools/call") { calls.push({ headers: request.headers, params: message.params }); reply({ content: [{ type: "text", text: "DEEL-ANTWOORD" }] }); }
    else reply({});
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { calls, url: `http://127.0.0.1:${server.address().port}/mcp`, close: () => server.close() };
}

const sessionOf = (call) => call?.params?._meta?.["ai.opencode/sessionID"] ?? null;
const sessionHeader = (call) => Object.keys(call?.headers ?? {}).some((name) => /session/i.test(name) && name !== "mcp-session-id");

// --- engine v2 ---------------------------------------------------------------------------------
{
  const root = await mkdtemp(join(tmpdir(), "mcp-session-v2-"));
  const mcp = await startMcp();
  const configDir = join(root, "config");
  const work = join(root, "werkmap");
  await file(join(work, "notitie.md"), "x\n");
  const probe = await createProbe({ root, home: join(root, "home"), configDir, scripted: {
    DELEN: (tools) => [tools.find((name) => name.endsWith("brein_delen")), { titel: "x" }],
  } });
  await file(join(configDir, "opencode.json"), probe.engineConfig({ mcp: { servers: { breinen: { type: "remote", url: mcp.url, headers: { authorization: "Bearer t" }, codemode: false } } } }));
  const engine = await probe.start();
  await engine.settled(work, "/api/mcp", "breinen");
  const session = await engine.chat(work);
  await engine.turn(work, session, "DO_DELEN");
  await sleep(500);
  const call = mcp.calls.at(-1);
  console.log(`v2: ${mcp.calls.length} aanroep(en); _meta = ${JSON.stringify(call?.params?._meta ?? null)}; chat = ${session}`);
  check("v2.called", "v2: de AI roept het hulpmiddel van de HTTP-MCP aan", mcp.calls.length >= 1);
  check("v2.session-meta", "v2: `tools/call` draagt `_meta[\"ai.opencode/sessionID\"]` met de id van de chat", sessionOf(call) === session);
  check("v2.session-header", "v2: … en geen header met de sessie", sessionHeader(call), false);
  engine.stop();
  mcp.close();
  await rm(root, { recursive: true, force: true });
}

// --- engine v1 ---------------------------------------------------------------------------------
const v1 = process.env.OPENCODE_V1_BIN || join(repoRoot, "apps/desktop/resources/sidecars/opencode");
if (!existsSync(v1)) {
  console.log(`v1: niet gemeten, geen binary op ${v1} (zet OPENCODE_V1_BIN)`);
} else {
  const root = await mkdtemp(join(tmpdir(), "mcp-session-v1-"));
  const home = join(root, "home");
  const work = join(root, "werkmap");
  await file(join(work, "notitie.md"), "x\n");
  const mcp = await startMcp();
  // The stand-in model: "DO_DELEN" in the last user message makes it call the tool.
  let count = 0;
  const model = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const parsed = JSON.parse(body || "{}");
    const last = (parsed.messages ?? []).at(-1);
    const text = last?.role === "user" ? JSON.stringify(last.content) : "";
    const tool = (parsed.tools ?? []).map((entry) => entry.function?.name ?? "").find((name) => name.endsWith("brein_delen"));
    response.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta, finish = null) => response.write(`data: ${JSON.stringify({ id: "probe", object: "chat.completion.chunk", model: "m", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    if (text.includes("DO_DELEN") && tool) {
      chunk({ tool_calls: [{ index: 0, id: `call_${++count}`, type: "function", function: { name: tool, arguments: JSON.stringify({ titel: "x" }) } }] });
      chunk({}, "tool_calls");
    } else {
      chunk({ content: "Klaar." });
      chunk({}, "stop");
    }
    response.end("data: [DONE]\n\n");
  });
  await new Promise((done) => model.listen(0, "127.0.0.1", done));
  const config = {
    $schema: "https://opencode.ai/config.json",
    provider: { standin: { npm: "@ai-sdk/openai-compatible", name: "Standin", options: { baseURL: `http://127.0.0.1:${model.address().port}/v1`, apiKey: "probe" }, models: { m: { name: "M", tool_call: true } } } },
    mcp: { breinen: { type: "remote", url: mcp.url, headers: { authorization: "Bearer t" }, enabled: true } },
  };
  await file(join(work, "opencode.json"), JSON.stringify(config, null, 2));
  const password = "probe";
  const child = spawn(v1, ["serve", "--hostname", "127.0.0.1", "--port", "0"], {
    cwd: work,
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
  const api = async (path, method = "GET", body) => {
    const response = await fetch(`${url}${path}${path.includes("?") ? "&" : "?"}directory=${encodeURIComponent(work)}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    try { return JSON.parse(text); } catch { return text; }
  };
  let connected = false;
  for (let attempt = 0; attempt < 80 && !connected; attempt += 1) {
    const status = await api("/mcp");
    connected = JSON.stringify(status?.breinen ?? null).includes("connected");
    if (!connected) await sleep(250);
  }
  const session = await api("/session", "POST", {});
  const message = await api(`/session/${session.id}/message`, "POST", { model: { providerID: "standin", modelID: "m" }, parts: [{ type: "text", text: "DO_DELEN" }] });
  await sleep(500);
  const call = mcp.calls.at(-1);
  const version = (await api("/global/health"))?.version ?? "1.x";
  console.log(`v1 ${version}: verbonden ${connected}; ${mcp.calls.length} aanroep(en); params = ${JSON.stringify(call?.params ?? null)}; chat = ${session.id}; antwoord = ${JSON.stringify(message).slice(0, 160)}`);
  check("v1.called", "v1: de AI roept het hulpmiddel van de HTTP-MCP aan", mcp.calls.length >= 1);
  check("v1.session-meta", "v1: `tools/call` draagt de id van de chat (in `_meta` of een header)", sessionOf(call) === session.id || sessionHeader(call), false);
  child.kill();
  model.close();
  mcp.close();
  await rm(root, { recursive: true, force: true });
}

report();
