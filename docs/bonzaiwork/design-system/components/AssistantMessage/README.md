# AssistantMessage

The agent's reply: Markdown prose straight on the white canvas, ending in one shared "Copy · HH:MM" footer.

## Props
- `children`: rendered Markdown — `h1`–`h4`, `p` (`p.lead` for an intro), `ul`/`ol` (`ol.num-list` with `span.num-idx` for the numbered style), `blockquote`, `code.inline-code`, `p.note-small`, plus any card component.
- `time`: completion time for the footer ("14:04"). `onCopy`: called by Copy.

## Rules
- Prose uses the *Assistant prose* styles: body 16px/1.7 at weight **400** in `ds-t-body-ink`; strong is 600 `ds-ink`. Never set long prose at 500.
- Reading column 720px (780 / 840 on wide panes). Blocks inside a reply are `ds-sp-body` (20px) apart; h2 gets 22px above.
- No card around plain prose. Only interactive controls, copyable text and tool output get a surface.
- Blockquote = 2.5px `quote-rule` left line on white, `ds-ink-muted` text — for editorial notes ("Let op:"), never for the user's words.
- One footer per turn, at the very bottom, even when Worked traces repeat mid-turn.
