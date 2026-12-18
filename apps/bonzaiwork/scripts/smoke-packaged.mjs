/**
 * Smoke test of the packaged Linux app (run under xvfb-run):
 *   1. starts a stand-in LiteLLM on the URL baked into this build;
 *   2. launches dist-electron/bonzaiwork/linux-unpacked/bonzaiwork with a fresh
 *      profile, a CDP port, and every outbound request routed through a
 *      recording proxy that refuses to forward anything;
 *   3. does the first start on the welcome screen (the personal brain "Mijn agent", then the first project, the key on both;
 *      the project is a werkmap in Mijn agent, `10 Projects/Smoke/`, made by the server with its hub) and runs one chat turn in it;
 *   4. opens Feedback sturen and saves a report (window capture, redacted logs);
 *   5. fails when any request went to *.openworklabs.com (workstream C);
 *   6. checks the git for brains is in the app and runs (brains plan §3.1);
 *   7. checks the chat landed in BonzaiWork's own v2 history and that engine v2 left OpenCode's
 *      shared database alone (packages/bonzaiwork-server-hooks/src/engine-history.ts, fonteijne/openwork#34);
 *   8. checks the app ships our icons, not OpenWork's (scripts/make-icons.mjs);
 *   9. checks upstream's __applyBrandAppName, which names the app on macOS (src/lib/native-app-name.ts), still answers;
 *  10. verifies the bundled server starts with team knowledge and remote personal storage off, and the updater IPC is absent.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const binary = resolve(appRoot, "../desktop/dist-electron/bonzaiwork/linux-unpacked/bonzaiwork");
const baked = JSON.parse(readFileSync(resolve(appRoot, "dist-electron/build-config.json"), "utf8"));
const litellmUrl = new URL(baked.litellmBaseUrl);
const require = createRequire(import.meta.url);
// playwright-core only drives the app over CDP; no browser download needed.
const { chromium } = require("playwright-core");

const KEY = "sk-smoke-virtual-key-7777";
const outbound = [];
const litellmCalls = [];
let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures += 1;
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// Stand-in LiteLLM.
const litellm = createServer(async (req, res) => {
  let body = "";
  try {
    for await (const chunk of req) body += chunk;
  } catch {
    return; // the client went away mid-request
  }
  litellmCalls.push({ url: req.url, authorization: req.headers.authorization ?? "" });
  if (req.headers.authorization !== `Bearer ${KEY}`) {
    res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: { message: "invalid key" } }));
    return;
  }
  if (req.url === "/v1/models") {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: [{ id: "smoke-model" }] }));
    return;
  }
  if (req.url === "/v1/chat/completions") {
    res.writeHead(200, { "content-type": "text/event-stream" });
    for (const word of ["Hallo", " van", " LiteLLM"]) {
      res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", model: "smoke-model", choices: [{ index: 0, delta: { content: word }, finish_reason: null }] })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", model: "smoke-model", choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 3, total_tokens: 4 } })}\n\n`);
    res.end("data: [DONE]\n\n");
    return;
  }
  res.writeHead(404).end();
});
litellm.on("clientError", (_error, socket) => socket.destroy());
await new Promise((done) => litellm.listen(Number(litellmUrl.port), litellmUrl.hostname, done));

// Recording proxy: logs every destination and forwards nothing. Clients that
// give up on a refused tunnel reset the socket; that must never crash the test.
const proxy = createServer((req, res) => {
  outbound.push(URL.canParse(req.url ?? "") ? new URL(req.url ?? "").host : String(req.headers.host ?? req.url));
  res.writeHead(502).end();
});
proxy.on("connect", (req, socket) => {
  outbound.push(req.url);
  socket.on("error", () => undefined);
  socket.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
});
proxy.on("clientError", (_error, socket) => socket.destroy());
await new Promise((done) => proxy.listen(0, "127.0.0.1", done));
const proxyUrl = `http://127.0.0.1:${proxy.address().port}`;

const profile = mkdtempSync(join(tmpdir(), "bonzaiwork-smoke-"));
// As on a Linux desktop (xdg-user-dirs): without user-dirs.dirs, Electron's "downloads" is the home folder.
mkdirSync(join(profile, ".config"), { recursive: true });
mkdirSync(join(profile, "Downloads"), { recursive: true });
writeFileSync(join(profile, ".config", "user-dirs.dirs"), 'XDG_DOWNLOAD_DIR="$HOME/Downloads"\n');
const cdpPort = 9300 + Math.floor(Math.random() * 500);
// The shipped git, as the brains server hooks start it (packages/bonzaiwork-brains/src/git.ts).
const shippedGit = resolve(binary, "../resources/git");
const gitVersion = spawnSync(join(shippedGit, "bin/git"), ["--version"], { encoding: "utf8", env: { PATH: process.env.PATH ?? "", GIT_EXEC_PATH: join(shippedGit, "libexec/git-core") } });
check("git for brains ships with the app", gitVersion.status === 0, gitVersion.stdout.trim() || gitVersion.stderr.trim());
// Our icons, byte for byte, where upstream's runtime and launcher look (electron-builder.bonzaiwork.mjs).
const ourIcons = resolve(appRoot, "resources/icons/linux");
const shippedIcons = resolve(binary, "../resources/icons/linux");
const iconNames = readdirSync(ourIcons).sort();
const shippedNames = existsSync(shippedIcons) ? readdirSync(shippedIcons).sort() : [];
const foreignIcons = iconNames.filter((name) => !shippedNames.includes(name) || !readFileSync(join(shippedIcons, name)).equals(readFileSync(join(ourIcons, name))));
check("the app ships Bonzai's icons", iconNames.length === 9 && shippedNames.join() === iconNames.join() && foreignIcons.length === 0,
  foreignIcons.length ? `different or missing: ${foreignIcons.join(", ")}` : shippedNames.join(", "));

const environment = { ...process.env };
for (const name of ["HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy", "ALL_PROXY", "all_proxy"]) delete environment[name];
// Upstream main.mjs owns the CDP switch; it takes the port from this variable.
const app = spawn(binary, [`--proxy-server=${proxyUrl}`, "--no-sandbox"], {
  env: {
    ...environment,
    HOME: profile,
    XDG_CONFIG_HOME: join(profile, ".config"),
    XDG_DATA_HOME: join(profile, ".local/share"),
    HTTPS_PROXY: proxyUrl,
    HTTP_PROXY: proxyUrl,
    NODE_USE_ENV_PROXY: "1",
    NO_PROXY: "127.0.0.1,localhost,::1",
    OPENWORK_ELECTRON_REMOTE_DEBUG_PORT: String(cdpPort),
    // Keep the team flag at its registry default and check that the desktop
    // entry overrides a personal-remote lock inherited from the parent.
    DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE: "",
    DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE: "true",
    // A project made on the first start starts with the preferred models only; the stand-in offers just this one.
    BONZAIWORK_PREFERRED_MODELS: "smoke-model",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let appLog = "";
app.stdout.on("data", (chunk) => { appLog += chunk; });
app.stderr.on("data", (chunk) => { appLog += chunk; });

let browser;
try {
  let page;
  for (let attempt = 0; attempt < 120 && !page; attempt += 1) {
    await wait(1000);
    try {
      browser ??= await chromium.connectOverCDP(`http://127.0.0.1:${cdpPort}`);
      page = browser.contexts().flatMap((context) => context.pages()).find((candidate) => !candidate.url().startsWith("devtools:"));
    } catch { /* not up yet */ }
  }
  if (!page) throw new Error("The app window never appeared");
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http")) outbound.push(url.host);
  });

  await page.waitForSelector('[data-testid="litellm-key-input"]', { timeout: 120_000 });
  check("packaged app shows Bonzai onboarding", (await page.title()) === "Bonzai", await page.title());
  check("onboarding shows the baked LiteLLM URL", (await page.textContent('[data-testid="litellm-server"]')) === baked.litellmBaseUrl);
  // The first start is one screen (brief §3; delen-op-verzoek §3a): a project name, the key, Begin. "Begin" makes
  // the personal brain ("Mijn agent") first, in the BonzaiWork folder in this profile's home folder (the desktop shell
  // says where that is: a fresh server has no project to learn it from), and the first project after it, as a werkmap
  // in its `10 Projects/` (fase 3: the server makes the folder and its hub, the app then makes the workspace),
  // links the key to both, and lands in the new project's empty chat.
  await page.fill('[data-testid="project-name"]', "Smoke");
  await page.fill('[data-testid="litellm-key-input"]', KEY);
  await page.click('[data-testid="litellm-key-submit"]');
  await page.waitForSelector('[data-testid="composer-input"]', { timeout: 120_000 });
  check("the first start lands in the first project's chat", page.url().includes("#/p/"), page.url());

  const server = await page.evaluate(async () => {
    const info = await window.__OPENWORK_ELECTRON__.invokeDesktop("openworkServerInfo");
    const get = async (path) => (await fetch(`${info.baseUrl}${path}`, { headers: { Authorization: `Bearer ${info.ownerToken}` } })).json();
    const workspaces = (await get("/workspaces")).items.map((item) => ({ id: item.id, name: item.displayName || item.name, path: item.path }));
    const brains = (await get("/bonzaiwork/brains")).brains.map((brain) => ({ id: brain.workspaceId, kind: brain.status?.kind ?? null }));
    const status = await get("/bonzaiwork/status");
    const brainCapabilities = await get("/bonzaiwork/brains/capabilities");
    const upstreamUpdaterDisabled = await window.__OPENWORK_ELECTRON__.updater.getChannel().then(() => false, () => true);
    return { workspaces, brains, brainCapabilities, upstreamUpdaterDisabled, keyMode: status.keyMode ?? null, userKey: Boolean(status.user?.hasKey), keys: (status.workspaces ?? []).map((entry) => ({ id: entry.id, hasKey: entry.hasKey })) };
  });
  check("team knowledge is off", server.brainCapabilities.teamKnowledge === false);
  check("My agent has no remote storage", server.brainCapabilities.remotePersonalStorage === false);
  check("the upstream updater is not registered", server.upstreamUpdaterDisabled);
  const agent = server.workspaces.find((item) => item.name === "Mijn agent");
  const first = server.workspaces.find((item) => item.name === "Smoke");
  check("the first start made the personal brain, Mijn agent", Boolean(agent) && server.brains.filter((brain) => brain.kind === "personal").map((brain) => brain.id).join() === agent?.id, JSON.stringify(server.brains));
  const agentPath = join(profile, "BonzaiWork", "Mijn agent");
  check("Mijn agent is in the BonzaiWork folder of this profile", agent?.path === agentPath, JSON.stringify(server.workspaces.map((item) => item.path)));
  check("the first project is a werkmap in Mijn agent, in 10 Projects", first?.path === join(agentPath, "10 Projects", "Smoke"), JSON.stringify(server.workspaces.map((item) => item.path)));
  // The server wrote the project's hub (the template's Project.md, filled in) and put it in the Index.
  check("the first project has its hub", Boolean(first) && existsSync(join(first.path, "Smoke.md")), first ? first.path : "no project");
  const index = existsSync(join(agentPath, "_system", "Index.md")) ? readFileSync(join(agentPath, "_system", "Index.md"), "utf8") : "";
  check("the Index of Mijn agent lists the project", index.includes("[[Smoke]]"));
  // User keys: the one key serves every project. Project keys: the first start links it to both.
  const keyed = server.keyMode === "workspace" ? [agent, first].every((item) => item && server.keys.some((entry) => entry.id === item.id && entry.hasKey)) : server.userKey;
  check("the key serves both, so a chat in Mijn agent works too", keyed, `${server.keyMode}: ${JSON.stringify(server.keyMode === "workspace" ? server.keys : server.userKey)}`);
  if (!first) throw new Error("The first project is not listed");
  const workspaceId = first.id;
  // Like the engine e2e: the first prompt needs the engine to have loaded LiteLLM's models for this folder.
  const engineReady = await page.evaluate(async (id) => {
    const info = await window.__OPENWORK_ELECTRON__.invokeDesktop("openworkServerInfo");
    for (let attempt = 0; attempt < 240; attempt += 1) {
      const response = await fetch(`${info.baseUrl}/workspace/${id}/opencode2/api/model`, { headers: { Authorization: `Bearer ${info.ownerToken}` } }).catch(() => null);
      const body = response?.ok ? await response.json().catch(() => null) : null;
      if (body?.data?.some((model) => model.providerID === "litellm")) return true;
      await new Promise((done) => setTimeout(done, 500));
    }
    return false;
  }, workspaceId);
  check("engine offers LiteLLM's models for the new workspace", engineReady);
  // The page asked for the models before the engine had them: load it again, on the same project.
  await page.reload();
  await page.waitForSelector('[data-testid="composer-input"]:not([disabled])', { timeout: 60_000 }).catch(async (error) => {
    console.error(`composer stays disabled; the page says: ${((await page.locator("body").innerText().catch(() => "")) ?? "").replace(/\s+/g, " ").slice(0, 800)}`);
    throw error;
  });
  await page.fill('[data-testid="composer-input"]', "Zeg hallo");
  await page.click('[data-testid="composer-send"]');
  const answered = await page.waitForSelector('[data-role="assistant"]:has-text("Hallo van LiteLLM")', { timeout: 120_000 }).then(() => true, () => false);
  if (!answered) {
    console.error(`chat panel: ${(await page.textContent('[data-testid="chat-messages"]').catch(() => "")) ?? ""}`);
    console.error(`LiteLLM calls: ${JSON.stringify(litellmCalls.map((call) => call.url))}`);
    console.error(appLog.slice(-4000));
    await page.screenshot({ path: resolve(appRoot, "dist-electron/smoke-failure.png") }).catch(() => undefined);
  }
  check("one chat turn via LiteLLM in the packaged app", answered);
  await page.screenshot({ path: resolve(appRoot, "dist-electron/smoke-chat.png") });
  check("LiteLLM received the linked key", litellmCalls.some((call) => call.url === "/v1/chat/completions" && call.authorization === `Bearer ${KEY}`));
  // Engine history (#34): without the engineHistoryDatabase hook, engine v2 picks the database every
  // OpenCode install shares and converts it to v2 in place. Engine v1 still opens that one (as
  // upstream does), so it may exist, but it must hold no v2 tables; the chat is in BonzaiWork's own file.
  const v2Chats = (path) => {
    const db = new DatabaseSync(path, { readOnly: true });
    try {
      if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'session_v2'").get()) return null;
      return Number(db.prepare("SELECT COUNT(*) AS count FROM session_v2").get()?.count ?? 0);
    } finally { db.close(); }
  };
  const sharedHistory = join(profile, ".local/share/opencode/opencode.db");
  check("engine v2 left OpenCode's shared history database alone", !existsSync(sharedHistory) || v2Chats(sharedHistory) === null, sharedHistory);
  const histories = readdirSync(profile, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith("opencode.db"))
    .map((path) => join(profile, path));
  const ownHistory = histories.find((path) => path.endsWith(join("bonzaiwork", "opencode", "opencode.db")));
  const ownChats = ownHistory ? v2Chats(ownHistory) : null;
  check("the chat is stored in BonzaiWork's own history", (ownChats ?? 0) > 0, `${ownHistory ?? "no BonzaiWork history"}: ${ownChats ?? "no v2 tables"} chat(s)`);

  // Feedback (#9): the dialog shows Electron's capture of this window, and saving writes it with redacted logs.
  // Feedback lives in the help menu in the sidebar foot (brief §4): open it, then pick the item.
  await page.locator('[data-testid="help-menu"]').first().click();
  await page.getByRole("menuitem", { name: "Send feedback" }).click();
  const thumbnail = await page.waitForSelector('img[alt="Bonzai screenshot"]', { timeout: 30_000 }).then(() => true, () => false);
  check("feedback dialog shows a screenshot of the window", thumbnail);
  await page.screenshot({ path: resolve(appRoot, "dist-electron/smoke-feedback.png") });
  await page.keyboard.press("Escape");
  const feedback = await page.evaluate(async (key) => {
    const info = await window.__OPENWORK_ELECTRON__.invokeDesktop("openworkServerInfo");
    const post = async (path, body, hostToken) => fetch(`${info.baseUrl}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${info.ownerToken}`, ...(hostToken ? { "X-OpenWork-Host-Token": hostToken } : {}), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    // The window and logs are the host's: a client token alone is refused.
    const refused = (await post("/bonzaiwork/feedback/collect", { notes: "client token" })).status;
    const report = await (await post("/bonzaiwork/feedback/collect", { notes: `smoke ${key}` }, info.hostToken)).json();
    const saved = await (await post(`/bonzaiwork/feedback/${report.id}/save`, { screenshot: true }, info.hostToken)).json();
    return { refused, screenshot: typeof report.screenshot === "string" && report.screenshot.startsWith("data:image/png;base64,"), logs: report.logs ?? "", folder: saved.folder ?? "", files: saved.files ?? [] };
  }, KEY);
  check("feedback needs the host token", feedback.refused === 401 || feedback.refused === 403, String(feedback.refused));
  check("feedback report carries the window as PNG", feedback.screenshot);
  check("feedback report reads the server log", feedback.logs.includes("openwork-server.log"));
  check("feedback report has no LiteLLM key", !feedback.logs.includes(KEY) && !feedback.logs.includes("sk-smoke"));
  check("feedback is saved to Downloads", feedback.folder.startsWith(join(profile, "Downloads")) && feedback.files.join() === "screenshot.png,logs.txt", feedback.folder);

  // The macOS menu-bar name comes from upstream's own branding command; this fails when upstream renames or drops it.
  const brand = await page.evaluate(async () => {
    try {
      return await window.__OPENWORK_ELECTRON__.invokeDesktop("__applyBrandAppName", "Bonzai");
    } catch (error) {
      return { error: String(error) };
    }
  });
  check("upstream's __applyBrandAppName names the app Bonzai", brand?.appName === "Bonzai", JSON.stringify(brand));

  const cloud = [...new Set(outbound)].filter((host) => /(^|\.)openworklabs\.com(:\d+)?$/i.test(host));
  check("no traffic to *.openworklabs.com", cloud.length === 0, cloud.join(", "));
  console.log(`outbound destinations (all refused): ${[...new Set(outbound)].filter((host) => !/^(127\.0\.0\.1|localhost)(:|$)/.test(host)).join(", ") || "none"}`);
} catch (error) {
  failures += 1;
  console.error(error);
  console.error(appLog.slice(-4000));
} finally {
  await browser?.close().catch(() => undefined);
  app.kill("SIGTERM");
  await wait(2000);
  if (!app.killed) app.kill("SIGKILL");
  litellm.close();
  proxy.close();
  rmSync(profile, { recursive: true, force: true });
}
console.log(failures === 0 ? "smoke passed" : `smoke failed: ${failures} check(s)`);
process.exit(failures === 0 ? 0 : 1);
