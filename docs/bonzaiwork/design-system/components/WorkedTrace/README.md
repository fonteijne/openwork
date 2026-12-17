# WorkedTrace

The collapsible "Worked" accordion that holds every tool call, step and source behind a reply, so the prose stays clean.

## Props
- `summary`: "Worked · {duration} · {n} steps · {n} sources" (tabular numerals).
- `steps`: `[{label, detail, duration, status: 'done'|'error'|'retry', retried}]` — flat list for 1–4 steps.
- `phases`: `[{title, duration, steps}]` — phased list for 5–15 steps; scrolls at `bw-worked-max-h`.
- `sources`: `[{label, meta, icon, active, onClick}]` → SourceChips under "Sources".
- `retried`: amber note in the summary ("2 retried").
- `open`: start expanded.

## Rules
- Collapsed by default once a reply is done; the summary is the only always-visible line.
- Three density tiers: flat (1–4 steps), phased (5–15), nested subagent fold (20+ calls). It may repeat mid-turn around a plain mid-turn update.
- Glyphs, not icons, in the log: ✓ done, ✕ error, ↻ retried (`retry-ink`).
- The expanded log is de-boxed: a 2px left hairline on a faint warm fill, not a full card.
