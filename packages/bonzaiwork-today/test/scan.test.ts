import { afterEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { markdownFiles, removeTodo, scanBrain, todosInText } from "../src/scan.ts";

/**
 * Delen-op-verzoek fase 4 (D8): a werkmap in the personal brain has `_gedeeld`, a link to the
 * project's shared layer (a junction on Windows). Vandaag reads that layer as its own brain; walking
 * the personal brain never follows the link, so no team to-do counts twice or as the user's own.
 */
let root = "";
afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
  root = "";
});

async function put(base: string, files: Record<string, string>): Promise<void> {
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(base, path)), { recursive: true });
    await writeFile(join(base, path), content);
  }
}

test("Vandaag volgt de koppeling _gedeeld in een werkmap niet", async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-today-"));
  const personal = join(root, "Mijn agent");
  const clone = join(root, "state", "shared", "ws_alfa");
  await put(clone, { "AGENTS.md": "# Team\n", "taken.md": "- [ ] offerte versturen\n", "kennis/notitie.md": "- [ ] lijst bijwerken @bram\n" });
  await put(personal, { "taken.md": "- [ ] boodschappen\n", "10 Projects/Alfa/Alfa.md": "- [ ] kick-off plannen\n" });
  await symlink(clone, join(personal, "10 Projects", "Alfa", "_gedeeld"), process.platform === "win32" ? "junction" : "dir");

  const files = await markdownFiles(personal, [], []);
  expect(files).toEqual(["10 Projects/Alfa/Alfa.md", "taken.md"]);

  const own = await scanBrain({ id: "ws_mijn", name: "Mijn agent", kind: "personal", root: personal, excluded: [], kept: [], readOnly: false }, ["anna"]);
  expect(own.todos.map((todo) => todo.path).sort()).toEqual(["10 Projects/Alfa/Alfa.md", "taken.md"]);
  // The layer itself, read as its own brain, has its to-dos once.
  const team = await scanBrain({ id: "ws_alfa", name: "Alfa", kind: "project", root: clone, excluded: [], kept: [], readOnly: true }, ["anna"]);
  expect(team.todos.map((todo) => todo.path).sort()).toEqual(["kennis/notitie.md", "taken.md"]);
});

test("kopieën die BonzaiWork bewaarde (een niet gedeeld voorstel, een kopie voor het bijwerken) tellen niet als taken, op elke diepte (delen-op-verzoek fase 5, D1)", async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-today-"));
  const personal = join(root, "Mijn agent");
  await put(personal, {
    "taken.md": "- [ ] boodschappen\n",
    "10 Projects/Alfa/taken.md": "- [ ] offerte versturen\n",
    "10 Projects/Alfa/Niet gedeeld/20261215-090000/taken.md": "- [ ] offerte versturen\n",
    "10 Projects/Alfa/_bewaard/20261215-0900/taken.md": "- [ ] offerte versturen\n",
    "_bewaard/20261215-0900/taken.md": "- [ ] boodschappen\n",
  });
  const own = await scanBrain({ id: "ws_mijn", name: "Mijn agent", kind: "personal", root: personal, excluded: [], kept: ["_bewaard", "Niet gedeeld"], readOnly: false }, ["anna"]);
  expect(own.todos.map((todo) => todo.path).sort()).toEqual(["10 Projects/Alfa/taken.md", "taken.md"]);
});

test("de bewaarde mappen worden ook overgeslagen in een andere schrijfwijze, zoals een schijf die hoofdletters niet onderscheidt ze leest (X8)", async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-today-"));
  const personal = join(root, "Mijn agent");
  await put(personal, {
    "taken.md": "- [ ] boodschappen\n",
    "10 Projects/Alfa/niet gedeeld/20261215-090000/taken.md": "- [ ] offerte versturen\n",
    "10 Projects/Alfa/_Bewaard/20261215-0900/taken.md": "- [ ] offerte versturen\n",
    "NIET GEDEELD/taken.md": "- [ ] boodschappen\n",
  });
  const own = await scanBrain({ id: "ws_mijn", name: "Mijn agent", kind: "personal", root: personal, excluded: [], kept: ["_bewaard", "Niet gedeeld"], readOnly: false }, ["anna"]);
  expect(own.todos.map((todo) => todo.path).sort()).toEqual(["taken.md"]);
});

test("een gedeelde eigen taak gaat uit de eigen lijst: alleen die regel, met de regeleinden zoals ze waren (fase 6, T5)", async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-today-"));
  const brain = { id: "ws_mijn", name: "Mijn agent", kind: "personal" as const, root, excluded: [], kept: [], readOnly: false };
  const cases: Array<[string, string, string]> = [
    ["# Taken\r\n\r\n- [ ] eerste\r\n- [ ] tweede\r\n", "eerste", "# Taken\r\n\r\n- [ ] tweede\r\n"],
    ["- [ ] eerste\n- [ ] tweede", "tweede", "- [ ] eerste"],
    ["- [ ] enige", "enige", ""],
  ];
  for (const [text, gone, left] of cases) {
    await writeFile(join(root, "taken.md"), text);
    const id = todosInText(brain.id, "taken.md", text).find((todo) => todo.text === gone)?.id ?? "";
    expect(await removeTodo(brain, id, "taken.md")).toBe(true);
    expect(await readFile(join(root, "taken.md"), "utf8")).toBe(left);
    expect(await removeTodo(brain, id, "taken.md")).toBe(false);
  }
});
