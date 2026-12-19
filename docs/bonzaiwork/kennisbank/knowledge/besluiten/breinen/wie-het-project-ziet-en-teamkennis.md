---
type: Decision
title: "Wie een project ziet en de teamkennis zijn twee dingen, elk met een eigen naam"
description: "Wie de gesprekken en bestanden van een project ziet (Alleen jij of Met je team) en waar gedeelde notities heen gaan (de teamkennis) heten elk anders en hebben elk één regel uitleg. 'Met je team' staat overal op slot. Werkbesluit van fase 7, op 16 december 2026 door de eigenaar bevestigd."
tags: [breinen, delen, projecten, teksten]
decision_id: delen-op-verzoek/P46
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
  - id: project
    resource: ../../../../../../apps/bonzaiwork/src/copy/project.ts
    title: "copy/project.ts, visibility en teamKnowledge"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Wie een project ziet en de teamkennis zijn twee dingen, elk met een eigen naam

## Context

In een project met teamkennis stond "Alleen jij" en "Alleen jij ziet dit project, de sessies en de bestanden", terwijl
`/delen` naar het team gaat en notities van collega's binnenkomen. In de echte app is elk project privé en staat "Delen
met team" op slot; alleen de demo liet het aanzetten, met een team waarvan de gebruiker het enige lid was.[^werklijst]

## Besluit

- **Twee dingen, elk met een eigen naam en één regel uitleg.** Wie de gesprekken en bestanden van het project ziet:
  "Alleen jij" of "Met je team". Wat de teamkennis is: ontvangt van en deelt met het team van het project, of "Geen
  teamkennis". De kop van het project toont beide, als twee pillen.[^besluiten][^project]
- **"Met je team" staat overal op slot**, met dezelfde ene zin waarom (samen in een project werken kan nog niet in deze
  versie). "Alleen jij" krijgt geen slot. Het woord "delen" is voorbehouden aan wat naar het team gaat.[^project]
- **De demo laat de keuze niet meer aanzetten** waar de echte app haar op slot houdt, en heeft geen projecten of opnames
  met het team meer.[^afwijkingen]

## Gevolgen

- Gesprekken zijn in het nieuwe model altijd privé; de keuze die in beeld stond, deed live niets.[^werklijst]
- Nieuw project, Leden en de kop gebruiken dezelfde twee namen ([De BonzaiWork-app](../../architectuur/ui-app.md)).
- De eigenaar koos op 16 december 2026 voor zo houden; de keuze weghalen tot uitnodigen bestaat is niet nodig.[^afwijkingen]

## Niet gekozen

- **De keuze weghalen tot uitnodigen bestaat** (het advies in de werklijst): een zichtbare verandering die buiten deze
  fase valt, terwijl de keuze live niets doet.[^afwijkingen]
- **Eén begrip, een project met teamkennis is een teamproject:** groot werk, want wat gesprekken van een ander zien
  betekent, bestaat nog niet.[^werklijst]

Zie [Teamkennis](../../begrippen/teamkennis.md) en [Project](../../begrippen/project.md).

[^besluiten]: Fase 7, besluiten van de regie, C3.
[^werklijst]: Fase 7, werklijst, C3 en "Wat niet klopt met de code of met elkaar", punt 2.
[^afwijkingen]: Afwijkingen, P46 (fase 7).
[^project]: `apps/bonzaiwork/src/copy/project.ts`, `visibility` en `teamKnowledge`.
