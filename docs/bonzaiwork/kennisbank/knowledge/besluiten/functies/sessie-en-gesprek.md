---
type: Decision
title: "Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg"
description: "In de UI heet een gesprek met de AI een sessie (was chat) en een opgenomen overleg met transcript en verslag een gesprek; de knop Nieuw gesprek start toch een sessie."
tags: [ui, ui-v2, copy, begrippen]
decision_id: ui-v2/V2-2
decision_status: genomen
sources:
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: app
    resource: ../../references/app-readme.md
    title: "README van de BonzaiWork-app"
  - id: copy
    resource: ../../../../../../apps/bonzaiwork/src/copy/shell.ts
    title: copy/shell.ts
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: deprecated
---
# Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg

> **Vervangen** door [Eén woord per zaak in de app](woorden-in-de-app.md) (fase 7). Een gesprek met de agent heet nu
> gesprek, en een opgenomen overleg heet opname. De tekst hieronder is de stand van vóór fase 7.

## Context

De nieuwe UI heeft twee soorten "gesprek": een gesprek met de AI, en een opgenomen overleg met transcript en
verslag (Gesprekken).[^uiv2]

## Besluit

- Een **sessie** is een gesprek met de AI.
- Een **gesprek** is een opgenomen overleg met transcript en verslag.
- De knop "Nieuw gesprek" uit de schets start een sessie; dat label blijft zoals geschetst.[^uiv2]

## Gevolgen

- In de code is niets hernoemd. Een sessie is nog een `Chat` (`chatId`, `chats.*`, route `#/p/:id/c/:chatId`), en
  in de engine een `session`. Een gesprek heet `recording` (`Recording`, `capabilities.recordings`,
  `apps/bonzaiwork/src/features/recordings/`).[^app]
- De teksten staan in `copy.ts` met per gebied `copy/*.ts`.[^uiv2] "Nieuw gesprek" is
  `copy.ui2.shell.newSession`.[^copy]
- Gesprekken staan live op slot tot de server opnames ondersteunt.[^routes] Zie
  [Demo werkt volledig, live doet nooit alsof](../platform/live-doet-niet-alsof.md).
- Zie de begrippen [Gesprek](../../begrippen/gesprek.md) en [Opname](../../begrippen/opname.md);
  [Sessie](../../begrippen/sessie.md) en [Chat](../../begrippen/chat.md) zijn oude namen.

## Niet gekozen

- **De knop "Nieuwe sessie" noemen**: het label blijft zoals in de schets.[^uiv2]

[^uiv2]: UI v2, "Besluiten" (V2-2) en "Code".
[^routes]: Ontbrekende server-routes, "Gesprekken (opnames met transcript en verslag)".
[^app]: App-README, inleiding ("technisch een chat in de engine").
[^copy]: `copy/shell.ts`, `newSession`; in `copy.ts` bereikbaar als `copy.ui2.shell`.
