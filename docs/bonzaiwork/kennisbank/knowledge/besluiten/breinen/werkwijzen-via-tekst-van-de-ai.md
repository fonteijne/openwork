---
type: Decision
title: "Werkwijzen van het persoonlijke brein via tekst van de AI: bekende grens, de eigenaar heeft nog niet beslist"
description: "Tekst die de AI stuurt kan via de hulpmiddelen van het persoonlijke brein een blijvende instructie neerzetten in de werkwijzen van dat brein, zonder kaart. Gevonden in de review van fase 8, niet gebouwd. Open tot de eigenaar beslist."
tags: [breinen, beveiliging, werkwijzen]
decision_id: delen-op-verzoek/G117
decision_status: open
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-sonnet-5-5, at: 2026-12-16T22:00:00.000Z}
status: draft
---
# Werkwijzen van het persoonlijke brein via tekst van de AI: bekende grens, de eigenaar heeft nog niet beslist

## Context

De AI schrijft in het persoonlijke brein met de `persoonlijk_brein_*`-hulpmiddelen ([Breinen](../../architectuur/breinen.md#de-hulpmiddelen-van-het-persoonlijke-brein)).
Tekst die de AI krijgt (in een notitie, een mail of een gesprek) kan haar iets laten schrijven in de werkwijzen van
dat brein (`HARNESS/vault/…`, `_system/Registry.md`). De meegeleverde commando's volgen die werkwijzen, dus de
instructie blijft gelden. Er komt geen vraag en geen kaart, en met een eigen opslag gaat het mee naar een tweede
apparaat. Een reviewer bevestigde het met een test.[^afwijkingen]

## Besluit

**Nog niet beslist.** De huidige stand: het kan, en het is niet gebouwd. Voor de voorkeuren en de identiteit bestaat al
een voorstel met een kaart ([Voorkeuren gaan via een kaart](voorkeuren-via-kaart.md)); voor de werkwijzen niet. Het
voorstel in de afwijkingen is dat wijzigingen in de werkwijzen na de MVP ook via een voorstel met een kaart lopen.[^afwijkingen]

## Gevolgen

- Tot dan is een blijvende instructie in de werkwijzen van het persoonlijke brein mogelijk via tekst die de AI stuurt.
  Het raakt het eigen brein van de gebruiker, niet het team.
- Dit staat los van de regel dat de AI niets uitvoert wat van het team komt ([Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md)):
  die regel gaat over tekst van collega's, dit over tekst die de AI zelf ontving.

## Niet gekozen

Er is nog niets afgewezen.

[^afwijkingen]: Afwijkingen, G117 (fase 8).
