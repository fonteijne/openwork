# WindowTab

A session tab in the 50px window bar: status glyph, title, close ×. 34px tall, `ds-r-row` corners.

## Props
- `label`, `status` (SessionStatus value), `selected`, `onSelect`, `onClose`.

## Rules
- Lives on `ds-bg-shell`. The selected tab is a white `ds-bg-active-nav` chip with `ds-shadow-active-nav`; its idle glyph turns blue.
- Title and close are sibling buttons (no nested interactive elements). Close shows on the selected tab, on hover and on focus.
- Titles truncate with an ellipsis; tabs are 96–260px wide.
