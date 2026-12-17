import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PROJECTS_FOLDER } from "@bonzaiwork/policy";

import { findBrain } from "../src/mcp.ts";
import { dateIn, hubContent, makeProjectFolder, withIndexLine } from "../src/project-folder.ts";

/** The werkmap of a project in the personal brain (delen-op-verzoek fase 3, contract B1, B2, B4). */
let root: string | undefined;
afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
  root = undefined;
});

const INDEX = "# Index\n\n## Projects\n\n## Resources\n\n- [[Bron]]\n";

async function vault(): Promise<string> {
  root = await mkdtemp(join(tmpdir(), "werkmap-"));
  await mkdir(join(root, "_system"), { recursive: true });
  await writeFile(join(root, "_system", "Index.md"), INDEX);
  return root;
}

describe("de werkmap van een project", () => {
  test("twee keer dezelfde aanroep: één hub, één Index-regel, één AGENTS.md", async () => {
    const personal = await vault();
    const input = { personalRoot: personal, name: "Alfa", description: "Het eerste project.", instructions: "Wees kort.", taken: () => false, today: "2026-12-15" };
    const first = await makeProjectFolder(input);
    expect(first).toEqual({
      ok: true, folderPath: join(personal, PROJECTS_FOLDER, "Alfa"), folderName: "Alfa",
      written: ["10 Projects/Alfa/Alfa.md", "_system/Index.md", "10 Projects/Alfa/AGENTS.md"],
    });
    const second = await makeProjectFolder({ ...input, description: "Anders.", instructions: "Anders." });
    expect(second).toMatchObject({ ok: true, written: [] });
    expect(await readFile(join(personal, "_system", "Index.md"), "utf8")).toBe("# Index\n\n## Projects\n\n- [[Alfa]] — Het eerste project.\n\n## Resources\n\n- [[Bron]]\n");
    expect(await readFile(join(personal, PROJECTS_FOLDER, "Alfa", "AGENTS.md"), "utf8")).toBe("Wees kort.\n");
    const hub = await readFile(join(personal, PROJECTS_FOLDER, "Alfa", "Alfa.md"), "utf8");
    expect(hub).toContain("created: 2026-12-15\nupdated: 2026-12-15\n");
    expect(hub).toContain('summary: "Het eerste project."');
  });

  test("een workspace op de map: project_exists; een lege of te lange naam: geen map", async () => {
    const personal = await vault();
    expect(await makeProjectFolder({ personalRoot: personal, name: "Alfa", taken: (path) => path.endsWith("Alfa"), today: "2026-12-15" })).toEqual({ ok: false, code: "project_exists" });
    expect(await makeProjectFolder({ personalRoot: personal, name: "aux", taken: () => false, today: "2026-12-15" })).toEqual({ ok: false, code: "invalid_name" });
    expect(await makeProjectFolder({ personalRoot: personal, name: "é".repeat(81), taken: () => false, today: "2026-12-15" })).toEqual({ ok: false, code: "name_too_long" });
  });

  test("de hub uit het sjabloon van het brein zelf, anders het meegeleverde; andere Templater-code blijft", async () => {
    const personal = await vault();
    const bundled = await hubContent(personal, "Alfa", null, "2026-12-15");
    expect(bundled).toContain("# Alfa\n");
    expect(bundled).toContain('summary: ""');
    expect(bundled).not.toContain("<%");
    await mkdir(join(personal, "_system", "templates"), { recursive: true });
    await writeFile(join(personal, "_system", "templates", "Project.md"), '---\nsummary: ""\nmoment: <% tp.date.now("HH:mm") %>\n---\n# <% tp.file.title %> ($1)\n');
    expect(await hubContent(personal, "Prijs $& \"A\"", "Regel \"met\" $1\nTweede", "2026-12-15"))
      .toBe('---\nsummary: "Regel \\"met\\" $1"\nmoment: <% tp.date.now("HH:mm") %>\n---\n# Prijs $& "A" ($1)\n');
  });

  test("de Index-regel: onder ## Projects, ook zonder die kop; niet als het project er al in staat", () => {
    expect(withIndexLine("# Index\n\n## Projects\n\n- [[Alfa]]\n\n## Resources\n", "Beta", null)).toBe("# Index\n\n## Projects\n\n- [[Alfa]]\n- [[Beta]]\n\n## Resources\n");
    expect(withIndexLine("# Index\n", "Beta", "Over B")).toBe("# Index\n\n## Projects\n\n- [[Beta]] — Over B\n");
    expect(withIndexLine("# Index\n\n## Projects\n", "Beta", null)).toBe("# Index\n\n## Projects\n\n- [[Beta]]\n");
    expect(withIndexLine("## Projects\n\n- [[beta|Het project]]\n", "Beta", null)).toBeNull();
    expect(withIndexLine("## Projects\n\n- [[Beta#Status]]\n", "Beta", null)).toBeNull();
  });

  test("een link met het pad naar de hub telt ook: geen tweede regel", () => {
    expect(withIndexLine("## Projects\n\n- [[10 Projects/Acme/Acme|Acme]]\n", "Acme", null)).toBeNull();
    expect(withIndexLine("## Projects\n\n- [[10 Projects/acme]]\n", "Acme", null)).toBeNull();
    expect(withIndexLine("## Projects\n\n- [[10 Projects/Acme/Notities|Acme]]\n", "Acme", null)).not.toBeNull();
  });

  test("een link met een pad elders telt niet: een map met dezelfde naam buiten 10 Projects is een ander ding", () => {
    expect(withIndexLine("## Projects\n\n- [[20 Areas/Marketing]]\n", "Marketing", null)).toBe("## Projects\n\n- [[20 Areas/Marketing]]\n- [[Marketing]]\n");
    expect(withIndexLine("## Projects\n\n- [[20 Areas/Marketing/Marketing|Marketing]]\n", "Marketing", null)).not.toBeNull();
    expect(withIndexLine("## Projects\n\n- [[Archief/10 Projects/Marketing]]\n", "Marketing", null)).not.toBeNull();
    expect(withIndexLine("## Projects\n\n- [[10 Projects/Marketing/Marketing]]\n", "Marketing", null)).toBeNull();
  });

  test("een relatief pad vanuit _system telt ook: . en .. vooraan tellen niet mee", () => {
    expect(withIndexLine("## Projects\n\n- [[../10 Projects/Alfa/Alfa]]\n", "Alfa", null)).toBeNull();
    expect(withIndexLine("## Projects\n\n- [[./10 Projects/Alfa]]\n", "Alfa", null)).toBeNull();
    expect(withIndexLine("## Projects\n\n- [[../../10 Projects/Alfa|Alfa]]\n", "Alfa", null)).toBeNull();
    expect(withIndexLine("## Projects\n\n- [[../20 Areas/Alfa]]\n", "Alfa", null)).toBe("## Projects\n\n- [[../20 Areas/Alfa]]\n- [[Alfa]]\n");
    expect(withIndexLine("## Projects\n\n- [[../10 Projects/Alfa/Notities]]\n", "Alfa", null)).not.toBeNull();
    // Only at the start: `..` further on is not skipped.
    expect(withIndexLine("## Projects\n\n- [[10 Projects/../10 Projects/Alfa]]\n", "Alfa", null)).not.toBeNull();
  });

  test("twee aanvragen tegelijk voor verschillende namen: beide regels staan in de Index", async () => {
    const personal = await vault();
    const names = ["Alfa", "Beta", "Gamma", "Delta"];
    await Promise.all(names.map((name) => makeProjectFolder({ personalRoot: personal, name, taken: () => false, today: "2026-12-15" })));
    const index = await readFile(join(personal, "_system", "Index.md"), "utf8");
    for (const name of names) expect(index).toContain(`- [[${name}]]`);
  });

  test("een bestaande agents.md in kleine letters wordt niet overschreven", async () => {
    const personal = await vault();
    await mkdir(join(personal, PROJECTS_FOLDER, "Alfa"), { recursive: true });
    await writeFile(join(personal, PROJECTS_FOLDER, "Alfa", "agents.md"), "Eigen instructies.\n");
    const made = await makeProjectFolder({ personalRoot: personal, name: "Alfa", instructions: "Nieuw.", taken: () => false, today: "2026-12-15" });
    expect(made).toMatchObject({ ok: true, written: ["10 Projects/Alfa/Alfa.md", "_system/Index.md"] });
    expect((await readdir(join(personal, PROJECTS_FOLDER, "Alfa"))).sort()).toEqual(["Alfa.md", "agents.md"]);
  });

  test("op de plek van de map staat iets wat geen map is: project_exists, er wordt niets geschreven", async () => {
    const personal = await vault();
    const outside = await mkdtemp(join(tmpdir(), "buiten-"));
    try {
      await mkdir(join(personal, PROJECTS_FOLDER), { recursive: true });
      await symlink(outside, join(personal, PROJECTS_FOLDER, "alfa"));
      await writeFile(join(personal, PROJECTS_FOLDER, "Beta"), "een bestand\n");
      const input = { personalRoot: personal, taken: () => false, today: "2026-12-15" };
      expect(await makeProjectFolder({ ...input, name: "Alfa" })).toEqual({ ok: false, code: "project_exists" });
      expect(await makeProjectFolder({ ...input, name: "Beta" })).toEqual({ ok: false, code: "project_exists" });
      expect(await readdir(outside)).toEqual([]);
      expect(await readFile(join(personal, "_system", "Index.md"), "utf8")).toBe(INDEX);
    } finally {
      await rm(outside, { recursive: true, force: true });
    }
  });

  test("de datum in de tijdzone van de server", () => {
    const late = new Date("2026-12-15T23:30:00Z");
    expect(dateIn("UTC", late)).toBe("2026-12-15");
    expect(dateIn("Europe/Amsterdam", late)).toBe("2026-12-16");
  });
});

describe("een brein vinden voor de hulpmiddelen", () => {
  test("op de naam van het project, niet op de technische map van de kloon", () => {
    const brains = [
      { id: "ws_1", name: "Sales", description: "", root: "/state/shared/ws_1", lastSyncAt: null },
      { id: "ws_2", name: "Offertes 2026", description: "", root: "/state/shared/ws_2", lastSyncAt: null },
    ];
    expect(findBrain(brains, "sales")?.id).toBe("ws_1");
    expect(findBrain(brains, "Sales-brein")?.id).toBe("ws_1");
    expect(findBrain(brains, "offertes")?.id).toBe("ws_2");
    expect(findBrain(brains, "ws_1")).toBeNull();
  });
});
