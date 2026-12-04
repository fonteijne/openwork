---
type: Glossary Term
title: "Chat"
description: "Oude naam voor een sessie; in de code en in oudere documenten heet een sessie nog chat."
tags: [begrippen]
sources:
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: deprecated
---
# Chat

> **Vervangen** door [Sessie](sessie.md): sinds de nieuwe UI heet een gesprek met de AI een sessie.[^uiv2]

In de code (`Chat`, `chatId`, `chats.*`) en in oudere documenten heet het nog chat. In de engine is het een
**session**, die via zijn "home" bij precies één workspace hoort.[^contract]

[^contract]: Frontend-contract §2.
[^uiv2]: UI v2, "Besluiten" (V2-2).
