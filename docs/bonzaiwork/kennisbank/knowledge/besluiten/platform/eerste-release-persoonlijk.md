---
type: Decision
title: Eerste release alleen persoonlijk
description: Teamkennis staat uit, My agent bewaart geschiedenis op het apparaat en installeren gaat handmatig.
tags: [release, teamkennis, persoonlijk-brein]
decision_id: teamkennis/OV-01
decision_status: genomen
sources:
  - id: release
    resource: ../../../../specs/teamkennis/release-switch.md
    title: Teamkennis in de eerste release
status: draft
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
---
# Eerste release alleen persoonlijk

## Context

De eigenaar wil eerst een app voor My agent en eigen projecten, en het delen met het team opnieuw beoordelen na de eerste release.[^release]

## Besluit

- Teamkennis blijft in de code, achter een schakelaar die standaard uit staat.
- My agent houdt de eigen Git-geschiedenis op dit apparaat bij, zonder verbinding met externe opslag.
- De eerste build heeft geen updater. Een volgende installer vervangt deze build handmatig.

## Gevolgen

Een al opgehaalde teamlaag wordt bewaard, maar niet geladen of ververst. Uitzetten wist geen notities, geschiedenis of oude instellingen. Voor een release mét teamkennis geldt de eigen lijst voor de livegang.

[^release]: Teamkennis in de eerste release, besluit van 18 december 2026.
