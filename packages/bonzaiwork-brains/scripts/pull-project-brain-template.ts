/**
 * Pulls the shared project brain starter (fonteijne/project-brain-template) into
 * templates/project-brain/. New project brains are set up from that copy; the brains never fetch
 * from or push to the template repository, and this script only reads from it.
 *
 *   bun scripts/pull-project-brain-template.ts [--ref <branch|tag|commit>] [--repo <url>]
 *
 * Takes the repository's tracked files exactly as they are, replaces templates/project-brain/,
 * records the commit in src/project-brain-template.ts and regenerates src/template-files.ts.
 * The template repository is private: run this where your git can read it. Review the diff
 * before committing: this repository is public, and everything in the template ships in the app.
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { PROJECT_BRAIN_TEMPLATE } from "../src/project-brain-template.ts";
import { riskKind, unsafePath } from "../src/trust.ts";
import { writeManifest } from "./template-manifest.ts";

const PACKAGE = join(import.meta.dir, "..");
const TARGET = join(PACKAGE, "templates/project-brain");
const SOURCE_FILE = join(PACKAGE, "src/project-brain-template.ts");
/** Regular files only: a symlink or submodule cannot be bundled as text. */
const FILE_MODES = new Set(["100644", "100755"]);

function option(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] ?? null : null;
}

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
}

const repository = option("--repo") ?? PROJECT_BRAIN_TEMPLATE.repository;
const ref = option("--ref") ?? "main";
const scratch = await mkdtemp(join(tmpdir(), "project-brain-template-"));
try {
  git(scratch, ["init", "-q"]);
  git(scratch, ["fetch", "-q", "--depth", "1", "--no-tags", repository, ref]);
  git(scratch, ["checkout", "-q", "--detach", "FETCH_HEAD"]);
  const commit = git(scratch, ["rev-parse", "HEAD"]).trim();

  const entries = git(scratch, ["ls-files", "-s", "-z"]).split("\0").filter(Boolean).map((line) => {
    const [meta, path] = line.split("\t");
    return { mode: meta.split(" ")[0], path };
  });
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const files = new Map<string, string>();
  for (const { mode, path } of entries) {
    if (!FILE_MODES.has(mode)) throw new Error(`${path}: geen gewoon bestand (mode ${mode})`);
    if (unsafePath(path)) throw new Error(`${path}: deze naam kan BonzaiWork niet veilig uitchecken`);
    const bytes = await readFile(join(scratch, path));
    if (bytes.includes(0)) throw new Error(`${path}: binair bestand; het sjabloon wordt als tekst meegeleverd`);
    files.set(path, decoder.decode(bytes));
    const risk = riskKind(path);
    if (risk) console.warn(`Let op: ${path} kan code laten draaien (${risk}) en komt in elk nieuw projectbrein`);
  }

  await rm(TARGET, { recursive: true, force: true });
  for (const [path, content] of files) {
    await mkdir(dirname(join(TARGET, path)), { recursive: true });
    await writeFile(join(TARGET, path), content);
  }
  await writeFile(SOURCE_FILE, [
    "// Written by scripts/pull-project-brain-template.ts: where templates/project-brain/ was pulled from.",
    "// New project brains start from that copy; they never fetch from or push to this repository.",
    "export const PROJECT_BRAIN_TEMPLATE: { repository: string; commit: string; pulledOn: string } = {",
    `  repository: ${JSON.stringify(repository)},`,
    `  commit: ${JSON.stringify(commit)},`,
    `  pulledOn: ${JSON.stringify(new Date().toISOString().slice(0, 10))},`,
    "};",
    "",
  ].join("\n"));
  const total = await writeManifest();
  console.log(`templates/project-brain/: ${files.size} bestanden van ${repository} @ ${commit}`);
  console.log(`src/template-files.ts: ${total} bestanden`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
