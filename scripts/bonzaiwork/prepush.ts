#!/usr/bin/env bun
/**
 * Runs the BonzaiWork pipeline on this machine before a push (docs/bonzaiwork/README.md, "CI").
 * The steps are not copied here: they are read from .github/workflows/bonzaiwork.yml, so this
 * script runs what the pipeline runs.
 *
 *   bun scripts/bonzaiwork/prepush.ts          run the pipeline for the checked-out commit
 *   bun scripts/bonzaiwork/prepush.ts --vrij   the confidentiality reviewer found nothing in this
 *                                              commit (.claude/agents/vertrouwelijkheid-review.md)
 *   bun scripts/bonzaiwork/prepush.ts --gate   Claude Code hook (.claude/settings.json): refuse
 *                                              `git push` until both hold for that commit
 *
 * Both are recorded in the git dir (`git rev-parse --git-path bonzaiwork-…`), never in the repo:
 * the pipeline per tree, the release per commit, because commit messages are published too. A
 * change that only touches documentation passes the pipeline without running anything, by the
 * same rule as the pipeline (ci-scope.mjs); it still needs the release.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Step = { name?: string; run?: string; env?: Record<string, string> };
type Job = { needs?: string | string[]; steps: Step[] };

const gate = process.argv.includes("--gate");
// The hook's `if` in .claude/settings.json filters on a push, but a command it cannot parse comes
// through too: look for a push in command position here as well.
const PUSH = /(?:^|[;&|(])\s*git(?:\s+-[cC]\s+\S+)*\s+push\b/m;
if (gate && !PUSH.test(String(JSON.parse(await Bun.stdin.text() || "{}").tool_input?.command ?? ""))) process.exit(0);

const git = (...args: string[]) => spawnSync("git", args, { encoding: "utf8" }).stdout.trim();
const root = git("rev-parse", "--show-toplevel");
process.chdir(root);
const record = (name: string) => join(root, git("rev-parse", "--git-path", `bonzaiwork-${name}`));
const holds = (name: string, value: string) => { try { return readFileSync(record(name), "utf8").trim() === value; } catch { return false; } };
const tree = git("rev-parse", "HEAD^{tree}");
const commit = git("rev-parse", "HEAD");

if (process.argv.includes("--vrij")) {
  writeFileSync(record("vertrouwelijk"), commit);
  process.exit(0);
}

if (gate) {
  const open = [
    ...(holds("prepush", tree) ? [] : ["Deze commit is nog niet door de pipeline-checks: draai `bun scripts/bonzaiwork/prepush.ts`."]),
    ...(holds("vertrouwelijk", commit) ? [] : ["Deze commit is nog niet vrijgegeven op vertrouwelijkheid: start de subagent vertrouwelijkheid-review."]),
  ];
  if (!open.length) process.exit(0);
  console.error(open.join("\n"));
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
  writeFileSync(record("prepush"), tree);
  process.exit(0);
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
writeFileSync(record("prepush"), tree);
console.log("\nAlle checks van de pipeline zijn geslaagd voor deze commit.");
