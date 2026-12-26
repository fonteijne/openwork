# Spec check at the end of a development turn

| | |
|---|---|
| **Status** | **Built and in use in the repository.** In `nightly` since 19 December 2026 (merge `63dafba4`, PR #75). Repository tooling: no change to the BonzaiWork app, no feature flag. The hook and its tests did not change between that merge and the commit below. |
| **As of** | 25 December 2026, code read at commit `986ab2457`. First version: 18 December 2026, commits `80569f75` and `966aed4f`. |
| **Decisions** | In the knowledge base: [first the product spec, then the code](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md), [the knowledge base is maintained by a session hook](../../kennisbank/knowledge/besluiten/platform/kennisbank-via-sessiehook.md), [every part of BonzaiWork has a spec and a plan as built](../../kennisbank/knowledge/besluiten/platform/specificaties-voor-het-hele-product.md). |
| **Borders on** | [ontwikkelproces](../ontwikkelproces/spec.md) (the knowledge-base part of the same hook, CI and the check before a push), [upstream-fork](../upstream-fork/spec.md) (`PATCHES.md` and why shared OpenWork files differ), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (what the packaging files do), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) (the workflows that ship with the agent), [releaseschakelaars](../releaseschakelaars/spec.md) (the feature registry). |

The spec-first rule in [AGENTS.md](../../../../AGENTS.md#bonzaiwork-spec-driven-development)
can be missed in a long session. Before Claude Code finishes a turn that changes
BonzaiWork product files, the check asks it to review the affected product spec,
plan and test evidence, alongside the existing knowledge-base review.

## The rule the reminder points to

The section "BonzaiWork: spec-driven development" in `AGENTS.md` applies to every
BonzaiWork bug fix or feature. `CLAUDE.md` imports `AGENTS.md`, so Claude Code
reads it. The order, in the implementation worktree:

1. **Spec first.** Before changing product code, update the existing product spec,
   or create `docs/bonzaiwork/specs/<topic>/spec.md` if none covers the behavior.
   State the user problem, the intended behavior and observable acceptance
   criteria, including what must stay unchanged. Distinguish proposed from shipped
   behavior. Resolve open product decisions before implementing the affected
   behavior.
2. **Plan.** Write or update the adjacent `plan.md`: the implementation approach,
   how each criterion is verified, and rollout and rollback when applicable. The
   [team knowledge spec](../teamkennis/spec.md) and its plan are the example for
   the distinction between what and how.
3. **Implement and verify.** Add or extend runnable tests for the acceptance
   criteria. For a bug, reproduce the reported failure before the fix when possible
   and keep a regression test. The repository skills `write-a-spec` (which test
   layer) and `run-tests` (how to verify on the relevant surface) support this step.

Spec, plan, code and tests go in the same PR, with a link to the test evidence and
a report of failed, skipped or blocked criteria. A criterion that cannot be met is
raised for a decision; the spec is not changed to match the code.

## Acceptance criteria

| ID | Observable behavior |
| --- | --- |
| S1 | A product change made since the session started prompts a spec review, whether the change is staged, unstaged, untracked, or already committed. Unchanged work already present at session start does not prompt again. |
| S2 | The reminder asks for the relevant spec and plan, or why the existing documents still cover the change. It asks for runnable evidence and for unmet criteria to be reported, not written away. |
| S3 | If editing a spec topic leaves it with only `spec.md` or only `plan.md`, the reminder names the missing file. A clean turn, unrelated changes and test-only changes do not otherwise prompt a spec review. |
| S4 | The reminder can pause the stop once for the changed state. It stays quiet on the same state and does not block a stop already being retried by a hook. Each session in each worktree has its own state. |
| S5 | The existing knowledge-base check still runs. If it cannot run, the spec check can still surface its findings. The spec check never generates docs, stages files, commits or makes network calls. |
| S6 | A failure of the hook itself never keeps a session from stopping. If the spec check fails, a message says so and asks for a manual review. |

These criteria are about the spec check. The knowledge-base check in the same hook
has its own rules: it can pause a stop for test files, for documentation under
`docs/bonzaiwork/`, and on a retried stop, and it writes files in the knowledge
base. See [ontwikkelproces](../ontwikkelproces/spec.md).

## Which files count as product files (S1, S3)

The rules apply in this order, on the path from the repository root:

1. These six files always count: `apps/desktop/electron-builder.bonzaiwork.mjs`,
   `apps/server/src/downstream-hooks.ts`, `apps/server/src/server.ts`,
   `apps/server/src/opencode-v2-session-home.ts`,
   `apps/server/src/managed-opencode-v2.ts` and
   `packages/features/src/registry.ts`.
2. Any other path counts only if it starts with `apps/bonzaiwork/` or
   `packages/bonzaiwork-`. The second is a name prefix, so a new BonzaiWork package
   counts by itself.
3. Tests do not count: any path with a folder named `test`, `tests`, `__tests__` or
   `e2e`, and any file named `*.test.<ext>` or `*.spec.<ext>`.
4. Markdown (`.md`) does not count, except under
   `packages/bonzaiwork-harness/harness/` and `packages/bonzaiwork-brains/templates/`.
   Most Markdown is development documentation; these documents ship with the agent.
5. Everything else in those folders counts: code, styles, images, JSON,
   `package.json`, and `scripts/` folders inside the app and the packages, because
   packaging happens there.

So `scripts/bonzaiwork/`, other `docs/`, `.github/`, `.claude/`, `PATCHES.md`,
`AGENTS.md` and `apps/server/test/` do not count, and neither do files that Git
ignores. A change to this hook does not trigger its own reminder.

The shared engine files are listed on purpose although Git cannot tell which
consumer a change affects. The review can record that BonzaiWork is unaffected.

## When the reminder comes and when it is silent

**Product reminder (S1, S4)**

- The changed state is the set of product files that differ from the session start,
  with their contents. Another product edit brings the reminder back. Editing only a
  spec, plan or test does not.
- Staging or committing the same content does not bring it back (one exception for
  line endings is under Known limits).
- Undoing uncommitted product work that was there at session start is also a change.
- Only the last checked state is remembered. Going back to an earlier state, or
  undoing everything, stopping, and making the same change again, prompts again.
- The reminder also comes when spec and plan were already updated in the session.
  The check cannot judge whether they cover the change, so it asks once. Nor does it
  check afterwards whether the agent followed the reminder.
- On a stop that a hook caused to be retried, the spec check is skipped and
  remembers nothing. Product changes made during that retry are asked about at the
  next ordinary stop.

**Missing companion (S3)**

- A topic is the folder of a `spec.md` or `plan.md` under `docs/bonzaiwork/specs/`
  that changed since the session started. A topic that was already incomplete and
  is not touched is not reported.
- A topic in which both files are gone is not reported.
- Other files in a topic folder (such as `release-switch.md`) neither trigger this
  check nor count as a companion.
- It has its own memory, so it can come with or without the product reminder.

**No check at all**

- Outside Claude Code: other agents (Codex, OpenCode) do not have this hook. There
  the rule in `AGENTS.md` applies without a reminder.
- Without `bun` on the path, outside a Git repository, in a repository without a
  commit, or when neither `docs/bonzaiwork/kennisbank/knowledge/` nor
  `docs/bonzaiwork/specs/` exists: no output.
- When the hook itself fails, for example on an unreadable state file: both checks
  are skipped with the message `Kennisbank-hook overgeslagen: <error>`.

## Texts (S2, S3, S6)

Product files changed:

```
BonzaiWork product specs: this session changed product files:
- <path>

Before finishing, follow the spec-driven development section of AGENTS.md. Update or link the relevant spec.md and plan.md under docs/bonzaiwork/specs/. If the existing documents still cover the change, say which ones and why. Report the runnable acceptance or regression evidence and any failed, skipped or blocked criteria. If a criterion cannot be met, raise it for a decision instead of changing it to match the code. Do not commit.
```

Companion file missing:

```
BonzaiWork product specs: these edited topics are missing a companion file:
- docs/bonzaiwork/specs/<topic>/plan.md
```

Paths are sorted. A list shows at most 12; the rest becomes one line
`- … en nog <number>`. That line is Dutch because the Dutch knowledge-base reminder
uses the same list. If several reminders apply, they arrive as one, separated by a
blank line: product files, missing companion, then those of the knowledge base.

The spec check itself failed (a message, not a pause):

```
BonzaiWork: could not check the product spec. Review the spec, plan and test evidence manually.
```

## Why this way, and what was not chosen

- **Spec first, not afterwards.** With a spec written after building, the evidence
  follows the code instead of the requirement
  ([decision](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md)).
- **A local backstop, not a CI gate.** The check cannot tell from Git whether a spec
  was written first, covers the change, or has passing tests. The agent still
  reviews those questions against the product requirements.
- **In the existing Stop hook.** Both reviews arrive in one response, so they cannot
  interrupt each other.
- **A hook in the repository, inside the session.** A hook in a personal
  `~/.claude/settings.json` would be missing for colleagues and in new worktrees; a
  separate session afterwards would miss what was decided in the conversation
  ([decision](../../kennisbank/knowledge/besluiten/platform/kennisbank-via-sessiehook.md)).
- **Not recorded:** why the reminder comes once per state rather than until the
  documents change, why a list stops at 12 paths, and why this reminder is English
  next to a Dutch one.

## Known limits

- Git cannot tell who made a change. Product files that arrive by pulling, merging or
  switching branches during a session count, and so do those of another session in the
  same worktree.
- Without a recorded session start there is no baseline, and the reminder may cover
  work that predates the session. If there is also no state file yet, commits made
  earlier in that session are not seen; uncommitted work is.
- The list of six shared files is kept by hand. These OpenWork files also carry
  BonzaiWork changes (see `PATCHES.md`) and do not trigger the reminder:
  `apps/server/src/engine-v2-preview.ts`,
  `apps/server/src/organization-provider-gate.ts`,
  `apps/desktop/electron/updater.mjs` and `apps/desktop/electron/app-menu.mjs`.
- If Git converts line endings (`core.autocrlf`), staging a file with Windows line
  endings counts as a new state and prompts once more.

## Open questions

- **OV-01** Should the four files above be on the list? No reason for leaving them out
  is recorded.
- **OV-02** Should the hook tests run in CI or before a push? They run only by hand; no
  reason is recorded.

See [plan.md](plan.md) for how the hook is built and how to verify it.
