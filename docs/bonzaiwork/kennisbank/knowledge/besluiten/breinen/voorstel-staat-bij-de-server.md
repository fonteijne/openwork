---
type: Decision
title: "Het voorstel staat bij de server, niet in de werkmap"
description: "Een deelvoorstel staat vanaf het voorstel van de AI bevroren in de opslag van de server; alleen wat niet gedeeld wordt komt als eigen versie in de werkmap."
tags: [breinen, delen, beveiliging]
decision_id: delen-op-verzoek/P22
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T20:21:11.331Z}
status: draft
---
# Het voorstel staat bij de server, niet in de werkmap

## Context

Het plan liet het concept dat gedeeld wordt in de werkmap staan, tot de gebruiker klikt. Dan kan de inhoud tussen
het voorstel en de klik veranderen: door de AI, door een programma of door de gebruiker zelf in een ander
venster. Wat de gebruiker op de kaart las, is dan niet meer wat er gaat.[^afwijkingen]

## Besluit

Zodra de AI een voorstel doet, bewaart de server de notities zoals ze zijn, met pad en volledige tekst, in zijn eigen
opslag (in het geheugen, met een bestand in de map van de app als bewaring). Daarna leest hij niets meer van de AI of
van schijf. Bij het akkoord schrijft hij precies deze tekst. Het voorstel staat nooit in de werkmap van het
project.[^afwijkingen]

Een voorstel blijft niet eeuwig staan: een afgewezen voorstel gaat meteen weg, elk ander 24 uur na de uitkomst. Na een
herstart van de server staat alles wat onderweg was (bezig of wachtend) weer open en vraagt de kaart opnieuw om akkoord
([Na een herstart staat alles weer open](na-herstart-weer-open.md)). Een voorstel waar de gebruiker op klikte, verlaat
de lijst nooit zonder kopie in de werkmap ([Wat de gebruiker goedkeurde](goedgekeurd-nooit-zonder-kopie.md)).

## Gevolgen

- Er is één bron voor wat de gebruiker ziet en wat de server schrijft. Een wijziging in de werkmap of in een bestand
  verandert het voorstel niet.[^afwijkingen]
- Het doel van het plan blijft gehaald: bij een conflict is niets kwijt, want de eigen versie komt dan alsnog in de
  werkmap ([Na een mislukte verzending](na-mislukt-delen-eigen-versie-bewaard.md)).
- De hele map van de app is dicht voor de schrijfhulpmiddelen van de AI, zodat ze het voorstel daar ook niet kan
  wijzigen.
- Wat de AI niet meer kan wijzigen, kan hij ook niet verbeteren: wil de gebruiker iets anders, dan komt er een nieuw
  voorstel dat het open voorstel van die chat vervangt.

## Niet gekozen

- **Het concept in de werkmap laten staan en bij de klik lezen:** de inhoud kan tussen voorstel en klik veranderen.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P22 en P34 (fase 5); plan §9a (O).
