import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";

import { appendLog, parseConcept, renderIndex, withGenerated } from "../src/okf.ts";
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
