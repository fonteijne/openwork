import type { TEAM_ACTION_TITLES } from "./team-action-titles.ts";

/**
 * An action on a project's shared layer without a card (delen-op-verzoek fase 6): a to-do ticked or opened again, an own
 * to-do shared, a note restored. One place for the brains (`@bonzaiwork/brains`, team-action.ts, which runs it) and
 * Vandaag (`@bonzaiwork/today`, which asks for it), since both depend on this package (G95).
 */
export type TeamActionKind = keyof typeof TEAM_ACTION_TITLES;

/**
 * Why an action writes nothing on the team's text as it is now: `changed` (the line or note is not what it was),
 * `already` (it is already so), `content` (what it would write is not read as it should be: a to-do in an open code
 * block).
 */
export type TeamActionSkip = { skip: "changed" | "already" | "content" };

export type TeamAction = {
  kind: TeamActionKind;
  /** Path in the shared layer, with "/". */
  path: string;
  /**
   * Makes the new text from the team's text now (null: the file is not there). Server code, pure and synchronous.
   * Called again on every re-read. A skip: nothing is written, and the result says why.
   */
  apply(current: string | null): string | TeamActionSkip;
};

export type TeamActionProblem = "secret" | "hidden_characters" | "too_large" | "unsafe_path" | "content" | "other";

/** An action that did not go, and why; `already` is an action that had nothing to do. */
export type TeamActionFailure = {
  ok: false;
  reason: "changed" | "already" | "offline" | "author_missing" | "no_layer" | "read_only" | "no_access" | "refused" | "failed";
  problem: TeamActionProblem | null;
  path: string | null;
  line: number | null;
};

export type TeamActionResult = { ok: true; commit: string } | TeamActionFailure;

/** What the rules say of an action before it goes (G94): it may go now, or the refusal it would get. */
export type TeamActionCheck = { ok: true } | TeamActionFailure;

/**
 * What an action that did not go is for a route (uitwerking §2, "Foutcodes van het delen"), the one table for the brains'
 * routes and Vandaag: the status and the code. `changed` and `already` are the route's own codes.
 */
export function teamActionError(result: TeamActionFailure, own: { changed: string; already: string }): { status: number; code: string } {
  switch (result.reason) {
    case "changed": return { status: 409, code: own.changed };
    case "already": return { status: 409, code: own.already };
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
