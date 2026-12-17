# PanelMarkdown

A Markdown document rendered in the side panel: file path kicker, then the *Side panel Markdown* styles on the porcelain panel.

## Props
- `meta`: the file path ("docs/scherm-prd-bonzai-work.md · §4"). `children`: rendered Markdown (h1–h3, p, ul/ol, blockquote, table, hr, pre, code).

## Rules
- Max 680px wide however wide the panel is dragged. Body 14px/1.68 in `panel-body-ink`.
- Blockquotes here are white with a blue 2.5px left rule; tables are white with uppercase kicker headers.
