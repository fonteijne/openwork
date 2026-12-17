# HARNESS — portable shared-brain workflows

`MAP.md` selects a runtime-independent procedure. Runtime adapters may point here; they must not duplicate procedures.

## Boundaries

- Read only the files required by the selected workflow.
- The shared repository is visible to all its members. Keep personal or unapproved data out; do not treat shared `00 Inbox/` as private. Prefer distinct contribution files over concurrent edits to a shared stream.
- Preserve provenance and leave inspectable file paths and evidence links.
- A workflow may propose promotion, acceptance, deletion, or publication; it must name the human approval gate before acting.
- Verify changes using checks independent of the action. Structural validation does not prove truth, consent, or authorization.
- Fail loudly when owner, scope, evidence, or route is unresolved. Never silently route to a shared fallback.
- Sharing is on request: a member chooses what goes and confirms it, and it is sent straight to the default branch. Reconcile conflicts explicitly; never last-write-wins. The AI does not run git.

Read `MAP.md` to select an available route. For changes to the system itself, read `../ARCHITECTURE.md` and the Registry before changing schema-dependent workflows, templates, or tests.
