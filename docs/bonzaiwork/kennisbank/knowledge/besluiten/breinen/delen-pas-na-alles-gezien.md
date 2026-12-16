---
type: Decision
title: "Delen pas als alles op de kaart gezien is"
description: "Delen werkt pas als geen notitie op de deelkaart nog ingeklapt is; een lange notitie klapt helemaal uit in de pagina. Niet delen werkt altijd."
tags: [breinen, delen, kaart, privacy]
decision_id: delen-op-verzoek/P30
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: bouwplan
    resource: ../../../../to-do/delen-op-verzoek-bouwplan.md
    title: "Delen op verzoek: het bouwplan"
generated: {by: claude-fable-5-2, at: 2026-12-15T16:13:54.482Z}
status: draft
---
# Delen pas als alles op de kaart gezien is

## Context

Het plan liet lange notities op de kaart ingeklapt staan, niet weggelaten.[^plan] Dan kan de gebruiker op "Delen" klikken
zonder alles gelezen te hebben. De kaart is de laatste controle tegen een lek: de AI schrijft de notities, en wat hij
verkeerd meenam, ziet de gebruiker alleen als hij het leest. In een gebruikerstest bleek dat je kon delen zonder alles
gezien te hebben.[^afwijkingen]

## Besluit

- **"Delen" werkt pas als geen notitie meer ingeklapt is.** Een notitie die op de kaart meer dan 15 regels inneemt, is
  ingeklapt; de gebruiker klapt hem uit. Wisselt hij tussen het verschil en de hele notitie, dan telt de weergave die
  hij ziet.
- Een uitgeklapte notitie staat **helemaal in de pagina**, zonder vak met een eigen scrollbalk.
- Zolang er iets ingeklapt is, zegt de kaart hoeveel nog, met een knop die naar de eerste ingeklapte notitie gaat.
- **"Niet delen" werkt altijd.**
- Verandert het voorstel, dan begint het uitklappen opnieuw: wat open was, was open voor andere tekst.[^afwijkingen]

## Gevolgen

- Het kost een klik per lange notitie.
- Wat de gebruiker op de kaart niet zag, kan niet naar het team.
- De gebruiker zag dit bij het stoppunt van fase 5 (15 december 2026) en liet het zoals gebouwd.[^bouwplan]

## Niet gekozen

- **Ingeklapt mag, zoals in het plan:** dan kan iets naar het team wat de gebruiker niet las.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md) en [De BonzaiWork-app](../../architectuur/ui-app.md#delen-in-de-chat).

[^plan]: Plan delen op verzoek, §3.
[^afwijkingen]: Afwijkingen, P30 (fase 5).
[^bouwplan]: Bouwplan §2, "Beslist op 15 december 2026, einde fase 5": de keuzes P28, P30 en P33 tot en met P36 blijven zoals gebouwd.
