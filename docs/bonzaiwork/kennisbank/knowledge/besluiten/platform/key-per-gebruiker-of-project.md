---
type: Decision
title: "Key per gebruiker en per project: beide blijven"
description: "O1 is genomen: user (één key per persoon) voor de build van de klant, workspace (één key per project) voor onze eigen builds. Een andere waarde van BONZAIWORK_KEY_MODE laat de build stoppen, en elke key heeft een eigen modellijst."
tags: [keys, litellm]
decision_id: referentie/O1
decision_status: genomen
sources:
  - id: referentie
    resource: ../../references/referentie.md
    title: "Referentie: de opdracht"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: code
    resource: ../../../../../../packages/bonzaiwork-litellm/src/server-hooks.ts
    title: "server-hooks.ts (refresh, status)"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Key per gebruiker en per project: beide blijven

## Context

Open beslissing O1 was: één LiteLLM-key per gebruiker of per project? De referentie vroeg beide achter één interface
te bouwen.[^referentie] De klant krijgt één key per gebruiker voor de hele suite; binnen het bedrijf werkt men met een
key per project.[^readme]

## Besluit

- **Beide standen blijven.** `user` (één key per persoon) is voor de build van de klant, `workspace` (één key per
  project) voor onze eigen builds. De build kiest met `BONZAIWORK_KEY_MODE=user|workspace`; leeg is `user`.[^readme]
- **Een andere waarde laat de build stoppen**, met een melding die de twee waarden noemt. Eerder gaf bijvoorbeeld
  `project` zonder melding `user`.[^readme]
- **Elke key heeft een eigen modellijst.** LiteLLM kan keys verschillende modellen geven; nu krijgen alle keys alle
  modellen, maar dat kan veranderen. Een project ziet de modellen van zijn eigen key (bij `user` die van de persoon),
  en de engine krijgt ze allemaal.[^code]

## Gevolgen

- `GET /bonzaiwork/status` geeft bij `user` en bij elke workspace de ids van de modellen van die key (`models`); de
  lijst `models` bovenaan is die van alle keys samen, met de details.[^code]
- Elke key wordt één keer gevraagd, ook als projecten dezelfde key delen.[^code]
- Hangt de key aan een project (`workspace`), dan koppelt de eerste start dezelfde key aan het persoonlijke brein
  en aan het eerste project.
- De demo-backend kan beide tonen (`?sleutel=gebruiker`).

[^referentie]: Referentie §8 (O1).
[^readme]: README, "Genomen beslissingen" (O1).
[^code]: `packages/bonzaiwork-litellm/src/server-hooks.ts`, `refresh()` en `status()`.
