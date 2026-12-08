import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { checkNote, checkParacode, isParacodeBrain, parseSchema, parseSubsetYaml, readFrontmatter } from "../src/paracode.ts";
import { TEMPLATE_FILES } from "../src/template-files.ts";
import { templateTargets } from "../src/template.ts";
import { createWorld, type World } from "./world.ts";

/**
 * Brein-harnas-plan fase 3 (3.2.5): the core of the starter's validate.py in
 * TypeScript, on the notes a turn changed; a finding warns and never blocks.
 */
let world: World | undefined;
const cleanup: string[] = [];
afterEach(async () => {
  await world?.dispose();
  world = undefined;
  for (const dir of cleanup.splice(0)) await rm(dir, { recursive: true, force: true });
});

const registry = TEMPLATE_FILES.get("project-brain/_system/Registry.md") ?? "";
const schema = () => {
  const parsed = parseSchema(registry);
  if (!parsed) throw new Error("de Registry van het sjabloon leest niet");
  return parsed;
};

const person = (extra = "") => `---
type: person
status: active
code_stage: organize
created: 2026-12-01
updated: 2026-12-07
summary: Inkoper bij Van Dijk
lang: nl
tags: [domain/leadership]
${extra}---
# Jan de Vries
`;

describe("PARACODE-controle", () => {
  test("de Registry van beide sjablonen leest: velden, enums, mappen, tags", () => {
    const parsed = schema();
    expect(parsed.required).toEqual(["type", "status", "code_stage", "created", "updated", "summary", "lang", "tags"]);
    expect(parsed.enums.type).toContain("person");
    expect(parsed.typeRoots.person).toBe("31 People");
    expect(parsed.contentRoots).toContain("00 Inbox");
    expect(parsed.typeRequired.decision).toEqual(["decision_status", "deciders", "derived_from"]);
    expect(parsed.tags).toContain("domain/leadership");
    expect(parseSchema(TEMPLATE_FILES.get("personal-brain/_system/Registry.md") ?? "")?.typeRoots.person).toBe("31 People");
    expect(parseSchema("# Geen schema\n")).toBeNull();
    // The subset parser: scalars, flow lists, block lists, one level of mappings, quotes and comments.
    expect(parseSubsetYaml(["a: 1", "b: [x, 'y']", "# commentaar", "c:", "  - een", "  - twee", "d:", "  k: v", "e: \"q\""])).toEqual({ a: "1", b: ["x", "y"], c: ["een", "twee"], d: { k: "v" }, e: "q" });
    expect(() => parseSubsetYaml(["geen veld"])).toThrow();
    expect(readFrontmatter("# Geen frontmatter\n")).toBeNull();
    expect(() => readFrontmatter("---\ntype: x\n")).toThrow();
  });

  test("een notitie: ontbrekende velden, enums, datums, tags, typevelden, bestandsnaam, map en besluitstatus", () => {
    const rules = schema();
    expect(checkNote("31 People/Jan de Vries.md", person(), rules)).toEqual([]);
    expect(checkNote("31 People/Jan de Vries.md", "# Zonder\n", rules)).toEqual(["geen frontmatter; elke notitie begint met de velden uit _system/Registry.md"]);
    expect(checkNote("31 People/Jan de Vries.md", "---\ntype: person\nstatus: [a\n", rules)[0]).toContain("frontmatter leest niet");
    const findings = checkNote("00 Inbox/Jan de Vries.md", person().replace("status: active", "status: klaar").replace("created: 2026-12-01", "created: 1 dec").replace("tags: [domain/leadership]", "tags: [privé]").replace("summary: Inkoper bij Van Dijk\n", ""), rules);
    expect(findings).toContain("verplicht veld 'summary' ontbreekt");
    expect(findings).toContain("'status: klaar' staat niet in de Registry (inbox, draft, active, archived, superseded)");
    expect(findings).toContain("'created' moet JJJJ-MM-DD zijn");
    expect(findings).toContain("tag 'privé' staat niet in de Registry");
    expect(findings).toContain("type 'person' hoort in '31 People/'");
    expect(checkNote("31 People/Team/Jan de Vries.md", person(), rules)).toEqual(["een persoon staat direct in '31 People/'"]);
    const decision = person("decision_status: accepted\ndeciders: [\"[[Jan de Vries]]\"]\n").replace("type: person", "type: decision").replace("status: active", "status: draft");
    const adr = checkNote("30 Resources/ADRs/ADR-0001 Keuze.md", decision, rules);
    expect(adr).toContain("type 'decision' vraagt het veld 'derived_from'");
    expect(adr).toContain("decision_status 'accepted' hoort bij status 'active'");
    expect(adr).toContain("een aangenomen besluit vraagt 'decided_on'");
    expect(checkNote("30 Resources/ADRs/Keuze.md", decision, rules)).toContain("bestandsnaam moet 'ADR-NNNN Titel.md' volgen");
    expect(checkNote("10 Projects/Offertes/Offertes.md", person().replace("type: person", "type: project"), rules)).toEqual([]);
    expect(checkNote("10 Projects/Offertes/Plan.md", person().replace("type: person", "type: project"), rules)).toEqual(["een project-hub heet '10 Projects/<Naam>/<Naam>.md'"]);
    expect(checkNote("01 Journal/2026-12-07.md", person().replace("type: person", "type: journal").replace("status: active", "status: superseded"), rules)).toEqual(["status 'superseded' vraagt 'superseded_by'"]);
    expect(checkNote("30 Resources/Idee.md", person().replace("type: person", "type: resource"), rules)).toEqual(["een gedeelde 'resource' vraagt een 'resource_kind'"]);
  });

  test("alleen notities onder een inhoudsmap tellen; de Registry, HARNESS en de rootbestanden niet", async () => {
    const root = await mkdtemp(join(tmpdir(), "paracode-"));
    cleanup.push(root);
    expect(await isParacodeBrain(root)).toBe(false);
    for (const [target, source] of templateTargets("project")) {
      await mkdir(join(root, dirname(target)), { recursive: true });
      await writeFile(join(root, target), TEMPLATE_FILES.get(source) ?? "");
    }
    expect(await isParacodeBrain(root)).toBe(true);
    const warnings = await checkParacode(root, [
      { path: "31 People/Jan de Vries.md", content: person() },
      { path: "00 Inbox/Idee.md", content: "# Los idee\n" },
      { path: "_system/Registry.md", content: "# Geen frontmatter\n" },
      { path: "HARNESS/vault/capture.md", content: "# Werkwijze\n" },
      { path: "AGENTS.md", content: "# Router\n" },
      { path: "00 Inbox/.obsidian/plugin.md", content: "x" },
      { path: "31 People/foto.png", content: "x" },
    ]);
    expect(warnings).toEqual([{ path: "00 Inbox/Idee.md", warning: "geen frontmatter; elke notitie begint met de velden uit _system/Registry.md" }]);
  });

  test("in de sync: een beurt met een notitie zonder velden wordt gedeeld, met een waarschuwing", async () => {
    world = await createWorld({ empty: true });
    const anna = await world.user("Anna");
    await anna.sync.setUp({ name: "Sales", description: "" });
    await anna.sync.prepareTurn();
    await mkdir(join(anna.path, "31 People"), { recursive: true });
    await writeFile(join(anna.path, "31 People/Jan de Vries.md"), person());
    await writeFile(join(anna.path, "00 Inbox/Idee.md"), "# Los idee\n");
    const turn = await anna.sync.finishTurn({ title: "Mensen vastleggen", chatId: "ses_1" });
    expect(turn.status.state).toBe("synced");
    expect(turn.status.warnings).toEqual(["00 Inbox/Idee.md: geen frontmatter; elke notitie begint met de velden uit _system/Registry.md"]);
    expect(await world.git.ok(["show", "main:00 Inbox/Idee.md"], { cwd: world.bare })).toBe("# Los idee\n");
    expect(await readFile(join(anna.path, "31 People/Jan de Vries.md"), "utf8")).toBe(person());
  });
});
