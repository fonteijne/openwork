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
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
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

stop();
await rm(root, { recursive: true, force: true });
report();
