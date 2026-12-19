#!/usr/bin/env node
/**
 * Personal connections: the screens, shown in headless Chromium on the demo backend (docs/bonzaiwork/specs/personal-
 * connections, plan §5). The demo plays the server, so this shows what the person sees, not the enforcement: the
 * engine-level proof is `pnpm --filter @bonzaiwork/connections e2e`. All data is the demo's own, invented data.
 *
 *   pnpm --dir apps/bonzaiwork exec vite --host 127.0.0.1        # in one terminal
 *   node scripts/bonzaiwork/spikes/connections/capture-screens.mjs [--out <folder>] [--chromium <path>]
 *
 * Playwright's own Chromium is used (not an installed Chrome): `--chromium` names it when the revision that the
 * playwright-core of the app expects is not the one installed. Console errors and warnings are listed at the end.
 */
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "../../../..");
const { chromium } = createRequire(join(repoRoot, "apps/bonzaiwork/package.json"))("playwright-core");

const argument = (name) => { const at = process.argv.indexOf(name); return at >= 0 ? process.argv[at + 1] : undefined; };
const out = resolve(argument("--out") ?? join(repoRoot, "docs/bonzaiwork/specs/personal-connections/screenshots"));
const base = argument("--url") ?? "http://127.0.0.1:5183/";
mkdirSync(out, { recursive: true });

/** The newest Playwright Chromium on this computer, unless one is named. */
function chromiumPath() {
  const named = argument("--chromium");
  if (named) return named;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), "Library/Caches/ms-playwright");
  const revisions = existsSync(cache) ? readdirSync(cache).filter((entry) => /^chromium-\d+$/.test(entry)).sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1])) : [];
  for (const revision of revisions) {
    for (const relative of ["chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing", "chrome-mac/Chromium.app/Contents/MacOS/Chromium", "chrome-linux/chrome", "chrome-linux64/chrome"]) {
      const candidate = join(cache, revision, relative);
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

const browser = await chromium.launch({ executablePath: chromiumPath() });
const messages = [];
let shot = 0;

async function open(search = "", look = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, colorScheme: "light", ...look });
  const page = await context.newPage();
  page.on("console", (message) => { if (["error", "warning"].includes(message.type())) messages.push(`${message.type()}: ${message.text().slice(0, 200)}`); });
  page.on("pageerror", (error) => messages.push(`pageerror: ${error.message.slice(0, 200)}`));
  await page.goto(`${base}${search}#/`);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${base}${search}#/brein`);
  return { context, page };
}
const snap = async (page, name, caption) => {
  shot += 1;
  const file = join(out, `${String(shot).padStart(2, "0")}-${name}.png`);
  await page.screenshot({ path: file });
  console.log(`${String(shot).padStart(2, "0")} ${name}: ${caption}`);
};
const settle = (page, ms = 700) => page.waitForTimeout(ms);
/** A project's Access settings with the From My agent group in view. */
const showGroup = async (page) => {
  const group = page.getByTestId("project-personal-connections");
  await group.waitFor();
  await group.scrollIntoViewIfNeeded();
  await settle(page, 300);
};
const go = async (page, hash) => { await page.evaluate((target) => { location.hash = target; }, hash); await settle(page, 900); };

// -- The flag is on: the whole workflow -----------------------------------------------------------------------------
{
  const { context, page } = await open();
  await page.getByTestId("personal-page").waitFor();
  await page.getByTestId("personal-connection-add").waitFor();
  await page.getByTestId("personal-connections-empty").scrollIntoViewIfNeeded();
  await snap(page, "my-agent-empty", "My agent → Connections, nothing yet: the reach is said in the empty list");

  await page.getByTestId("personal-connection-add").click();
  await page.getByTestId("personal-connection-reach").waitFor();
  await snap(page, "add-reach-first", "Add connection: before any service is chosen, where it will be available and where to turn it off");

  await page.getByRole("button", { name: "Notion" }).click();
  await page.getByTestId("personal-connections").waitFor();
  await page.getByTestId("personal-connections").scrollIntoViewIfNeeded();
  await snap(page, "added-needs-sign-in", "Added once: it asks for a sign-in");

  await page.getByRole("button", { name: "Sign in again" }).click();
  await page.getByText("Finish signing in to Notion in your browser").waitFor();
  await snap(page, "signing-in", "The sign-in in the system browser is waited for");
  await page.getByText("Connected").first().waitFor({ timeout: 10_000 });
  await settle(page);
  await snap(page, "connected", "Signed in once: connected");

  await go(page, "#/p/p-offertes/instellingen/toegang");
  await showGroup(page);
  await snap(page, "project-a-on", "Project Offertes: Notion from My agent is on, beside the project's own connections");

  await go(page, "#/p/p-marketing/instellingen/toegang");
  await showGroup(page);
  await snap(page, "project-b-on-by-default", "Project Marketing: on by default, nothing was set up here");

  await page.getByRole("switch", { name: "Notion in this project: on" }).click();
  await page.getByText("Off", { exact: true }).first().waitFor({ timeout: 5_000 });
  await settle(page);
  await showGroup(page);
  await snap(page, "project-b-off", "Turned off in Marketing only: it shows Off, nobody is signed out");

  await go(page, "#/p/p-offertes/instellingen/toegang");
  await showGroup(page);
  await snap(page, "project-a-still-on", "Offertes still has it on and connected");

  await go(page, "#/p/p-marketing/instellingen/toegang");
  await showGroup(page);
  await page.getByRole("switch", { name: "Notion in this project: off" }).click();
  await page.getByText("Connected").first().waitFor({ timeout: 5_000 });
  await settle(page);
  await showGroup(page);
  await snap(page, "project-b-on-again", "Turned on again in Marketing: connected, without signing in again");

  await go(page, "#/p/p-mijn-brein/instellingen/toegang");
  await showGroup(page);
  await snap(page, "my-agent-project-locked", "In My agent's own project the switch is locked on, with the reason");

  await context.close();
}

// -- Dark and phone: the same screens at the other sizes (DESIGN P10) -----------------------------------------------
{
  const { context, page } = await open("", { colorScheme: "dark" });
  await page.getByTestId("personal-connection-add").click();
  await page.getByRole("button", { name: "Linear" }).click();
  await page.getByTestId("personal-connections").waitFor();
  await go(page, "#/p/p-marketing/instellingen/toegang");
  await showGroup(page);
  await page.getByRole("switch", { name: "Linear in this project: on" }).click();
  await page.getByText("Off", { exact: true }).first().waitFor({ timeout: 5_000 });
  await settle(page);
  await showGroup(page);
  await snap(page, "dark-project-off", "Dark: turned off in one project");
  await context.close();
}
{
  const { context, page } = await open("", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.getByTestId("personal-connection-add").click();
  await page.getByTestId("personal-connection-reach").waitFor();
  await snap(page, "phone-add-reach-first", "Phone: the reach is said before anything is chosen");
  await context.close();
}

// -- The flag is off: the app as before ----------------------------------------------------------------------------
{
  const { context, page } = await open("?personalConnections=0");
  await page.getByTestId("personal-page").waitFor();
  const section = await page.getByTestId("personal-connection-add").count();
  await snap(page, "flag-off-my-agent", `Switch off: no Connections section in My agent (${section === 0 ? "none found" : "FOUND"})`);
  await go(page, "#/p/p-offertes/instellingen/toegang");
  await page.getByRole("heading", { name: "Connections" }).scrollIntoViewIfNeeded();
  await settle(page, 300);
  const group = await page.getByTestId("project-personal-connections").count();
  await snap(page, "flag-off-project", `Switch off: only the project's own connections (${group === 0 ? "no From My agent group" : "FOUND"})`);
  await context.close();
  if (section !== 0 || group !== 0) { console.log("UNEXPECTED: the switch off still shows the new places"); process.exitCode = 1; }
}

await browser.close();
console.log(messages.length ? `\nconsole (${messages.length}):\n${[...new Set(messages)].join("\n")}` : "\nno console errors or warnings");
