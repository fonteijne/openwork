# SubagentCard

One parallel subagent's result as an expandable card: robot glyph, name, one-line outcome and duration, Done state; findings on expand.

## Props
- `name`, `summary`, `status`: `done` (default) · `running` (pulsing blue dot) · `stopped`; `findings` (string list) or `children`; `open`.

## Rules
- Group parallel subagents under `div.subagent-group` with a `span.subagent-group-label` kicker ("Parallel subagents (2)").
- Show outcomes, not raw agent logs.
