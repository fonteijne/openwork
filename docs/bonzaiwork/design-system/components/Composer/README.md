# Composer

The prompt box docked at the bottom of the chat: input, +, detected-app chips, the Auto model pill, microphone and the round send button — all 32px in a 22px-radius box.

## Props
- `placeholder` (default "Ask a follow-up, or type @ for context…"), `value`.
- `model` / `effort`: text of the model pill ("Auto · Explorer").
- `mcps`: `[{name, state, icon}]` → McpChips for apps named in the prompt.
- `running`: shows Stop and turns Send into "Add to queue".
- `tray`: a QueueTray node docked on top. `onSend(text)`, `onStop`.

## Rules
- At rest only input, +, Auto · Explorer, mic and Send ↑ are visible. Send is disabled (`ds-cta-disabled-bg`) until there is text.
- Focus shows on the whole box (`ds-focus-ring`, blue hairline), not on the textarea.
- MCP chips appear on the fixed bar when the prompt names an app; the input never shifts.
- Width follows the reading column (720 → 780 → 840px). The dock fades the chat out above it.
