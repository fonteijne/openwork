# SessionStatus

The 15px status glyph that replaces the chat icon in front of every session in the sidebar and window tabs.

## Props
- `status`: `idle` (quiet chat bubble, inherits ink) · `running` (spinning arc, `blue`) · `waiting` (`ds-amber` circle with !) · `ready` (unread completion, `ds-green` check circle) · `error` (`ds-danger` triangle).
- `label`: `true` for the default word, a string for your own, omitted for the bare icon.

## Rules
- Priority when a session has several: error > waiting > running > ready > idle.
- Idle shows zero status noise. Ready and error clear when the session is opened; waiting and running sessions bubble to the top of *Recent sessions*.
- The status is never colour alone: each state has its own shape (bubble, arc, !, ✓, triangle), and the tooltip names it.
- The running arc spins at 950ms per turn; under Reduce Motion it stands still.
