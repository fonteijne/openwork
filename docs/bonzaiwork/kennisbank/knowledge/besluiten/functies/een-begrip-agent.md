---
type: Decision
title: "Eén begrip Agent"
description: "In de app heet het Mijn agent, met twee pagina's die dezelfde naam dragen en naar elkaar wijzen; de dagelijkse agent heet Voor jou en Taken. Het brein van het team heet teamkennis. Code en routes zijn niet hernoemd."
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
  - id: fase7
    resource: ../../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: project
    resource: ../../../../../../apps/bonzaiwork/src/copy/project.ts
    title: "copy/project.ts"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: deprecated
---
# Eén begrip Agent

> **Vervangen** door [Mijn agent is de enige agent](een-agent.md) (V3-5) en [De app is Engels](app-in-het-engels.md): in de app heet het My agent, en er is geen keuze van agent meer. De tekst hieronder is de stand van vóór v3.

## Context

De app had twee namen voor hetzelfde: "Jouw brein" en "Persoonlijke agent".[^readme]

## Besluit

Eén begrip **Agent**: "Agent" (de pagina), "Mijn agent" (het project) en "Agent op Vandaag" (taken, mail,
rondes). "Brein" blijft de naam voor een git-repo met kennis; het brein van het team heet in de UI de "teamkennis" van een project ([Teamkennis](../../begrippen/teamkennis.md)). Besloten door de gebruiker.[^readme]

## Gevolgen

- In code, routes en tools is niets hernoemd: `persoonlijk_brein_*`, `kind: "personal"` blijven.[^readme]
- Bestaande projecten houden hun naam.[^readme]
- Docs en code gebruiken dus nog "persoonlijk brein" waar de UI "Mijn agent" zegt; zie
  [Brein](../../begrippen/brein.md).
- Sinds UI v2 (V2-1) heet "Agent op Vandaag" in de instellingen "Agent (Voor jou en Taken)", en heet de pagina in
  het gebruikersmenu "Jouw agent".[^uiv2]
- Fase 7, werkbesluit C5: **Mijn agent houdt twee pagina's**, met één naam. De pagina met voorkeuren, werkwijzen en
  geschiedenis en de pagina met gesprekken en bestanden (het project Mijn agent) heten allebei Mijn agent en wijzen naar
  elkaar ("Voorkeuren en werkwijzen", "Gesprekken en bestanden"). De tweede toont geen onderdelen die alleen bij een
  project horen: geen klant, geen tabbladen Leden en Links, geen andere projecten, geen werkwijzen van een project, geen
  knop "Nieuw project" en geen groep Teamkennis. De eigenaar bevestigde dit op 16 december 2026; de
  werklijst noemt als alternatief één pagina met tabbladen, groot werk dat na de MVP bezien wordt.[^fase7][^afwijkingen][^project]
- Op de pagina Mijn agent betekent "agent" één ding: het tabblad en de kop van de dagelijkse agent heten Voor jou en
  Taken, en de agent zelf staat bij de werkwijzen als "Wat je agent bijhoudt".[^project]
- Let op: de projectinstellingen hebben sinds UI v2 ook een groep "Agent".[^uiv2] Daarin staan de instructies,
  skills en commands van het project; dat is iets anders dan dit begrip.[^router]

[^readme]: README, "Genomen beslissingen" (A1).
[^uiv2]: UI v2, "Opbouw van het venster" en "Schermen".
[^router]: `router.ts`, `settingsGroupOf`.
[^fase7]: Fase 7, besluiten van de regie, C5.
[^afwijkingen]: Afwijkingen, P48 (fase 7).
[^project]: `apps/bonzaiwork/src/copy/project.ts` (`personal`) en `copy.settings.methods.names` (`agent`).
