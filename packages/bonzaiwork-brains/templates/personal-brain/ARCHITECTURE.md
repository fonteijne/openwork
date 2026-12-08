# PARACODE — framework and working agreements

> Durable design guide for future PARACODE feature and system work. This records the framework’s intent and the agreements established so far; it is not a substitute for the machine-readable schema or executable workflows.

## Start here when changing the system

Before proposing or building a new feature, workflow, data type, or supporting system:

1. Read this guide for the design intent and constraints.
2. Check `_system/Registry.md` for the current vocabulary, frontmatter fields, ownership routing, and canonical paths.
3. Check `AGENTS.md` and `HARNESS/MAP.md` to select the current workflow. Read its canonical task file under `HARNESS/vault/` before acting.
4. Search the relevant project/area hubs, ADRs, sources, and resources for existing context; do not infer that a design proposal is already accepted.
5. For a meaningful change, state the problem, intended outcome, constraints, alternatives, and acceptance criteria first. Prefer the smallest coherent change that fits the existing model. Update the Registry before any schema-dependent workflow or validator change.
6. Keep the human in the loop for consequential decisions, acceptance, deletion, publication, and external actions. Verify the result with a check independent of the change procedure.

### Sources of truth

- **This guide:** design rationale, cross-cutting principles, and agreements about how to extend PARACODE.
- **`_system/Registry.md`:** authoritative type/status/field/tag vocabulary, required fields, canonical folders, ownership routing, and ADR numbering rules. If this guide and Registry differ on schema or placement, the Registry wins until it is deliberately updated.
- **`AGENTS.md`:** concise always-loaded router and hard invariants.
- **`HARNESS/MAP.md` and `HARNESS/vault/*.md`:** executable workflow selection and procedure. The task file is the operational authority for its workflow.
- **`_system/Index.md` and project/area hubs:** navigation to canonical records, not duplicated copies of their content.

Do not make schema, routing, and procedure changes in only one layer. A change to a type, field, route, or workflow must update its Registry definition, operating instructions, templates where applicable, and validator/tests together.

## The model: keep three axes separate

PARACODE combines PARA organization with CODE knowledge lifecycle and explicit trust. These dimensions answer different questions and must not be collapsed into tags or overloaded fields.

| Dimension | Question | Representation |
|---|---|---|
| PARA / record identity | What is this? | `type` and its canonical path |
| CODE lifecycle | What stage is the knowledge in? | `code_stage: capture \| organize \| distill \| express` |
| Trust | How may an agent rely on it? | `status`; `confidence` adds content certainty for resources |
| Aboutness | What subject does it concern? | Registry-approved `tags` only |

PARA distinguishes Projects (outcomes with an end), Areas (ongoing responsibilities with a standard), Resources (reusable knowledge), and Archive (a status, not a destination). Capture starts with a seed or evidence record; organize gives it context and links; distill produces a citable stock; express uses knowledge in an output and links back to its provenance.

Trust is operational: `inbox` is unprocessed/low trust; `draft` is work in progress and needs caveats; `active` is maintained and safe to build on; `archived` remains findable and may be reactivated; `superseded` is not authoritative—follow `superseded_by`. Never treat a status as a substitute for evidence or human approval.

## Organization is project-first

The working company context is project-first. PARACODE therefore stores project-specific work with the project rather than forcing users to navigate global type silos. The pilot’s routing contract lives in the Registry; this sketch explains the intent:

```text
10 Projects/
  <Project>/
    <Project>.md                  # hub, outcome, status, next action, people/roles
    Resources/
      Meetings/                   # project-owned meeting streams
      ADRs/                       # project-owned decisions; local ADR sequence
      Sources/                    # project-owned evidence
      Notes/                      # project-owned resources and outputs

20 Areas/
  <Area>/
    <Area>.md                     # ongoing responsibility and standard
    Resources/
      Meetings/                   # area-owned only when no primary project owns it
      Sources/
      Notes/

31 People/                        # one canonical profile per person/org

01 Journal/                        # daily notes and unassigned meetings
  Meetings/
02 Sources/                        # unassigned evidence
30 Resources/                      # shared/reusable knowledge
  Concepts/
  Methods/
  Prompts/
  ADRs/                             # unowned/organization-wide decisions
  Outputs/                          # reusable cross-project outputs
```

Internal initiatives are ordinary `type: project` hubs unless a concrete future workflow justifies a distinct type. Do not introduce a new type merely to mirror business vocabulary.

### Ownership and canonical records

- A record has one canonical file. A project hub, area hub, and Index provide navigation; they do not copy meeting, source, ADR, person, or resource content.
- `primary_project` is the primary ownership relationship. If both `primary_project` and `area` are set, project ownership determines the physical route; the area remains useful context.
- `area` determines the physical route only when no primary project owns the record. Decisions/ADRs are project-owned or globally unowned; they are not area-routed.
- A populated owner link must resolve uniquely to a canonical project/area hub. Missing, ambiguous, or wrong-type owner links are errors—not permission to file the record in a shared folder.
- `related_projects` adds cross-project discoverability, not co-ownership and not extra copies.
- Keep one canonical person/org profile in `31 People/`. Person profiles hold stable, evidence-based professional context. Project hubs are the authority for a person’s role, responsibilities, and decision rights on that particular project. Avoid speculative “assessment” inferences; attribute and date role claims.
- Shared folders are deliberate exceptions: daily journals, unassigned meetings/sources, globally applicable ADRs, and resources/outputs with genuine cross-project reuse.
- Archive by changing `status`; do not move records merely to archive them. A real ownership change is different: explicitly rehome the canonical file, update its metadata and hub links, and validate references.

## Meetings, sources, and ADRs

### Meetings and sources are evidence streams

A meeting note records what happened, what was said, decisions evidenced, and actions that need external task tracking. It is not itself the curated ADR. Quote and attribute claims from transcripts or communications. Link attendees to canonical `31 People/` profiles. Move action items to the task manager and link the task from the note rather than creating a duplicate task system in Markdown.

A source note preserves relevant raw evidence (email/thread/document/transcript/recording reference), its provenance, and which stock notes it informs. `source_ref` and `source_hash` identify external/raw artifacts when available. Keep evidence separate from derived interpretations where practical.

`agent_verified_on` records a machine check against raw evidence; it is not user approval. `user_verified_on` marks human verification. Do not delete a transcript or recording while the associated meeting’s `user_verified_on` is empty. A stream is append-only: agents may append corrections, citations, and links, but must not rewrite what was said as though the original evidence had changed.

### ADRs are curated decision stocks

A meeting’s Decisions table is evidence and an ADR candidate; an ADR is the durable, citable decision record. It should explain context, alternatives, decision, consequences, and cited evidence. An ADR must be traceable through `derived_from` to meetings, sources, or other evidence.

Project ADRs live under that project’s `Resources/ADRs/`. Their four-digit sequence is unique and never reused within that project. The same number may occur under another project because the project path is the namespace. Decisions without a primary project use the separate global namespace under `30 Resources/ADRs/`; its numbers are unique within that namespace. Use project-qualified links when a title/number alone could be ambiguous.

Lifecycle rules:

- Proposed ADR: `decision_status: proposed`, note `status: draft`.
- Accepted ADR: requires human approval, `decision_status: accepted`, note `status: active`, `decided_on`, deciders, and evidence.
- Never rewrite an accepted ADR’s decision/body. If it changes, create a new ADR in the same project/global namespace; after acceptance, mark the old ADR superseded and connect both directions with `supersedes` / `superseded_by`.
- Deprecated means no longer applicable without a replacement. It is archived, not silently deleted.
- Retrieval cites only the accepted head of a supersession chain. Superseded ADRs remain available as historical evidence, not current authority.

## Shared resources and outputs

A resource with project/area ownership lives under that hub’s `Resources/Notes/`; do not force project knowledge into the shared library. A resource with no owner and genuine reuse across projects uses `resource_kind: concept | method | prompt`, which selects `30 Resources/Concepts/`, `Methods/`, or `Prompts/`. The `resource_kind` field is only required for shared resources; project/area-owned resources may omit it. If the note’s purpose changes, update classification/routing through the Registry and validate.

An output with a project/area owner lives under that hub’s `Resources/Notes/`. A reusable cross-project output uses `30 Resources/Outputs/`. Every output records `derived_from`; source notes and the owning hub link back through `outputs`. Publishing, sending, or uploading remains a separate human-approved action.

## Evidence, trust, and knowledge quality

Preserve provenance as knowledge is distilled. An external claim gets a quoted, attributed citation; moving a claim from raw evidence to summary, key claims, or reusable insight requires a citation to the layer below. `derived_from` records the evidence chain. The validator can check structure and routing, not whether a quote is true, a source is authentic, a human actually approved something, or a claim is complete; those require appropriate review.

When retrieving:

1. Start from the Index and relevant project/area hub.
2. Follow links to the owning project’s or area’s canonical records; search recursively if a hub has not yet indexed relevant evidence.
3. Use summaries to find candidates, then open the original note/evidence before relying on claims.
4. Cite `path:line`, report trust status, caveat drafts, avoid unverified inbox notes, follow supersession, and name contradictions or missing evidence.
5. Never present an agent/subagent summary or parser output as source evidence.

When editing, preserve existing citations; append to streams; carefully revise non-accepted stocks; accepted ADR bodies are immutable. Verify transformations using an independent check and verify both changed facts and invariants that must remain. Keep the human in control of acceptance, promotions, destructive actions, and external communications.

## How to extend PARACODE

For a new feature or system, treat PARACODE’s own structure as a small product:

1. **Frame the need.** State the user/problem, desired outcome, constraints, affected projects/areas, and measurable acceptance criteria. Prefer a bounded change over a broad rewrite.
2. **Search before adding.** Check existing hubs, workflows, resources, ADRs, and templates for an existing mechanism or decision. Reuse or extend before introducing a parallel registry, task system, or duplicate note.
3. **Design the data contract.** Decide what records exist, their PARA type, CODE/trust lifecycle, ownership, canonical path, provenance, links, and access/approval boundaries. Keep concepts distinct; do not add a field/type/tag until a workflow or view needs it.
4. **Choose an owner.** Put project-specific features and artifacts under the owning project; use an area only for enduring cross-project responsibility. Internal initiatives use project hubs. Use shared resources only for truly reusable knowledge.
5. **Record consequential decisions.** If there are meaningful alternatives or long-lived tradeoffs, use an ADR with evidence, consequences, and a clear owner. Preserve project-local numbering and the immutable accepted-decision rule.
6. **Update all affected layers together.** Change the Registry first for schema/routing, then templates, workflow(s), router/map/docs, validator and tests as needed. Keep `AGENTS.md` concise; procedures belong in `HARNESS/vault/`. Avoid duplicate instructions that can drift.
7. **Build incrementally with a human checkpoint.** Separate framing/design, implementation, and validation. Surface unresolved assumptions and obtain approval for material decisions before irreversible or outward-facing effects.
8. **Verify independently.** Run focused tests and the structural validator after routing/schema changes. Check representative positive and negative cases, inspect the changed files, and report unverified assumptions and remaining risks honestly.

## Shared project brains with GitLab

A shared project brain is a **separate repository per project**, not a shared folder inside a person's BonzaiWork brain. Each user keeps their personal brain and clones the project repository beside it (for example, `~/BonzaiWork/Project-brain-<project>-<id>/`). The GitLab repository is the canonical home for merged, intentionally shareable project knowledge; a local clone is only a working copy. Do not sync personal inboxes, private journals, credentials, or unrelated knowledge into it.

The collaboration model is asynchronous Git, not live co-editing:

1. Contributors work on topic branches and submit merge requests; the protected default branch is the canonical merged state.
2. A human reviews evidence, meaning, and suitability for repository-wide access; CI validates structure and tests.
3. Merge only when maintainer-configured approval and pipeline requirements pass. GitLab settings, not repository files, control membership, branch protection, and reviewer eligibility.
4. Conflicts are reconciled deliberately after inspecting both versions. Never apply silent last-write-wins or force-push shared history.
5. Pull the merged default branch before a new contribution. The model makes no concurrency or immediate-sync guarantees.

Repository membership is a broad visibility boundary: members can generally read the entire repository, and revoking access cannot erase existing clones. Treat the shared Inbox as visible to every member, not as private intake. Capture privately in a user's own brain, then promote only approved, project-relevant material with provenance. A branch or merge request is a review mechanism, not proof of factual correctness or of an OKF policy requirement.

PARACODE's existing contracts remain unchanged: one canonical record, project-first ownership, links rather than copies, trust separate from ownership, streams preserving evidence, cited stock edits, and immutable accepted ADR bodies. The Registry remains schema/routing authority. Do not add a collaboration type, field, or tag unless a concrete workflow requires it. A standalone starter should omit personal identity/session machinery and project-specific facts; the real project hub is created only after its owner confirms the name and outcome, using `HARNESS/vault/project-create.md`.

### External policy hook — OKF unresolved

The reviewed PARACODE material does not define “OKF.” Before claiming conformity, obtain and record the authoritative definition, source, scope, and enforcement requirements. Do not guess the acronym or add schema/CI checks based on an assumed meaning. Once clarified, evaluate whether the requirement belongs in the Registry, workflows, validator, or GitLab settings.

### Pilot limitations and boundaries

The current validator is structural: it checks Registry enums, required fields, canonical owner/hub/person placement, allowed project-first routes, ADR numbering by namespace, nesting depth, decision/status consistency, and basic wikilink presence. It does not verify semantic correctness of evidence or role claims, full Obsidian link resolution semantics, workflow behavior, human consent, or runtime automation. Do not claim those properties from a clean validator run.

The pilot may have empty content folders; an implemented schema is not evidence that project/area hubs or records have been populated. Do not invent company projects, areas, people, roles, or decisions. The parent vault has separate session, task, time-tracking, human-approval, and migration constraints; when operating in the parent vault, follow its router and do not assume PARACODE’s pilot workflows authorize changes outside `paracode-brain/`.

The original blueprint at `../📝 Notes/2026-11-27 Blueprint - PARA CODE Agentic Personal Assistant Brain.md` is design provenance and may contain drafts/open questions. This guide summarizes the current operational agreements; a proposal becomes binding only when explicitly accepted and, where relevant, captured in the Registry or an accepted ADR.
