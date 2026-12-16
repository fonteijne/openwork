import { TEAM_ACTION_TITLES } from "@bonzaiwork/policy";

import { notesProblems, sharedPathRefusal, type CheckedNote, type NoteProblem, type ShareProblem } from "./share.ts";
import type { Author, BrainSync, TeamPath } from "./sync.ts";

/**
 * Delen op verzoek, fase 6: the one way to a project's shared layer without a card (`shareToTeam`, kaart van
 * fase 5, D15). A to-do ticked or opened again, an own to-do shared, a note restored: the caller names only the
 * kind of action, the path and `apply`, which is server code; no text from a request goes to the team, and the
 * title of the commit is fixed per kind (`TEAM_ACTION_TITLES`, T6). Vandaag has the same types a second time
 * (packages/bonzaiwork-today/src/hooks.ts); the typecheck of packages/bonzaiwork-server-hooks holds them together.
 */
export type TeamActionKind = "todo_done" | "todo_open" | "todo_shared" | "note_restored";
export type TeamAction = {
  kind: TeamActionKind;
  /** Path in the shared layer, with "/". */
  path: string;
  /**
   * Makes the new text from the team's text now (null: the file is not there). Server code, pure and synchronous.
   * Called again on every re-read. null back: nothing to do (the line is gone, it is already so) → "changed".
   */
  apply(current: string | null): string | null;
};
export type TeamActionProblem = "secret" | "hidden_characters" | "too_large" | "unsafe_path" | "content" | "other";
export type TeamActionResult =
  | { ok: true; commit: string }
  | { ok: false; reason: "changed" | "offline" | "author_missing" | "no_layer" | "read_only" | "no_access" | "refused" | "failed";
      problem: TeamActionProblem | null; path: string | null; line: number | null };

/** What the rules say of an action before it goes (G94): it may go now, or the refusal it would get. */
export type TeamActionCheck = { ok: true } | Extract<TeamActionResult, { ok: false }>;

type Log = (level: "info" | "warn" | "error", message: string, fields?: Record<string, unknown>) => void;

export type TeamActionsHost = {
  /** The shared layer of a project (kind `project`) while it is active, or null. */
  layer(projectId: string): BrainSync | null;
  /** `registry.author`: the name and e-mail the user set, never a guess (T6). */
  author(): Author | null;
  readOnly(): boolean;
  /** `access.refresh`: brings the layer up to date when that can be done in a few seconds (≤3 s). */
  refresh(projectId: string): Promise<void>;
  log: Log;
};

/** How often an action reads the team's text again and applies itself again when the team changed the file (A2). */
export const TEAM_ACTION_ATTEMPTS = 3;

type Failure = Extract<TeamActionResult, { ok: false }>;
const failure = (reason: Failure["reason"], problem: TeamActionProblem | null = null, path: string | null = null, line: number | null = null): Failure => ({ ok: false, reason, problem, path, line });

/** A problem of `sendToTeam` as the problem of an action: the four the app names, anything else `other`. */
const problemOf = (problem: ShareProblem): TeamActionProblem =>
  problem === "secret" || problem === "hidden_characters" || problem === "too_large" || problem === "unsafe_path" ? problem : "other";

/**
 * What the rules of the notes found in what an action would write, as the app hears it (M3): an invisible sign or
 * whitespace the user cannot see is `hidden_characters` with its line, code for Obsidian is `content`, a key in a path
 * is a secret without saying where.
 */
function refusalOf(problem: NoteProblem): Failure {
  switch (problem.problem) {
    case "hidden_characters":
    case "whitespace": return failure("refused", "hidden_characters", problem.path, problem.line);
    case "secret": return failure("refused", "secret", problem.path, problem.line);
    case "obsidian": return failure("refused", "content", problem.path);
    case "too_large": return failure("refused", "too_large", problem.path);
    case "total": return failure("refused", "too_large");
    case "unsafe_path": return problem.refusal === "secret" ? failure("refused", "secret") : failure("refused", "unsafe_path", problem.path);
    case "spelling": return failure("refused", "unsafe_path", problem.path);
  }
}

/** What an action would write on the team's text now, once the rules allow it. */
type Planned = { team: TeamPath; content: string; scope: NonNullable<CheckedNote["scope"]> };

/**
 * The one place for what an action would write and whether the rules allow it, for sharing and for its preview (G94):
 * what the team has at the path (`teamBase`), the path rule, `apply` on the team's text, and the rules of the notes
 * (`notesProblems`) on what would be written.
 */
async function plan(layer: BrainSync, action: TeamAction): Promise<Planned | Failure> {
  const path = action.path;
  const [team] = await layer.teamBase([path]) ?? [];
  if (!team) return failure("failed");
  if (team.refusal) return failure("refused", team.refusal.kind === "too_large" ? "too_large" : "unsafe_path", path);
  if (sharedPathRefusal(path, team.base !== null)) return failure("refused", "unsafe_path", path);
  const content = action.apply(team.previous);
  if (content === null) return failure("changed");
  // Only what the action adds or changes; restoring brings the whole old version back (M3).
  const scope = action.kind === "note_restored" ? "restore" : "changes";
  const [problem] = notesProblems([{ path, content, team: team.previous, merged: false, scope }]);
  return problem ? refusalOf(problem) : { team, content, scope };
}

/**
 * `shareToTeam` (uitwerking §1): only the existing building blocks, in this order: read-only, the author (nothing goes
 * without one), the layer, bring it up to date, then at most three times: what the action would write and whether the
 * rules allow it (`plan`), and `sendToTeam` with exactly that one note as a plain change (`appends: false`, A2): an
 * action never merges. The team changed the file meanwhile (`conflict`): read again and apply again. Offline is an
 * answer, never a queue (T7): nothing goes into the share proposals and nothing into `Niet gedeeld/`; `sendToTeam`
 * leaves the clone as the team's. `checkToTeam` (G94): `plan` once on the layer as it is, without sending, so that a
 * preview refuses what sharing would refuse, before the click.
 */
export function createTeamActions(host: TeamActionsHost): {
  shareToTeam(projectId: string, action: TeamAction): Promise<TeamActionResult>;
  checkToTeam(projectId: string, action: TeamAction): Promise<TeamActionCheck>;
} {
  return {
    async checkToTeam(projectId, action) {
      const layer = host.layer(projectId);
      if (!layer) return failure("no_layer");
      const planned = await plan(layer, action);
      if ("ok" in planned) {
        if (planned.reason === "refused") host.log("info", "team action refused by the share rules before it went", { project: projectId, kind: action.kind, problem: planned.problem });
        return planned;
      }
      return { ok: true };
    },
    async shareToTeam(projectId, action) {
      if (host.readOnly()) return failure("read_only");
      const author = host.author();
      if (!author) return failure("author_missing");
      if (!host.layer(projectId)) return failure("no_layer");
      await host.refresh(projectId);
      const message = `${TEAM_ACTION_TITLES[action.kind]}\n\nGedeeld via BonzaiWork\n`;
      const path = action.path;
      // The commits sent in this call without an answer (B7): one that did arrive is the outcome, not a conflict.
      const sent: string[] = [];
      for (let attempt = 0; attempt < TEAM_ACTION_ATTEMPTS; attempt += 1) {
        const layer = host.layer(projectId);
        if (!layer) return failure("no_layer");
        const planned = await plan(layer, action);
        if ("ok" in planned) {
          if (planned.reason === "refused") host.log("info", "team action refused by the share rules", { project: projectId, kind: action.kind, problem: planned.problem });
          return planned;
        }
        const { team, content, scope } = planned;
        const result = await layer.sendToTeam({
          notes: [{ path, content, base: team.base, appends: false, scope }], message, author, sent, sending: (commit) => { sent.push(commit); },
        });
        if (result.state === "shared") {
          host.log("info", "team action shared", { project: projectId, kind: action.kind });
          return { ok: true, commit: result.commit };
        }
        if (result.state === "waiting") return failure("offline");
        if (result.state === "conflict") continue;
        host.log("warn", "team action not shared", { project: projectId, kind: action.kind, problem: result.problem });
        if (result.problem === "read_only" || result.problem === "no_access") return failure(result.problem);
        const refused = problemOf(result.problem);
        return refused === "other" ? failure("failed") : failure("refused", refused, result.path, result.line);
      }
      host.log("info", "team action gave up: the team changed the file every time", { project: projectId, kind: action.kind, attempts: TEAM_ACTION_ATTEMPTS });
      return failure("changed");
    },
  };
}

/**
 * What an action's result is for a route (uitwerking §2, "Foutcodes van het delen"); `changed` is the route's own code.
 * The same table stands for Vandaag in packages/bonzaiwork-today/src/service.ts (`shareFailure`); change both together.
 */
export function teamActionError(result: Failure, changed: string): { status: number; code: string } {
  switch (result.reason) {
    case "changed": return { status: 409, code: changed };
    case "offline": return { status: 503, code: "offline" };
    case "author_missing": return { status: 409, code: "author_missing" };
    case "no_layer": return { status: 409, code: "no_layer" };
    case "read_only": return { status: 403, code: "read_only" };
    case "no_access": return { status: 403, code: "no_access" };
    case "refused": {
      const code = result.problem === "secret" ? "refused_secret"
        : result.problem === "hidden_characters" ? "refused_hidden_characters"
          : result.problem === "too_large" ? "refused_too_large"
            : result.problem === "unsafe_path" ? "refused_path"
              : result.problem === "content" ? "refused_content" : "refused";
      return { status: 409, code };
    }
    case "failed": return { status: 502, code: "share_failed" };
  }
}
