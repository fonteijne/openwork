---
type: Decision
title: "Alle modellen van de key per project, sterren en Auto als standaard"
description: "Elk project heeft alle modellen van zijn key; de lijsten per project zijn één keer gewist. De voorkeursmodellen van de build zijn de eerste sterren, sterren staan op het apparaat en zetten modellen bovenaan. Nieuwe projecten starten op Auto · Executor."
tags: [modellen, litellm, projecten, ui-v3]
decision_id: readme/M1
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: voorkeur
    resource: ../../references/plan-voorkeursmodellen.md
    title: "Plan: voorkeursmodellen"
  - id: code
    resource: ../../../../../../apps/bonzaiwork/src/backend/models.ts
    title: "models.ts"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Alle modellen van de key per project, sterren en Auto als standaard

## Context

Sinds het plan voor voorkeursmodellen startte een nieuw project met alleen de vijf voorkeursmodellen van de build, en
koos een project zelf welke modellen van zijn key het mocht gebruiken.[^voorkeur] Daardoor zag een project de vier
Bonzai-modellen niet en kreeg het geen Auto. Het ontwerp maakt Auto de standaard, met de andere modellen achter één
klik.[^uiv3]

## Besluit

- **Elk project heeft alle modellen van zijn key.** Een project beperkt ze niet meer; de lijsten die projecten
  hadden (`allowedModels`), zijn één keer gewist.[^readme]
- **Sterren in plaats van voorkeursmodellen per project.** Sterren staan op het apparaat en gelden voor alle
  projecten. Tot de gebruiker er één zet of weghaalt, zijn de voorkeursmodellen van de build (`PREFERRED_MODEL_IDS`,
  te overschrijven met `BONZAIWORK_PREFERRED_MODELS`) de gesterde. Gesterde modellen staan bovenaan in de kiezer en
  onder "Try another model".[^readme][^uiv3]
- **Auto · Executor is de standaard.** Een project houdt een eigen standaardmodel; nieuwe projecten (en Mijn agent)
  starten op Auto · Executor. Een project dat nog op het model stond dat de app vroeger zelf koos, of op geen, gaat
  één keer over als zijn key de vier biedt; wie hetzelfde model met de hand koos, gaat ook over.[^readme][^code]
- **Routines volgen het standaardmodel** van hun project, ook als dat verandert; dromen en de rondes van Vandaag
  blijven op `gpt-6-luna`.[^readme]
- **Biedt de key de vier niet allemaal**, dan staat Auto grijs in de kiezer, met een regel die zegt welke
  ontbreken.[^uiv3]

## Gevolgen

- "New project" vraagt geen model meer, "Check again" staat bij Access naast het aantal modellen van de key, en het
  standaardmodel kiest de gebruiker in Instellingen → Agent met de kiezer van een sessie.[^uiv3]
- Er is geen geblokkeerde staat "Geen modellen gekozen" meer: alleen een ontbrekende key blokkeert.[^code]
- Of een project al over is, onthoudt het apparaat (`bonzaiwork.moved-to-auto.v1`); een project waarvan de key nog
  geen modellen gaf, gaat over bij een volgende keer.[^code]

## Niet gekozen

- **De lijsten laten staan maar negeren**: gegevens die niets doen, horen weg.
- **Sterren per project**: de eigenaar wil één lijst voor alle projecten.

[^readme]: README, "Genomen beslissingen" (M1).
[^uiv3]: `ui-v3.md`, V3-8, "De effort-knop" en "Alle modellen, sterren".
[^voorkeur]: Plan voorkeursmodellen, B1–B7 (vervangen op 18 december 2026).
[^code]: `apps/bonzaiwork/src/backend/models.ts` en `backend/live/index.ts` (`moveToAutoOnce`).
