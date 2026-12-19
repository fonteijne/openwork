---
type: Decision
title: "Plannen die nog niet gebouwd zijn staan in docs/bonzaiwork/to-do/"
description: "Een besproken plan dat bewust buiten een PR blijft, komt in docs/bonzaiwork/to-do/ met een regel in de lijst daar; de README wijst er bovenaan naar, en het plan gaat eruit zodra het gebouwd is."
tags: [documentatie, werkwijze]
decision_id: kennisbank/to-do-map
decision_status: genomen
sources:
  - id: todo
    resource: ../../../../to-do/README.md
    title: "Nog te doen (to-do/README.md)"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
generated: {by: claude-code, at: 2026-12-07T11:28:25.716Z}
status: draft
---
# Plannen die nog niet gebouwd zijn staan in docs/bonzaiwork/to-do/

## Context

Een plan dat in een sessie besproken wordt maar buiten de scope van de PR valt, raakte tussen de andere
documenten in `docs/bonzaiwork/` uit beeld. Het eerste geval: persoonlijke skills in elk project, naast de
BonzaiWork- en projectskills.[^todo]

## Besluit

- Zo'n plan komt in `docs/bonzaiwork/to-do/`, met een regel in de lijst in `to-do/README.md`: het plan,
  waarover het gaat en wanneer en in welke PR het is vastgelegd.[^todo]
- De BonzaiWork-README wijst er bovenaan naar ("Nog te doen"), zodat het bij het plannen van werk boven
  komt.[^readme]
- Een sessie die een plan oppakt, beslist eerst de open vragen. Is het gebouwd, dan gaat het plan uit de
  map (verplaatst naar `docs/bonzaiwork/` of weg) en komt het besluit in de README.[^todo]
- De map heet `to-do`, met een streepje: een spatie in een mapnaam breekt de relatieve links die de
  kennisbankcontrole nakijkt.

## Gevolgen

- Het plan voor skills in drie lagen staat als eerste in de map
  ([Plan: skills in drie lagen](../../references/skills-in-drie-lagen.md)).[^todo]
- Wie een plan uit de map bouwt, houdt de lijst bij; de kennisbankhook doet dat niet.

## Niet gekozen

- **Een GitHub-issue per plan**: het plan hoort naast de code en de besluiten te staan, en een sessie leest
  de repo, niet de issues.
- **Een regel in `AGENTS.md` van de repo**: die geldt voor elke sessie in de hele repo; voorgesteld, niet
  gedaan.

[^todo]: `to-do/README.md`, "Zo werkt deze map" en "Lijst".
[^readme]: README, de alinea "Nog te doen" bovenaan.
