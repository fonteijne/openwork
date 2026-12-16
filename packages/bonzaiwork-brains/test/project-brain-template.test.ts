import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

import { PROJECT_BRAIN_TEMPLATE } from "../src/project-brain-template.ts";
import { TEMPLATE_FILES } from "../src/template-files.ts";
import { applyTemplate, projectBrainTemplateLabel, templateTargets } from "../src/template.ts";
import { createWorld, type World } from "./world.ts";

let world: World | undefined;
let scratch: string | undefined;
afterEach(async () => {
  await world?.dispose();
  world = undefined;
  if (scratch) await rm(scratch, { recursive: true, force: true });
  scratch = undefined;
});

/** The starter as a new project brain gets it: path in the brain → content. */
const starter = new Map([...templateTargets("project")].map(([target, source]) => [target, TEMPLATE_FILES.get(source) ?? ""]));

async function listFiles(root: string, dir = root): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== ".git") found.push(...await listFiles(root, path));
    } else found.push(relative(root, path).split(sep).join("/"));
  }
  return found.sort();
}

describe("projectbrein-sjabloon", () => {
  test("het meegeleverde sjabloon komt uit fonteijne/project-brain-template", () => {
    expect(PROJECT_BRAIN_TEMPLATE.repository).toBe("https://github.com/fonteijne/project-brain-template");
    expect(PROJECT_BRAIN_TEMPLATE.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(projectBrainTemplateLabel()).toBe(`project-brain-template@${PROJECT_BRAIN_TEMPLATE.commit.slice(0, 12)}`);
    for (const path of ["AGENTS.md", "CLAUDE.md", "_system/Registry.md", "HARNESS/MAP.md", "HARNESS/harness/validate.py", ".gitlab-ci.yml", ".gitignore", "00 Inbox/.gitkeep"]) {
      expect(starter.has(path)).toBe(true);
    }
  });

  test("H1: geen instructie of werkwijze voor de AI laat een programma uit de repository draaien; de validator staat alleen in de README, voor een beheerder buiten BonzaiWork", () => {
    const forAi = [...starter].filter(([path]) => path.endsWith(".md") && path !== "README.md" && !path.startsWith(".gitlab/"));
    expect(forAi.length).toBeGreaterThan(10);
    for (const [path, content] of forAi) {
      expect([path, /python3?\b|unittest|validate\.py/.test(content)]).toEqual([path, false]);
    }
    const readme = starter.get("README.md") ?? "";
    expect(readme).toContain("BonzaiWork never runs the validator");
  });

  test("een lege map krijgt het sjabloon zoals het is, ook wat geen Markdown is", async () => {
    scratch = await mkdtemp(join(tmpdir(), "project-brain-"));
    const result = await applyTemplate(scratch, "project");
    expect(result).toEqual({ written: [...starter.keys()].sort(), extendedAgents: false, template: projectBrainTemplateLabel() });
    expect(await listFiles(scratch)).toEqual([...starter.keys()].sort());
    for (const [path, content] of starter) expect(await readFile(join(scratch, path), "utf8")).toBe(content);
    expect((await applyTemplate(scratch, "project")).written).toEqual([]);
  });

  test("een eigen AGENTS.md blijft en krijgt de router van het sjabloon eronder, één keer", async () => {
    scratch = await mkdtemp(join(tmpdir(), "project-brain-"));
    await writeFile(join(scratch, "AGENTS.md"), "# Marketing\n\nEigen regels.\n");
    await writeFile(join(scratch, ".gitignore"), "eigen/\n");
    const result = await applyTemplate(scratch, "project");
    expect(result.extendedAgents).toBe(true);
    expect(result.written).not.toContain("AGENTS.md");
    expect(result.written).not.toContain(".gitignore");
    expect(await readFile(join(scratch, "AGENTS.md"), "utf8")).toBe(`# Marketing\n\nEigen regels.\n\n${starter.get("AGENTS.md")}`);
    expect(await readFile(join(scratch, ".gitignore"), "utf8")).toBe("eigen/\n");
    expect((await applyTemplate(scratch, "project")).extendedAgents).toBe(false);
  });

  test("een lege repository wordt bij het ophalen ingericht: het hele sjabloon in één commit, en dat is het enige wat verstuurd wordt", async () => {
    world = await createWorld({ empty: true });
    const anna = await world.layer("Anna");
    expect(await anna.sync.status()).toMatchObject({ kind: "shared", state: "synced", ahead: 0, behind: 0, unshared: [] });
    const shared = (await world.git.ok(["ls-tree", "-r", "--name-only", "-z", "main"], { cwd: world.bare })).split("\0").filter(Boolean).sort();
    expect(shared).toEqual([...starter.keys()].sort());
    expect(await world.git.ok(["show", "main:HARNESS/harness/validate.py"], { cwd: world.bare })).toBe(starter.get("HARNESS/harness/validate.py") ?? "");
    expect(await world.git.ok(["log", "-1", "--format=%an|%B", "main"], { cwd: world.bare })).toBe(`Anna|Brein ingericht\n\nSjabloon: ${projectBrainTemplateLabel()}\nVia BonzaiWork\n\n`);
    // One commit on one branch: nothing else went to the team.
    expect((await world.git.ok(["rev-list", "--all", "--count"], { cwd: world.bare })).trim()).toBe("1");
    expect((await world.git.ok(["for-each-ref", "--format=%(refname)"], { cwd: world.bare })).trim()).toBe("refs/heads/main");
    // A colleague fetches a brain of the template now, with the same folders.
    const bram = await world.layer("Bram");
    expect(await listFiles(bram.path)).toEqual([...starter.keys()].sort());
    expect((await world.git.ok(["rev-list", "--all", "--count"], { cwd: world.bare })).trim()).toBe("1");
  }, 20_000);
});
