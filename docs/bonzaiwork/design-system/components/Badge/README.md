# Badge

Read-only metadata: status words and tags that sit beside a title. Badges are never clickable.

## Props
- `tone`: `pending` (amber tint, `ds-amber-ink`, 6px corners) · `chosen` (green tint, resolved decision) · `approval` (round amber badge inside an approval card) · `tag` (6px-corner neutral tag, `ds-ink-muted`) · `recommended` (small blue tint pill beside an option title) · `done` (plain `ds-green` text "✓ Done") · `stopped` (neutral pill).
- `children`: one or two words.

## Rules
- Static badges use `ds-r-tag` (6px) or bare text so they never read as buttons; interactive chips (SourceChip, McpChip) are pills with borders.
- Status words always carry a ✓ or a word — never colour alone.
