# FileChip

A pill naming a file the user attached to their prompt, with its size.

## Props
- `name`: file name as uploaded.
- `meta`: size or short meta ("14 KB").

## Rules
- Lives only inside a UserPrompt (white pill on the warm prompt fill, `user-rule` border). Files the agent read are SourceChips inside Worked, not FileChips.
