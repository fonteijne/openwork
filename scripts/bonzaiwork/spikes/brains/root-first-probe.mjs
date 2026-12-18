#!/usr/bin/env bun
/**
 * What the pinned OpenCode v2 engine does for a chat that runs in the root of the personal brain while the
 * conversation belongs to a project (docs/bonzaiwork/specs/project-chat-root/plan.md, §2: M1 to M17), measured on
 * the real engine with a stand-in model and invented data. Re-run after every engine pin bump (constants.json);
 * a changed answer prints UNEXPECTED and exits 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/root-first-probe.mjs
 *
 * How the engine and the stand-in model are started: probe-harness.mjs. The global policies below are what
 * `enginePolicies()` in packages/bonzaiwork-brains/src/server-hooks.ts writes for a personal brain.
 */
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { blocked, check, createProbe, file, report, sleep } from "./probe-harness.mjs";

const arg = (text, name) => new RegExp(`${name}\\|([^|]*)\\|`).exec(text)?.[1] ?? "";
// "DO_<NAME>" in the last user message; the arguments sit between bars: `DO_READ P|<path>|`.
const scripted = {
  READ: (_tools, text) => ["read", { path: arg(text, "P") }],
  WRITE: (_tools, text) => ["write", { path: arg(text, "P"), content: "WRITTEN\n" }],
  GREP: (_tools, text) => ["grep", { pattern: arg(text, "Q"), ...(arg(text, "P") ? { path: arg(text, "P") } : {}) }],
  GLOB: (_tools, text) => ["glob", { pattern: arg(text, "Q"), ...(arg(text, "P") ? { path: arg(text, "P") } : {}) }],
  SHELL: (_tools, text) => ["shell", { command: arg(text, "C") }],
  SUBREAD: (_tools, text) => ["subagent", { agent: "general", description: "probe", prompt: `DO_READ P|${arg(text, "P")}|` }],
};

const root = await mkdtemp(join(tmpdir(), "root-first-probe-"));
const home = join(root, "home");
const configDir = join(root, "engine-config");
const personal = join(root, "Persoonlijk");
const alpha = join(personal, "10 Projects", "Alpha");
const beta = join(personal, "10 Projects", "Beta");
const pluginDir = join(root, "probe-plugin");
const pluginLog = join(root, "plugin.log");

await file(join(personal, "AGENTS.md"), "# Mijn agent\nROOT-AGENTS\n");
await file(join(personal, "USER.md"), "# User\nUSER-SECRET\n");
await file(join(personal, "HARNESS/vault/capture.md"), "# Capture\nCAPTURE-WORKFLOW\n");
await file(join(personal, "_system/Registry.md"), "# Registry\nREGISTRY-1\n");
await file(join(personal, "00 Inbox/note.md"), "INBOX-NOTE\n");
await file(join(alpha, "Alpha.md"), "# Alpha\nHUB-ALPHA\n");
await file(join(alpha, "notes.md"), "ALPHA-NOTES\n");
await file(join(beta, "Beta.md"), "# Beta\nHUB-BETA\n");
await file(join(beta, "private.md"), "BETA-PRIVATE\n");

// A plugin that records what the engine tells it, denies one search, and moves one search path.
await mkdir(pluginDir, { recursive: true });
await writeFile(join(pluginDir, "package.json"), JSON.stringify({ type: "module" }));
await writeFile(join(pluginDir, "server.js"), `
import { appendFileSync } from "node:fs";
const log = (value) => appendFileSync(${JSON.stringify(pluginLog)}, JSON.stringify(value) + "\\n");
export default {
  id: "probe.scope",
  async setup(context) {
    const before = await context.tool.hook("execute.before", (event) => {
      if (event.tool === "grep" && event.input && event.input.pattern === "MOVE-ME") event.input.path = ${JSON.stringify(alpha)};
      log({ hook: "before", tool: event.tool, sessionID: event.sessionID, keys: Object.keys(event) });
    });
    const evaluate = await context.permission.hook("evaluate", async (event) => {
      let permissions = null;
      try { permissions = (await context.session.get({ sessionID: event.sessionID })).permissions ?? []; } catch (error) { permissions = String(error); }
      log({ hook: "evaluate", action: event.action, sessionID: event.sessionID, path: event.metadata?.path ?? null, permissions });
      if (event.action === "grep" && event.resources.includes("DENY-ME")) { event.effect = "deny"; event.message = "probe: search closed"; }
    });
    return async () => { await before.dispose(); await evaluate.dispose(); };
  },
};
`);

// Two plugins that do not run, to see how the engine reports them (M15): one whose setup throws, one that is not there.
const throwingDir = join(root, "probe-throwing-plugin");
await mkdir(throwingDir, { recursive: true });
await writeFile(join(throwingDir, "package.json"), JSON.stringify({ type: "module" }));
await writeFile(join(throwingDir, "server.js"), `export default { id: "probe.throws", async setup() { throw new Error("SETUP-BOOM"); } };`);
const missingDir = join(root, "probe-missing-plugin");

// The policies of a personal brain (enginePolicies): absolute denies for the whole brain, workflow folders readable.
const policies = [
  { action: "tool.use", resource: "shell:git *", effect: "deny" },
  { action: "tool.use", resource: "edit:*/opencode.json*", effect: "deny" },
  { action: "tool.use", resource: `read:${personal}/*`, effect: "deny" },
  { action: "tool.use", resource: `edit:${personal}/*`, effect: "deny" },
  { action: "tool.use", resource: `read:${personal}/HARNESS/*`, effect: "allow" },
  { action: "tool.use", resource: `read:${personal}/_system/*`, effect: "allow" },
];
const probe = await createProbe({ root, home, configDir, scripted });
await file(join(configDir, "opencode.json"), probe.engineConfig({
  plugins: [pluginDir, throwingDir, missingDir].map((folder) => ({ package: pathToFileURL(folder).href, options: {} })),
  experimental: { policies },
}));
const engine = await probe.start();
const { requests, api, idle, follow } = engine;
const events = follow(personal);
await sleep(2500);

const modelRef = { providerID: "standin", id: "m" };
const create = async (directory, extra = {}) => (await api(directory, "/api/session", "POST", { model: modelRef, location: { directory }, ...extra }))?.data?.id;
const toolOf = (since) => JSON.stringify(requests.slice(since).filter((request) => request.tools?.length).at(-1)?.messages?.filter((message) => message.role === "tool").at(-1)?.content ?? "");
/** One prompt in a chat; either it runs (`tool` is the tool result) or it stops at a permission request (`asked`). */
async function run(chat, directory, text) {
  const since = requests.length;
  await api(directory, `/api/session/${chat}/prompt`, "POST", { text, delivery: "steer" });
  for (let tick = 0; tick < 50; tick += 1) {
    await sleep(250);
    const pending = (await api(directory, `/api/session/${chat}/permission`))?.data ?? [];
    if (pending.length) return { asked: pending[0], tool: "" };
    if (tick > 4 && !(await engine.api(directory, "/api/session/active"))?.data?.[chat]) break;
  }
  return { asked: null, tool: toolOf(since) };
}
const closedByRule = (result) => result.tool.includes("Permission denied");
const reads = (result, text) => !result.asked && result.tool.includes(text);

const rules = (project) => [
  { action: "read", resource: "*", effect: "deny" },
  { action: "edit", resource: "*", effect: "deny" },
  { action: "read", resource: "/*", effect: "allow" },
  { action: "edit", resource: "/*", effect: "allow" },
  { action: "read", resource: project, effect: "allow" },
  { action: "read", resource: `${project}/*`, effect: "allow" },
  { action: "edit", resource: `${project}/*`, effect: "allow" },
  ...["HARNESS", "_system"].flatMap((folder) => [{ action: "read", resource: folder, effect: "allow" }, { action: "read", resource: `${folder}/*`, effect: "allow" }]),
];
const scoped = rules("10 Projects/Alpha");

// M1: the server may choose the id, and a second creation with it does not move the chat.
const chosen = "ses_aaaaaaaaaaaaROOTFIRSTPROBE001";
const made = await api(personal, "/api/session", "POST", { id: chosen, model: modelRef, location: { directory: personal }, metadata: { label: "m1" }, permissions: [{ action: "read", resource: "x", effect: "deny" }] });
const again = await api(personal, "/api/session", "POST", { id: chosen, model: modelRef, location: { directory: alpha } });
check("m1.id", "Een eigen `id` (`ses…`) bij het aanmaken wordt overgenomen, samen met `permissions` en `metadata`", made?.data?.id === chosen && made?.data?.permissions?.length === 1 && made?.data?.metadata?.label === "m1");
check("m1.again", "… en dezelfde `id` nog eens met een andere map geeft de bestaande chat terug, niet verplaatst", again?.data?.id === chosen && again?.data?.location?.directory?.endsWith("/Persoonlijk") === true);
const createdEvent = events.find((event) => event.type === "session.created" && event.data?.sessionID === chosen);
check("m1.event", "`session.created` meldt de uitvoermap en de meegegeven regels van de chat", createdEvent?.data?.location?.directory === made?.data?.location?.directory && createdEvent?.data?.permissions?.length === 1);

// M2/M3: which action and resource the engine builds, per tool.
const asking = (action) => [{ action, resource: "*", effect: "ask" }];
const asked = async (text, action, directory = personal) => (await run(await create(directory, { permissions: asking(action) }), directory, text)).asked;
const readAbs = await asked(`DO_READ P|${join(personal, "HARNESS/vault/capture.md")}|`, "read");
check("m2.relative", "In de root meldt de engine een pad binnen de root relatief, ook als het model een absoluut pad gaf", readAbs?.resources?.[0] === "HARNESS/vault/capture.md");
const readOut = await asked("DO_READ P|/etc/hosts|", "read");
check("m2.absolute", "… en een pad buiten de root absoluut", readOut?.resources?.[0] === "/etc/hosts");
const writeAsk = await asked(`DO_WRITE P|10 Projects/Alpha/x.md|`, "edit");
check("m3.edit", "`write` heet `edit`, met het pad relatief", writeAsk?.action === "edit" && writeAsk.resources[0] === "10 Projects/Alpha/x.md");
const grepAsk = await asked("DO_GREP Q|BETA-PRIVATE|", "grep");
check("m3.grep", "`grep` vraagt om het zoekpatroon, niet om een pad", grepAsk?.action === "grep" && grepAsk.resources[0] === "BETA-PRIVATE");
const globAsk = await asked("DO_GLOB Q|**/*.md|", "glob");
check("m3.glob", "`glob` vraagt om het patroon, niet om een pad", globAsk?.action === "glob" && globAsk.resources[0] === "**/*.md");
const shellAsk = await asked("DO_SHELL C|ls|", "shell");
check("m3.shell", "`shell` vraagt om de opdracht", shellAsk?.action === "shell" && shellAsk.resources[0] === "ls");
const outside = await asked("DO_READ P|/etc/hosts|", "external_directory");
check("m3.external", "Een pad buiten de root vraagt `external_directory` met de map", outside?.action === "external_directory" && outside.resources[0] === "/etc/*");

// M6: in the root, the absolute policies of a brain no longer apply.
const open = await create(personal);
check("m6.read", "Zonder sessieregels leest een chat in de root een ander project (`read:<root>/*` is absoluut, het pad is nu relatief)", reads(await run(open, personal, `DO_READ P|${join(beta, "private.md")}|`), "BETA-PRIVATE"));
check("m6.user", "… en `USER.md`", reads(await run(open, personal, `DO_READ P|${join(personal, "USER.md")}|`), "USER-SECRET"));
check("m6.write", "… en schrijft in een ander project", (await run(open, personal, `DO_WRITE P|${join(beta, "out.md")}|`)).tool.includes("successfully") && existsSync(join(beta, "out.md")));
await rm(join(beta, "out.md"), { force: true });
const base = await create(alpha);
check("m6.baseline", "Vanuit de projectmap blokkeert hetzelfde beleid het lezen van een ander project (de huidige stand)", blocked((await run(base, alpha, `DO_READ P|${join(beta, "private.md")}|`)).tool));

// M4/M5: the shape of the session rules.
const scopedChat = await create(personal, { permissions: scoped });
check("m4.own", "Met de sessieregels is het eigen project leesbaar", reads(await run(scopedChat, personal, `DO_READ P|${join(alpha, "notes.md")}|`), "ALPHA-NOTES"));
check("m4.workflows", "… en de werkwijzen (`HARNESS/`, `_system/`)", reads(await run(scopedChat, personal, "DO_READ P|HARNESS/vault/capture.md|"), "CAPTURE-WORKFLOW") && reads(await run(scopedChat, personal, "DO_READ P|_system/Registry.md|"), "REGISTRY-1"));
check("m4.other", "… en een ander project niet", closedByRule(await run(scopedChat, personal, `DO_READ P|${join(beta, "private.md")}|`)));
check("m4.user", "… en `USER.md` niet", closedByRule(await run(scopedChat, personal, `DO_READ P|${join(personal, "USER.md")}|`)));
check("m4.list", "… en de lijst van `10 Projects` niet", closedByRule(await run(scopedChat, personal, `DO_READ P|${join(personal, "10 Projects")}|`)));
check("m4.write", "… schrijven in het eigen project wel, in een ander project, `HARNESS/` en de inbox niet", (await run(scopedChat, personal, `DO_WRITE P|${join(alpha, "out.md")}|`)).tool.includes("successfully")
  && closedByRule(await run(scopedChat, personal, `DO_WRITE P|${join(beta, "out.md")}|`)) && closedByRule(await run(scopedChat, personal, `DO_WRITE P|${join(personal, "HARNESS/x.md")}|`)) && closedByRule(await run(scopedChat, personal, `DO_WRITE P|${join(personal, "00 Inbox/x.md")}|`)));
await rm(join(alpha, "out.md"), { force: true });
const outsideRead = await run(scopedChat, personal, "DO_READ P|/etc/hosts|");
const outsideBase = await run(base, alpha, "DO_READ P|/etc/hosts|");
check("m4.outside", "Een pad buiten de root blijft zoals het was: de engine leest het zonder vraag, in de root-chat net als vanuit de projectmap (`allow /*` verandert dat niet)", reads(outsideRead, "localhost") && reads(outsideBase, "localhost"));
check("m5.policy", "Een sessieregel heft een beleidsregel van de server niet op (`opencode.json` in het eigen project blijft dicht)", blocked((await run(scopedChat, personal, `DO_WRITE P|${join(alpha, "opencode.json")}|`)).tool));

// M7: search ignores the read rules.
const scopedGrep = await run(scopedChat, personal, "DO_GREP Q|BETA-PRIVATE|");
check("m7.grep", "`grep` zonder pad in de root vindt een ander project, ondanks de sessieregels", scopedGrep.tool.includes("BETA-PRIVATE") || scopedGrep.tool.includes("private.md"));
check("m7.grep-user", "… en `USER.md`", (await run(scopedChat, personal, "DO_GREP Q|USER-SECRET|")).tool.includes("USER.md"));
check("m7.glob", "`glob` zonder pad in de root lijst de hele root", (await run(scopedChat, personal, "DO_GLOB Q|**/*.md|")).tool.includes("private.md"));
check("m7.baseline", "Vanuit de projectmap vindt `grep` zonder pad niets buiten het project (de huidige stand)", (await run(base, alpha, "DO_GREP Q|BETA-PRIVATE|")).tool.includes("No matches"));

// M8: what a plugin can do.
await run(scopedChat, personal, `DO_GREP Q|ALPHA-NOTES| P|${alpha}|`);
const lines = (await readFile(pluginLog, "utf8").catch(() => "")).split("\n").filter(Boolean).map((line) => JSON.parse(line));
const evaluated = lines.filter((line) => line.hook === "evaluate" && line.action === "grep" && line.sessionID === scopedChat);
check("m8.session", "Een plugin ziet bij `grep` het chat-id en het gevraagde pad, en leest de `permissions` van de chat met `session.get({ sessionID })`", evaluated.some((line) => line.path === alpha && Array.isArray(line.permissions) && line.permissions.length === scoped.length));
check("m8.default", "… maar zonder `path` in de aanroep is het pad leeg: de standaardmap (de root) moet de plugin zelf invullen", evaluated.some((line) => line.path === null));
check("m8.deny", "… weigert een aanvraag met een eigen melding", (await run(scopedChat, personal, "DO_GREP Q|DENY-ME|")).tool.includes("probe: search closed"));
const moved = await run(scopedChat, personal, "DO_GREP Q|MOVE-ME|");
check("m8.mutate", "… en past het pad van een zoekopdracht aan vóór de uitvoering", moved.tool.includes("No matches") && lines.length > 0);

// M9: sub-tasks and forks.
// A fresh chat: every request carries the earlier tool results of its chat.
const subChat = await create(personal, { permissions: scoped });
const sinceSub = requests.length;
await api(personal, `/api/session/${subChat}/prompt`, "POST", { text: `DO_SUBREAD P|${join(beta, "private.md")}|`, delivery: "steer" });
await sleep(7000);
await idle(personal);
const subResults = requests.slice(sinceSub).filter((request) => request.tools?.length).flatMap((request) => (request.messages ?? []).filter((message) => message.role === "tool").map((message) => JSON.stringify(message.content)));
check("m9.subtask", "Een sub-taak die een ander project leest wordt geweigerd: hij neemt de regels van de chat over", subResults.some((result) => result.includes("Permission denied")) && !subResults.some((result) => result.includes("BETA-PRIVATE")));
const list = (await api(personal, "/api/session?limit=100"))?.data ?? [];
const child = list.find((session) => session.parentID === subChat);
check("m9.child", "… en het kind-id heeft dezelfde `permissions`", JSON.stringify(child?.permissions) === JSON.stringify(scoped));

// M10: forks.
const history = (await api(personal, `/api/session/${scopedChat}/message?limit=50&order=asc`))?.data ?? [];
const firstUser = history.find((message) => message.type === "user")?.id;
const mark = events.length;
const fork = await api(personal, `/api/session/${scopedChat}/fork`, "POST", firstUser ? { before: firstUser } : {});
await sleep(1500);
const afterFork = events.slice(mark);
check("m10.fork", "Een fork neemt `permissions` over en meldt zich als `session.forked` met de bron als `parentID`, niet als `session.created`", JSON.stringify(fork?.data?.permissions) === JSON.stringify(scoped)
  && afterFork.some((event) => event.type === "session.forked" && event.data?.sessionID === fork?.data?.id && event.data?.parentID === scopedChat) && !afterFork.some((event) => event.type === "session.created"));
const forkWithId = await api(personal, `/api/session/${scopedChat}/fork`, "POST", { id: "ses_chosen_by_client" });
check("m10.id", "De fork-aanvraag negeert een meegestuurd `id`: de server kan het id van een fork niet vooraf vastleggen", typeof forkWithId?.data?.id === "string" && forkWithId.data.id !== "ses_chosen_by_client");

// M11: instruction entries.
const entry = (chat, key, value) => fetch(`${engine.url}/api/experimental/session/${chat}/instructions/entries/${key}?${engine.at(personal)}`, { method: "PUT", headers: { authorization: engine.authorization, "content-type": "application/json" }, body: JSON.stringify({ value }) });
const entryChat = await create(personal, { permissions: scoped });
const putText = await entry(entryChat, "bonzaiwork.project", "ENTRY-TEXT: hub van Alpha");
const putJson = await entry(entryChat, "bonzaiwork.json", { hub: "ENTRY-JSON" });
const before = requests.length;
await api(personal, `/api/session/${entryChat}/prompt`, "POST", { text: "hallo", delivery: "steer" });
await sleep(3000);
const entryContext = JSON.stringify(requests.slice(before).find((request) => request.tools?.length)?.messages ?? []);
check("m11.entry", "Een instructie-ingang (tekst of JSON) komt als `<context key=…>` in de beurt, zonder extra gebruikersbericht", putText.status === 204 && putJson.status === 204 && entryContext.includes("ENTRY-TEXT") && entryContext.includes("ENTRY-JSON") && entryContext.includes("bonzaiwork.project"));
const tooBig = await entry(entryChat, "bonzaiwork.big", "x".repeat(300 * 1024));
check("m11.limit", "… tot een grens: een te grote ingang wordt geweigerd", tooBig.status >= 400);

// M12: permissions can be patched.
const patched = await api(personal, `/api/session/${entryChat}`, "PATCH", { permissions: [] });
check("m12.patch", "`PATCH /api/session/:id` kan de `permissions` van een chat wissen (de proxy moet dat weigeren)", (patched?.data?.permissions ?? []).length === 0 && !patched?._tag);

// M13: the shell.
const shellRead = await run(scopedChat, personal, `DO_SHELL C|cat '${join(beta, "private.md")}'|`);
check("m13.shell", "De shell leest een ander project, ook met de sessieregels en de beleidsregels (bekende grens, ook vanuit de projectmap)", shellRead.tool.includes("BETA-PRIVATE") && (await run(base, alpha, `DO_SHELL C|cat '${join(beta, "private.md")}'|`)).tool.includes("BETA-PRIVATE"));

// M14: moving a chat.
const movable = await create(alpha);
const move = await api(alpha, `/api/session/${movable}/move`, "POST", { directory: personal });
await sleep(800);
const moveHistory = (await api(personal, `/api/session/${movable}/message?limit=20&order=asc`))?.data ?? [];
check("m14.move", "`move` verplaatst een chat en legt een `location-switched`-bericht in de geschiedenis (daarom niet gekozen)", move === "" && moveHistory.some((message) => message.type === "location-switched" && message.previous?.location?.directory?.endsWith("/Alpha")));

// M15: how the engine reports a plugin that does not run. The server places a chat in the root only when the scope
// plugin is listed as active (plan §3.9): the list says so for the plugin that runs, and says "failed" for the others.
const listed = (await api(personal, "/api/plugin"))?.data ?? [];
const running = listed.find((entry) => entry.id === "probe.scope");
const thrown = listed.find((entry) => entry.id === "probe.throws");
const unloadable = listed.filter((entry) => !entry.id && entry.state?.status === "failed");
check("m15.list", "`GET /api/plugin` noemt een plugin die draait `active`, een plugin waarvan `setup` faalt `failed` met de foutmelding, en een plugin die niet te laden is `failed` zonder id; de engine blijft werken", running?.state?.status === "active" && thrown?.state?.status === "failed" && String(thrown.state.error).includes("SETUP-BOOM") && unloadable.length >= 1);

// M16: the first question for a location is answered with an empty list, which starts it; a moment later the list is complete.
const fresh = join(root, "Nieuwe map");
await file(join(fresh, "x.md"), "x\n");
const firstAnswer = (await api(fresh, "/api/plugin"))?.data ?? [];
let completeList = [];
for (let tick = 0; tick < 40 && !completeList.length; tick += 1) {
  await sleep(250);
  completeList = (await api(fresh, "/api/plugin"))?.data ?? [];
}
console.log(`(m16: the first answer for a new folder had ${firstAnswer.length} entries; the list was complete ${completeList.length ? "within 10 s" : "never"})`);
check("m16.cold", "De eerste vraag om `GET /api/plugin` voor een map die de engine nog niet gebruikt geeft een lege lijst (en start de map): wie wil weten of een plugin draait vraagt opnieuw; binnen enkele seconden staat de plugin als `active` in de lijst", completeList.some((entry) => entry.id === "probe.scope" && entry.state?.status === "active"));

// M17: an event stream that opens later is told nothing of what happened before it. The server remembers which chats it
// placed only for the moment the engine announces them, so that memory does not have to survive a restart.
const lateEvents = follow(personal);
await sleep(2500);
check("m17.replay", "Een eventstroom die opent nadat chats zijn gemaakt krijgt geen `session.created` van die chats (geen herhaling): de server hoeft zijn lijst van geplaatste chats een herstart niet te laten overleven", lateEvents.length > 0 && !lateEvents.some((event) => event.type === "session.created"));

engine.stop();
await rm(root, { recursive: true, force: true });
report();
