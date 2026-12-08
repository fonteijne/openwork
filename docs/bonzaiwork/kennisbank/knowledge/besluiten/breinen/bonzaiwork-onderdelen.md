---
type: Decision
title: "BonzaiWork-onderdelen met versie en skills in drie lagen"
description: "De OKF/ICM-skills en -commando's zijn vervangen door PARACODE-commando's, de skill brein-mensen en de agent Agent uit @bonzaiwork/harness met een versie; de eigen skills en commando's van Mijn agent en één alleen-lezen teamrepo tellen in elk project mee, met voorrang project > eigen > team > BonzaiWork."
tags: [breinen, skills, paracode]
decision_id: readme/P1
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: plan
    resource: ../../references/brein-harnas-plan.md
    title: "Plan: BonzaiWork-onderdelen en het agent-brein"
  - id: lagen
    resource: ../../references/skills-in-drie-lagen.md
    title: "Plan: skills in drie lagen"
generated: {by: claude-fable-5-1, at: 2026-12-08T18:56:53.829Z}
status: draft
---
# BonzaiWork-onderdelen met versie en skills in drie lagen

## Context

S1 haalde de skills en commando's uit de breinen naar de app, maar zonder versie en zonder plek voor skills van de
gebruiker zelf: die telden alleen in Mijn agent.[^lagen] S2 en S3 brachten het PARACODE-sjabloon, waarin
`HARNESS/vault/*.md` de werkwijzen van het brein zelf zijn; de OKF-commando's (`/verwerk`, `/vastleggen`) pasten
daar niet meer bij.[^plan]

## Besluit

- De OKF/ICM-skills en -commando's zijn vervangen door `/capture`, `/triage`, `/retrieve`, `/review`,
  `/record-decision`, `/express`, `/session-close` en `/onthoud`: elk routeert naar `HARNESS/vault/<naam>.md` van
  het brein waarin de sessie loopt. Daarnaast de skill `brein-mensen` (`31 People/`) en de agent "Agent", met
  `SOUL.md` van Mijn agent als prompt.[^readme]
- Ze komen uit `packages/bonzaiwork-harness` met `harness.json`: een versie en per onderdeel de vingerafdruk van
  elke meegeleverde versie. BonzaiWork schrijft ze bij elke start naar `<state>/harness/<versie>/` en zet ze via de
  config-map van de engine in elk project; een brein krijgt geen kopie.[^plan]
- De eigen skills en commando's van de gebruiker (`.opencode/skills/`, `.opencode/commands/` van Mijn agent) tellen in
  elk project mee en gaan als tekstbestanden mee in de geschiedenis van Mijn agent. Voorrang bij dezelfde naam:
  project, dan eigen, dan BonzaiWork. Beheer op de pagina Agent ("Werkwijzen en skills") en met "Overal gebruiken"
  bij een projectskill; de AI maakt of wijzigt geen eigen skill.[^readme]
- `BONZAIWORK_HARNESS=0` zet het geheel uit en vervangt `BONZAIWORK_MANAGED_SKILLS=0`.[^readme]
- Een team zet eigen skills, commando's en agents in één repo met `harness.json` (P4); BonzaiWork kloont hem
  alleen-lezen naar `<state>/harness-repo/`, haalt hem elke tien minuten op en zet de onderdelen in elk project.
  Onderdelen die iets kunnen uitvoeren wachten op Toestaan; `opencode.json` en plugins uit die repo worden nooit
  gebruikt. Voorrang bij dezelfde naam: project, dan eigen, dan team, dan BonzaiWork.[^readme]

## Gevolgen

- Het plan "skills in drie lagen" is hiermee gebouwd; de open vragen O1–O8 zijn bij P1 beantwoord.[^lagen]
- Een teamwerkwijze pas je aan in `HARNESS/vault/` van het brein, niet in het commando.
- Een projectbrein met een oude kopie van een skill of commando (stempel `harness: <naam>@<versie>` of een geleverde
  vingerafdruk) krijgt die op de verouderd-kaart: Bijwerken of Uit het project halen, en bij een aangepaste kopie
  Verschillen bekijken, Versie overnemen of Zo laten; nooit stil.[^plan]
- Een oud persoonlijk brein stapt bij de eerste start vanzelf over naar een project
  ([P2](overstap-persoonlijk-brein.md), fase 4 PR D).[^plan]

## Niet gekozen

- Skills als kopie in elk projectbrein met een stempel in de frontmatter (fase 1, H3): past niet bij PARACODE, waar
  de werkwijzen in `HARNESS/vault/` van het brein staan.[^plan]

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (P1, P3 en P4).
[^plan]: Plan BonzaiWork-onderdelen, fase 2 §2.1, fase 3 (P1–P3) en fase 4 §4.1 en §4.3.
[^lagen]: Plan skills in drie lagen, "Hoe het nu werkt" en "Open vragen".
