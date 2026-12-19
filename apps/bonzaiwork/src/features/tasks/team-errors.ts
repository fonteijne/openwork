import { useBrainAuthor } from "~/backend/queries";
import { BackendError } from "~/backend/types";
import { reportFailure } from "~/components/ui/failure";
import { copy } from "~/copy";
import { pick } from "~/lib/pick";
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

/** Why a tick did not go, said the way the user went (K4); `text` where no row shows the to-do. */
export function tickFailureText(error: unknown, done: boolean, text: string | null): string {
  if (isTodoChanged(error) && text !== null) return copy.team.tick.changed(text, done);
  const cause = error instanceof BackendError ? pick<string>(copy.team.tick.causes, error.code) : null;
  return cause ? copy.team.tick.failed(done, cause, text) : teamErrorText(error);
}

const has = (codes: ReadonlySet<string>, error: unknown) => error instanceof BackendError && codes.has(error.code);

/** Codes where the team's filter refused the text: the agent can change the to-do (A59). */
const TEXT_REFUSALS: ReadonlySet<string> = new Set(["refused_secret", "refused_hidden_characters", "refused_content", "refused"]);
/** Codes where a line cannot go to the team as it is: the share dialog says why and offers to change it (A60). */
const LINE_REFUSALS: ReadonlySet<string> = new Set([...TEXT_REFUSALS, "refused_too_long", "not_in_list", "not_open", "no_layer"]);
/** Codes after which trying again can help (A62). */
const RETRYABLE: ReadonlySet<string> = new Set(["offline", "share_failed"]);

export const isTextRefusal = (error: unknown): boolean => has(TEXT_REFUSALS, error);
export const isLineRefusal = (error: unknown): boolean => has(LINE_REFUSALS, error);
export const isRetryable = (error: unknown): boolean => has(RETRYABLE, error);

/** The failure as a toast, with "Opnieuw proberen" when trying again can help (A62). */
export function teamErrorToast(error: unknown, action: TeamAction, again?: () => void): void {
  // No name for the team yet: a lock with the way to fill it in, not a failure (C5; slotronde, review-2 rij 9).
  if (error instanceof BackendError && error.code === "author_missing" && action === "share") {
    reportFailure(copy.team.share.authorMissing, { action: { label: copy.team.authorAction, onClick: fillInAuthor }, blocked: true });
    return;
  }
  reportFailure(teamErrorText(error, action), { action: isRetryable(error) && again ? { label: copy.team.retry, onClick: again } : undefined });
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
