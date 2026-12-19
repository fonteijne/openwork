# SidebarItem

A 34px row in the 240px sidebar: a page icon or a session status glyph, then the label.

## Props
- `label`, `icon` (page items: `forYou`, `tasks`, `folder`, `mic`, `settings`) or `status` (session rows), `active`, `onClick`.

## Rules
- On `ds-bg-shell`. Hover = white at 55%; active = white `ds-bg-active-nav` chip with `ds-shadow-active-nav`.
- Section labels (`div.sb-section`): "Pinned", "Recent sessions" — 11px uppercase, `ds-ink-kicker`, 22px above.
- The sidebar hides below 920px viewport width.
