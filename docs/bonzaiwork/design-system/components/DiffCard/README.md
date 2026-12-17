# DiffCard

An applied file edit (OpenWork `edit` part): file and +/− counts in the head, the changed lines, and Undo / View.

## Props
- `file`, `tool` (default "edit"), `lines`: `[{type:'ctx'|'del'|'add', text}]`, `status` (default "File updated"), `onUndo`, `onView`, `viewLabel`.

## Rules
- The edit is already applied; Undo reverts it. Removed lines `diff-del-ink` on a red tint, added `diff-add-ink` on a green tint, context muted — and every line keeps its − / + prefix so colour is never the only signal.
- Wrapped lines hang-indent under their prefix.
