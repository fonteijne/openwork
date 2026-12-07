# AGENTS.md — PARA + CODE Brain Router

> This file is a map, not a manual. It loads every session. Keep it under ~300 lines.
> Current design and extension guide: `ARCHITECTURE.md`.

## Scope

This folder is the **personal brain of one person**: the agent's memory across every project they work in with BonzaiWork. It stands on its own: no other vault or router applies here. Work here never edits files outside this folder unless the user asks.

Team knowledge lives in a project's own shared brain, not here. This brain holds what is personal or cross-project: who the person is, how they want to work, the people they deal with, the projects they follow, and the decisions that matter to them.

Identity: `SOUL.md` (who the agent is) and `USER.md` (who the person is). Load both at session start.

## Three axes — never mixed

| Axis | Question | Field |
|------|----------|-------|
| PARA | What is this? | `type` + folder |
| CODE | Where is it in its lifecycle? | `code_stage` |
| Trust | How much may an agent build on it? | `status` (+ `confidence` on resources) |

A tag never encodes type, stage or status. Tags describe aboutness only.

## Folder layout

Shared roots:

| Folder | Holds |
|--------|-------|
| `00 Inbox/` | Raw, unprocessed input (`type: seed`) |
| `01 Journal/` | Daily notes (`YYYY-MM-DD.md`) and unassigned/area-less meetings (`Meetings/`) |
| `02 Sources/` | Unassigned/area-less preserved evidence |
| `10 Projects/` | One hub per outcome with an end; internal initiatives are ordinary projects |
| `20 Areas/` | One hub per ongoing responsibility |
| `30 Resources/` | Reusable shared resources (`Concepts/`, `Methods/`, `Prompts/`), global `ADRs/`, reusable `Outputs/` |
| `31 People/` | One canonical profile per person or organisation |
| `_system/` | `Registry.md` (vocabulary and routing), `Index.md` (map), `templates/` |
| `HARNESS/` | Portable workflows and the validator |

Project-owned material lives with its project:

```text
10 Projects/<Project>/
├── <Project>.md                    # hub, including people and project roles
└── Resources/
    ├── Meetings/                   # type: meeting
    ├── ADRs/                       # type: decision, project-local numbering
    ├── Sources/                    # type: source
    └── Notes/                      # project-owned resource/output notes
```

Area-owned meetings, sources, and notes use the same `20 Areas/<Area>/Resources/{Meetings,Sources,Notes}/` pattern; ADRs are not area-routed. Meetings/sources without a project or area use the shared roots. Decisions without a primary project use `30 Resources/ADRs/`. People always remain canonical in `31 People/`; project hubs link those profiles and record each person's role/responsibilities in that project. A record has one canonical file: other hubs link to it, never copy it. Project ownership takes precedence over area context when both are set.

Archiving is a status change (`status: archived`), never a move. Streams are appended to; stocks are edited carefully and with citations. Only the nested paths defined in `_system/Registry.md` are valid.

## Routing

For a new feature or system, read `ARCHITECTURE.md` first, then check relevant hubs, sources, and ADRs. Find the task, read the workflow, follow it. Workflows live in `HARNESS/vault/`; `HARNESS/MAP.md` is the full table.

| Task | Workflow | CODE stage |
|------|----------|-----------|
| Get something in quickly (idea, meeting, email, link) | `HARNESS/vault/capture.md` | Capture |
| Process the inbox | `HARNESS/vault/triage.md` | Organize |
| Create a project hub | `HARNESS/vault/project-create.md` | Organize |
| Create an area hub | `HARNESS/vault/area-create.md` | Organize |
| Create a note | `HARNESS/vault/note-create.md` | Organize |
| Enrich an existing note | `HARNESS/vault/note-update.md` | Organize / Distill |
| Answer a question from the brain | `HARNESS/vault/retrieve.md` | — |
| Record or supersede a decision (ADR) | `HARNESS/vault/record-decision.md` | Distill |
| Weekly review, distillation candidates | `HARNESS/vault/review.md` | Distill |
| Produce a deliverable from knowledge | `HARNESS/vault/express.md` | Express |
| Close a session | `HARNESS/vault/session-close.md` | Capture / Distill |
| Validate structure | `python3 HARNESS/harness/validate.py` | — |

No matching route? Say so and stop. Do not improvise a procedure.

## Organize decision tree

```text
1. Concrete action?                    → check line in `taken.md`, link back to the note
2. Moves a named project forward?       → set primary_project; store owned meetings/sources/notes under that project
3. Signals health of an area only?      → set area; store owned meetings/sources/notes under that area
4. External communication / raw input? → source under its owner; otherwise shared 02 Sources, set informs
5. Reusable beyond one project?        → shared resource with resource_kind, or update existing one
6. Matches an archived note?           → reactivate it, do not duplicate
7. None of the above                   → leave in Inbox with a reason, or delete with approval
```

## Trust per status

| Status | Trust | Agent behaviour |
|--------|-------|-----------------|
| `inbox` | low | Never cite without verification |
| `draft` | medium | Use with an explicit caveat |
| `active` | high | Safe to cite and build on |
| `archived` | medium | Check `updated`; reactivate rather than duplicate |
| `superseded` | none | Follow `superseded_by` |

Decisions: cite only the head of a supersession chain (`decision_status: accepted`, no `superseded_by`).

## Hard invariants

1. A session edits **only its own block** in shared journal files.
2. Tasks live in `taken.md` as check lines (`- [ ] what @who 📅 YYYY-MM-DD`); parked thoughts in `inbox.md`. A runtime that offers a task tool uses it; nothing else rewrites those files wholesale.
3. Every claim from external communication carries a **quoted, attributed citation**.
4. A subagent summary or the agent's own parser output is **not a source**; verify against the file before mutating.
5. Never verify a transformation with the same pattern that performed it; also check what must *remain*.
6. Outward-facing actions (publish, send, delete) need an **explicit human decision** in that context.
7. Never delete raw evidence (transcript, recording, source) while a derived note has an empty `user_verified_on`.
8. New tags, types or fields go into `_system/Registry.md` first, and only if a workflow or dashboard reads them.
9. An accepted ADR is never rewritten. A changed decision is a new ADR; the old one gets `superseded_by`.

## Conventions

- Schema, types, statuses and tags: `_system/Registry.md` is the only source.
- Links: `[[Note Name]]`. Hubs point to evidence; evidence is never copied into hubs.
- Language: Dutch if the source is Dutch, otherwise English. Set `lang`.
- Templates in `_system/templates/` are read, never edited during normal work.
- Run the validator after any batch of structural changes.
