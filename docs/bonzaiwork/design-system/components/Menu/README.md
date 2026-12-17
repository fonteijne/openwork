# Menu

The session ··· menu: 242px white floating list with icon rows, separators, submenus and one destructive item last.

## Props
- `items`: `[{label, icon, danger, submenu, checked, onClick}]` or `'separator'`. Use `checked` (true/false) for single-choice submenus (shows ✓ in front).

## Rules
- Floating layers are always opaque white with `ds-shadow-float` and `ds-border-card`. Rows 13px 500, 8px radius, `field` hover.
- Destructive items (`danger`) go last, in `ds-danger`, after a separator. Submenus open to the left.
- In the app it is absolutely positioned under its button; `bw-static` places it in flow for docs.
