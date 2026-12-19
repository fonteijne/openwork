# Spec check at the end of a development turn

**Status:** Implemented and tested in this change; no change to the BonzaiWork app.

The spec-first rule in [AGENTS.md](../../../../AGENTS.md#bonzaiwork-spec-driven-development)
can be missed in a long session. Before Claude Code finishes a turn that changes
BonzaiWork product files, it should review the affected product spec, plan and
test evidence, alongside the existing knowledge-base review.

## Acceptance criteria

| ID | Observable behavior |
| --- | --- |
| S1 | A product change made since the session started prompts a spec review, whether the change is staged, unstaged, untracked, or already committed. Unchanged work already present at session start does not prompt again. |
| S2 | The reminder asks for the relevant spec and plan, or why the existing documents still cover the change. It asks for runnable evidence and for unmet criteria to be reported, not written away. |
| S3 | If editing a spec topic leaves it with only `spec.md` or only `plan.md`, the reminder names the missing file. A clean turn, unrelated changes and test-only changes do not otherwise prompt. |
| S4 | The reminder can pause the stop once for the changed state. It stays quiet on the same state and does not block a stop already being retried by a hook. Each worktree has its own state. |
| S5 | The existing knowledge-base check still runs. If it cannot run, the spec check can still surface its findings. The spec check never generates docs, stages files, commits or makes network calls. |

This is a local backstop, not a CI gate. It cannot tell from Git whether a spec
was written first, covers the change, or has passing tests. The agent still
reviews those questions against the product requirements.

See [plan.md](plan.md) for how to verify the hook.
