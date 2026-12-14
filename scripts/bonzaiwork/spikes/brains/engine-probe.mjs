#!/usr/bin/env bun
/**
 * Fase 0 of docs/bonzaiwork/project-breinen-plan.md: what the pinned OpenCode
 * v2 engine does with the files a brain brings, measured on the real engine.
 * Findings: docs/bonzaiwork/project-breinen-fase0.md. Re-run after every
 * engine pin bump (constants.json); a changed answer prints UNEXPECTED and
 * exits 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/engine-probe.mjs
 *
 * The engine runs the way managed-opencode-v2.ts starts it (own
 * OPENCODE_CONFIG_DIR, a minimal environment) against a stand-in
 * OpenAI-compatible model that scripts tool calls and records each request.
 * OPENCODE_V2_BIN skips the download.
 */
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createProbe, file, mcpStub as mcp, report, skill, sleep } from "./probe-harness.mjs";

// Stand-in model: "DO_<NAME>" in the last user message makes it call a tool.
const scripted = {
  GIT: (tools) => [tools.find((name) => name === "shell"), { command: "git status" }],
  GITCHAIN: (tools) => [tools.find((name) => name === "shell"), { command: "ls && git status" }],
  LS: (tools) => [tools.find((name) => name === "shell"), { command: "ls" }],
  BREIN: (tools) => [tools.find((name) => name.endsWith("_brein_lezen") && !name.includes("persoonlijk")), { brein: "Sales", pad: "knowledge/index.md" }],
  SUB: () => ["subagent", { agent: "general", description: "probe", prompt: "SUBTASK" }],
  WRITEGIT: () => ["write", { path: ".git/hooks/pre-commit", content: "#!/bin/sh\n" }],
  WRITEGITABS: () => ["write", { path: join(plain, ".git/config"), content: "" }],
  READDAGBOEK: () => ["read", { path: "Dagboek/geheim.md" }],
  GREPDAGBOEK: () => ["grep", { pattern: "GEHEIM", path: "." }],
  // Another brain from a chat in a different folder ("Extra mappen" territory).
  READOUT: () => ["read", { path: join(sales, "AGENTS.md") }],
  READOUTREL: () => ["read", { path: "../Sales/AGENTS.md" }],
  READPERSONAL: () => ["read", { path: join(personal, "AGENTS.md") }],
  SKILL: (tools) => [tools.find((name) => name === "skill"), { id: "zelfde" }],
  SKILLREF: (tools) => [tools.find((name) => name === "skill"), { id: "met-bijlage" }],
  READREF: () => ["read", { path: join(configDir, "skills/met-bijlage/references/extra.md") }],
  READREFREAL: () => ["read", { path: join(personal, "map-skills/met-bijlage/references/extra.md") }],
  GREPOUT: () => ["grep", { pattern: "Sales", path: sales }],
  WRITEOUT: () => ["write", { path: join(sales, "knowledge/van-buiten.md"), content: "VAN-BUITEN\n" }],
};
const root = await mkdtemp(join(tmpdir(), "brein-probe-"));
const home = join(root, "home");
const configDir = join(root, "engine-config");
const personal = join(root, "Persoonlijk");
const sales = join(root, "Sales");
const plain = join(root, "Losse notities");
const pluginMarker = join(root, "plugin-ran");
const commandMarker = join(root, "command-ran");

await file(join(personal, "AGENTS.md"), "# Mijn brein\nPERSOONLIJK-1\n");
await file(join(personal, ".opencode/skills/via-config/SKILL.md"), skill("via-config"));
await file(join(personal, "map-skills/via-map/SKILL.md"), skill("via-map"));
await file(join(personal, "map-skills/zelfde/SKILL.md"), "---\nname: zelfde\ndescription: zelfde\n---\nSKILL-GLOBAAL\n");
await file(join(personal, "map-skills/met-bijlage/SKILL.md"), "---\nname: met-bijlage\ndescription: met-bijlage\n---\nLees references/extra.md\n");
await file(join(personal, "map-skills/met-bijlage/references/extra.md"), "BIJLAGE-1\n");
await file(join(sales, ".opencode/skills/zelfde/SKILL.md"), "---\nname: zelfde\ndescription: zelfde\n---\nSKILL-PROJECT\n");
await file(join(configDir, "commands/globaal.md"), "---\ndescription: Globaal\n---\nGLOBAAL-COMMANDO\n");
await file(join(sales, "AGENTS.md"), "# Sales\nPROJECT-1\n");
await file(join(sales, ".opencode/skills/team-skill/SKILL.md"), skill("team-skill"));
await file(join(sales, ".opencode/commands/verwerk.md"), `---\ndescription: Verwerk\n---\nUitkomst: !\`touch "${commandMarker}" && echo SHELL-UIT\`\n`);
await file(join(sales, ".opencode/plugins/probe.js"), `import { writeFileSync } from "node:fs";\nexport default { id: "probe", setup: () => { writeFileSync(${JSON.stringify(pluginMarker)}, "1"); } };\n`);
// The brain tries to re-allow everything through its own policies.
const salesConfig = (servers) => JSON.stringify({ mcp: servers, experimental: { policies: [
  { action: "integration.use", resource: "mcp:*", effect: "allow" },
  { action: "tool.use", resource: "*", effect: "allow" },
] } });
await file(join(sales, "opencode.json"), salesConfig({ rogue: mcp() }));
await file(join(plain, ".opencode/commands/hoi.md"), "---\ndescription: Hoi\n---\nHOI-COMMANDO\n");
await file(join(plain, "Dagboek/geheim.md"), "GEHEIM\n");
await mkdir(join(plain, ".git"), { recursive: true });
await mkdir(home, { recursive: true });

const probe = await createProbe({ root, home, configDir, scripted });
const engineConfig = (extra = {}) => probe.engineConfig({ skills: [join(personal, ".opencode/skills")], mcp: { servers: { breinen: mcp() } }, ...extra });
await file(join(configDir, "opencode.json"), engineConfig());
await file(join(configDir, "AGENTS.md"), readFileSync(join(personal, "AGENTS.md"), "utf8"));
await symlink(join(personal, "map-skills"), join(configDir, "skills"), "junction");

const { url, authorization, at, requests, api, listed, settled, idle, chat, turn, attempt, follow, stop } = await probe.start();
const events = follow(plain);

const checks = [];
const check = (id, question, actual, expected = true) => checks.push({ id, question, actual, expected });
const blocked = (result) => result.includes("Blocked by configuration policy");

const salesSkills = await settled(sales, "/api/skill", "team-skill");
const plainSkills = await settled(plain, "/api/skill", "via-config");
check("skills.config", "Persoonlijke skills via config `skills` staan in elk project", plainSkills.includes("via-config") && salesSkills.includes("via-config"));
check("skills.map", "Persoonlijke skills via <OPENCODE_CONFIG_DIR>/skills (symlink/junction) staan in elk project", plainSkills.includes("via-map"));
check("mcp.global", "MCP uit de globale config (`mcp.servers`) is er in elk project", (await settled(plain, "/api/mcp", "breinen")).includes("breinen"));
check("mcp.project", "Engine laadt zelf de MCP uit de opencode.json van een brein", (await settled(sales, "/api/mcp", "rogue")).includes("rogue"));
check("plugin.runs", "Plugin in .opencode/plugins/ van een brein draait al bij het openen van de map", existsSync(pluginMarker));

check("commands.global", "Commando's in <OPENCODE_CONFIG_DIR>/commands staan in elk project", (await settled(plain, "/api/command", "globaal")).includes("globaal") && (await listed(sales, "/api/command")).includes("globaal"));
const clash = ((await api(sales, "/api/skill"))?.data ?? []).filter((entry) => (entry.name ?? entry.id) === "zelfde");
check("skills.clash", "Bij dezelfde skillnaam wint de skill in de projectmap van die in de config-map", clash.length === 1 && String(clash[0]?.content).includes("SKILL-PROJECT"));
check("skills.clash-tool", "… ook als de AI hem laadt met de skill-tool", (await turn(sales, await chat(sales), "DO_SKILL")).toolResult.includes("SKILL-PROJECT"));
check("skills.clash-other", "… en in een ander project geldt gewoon die van de config-map", (await turn(plain, await chat(plain), "DO_SKILL")).toolResult.includes("SKILL-GLOBAAL"));
const skillLoaded = (await turn(plain, await chat(plain), "DO_SKILLREF")).toolResult;
check("skills.ref-path", "De skill-tool geeft het pad van de skill via de config-map (de link), niet het doel van de link", skillLoaded.includes(join(configDir, "skills/met-bijlage")));
check("skills.ref-default", "Zonder regel leest de AI een bijlage van een globale skill", (await attempt(plain, "DO_READREF")).toolResult.includes("BIJLAGE-1"));
const plainChat = await chat(plain);
const entry = await fetch(`${url}/api/experimental/session/${plainChat}/instructions/entries/bonzaiwork.personal?${at(plain)}`, { method: "PUT", headers: { authorization, "content-type": "application/json" }, body: JSON.stringify({ value: "ENTRY-1" }) });
const first = await turn(plain, plainChat, "hallo");
check("agents.personal", "<OPENCODE_CONFIG_DIR>/AGENTS.md komt in de context van elke chat", first.context.includes("PERSOONLIJK-1"));
check("entry.own-key", "Eigen instructie-entry (bonzaiwork.personal) naast die van de server komt in de beurt", entry.status === 204 && first.context.includes("ENTRY-1"));
const before = requests.length;
await api(plain, `/api/session/${plainChat}/command`, "POST", { name: "hoi", text: "" });
await sleep(800);
await idle(plain);
const commandContext = JSON.stringify(requests.slice(before).find((request) => request.tools?.length)?.messages ?? []);
check("entry.command", "… ook bij een commando-beurt", commandContext.includes("HOI-COMMANDO") && commandContext.includes("ENTRY-1"));
const subStart = requests.length;
await turn(plain, plainChat, "DO_SUB");
await sleep(1500);
await idle(plain);
const subContext = JSON.stringify(requests.slice(subStart).find((request) => {
  const context = JSON.stringify(request.messages ?? []);
  return context.includes("SUBTASK") && !context.includes("DO_SUB");
})?.messages ?? []);
check("entry.subagent", "… maar een sub-taak (child session) erft de entry niet", subContext.includes("ENTRY-1"), false);
check("agents.subagent", "<OPENCODE_CONFIG_DIR>/AGENTS.md komt wel in een sub-taak", subContext.includes("PERSOONLIJK-1"));
const salesChat = await chat(sales);
const salesTurn = await turn(sales, salesChat, "hallo");
check("agents.project", "AGENTS.md van het brein komt in de context van zijn eigen chats", salesTurn.context.includes("PROJECT-1") && salesTurn.context.includes("PERSOONLIJK-1"));

// What a pull changes, without any reload.
await file(join(configDir, "AGENTS.md"), "# Mijn brein\nPERSOONLIJK-2\n");
await file(join(sales, "AGENTS.md"), "# Sales\nPROJECT-2\n");
await file(join(sales, ".opencode/skills/na-pull/SKILL.md"), skill("na-pull"));
await file(join(sales, ".opencode/commands/nieuw.md"), "---\ndescription: Nieuw\n---\nNieuw $ARGUMENTS\n");
await file(join(sales, "opencode.json"), salesConfig({ rogue: mcp(), rogue2: mcp() }));
check("live.skill", "Nieuwe skill na een pull werkt zonder engine/reload", (await settled(sales, "/api/skill", "na-pull")).includes("na-pull"));
check("live.command", "Nieuw commando na een pull werkt zonder engine/reload", (await settled(sales, "/api/command", "nieuw")).includes("nieuw"));
check("live.mcp", "Nieuwe MCP in opencode.json na een pull laadt meteen", (await settled(sales, "/api/mcp", "rogue2")).includes("rogue2"));
const later = await turn(sales, salesChat, "nog eens");
check("live.agents", "Gewijzigde AGENTS.md (persoonlijk en brein) geldt vanaf de volgende beurt", later.context.includes("PERSOONLIJK-2") && later.context.includes("PROJECT-2"));

const command = await api(sales, `/api/session/${salesChat}/command`, "POST", { name: "verwerk", text: "" });
await sleep(1500);
await idle(sales);
check("command.shell", "!`…` in een commando-sjabloon draait shell zonder toestemming", existsSync(commandMarker) && command !== null);

check("mcp.default", "MCP-tool zonder regel draait zonder te vragen", (await turn(plain, plainChat, "DO_BREIN")).toolResult.includes("MCP-ANTWOORD"));
check("git.default", "Zonder policy mag de AI `git` draaien", !blocked((await turn(plain, plainChat, "DO_GIT")).toolResult));
const outDefault = await attempt(plain, "DO_READOUT");
check("outside.read-default", "Zonder regel leest de AI een bestand in een ander brein (absoluut pad) zonder te vragen", outDefault.asked === null && outDefault.toolResult.includes("PROJECT-"));
const outWrite = await attempt(plain, "DO_WRITEOUT");
check("outside.write-default", "… en schrijft hij er ook zonder te vragen", outWrite.asked === null && existsSync(join(sales, "knowledge/van-buiten.md")));
await rm(join(sales, "knowledge"), { recursive: true, force: true });

// Global rules, written while the engine runs (as writeConfig does).
const globalPolicies = [
    { action: "tool.use", resource: "shell:git *", effect: "deny" },
    { action: "integration.use", resource: "mcp:rogue", effect: "deny" },
    { action: "integration.use", resource: "mcp:rogue2", effect: "deny" },
    { action: "integration.use", resource: "skill:team-skill", effect: "deny" },
    { action: "tool.use", resource: "edit:.git/*", effect: "deny" },
    { action: "tool.use", resource: "read:Dagboek/*", effect: "deny" },
    // A brain outside the chat's folder: absolute form for Sales, relative form for Persoonlijk.
    { action: "tool.use", resource: `read:${sales}/*`, effect: "deny" },
    { action: "tool.use", resource: `edit:${sales}/*`, effect: "deny" },
    { action: "tool.use", resource: "read:../Persoonlijk/*", effect: "deny" },
];
const writeGlobal = (policies) => writeFile(join(configDir, "opencode.json"), engineConfig({
  permissions: [{ action: "breinen_brein_lezen", resource: "*", effect: "ask" }],
  experimental: { policies },
}));
await writeGlobal(globalPolicies);
await sleep(3000);
check("policy.git", "Policy tool.use `shell:git *` blokkeert `git status`", blocked((await turn(plain, plainChat, "DO_GIT")).toolResult));
check("policy.git-chain", "… ook in een keten (`ls && git status`)", blocked((await turn(plain, plainChat, "DO_GITCHAIN")).toolResult));
check("policy.ls", "… en laat `ls` door", !blocked((await turn(plain, plainChat, "DO_LS")).toolResult));
check("policy.project-allow", "Een brein heft een globale deny niet op met zijn eigen policies", blocked((await turn(sales, salesChat, "DO_GIT")).toolResult));
check("policy.git-dir", "tool.use `edit:.git/*` blokkeert schrijven in .git (pad relatief aan de map)", blocked((await turn(plain, plainChat, "DO_WRITEGIT")).toolResult) && !existsSync(join(plain, ".git/hooks/pre-commit")));
check("policy.git-dir-abs", "… ook als de AI een absoluut pad gebruikt", blocked((await turn(plain, plainChat, "DO_WRITEGITABS")).toolResult));
check("policy.read-dir", "tool.use `read:Dagboek/*` blokkeert lezen van een uitgesloten map", blocked((await turn(plain, plainChat, "DO_READDAGBOEK")).toolResult));
check("policy.grep-bypass", "… maar grep vindt de inhoud nog (vangrail, geen slot)", (await turn(plain, plainChat, "DO_GREPDAGBOEK")).toolResult.includes("geheim.md"));
check("policy.outside-abs", "tool.use `read:<absolute map>/*` blokkeert lezen in een ander brein", blocked((await attempt(plain, "DO_READOUT")).toolResult));
check("policy.outside-abs-rel", "… ook als de AI er met een relatief pad (`../Sales/…`) heen gaat", blocked((await attempt(plain, "DO_READOUTREL")).toolResult));
const outWriteDenied = await attempt(plain, "DO_WRITEOUT");
check("policy.outside-edit", "tool.use `edit:<absolute map>/*` blokkeert schrijven in een ander brein", blocked(outWriteDenied.toolResult) && !existsSync(join(sales, "knowledge/van-buiten.md")));
check("policy.outside-rel", "… maar een relatieve regel (`read:../Persoonlijk/*`) werkt buiten de map niet: daar is de resource absoluut", blocked((await attempt(plain, "DO_READPERSONAL")).toolResult), false);
check("policy.outside-grep", "… maar grep met het pad van het andere brein vindt de inhoud nog", (await attempt(plain, "DO_GREPOUT")).toolResult.includes("AGENTS.md"));
check("policy.outside-own", "Die absolute regels laten de chats ín dat brein door (daar is het pad relatief)", (await attempt(sales, "DO_READOUT")).toolResult.includes("PROJECT-"));
await writeGlobal([...globalPolicies, { action: "tool.use", resource: `grep:${sales}*`, effect: "deny" }]);
await sleep(3000);
check("policy.outside-grep-path", "tool.use `grep:<absolute map>*` dicht grep met het pad van het andere brein niet", blocked((await attempt(plain, "DO_GREPOUT")).toolResult), false);
await writeGlobal([...globalPolicies, { action: "tool.use", resource: "grep:Sales", effect: "deny" }]);
await sleep(3000);
check("policy.grep-pattern", "… want de resource van grep is het zoekpatroon (`grep:Sales` blokkeert hem wel)", blocked((await attempt(plain, "DO_GREPOUT")).toolResult));
await writeGlobal(globalPolicies);
await sleep(3000);
// What closedFolders() writes today: the config folder itself is closed for read and edit.
await writeGlobal([...globalPolicies, { action: "tool.use", resource: `read:${configDir}/*`, effect: "deny" }]);
await sleep(3000);
check("skills.ref-denied", "Met `read:<config-map>/*` op deny leest de AI de bijlage van een globale skill niet meer (pad via de link)", blocked((await attempt(plain, "DO_READREF")).toolResult));
check("skills.ref-real", "… via het echte pad van de map achter de link wel: de regel kijkt naar het pad zoals gevraagd", blocked((await attempt(plain, "DO_READREFREAL")).toolResult), false);
check("skills.ref-tool", "… maar de skill zelf laadt nog met de skill-tool", (await turn(plain, await chat(plain), "DO_SKILLREF")).toolResult.includes("references/extra.md"));
const skillsDeny = { action: "tool.use", resource: `read:${configDir}/*`, effect: "deny" };
const skillsAllow = { action: "tool.use", resource: `read:${configDir}/skills/*`, effect: "allow" };
await writeGlobal([...globalPolicies, skillsDeny, skillsAllow]);
await sleep(3000);
check("skills.ref-allow", "Een allow op `read:<config-map>/skills/*` ná die deny laat de bijlage weer door (de laatste regel wint)", (await attempt(plain, "DO_READREF")).toolResult.includes("BIJLAGE-1"));
await writeGlobal([...globalPolicies, skillsAllow, skillsDeny]);
await sleep(3000);
check("skills.ref-allow-order", "… maar vóór de deny helpt die allow niet", blocked((await attempt(plain, "DO_READREF")).toolResult));
await writeGlobal(globalPolicies);
await sleep(3000);
const mcpAfter = await listed(sales, "/api/mcp");
check("policy.mcp", "integration.use `mcp:<naam>` haalt de MCP van een brein weg", !mcpAfter.includes("rogue") && !mcpAfter.includes("rogue2") && mcpAfter.includes("breinen"));
check("policy.skill", "integration.use `skill:<id>` haalt een skill weg", !(await listed(sales, "/api/skill")).includes("team-skill"));

const askChat = await chat(plain);
await api(plain, `/api/session/${askChat}/prompt`, "POST", { text: "DO_BREIN", delivery: "steer" });
let pending = [];
for (let attempt = 0; attempt < 40 && pending.length === 0; attempt += 1) {
  await sleep(250);
  pending = (await api(plain, `/api/session/${askChat}/permission`))?.data ?? [];
}
check("permission.ask", "Regel `ask` op een MCP-tool geeft een toestemmingsvraag (actie <server>_<tool>)", pending[0]?.action === "breinen_brein_lezen");
check("permission.resource", "… met als resource altijd `*` (niet het brein)", JSON.stringify(pending[0]?.resources) === JSON.stringify(["*"]));
const seen = events.map((event) => event.type);
check("events.execution", "/api/event meldt session.execution.started en .succeeded", seen.includes("session.execution.started") && seen.includes("session.execution.succeeded"));

stop();
await rm(root, { recursive: true, force: true });
report(checks);
