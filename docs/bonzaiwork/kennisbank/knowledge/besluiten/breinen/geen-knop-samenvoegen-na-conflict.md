---
type: Decision
title: "Geen knop \"Laat de agent samenvoegen\" bij een conflict na delen"
description: "Bij een deelvoorstel dat niet gedeeld kon worden omdat het team er intussen iets anders van maakte, blijft de zin dat de gebruiker de agent kan vragen beide samen te voegen; er komt geen knop. Werkbesluit van fase 7, op 16 december 2026 door de eigenaar bevestigd."
tags: [breinen, delen, conflict, teksten]
decision_id: delen-op-verzoek/P50
decision_status: genomen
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
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Geen knop "Laat de agent samenvoegen" bij een conflict na delen

## Context

Een reviewer vroeg een knop bij "Niet gedeeld: … Vraag de agent beide samen te voegen en deel opnieuw." Het plan zet
hulp bij een conflict na de MVP.[^werklijst]

## Besluit

Er komt geen knop. De zin blijft: de gebruiker vraagt de agent zelf om beide versies samen te voegen en
opnieuw te delen met `/delen`.[^besluiten] Het blijft bij [Alles of niets bij een conflict](alles-of-niets-bij-conflict.md):
er gaat niets naar het team als een collega een van de notities wijzigde.

## Gevolgen

- Een conflict op een nieuwe notitie zegt dat het team er intussen een met die naam heeft; de eigen versie staat bewaard
  in de werkmap.
- Hulp bij samenvoegen valt na de MVP.[^afwijkingen]
- Bevestigd door de eigenaar op 16 december 2026: blijft zoals gebouwd.[^afwijkingen]

## Niet gekozen

- **Een knop die een gesprek met die opdracht start**, zoals "Vraag de agent" bij een geheim: het werklijstadvies mocht
  dit als het plan het niet telt als "hulp bij samenvoegen"; de eigenaar beslist, en de regie koos geen knop.[^werklijst][^besluiten]

Zie [Delen met het team](../../architectuur/delen.md).

[^besluiten]: Fase 7, besluiten van de regie, C7.
[^werklijst]: Fase 7, werklijst, C7.
[^afwijkingen]: Afwijkingen, P50 (fase 7).
