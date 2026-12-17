---
type: Decision
title: "De demo en de tests noemen geen personen of organisaties, alleen rollen en soorten"
description: "Sprekers, leden en afzenders in de demo heten naar wat ze doen, klanten en leveranciers naar wat ze zijn; producten waarmee de app koppelt blijven. De repository is openbaar en de controle vóór de push beoordeelt elke toegevoegde regel."
tags: [vertrouwelijkheid, demo, werkwijze]
decision_id: kennisbank/demo-zonder-namen-van-personen
decision_status: genomen
sources:
  - id: agents
    resource: ../../../../../../AGENTS.md
    title: "AGENTS.md: Confidentiality"
  - id: werklijst
    resource: ../../../../to-do/delen-op-verzoek-fase7/werklijst.md
    title: "Fase 7: werklijst uit vijf rapporten en de opgespaarde punten"
  - id: checks
    resource: checks-voor-het-pushen.md
    title: "Vóór het pushen"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# De demo en de tests noemen geen personen of organisaties, alleen rollen en soorten

## Context

BonzaiWork is een openbare fork. Een tak, commit, PR-tekst, voorbeeldbestand of testgegeven mag geen klant, prospect,
partner of buitenstaander herkenbaar maken, en bij een lek wordt dat gemeld in plaats van de geschiedenis te
herschrijven.[^agents] De demo van de app en haar tests bevatten voorbeeldgesprekken, opnames, leden en klanten, en
de controle vóór de push beoordeelt elke toegevoegde regel op vertrouwelijkheid ([Vóór het pushen](checks-voor-het-pushen.md)).
Elke naam in zulke voorbeelden is dus werk voor die controle, en de repository is openbaar. De werklijst van fase 7 noemt
de namen uit de demo daarom ook niet.[^werklijst]

## Besluit

- **Sprekers, leden en afzenders** in de demo en de tests heten naar wat ze doen (de ontwerper, de ontwikkelaar, de
  eigenaar). **Klanten en leveranciers** heten naar wat ze zijn (een bakkerij, een garage, een drukkerij). Zo staat het in
  de commits van fase 7 die de demo en de tests aanpasten.
- **Producten waarmee de app koppelt, of die ze zelf noemt, blijven.**
- Dit geldt voor `apps/bonzaiwork/src/backend/demo/` en voor de tests die erop bouwen.

## Gevolgen

- Een nieuwe demostand of test volgt dezelfde regel. Een rol of soort kan niemand herkenbaar maken, en de controle vóór de
  push hoeft er niet over te twijfelen.
- Is er toch een naam van een persoon, klant of bedrijf in beeld gekomen, dan escaleer je dat; je herschrijft de
  geschiedenis niet.[^agents]

## Niet gekozen

- **Verzonnen namen:** ook een verzonnen naam is een naam van een persoon of organisatie, en de controle moet haar bij
  elke push beoordelen. Een rol of soort niet.

[^agents]: `AGENTS.md`, "Confidentiality (hard rule — this repo is public)".
[^werklijst]: Fase 7, werklijst, kop, "Demoprojecten".
