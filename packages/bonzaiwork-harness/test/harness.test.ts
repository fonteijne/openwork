import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";

import manifest from "../harness.json" with { type: "json" };
import { brainPaths, compareVersions, HARNESS_ALIASES, HARNESS_FILES, HARNESS_VERSION, harnessItems, itemFingerprint, knownItem, readManifest, readStamp, shippedVersion, stampedFiles, stripStamp } from "../src/index.ts";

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
    // On disk: every file once; a second name (HARNESS_ALIASES) is only in src/files.ts.
    expect([...HARNESS_FILES.keys()].sort()).toEqual([...files, ...HARNESS_ALIASES.keys()].sort());
    for (const alias of HARNESS_ALIASES.keys()) expect(files).not.toContain(alias);
    const check = spawnSync(process.execPath, [join(root, "scripts/manifest.mjs"), "--check"], { encoding: "utf8" });
    expect(check.status, check.stderr).toBe(0);
  });

  test("elk onderdeel heeft een vingerafdruk voor de huidige versie, en commando's draaien geen shell", () => {
    const items = harnessItems();
    expect(items.map((item) => `${item.kind}:${item.name}`)).toEqual(expect.arrayContaining([
      "skill:brein-mensen",
      "command:capture", "command:triage", "command:retrieve", "command:review", "command:record-decision", "command:express", "command:session-close", "command:onthoud", "command:delen", "command:share",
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

  test("de beschrijving van elke meegeleverde skill en elk commando is in gewone woorden: geen map, geen brein, geen begrip uit git of de bouw", () => {
    for (const item of harnessItems().filter((entry) => entry.kind !== "agent")) {
      expect([item.name, item.description]).not.toEqual([item.name, expect.stringMatching(/brein|\b\d\d [A-Z]|`|\/|\b(?:git|commit|ADR|inbox|deliverable|sessie|vault|HARNESS)\b/i)]);
    }
  });

  test("/delen en /share zijn één tekst onder twee namen", () => {
    const delen = HARNESS_FILES.get("commands/delen.md");
    expect(delen).toBeDefined();
    expect(HARNESS_ALIASES.get("commands/share.md")).toBe("commands/delen.md");
    expect(HARNESS_FILES.get("commands/share.md")).toBe(delen);
    // Both are a command of their own, with that text, that the engine gets under its own name.
    const commands = harnessItems().filter((item) => item.kind === "command" && (item.name === "delen" || item.name === "share"));
    expect(commands.map((item) => [item.name, item.files.get(`${item.name}.md`)])).toEqual([["delen", delen], ["share", delen]]);
    expect(commands.map((item) => brainPaths(item).get(`${item.name}.md`))).toEqual([".opencode/commands/delen.md", ".opencode/commands/share.md"]);
    expect(knownItem("command", "share")).toBe(true);
    // It asks with the question card, offers through brein_delen, and never writes in the team brain itself.
    expect(delen).toContain("`question`");
    expect(delen).toContain("`brein_delen`");
    expect(delen).toContain("$ARGUMENTS");
  });

  test("geen commando zoekt een brein in de projectmap; naar het team gaat alleen /delen", () => {
    for (const [path, content] of HARNESS_FILES) {
      if (!path.startsWith("commands/")) continue;
      expect(content, path).not.toContain("HARNESS/MAP.md");
      expect(content, path).not.toContain("projectbrein");
      if (path !== "commands/delen.md" && !HARNESS_ALIASES.has(path) && content.includes("_gedeeld/")) expect(content, path).toContain("/delen");
    }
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
    // Unchanged between versions: the same fingerprint twice, and the newest version counts, in any order.
    const unchanged = readManifest({ version: "2.10.0", items: { "skill:offerte-check": { versions: { "2.9.0": itemFingerprint(files), "2.10.0": itemFingerprint(files) } } } });
    expect(unchanged && shippedVersion("skill", "offerte-check", files, unchanged)).toBe("2.10.0");
    expect(withFingerprint && knownItem("skill", "offerte-check", withFingerprint)).toBe(true);
    expect(knownItem("skill", "offerte-check")).toBe(false);
  });

  test("een kopie van 1.1.0 van vóór de nieuwe beschrijvingen telt als ongewijzigd en krijgt de nieuwe versie aangeboden", () => {
    // The descriptions as 1.1.0 shipped them; 1.2.0 says the same in plain words (fase 7).
    const old: Record<string, string> = {
      "command:capture": "Leg iets vast in het brein: een idee, een link, een gesprek, een e-mail of iets dat vandaag gebeurde",
      "command:triage": "Verwerk de inbox van het brein: elk item krijgt een plek of een reden om te blijven",
      "command:retrieve": "Beantwoord een vraag uit het brein, met bronvermelding en trust per bron",
      "command:review": "Neem de week door: distillatiekandidaten, besluiten zonder ADR, gezondheid van areas, archiefkandidaten",
      "command:record-decision": "Leg een besluit vast als ADR, of vervang een eerder besluit",
      "command:express": "Maak een deliverable uit wat het brein weet, met herleidbare bronnen",
      "command:session-close": "Sluit deze sessie af: een eigen blok in het dagboek en open punten als taken",
      "command:onthoud": "Leg uit dit gesprek vast wat ook buiten dit project telt, in het persoonlijke brein",
      "command:delen": "Deel iets uit dit gesprek met het team van dit project; jij kiest wat er gaat en ziet het voordat het gaat",
      "command:share": "Deel iets uit dit gesprek met het team van dit project; jij kiest wat er gaat en ziet het voordat het gaat",
      "skill:brein-mensen": "Iemand opzoeken of bijwerken in het persoonlijke brein van de gebruiker. Gebruik als de gebruiker vraagt wie iemand is, wat er met iemand is afgesproken, of iets over een persoon wil onthouden.",
    };
    expect(HARNESS_VERSION).toBe("1.2.0");
    for (const item of harnessItems()) {
      const key = `${item.kind}:${item.name}`;
      const description = old[key];
      if (description === undefined) continue;
      const files = new Map([...item.files].map(([path, content]): [string, string] => [path, stampedFiles({ ...item, files: new Map([[path, content
        .replace(/^description: [^\n]*$/m, `description: ${description}`)
        .replace(/\nGebruik deze werkwijze als [^\n]*\n\n/, "\n")]]) }, "1.1.0").get(path) ?? ""]));
      // Exactly what 1.1.0 shipped: unchanged, so the newer version is offered, never "changed by the user".
      expect([key, shippedVersion(item.kind, item.name, files)]).toEqual([key, "1.1.0"]);
      expect(compareVersions("1.1.0", HARNESS_VERSION)).toBeLessThan(0);
      expect([key, shippedVersion(item.kind, item.name, item.files)]).toEqual([key, "1.2.0"]);
    }
  });

  test("versies vergelijken", () => {
    expect(compareVersions("1.2.0", "1.10.0")).toBeLessThan(0);
    expect(compareVersions("2.0.0", "1.99.9")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
  });
});
