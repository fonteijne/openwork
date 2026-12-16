/**
 * Sentences about a project's shared layer that the server puts in a brain's status or a job, and
 * that the demo gives too (delen-op-verzoek fase 3). One place, because both depend on this package.
 * A sentence only the server gives stays in `@bonzaiwork/brains` (`messages.ts`). Dutch, what
 * happened plus what to do next (DESIGN.md C6), no git words (C3).
 */
export const SHARED_LAYER_MESSAGES = {
  /** Status of a shared layer while there is no connection. */
  offline: "Geen verbinding. De gedeelde laag wordt bijgewerkt zodra je weer online bent.",
  // Why a fetch failed (a job's `error`). The app puts them in a sentence that ends in "Probeer het opnieuw".
  /** No connection (job problem `offline`). */
  fetchOffline: "Er is geen verbinding. Controleer of je online bent.",
  /** The server does not answer (job problem `unreachable`). */
  fetchUnreachable: "De server van dit brein is niet bereikbaar.",
  /** A repository that is no brain of the template (job problem `not_a_brain`). */
  notABrain: "Op deze plek staat geen teambrein. Kies de link van een teambrein, of een lege plek.",
  /** The server of a brain offers another key than the one known (status `host_changed`); the app shows it behind "Technische details". */
  hostChanged: "De server van dit brein meldt zich met een andere sleutel dan eerst. Bijwerken is gestopt tot je de nieuwe vingerafdruk controleert en bevestigt; vraag je beheerder of hij klopt.",
} as const;
