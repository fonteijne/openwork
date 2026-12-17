# QueueTray

The accordion tray that docks on top of the composer during a run: one shared tab bar for Queue, Stappen and Subagents, one tab open at a time.

## Props
- `queue`: `[{text, onSendNow}]`, `steps`: `[{label, status}]`, `subagents`: `[{name, meta, status}]`, `tab`, `collapsed`.
- Pass it to Composer as `tray`.

## Rules
- Queue rows are silent at rest; Send now ↑, edit and delete appear on hover or focus. "Send now" steers the running run without stopping it.
- A pulsing blue dot on a tab means something in it is running.
- Hidden when nothing runs and the queue is empty.
