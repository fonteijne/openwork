import { afterEach, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readKeptJson } from "../src/plain-fs.ts";

/** Reading the JSON files the server keeps for itself (`readKeptJson`). */
let root = "";
afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); });

const isList = (value: unknown): value is unknown[] => Array.isArray(value);

test("een bestand met kapotte inhoud gaat opzij; een bestand dat er niet is, is een lege start", async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-kept-"));
  const file = join(root, "shares.json");
  expect(await readKeptJson(file, "20261215-090000", isList)).toEqual({ kind: "none" });
  await writeFile(file, "[{\"id\":");
  expect(await readKeptJson(file, "20261215-090000", isList)).toEqual({ kind: "aside", aside: `${file}.onleesbaar-20261215-090000` });
  await writeFile(file, "{}");
  expect(await readKeptJson(file, "20261215-090001", isList)).toMatchObject({ kind: "aside" });
});

test("een leesfout die niets over de inhoud zegt, zet het bestand niet opzij maar laat het staan: niet schrijven in deze looptijd (ronde 8, V9)", async () => {
  root = await mkdtemp(join(tmpdir(), "bonzaiwork-kept-"));
  const file = join(root, "shares.json");
  // Not a file that can be read now (here a folder in its place): nothing is known about what it holds.
  await mkdir(file);
  expect(await readKeptJson(file, "20261215-090000", isList)).toMatchObject({ kind: "stuck" });
  expect(await readdir(root)).toEqual(["shares.json"]);
});
