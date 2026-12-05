/**
 * Signs BonzaiWork for macOS with the Developer ID of our Apple Developer account, and notarizes what we
 * share (docs/bonzaiwork/macos-signing.md). Never ad hoc, never a self-made certificate, never Apple
 * Development, never silently unsigned:
 *
 *  - package.mjs calls `macSigningIdentity()` before a mac build. It picks the one "Developer ID
 *    Application" identity in the Keychain and hands its SHA-1 to electron-builder as CSC_NAME. Without
 *    that, electron-builder's auto-discovery falls back to any other valid code-signing certificate
 *    (a self-made one, even Apple Development) when there is no Developer ID.
 *  - electron-builder.bonzaiwork.mjs runs `afterSignMac()` after upstream's afterSign. Every mac build
 *    must carry a Developer ID signature. A build to share (dmg, zip; not --dir) is then notarized with
 *    the notarytool keychain profile, stapled, and checked the way Gatekeeper checks it.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The notarytool keychain profile (`xcrun notarytool store-credentials <name>`); BONZAIWORK_NOTARY_PROFILE overrides it. */
export const NOTARY_PROFILE = "bonzaiwork-notary";
const GUIDE = "docs/bonzaiwork/macos-signing.md";
const DEVELOPER_ID = "Developer ID Application:";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether electron-builder builds for macOS with these arguments (no platform flag: the host's). */
export function buildsForMac(args, platform = process.platform) {
  const has = (...flags) => args.some((arg) => flags.includes(arg));
  if (has("--mac", "--macos", "-m", "-o")) return true;
  if (has("--linux", "-l", "--win", "--windows", "-w")) return false;
  return platform === "darwin";
}

/** Every valid identity in `security find-identity -v -p codesigning` output. */
export function parseIdentities(output) {
  return [...output.matchAll(/\b([0-9A-F]{40}) "([^"]+)"/g)].map(([, hash, name]) => ({ hash, name }));
}

function readKeychainIdentities() {
  const result = spawnSync("security", ["find-identity", "-v", "-p", "codesigning"], { encoding: "utf8" });
  if (result.error || result.status !== 0) throw new Error(`security find-identity failed: ${result.error?.message ?? result.stderr}`);
  return result.stdout;
}

/**
 * The Developer ID Application identity a mac build signs with: the one CSC_NAME names (its SHA-1 or part of
 * its name), else the only one in the Keychain. Null with CSC_LINK (a .p12, as on CI): electron-builder
 * imports that into a temporary keychain, and afterSignMac checks what it signed with. Throws with what to do
 * when there is none, or when it cannot tell which one.
 */
export function macSigningIdentity(env = process.env, findIdentities = readKeychainIdentities) {
  if (env.CSC_LINK?.trim()) return null;
  const all = parseIdentities(findIdentities());
  const developerIds = all.filter(({ name }) => name.startsWith(DEVELOPER_ID));
  const listed = (identities) => identities.map(({ hash, name }) => `\n  ${hash} "${name}"`).join("") || " none";
  const named = env.CSC_NAME?.trim();
  if (named) {
    const matches = developerIds.filter(({ hash, name }) => hash === named.toUpperCase() || name.includes(named));
    if (matches.length === 1) return matches[0];
    throw new Error(
      `CSC_NAME is "${named}", which is not exactly one Developer ID Application certificate in your Keychain. `
      + `If it still names the self-made certificate, remove CSC_NAME from your shell (and its profile, e.g. ~/.zshrc). `
      + `Developer ID Application certificates:${listed(developerIds)}\nSee ${GUIDE}.`,
    );
  }
  if (developerIds.length === 1) return developerIds[0];
  if (developerIds.length > 1) {
    throw new Error(`More than one Developer ID Application certificate in your Keychain; pick one with CSC_NAME=<SHA-1>:${listed(developerIds)}`);
  }
  throw new Error(
    "No Developer ID Application certificate in your Keychain. BonzaiWork for macOS is only signed with one: "
    + "not with Apple Development, not ad hoc, not with a self-made certificate. Create it in Xcode: Settings → Accounts → "
    + `your team → Manage Certificates → + → Developer ID Application (only the Account Holder can). See ${GUIDE}.\n`
    + `Code-signing identities in your Keychain now:${listed(all)}`,
  );
}

/** What `codesign --display --verbose=2` says about a signature. */
export function parseSignature(output) {
  const teamId = output.match(/^TeamIdentifier=(.+)$/m)?.[1]?.trim();
  return {
    adhoc: /^Signature=adhoc$/m.test(output),
    authority: output.match(/^Authority=(.+)$/m)?.[1]?.trim() ?? null,
    teamId: teamId && teamId !== "not set" ? teamId : null,
  };
}

/** Null for a Developer ID signature; else why the app may not leave this Mac. */
export function signatureProblem(signature) {
  if (signature.authority?.startsWith(DEVELOPER_ID) && signature.teamId) return null;
  const how = signature.adhoc ? "ad hoc" : signature.authority ? `with "${signature.authority}"` : "not at all";
  return `BonzaiWork.app is signed ${how}, not with a Developer ID Application certificate. See ${GUIDE}.`;
}

/** A build to share: any target but `dir` (dmg, zip). Only those are notarized. */
export function isForSharing(targets) {
  return (targets ?? []).some((target) => target.name !== "dir");
}

function run(spawn, command, args) {
  const result = spawn(command, args, { stdio: "inherit" });
  if (result.error || result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed (${result.error?.message ?? `status ${result.status}`})`);
  }
}

function lastJson(text) {
  const line = (text ?? "").trim().split("\n").reverse().find((candidate) => candidate.trim().startsWith("{"));
  if (!line) return null;
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

/** Notarizes the app with a notarytool keychain profile: the credentials stay in the Keychain. */
export function notarize(appPath, profile, { spawn = spawnSync, log = console.log, report = console.error } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "bonzaiwork-notary-"));
  try {
    const zip = join(dir, "BonzaiWork.zip");
    run(spawn, "ditto", ["-c", "-k", "--keepParent", appPath, zip]);
    log(`[bonzaiwork] notarizing with keychain profile "${profile}"; this takes a few minutes`);
    const credentials = ["--keychain-profile", profile];
    const submitted = spawn("xcrun", ["notarytool", "submit", zip, ...credentials, "--wait", "--output-format", "json"], { encoding: "utf8" });
    // notarytool can exit 0 for a rejected submission; only its status says Accepted.
    const submission = lastJson(submitted.stdout);
    if (submission?.status === "Accepted") return;
    if (typeof submission?.id === "string" && submission.id) {
      const issues = spawn("xcrun", ["notarytool", "log", submission.id, ...credentials], { encoding: "utf8" });
      report(`[bonzaiwork] notarization log:\n${issues.stdout ?? ""}${issues.stderr ?? ""}`);
      throw new Error(`Notarization was not accepted (status ${submission.status ?? "unknown"}); the log is above.`);
    }
    throw new Error(
      `notarytool could not submit the app (${submitted.error?.message ?? (submitted.stderr || `status ${submitted.status}`).trim()}). `
      + `Is the keychain profile "${profile}" set up (xcrun notarytool store-credentials ${profile} …)? See ${GUIDE}.`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Staples the ticket; right after acceptance Apple's CDN may not have it yet (stapler then fails with 65). */
export async function staple(appPath, { spawn = spawnSync, wait = sleep, report = console.error, attempts = 5 } = {}) {
  for (let attempt = 1; ; attempt++) {
    const result = spawn("xcrun", ["stapler", "staple", appPath], { stdio: "inherit" });
    if (!result.error && result.status === 0) return;
    if (attempt >= attempts) throw new Error(`xcrun stapler staple failed after ${attempts} attempts (status ${result.status})`);
    report(`[bonzaiwork] stapling failed (status ${result.status}); trying again in ${30 * attempt}s`);
    await wait(30_000 * attempt);
  }
}

/** What Gatekeeper checks on another Mac: a sealed bundle, a notarized Developer ID, a stapled ticket. */
export function checkGatekeeper(appPath, { spawn = spawnSync } = {}) {
  run(spawn, "codesign", ["--verify", "--deep", "--strict", "--verbose=2", appPath]);
  run(spawn, "spctl", ["--assess", "--type", "execute", "--verbose=2", appPath]);
  run(spawn, "xcrun", ["stapler", "validate", appPath]);
}

/**
 * electron-builder's afterSign for BonzaiWork. Runs upstream's first (it notarizes only with MACOS_NOTARIZE=true
 * and an App Store Connect API key, as on upstream's CI); then checks the Developer ID signature, and for a
 * build to share notarizes with the keychain profile (unless upstream just did), staples, and checks Gatekeeper.
 */
export async function afterSignMac(context, { upstreamAfterSign = null, env = process.env, spawn = spawnSync, wait = sleep, log = console.log, report = console.error } = {}) {
  if (upstreamAfterSign) await upstreamAfterSign(context);
  if (context.electronPlatformName !== "darwin") return;

  const appPath = join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  const display = spawn("codesign", ["--display", "--verbose=2", appPath], { encoding: "utf8" });
  const signature = parseSignature(`${display.stdout ?? ""}\n${display.stderr ?? ""}`);
  const problem = signatureProblem(signature);
  if (problem) throw new Error(problem);

  if (!isForSharing(context.targets)) {
    log(`[bonzaiwork] ${appPath}: signed by ${signature.authority}; not notarized (a local build, not for sharing)`);
    return;
  }
  if (env.MACOS_NOTARIZE !== "true") {
    notarize(appPath, env.BONZAIWORK_NOTARY_PROFILE?.trim() || NOTARY_PROFILE, { spawn, log, report });
    await staple(appPath, { spawn, wait, report });
  }
  checkGatekeeper(appPath, { spawn });
  log(`[bonzaiwork] ${appPath}: signed by ${signature.authority}, notarized and stapled`);
}
