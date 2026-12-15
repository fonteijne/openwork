---
type: Decision
title: "Eén begrip Agent"
description: "In de app heet het Agent (pagina, in het gebruikersmenu Jouw agent), Mijn agent (project) en Agent (Voor jou en Taken), was Agent op Vandaag; Brein blijft de naam voor een gedeeld projectbrein. Code en routes zijn niet hernoemd."
tags: [ui, copy, begrippen]
decision_id: readme/A1
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: router
    resource: ../../../../../../apps/bonzaiwork/src/lib/router.ts
    title: router.ts
generated: {by: claude-sonnet-5-5, at: 2026-12-15T02:28:21.655Z}
status: draft
---
# Eén begrip Agent

## Context

De app had twee namen voor hetzelfde: "Jouw brein" en "Persoonlijke agent".[^readme]

## Besluit

Eén begrip **Agent**: "Agent" (de pagina), "Mijn agent" (het project) en "Agent op Vandaag" (taken, mail,
rondes). "Brein" blijft de naam voor een git-repo met kennis; het brein van het team heet in de UI de "gedeelde laag" van een project. Besloten door de gebruiker.[^readme]

## Gevolgen

- In code, routes en tools is niets hernoemd: `persoonlijk_brein_*`, `kind: "personal"` blijven.[^readme]
- Bestaande projecten houden hun naam.[^readme]
- Docs en code gebruiken dus nog "persoonlijk brein" waar de UI "Mijn agent" zegt; zie
  [Brein](../../begrippen/brein.md).
- Sinds UI v2 (V2-1) heet "Agent op Vandaag" in de instellingen "Agent (Voor jou en Taken)", en heet de pagina in
  het gebruikersmenu "Jouw agent".[^uiv2]
- Let op: de projectinstellingen hebben sinds UI v2 ook een groep "Agent".[^uiv2] Daarin staan de instructies,
  skills en commands van het project; dat is iets anders dan dit begrip.[^router]

[^readme]: README, "Genomen beslissingen" (A1).
[^uiv2]: UI v2, "Opbouw van het venster" en "Schermen".
[^router]: `router.ts`, `settingsGroupOf`.
