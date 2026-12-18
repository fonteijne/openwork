import { afterEach, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import settings from "../../.claude/settings.json" with { type: "json" };

const hookPath = "scripts/bonzaiwork/kennisbank-hook.ts";
const product = "apps/bonzaiwork/src/project flow.ts";
const specFolder = "docs/bonzaiwork/specs/sample";
const specReview = "BonzaiWork product specs";
const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "bonzaiwork-stop-"));
  roots.push(root);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: join(root, "no-global-config"), GIT_CONFIG_NOSYSTEM: "1" };
  const repo = (cwd: string) => {
    const git = (...args: string[]) => execFileSync("git", ["-c", "core.hooksPath=disabled-hooks", "-c", "commit.gpgsign=false",
      "-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", ...args], { cwd, env, encoding: "utf8" }).trim();
    const write = (path: string, contents: string) => {
      const dest = join(cwd, path);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, contents);
    };
    const hook = (event: "SessionStart" | "Stop", stopHookActive = false) => {
      const command = settings.hooks[event].flatMap(({ hooks }) => hooks).find((entry) => entry.command.includes(hookPath))?.command;
      if (!command) throw new Error(`No ${event} command for ${hookPath}`);
      return execFileSync("sh", ["-c", command], {
        cwd, env: { ...env, CLAUDE_PROJECT_DIR: cwd }, encoding: "utf8",
        input: JSON.stringify({ cwd, session_id: "fixture-session", hook_event_name: event, stop_hook_active: stopHookActive }),
      });
    };
    return { cwd, git, write, hook };
  };
  const initial = repo(join(root, "checkout"));
  mkdirSync(initial.cwd);
  initial.git("init", "-q");
  initial.write(product, "export const revision = 0;\n");
  initial.write(`${specFolder}/spec.md`, "# Example behavior\n");
  initial.write(`${specFolder}/plan.md`, "# Example plan\n");
  // The hook's knowledge maintenance is a separate check; no YAML package or real knowledge needed.
  initial.write("docs/bonzaiwork/kennisbank/knowledge/.keep", "");
  initial.write("packages/bonzaiwork-brains/src/okf.ts", "export {};\n");
  initial.write("scripts/bonzaiwork/kennisbank.ts", "export const checkKnowledgeBase = () => ({ problems: [], written: [] });\n");
  copyFileSync(new URL("./kennisbank-hook.ts", import.meta.url), join(initial.cwd, hookPath));
  initial.git("add", ".");
  initial.git("commit", "-qm", "Synthetic baseline");
  return { ...initial, repo, root };
}

for (const form of ["unstaged", "staged only", "untracked", "committed"]) {
  test(`reviews a ${form} product change once and leaves Git unchanged`, () => {
    const f = fixture();
    f.hook("SessionStart");
    const path = form === "untracked" ? "packages/bonzaiwork-sample/src/new.ts" : product;
    f.write(path, "export const revision = 1;\n");
    if (form === "staged only" || form === "committed") f.git("add", "--", path);
    if (form === "staged only") f.write(path, "export const revision = 0;\n");
    if (form === "committed") f.git("commit", "-qm", "Synthetic product change");
    const status = f.git("status", "--porcelain=v1");
    const first = f.hook("Stop");
    expect(first).toContain('"decision":"block"');
    expect(first).toContain(specReview);
    expect(first).toContain(path);
    // The existing knowledge review reads the working tree; only the spec
    // check additionally catches content that differs solely in the index.
    if (form !== "staged only") expect(first).toContain("Kennisbank BonzaiWork");
    expect(f.hook("Stop")).not.toContain(specReview);
    expect(f.git("status", "--porcelain=v1")).toBe(status);
    if (form === "unstaged") {
      expect(first).toContain("relevant spec.md and plan.md");
      expect(first).toContain("say which ones and why");
      expect(first).toContain("runnable acceptance or regression evidence");
      expect(first).toContain("failed, skipped or blocked criteria");
      expect(first).toContain("raise it for a decision");
      f.write(path, "export const revision = 2;\n");
      expect(f.hook("Stop", true)).not.toContain(specReview);
      expect(f.hook("Stop")).toContain(specReview);
    }
  });
}

test("does not ask about unchanged work from before the session or a test-only edit", () => {
  const f = fixture();
  f.write(product, "export const revision = 1;\n");
  expect(f.hook("SessionStart")).toBe("");
  f.git("add", "--", product);
  f.write("apps/bonzaiwork/src/project.test.ts", "// Test only\n");
  f.write("README.md", "# Unrelated\n");
  expect(f.hook("Stop")).not.toContain(specReview);
});

test("a shipped Markdown workflow triggers review, unlike README edits", () => {
  const f = fixture();
  f.hook("SessionStart");
  f.write("apps/bonzaiwork/README.md", "# Development notes\n");
  expect(f.hook("Stop")).not.toContain(specReview);
  const workflow = "packages/bonzaiwork-harness/harness/commands/sample.md";
  f.write(workflow, "# Changed workflow\n");
  expect(f.hook("Stop")).toContain(workflow);
  expect(f.hook("Stop")).not.toContain(specReview);
});

test("reviews packaging changes but not repository-only scripts", () => {
  const f = fixture();
  f.hook("SessionStart");
  f.write("scripts/bonzaiwork/check-example.ts", "// Repository tooling\n");
  expect(f.hook("Stop")).not.toContain(specReview);
  const packaging = "apps/bonzaiwork/scripts/package.mjs";
  f.write(packaging, "// Packaging change\n");
  const stop = f.hook("Stop");
  expect(stop).toContain(specReview);
  expect(stop).toContain(packaging);
});

test("names the missing companion in an edited spec topic", () => {
  const f = fixture();
  f.hook("SessionStart");
  f.write(`${specFolder}/spec.md`, "# Updated example behavior\n");
  expect(f.hook("Stop")).not.toContain(specReview);
  f.git("rm", "--", `${specFolder}/plan.md`);
  const missing = f.hook("Stop");
  expect(missing).toContain(specReview);
  expect(missing).toContain(`${specFolder}/plan.md`);
  f.write(`${specFolder}/plan.md`, "# Updated example plan\n");
  expect(f.hook("Stop")).not.toContain(specReview);
});

test("uses separate worktree state and still reviews specs if knowledge maintenance fails", () => {
  const f = fixture();
  const work = f.repo(join(f.root, "linked worktree"));
  f.git("worktree", "add", "--detach", "-q", work.cwd, "HEAD");
  f.hook("SessionStart");
  work.hook("SessionStart");
  f.write(product, "export const revision = 1;\n");
  work.write(product, "export const revision = 1;\n");
  work.write("scripts/bonzaiwork/kennisbank.ts", 'export const checkKnowledgeBase = () => { throw new Error("synthetic maintenance failure"); };\n');
  expect(f.hook("Stop")).toContain(specReview);
  const stop = work.hook("Stop");
  expect(stop).toContain(specReview);
  expect(stop).toContain("synthetic maintenance failure");
  const state = resolve(work.cwd, work.git("rev-parse", "--git-path", "bonzaiwork-kennisbank"));
  expect(existsSync(join(state, "fixture-session.json"))).toBe(true);
  expect(work.hook("Stop")).not.toContain(specReview);
  expect(work.git("ls-files", "--others", "--exclude-standard")).toBe("");
});
