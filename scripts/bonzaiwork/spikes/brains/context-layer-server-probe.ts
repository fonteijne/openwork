#!/usr/bin/env bun
/**
 * Metingen voor docs/bonzaiwork/to-do/delen-op-verzoek.md §3a tegen de echte
 * openwork-server met de BonzaiWork-haken en de v2-engine (context-layer-probe.mjs
 * meet de engine alleen). Bevindingen: docs/bonzaiwork/to-do/delen-op-verzoek-metingen.md.
 *
 *   bun scripts/bonzaiwork/spikes/brains/context-layer-server-probe.ts
 *
 *  M2  een project als workspace ín de map van het persoonlijke brein: aanmaken,
 *      eigen sessielijst, wat er in de context staat, en of wat een chat daar
 *      schrijft in de geschiedenis van het persoonlijke brein komt;
 *  M3  een workspace waarvan de map verhuist: wat de server van de chats laat zien,
 *      en wat er nodig is om ze mee te nemen.
 */
import { Database } from "bun:sqlite";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, realpath, rename, rm } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { SERVER_ENVIRONMENT_DEFAULTS } from "../../../../packages/bonzaiwork-policy/src/index.ts";

const repoRoot = resolve(import.meta.dir, "../../../..");
const OWNER = "probe-owner-token";
const HOST = "probe-host-token";
const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const checks: Array<{ id: string; question: string; actual: boolean; expected: boolean }> = [];
const notes: string[] = [];
const check = (id: string, question: string, actual: boolean, expected = true) => { checks.push({ id, question, actual, expected }); };
const note = (id: string, line: string) => { notes.push(`${id.padEnd(22)} ${line}`); };

const requests: Array<{ context: string; toolResult: string }> = [];

/** Stand-in LiteLLM: "DO_WRITE |pad|", "DO_READ |pad|" and "DO_PWD" make the model call a tool. */
async function startLiteLLM(): Promise<{ server: Server; url: string }> {
  let calls = 0;
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    if (req.url === "/v1/models") {
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [{ id: "probe-model" }] }));
      return;
    }
    if (req.url !== "/v1/chat/completions") { res.writeHead(404).end(); return; }
    const parsed = record(JSON.parse(body || "{}"));
    const messages = list(parsed.messages).map(record);
    const last = messages.at(-1) ?? {};
    const tools = list(parsed.tools).map((tool) => text(record(record(tool).function).name));
    if (tools.length) requests.push({ context: JSON.stringify(messages), toolResult: last.role === "tool" ? JSON.stringify(last.content) : "" });
    res.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta: unknown, finish: string | null = null) => res.write(`data: ${JSON.stringify({ id: "probe", object: "chat.completion.chunk", model: "probe-model", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    const call = (name: string, args: unknown) => {
      chunk({ tool_calls: [{ index: 0, id: `call_${++calls}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
      chunk({}, "tool_calls");
    };
    const userText = last.role === "user" ? JSON.stringify(last.content) : "";
    const path = /\|([^|]+)\|/.exec(userText)?.[1] ?? "";
    if (userText.includes("DO_WRITE") && tools.includes("write")) call("write", { path, content: "GESCHREVEN-IN-DE-WERKMAP\n" });
    else if (userText.includes("DO_READ") && tools.includes("read")) call("read", { path });
    else if (userText.includes("DO_PWD") && tools.includes("shell")) call("shell", { command: "pwd" });
    else { chunk({ content: "Klaar." }); chunk({}, "stop"); }
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address: AddressInfo | string | null = server.address();
  if (!address || typeof address === "string") throw new Error("LiteLLM stand-in has no port");
  return { server, url: `http://127.0.0.1:${address.port}` };
}

async function waitFor<T>(label: string, attempt: () => Promise<T | null>, timeoutMs: number): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await attempt().catch(() => null);
    if (value !== null) return value;
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function find(folder: string, name: string): Promise<string | null> {
  for (const entry of await readdir(folder, { withFileTypes: true }).catch(() => [])) {
    const path = join(folder, entry.name);
    if (entry.isFile() && entry.name === name) return path;
    if (entry.isDirectory()) {
      const found = await find(path, name);
      if (found) return found;
    }
  }
  return null;
}

async function main() {
  const root = await mkdtemp(join(tmpdir(), "contextlaag-server-probe-"));
  const home = join(root, "home");
  const start = join(root, "Start");
  const personal = join(home, "BonzaiWork", "Mijn agent");
  const workFolder = join(personal, "10 Projects", "Alfa");
  const looseFolder = join(home, "BonzaiWork", "Los");
  const movingFrom = join(home, "BonzaiWork", "Verhuis");
  const movingTo = join(personal, "10 Projects", "Verhuisd");
  for (const folder of [start, personal, workFolder, looseFolder, movingFrom]) await mkdir(folder, { recursive: true });

  const litellm = await startLiteLLM();
  const hooks = join(root, "server-hooks.js");
  const build = Bun.spawnSync(["bun", "build", join(repoRoot, "packages/bonzaiwork-server-hooks/src/server-hooks.ts"), "--outfile", hooks, "--target", "node", "--format", "esm"]);
  if (build.exitCode !== 0) throw new Error(build.stderr.toString());

  const port = 19000 + Math.floor(Math.random() * 1000);
  let server: ChildProcess | undefined;
  const log = Bun.file(join(root, "server.log")).writer();
  try {
    server = spawn("bun", ["--conditions=development", "src/cli.ts", "--workspace", start, "--port", String(port)], {
      cwd: join(repoRoot, "apps/server"),
      env: {
        PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_DATA_HOME: join(home, ".local/share"),
        OPENWORK_TOKEN: OWNER, OPENWORK_HOST_TOKEN: HOST, OPENWORK_DEV_MODE: "1",
        ...SERVER_ENVIRONMENT_DEFAULTS,
        OPENWORK_SERVER_HOOKS: hooks,
        BONZAIWORK_LITELLM_BASE_URL: litellm.url,
        BONZAIWORK_KEY_MODE: "user",
        BONZAIWORK_STATE_DIR: join(home, "bonzaiwork"),
        BONZAIWORK_TEST_QUIET_MS: "1000",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    server.stdout?.on("data", (chunk: Buffer) => log.write(chunk));
    server.stderr?.on("data", (chunk: Buffer) => log.write(chunk));
    const base = `http://127.0.0.1:${port}`;
    const owner = { Authorization: `Bearer ${OWNER}`, "Content-Type": "application/json" };
    const host = { "X-OpenWork-Host-Token": HOST, "Content-Type": "application/json" };
    const api = async (path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) => {
      const response = await fetch(`${base}${path}`, { method: init.method ?? "GET", headers: init.headers ?? owner, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
      return { status: response.status, body: record(await response.json().catch(() => ({}))) };
    };
    await waitFor("server", async () => (await api("/bonzaiwork/brains")).status === 200 ? true : null, 120_000);
    await api("/bonzaiwork/keys/user", { method: "PUT", headers: host, body: { key: "sk-probe-user-55555555" } });
    await api("/bonzaiwork/brains/settings", { method: "PUT", headers: host, body: { name: "Anna", email: "anna@example.invalid" } });

    const workspace = async (folderPath: string, name: string) => {
      const created = await api("/workspaces/local", { method: "POST", headers: host, body: { folderPath, name, preset: "starter" } });
      return { status: created.status, id: text(created.body.activeId) };
    };
    const engineOf = (workspaceId: string) => `${base}/workspace/${workspaceId}/opencode2`;
    const ready = (workspaceId: string) => waitFor("engine catalog", async () => {
      const response = await fetch(`${engineOf(workspaceId)}/api/provider`, { headers: owner });
      const ids = list(record(await response.json()).data).map((item) => text(record(item).id));
      return ids.includes("litellm") ? true : null;
    }, 180_000);
    const newChat = async (workspaceId: string, directory: string, title: string) => {
      const session = record(await (await fetch(`${engineOf(workspaceId)}/api/session`, { method: "POST", headers: owner, body: JSON.stringify({ model: { providerID: "litellm", id: "probe-model" }, title, location: { directory } }) })).json());
      return text(session.id) || text(record(session.data).id);
    };
    const sessions = async (workspaceId: string) => {
      const response = await fetch(`${engineOf(workspaceId)}/api/session?limit=100`, { headers: owner });
      return list(record(await response.json().catch(() => ({}))).data).map((item) => text(record(item).id) || text(record(record(item).info).id));
    };
    const turn = async (workspaceId: string, directory: string, sessionId: string, prompt: string) => {
      const before = requests.length;
      await api(`/bonzaiwork/brains/${workspaceId}/pull`, { method: "POST", headers: host, body: { sessionId } });
      const sent = await fetch(`${engineOf(workspaceId)}/api/session/${sessionId}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: prompt, delivery: "steer" }) });
      await sleep(800);
      await waitFor("turn", async () => {
        const response = await fetch(`${engineOf(workspaceId)}/api/session/active?location%5Bdirectory%5D=${encodeURIComponent(directory)}`, { headers: owner });
        const active = record(record(await response.json()).data);
        return Object.keys(active).length === 0 || Object.values(active).every((state) => text(record(state).type) !== "running") ? true : null;
      }, 60_000);
      const own = requests.slice(before);
      return { status: sent.status, context: own[0]?.context ?? "", toolResult: own.at(-1)?.toolResult ?? "" };
    };
    const history = async (workspaceId: string) => list((await api(`/bonzaiwork/brains/${workspaceId}/history`)).body.entries)
      .map((item) => ({ title: text(record(item).title), files: list(record(item).files).map(text) }));

    // --- M2: het persoonlijke brein, en een project als workspace erin --------------
    const own = await workspace(personal, "Mijn agent");
    const registered = await api(`/bonzaiwork/brains/${own.id}`, { method: "PUT", headers: host, body: { kind: "personal", name: "Mijn agent" } });
    check("m2.personal", "Het persoonlijke brein aanmaken (workspace plus `kind: personal`) lukt", own.status === 201 && registered.status === 200);
    check("m2.personal.template", "… met het sjabloon: `10 Projects/` en `SOUL.md` staan er", existsSync(join(personal, "10 Projects")) && existsSync(join(personal, "SOUL.md")));
    const nested = await workspace(workFolder, "Alfa");
    check("m2.nested.create", "Een workspace op `<persoonlijk brein>/10 Projects/Alfa` aanmaken lukt (201)", nested.status === 201 && Boolean(nested.id) && nested.id !== own.id);
    await ready(nested.id);
    const brains = list((await api("/bonzaiwork/brains")).body.brains).map((item) => text(record(item).id) || text(record(item).workspaceId));
    check("m2.nested.not-a-brain", "… en die workspace is zelf geen brein (alleen het persoonlijke brein staat in de lijst)", !brains.includes(nested.id));

    const workChat = await newChat(nested.id, workFolder, "Notulen Alfa");
    const first = await turn(nested.id, workFolder, workChat, "DO_WRITE |Resources/Meetings/2026-12-11 Meeting - Kickoff.md|");
    const written = join(workFolder, "Resources/Meetings/2026-12-11 Meeting - Kickoff.md");
    check("m2.nested.write", "Een chat in die workspace schrijft met de gewone schrijf-tool in zijn eigen map (het persoonlijke brein is dicht op het absolute pad)", existsSync(written));
    check("m2.nested.rules", "De app-regels staan in de context", first.context.includes("Werken in BonzaiWork"));
    // Komt wat de chat in de werkmap schreef in de geschiedenis van het persoonlijke brein? De eerste
    // beurt telt niet: bij het opstarten kan iets anders het persoonlijke brein al als gewijzigd
    // hebben gemerkt, en dan gaat alles in één keer mee. De tweede beurt laat de regel zien.
    const inHistory = (entries: Array<{ title: string; files: string[] }>) => entries.find((entry) => entry.files.some((path) => path.includes("Vervolg")));
    await sleep(5000);
    note("m2.history.first", `geschiedenis na de eerste beurt: ${JSON.stringify((await history(own.id)).map((item) => item.title))}`);
    await turn(nested.id, workFolder, workChat, "DO_WRITE |Resources/Meetings/2026-12-12 Meeting - Vervolg.md|");
    await sleep(5000);
    const recorded = inHistory(await history(own.id));
    check("m2.history.turn", "Na een beurt (alle chats stil plus de wachttijd) staat wat de chat in de werkmap schreef in de geschiedenis van het persoonlijke brein", Boolean(recorded));
    check("m2.history.title", "… onder de naam van die chat", recorded?.title === "Notulen Alfa");
    const agents = await Bun.file(join(personal, "AGENTS.md")).text();
    const line = agents.split("\n").find((entry) => entry.trim().length > 40) ?? "";
    const occurrences = line ? first.context.split(JSON.stringify(line).slice(1, -1)).length - 1 : 0;
    check("m2.nested.duplicate", "AGENTS.md van het persoonlijke brein staat twee keer in de context: als globale instructie en als map erboven", occurrences === 2);
    note("m2.duplicate", `een regel uit AGENTS.md van het persoonlijke brein komt ${occurrences}× voor`);
    check("m2.nested.read", "… en leest zijn eigen bestand terug", (await turn(nested.id, workFolder, workChat, "DO_READ |Resources/Meetings/2026-12-11 Meeting - Kickoff.md|")).toolResult.includes("GESCHREVEN-IN-DE-WERKMAP"));

    const ownChat = await newChat(own.id, personal, "Chat in Mijn agent");
    await turn(own.id, personal, ownChat, "hallo");
    const nestedSessions = await sessions(nested.id);
    const ownSessions = await sessions(own.id);
    check("m2.sessions.nested", "De sessielijst van het project toont alleen zijn eigen chat", nestedSessions.includes(workChat) && !nestedSessions.includes(ownChat));
    check("m2.sessions.personal", "De sessielijst van Mijn agent toont de chat van het project eronder niet", ownSessions.includes(ownChat) && !ownSessions.includes(workChat));

    note("m2.history", `geschiedenis van het persoonlijke brein: ${JSON.stringify((await history(own.id)).map((item) => item.title))}`);

    // Aan welke workspace schrijft de server een beurt toe? Een los project naast het persoonlijke
    // brein, een bestand dat de gebruiker zelf in het persoonlijke brein zet, en dan een beurt in
    // het losse project zonder de pull ervoor (die zou het als eigen wijziging vastleggen).
    const loose = await workspace(looseFolder, "Los");
    await ready(loose.id);
    const looseChat = await newChat(loose.id, looseFolder, "Chat in een los project");
    await Bun.write(join(personal, "00 Inbox", "met-de-hand.md"), "MET-DE-HAND\n");
    await fetch(`${engineOf(loose.id)}/api/session/${looseChat}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: "hallo", delivery: "steer" }) });
    await sleep(6000);
    const crossed = (await history(own.id)).find((item) => item.files.some((path) => path.includes("met-de-hand")));
    check("m2.activity.cross", "Een beurt in een los project ernaast legt het persoonlijke brein vast onder de naam van díe chat: de server schrijft elke beurt toe aan elke workspace die hij volgt", crossed?.title === "Chat in een los project");
    note("m2.activity", `het met de hand gezette bestand is vastgelegd als: ${JSON.stringify(crossed?.title ?? null)}`);

    // --- M3: de map van een workspace verhuist --------------------------------------
    const before = await workspace(movingFrom, "Verhuis");
    await ready(before.id);
    const movingChat = await newChat(before.id, movingFrom, "Chat die verhuist");
    await turn(before.id, movingFrom, movingChat, "hallo");
    check("m3.before", "Vóór de verhuizing staat de chat in de sessielijst van het project", (await sessions(before.id)).includes(movingChat));
    await rename(movingFrom, movingTo);
    const after = await workspace(movingTo, "Verhuisd");
    check("m3.new-id", "Een workspace op de nieuwe map krijgt een ander id (het id is een hash van het pad)", after.status === 201 && after.id !== before.id);
    await ready(after.id);
    check("m3.lost", "De chat staat niet in de sessielijst van de nieuwe workspace: de server bewaart per chat de map waar hij thuishoort", (await sessions(after.id)).includes(movingChat), false);
    const refused = await fetch(`${engineOf(after.id)}/api/session/${movingChat}`, { headers: owner });
    check("m3.refused", "… en de nieuwe workspace mag hem ook niet op zijn id opvragen", refused.status !== 200);
    note("m3.refused", `status ${refused.status}`);

    // Wat er nodig is: de thuismap in de tabel van de server omzetten, en de sessie in de engine verplaatsen.
    const database = await find(home, "runtime.sqlite");
    note("m3.database", `runtime.sqlite: ${database ? database.replace(root, "<root>") : "niet gevonden"}`);
    if (database) {
      const sqlite = new Database(database);
      const rows = sqlite.prepare("SELECT home_directory FROM opencode_v2_session_homes WHERE session_id = ?").all(movingChat);
      note("m3.home", `thuismap van de chat vóór het omzetten: ${JSON.stringify(rows).replaceAll(root, "<root>")}`);
      sqlite.prepare("UPDATE opencode_v2_session_homes SET home_directory = ? WHERE session_id = ?").run(await realpath(movingTo), movingChat);
      sqlite.close();
      check("m3.rehomed.list", "Na het omzetten van de thuismap in `opencode_v2_session_homes` staat de chat in de sessielijst van de nieuwe workspace", (await sessions(after.id)).includes(movingChat));
      const moved = await fetch(`${engineOf(after.id)}/api/session/${movingChat}/move`, { method: "POST", headers: owner, body: JSON.stringify({ directory: movingTo }) });
      check("m3.rehomed.move", "… en verplaatst de engine de sessie naar de nieuwe map (`POST /api/session/:id/move`)", moved.status === 204 || moved.status === 200);
      note("m3.move", `status ${moved.status} ${moved.status >= 300 ? (await moved.text()).slice(0, 200) : ""}`);
      await sleep(800);
      const continued = await turn(after.id, movingTo, movingChat, "DO_PWD");
      check("m3.rehomed.history", "… met zijn geschiedenis", continued.context.includes("hallo"));
      check("m3.rehomed.cwd", "… en de volgende beurt draait in de nieuwe map", continued.toolResult.includes("Verhuisd"));
    }
  } finally {
    server?.kill();
    litellm.server.close();
    await log.end();
    if (process.env.PROBE_KEEP) console.log(`kept: ${root}`);
    else await rm(root, { recursive: true, force: true });
  }

  let unexpected = 0;
  for (const { id, question, actual, expected } of checks) {
    const ok = actual === expected;
    if (!ok) unexpected += 1;
    console.log(`${ok ? "ok        " : "UNEXPECTED"}  ${actual ? "ja " : "nee"}  ${id.padEnd(22)} ${question}`);
  }
  if (notes.length) console.log(`\n${notes.join("\n")}`);
  process.exit(unexpected ? 1 : 0);
}

await main();
