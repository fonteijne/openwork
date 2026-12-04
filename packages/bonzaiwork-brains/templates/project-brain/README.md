# Shared PARACODE project brain — starter

This repository is a **copyable starting point** for one shared knowledge brain belonging to one project. It is designed for asynchronous collaboration through GitLab; it is not a live collaboration service, and it does not provide real-time co-editing.

## Repository boundary

Each user's BonzaiWork brain remains their personal workspace. Keep this project brain in a **separate GitLab repository and local clone**, alongside the BonzaiWork brain rather than inside it:

```text
~/BonzaiWork/
  BonzaiWork/                         # personal brain; do not sync wholesale
  Project-brain-<project>-<id>/        # clone of this project's GitLab repository
```

Only intentionally shareable project knowledge belongs here. A repository member can generally read the entire repository and can keep an existing clone after access is revoked. GitLab membership is repository-level access, not per-note privacy. Do not commit secrets, credentials, personal intake, private journals, or unrelated project content.

## Getting started

1. An authorized maintainer creates a **separate GitLab project/repository** in the organization's approved visibility tier for the intended member set.
2. Copy this starter into that repository. Do not nest it inside a user's personal brain.
3. Add contributors through the organization's approved GitLab membership process. Configure branch protection and merge-request approvals using the checklist below.
4. Clone the repository beside the user's personal BonzaiWork brain. Use the repository's configured remote as the canonical shared copy; work only on a topic branch.
5. Before creating the real project hub, confirm its exact name and outcome with the project owner. Use `HARNESS/vault/project-create.md`, the Registry, and the project template; never leave a fake/example hub in the shared Index.
6. Review this starter's unresolved configuration and policy questions before using it with real project data.

## Collaboration contract

- `main` (or the explicitly selected default branch) is the canonical merged state. Contributors work asynchronously on short-lived branches and submit merge requests.
- A maintainer must review the scope, provenance, and sharing suitability. Merge only after required review and a passing pipeline.
- GitLab CI checks PARACODE structure and its unit tests. It cannot establish that claims are true, evidence is authentic, a human actually approved a change, access policy is configured correctly, or external policy is satisfied.
- Resolve conflicts explicitly by reviewing both sides and preserving evidence. Do not use automatic last-write-wins, force pushes to the protected branch, or shared-folder auto-sync.
- Capture private material in personal workspaces. Shareable contributions begin as separate files on topic branches; the shared `00 Inbox/` is visible to every repository member and is not private intake. Triage before promotion.
- Keep streams append-oriented. Edit curated stocks carefully and cite new claims. An accepted ADR is immutable; a changed decision is a new ADR, accepted by a human, with supersession links.
- Keep one canonical file per fact. Hubs and indexes link to records; they do not duplicate their contents.

## PARACODE

`_system/Registry.md` is the vocabulary, metadata, and routing authority. Do not add a type, field, or tag just to represent GitLab collaboration. PARACODE keeps these axes distinct:

- `type` and canonical path: what a record is;
- `code_stage`: capture, organize, distill, or express;
- `status`: trust/lifecycle state;
- `tags`: registered subject matter only.

The validator checks structure and routing, not semantic truth or authorization. Review relevant records and source evidence before relying on them.

## GitLab maintainer checklist

Configure these settings in GitLab itself; a repository file cannot enforce instance/group permissions:

- [ ] Choose the approved group, project name, visibility, and retention policy.
- [ ] Protect the default branch: disallow direct pushes and force pushes; allow merges only through merge requests.
- [ ] Require at least the organization's chosen number of eligible approvals.
- [ ] Require a successful pipeline before merge; do not allow pipeline failure to be bypassed except through the documented owner process.
- [ ] Define who may manage members, approvals, runners, and protected-branch settings.
- [ ] Confirm runners can access the public `python:3.12-slim` image, or replace it with an approved image that has Python 3.12 and no project secrets.
- [ ] Confirm the repository contains no data whose confidentiality or contractual restrictions conflict with repository-wide visibility.

## Configuration to settle before production use

- GitLab host, group/project path, repository URL, and default branch.
- Project owner, maintainers, reviewers, approval count, and membership lifecycle.
- Approved runner/image policy, retention/backups, and incident/revocation process.
- The authoritative meaning, source, scope, and enforcement of **OKF**. No definition was provided to this starter; do not guess the acronym or claim compliance.
- Which evidence may be copied or summarized into the shared brain, and who can approve promotion to `active` or acceptance of an ADR.

## Scaffold map

- `AGENTS.md`, `CLAUDE.md`: repo-scoped agent router and thin adapter.
- `_system/Registry.md`, `_system/Index.md`, `_system/templates/`: schema, navigation, and templates.
- `HARNESS/MAP.md`, `HARNESS/vault/`: portable project-safe workflows. Shared contributions begin as separate files; shared streams are not assumed to support concurrent appends.
- `HARNESS/harness/validate.py`, `HARNESS/harness/tests/`: structural validator and tests.
- `.gitlab-ci.yml`: validation and tests only; no credentials, deployment, or external mutation.
- `.gitlab/merge_request_templates/Knowledge-Change.md`: contribution review checklist.

The starter intentionally has no project-specific hub, people, decisions, or source content. Empty content roots use `.gitkeep` only to preserve the intended layout. Create real records only after the project owner confirms the shared scope.
