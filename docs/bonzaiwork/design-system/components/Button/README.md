# Button

Four button roles at two fixed heights: one **primary** CTA per card or view, secondary for the alternatives, ghost for the quiet escape, and compact 28px inline / quiet buttons.

## Props
- `variant`: `primary` (34px, `ds-cta-bg` gradient, `ds-pill-active-ink` label, `ds-shadow-cta`) · `secondary` (34px, `ds-bg-control`, `ds-border-control`, `ds-shadow-control`) · `ghost` (34px, transparent, `ds-ink-muted`; hover turns `ds-danger` — use for Deny / Undo) · `inline` (28px secondary, e.g. "Open beside reply", "Retry") · `quiet` (28px text button, e.g. "Copy", "Download").
- `icon`: optional icon name from `BonzaiWork.icons` (13px).
- Any native button attribute (`onClick`, `disabled`, `aria-*`).

## Rules
- All buttons are pills (`ds-r-pill`). Label sentence case, verb first: "Allow", "Always allow", "Confirm choice", "View in panel".
- Exactly one primary per card. Energetic Blue is reserved for that one action — never colour a secondary blue.
- Hover is neutral: secondary goes to `#f5f4f1` with a darker hairline, no lift. Only the primary lifts 1px.
- Disabled primary: `ds-cta-disabled-bg` with `ds-cta-disabled-ink`, no shadow.
- Order in a card footer: primary, secondary, ghost (left to right).
