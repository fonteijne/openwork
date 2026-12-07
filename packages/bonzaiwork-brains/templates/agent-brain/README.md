# BonzaiWork agent brain

The personal brain of one person: the agent's memory across every project they work in with BonzaiWork. It follows PARA + CODE with explicit trust (PARACODE). BonzaiWork sets a new agent brain up from a copy of this repository; the brain itself never fetches from or pushes to it.

- **Architecture & extension guide:** `ARCHITECTURE.md`
- **Router:** `AGENTS.md` (Claude Code alias: `CLAUDE.md`)
- **Identity:** `SOUL.md` (who the agent is), `USER.md` (who the person is and how they want to work)
- **Vocabulary:** `_system/Registry.md`
- **Workflows:** `HARNESS/MAP.md`
- **Tasks and parked thoughts:** `taken.md`, `inbox.md` (shown on BonzaiWork's Vandaag)
- **Validator:** `python3 HARNESS/harness/validate.py`

The brain is project-first: project-owned meetings, sources, ADRs, and local notes have one canonical file under their project's `Resources/`; area-owned meetings, sources, and notes live under the area hub. Project hubs link to canonical people in `31 People/` and record project-specific roles. Shared fallbacks are for unassigned meetings/sources, global ADRs, and reusable resources categorized under `30 Resources/{Concepts,Methods,Prompts}/`. See `AGENTS.md` and `_system/Registry.md` for the routing contract.

Team knowledge belongs in a project's shared brain (`fonteijne/project-brain-template`), not here.
