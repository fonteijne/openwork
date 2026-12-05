// BonzaiWork packaging config. Not YAML on purpose: electron-builder's
// `extends` unions arrays, so a YAML overlay could not replace upstream's UI
// in app-dist or drop its GitHub publish target. This file reads upstream's
// config as-is (later upstream changes still apply) and swaps only what is
// BonzaiWork's: the UI, the Electron entry, identity, icons, update feed and
// macOS signing.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { afterSignMac } from "../bonzaiwork/scripts/mac-signing.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const load = (name) => YAML.parse(readFileSync(join(here, name), "utf8"));

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** electron-builder's own merge: objects deep, arrays as a union, later wins for scalars. */
function merge(target, source) {
  const result = { ...target };
  for (const [key, value] of Object.entries(source)) {
    const previous = result[key];
    if (isObject(previous) && isObject(value)) result[key] = merge(previous, value);
    else if (Array.isArray(previous) && Array.isArray(value)) result[key] = [...previous, ...value];
    else result[key] = value;
  }
  return result;
}

function resolveExtends(name) {
  const config = load(name);
  const { extends: parent, ...rest } = config;
  return parent ? merge(resolveExtends(parent.replace(/^\.\//, "")), rest) : rest;
}

const upstream = resolveExtends("electron-builder.yml");
const productName = "BonzaiWork";
const publishUrl = process.env.BONZAIWORK_PUBLISH_URL?.trim();
// Upstream's afterSign (a path relative to this directory, like electron-builder resolves it) still runs
// first; ours follows it (apps/bonzaiwork/scripts/mac-signing.mjs).
const upstreamAfterSignModule = typeof upstream.afterSign === "string" ? require(join(here, upstream.afterSign)) : null;
const upstreamAfterSign = typeof upstreamAfterSignModule === "function" ? upstreamAfterSignModule : upstreamAfterSignModule?.default ?? null;

const withOurUi = (resources) => (resources ?? []).map((entry) =>
  isObject(entry) && entry.from === "../app/dist" ? { ...entry, from: "../bonzaiwork/dist" } : entry);

// Our icons (apps/bonzaiwork/scripts/make-icons.mjs), relative to this directory like upstream's.
const icons = "../bonzaiwork/resources/icons";
// Upstream's runtime icons (window, taskbar, notifications, Linux launcher) become ours.
const OUR_ICONS = new Map([["resources/icons/icon.png", `${icons}/icon.png`], ["resources/icons/linux", `${icons}/linux`]]);
const withOurIcons = (resources) => (resources ?? []).map((entry) =>
  isObject(entry) && OUR_ICONS.has(entry.from) ? { ...entry, from: OUR_ICONS.get(entry.from) } : entry);

const config = {
  ...upstream,
  // O4: the final appId is still open. macOS signing is settled: docs/bonzaiwork/macos-signing.md.
  appId: "nl.bonzaiwork.desktop",
  productName,
  protocols: [],
  directories: { ...upstream.directories, output: "dist-electron/bonzaiwork" },
  extraMetadata: { main: "bonzaiwork/main.mjs", name: "bonzaiwork", productName, desktopName: "nl.bonzaiwork.desktop" },
  files: [...upstream.files, { from: "../bonzaiwork/dist-electron", to: "bonzaiwork" }],
  // The git brains use (scripts/bonzaiwork/fetch-git.mjs, docs/bonzaiwork/project-breinen-plan.md §3.1);
  // main.ts points BONZAIWORK_GIT_DIRECTORY at it. Without it, brains use git from PATH.
  extraResources: [
    ...withOurUi(upstream.extraResources),
    ...(existsSync(join(here, "../bonzaiwork/resources/git")) ? [{ from: "../bonzaiwork/resources/git", to: "git" }] : []),
  ],
  // No update feed until O4 names one; never OpenWork's GitHub releases.
  publish: publishUrl ? [{ provider: "generic", url: publishUrl }] : null,
  artifactName: "bonzaiwork-${os}-${arch}-${version}.${ext}",
  // Every mac build must be signed with our Developer ID; a build to share is notarized and stapled too.
  afterSign: (context) => afterSignMac(context, { upstreamAfterSign }),
  linux: { ...upstream.linux, executableName: "bonzaiwork", icon: `${icons}/linux`, extraResources: withOurIcons(upstream.linux?.extraResources) },
  mac: {
    ...upstream.mac,
    // Only a Developer ID Application certificate (package.mjs pins it as CSC_NAME): "distribution" keeps
    // electron-builder from falling back to an Apple Development certificate, and forceCodeSigning from
    // building unsigned (afterSign, and so our check, does not run for an unsigned app).
    type: "distribution",
    forceCodeSigning: true,
    icon: `${icons}/icon.icns`,
    extendInfo: Object.fromEntries(Object.entries(upstream.mac?.extendInfo ?? {})
      .map(([key, value]) => [key, typeof value === "string" ? value.replaceAll("OpenWork", productName) : value])),
  },
  win: { ...upstream.win, icon: `${icons}/icon.ico`, extraResources: withOurIcons(upstream.win?.extraResources) },
};

// An upstream sync that adds or moves an icon must fail here, not ship OpenWork's art. Fails on: a missing
// icon of ours; any path into upstream's resources/icons; an `icon`/`…Icon` key that is not ours; and
// anything copied to icons/ (where main.mjs finds its runtime icons) from elsewhere than our folder, so a
// moved upstream source folder fails too (then map it in OUR_ICONS).
for (const file of ["icon.icns", "icon.ico", "icon.png", ...[16, 24, 32, 48, 64, 96, 128, 256, 512].map((size) => `linux/${size}x${size}.png`)]) {
  if (!existsSync(join(here, icons, file))) throw new Error(`BonzaiWork icon missing: ${file} (pnpm --filter @bonzaiwork/app icons)`);
}
const isOurs = (path) => typeof path === "string" && path.startsWith(`${icons}/`);
JSON.stringify(config, (key, value) => {
  if (typeof value === "string" && /^(\.\/)?resources\/icons\b/.test(value)) throw new Error(`OpenWork icon in the BonzaiWork build (${key}: ${value})`);
  if (typeof value === "string" && /icon$/i.test(key) && !isOurs(value)) throw new Error(`Icon not from ${icons} in the BonzaiWork build (${key}: ${value})`);
  if (isObject(value) && typeof value.to === "string" && /^(\.\/)?icons(\/|$)/.test(value.to) && !isOurs(value.from)) {
    throw new Error(`Runtime icon not from ${icons} in the BonzaiWork build (${String(value.from)} -> ${value.to}); map it in OUR_ICONS`);
  }
  return value;
});

export default config;
