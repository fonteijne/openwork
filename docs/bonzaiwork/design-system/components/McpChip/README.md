# McpChip

A chip on the composer bar for an app (MCP connector) detected in the prompt, in one of four states.

## Props
- `name`, `icon` (the app's own logo node — supply it; partner logos are not part of this system), `state`: `connected` (green, ✓; click to turn off for this prompt) · `off` (struck through) · `disconnected` (dashed blue, +; hover shows "Verbind direct") · `connecting` (blue tint, "… verbinden…").
- `onToggle`, `onConnect`, `popOpen`.

## Rules
- Connecting redirects straight to the app's own OAuth page — no intermediate Bonzai settings step — and the typed prompt stays.
- The connect popover opens below the chip, never over typed text.
