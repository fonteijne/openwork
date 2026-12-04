# area-create — create an area hub

**CODE stage:** Organize. **Writes:** one area hub and its standard area resource folders.

## Steps

1. Search `20 Areas/` recursively, including archived notes, for an existing responsibility/hub. Reuse or reactivate a match; do not duplicate it.
2. Confirm the enduring responsibility and its standard with the person. Create an area only if it is genuinely needed in this project brain; do not add areas merely to mirror organizational structure. Ensure area details and linked people are suitable for repository-wide visibility.
3. Create `20 Areas/<Area>/<Area>.md` from `_system/templates/Area.md`. The hub filename and folder name must match.
4. Link the area's `related_projects` to existing canonical project hubs where appropriate.
5. Create these owned-content folders as needed (the standard layout may be scaffolded up front):
   - `Resources/Meetings/`
   - `Resources/Sources/`
   - `Resources/Notes/`

   Add `.gitkeep` only to an empty folder whose existence itself is intentional; omit unused optional folders if they add clutter.
6. Add the area hub to `_system/Index.md` under *Areas*.
7. Run `python3 HARNESS/harness/validate.py`; report the hub, standard, related projects, and any unresolved links.

## Rules

- Person profiles remain canonical under `31 People/`; link only profiles approved for repository-wide visibility and describe area-level responsibilities where relevant.
- Other areas link to this hub; never copy the hub or its owned records.
- Decisions/ADRs are not stored under areas. An area may link a project-owned or repository-wide ADR that affects its standard.
