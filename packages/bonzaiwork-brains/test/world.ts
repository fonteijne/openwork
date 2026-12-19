import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { createGit, type Git, type GitResult } from "../src/git.ts";
import { BrainSync, type BrainRecord, type BrainSyncOptions } from "../src/sync.ts";

/**
 * A bare repository as the "server" (plan §11): real git over file://, since SSH plays no part in
 * the sync logic. On it, two kinds of brain (delen-op-verzoek fase 3, contract B6):
 *
 * - `device(name)`: the personal brain on a laptop, with this repository as its own private remote
 *   (F3). Two devices on one repository are the user's two laptops: that is where sharing,
 *   conflicts and offline still happen.
 * - `layer(name)`: a project's shared layer, a clone that only receives (`BrainSync.clone`).
 *
 * A second device cannot be made the way the app does it: `attachRemote` on a fresh `initLocal`
 * refuses a repository with history (`unrelated_history`). The world plays it: `initLocal`, then
 * the origin added by hand and the first update takes the repository's history in, through the
 * same `integrate` (and trust check) every later update uses.
 */
export type World = {
  root: string;
  bare: string;
  url: string;
  git: Git;
  /** Commits files straight onto the server, as another device or a teammate outside BonzaiWork would. */
  seed(files: Record<string, string>, message?: string): Promise<void>;
  /** Raw git in a scratch clone (for force-pushes and other things BonzaiWork never does). */
  raw(args: readonly string[], cwd?: string): Promise<GitResult>;
  device(name: string, options?: BrainOptions): Promise<Device>;
  layer(name: string, options?: { git?: Git; retryDelaysMs?: number[]; keepIn?: () => string | null; updated?: () => void; log?: BrainSyncOptions["log"]; hostKeys?: BrainSyncOptions["hostKeys"] }): Promise<Device>;
  dispose(): Promise<void>;
};

type BrainOptions = { git?: Git; retryDelaysMs?: number[]; sizeLimitBytes?: number; busy?: () => Promise<boolean>; keepIn?: () => string | null };

export type Device = {
  sync: BrainSync;
  /** The work tree. */
  path: string;
  /** The repository folder: outside the work tree for a device, `<path>/.git` for a layer. */
  gitDir: string;
  saved: BrainRecord[];
  /** A layer: the werkmap of its project, where it keeps what was changed in it outside BonzaiWork (`<root>/<name>-werkmap`). */
  werkmap: string;
  write(path: string, content: string): Promise<void>;
  /** Raw git on this brain's own repository. */
  git(args: readonly string[]): Promise<GitResult>;
};

/** A brain of the template has `_system/Registry.md` (contract B10). */
export const BRAIN_SEED = { "_system/Registry.md": "# Registry\n", "AGENTS.md": "# Team\n" };

/**
 * Whether the disk of the temp folder, where every world is made, tells `a.md` from `A.md`. The disk macOS and Windows
 * start on does not: there a test that puts two such names on disk cannot run (G123).
 */
export const caseSensitiveDisk = ((): boolean => {
  const dir = mkdtempSync(join(tmpdir(), "bonzaiwork-case-"));
  try {
    writeFileSync(join(dir, "a.md"), "");
    return !existsSync(join(dir, "A.md"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
})();

export async function createWorld(options: { empty?: boolean } = {}): Promise<World> {
  const root = await mkdtemp(join(tmpdir(), "bonzaiwork-brains-"));
  // BONZAIWORK_GIT_DIRECTORY runs the suite on the git the app ships (scripts/bonzaiwork/fetch-git.mjs).
  const git = await createGit({ stateDirectory: join(root, "state"), allowFileProtocol: true, gitDirectory: process.env.BONZAIWORK_GIT_DIRECTORY || undefined });
  const bare = join(root, "server.git");
  await git.ok(["init", "-q", "--bare", "-b", "main", bare], { cwd: root });
  const url = `file://${bare}`;
  const scratch = join(root, "scratch");
  const identity = { "user.name": "Teamlid", "user.email": "teamlid@example.invalid" };
  const raw = (args: readonly string[], cwd = scratch) => git.run(args, { cwd, config: identity });

  const seed: World["seed"] = async (files, message = "seed") => {
    await rm(scratch, { recursive: true, force: true });
    await git.ok(["clone", "-q", url, scratch], { cwd: root });
    for (const [path, content] of Object.entries(files)) {
      await mkdir(dirname(join(scratch, path)), { recursive: true });
      await writeFile(join(scratch, path), content);
    }
    // Whatever an ignore file in the repository says: these files are what gets committed.
    await git.ok(["add", "-A", "-f"], { cwd: scratch });
    await git.ok(["commit", "-q", "-m", message], { cwd: scratch, config: identity });
    await git.ok(["push", "-q", "origin", "HEAD:refs/heads/main"], { cwd: scratch });
  };
  if (!options.empty) await seed(BRAIN_SEED);

  const author = (name: string) => () => ({ name, email: `${name.toLowerCase()}@example.invalid` });
  const writer = (path: string) => async (file: string, content: string) => {
    await mkdir(dirname(join(path, file)), { recursive: true });
    await writeFile(join(path, file), content);
  };

  return {
    root, bare, url, git, seed, raw,
    async device(name, deviceOptions = {}) {
      const path = join(root, name);
      const gitDir = join(root, "history", `${name}.git`);
      const saved: BrainRecord[] = [];
      const shared = {
        git: deviceOptions.git ?? git,
        author: author(name),
        save: async (record: BrainRecord) => { saved.push(record); },
        retryDelaysMs: deviceOptions.retryDelaysMs ?? [60_000],
        ...(deviceOptions.sizeLimitBytes ? { sizeLimitBytes: deviceOptions.sizeLimitBytes } : {}),
        ...(deviceOptions.busy ? { busy: deviceOptions.busy } : {}),
      };
      const local = await BrainSync.initLocal({ ...shared, id: name, path, gitDir });
      local.dispose();
      const repository = { cwd: path, gitDir, workTree: path };
      await git.ok(["remote", "add", "origin", url], repository);
      const sync = new BrainSync({ ...shared, record: { ...local.snapshot, remote: url, gitConfig: null } });
      await sync.open();
      await sync.prepareTurn();
      return { sync, path, gitDir, saved, werkmap: path, write: writer(path), git: (args) => git.run(args, { ...repository, config: identity }) };
    },
    async layer(name, layerOptions = {}) {
      const path = join(root, name);
      const saved: BrainRecord[] = [];
      const werkmap = join(root, `${name}-werkmap`);
      await mkdir(werkmap, { recursive: true });
      const options = {
        git: layerOptions.git ?? git, author: author(name), save: async (record: BrainRecord) => { saved.push(record); },
        retryDelaysMs: layerOptions.retryDelaysMs ?? [60_000], keepIn: layerOptions.keepIn ?? (() => werkmap),
        ...(layerOptions.updated ? { updated: layerOptions.updated } : {}),
        ...(layerOptions.log ? { log: layerOptions.log } : {}),
        ...(layerOptions.hostKeys ? { hostKeys: layerOptions.hostKeys } : {}),
      };
      // As the app does (server-hooks.ts): the clone's BrainSync is put away, the registry starts one from its record (U5).
      const cloned = await BrainSync.clone({ ...options, id: name, remote: url, path });
      const record = cloned.snapshot;
      const checkedOut = cloned.checkout;
      cloned.dispose();
      const sync = new BrainSync({ ...options, record, checkedOut });
      await sync.open();
      return { sync, path, gitDir: join(path, ".git"), saved, werkmap, write: writer(path), git: (args) => git.run(args, { cwd: path, config: identity }) };
    },
    async dispose() { await rm(root, { recursive: true, force: true }); },
  };
}

/** Wraps a git so that chosen calls fail the way a server or network would. */
export function failing(git: Git, failure: (args: readonly string[]) => GitResult | null): Git {
  return {
    run: async (args, options) => failure(args) ?? git.run(args, options),
    ok: async (args, options) => {
      const injected = failure(args);
      if (injected) throw new Error(injected.stderr);
      return git.ok(args, options);
    },
  };
}

export const fail = (stderr: string): GitResult => ({ exitCode: 1, stdout: "", stderr, timedOut: false });
