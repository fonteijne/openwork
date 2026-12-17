---
type: Decision
title: "Key per gebruiker of per project"
description: "Nog open (O1). Beide KeyResolvers zijn gebouwd; de build kiest met BONZAIWORK_KEY_MODE=user|workspace, standaard user."
tags: [keys, litellm]
decision_id: referentie/O1
decision_status: open
sources:
  - id: referentie
    resource: ../../references/referentie.md
    title: "Referentie: de opdracht"
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
generated: {by: claude-fable-5-2, at: 2026-12-14T18:01:30.697Z}
status: draft
---
# Key per gebruiker of per project

## Context

Open beslissing O1: één LiteLLM-key per gebruiker of per project? Dat bepaalt welke `KeyResolver` de
standaard wordt. De referentie vroeg beide achter één interface te bouwen.[^referentie]

## Besluit

Nog niet genomen. Huidige stand: beide resolvers zijn gebouwd; de build kiest met
`BONZAIWORK_KEY_MODE=user|workspace`, en de standaard is `user`.[^readme]

## Gevolgen

- In `workspace`-modus is de modellenlijst de vereniging over alle workspace-keys.[^readme]
- Hangt de key aan een project (`workspace`), dan koppelt de eerste start dezelfde key aan het persoonlijke brein
  en aan het eerste project; het persoonlijke brein bleef vroeger zonder key.
- De demo-backend kan beide tonen (`?sleutel=gebruiker`).
- Staat als eerste punt bij "Volgende stappen" in de README.[^readme]

[^referentie]: Referentie §8 (O1).
[^readme]: README, "Genomen beslissingen" (O1), "Hoe het in elkaar zit" en "Volgende stappen".
