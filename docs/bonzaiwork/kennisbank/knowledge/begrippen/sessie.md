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
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: draft
---
# Sessie

Een gesprek met de AI. In de UI heette dat eerst **chat**.[^uiv2] Een sessie hoort bij één project: in de engine is
het een **session**, die via zijn "home" bij precies één workspace hoort. Een **groep** is een optionele indeling
van sessies in een project (session group).[^contract]

- Open sessies staan als tabbladen bovenin; het × sluit alleen het tabblad. De knop "Nieuw gesprek" start een
  sessie.[^uiv2]
- In de code heet een sessie nog `Chat` (`chatId`, `chats.*`, route `#/p/:id/c/:chatId`).[^app]
- Niet hetzelfde als een [gesprek](gesprek.md): een opgenomen overleg.

Zie [Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg](../besluiten/functies/sessie-en-gesprek.md).

[^uiv2]: UI v2, "Besluiten" (V2-2 en V2-4).
[^contract]: Frontend-contract §2.
[^app]: App-README, inleiding.
