# Registry — vocabulary and schema

The only source for record types, statuses, fields, tags, and canonical routing in this brain. The structural validator for maintainers (see `README.md`) reads the machine-readable `schema` block below. Add a value only when an approved workflow or view needs it.

## Schema (machine-readable)

```yaml schema
required: [type, status, code_stage, created, updated, summary, lang, tags]
enums:
  type: [seed, journal, meeting, source, project, area, resource, decision, person, output]
  status: [inbox, draft, active, archived, superseded]
  code_stage: [capture, organize, distill, express]
  lang: [en, nl]
  captured_from: [email, meeting, chat, voice, web, manual]
  confidence: [low, medium, high]
  decision_status: [proposed, accepted, deprecated, superseded]
  source_type: [email, thread, transcript, recording, document, web]
  resource_kind: [concept, method, prompt]
content_roots: [00 Inbox, 01 Journal, 02 Sources, 10 Projects, 20 Areas, 30 Resources, 31 People]
max_nested_depth: 3
resource_kind_folders:
  concept: Concepts
  method: Methods
  prompt: Prompts
type_roots:
  seed: 00 Inbox
  journal: 01 Journal
  meeting: 01 Journal
  source: 02 Sources
  project: 10 Projects
  area: 20 Areas
  resource: 30 Resources
  decision: 30 Resources
  output: 30 Resources
  person: 31 People
route_rules:
  meeting: [project:Resources/Meetings, area:Resources/Meetings, shared:01 Journal/Meetings]
  source: [project:Resources/Sources, area:Resources/Sources, shared:02 Sources]
  resource: [project:Resources/Notes, area:Resources/Notes, shared_kind:30 Resources/{resource_kind_folder}]
  decision: [project:Resources/ADRs, shared:30 Resources/ADRs]
  output: [project:Resources/Notes, area:Resources/Notes, shared:30 Resources/Outputs]
# Project and area hubs themselves are rooted at type_roots and may not use route_rules.
type_required:
  seed: [captured_from]
  meeting: [meeting_date, attendees, user_verified_on]
  source: [source_type, informs]
  decision: [decision_status, deciders, derived_from]
  output: [derived_from]
dates: [created, updated, meeting_date, decided_on, agent_verified_on, user_verified_on]
tags: [domain/ai-engineering, domain/agents, domain/architecture, domain/ai-adoption, domain/ai-governance, domain/knowledge-management, domain/personal-knowledge-management, domain/productivity, domain/leadership, domain/career, domain/ways-of-working, domain/software-craft, domain/evaluation, domain/devops, domain/content-marketing]
```

## Types and canonical homes

| Type | Purpose | Canonical home |
|---|---|---|
| `seed` | Raw, unprocessed capture | `00 Inbox/` |
| `journal` | Daily project-brain journal | `01 Journal/` |
| `meeting` | Meeting evidence | Project/area `Resources/Meetings/`; otherwise `01 Journal/Meetings/` |
| `source` | Preserved evidence | Project/area `Resources/Sources/`; otherwise `02 Sources/` |
| `project` | Hub for an outcome with an end; internal initiatives use this type | `10 Projects/<Project>/` |
| `area` | Hub for an ongoing responsibility with a standard | `20 Areas/<Area>/` |
| `resource` | Reusable within this repository or project-owned knowledge | Project/area `Resources/Notes/`; otherwise repository-wide kind folder |
| `decision` | A durable decision and its evidence | Project `Resources/ADRs/`; otherwise repository-wide `30 Resources/ADRs/` |
| `output` | A deliverable derived from knowledge | Project/area `Resources/Notes/`; otherwise repository-wide `30 Resources/Outputs/` |
| `person` | Canonical person or organization profile | `31 People/` |

Project/area hubs are direct children of their root, with matching folder and filename: `10 Projects/<Name>/<Name>.md` or `20 Areas/<Name>/<Name>.md`. Project-owned content remains under that hub's `Resources/`. A record has one canonical file; links provide discovery, not co-ownership. Project ownership wins over area context. An unresolved owner is an error, never a shared fallback.

All root content is deliberately visible to repository members. Use unowned routes only for project-relevant evidence and knowledge reusable within this repository. The shared Inbox is not a private staging area.

## Fields

Required on every note: `type`, `status`, `code_stage`, `created`, `updated`, `summary`, `lang`, and `tags`.

| Field | Meaning |
|---|---|
| `primary_project` | Canonical `[[Project hub]]`; determines owned routes when applicable |
| `related_projects` | Other project links for discovery only; no additional copies |
| `area` | Canonical area link when the record is not project-owned |
| `resource_kind` | `concept`, `method`, or `prompt`; selects the repository-wide resource folder |
| `informs` | Stock notes informed by a source/meeting |
| `derived_from` | Evidence records from which a resource, decision, or output was derived |
| `outputs` | Deliverables produced with this knowledge |
| `captured_from` | Capture channel |
| `confidence` | Content certainty where permitted, distinct from `status` |
| `superseded_by`, `supersedes` | Links in a replacement chain |
| `meeting_date`, `attendees` | Meeting date and links to canonical people |
| `source_type`, `source_ref`, `source_hash` | Evidence origin/reference/checksum when available |
| `agent_verified_on` | Machine check date; not human approval |
| `user_verified_on` | Human verification date; empty means raw evidence must be retained |
| `decision_status`, `decided_on`, `deciders` | Decision lifecycle, acceptance date, and human decision makers |
| `role`, `organisation`, `email` | Evidence-based stable person-profile details; avoid unnecessary personal data |

Decision mapping: proposed → draft; accepted → active; deprecated → archived; superseded → superseded. Acceptance is a human decision; A review after sharing is a separate control.

## Tags and filenames

Tags are Registry-listed aboutness only; do not use them for sharing visibility, owner identity, CODE stage, or trust. Extend the tag list only with a named workflow/view need and a reviewed Registry change.

- Journal: `YYYY-MM-DD.md`
- Meeting: `YYYY-MM-DD Meeting - Title.md`
- Source: `Source - Title.md`
- Decision: `ADR-NNNN Title.md`; numbering is unique per project or repository-wide namespace and is never reused.
- Other types: descriptive title without a date prefix.

## Policy and access limitations

The Registry defines content structure and routing; it does not grant or enforce file-level permissions. GitLab repository membership generally grants visibility to all repository content. “OKF” is unresolved until an authoritative definition, scope, and enforcement requirement are supplied; no OKF-specific field or tag is defined here.
