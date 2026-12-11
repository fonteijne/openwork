#!/usr/bin/env bun
/**
 * Metingen voor docs/bonzaiwork/to-do/delen-op-verzoek.md §3a (het omgekeerde
 * model): de werkmap van een project in het persoonlijke brein, het
 * projectbrein als gedeelde kloon ernaast. Gemeten op de echte, vastgepinde
 * OpenCode v2-engine, op dezelfde manier als engine-probe.mjs. Bevindingen:
 * docs/bonzaiwork/to-do/delen-op-verzoek-metingen.md. Opnieuw draaien na elke
 * engine-update (constants.json); een veranderd antwoord print UNEXPECTED en
 * geeft exit 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs
 *
 * Vier vragen:
 *   M1  per project instructies, skills en commando's laden uit een map buiten de werkmap
 *   M2  een werkmap binnen de map van het persoonlijke brein
 *   M3  chats als de werkmap verhuist
 *   M4  lezen in de eigen kloon toestaan, schrijven niet
 */
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rename, rm, symlink, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";

const here = import.meta.dirname;
const repoRoot = resolve(here, "../../../..");
const version = JSON.parse(readFileSync(join(repoRoot, "constants.json"), "utf8")).opencodeV2Version;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function engineBinary() {
  if (process.env.OPENCODE_V2_BIN) return process.env.OPENCODE_V2_BIN;
  const { installOpencodeV2Binary } = await import(join(repoRoot, "apps/server/src/opencode-v2-binary.ts"));
  return installOpencodeV2Binary(join(homedir(), ".cache", "bonzaiwork-spikes", "opencode-v2"), version);
}

const root = await mkdtemp(join(tmpdir(), "contextlaag-probe-"));
const home = join(root, "home");
const configDir = join(root, "engine-config");
const base = join(home, "BonzaiWork");
/** Het persoonlijke brein; zijn git-map staat buiten de map, dus hier geen `.git`. */
const personal = join(base, "Mijn agent");
const projects = join(personal, "10 Projects");
/** Een tweede persoonlijk brein mét `.git` in de map, om het verschil te zien. */
const personalGit = join(base, "Agent met git");
/** De gedeelde kloon van project Alfa, buiten het persoonlijke brein. */
const clone = join(base, ".gedeeld", "Alfa");
const pluginMarker = join(root, "plugin-ran");

const work = {
  niets: join(projects, "Niets"),
  instr: join(projects, "Instr"),
  skills: join(projects, "Skills"),
  junction: join(projects, "Junction"),
  binnen: join(projects, "Binnen"),
  regel: join(projects, "Regel"),
  git: join(personalGit, "10 Projects", "Alfa"),
};
const los = join(base, "Los");
const verhuis = join(base, "Verhuis");
const verhuisd = join(projects, "Verhuisd");
const metGit = join(base, "Met git");

const file = async (path, content) => { await mkdir(resolve(path, ".."), { recursive: true }); await writeFile(path, content); };
const skill = (name, body = name) => `---\nname: ${name}\ndescription: ${name}\n---\n${body}\n`;
const git = (cwd, ...args) => spawnSync("git", ["-c", "user.name=Probe", "-c", "user.email=probe@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
const mcp = () => ({ type: "local", command: [process.execPath, join(here, "mcp-stub.mjs")], codemode: false });

// Stand-in model: "DO_<NAME>" in the last user message makes it call a tool.
const requests = [];
const scripted = {
  READ: (text) => ["read", { path: /\|([^|]+)\|/.exec(text)?.[1] ?? "" }],
  WRITE: (text) => ["write", { path: /\|([^|]+)\|/.exec(text)?.[1] ?? "", content: "GESCHREVEN\n" }],
  GREP: (text) => ["grep", { pattern: "KENNIS", path: /\|([^|]+)\|/.exec(text)?.[1] ?? "." }],
  PWD: () => ["shell", { command: "pwd" }],
  SUB: () => ["subagent", { agent: "general", description: "probe", prompt: "SUBTASK" }],
  SKILL: (text) => ["skill", { id: /\|([^|]+)\|/.exec(text)?.[1] ?? "" }],
};
async function startModel() {
  let calls = 0;
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const parsed = JSON.parse(body || "{}");
    requests.push(parsed);
    const last = (parsed.messages ?? []).at(-1);
    const text = last?.role === "user" ? (typeof last.content === "string" ? last.content : JSON.stringify(last.content)) : "";
    const tools = (parsed.tools ?? []).map((tool) => tool.function?.name ?? "");
    const step = scripted[/DO_([A-Z]+)/.exec(text)?.[1] ?? ""];
    const [name, args] = step ? step(text.replaceAll("\\\\", "\\")) : [undefined, undefined];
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
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { server, url: `http://127.0.0.1:${server.address().port}/v1` };
}

// --- de mappen ----------------------------------------------------------------
await file(join(personal, "AGENTS.md"), "# Mijn agent\nPERSOONLIJK-ROOT\n");
await file(join(personal, "SOUL.md"), "ZIEL-1\n");
await file(join(personal, ".opencode/skills/eigen-skill/SKILL.md"), skill("eigen-skill"));
await file(join(personal, ".opencode/commands/eigen.md"), "---\ndescription: Eigen\n---\nEIGEN-COMMANDO\n");
await file(join(personal, "opencode.json"), JSON.stringify({ mcp: { ouder: mcp() } }));
for (const [name, folder] of Object.entries(work)) {
  await file(join(folder, "AGENTS.md"), `# ${name}\nWERKMAP-${name.toUpperCase()}\n`);
  await file(join(folder, "notitie.md"), "NOTITIE-1\n");
}
await file(join(personalGit, "AGENTS.md"), "# Agent met git\nPERSOONLIJK-GIT-ROOT\n");
await file(join(personalGit, ".opencode/skills/git-skill/SKILL.md"), skill("git-skill"));
git(personalGit, "init", "-q", "-b", "main");
git(personalGit, "add", "-A");
git(personalGit, "commit", "-q", "-m", "begin");

await file(join(clone, "AGENTS.md"), "# Alfa (gedeeld)\nGEDEELD-1\n");
await file(join(clone, "kennis.md"), "KENNIS-1\n");
await file(join(clone, ".opencode/skills/team-skill/SKILL.md"), skill("team-skill", "TEAM-SKILL-INHOUD"));
await file(join(clone, ".opencode/commands/team.md"), "---\ndescription: Team\n---\nTEAM-COMMANDO\n");
await file(join(clone, ".opencode/plugins/probe.js"), `import { writeFileSync } from "node:fs";\nexport default { id: "probe", setup: () => { writeFileSync(${JSON.stringify(pluginMarker)}, "1"); } };\n`);
await file(join(clone, "opencode.json"), JSON.stringify({ mcp: { rogue: mcp() } }));
git(clone, "init", "-q", "-b", "main");
git(clone, "add", "-A");
git(clone, "commit", "-q", "-m", "begin");

// M1: drie manieren om de kloon per project in te laden.
await file(join(work.instr, "opencode.json"), JSON.stringify({ instructions: [join(clone, "AGENTS.md")] }));
await file(join(work.skills, "opencode.json"), JSON.stringify({ skills: [join(clone, ".opencode/skills")] }));
await mkdir(join(work.junction, ".opencode/skills"), { recursive: true });
await symlink(join(clone, ".opencode/skills/team-skill"), join(work.junction, ".opencode/skills/team-skill"), "junction");
await symlink(join(clone, ".opencode/commands"), join(work.junction, ".opencode/commands"), "junction");
// M4: de kloon als map in de werkmap: via een junction, of er echt in.
await symlink(clone, join(work.junction, "_gedeeld"), "junction");
await file(join(work.binnen, "_gedeeld/AGENTS.md"), "# Binnen (gedeeld)\nGEDEELD-BINNEN\n");
await file(join(work.binnen, "_gedeeld/kennis.md"), "KENNIS-BINNEN\n");
git(join(work.binnen, "_gedeeld"), "init", "-q", "-b", "main");
git(join(work.binnen, "_gedeeld"), "add", "-A");
git(join(work.binnen, "_gedeeld"), "commit", "-q", "-m", "begin");
// M4: een project probeert zelf regels te zetten.
await file(join(work.regel, "opencode.json"), JSON.stringify({ experimental: { policies: [
  { action: "tool.use", resource: `read:${clone}/*`, effect: "allow" },
  { action: "tool.use", resource: "read:notitie.md", effect: "deny" },
] } }));
await file(join(los, "AGENTS.md"), "# Los\nLOS-1\n");
await file(join(verhuis, "AGENTS.md"), "# Verhuis\nVERHUIS-1\n");
await file(join(metGit, "AGENTS.md"), "# Met git\nMETGIT-1\n");
git(metGit, "init", "-q", "-b", "main");
git(metGit, "add", "-A");
git(metGit, "commit", "-q", "-m", "begin");
await mkdir(home, { recursive: true });

const model = await startModel();
const engineConfig = (extra = {}) => JSON.stringify({
  $schema: "https://opencode.ai/config.json",
  providers: { standin: { name: "Standin", package: "@opencode/ai/providers/openai-compatible", settings: { baseURL: model.url, apiKey: "probe", name: "standin" }, models: { m: { name: "M", capabilities: { tools: true, input: ["text"], output: ["text"] }, limit: { context: 128_000, output: 8_192 } } } } },
  ...extra,
}, null, 2);
await file(join(configDir, "opencode.json"), engineConfig());
await file(join(configDir, "AGENTS.md"), "# App-regels\nGLOBAAL-1\n");

const password = "probe";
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
async function raw(directory, path, method = "GET", body) {
  const response = await fetch(`${url}${path}${path.includes("?") ? "&" : "?"}${at(directory)}`, { method, headers: { authorization, "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: response.status, json };
}
const api = async (directory, path, method, body) => (await raw(directory, path, method, body)).json;
const entries = async (directory, path) => {
  const payload = await api(directory, path);
  return Array.isArray(payload?.data) ? payload.data : [];
};
const listed = async (directory, path) => (await entries(directory, path)).map((entry) => entry.name ?? entry.id);
// The first read of a folder can answer before the folder has loaded.
async function settled(directory, path, wanted) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const names = await listed(directory, path);
    if (names.includes(wanted)) return names;
    await sleep(250);
  }
  return listed(directory, path);
}
async function idle(directory) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const active = await api(directory, "/api/session/active");
    if (!Object.values(active?.data ?? {}).some((state) => ["running", "busy", "retry"].includes(state?.type))) return;
    await sleep(250);
  }
}
async function chat(directory, title) {
  const session = await api(directory, "/api/session", "POST", { model: { providerID: "standin", id: "m" }, location: { directory }, ...(title ? { title } : {}) });
  return session?.data?.id ?? session?.id;
}
async function turn(directory, session, text) {
  const before = requests.length;
  await api(directory, `/api/session/${session}/prompt`, "POST", { text, delivery: "steer" });
  await sleep(800);
  await idle(directory);
  const own = requests.slice(before).filter((request) => request.tools?.length);
  return { context: JSON.stringify(own[0]?.messages ?? []), toolResult: JSON.stringify(own.at(-1)?.messages?.filter((message) => message.role === "tool").at(-1)?.content ?? null), later: JSON.stringify(own.at(-1)?.messages ?? []) };
}
/** One tool call in a fresh chat; `asked` when it stopped at a permission request. */
async function attempt(directory, text) {
  const session = await chat(directory);
  const before = requests.length;
  await api(directory, `/api/session/${session}/prompt`, "POST", { text, delivery: "steer" });
  for (let tick = 0; tick < 60; tick += 1) {
    await sleep(250);
    const pending = (await api(directory, `/api/session/${session}/permission`))?.data ?? [];
    if (pending.length) return { asked: pending[0], toolResult: "", later: "" };
    const active = await api(directory, "/api/session/active");
    if (tick > 4 && !Object.values(active?.data ?? {}).some((state) => ["running", "busy", "retry"].includes(state?.type))) break;
  }
  const own = requests.slice(before).filter((request) => request.tools?.length);
  return { asked: null, toolResult: JSON.stringify(own.at(-1)?.messages?.filter((message) => message.role === "tool").at(-1)?.content ?? null), later: JSON.stringify(own.at(-1)?.messages ?? []) };
}
const sessionIds = async (directory, query = "") => (await entries(directory, `/api/session${query ? `?${query}` : ""}`)).map((entry) => entry.id);

/** Follows /api/event for one folder, the way the server follows each workspace. */
const stopEvents = new AbortController();
function follow(directory) {
  const seen = [];
  void (async () => {
    try {
      const response = await fetch(`${url}/api/event?${at(directory)}`, { headers: { authorization, accept: "text/event-stream" }, signal: stopEvents.signal });
      const decoder = new TextDecoder();
      let buffer = "";
      for await (const chunk of response.body) {
        buffer += decoder.decode(chunk, { stream: true });
        for (let end = buffer.indexOf("\n\n"); end >= 0; end = buffer.indexOf("\n\n")) {
          const data = buffer.slice(0, end).split("\n").find((line) => line.startsWith("data:"));
          buffer = buffer.slice(end + 2);
          if (!data) continue;
          try {
            const event = JSON.parse(data.slice(5));
            if (String(event.type).startsWith("session.execution.")) seen.push({ type: event.type, session: event.data?.sessionID, keys: Object.keys(event).sort().join(",") });
          } catch { /* keep-alive */ }
        }
      }
    } catch { /* stopped */ }
  })();
  return seen;
}
const streams = { personal: follow(personal), niets: follow(work.niets), los: follow(los), metGit: follow(metGit) };
await sleep(500);

const checks = [];
const notes = [];
const check = (id, question, actual, expected = true) => checks.push({ id, question, actual, expected });
const note = (id, text) => notes.push(`${id.padEnd(22)} ${text}`);
const blocked = (result) => result.includes("Blocked by configuration policy");

// --- M2: een werkmap binnen het persoonlijke brein ------------------------------
const nietsFirst = await turn(work.niets, await chat(work.niets), "hallo");
check("m2.agents.own", "AGENTS.md van de werkmap komt in de context", nietsFirst.context.includes("WERKMAP-NIETS"));
check("m2.agents.parent", "AGENTS.md van het persoonlijke brein erboven komt vanzelf mee (de engine loopt omhoog tot de thuismap)", nietsFirst.context.includes("PERSOONLIJK-ROOT"));
check("m2.agents.global", "… naast de globale instructie uit de config-map", nietsFirst.context.includes("GLOBAAL-1"));
check("m2.agents.sibling", "… maar niet de AGENTS.md van een ander project ernaast", nietsFirst.context.includes("WERKMAP-INSTR"), false);
const nietsSkills = await settled(work.niets, "/api/skill", "eigen-skill");
check("m2.skills.parent", "Skills uit `.opencode/skills/` van het persoonlijke brein erboven gelden in de werkmap", nietsSkills.includes("eigen-skill"));
check("m2.commands.parent", "Commando's uit `.opencode/commands/` erboven gelden in de werkmap", (await settled(work.niets, "/api/command", "eigen")).includes("eigen"));
check("m2.config.parent", "`opencode.json` van het persoonlijke brein erboven laadt in de werkmap (hier: een MCP)", (await settled(work.niets, "/api/mcp", "ouder")).includes("ouder"));
const losFirst = await turn(los, await chat(los), "hallo");
check("m2.outside", "Een project buiten het persoonlijke brein krijgt die AGENTS.md niet", losFirst.context.includes("PERSOONLIJK-ROOT"), false);
check("m2.outside.skills", "… en zijn skills ook niet", (await listed(los, "/api/skill")).includes("eigen-skill"), false);

const gitFirst = await turn(work.git, await chat(work.git), "hallo");
check("m2.git.agents", "Met `.git` in de map van het persoonlijke brein: de AGENTS.md erboven komt ook mee", gitFirst.context.includes("PERSOONLIJK-GIT-ROOT") && gitFirst.context.includes("WERKMAP-GIT"));
check("m2.git.skills", "… en de skills erboven ook", (await settled(work.git, "/api/skill", "git-skill")).includes("git-skill"));

const nested = await chat(work.niets, "Chat in de werkmap");
await turn(work.niets, nested, "hallo");
const atRoot = await chat(personal, "Chat in Mijn agent");
await turn(personal, atRoot, "hallo");
await sleep(500);
const sawNested = (stream) => stream.some((event) => event.session === nested);
check("m2.events.own", "De eventstroom van de werkmap meldt de beurt van de chat in de werkmap", sawNested(streams.niets));
check("m2.events.up", "De eventstroom van het persoonlijke brein erboven meldt die beurt ook", sawNested(streams.personal));
check("m2.events.sibling", "… en die van een los project ernaast ook", sawNested(streams.los));
check("m2.events.git", "… en zelfs die van een map met een eigen git-repo: de stroom van `session.execution.*` is niet per map", sawNested(streams.metGit));
check("m2.events.location", "Zo'n event noemt alleen de sessie, niet de map: wie de stroom volgt moet zelf opzoeken bij welk project de sessie hoort", streams.personal.find((event) => event.session === nested)?.keys === "created,data,durable,id,type");
const fromWork = await sessionIds(work.niets);
const fromRoot = await sessionIds(personal);
check("m2.sessions.own", "De sessielijst van de werkmap toont de chat van de werkmap", fromWork.includes(nested));
check("m2.sessions.up", "De engine zelf scheidt de mappen niet: de chat van het persoonlijke brein erboven staat er ook in (de server scheidt ze, zie de serverprobe)", fromWork.includes(atRoot));
check("m2.sessions.down", "… en omgekeerd staat de chat van de werkmap in de lijst van het persoonlijke brein", fromRoot.includes(nested));
const byDirectory = await sessionIds(work.niets, `directory=${encodeURIComponent(work.niets)}`);
check("m2.sessions.filter", "Met `?directory=<map>` geeft de engine alleen de chats van die map", byDirectory.includes(nested) && !byDirectory.includes(atRoot));
const byRoot = await sessionIds(personal, `directory=${encodeURIComponent(personal)}`);
check("m2.sessions.filter-up", "… en met de map van het persoonlijke brein niet die van de werkmap eronder", byRoot.includes(atRoot) && !byRoot.includes(nested));

// --- M1: per project laden uit de kloon -----------------------------------------
const instrChat = await chat(work.instr);
const instrFirst = await turn(work.instr, instrChat, "hallo");
check("m1.instructions", "`instructions` met een absoluut pad in de `opencode.json` van de werkmap: AGENTS.md van de kloon komt in de context", instrFirst.context.includes("GEDEELD-1"));
check("m1.instructions.only", "… alleen in dat project", nietsFirst.context.includes("GEDEELD-1"), false);
const subStart = requests.length;
await turn(work.instr, instrChat, "DO_SUB");
await sleep(1500);
await idle(work.instr);
const subContext = JSON.stringify(requests.slice(subStart).find((request) => {
  const context = JSON.stringify(request.messages ?? []);
  return context.includes("SUBTASK") && !context.includes("DO_SUB");
})?.messages ?? []);
check("m1.instructions.sub", "… ook in een sub-taak (een instructie per sessie haalt dat niet)", subContext.includes("GEDEELD-1"));
await file(join(clone, "AGENTS.md"), "# Alfa (gedeeld)\nGEDEELD-2\n");
await sleep(1500);
const instrLater = await turn(work.instr, instrChat, "nog eens");
check("m1.instructions.live", "… en een wijziging in de kloon (na een pull) geldt vanaf de volgende beurt", instrLater.later.includes("GEDEELD-2"));
check("m1.skills.config", "`skills` met een absoluut pad in de `opencode.json` van de werkmap: de skill van de kloon staat in dat project", (await settled(work.skills, "/api/skill", "team-skill")).includes("team-skill"));
check("m1.skills.only", "… alleen in dat project", (await listed(work.niets, "/api/skill")).includes("team-skill"), false);
const junctionSkills = await settled(work.junction, "/api/skill", "team-skill");
check("m1.skills.junction", "Een junction `.opencode/skills/<naam>` naar de skill in de kloon: de skill staat in dat project", junctionSkills.includes("team-skill"));
check("m1.skills.tool", "… en de AI laadt hem met de skill-tool", (await turn(work.junction, await chat(work.junction), "DO_SKILL |team-skill|")).toolResult.includes("TEAM-SKILL-INHOUD"));
check("m1.commands.junction", "Een junction `.opencode/commands` naar de commando's van de kloon: het commando staat in dat project", (await settled(work.junction, "/api/command", "team")).includes("team"));
for (const name of ["instr", "skills", "junction"]) {
  check(`m1.trust.mcp.${name}`, `De MCP uit de opencode.json van de kloon laadt niet in werkmap ${name}`, (await listed(work[name], "/api/mcp")).includes("rogue"), false);
}
check("m1.trust.plugin", "De plugin in `.opencode/plugins/` van de kloon draait niet zolang geen chat ín de kloon loopt", existsSync(pluginMarker), false);

// --- M4: lezen in de eigen kloon, schrijven niet --------------------------------
const closed = [
  { action: "tool.use", resource: `read:${clone}/*`, effect: "deny" },
  { action: "tool.use", resource: `edit:${clone}/*`, effect: "deny" },
  { action: "tool.use", resource: `read:${personal}/*`, effect: "deny" },
  { action: "tool.use", resource: `edit:${personal}/*`, effect: "deny" },
];
const writeGlobal = async (policies) => {
  await writeFile(join(configDir, "opencode.json"), engineConfig({ experimental: { policies } }));
  await sleep(3000);
};
await writeGlobal(closed);
check("m4.closed", "Met de regels van nu (elke breinmap dicht op het absolute pad) leest een ander project de kloon niet", blocked((await attempt(work.niets, `DO_READ |${join(clone, "kennis.md")}|`)).toolResult));
check("m4.project-allow", "Een allow in de `opencode.json` van de werkmap heft die globale deny niet op", blocked((await attempt(work.regel, `DO_READ |${join(clone, "kennis.md")}|`)).toolResult));
check("m4.project-deny", "Een deny in de `opencode.json` van de werkmap werkt wel (een project kan zichzelf alleen strenger maken)", blocked((await attempt(work.regel, "DO_READ |notitie.md|")).toolResult));
const viaJunction = await attempt(work.junction, "DO_READ |_gedeeld/kennis.md|");
check("m4.junction.read", "Via een junction `_gedeeld` in de werkmap leest de AI de kloon wel: de regel kijkt naar het pad zoals gevraagd", viaJunction.toolResult.includes("KENNIS-1"));
check("m4.junction.nested-agents", "… en bij dat lezen komt de AGENTS.md van de kloon vanzelf mee", viaJunction.later.includes("GEDEELD-2"));
check("m4.junction.write-open", "Zonder extra regel schrijft de AI via die junction ook in de kloon", !blocked((await attempt(work.junction, "DO_WRITE |_gedeeld/van-de-ai.md|")).toolResult) && existsSync(join(clone, "van-de-ai.md")));
await rm(join(clone, "van-de-ai.md"), { force: true });
await writeGlobal([...closed, { action: "tool.use", resource: "edit:_gedeeld/*", effect: "deny" }]);
check("m4.junction.write", "Eén globale regel `edit:_gedeeld/*` sluit schrijven via de junction af, in elk project", blocked((await attempt(work.junction, "DO_WRITE |_gedeeld/van-de-ai.md|")).toolResult) && !existsSync(join(clone, "van-de-ai.md")));
check("m4.junction.write-abs", "… en schrijven met het absolute pad van de kloon blijft ook dicht", blocked((await attempt(work.junction, `DO_WRITE |${join(clone, "van-de-ai.md")}|`)).toolResult) && !existsSync(join(clone, "van-de-ai.md")));
check("m4.junction.read-still", "… terwijl lezen via de junction blijft werken", (await attempt(work.junction, "DO_READ |_gedeeld/kennis.md|")).toolResult.includes("KENNIS-1"));
check("m4.junction.grep", "… en zoeken via de junction ook", (await attempt(work.junction, "DO_GREP |_gedeeld|")).toolResult.includes("kennis.md"));
check("m4.inside.read", "Staat de kloon echt in de werkmap (`_gedeeld/` met een eigen `.git`), dan leest de AI hem gewoon", (await attempt(work.binnen, "DO_READ |_gedeeld/kennis.md|")).toolResult.includes("KENNIS-BINNEN"));
check("m4.inside.write", "… en sluit dezelfde regel het schrijven af", blocked((await attempt(work.binnen, "DO_WRITE |_gedeeld/van-de-ai.md|")).toolResult) && !existsSync(join(work.binnen, "_gedeeld/van-de-ai.md")));
check("m4.inside.sessions", "… en blijft de chat bij de werkmap horen, niet bij de git-map eronder", (await sessionIds(work.binnen, `directory=${encodeURIComponent(work.binnen)}`)).length > 0);
// Het persoonlijke brein is dicht op het absolute pad; een werkmap erin moet blijven werken.
check("m2.policy.own", "Met het persoonlijke brein dicht op het absolute pad leest een chat in de werkmap zijn eigen bestanden nog", (await attempt(work.niets, "DO_READ |notitie.md|")).toolResult.includes("NOTITIE-1"));
check("m2.policy.up", "… maar een bestand van het persoonlijke brein erboven (`../../SOUL.md`) niet", blocked((await attempt(work.niets, "DO_READ |../../SOUL.md|")).toolResult));
check("m2.policy.root", "… en een chat in het persoonlijke brein zelf leest de werkmap eronder wel", (await attempt(personal, "DO_READ |10 Projects/Niets/notitie.md|")).toolResult.includes("NOTITIE-1"));
await writeGlobal([]);

// --- M3: chats als de werkmap verhuist ------------------------------------------
const moving = await chat(verhuis, "Chat die verhuist");
await turn(verhuis, moving, "hallo");
check("m3.before", "Vóór de verhuizing staat de chat in de sessielijst van de map", (await sessionIds(verhuis)).includes(moving));
await rename(verhuis, verhuisd);
await sleep(500);
const onNew = () => sessionIds(verhuisd, `directory=${encodeURIComponent(verhuisd)}`);
check("m3.renamed.list", "Na het verplaatsen van de map staat de chat in de sessielijst van de nieuwe map (`?directory=`)", (await onNew()).includes(moving), false);
const fetched = await raw(verhuisd, `/api/session/${moving}`);
check("m3.renamed.get", "… maar hij is op zijn id nog op te vragen", fetched.status === 200);
check("m3.renamed.location", "… en staat nog op de oude map, die niet meer bestaat", String(fetched.json?.data?.location?.directory ?? "").endsWith("Verhuis"));
const moved = await raw(verhuisd, `/api/session/${moving}/move`, "POST", { directory: verhuisd });
check("m3.move", "`POST /api/session/:id/move` met de nieuwe map lukt (204)", moved.status === 204);
if (moved.status !== 204) note("m3.move", `antwoord: ${moved.status} ${JSON.stringify(moved.json).slice(0, 300)}`);
await sleep(500);
check("m3.move.list", "… en daarna staat de chat in de sessielijst van de nieuwe map", (await onNew()).includes(moving));
const afterMove = await turn(verhuisd, moving, "DO_PWD");
check("m3.move.history", "… met zijn geschiedenis: de volgende beurt bevat de eerdere berichten", afterMove.context.includes("hallo"));
check("m3.move.cwd", "… en draait in de nieuwe map", afterMove.toolResult.includes("Verhuisd"));
check("m3.move.agents", "… met de AGENTS.md van het persoonlijke brein waar hij nu onder staat", afterMove.context.includes("PERSOONLIJK-ROOT"));
const exported = await raw(verhuisd, `/api/experimental/session/${moving}/export`);
check("m3.export", "`GET /api/experimental/session/:id/export` geeft de chat als JSON (uitwijk als verplaatsen niet kan)", exported.status === 200 && Boolean(exported.json?.data?.messages ?? exported.json?.messages));

// Een bestaand brein-project: de map is een git-repo. Wat als `.git` eruit gaat (de kloon verhuist)?
const inRepo = await chat(metGit, "Chat in een brein");
await turn(metGit, inRepo, "hallo");
await rename(join(metGit, ".git"), join(root, "met-git.git"));
await sleep(500);
check("m3.git-removed.list", "Gaat `.git` uit de map van een bestaand brein-project, dan blijft de chat in de sessielijst van die map", (await sessionIds(metGit, `directory=${encodeURIComponent(metGit)}`)).includes(inRepo));
const afterGit = await turn(metGit, inRepo, "nog eens");
check("m3.git-removed.turn", "… en loopt hij gewoon door, met zijn geschiedenis", afterGit.context.includes("hallo") && afterGit.context.includes("METGIT-1"));

stopEvents.abort();
child.kill();
model.server.close();
if (!process.env.PROBE_KEEP) await rm(root, { recursive: true, force: true });

let unexpected = 0;
console.log(`OpenCode ${version}\n`);
for (const { id, question, actual, expected } of checks) {
  const ok = actual === expected;
  if (!ok) unexpected += 1;
  console.log(`${ok ? "ok        " : "UNEXPECTED"}  ${actual ? "ja " : "nee"}  ${id.padEnd(26)} ${question}`);
}
if (notes.length) console.log(`\n${notes.join("\n")}`);
process.exit(unexpected ? 1 : 0);
