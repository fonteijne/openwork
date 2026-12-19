# PlanCard

The agent's live task list (OpenWork `todowrite`): title, "n / m done", and checkable rows with a tag.

## Props
- `title`, `items`: `[{text, tag, done, active}]`.

## Rules
- Completed items recede (green-tinted check, faded kicker ink); the open item anchors with a blue-outlined box and 600 ink. Never strike through the open item.
- Tags are 6px static tags.
