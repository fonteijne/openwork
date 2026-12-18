---
type: Decision
title: "Eerst de productspecificatie, dan de code"
description: "Elke BonzaiWork-bugfix en functie begint met een productspecificatie en toetsplan. De bestaande Stop-hook vraagt naar beide en naar het bewijs."
tags: [werkwijze, specificaties, testen]
decision_id: kennisbank/specificatie-eerst
decision_status: genomen
sources:
  - id: werkwijze
    resource: ../../../../../../AGENTS.md
    title: BonzaiWork-richtlijnen voor spec-driven development
  - id: hook
    resource: ../../../../specs/spec-driven-development/spec.md
    title: Specificatie van de controle bij het stoppen
status: draft
generated: {by: claude-sonnet-5-5, at: 2026-12-18T19:54:52.654Z}
---
# Eerst de productspecificatie, dan de code

## Context

Bij feedback en nieuwe functies moet vóór de bouw duidelijk zijn welk gedrag
BonzaiWork moet leveren en hoe we dat toetsen.[^werkwijze]

## Besluit

Werk eerst de betreffende `spec.md` en `plan.md` bij, of maak ze als het onderwerp
nog geen specificatie heeft. De specificatie beschrijft het gewenste gedrag;
het plan zegt hoe we het bouwen en toetsen. Samen met de code komen de
uitvoerbare toetsen in dezelfde PR.[^werkwijze]

## Gevolgen

- Aan het einde van een ontwikkelbeurt vraagt de bestaande Stop-hook om de
  relevante specificatie, het plan en het toetsbewijs. Hij schrijft de
  specificaties niet en is geen CI-poort.[^hook]
- Een eis die niet haalbaar blijkt, gaat terug voor een besluit. Pas de eis niet
  stilzwijgend aan de code aan.[^werkwijze]

[^werkwijze]: `AGENTS.md`, “BonzaiWork: spec-driven development”.
[^hook]: Specificatie van de Stop-hook, S2–S5.
