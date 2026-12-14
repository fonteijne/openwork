import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

import { appendLog, parseConcept, planKnowledge, renderIndex, renderIndexes, withGenerated } from "../src/okf.ts";
import { TEMPLATE_FILES } from "../src/template-files.ts";
import { templateTargets } from "../src/template.ts";

const concept = (type: string, title: string, extra = "") => `---\ntype: ${type}\ntitle: ${title}\ndescription: Over ${title.toLowerCase()}.\n${extra}---\n# ${title}\n`;

describe("OKF", () => {
  test("conformiteit (spec §11)", () => {
    expect(parseConcept("# geen kop").ok).toBe(false);
    expect(parseConcept("---\ntitle: x\n---\n").ok === false && parseConcept("---\ntitle: x\n---\n")).toMatchObject({ problem: "no_type" });
    expect(parseConcept("---\ntype: [\n---\n")).toMatchObject({ ok: false, problem: "invalid_yaml" });
    expect(parseConcept("---\ntype: Meeting Summary\ntitle: Notulen: kick-off\n---\n")).toMatchObject({ ok: false, problem: "invalid_yaml", line: 3 });
    expect(parseConcept(concept("Process", "Offerteproces"))).toMatchObject({ ok: true, concept: { type: "Process", title: "Offerteproces" } });
  });

  test("generated laat onbekende sleutels, volgorde en commentaar staan", () => {
    const text = "---\ntype: Process # het soort\nx-team: sales\ntags: [a, b]\n---\n# Body\n";
    const updated = withGenerated(text, "bonzaiwork/0.1.0", "2026-10-30T10:00:00Z");
    expect(updated).toBe("---\ntype: Process # het soort\nx-team: sales\ntags: [a, b]\ngenerated: {by: bonzaiwork/0.1.0, at: 2026-10-30T10:00:00Z}\n---\n# Body\n");
    const again = withGenerated(updated, "human:anna", "2026-10-31T09:00:00Z");
    expect(again.match(/generated/g)?.length).toBe(1);
    expect(again).toContain("by: human:anna");
  });

  test("index.md volgens spec §8, root met alleen okf_version", () => {
    expect(renderIndex({
      root: true,
      folders: [{ name: "offertes", concepts: 2 }],
      concepts: [
        { file: "b.md", title: "Kortingsbeleid", description: "Wanneer korting mag.", type: "Policy" },
        { file: "a.md", title: "Offerteproces", description: null, type: "Process" },
      ],
    })).toBe('---\nokf_version: "0.2"\n---\n\n# Mappen\n\n* [Offertes](offertes/index.md) - 2 concepten\n\n# Policy\n\n* [Kortingsbeleid](b.md) - Wanneer korting mag.\n\n# Process\n\n* [Offerteproces](a.md)\n');
    expect(renderIndex({ root: false, folders: [], concepts: [] }).startsWith("#")).toBe(true);
  });

  test("log.md: nieuwste datum boven (spec §9)", () => {
    const first = appendLog(null, "2026-10-29", [{ label: "Creation", title: "A", link: "a.md", note: "chat 1" }]);
    const next = appendLog(first, "2026-10-30", [{ label: "Update", title: "A", link: "a.md", note: "chat 2" }]);
    expect(next).toBe("# Logboek\n\n## 2026-10-30\n* **Update**: [A](a.md) - chat 2\n\n## 2026-10-29\n* **Creation**: [A](a.md) - chat 1\n");
  });
});

describe("kennisbank: planKnowledge en renderIndexes", () => {
  async function bundle(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(join(tmpdir(), "okf-"));
    for (const [path, text] of Object.entries(files)) {
      await mkdir(join(root, path, ".."), { recursive: true });
      await writeFile(join(root, path), text);
    }
    return root;
  }
  const input = (root: string, staged: Array<{ path: string; status: "A" | "M" | "D" }>, existing: string[] = []) => ({
    root, staged, by: "bonzaiwork/0.1.0", at: "2026-10-30T10:00:00Z", note: "sessie op proef", existed: async (path: string) => existing.includes(path),
  });

  test("een gewijzigd concept krijgt generated en een regel in log.md", async () => {
    const path = "knowledge/offertes/offerteproces.md";
    const root = await bundle({ [path]: concept("Process", "Offerteproces", "status: draft\n") });
    const plan = await planKnowledge(input(root, [{ path, status: "M" }], [path]));
    expect(plan.invalid).toEqual([]);
    expect(plan.restore).toEqual([]);
    expect(plan.write.get(path)).toMatch(/generated: \{by: bonzaiwork\/0\.1\.0, at: 2026-10-30T10:00:00Z\}/);
    expect(plan.write.get("knowledge/log.md")).toBe("# Logboek\n\n## 2026-10-30\n* **Update**: [Offerteproces](offertes/offerteproces.md) - sessie op proef\n");
    await rm(root, { recursive: true, force: true });
  });

  test("een nieuw concept is een Creation en een bestaand log.md blijft behouden", async () => {
    const path = "knowledge/kortingsbeleid.md";
    const root = await bundle({
      [path]: concept("Policy", "Kortingsbeleid"),
      "knowledge/log.md": "# Logboek\n\n## 2026-10-29\n* **Creation**: [A](a.md) - eerder\n",
    });
    const plan = await planKnowledge(input(root, [{ path, status: "A" }]));
    const log = plan.write.get("knowledge/log.md") ?? "";
    expect(log).toContain("* **Creation**: [Kortingsbeleid](kortingsbeleid.md) - sessie op proef");
    expect(log).toContain("* **Creation**: [A](a.md) - eerder");
    expect(log.indexOf("2026-10-30")).toBeLessThan(log.indexOf("2026-10-29"));
    await rm(root, { recursive: true, force: true });
  });

  test("een concept zonder type wordt als ongeldig gemeld en er wordt niets geschreven", async () => {
    const root = await bundle({
      "knowledge/kapot.md": "---\ntitle: Kapot\n---\n# Kapot\n",
      "knowledge/goed.md": concept("Policy", "Goed"),
    });
    const plan = await planKnowledge(input(root, [{ path: "knowledge/goed.md", status: "A" }, { path: "knowledge/kapot.md", status: "A" }]));
    expect(plan.invalid).toEqual([{ path: "knowledge/kapot.md", problem: "no_type" }]);
    expect(plan.write.size).toBe(0);
    await rm(root, { recursive: true, force: true });
  });

  test("een gewijzigde bron onder references/ wordt als terug te zetten gemeld, een nieuwe niet", async () => {
    const oud = "knowledge/references/2026-10-29-kickoff.md";
    const nieuw = "knowledge/references/2026-10-30-nazorg.md";
    const root = await bundle({
      [oud]: "---\ntype: Reference\ntitle: Kickoff\n---\nAnders.\n",
      [nieuw]: "---\ntype: Reference\ntitle: Nazorg\n---\nNotulen.\n",
    });
    const plan = await planKnowledge(input(root, [{ path: oud, status: "M" }, { path: nieuw, status: "A" }], [oud]));
    expect(plan.restore).toEqual([oud]);
    expect(plan.invalid).toEqual([]);
    expect(plan.write.has(oud)).toBe(false);
    expect(plan.write.has(nieuw)).toBe(false);
    expect(plan.write.get("knowledge/log.md")).toContain("* **Creation**: [Nazorg](references/2026-10-30-nazorg.md) - sessie op proef");
    await rm(root, { recursive: true, force: true });
  });

  test("renderIndexes: elke map krijgt een index die de concepten volgt; ongeldige concepten ontbreken", async () => {
    const root = await bundle({
      "knowledge/offertes/offerteproces.md": concept("Process", "Offerteproces"),
      "knowledge/offertes/kortingsbeleid.md": concept("Policy", "Kortingsbeleid"),
      "knowledge/kapot.md": "# Geen kop\n",
      "knowledge/log.md": "# Logboek\n",
    });
    const indexes = await renderIndexes(root);
    expect([...indexes.keys()].sort()).toEqual(["knowledge/index.md", "knowledge/offertes/index.md"]);
    const top = indexes.get("knowledge/index.md") ?? "";
    expect(top.startsWith('---\nokf_version: "0.2"\n---')).toBe(true);
    expect(top).toContain("* [Offertes](offertes/index.md) - 2 concepten");
    expect(top).not.toContain("kapot");
    const folder = indexes.get("knowledge/offertes/index.md") ?? "";
    expect(folder).toContain("* [Kortingsbeleid](kortingsbeleid.md) - Over kortingsbeleid.");
    expect(folder).toContain("* [Offerteproces](offerteproces.md) - Over offerteproces.");
    await rm(root, { recursive: true, force: true });
  });
});

describe("sjabloon", () => {
  test("het manifest bevat elk bestand uit templates/", async () => {
    const root = join(import.meta.dir, "../templates");
    const files: string[] = [];
    async function walk(dir: string) {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) await walk(path);
        else files.push(relative(root, path));
      }
    }
    await walk(root);
    expect([...TEMPLATE_FILES.keys()].sort()).toEqual(files.sort());
    // Skills and commands are shipped by the app (@bonzaiwork/harness), never written into a brain by a starter.
    expect([...templateTargets("project").keys()].filter((path) => path.startsWith(".opencode/"))).toEqual([]);
    expect([...templateTargets("personal").keys()].filter((path) => path.startsWith(".opencode/"))).toEqual([]);
    // A project brain is the PARACODE starter (templates/project-brain/), file for file, and nothing else.
    const project = templateTargets("project");
    expect([...project.keys()].sort()).toEqual([...TEMPLATE_FILES.keys()].filter((path) => path.startsWith("project-brain/")).map((path) => path.slice("project-brain/".length)).sort());
    expect(project.get("_system/Registry.md")).toBe("project-brain/_system/Registry.md");
    // A personal brain is the bonzaiwork-brain starter (templates/personal-brain/), file for file, and nothing else.
    const personal = templateTargets("personal");
    expect([...personal.keys()].sort()).toEqual([...TEMPLATE_FILES.keys()].filter((path) => path.startsWith("personal-brain/")).map((path) => path.slice("personal-brain/".length)).sort());
    expect(personal.get("SOUL.md")).toBe("personal-brain/SOUL.md");
    for (const [path, content] of TEMPLATE_FILES) if (path.includes("commands/")) expect(content).not.toMatch(/!`/);
  });
});
