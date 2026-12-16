---
type: Glossary Term
title: "Sessie"
description: "Een gesprek met de AI binnen een project (vroeger chat); in de code nog Chat, in de engine een session die bij precies één workspace hoort."
tags: [begrippen, sessies]
sources:
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: app
    resource: ../references/app-readme.md
    title: "README van de BonzaiWork-app"
  - id: woorden
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: deprecated
---
# Sessie

> **Vervangen** door [Gesprek](gesprek.md): sinds fase 7 heet een gesprek met de agent in de app gesprek, niet sessie.[^woorden]

Een gesprek met de AI. In de UI heette dat eerst **chat**.[^uiv2] Een sessie hoort bij één project: in de engine is
het een **session**, die via zijn "home" bij precies één workspace hoort. Een **groep** is een optionele indeling
van sessies in een project (session group).[^contract]

- Open sessies staan als tabbladen bovenin; het × sluit alleen het tabblad. De knop "Nieuw gesprek" start een
  sessie.[^uiv2]
- In de code heet een sessie nog `Chat` (`chatId`, `chats.*`, route `#/p/:id/c/:chatId`).[^app]
- In de code heet een gesprek nog `Chat`, in het adres `#/sessies` en in de engine een session.

Zie [Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md).

[^uiv2]: UI v2, "Besluiten" (V2-2 en V2-4).
[^contract]: Frontend-contract §2.
[^app]: App-README, inleiding.
[^woorden]: Afwijkingen, P51 (fase 7).
