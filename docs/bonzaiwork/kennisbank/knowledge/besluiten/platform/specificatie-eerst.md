---
type: Decision
title: "Eerst de productspecificatie, dan de code"
description: "Elke BonzaiWork-bugfix en functie begint met een productspecificatie en toetsplan. De bestaande Stop-hook vraagt naar beide en naar het bewijs."
tags: [werkwijze, specificaties, testen, bewijs]
decision_id: kennisbank/specificatie-eerst
decision_status: genomen
sources:
  - id: werkwijze
    resource: ../../../../../../AGENTS.md
    title: BonzaiWork-richtlijnen voor spec-driven development
  - id: hook
    resource: ../../../../specs/spec-driven-development/spec.md
    title: Specificatie van de controle bij het stoppen
  - id: spec
    resource: ../../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: plan
    resource: ../../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: teamkennis
    resource: ../../../../specs/teamkennis/spec.md
    title: "Teamkennis: specificatie"
  - id: schrijven
    resource: ../../../../../../.opencode/skills/write-a-spec/SKILL.md
    title: De skill write-a-spec
  - id: testen
    resource: ../../../../../../.opencode/skills/run-tests/SKILL.md
    title: De skill run-tests
status: draft
generated: {by: claude-fable-5-2, at: 2026-12-25T17:10:45.105Z}
---
# Eerst de productspecificatie, dan de code

## Context

Bij feedback en nieuwe functies moet vóór de bouw duidelijk zijn welk gedrag
BonzaiWork moet leveren en hoe we dat toetsen.[^werkwijze] Dat staat vast vóór de bouw
en wordt niet achteraf uit de diff afgeleid.

## Besluit

Werk eerst de betreffende `spec.md` en `plan.md` bij, of maak ze als het onderwerp
nog geen specificatie heeft. De specificatie beschrijft het gewenste gedrag;
het plan zegt hoe we het bouwen en toetsen. Samen met de code komen de
uitvoerbare toetsen in dezelfde PR.[^werkwijze]

- Specificatie en plan staan in `docs/bonzaiwork/specs/<naam>/`, zijn kort, en zijn als
  **voorstel, niet uitgebracht** gemarkeerd tot de functie uitkomt. Het voorbeeld is
  [teamkennis](../../../../specs/teamkennis/spec.md).[^teamkennis] De specificatie van wat er al
  staat is niet kort: zie
  [elk onderdeel heeft een specificatie zoals gebouwd](specificaties-voor-het-hele-product.md).
- De specificatie heeft het probleem, wat je ziet, wat het niet doet, genummerde
  acceptatiegevallen, falen en terugdraaien, en open vragen.[^spec] Het plan zegt hoe,
  waar elk geval bewezen wordt en wat dat bewijs niet laat zien, en hoe het uitkomt
  en terugkan.[^plan]
- Het bewijs draait op de laag waar de eis speelt. Een scherm: headless op het
  Bonzai-scherm (Vite en de eigen Chromium van Playwright; er is geen testkit-wereld
  voor Bonzai). Afdwinging: op de echte, vastgezette engine met synthetische diensten,
  in de end-to-end-baan van Bonzai. Een screenshot bewijst geen afdwinging en een
  unit-test niet de engine.[^schrijven][^testen]
- Het eindrapport noemt per geval of het echt slaagde, wat het engine-bewijs wel en
  niet laat zien, wat open staat en welk gemeten geval blokkeert. Een niet uitgebracht
  of geblokkeerd geval staat nooit als geslaagd.[^plan]

## Gevolgen

- Aan het einde van een ontwikkelbeurt vraagt de bestaande Stop-hook om de
  relevante specificatie, het plan en het toetsbewijs. Hij schrijft de
  specificaties niet en is geen CI-poort.[^hook]
- Een eis die niet haalbaar blijkt, gaat terug voor een besluit. Pas de eis niet
  stilzwijgend aan de code aan.[^werkwijze]
- Een bug wordt een regressiescenario in de specificatie, niet alleen een fix.
- De resultaten komen in het plan (bij personal-connections §9), pas nadat het bewijs
  draaide.[^plan]

## Niet gekozen

- **Eerst bouwen en de specificatie achteraf schrijven:** het bewijs volgt dan de code
  in plaats van de eis.

[^werkwijze]: `AGENTS.md`, “BonzaiWork: spec-driven development”.
[^hook]: Specificatie van de Stop-hook, S2–S5.
[^spec]: Specificatie van personal-connections: de volgorde van de paragrafen en de tabel met acceptatiegevallen.
[^plan]: Plan van personal-connections, §5 (bewijs: waar elk geval getoond wordt) en §9 (resultaten).
[^teamkennis]: `docs/bonzaiwork/specs/teamkennis/spec.md`.
[^schrijven]: `.opencode/skills/write-a-spec/SKILL.md`: hoe je kiest welke laag de eis bewijst.
[^testen]: `.opencode/skills/run-tests/SKILL.md`: welk bewijs op welke laag hoort.
