# Icons

Stroke icons on a 24px grid with round caps and joins, copied path-for-path from the prototype (a Lucide-style set). Rendered at 12–15px with stroke 1.7–2.2; the stroke weights here are the ones each icon uses in the app.

- The files are drawn in `ds-ink` `#181818` so they show correctly as images. In code, use the inline versions from the bundle (`BonzaiWork.Icon` / `icons`), which draw with `currentColor` and take the text colour of their context: `ds-ink-muted` at rest, `ds-ink` on hover, `blue` when selected.
- `status-*.svg` are the five session statuses (idle, running, waiting, ready, error); in the app they are tinted `blue`, `ds-amber`, `ds-green` and `ds-danger` by state.
- Logs use glyphs instead of icons: ✓ done, ✕ error, ↻ retried, · separators, ↑ in "Send ↑" / "Send now ↑", → in "Faster → Smarter". No emoji anywhere.
- Partner logos (Slack, Jira, Figma, Outlook, mymind…) appear in MCP chips in the prototype but belong to those companies; they are not part of this system.
