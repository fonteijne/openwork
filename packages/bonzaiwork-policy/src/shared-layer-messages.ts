/**
 * Sentences about a project's shared layer that the server puts in a brain's status or a job, and
 * that the app (its demo) shows too (delen-op-verzoek fase 3). One place, because both depend on this
 * package. Dutch, what happened plus what to do next (DESIGN.md C6), no git words (C3).
 */
export const SHARED_LAYER_MESSAGES = {
  /** Status of a shared layer while there is no connection. */
  offline: "Geen verbinding. De gedeelde laag wordt bijgewerkt zodra je weer online bent.",
  /** Status of a shared layer while its server does not answer. */
  unreachable: "De server van dit brein is niet bereikbaar. De gedeelde laag wordt bijgewerkt zodra hij terug is.",
  /** A fetch of a repository that is no brain of the template (job problem `not_a_brain`). */
  notABrain: "Op deze plek staat geen teambrein. Kies de link van een teambrein, of een lege plek.",
} as const;
