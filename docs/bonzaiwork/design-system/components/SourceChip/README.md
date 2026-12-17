# SourceChip

A 26px interactive chip for a source the agent used; clicking opens it as a tab in the side panel.

## Props
- `label`: file or site name. `meta`: short locator ("§4", "14 dec").
- `icon`: `file` (default) or `globe` for web pages.
- `active`: true while its tab is open in the side panel (blue tint and border).
- `onClick`.

## Rules
- Sources live strictly inside a WorkedTrace, under the "Sources" label — never loose in prose.
- Text files and links open in the side panel; images open in the lightbox instead.
