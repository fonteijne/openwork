# triage — give every inbox item a home

**CODE stage:** Organize. **Reads:** all of `00 Inbox/`, read and unread. **Approval gate:** deletions.

## Steps

1. List every file in `00 Inbox/` (excluding `.gitkeep`). Process all of them; do not stop at the first few.
2. For each item, run the decision tree from `AGENTS.md`, in order:
   1. Concrete action → a check line in `taken.md`, link it in the item, then file or delete the item.
   2. Moves a named project forward? → set `primary_project`; file owned meetings/sources/resources under that project's `Resources/` route.
   3. Signals the health of an area only? → set `area`; file owned meetings/sources/resources under that area's `Resources/` route and link it from *Signals*.
   4. External communication / raw input → file as `source` under its project/area owner; if unowned, use `02 Sources/`; set `informs`.
   5. Reusable beyond one project → `note-create` (resource, with `resource_kind`) or `note-update` on an existing one.
   6. Matches an archived note (search `status: archived` first) → reactivate it with `note-update`; delete the duplicate seed with approval.
   7. None of the above → keep it in the inbox and append a `## Triage` line with the reason and date.
3. When a seed becomes another type, resolve its owner and move it to the Registry route for the final type and ownership, update `type`, `status` and `code_stage: organize`, and keep `created`. A set-but-unresolved owner is an error; do not use a shared fallback.
4. **Approval gate:** collect all proposed deletions in one table (file, reason) and ask once. Delete only what the person approves.
5. Run the validator; report errors and unresolved links.
6. **Report:** a table of item → action → destination, plus what stays in the inbox and why.
