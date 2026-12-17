# record-decision — write or supersede an ADR

**CODE stage:** Distill. **Writes:** `<Project>/Resources/ADRs/ADR-NNNN <Title>.md` or unowned repository-wide `30 Resources/ADRs/ADR-NNNN <Title>.md`. **Approval gate:** accepting a decision. The decision reaches the shared brain only when a member shares it (in BonzaiWork: `/delen`, confirmed on a card).

A meeting records that a decision was made (evidence). An ADR is the curated, citable decision (stock).

## Create

1. **Find the evidence.** The decision must trace to at least one meeting, source or journal entry. No evidence → capture it first.
2. **Check for an existing ADR** on the same question recursively across project and repository-wide ADR folders (grep `type: decision` and the subject). If one is accepted and the decision changed, go to *Supersede*. Confirm the primary project namespace before numbering.
3. **Choose the namespace and number.** If `primary_project` is set, use that project's `Resources/ADRs/` folder and take its highest number plus one. Otherwise use the repository-wide `30 Resources/ADRs/` namespace. Numbers are never reused within a namespace; matching numbers in different projects are allowed. Validate the owner link before choosing the folder.
4. **Copy** `_system/templates/Decision.md`. Fill *Context*, *Options considered*, *Decision*, *Consequences*, and quote the evidence under *Evidence*. List the evidence notes in `derived_from`.
5. **Status:** start at `decision_status: proposed`, `status: draft`.
6. **Link without copying:** the meeting's *Decisions* table gets the ADR link; when project-owned, the project hub lists it under *Open decisions*. For a repository-wide ADR, add it to the Index's *Decisions* section.
7. **Approval gate:** show the ADR and ask the person to accept it. Only then set `decision_status: accepted`, `status: active`, `decided_on`, and move the project link from *Open decisions* to *Decisions*. Add only unowned/repository-wide ADRs to `_system/Index.md` under *Decisions*.
8. **Validate** and report. Note that project-local ADRs are discovered through the project hub; do not add duplicate repository-wide Index entries.

## Supersede

1. Create the new ADR in the same project/repository-wide namespace as above, with `supersedes: "[[ADR-NNNN Old]]"` and the new evidence.
2. After acceptance, edit the old ADR's frontmatter only: `decision_status: superseded`, `status: superseded`, `superseded_by: "[[ADR-MMMM New]]"`, `updated`. Do not change its body.
3. Replace the old ADR with the new one on its project hub. Update the Index only if this is a repository-wide ADR.

## Deprecate

A decision that no longer applies and has no replacement: `decision_status: deprecated`, `status: archived`, with a dated line in the body saying why.
