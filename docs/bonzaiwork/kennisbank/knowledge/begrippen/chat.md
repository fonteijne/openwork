---
type: Glossary Term
title: "Chat"
description: "Oude naam voor een gesprek met de agent; in de code en in oudere documenten heet het nog chat."
tags: [begrippen]
sources:
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: deprecated
---
# Chat

> **Vervangen** door [Gesprek](gesprek.md): in de app heet een chat met de agent gesprek.[^uiv2]

In de code (`Chat`, `chatId`, `chats.*`) en in oudere documenten heet het nog chat. In de engine is het een
**session**, die via zijn "home" bij precies één workspace hoort.[^contract]

[^contract]: Frontend-contract §2.
[^uiv2]: UI v2, "Besluiten" (V2-2).
