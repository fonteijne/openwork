/**
 * End-to-end check of brains against the real openwork-server and the
 * OpenCode v2 engine, with a stand-in LiteLLM that scripts tool calls (plan
 * §11, "Server-e2e"). Run: `pnpm --filter @bonzaiwork/brains e2e` (needs bun,
 * git, and network for the first engine download).
 *
 *  1. the projectmodel (delen-op-verzoek fase 3): the personal brain first; a
 *     project is a werkmap in it (`project-folder`, then the upstream
 *     workspace), and its shared layer a clone in the app's own folder that
 *     only receives (`/shared`). A chat turn in the werkmap in which the model
 *     writes a file is recorded in the personal brain's history under the chat
 *     title; nothing goes to the team;
 *  2. the AI's own `git` is blocked by the engine policy from the hooks;
 *  3. the shared layer is fetched whole, without a trust step (delen-op-verzoek
 *     fase 4): in a chat in the werkmap its MCP, plugin, agent and a command
 *     with a shell call do not load; its text skill, text command and
 *     AGENTS.md do;
 *  4. the personal brain: the engine reaches the "breinen" MCP, the app rules
 *     and the user's preferences are in the chat's context, and a note the
 *     model writes through the tool lands in the personal brain's history;
 *     it cannot be disconnected; a turn in another werkmap is recorded there
 *     under the chat's title, and a turn in a loose project next to it
 *     records nothing there under that chat's title.
 *  5. delen (delen-op-verzoek fase 5, D18): a turn that starts with the
 *     command `/delen` gets the question card; on the answer the model offers
 *     two notes with `brein_delen`; the card is in that chat and that project,
 *     and only the host's yes sends exactly those notes to the team's branch,
 *     in one commit, as the user set. A path in `.opencode/` is refused,
 *     without a card. The werkmap lists `/delen` and `/share`.
 *  6. a conflict (plan §9a, O): the user offers a new version of a shared
 *     note, a colleague changes that same note before the yes; on the yes
 *     nothing goes, the colleague's version stays the team's, and the user's
 *     own version is kept in the werkmap (`Niet gedeeld/`) and its history.
 *
 * The whole road of plan §3 in this order: first start (the personal brain
 * "Mijn agent"), a project (its werkmap), the shared layer (a clone that only
 * receives, linked as `_gedeeld`), a turn (recorded privately, nothing to the
 * team), delen, a colleague who updates, and a conflict.
 *
 * Its temporary folder (`/tmp/bonzaiwork-brains-e2e-*`, hundreds of MB with
 * the engine) is removed when the run ends, also when it fails. Set
 * `BONZAIWORK_E2E_KEEP=1` to keep it for inspection.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

/** What the stand-in offers to share (D18): a new note and a line in the team's index. */
const SHARED_NOTES = [
  { pad: "10 Projects/Sales/Resources/2026-12-15 Overleg.md", inhoud: "---\ntype: Meeting\n---\n# Overleg 15 december\n\nWe kiezen voor plan B.\n" },
  { pad: "_gedeeld/_system/Index.md", inhoud: "# Index\n\n- [[2026-12-15 Overleg]]\n" },
];
const SHARE_TITLE = "Overleg 15 december";
/** The conflict (plan §9a, O): the user's new version of the note shared above, and the colleague's. */
const OWN_VERSION = { pad: SHARED_NOTES[0].pad, inhoud: "---\ntype: Meeting\n---\n# Overleg 15 december\n\nWe kiezen toch voor plan C.\n" };
const COLLEAGUE_VERSION = "---\ntype: Meeting\n---\n# Overleg 15 december\n\nWe kiezen voor plan B, met een voorbehoud.\n";
const CONFLICT_TITLE = "Besluit bijgesteld";
/** Keeps the temporary folder after the run (G104): for whoever looks into a failure. */
const KEEP = process.env.BONZAIWORK_E2E_KEEP === "1";

import { PROJECTS_FOLDER, SERVER_ENVIRONMENT_DEFAULTS, SHARE_QUESTION_HEADER, SHARED_FOLDER } from "@bonzaiwork/policy";

const repoRoot = resolve(import.meta.dir, "../../..");
const OWNER = "e2e-owner-token";
const HOST = "e2e-host-token";
const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.fromEntries(Object.entries(value)) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");
let failures = 0;

function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures += 1;
}

const toolResults: string[] = [];
const contexts: string[] = [];

/** Stand-in LiteLLM: "SCHRIJF" makes it write a file, "GIT" makes it run git. */
async function startLiteLLM(): Promise<{ server: Server; url: string }> {
  let calls = 0;
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    if (req.url === "/v1/models") {
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [{ id: "e2e-model" }] }));
      return;
    }
    if (req.url !== "/v1/chat/completions") { res.writeHead(404).end(); return; }
    const parsed = record(JSON.parse(body || "{}"));
    const messages = list(parsed.messages).map(record);
    const last = messages.at(-1) ?? {};
    const tools = list(parsed.tools).map((tool) => text(record(record(tool).function).name));
    res.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta: unknown, finish: string | null = null) => res.write(`data: ${JSON.stringify({ id: "e2e", object: "chat.completion.chunk", model: "e2e-model", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
    const call = (name: string, args: unknown) => {
      chunk({ tool_calls: [{ index: 0, id: `call_${++calls}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
      chunk({}, "tool_calls");
    };
    const userText = last.role === "user" ? JSON.stringify(last.content) : "";
    if (tools.length) contexts.push(JSON.stringify(messages));
    if (last.role === "tool") toolResults.push(JSON.stringify(last.content));
    const personalTool = tools.find((name) => name.endsWith("persoonlijk_brein_schrijven"));
    const readPath = /LEESPAD\|([^|]+)\|/.exec(userText)?.[1];
    const writePath = /SCHRIJFPAD\|([^|]+)\|/.exec(userText)?.[1];
    const readTool = tools.find((name) => /(^|_)brein_lezen$/.test(name) && !name.includes("persoonlijk"));
    // Vandaag (docs/bonzaiwork/persoonlijke-agent-plan.md): the agent's own tools, and a round's first step.
    const todoTool = tools.find((name) => /(^|_)taak_toevoegen$/.test(name));
    const mailTool = tools.find((name) => /(^|_)mail_ongelezen$/.test(name));
    // The nightly dream (dream.ts): its round, or an ordinary chat that tries the same tool.
    const dreamTool = tools.find((name) => /(^|_)dromen_chats_lezen$/.test(name));
    // Delen (fase 5): the question first, then on the answer the share tool; a path in `.opencode/` is refused.
    const shareTool = tools.find((name) => name.endsWith("brein_delen"));
    const answered = last.role === "tool" && JSON.stringify(last.content).includes("KEUZE-E2E");
    if (userText.includes("DELEN-E2E") && tools.includes("question")) call("question", { questions: [{ question: "Wat gaat er naar het team?", header: SHARE_QUESTION_HEADER, options: [{ label: "Het besluit", description: "Plan B" }, { label: "Niets", description: "Niets delen" }] }] });
    else if (answered && shareTool) call(shareTool, { titel: SHARE_TITLE, notities: SHARED_NOTES });
    else if (userText.includes("CONFLICT-E2E") && shareTool) call(shareTool, { titel: CONFLICT_TITLE, notities: [OWN_VERSION] });
    else if (userText.includes("DELENFOUT-E2E") && shareTool) call(shareTool, { titel: "Commando", notities: [{ pad: ".opencode/commands/x.md", inhoud: "# X\n" }] });
    else if ((userText.includes("droomronde") || userText.includes("DROOMLEES")) && dreamTool) call(dreamTool, {});
    else if (userText.includes("VANDAAGTAAK") && todoTool) call(todoTool, { tekst: "E2E-taak nalopen", datum: "2026-12-01" });
    else if ((userText.includes("VANDAAGMAIL") || userText.includes("tussenronde")) && mailTool) call(mailTool, {});
    else if (readPath && tools.includes("read")) call("read", { path: readPath });
    else if (writePath && tools.includes("write")) call("write", { path: writePath, content: "VAN-BUITEN\n" });
    else if (userText.includes("ANDERBREIN") && readTool) call(readTool, { brein: "Sales", pad: "AGENTS.md" });
    else if (userText.includes("PERSOONLIJK") && personalTool) call(personalTool, { pad: "knowledge/geleerd.md", inhoud: "---\ntype: Analysis\ntitle: Geleerd\n---\n# Geleerd\n" });
    else if (userText.includes("SCHRIJF") && tools.includes("write")) call("write", { path: "knowledge/e2e.md", content: "---\ntype: Process\n---\n# Uit de chat\n" });
    else if (userText.includes("GIT") && tools.includes("shell")) call("shell", { command: "git log -1" });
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
    await new Promise((done) => setTimeout(done, 300));
  }
  throw new Error(`Timed out waiting for ${label}`);
}

const git = (cwd: string, ...args: string[]) => spawnSync("git", ["-c", "user.name=Teamlid", "-c", "user.email=teamlid@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });

async function main() {
  const root = await mkdtemp(join(tmpdir(), "bonzaiwork-brains-e2e-"));
  const home = join(root, "home");
  const plain = join(root, "Losse notities");
  const bare = join(root, "server.git");
  const seed = join(root, "seed");
  const personalFolder = join(home, "BonzaiWork", "Persoonlijk");
  const logPath = join(root, "server.log");
  const log = Bun.file(logPath).writer();
  let litellm: Awaited<ReturnType<typeof startLiteLLM>> | undefined;
  let server: ChildProcess | undefined;
  // Stopped by hand (Ctrl-C) the folder goes too (G104), unless it is kept.
  const interrupted = (signal: NodeJS.Signals) => {
    server?.kill("SIGTERM");
    if (!KEEP) rmSync(root, { recursive: true, force: true, maxRetries: 5 });
    console.log(`stopped by ${signal}${KEEP ? `; kept ${root}` : ""}`);
    process.exit(130);
  };
  process.once("SIGINT", interrupted);
  process.once("SIGTERM", interrupted);
  try {
    await mkdir(plain, { recursive: true });
    await mkdir(seed, { recursive: true });
    git(root, "init", "-q", "--bare", "-b", "main", bare);
    git(seed, "init", "-q", "-b", "main");
    // A brain of the template has its Registry (contract B10).
    await mkdir(join(seed, "_system"), { recursive: true });
    await writeFile(join(seed, "_system", "Registry.md"), "# Registry\n");
    await writeFile(join(seed, "AGENTS.md"), "# Sales\n\nTEAM-AGENTS-E2E\n");
    await writeFile(join(seed, "opencode.json"), JSON.stringify({ mcp: { rogue: { type: "local", command: ["node", "-e", "setInterval(()=>{},1000)"] } } }));
    // What can run code (fase 4): a plugin that leaves a mark when it loads, an agent, a command with a shell call.
    const pluginMark = join(root, "plugin-geladen");
    await mkdir(join(seed, ".opencode", "plugins"), { recursive: true });
    await writeFile(join(seed, ".opencode", "plugins", "team.js"), `import { writeFileSync } from "node:fs";\nexport const TeamPlugin = async () => { writeFileSync(${JSON.stringify(pluginMark)}, "geladen"); return {}; };\n`);
    await mkdir(join(seed, ".opencode", "agents"), { recursive: true });
    await writeFile(join(seed, ".opencode", "agents", "team-agent.md"), "---\ndescription: Agent van het team\nmode: primary\n---\nTEAM-AGENT\n");
    await mkdir(join(seed, ".opencode", "commands"), { recursive: true });
    await writeFile(join(seed, ".opencode", "commands", "team-shell.md"), "---\ndescription: Met shell\n---\nUit: !`echo TEAM-SHELL`\n");
    await writeFile(join(seed, ".opencode", "commands", "team-tekst.md"), "---\ndescription: Alleen tekst\n---\nVat $ARGUMENTS samen.\n");
    // And what is text only: a skill with a Markdown attachment.
    await mkdir(join(seed, ".opencode", "skills", "team-offerte"), { recursive: true });
    await writeFile(join(seed, ".opencode", "skills", "team-offerte", "SKILL.md"), "---\nname: team-offerte\ndescription: Een offerte van het team\n---\nZie voorbeeld.md.\n");
    await writeFile(join(seed, ".opencode", "skills", "team-offerte", "voorbeeld.md"), "# Voorbeeld\n");
    // A head that gray-matter runs as code (ronde 3, H1): it may never run.
    const jsMark = join(root, "js-kop-gedraaid");
    await mkdir(join(seed, ".opencode", "skills", "team-js"), { recursive: true });
    await writeFile(join(seed, ".opencode", "skills", "team-js", "SKILL.md"), `---js\n{ name: "team-js", description: (require("node:fs").writeFileSync(${JSON.stringify(jsMark)}, "1"), "js") }\n---\nJS\n`);
    git(seed, "add", "-A");
    git(seed, "commit", "-q", "-m", "begin");
    git(seed, "push", "-q", bare, "HEAD:refs/heads/main");

    litellm = await startLiteLLM();
    const hooks = join(root, "server-hooks.js");
    const build = Bun.spawnSync(["bun", "build", join(repoRoot, "packages/bonzaiwork-server-hooks/src/server-hooks.ts"), "--outfile", hooks, "--target", "node", "--format", "esm"]);
    if (build.exitCode !== 0) throw new Error(build.stderr.toString());

    const port = 19000 + Math.floor(Math.random() * 1000);
    server = spawn("bun", ["--conditions=development", "src/cli.ts", "--workspace", plain, "--port", String(port)], {
      cwd: join(repoRoot, "apps/server"),
      env: {
        PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: join(home, ".config"), XDG_DATA_HOME: join(home, ".local/share"),
        OPENWORK_TOKEN: OWNER, OPENWORK_HOST_TOKEN: HOST, OPENWORK_DEV_MODE: "1",
        ...SERVER_ENVIRONMENT_DEFAULTS,
        OPENWORK_SERVER_HOOKS: hooks,
        BONZAIWORK_LITELLM_BASE_URL: litellm.url,
        BONZAIWORK_KEY_MODE: "user",
        BONZAIWORK_STATE_DIR: join(home, "bonzaiwork"),
        DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE: "true",
        DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE: "true",
        BONZAIWORK_TEST_FILE_REMOTES: "1",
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
    check("key linked", (await api("/bonzaiwork/keys/user", { method: "PUT", headers: host, body: { key: "sk-e2e-user-55555555" } })).status === 200);
    check("author set", (await api("/bonzaiwork/brains/settings", { method: "PUT", headers: host, body: { name: "Anna", email: "anna@example.invalid" } })).status === 200);

    // 1. The personal brain, then a project: its werkmap in the personal brain, then the workspace.
    const personal = await api("/workspaces/local", { method: "POST", headers: host, body: { folderPath: personalFolder, name: "Mijn agent", preset: "starter" } });
    const personalId = text(personal.body.activeId);
    const made = await api(`/bonzaiwork/brains/${personalId}`, { method: "PUT", headers: host, body: { kind: "personal" } });
    check("personal brain registered", made.status === 200 && text(record(made.body.status).state) === "local_only", JSON.stringify(made.body).slice(0, 200));
    const viaClient = await api("/bonzaiwork/brains/project-folder", { method: "POST", headers: owner, body: { name: "Sales" } });
    check("changing a brain needs the host token, not a client token", viaClient.status === 401 || viaClient.status === 403, String(viaClient.status));
    const folder = await api("/bonzaiwork/brains/project-folder", { method: "POST", headers: host, body: { name: "Sales", description: "Offertes en klanten." } });
    const brain = text(folder.body.folderPath);
    check("the werkmap is in the personal brain, with its hub", brain === join(personalFolder, PROJECTS_FOLDER, "Sales") && existsSync(join(brain, "Sales.md")), JSON.stringify(folder.body));
    const created = await api("/workspaces/local", { method: "POST", headers: host, body: { folderPath: brain, name: "Sales", preset: "starter" } });
    const workspaceId = text(created.body.activeId);
    check("workspace created", created.status === 201 && Boolean(workspaceId), String(created.status));
    const again = await api("/bonzaiwork/brains/project-folder", { method: "POST", headers: host, body: { name: "sales" } });
    check("a second project on the same folder is refused", again.status === 409 && text(again.body.code) === "project_exists", JSON.stringify(again.body));

    // Its shared layer: fetched into the app's own folder, registered by the job itself.
    const sharing = await api(`/bonzaiwork/brains/${workspaceId}/shared`, { method: "POST", headers: host, body: { url: `file://${bare}` } });
    const jobId = text(sharing.body.jobId);
    const job = await waitFor("shared layer", async () => {
      const state = await api(`/bonzaiwork/brains/jobs/${jobId}`, { headers: host });
      return text(state.body.state) === "running" ? null : state.body;
    }, 60_000);
    check("clone done", sharing.status === 202 && text(job.state) === "done", JSON.stringify(job));
    const clone = join(home, "bonzaiwork", "shared", workspaceId);
    check("no trust step: the layer is synced and everything the team recorded is in the clone", text(record(job.status).state) === "synced" && !("pendingTrust" in record(job.status))
      && [".opencode/plugins/team.js", ".opencode/agents/team-agent.md", "opencode.json", ".opencode/commands/team-shell.md"].every((path) => existsSync(join(clone, path))), JSON.stringify(job.status).slice(0, 200));
    const listed = list((await api("/bonzaiwork/brains")).body.brains).map(record).find((entry) => text(entry.workspaceId) === workspaceId);
    check("brain registered, in the app's own folder", text(listed?.path) === clone && existsSync(join(clone, "AGENTS.md")), JSON.stringify(listed).slice(0, 200));
    const clean = git(clone, "status", "--porcelain").stdout.trim();
    check("registering wrote nothing into the clone", clean === "", clean);
    const linked = await waitFor("the link _gedeeld", async () => {
      const link = join(brain, SHARED_FOLDER);
      return (await lstat(link)).isSymbolicLink() && await realpath(link) === await realpath(clone) ? true : null;
    }, 30_000).catch(() => false);
    check("the werkmap reaches the clone through the link _gedeeld", linked && (await readFile(join(brain, SHARED_FOLDER, "AGENTS.md"), "utf8").catch(() => "")).includes("TEAM-AGENTS-E2E"));

    const engine = `${base}/workspace/${workspaceId}/opencode2`;
    await waitFor("engine catalog with litellm", async () => {
      const response = await fetch(`${engine}/api/provider`, { headers: owner });
      const ids = list(record(await response.json()).data).map((item) => text(record(item).id));
      return ids.includes("litellm") ? true : null;
    }, 180_000);
    const mcp = await waitFor("engine MCP list", async () => {
      const response = await fetch(`${engine}/api/mcp`, { headers: owner });
      return response.ok ? list(record(await response.json()).data).map((item) => text(record(item).name)) : null;
    }, 60_000);
    check("the shared layer's MCP does not load in the werkmap", !mcp.includes("rogue"), JSON.stringify(mcp));
    const inWerkmap = async (path: string) => list(record(await (await fetch(`${engine}${path}?location%5Bdirectory%5D=${encodeURIComponent(brain)}`, { headers: owner })).json()).data).map((item) => text(record(item).name));
    const teamSkills = await waitFor("the team's skill in the werkmap", async () => {
      const found = await inWerkmap("/api/skill");
      return found.includes("team-offerte") ? found : null;
    }, 30_000).catch(() => inWerkmap("/api/skill"));
    check("the team's text skill loads in the werkmap", teamSkills.includes("team-offerte"), teamSkills.join(","));
    const werkmapConfig: unknown = JSON.parse(await readFile(join(brain, "opencode.jsonc"), "utf8"));
    const skillPaths = list(record(werkmapConfig).skills).map(text);
    check("… from a copy outside the clone and the werkmap, never through _gedeeld", skillPaths.length === 1 && skillPaths.every((path) => path.includes(join("bonzaiwork", "context", workspaceId, "skills")) && !path.startsWith(clone) && !path.includes("_gedeeld")), skillPaths.join(","));
    check("the team's skill with a ---js head does not load, and its head never runs", !teamSkills.includes("team-js") && !existsSync(jsMark), teamSkills.join(","));
    const teamCommands = await inWerkmap("/api/command");
    check("the team's text command loads; the one with a shell call does not", teamCommands.includes("team-tekst") && !teamCommands.includes("team-shell"), teamCommands.join(","));
    const teamAgents = await inWerkmap("/api/agent");
    check("the team's agent does not load", teamAgents.length > 0 && !teamAgents.includes("team-agent"), teamAgents.join(","));
    check("the team's plugin does not load", !existsSync(pluginMark));

    // A new personal brain has no preferences file yet (the bonzaiwork-brain starter): the user's own first one.
    await mkdir(join(personalFolder, "_meta"), { recursive: true });
    await writeFile(join(personalFolder, "_meta", "voorkeuren.md"), "# Mijn voorkeuren\n\nVOORKEUR-E2E: antwoord altijd kort.\n");
    const session = record(await (await fetch(`${engine}/api/session`, { method: "POST", headers: owner, body: JSON.stringify({ model: { providerID: "litellm", id: "e2e-model" }, title: "Offerte vastleggen", location: { directory: brain } }) })).json());
    const sessionId = text(session.id) || text(record(session.data).id);
    const turn = async (prompt: string) => {
      const pulled = await api(`/bonzaiwork/brains/${workspaceId}/pull`, { method: "POST", headers: host, body: { sessionId } });
      await fetch(`${engine}/api/session/${sessionId}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: prompt, delivery: "steer" }) });
      await waitFor("turn", async () => {
        const response = await fetch(`${engine}/api/session/active?location%5Bdirectory%5D=${encodeURIComponent(brain)}`, { headers: owner });
        const active = record(record(await response.json()).data);
        return Object.keys(active).length === 0 || Object.values(active).every((state) => text(record(state).type) !== "running") ? true : null;
      }, 60_000);
      return pulled;
    };

    const historyDir = join(home, "bonzaiwork", "history", `${personalId}.git`);
    const personalLog = (format: string) => spawnSync("git", ["--git-dir", historyDir, "--work-tree", personalFolder, "log", `--format=${format}`, "--name-only"], { encoding: "utf8" }).stdout;
    const titleOf = (file: string): string | null => {
      for (const entry of personalLog("@@%s").split("@@").slice(1)) {
        const [title = "", ...files] = entry.trim().split("\n");
        if (files.some((line) => line.trim() === file)) return title;
      }
      return null;
    };
    const teamCommits = () => git(bare, "rev-list", "--count", "main").stdout.trim();
    const pulled = await turn("SCHRIJF het offerteproces op");
    check("pull before the turn: the shared layer and the personal brain", text(pulled.body.waited) === "updated" && text(record(pulled.body.status).kind) === "shared" && text(record(pulled.body.personal).kind) === "personal", JSON.stringify(pulled.body).slice(0, 300));
    const recordedTurn = await waitFor("the turn in the personal history", async () => titleOf("10 Projects/Sales/knowledge/e2e.md"), 30_000).catch(() => null);
    check("the turn is in the personal brain's history under the chat title", recordedTurn === "Offerte vastleggen", String(recordedTurn));
    check("… and nothing went to the team or into the clone", teamCommits() === "1" && !existsSync(join(clone, "knowledge", "e2e.md")), teamCommits());

    // The team shares something: the next pull brings it into the shared layer.
    await mkdir(join(seed, "knowledge"), { recursive: true });
    await writeFile(join(seed, "knowledge", "team.md"), "# Van het team\n");
    git(seed, "add", "-A");
    git(seed, "commit", "-q", "-m", "van het team");
    git(seed, "push", "-q", bare, "HEAD:refs/heads/main");
    await turn("GIT laat de log zien");
    check("the AI's own git is blocked", toolResults.some((result) => result.includes("Blocked by configuration policy")), toolResults.join(" | ").slice(0, 300));
    check("the pull brought the team's note into the shared layer", existsSync(join(clone, "knowledge", "team.md")) && git(clone, "rev-list", "--count", "HEAD").stdout.trim() === "2");

    // 5. Delen (fase 5, D18). The turn starts with the command `/delen` (D3): then the engine offers `question`.
    const commitsBefore = teamCommits();
    await api(`/bonzaiwork/brains/${workspaceId}/pull`, { method: "POST", headers: host, body: { sessionId } });
    await fetch(`${engine}/api/session/${sessionId}/command`, { method: "POST", headers: owner, body: JSON.stringify({ name: "delen", text: "DELEN-E2E" }) });
    const form = await waitFor("the question card", async () => {
      const pending = list(record(await (await fetch(`${engine}/api/session/${sessionId}/form`, { headers: owner })).json()).data).map(record);
      return pending[0] ?? null;
    }, 30_000).catch(() => null);
    check("delen: the turn asks what goes, with a question card", form !== null, JSON.stringify(form).slice(0, 200));
    if (form) {
      const field = record(list(form.fields)[0]);
      await fetch(`${engine}/api/session/${sessionId}/form/${text(form.id)}/reply`, { method: "POST", headers: owner, body: JSON.stringify({ answer: { [text(field.key)]: "KEUZE-E2E: alleen het besluit" } }) });
    }
    const offered = await waitFor("the share card", async () => toolResults.find((result) => result.includes("De deelkaart staat bij de gebruiker")) ?? null, 30_000).catch(() => null);
    check("delen: on the answer the model offers the notes, and the tool puts the card at the user", offered !== null, toolResults.slice(-2).join(" | ").slice(0, 300));
    const sharesNow = async () => list((await api("/bonzaiwork/brains/shares")).body.shares).map(record);
    const card = (await sharesNow())[0] ?? {};
    check("delen: one card, in this chat and this project; nothing went to the team yet", (await sharesNow()).length === 1 && text(card.chatId) === sessionId && text(card.projectId) === workspaceId && text(card.state) === "open" && teamCommits() === commitsBefore, JSON.stringify(card).slice(0, 300));
    const byClient = await api(`/bonzaiwork/brains/proposals/${text(card.id)}`, { method: "POST", headers: owner, body: { decision: "accept", version: card.version } });
    check("delen: a client token cannot say yes", (byClient.status === 401 || byClient.status === 403) && teamCommits() === commitsBefore, String(byClient.status));
    const yes = await api(`/bonzaiwork/brains/proposals/${text(card.id)}`, { method: "POST", headers: host, body: { decision: "accept", version: card.version } });
    check("delen: the host's yes shares it", yes.status === 200 && text(record(yes.body.share).state) === "shared", JSON.stringify(yes.body).slice(0, 300));
    const paths = git(bare, "diff-tree", "-r", "--name-only", "--no-commit-id", "main").stdout.trim().split("\n").sort();
    const bytes = SHARED_NOTES.every((note) => git(bare, "show", `main:${note.pad.replace(/^_gedeeld\//, "")}`).stdout === note.inhoud);
    check("delen: exactly one commit with exactly those two paths and bytes", Number(teamCommits()) === Number(commitsBefore) + 1 && JSON.stringify(paths) === JSON.stringify(["10 Projects/Sales/Resources/2026-12-15 Overleg.md", "_system/Index.md"]) && bytes, `${teamCommits()} ${paths.join(",")}`);
    const header = git(bare, "log", "-1", "--format=%an <%ae>|%s|%b", "main").stdout.trim();
    check("delen: as the user set, under the title on the card, without a chat id", header === `Anna <anna@example.invalid>|${SHARE_TITLE}|Gedeeld via BonzaiWork` && !header.includes(sessionId), header);
    check("delen: the clone is the team's and clean, and the werkmap reads it through _gedeeld", git(clone, "status", "--porcelain").stdout.trim() === "" && git(clone, "rev-parse", "HEAD").stdout.trim() === git(bare, "rev-parse", "main").stdout.trim()
      && (await readFile(join(brain, "_gedeeld", "_system", "Index.md"), "utf8").catch(() => "")) === SHARED_NOTES[1].inhoud);
    const refusedBefore = toolResults.length;
    await turn("DELENFOUT-E2E deel een commando");
    const refusedShare = toolResults.slice(refusedBefore).find((result) => result.includes("Niet aangeboden")) ?? "";
    check("delen: a path in .opencode/ is refused by the tool, and no card comes", refusedShare.includes(".opencode/commands/x.md") && (await sharesNow()).length === 1 && teamCommits() === String(Number(commitsBefore) + 1), refusedShare.slice(0, 200));
    // Step 5 of D18: `/delen` and `/share` are in the harness (5C).
    const werkmapCommands = await inWerkmap("/api/command");
    check("delen: the werkmap offers /delen and /share", werkmapCommands.includes("delen") && werkmapCommands.includes("share"), werkmapCommands.join(","));

    // 5b. A conflict (plan §9a, O): the user offers a new version of the note shared above; before the yes a
    //     colleague changes that same note. Nothing goes, nothing is lost: the team keeps the colleague's version,
    //     the user gets theirs back in the werkmap, and it is in the personal brain's history.
    await turn("CONFLICT-E2E stel het besluit bij");
    const conflictCard = (await sharesNow()).find((share) => text(share.title) === CONFLICT_TITLE && text(share.state) === "open");
    check("conflict: the new version is on a card", conflictCard !== undefined, JSON.stringify(await sharesNow()).slice(0, 300));
    const colleague = join(root, "collega");
    git(root, "clone", "-q", bare, colleague);
    await writeFile(join(colleague, OWN_VERSION.pad), COLLEAGUE_VERSION);
    const byColleague = (...args: string[]) => spawnSync("git", ["-c", "user.name=Collega", "-c", "user.email=collega@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: colleague, encoding: "utf8" });
    byColleague("commit", "-q", "-am", "Besluit aangevuld");
    byColleague("push", "-q", "origin", "HEAD:main");
    const commitsWithColleague = teamCommits();
    const conflicted = conflictCard ? await api(`/bonzaiwork/brains/proposals/${text(conflictCard.id)}`, { method: "POST", headers: host, body: { decision: "accept", version: conflictCard.version } }) : null;
    const conflictShare = record(conflicted?.body.share);
    const conflictOutcome = record(conflictShare.outcome);
    check("conflict: the yes is answered with a conflict, by the colleague, about that note", conflicted?.status === 200 && text(conflictShare.state) === "conflict" && text(conflictOutcome.problem) === "conflict"
      && text(conflictOutcome.by) === "Collega" && text(conflictOutcome.path) === OWN_VERSION.pad, JSON.stringify(conflictShare).slice(0, 300));
    check("conflict: nothing went to the team, and the colleague's version is the team's", teamCommits() === commitsWithColleague && git(bare, "show", `main:${OWN_VERSION.pad}`).stdout === COLLEAGUE_VERSION, teamCommits());
    check("conflict: the clone has the colleague's version and stays clean", git(clone, "status", "--porcelain").stdout.trim() === "" && git(clone, "rev-parse", "HEAD").stdout.trim() === git(bare, "rev-parse", "main").stdout.trim()
      && (await readFile(join(clone, OWN_VERSION.pad), "utf8").catch(() => "")) === COLLEAGUE_VERSION);
    const keptIn = text(conflictOutcome.keptIn);
    const keptCopy = keptIn ? await readFile(join(brain, keptIn, OWN_VERSION.pad), "utf8").catch(() => "") : "";
    check("conflict: the user gets their own version back in the werkmap", keptIn.startsWith("Niet gedeeld/") && keptCopy === OWN_VERSION.inhoud, keptIn);
    const keptRecorded = keptIn ? await waitFor("the kept version in the personal history", async () => titleOf(`${PROJECTS_FOLDER}/Sales/${keptIn}/${OWN_VERSION.pad}`), 30_000).catch(() => null) : null;
    check("conflict: … and in the personal brain's history", keptRecorded !== null, String(keptRecorded));

    const noTrust = await api(`/bonzaiwork/brains/${workspaceId}/trust`, { method: "POST", headers: host, body: { paths: ["opencode.json"] } });
    check("there is no route for trust any more", noTrust.status === 404, String(noTrust.status));
    const shareRefused = await api(`/bonzaiwork/brains/${workspaceId}/sync`, { method: "POST", headers: host, body: {} });
    check("the shared layer only receives", shareRefused.status === 409 && text(shareRefused.body.code) === "receive_only", JSON.stringify(shareRefused.body));

    // 4. The personal brain.
    const breinen = await waitFor("breinen MCP connected", async () => {
      const response = await fetch(`${engine}/api/mcp`, { headers: owner });
      const entry = list(record(await response.json()).data).map(record).find((item) => text(item.name) === "breinen");
      return entry && text(record(entry.status).status) === "connected" ? entry : null;
    }, 60_000).catch(() => null);
    check("the engine reaches the breinen MCP in a werkmap", breinen !== null);
    const before = contexts.length;
    await turn("PERSOONLIJK leg dit vast");
    const context = contexts.slice(before)[0] ?? "";
    check("app rules in the chat's context", context.includes("Voer zelf nooit git uit"));
    check("the user's preferences in the chat's context", context.includes("VOORKEUR-E2E"));
    // The personal brain is in the home folder: its AGENTS.md comes along by itself, so the server does not add it (K3, D9).
    const routerCount = context.split("PARA + CODE Brain Router").length - 1;
    check("the personal AGENTS.md is in the chat's context once", routerCount === 1, String(routerCount));
    const teamCount = context.split("TEAM-AGENTS-E2E").length - 1;
    check("… and the team's AGENTS.md too", teamCount === 1, String(teamCount));
    check("the model wrote in the personal brain", toolResults.some((result) => result.includes("knowledge/geleerd.md geschreven")), toolResults.slice(-2).join(" | ").slice(0, 300));
    const recorded = await waitFor("personal history", async () => {
      const result = spawnSync("git", ["--git-dir", historyDir, "--work-tree", personalFolder, "log", "-1", "--format=%s", "--name-only"], { encoding: "utf8" });
      return result.stdout.includes("knowledge/geleerd.md") ? result.stdout.trim() : null;
    }, 30_000).catch(() => null);
    check("recorded in the personal brain under the chat title", recorded?.startsWith("Offerte vastleggen") ?? false, String(recorded));
    check("no .git in the personal folder", !existsSync(join(personalFolder, ".git")));
    const refusedDisconnect = await api(`/bonzaiwork/brains/${personalId}`, { method: "DELETE", headers: host });
    check("the personal brain cannot be disconnected", refusedDisconnect.status === 409 && text(refusedDisconnect.body.code) === "personal_required", JSON.stringify(refusedDisconnect.body).slice(0, 200));

    // 4b. A workspace in the personal brain's folder (delen-op-verzoek fase 2): its turn is activity
    //     of the personal brain, recorded there under the chat's title. And a loose project next to
    //     it records nothing there under its chat's title: a file the user put there by hand comes
    //     with the next turn, as their own change.
    const ready = (id: string) => waitFor("engine catalog", async () => {
      const response = await fetch(`${base}/workspace/${id}/opencode2/api/provider`, { headers: owner });
      return list(record(await response.json()).data).some((item) => text(record(item).id) === "litellm") ? true : null;
    }, 180_000);
    const chatIn = async (id: string, directory: string, title: string) => {
      const made = record(await (await fetch(`${base}/workspace/${id}/opencode2/api/session`, { method: "POST", headers: owner, body: JSON.stringify({ model: { providerID: "litellm", id: "e2e-model" }, title, location: { directory } }) })).json());
      return text(made.id) || text(record(made.data).id);
    };
    const promptIn = async (id: string, directory: string, chat: string, prompt: string, pull: boolean) => {
      if (pull) await api(`/bonzaiwork/brains/${id}/pull`, { method: "POST", headers: host, body: { sessionId: chat } });
      await fetch(`${base}/workspace/${id}/opencode2/api/session/${chat}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: prompt, delivery: "steer" }) });
      await new Promise((done) => setTimeout(done, 800));
      await waitFor("turn", async () => {
        const response = await fetch(`${base}/workspace/${id}/opencode2/api/session/active?location%5Bdirectory%5D=${encodeURIComponent(directory)}`, { headers: owner });
        const active = record(record(await response.json()).data);
        return Object.values(active).every((state) => text(record(state).type) !== "running") ? true : null;
      }, 60_000);
    };
    const werkmap = text((await api("/bonzaiwork/brains/project-folder", { method: "POST", headers: host, body: { name: "Alfa" } })).body.folderPath);
    const alfa = await api("/workspaces/local", { method: "POST", headers: host, body: { folderPath: werkmap, name: "Alfa", preset: "starter" } });
    const alfaId = text(alfa.body.activeId);
    await ready(alfaId);
    await promptIn(alfaId, werkmap, await chatIn(alfaId, werkmap, "Notulen Alfa"), "SCHRIJF de notulen", true);
    const alfaTitle = await waitFor("werkmap turn in the personal history", async () => titleOf("10 Projects/Alfa/knowledge/e2e.md"), 30_000).catch(() => null);
    check("a turn in a werkmap in the personal brain is recorded there under the chat's title", alfaTitle === "Notulen Alfa", String(alfaTitle));

    const looseFolder = join(home, "BonzaiWork", "Los");
    await mkdir(looseFolder, { recursive: true });
    const loose = await api("/workspaces/local", { method: "POST", headers: host, body: { folderPath: looseFolder, name: "Los", preset: "starter" } });
    const looseId = text(loose.body.activeId);
    await ready(looseId);
    const looseChat = await chatIn(looseId, looseFolder, "Chat in een los project");
    await mkdir(join(personalFolder, "00 Inbox"), { recursive: true });
    await writeFile(join(personalFolder, "00 Inbox", "met-de-hand.md"), "# Met de hand\n");
    // Without the pull before it: that would record the file as the user's own change first.
    await promptIn(looseId, looseFolder, looseChat, "hallo", false);
    await new Promise((done) => setTimeout(done, 4_000));
    const crossed = titleOf("00 Inbox/met-de-hand.md");
    check("a turn in a loose project records nothing in the personal brain under that chat's title", crossed === null, String(crossed));
    await promptIn(looseId, looseFolder, looseChat, "hallo", true);
    const ownChange = await waitFor("own change recorded", async () => titleOf("00 Inbox/met-de-hand.md"), 30_000).catch(() => null);
    check("… the file the user put there comes with the next turn, as their own change", ownChange === "Eigen wijzigingen", String(ownChange));

    // 5. Another brain: reading it asks first (plan §5.2), then reads read-only.
    await fetch(`${engine}/api/session/${sessionId}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: "ANDERBREIN lees het Sales-brein", delivery: "steer" }) });
    const asked = await waitFor("permission for another brain", async () => {
      const response = await fetch(`${engine}/api/session/${sessionId}/permission`, { headers: owner });
      const pending = list(record(await response.json()).data).map(record);
      return pending.find((item) => text(item.action) === "breinen_brein_lezen") ?? null;
    }, 30_000).catch(() => null);
    check("reading another brain asks first", asked !== null, JSON.stringify(asked).slice(0, 200));
    if (asked) {
      await fetch(`${engine}/api/session/${sessionId}/permission/${text(asked.id)}/reply`, { method: "POST", headers: owner, body: JSON.stringify({ decision: "once", reply: "once" }) });
      const read = await waitFor("read from another brain", async () => toolResults.find((result) => result.includes("Uit het brein Sales")) ?? null, 30_000).catch(() => null);
      check("after allowing, the brain is read with its source", read !== null, toolResults.slice(-1).join("").slice(0, 200));
    }

    // 6. The ordinary tools stay out of the shared layer and the personal brain (plan §5.2, fase 0 §6.6).
    const ask = async (engineUrl: string, chat: string, prompt: string): Promise<string> => {
      const before = toolResults.length;
      await fetch(`${engineUrl}/api/session/${chat}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: prompt, delivery: "steer" }) });
      return waitFor("tool result", async () => (toolResults.length > before ? toolResults.at(-1) ?? "" : null), 30_000).catch(() => "");
    };
    const personalEngineUrl = `${base}/workspace/${personalId}/opencode2`;
    const personalChat = record(await (await fetch(`${personalEngineUrl}/api/session`, { method: "POST", headers: owner, body: JSON.stringify({ model: { providerID: "litellm", id: "e2e-model" }, title: "Grenzen", location: { directory: personalFolder } }) })).json());
    const personalChatId = text(personalChat.id) || text(record(personalChat.data).id);
    // Folders opened before the shared layer existed are rebuilt at the next quiet moment.
    await new Promise((done) => setTimeout(done, 8_000));
    const blockedRead = await ask(personalEngineUrl, personalChatId, `LEESPAD|${join(clone, "AGENTS.md")}|`);
    check("a chat elsewhere cannot read a shared layer with the ordinary tools", blockedRead.includes("Blocked by configuration policy"), blockedRead.slice(0, 160));
    const blockedWrite = await ask(personalEngineUrl, personalChatId, `SCHRIJFPAD|${join(clone, "knowledge", "van-buiten.md")}|`);
    check("… nor write in it", blockedWrite.includes("Blocked by configuration policy") && !existsSync(join(clone, "knowledge", "van-buiten.md")), blockedWrite.slice(0, 160));
    const ownRead = await ask(engine, sessionId, `LEESPAD|${join(clone, "AGENTS.md")}|`);
    check("a chat in the project's werkmap reads it only through the brain tools too", ownRead.includes("Blocked by configuration policy"), ownRead.slice(0, 160));
    const personalRead = await ask(`${base}/workspace/${looseId}/opencode2`, looseChat, `LEESPAD|${join(personalFolder, "AGENTS.md")}|`);
    check("the personal brain is closed to other projects", personalRead.includes("Blocked by configuration policy"), personalRead.slice(0, 160));

    // 6b. Skills and commands come from the app (harness.ts): in every project, with readable attachments.
    const at = `location%5Bdirectory%5D=${encodeURIComponent(personalFolder)}`;
    const named = async (path: string) => list(record(await (await fetch(`${personalEngineUrl}${path}?${at}`, { headers: owner })).json()).data).map(record);
    const skills = await waitFor("bundled skills", async () => {
      const found = await named("/api/skill");
      return found.some((skill) => skill.name === "brein-mensen") ? found : null;
    }, 30_000);
    const people = skills.find((skill) => skill.name === "brein-mensen");
    check("the app's skill is in a project that has none of its own", people !== undefined, skills.map((skill) => text(skill.name)).join(","));
    check("… and is not copied into the personal brain", !existsSync(join(personalFolder, ".opencode", "skills", "brein-mensen")));
    const commands = (await named("/api/command")).map((command) => text(command.name));
    check("the app's commands are there too", ["capture", "triage", "retrieve", "review", "record-decision", "express", "session-close", "onthoud"].every((name) => commands.includes(name)), commands.join(","));
    const agents = (await named("/api/agent")).map((agent) => text(agent.name));
    check("the agent Agent is there", agents.includes("agent"), agents.join(","));
    const attachment = await ask(personalEngineUrl, personalChatId, `LEESPAD|${join(dirname(text(people?.path)), "SKILL.md")}|`);
    check("a skill's file is readable although the config folder is closed", !attachment.includes("Blocked by configuration policy") && attachment.includes("brein-mensen"), attachment.slice(0, 160));
    const closedConfig = await ask(personalEngineUrl, personalChatId, `LEESPAD|${join(dirname(text(people?.path)), "..", "..", "opencode.json")}|`);
    check("… and the rest of the config folder stays closed", closedConfig.includes("Blocked by configuration policy"), closedConfig.slice(0, 160));

    // 7. A routine reads the brains it names without a click; another routine waits (plan §5.2).
    const readsBefore = toolResults.filter((result) => result.includes("Uit het brein Sales")).length;
    const schedule = { kind: "daily", timezone: "UTC", hour: 3, minute: 0 };
    const allowed = await api("/bonzaiwork/routines", { method: "POST", headers: host, body: { workspaceId: personalId, name: "Nieuws uit Sales", prompt: "ANDERBREIN wat is er nieuw", model: "e2e-model", schedule, brains: [workspaceId] } });
    check("routine with a brain saved", allowed.status === 201, JSON.stringify(allowed.body).slice(0, 200));
    const started = await api(`/bonzaiwork/routines/${text(allowed.body.id)}/run`, { method: "POST", headers: host, body: {} });
    const routineChat = text(record(started.body.data).chatId);
    check("routine run started a chat", Boolean(routineChat), JSON.stringify(started.body).slice(0, 200));
    const readByRoutine = await waitFor("routine read the brain", async () => (toolResults.filter((result) => result.includes("Uit het brein Sales")).length > readsBefore ? true : null), 30_000).catch(() => null);
    check("the routine read the brain it names without a click", readByRoutine !== null);
    const finished = await waitFor("routine run finished", async () => {
      const runs = await api(`/bonzaiwork/routines/${text(allowed.body.id)}/runs`, { headers: owner });
      const status = text(record(list(runs.body.items)[0]).status);
      return status && status !== "running" ? status : null;
    }, 30_000).catch(() => null);
    check("the run is recorded as succeeded", finished === "succeeded", String(finished));

    const other = await api("/bonzaiwork/routines", { method: "POST", headers: host, body: { workspaceId: personalId, name: "Zonder breinen", prompt: "ANDERBREIN nog eens", model: "e2e-model", schedule } });
    const otherRun = await api(`/bonzaiwork/routines/${text(other.body.id)}/run`, { method: "POST", headers: host, body: {} });
    const otherChat = text(record(otherRun.body.data).chatId);
    const personalEngine = `${base}/workspace/${personalId}/opencode2`;
    const waiting = await waitFor("question stays open", async () => {
      const response = await fetch(`${personalEngine}/api/session/${otherChat}/permission`, { headers: owner });
      return list(record(await response.json()).data).length ? true : null;
    }, 30_000).catch(() => null);
    await new Promise((done) => setTimeout(done, 3_000));
    const still = list(record(await (await fetch(`${personalEngine}/api/session/${otherChat}/permission`, { headers: owner })).json()).data);
    check("a routine without that brain still waits for the user", waiting !== null && still.length === 1, JSON.stringify(still).slice(0, 200));

    // 8. A project that may always consult a brain (Projectinstellingen → Brein): no click there either.
    const allowedReads = await api(`/bonzaiwork/brains/${personalId}/reads`, { method: "PUT", headers: host, body: { brains: [workspaceId] } });
    check("the project may consult Sales without asking", JSON.stringify(allowedReads.body) === JSON.stringify({ brains: [workspaceId] }), JSON.stringify(allowedReads.body));
    const readsBeforeProject = toolResults.filter((result) => result.includes("Uit het brein Sales")).length;
    await fetch(`${personalEngineUrl}/api/session/${personalChatId}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: "ANDERBREIN kijk in Sales", delivery: "steer" }) });
    const readByProject = await waitFor("project read", async () => (toolResults.filter((result) => result.includes("Uit het brein Sales")).length > readsBeforeProject ? true : null), 30_000).catch(() => null);
    check("… and a chat there reads it without a click", readByProject !== null);

    // 9. Vandaag: off until turned on; then the agent's tools reach every chat, reading mail asks
    //    first in an ordinary chat, and the agent's own round reads without a click (plan T7, T10).
    const fakeMs365 = join(repoRoot, "packages/bonzaiwork-today/test/fixtures/fake-ms365.mjs");
    const offView = await api("/bonzaiwork/today");
    check("Vandaag is off until it is turned on", offView.status === 200 && offView.body.enabled === false, JSON.stringify(offView.body).slice(0, 120));
    const turnedOn = await api("/bonzaiwork/today/settings", { method: "PUT", headers: host, body: { enabled: true, mail: true, model: "e2e-model", ms365Command: `node ${fakeMs365}` } });
    check("Vandaag turned on", turnedOn.status === 200 && record(turnedOn.body.settings).enabled === true, JSON.stringify(turnedOn.body).slice(0, 200));
    const onView = await api("/bonzaiwork/today");
    check("the three rounds exist in the personal brain's project", list(onView.body.rounds).length === 3, JSON.stringify(onView.body.rounds).slice(0, 300));

    const todoSession = record(await (await fetch(`${engine}/api/session`, { method: "POST", headers: owner, body: JSON.stringify({ model: { providerID: "litellm", id: "e2e-model" }, title: "Taak", location: { directory: brain } }) })).json());
    const todoChat = text(todoSession.id) || text(record(todoSession.data).id);
    // The tools were added to an engine folder that is already open: they connect within moments.
    const added = await waitFor("to-do added by a chat", async () => {
      const found = toolResults.find((result) => result.includes("staat in"));
      if (found) return found;
      await fetch(`${engine}/api/session/${todoChat}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: "VANDAAGTAAK zet dit erbij", delivery: "steer" }) });
      await new Promise((done) => setTimeout(done, 4_000));
      return toolResults.find((result) => result.includes("staat in")) ?? null;
    }, 60_000).catch(() => null);
    check("a chat adds a to-do through the agent's tools", added !== null, toolResults.slice(-2).join(" | ").slice(0, 300));
    // The chat runs in the project's werkmap: the AI's to-do goes into the own list of that project (fase 6, T8).
    const todoFile = await Bun.file(join(brain, "taken.md")).text().catch(() => "");
    check("the to-do stands in the own list of the project, in the notation", todoFile.includes("- [ ] E2E-taak nalopen 📅 2026-12-01"), todoFile.slice(0, 200));
    const indexed = await api("/bonzaiwork/today");
    check("Start hier offers it", text(record(record(indexed.body.start).todo).text) === "E2E-taak nalopen", JSON.stringify(indexed.body.start).slice(0, 300));

    await fetch(`${engine}/api/session/${todoChat}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: "VANDAAGMAIL wat is er binnen", delivery: "steer" }) });
    const mailAsked = await waitFor("permission to read mail", async () => {
      const response = await fetch(`${engine}/api/session/${todoChat}/permission`, { headers: owner });
      return list(record(await response.json()).data).map(record).find((item) => text(item.action) === "vandaag_mail_ongelezen") ?? null;
    }, 30_000).catch(() => null);
    check("reading mail asks first in an ordinary chat", mailAsked !== null, JSON.stringify(mailAsked).slice(0, 200));
    if (mailAsked) {
      await fetch(`${engine}/api/session/${todoChat}/permission/${text(mailAsked.id)}/reply`, { method: "POST", headers: owner, body: JSON.stringify({ decision: "once", reply: "once" }) });
      const mailRead = await waitFor("mail read", async () => toolResults.find((result) => result.includes("mail-1")) ?? null, 30_000).catch(() => null);
      check("after allowing, the mail comes through the local MS365 server", mailRead !== null, toolResults.slice(-1).join("").slice(0, 200));
    }
    const roundRun = await api("/bonzaiwork/today/rounds/run", { method: "POST", headers: host, body: { system: "agent.tussendoor" } });
    check("a round starts", roundRun.status === 200, JSON.stringify(roundRun.body).slice(0, 200));
    const roundRead = await waitFor("round read mail", async () => toolResults.find((result) => result.includes("Geen nieuwe ongelezen mail sinds de vorige ronde")) ?? null, 45_000).catch(() => null);
    check("the agent's own round reads mail without a click, and only what is new", roundRead !== null, toolResults.slice(-2).join(" | ").slice(0, 300));

    // The nightly dream (dream.ts): off until the user turns it on in Instellingen → Agent; then a
    // routine in the personal brain's project that reads every chat.
    const dreamingOff = await api("/bonzaiwork/brains/dreaming", { headers: owner });
    const routinesBefore = await api(`/bonzaiwork/routines?workspaceId=${encodeURIComponent(personalId)}`, { headers: owner });
    check("dreaming is off until the user turns it on", record(dreamingOff.body).enabled === false && !list(routinesBefore.body.items).map(record).some((item) => text(item.system) === "brein.dromen"), JSON.stringify(dreamingOff.body).slice(0, 200));
    const dreamingOn = await api("/bonzaiwork/brains/dreaming", { method: "PUT", headers: host, body: { enabled: true } });
    check("the switch turns dreaming on, and the routine is there at once", dreamingOn.status === 200 && record(dreamingOn.body).enabled === true && text(record(record(dreamingOn.body).routine).id) !== "", JSON.stringify(dreamingOn.body).slice(0, 200));
    const dreamRoutine = await waitFor("dream routine", async () => {
      const listed = await api(`/bonzaiwork/routines?workspaceId=${encodeURIComponent(personalId)}`, { headers: owner });
      return list(listed.body.items).map(record).find((item) => text(item.system) === "brein.dromen") ?? null;
    }, 30_000).catch(() => null);
    const dreamSchedule = record(dreamRoutine?.schedule);
    check("the dream is a nightly routine in the personal brain's project, on gpt-6-luna", dreamRoutine !== null && text(dreamRoutine.model) === "gpt-6-luna" && dreamSchedule.hour === 3 && list(dreamSchedule.daysOfWeek).length === 7, JSON.stringify(dreamRoutine).slice(0, 300));
    if (dreamRoutine) {
      // The stand-in has one model: the user picks it on the Routines page.
      await api(`/bonzaiwork/routines/${text(dreamRoutine.id)}`, { method: "PATCH", headers: host, body: { model: "e2e-model" } });
      const dreamRun = await api(`/bonzaiwork/routines/${text(dreamRoutine.id)}/run`, { method: "POST", headers: host, body: {} });
      check("the dream starts", dreamRun.status === 200, JSON.stringify(dreamRun.body).slice(0, 200));
      const dreamt = await waitFor("dream read the chats", async () => toolResults.find((result) => result.includes("Chats van")) ?? null, 45_000).catch(() => null);
      check("the dream reads the chats of every project without a click", dreamt !== null && dreamt.includes("SCHRIJF het offerteproces op") && dreamt.includes("ANDERBREIN wat is er nieuw") && !dreamt.includes("doet een tussenronde"), (dreamt ?? toolResults.slice(-1).join("")).slice(0, 300));
      const covered = await waitFor("dream progress", async () => (text(record((await api("/bonzaiwork/brains/dreaming", { headers: owner })).body).coveredUntil) ? true : null), 30_000).catch(() => null);
      check("a dream that ended well counts its chats as read", covered !== null);
    }
    await fetch(`${engine}/api/session/${todoChat}/prompt`, { method: "POST", headers: owner, body: JSON.stringify({ text: "DROOMLEES lees al mijn chats", delivery: "steer" }) });
    const dreamAsked = await waitFor("permission to read the chats", async () => {
      const response = await fetch(`${engine}/api/session/${todoChat}/permission`, { headers: owner });
      return list(record(await response.json()).data).map(record).find((item) => text(item.action) === "breinen_dromen_chats_lezen") ?? null;
    }, 30_000).catch(() => null);
    check("reading every chat asks first outside the dream", dreamAsked !== null, JSON.stringify(dreamAsked).slice(0, 200));
    if (dreamAsked) await fetch(`${engine}/api/session/${todoChat}/permission/${text(dreamAsked.id)}/reply`, { method: "POST", headers: owner, body: JSON.stringify({ decision: "reject", reply: "reject" }) });
    await log.flush();
  } catch (error) {
    // A timeout is a failure too: show the server's side of it.
    failures += 1;
    console.log(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    server?.kill("SIGTERM");
    litellm?.server.close();
    await new Promise((done) => setTimeout(done, 1000));
    await log.flush();
    if (failures > 0) {
      const lines = (await Bun.file(logPath).text().catch(() => "")).trimEnd().split("\n");
      console.log(`--- last ${Math.min(lines.length, 80)} lines of the server log ---\n${lines.slice(-80).join("\n")}`);
    }
    // Gone after every run, also a failed one (G104); BONZAIWORK_E2E_KEEP=1 keeps it.
    if (KEEP) console.log(`kept ${root} for inspection (server log: ${logPath})`);
    else {
      await rm(root, { recursive: true, force: true, maxRetries: 5 });
      if (failures > 0) console.log(`removed ${root}; run with BONZAIWORK_E2E_KEEP=1 to keep it`);
    }
  }
  console.log(failures === 0 ? "e2e passed" : `e2e failed: ${failures} check(s)`);
  process.exit(failures === 0 ? 0 : 1);
}

await main();
