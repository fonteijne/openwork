---
type: Decision
title: "BonzaiWork-onderdelen met versie en skills in drie lagen"
description: "De OKF/ICM-skills en -commando's zijn vervangen door PARACODE-commando's, de skill brein-mensen en de agent Agent uit @bonzaiwork/harness met een versie; de eigen skills en commando's van Mijn agent tellen in elk project mee, met voorrang project > eigen > BonzaiWork."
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
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-15T16:13:54.482Z}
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
  `/record-decision`, `/express`, `/session-close`, `/onthoud` en `/delen` (`/share`): elk routeert naar `HARNESS/vault/<naam>.md` van
  het brein waarin de sessie loopt. Daarnaast de skill `brein-mensen` (`31 People/`) en de agent "Agent", met
  `SOUL.md` van Mijn agent als prompt.[^readme]
- Ze komen uit `packages/bonzaiwork-harness` met `harness.json`: een versie en per onderdeel de vingerafdruk van
  elke meegeleverde versie. BonzaiWork schrijft ze bij elke start naar `<state>/harness/<versie>/` en zet ze via de
  config-map van de engine in elk project; een brein krijgt geen kopie.[^plan]
- De eigen skills en commando's van de gebruiker (`.opencode/skills/`, `.opencode/commands/` van Mijn agent) tellen in
  elk project mee. Ze blijven op het apparaat waar ze gemaakt zijn: ze staan niet in de geschiedenis van Mijn agent
  en gaan niet mee naar een eigen repository ([Alleen tekst uit de gedeelde laag](alleen-tekst-uit-de-gedeelde-laag.md)). Voorrang bij dezelfde naam:
  project, dan eigen, dan BonzaiWork. Beheer op de pagina Agent ("Werkwijzen en skills") en met "Overal gebruiken"
  bij een projectskill; de AI maakt of wijzigt geen eigen skill.[^readme]
- `/delen` stelt notities voor het team voor ([Delen met het team](../../architectuur/delen.md)). `share` is een tweede
  naam van `delen`: alleen `delen.md` staat op schijf, het manifest geeft dezelfde tekst ook als `share.md`, en een test
  eist dat beide gelijk zijn.[^afwijkingen]
- Sinds harness 1.1.0 gaan de andere commando's uit van een project als werkmap in Mijn agent en van een brein van het
  team dat alleen te lezen is: ze zoeken geen `HARNESS/MAP.md` meer in de map van het project, en `/onthoud` zegt niet
  meer dat het projectbrein vanzelf wordt bijgehouden ([Breinen](../../architectuur/breinen.md#de-bonzaiwork-onderdelen-en-eigen-skills)).[^afwijkingen]
- `BONZAIWORK_HARNESS=0` zet het geheel uit en vervangt `BONZAIWORK_MANAGED_SKILLS=0`.[^readme]

## Gevolgen

- Het plan "skills in drie lagen" is hiermee gebouwd; de open vragen O1–O8 zijn bij P1 beantwoord.[^lagen]
- Een teamwerkwijze pas je aan in `HARNESS/vault/` van het brein, niet in het commando.
- Nog apart: sjabloonversies met een verouderd-kaart en de automatische overstap van een oud persoonlijk brein
  (fase 4 PR B–D).[^plan]
- Skills en commando's van het team komen sinds fase 4 van [Delen op verzoek](delen-op-verzoek.md) als vierde bron
  bij, alleen als ze uit tekst bestaan ([Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md)).
  Botst de naam met een skill of commando van de app of van de gebruiker, dan wordt die van het team
  overgeslagen: het team wint nooit een naam.[^afwijkingen]
- Ligt het persoonlijke brein in de thuismap, dan vindt de engine zijn `AGENTS.md`, skills en commando's zelf en geeft
  de app ze niet een tweede keer mee (P20).[^afwijkingen]

## Niet gekozen

- Skills als kopie in elk projectbrein met een stempel in de frontmatter (fase 1, H3): past niet bij PARACODE, waar
  de werkwijzen in `HARNESS/vault/` van het brein staan.[^plan]

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (P1 en P3).
[^plan]: Plan BonzaiWork-onderdelen, fase 3 (P1–P3) en fase 4 §4.1.
[^lagen]: Plan skills in drie lagen, "Hoe het nu werkt" en "Open vragen".
[^afwijkingen]: Afwijkingen, P16 en P20 (fase 4) en G62 (fase 5).
