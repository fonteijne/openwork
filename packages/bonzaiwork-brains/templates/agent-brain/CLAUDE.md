# CLAUDE.md — Claude Code adapter

@AGENTS.md

## Claude Code specifics

- This file is a thin runtime alias. All procedures live in `HARNESS/`; do not copy them into `.claude/skills/`.
- This folder stands on its own: `AGENTS.md` above is the only router. Keep the human in the loop; never publish, send or delete without an explicit yes.
- Start a session by reading `SOUL.md` and `USER.md`, then route via the table in `AGENTS.md`.
- After structural changes run `python3 HARNESS/harness/validate.py` and report its result.
