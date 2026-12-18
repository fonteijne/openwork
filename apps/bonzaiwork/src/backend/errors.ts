import { copy } from "~/copy";
import { pick } from "~/lib/pick";

import { BackendError } from "./types";

/** The codes of a table whose entry is a plain sentence (not one with a number, like `refused`). */
type SentenceCode<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];

/** Codes whose sentence belongs to a screen: the server sends only the code (the project model, fase 3), the demo the same. */
const SCREEN_SENTENCES = {
  invalid_name: copy.newProject.nameInvalid,
  name_too_long: copy.newProject.nameTooLong,
  project_exists: copy.newProject.nameTaken,
  personal_missing: copy.brain.personalMissing,
  already_shared: copy.brain.shared.already,
  not_a_project_folder: copy.brain.shared.notAProjectFolder,
  receive_only: copy.brain.shared.receiveOnly,
  job_not_found: copy.brain.shared.problems.sentences.interrupted,
  proposal_not_found: copy.brain.proposal.gone,
  version_missing: copy.share.errors.changed,
  share_changed: copy.share.errors.changed,
  share_decided: copy.share.errors.decided,
  connection_sign_in_failed: copy.settings.connections.signInFailed,
  connection_sign_in_expired: copy.settings.connections.signInExpired,
  connection_sign_in_unavailable: copy.settings.connections.signInUnavailable,
};

/**
 * The app's own sentence per code (B1.1): the general ones in `copy.errors.server`, the ones that belong to a
 * screen in that screen's copy. The server's sentence (`userMessage`, then `message`) stays on `detail`, for
 * behind "Technical details", and is only shown for a code the app does not know (B1.2). One sentence per code,
 * on every route and in both backends: the sentences of a team action (`copy.team.errors`, said per action in
 * `copy.team.refused`) are not here, because the same code (`read_only`, `offline`, `no_access`) also comes from
 * routes without a team. Those screens read them with `teamErrorText`.
 */
const SENTENCES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(copy.errors.server).flatMap(([code, sentence]) => (typeof sentence === "string" ? [[code, sentence]] : []))),
  ...SCREEN_SENTENCES,
};

/** A code the app has its own sentence for. */
export type KnownCode = SentenceCode<typeof copy.errors.server> | keyof typeof SCREEN_SENTENCES;

/** The app's sentence for a code, or null for a code it does not know. */
export function sentenceFor(code: string | null): string | null {
  return pick(SENTENCES, code);
}

/**
 * A refusal in the app's own words (ui-v3 V3-2): the live and the demo backend give only the code, the status and,
 * for the logs, what they know (`detail`, never shown). The sentence is the one for the code, the same in both.
 */
export function serverError(code: KnownCode, status: number | null = null, detail: string | null = null): BackendError {
  return new BackendError(code, sentenceFor(code) ?? copy.errors.server.refused(status ?? 0), status, detail);
}
