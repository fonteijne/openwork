import { useBrainAuthor } from "~/backend/queries";
import { BackendError } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { pick } from "~/copy/problems";
import { errorText } from "~/lib/errors";
import { navigate } from "~/lib/router";

type TeamErrorCode = keyof typeof copy.team.errors;

/** What the user did when a team action did not go ahead: each says so in its own words (A62, W10). */
export type TeamAction = keyof typeof copy.team.refused;

const isTeamErrorCode = (code: string): code is TeamErrorCode => Object.hasOwn(copy.team.errors, code);

/**
 * The app's own sentence for an answer of a team action (afvinken, delen, terugzetten) that did not go
 * ahead: one per code and per action, the same for the demo and a real server (C6). Any other failure
 * keeps its own sentence.
 */
export function teamErrorText(error: unknown, action?: TeamAction): string {
  if (!(error instanceof BackendError)) return errorText(error);
  const own = action ? pick<string>(copy.team.refused[action], error.code) : null;
  if (own) return own;
  if (isTeamErrorCode(error.code)) return copy.team.errors[error.code];
  return errorText(error);
}

/** The failure as a toast, with "Opnieuw proberen" when trying again can help (A62). */
export function teamErrorToast(error: unknown, action: TeamAction, again?: () => void): void {
  const retryable = error instanceof BackendError && copy.team.retryable.includes(error.code);
  toast(teamErrorText(error, action), { tone: "error", action: retryable && again ? { label: copy.team.retry, onClick: again } : undefined });
}

/** The team's list changed under the click: the app reads it again (uitwerking §5). */
export function isTodoChanged(error: unknown): boolean {
  return error instanceof BackendError && error.code === "todo_changed";
}

/** After a tick of the team: the to-do changed or is gone, so what the list shows is old (B3). */
export function isListStale(error: unknown): boolean {
  return error instanceof BackendError && (error.code === "todo_changed" || error.code === "todo_not_found");
}

/** The note changed at the team since the user looked (A35). */
export function isNoteChanged(error: unknown): boolean {
  return error instanceof BackendError && error.code === "note_changed";
}

const fillInAuthor = () => navigate({ name: "settings", group: "breinen" });

/**
 * No name and e-mail for the team yet (A37), known before the click, and the way to fill them in: one for every
 * place that sends to the team without a card (afvinken, delen, terugzetten). Shown with `copy.team.authorFirst`
 * and `copy.team.authorAction`.
 */
export function useAuthorMissing(): { missing: boolean; fillIn: () => void } {
  const author = useBrainAuthor();
  return { missing: author.data !== undefined && author.data.author === null, fillIn: fillInAuthor };
}
