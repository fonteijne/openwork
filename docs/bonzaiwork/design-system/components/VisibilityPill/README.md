# VisibilityPill

Header pill that states who can see a session: "Only you" (lock, off-white) or "Everyone in project" (people, blue tint).

## Props
- `shared`: `false` (default) or `true`.
- `label`: overrides the text.

## Rules
- Every session starts as **Only you**; sharing is a deliberate change made from the session menu (Visibility submenu), never from this pill — it is status, not a control.
- Sits left of the ··· button in the 52px workspace header; hide it when the chat pane is narrower than 520px.
