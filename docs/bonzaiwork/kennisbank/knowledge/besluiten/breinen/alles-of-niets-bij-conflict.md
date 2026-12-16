---
type: Decision
title: "Alles of niets bij een conflict, behalve voor taken, hubs en de index"
description: "Wijzigde een collega één van de notities net eerder, dan gaat er niets van dat voorstel naar het team; bij taken.md, de hub en _system/Index.md blijven beide toevoegingen."
tags: [breinen, delen, conflicten]
decision_id: delen-op-verzoek/P25
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Alles of niets bij een conflict, behalve voor taken, hubs en de index

## Context

Een voorstel bestaat uit meerdere notities die bij elkaar horen. Is er tussen het voorstel en de klik een collega
tussenbeide gekomen, dan kan een deel nog kloppen en een deel niet.[^afwijkingen]

## Besluit

- **Alles of niets:** wijzigde een collega één van de notities van het voorstel sinds de versie waarop het voortbouwt,
  dan wordt er niets van dat voorstel gedeeld. Alle eigen versies komen in de werkmap ([Na een mislukte verzending](na-mislukt-delen-eigen-versie-bewaard.md)),
  en de kaart zegt welke notitie het was en wie hem net eerder wijzigde.[^afwijkingen]
- **Uitzondering:** bij `taken.md` (op elke diepte), de hub van een project of gebied (`10 Projects/<X>/<X>.md`,
  `20 Areas/<X>/<X>.md`) en `_system/Index.md` blijven beide toevoegingen staan. Daar wijzigt iedereen vaak tegelijk, en
  een toevoeging van de één neemt niets van de ander weg. De server voegt de twee versies samen, en wat eruit komt gaat
  door dezelfde controles als elke notitie. De kaart toont voor zo'n notitie de toevoeging, niet de hele tekst.
- Is een collega eerder geweest met een andere wijziging, dan werkt de server bij en probeert hij het opnieuw,
  hoogstens drie keer.

## Gevolgen

- Een gebruiker die dit leest, hoeft niets over samenvoegen te weten: het is alles of niets.
- Een voorstel dat net te laat komt, moet opnieuw. De AI kan het met de nieuwe versie van het team opnieuw aanbieden.
- Het samenvoegen bij `taken.md`, de hub en de index geldt alleen voor een voorstel met kaart. Een actie zonder kaart
  (een taak afvinken, een eigen taak delen, een notitie terugzetten) voegt nooit samen: de server past haar opnieuw toe
  op de nieuwe tekst van het team ([Een actie zonder kaart wacht niet](actie-zonder-kaart-wacht-niet.md)).

## Niet gekozen

- **Per notitie delen:** het laat een half gedeeld geheel achter dat niemand kan overzien.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P25 (fase 5); plan §9a (O).
