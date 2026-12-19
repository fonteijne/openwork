# Spec check implementation plan

[spec.md](spec.md) defines the behavior. Extend the existing Claude Code
`SessionStart` and `Stop` command in
[`kennisbank-hook.ts`](../../../../scripts/bonzaiwork/kennisbank-hook.ts). Use the
same hook result for both reviews so they cannot interrupt each other.

- **S1–S3:** Record the starting change state and compare it with the tracked,
  staged and untracked changes at stop. Watch the BonzaiWork app and packages,
  plus shared server, feature and packaging files that can affect them. Exclude
  documentation and tests from the product trigger, except for checking the
  companion file in edited spec topics. Shipped Markdown workflows and
  templates count as product files.
- **S4:** Store the spec review fingerprint in the per-session state in the
  worktree's Git directory. On a hook-triggered continuation, leave the spec
  check quiet.
- **S5:** Prepare the spec reminder independently of knowledge-base validation.
  Leave knowledge generation, staging and publication unchanged.

Verify with `bun test scripts/bonzaiwork/kennisbank-hook.test.ts`: feed synthetic
hook events to the configured commands in temporary Git repositories, including
a linked worktree. Check the reminders and their absence, and the state location.
No app, live integrations or credentials are needed. A session already running
when this change lands may see a reminder for work that predates it; new sessions
record a baseline at `SessionStart`. To roll back, revert the spec check while
retaining the existing knowledge-base hook registration.
