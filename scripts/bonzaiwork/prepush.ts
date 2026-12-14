#!/usr/bin/env bun
/**
 * Runs the BonzaiWork pipeline on this machine before a push (docs/bonzaiwork/README.md, "CI").
 * The steps are not copied here: they are read from .github/workflows/bonzaiwork.yml, so this
 * script runs what the pipeline runs.
 *
 *   bun scripts/bonzaiwork/prepush.ts          run the pipeline for the checked-out commit
 *   bun scripts/bonzaiwork/prepush.ts --gate   Claude Code hook (.claude/settings.json): refuse
 *                                              `git push` until that commit has passed
 *
 * A pass is recorded per tree in the git dir (`git rev-parse --git-path bonzaiwork-prepush`),
 * never in the repo. A change that only touches documentation passes without running anything,
 * by the same rule as the pipeline (ci-scope.mjs).
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Step = { name?: string; run?: string; uses?: string; with?: Record<string, unknown>; env?: Record<string, string> };
type Job = { needs?: string | string[]; steps: Step[] };

const git = (...args: string[]) => spawnSync("git", args, { encoding: "utf8" }).stdout.trim();
const root = git("rev-parse", "--show-toplevel");
process.chdir(root);
const marker = join(root, git("rev-parse", "--git-path", "bonzaiwork-prepush"));
const tree = git("rev-parse", "HEAD^{tree}");

// The hook only calls this for a push: its `if` in .claude/settings.json decides that.
if (process.argv.includes("--gate")) {
  let passed = "";
  try { passed = readFileSync(marker, "utf8").trim(); } catch { /* never ran */ }
  if (passed === tree) process.exit(0);
  console.error("Deze commit is nog niet door de pipeline-checks. Draai eerst `bun scripts/bonzaiwork/prepush.ts` (bij code ook de subagent principes-review) en push daarna.");
  process.exit(2);
}

if (git("status", "--porcelain", "--untracked-files=no")) {
  console.error("Er staan wijzigingen die niet zijn vastgelegd: de checks zouden iets anders testen dan wat je pusht. Commit eerst.");
  process.exit(1);
}

const workflow = Bun.YAML.parse(readFileSync(".github/workflows/bonzaiwork.yml", "utf8")) as { on: { push: { branches: string[] } }; jobs: Record<string, Job> };
const base = `origin/${workflow.on.push.branches[0]}`;
const scope = spawnSync("node", ["scripts/bonzaiwork/ci-scope.mjs", base, "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
if (scope.stdout.includes("code=false")) {
  writeFileSync(marker, tree);
  process.exit(0);
}

// The pipeline pins its tools; say so when this machine runs others.
const pins = Object.values(workflow.jobs).flatMap((job) => job.steps).map((step) => step.with ?? {});
const pinned = (key: string) => String(pins.find((entry) => key in entry)?.[key] ?? "");
const node = spawnSync("node", ["--version"], { encoding: "utf8" }).stdout.trim().replace(/^v/, "");
for (const [tool, have, want] of [["node", node, pinned("node-version")], ["bun", Bun.version, pinned("bun-version")]]) {
  if (want && have !== want) console.warn(`Let op: de pipeline draait ${tool} ${want}, deze machine ${have}.`);
}

const gated = Object.entries(workflow.jobs).filter(([, job]) => [job.needs ?? []].flat().includes("scope"));
for (const [name, job] of gated) {
  if (name === "package-linux" && process.platform !== "linux") {
    console.warn(`Overgeslagen: ${name} kan alleen op Linux.`);
    continue;
  }
  for (const step of job.steps) {
    if (!step.run) continue;
    const label = step.name ?? step.run.split("\n")[0];
    if (step.run.includes("${{")) throw new Error(`${name}: "${label}" gebruikt een GitHub-expressie en kan hier niet draaien.`);
    console.log(`\n=== ${name}: ${label}`);
    const result = spawnSync("bash", ["-e", "-c", step.run], { stdio: "inherit", env: { ...process.env, CI: "true", GITHUB_WORKSPACE: root, ...step.env } });
    if (result.status !== 0) {
      console.error(`\nGefaald: ${name}: ${label}`);
      process.exit(1);
    }
  }
}
writeFileSync(marker, tree);
console.log("\nAlle checks van de pipeline zijn geslaagd voor deze commit.");
