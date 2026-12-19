import { afterEach, describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { createWorld, type World } from "./world.ts";

/**
 * To-dos in the personal brain (docs/bonzaiwork/persoonlijke-agent-plan.md §2, §7): the notation with
 * `@name` and a date emoji goes through every check before a commit, and ticking boxes in the same
 * file on two laptops (two devices on the brain's own private repository, F3) is handled by the sync
 * as it is. A shared layer only receives (delen-op-verzoek fase 3): ticking a team to-do is fase 6.
 */
let world: World;
afterEach(async () => { await world?.dispose(); });

const onServer = async (w: World, path: string) => (await w.git.run(["show", `main:${path}`], { cwd: w.bare })).stdout;

const TODOS = "# Taken\n\n- [ ] Offerte sturen @anna 📅 2026-11-20\n- [ ] Reactie van de leverancier @bram ⏳ 2026-11-19\n- [ ] Demo voorbereiden\n";
const note = "---\ntype: Process\ntitle: Offerteproces\ndescription: Hoe een offerte de deur uit gaat.\n---\n# Offerteproces\n\n- [ ] Voorbeeld toevoegen @anna 📅 2026-12-01\n";

describe("taken in het persoonlijke brein", () => {
  test("de notatie komt door de geheimencontrole, ook in een notitie met een kop en met team.md", async () => {
    world = await createWorld();
    const a = await world.device("Anna");
    await a.write("taken.md", TODOS);
    await a.write("team.md", "# Team\n\n| Naam | Wie |\n|---|---|\n| @anna | Anna <anna@example.invalid> |\n| @bram | Bram <bram@example.invalid> |\n");
    await a.write("knowledge/offerteproces.md", note);
    const status = await a.sync.recordOwn();
    expect(status.state).toBe("synced");
    expect(status.error ?? null).toBeNull();
    expect(await onServer(world, "taken.md")).toBe(TODOS);
    expect(await onServer(world, "team.md")).toContain("@bram");
    expect(await onServer(world, "knowledge/offerteproces.md")).toContain("- [ ] Voorbeeld toevoegen @anna 📅 2026-12-01");
  }, 20_000);

  test("een taak afvinken buiten een chat wordt vastgelegd als eigen wijziging en gedeeld", async () => {
    world = await createWorld();
    await world.seed({ "taken.md": TODOS });
    const a = await world.device("Anna");
    await a.write("taken.md", TODOS.replace("- [ ] Offerte sturen", "- [x] Offerte sturen"));
    expect((await a.sync.recordOwn()).state).toBe("synced");
    expect(await onServer(world, "taken.md")).toContain("- [x] Offerte sturen @anna");
    expect((await world.git.ok(["log", "-1", "--format=%an|%s", "main"], { cwd: world.bare })).trim()).toBe("Anna|Eigen wijzigingen");
  }, 20_000);

  test("op twee laptops dezelfde regel afgevinkt: geen conflict, één vinkje", async () => {
    world = await createWorld();
    await world.seed({ "taken.md": TODOS });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    const ticked = TODOS.replace("- [ ] Demo voorbereiden", "- [x] Demo voorbereiden");
    await a.write("taken.md", ticked);
    await b.write("taken.md", ticked);
    expect((await a.sync.recordOwn()).state).toBe("synced");
    const second = await b.sync.recordOwn();
    expect(second.state).toBe("synced");
    expect(await onServer(world, "taken.md")).toBe(ticked);
    expect(await readFile(join(b.path, "taken.md"), "utf8")).toBe(ticked);
  }, 20_000);

  test("op twee laptops verschillende regels afgevinkt in hetzelfde bestand: beide blijven staan", async () => {
    world = await createWorld();
    // Enough lines between the two boxes that git sees two separate changes.
    const spaced = "# Taken\n\n- [ ] Offerte sturen @anna\n\n## Later\n\nNog te plannen.\n\nZie ook de planning.\n\n- [ ] Demo voorbereiden @bram\n";
    await world.seed({ "taken.md": spaced });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("taken.md", spaced.replace("- [ ] Offerte", "- [x] Offerte"));
    await b.write("taken.md", spaced.replace("- [ ] Demo", "- [x] Demo"));
    expect((await a.sync.recordOwn()).state).toBe("synced");
    expect((await b.sync.recordOwn()).state).toBe("synced");
    const merged = await onServer(world, "taken.md");
    expect(merged).toContain("- [x] Offerte sturen @anna");
    expect(merged).toContain("- [x] Demo voorbereiden @bram");
  }, 20_000);

  test("op de ene laptop afgevinkt, op de andere dezelfde regel herschreven: het bestaande conflict, niets gaat verloren", async () => {
    world = await createWorld();
    await world.seed({ "taken.md": TODOS });
    const a = await world.device("Anna");
    const b = await world.device("Bram");
    await a.write("taken.md", TODOS.replace("- [ ] Demo voorbereiden", "- [x] Demo voorbereiden"));
    await b.write("taken.md", TODOS.replace("- [ ] Demo voorbereiden", "- [ ] Demo voorbereiden voor de klantdag @bram 📅 2026-11-25"));
    expect((await a.sync.recordOwn()).state).toBe("synced");
    const second = await b.sync.recordOwn();
    expect(second.state).toBe("conflict");
    expect(second.conflictFiles).toEqual(["taken.md"]);
    expect(second.conflictBy).toBe("Anna");
    // Bram's line is still his own, locally; the server has Anna's.
    expect(await readFile(join(b.path, "taken.md"), "utf8")).toContain("klantdag @bram 📅 2026-11-25");
    expect(await onServer(world, "taken.md")).toContain("- [x] Demo voorbereiden");
  }, 20_000);
});
