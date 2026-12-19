# ApprovalCard

The permission gate: shown whenever a tool needs write access. Names the tool, shows its real JSON parameters, and offers once / always / reject.

## Props
- `title` ("Approval requested · Figma MCP"), `children` (one sentence naming tool and target), `params` (object or string, shown as mono JSON).
- `state`: `pending` (default) · `once` · `always` · `denied`. Badge text follows: Pending · ✓ Allowed once · ✓ Always allowed · Denied.
- `onAllow`, `onAlwaysAllow`, `onDeny`; `alwaysLabel` for "✓ Always allowed (Bonzai Work)".

## Rules
- Fill `ds-bg-approval`, outline `ds-border-approval`, shield and title in `ds-amber-ink`. Approved turns green-tinted; denied turns neutral and offers "Review again".
- Primary = Allow (once); secondary = Always allow; ghost = Deny.
- Always show the real parameters — never a paraphrase only.
