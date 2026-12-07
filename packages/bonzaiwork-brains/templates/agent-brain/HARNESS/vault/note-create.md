# note-create — create a schema-valid note

**CODE stage:** Organize. **Reads:** `_system/Registry.md`, `_system/templates/`.

## Steps

1. **Duplicate and archive scan.** Grep titles and bodies for the subject, including `status: archived`. A match → use `note-update` (and reactivate if archived). Stop here.
2. **Pick the type** from the Registry. For a `project` or `area` hub, use `project-create` or `area-create` instead. Decisions go through `record-decision`, not this workflow.
3. **Resolve ownership** for any `primary_project` or `area` link to one canonical hub. Project takes precedence; an invalid populated link blocks creation.
4. **Choose the Registry route.** Owned notes go in the appropriate `Resources/Meetings`, `Sources`, or `Notes` folder. Shared resources require `resource_kind: concept | method | prompt`; unowned outputs go in `30 Resources/Outputs/`. People remain in `31 People/`.
5. If the required project/area hub does not exist, stop and use `project-create` or `area-create`; never create an orphan or an improvised hub here.
6. **Copy the template** for that type. Fill every required field from the Registry's `required` and `type_required` lists. Use only registered tags.
6. **Link it.** Every note needs a meaningful link. Add a link to the canonical record on the owning project/area hub (project sections: *People and roles*, *Meetings*, *Key sources*, *Open decisions*, *Decisions*, *Resources and notes*; area sections: *Signals*, *People*, *Related projects*, *Resources*). Never copy the record into a hub.
7. **Cite.** Claims from external communication get a quoted, attributed blockquote. Resources list their evidence in `derived_from`.
8. **Index.** Add project/area hubs, shared resources, decisions without a project, and person profiles to the appropriate `_system/Index.md` section. Project-owned records are linked from their hub; streams are found there.
9. **Validate** with `python3 HARNESS/harness/validate.py`. Fix errors in your note before reporting.
10. **Report** the path, type, status and the hub it hangs on.

## Person notes

Create one when a new person appears in a work context and no note in `31 People/` matches the full name. Fill `role` and `organisation` only from evidence (an email signature, a meeting). Do not create people for automated senders or first-name-only mentions.
