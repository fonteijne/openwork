# HARNESS Map

| Outcome | Status | Task file | CODE | Result |
|---------|--------|-----------|------|--------|
| Capture input | available | `vault/capture.md` | C | Seed in Inbox; meeting/source routed to its project or area, otherwise shared stream, with `captured_from` |
| Process the inbox | available | `vault/triage.md` | O | Every inbox item filed, reactivated, kept with a reason, or proposed for deletion |
| Create a project hub | available | `vault/project-create.md` | O | Project hub plus standard owned folders, indexed once |
| Create an area hub | available | `vault/area-create.md` | O | Area hub plus standard owned folders, indexed once |
| Create a note | available | `vault/note-create.md` | O | Schema-valid note from a template, routed by owner and linked from its hub |
| Update a note | available | `vault/note-update.md` | O/D | Additive, cited change to an existing note |
| Answer from the brain | available | `vault/retrieve.md` | — | Answer with `path:line` citations, trust level and gaps |
| Record or supersede a decision | available | `vault/record-decision.md` | D | Project-local or global ADR with evidence; old ADR marked superseded |
| Weekly review | available | `vault/review.md` | D | Distillation candidates, decision candidates, area health, archive candidates |
| Produce a deliverable | available | `vault/express.md` | E | Draft output registered under `outputs:`; never published without approval |
| Close a session | available | `vault/session-close.md` | C/D | Own session block in the day file, open follow-ups in `taken.md` |
| Health dashboards | planned | — | — | Deferred until outputs exist (bootstrap step 7) |

## Routing rules

Project-first is the default for project-owned work. The Registry resolves canonical destinations: project ownership precedes area context; unresolved owners are errors, never shared-folder fallbacks. Hubs link to canonical evidence/decisions and shared People profiles; they do not duplicate their contents. Internal initiatives are ordinary projects. Daily journals stay in `01 Journal/`; globally reusable resources use `30 Resources/` and `resource_kind`.

1. Select only an `available` route.
2. A `planned` route is not executable. Report it and stop.
3. No matching outcome? Report the missing outcome; do not pick a workflow because it looks related.
4. Validate with `python3 harness/validate.py` (from `HARNESS/`) or `python3 HARNESS/harness/validate.py` (from the brain root).
