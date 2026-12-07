---
type: Decision
title: "Mijn agent begint uit bonzaiwork-brain; een bestaand persoonlijk brein stapt vanzelf over"
description: "Het persoonlijke brein krijgt het sjabloon uit fonteijne/bonzaiwork-brain (PARACODE plus SOUL.md en USER.md); een bestaand persoonlijk brein wordt bij de eerste start een project met zijn geschiedenis, en de namen blijven Agent en Mijn agent."
tags: [breinen, agent, sjabloon, migratie]
decision_id: readme/P2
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
# Mijn agent begint uit bonzaiwork-brain

## Context

Het persoonlijke brein had een eigen, klein sjabloon (`AGENTS.md`, `_meta/voorkeuren.md`) en de overstap naar
een schoon brein stond als drie handmatige stappen in de release notes. `fonteijne/bonzaiwork-brain` is het
PARACODE-sjabloon met `SOUL.md` (wie de agent is) en `USER.md` (wie de gebruiker is).[^plan]

## Besluit

- Een nieuw Mijn agent begint met een kopie van `bonzaiwork-brain` (`templates/agent-brain/`,
  `template:pull --target agent-brain`). `SOUL.md` is de prompt van de agent "Agent"; `USER.md` draagt de
  voorkeuren (`## Voorkeuren`), waar de AI alleen na akkoord op de voorstelkaart schrijft. `AGENTS.md`, `SOUL.md`
  en `USER.md` zijn voor de engine beschermd.[^plan]
- Een bestaand persoonlijk brein dat geen PARACODE is, wordt bij de eerste start automatisch een project
  "<naam> (tot <datum>)": zelfde map, geschiedenis en privérepo. Het nieuwe Mijn agent neemt `taken.md` en
  `inbox.md` over en biedt "Overnemen uit je vorige brein" aan.[^readme]
- De namen blijven die van A1: "Agent" (pagina), "Mijn agent" (project), de agent in de kiezer "Agent" (P3).
  "Harnas" is alleen nog PARACODE's map `HARNESS/`.[^readme]

## Gevolgen

- De handmatige overstap uit de release notes vervalt; Loskoppelen blijft bestaan.
- Een oud persoonlijk brein achter `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0` stapt niet over en houdt
  `_meta/voorkeuren.md`.

Zie [Breinen](../../architectuur/breinen.md) en [Persoonlijke agent](../../architectuur/persoonlijke-agent.md).

[^readme]: README, "Genomen beslissingen" (P2, P3).
[^plan]: Plan BonzaiWork-onderdelen, fase 3 (3.1, 3.2.1, 3.2.3, 3.2.6).
