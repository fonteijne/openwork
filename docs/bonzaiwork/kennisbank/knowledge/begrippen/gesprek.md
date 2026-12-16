---
type: Glossary Term
title: "Gesprek"
description: "Een gesprek met de agent binnen een project (was sessie en chat); in de code nog Chat, in het adres #/sessies en in de engine een session die bij precies één workspace hoort. Een opgenomen vergadering heet opname."
tags: [begrippen, gesprekken, ui]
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
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Gesprek

Een gesprek met de agent. Het hoort bij één project: in de engine is het een **session**, die via zijn "home" bij
precies één workspace hoort. Een **groep** is een optionele indeling van gesprekken in een project (session
group).[^contract] In de app heet het sinds fase 7 overal gesprek: "Nieuw gesprek", "Recente gesprekken", het tabblad
Gesprekken van een project.[^afwijkingen]

- Open gesprekken staan als tabbladen bovenin; het × sluit alleen het tabblad.[^uiv2]
- In de code heet een gesprek nog `Chat` (`chatId`, `chats.*`) en in het adres `#/sessies` en `#/p/:id/c/:chatId`.[^app]
- Een opgenomen vergadering is geen gesprek maar een [opname](opname.md).

Zie [Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md). Oude namen: [Sessie](sessie.md) en
[Chat](chat.md).

[^uiv2]: UI v2, "Besluiten" (V2-4).
[^contract]: Frontend-contract §2.
[^app]: App-README, inleiding.
[^afwijkingen]: Afwijkingen, P51 (fase 7).
