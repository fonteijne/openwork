---
type: Decision
title: "Werkwijzen van het persoonlijke brein via tekst van de AI: voor de MVP een bekende grens"
description: "Tekst die de AI stuurt kan via de hulpmiddelen van het persoonlijke brein een blijvende instructie neerzetten in de werkwijzen van dat brein, zonder kaart. Gevonden in de review van fase 8, niet gebouwd. De eigenaar besliste op 17 december 2026 dat dit voor de MVP een bekende grens blijft."
tags: [breinen, beveiliging, werkwijzen]
decision_id: delen-op-verzoek/G117
decision_status: voorlopig
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-sonnet-5-5, at: 2026-12-16T22:00:00.000Z}
status: draft
---
# Werkwijzen van het persoonlijke brein via tekst van de AI: voor de MVP een bekende grens

## Context

De AI schrijft in het persoonlijke brein met de `persoonlijk_brein_*`-hulpmiddelen ([Breinen](../../architectuur/breinen.md#de-hulpmiddelen-van-het-persoonlijke-brein)).
Tekst die de AI krijgt (in een notitie, een mail of een gesprek) kan haar iets laten schrijven in de werkwijzen van
dat brein (`HARNESS/vault/…`, `_system/Registry.md`). De meegeleverde commando's volgen die werkwijzen, dus de
instructie blijft gelden. Er komt geen vraag en geen kaart, en met een eigen opslag gaat het mee naar een tweede
apparaat. Een reviewer bevestigde het met een test.[^afwijkingen]

## Besluit

**Voor de MVP blijft dit een bekende grens.** De eigenaar besliste dat op 17 december 2026, bij het laatste stoppunt van
de bouw: het kan, en het wordt nu niet gebouwd. Hetzelfde geldt voor het maken van eigen werkwijzen door de AI zonder
kaart ([Breinen](../../architectuur/breinen.md#de-hulpmiddelen-van-het-persoonlijke-brein), G116). Voor de voorkeuren en
de identiteit bestaat al een voorstel met een kaart ([Voorkeuren gaan via een kaart](voorkeuren-via-kaart.md)); voor
de werkwijzen niet. Het voorstel in de afwijkingen blijft staan voor na de MVP: wijzigingen in de werkwijzen ook via
een voorstel met een kaart.[^afwijkingen]

## Gevolgen

- Tot dan is een blijvende instructie in de werkwijzen van het persoonlijke brein mogelijk via tekst die de AI stuurt.
  Het raakt het eigen brein van de gebruiker, niet het team.
- Dit staat los van de regel dat de AI niets uitvoert wat van het team komt ([Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md)):
  die regel gaat over tekst van collega's, dit over tekst die de AI zelf ontving.

## Niet gekozen

- **Nu al dichtbouwen**, vóór de MVP: niet gekozen. De klik op de deelkaart blijft de grens naar het team, en dit
  raakt alleen het eigen brein van de gebruiker.

[^afwijkingen]: Afwijkingen, G116 en G117 (fase 8).
