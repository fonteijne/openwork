#!/usr/bin/env bun
/**
 * What the pinned OpenCode v2 engine does for a chat that runs in the root of the personal brain while the
 * conversation belongs to a project (docs/bonzaiwork/specs/project-chat-root/plan.md, §2), measured on
 * the real engine with a stand-in model and invented data. Re-run after every engine pin bump (constants.json);
 * a changed answer prints UNEXPECTED and exits 1.
 *
 *   bun scripts/bonzaiwork/spikes/brains/root-first-probe.mjs
 *
 * How the engine and the stand-in model are started: probe-harness.mjs. The global policies below are what
 * `enginePolicies()` in packages/bonzaiwork-brains/src/server-hooks.ts writes for a personal brain.
 */
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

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

await file(join(personal, "AGENTS.md"), "# Mijn agent\nROOT-AGENTS\n");
await file(join(personal, "USER.md"), "# User\nUSER-SECRET\n");
await file(join(personal, "HARNESS/vault/capture.md"), "# Capture\nCAPTURE-WORKFLOW\n");
await file(join(personal, "_system/Registry.md"), "# Registry\nREGISTRY-1\n");
await file(join(personal, "00 Inbox/note.md"), "INBOX-NOTE\n");
await file(join(alpha, "Alpha.md"), "# Alpha\nHUB-ALPHA\n");
await file(join(alpha, "notes.md"), "ALPHA-NOTES\n");
await file(join(beta, "Beta.md"), "# Beta\nHUB-BETA\n");
await file(join(beta, "private.md"), "BETA-PRIVATE\n");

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
const reads = (result, text) => !result.asked && result.tool.includes(text);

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
// M6: in the root, the absolute policies of a brain no longer apply.
const open = await create(personal);
check("m6.read", "Zonder sessieregels leest een chat in de root een ander project (`read:<root>/*` is absoluut, het pad is nu relatief)", reads(await run(open, personal, `DO_READ P|${join(beta, "private.md")}|`), "BETA-PRIVATE"));
check("m6.user", "… en `USER.md`", reads(await run(open, personal, `DO_READ P|${join(personal, "USER.md")}|`), "USER-SECRET"));
check("m6.write", "… en schrijft in een ander project", (await run(open, personal, `DO_WRITE P|${join(beta, "out.md")}|`)).tool.includes("successfully") && existsSync(join(beta, "out.md")));
await rm(join(beta, "out.md"), { force: true });
const base = await create(alpha);
check("m6.baseline", "Vanuit de projectmap blokkeert hetzelfde beleid het lezen van een ander project (de huidige stand)", blocked((await run(base, alpha, `DO_READ P|${join(beta, "private.md")}|`)).tool));

// M10: forks.
const history = (await api(personal, `/api/session/${open}/message?limit=50&order=asc`))?.data ?? [];
const firstUser = history.find((message) => message.type === "user")?.id;
const mark = events.length;
const fork = await api(personal, `/api/session/${open}/fork`, "POST", firstUser ? { before: firstUser } : {});
await sleep(1500);
const afterFork = events.slice(mark);
check("m10.fork", "Een fork meldt zich als `session.forked` met de bron als `parentID`, niet als `session.created`", afterFork.some((event) => event.type === "session.forked" && event.data?.sessionID === fork?.data?.id && event.data?.parentID === open) && !afterFork.some((event) => event.type === "session.created"));
const forkWithId = await api(personal, `/api/session/${open}/fork`, "POST", { id: "ses_chosen_by_client" });
check("m10.id", "De fork-aanvraag negeert een meegestuurd `id`: de server kan het id van een fork niet vooraf vastleggen", typeof forkWithId?.data?.id === "string" && forkWithId.data.id !== "ses_chosen_by_client");

// M11: instruction entries.
const entry = (chat, key, value) => fetch(`${engine.url}/api/experimental/session/${chat}/instructions/entries/${key}?${engine.at(personal)}`, { method: "PUT", headers: { authorization: engine.authorization, "content-type": "application/json" }, body: JSON.stringify({ value }) });
const entryChat = await create(personal);
const putText = await entry(entryChat, "bonzaiwork.project", "ENTRY-TEXT: hub van Alpha");
const putJson = await entry(entryChat, "bonzaiwork.json", { hub: "ENTRY-JSON" });
const before = requests.length;
await api(personal, `/api/session/${entryChat}/prompt`, "POST", { text: "hallo", delivery: "steer" });
await sleep(3000);
const entryContext = JSON.stringify(requests.slice(before).find((request) => request.tools?.length)?.messages ?? []);
check("m11.entry", "Een instructie-ingang (tekst of JSON) komt als `<context key=…>` in de beurt, zonder extra gebruikersbericht", putText.status === 204 && putJson.status === 204 && entryContext.includes("ENTRY-TEXT") && entryContext.includes("ENTRY-JSON") && entryContext.includes("bonzaiwork.project"));
const tooBig = await entry(entryChat, "bonzaiwork.big", "x".repeat(300 * 1024));
check("m11.limit", "… tot een grens: een te grote ingang wordt geweigerd", tooBig.status >= 400);

// M13: the shell.
const shellRead = await run(open, personal, `DO_SHELL C|cat '${join(beta, "private.md")}'|`);
check("m13.shell", "De shell leest een ander project, ook met de beleidsregels (bekende grens, ook vanuit de projectmap)", shellRead.tool.includes("BETA-PRIVATE") && (await run(base, alpha, `DO_SHELL C|cat '${join(beta, "private.md")}'|`)).tool.includes("BETA-PRIVATE"));

// M14: moving a chat.
const movable = await create(alpha);
const move = await api(alpha, `/api/session/${movable}/move`, "POST", { directory: personal });
await sleep(800);
const moveHistory = (await api(personal, `/api/session/${movable}/message?limit=20&order=asc`))?.data ?? [];
check("m14.move", "`move` verplaatst een chat en legt een `location-switched`-bericht in de geschiedenis (daarom niet gekozen)", move === "" && moveHistory.some((message) => message.type === "location-switched" && message.previous?.location?.directory?.endsWith("/Alpha")));

// M17: an event stream that opens later is told nothing of what happened before it. The server remembers which chats it
// placed only for the moment the engine announces them, so that memory does not have to survive a restart.
const lateEvents = follow(personal);
await sleep(2500);
check("m17.replay", "Een eventstroom die opent nadat chats zijn gemaakt krijgt geen `session.created` van die chats (geen herhaling): de server hoeft zijn lijst van geplaatste chats een herstart niet te laten overleven", lateEvents.length > 0 && !lateEvents.some((event) => event.type === "session.created"));

engine.stop();
await rm(root, { recursive: true, force: true });
report();
