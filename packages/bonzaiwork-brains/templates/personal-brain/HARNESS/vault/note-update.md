# note-update — enrich an existing note

**CODE stage:** Organize or Distill. **Rule:** additive by default.

## Steps

1. **Read the whole target note first.** Never edit from memory or from a summary.
2. **Check the type rules:**
   - Stream items (journal, meeting, source): append only. Never rewrite what was said or recorded.
   - A meeting's *Decisions* table may gain an ADR link; its quotes stay unchanged.
   - An accepted decision is immutable. A change in the decision → `record-decision` (supersede).
   - Stocks (project, area, resource, person): edit, but keep every existing citation.
3. **Add, with a citation.** A new claim cites its source. Moving a claim up a distillation layer (raw → summary → key claims → reusable model) requires a citation to the layer below; add the source to `derived_from`.
4. **Status changes:**
   - Reactivating an archived note: set `status: active`, update `updated`, and note why in the body.
   - Archiving: set `status: archived`. Never move the file. Remove it from `_system/Index.md`.
   - Ownership change: this is not archiving. Confirm the new canonical owner, move only the single canonical file to its Registry route, update owner metadata and hub links, then verify inbound wikilinks and run the validator. Do not create a duplicate.
   - Superseding: set `status: superseded` and `superseded_by`; the replacing note links back.
5. **Bump `updated`** and, if it changed, `summary` and `code_stage`.
6. **Verify** with a different check than the edit: re-read the changed section, confirm what had to *remain* is still there, then run the validator.
7. **Report** what changed, with `path:line`.
