import { BackendError } from "~/backend/types";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";

type TeamErrorCode = keyof typeof copy.team.errors;

const isTeamErrorCode = (code: string): code is TeamErrorCode => Object.hasOwn(copy.team.errors, code);

/**
 * The app's own sentence for an answer of a team action (afvinken, delen, terugzetten) that did not go
 * ahead: one per code, the same for the demo and a real server (C6). Any other failure keeps its own
 * sentence.
 */
export function teamErrorText(error: unknown): string {
  if (error instanceof BackendError && isTeamErrorCode(error.code)) return copy.team.errors[error.code];
  return errorText(error);
}

/** The team's list changed under the click: the app reads it again (uitwerking §5). */
export function isTodoChanged(error: unknown): boolean {
  return error instanceof BackendError && error.code === "todo_changed";
}

/** After a tick of the team: the to-do changed or is gone, so what the list shows is old (B3). */
export function isListStale(error: unknown): boolean {
  return error instanceof BackendError && (error.code === "todo_changed" || error.code === "todo_not_found");
}
