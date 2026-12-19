# PanelTab

A tab in the side panel's 52px tab bar: Markdown document (file icon) or Browser (globe). 30px tall, same 9px shape as window tabs.

## Props
- `label`, `icon` (`file` | `globe`), `selected`, `onSelect`, `onClose`, `title`.

## Rules
- Only two tab types exist: styled Markdown and Browser, scoped per session. Closing the last tab collapses the panel.
- The selected tab's icon turns blue; its SourceChip in the chat shows as active.
