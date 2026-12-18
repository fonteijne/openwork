---
type: Decision
title: "Sessies van My agent blijven voorlopig buiten de lijsten"
description: "Een sessie in het project My agent staat niet in Recent sessions en niet op Sessions, ook als de gebruiker hem zelf begon, omdat de eigen automatische runs van My agent in hetzelfde project draaien. De eigenaar laat dat voorlopig zo en komt er later op terug."
tags: [ui, ui-v3, sessies, agent]
decision_id: kennisbank/sessies-van-mijn-agent
decision_status: voorlopig
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: code
    resource: ../../../../../../apps/bonzaiwork/src/backend/queries.ts
    title: "queries.ts (useAllSessions)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Sessies van My agent blijven voorlopig buiten de lijsten

## Context

Sinds V3-5 is My agent de enige agent en bepaalt het project alleen de context en de key
([Mijn agent is de enige agent](een-agent.md)). Een gebruiker kan dus een sessie beginnen met My agent als project.
Recent sessions en Sessions laten het project My agent weg (`useAllSessions`), uit de opzet van v2.[^code] In dat
project draaien ook de eigen automatische runs van My agent: de rondes van Vandaag en het dromen.[^uiv3]

## Besluit

Voorlopig blijft het zo: een sessie in My agent staat alleen op de pagina van My agent, niet in Recent sessions en
niet op Sessions.[^code] Zo besloot de eigenaar op 18 december 2026; later komt het opnieuw aan de orde.[^uiv3]

## Gevolgen

- Een sessie die de gebruiker in My agent begint, staat nooit onder Recent sessions in de zijbalk (die lijst komt uit
  `useAllSessions`); zolang ze open is, blijft ze bereikbaar als tabblad in de vensterbalk.[^code]

## Niet gekozen

- **De lijsten tonen ook My agent en laten de automatische runs weg:** nu niet; dit is de keuze om later opnieuw te
  bekijken.[^uiv3]

[^uiv3]: `ui-v3.md`, "Nog open na stap 5".
[^code]: `useAllSessions` in `src/backend/queries.ts`: "Sessions across every unarchived project except the personal agent".
