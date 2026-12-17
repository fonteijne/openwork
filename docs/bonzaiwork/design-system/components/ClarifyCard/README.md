# ClarifyCard

The agent's structured question (OpenWork `question` tool) rendered inline: a blue kicker, the question, radio options with the recommended one first, and one Confirm button.

## Props
- `kicker` ("Decision · Side panel"), `question`.
- `options`: `[{id, title, sub, recommended, other}]` — `other: true` reveals a free-text input.
- `value`: preselected option id (defaults to the first). `onConfirm(value)`.

## Rules
- Recommended option goes first and carries the "Recommended" badge; it is preselected.
- A chosen option is calm (blue hairline, 3% tint) so the single primary CTA stays the loudest thing.
- After confirming: pill "✓ Chosen", status "✓ Saved: …", button becomes "Update".
