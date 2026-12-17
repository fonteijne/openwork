---
type: Decision
title: "Eén woord per zaak in de app: teamkennis, gesprek, opname en werkwijze, en elke tekst in de tekstbestanden"
description: "In de app heet de kennis van het team teamkennis (één constante), een chat met de agent een gesprek, een opgenomen vergadering een opname en een skill of commando een werkwijze; elke tekst die een gebruiker ziet staat in copy.ts of copy/. In code, plan en de map _gedeeld/ blijft het oude woord. Teamkennis is een werkbesluit van fase 7, op 16 december 2026 door de eigenaar bevestigd als werkwoord tot de UX-expert het definitieve woord kiest."
tags: [ui, copy, begrippen, teamkennis]
decision_id: delen-op-verzoek/P47
decision_status: voorlopig
sources:
  - id: besluiten
    resource: ../../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: werklijst
    resource: ../../../../to-do/delen-op-verzoek-fase7/werklijst.md
    title: "Fase 7: werklijst uit vijf rapporten en de opgespaarde punten"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: problems
    resource: ../../../../../../apps/bonzaiwork/src/copy/problems.ts
    title: "copy/problems.ts, TEAM_KNOWLEDGE"
  - id: shell
    resource: ../../../../../../apps/bonzaiwork/src/copy/shell.ts
    title: "copy/shell.ts"
  - id: router
    resource: ../../../../../../apps/bonzaiwork/src/lib/router.ts
    title: "router.ts"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: deprecated
---
# Eén woord per zaak in de app: teamkennis, gesprek, opname en werkwijze, en elke tekst in de tekstbestanden

> **Vervangen** door [De app is Engels](app-in-het-engels.md) (V3-2). De woorden zijn nu Engels; de regel dat elke tekst in `copy.ts` of `copy/` staat, blijft. De tekst hieronder is de stand van vóór v3.

## Context

De reviewers van fase 7 vonden voor dezelfde zaak vaak twee of drie woorden. De kennis van het team heette "gedeelde
laag", "brein", "teambrein", "gedeelde map" en "plek"; een chat met de agent heette gesprek, sessie en chat, terwijl
"Gesprekken" in de zijbalk opgenomen vergaderingen waren.[^werklijst] De bouwer had één woord nodig om alle zinnen
gelijk te trekken, en de definitieve teksten zijn van een UX-expert.[^besluiten]

## Besluit

- **Teamkennis** is het woord voor de kennis van het team die een project ontvangt en waarin gedeeld wordt (werkbesluit
  C4). Het staat op één plek, de constante `TEAM_KNOWLEDGE` in `copy/problems.ts`; wijzig je die, dan volgt elke zin.
  "Gedeelde laag", "teambrein", "gedeelde map" en "plek" zijn uit de schermen weg; een link heet link.[^problems][^afwijkingen]
- **In code, plan en de map `_gedeeld/` blijft "gedeelde laag"**; hernoemd is alleen wat de gebruiker leest.[^afwijkingen]
- **Gesprek** is een gesprek met de agent (was ook sessie en chat). **Opname** is een opgenomen vergadering, ook in het
  adres (`#/opnames`, zonder het oude adres ernaast). De routes en de code van de gesprekken zijn niet hernoemd
  (`#/sessies`, `Chat`).[^afwijkingen][^router]
- **Toegangscode** is wat de code key noemt; **werkwijze** is een skill of commando van de agent; "document" is weg: een notitie is wat de agent schrijft, een
  bestand de rest.[^werklijst]
- **Elke tekst die een gebruiker ziet, staat in `apps/bonzaiwork/src/copy.ts` of `apps/bonzaiwork/src/copy/`**, als hele
  zin: een zin die in de code uit stukken wordt geplakt, kan de UX-expert niet als geheel aanpassen.[^besluiten]

## Gevolgen

- De demo en de tests spreken dezelfde woorden.
- Dit besluit vervangt [Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg](sessie-en-gesprek.md).
- De eigenaar bevestigde op 16 december 2026 "teamkennis" als werkwoord. De UX-expert of de eigenaar kiest het definitieve
  woord; "teambrein" is het alternatief. Het wijzigt dan op één plek.[^afwijkingen]
- Zie de begrippen [Teamkennis](../../begrippen/teamkennis.md), [Gesprek](../../begrippen/gesprek.md),
  [Opname](../../begrippen/opname.md) en [Werkwijze](../../begrippen/werkwijze.md).

## Niet gekozen

- **"Teambrein":** sluit aan bij "brein" in de rest van het product, maar zegt minder zonder uitleg dan teamkennis.[^werklijst]
- **"Kennis van je team":** het gewoonst, maar lang.[^werklijst]
- **Het woord sessie houden voor een gesprek met de agent:** twee reviewers kozen sessie en het stond al op meer plekken
  (tabblad, lijst). Maar gesprek is het gewonere woord, en het botst niet meer met de opnames, die een eigen woord
  kregen.[^werklijst]

[^besluiten]: Fase 7, besluiten van de regie, C4 en "Wat vastligt".
[^werklijst]: Fase 7, werklijst, B2 (W1, W5, W6, W19) en C4.
[^afwijkingen]: Afwijkingen, P47 en P51 (fase 7).
[^problems]: `apps/bonzaiwork/src/copy/problems.ts`, `TEAM_KNOWLEDGE` en `TEAM_KNOWLEDGE_TITLE`.
[^router]: `apps/bonzaiwork/src/lib/router.ts`, de routes `#/opnames` en `#/sessies`.
