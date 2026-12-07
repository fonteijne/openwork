# HARNESS — portable workflows

Runtime-independent procedures for this brain. Every runtime (Claude Code, Hermes, Codex, voice) follows the same task file; runtime folders may only point here.

## Boundaries

- Read only the files the selected route names.
- Keep the human in control: a workflow names its approval gate before any destructive or outward-facing step.
- Leave inspectable evidence: a file path, a draft, or an explanation of why no artifact applies.
- Verify with a different check than the one that performed the action. The validator is one such check.
- Fail loudly when a route, field or required context is missing. Do not improvise outside the task file.

Read `MAP.md` to select the route. When changing or adding a feature/system, read `../ARCHITECTURE.md` for design principles, ownership rules, and extension guidance; this guide does not replace the canonical task procedures.
