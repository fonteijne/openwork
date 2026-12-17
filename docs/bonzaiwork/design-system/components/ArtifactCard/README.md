# ArtifactCard

A document the agent wrote or updated, with one button that opens it in the side panel beside the reply.

## Props
- `name`, `meta`, `action` (default "Open beside reply"), `opened`, `onOpen`.

## Rules
- Flat white card; once its tab is open the button turns blue-tinted. Markdown documents open in the side panel; binary deliverables use FileOutputCard.
