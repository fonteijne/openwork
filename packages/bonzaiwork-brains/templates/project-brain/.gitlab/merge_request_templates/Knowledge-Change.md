<!-- BonzaiWork sends shared notes straight to the default branch and opens no merge requests. Use this checklist only when someone proposes a change with a merge request of their own. -->

## Change summary

What shared project knowledge is being added or changed, and why?

## Scope and ownership

- [ ] The record has one canonical file and follows the PARACODE Registry route.
- [ ] This change contains only information approved for all members of this GitLab project.
- [ ] Personal intake, credentials, private session notes, and unrelated project material are excluded.

## Provenance and trust

- [ ] New factual claims cite their source; distilled knowledge links to its evidence.
- [ ] The PARACODE `status` and `code_stage` reflect the record's current state.
- [ ] Accepted ADRs are unchanged; a changed decision is proposed as a new ADR with supersession links.

## Validation and review

- [ ] `python3 HARNESS/harness/validate.py` passes.
- [ ] `python3 -m unittest discover -s HARNESS/harness/tests -v` passes.
- [ ] Conflicts were reconciled explicitly; no last-write-wins assumption was used.
- [ ] The sharing scope has been checked by someone other than the author.

## OKF / external policy

If this change depends on an external policy, cite its authoritative source and scope. The starter's OKF definition and enforcement are unresolved; do not infer them.
