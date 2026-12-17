# IconButton

Icon-only button in two shapes: a 32px bordered circle on the white canvas, and a 28px transparent square (8px radius) in the off-white chrome.

## Props
- `icon`: icon name (`more`, `panel`, `close`, `search`, `newSession`, …; see `BonzaiWork.icons`).
- `label`: required — becomes `aria-label` and the tooltip.
- `variant`: `canvas` (default; `ds-bg-control`, `ds-border-control`, `ds-shadow-control`) or `chrome` (sidebar / tab bar on `ds-bg-shell`).
- `pressed`: toggles `aria-pressed`; pressed canvas buttons get a calm blue tint (`blue` at 7%) — never a heavy blue ring.

## Rules
- Hit target never below 24px; the icon itself is 14–15px at stroke 1.8–1.9.
- Use canvas circles in the workspace header, side-panel header and the composer bar; chrome squares only on `ds-bg-shell`.
