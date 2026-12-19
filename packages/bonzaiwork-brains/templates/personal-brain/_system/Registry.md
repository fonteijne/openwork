# Registry — vocabulary and schema

The only source for types, statuses, fields and tags in this brain. `HARNESS/harness/validate.py` reads the `schema` block below, so a change here changes validation. Add a value only when a workflow or dashboard reads it.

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

## Types

| Type | PARA / stream | Canonical home | Purpose |
|------|---------------|----------------|---------|
| `seed` | capture | `00 Inbox/` | Raw, unprocessed input |
| `journal` | stream | `01 Journal/` | Daily note with session blocks |
| `meeting` | stream | Project/area `Resources/Meetings/`; otherwise `01 Journal/Meetings/` | What was said and decided in one meeting (evidence) |
| `source` | stream | Project/area `Resources/Sources/`; otherwise `02 Sources/` | Preserved email, thread, transcript or document (evidence) |
| `project` | Project | `10 Projects/<Project>/` | Hub for an outcome with an end; internal initiatives use this type too |
| `area` | Area | `20 Areas/<Area>/` | Hub for an ongoing responsibility with a standard |
| `resource` | Resource | Project/area `Resources/Notes/`; otherwise shared kind folder | Reusable concept, technique, prompt or principle |
| `decision` | Decision stock | Project `Resources/ADRs/`; otherwise `30 Resources/ADRs/` | One decision, its context, options and consequences |
| `output` | Resource | Project/area `Resources/Notes/`; otherwise `30 Resources/Outputs/` | A produced deliverable |
| `person` | Resource-entity | `31 People/` | One canonical profile per person or organisation |

## Project-first organization

Each project hub is a direct child of `10 Projects/`; each area hub is a direct child of `20 Areas/`. Project-owned records are stored under that project’s `Resources/`; area-owned records use the same layout under the area hub. Internal initiatives are ordinary project hubs. The shared folders are exceptions for unassigned meetings/sources and decisions without a primary project. Shared reusable resources are classified by `resource_kind` and stored under `30 Resources/Concepts/`, `Methods/`, or `Prompts/`.

For meetings, sources, resources, and outputs, `primary_project` takes precedence over `area` when both are set. A nonempty owner link must resolve uniquely to a canonical hub or validation fails; it never silently falls back to a shared folder. `related_projects` adds discoverability but does not create a second copy. Project and area hubs index their canonical notes with links only. Person profiles remain canonical under `31 People/`; project-specific roles and responsibilities belong on the project hub.

ADRs are project-local when `primary_project` is set. Four-digit numbers are unique within one project’s ADR folder; equal numbers across different projects are allowed. Unowned, organization-wide ADRs use a separate `30 Resources/ADRs/` namespace. ADRs are not area-routed; `area` may provide context only.

## Statuses (trust)

| Status | Meaning |
|--------|---------|
| `inbox` | Captured, not processed |
| `draft` | Work in progress |
| `active` | Current and maintained |
| `archived` | Inactive, kept findable in place |
| `superseded` | Replaced; requires `superseded_by` |

## CODE stages

| Stage | Exit criterion |
|-------|----------------|
| `capture` | Has `captured_from` and a timestamp |
| `organize` | Has a PARA class and at least one meaningful link |
| `distill` | A stock note cites the stream items it came from |
| `express` | Used in an output that links back to it |

## Fields

Required on every note: see `required` above. `summary` is one sentence; it is the L1 layer agents rank on.

| Field | On | Meaning |
|-------|----|---------|
| `primary_project` | any | `[[Project hub]]` this note mainly serves and, when applicable, determines its canonical project path |
| `related_projects` | any | Other project hubs; links only, never copies (project hubs use `area` for their owning area) |
| `area` | any | `[[Area hub]]` this note belongs to when it has no primary project |
| `resource_kind` | shared resource | `concept`, `method`, or `prompt`; selects the shared resource subfolder when neither project nor area owns it |
| `informs` | source, meeting | Stock notes this evidence feeds |
| `derived_from` | resource, decision, output | Stream items this was distilled from |
| `outputs` | project, resource | Deliverables produced with this knowledge |
| `captured_from` | seed, any | Capture channel |
| `confidence` | resource | Certainty of the content, separate from status |
| `superseded_by` | any superseded note | The replacing note |
| `meeting_date` | meeting | Date the meeting took place |
| `attendees` | meeting | `[[Person]]` links to canonical notes in `31 People/` |
| `source_type`, `source_ref`, `source_hash` | source, meeting | Where the raw evidence lives and its checksum |
| `agent_verified_on` | meeting, source | Date an agent checked claims against the raw evidence. A machine check, not approval |
| `user_verified_on` | meeting | Date the person approved the note. Empty means raw evidence may not be deleted |
| `decision_status` | decision | `proposed → accepted → deprecated / superseded` |
| `decided_on` | decision | Required once `accepted` |
| `deciders` | decision | `[[Person]]` links of who decided |
| `supersedes` | decision | The ADR this one replaces; mirror of the old ADR's `superseded_by` |
| `role`, `organisation`, `email` | person | Read by `retrieve` and by person lookups during capture |

### Decision status vs note status

| `decision_status` | `status` |
|-------------------|----------|
| `proposed` | `draft` |
| `accepted` | `active` |
| `deprecated` | `archived` |
| `superseded` | `superseded` (+ `superseded_by`) |

## Tags

Aboutness only, from the `tags` list above. Lowercase, hyphenated, `domain/` namespace. Need a new one? Add it to the schema block first and name the workflow or dashboard that uses it.

## Filenames

| Type | Pattern |
|------|---------|
| journal | `YYYY-MM-DD.md` |
| meeting | `YYYY-MM-DD Meeting - Title.md` |
| source | `Source - Title.md` |
| decision | `ADR-NNNN Title.md` (four digits; numbering never reused within its project or global namespace) |
| others | Descriptive title, no date prefix |
