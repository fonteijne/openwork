# express — produce a deliverable

**CODE stage:** Express. **Approval gate:** publishing or sending anything outside the brain. Include only source material and output suitable for all repository members. Store the deliverable as a note; it reaches the shared brain only when a member shares it (in BonzaiWork: `/delen`, confirmed on a card). External publication still needs separate human approval.

## Steps

1. **Gather the knowledge** with `retrieve`. Build only on `active` notes (L2/L3); caveat any `draft` you use. Decisions: only accepted ADRs at the head of their chain.
2. **Draft** the deliverable. For reusable repository-wide output, register `type: output` under `30 Resources/Outputs/`. For project- or area-owned output, set its owner and store it in that hub's `Resources/Notes/`. The Registry validates the route.
3. **Trace it.** The output's `derived_from` lists the notes it was built on. Each of those notes, and the project hub, gets the output under `outputs:`.
4. **Approval gate:** show the draft. Publishing, sending or uploading happens only after an explicit yes from the person in this conversation.
5. **Close the loop.** Feedback on the output is captured with `capture` as new input.
6. **Validate** and report the path and its sources.
