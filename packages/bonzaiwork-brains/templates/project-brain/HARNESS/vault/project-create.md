# project-create — create a project hub

**CODE stage:** Organize. **Writes:** one project hub and its standard project resource folders.

## Steps

1. Search `10 Projects/` recursively, including archived notes, for an existing outcome/hub. Reuse or reactivate a match; do not duplicate it.
2. Confirm the exact project name, outcome, that this repository is the approved shared home, and which project details are suitable for repository-wide visibility with the project owner. Internal initiatives are ordinary projects (`type: project`); do not invent an initiative type. Do not invent GitLab URL, members, roles, or policy decisions.
3. Create `10 Projects/<Project>/<Project>.md` from `_system/templates/Project.md`. The hub filename and folder name must match. If it has an area, set `area` to a canonical `[[Area hub]]`.
4. Create these owned-content folders as needed (the standard layout may be scaffolded up front):
   - `Resources/Meetings/`
   - `Resources/ADRs/`
   - `Resources/Sources/`
   - `Resources/Notes/`

   Add `.gitkeep` only to an empty folder whose existence itself is intentional; omit unused optional folders if they add clutter.
5. Link related canonical area hubs, and add the project hub to `_system/Index.md` under *Projects*.
6. Run `python3 HARNESS/harness/validate.py`; report the hub, outcome, related areas, and any unresolved links. The hub reaches the shared brain only when a member shares it (in BonzaiWork: `/delen`, confirmed on a card). Do not run git.

## Rules

- Person profiles remain canonical under `31 People/`; record only role, responsibilities, decision rights, and evidence approved for repository-wide visibility in the project's *People and roles* section.
- Other projects link to this hub; never make a copy of the hub or its owned meeting/source/ADR records.
- A completed project's lifecycle is reflected with status; archiving does not move the project folder.
