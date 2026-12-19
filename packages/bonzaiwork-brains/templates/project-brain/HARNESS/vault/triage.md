# triage — give every inbox item a home

**CODE stage:** Organize. **Reads:** all of the shared `00 Inbox/`. Every item there is visible to repository members. **Approval gate:** deletions.

## Steps

1. List every file in `00 Inbox/` (excluding `.gitkeep`). Process all of them; do not stop at the first few.
2. For each item, run the decision tree from `AGENTS.md`, in order, checking repository-wide sharing suitability before promotion:
   1. Concrete action → create it in the project's approved task system, link it in the item, then file or delete the item. Do not create a second task system in Markdown.
   2. Moves a named project forward? → set `primary_project`; file owned meetings/sources/resources under that project's `Resources/` route.
   3. Signals the health of an area only? → set `area`; file owned meetings/sources/resources under that area's `Resources/` route and link it from *Signals*.
   4. External communication / raw input → file as `source` under its project/area owner; if unowned, use `02 Sources/`; set `informs`.
   5. Reusable across this repository → `note-create` (resource, with `resource_kind`) or `note-update` on an existing one. Knowledge intended for other project repositories needs a separate approved home; do not copy it across brains automatically.
   6. Matches an archived note (search `status: archived` first) → reactivate it with `note-update`; delete the duplicate seed with approval.
   7. None of the above → keep it in the inbox and append a `## Triage` line with the reason and date.
3. For every promotion, confirm owner, evidence, and repository-wide sharing suitability. Then update `type`, `status`, and `code_stage: organize`, preserve `created`, and move the seed to its Registry route. An unresolved owner blocks promotion.
4. **Approval gate:** collect proposed deletions in a table and request owner approval. Delete only approved items. For unsuitable shared material, alert an authorized maintainer and use the agreed data-removal/incident process; ordinary deletion does not erase Git history or existing clones.
5. Run the validator; report errors and unresolved links.
6. **Report:** a table of item → action → destination, plus what stays in the inbox and why.
