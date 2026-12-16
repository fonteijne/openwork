# Shared PARACODE brain — router

> This file is a map, not a manual. The Registry defines schema and routes; `HARNESS/MAP.md` selects procedures.

## Scope

This repository is one shared, project-scoped brain. It is the canonical home for intentionally shared project knowledge. Each contributor's personal BonzaiWork brain remains separate; in a project it appears only as the read-only `_gedeeld/` ("teamkennis" in the app). Do not copy personal identity files, personal inboxes, private journals, session/time logs, credentials, or unrelated projects into this repository.

This is asynchronous Git collaboration, not a live multi-writer document. Members share on request, one commit per share, straight to the default branch; there are no merge requests. Reconcile conflicts deliberately; never assume last-write-wins. Force pushes to the default branch are not allowed. The AI never runs git: it prepares notes, and the member confirms what goes.

## Model

| Axis | Meaning | Representation |
|---|---|---|
| PARA / identity | What the record is | `type` and Registry route |
| CODE | Where it is in its lifecycle | `code_stage` |
| Trust | How it may be used | `status`; `confidence` where the Registry permits |
| Aboutness | What it concerns | Registry-approved `tags` |

Tags never substitute for type, lifecycle, or trust. `_system/Registry.md` is the only authority for schema, vocabulary, and canonical routes.

## Content layout

`00 Inbox/`, `01 Journal/`, `02 Sources/`, `10 Projects/`, `20 Areas/`, `30 Resources/`, and `31 People/` are the Registry content roots. A project hub owns its canonical meetings, sources, ADRs, and project-specific notes under its `Resources/`. A hub and `_system/Index.md` link to canonical records; they do not copy them. Project ownership takes precedence over area context. An unresolved owner is an error, not permission to use a shared fallback.

The shared `00 Inbox/` is visible to repository members. Capture private material in a personal workspace. Shared contributions should begin as separate files and be triaged before promotion.

## Routing

Read `ARCHITECTURE.md` for design and sharing rules, `_system/Registry.md` for schema and routing, and `HARNESS/MAP.md` for available procedures. Follow the selected procedure under `HARNESS/vault/`; if there is no applicable route, stop and report the gap. The optional `session-close` workflow contributes only explicitly shareable project updates; personal session and time records stay outside this repository.

Run `python3 HARNESS/harness/validate.py` and `python3 -m unittest discover -s HARNESS/harness/tests -v` before sharing a change.

## Hard invariants

1. One canonical file per fact; links do not imply co-ownership.
2. Preserve external-source attribution; new distilled claims cite evidence.
3. Streams are append-oriented. Edit stocks carefully and preserve citations.
4. Accepted ADR bodies are immutable. A changed decision is proposed as a new ADR and supersedes the old one after human acceptance.
5. A validator pass proves structural consistency only—not truth, authenticity, permission, policy compliance, or human approval.
6. Do not add types, fields, or tags without a concrete workflow need and a Registry-first schema change.
7. Do not add secrets, private captures, or content not approved for repository-wide access.
8. Repository access and branch settings (members may push directly to the default branch) are configured by authorized maintainers; files in this repository cannot grant access or guarantee server settings.
9. The OKF definition and enforcement are unresolved. Do not guess or claim compliance; require an authoritative policy source before representing it as satisfied.
