/**
 * Keeps the BonzaiWork knowledge base (docs/bonzaiwork/kennisbank) up to date
 * from Claude Code development sessions; registered in .claude/settings.json.
 * Same split as the brains (project-breinen-plan §2, §6.5): what is
 * deterministic is code, the content is written by the agent.
 *
 *   session-start   record HEAD and the existing product/spec changes as a baseline
 *   stop            when the agent wants to stop:
 *                   1. concepts changed this session get `generated` and a log.md
 *                      line, and every index.md is regenerated (okf.ts, like the app);
 *                   2. the bundle is checked (kennisbank.ts); problems block the stop;
 *                   3. changed BonzaiWork files prompt a review of decisions and
 *                      architecture once per changed state;
 *                   4. product changes or an edited spec topic missing its companion
 *                      prompt a review of spec, plan and evidence in the same response,
 *                      once per changed state and not on an automatic stop retry.
 *
 * Never commits, never stages. State lives in the git dir of the worktree
 * (`git rev-parse --git-path bonzaiwork-kennisbank`), never in the repo.
 * Any failure of the hook itself lets the session stop (it must never trap one).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readlinkSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, posix, resolve } from "node:path";

const KB = "docs/bonzaiwork/kennisbank";
const SPECS = "docs/bonzaiwork/specs";
const MAX_PROBLEM_BLOCKS = 3;
const MAX_LISTED = 12;

const PRODUCT_FOLDERS = ["apps/bonzaiwork/", "packages/bonzaiwork-"];
const BONZAI_ENTRYPOINTS = ["apps/desktop/electron-builder.bonzaiwork.mjs", "apps/server/src/downstream-hooks.ts"];
// Shared engine files are deliberately broad: Git cannot tell which downstream
// consumer a change affects. The review can record that BonzaiWork is unaffected.
const PRODUCT_ENTRYPOINTS = [
  ...BONZAI_ENTRYPOINTS,
  "apps/server/src/server.ts",
  "apps/server/src/opencode-v2-session-home.ts",
  "apps/server/src/managed-opencode-v2.ts",
  "packages/features/src/registry.ts",
];
/** Paths whose change can mean an architecture change or a decision. */
const WATCHED = [
  ...PRODUCT_FOLDERS,
  "scripts/bonzaiwork/",
  "docs/bonzaiwork/",
  "PATCHES.md",
  "bonzaiwork.upstream.json",
  ".github/workflows/bonzaiwork.yml",
  ".github/workflows/upstream-sync.yml",
  ...BONZAI_ENTRYPOINTS,
];
const IGNORED = [`${KB}/`, "scripts/bonzaiwork/kennisbank", "docs/bonzaiwork/screenshots/"];

type HookInput = { session_id?: string; transcript_path?: string; stop_hook_active?: boolean; cwd?: string };
type State = {
  start: string;
  reviewed: string | null;
  processed: Record<string, string>;
  problemBlocks: number;
  specsAtStart: Record<string, string> | null;
  specsReviewed: string | null;
  missingSpecsReviewed: string | null;
};
type Change = { path: string; status: "A" | "M" | "D" };

function git(root: string, args: string[], input?: Buffer): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8", input, stdio: [input ? "pipe" : "ignore", "pipe", "ignore"] }).trim();
}

function tryGit(root: string, args: string[]): string | null {
  try { return git(root, args); } catch { return null; }
}

async function readInput(): Promise<HookInput> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  const value: unknown = JSON.parse(text);
  if (typeof value !== "object" || value === null) return {};
  const field = (key: string): unknown => Reflect.get(value, key);
  const str = (key: string) => (typeof field(key) === "string" ? String(field(key)) : undefined);
  return { session_id: str("session_id"), transcript_path: str("transcript_path"), cwd: str("cwd"), stop_hook_active: field("stop_hook_active") === true };
}

function output(value: Record<string, unknown>) {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

function stringMap(value: unknown): Record<string, string> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
    : null;
}

async function loadState(file: string, head: string): Promise<State> {
  const text = await readFile(file, "utf8").catch(() => null);
  const value: unknown = text ? JSON.parse(text) : null;
  const field = (key: string): unknown => typeof value === "object" && value !== null ? Reflect.get(value, key) : null;
  const savedString = (key: string) => {
    const saved = field(key);
    return typeof saved === "string" ? saved : null;
  };
  const problemBlocks = field("problemBlocks");
  return {
    start: savedString("start") ?? head,
    reviewed: savedString("reviewed"),
    processed: stringMap(field("processed")) ?? {},
    problemBlocks: typeof problemBlocks === "number" ? problemBlocks : 0,
    specsAtStart: stringMap(field("specsAtStart")),
    specsReviewed: savedString("specsReviewed"),
    missingSpecsReviewed: savedString("missingSpecsReviewed"),
  };
}

const nulPaths = (text: string) => text.split("\0").filter(Boolean);
const untrackedPaths = (root: string) => nulPaths(git(root, ["ls-files", "--others", "--exclude-standard", "-z"]));

/** Everything that differs from where the session began: commits, working tree and new files. */
function changesSince(root: string, start: string, untracked: string[]): Change[] {
  const changes: Change[] = [];
  const fields = nulPaths(tryGit(root, ["diff", "--name-status", "-z", "--no-renames", start, "--"]) ?? "");
  for (let index = 0; index < fields.length; index += 2) {
    const [status, path] = [fields[index], fields[index + 1]];
    if (path) changes.push({ path, status: status === "A" ? "A" : status === "D" ? "D" : "M" });
  }
  for (const path of untracked) changes.push({ path, status: "A" });
  return changes;
}

const isWatched = (path: string) => WATCHED.some((prefix) => path.startsWith(prefix)) && !IGNORED.some((prefix) => path.startsWith(prefix));
const specTopic = (path: string) => path.startsWith(`${SPECS}/`) && /\/(?:spec|plan)\.md$/.test(path) ? posix.dirname(path) : null;

function isProductPath(path: string): boolean {
  if (PRODUCT_ENTRYPOINTS.includes(path)) return true;
  if (!PRODUCT_FOLDERS.some((prefix) => path.startsWith(prefix))) return false;
  if (/\/(?:test|tests|__tests__|e2e)\/|\.(?:test|spec)\.[^/]+$/.test(path)) return false;
  // Most Markdown is development documentation. These documents ship with the agent.
  if (/\.md$/i.test(path)) return /^packages\/bonzaiwork-(?:harness\/harness|brains\/templates)\//.test(path);
  return true;
}

function readIfPresent<T>(root: string, path: string, read: (file: string) => T): T | null {
  try { return read(join(root, path)); }
  catch (error) {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) return null;
    throw error;
  }
}

/** Net changes to product or spec files, including staged content if it differs
 * from the working file. Normalize states with the same change (e.g. git add). */
function specSnapshot(root: string, start: string, changes: Change[]): Record<string, string> {
  const relevant = (path: string) => isProductPath(path) || specTopic(path) !== null;
  const inTree = new Set(changes.map(({ path }) => path).filter(relevant));
  const staged = new Map<string, string>();
  const raw = nulPaths(git(root, ["diff", "--cached", "--raw", "--no-abbrev", "--no-renames", "-z", start, "--"]));
  for (let index = 0; index < raw.length; index += 2) {
    const path = raw[index + 1];
    if (!path || !relevant(path)) continue;
    const [, newMode, , oid] = raw[index].split(" ");
    staged.set(path, newMode === "000000" ? "deleted" : `${newMode}:${oid}`);
  }
  return Object.fromEntries([...new Set([...inTree, ...staged.keys()])].sort().map((path) => {
    const work = !inTree.has(path) ? "baseline" : readIfPresent(root, path, (file) => {
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) return `120000:${git(root, ["hash-object", "--stdin"], readlinkSync(file, { encoding: "buffer" }))}`;
      if (!stat.isFile()) return "not-a-file";
      return `${stat.mode & 0o111 ? "100755" : "100644"}:${git(root, ["hash-object", "--no-filters", "--", path])}`;
    }) ?? "deleted";
    const index = staged.get(path);
    return [path, index === undefined || index === work ? work : `${work}\0${index}`];
  }));
}

function listedPaths(paths: string[]): string {
  const listed = paths.slice(0, MAX_LISTED).map((path) => `- ${path}`).join("\n");
  return paths.length > MAX_LISTED ? `${listed}\n- … en nog ${paths.length - MAX_LISTED}` : listed;
}

function specReviewRequests(root: string, state: State, snapshot: Record<string, string>): string[] {
  // An already-running session may not have run the new SessionStart code.
  const baseline = state.specsAtStart ?? {};
  const paths = [...new Set([...Object.keys(snapshot), ...Object.keys(baseline)])]
    .filter((path) => snapshot[path] !== baseline[path]).sort();
  const product = paths.filter(isProductPath);
  const topics = new Set(paths.flatMap((path) => {
    const topic = specTopic(path);
    return topic ? [topic] : [];
  }));
  const missing = [...topics].flatMap((topic) => {
    const pair = ["spec.md", "plan.md"].map((name) => `${topic}/${name}`);
    const absent = pair.filter((path) => !readIfPresent(root, path, (file) => lstatSync(file).isFile()));
    return absent.length === 1 ? absent : [];
  });
  const reasons: string[] = [];
  const fingerprint = product.length ? hash(JSON.stringify(product.map((path) => [path, snapshot[path]]))) : null;
  if (fingerprint && fingerprint !== state.specsReviewed) {
    reasons.push([
      "BonzaiWork product specs: this session changed product files:",
      listedPaths(product),
      "",
      "Before finishing, follow the spec-driven development section of AGENTS.md. Update or link the relevant spec.md and plan.md under docs/bonzaiwork/specs/. If the existing documents still cover the change, say which ones and why. Report the runnable acceptance or regression evidence and any failed, skipped or blocked criteria. If a criterion cannot be met, raise it for a decision instead of changing it to match the code. Do not commit.",
    ].join("\n"));
  }
  state.specsReviewed = fingerprint;
  const missingFingerprint = missing.length ? hash(JSON.stringify(missing)) : null;
  if (missingFingerprint && missingFingerprint !== state.missingSpecsReviewed) {
    reasons.push(`BonzaiWork product specs: these edited topics are missing a companion file:\n${listedPaths(missing)}`);
  }
  state.missingSpecsReviewed = missingFingerprint;
  return reasons;
}

/** The model of the session, from its transcript; the actor in `generated.by`. */
async function sessionModel(transcript: string | undefined): Promise<string> {
  const text = transcript ? await readFile(transcript, "utf8").catch(() => "") : "";
  const models = [...text.matchAll(/"model"\s*:\s*"(claude-[^"]+)"/g)].map((match) => match[1]);
  return models.at(-1) ?? "claude-code";
}

/** appendLog keeps every line; a session that edits a concept twice should log it once per day. */
function dedupeLog(text: string): string {
  const seen = new Set<string>();
  return text.split("\n").filter((line) => {
    if (/^##\s/.test(line)) { seen.clear(); return true; }
    if (!line.startsWith("* ")) return true;
    if (seen.has(line)) return false;
    seen.add(line);
    return true;
  }).join("\n");
}

async function maintain(root: string, state: State, changes: Change[], input: HookInput): Promise<{ problems: string[]; written: string[] }> {
  const okf = await import("../../packages/bonzaiwork-brains/src/okf.ts");
  const kb = join(root, KB);
  const prefix = `${KB}/`;
  const pending: Array<{ path: string; status: Change["status"]; digest: string }> = [];
  for (const change of changes) {
    if (!change.path.startsWith(prefix)) continue;
    const path = change.path.slice(prefix.length);
    if (!okf.isConceptPath(path)) continue;
    const text = await readFile(join(kb, path), "utf8").catch(() => null);
    const digest = text === null ? "deleted" : hash(text);
    if (state.processed[path] === digest) continue;
    pending.push({ path, status: text === null ? "D" : change.status, digest });
  }
  const problems: string[] = [];
  const written: string[] = [];
  if (pending.length) {
    const branch = tryGit(root, ["branch", "--show-current"]) || "detached HEAD";
    const plan = await okf.planKnowledge({
      root: kb,
      staged: pending.map(({ path, status }) => ({ path, status })),
      by: await sessionModel(input.transcript_path),
      at: new Date().toISOString(),
      note: `sessie op ${branch}`,
      existed: async (path) => tryGit(root, ["cat-file", "-e", `${state.start}:${KB}/${path}`]) !== null,
    });
    for (const path of plan.restore) problems.push(`${path}: references/ is immutable; add a new source instead of changing this one`);
    for (const { path, problem, line } of plan.invalid) problems.push(`${path}: not OKF-conformant (${problem}${line ? `, line ${line}` : ""})`);
    for (const [path, content] of plan.write) {
      await writeFile(join(kb, path), path.endsWith("log.md") ? dedupeLog(content) : content);
      written.push(path);
    }
    if (!plan.invalid.length) {
      for (const { path } of pending) {
        const text = await readFile(join(kb, path), "utf8").catch(() => null);
        state.processed[path] = text === null ? "deleted" : hash(text);
      }
    }
  }
  const { checkKnowledgeBase } = await import("./kennisbank.ts");
  const result = await checkKnowledgeBase({ write: true });
  return { problems: [...new Set([...problems, ...result.problems])], written: [...new Set([...written, ...result.written])] };
}

function fingerprint(root: string, start: string, paths: string[], untracked: string[]): string {
  const diff = tryGit(root, ["diff", "--no-ext-diff", "--no-textconv", start, "--", ...paths]) ?? "";
  const hashes = untracked.filter((path) => paths.includes(path))
    .map((path) => `${path}\n${tryGit(root, ["hash-object", "--no-filters", "--", path]) ?? ""}`);
  return hash([diff, ...hashes].join("\n"));
}

function reviewRequest(paths: string[]): string {
  return [
    "Kennisbank BonzaiWork: deze sessie veranderde BonzaiWork-bestanden:",
    listedPaths(paths),
    "",
    "Kijk vóór je afrondt of de kennisbank (docs/bonzaiwork/kennisbank/) moet meegaan. Let ook op wat in dit gesprek besloten is, niet alleen op de diff:",
    "- Een besluit genomen of een eerder besluit veranderd? Voeg een Decision toe of werk hem bij (sjabloon: _templates/besluit.md; een vervangen besluit wordt status: deprecated met een link naar de opvolger).",
    "- Een onderdeel anders gaan werken, verplaatst of nieuw? Werk het System-concept in knowledge/architectuur/ bij.",
    "- Volg _meta/schema.md: bronnen in `sources` met voetnoten. Een bron kan ook een codebestand of een plan in docs/bonzaiwork/ zijn.",
    "- log.md, `generated` en index.md doet deze hook zelf; niet met de hand aanpassen. Niet committen.",
    "Valt er niets vast te leggen (een bugfix of polish zonder nieuwe keuze), zeg dat dan in één zin en rond af.",
  ].join("\n");
}

async function main() {
  const mode = process.argv[2];
  const input = await readInput();
  const root = tryGit(input.cwd ?? process.cwd(), ["rev-parse", "--show-toplevel"]);
  if (!root || (!existsSync(join(root, KB, "knowledge")) && !existsSync(join(root, SPECS)))) return;
  const head = tryGit(root, ["rev-parse", "HEAD"]);
  if (!head) return;
  const dir = resolve(root, git(root, ["rev-parse", "--git-path", "bonzaiwork-kennisbank"]));
  const file = join(dir, `${(input.session_id ?? "zonder-sessie").replace(/[^A-Za-z0-9_-]/g, "_")}.json`);
  await mkdir(dir, { recursive: true });
  const state = await loadState(file, head);
  const untracked = untrackedPaths(root);
  const changes = changesSince(root, state.start, untracked);
  const messages: string[] = [];
  const specSnapshotFailed = "BonzaiWork: could not check the product spec. Review the spec, plan and test evidence manually.";

  if (mode === "session-start") {
    // Work already present at session start is the baseline, not new work.
    try { state.specsAtStart ??= specSnapshot(root, state.start, changes); }
    catch { messages.push(specSnapshotFailed); }
    for (const change of changes) {
      if (!change.path.startsWith(`${KB}/knowledge/`) || !change.path.endsWith(".md")) continue;
      const path = change.path.slice(KB.length + 1);
      const text = await readFile(join(root, change.path), "utf8").catch(() => null);
      state.processed[path] ??= text === null ? "deleted" : hash(text);
    }
    await writeFile(file, JSON.stringify(state));
    if (messages.length) output({ systemMessage: messages.join("\n") });
    return;
  }
  if (mode !== "stop") throw new Error(`unknown mode ${mode ?? "(none)"}; use session-start or stop`);

  const reasons: string[] = [];
  if (!input.stop_hook_active) {
    try { reasons.push(...specReviewRequests(root, state, specSnapshot(root, state.start, changes))); }
    catch { messages.push(specSnapshotFailed); }
  }
  let maintenance: { problems: string[]; written: string[] } | null = null;
  try {
    if (existsSync(join(root, KB, "knowledge"))) maintenance = await maintain(root, state, changes, input);
  } catch (error) {
    messages.push(`Kennisbank-hook kon de kennisbank niet bijwerken (${error instanceof Error ? error.message : String(error)}). Draai \`pnpm install --filter @bonzaiwork/brains...\` en \`bun scripts/bonzaiwork/kennisbank.ts --write\`.`);
  }
  if (maintenance) {
    if (maintenance.problems.length && state.problemBlocks < MAX_PROBLEM_BLOCKS) {
      state.problemBlocks += 1;
      reasons.push(`Kennisbank BonzaiWork: de controle vond ${maintenance.problems.length} probleem/problemen. Los ze op (zie docs/bonzaiwork/kennisbank/_meta/schema.md):\n${maintenance.problems.slice(0, 20).map((line) => `- ${line}`).join("\n")}`);
    }
    const watched = [...new Set(changes.map((change) => change.path).filter(isWatched))].sort();
    if (watched.length) {
      const current = fingerprint(root, state.start, watched, untracked);
      if (current !== state.reviewed) {
        state.reviewed = current;
        reasons.push(reviewRequest(watched));
      }
    }
    if (!reasons.length && maintenance.written.length) messages.push(`Kennisbank bijgewerkt: ${maintenance.written.map((path) => path.replace(/^knowledge\//, "")).join(", ")}`);
  }
  await writeFile(file, JSON.stringify(state));

  if (reasons.length || messages.length) output({
    ...(reasons.length ? { decision: "block", reason: reasons.join("\n\n") } : {}),
    ...(messages.length ? { systemMessage: messages.join("\n") } : {}),
  });
}

main().catch((error: unknown) => {
  output({ systemMessage: `Kennisbank-hook overgeslagen: ${error instanceof Error ? error.message : String(error)}` });
});
