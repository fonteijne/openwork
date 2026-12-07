---
type: Decision
title: "BonzaiWork-onderdelen met versie: PARACODE-commando's, skill brein-mensen en de agent Agent"
description: "De OKF/ICM-skills en -commando's zijn vervangen door PARACODE-commando's die naar HARNESS/vault/ van het brein routeren; ze komen uit @bonzaiwork/harness met een versie en vingerafdruk per onderdeel, en een brein dat achterloopt toont een kaart in plaats van stil bij te werken."
tags: [breinen, skills, paracode, sjabloon]
decision_id: readme/P1
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: plan
    resource: ../../references/brein-harnas-plan.md
    title: "Plan: BonzaiWork-onderdelen en het agent-brein"
generated: {by: claude-fable-5-1, at: 2026-12-07T12:37:04.612Z}
status: draft
---
# BonzaiWork-onderdelen met versie

## Context

S1 haalde de skills en commando's uit de breinen naar de app, maar zonder versie: een kopie die nog in een
teamrepo stond, was niet te herkennen en werd nooit bijgewerkt. S2 bracht het PARACODE-sjabloon, waarin
`HARNESS/vault/*.md` de werkwijzen van het brein zelf zijn; de OKF-commando's (`/verwerk`, `/vastleggen`) pasten
daar niet meer bij.[^plan]

## Besluit

- De OKF/ICM-skills en -commando's zijn vervangen door `/capture`, `/triage`, `/retrieve`, `/review`,
  `/record-decision`, `/express`, `/session-close` en `/onthoud`: elk routeert naar `HARNESS/vault/<naam>.md` van
  het brein waarin de sessie loopt. Daarnaast de skill `brein-mensen` (`31 People/`) en de agent "Agent".[^readme]
- Ze komen uit `packages/bonzaiwork-harness` met `harness.json`: een versie en per onderdeel de vingerafdruk van
  elke ooit meegeleverde versie. `BONZAIWORK_HARNESS=0` zet ze uit.[^plan]
- Een brein werkt nooit stil bij. Loopt het achter op zijn sjabloon (bestuurde bestanden zoals `HARNESS/**`,
  `_system/Registry.md`) of heeft het een oude kopie van een teamskill, dan toont BonzaiWork een kaart met per
  bestand Bijwerken, Toevoegen, Verschillen bekijken, Versie van BonzaiWork overnemen of Zo laten.[^plan]
- Een teamrepo met eigen skills, commando's en agents ("Skills van je team") gebruikt dezelfde indeling en telt
  alleen-lezen mee in elk project; eigen skills van de gebruiker staan in Mijn agent.[^plan]

## Gevolgen

- De oude set bestaat alleen nog achter `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0`.
- Een teamwerkwijze pas je aan in `HARNESS/vault/` van het brein, niet in het commando.
- Voorrang bij dezelfde naam: project, dan eigen, dan teamrepo, dan BonzaiWork.

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (P1).
[^plan]: Plan BonzaiWork-onderdelen, fase 3 (besluiten P1–P3 en 3.2).
