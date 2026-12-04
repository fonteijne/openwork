# note-update — revise an existing shared record

**CODE stage:** Organize or Distill. **Rule:** additive by default; changes arrive through reviewed merge requests.

## Steps

1. Read the complete target note and linked source records before editing. Work on a topic branch, never directly on the protected default branch.
2. Respect type lifecycle:
   - Stream items (journal, meeting, source): append corrections with attribution; do not rewrite history or remove source passages.
   - A meeting's *Decisions* table may gain an ADR link; existing evidence stays intact.
   - An accepted decision is immutable. A changed decision goes through `record-decision` as a new ADR and supersession.
   - Stocks (project, area, resource, person): revise carefully, retain citations, and include only content suitable for all repository members.
3. Every new factual claim cites approved source evidence. Distilled claims cite their source layer and update `derived_from` where applicable.
4. For archive, supersession, or ownership changes, follow the relevant Registry route. Confirm owner links resolve; rehome a single canonical record only after confirming the change, then update hub links.
5. Update `updated`, and revise `summary` or `code_stage` when warranted.
6. Re-read the changed section and verify important content that must remain. Run `python3 HARNESS/harness/validate.py`.
7. Inspect the diff for accidental private data, then commit on a topic branch and submit an MR for review.
8. Report the changed path and line(s), with any unresolved evidence or sharing questions.
