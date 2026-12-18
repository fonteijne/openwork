#!/usr/bin/env bun
/**
 * Personal connections (docs/bonzaiwork/specs/personal-connections, §7): what the pinned OpenCode v2 engine does
 * with a connection that is registered, removed, signed in to and denied, measured with a stand-in model that calls
 * a scripted tool and synthetic MCP servers (one plain, two OAuth-protected). Nothing leaves this computer and no
 * real service, profile or installed app is touched. OPENCODE_V2_BIN skips the download.
 *
 *   bun scripts/bonzaiwork/spikes/connections/engine-probe.mjs
 *
 * A connection is registered the way OpenWork registers it (no `codemode` setting), so the engine's Code Mode is on:
 * the model reaches a service's tools through one `execute` tool, `tools.<name>.<tool>()`. A second connection is
 * registered with `codemode: false` to measure the direct-tool form as well.
 *
 * M-1 a registration is per folder      M-2 removal reaches an open chat by its next turn, a stale call is refused
 * M-3 registering again restores it     M-4 one sign-in serves every folder and survives removal
 * M-5 a sign-in is keyed by name and address together     M-6 a per-conversation deny works in a shared folder
 * M-7 a rule that asks first still asks for a tool called through Code Mode
 * A changed answer prints UNEXPECTED and exits 1.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { check, createProbe, file, report, sleep } from "../brains/probe-harness.mjs";
import { startService } from "./synthetic-service.mjs";

const root = await mkdtemp(join(tmpdir(), "personal-connections-probe-"));
const plain = await startService("plain");
const one = await startService("one", { oauth: true });
const two = await startService("two", { oauth: true });
const folders = Object.fromEntries(["A", "B", "C", "D", "S"].map((key) => [key, join(root, `project-${key}`)]));
for (const folder of Object.values(folders)) await file(join(folder, "n.md"), "x\n");

const probe = await createProbe({ root, home: join(root, "home"), configDir: join(root, "config"), scripted: {
  PING: () => ["execute", { code: "return await tools.my_plain.ping({});" }],
  SEND: () => ["execute", { code: "return await tools.my_plain.send({});" }],
  DIRECT: () => ["my_direct_ping", {}],
} });
await file(join(root, "config", "opencode.json"), probe.engineConfig({ permissions: [{ action: "my_plain_send", resource: "*", effect: "ask" }] }));
const engine = await probe.start();

const put = (folder, name, url, extra = {}) => engine.api(folder, `/api/experimental/mcp/${name}`, "PUT", { config: { type: "remote", url, ...extra } });
const del = (folder, name) => engine.api(folder, `/api/experimental/mcp/${name}`, "DELETE");
/** Whether a turn's instructions list the service's tools for Code Mode (`tools.<name>.`). */
const listed = (before, name = "my_plain") => engine.requests.slice(before).filter((entry) => entry.tools?.length).some((entry) => entry.messages.some((message) => message.role === "system" && JSON.stringify(message.content).includes(`tools.${name}.`)));
/** Whether a turn was offered a direct tool of that name. */
const offered = (before, tool) => engine.requests.slice(before).filter((entry) => entry.tools?.length).some((entry) => entry.tools.some((item) => item.function?.name === tool));
const unknown = "Unknown tool 'my_plain.ping'";
const statusOf = async (folder, name) => { await sleep(600); const entry = (await engine.entries(folder, "/api/mcp")).find((item) => item.name === name); return entry ? entry.status.status : "absent"; };

// M-1 .. M-3: one plain service registered under the reserved engine name in two folders.
await put(folders.A, "my_plain", plain.url);
await put(folders.B, "my_plain", plain.url);
await put(folders.A, "my_direct", plain.url, { codemode: false });
await engine.settled(folders.A, "/api/mcp", "my_plain");
await engine.settled(folders.B, "/api/mcp", "my_plain");
await engine.settled(folders.A, "/api/mcp", "my_direct");
await sleep(1500);
const chatA = await engine.chat(folders.A);
const chatB = await engine.chat(folders.B);
let calls = plain.state.calls.length;
await engine.turn(folders.A, chatA, "DO_PING");
await engine.turn(folders.B, chatB, "DO_PING");
check("M-1.both", "M-1: the same connection is called from a chat in each of two folders", plain.state.calls.length - calls === 2);

await del(folders.A, "my_plain");
await sleep(300);
calls = plain.state.calls.length;
let before = engine.requests.length;
const afterRemoval = await engine.turn(folders.A, chatA, "DO_PING");
const staleCatalog = listed(before);
check("M-2.refused", "M-2: the call the model still makes in the open chat is refused by the engine (\"Unknown tool\")", afterRemoval.toolResult.includes(unknown));
check("M-2.never-reached", "M-2: … and never reaches the service", plain.state.calls.length === calls);
check("M-2.open-chat-stale", "M-2: … though that open chat's instructions may still name the service (they are fixed per chat)", staleCatalog, true);
before = engine.requests.length;
const freshChat = await engine.chat(folders.A);
const freshTurn = await engine.turn(folders.A, freshChat, "DO_PING");
check("M-2.new-chat", "M-2: a chat started after the removal is not told about the service, and its call is refused too", !listed(before) && freshTurn.toolResult.includes(unknown) && plain.state.calls.length === calls);
calls = plain.state.calls.length;
await engine.turn(folders.B, chatB, "DO_PING");
check("M-1.other-folder", "M-1: the other folder's registration is untouched", plain.state.calls.length - calls === 1);

await put(folders.A, "my_plain", plain.url);
await engine.settled(folders.A, "/api/mcp", "my_plain");
await sleep(1500);
calls = plain.state.calls.length;
await engine.turn(folders.A, chatA, "DO_PING");
check("M-3.again", "M-3: registered again, the same open chat can call it", plain.state.calls.length - calls === 1);

// The direct-tool form (a service registered with `codemode: false`) behaves the same way.
calls = plain.state.calls.length;
await engine.turn(folders.A, chatA, "DO_DIRECT");
check("M-2.direct-called", "M-2: a service registered without Code Mode is called as a direct tool", plain.state.calls.length - calls === 1);
await del(folders.A, "my_direct");
await sleep(300);
calls = plain.state.calls.length;
before = engine.requests.length;
const directRemoved = await engine.turn(folders.A, chatA, "DO_DIRECT");
check("M-2.direct", "M-2: removed, the direct tool is not offered, its call is refused (\"No tool named\") and never reaches the service", !offered(before, "my_direct_ping") && directRemoved.toolResult.includes("No tool named") && plain.state.calls.length === calls);

// M-4, M-5: sign in once, for an OAuth service.
await put(folders.A, "my_svc", one.url);
check("M-4.needs-auth", "M-4: before sign-in the connection asks for it", await statusOf(folders.A, "my_svc") === "needs_auth");
const integration = (await engine.entries(folders.A, "/api/integration")).find((entry) => entry.name === "my_svc" && entry.metadata?.source === "mcp");
const method = integration?.methods?.find((entry) => entry.type === "oauth");
const attempt = (await engine.api(folders.A, `/api/integration/${integration.id}/connect/oauth`, "POST", { methodID: method.id }))?.data;
await fetch(attempt.url, { redirect: "follow" });
for (let tick = 0; tick < 40; tick += 1) {
  const status = (await engine.api(folders.A, `/api/integration/${integration.id}/connect/oauth/${attempt.attemptID}`))?.data?.status;
  if (status !== "pending") break;
  await sleep(250);
}
check("M-4.signed-in", "M-4: after one sign-in the connection is connected", await statusOf(folders.A, "my_svc") === "connected");
await put(folders.B, "my_svc", one.url);
check("M-4.other-folder", "M-4: another folder registering the same name and address is connected without signing in", await statusOf(folders.B, "my_svc") === "connected");
await del(folders.A, "my_svc");
await put(folders.A, "my_svc", one.url);
check("M-4.survives-removal", "M-4: removed and registered again, it is connected without signing in", await statusOf(folders.A, "my_svc") === "connected");
check("M-4.once", "M-4: the service asked for authorization once, however many folders and registrations", one.state.authorizations === 1);
await put(folders.C, "my_svc", two.url);
check("M-5.other-address", "M-5: the same name with another address needs its own sign-in", await statusOf(folders.C, "my_svc") === "needs_auth");
await put(folders.D, "my_svc-other", one.url);
check("M-5.other-name", "M-5: another name with the same address needs its own sign-in", await statusOf(folders.D, "my_svc-other") === "needs_auth");

// M-6: two chats in one folder, one of them told per conversation not to use the connection.
await put(folders.S, "my_plain", plain.url);
await engine.settled(folders.S, "/api/mcp", "my_plain");
await sleep(1500);
const first = await engine.chat(folders.S);
const second = await engine.chat(folders.S);
const deny = (action) => engine.api(folders.S, `/api/session/${second}`, "PATCH", { permissions: [{ action, resource: "*", effect: "deny" }] });
await deny("my_plain_ping");
calls = plain.state.calls.length;
before = engine.requests.length;
const denied = await engine.turn(folders.S, second, "DO_PING");
check("M-6.denied", "M-6: the chat with a per-conversation deny has its call refused and the service never sees it", denied.toolResult.includes(unknown) && plain.state.calls.length === calls);
check("M-6.still-listed", "M-6: … though the instructions still list the service for that chat (the call is what is refused)", listed(before));
calls = plain.state.calls.length;
await engine.turn(folders.S, first, "DO_PING");
check("M-6.other-chat", "M-6: another chat in the same folder still calls it", plain.state.calls.length - calls === 1);
await deny("my_plain_*");
calls = plain.state.calls.length;
await engine.turn(folders.S, second, "DO_PING");
check("M-6.wildcard", "M-6: a wildcard action (my_plain_*) denies the same way", plain.state.calls.length === calls);
await engine.api(folders.S, `/api/session/${second}`, "PATCH", { permissions: [] });
calls = plain.state.calls.length;
await engine.turn(folders.S, second, "DO_PING");
check("M-6.lifted", "M-6: lifting the rule brings the service back in the same chat", plain.state.calls.length - calls === 1);

// M-7: an action that asks first still asks when it is called through Code Mode.
calls = plain.state.calls.length;
const asking = await engine.attempt(folders.S, "DO_SEND");
check("M-7.asks", "M-7: a rule that asks first (my_plain_send) stops a Code Mode call at a permission request", asking.asked?.action === "my_plain_send");
check("M-7.not-called", "M-7: … and the service is not called while it waits", plain.state.calls.filter((call) => call.tool === "send").length === 0);

engine.stop();
for (const service of [plain, one, two]) service.close();
await rm(root, { recursive: true, force: true });
report();
