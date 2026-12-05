# review — weekly distillation

**CODE stage:** Distill. **Cadence:** weekly. **Approval gate:** every promotion, archive and ADR acceptance.

The review proposes; the person decides. Produce tables, then act only on approved rows.

## Steps

1. **Collect the week's streams recursively:** daily journal files plus meetings and sources under project/area hubs and shared fallback folders, with `created` in the last 7 days. Search all content roots, not only the top level.
2. **Distillation candidates.** Patterns, techniques or insights that appear more than once, or that a future task would need.

   | Candidate | Evidence (`path:line`) | Proposed target | New or update |
   |-----------|------------------------|-----------------|---------------|

3. **Decision candidates.** Every row in a meeting *Decisions* table without an ADR link, plus `decision_status: proposed` ADRs older than 14 days. Search project-local `Resources/ADRs/` and global `30 Resources/ADRs/`; propose each new ADR in the decision's primary-project namespace when present.

   | Decision | Meeting | Proposed ADR title |
   |----------|---------|--------------------|

4. **Verification queue.** Meetings with an empty `user_verified_on`. Their raw evidence may not be deleted.
5. **Area health.** For each area hub: signals this week, and whether it meets its *Standard*.
6. **Archive candidates.** Projects with no linked activity for 30 days; drafts older than 30 days; sources with empty `informs`.
7. **Ask once** for approval per table. Then run `note-create`, `note-update` or `record-decision` for the approved rows only.
8. **Index hygiene.** Remove archived notes from `_system/Index.md`.
9. **Validate** and report what was promoted, decided, archived and left open.
