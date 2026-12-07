/**
 * Pulls a PARACODE starter into templates/: the shared project brain (fonteijne/project-brain-template →
 * templates/project-brain/) or the agent brain (fonteijne/bonzaiwork-brain → templates/agent-brain/). New
 * brains are set up from those copies; the brains never fetch from or push to the template repositories, and
 * this script only reads from them.
 *
 *   bun scripts/pull-brain-template.ts --target project-brain|agent-brain [--ref <branch|tag|commit>] [--repo <url or path>]
 *   bun scripts/pull-brain-template.ts --target project-brain --record     (no fetch: fingerprint the copy that is there)
 *
 * Takes the repository's tracked files exactly as they are, replaces the target folder, records the commit in
 * src/<target>-template.ts, adds the fingerprints of the template's files for that commit to
 * src/template-versions.json (the verouderd-kaart recognises an unchanged older copy by them; brein-harnas-plan
 * fase 3) and regenerates src/template-files.ts. The template repositories are private: run this where your git
 * can read them. Review the diff before committing: this repository is public, and everything in a template
 * ships in the app.
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";

import { itemFingerprint } from "@bonzaiwork/harness";

import { AGENT_BRAIN_TEMPLATE } from "../src/agent-brain-template.ts";
import { PROJECT_BRAIN_TEMPLATE } from "../src/project-brain-template.ts";
import { isTemplateItem, type BrainTemplateTarget, type TemplateVersions } from "../src/template-items.ts";
import { riskKind, unsafePath } from "../src/trust.ts";
import { writeManifest } from "./template-manifest.ts";

const PACKAGE = join(import.meta.dir, "..");
const VERSIONS_FILE = join(PACKAGE, "src/template-versions.json");
/** Regular files only: a symlink or submodule cannot be bundled as text. */
const FILE_MODES = new Set(["100644", "100755"]);

const TARGETS: Record<BrainTemplateTarget, { constant: string; source: string; current: { repository: string; commit: string; pulledOn: string }; purpose: string }> = {
  "project-brain": { constant: "PROJECT_BRAIN_TEMPLATE", source: "src/project-brain-template.ts", current: PROJECT_BRAIN_TEMPLATE, purpose: "New project brains start from that copy" },
  "agent-brain": { constant: "AGENT_BRAIN_TEMPLATE", source: "src/agent-brain-template.ts", current: AGENT_BRAIN_TEMPLATE, purpose: "A new agent brain (Mijn agent) starts from that copy" },
};

function option(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] ?? null : null;
}

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
}

async function listFiles(root: string, dir = root): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await listFiles(root, path));
    else found.push(relative(root, path).split(sep).join("/"));
  }
  return found.sort();
}

/** Adds (or replaces) the fingerprints of this commit's template files. */
async function recordVersion(target: BrainTemplateTarget, commit: string, pulledOn: string, files: ReadonlyMap<string, string>): Promise<number> {
  const raw: unknown = JSON.parse(await readFile(VERSIONS_FILE, "utf8").catch(() => "{}"));
  const versions: TemplateVersions = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw)) : {};
  const fingerprints: Record<string, string> = {};
  for (const [path, content] of files) if (isTemplateItem(path)) fingerprints[path] = itemFingerprint(new Map([[path, content]]));
  const list = (Array.isArray(versions[target]) ? versions[target] : []).filter((entry) => entry.commit !== commit);
  versions[target] = [...list, { commit, pulledOn, files: fingerprints }];
  await writeFile(VERSIONS_FILE, `${JSON.stringify(versions, null, 2)}\n`);
  return Object.keys(fingerprints).length;
}

const targetName = option("--target");
const target = (Object.keys(TARGETS) as BrainTemplateTarget[]).find((name) => name === targetName);
if (!target) throw new Error("Geef --target project-brain of --target agent-brain.");
const spec = TARGETS[target];
const folder = join(PACKAGE, "templates", target);

if (process.argv.includes("--record")) {
  const files = new Map<string, string>();
  for (const path of await listFiles(folder)) files.set(path, await readFile(join(folder, path), "utf8"));
  const count = await recordVersion(target, spec.current.commit, spec.current.pulledOn, files);
  console.log(`src/template-versions.json: ${count} sjabloonbestanden van ${target} @ ${spec.current.commit.slice(0, 12)}`);
  process.exit(0);
}

const repository = option("--repo") ?? spec.current.repository;
const ref = option("--ref") ?? "main";
const scratch = await mkdtemp(join(tmpdir(), `${target}-template-`));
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
    if (risk) console.warn(`Let op: ${path} kan code laten draaien (${risk}) en komt in elk nieuw brein`);
  }

  await rm(folder, { recursive: true, force: true });
  for (const [path, content] of files) {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), content);
  }
  // The template's own remote, never a local path someone pulled from.
  const recordedRepository = /^(https?:|git@|ssh:)/.test(repository) ? repository : spec.current.repository;
  const pulledOn = new Date().toISOString().slice(0, 10);
  await writeFile(join(PACKAGE, spec.source), [
    `// Written by scripts/pull-brain-template.ts: where templates/${target}/ was pulled from.`,
    `// ${spec.purpose}; brains never fetch from or push to this repository.`,
    `export const ${spec.constant}: { repository: string; commit: string; pulledOn: string } = {`,
    `  repository: ${JSON.stringify(recordedRepository)},`,
    `  commit: ${JSON.stringify(commit)},`,
    `  pulledOn: ${JSON.stringify(pulledOn)},`,
    "};",
    "",
  ].join("\n"));
  const recorded = await recordVersion(target, commit, pulledOn, files);
  const total = await writeManifest();
  console.log(`templates/${target}/: ${files.size} bestanden van ${repository} @ ${commit} (${recorded} sjabloonbestanden met vingerafdruk)`);
  console.log(`src/template-files.ts: ${total} bestanden`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
