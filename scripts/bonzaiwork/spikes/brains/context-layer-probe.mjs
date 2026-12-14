#!/usr/bin/env bun
/**
 * Metingen voor docs/bonzaiwork/to-do/delen-op-verzoek.md §3a: de werkmap van een project in het
 * persoonlijke brein, het projectbrein als gedeelde kloon ernaast. Gemeten op de vastgepinde
 * OpenCode v2-engine, met dezelfde opzet als engine-probe.mjs (probe-harness.mjs). Bevindingen:
 * docs/bonzaiwork/to-do/delen-op-verzoek-metingen.md. Opnieuw draaien na elke engine-update
 * (constants.json); een veranderd antwoord print UNEXPECTED en geeft exit 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs
 *
 *   M1  per project instructies, skills en commando's laden uit een map buiten de werkmap
 *   M2  een werkmap binnen de map van het persoonlijke brein
 *   M4  lezen in de eigen kloon toestaan, schrijven niet
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createProbe, file, mcpStub as mcp, report, skill, sleep } from "./probe-harness.mjs";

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
const metGit = join(base, "Met git");

const git = (cwd, ...args) => spawnSync("git", ["-c", "user.name=Probe", "-c", "user.email=probe@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
const argument = (text) => /\|([^|]+)\|/.exec(text)?.[1] ?? "";

// "DO_<NAAM> |argument|" in het laatste bericht laat het nep-model een hulpmiddel aanroepen.
const scripted = {
  READ: (_tools, text) => ["read", { path: argument(text) }],
  WRITE: (_tools, text) => ["write", { path: argument(text), content: "GESCHREVEN\n" }],
  GREP: (_tools, text) => ["grep", { pattern: "KENNIS", path: argument(text) || "." }],
  SUB: () => ["subagent", { agent: "general", description: "probe", prompt: "SUBTASK" }],
  SKILL: (_tools, text) => ["skill", { id: argument(text) }],
};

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
await file(join(metGit, "AGENTS.md"), "# Met git\nMETGIT-1\n");
git(metGit, "init", "-q", "-b", "main");
git(metGit, "add", "-A");
git(metGit, "commit", "-q", "-m", "begin");

const probe = await createProbe({ root, home, configDir, scripted });
const { engineConfig } = probe;
await file(join(configDir, "opencode.json"), engineConfig());
await file(join(configDir, "AGENTS.md"), "# App-regels\nGLOBAAL-1\n");

const { requests, entries, listed, settled, idle, chat, turn, attempt, follow, stop } = await probe.start();
const sessionIds = async (directory, query = "") => (await entries(directory, `/api/session${query ? `?${query}` : ""}`)).map((entry) => entry.id);
const executions = (stream) => stream.filter((event) => String(event.type).startsWith("session.execution."));

const streams = { personal: follow(personal), niets: follow(work.niets), los: follow(los), metGit: follow(metGit) };
await sleep(500);

const checks = [];
const check = (id, question, actual, expected = true) => checks.push({ id, question, actual, expected });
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
const sawNested = (stream) => executions(stream).some((event) => event.data?.sessionID === nested);
check("m2.events.own", "De eventstroom van de werkmap meldt de beurt van de chat in de werkmap", sawNested(streams.niets));
check("m2.events.up", "De eventstroom van het persoonlijke brein erboven meldt die beurt ook", sawNested(streams.personal));
check("m2.events.sibling", "… en die van een los project ernaast ook", sawNested(streams.los));
check("m2.events.git", "… en zelfs die van een map met een eigen git-repo: de stroom van `session.execution.*` is niet per map", sawNested(streams.metGit));
check("m2.events.location", "Zo'n event noemt alleen de sessie, niet de map: wie de stroom volgt moet zelf opzoeken bij welk project de sessie hoort", Object.keys(executions(streams.personal).find((event) => event.data?.sessionID === nested) ?? {}).sort().join(",") === "created,data,durable,id,type");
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

stop();
await rm(root, { recursive: true, force: true });
report(checks);
