import { describe, expect, it } from "vitest";
import {
  NOTARY_PROFILE,
  afterSignMac,
  buildsForMac,
  isForSharing,
  macSigningIdentity,
  parseIdentities,
  parseSignature,
  signatureProblem,
} from "./mac-signing.mjs";

const DEV_ID = { hash: "A".repeat(40), name: "Developer ID Application: Voorbeeld BV (TEAM123456)" };
const DEV_ID_RENEWED = { hash: "B".repeat(40), name: "Developer ID Application: Voorbeeld BV (TEAM123456)" };
const APPLE_DEVELOPMENT = { hash: "C".repeat(40), name: "Apple Development: dev@example.com (PERSON1234)" };
const SELF_MADE = { hash: "D".repeat(40), name: "BonzaiWork Code Signing" };

function findIdentityOutput(...identities) {
  const lines = identities.map(({ hash, name }, index) => `  ${index + 1}) ${hash} "${name}"`);
  return `${lines.join("\n")}\n     ${identities.length} valid identities found\n`;
}

const DEVELOPER_ID_DISPLAY = [
  "Executable=/out/mac-arm64/BonzaiWork.app/Contents/MacOS/BonzaiWork",
  "Identifier=nl.bonzaiwork.desktop",
  "Authority=Developer ID Application: Voorbeeld BV (TEAM123456)",
  "Authority=Developer ID Certification Authority",
  "Authority=Apple Root CA",
  "TeamIdentifier=TEAM123456",
].join("\n");

describe("buildsForMac", () => {
  it("follows the platform flag, else the host", () => {
    expect(buildsForMac(["--mac", "dmg", "zip", "--arm64"], "linux")).toBe(true);
    expect(buildsForMac(["-m"], "linux")).toBe(true);
    expect(buildsForMac(["--dir", "--linux"], "darwin")).toBe(false);
    expect(buildsForMac(["--win"], "darwin")).toBe(false);
    expect(buildsForMac(["--dir"], "darwin")).toBe(true);
    expect(buildsForMac(["--dir"], "linux")).toBe(false);
  });
});

describe("macSigningIdentity", () => {
  const keychain = (...identities) => () => findIdentityOutput(...identities);

  it("picks the one Developer ID, also next to a self-made certificate and Apple Development", () => {
    expect(macSigningIdentity({}, keychain(SELF_MADE, APPLE_DEVELOPMENT, DEV_ID))).toEqual(DEV_ID);
  });

  it("refuses a Keychain without a Developer ID, and names what is there", () => {
    expect(() => macSigningIdentity({}, keychain(SELF_MADE, APPLE_DEVELOPMENT)))
      .toThrow(/No Developer ID Application certificate[\s\S]*Manage Certificates[\s\S]*BonzaiWork Code Signing[\s\S]*Apple Development/);
  });

  it("asks which one when there are several", () => {
    expect(() => macSigningIdentity({}, keychain(DEV_ID, DEV_ID_RENEWED))).toThrow(/More than one[\s\S]*CSC_NAME=<SHA-1>/);
    expect(macSigningIdentity({ CSC_NAME: DEV_ID_RENEWED.hash.toLowerCase() }, keychain(DEV_ID, DEV_ID_RENEWED))).toEqual(DEV_ID_RENEWED);
  });

  it("takes CSC_NAME only when it names a Developer ID", () => {
    expect(macSigningIdentity({ CSC_NAME: "Voorbeeld BV (TEAM123456)" }, keychain(DEV_ID, SELF_MADE))).toEqual(DEV_ID);
    expect(() => macSigningIdentity({ CSC_NAME: SELF_MADE.name }, keychain(DEV_ID, SELF_MADE)))
      .toThrow(/CSC_NAME is "BonzaiWork Code Signing"[\s\S]*self-made certificate/);
  });

  it("leaves a .p12 from CSC_LINK to electron-builder", () => {
    expect(macSigningIdentity({ CSC_LINK: "base64-p12" }, () => { throw new Error("not read"); })).toBeNull();
  });

  it("reads the identities from security's output", () => {
    expect(parseIdentities(findIdentityOutput(DEV_ID, SELF_MADE))).toEqual([DEV_ID, SELF_MADE]);
  });
});

describe("signature", () => {
  it("accepts only a Developer ID Application signature", () => {
    expect(signatureProblem(parseSignature(DEVELOPER_ID_DISPLAY))).toBeNull();
    expect(signatureProblem(parseSignature("Signature=adhoc\nTeamIdentifier=not set"))).toMatch(/signed ad hoc/);
    expect(signatureProblem(parseSignature(`Authority=${SELF_MADE.name}\nTeamIdentifier=not set`))).toMatch(/with "BonzaiWork Code Signing"/);
    expect(signatureProblem(parseSignature(`Authority=${APPLE_DEVELOPMENT.name}\nTeamIdentifier=TEAM123456`))).toMatch(/with "Apple Development/);
    expect(signatureProblem(parseSignature("code object is not signed at all"))).toMatch(/signed not at all/);
  });

  it("notarizes only builds to share", () => {
    expect(isForSharing([{ name: "dir" }])).toBe(false);
    expect(isForSharing([{ name: "dmg" }, { name: "zip" }])).toBe(true);
  });
});

describe("afterSignMac", () => {
  const context = (targets, platform = "darwin") => ({
    electronPlatformName: platform,
    appOutDir: "/out/mac-arm64",
    targets: targets.map((name) => ({ name })),
    packager: { appInfo: { productFilename: "BonzaiWork" } },
  });

  /** Records every command; answers codesign --display and notarytool like a Mac would. */
  function mac({ display = DEVELOPER_ID_DISPLAY, notarized = "Accepted", stapleFailures = 0 } = {}) {
    const calls = [];
    let staples = 0;
    const spawn = (command, args) => {
      calls.push([command, ...args].join(" "));
      if (command === "codesign" && args[0] === "--display") return { status: 0, stdout: "", stderr: display };
      if (command === "xcrun" && args[0] === "notarytool" && args[1] === "submit") {
        return { status: 0, stdout: JSON.stringify({ id: "sub-1", status: notarized, message: "Processing complete" }), stderr: "" };
      }
      if (command === "xcrun" && args[0] === "notarytool" && args[1] === "log") return { status: 0, stdout: '{"issues":[]}', stderr: "" };
      if (command === "xcrun" && args[0] === "stapler" && args[1] === "staple") return { status: staples++ < stapleFailures ? 65 : 0 };
      return { status: 0 };
    };
    return { calls, spawn };
  }
  const quiet = { log: () => {}, report: () => {}, wait: async () => {} };

  it("runs upstream's afterSign first, also for other platforms", async () => {
    const seen = [];
    const { calls, spawn } = mac();
    await afterSignMac(context(["dir"], "linux"), { ...quiet, spawn, env: {}, upstreamAfterSign: async (ctx) => { seen.push(ctx.electronPlatformName); } });
    expect(seen).toEqual(["linux"]);
    expect(calls).toEqual([]);
  });

  it("notarizes, staples and checks a build to share with the keychain profile", async () => {
    const { calls, spawn } = mac({ stapleFailures: 1 });
    await afterSignMac(context(["dmg", "zip"]), { ...quiet, spawn, env: {} });
    const app = "/out/mac-arm64/BonzaiWork.app";
    expect(calls[0]).toBe(`codesign --display --verbose=2 ${app}`);
    expect(calls[1]).toMatch(new RegExp(`^ditto -c -k --keepParent ${app} .+/BonzaiWork\\.zip$`));
    expect(calls[2]).toMatch(new RegExp(`^xcrun notarytool submit .+/BonzaiWork\\.zip --keychain-profile ${NOTARY_PROFILE} --wait --output-format json$`));
    expect(calls.slice(3)).toEqual([
      `xcrun stapler staple ${app}`,
      `xcrun stapler staple ${app}`,
      `codesign --verify --deep --strict --verbose=2 ${app}`,
      `spctl --assess --type execute --verbose=2 ${app}`,
      `xcrun stapler validate ${app}`,
    ]);
  });

  it("uses BONZAIWORK_NOTARY_PROFILE, and leaves notarizing to upstream with MACOS_NOTARIZE=true", async () => {
    const own = mac();
    await afterSignMac(context(["dmg"]), { ...quiet, spawn: own.spawn, env: { BONZAIWORK_NOTARY_PROFILE: "team-profiel" } });
    expect(own.calls.some((call) => call.includes("--keychain-profile team-profiel"))).toBe(true);

    const upstreams = mac();
    await afterSignMac(context(["dmg"]), { ...quiet, spawn: upstreams.spawn, env: { MACOS_NOTARIZE: "true" } });
    expect(upstreams.calls.some((call) => call.includes("notarytool"))).toBe(false);
    expect(upstreams.calls.at(-1)).toBe("xcrun stapler validate /out/mac-arm64/BonzaiWork.app");
  });

  it("only checks the signature of a local --dir build", async () => {
    const { calls, spawn } = mac();
    await afterSignMac(context(["dir"]), { ...quiet, spawn, env: {} });
    expect(calls).toEqual(["codesign --display --verbose=2 /out/mac-arm64/BonzaiWork.app"]);
  });

  it("stops before notarizing when the app is not signed with the Developer ID", async () => {
    const { calls, spawn } = mac({ display: `Authority=${SELF_MADE.name}\nTeamIdentifier=not set` });
    await expect(afterSignMac(context(["dmg"]), { ...quiet, spawn, env: {} })).rejects.toThrow(/not with a Developer ID Application certificate/);
    expect(calls).toHaveLength(1);
  });

  it("fails with the log when notarization is not accepted", async () => {
    const reports = [];
    const { calls, spawn } = mac({ notarized: "Invalid" });
    await expect(afterSignMac(context(["dmg"]), { ...quiet, report: (line) => reports.push(line), spawn, env: {} }))
      .rejects.toThrow(/not accepted \(status Invalid\)/);
    expect(calls.some((call) => call === `xcrun notarytool log sub-1 --keychain-profile ${NOTARY_PROFILE}`)).toBe(true);
    expect(reports.join("\n")).toContain('{"issues":[]}');
  });

  it("names the keychain profile when notarytool cannot submit", async () => {
    const spawn = (command, args) => {
      if (command === "codesign") return { status: 0, stdout: "", stderr: DEVELOPER_ID_DISPLAY };
      if (command === "xcrun" && args[1] === "submit") return { status: 69, stdout: "", stderr: "Error: No Keychain password item found for profile: bonzaiwork-notary" };
      return { status: 0 };
    };
    await expect(afterSignMac(context(["zip"]), { ...quiet, spawn, env: {} }))
      .rejects.toThrow(/No Keychain password item found[\s\S]*store-credentials bonzaiwork-notary/);
  });
});
