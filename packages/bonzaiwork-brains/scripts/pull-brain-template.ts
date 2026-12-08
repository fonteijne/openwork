/**
 * Pulls a brain starter into templates/: the shared project brain starter
 * (fonteijne/project-brain-template → templates/project-brain/) or the personal brain of the main
 * agent (fonteijne/bonzaiwork-brain → templates/personal-brain/). New brains are set up from that
 * copy; a brain never fetches from or pushes to the template repository, and this script only
 * reads from it.
 *
 *   bun scripts/pull-brain-template.ts <project|personal> [--ref <branch|tag|commit>] [--repo <url>]
 *   bun scripts/pull-brain-template.ts <project|personal> --record     (no fetch: fingerprint the copy that is there)
 *
 * Takes the repository's tracked files exactly as they are (only Finder and Explorer litter such as
 * .DS_Store is left out), replaces the template folder, records the commit in
 * src/<kind>-brain-template.ts, adds the fingerprints of the template's governed files for that
 * commit to src/template-versions.json (the verouderd-kaart recognises an unchanged older copy by
 * them; brein-harnas-plan fase 4 PR B) and regenerates src/template-files.ts. The template repositories are
 * private: run this where your git can read them. Review the diff before committing: this
 * repository is public, and everything in a template ships in the app.
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, posix, relative, sep } from "node:path";

import { itemFingerprint } from "@bonzaiwork/harness";

import { PERSONAL_BRAIN_TEMPLATE } from "../src/personal-brain-template.ts";
import { PROJECT_BRAIN_TEMPLATE } from "../src/project-brain-template.ts";
import { isTemplateItem, type BrainTemplateTarget, type TemplateVersions } from "../src/template-items.ts";
import { riskKind, unsafePath } from "../src/trust.ts";
import { writeManifest } from "./template-manifest.ts";

const PACKAGE = join(import.meta.dir, "..");
/** Regular files only: a symlink or submodule cannot be bundled as text. */
const FILE_MODES = new Set(["100644", "100755"]);
/** What a file manager leaves behind: never part of a brain. */
const LITTER = new Set([".ds_store", "thumbs.db"]);

const VERSIONS_FILE = join(PACKAGE, "src/template-versions.json");

const STARTERS = {
  project: {
    folder: "project-brain",
    constant: "PROJECT_BRAIN_TEMPLATE",
    current: PROJECT_BRAIN_TEMPLATE,
    repository: PROJECT_BRAIN_TEMPLATE.repository,
    used: "New project brains start from that copy",
    warning: "elk nieuw projectbrein",
  },
  personal: {
    folder: "personal-brain",
    constant: "PERSONAL_BRAIN_TEMPLATE",
    current: PERSONAL_BRAIN_TEMPLATE,
    repository: PERSONAL_BRAIN_TEMPLATE.repository,
    used: "A new personal brain (the main agent's) starts from that copy",
    warning: "elk nieuw persoonlijk brein",
  },
} as const;

function option(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] ?? null : null;
}

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
}

const kind = process.argv[2];
if (kind !== "project" && kind !== "personal") {
  console.error("Gebruik: bun scripts/pull-brain-template.ts <project|personal> [--ref <branch|tag|commit>] [--repo <url>]");
  process.exit(2);
}
const starter = STARTERS[kind];
const target = join(PACKAGE, "templates", starter.folder);
const sourceFile = join(PACKAGE, `src/${starter.folder}-template.ts`);

async function listFiles(root: string, dir = root): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await listFiles(root, path));
    else found.push(relative(root, path).split(sep).join("/"));
  }
  return found.sort();
}

/** Adds (or replaces) the fingerprints of this commit's governed template files. */
async function recordVersion(folder: BrainTemplateTarget, commit: string, pulledOn: string, files: ReadonlyMap<string, string>): Promise<number> {
  const raw: unknown = JSON.parse(await readFile(VERSIONS_FILE, "utf8").catch(() => "{}"));
  const versions: TemplateVersions = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw)) : {};
  const fingerprints: Record<string, string> = {};
  for (const [path, content] of files) if (isTemplateItem(path)) fingerprints[path] = itemFingerprint(new Map([[path, content]]));
  const list = (Array.isArray(versions[folder]) ? versions[folder] : []).filter((entry) => entry.commit !== commit);
  versions[folder] = [...list, { commit, pulledOn, files: fingerprints }];
  await writeFile(VERSIONS_FILE, `${JSON.stringify(versions, null, 2)}\n`);
  return Object.keys(fingerprints).length;
}

if (process.argv.includes("--record")) {
  const files = new Map<string, string>();
  for (const path of await listFiles(target)) files.set(path, await readFile(join(target, path), "utf8"));
  const count = await recordVersion(starter.folder, starter.current.commit, starter.current.pulledOn, files);
  console.log(`src/template-versions.json: ${count} sjabloonbestanden van ${starter.folder} @ ${starter.current.commit.slice(0, 12)}`);
  process.exit(0);
}
const repository = option("--repo") ?? starter.repository;
const ref = option("--ref") ?? "main";
const scratch = await mkdtemp(join(tmpdir(), `${starter.folder}-template-`));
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
    if (LITTER.has(posix.basename(path).toLowerCase())) {
      console.warn(`Overgeslagen: ${path} (rommel van een bestandsbeheerder, hoort niet in een brein)`);
      continue;
    }
    if (!FILE_MODES.has(mode)) throw new Error(`${path}: geen gewoon bestand (mode ${mode})`);
    if (unsafePath(path)) throw new Error(`${path}: deze naam kan BonzaiWork niet veilig uitchecken`);
    const bytes = await readFile(join(scratch, path));
    if (bytes.includes(0)) throw new Error(`${path}: binair bestand; het sjabloon wordt als tekst meegeleverd`);
    files.set(path, decoder.decode(bytes));
    const risk = riskKind(path);
    if (risk) console.warn(`Let op: ${path} kan code laten draaien (${risk}) en komt in ${starter.warning}`);
  }

  await rm(target, { recursive: true, force: true });
  for (const [path, content] of files) {
    await mkdir(dirname(join(target, path)), { recursive: true });
    await writeFile(join(target, path), content);
  }
  const pulledOn = new Date().toISOString().slice(0, 10);
  await writeFile(sourceFile, [
    `// Written by scripts/pull-brain-template.ts: where templates/${starter.folder}/ was pulled from.`,
    `// ${starter.used}; it never fetches from or pushes to this repository.`,
    `export const ${starter.constant}: { repository: string; commit: string; pulledOn: string } = {`,
    `  repository: ${JSON.stringify(repository)},`,
    `  commit: ${JSON.stringify(commit)},`,
    `  pulledOn: ${JSON.stringify(pulledOn)},`,
    "};",
    "",
  ].join("\n"));
  const total = await writeManifest();
  const recorded = await recordVersion(starter.folder, commit, pulledOn, files);
  console.log(`templates/${starter.folder}/: ${files.size} bestanden van ${repository} @ ${commit} (${recorded} sjabloonbestanden met vingerafdruk)`);
  console.log(`src/template-files.ts: ${total} bestanden`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
