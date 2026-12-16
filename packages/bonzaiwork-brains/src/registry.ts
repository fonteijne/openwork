import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { readKeptJson, type KeptJson, type StorageCode } from "./plain-fs.ts";
import { stampOf, type Author, type BrainKind, type BrainRecord } from "./sync.ts";
import { isRecord } from "./trust.ts";

/**
 * Which folders are brains, per user (userData/bonzaiwork/brains.json; plan
 * §3). Sync bookkeeping lives here, never in the repo.
 */
type RegistryFile = {
  version: 1;
  author: Author | null;
  brains: BrainRecord[];
  /** Per project (any project, brain or not): other brains it consults without asking (plan §5.2). */
  reads: Record<string, string[]>;
};


const KINDS: readonly BrainKind[] = ["shared", "personal"];

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** Needs id, kind, path and branch; anything else an older version wrote (a mode, `trusted`) is not read. */
function readRecord(value: unknown): BrainRecord | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.path !== "string" || typeof value.branch !== "string") return null;
  const kind = KINDS.find((candidate) => candidate === value.kind);
  if (!kind) return null;
  return {
    id: value.id, kind, path: value.path, gitDir: stringOrNull(value.gitDir), remote: stringOrNull(value.remote),
    branch: value.branch, lastSyncedRemote: stringOrNull(value.lastSyncedRemote),
    lastSyncAt: typeof value.lastSyncAt === "number" ? value.lastSyncAt : null, gitConfig: stringOrNull(value.gitConfig),
    excluded: Array.isArray(value.excluded) ? value.excluded.filter((folder): folder is string => typeof folder === "string") : [],
  };
}

function readReads(value: unknown): Record<string, string[]> {
  const reads: Record<string, string[]> = {};
  if (isRecord(value)) {
    for (const [id, brains] of Object.entries(value)) {
      if (Array.isArray(brains)) reads[id] = brains.filter((brain): brain is string => typeof brain === "string");
    }
  }
  return reads;
}

function readAuthor(value: unknown): Author | null {
  return isRecord(value) && typeof value.name === "string" && typeof value.email === "string" && value.name && value.email
    ? { name: value.name, email: value.email } : null;
}

/**
 * What the start found when `brains.json` could not be read (G82), for `GET /bonzaiwork/brains` (`StorageCode`); the app
 * makes the sentence. `restored`: it was put aside and the last good version is used, so nothing is lost. `lost`: it was
 * put aside and there was no good version: an empty start (the folders and clones are still on disk; nothing guesses
 * which are brains). `not_saved`: it could not be read or put aside; nothing changed is saved in this run (the last good
 * version is shown when there is one).
 */
export type RegistryNotice = Exclude<StorageCode, "kept_aside">;

export class BrainRegistry {
  private data: RegistryFile = { version: 1, author: null, brains: [], reads: {} };
  private writing: Promise<void> = Promise.resolve();
  /** False when `brains.json` could not be read nor put aside at the start: it is never written over then (ronde 7, R1). */
  private writable = true;
  /** What the start found (`RegistryNotice`); null after an ordinary start. */
  notice: RegistryNotice | null = null;

  constructor(private readonly file: string) {}

  /** The last version a write put down (G82): next to `brains.json`, written after it every time. */
  private get lastGood(): string { return `${this.file}.laatste-goede`; }

  /**
   * `brains.json` as it was kept; one that is there but cannot be read is put aside, never written over with an empty
   * list (`readKeptJson`, as `shares.json`, X3). Says what it found, for the log.
   */
  async load(): Promise<KeptJson<Record<string, unknown>>> {
    const kept = await readKeptJson(this.file, stampOf(Date.now(), true), isRecord);
    if (kept.kind === "stuck") this.writable = false;
    if (kept.kind === "read") this.take(kept.value);
    if (kept.kind === "aside" || kept.kind === "stuck") {
      // The last good version as it is: never a guess from the folders on disk.
      const good = await readFile(this.lastGood, "utf8").then((raw): unknown => JSON.parse(raw)).catch(() => null);
      if (isRecord(good)) this.take(good);
      this.notice = kept.kind === "stuck" ? "not_saved" : isRecord(good) ? "restored" : "lost";
      // Put down at once (the unreadable one is aside): a start before the next change finds it, and that change never
      // writes an empty list over the last good version.
      if (this.notice === "restored") await this.flush().catch(() => undefined);
    }
    return kept;
  }

  private take(parsed: Record<string, unknown>): void {
    this.data = {
      version: 1,
      author: readAuthor(parsed.author),
      brains: Array.isArray(parsed.brains) ? parsed.brains.flatMap((entry) => readRecord(entry) ?? []) : [],
      reads: readReads(parsed.reads),
    };
  }

  get author(): Author | null { return this.data.author; }
  get brains(): readonly BrainRecord[] { return this.data.brains; }
  find(id: string): BrainRecord | undefined { return this.data.brains.find((brain) => brain.id === id); }

  reads(workspaceId: string): readonly string[] { return this.data.reads[workspaceId] ?? []; }
  get allReads(): Readonly<Record<string, readonly string[]>> { return this.data.reads; }

  setReads(workspaceId: string, brains: readonly string[]): Promise<void> {
    const reads = { ...this.data.reads };
    if (brains.length) reads[workspaceId] = [...new Set(brains)].filter((brain) => brain !== workspaceId);
    else delete reads[workspaceId];
    this.data = { ...this.data, reads };
    return this.flush();
  }

  setAuthor(author: Author): Promise<void> {
    this.data = { ...this.data, author };
    return this.flush();
  }

  /** Memory first, then the file: when writing fails, memory keeps the record and the next write puts it down. */
  upsert(record: BrainRecord): Promise<void> {
    this.data = { ...this.data, brains: [...this.data.brains.filter((brain) => brain.id !== record.id), record] };
    return this.flush();
  }

  remove(id: string): Promise<void> {
    this.data = { ...this.data, brains: this.data.brains.filter((brain) => brain.id !== id) };
    return this.flush();
  }

  /**
   * Serialized, atomic writes: a crash never leaves half a file. The same version goes to the last good one (G82).
   * Each write puts down what is in memory when its turn comes, not when it was asked for: after the last write the file
   * is what memory holds, also when a write before it failed and what it held was taken out again.
   */
  private flush(): Promise<void> {
    const run = this.writing.then(async () => {
      if (!this.writable) return;
      await mkdir(dirname(this.file), { recursive: true, mode: 0o700 });
      const snapshot = `${JSON.stringify(this.data, null, 2)}\n`;
      for (const target of [this.file, this.lastGood]) {
        const temporary = `${target}.tmp-${randomBytes(6).toString("hex")}`;
        await writeFile(temporary, snapshot, { mode: 0o600 });
        await rename(temporary, target);
      }
    });
    this.writing = run.catch(() => undefined);
    return run;
  }
}
