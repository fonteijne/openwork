# CLAUDE.md — Claude Code adapter

@AGENTS.md

## Claude Code specifics

- This file is only a thin alias. Keep procedures in `HARNESS/`; do not duplicate them in runtime-specific skill files.
- Start by reading this router, then follow the requested workflow in `HARNESS/MAP.md`.
- Before proposing a merge, run `python3 HARNESS/harness/validate.py` and `python3 -m unittest discover -s HARNESS/harness/tests -v`.
