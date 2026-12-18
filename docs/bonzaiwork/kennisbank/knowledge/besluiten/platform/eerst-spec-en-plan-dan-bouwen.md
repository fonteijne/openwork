---
type: Decision
title: "Eerst een spec en een plan met genummerde acceptatiegevallen, dan bouwen"
description: "Elke BonzaiWork-functie en elk feedbackpunt begint met spec.md en plan.md in docs/bonzaiwork/specs/<naam>/, gemarkeerd als voorstel, met genummerde acceptatiegevallen en bewijs dat op de echte laag draait; wat niet bewezen is, staat erbij."
tags: [werkwijze, specs, bewijs, tests]
decision_id: kennisbank/eerst-spec-en-plan-dan-bouwen
decision_status: genomen
sources:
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
    title: "De skill write-a-spec"
  - id: testen
    resource: ../../../../../../.opencode/skills/run-tests/SKILL.md
    title: "De skill run-tests"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T20:42:36.608Z}
status: draft
---
# Eerst een spec en een plan met genummerde acceptatiegevallen, dan bouwen

## Context

Wat een functie moet doen en hoe dat gecontroleerd wordt, moet vaststaan vóór de bouw, niet afgeleid worden uit de diff
achteraf. De eigenaar vroeg op 18 december 2026 dat elk feedbackpunt en elke functie van BonzaiWork zo begint, nu het
team spec-gedreven gaat werken.[^plan]

## Besluit

- Vóór de productcode staan `spec.md` en `plan.md` in `docs/bonzaiwork/specs/<naam>/`, kort, en als **voorstel, niet
  uitgebracht** gemarkeerd tot het uitkomt. Ze gaan mee in dezelfde PR als de code. Het voorbeeld is
  [teamkennis](../../../../specs/teamkennis/spec.md).[^teamkennis]
- De spec heeft het probleem, wat je ziet, wat het niet doet, genummerde acceptatiegevallen, falen en terugdraaien, en open
  vragen. Het plan zegt hoe, waar elk geval bewezen wordt en wat dat bewijs niet laat zien, en hoe het uitkomt en terugkan.[^spec]
- Het bewijs draait op de laag waar de eis speelt. UI: headless op het Bonzai-scherm (Vite en Playwrights eigen Chromium;
  er is geen testkit-wereld voor Bonzai). Afdwinging: op de echte, vastgezette engine met synthetische diensten, in de
  end-to-end-baan van Bonzai. Een screenshot bewijst geen afdwinging, en een unit-test niet de engine.[^plan][^testen]
- Het eindrapport noemt per geval of hij echt slaagde, wat het engine-bewijs wel en niet laat zien, wat open staat en een
  gemeten geval dat blokkeert; een niet uitgebracht of geblokkeerd geval staat nooit als geslaagd.

## Gevolgen

- Een bug wordt een regressiescenario in de spec, niet alleen een fix.
- Bestaat er al een spec die past, dan breid je die uit in plaats van een tweede te schrijven.
- De resultaten staan in het plan (bij personal-connections §9), pas nadat de bewijzen draaiden.[^plan]

## Niet gekozen

- **Eerst bouwen en de spec achteraf schrijven:** het bewijs volgt dan de code in plaats van de eis.

[^spec]: Specification van personal-connections: de volgorde van de paragrafen en de tabel met acceptatiegevallen.
[^plan]: Plan van personal-connections, §5 (bewijs: waar elk geval getoond wordt) en §9 (resultaten).
[^teamkennis]: `docs/bonzaiwork/specs/teamkennis/spec.md`.
[^testen]: `.opencode/skills/run-tests/SKILL.md` en `write-a-spec/SKILL.md`: welk bewijs op welke laag hoort.
