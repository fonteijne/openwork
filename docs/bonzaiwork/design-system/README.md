Bonzai Work is a calm desktop workspace for a personal AI agent, built in the iO Craft style: a flat warm off-white chrome framing one shadow-free white workspace, with a porcelain side panel that opens only when sources or documents matter. Everything here comes from the Bonzai Work prototype ("UX & schermen") and its own design-system page.

## Principles

- **Rust, ruimte, reinheid, regelmaat** — calm, room, cleanliness, regularity. Long agent answers must read like an editorial page, not a dashboard.
- **Prose breathes on white.** Plain answers get no card. Only interactive controls, copyable text and tool output get a surface.
- **Blue is earned.** `blue` (Energetic Blue, `#0000D2`) is reserved for active selection, running state, the focus ring and the single primary CTA. Done states use calm `ds-green`, waiting uses `ds-amber`.
- **Start private, share deliberately.** Every session starts "Only you"; sharing is always an explicit step.
- **Zero layout shift.** Locked geometry: 240px sidebar, 52px header horizon, 32px composer controls, adaptive 720 → 780 → 840px reading column.

## Content fundamentals

- **Two languages, two jobs.** App chrome and controls are English: "Only you", "Copy", "Jump to latest", "Approval requested · Figma MCP", "Confirm choice". The agent's working content and many status lines are Dutch, matching the user: "Worked · 42s · 3 steps · 2 sources", "Stuur nu ↑", "Geen berichten in de wachtrij." Keep a component's own labels in one language; write content in the user's language.
- **Sentence case** everywhere, including buttons and titles: "Always allow", "Open beside reply", "Session info". Only kickers are uppercase ("PINNED", "DECISION · SIDE PANEL"), set by CSS.
- **Verb-first, short labels**: "Allow", "Deny", "Retry", "Undo", "View in panel", "Send now".
- **The middot · separates metadata**: "184 KB · gegenereerd uit sessie", "Worked · 1m 51s · 2 subagents · 6 calls". Durations "42s", "1m 29s"; times "14:04"; all numbers tabular.
- **Arrows and glyphs, never emoji**: "Send ↑", "Faster → Smarter", "48k → 11k tokens", ✓ done, ✕ error, ↻ retried. Dutch quotation marks in Dutch copy: „prompt-ui”.
- **Say what happened and what you did next.** Errors are followed by the recovery: "confluence.hosted-tools.com is niet bereikbaar zonder iO-VPN. Ik ben verdergegaan op je lokale bestand…"
- **The agent speaks as "ik", addresses the user as "je/jij"**; no exclamation marks, no hype, no filler stats.

## Visual foundations

### Colour

- Shell: `ds-bg-shell` (iO Off-White `#EBE8E3`) behind the sidebar, window tabs and workspace. Never place cards directly on it.
- Workspace canvas: `white`, flat, `ds-border-card` outline, `ds-r-shell` corners, no shadow.
- Side panel: the `ds-bg-panel` porcelain gradient (`bw-stone-50` → `bw-stone-100`).
- Ink hierarchy: headings and labels `ds-ink` (#181818), assistant prose `ds-t-body-ink` (#22211F warm anthracite), card text `ds-ink-body`, metadata `ds-ink-muted` (#52504C), kickers and timestamps `ds-ink-kicker`.
- Three fixed fills with fixed meanings: the user's prompt `ds-bg-subtle` (#F4F2EE); anything copyable `ds-bg-code` (#F3F2EF); permission requests `ds-bg-approval`. A Markdown blockquote is never filled — just a `quote-rule` left line on white.
- Status: running `blue`, waiting `ds-amber`, done `ds-green`, error `ds-danger`. Each status also has its own icon shape or word.
- Tints are the colour at low alpha (`blue-soft` 8%, `green-soft` 10%, danger 5–10%), text on them uses the full colour or its `-ink` variant.

### Typography

- One family: **Manrope** (Google Fonts, 400/500/600/700) with stylistic sets `ss01` and `cv02` on (`font-feature-settings: "ss01", "cv02"` on `body`). Mono: the system UI monospace stack.
- Assistant prose: `h1` 28px/1.28 500 −0.015em · `h2` 19.5px/1.42 600 · `h3` 16.5px · `h4` 14px · `lead` 17px/1.6 · `body` **16px/1.7 at weight 400**. Weight 500 is for UI and the user's prompt (15px/1.5); prose stays at 400 so long answers feel light. Bold inside prose is 600 `ds-ink`.
- Side-panel Markdown runs one step smaller (`panel-h1` 19px, `panel-body` 14px/1.68).
- Interface text: `nav` 13px 600, `control` 12.5px 600, `label` 12px 600, `caption` 12px 500, `micro` 11.5px, `kicker` 11px 700 uppercase +0.04em.
- Inline code: 0.84em, weight 500, 1px × 4.5px padding, 5px radius, 5% ink fill.

### Space, layout and rhythm

- Conversation rhythm: `ds-sp-thread` 48px between turns, `ds-sp-turn` 12px prompt → reply, `ds-sp-body` 20px between blocks in a reply.
- Reading column `ds-t-measure` 720px (≈72–82 characters), growing to `bw-reading-wide` 780px and `bw-reading-xl` 840px via `@container wsmain` at 900 / 1120px pane widths. The composer matches the column width.
- Shell: sidebar `bw-sidebar-width` 240px (hidden below 920px), header `bw-header-height` 52px on every pane, side panel min `bw-panel-min` 380px (440 / 520 on large screens), Markdown max 680px.
- Control heights: 34px buttons in cards, 32px composer controls and canvas icon buttons, 28px compact buttons and chrome icons; every hit target ≥ 24px.

### Corners, borders and elevation

- Radii: `ds-r-pill` for every button and chip · `ds-r-composer` 22px prompt box · `ds-r-shell` 16px workspace · `ds-r-card` 14px cards and the prompt block · `ds-r-row` 9px tabs, rows and menu items · `ds-r-tag` 6px static tags.
- Borders are hairlines of ink at low alpha: `ds-border-hairline` (7%) inside cards, `ds-border-card` (9%) around them, `ds-border-control` (11%) on controls; hover borders go to `ds-border-hover` (blue 30%).
- **Inline cards are flat.** Shadows are reserved for floating layers (`ds-shadow-float`: popovers, menus, dialogs), the composer (`ds-shadow-dock`), active navigation (`ds-shadow-active-nav`), controls (`ds-shadow-control`) and the primary CTA (`ds-shadow-cta`). The user prompt gets a lift shadow only while stuck.
- No left-border accent cards except the two editorial rules (blockquote and callout) and the Worked log's timeline line.

### States and focus

- Hover is quiet and neutral: rows and menu items go to `field`, secondary buttons to `#F5F4F1` with a darker hairline; only the primary CTA lifts 1px.
- Selected = white chip with `ds-shadow-active-nav` on the shell, or a blue tint (`blue-soft`) with blue text on white.
- Keyboard focus: a 2px solid `blue` outline with 2px offset on every focusable element (≥ 8.9:1 on every surface). The composer shows focus on the whole box with `ds-focus-ring`.
- Disabled primary: `ds-cta-disabled-bg` / `ds-cta-disabled-ink`, no shadow.

### Motion

- Two springs, defined in `components/bundle.css`: `--ease-spring: cubic-bezier(0.22, 1.28, 0.36, 1)` for chips, thumbs and presses; `--ease-panel: cubic-bezier(0.2, 1.08, 0.3, 1)` for popovers and the tray. Durations: 120–180ms for colour and hover, 220–240ms for panels, 340ms for the slider thumb.
- Presses scale to 0.94–0.96. Live states pulse (running dot 1.3s, stream cursor 0.9s, status arc 950ms per turn).
- `prefers-reduced-motion: reduce` sets every duration to near-zero and stops repeating animations.

### Imagery

- Images render inline: one image as a single card, four as a generous slider (224px tall), more than four as a compact slider (132px), and any image opens in a fullscreen lightbox with a filmstrip. Text files and links open in the side panel instead.
- Generated visuals sit on a warm stage (`#F3F0EA → #EAE6DF`) with 10px corners.

## Iconography

- Lucide-style stroke icons on a 24px grid, round caps and joins, stroke 1.7–2.2, rendered at 12–15px; see the **Icons** asset group and `BonzaiWork.icons`. Icons inherit `currentColor`.
- Session status glyphs (idle bubble, running arc, waiting !, done ✓, error triangle) replace the chat icon in the sidebar and window tabs.
- Logs and status words use text glyphs (✓ ✕ ↻ · ↑ →), never emoji. App logos inside MCP chips are the partners' own marks and are supplied by the product, not this system.
- The sidebar mark beside the word "Bonzai" is in **Logos**; there is no separate Bonzai Work wordmark, so set the product name in plain Manrope.

## Component patterns (system contract)

| Pattern | OpenWork part | Contract |
| --- | --- | --- |
| Shell & resizer | Desktop shell | Sidebar 240px; 52px horizon; flat canvas on `ds-bg-shell`. Chat column 720 → 780 → 840px. Side panel min 380 / 440 / 520px, Markdown max 680px, draggable down to a 380px chat pane. |
| Worked traces | `reasoning` · `tool` · `task` | Flat (1–4 steps), phased (5–15), nested subagent fold (20+ calls, amber ↻ retried). May repeat mid-turn; one shared "Copy · HH:MM" footer at the bottom. Sources live only inside Worked. |
| Markdown & copy surfaces | `text` · `blockquote` | Natural H2 and 400 16px/1.7 body. Editorial quotes = left rule on white; copyable drafts and code share `ds-bg-code` with an icon-only copy button. |
| Edits, permissions, questions | `edit` · `permission` · `question` | Edit shows the applied diff + Undo. Permission shows tool name + real JSON params (once / always / reject). Question renders inline as a ClarifyCard. |
| Images vs. text | `image` · lightbox | Images inline (1 / 4 / 4+ layouts) and fullscreen lightbox; text files and links go to the side panel. |
| Side panel | `file` · `artifact` | Two tab types only — Markdown and Browser — scoped per session. Open sources highlight blue. Closing the last tab collapses the panel. |
| Session status | `session.status` | Priority error > waiting > running > ready > idle. Unread Done is calm green and clears on open; active and waiting sessions rise to the top of Recent. |
| Composer & queue | WCAG AA | Four controls at 32px in a 22px box. During a run one accordion tray (Queue / Stappen / Subagents) docks on top; "Send now ↑" steers without stopping. No nested interactive elements, ≥ 24px targets, global focus-visible, reduced motion respected. |

## Using the components

Components live in `components/bundle.js` as `window.BonzaiWork` (React 18) and use the prototype's own class names, styled by `components/bundle.css`. Each component's guidelines are in `components/<Name>/README.md`. Floating layers (Menu, ModelPicker, SessionInfo, Toast, JumpToLatest) render in flow for documentation via the `bw-static` class; position them absolutely in the app.
