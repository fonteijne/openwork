import { randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { Author, BrainKind, BrainMode, BrainRecord, Proposal } from "./sync.ts";

/**
 * Which folders are brains, per user (userData/bonzaiwork/brains.json; plan
 * §3). Trust decisions and sync bookkeeping live here, never in the repo.
 */
type RegistryFile = {
  version: 1;
  author: Author | null;
  brains: BrainRecord[];
  /** Per project (any project, brain or not): other brains it consults without asking (plan §5.2). */
  reads: Record<string, string[]>;
  /**
   * The personal brain that was disconnected last: connecting the same folder again picks up where
   * it stopped (its private repository, excluded folders, what was shared).
   */
  formerPersonal: BrainRecord | null;
  /**
   * BonzaiWork-onderdelen beyond the bundle: the team's repository of skills (brein-harnas-plan §2.1,
   * fase 4 PR C), and the switch-over of the personal brain from before the agent brain (P2, PR D):
   * when it ran, which brain became a project, and when its tasks and inbox moved into the new one.
   */
  harness: { repo: BrainRecord | null; migratedAt: number | null; previousPersonal: string | null; carriedAt: number | null };
  /** Per brain: items the user chose to leave as they are ("Zo laten"), keyed `template:<path>` or `<kind>:<name>`, with the version that was declined. */
  dismissed: Record<string, Record<string, string>>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const KINDS: readonly BrainKind[] = ["project", "personal"];
const MODES: readonly BrainMode[] = ["auto", "manual", "read_only", "proposal"];

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function readRecord(value: unknown): BrainRecord | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.path !== "string" || typeof value.branch !== "string") return null;
  const kind = KINDS.find((candidate) => candidate === value.kind);
  const mode = MODES.find((candidate) => candidate === value.mode);
  if (!kind || !mode) return null;
  const trusted: Record<string, string> = {};
  if (isRecord(value.trusted)) for (const [path, blob] of Object.entries(value.trusted)) if (typeof blob === "string") trusted[path] = blob;
  return {
    id: value.id, kind, path: value.path, gitDir: stringOrNull(value.gitDir), mode, remote: stringOrNull(value.remote),
    branch: value.branch, trusted, lastSyncedRemote: stringOrNull(value.lastSyncedRemote),
    lastSyncAt: typeof value.lastSyncAt === "number" ? value.lastSyncAt : null, gitConfig: stringOrNull(value.gitConfig),
    excluded: Array.isArray(value.excluded) ? value.excluded.filter((folder): folder is string => typeof folder === "string") : [],
    proposal: readProposal(value.proposal),
  };
}

function readProposal(value: unknown): Proposal | null {
  return isRecord(value) && typeof value.branch === "string"
    ? { branch: value.branch, url: stringOrNull(value.url), manual: value.manual === true } : null;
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

function readHarness(value: unknown): RegistryFile["harness"] {
  const number = (field: unknown): number | null => (typeof field === "number" ? field : null);
  return {
    repo: isRecord(value) ? readRecord(value.repo) : null,
    migratedAt: isRecord(value) ? number(value.migratedAt) : null,
    previousPersonal: isRecord(value) ? stringOrNull(value.previousPersonal) : null,
    carriedAt: isRecord(value) ? number(value.carriedAt) : null,
  };
}

function readDismissed(value: unknown): Record<string, Record<string, string>> {
  const dismissed: Record<string, Record<string, string>> = {};
  if (isRecord(value)) {
    for (const [brain, items] of Object.entries(value)) {
      if (!isRecord(items)) continue;
      const entries = Object.entries(items).filter((entry): entry is [string, string] => typeof entry[1] === "string");
      if (entries.length) dismissed[brain] = Object.fromEntries(entries);
    }
  }
  return dismissed;
}

export class BrainRegistry {
  private data: RegistryFile = { version: 1, author: null, brains: [], reads: {}, formerPersonal: null, harness: { repo: null, migratedAt: null, previousPersonal: null, carriedAt: null }, dismissed: {} };
  private writing: Promise<void> = Promise.resolve();

  constructor(private readonly file: string) {}

  async load(): Promise<void> {
    const text = await readFile(this.file, "utf8").catch(() => null);
    if (text === null) return;
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { return; }
    if (!isRecord(parsed)) return;
    this.data = {
      version: 1,
      author: readAuthor(parsed.author),
      brains: Array.isArray(parsed.brains) ? parsed.brains.flatMap((entry) => readRecord(entry) ?? []) : [],
      reads: readReads(parsed.reads),
      formerPersonal: readRecord(parsed.formerPersonal),
      harness: readHarness(parsed.harness),
      dismissed: readDismissed(parsed.dismissed),
    };
  }

  /** The team's repository of skills (fase 4 PR C); not a brain in `brains`, so nothing in the sidebar. */
  get harness(): RegistryFile["harness"] { return this.data.harness; }
  setHarness(harness: RegistryFile["harness"]): Promise<void> {
    this.data = { ...this.data, harness };
    return this.flush();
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

  upsert(record: BrainRecord): Promise<void> {
    // A folder that is a brain again is no longer "the one that was disconnected".
    const formerPersonal = this.data.formerPersonal?.id === record.id ? null : this.data.formerPersonal;
    this.data = { ...this.data, formerPersonal, brains: [...this.data.brains.filter((brain) => brain.id !== record.id), record] };
    return this.flush();
  }

  remove(id: string): Promise<void> {
    const { [id]: _gone, ...dismissed } = this.data.dismissed;
    // The previous personal brain that is no longer a brain: nothing left to take over from.
    const harness = this.data.harness.previousPersonal === id ? { ...this.data.harness, previousPersonal: null } : this.data.harness;
    this.data = { ...this.data, brains: this.data.brains.filter((brain) => brain.id !== id), dismissed, harness };
    return this.flush();
  }

  /** "Zo laten" per template file (`template:<path>` → the template version declined). */
  dismissed(brainId: string): Readonly<Record<string, string>> { return this.data.dismissed[brainId] ?? {}; }
  dismiss(brainId: string, items: Readonly<Record<string, string>>): Promise<void> {
    this.data = { ...this.data, dismissed: { ...this.data.dismissed, [brainId]: { ...this.data.dismissed[brainId], ...items } } };
    return this.flush();
  }

  get formerPersonal(): BrainRecord | null { return this.data.formerPersonal; }

  /** Disconnects the personal brain: no brain any more, remembered for when its folder is connected again. */
  disconnectPersonal(record: BrainRecord): Promise<void> {
    this.data = { ...this.data, brains: this.data.brains.filter((brain) => brain.id !== record.id), formerPersonal: record };
    return this.flush();
  }

  /** Serialized, atomic writes: a crash never leaves half a file. */
  private flush(): Promise<void> {
    const snapshot = JSON.stringify(this.data, null, 2);
    const run = this.writing.then(async () => {
      await mkdir(dirname(this.file), { recursive: true, mode: 0o700 });
      const temporary = `${this.file}.tmp-${randomBytes(6).toString("hex")}`;
      await writeFile(temporary, `${snapshot}\n`, { mode: 0o600 });
      await rename(temporary, this.file);
    });
    this.writing = run.catch(() => undefined);
    return run;
  }
}
