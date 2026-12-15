import type { Author, BrainSync } from "./sync.ts";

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
export type TeamActionProblem = "secret" | "hidden_characters" | "too_large" | "unsafe_path" | "other";
export type TeamActionResult =
  | { ok: true; commit: string }
  | { ok: false; reason: "changed" | "offline" | "author_missing" | "no_layer" | "read_only" | "no_access" | "refused" | "failed";
      problem: TeamActionProblem | null; path: string | null; line: number | null };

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

export function createTeamActions(host: TeamActionsHost): { shareToTeam(projectId: string, action: TeamAction): Promise<TeamActionResult> } {
  return {
    // Ronde 1: the entry stands, the work not yet; nothing goes to the team.
    async shareToTeam(projectId, action) {
      host.log("info", "team action not built yet", { project: projectId, kind: action.kind });
      return { ok: false, reason: "failed", problem: null, path: null, line: null };
    },
  };
}
