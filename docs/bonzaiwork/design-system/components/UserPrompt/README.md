# UserPrompt

The user's own message: a flat warm block (`ds-bg-subtle`, `ds-r-card`) that sticks to the top of the scroll area while its reply is read.

## Props
- `children`: the prompt text (string) or nodes. Set in the `prompt` style (15px/1.5, 500).
- `files`: optional `[{name, meta}]` rendered as FileChips.
- `stuck`: true while it is pinned at the top — only then does it get its lift shadow.

## Rules
- Flat at rest; the shadow appears only when stuck. No avatar, no "You" label.
- Gap to the reply below is `ds-sp-turn` (12px); gap between turns is `ds-sp-thread` (48px).
- Never confuse it with a blockquote (left rule on white) or a copy surface (`ds-bg-code`).
