# PARA + CODE Brain (pilot)

An agent-first personal assistant brain

- **Architecture & extension guide:** `ARCHITECTURE.md`
- **Router:** `AGENTS.md` (Claude Code alias: `CLAUDE.md`)
- **Vocabulary:** `_system/Registry.md`
- **Workflows:** `HARNESS/MAP.md`
- **Validator:** `python3 HARNESS/harness/validate.py`
- **Shared GitLab project-brain starter:** `shared-project-brain-template/` (copy into a separate project repository; not a live workspace)

## Bootstrap status

| Step | Status |
|------|--------|
| 1. Folder layout, router, identity | done |
| 2. Registry with schema and tag vocabulary | done |
| 3. Templates (seed, journal, meeting, source, project, area, resource, decision, person, output) | done |
| 4. capture, triage, retrieve workflows | done |
| 5. 3–5 area hubs before project hubs | to do — needs the person's areas |
| 6. review with distillation candidates | workflow written; useful after two weeks of journal data |
| 7. express workflow and health dashboards | workflow written; dashboards deferred until outputs exist |
| 8. Validator as pre-session check | validator written; not yet wired into a hook or CI |

The brain is project-first: project-owned meetings, sources, ADRs, and local notes have one canonical file under their project's `Resources/`; area-owned meetings, sources, and notes live under the area hub. Project hubs link to canonical people in `31 People/` and record project-specific roles. Shared fallbacks are for unassigned meetings/sources, global ADRs, and reusable resources categorized under `30 Resources/{Concepts,Methods,Prompts}/`. Internal initiatives are ordinary projects. See `AGENTS.md` and `_system/Registry.md` for the routing contract.
