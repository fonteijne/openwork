---
type: Decision
title: "Elk onderdeel van BonzaiWork heeft een specificatie en een plan zoals gebouwd"
description: "Het hele product is omgezet naar spec-driven development: elk onderdeel van BonzaiWork heeft een spec.md en een plan.md die de bestaande stand vastleggen, gedetailleerd genoeg om het eruit te herbouwen. Onderdelen van OpenWork zelf vallen erbuiten."
tags: [werkwijze, specificaties, herbouw]
decision_id: kennisbank/specificaties-voor-het-hele-product
decision_status: genomen
sources:
  - id: werkwijze
    resource: ../../../../../../AGENTS.md
    title: BonzaiWork-richtlijnen voor spec-driven development
  - id: teamkennis
    resource: ../../../../specs/teamkennis/spec.md
    title: "Teamkennis: specificatie"
  - id: teamkennisplan
    resource: ../../../../specs/teamkennis/plan.md
    title: "Teamkennis: plan zoals gebouwd"
  - id: index
    resource: ../../../../specs/README.md
    title: "Specificaties van BonzaiWork: de index"
  - id: product
    resource: ../../../../specs/product/spec.md
    title: "BonzaiWork, het productoverzicht: specificatie"
generated: {by: claude-fable-5-2, at: 2026-12-26T06:59:12.205Z}
status: draft
---
# Elk onderdeel van BonzaiWork heeft een specificatie en een plan zoals gebouwd

## Context

De regel [eerst de specificatie, dan de code](specificatie-eerst.md) gold voor nieuw werk: een bugfix of
functie begint bij `spec.md` en `plan.md`.[^werkwijze] Van wat er al stond had alleen teamkennis een
specificatie en een plan zoals gebouwd.[^teamkennis] De rest stond verspreid over plannen, deze kennisbank
en de code. De eigenaar wil BonzaiWork later uit de specificaties opnieuw kunnen bouwen.

## Besluit

Op 25 december 2026 besloot de eigenaar het hele project om te zetten naar spec-driven development.

- Elk onderdeel van BonzaiWork heeft een map `docs/bonzaiwork/specs/<onderwerp>/` met `spec.md` (wat het
  doet en waarom) en `plan.md` (hoe het gebouwd is). De vorm is die van teamkennis.[^teamkennis][^teamkennisplan]
- De scope is BonzaiWork. Standaard onderdelen van OpenWork worden niet omgezet; van OpenWork staat er
  alleen het koppelvlak dat BonzaiWork gebruikt.
- De specificaties dienen de herbouw. Ze bevatten daarom de details (exacte waarden, contracten, opslag,
  de teksten van de app) en de redeneringen (waarom zo, en wat niet gekozen is).
- Ze beschrijven wat er op de peildatum in de code staat. Waar een document en de code verschillen, volgt
  de specificatie de code en noemt ze het verschil.
- De index noemt alle onderwerpen met hun stand, en de afspraken over de vorm.[^index] Het productoverzicht
  is het begin: de opdracht, de harde eisen, de kaart van de onderwerpen en de volgorde van herbouwen.[^product]

## Gevolgen

- Een wijziging aan een onderdeel begint bij de specificatie van dat onderdeel; er is er nu voor elk
  onderdeel één.[^werkwijze]
- Een specificatie zoals gebouwd is niet kort: details gaan voor beknoptheid. Een voorstel voor nieuw werk
  blijft kort, zoals [eerst de specificatie](specificatie-eerst.md) zegt.
- Deze kennisbank blijft de korte laag met de besluiten. Een specificatie verwijst hierheen voor de
  herkomst van een eis en herhaalt het besluit niet.
- Wat alleen in de demo werkt, op slot zit, achter een vlag staat die uit is, niet gebouwd is of niet
  gemeten is, staat er met een merkteken bij. Een specificatie beweert niet meer dan de code laat zien.
- Een specificatie veroudert als de code verandert en zij niet meegaat. De Stop-hook vraagt daarom, één
  keer per stand van de wijzigingen aan productbestanden, naar de specificatie en het plan.

## Niet gekozen

- **Ook de standaard onderdelen van OpenWork omzetten:** niet gevraagd. Ze komen van upstream en BonzaiWork
  past ze niet aan; alleen het koppelvlak hoort erbij.

[^werkwijze]: `AGENTS.md`, "BonzaiWork: spec-driven development".
[^teamkennis]: `docs/bonzaiwork/specs/teamkennis/spec.md`: de opbouw en de nummering van een specificatie.
[^teamkennisplan]: `docs/bonzaiwork/specs/teamkennis/plan.md`: de opbouw van een plan zoals gebouwd.
[^index]: `docs/bonzaiwork/specs/README.md`: de onderwerpen per groep, de afspraken, en hoe de specificaties gemaakt en gecontroleerd zijn.
[^product]: `docs/bonzaiwork/specs/product/spec.md`, met `plan.md` ernaast: §15 van het plan geeft de volgorde van herbouwen.
