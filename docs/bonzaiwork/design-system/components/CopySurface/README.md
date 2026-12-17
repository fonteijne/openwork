# CopySurface

A `ds-bg-code` block for text the user will copy as-is — a drafted email, a message, a prompt — with an icon-only copy button top-right.

## Props
- `children`: the draft (a string becomes one paragraph; pass `p` elements for several).
- `subject`: optional subject line above a hairline.
- `text`: what Copy writes to the clipboard (defaults to the string child).

## Rules
- Same fill as CodeCard and command output: anything copyable is `#F3F2EF`; nothing else is.
- Body 14.5px/1.62 in `ds-ink`; 46px right padding keeps text clear of the copy button.
