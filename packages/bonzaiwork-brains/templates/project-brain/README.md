# Shared PARACODE project brain — starter

This repository is a **copyable starting point** for one shared knowledge brain belonging to one project. It is designed for asynchronous collaboration through Git (GitLab or GitHub); it is not a live collaboration service, and it does not provide real-time co-editing.

Team members work with it through BonzaiWork, where it is the project's team knowledge. BonzaiWork keeps its own copy that only receives: nobody works in it. A member shares something only on request (the `/delen` command): they choose what goes, confirm it on a card, and BonzaiWork writes it as notes and sends it straight to the default branch.

## Repository boundary

Each user's personal BonzaiWork brain ("Mijn agent") remains their personal workspace, and every project has its own working folder in it. Keep this project brain in a **separate repository**, never inside a personal brain. BonzaiWork holds the team's copy in its own folder and shows it to a project's sessions as read-only `_gedeeld/`. Only what a member shares on request leaves the personal brain.

Only intentionally shareable project knowledge belongs here. A repository member can generally read the entire repository and can keep an existing clone after access is revoked. Repository membership is repository-level access, not per-note privacy. Do not commit secrets, credentials, personal intake, private journals, or unrelated project content.

## Getting started

1. An authorized maintainer creates a **separate, empty repository** (GitLab or GitHub) in the organization's approved visibility tier for the intended member set.
2. Add contributors through the organization's approved membership process, with write access. Configure the default branch using the checklist below: members must be able to push to it directly.
3. The first member adds the empty repository to a project in BonzaiWork. BonzaiWork sets it up with this starter in one commit; later members receive it. Do not nest it inside a user's personal brain.
4. Before creating the real project hub, confirm its exact name and outcome with the project owner. Use `HARNESS/vault/project-create.md`, the Registry, and the project template; never leave a fake/example hub in the shared Index.
5. Review this starter's unresolved configuration and policy questions before using it with real project data.

## Collaboration contract

- `main` (or the explicitly selected default branch) is the canonical state. Members send to it directly, one commit per share, in their own name. There are no merge requests and no approval step after the push.
- The review happens before sharing: the member sees exactly what goes on a card and confirms it. Scope, provenance, and sharing suitability are theirs to judge; every repository member can read what they share.
- CI checks PARACODE structure and its unit tests after a push. It cannot establish that claims are true, evidence is authentic, a human actually approved a change, access policy is configured correctly, or external policy is satisfied. A failing pipeline does not undo a share; a maintainer fixes the structure afterwards.
- If a colleague changed the same note first, BonzaiWork does not overwrite it: the member's version stays in their own working folder and they are told. Never use last-write-wins, force pushes, or shared-folder auto-sync. Anyone editing this repository with other tools pulls first and keeps changes small.
- Capture private material in personal workspaces. Only material approved for every repository member goes here; the shared `00 Inbox/` is visible to every repository member and is not private intake. Triage before promotion.
- Keep streams append-oriented. Edit curated stocks carefully and cite new claims. An accepted ADR is immutable; a changed decision is a new ADR, accepted by a human, with supersession links.
- Keep one canonical file per fact. Hubs and indexes link to records; they do not duplicate their contents.

## PARACODE

`_system/Registry.md` is the vocabulary, metadata, and routing authority. Do not add a type, field, or tag just to represent collaboration. PARACODE keeps these axes distinct:

- `type` and canonical path: what a record is;
- `code_stage`: capture, organize, distill, or express;
- `status`: trust/lifecycle state;
- `tags`: registered subject matter only.

The validator checks structure and routing, not semantic truth or authorization. Review relevant records and source evidence before relying on them.

## Maintainer checklist

Configure these settings on the repository host itself (GitLab or GitHub); a repository file cannot enforce instance/group permissions:

- [ ] Choose the approved group, project name, visibility, and retention policy.
- [ ] Allow members with write access to **push directly** to the default branch (GitLab: *Allowed to push and merge* includes Developers; GitHub: no rule that requires a pull request). BonzaiWork sends straight there and does not open merge requests.
- [ ] Disallow force pushes and deletion of the default branch.
- [ ] Do not require approvals, signed commits, or a passing pipeline before a push: BonzaiWork does not sign commits, and a required check would turn every share away.
- [ ] Define who may manage members, runners, and branch settings.
- [ ] Confirm runners can access the public `python:3.12-slim` image, or replace it with an approved image that has Python 3.12 and no project secrets.
- [ ] Confirm the repository contains no data whose confidentiality or contractual restrictions conflict with repository-wide visibility.

## Configuration to settle before production use

- Repository host (GitLab or GitHub), group/project path, repository URL, and default branch.
- Project owner, maintainers, and membership lifecycle.
- Approved runner/image policy, retention/backups, and incident/revocation process.
- The authoritative meaning, source, scope, and enforcement of **OKF**. No definition was provided to this starter; do not guess the acronym or claim compliance.
- Which evidence may be copied or summarized into the shared brain, and who can approve promotion to `active` or acceptance of an ADR.

## Scaffold map

- `AGENTS.md`, `CLAUDE.md`: repo-scoped agent router and thin adapter.
- `_system/Registry.md`, `_system/Index.md`, `_system/templates/`: schema, navigation, and templates.
- `HARNESS/MAP.md`, `HARNESS/vault/`: portable project-safe workflows. Shared contributions begin as separate files; shared streams are not assumed to support concurrent appends.
- `HARNESS/harness/validate.py`, `HARNESS/harness/tests/`: a structural validator and its tests, a tool for a maintainer outside BonzaiWork (for example in CI). BonzaiWork never runs the validator, and no workflow or instruction for an AI asks for it: code from the team's repository never runs on a member's computer.
- `.gitlab-ci.yml`: validation and tests only; no credentials, deployment, or external mutation.
- `.gitlab/merge_request_templates/Knowledge-Change.md`: optional checklist for someone who proposes a change with a merge request of their own; BonzaiWork does not use it.

The starter intentionally has no project-specific hub, people, decisions, or source content. Empty content roots use `.gitkeep` only to preserve the intended layout. Create real records only after the project owner confirms the shared scope.
