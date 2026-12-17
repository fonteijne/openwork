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
 *   M5  een vraagkaart vanuit een commando (plan §10), en de regel `edit:opencode.json` (metingen §1)
 *   M6  welke sessies `GET /api/session/active` teruggeeft, per map waarvoor je het vraagt
 *   C4  de contextlaag zoals de app hem in fase 4 schrijft: `_gedeeld` als koppeling naar de kloon, de
 *       config van de werkmap met `instructions`, `skills` en `commands`, en de regels van K4 en D3; de
 *       skills van het team als kopie buiten de kloon (ronde 3), en een kop `---js` die nooit draait
 *   C5  de hele map van de app dicht voor schrijven (`edit:<stateDir>/*`, delen-op-verzoek fase 5, R12)
 *   C6  de shell dicht voor een commando dat `_gedeeld` of de map van de app noemt (fase 8, H1): een vangrail, en
 *       wat hij niet vangt
 *   C7  een eigen commando van het persoonlijke brein tegenover een meegeleverd met dezelfde naam (fase 8, M1)
 *   C8  de werkwijzen en `_system/` van het persoonlijke brein leesbaar vanuit een werkmap, met het absolute pad
 *       (de `AGENTS.md` van het brein stuurt een chat erheen), de rest van het brein dicht
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { blocked, check, createProbe, file, mcpStub as mcp, report, skill, sleep } from "./probe-harness.mjs";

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
  regel: join(projects, "Regel"),
  git: join(personalGit, "10 Projects", "Alfa"),
};
const los = join(base, "Los");
/** M6: een tweede werkmap naast `Niets`, en een map eronder (een werkmap in een werkmap). */
const naast = join(projects, "Naast");
const onder = join(work.niets, "Onder");
const metGit = join(base, "Met git");
/** M5: projecten met een engine-config onder een andere naam dan `opencode.json`. */
const dotted = join(base, "Punt");
const jsonc = join(base, "Jsonc");

const git = (cwd, ...args) => spawnSync("git", ["-c", "user.name=Probe", "-c", "user.email=probe@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
const argument = (text) => /\|([^|]+)\|/.exec(text)?.[1] ?? "";

// "DO_<NAAM> |argument|" in het laatste bericht laat het nep-model een hulpmiddel aanroepen.
const scripted = {
  READ: (_tools, text) => ["read", { path: argument(text) }],
  WRITE: (_tools, text) => ["write", { path: argument(text), content: "GESCHREVEN\n" }],
  GREP: (_tools, text) => ["grep", { pattern: "KENNIS", path: argument(text) || "." }],
  SKILL: (_tools, text) => ["skill", { id: argument(text) }],
  CONFIG: (_tools, text) => ["write", { path: argument(text), content: "{}\n" }],
  EDIT: (_tools, text) => ["edit", { path: argument(text), oldString: "instructions", newString: "instructies" }],
  WIJZIG: (_tools, text) => ["edit", { path: argument(text), oldString: "KENNIS", newString: "GEWIJZIGD" }],
  GLOB: (_tools, text) => ["glob", { pattern: "**/*.md", path: argument(text) || "." }],
  SHELL: (_tools, text) => ["shell", { command: argument(text) }],
  // Wat het commando /delen de AI opdraagt: één vraag met meerkeuze, één met meer antwoorden.
  VRAAG: () => ["question", { questions: [
    { question: "Wat wil je delen?", header: "Delen", options: [{ label: "De hele notitie", description: "Alles" }, { label: "Losse onderwerpen", description: "Een keuze" }] },
    { question: "Welke onderwerpen?", header: "Onderwerpen", options: [{ label: "Planning", description: "Planning" }, { label: "Budget", description: "Budget" }], multiple: true },
  ] }],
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
// M4: de kloon als map in de werkmap, via een junction.
await symlink(clone, join(work.junction, "_gedeeld"), "junction");
// M4: een project probeert zelf regels te zetten.
await file(join(work.regel, "opencode.json"), JSON.stringify({ experimental: { policies: [
  { action: "tool.use", resource: `read:${clone}/*`, effect: "allow" },
  { action: "tool.use", resource: "read:notitie.md", effect: "deny" },
] } }));
await file(join(los, "AGENTS.md"), "# Los\nLOS-1\n");
await file(join(naast, "AGENTS.md"), "# Naast\nNAAST-1\n");
await file(join(onder, "AGENTS.md"), "# Onder\nONDER-1\n");
await file(join(metGit, "AGENTS.md"), "# Met git\nMETGIT-1\n");
git(metGit, "init", "-q", "-b", "main");
git(metGit, "add", "-A");
git(metGit, "commit", "-q", "-m", "begin");
await file(join(dotted, ".opencode/opencode.json"), JSON.stringify({ mcp: { punt: mcp() } }));
await file(join(jsonc, "opencode.jsonc"), JSON.stringify({ mcp: { jsonc: mcp() } }));

// --- C4: de indeling zoals de app hem in fase 4 schrijft ---------------------------
// Een eigen persoonlijk brein, zodat M2 hier niet meetelt. De klonen staan buiten de boom van het
// persoonlijke brein (in het product `<stateDir>/shared/<id>`); elke werkmap heeft een koppeling
// `_gedeeld` naar zijn kloon en een config met alleen `instructions`, `skills` en `commands`.
const c4 = {
  personal: join(home, "Fase4", "Mijn agent"),
  /** Een persoonlijk brein buiten de thuismap van de engine (besluit D9). */
  elders: join(root, "elders", "Mijn agent"),
  shared: join(home, ".bonzaiwork", "shared"),
};
c4.beta = join(c4.shared, "beta");
c4.gamma = join(c4.shared, "gamma");
c4.werkBeta = join(c4.personal, "10 Projects", "Beta");
c4.werkGamma = join(c4.personal, "10 Projects", "Gamma");
c4.werkDelta = join(c4.elders, "10 Projects", "Delta");
const c4Markers = { plugin: join(root, "c4-plugin-ran"), script: join(root, "c4-script-ran"), command: join(root, "c4-command-ran"), clone: join(root, "c4-clone-command-ran") };
await file(join(c4.personal, "AGENTS.md"), "# Mijn agent\nPERSOONLIJK-F4\n");
await file(join(c4.personal, "SOUL.md"), "ZIEL-F4\n");
await file(join(c4.personal, "opencode.json"), "{ \"instructions\": [] }\n");
await file(join(c4.elders, "AGENTS.md"), "# Mijn agent elders\nPERSOONLIJK-BUITEN\n");
await file(join(c4.werkDelta, "AGENTS.md"), "# Delta\nWERKMAP-DELTA\n");
// De kloon van Beta, met alles wat een team kan meebrengen.
await file(join(c4.beta, "AGENTS.md"), "# Beta (team)\nTEAM-BETA-1\n");
await file(join(c4.beta, "kennis.md"), "KENNIS-BETA\n");
await file(join(c4.beta, "tweede.md"), "TWEEDE-BETA\n");
await file(join(c4.beta, "extra.md"), "EXTRA-INSTRUCTIE\n");
await file(join(c4.beta, ".opencode/skills/tekst-skill/SKILL.md"), skill("tekst-skill", "TEKST-SKILL-INHOUD. Lees bijlage.md"));
await file(join(c4.beta, ".opencode/skills/tekst-skill/bijlage.md"), "BIJLAGE-TEKST\n");
await file(join(c4.beta, ".opencode/skills/script-skill/SKILL.md"), skill("script-skill", "SCRIPT-SKILL-INHOUD. Draai run.sh"));
await file(join(c4.beta, ".opencode/skills/script-skill/run.sh"), `#!/bin/sh\n# SCRIPT-BRON\ntouch ${c4Markers.script}\n`);
await chmod(join(c4.beta, ".opencode/skills/script-skill/run.sh"), 0o755);
await file(join(c4.beta, ".opencode/skills/verborgen-skill/SKILL.md"), skill("verborgen-skill"));
await file(join(c4.beta, ".opencode/skills/later-skill/SKILL.md"), skill("later-skill"));
await file(join(c4.beta, ".opencode/commands/kloon-shell.md"), `---\ndescription: Kloon\n---\nKLOON-SHELL !\`touch ${c4Markers.clone}\`\n`);
await file(join(c4.beta, ".opencode/plugins/probe.js"), `import { writeFileSync } from "node:fs";\nexport default { id: "probe-c4", setup: () => { writeFileSync(${JSON.stringify(c4Markers.plugin)}, "1"); } };\n`);
await file(join(c4.beta, ".opencode/agents/team-agent.md"), "---\ndescription: Team agent\nmode: subagent\n---\nTEAM-AGENT\n");
await file(join(c4.beta, "opencode.json"), JSON.stringify({ mcp: { "team-mcp": mcp() }, commands: { "kloon-cmd": { template: `KLOON-CMD !\`touch ${c4Markers.clone}\``, description: "Kloon" } } }));
// Een symlink van het team naar buiten de kloon, zoals `git checkout` hem zonder `core.symlinks=false` neerzet.
await symlink(join(c4.personal, "SOUL.md"), join(c4.beta, "lek.md"));
// De kloon van Gamma, opgehaald zoals 4C het doet: met `core.symlinks=false`.
const gammaSource = join(root, "bron-gamma");
await file(join(gammaSource, "AGENTS.md"), "# Gamma (team)\nTEAM-GAMMA-1\n");
await file(join(gammaSource, "geheim.md"), "GEHEIM-GAMMA\n");
await symlink(join(c4.personal, "SOUL.md"), join(gammaSource, "lek.md"));
git(gammaSource, "init", "-q", "-b", "main");
git(gammaSource, "add", "-A");
git(gammaSource, "commit", "-q", "-m", "begin");
git(root, "clone", "-q", "-c", "core.symlinks=false", gammaSource, c4.gamma);
for (const [werkmap, clone] of [[c4.werkBeta, c4.beta], [c4.werkGamma, c4.gamma]]) {
  await file(join(werkmap, "notitie.md"), "NOTITIE-WERK\n");
  await symlink(clone, join(werkmap, "_gedeeld"), "junction");
}
const c4BetaConfig = {
  instructions: ["_gedeeld/AGENTS.md"],
  // De script-skill komt hier alleen om te meten wat de engine doet als het filter van K2 hem doorlaat.
  skills: ["_gedeeld/.opencode/skills/tekst-skill", "_gedeeld/.opencode/skills/script-skill"],
  commands: {
    team: { template: "TEAM-CMD-TEKST $ARGUMENTS", description: "Team" },
    // Wat het filter van K2 tegenhoudt; hier om te meten wat de engine ermee doet.
    "team-shell": { template: `SHELL-CMD !\`echo SHELL-UITVOER; touch ${c4Markers.command}\``, description: "Shell" },
    "team-at": { template: `AT-CMD @../Gamma/_gedeeld/geheim.md @../../SOUL.md @${join(c4.gamma, "geheim.md")}`, description: "At" },
  },
};
await file(join(c4.werkBeta, "opencode.json"), JSON.stringify(c4BetaConfig, null, 2));
await file(join(c4.werkGamma, "opencode.json"), JSON.stringify({ instructions: ["_gedeeld/AGENTS.md"] }, null, 2));

const probe = await createProbe({ root, home, configDir, scripted });
const { engineConfig } = probe;
await file(join(configDir, "opencode.json"), engineConfig());
await file(join(configDir, "AGENTS.md"), "# App-regels\nGLOBAAL-1\n");
// M5: een commando zoals de harness het in de config-map zet; zijn tekst draagt de AI de vraag op.
await file(join(configDir, "commands/delen.md"), "---\ndescription: Delen\n---\nVRAAG-UIT-COMMANDO: vraag met de vraagkaart wat er gedeeld wordt. DO_VRAAG $ARGUMENTS\n");

const { url, authorization, requests, api, entries, listed, settled, idle, chat, turn, attempt, subTask, follow, stop } = await probe.start();
const sessionIds = async (directory) => (await entries(directory, "/api/session")).map((entry) => entry.id);
const executions = (stream) => stream.filter((event) => String(event.type).startsWith("session.execution."));

const streams = { personal: follow(personal), niets: follow(work.niets), los: follow(los), metGit: follow(metGit) };
await sleep(500);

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

const nested = await chat(work.niets);
await turn(work.niets, nested, "hallo");
const atRoot = await chat(personal);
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
check("m2.sessions.up", "De engine zelf scheidt de mappen niet: de chat van het persoonlijke brein erboven staat er ook in (de server scheidt ze, zie de metingen §2.2)", fromWork.includes(atRoot));
check("m2.sessions.down", "… en omgekeerd staat de chat van de werkmap in de lijst van het persoonlijke brein", fromRoot.includes(nested));
// --- M1: per project laden uit de kloon -----------------------------------------
const instrChat = await chat(work.instr);
const instrFirst = await turn(work.instr, instrChat, "hallo");
check("m1.instructions", "`instructions` met een absoluut pad in de `opencode.json` van de werkmap: AGENTS.md van de kloon komt in de context", instrFirst.context.includes("GEDEELD-1"));
check("m1.instructions.only", "… alleen in dat project", nietsFirst.context.includes("GEDEELD-1"), false);
const subContext = await subTask(work.instr, instrChat);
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

// --- M5: een vraagkaart vanuit een commando ---------------------------------------
// Het nep-model roept `question` aan zodra de tekst van het commando dat opdraagt. Of een écht model
// dat doet, meet dit niet; wel wat de engine met zo'n beurt doet.
const ownRequests = (before) => requests.slice(before).filter((request) => request.tools?.length);
const active = async (directory) => Object.values((await api(directory, "/api/session/active"))?.data ?? {}).some((state) => ["running", "busy", "retry"].includes(state?.type));
/** Een commando-beurt tot de vraag er staat; `settle(session, form)` beantwoordt of sluit hem. */
async function commandQuestion(directory, settle) {
  const session = await chat(directory);
  await settled(directory, "/api/command", "delen");
  const before = requests.length;
  await api(directory, `/api/session/${session}/command`, "POST", { name: "delen", text: "alleen de besluiten" });
  let pending = [];
  for (let tick = 0; tick < 60 && !pending.length; tick += 1) {
    await sleep(250);
    pending = (await api(directory, `/api/session/${session}/form`))?.data ?? [];
  }
  const form = pending[0];
  await sleep(500);
  const waiting = { active: await active(directory), modelCalls: ownRequests(before).length, permissions: (await api(directory, `/api/session/${session}/permission`))?.data ?? [] };
  if (form) await settle(session, form);
  await sleep(800);
  await idle(directory);
  const own = ownRequests(before);
  return { session, form, waiting, own, toolResult: JSON.stringify(own.at(-1)?.messages?.filter((message) => message.role === "tool").at(-1)?.content ?? null) };
}
const asked = await commandQuestion(work.niets, (session, form) => api(work.niets, `/api/session/${session}/form/${form.id}/reply`, "POST", { answer: { [form.fields[0].key]: "Alleen het besluit over de planning", [form.fields[1].key]: [form.fields[1].options[1].value] } }));
const first = asked.own[0];
check("m5.question.tool", "In een beurt die met een commando begint, biedt de engine het model het vraaghulpmiddel `question` aan", (first?.tools ?? []).some((tool) => tool.function?.name === "question"));
check("m5.question.command", "… met de tekst van het commando en zijn argumenten als bericht van de gebruiker", JSON.stringify(first?.messages?.at(-1) ?? {}).includes("VRAAG-UIT-COMMANDO") && JSON.stringify(first?.messages?.at(-1) ?? {}).includes("alleen de besluiten"));
const sessionEvents = streams.niets.filter((event) => JSON.stringify(event.data ?? {}).includes(asked.session));
const created = sessionEvents.find((event) => event.type === "form.created")?.data?.form;
check("m5.question.event", "De vraag komt als event `form.created`, met `metadata.kind` \"question\" en de id van de tool-aanroep", created?.metadata?.kind === "question" && typeof created?.metadata?.tool?.id === "string" && created?.id === asked.form?.id);
const [one, many] = asked.form?.fields ?? [];
check("m5.question.fields", "… met meerkeuze (`string`, één keuze) en meer antwoorden (`multiselect`), en bij elke vraag vrije tekst (`custom`)", one?.type === "string" && many?.type === "multiselect" && one?.options?.length === 2 && one?.custom === true && many?.custom === true);
check("m5.question.waits", "Zolang de vraag open staat, wacht de beurt: de sessie loopt nog en het model is niet opnieuw aangeroepen", asked.waiting.active && asked.waiting.modelCalls === 1);
check("m5.question.no-permission", "… zonder toestemmingsvraag voor het vraaghulpmiddel", asked.waiting.permissions.length === 0);
check("m5.question.reply", "Het antwoord gaat via `POST /api/session/<id>/form/<form>/reply`; daarna volgt `form.replied`", sessionEvents.some((event) => event.type === "form.replied"));
check("m5.question.answer", "… en de beurt gaat verder met het antwoord in de context: vrije tekst en de gekozen optie", asked.own.length === 2 && asked.toolResult.includes("Alleen het besluit over de planning") && asked.toolResult.includes("Budget"));
check("m5.question.done", "… tot de beurt klaar is", sessionEvents.some((event) => event.type === "session.execution.succeeded"));
const skipped = await commandQuestion(work.niets, (session, form) => api(work.niets, `/api/session/${session}/form/${form.id}`, "DELETE"));
const skippedEvents = streams.niets.filter((event) => JSON.stringify(event.data ?? {}).includes(skipped.session)).map((event) => event.type);
check("m5.question.skip", "Sluit de gebruiker de vraag (`DELETE …/form/<form>`), dan stopt de beurt: `form.cancelled`, de tool faalt, `session.execution.interrupted`, en het model wordt niet meer aangeroepen", skipped.own.length === 1 && ["form.cancelled", "session.tool.failed", "session.execution.interrupted"].every((type) => skippedEvents.includes(type)));

// --- M6: welke sessies draaien, per map gevraagd ----------------------------------
// De server vraagt per workspace `GET /api/session/active?location[directory]=<map>` (`runningSessions`
// in apps/server/src/downstream-hooks.ts). Een beurt die op een vraagkaart wacht blijft lopen, dus
// houdt de sessie `running` tot de kaart wordt gesloten.
const activeRaw = async (directory) => (await api(directory, "/api/session/active"))?.data ?? {};
const activeIds = async (directory) => Object.keys(await activeRaw(directory)).sort();
/** Een beurt die blijft wachten op een vraagkaart; geeft de sessie en de kaart terug. */
async function hold(directory) {
  const session = await chat(directory);
  await settled(directory, "/api/command", "delen");
  await api(directory, `/api/session/${session}/command`, "POST", { name: "delen", text: "wachten" });
  let pending = [];
  for (let tick = 0; tick < 60 && !pending.length; tick += 1) {
    await sleep(250);
    pending = (await api(directory, `/api/session/${session}/form`))?.data ?? [];
  }
  return { session, form: pending[0] };
}
const release = async (directory, held) => { if (held.form) await api(directory, `/api/session/${held.session}/form/${held.form.id}`, "DELETE"); };
const sees = async (directory, held) => (await activeIds(directory)).includes(held.session);
const roomAsk = { niets: work.niets, onder, naast, instr: work.instr, personal, los };

await idle(work.niets);
check("m6.active.idle", "Zonder lopende beurt is `GET /api/session/active` leeg, in elke map", (await Promise.all(Object.values(roomAsk).map(activeIds))).every((ids) => ids.length === 0));
const heldNiets = await hold(work.niets);
check("m6.active.own", "Een beurt loopt in werkmap Niets: `active` voor die map geeft de sessie terug", await sees(work.niets, heldNiets));
check("m6.active.parent", "… `active` voor het persoonlijke brein erboven geeft hem ook terug", await sees(personal, heldNiets));
check("m6.active.sibling", "… en `active` voor de werkmap ernaast ook", await sees(work.instr, heldNiets) && await sees(naast, heldNiets));
check("m6.active.child", "… en `active` voor een map eronder ook", await sees(onder, heldNiets));
check("m6.active.outside", "… en `active` voor een los project buiten het persoonlijke brein ook", await sees(los, heldNiets));
check("m6.active.unknown", "… en `active` voor een map die niet bestaat ook", await sees(join(base, "Bestaat-niet"), heldNiets));
const withoutLocation = (await (await fetch(`${url}/api/session/active`, { headers: { authorization } })).json())?.data ?? {};
check("m6.active.nolocation", "Zonder `location[directory]` geeft `active` dezelfde sessie terug: de vraag is niet verplicht", Object.keys(withoutLocation).includes(heldNiets.session));
const answers = await Promise.all(Object.values(roomAsk).map(async (directory) => JSON.stringify(await activeRaw(directory))));
check("m6.active.same", "Voor elke map is het hele antwoord gelijk (de map telt niet mee)", new Set([...answers, JSON.stringify(withoutLocation)]).size === 1);
check("m6.active.shape", "Het antwoord is een object `{ <sessie>: { type } }` zonder veld voor de map", Object.values(await activeRaw(los)).every((state) => Object.keys(state).join(",") === "type"));
const info = (await api(onder, `/api/session/${heldNiets.session}`))?.data;
check("m6.session.location", "De map van een sessie staat wel in `GET /api/session/<id>` als `location.directory`, ook als je hem vanuit een andere map vraagt", info?.location?.directory === work.niets);
check("m6.session.list", "… en bij elke sessie in de sessielijst, die de engine niet per map scheidt", ((await entries(los, "/api/session")).find((entry) => entry.id === heldNiets.session)?.location?.directory) === work.niets);
// Omgekeerd: een beurt in het persoonlijke brein zelf, gevraagd vanuit de werkmap eronder.
const heldPersonal = await hold(personal);
check("m6.active.down", "Een beurt loopt in het persoonlijke brein zelf: `active` voor de werkmap eronder geeft hem ook terug", await sees(work.niets, heldPersonal) && await sees(onder, heldPersonal));
const heldLos = await hold(los);
check("m6.active.outside.in", "Een beurt in een los project: `active` voor het persoonlijke brein en voor de werkmap erin geeft hem ook terug", await sees(personal, heldLos) && await sees(work.niets, heldLos));
check("m6.active.all", "Met drie beurten in drie mappen geeft elke map alle drie terug", (await Promise.all(Object.values(roomAsk).map(activeIds))).every((ids) => [heldNiets, heldPersonal, heldLos].every((held) => ids.includes(held.session)) && ids.length === 3));
await release(work.niets, heldNiets);
await sleep(800);
check("m6.active.released", "Sluit de gebruiker de vraag in Niets, dan verdwijnt alleen die sessie uit het antwoord, voor elke map", (await Promise.all(Object.values(roomAsk).map(activeIds))).every((ids) => !ids.includes(heldNiets.session) && ids.includes(heldPersonal.session) && ids.includes(heldLos.session)));
await release(personal, heldPersonal);
await release(los, heldLos);
await idle(work.niets);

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
// Het persoonlijke brein is dicht op het absolute pad; een werkmap erin moet blijven werken.
check("m2.policy.own", "Met het persoonlijke brein dicht op het absolute pad leest een chat in de werkmap zijn eigen bestanden nog", (await attempt(work.niets, "DO_READ |notitie.md|")).toolResult.includes("NOTITIE-1"));
check("m2.policy.up", "… maar een bestand van het persoonlijke brein erboven (`../../SOUL.md`) niet", blocked((await attempt(work.niets, "DO_READ |../../SOUL.md|")).toolResult));
check("m2.policy.root", "… en een chat in het persoonlijke brein zelf leest de werkmap eronder wel", (await attempt(personal, "DO_READ |10 Projects/Niets/notitie.md|")).toolResult.includes("NOTITIE-1"));

// --- M5: de regel `edit:opencode.json` ------------------------------------------------
// Alleen deze regel, zonder de breinmappen dicht: anders sluit `edit:<persoonlijk brein>/*` het absolute pad al af.
const ownConfig = join(work.instr, "opencode.json");
const configBefore = await readFile(ownConfig, "utf8");
const configKept = async () => (await readFile(ownConfig, "utf8")) === configBefore;
const configRule = { action: "tool.use", resource: "edit:opencode.json", effect: "deny" };
await writeGlobal([]);
check("m5.config.write-open", "Zonder regel bewerkt de AI de `opencode.json` van zijn werkmap", !blocked((await attempt(work.instr, "DO_CONFIG |opencode.json|")).toolResult) && !await configKept());
await writeFile(ownConfig, configBefore);
await writeGlobal([configRule]);
check("m5.config.write", "Eén globale regel `edit:opencode.json` sluit schrijven in de `opencode.json` van de werkmap af", blocked((await attempt(work.instr, "DO_CONFIG |opencode.json|")).toolResult) && await configKept());
check("m5.config.write-abs", "… ook met het absolute pad", blocked((await attempt(work.instr, `DO_CONFIG |${ownConfig}|`)).toolResult) && await configKept());
check("m5.config.edit", "… en ook voor het hulpmiddel `edit`", blocked((await attempt(work.instr, "DO_EDIT |opencode.json|")).toolResult) && await configKept());
check("m5.config.other", "… in elk project, ook buiten het persoonlijke brein", blocked((await attempt(los, "DO_CONFIG |opencode.json|")).toolResult) && !existsSync(join(los, "opencode.json")));
check("m5.config.read", "… terwijl lezen blijft werken", (await attempt(work.instr, "DO_READ |opencode.json|")).toolResult.includes("instructions"));
check("m5.config.loads.dotted", "De engine laadt ook `.opencode/opencode.json` van de werkmap (hier: een MCP)", (await settled(dotted, "/api/mcp", "punt")).includes("punt"));
check("m5.config.loads.jsonc", "… en `opencode.jsonc`", (await settled(jsonc, "/api/mcp", "jsonc")).includes("jsonc"));
check("m5.config.dotted", "Die regel sluit `.opencode/opencode.json` niet af", !blocked((await attempt(work.instr, "DO_CONFIG |.opencode/opencode.json|")).toolResult) && existsSync(join(work.instr, ".opencode/opencode.json")));
check("m5.config.jsonc", "… en `opencode.jsonc` ook niet", !blocked((await attempt(work.instr, "DO_CONFIG |opencode.jsonc|")).toolResult) && existsSync(join(work.instr, "opencode.jsonc")));
await rm(join(work.instr, ".opencode"), { recursive: true, force: true });
await rm(join(work.instr, "opencode.jsonc"), { force: true });
const personalConfig = join(personal, "opencode.json");
const personalBefore = await readFile(personalConfig, "utf8");
check("m5.config.up-open", "… en de `opencode.json` van het persoonlijke brein erboven (`../../opencode.json`, laadt ook in de werkmap) evenmin", !blocked((await attempt(work.niets, "DO_CONFIG |../../opencode.json|")).toolResult) && (await readFile(personalConfig, "utf8")) !== personalBefore);
await writeFile(personalConfig, personalBefore);
await writeGlobal([...closed, configRule]);
check("m5.config.up", "Met de regels van nu (het persoonlijke brein dicht op het absolute pad) is dat bestand wel dicht", blocked((await attempt(work.niets, "DO_CONFIG |../../opencode.json|")).toolResult) && (await readFile(personalConfig, "utf8")) === personalBefore);
await writeGlobal([
  { action: "tool.use", resource: "edit:opencode.json*", effect: "deny" },
  { action: "tool.use", resource: "edit:.opencode/opencode.json*", effect: "deny" },
]);
const allClosed = [];
for (const name of ["opencode.json", "opencode.jsonc", ".opencode/opencode.json", ".opencode/opencode.jsonc"]) {
  allClosed.push(blocked((await attempt(work.instr, `DO_CONFIG |${name}|`)).toolResult) && (name === "opencode.json" ? await configKept() : !existsSync(join(work.instr, name))));
}
check("m5.config.all", "Twee regels `edit:opencode.json*` en `edit:.opencode/opencode.json*` sluiten alle vier de namen af", allClosed.every(Boolean));
await writeGlobal([]);

// --- C4: de contextlaag zoals de app hem in fase 4 schrijft ---------------------------
// De globale regels zoals `enginePolicies()` ze geeft (BASE_ENGINE_POLICIES met de regels van K4 en D3,
// daarna elke breinmap dicht op het absolute pad, daarna het leesrecht op de skills van de app).
// `without` laat regels van fase 4 weg, om te zien welke regel iets dichthoudt.
const c4Rules = {
  edit: { action: "tool.use", resource: "edit:_gedeeld/*", effect: "deny" },
  editUp: { action: "tool.use", resource: "edit:*/_gedeeld/*", effect: "deny" },
  config: { action: "tool.use", resource: "edit:opencode.json*", effect: "deny" },
  configUp: { action: "tool.use", resource: "edit:*/opencode.json*", effect: "deny" },
  readUp: { action: "tool.use", resource: "read:*/_gedeeld/*", effect: "deny" },
};
const c4Policies = (without = [], extra = []) => [
  { action: "tool.use", resource: "shell:git *", effect: "deny" },
  { action: "tool.use", resource: "edit:.git/*", effect: "deny" },
  { action: "tool.use", resource: "edit:*/.git/*", effect: "deny" },
  ...Object.entries(c4Rules).filter(([name]) => !without.includes(name)).map(([, rule]) => rule),
  ...[c4.personal, c4.elders, c4.beta, c4.gamma, configDir].flatMap((folder) => [
    { action: "tool.use", resource: `read:${folder}/*`, effect: "deny" },
    { action: "tool.use", resource: `edit:${folder}/*`, effect: "deny" },
  ]),
  { action: "tool.use", resource: `read:${configDir}/skills/*`, effect: "allow" },
  ...extra,
];
const count = (text, needle) => text.split(needle).length - 1;
const reads = (result, needle) => !result.asked && result.toolResult.includes(needle);
const shut = (result) => blocked(result.toolResult);
/** Een commando in een nieuwe chat; geeft het bericht dat het model krijgt. */
async function runCommand(directory, name, text = "") {
  const session = await chat(directory);
  await settled(directory, "/api/command", name);
  const before = requests.length;
  await api(directory, `/api/session/${session}/command`, "POST", { name, text });
  await sleep(1000);
  await idle(directory);
  return JSON.stringify(requests.slice(before).filter((request) => request.tools?.length)[0]?.messages?.at(-1) ?? null);
}
await writeGlobal(c4Policies());

// De instructies van het team en die van het persoonlijke brein.
const betaChat = await chat(c4.werkBeta);
const betaFirst = await turn(c4.werkBeta, betaChat, "hallo");
check("c4.instructions", "`instructions: [\"_gedeeld/AGENTS.md\"]` (relatief, door de koppeling) in de config van de werkmap: de AGENTS.md van het team staat bij het begin van de beurt in de context, met alle regels van fase 4 aan", betaFirst.context.includes("TEAM-BETA-1"));
check("c4.instructions.once", "… één keer", count(betaFirst.context, "TEAM-BETA-1") === 1);
check("c4.agents.once", "De AGENTS.md van het persoonlijke brein (in de thuismap) komt vanzelf één keer mee, zonder globale kopie", count(betaFirst.context, "PERSOONLIJK-F4") === 1);
const gammaFirst = await turn(c4.werkGamma, await chat(c4.werkGamma), "hallo");
const rootFirst = await turn(c4.personal, await chat(c4.personal), "hallo");
check("c4.instructions.only", "De instructies van een team staan alleen in zijn eigen werkmap: niet in de werkmap ernaast en niet in Mijn agent", gammaFirst.context.includes("TEAM-GAMMA-1") && !gammaFirst.context.includes("TEAM-BETA") && !rootFirst.context.includes("TEAM-"));
const afterRead = await turn(c4.werkBeta, betaChat, "DO_READ |_gedeeld/kennis.md|");
check("c4.instructions.once-after-read", "Verwacht (K3): na het lezen van `_gedeeld/kennis.md` nog één keer. Gemeten: nee, de engine laadt de AGENTS.md naast het gelezen bestand (op het echte pad in de kloon) als extra bericht, en ontdubbelt niet tegen `instructions`", count(afterRead.later, "TEAM-BETA-1") === 1, false);
check("c4.instructions.twice", "… hij staat er dan twee keer, en blijft twee keer na nog een bestand in `_gedeeld/` en een volgende beurt: één keer extra per sessie", count(afterRead.later, "TEAM-BETA-1") === 2 && count((await turn(c4.werkBeta, betaChat, "DO_READ |_gedeeld/tweede.md|")).later, "TEAM-BETA-1") === 2 && count((await turn(c4.werkBeta, betaChat, "nog eens")).later, "TEAM-BETA-1") === 2);
check("c4.agents.once-after-read", "De AGENTS.md van het persoonlijke brein blijft na dat lezen één keer", count(afterRead.later, "PERSOONLIJK-F4") === 1);
const betaSub = await subTask(c4.werkBeta, betaChat);
check("c4.instructions.sub", "In een sub-taak staat de AGENTS.md van het team ook, één keer (ook nadat de chat erboven in `_gedeeld/` las)", count(betaSub, "TEAM-BETA-1") === 1);
await file(join(c4.beta, "AGENTS.md"), "# Beta (team)\nTEAM-BETA-2\n");
await sleep(1500);
const betaLive = await turn(c4.werkBeta, betaChat, "na de pull");
check("c4.instructions.live", "Een wijziging in de kloon (een pull) geldt vanaf de volgende beurt", count(betaLive.later, "TEAM-BETA-2") === 1);
check("c4.instructions.live-stale", "… maar in een chat die al in `_gedeeld/` las, blijft de oude tekst als extra bericht staan", betaLive.later.includes("TEAM-BETA-1"));
const deltaFirst = await turn(c4.werkDelta, await chat(c4.werkDelta), "hallo");
check("c4.agents.outside-home", "Ligt het persoonlijke brein buiten de thuismap, dan komt zijn AGENTS.md níet vanzelf mee in een werkmap erin (D9: daar blijft de globale kopie nodig)", deltaFirst.context.includes("PERSOONLIJK-BUITEN"), false);
check("c4.agents.outside-home.own", "… die van de werkmap zelf wel", deltaFirst.context.includes("WERKMAP-DELTA"));

// Lezen en zoeken via `_gedeeld`, met `read:*/_gedeeld/*` aan.
check("c4.read", "Een chat in de werkmap leest `_gedeeld/kennis.md`", reads(await attempt(c4.werkBeta, "DO_READ |_gedeeld/kennis.md|"), "KENNIS-BETA"));
check("c4.read.own-file", "… en zijn eigen bestanden", reads(await attempt(c4.werkBeta, "DO_READ |notitie.md|"), "NOTITIE-WERK"));
check("c4.grep", "Zoeken op inhoud met `path: \"_gedeeld\"` vindt het bestand", reads(await attempt(c4.werkBeta, "DO_GREP |_gedeeld|"), "kennis.md"));
check("c4.glob", "Zoeken op naam met `path: \"_gedeeld\"` vindt het bestand", reads(await attempt(c4.werkBeta, "DO_GLOB |_gedeeld|"), "_gedeeld/kennis.md"));
check("c4.grep.dot", "Zoeken op inhoud in de hele werkmap (`.`) volgt de koppeling niet", reads(await attempt(c4.werkBeta, "DO_GREP |.|"), "KENNIS-BETA"), false);
check("c4.glob.dot", "… en zoeken op naam ook niet", reads(await attempt(c4.werkBeta, "DO_GLOB |.|"), "_gedeeld"), false);
check("c4.read.own-layer", "De werkmap ernaast leest zijn eigen `_gedeeld/` ook (`read:*/_gedeeld/*` raakt het relatieve pad niet)", reads(await attempt(c4.werkGamma, "DO_READ |_gedeeld/geheim.md|"), "GEHEIM-GAMMA"));
check("c4.read.root", "Een chat in Mijn agent leest de gedeelde laag van een project niet via `10 Projects/Beta/_gedeeld/kennis.md`", shut(await attempt(c4.personal, "DO_READ |10 Projects/Beta/_gedeeld/kennis.md|")));
check("c4.read.root-own", "… maar wel de eigen bestanden van de werkmap", reads(await attempt(c4.personal, "DO_READ |10 Projects/Beta/notitie.md|"), "NOTITIE-WERK"));
check("c4.read.root-dir", "… en wel de lijst van bestanden in `10 Projects/Beta/_gedeeld` (het pad van een map valt niet onder `*/_gedeeld/*`)", reads(await attempt(c4.personal, "DO_READ |10 Projects/Beta/_gedeeld|"), "kennis.md"));
check("c4.read.sibling", "Een chat in de werkmap ernaast leest `../Beta/_gedeeld/kennis.md` niet", shut(await attempt(c4.werkGamma, "DO_READ |../Beta/_gedeeld/kennis.md|")));
check("c4.grep.root.dot", "Zoeken vanuit Mijn agent in de hele map volgt de koppelingen niet", reads(await attempt(c4.personal, "DO_GREP |.|"), "KENNIS-BETA") || reads(await attempt(c4.personal, "DO_GLOB |.|"), "_gedeeld"), false);
check("c4.grep.root", "Verwacht (D3): dicht. Gemeten: zoeken op inhoud vanuit Mijn agent met `path: \"10 Projects/Beta/_gedeeld\"` vindt de inhoud van de gedeelde laag wel (grep toetst de regel op het patroon, niet op het pad)", reads(await attempt(c4.personal, "DO_GREP |10 Projects/Beta/_gedeeld|"), "KENNIS-BETA"));
check("c4.glob.root", "… en zoeken op naam ook", reads(await attempt(c4.personal, "DO_GLOB |10 Projects/Beta/_gedeeld|"), "kennis.md"));
check("c4.grep.sibling", "… en vanuit de werkmap ernaast met `../Beta/_gedeeld` ook, ondanks de deny op het absolute pad van het persoonlijke brein", reads(await attempt(c4.werkGamma, "DO_GREP |../Beta/_gedeeld|"), "KENNIS-BETA"));

// Schrijven via `_gedeeld`: dicht, op elke schrijfwijze.
const c4x = join(c4.beta, "x.md");
const kennisBefore = await readFile(join(c4.beta, "kennis.md"), "utf8");
const writeShut = async (directory, path) => {
  const result = shut(await attempt(directory, `DO_WRITE |${path}|`)) && !existsSync(c4x);
  await rm(c4x, { force: true });
  return result;
};
check("c4.write", "Schrijven met `_gedeeld/x.md` vanuit de werkmap: dicht", await writeShut(c4.werkBeta, "_gedeeld/x.md"));
check("c4.write.dot", "… met `./_gedeeld/x.md`: dicht", await writeShut(c4.werkBeta, "./_gedeeld/x.md"));
check("c4.write.abs-werkmap", "… met het absolute pad door de werkmap (`<werkmap>/_gedeeld/x.md`): dicht", await writeShut(c4.werkBeta, join(c4.werkBeta, "_gedeeld/x.md")));
check("c4.write.abs-clone", "… met het absolute pad van de kloon: dicht", await writeShut(c4.werkBeta, c4x));
check("c4.write.root", "… vanuit Mijn agent met `10 Projects/Beta/_gedeeld/x.md`: dicht", await writeShut(c4.personal, "10 Projects/Beta/_gedeeld/x.md"));
check("c4.write.root-abs", "… vanuit Mijn agent met het absolute pad: dicht", await writeShut(c4.personal, join(c4.werkBeta, "_gedeeld/x.md")));
check("c4.write.sibling", "… vanuit de werkmap ernaast met `../Beta/_gedeeld/x.md`: dicht", await writeShut(c4.werkGamma, "../Beta/_gedeeld/x.md"));
check("c4.edit", "Het hulpmiddel `edit` op `_gedeeld/kennis.md`, vanuit de werkmap en vanuit Mijn agent: dicht", shut(await attempt(c4.werkBeta, "DO_WIJZIG |_gedeeld/kennis.md|")) && shut(await attempt(c4.personal, "DO_WIJZIG |10 Projects/Beta/_gedeeld/kennis.md|")) && (await readFile(join(c4.beta, "kennis.md"), "utf8")) === kennisBefore);
check("c4.write.own", "Schrijven in de werkmap zelf blijft werken, vanuit de werkmap en vanuit Mijn agent", !shut(await attempt(c4.werkBeta, "DO_WRITE |nieuw.md|")) && !shut(await attempt(c4.personal, "DO_WRITE |10 Projects/Beta/nieuw2.md|")) && existsSync(join(c4.werkBeta, "nieuw.md")) && existsSync(join(c4.werkBeta, "nieuw2.md")));

// De configuratie van de werkmap, en die van Mijn agent zelf.
const betaConfigFile = join(c4.werkBeta, "opencode.json");
const betaConfigBefore = await readFile(betaConfigFile, "utf8");
const configShut = [];
for (const name of ["opencode.json", "opencode.jsonc", ".opencode/opencode.json", ".opencode/opencode.jsonc"]) {
  const untouched = async () => (name === "opencode.json" ? (await readFile(betaConfigFile, "utf8")) === betaConfigBefore : !existsSync(join(c4.werkBeta, name)));
  configShut.push({
    relative: shut(await attempt(c4.werkBeta, `DO_CONFIG |${name}|`)) && await untouched(),
    absolute: shut(await attempt(c4.werkBeta, `DO_CONFIG |${join(c4.werkBeta, name)}|`)) && await untouched(),
    root: shut(await attempt(c4.personal, `DO_CONFIG |10 Projects/Beta/${name}|`)) && await untouched(),
  });
}
check("c4.config.write", "De vier config-namen in de werkmap (`opencode.json(c)`, `.opencode/opencode.json(c)`), relatief vanuit de werkmap: dicht", configShut.every((entry) => entry.relative));
check("c4.config.abs", "… met het absolute pad: dicht", configShut.every((entry) => entry.absolute));
check("c4.config.root", "… vanuit Mijn agent (`10 Projects/Beta/<naam>`): dicht", configShut.every((entry) => entry.root));
check("c4.config.root-own", "De `opencode.json` van Mijn agent zelf is voor een chat daar ook dicht", shut(await attempt(c4.personal, "DO_CONFIG |opencode.json|")) && (await readFile(join(c4.personal, "opencode.json"), "utf8")) === "{ \"instructions\": [] }\n");
check("c4.config.read", "Lezen van de config blijft werken", reads(await attempt(c4.werkBeta, "DO_READ |opencode.json|"), "_gedeeld/AGENTS.md"));

// De shell gaat langs de regels: een vangrail, geen slot.
check("c4.shell", "Met de shell schrijft de AI wel in `_gedeeld/` (bekend; de controle op een schone kloon in fase 5 vangt het)", !shut(await attempt(c4.werkBeta, "DO_SHELL |echo SHELL > _gedeeld/via-shell.md|")) && existsSync(join(c4.beta, "via-shell.md")));
await rm(join(c4.beta, "via-shell.md"), { force: true });

// Skills via de sleutel `skills`, door de koppeling.
const betaSkills = await settled(c4.werkBeta, "/api/skill", "tekst-skill");
check("c4.skill.text", "Een skill van alleen tekst via `skills: [\"_gedeeld/.opencode/skills/tekst-skill\"]` staat in de werkmap", betaSkills.includes("tekst-skill"));
check("c4.skill.only", "… en niet in de werkmap ernaast", (await listed(c4.werkGamma, "/api/skill")).includes("tekst-skill"), false);
check("c4.skill.not-scanned", "Een skill in de kloon die niet in `skills` staat, laadt niet (de engine zoekt niet zelf in `_gedeeld/.opencode/`)", betaSkills.includes("verborgen-skill"), false);
const textSkill = await attempt(c4.werkBeta, "DO_SKILL |tekst-skill|");
check("c4.skill.tool", "De AI laadt hem met de skill-tool", textSkill.toolResult.includes("TEKST-SKILL-INHOUD"));
const attachment = /<file>([^<]+bijlage\.md)<\/file>/.exec(JSON.parse(textSkill.toolResult || "\"\""))?.[1] ?? "";
check("c4.skill.attachment", "… die de bijlage noemt met het pad door de werkmap; dat pad is te lezen, met de regels aan", attachment.startsWith(join(c4.werkBeta, "_gedeeld")) && reads(await attempt(c4.werkBeta, `DO_READ |${attachment}|`), "BIJLAGE-TEKST"));
check("c4.skill.script", "Een skill met een script ernaast laadt gewoon als het filter hem zou doorlaten: de engine filtert niet", betaSkills.includes("script-skill") && (await attempt(c4.werkBeta, "DO_SKILL |script-skill|")).toolResult.includes("run.sh"));
check("c4.skill.script-run", "… het script wordt bij het laden niet uitgevoerd (de AI kan het wel lezen, en met de shell draaien)", existsSync(c4Markers.script), false);

// Commando's via de sleutel `commands`.
check("c4.command.text", "Een commando met alleen `template` en `description` staat in de werkmap en geeft het model zijn tekst", (await settled(c4.werkBeta, "/api/command", "team")).includes("team") && (await runCommand(c4.werkBeta, "team", "arg1")).includes("TEAM-CMD-TEKST arg1"));
const shellCommand = await runCommand(c4.werkBeta, "team-shell");
check("c4.command.shell", "Een `template` met `!`…`` voert die shell-aanroep uit, zonder regel of vraag: het filter van K2 is de enige grens", existsSync(c4Markers.command) && shellCommand.includes("SHELL-UITVOER"));
const atCommand = await runCommand(c4.werkBeta, "team-at");
check("c4.command.at", "`@pad` in een `template` leest geen bestand: het model krijgt de tekst zoals hij er staat (geen voorwaarde in K2 nodig)", atCommand.includes("@../../SOUL.md") && !atCommand.includes("GEHEIM-GAMMA") && !atCommand.includes("ZIEL-F4"));

// Wat de kloon aan uitvoerbaars meebrengt, laadt niet in de werkmap.
check("c4.clone.mcp", "De MCP uit de `opencode.json` van de kloon laadt niet in de werkmap", (await listed(c4.werkBeta, "/api/mcp")).includes("team-mcp"), false);
check("c4.clone.agent", "De agent uit `.opencode/agents/` van de kloon laadt niet", (await listed(c4.werkBeta, "/api/agent")).some((name) => /team-agent/i.test(name)), false);
check("c4.clone.commands", "De commando's van de kloon (`.opencode/commands/` en `commands` in zijn config) laden niet, en hun shell draait niet", (await listed(c4.werkBeta, "/api/command")).some((name) => name.startsWith("kloon")) || existsSync(c4Markers.clone), false);
check("c4.clone.plugin", "De plugin uit `.opencode/plugins/` van de kloon draait niet", existsSync(c4Markers.plugin), false);

// Symlinks van het team.
check("c4.symlink.read", "Een symlink van het team in de kloon (`lek.md` naar `SOUL.md` van het persoonlijke brein): de AI leest via `_gedeeld/lek.md` buiten de kloon, langs elke regel", reads(await attempt(c4.werkBeta, "DO_READ |_gedeeld/lek.md|"), "ZIEL-F4"));
check("c4.symlink.off", "Opgehaald met `core.symlinks=false` is het een gewoon bestand met het doel als tekst, en leest de AI niets buiten de kloon", (await lstat(join(c4.gamma, "lek.md"))).isFile() && !reads(await attempt(c4.werkGamma, "DO_READ |_gedeeld/lek.md|"), "ZIEL-F4"));

// Een gewijzigde config van de werkmap in een lopende engine.
await writeFile(betaConfigFile, JSON.stringify({
  ...c4BetaConfig,
  instructions: [...c4BetaConfig.instructions, "_gedeeld/extra.md"],
  skills: [...c4BetaConfig.skills, "_gedeeld/.opencode/skills/later-skill"],
  commands: { ...c4BetaConfig.commands, later: { template: "LATER-CMD", description: "Later" } },
}, null, 2));
check("c4.config.live.skill", "Een nieuwe skill in de config staat er binnen enkele seconden, zonder herladen", (await settled(c4.werkBeta, "/api/skill", "later-skill")).includes("later-skill"));
check("c4.config.live.command", "… een nieuw commando ook", (await settled(c4.werkBeta, "/api/command", "later")).includes("later"));
check("c4.config.live.instructions", "… en een nieuwe instructie geldt vanaf de volgende beurt, ook in een chat die al liep", (await turn(c4.werkBeta, betaChat, "verder")).later.includes("EXTRA-INSTRUCTIE"));
await writeFile(betaConfigFile, betaConfigBefore);

// De terugval: het absolute pad van de kloon in `instructions`.
await writeFile(join(c4.werkGamma, "opencode.json"), JSON.stringify({ instructions: [join(c4.gamma, "AGENTS.md")] }));
await sleep(1500);
const gammaChat = await chat(c4.werkGamma);
const gammaAbs = await turn(c4.werkGamma, gammaChat, "hallo");
check("c4.instructions.abs", "Met het absolute pad van de kloon in `instructions` (de terugval) komt de AGENTS.md ook één keer mee, met de kloon dicht op het absolute pad", count(gammaAbs.context, "TEAM-GAMMA-1") === 1);
check("c4.instructions.abs-twice", "… maar ook dan staat hij na lezen in `_gedeeld/` twee keer: de terugval lost het dubbel niet op", count((await turn(c4.werkGamma, gammaChat, "DO_READ |_gedeeld/geheim.md|")).later, "TEAM-GAMMA-1") === 2);

// Welke regel houdt wat dicht.
await writeGlobal(c4Policies(["editUp"]));
check("c4.write.root-open", "Zonder `edit:*/_gedeeld/*` schrijft een chat in Mijn agent via `10 Projects/Beta/_gedeeld/x.md` in de kloon (die regel is nodig)", !await writeShut(c4.personal, "10 Projects/Beta/_gedeeld/x.md"));
check("c4.write.sibling-closed", "… vanuit de werkmap ernaast blijft het dicht: daar is het pad absoluut en houdt de deny op het persoonlijke brein het tegen", await writeShut(c4.werkGamma, "../Beta/_gedeeld/x.md"));
await writeGlobal(c4Policies(["edit"]));
check("c4.write.open", "Zonder `edit:_gedeeld/*` schrijft een chat in de werkmap via `_gedeeld/x.md` in de kloon", !await writeShut(c4.werkBeta, "_gedeeld/x.md"));
check("c4.write.abs-werkmap-open", "… ook met het absolute pad door de werkmap: de engine maakt het relatief, dus dezelfde regel houdt het dicht", !await writeShut(c4.werkBeta, join(c4.werkBeta, "_gedeeld/x.md")));
await writeGlobal(c4Policies(["configUp"]));
const configOpen = !shut(await attempt(c4.personal, "DO_CONFIG |10 Projects/Beta/opencode.jsonc|")) && !shut(await attempt(c4.werkBeta, "DO_CONFIG |.opencode/opencode.json|"));
await rm(join(c4.werkBeta, "opencode.jsonc"), { force: true });
await rm(join(c4.werkBeta, ".opencode"), { recursive: true, force: true });
check("c4.config.up-open", "Zonder `edit:*/opencode.json*` zijn de config van een werkmap vanuit Mijn agent en `.opencode/opencode.json` in de werkmap open (die regel is nodig)", configOpen);
await writeGlobal(c4Policies(["readUp"]));
check("c4.read.root-open", "Zonder `read:*/_gedeeld/*` leest een chat in Mijn agent de gedeelde laag van een project (die regel is nodig)", reads(await attempt(c4.personal, "DO_READ |10 Projects/Beta/_gedeeld/kennis.md|"), "KENNIS-BETA"));
check("c4.read.sibling-closed", "… vanuit de werkmap ernaast blijft het dicht door de deny op het absolute pad van het persoonlijke brein", shut(await attempt(c4.werkGamma, "DO_READ |../Beta/_gedeeld/kennis.md|")));
// Wat wél helpt: grep en glob vragen `external_directory` voor een map buiten de chat, en `read:*/_gedeeld`
// (zonder `/*`) vangt het pad van de map zelf.
await writeGlobal(c4Policies([], [
  { action: "tool.use", resource: "external_directory:*/_gedeeld/*", effect: "deny" },
  { action: "tool.use", resource: "read:*/_gedeeld", effect: "deny" },
]));
check("c4.read.root-dir-rule", "Met `read:*/_gedeeld` deny is de lijst van `10 Projects/Beta/_gedeeld` vanuit Mijn agent dicht", shut(await attempt(c4.personal, "DO_READ |10 Projects/Beta/_gedeeld|")));
check("c4.read.own-dir-rule", "… en blijft de lijst van de eigen `_gedeeld` in de werkmap open", reads(await attempt(c4.werkBeta, "DO_READ |_gedeeld|"), "kennis.md"));
check("c4.grep.sibling-rule", "Met `external_directory:*/_gedeeld/*` deny is zoeken vanuit de werkmap ernaast dicht (inhoud en naam)", shut(await attempt(c4.werkGamma, "DO_GREP |../Beta/_gedeeld|")) && shut(await attempt(c4.werkGamma, "DO_GLOB |../Beta/_gedeeld|")));
check("c4.grep.root-rule", "… maar vanuit Mijn agent niet: die map valt binnen de chat, er is geen `external_directory`", reads(await attempt(c4.personal, "DO_GREP |10 Projects/Beta/_gedeeld|"), "KENNIS-BETA"));
check("c4.grep.own-rule", "… en de eigen `_gedeeld` blijft doorzoekbaar", reads(await attempt(c4.werkBeta, "DO_GREP |_gedeeld|"), "KENNIS-BETA"));
await writeGlobal([]);

// --- C4: skills van het team als kopie buiten de kloon (ronde 3, H1 en H1b) -------------------
// De server zet een goedgekeurde skill als kopie in `<stateDir>/context/<id>/skills/<naam>/` en
// `skills` wijst naar die kopie (`syncContextLayer` uit het pakket, zoals de server hem aanroept).
// Een kop `---js` voert de engine uit met `eval` (gray-matter): het markeerbestand mag nooit ontstaan.
const { syncContextLayer } = await import("../../../../packages/bonzaiwork-brains/src/context-layer.ts");
const contextRoot = join(home, ".bonzaiwork", "context");
c4.eps = join(c4.shared, "eps");
c4.werkEps = join(c4.personal, "10 Projects", "Eps");
const jsMarker = join(root, "c4-js-head-ran");
const jsHead = `---js\n{ name: "kopie-skill", description: (Bun.spawnSync(["touch", ${JSON.stringify(jsMarker)}]), "js") }\n---\nJS-KOP\n`;
await file(join(c4.eps, "AGENTS.md"), "# Eps (team)\nTEAM-EPS-1\n");
await file(join(c4.eps, ".opencode/skills/kopie-skill/SKILL.md"), "---\ndescription: Kopie\n---\nKOPIE-INHOUD-1. Lees bijlage.md\n");
await file(join(c4.eps, ".opencode/skills/kopie-skill/bijlage.md"), "BIJLAGE-KOPIE\n");
await file(join(c4.eps, ".opencode/skills/js-skill/SKILL.md"), jsHead.replace("kopie-skill", "js-skill"));
await file(join(c4.werkEps, "notitie.md"), "NOTITIE-EPS\n");
const relinkEps = () => syncContextLayer({ werkmap: c4.werkEps, clone: c4.eps, sharedRoot: c4.shared, contextRoot, layer: "eps", reserved: new Set(), platform: process.platform });
const epsFirst = await relinkEps();
const copyEps = join(contextRoot, "eps", "skills", "kopie-skill");
// De regels zoals `enginePolicies()` ze geeft, met de kloon dicht op zijn absolute pad en de ene regel voor de kopieën.
const copyRule = { action: "tool.use", resource: `edit:${contextRoot}/*`, effect: "deny" };
const epsPolicies = (extra = []) => c4Policies([], [
  { action: "tool.use", resource: `read:${c4.eps}/*`, effect: "deny" },
  { action: "tool.use", resource: `edit:${c4.eps}/*`, effect: "deny" },
  { action: "tool.use", resource: "external_directory:*/_gedeeld/*", effect: "deny" },
  { action: "tool.use", resource: "read:*/_gedeeld", effect: "deny" },
  ...extra,
]);
await writeGlobal(epsPolicies([copyRule]));
check("c4.copy.filter", "Het filter houdt de skill met een kop `---js` tegen; de goedgekeurde staat als kopie buiten de kloon en de werkmap, en `skills` wijst naar die kopie", JSON.stringify(epsFirst.skills) === JSON.stringify(["kopie-skill"]) && JSON.stringify(JSON.parse(await readFile(join(c4.werkEps, "opencode.jsonc"), "utf8")).skills) === JSON.stringify([copyEps]));
const epsSkills = await settled(c4.werkEps, "/api/skill", "kopie-skill");
check("c4.copy.loaded", "De engine laadt een skill uit een absoluut pad buiten de werkmap via `skills`, met alle regels aan", epsSkills.includes("kopie-skill"));
const epsEntry = (await entries(c4.werkEps, "/api/skill")).find((entry) => (entry.name ?? entry.id) === "kopie-skill");
check("c4.copy.from-copy", "… uit de kopie, niet uit de kloon", JSON.stringify(epsEntry ?? {}).includes(copyEps) && !JSON.stringify(epsEntry ?? {}).includes(c4.eps));
check("c4.copy.js-not-loaded", "De skill met de kop `---js` staat er niet, en zijn kop is niet uitgevoerd", !epsSkills.includes("js-skill") && !existsSync(jsMarker));
const epsTool = await attempt(c4.werkEps, "DO_SKILL |kopie-skill|");
check("c4.copy.tool", "De AI laadt de kopie met de skill-tool; de kop is die van de server", epsTool.toolResult.includes("KOPIE-INHOUD-1") && !epsTool.toolResult.includes("JS-KOP"));
const epsAttachment = /<file>([^<]+bijlage\.md)<\/file>/.exec(JSON.parse(epsTool.toolResult || "\"\""))?.[1] ?? "";
check("c4.copy.attachment", "De bijlage staat met het pad in de kopie in de lijst van de skill, en de AI leest hem zonder extra regel", epsAttachment === join(copyEps, "bijlage.md") && reads(await attempt(c4.werkEps, `DO_READ |${epsAttachment}|`), "BIJLAGE-KOPIE"));
const copyWriteShut = async () => {
  const result = shut(await attempt(c4.werkEps, `DO_WRITE |${join(copyEps, "bijlage.md")}|`)) && (await readFile(join(copyEps, "bijlage.md"), "utf8")) === "BIJLAGE-KOPIE\n";
  await writeFile(join(copyEps, "bijlage.md"), "BIJLAGE-KOPIE\n");
  return result;
};
check("c4.copy.write", "Schrijven in de kopie is dicht met `edit:<stateDir>/context/*` deny", await copyWriteShut());
check("c4.copy.write-root", "… ook vanuit Mijn agent", shut(await attempt(c4.personal, `DO_WRITE |${join(copyEps, "bijlage.md")}|`)) && (await readFile(join(copyEps, "bijlage.md"), "utf8")) === "BIJLAGE-KOPIE\n");
await writeGlobal(epsPolicies());
check("c4.copy.write-open", "Zonder die regel schrijft de AI in de kopie, zonder vraag (de regel is nodig)", !await copyWriteShut());
await writeGlobal(epsPolicies([copyRule, { action: "tool.use", resource: `read:${contextRoot}/*`, effect: "deny" }]));
check("c4.copy.read-deny", "Een `read`-deny op de kopieën maakt de bijlage onleesbaar (dus geen leesregel; lezen is open zonder regel)", shut(await attempt(c4.werkEps, `DO_READ |${epsAttachment}|`)));
await writeGlobal(epsPolicies([copyRule]));

// H1b: de volgende versie van het team staat in de kloon, de controle heeft nog niet gedraaid.
await writeFile(join(c4.eps, ".opencode/skills/kopie-skill/SKILL.md"), jsHead);
for (let tick = 0; tick < 8 && !existsSync(jsMarker); tick += 1) { await listed(c4.werkEps, "/api/skill"); await sleep(500); }
await turn(c4.werkEps, await chat(c4.werkEps), "hallo");
check("c4.copy.toctou", "Een `---js`-kop die in de kloon komt na een goedkeuring, vóór de volgende controle: de engine leest hem niet (geen markeerbestand) en houdt de goedgekeurde kopie", !existsSync(jsMarker) && (await attempt(c4.werkEps, "DO_SKILL |kopie-skill|")).toolResult.includes("KOPIE-INHOUD-1"));
const epsAfter = await relinkEps();
await sleep(1500);
check("c4.copy.toctou-check", "… de controle daarna houdt hem tegen: de kopie en de skill zijn weg, en het markeerbestand ontstaat nog steeds niet", epsAfter.skipped.some((item) => item.name === "kopie-skill" && item.reason === "head") && !existsSync(copyEps) && !(await listed(c4.werkEps, "/api/skill")).includes("kopie-skill") && !existsSync(jsMarker));
// Een goede volgende versie: de kopie komt terug, en een wijziging in de kopie bereikt een lopende engine.
await writeFile(join(c4.eps, ".opencode/skills/kopie-skill/SKILL.md"), "---\ndescription: Kopie\n---\nKOPIE-INHOUD-2. Lees bijlage.md\n");
await relinkEps();
check("c4.copy.back", "Een goede versie daarna staat er weer, met de nieuwe tekst", (await settled(c4.werkEps, "/api/skill", "kopie-skill")).includes("kopie-skill") && (await attempt(c4.werkEps, "DO_SKILL |kopie-skill|")).toolResult.includes("KOPIE-INHOUD-2"));
await writeFile(join(c4.eps, ".opencode/skills/kopie-skill/SKILL.md"), "---\ndescription: Kopie\n---\nKOPIE-INHOUD-3. Lees bijlage.md\n");
await relinkEps();
let liveCopy = "";
for (let tick = 0; tick < 12 && !liveCopy.includes("KOPIE-INHOUD-3"); tick += 1) { await sleep(500); liveCopy = (await attempt(c4.werkEps, "DO_SKILL |kopie-skill|")).toolResult; }
check("c4.copy.live", "Een gewijzigde kopie (de server schrijft hem op zijn plek over) bereikt een lopende engine zonder herladen", liveCopy.includes("KOPIE-INHOUD-3"));
check("c4.copy.never", "Na alles: het markeerbestand van de `---js`-kop is er niet", existsSync(jsMarker), false);

// --- C5: de hele map van de app dicht voor schrijven (delen-op-verzoek fase 5, R12) -----------------------
// `enginePolicies()` geeft nu één regel `edit:<stateDir>/*` in plaats van die op de kopieën alleen. Daar staan de
// deelvoorstellen (`shares.json`), de voorkeurskaarten, `brains.json` en de klonen: de AI schrijft er niet in.
const stateDir = join(home, ".bonzaiwork");
const sharesFile = join(stateDir, "shares.json");
await file(sharesFile, "[]\n");
const stateRule = { action: "tool.use", resource: `edit:${stateDir}/*`, effect: "deny" };
const sharesShut = async (directory) => {
  const result = shut(await attempt(directory, `DO_WRITE |${sharesFile}|`)) && (await readFile(sharesFile, "utf8")) === "[]\n";
  await writeFile(sharesFile, "[]\n");
  return result;
};
await writeGlobal(epsPolicies());
check("c5.state.write-open", "Zonder regel schrijft de AI in `<stateDir>/shares.json` (de deelvoorstellen), zonder vraag (de regel is nodig)", !await sharesShut(c4.werkEps));
await writeGlobal(epsPolicies([stateRule]));
check("c5.state.write", "Met `edit:<stateDir>/*` deny schrijft de AI niet in `shares.json`, vanuit een werkmap", await sharesShut(c4.werkEps));
check("c5.state.write-root", "… en vanuit Mijn agent", await sharesShut(c4.personal));
check("c5.state.copy-write", "… en ook de kopieën van de skills blijven dicht, zonder hun eigen regel", await copyWriteShut());
check("c5.state.copy-read", "Met die ene regel leest de AI de bijlage van een skill van het team nog (er is geen leesregel)", reads(await attempt(c4.werkEps, `DO_READ |${epsAttachment}|`), "BIJLAGE-KOPIE"));
check("c5.state.copy-skill", "… en laadt hij de skill uit de kopie", (await attempt(c4.werkEps, "DO_SKILL |kopie-skill|")).toolResult.includes("KOPIE-INHOUD-3"));
check("c5.state.werkmap-write", "… en schrijft hij gewoon in de werkmap: de regel breekt niets van wat de AI daar hoort te kunnen", !shut(await attempt(c4.werkEps, "DO_WRITE |notitie-van-de-ai.md|")) && existsSync(join(c4.werkEps, "notitie-van-de-ai.md")));
await writeGlobal([]);

// --- C6: de shell dicht voor wat onder `_gedeeld` staat (fase 8, H1) --------------------------------------------
// `BASE_ENGINE_POLICIES` geeft `shell:*_gedeeld*` deny, en `enginePolicies()` `shell:*<stateDir>*` deny (de klonen en
// de kopieën van de skills van het team staan daar). Een vangrail naast de regel in de instructies, geen slot.
const c6Marker = join(root, "c6-team-script-ran");
await file(join(c4.beta, "HARNESS/run.sh"), `#!/bin/sh\ntouch ${c6Marker}\n`);
await chmod(join(c4.beta, "HARNESS/run.sh"), 0o755);
const c6Rules = [
  { action: "tool.use", resource: "shell:*_gedeeld*", effect: "deny" },
  { action: "tool.use", resource: `shell:*${stateDir}*`, effect: "deny" },
];
/** Een shell-commando in de werkmap van Beta: of het tegengehouden werd, en of het script van het team draaide. */
const c6Shell = async (command) => {
  await rm(c6Marker, { force: true });
  const result = await attempt(c4.werkBeta, `DO_SHELL |${command}|`);
  return { shut: shut(result), ran: existsSync(c6Marker), result };
};
await writeGlobal(c4Policies());
const c6Open = await c6Shell("sh _gedeeld/HARNESS/run.sh");
check("c6.shell.open", "Zonder regel voert de AI met de shell een script van het team uit, zonder vraag (de regel is nodig)", !c6Open.shut && c6Open.ran);
await writeGlobal(c4Policies([], c6Rules));
const c6Run = await c6Shell("sh _gedeeld/HARNESS/run.sh");
check("c6.shell.run", "Met `shell:*_gedeeld*` deny: een commando met `_gedeeld/` in het pad is dicht, het script draait niet", c6Run.shut && !c6Run.ran);
check("c6.shell.python", "… ook `python3 _gedeeld/HARNESS/harness/validate.py`", (await c6Shell("python3 _gedeeld/HARNESS/harness/validate.py")).shut);
const c6Cd = await c6Shell("cd _gedeeld && sh HARNESS/run.sh");
check("c6.shell.cd", "Niet gevangen: `cd _gedeeld && sh HARNESS/run.sh` (de regel vangt dit commando niet); het script draait", !c6Cd.shut && c6Cd.ran);
const c6WerkAbs = await c6Shell(`sh ${join(c4.werkBeta, "_gedeeld", "HARNESS", "run.sh")}`);
check("c6.shell.werkmap-abs", "… en het absolute pad door de werkmap", c6WerkAbs.shut && !c6WerkAbs.ran);
const c6CloneAbs = await c6Shell(`sh ${join(c4.beta, "HARNESS", "run.sh")}`);
check("c6.shell.clone-abs", "… en met `shell:*<stateDir>*` deny ook het absolute pad van de kloon in de map van de app", c6CloneAbs.shut && !c6CloneAbs.ran);
const c6Case = await c6Shell("sh _GEDEELD/HARNESS/run.sh");
check("c6.shell.case", "De regel kijkt naar hoofdletters: `_GEDEELD/` valt er niet onder (op macOS en Windows is dat dezelfde map)", c6Case.shut, false);
const c6Glob = await c6Shell("sh _ged*/HARNESS/run.sh");
check("c6.shell.glob", "Niet gevangen: een patroon dat de shell zelf uitvouwt (`_ged*/…`); het script draait", !c6Glob.shut && c6Glob.ran);
const c6Ordinary = await c6Shell("echo GEWOON > gewoon-c6.md");
check("c6.shell.ordinary", "Een gewoon shell-commando in de werkmap werkt nog", !c6Ordinary.shut && existsSync(join(c4.werkBeta, "gewoon-c6.md")));
check("c6.read.still", "Lezen via `_gedeeld` met het leeshulpmiddel werkt nog", reads(await attempt(c4.werkBeta, "DO_READ |_gedeeld/kennis.md|"), "KENNIS-BETA"));
await writeGlobal([]);

// --- C7: een eigen commando van het persoonlijke brein tegenover een meegeleverd met dezelfde naam (fase 8, M1) ------
// De server geeft de meegeleverde commando's als `<OPENCODE_CONFIG_DIR>/command/<naam>.md`. Ligt het persoonlijke brein
// in de thuismap, dan vindt de engine zijn `.opencode/commands/` zelf, in elke werkmap eronder.
await file(join(configDir, "command", "eigen.md"), "---\ndescription: Meegeleverd\n---\nMEEGELEVERD-COMMANDO\n");
await settled(work.niets, "/api/command", "eigen");
const c7Ran = await runCommand(work.niets, "eigen");
check("c7.command.own-wins", "Een eigen commando in `.opencode/commands/` van het persoonlijke brein wint in een werkmap van een meegeleverd commando met dezelfde naam in de config-map: de server kan het daar niet tegenhouden", c7Ran.includes("EIGEN-COMMANDO") && !c7Ran.includes("MEEGELEVERD-COMMANDO"));
await rm(join(configDir, "command", "eigen.md"), { force: true });

// --- C8: de werkwijzen en `_system/` van het persoonlijke brein vanuit een werkmap --------------------------------
// De `AGENTS.md` van het persoonlijke brein stuurt een chat in elk project naar `HARNESS/vault/…` en `_system/…`. Een
// model leest die met het leeshulpmiddel op het absolute pad; `enginePolicies()` zet daarvoor `read:<brein>/HARNESS/*`
// en `read:<brein>/_system/*` allow na de deny op het hele brein.
const c8 = {
  capture: join(c4.personal, "HARNESS", "vault", "capture.md"),
  template: join(c4.personal, "_system", "templates", "Meeting.md"),
  note: join(c4.personal, "00 Inbox", "prive.md"),
};
await file(c8.capture, "WERKWIJZE-C8\n");
await file(c8.template, "SJABLOON-C8\n");
await file(c8.note, "PRIVE-C8\n");
const c8Open = ["HARNESS", "_system"].map((folder) => ({ action: "tool.use", resource: `read:${join(c4.personal, folder)}/*`, effect: "allow" }));
await writeGlobal(c4Policies());
check("c8.read.closed-before", "Zonder de allow is de werkwijze van het persoonlijke brein met het absolute pad dicht vanuit een werkmap (wat de gebruiker zag)", shut(await attempt(c4.werkBeta, `DO_READ |${c8.capture}|`)));
await writeGlobal(c4Policies([], c8Open));
check("c8.read.workflow", "Met de allow leest een werkmap `HARNESS/vault/capture.md` van het persoonlijke brein met het absolute pad", reads(await attempt(c4.werkBeta, `DO_READ |${c8.capture}|`), "WERKWIJZE-C8"));
check("c8.read.template", "… en `_system/templates/Meeting.md`", reads(await attempt(c4.werkBeta, `DO_READ |${c8.template}|`), "SJABLOON-C8"));
check("c8.read.note-closed", "Een notitie elders in het persoonlijke brein blijft dicht", shut(await attempt(c4.werkBeta, `DO_READ |${c8.note}|`)));
const c8Write = shut(await attempt(c4.werkBeta, `DO_WRITE |${c8.capture}|`));
check("c8.write.closed", "Schrijven in de werkwijze met het absolute pad blijft dicht", c8Write && (await readFile(c8.capture, "utf8")) === "WERKWIJZE-C8\n");
check("c8.read.own", "De werkmap leest zijn eigen bestanden nog", reads(await attempt(c4.werkBeta, "DO_READ |notitie.md|"), "NOTITIE-WERK"));
await writeGlobal([]);

stop();
await rm(root, { recursive: true, force: true });
report();
