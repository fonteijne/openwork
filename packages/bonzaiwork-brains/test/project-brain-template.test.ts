import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

import { AGENT_BRAIN_TEMPLATE } from "../src/agent-brain-template.ts";
import { currentTemplate, templateVersions } from "../src/harness.ts";
import { PROJECT_BRAIN_TEMPLATE } from "../src/project-brain-template.ts";
import { TEMPLATE_FILES } from "../src/template-files.ts";
import { isTemplateItem } from "../src/template-items.ts";
import { agentBrainTemplateLabel, applyTemplate, parseTemplateLabel, projectBrainTemplateLabel, templateTargets } from "../src/template.ts";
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
/** The agent brain as Mijn agent gets it. */
const agentStarter = new Map([...templateTargets("personal")].map(([target, source]) => [target, TEMPLATE_FILES.get(source) ?? ""]));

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

  test("het agent-brein komt uit fonteijne/bonzaiwork-brain: hetzelfde PARACODE plus SOUL, USER, taken en inbox", () => {
    expect(AGENT_BRAIN_TEMPLATE.repository).toBe("https://github.com/fonteijne/bonzaiwork-brain");
    expect(AGENT_BRAIN_TEMPLATE.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(agentBrainTemplateLabel()).toBe(`bonzaiwork-brain@${AGENT_BRAIN_TEMPLATE.commit.slice(0, 12)}`);
    for (const path of ["AGENTS.md", "SOUL.md", "USER.md", "taken.md", "inbox.md", "_system/Registry.md", "HARNESS/MAP.md", "HARNESS/vault/session-close.md", ".gitignore"]) {
      expect(agentStarter.has(path)).toBe(true);
    }
    expect(agentStarter.get("USER.md")).toContain("## Voorkeuren");
    expect(agentStarter.get(".gitignore")).toContain(".opencode/openwork/");
    // No copies of the BonzaiWork-onderdelen, no OKF, no references to a parent vault.
    expect([...agentStarter.keys()].some((path) => path.startsWith(".opencode/"))).toBe(false);
    expect(agentStarter.has("_meta/voorkeuren.md")).toBe(false);
    expect(agentStarter.get("AGENTS.md")).not.toContain("../");
    expect(parseTemplateLabel(`Brein ingericht\n\nSjabloon: ${agentBrainTemplateLabel()}\nVia BonzaiWork\n`)).toEqual({ name: "bonzaiwork-brain", commit: AGENT_BRAIN_TEMPLATE.commit.slice(0, 12) });
    expect(parseTemplateLabel("Brein ingericht\n\nVia BonzaiWork\n")).toBeNull();
  });

  test("template-versions.json kent beide sjablonen met een vingerafdruk per beheerd bestand", () => {
    for (const [target, source] of [["project-brain", PROJECT_BRAIN_TEMPLATE], ["agent-brain", AGENT_BRAIN_TEMPLATE]] as const) {
      const current = currentTemplate(target);
      expect(current?.commit).toBe(source.commit);
      expect(current?.pulledOn).toBe(source.pulledOn);
      expect(templateVersions(target).length).toBeGreaterThan(0);
      const governed = [...TEMPLATE_FILES.keys()].filter((path) => path.startsWith(`${target}/`)).map((path) => path.slice(target.length + 1)).filter(isTemplateItem).sort();
      expect(Object.keys(current?.files ?? {}).sort()).toEqual(governed);
      expect(governed).toContain("HARNESS/vault/capture.md");
      expect(governed).not.toContain("taken.md");
      expect(governed).not.toContain("SOUL.md");
    }
  });

  test("een lege map krijgt het sjabloon zoals het is, ook wat geen Markdown is", async () => {
    scratch = await mkdtemp(join(tmpdir(), "project-brain-"));
    const result = await applyTemplate(scratch, { kind: "project", name: "Sales", description: "Kennis van sales.", now: new Date("2026-12-04T10:00:00Z") });
    expect(result).toEqual({ written: [...starter.keys()].sort(), extendedAgents: false, template: projectBrainTemplateLabel() });
    expect(await listFiles(scratch)).toEqual([...starter.keys()].sort());
    for (const [path, content] of starter) expect(await readFile(join(scratch, path), "utf8")).toBe(content);
    // No OKF bundle and no placeholders filled in: the starter stays neutral.
    expect(await readFile(join(scratch, "AGENTS.md"), "utf8")).not.toContain("Sales");
    expect((await applyTemplate(scratch, { kind: "project", name: "Sales", description: "", now: new Date() })).written).toEqual([]);
  });

  test("een eigen AGENTS.md blijft en krijgt de router van het sjabloon eronder, één keer", async () => {
    scratch = await mkdtemp(join(tmpdir(), "project-brain-"));
    await writeFile(join(scratch, "AGENTS.md"), "# Marketing\n\nEigen regels.\n");
    await writeFile(join(scratch, ".gitignore"), "eigen/\n");
    const result = await applyTemplate(scratch, { kind: "project", name: "Marketing", description: "", now: new Date() });
    expect(result.extendedAgents).toBe(true);
    expect(result.written).not.toContain("AGENTS.md");
    expect(result.written).not.toContain(".gitignore");
    expect(await readFile(join(scratch, "AGENTS.md"), "utf8")).toBe(`# Marketing\n\nEigen regels.\n\n${starter.get("AGENTS.md")}`);
    expect(await readFile(join(scratch, ".gitignore"), "utf8")).toBe("eigen/\n");
    expect((await applyTemplate(scratch, { kind: "project", name: "Marketing", description: "", now: new Date() })).extendedAgents).toBe(false);
  });

  test("inrichten deelt het hele sjabloon in één commit; een collega krijgt dezelfde mappen", async () => {
    world = await createWorld({ empty: true });
    const anna = await world.user("Anna");
    const setUp = await anna.sync.setUp({ name: "Sales", description: "" });
    expect(setUp.written).toEqual([...starter.keys()].sort());
    expect(setUp.status).toMatchObject({ state: "synced", unshared: [] });
    const shared = (await world.git.ok(["ls-tree", "-r", "--name-only", "-z", "main"], { cwd: world.bare })).split("\0").filter(Boolean).sort();
    expect(shared).toEqual([...starter.keys()].sort());
    expect(await world.git.ok(["show", "main:HARNESS/harness/validate.py"], { cwd: world.bare })).toBe(starter.get("HARNESS/harness/validate.py") ?? "");
    expect(await world.git.ok(["log", "-1", "--format=%B", "main"], { cwd: world.bare })).toBe(`Brein ingericht\n\nSjabloon: ${projectBrainTemplateLabel()}\nVia BonzaiWork\n\n`);
    const bram = await world.user("Bram");
    expect(await listFiles(bram.path)).toEqual([...starter.keys()].sort());
  });

  test("Mijn agent krijgt het agent-brein in één commit die het sjabloon noemt", async () => {
    scratch = await mkdtemp(join(tmpdir(), "agent-brain-"));
    const result = await applyTemplate(scratch, { kind: "personal", name: "Mijn agent", description: "", now: new Date() });
    expect(result).toEqual({ written: [...agentStarter.keys()].sort(), extendedAgents: false, template: agentBrainTemplateLabel() });
    expect(await readFile(join(scratch, "SOUL.md"), "utf8")).toBe(agentStarter.get("SOUL.md") ?? "");
  });

  test("BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0: het oude teamsjabloon", async () => {
    world = await createWorld({ empty: true });
    const anna = await world.user("Anna", { legacyProjectTemplate: true });
    const setUp = await anna.sync.setUp({ name: "Sales", description: "Wat sales weet." });
    expect(setUp.written).toContain("_meta/schema.md");
    expect(setUp.written).not.toContain("_system/Registry.md");
    expect(await world.git.ok(["log", "-1", "--format=%B", "main"], { cwd: world.bare })).toBe("Brein ingericht\n\nVia BonzaiWork\n\n");
  });
});
