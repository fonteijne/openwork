# CommandPart

A collapsible bash / command tool part: one summary line with the command, exit code and duration; output on expand.

## Props
- `command`, `exit` (default 0; non-zero shows in `ds-danger`), `duration`, `output`, `open`, `title` (default "Command executed").

## Rules
- Collapsed by default. Exit 0 is green mono text, never a badge.
- Output uses the `code-sm` style on `ds-bg-code`.
