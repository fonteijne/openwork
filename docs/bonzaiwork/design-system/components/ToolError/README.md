# ToolError

An inline tool-error part: tool name in mono, a short error tag, one sentence on what happened and what the agent did instead, and Retry.

## Props
- `tool`, `tag` ("Error · timeout (10s)"), `children` (the message), `onRetry` (shows Retry), `recovered` (green state after a successful retry).

## Rules
- Say what the agent did next ("Ik ben verdergegaan op je lokale bestand…") — an error never ends a turn silently.
- Red tint `#fdf6f6` with a `ds-danger` alert icon; recovered switches to `green-soft` and a check.
