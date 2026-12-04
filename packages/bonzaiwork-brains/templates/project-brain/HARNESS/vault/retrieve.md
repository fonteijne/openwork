# retrieve — answer from the brain

**Read-only.** Load the cheapest layer that answers the question.

## Order

1. `_system/Index.md` — shared hubs and stocks, one line each. Project-local streams/ADRs are discoverable through project and area hubs.
2. `summary:` fields (L1) — grep `^summary:` to rank candidates.
3. Hubs (`10 Projects/`, `20 Areas/`) — follow their links to project/area-owned evidence, decisions, and canonical people. Use recursive searches when a hub has not indexed the relevant stream yet.
4. Full notes (L2 `> [!summary]` and key claims, then L3 resources).
5. Raw evidence (L0: sources, meetings, journal) — only to verify a claim.
6. Grep the whole brain as a last resort.

## Rules

- Cite every claim as `path:line`; ensure the cited record and claim are suitable for the audience who can access this repository.
- State the trust of each cited note from its `status` (see `AGENTS.md`). Caveat `draft`; do not cite `inbox` unverified; follow `superseded_by`.
- Decisions: cite only the head of the supersession chain.
- Name the gaps: what the brain does not contain, or where notes contradict each other.
- Never answer from a subagent summary without opening the cited file.

## Output

The answer first, then citations, then gaps. If the answer reveals a missing note or a stale one, propose a `capture` or `note-update`; do not perform it unasked.
