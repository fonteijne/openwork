# StreamingTrace

The live state of a running reply: the current tool steps on a blue left rule, then the streaming text with a blinking blue cursor.

## Props
- `steps`: `[{label, running}]` — finished steps show ✓, the running one a pulsing blue dot and bold ink.
- `text`: the text streamed so far.

## Rules
- Replaced by a collapsed WorkedTrace plus the final prose when the run completes.
- Under Reduce Motion the dot and cursor stop animating (shown solid).
