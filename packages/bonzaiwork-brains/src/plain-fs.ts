import { randomBytes } from "node:crypto";
import { constants, type Stats } from "node:fs";
import { lstat, mkdir, open, readdir, readFile, rename, rmdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Reading and writing files where someone else decides what is on disk (a project's clone, the
 * user's werkmap), without ever following a link (delen-op-verzoek fase 4, ronde 3). Every folder on
 * the way is checked to be a real folder; a file is read once, from the very file that was checked,
 * and whatever is decided about it is decided about those bytes. Removing never goes through a link:
 * a link is removed itself (`unlink`), never what it points at.
 */

/** Not on Windows: there a junction or symlink in the last part is caught by the inode check. */
const NO_FOLLOW = typeof constants.O_NOFOLLOW === "number" ? constants.O_NOFOLLOW : 0;

/** One part of a relative path: a name, never empty, `.`, `..`, or with a separator or a control character in it. */
export function plainPart(part: string): boolean {
  return part !== "" && part !== "." && part !== ".." && !/[\\/\p{Cc}]/u.test(part);
}

const same = (a: Stats, b: Stats): boolean => a.dev === b.dev && a.ino === b.ino;

/**
 * The bytes of `<root>/<parts…>`, read once: `root` and every folder below it a real folder (not a
 * link), the file a regular file, and the file read is the one that was checked (same device and
 * inode, opened without following a link where the system can). After reading, every folder on the
 * way is checked again: one that was swapped for a link meanwhile makes it null. Null too for more
 * than `limit` bytes, and for anything missing.
 */
export async function readPlainFile(root: string, parts: readonly string[], limit = Number.POSITIVE_INFINITY): Promise<Buffer | null> {
  if (!parts.length || !parts.every(plainPart)) return null;
  const folders: Array<[string, Stats]> = [];
  let path = root;
  for (const part of ["", ...parts.slice(0, -1)]) {
    path = part ? join(path, part) : path;
    const info = await lstat(path).catch(() => null);
    if (!info?.isDirectory()) return null;
    folders.push([path, info]);
  }
  const file = join(path, parts[parts.length - 1]);
  const checked = await lstat(file).catch(() => null);
  if (!checked?.isFile() || checked.size > limit) return null;
  const handle = await open(file, constants.O_RDONLY | NO_FOLLOW).catch(() => null);
  if (!handle) return null;
  try {
    const opened = await handle.stat();
    if (!opened.isFile() || !same(opened, checked) || opened.size > limit) return null;
    const content = await handle.readFile();
    if (content.length > limit) return null;
    for (const [folder, before] of folders) {
      const now = await lstat(folder).catch(() => null);
      if (!now?.isDirectory() || !same(now, before)) return null;
    }
    return content;
  } finally {
    await handle.close();
  }
}

/**
 * Removes `path` and, when it is a real folder, everything in it; a link anywhere is removed itself
 * (`unlink`), never followed. Nothing there is not an error.
 */
export async function removeTree(path: string): Promise<void> {
  const info = await lstat(path).catch(() => null);
  if (!info) return;
  if (!info.isDirectory()) {
    await unlink(path);
    return;
  }
  for (const name of await readdir(path)) await removeTree(join(path, name));
  await rmdir(path);
}

/**
 * `path` as a real folder: made when it is not there. "taken": something else is there (a link, a
 * file) and stays as it is.
 */
export async function plainFolder(path: string): Promise<"ok" | "taken"> {
  const info = await lstat(path).catch(() => null);
  if (info) return info.isDirectory() ? "ok" : "taken";
  await mkdir(path).catch((error: unknown) => {
    if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
  });
  return (await lstat(path)).isDirectory() ? "ok" : "taken";
}

/** A file in `folder` (one of ours) with exactly `content`, through a temporary file and a rename: never written through a link. */
export async function replaceFile(folder: string, name: string, content: Uint8Array): Promise<void> {
  const target = join(folder, name);
  if ((await lstat(target).catch(() => null))?.isDirectory()) await removeTree(target);
  // A name with a dot first: the engine's watcher passes it over until the rename.
  const temporary = join(folder, `.tmp-${randomBytes(6).toString("hex")}`);
  try {
    await writeFile(temporary, content, { flag: "wx", mode: 0o644 });
    await rename(temporary, target);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}

/** A new file: never over something that is there already, never through a link (`wx`). */
export function writeNewFile(path: string, content: Uint8Array): Promise<void> {
  return writeFile(path, content, { flag: "wx", mode: 0o644 });
}

/**
 * A new folder `name` in `parent` (a real folder), never one that is there already: `name-2`, `name-3`, … when it
 * is. Returns its path. A copy kept there never writes over an earlier one.
 */
export async function freshFolder(parent: string, name: string): Promise<string> {
  for (let number = 1; ; number += 1) {
    const folder = join(parent, number === 1 ? name : `${name}-${number}`);
    const made = await mkdir(folder).then(() => true, (error: unknown) => {
      if (error instanceof Error && "code" in error && error.code === "EEXIST") return false;
      throw error;
    });
    if (made) return folder;
  }
}

/**
 * A new file at `<root>/<parts…>`: only plain parts (`plainPart`: no `..`, no empty part, nothing absolute; ronde 5,
 * S4c), so never outside `root`; every folder on the way a real folder (made when missing), never over anything
 * (`writeNewFile`).
 */
export async function writeNewFileIn(root: string, parts: readonly string[], content: Uint8Array): Promise<void> {
  if (!parts.length || !parts.every(plainPart)) throw new Error("not a plain path");
  let at = root;
  for (const part of parts.slice(0, -1)) {
    at = join(at, part);
    if (await plainFolder(at) !== "ok") throw new Error("a folder is in the way");
  }
  await writeNewFile(join(at, parts[parts.length - 1]), content);
}

/**
 * A new folder `name` in `parent` (`freshFolder`) with these files (`writeNewFileIn`), whole or not at all: when one of
 * them cannot be written, the folder goes again with what was written in it (ronde 8, V1). Returns its path.
 */
export async function writeNewTree(parent: string, name: string, files: ReadonlyArray<readonly [readonly string[], Uint8Array]>): Promise<string> {
  const folder = await freshFolder(parent, name);
  try {
    for (const [parts, content] of files) await writeNewFileIn(folder, parts, content);
    return folder;
  } catch (error) {
    await removeTree(folder).catch(() => undefined);
    throw error;
  }
}

/** A kept JSON file that holds a list (`shares.json`, `proposals.json`). */
export const isList = (value: unknown): value is unknown[] => Array.isArray(value);

/**
 * A kept file of the server that could not be read (`readKeptJson`), or that held something this version leaves out
 * (`putAside`): in the log, as one sentence wherever it is read; `fields` says more.
 */
export function logKeptProblem(name: string, kept: KeptJson<unknown>, log: (level: "warn" | "error", message: string, fields: Record<string, unknown>) => void, fields: Record<string, unknown> = {}): void {
  if (kept.kind === "aside") log("warn", `${name} could not be read; it is kept aside`, { file: kept.aside, ...fields });
  if (kept.kind === "stuck") log("error", `${name} could not be read, or not be put aside; it is not written in this run`, { error: kept.error, ...fields });
}

/**
 * What the start found in a file the server keeps for itself, for the app (`GET /bonzaiwork/brains` `storage`; G82,
 * G89): `restored` (brains.json only: the last good version is used), `lost` (brains.json only: no good version, an
 * empty start), `kept_aside` (it could not be read and is put aside; what was in it is not in the list), `not_saved` (it
 * could not be read or put aside: nothing that changes is saved in this run).
 */
export type StorageCode = "restored" | "lost" | "kept_aside" | "not_saved";

/** The code for a file put aside or stuck at the start (`readKeptJson`, `putAside`); null when it was read. */
export const storageCode = (kept: KeptJson<unknown>): StorageCode | null => (kept.kind === "aside" ? "kept_aside" : kept.kind === "stuck" ? "not_saved" : null);

/** What a JSON file the server keeps for itself held at the start (`readKeptJson`). */
export type KeptJson<T> =
  | { kind: "read"; value: T }
  /** There is none: an ordinary empty start. */
  | { kind: "none" }
  /** Cut off or held something else: put aside as `aside`, with what may be the only copy of something. */
  | { kind: "aside"; aside: string }
  /** It could not be read now, or not be put aside: never write over it in this run. */
  | { kind: "stuck"; error: string };

/**
 * A JSON file the server keeps in its own folder (`shares.json`, `brains.json`, `proposals.json`; fase 5 X3, ronde 7
 * R1), read at the start. One that is cut off or holds no `fits` is never written over with an empty start: it goes
 * aside as `<file>.onleesbaar-<stamp>`, and when that fails too, the caller writes nothing in this run. One that is
 * there but cannot be read now stays where it is, and the caller writes nothing in this run either ("stuck").
 */
export async function readKeptJson<T>(file: string, stamp: string, fits: (value: unknown) => value is T): Promise<KeptJson<T>> {
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return { kind: "none" };
    // A read that failed says nothing about what it holds (ronde 8, V9): it stays where it is, and is not written over.
    return { kind: "stuck", error: String(error) };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (fits(parsed)) return { kind: "read", value: parsed };
  } catch {
    // Cut off or no JSON: put aside below.
  }
  return putAside(file, stamp);
}

/**
 * A kept JSON file put aside as `<file>.onleesbaar-<stamp>`, as it is: when it could not be read (`readKeptJson`), or
 * when it held something this version leaves out (`shares.json`, ronde 8 V8). "stuck": never write over it in this run.
 */
export function putAside(file: string, stamp: string): Promise<Extract<KeptJson<never>, { kind: "aside" | "stuck" }>> {
  const aside = `${file}.onleesbaar-${stamp}`;
  return rename(file, aside).then(() => ({ kind: "aside", aside }), (error: unknown) => ({ kind: "stuck", error: String(error) }));
}
