# Spec check: plan as built

| | |
|---|---|
| **Status** | Built. In `nightly` since 19 December 2026 (merge `63dafba4`, PR #75); unchanged since. No flag. |
| **As of** | 25 December 2026, code read at commit `986ab2457`. First version: 18 December 2026, commits `80569f75` and `966aed4f`, written as an implementation plan. |
| **Borders on** | [ontwikkelproces](../ontwikkelproces/plan.md): the knowledge-base part of the same script and state file, CI and the check before a push. |

[spec.md](spec.md) defines the behavior. The check is part of the existing Claude
Code `SessionStart` and `Stop` command in
[`kennisbank-hook.ts`](../../../../scripts/bonzaiwork/kennisbank-hook.ts). Both
reviews use the same hook result, so they cannot interrupt each other.

- **S1–S3:** Record the starting change state and compare it with the committed,
  tracked, staged and untracked changes at stop. Watch the BonzaiWork app and
  packages, plus a fixed list of shared server, feature and packaging files. Exclude
  documentation and tests from the product trigger, except for checking the
  companion file in edited spec topics. Shipped Markdown workflows and
  templates count as product files.
- **S4:** Store the starting state and two spec review fingerprints in the
  per-session state in the worktree's Git directory. On a hook-triggered
  continuation, leave the spec check quiet.
- **S5:** Prepare the spec reminder independently of knowledge-base validation.
  Leave knowledge generation, staging and publication unchanged.
- **S6:** Catch a failed spec check apart from the rest, and any other failure in one
  place, so the stop goes through.

## Registration and contract

Both events are registered in `.claude/settings.json`. Upstream ignores `.claude/*`,
so the file is tracked with `git add -f` and listed in `PATCHES.md`. The command is
`command -v bun >/dev/null 2>&1 || exit 0; bun "$CLAUDE_PROJECT_DIR/scripts/bonzaiwork/kennisbank-hook.ts" <mode>`:

| Event | Mode | `timeout` | `statusMessage` |
| --- | --- | --- | --- |
| `SessionStart` | `session-start` | 30 (seconds) | none |
| `Stop` | `stop` | 60 (seconds) | "Kennisbank controleren" |

There is no `SubagentStop` registration. The second `SessionStart` command in that
file belongs to [ontwikkelproces](../ontwikkelproces/plan.md).

**Input** is the JSON of Claude Code on stdin. The spec check uses `cwd` (the
repository root is `git rev-parse --show-toplevel` from there; without `cwd`, from the
folder of the process), `session_id` and `stop_hook_active` (only exactly `true`
counts).

**Output** is at most one line of JSON on stdout, and nothing when there is nothing to
say. `{"decision":"block","reason":"…"}` carries reminders, joined with a blank line in
this order: product files, missing companion, knowledge-base problems, knowledge-base
review. `systemMessage` carries messages that do not block, joined with a newline. Both
can occur in one result. The exit code is 0, also after an error.

## Which files count (S1, S3)

`isProductPath` applies these rules in order:

1. In `PRODUCT_ENTRYPOINTS`: yes. The list is `BONZAI_ENTRYPOINTS`
   (`apps/desktop/electron-builder.bonzaiwork.mjs`,
   `apps/server/src/downstream-hooks.ts`) plus `apps/server/src/server.ts`,
   `apps/server/src/opencode-v2-session-home.ts`,
   `apps/server/src/managed-opencode-v2.ts` and `packages/features/src/registry.ts`.
2. Not starting with one of `PRODUCT_FOLDERS` (`apps/bonzaiwork/`,
   `packages/bonzaiwork-`): no.
3. Matching `/\/(?:test|tests|__tests__|e2e)\/|\.(?:test|spec)\.[^/]+$/`: no. This also
   excludes test files that ship inside a brain template. `scripts/` was in this
   pattern at first; `966aed4f` took it out, so packaging scripts count.
4. Matching `/\.md$/i`: only if it also matches
   `/^packages\/bonzaiwork-(?:harness\/harness|brains\/templates)\//`.
5. Everything else: yes.

`specTopic` returns the folder of a path under `docs/bonzaiwork/specs/`, at any depth,
that ends in `/spec.md` or `/plan.md`, and otherwise null.

Do not confuse this with `WATCHED` and `IGNORED`: that is the wider list for the
knowledge-base review, in which tests and READMEs do count.

`PRODUCT_ENTRYPOINTS` is maintained by hand and not derived from `PATCHES.md`. When
BonzaiWork starts to depend on another shared file, add it. The files missing on the
reference date are under Known limits in [spec.md](spec.md).

## State (S4)

The file is `<state folder>/<session id>.json`. The state folder is the output of
`git rev-parse --git-path bonzaiwork-kennisbank`, resolved against the worktree root:
`.git/bonzaiwork-kennisbank/` in an ordinary checkout, the worktree's own Git directory
in a linked one. There Git returns an absolute path, so use `resolve`, not `join`: the
hook did use `join` before `80569f75`, and then wrote its state in a wrong place inside
the worktree. Characters in the session id outside `A-Za-z0-9_-` become `_`; without a
session id the name is `zonder-sessie`. Nothing cleans these files up. The state is
never in the checkout, so it cannot be committed.

The knowledge-base check uses the same file (type `State`). The spec check uses:

| Field | Type | Content |
| --- | --- | --- |
| `start` | string | `HEAD` when the state file was first created; it never moves, so commits made in the session stay visible. Shared with the knowledge base |
| `specsAtStart` | map from path to value, or `null` | The baseline: the snapshot at `SessionStart` |
| `specsReviewed` | string or `null` | SHA-256 (hex) of `JSON.stringify` of the sorted `[path, value]` pairs of the changed product files at the last check |
| `missingSpecsReviewed` | string or `null` | SHA-256 (hex) of `JSON.stringify` of the list of missing companion files at the last check |

A missing or wrongly typed field falls back to its empty value (`start` to the current
`HEAD`). The two fingerprints are independent. Every stop that runs the spec check
replaces both, by `null` when nothing is changed or missing; a reminder is given when the
new fingerprint is not `null` and differs from the stored one. With `stop_hook_active`
the spec check is not called and neither value changes.

## How a change is determined (S1)

1. `changesSince` collects candidate paths: `git diff --name-status -z --no-renames
   <start> --` (commits plus working tree) and `git ls-files --others
   --exclude-standard -z` (untracked, not ignored). NUL separators keep names with
   spaces intact; a rename is a deletion plus an addition.
2. `specSnapshot` keeps only product files and spec topic files, and adds those from
   `git diff --cached --raw --no-abbrev --no-renames -z <start> --` (the index). It maps
   each path to a value:
   - the working value: `100755:<blob>` if an executable bit is set, otherwise
     `100644:<blob>`, with the blob id from `git hash-object --no-filters`;
     `120000:<hash of the link target>` for a symbolic link; `not-a-file`; `deleted`; or
     `baseline` when the working file equals `start` and only the index differs;
   - the index value: `<mode>:<blob>` or `deleted`;
   - if the index differs from `start` and its value differs from the working value,
     both are stored with a NUL character between them. Otherwise only the working value
     is. The same content therefore keeps the same value after `git add` or a commit.
3. `session-start` stores the snapshot as `specsAtStart`, only if there is none yet. A
   second `SessionStart` with the same session id keeps the first baseline.
4. `stop` makes the snapshot again. A path has changed when its value differs from the
   baseline, in either direction and over the paths of both. Without a baseline the
   baseline is empty, so everything that differs from `start` counts.

`--no-filters` hashes the file as it is on disk. With `core.autocrlf`, a file with
Windows line endings has another blob id in the index, so staging it changes the value.

**Missing companion (S3).** `specReviewRequests` takes the topics of the changed paths
and checks with `lstat` whether `spec.md` and `plan.md` are regular files in the working
tree (a symbolic link counts as missing). A topic is reported only when exactly one is
absent.

`listedPaths` prints both lists: at most `MAX_LISTED` = 12 paths, then the remainder
line. The literal texts are in [spec.md](spec.md).

## Order and failure behavior (S5, S6)

Order in `main` at `stop`: read the state and collect the changes; run the spec check
(`specSnapshot`, `specReviewRequests`) in its own `try`; run the knowledge-base
maintenance (`maintain`) in its own `try`; write the state file; only then print the
result. `maintain` loads `okf.ts` and `kennisbank.ts` with a dynamic import, so a
missing package there does not touch the spec check (derived from the code).

| Situation | Result |
| --- | --- |
| `bun` is not on the path | The command exits silently |
| Not a Git repository, no `HEAD`, or neither `docs/bonzaiwork/kennisbank/knowledge` nor `docs/bonzaiwork/specs` | No output, no state file |
| The snapshot fails at `session-start` or `stop`, for example because the starting commit no longer exists | `systemMessage` "BonzaiWork: could not check the product spec. …" (`specSnapshotFailed`); no block for the spec; the knowledge-base part continues |
| Knowledge-base maintenance fails | Its own `systemMessage`; the spec reminder is still given in the same result |
| The state file or the input is not valid JSON, the mode is unknown, or any other error | Both checks are skipped with `systemMessage` "Kennisbank-hook overgeslagen: <error>" (`main().catch`). A broken state file is not repaired, so this repeats for that session until the file is removed |

## Verification

Verify with `bun test scripts/bonzaiwork/kennisbank-hook.test.ts`: feed synthetic
hook events to the configured commands in temporary Git repositories, including
a linked worktree. Check the reminders and their absence, and the state location.
No app, live integrations or credentials are needed. The tests take the commands from
`.claude/settings.json`, so the registration is tested too; the knowledge-base code is
replaced by stubs.

The tests do not run in CI (`bonzaiwork.yml`) or in the check before a push
(`prepush.ts`). Run them by hand after changing the hook.

| Criterion | Test in `kennisbank-hook.test.ts` |
| --- | --- |
| S1 | `reviews a <form> product change once and leaves Git unchanged` (unstaged, staged only, untracked, committed); `does not ask about unchanged work from before the session or a test-only edit` |
| S2 | The unstaged case checks five phrases of the reminder |
| S3 | `names the missing companion in an edited spec topic`; `a shipped Markdown workflow triggers review, unlike README edits`; `reviews packaging changes but not repository-only scripts`; the test-only edit above |
| S4 | The second stop in each `<form>` case; the unstaged case for a retried stop; `uses separate worktree state and still reviews specs if knowledge maintenance fails` |
| S5 | The same worktree test for failed maintenance; the comparison of `git status` before and after in each `<form>` case |
| S6 | No test for a failure of the spec check or the hook itself |

Run for this update on 26 December 2026 with the code at `986ab2457` (Linux, Bun 1.4.5):
9 passed, 0 failed. Tried by hand that day with a copy of the hook in a temporary
repository, not kept as tests: a list of 14 files, both files of a topic removed,
undoing work from before the session, returning to an earlier state, staging with
`core.autocrlf`, a broken state file and an unknown starting commit. They behaved as
described here.

Not tested: the six shared files, symbolic links, a real Claude Code session, what
happens when a timeout expires, and macOS and Windows for this update.

## Files

| File | What |
| --- | --- |
| `scripts/bonzaiwork/kennisbank-hook.ts` | The hook. The spec part: `isProductPath`, `specTopic`, `readIfPresent`, `specSnapshot`, `specReviewRequests`; shared: `loadState`, `changesSince`, `untrackedPaths`, `listedPaths`, `main` |
| `scripts/bonzaiwork/kennisbank-hook.test.ts` | The tests |
| `.claude/settings.json` | The registration |
| `AGENTS.md`, `CLAUDE.md` | The rule, and its import (`@AGENTS.md`) for Claude Code |
| `PATCHES.md` | The rows for `AGENTS.md`, `CLAUDE.md` and `.claude/settings.json` |
| `docs/bonzaiwork/kennisbank/AGENTS.md` | Points to this spec from the section on the hook |

## Rollout and rollback

A session without a baseline may see a reminder for work that predates it. That held
for sessions already running when the check was introduced in December 2026, and still
holds when `SessionStart` did not run; other sessions record a baseline at
`SessionStart`. To roll back, revert the spec check while retaining the existing
knowledge-base hook registration. Removing the registration also stops the
knowledge-base check.
