# HARNESS Map

Only workflows suitable for a shared project repository are included. Project-specific content and personal session/time-management routines are intentionally absent.

| Outcome | Status | Task file | CODE | Result |
|---------|--------|-----------|------|--------|
| Capture an approved, shareable project input | available | `vault/capture.md` | C | Distinct shareable seed with provenance; triage before promotion; no private intake |
| Process shared project inbox | available | `vault/triage.md` | O | Every seed filed, retained with reason, or proposed for deletion |
| Create the real project hub | available | `vault/project-create.md` | O | Owner-confirmed project hub and standard owned folders |
| Create an area hub | available | `vault/area-create.md` | O | Confirmed area hub, only when needed for ongoing responsibility |
| Create a schema-valid note | available | `vault/note-create.md` | O | Canonical note under its Registry route, linked to its owner |
| Update a note | available | `vault/note-update.md` | O/D | Additive, cited change; accepted ADRs remain immutable |
| Answer from the shared brain | available | `vault/retrieve.md` | — | Answer with `path:line` citations, trust status, and gaps |
| Record or supersede a decision | available | `vault/record-decision.md` | D | Evidence-backed ADR; human acceptance gate |
| Review project knowledge | available | `vault/review.md` | D | Candidates for distillation, decisions, verification, and archive; human approves actions |
| Produce a project deliverable | available | `vault/express.md` | E | Draft linked to source knowledge; external publication requires approval |
| Contribute a shareable project update | available | `vault/session-close.md` | C/D | Separate Inbox seed, reviewed before it enters shared stocks; no personal session log |

## Routing rules

1. Use only an `available` workflow and read that task file before acting.
2. The Registry resolves canonical ownership and routes. Project ownership takes precedence over area context; an unresolved owner blocks the operation.
3. Keep private or unapproved captures in the contributor's personal brain. The shared Inbox is visible to repository members.
4. New project/area hubs require owner-confirmed names and outcomes. Do not create placeholder hubs to satisfy the template.
5. Validate with `python3 HARNESS/harness/validate.py` and run `python3 -m unittest discover -s HARNESS/harness/tests -v` before sharing a change.
6. Sharing is on request and goes straight to the default branch, one commit per share; there are no merge requests. Resolve conflicts explicitly; no automatic last-write-wins. The AI does not run git.
7. A missing route or missing authorization is a gap to report, not permission to improvise.
