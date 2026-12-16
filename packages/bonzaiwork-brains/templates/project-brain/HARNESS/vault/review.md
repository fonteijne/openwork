# review — weekly distillation

**CODE stage:** Distill. **Cadence:** weekly. **Approval gate:** every promotion, archive and ADR acceptance.

The review proposes; the project owner or authorized maintainer decides. Produce tables, then act only on approved rows. Check that source evidence and proposed output are shareable with every repository member. Prepare approved changes as notes; they reach the shared brain only when a member shares them (in BonzaiWork: `/delen`, confirmed on a card). Do not run git.

## Steps

1. **Collect recent approved streams recursively:** project journal entries, meetings, and sources from this repository with `created` in the last 7 days. Search all Registry content roots, including repository-wide fallback routes, not only the top level.
2. **Distillation candidates.** Patterns, techniques or insights that appear more than once, or that a future task would need.

   | Candidate | Evidence (`path:line`) | Proposed target | New or update |
   |-----------|------------------------|-----------------|---------------|

3. **Decision candidates.** Every row in a meeting *Decisions* table without an ADR link, plus `decision_status: proposed` ADRs older than 14 days. Search project-local `Resources/ADRs/` and repository-wide `30 Resources/ADRs/`; propose each new ADR in the decision's primary-project namespace when present.

   | Decision | Meeting | Proposed ADR title |
   |----------|---------|--------------------|

4. **Verification queue.** Meetings with an empty `user_verified_on`. Their raw evidence may not be deleted.
5. **Area health (if this project uses area hubs).** For each area hub: signals this week, and whether it meets its *Standard*.
6. **Archive candidates.** Inactive area hubs, drafts older than 30 days, and sources with empty `informs`; confirm project activity and owner context before proposing project archival.
7. **Ask once** for approval per table. Then run `note-create`, `note-update` or `record-decision` for the approved rows only.
8. **Index hygiene.** Remove archived notes from `_system/Index.md`.
9. **Validate** and report what was promoted, decided, archived and left open.
