---
type: Decision
title: "Wat gedeeld is, haal je niet terug, en de app zegt dat vooraf"
description: "Een gedeelde eigen taak komt niet terug in de eigen lijst en een gedeelde notitie gaat bij het team niet weg. De deelkaart en de bevestiging bij een taak zeggen dat vooraf, en wat wel kan. Werkbesluit van fase 7, op 16 december 2026 door de eigenaar bevestigd."
tags: [breinen, delen, terugzetten, teksten]
decision_id: delen-op-verzoek/P45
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
  - id: copy
    resource: ../../../../../../apps/bonzaiwork/src/copy.ts
    title: "copy.ts, share.lasting"
  - id: team
    resource: ../../../../../../apps/bonzaiwork/src/copy/team.ts
    title: "copy/team.ts"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Wat gedeeld is, haal je niet terug, en de app zegt dat vooraf

## Context

Een gedeelde eigen taak is niet terug te halen naar de eigen lijst, en een nieuwe gedeelde notitie is niet weg te halen
bij het team: een bestand weghalen kan niet ([Terugzetten gaat alleen per notitie](terugzetten-per-notitie.md)). De
tester van fase 7 liep hier vast, en de reviewers wilden op de kaart zeggen of iets terug kan.[^werklijst]

## Besluit

- **Wat gedeeld is, haalt de gebruiker niet terug.** De app zegt dat vooraf, op de deelkaart en in de bevestiging bij het
  delen van een taak, en zegt wat wel kan: de notitie later aanpassen, of terugzetten naar een eerdere versie.[^besluiten][^copy]
- Een notitie terugzetten naar vóór de wijziging die haar maakte, kan niet; de app zet "Zet deze notitie terug" dan op
  slot, op wat de server per wijziging als nieuw noemt (`created`; zie [Server-hooks](../../architectuur/server-hooks.md#de-geschiedenis-van-een-brein)).
  De bevestiging bij het terugzetten van de takenlijst zegt dat een taak die je deelde niet terugkomt in je eigen
  lijst.[^team]
- Een actie "Terug naar mijn lijst" hoort na de MVP, als gebruikers erom vragen.[^besluiten][^afwijkingen]

## Gevolgen

- De zin staat in de tekstbestanden (`copy.share.lasting` en `copy/team.ts`).[^copy][^team]
- Bevestigd door de eigenaar op 16 december 2026: blijft zoals gebouwd.[^afwijkingen]

## Niet gekozen

- **"Terug naar mijn lijst" voor een taak, nu:** de server haalt dan de regel bij het team weg; dat is een eigen
  deelactie met bevestiging en een security-review (server, app, demo, tests).[^werklijst]
- **"Weghalen bij het team" voor een notitie die de gebruiker zelf deelde:** raakt werk van collega's die erop
  voortbouwden.[^werklijst]
- **"Je kunt het later terugzetten" op de kaart:** klopt niet voor een nieuwe notitie.[^werklijst]

Zie [Delen met het team](../../architectuur/delen.md).

[^besluiten]: Fase 7, besluiten van de regie, C2.
[^werklijst]: Fase 7, werklijst, C2.
[^afwijkingen]: Afwijkingen, P45 (fase 7).
[^copy]: `apps/bonzaiwork/src/copy.ts`, `share.lasting`.
[^team]: `apps/bonzaiwork/src/copy/team.ts`, de bevestiging bij het delen van een taak en bij terugzetten.
