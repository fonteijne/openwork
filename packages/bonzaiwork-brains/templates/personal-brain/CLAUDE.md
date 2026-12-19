# CLAUDE.md — Claude Code adapter

@AGENTS.md

## Claude Code specifics

- This file is a thin runtime alias. All procedures live in `HARNESS/`; do not copy them into `.claude/skills/`.
- When Claude Code runs from this folder, the parent vault's `CLAUDE.md` also loads. Inside `paracode-brain/`, `AGENTS.md` above wins for folder layout, schema and workflows. The parent's global invariants (session blocks, `uren` and `tm` only via their CLIs, human in the loop, no publishing without approval) still apply.
- Start a session by reading `SOUL.md` and `USER.md`, then route via the table in `AGENTS.md`.
- After structural changes run `python3 HARNESS/harness/validate.py` and report its result.
