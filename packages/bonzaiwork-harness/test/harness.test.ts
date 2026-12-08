import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

import manifest from "../harness.json" with { type: "json" };
import { brainPaths, compareVersions, HARNESS_FILES, HARNESS_VERSION, harnessItems, itemFingerprint, knownItem, readManifest, readStamp, shippedVersion, stampedFiles, stripStamp } from "../src/index.ts";

const root = join(import.meta.dir, "..");

describe("het harnas", () => {
  test("src/files.ts en harness.json zijn actueel (pnpm --filter @bonzaiwork/harness manifest)", async () => {
    const files: string[] = [];
    async function walk(dir: string) {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) await walk(path);
        else files.push(relative(join(root, "harness"), path).split("\\").join("/"));
      }
    }
    await walk(join(root, "harness"));
    expect([...HARNESS_FILES.keys()].sort()).toEqual(files.sort());
    const check = spawnSync(process.execPath, [join(root, "scripts/manifest.mjs"), "--check"], { encoding: "utf8" });
    expect(check.status, check.stderr).toBe(0);
  });

  test("elk onderdeel heeft een vingerafdruk voor de huidige versie, en commando's draaien geen shell", () => {
    const items = harnessItems();
    expect(items.map((item) => `${item.kind}:${item.name}`)).toEqual(expect.arrayContaining([
      "skill:brein-mensen",
      "command:capture", "command:triage", "command:retrieve", "command:review", "command:record-decision", "command:express", "command:session-close", "command:onthoud",
      "agent:agent",
    ]));
    for (const item of items) {
      expect(shippedVersion(item.kind, item.name, item.files)).toBe(HARNESS_VERSION);
      expect(item.description.length).toBeGreaterThan(0);
      if (item.kind === "command") for (const content of item.files.values()) expect(content).not.toMatch(/!`/);
    }
    // Every PARACODE command routes to the brain's own workflow file; nothing OKF or ICM is left.
    for (const name of ["capture", "triage", "retrieve", "review", "record-decision", "express", "session-close"]) {
      const command = items.find((item) => item.kind === "command" && item.name === name);
      expect(command?.files.get(`${name}.md`)).toContain(`HARNESS/vault/${name}.md`);
    }
    expect(items.some((item) => /okf|icm/.test(item.name))).toBe(false);
    expect(items.find((item) => item.kind === "agent")?.files.get("agent.md")).toContain("SOUL.md");
    expect(manifest.version).toBe(HARNESS_VERSION);
  });

  test("een kopie met stempel is dezelfde versie; een aangepaste kopie is van niemand", () => {
    const item = harnessItems().find((entry) => entry.kind === "skill" && entry.name === "brein-mensen");
    if (!item) throw new Error("brein-mensen ontbreekt");
    const stamped = stampedFiles(item);
    const skill = stamped.get("SKILL.md") ?? "";
    expect(readStamp(skill)).toEqual({ name: "brein-mensen", version: HARNESS_VERSION });
    expect(skill.startsWith("---\nname: brein-mensen\n")).toBe(true);
    expect(stripStamp(skill)).toBe(item.files.get("SKILL.md") ?? "");
    expect(itemFingerprint(stamped)).toBe(itemFingerprint(item.files));
    expect(shippedVersion("skill", "brein-mensen", stamped)).toBe(HARNESS_VERSION);
    const changed = new Map(stamped);
    changed.set("SKILL.md", `${skill}\nEigen regel van het team.\n`);
    expect(shippedVersion("skill", "brein-mensen", changed)).toBeNull();
    expect(knownItem("skill", "brein-mensen")).toBe(true);
    expect(knownItem("skill", "eigen-skill")).toBe(false);
    // Stamping twice does not stack lines.
    expect(stampedFiles({ ...item, files: stamped }).get("SKILL.md")).toBe(skill);
    expect(brainPaths(item).get("SKILL.md")).toBe(".opencode/skills/brein-mensen/SKILL.md");
    const command = harnessItems().find((entry) => entry.kind === "command" && entry.name === "capture");
    expect(command && brainPaths(command).get("capture.md")).toBe(".opencode/commands/capture.md");
    expect(command && readStamp(stampedFiles(command).get("capture.md") ?? "")).toEqual({ name: "capture", version: HARNESS_VERSION });
    // A template file is an item of its own path: its fingerprint follows the same rule, without a stamp.
    const template = { kind: "template" as const, name: "HARNESS/vault/capture.md", files: new Map([["HARNESS/vault/capture.md", "# capture\n"]]), description: "" };
    expect(brainPaths(template).get("HARNESS/vault/capture.md")).toBe("HARNESS/vault/capture.md");
    expect(itemFingerprint(template.files)).toBe(itemFingerprint(new Map([["HARNESS/vault/capture.md", "# capture\n"]])));
  });

  test("een manifest van een team", () => {
    const team = readManifest({ version: "2.1.0", items: { "skill:offerte-check": { versions: { "2.0.0": "abc", "2.1.0": "def" } }, broken: 1 } });
    expect(team).toEqual({ version: "2.1.0", items: { "skill:offerte-check": { versions: { "2.0.0": "abc", "2.1.0": "def" } } } });
    expect(readManifest({ items: {} })).toBeNull();
    const files = new Map([["SKILL.md", "---\nname: offerte-check\n---\n"]]);
    const withFingerprint = readManifest({ version: "2.1.0", items: { "skill:offerte-check": { versions: { "2.1.0": itemFingerprint(files) } } } });
    expect(withFingerprint && shippedVersion("skill", "offerte-check", files, withFingerprint)).toBe("2.1.0");
    expect(withFingerprint && knownItem("skill", "offerte-check", withFingerprint)).toBe(true);
    expect(knownItem("skill", "offerte-check")).toBe(false);
  });

  test("manifest.mjs --root schrijft alleen harness.json van een teamrepo, houdt oude vingerafdrukken en markeert wat verdween", async () => {
    const repo = await mkdtemp(join(tmpdir(), "teamrepo-"));
    try {
      await mkdir(join(repo, "skills", "offerte-check"), { recursive: true });
      await mkdir(join(repo, "commands"), { recursive: true });
      await writeFile(join(repo, "skills", "offerte-check", "SKILL.md"), "---\nname: offerte-check\ndescription: Controle\n---\n# v1\n");
      await writeFile(join(repo, "commands", "offerte.md"), "---\ndescription: Offerte\n---\nMaak een offerte.\n");
      await writeFile(join(repo, "harness.json"), JSON.stringify({ version: "1.0.0", items: {} }));
      const first = spawnSync(process.execPath, [join(root, "scripts/manifest.mjs"), "--root", repo], { encoding: "utf8" });
      expect(first.status, first.stderr).toBe(0);
      const one = readManifest(JSON.parse(await readFile(join(repo, "harness.json"), "utf8")));
      expect(one?.version).toBe("1.0.0");
      expect(Object.keys(one?.items ?? {}).sort()).toEqual(["command:offerte", "skill:offerte-check"]);
      expect(one?.items["skill:offerte-check"]?.versions["1.0.0"]).toBe(itemFingerprint(new Map([["SKILL.md", "---\nname: offerte-check\ndescription: Controle\n---\n# v1\n"]])));
      // Version 2: the skill changes, the command goes. The old fingerprint stays, the command is marked removed.
      await writeFile(join(repo, "skills", "offerte-check", "SKILL.md"), "---\nname: offerte-check\ndescription: Controle\n---\n# v2\n");
      await rm(join(repo, "commands", "offerte.md"));
      await writeFile(join(repo, "harness.json"), JSON.stringify({ ...one, version: "2.0.0" }));
      const second = spawnSync(process.execPath, [join(root, "scripts/manifest.mjs"), "--root", repo], { encoding: "utf8" });
      expect(second.status, second.stderr).toBe(0);
      const two = readManifest(JSON.parse(await readFile(join(repo, "harness.json"), "utf8")));
      expect(Object.keys(two?.items["skill:offerte-check"]?.versions ?? {}).sort()).toEqual(["1.0.0", "2.0.0"]);
      expect(two?.items["skill:offerte-check"]?.versions["1.0.0"]).toBe(one?.items["skill:offerte-check"]?.versions["1.0.0"]);
      expect(two?.items["command:offerte"]?.removed).toBe(true);
      // Only harness.json was written: no src/files.ts in a team repository.
      expect((await readdir(repo)).sort()).toEqual(["commands", "harness.json", "skills"]);
    } finally {
      await rm(repo, { recursive: true, force: true });
    }
  });

  test("versies vergelijken", () => {
    expect(compareVersions("1.2.0", "1.10.0")).toBeLessThan(0);
    expect(compareVersions("2.0.0", "1.99.9")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
  });
});
