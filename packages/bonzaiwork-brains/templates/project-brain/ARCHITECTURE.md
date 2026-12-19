# Shared PARACODE brain — architecture

## Purpose and boundary

A shared project brain is a Git repository for one project's intentionally shareable knowledge. It is separate from each contributor's personal BonzaiWork brain. The repository is the canonical location for shared records; the personal brain remains the canonical location for personal capture and private context. BonzaiWork keeps a copy of it that only receives (the project's team knowledge).

This design provides **asynchronous collaboration** through version control. It does not provide live co-editing, concurrent document locking across clients, or silent automatic conflict resolution. A local clone is a copy; the selected default branch is the canonical state.

## Collaboration lifecycle

1. Capture private material in personal workspaces. The shared Inbox is visible to repository members and must never be treated as private.
2. Promote only project-relevant material approved for repository-wide member access. Preserve attribution and source evidence.
3. Sharing is on request. The member chooses what goes (the whole note, or single topics) and confirms exactly that on a card. Each chosen part is written as a complete note on its route in the Registry; what was not chosen is not in it, not even as a reference to a private file.
4. BonzaiWork checks the notes (secrets, size, safe paths), writes them, and sends them straight to the default branch as one commit in the member's name. There is no merge request and no approval after the push; the review is the member's confirmation before it.
5. CI runs the structural validator and test suite after the push. A human reviewer can check meaning, evidence, permissions, and policy afterwards; a failing pipeline does not undo a share.
6. If a colleague changed the same note first, nothing is overwritten and nothing is lost: the member's version stays in their own working folder and they are told. Do not choose a side blindly or use last-write-wins. Pull the default branch before editing with other tools.

Branch settings (members may push directly to the default branch; force pushes and deletion are blocked), membership, runner policy, visibility, backups, and retention are settings on the repository host. The repository cannot prove that those server-side controls are enabled. Existing clones may retain data after a member's access is revoked; treat access as repository-wide distribution.

## PARACODE data contract

The Registry remains the single authority for types, fields, tags, routes, and ADR numbering. Do not introduce a collaboration note type or encode CODE/trust in tags merely because multiple people contribute.

- A record has one canonical file and one physical owner. Project hubs and the Index link to it rather than duplicating it.
- `primary_project` takes precedence over `area`; unresolved owners block routing.
- Streams (meetings, sources, journals) preserve evidence and are append-oriented. Corrections should be added with attribution rather than rewriting history.
- Curated stocks cite the records from which they were distilled.
- Accepted ADR bodies are immutable. A changed decision becomes a new ADR; after human acceptance, supersede and link the previous decision.
- `status` expresses the PARACODE trust/lifecycle convention; it does not prove truth or constitute approval. Human review is a separate process.
- CI validates structure and tests. It cannot verify source authenticity, factual truth, human consent, repository permissions, or external policy compliance.

## Privacy and promotion

A project repository's members can generally read all repository content and can keep clones after removal. Do not rely on folders, tags, or note status as access controls. Keep secrets, credentials, private session/journal material, personal captures, and data outside the project's approved sharing scope out of this repository. Use minimal, source-backed project facts; the member who shares judges the sharing scope before confirming.

## External policy hook: OKF unresolved

The available PARACODE source material does not define “OKF.” Before claiming a shared project brain conforms to OKF, record its authoritative expansion/definition, source, applicable scope, and required enforcement. Do not infer the acronym, invent schema fields, or gate CI on a guessed policy. Once confirmed, evaluate whether it requires a Registry, template, workflow, validator, or GitLab-control change.

## Extension process

Read `_system/Registry.md` first. Add schema only for a concrete workflow need, then update dependent templates, workflows, validator/tests, and this guide together. Keep the starter neutral: do not commit a project hub, people, roles, decisions, example sources, real URLs, or membership assumptions before the project owner and maintainer supply and approve them.
