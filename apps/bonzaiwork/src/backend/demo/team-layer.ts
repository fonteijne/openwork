import { TEAM_ACTION_TITLES, teamActionError, type TeamActionFailure, type TeamActionKind, type TeamActionProblem } from "@bonzaiwork/policy";

import { copy } from "~/copy";

import { serverError } from "../errors";
import { BackendError, type BrainHistoryEntry } from "../types";

/**
 * What the demo plays of the server's team actions without a card (fase 6, D1): the fixed titles of
 * their entries in the shared history (T6), the own history of a project (H1), putting a note of the
 * team back (H3) and the switches that make a team action fail.
 *
 * `?taak=` makes ticking a to-do of the team and sharing an own to-do fail: `veranderd`, `offline`,
 * `geen-auteur`, `geweigerd` (something like a password), `geen-laag`.
 * `?terugzetten=` makes putting a note of the team back fail: `veranderd`, `offline`; with `weghalen` the history does not say what a change made, so only the change that made the note is refused.
 */

type TeamErrorCode = keyof typeof copy.team.errors;

const isTeamErrorCode = (code: string): code is TeamErrorCode => Object.hasOwn(copy.team.errors, code);

/**
 * A team action that did not go, as the server answers it: status and code from the one table of the server
 * (`teamActionError` in `@bonzaiwork/policy`), in the app's own sentence.
 */
export function teamFailure(reason: Exclude<TeamActionFailure["reason"], "changed" | "already">, problem: TeamActionProblem | null = null): BackendError {
  // `changed` and `already` are each route's own codes: those go through `teamError`.
  const { status, code } = teamActionError({ ok: false, reason, problem, path: null, line: null }, { changed: "todo_changed", already: "todo_changed" });
  return new BackendError(code, isTeamErrorCode(code) ? copy.team.errors[code] : copy.errors.server.refused(status), status);
}

/** A route's own answer (a changed to-do or note, a commit that is not there): 409, and 404 for a commit not found. */
export function teamError(code: TeamErrorCode): BackendError {
  return new BackendError(code, copy.team.errors[code], code === "commit_not_found" ? 404 : 409);
}

/** Nothing goes to the team without a name: the server's general code, with its sentence there. */
export function authorMissingError(): BackendError {
  return serverError("author_missing", 409);
}

/**
 * `inPreview`: the share's preview refuses it already, as the server does with a refusal of the line (G94: one set of
 * rules for both); the other switches fail the share itself.
 */
const TODO_SWITCH: Record<string, { error: () => BackendError; inPreview: boolean }> = {
  veranderd: { error: () => teamError("todo_changed"), inPreview: false },
  offline: { error: () => teamFailure("offline"), inPreview: false },
  "geen-auteur": { error: authorMissingError, inPreview: false },
  geweigerd: { error: () => teamFailure("refused", "secret"), inPreview: true },
  "geen-laag": { error: () => teamFailure("no_layer"), inPreview: false },
};

const RESTORE_SWITCH: Record<string, () => BackendError> = {
  veranderd: () => teamError("note_changed"),
  offline: () => teamFailure("offline"),
};

/** The failure `?taak=` asks for, or null; `step` "preview" only the ones the preview of a share gives already. */
export function todoSwitchError(search: string, step: "preview" | "act" = "act"): BackendError | null {
  const found = TODO_SWITCH[new URLSearchParams(search).get("taak") ?? ""];
  return found && (step === "act" || found.inPreview) ? found.error() : null;
}

/** The failure `?terugzetten=` asks for, or null. */
export function restoreSwitchError(search: string): BackendError | null {
  return RESTORE_SWITCH[new URLSearchParams(search).get("terugzetten") ?? ""]?.() ?? null;
}

/**
 * One entry in the shared history for a team action of the user: the fixed title, one path, `mine`. `made`: the
 * path was not at the team before this change, so it is in `created`, as the server says it (K5).
 */
export function teamActionEntry(kind: TeamActionKind, path: string, author: string, at: number, made: boolean): BrainHistoryEntry {
  return { commit: Math.random().toString(16).slice(2, 9).padEnd(7, "0"), author, at, title: TEAM_ACTION_TITLES[kind], chatId: null, files: [path], created: made ? [path] : [], mine: true, kind };
}

/**
 * A project's own history (H1): the entries of Mijn agent that touched its werkmap (`folder`, such as
 * "10 Projects/Offertes 2026"), with only the files under it.
 */
export function ownHistory(personal: readonly BrainHistoryEntry[], folder: string): BrainHistoryEntry[] {
  const prefix = `${folder}/`;
  return personal.flatMap((entry) => {
    const files = entry.files.filter((file) => file.startsWith(prefix));
    return files.length ? [{ ...entry, files }] : [];
  });
}

/**
 * Whether one note of the team can go back to its version before `commit` (H3, A3): the change must be
 * in the history, and nothing may have come for that note after `seen`, the top entry the app showed.
 */
export function restoreRefusal(history: readonly BrainHistoryEntry[], input: { commit: string; path: string; seen: string }): BackendError | null {
  const target = history.find((entry) => entry.commit === input.commit);
  if (!target || !target.files.includes(input.path)) return teamError("commit_not_found");
  const seen = history.findIndex((entry) => entry.commit === input.seen);
  if (seen < 0 || history.slice(0, seen).some((entry) => entry.files.includes(input.path))) return teamError("note_changed");
  // Like the server: a change that made the note cannot be undone, as that would remove it (A36).
  if (target.created.includes(input.path)) return teamError("would_remove");
  return null;
}
