---
type: Glossary Term
title: "Brein"
description: "Een git-repo die BonzaiWork synchroniseert: het persoonlijke brein (in de UI Mijn agent, met de projecten als werkmappen) of het brein van het team, dat een project als teamkennis (in code: gedeelde laag) ontvangt."
tags: [begrippen, breinen]
sources:
  - id: breinen
    resource: ../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: readme
    resource: ../references/readme.md
    title: "BonzaiWork README"
  - id: delen
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
generated: {by: claude-fable-5-2, at: 2026-12-16T21:30:52.006Z}
status: draft
---
# Brein

- **Brein van het team**, in de UI de **teamkennis** van een project (in code, plan en de map `_gedeeld/` de
  **gedeelde laag**; zie [Teamkennis](teamkennis.md)): een git-repo die BonzaiWork via SSH clonet
  in de map van de app en alleen bijwerkt, met de gedeelde kennis en werkwijzen van een team, in de indeling
  van het sjabloon (`AGENTS.md` als router). Een project is zelf geen brein maar een werkmap in het persoonlijke
  brein, waarin de gedeelde laag als `_gedeeld` te lezen is. Uit de gedeelde laag laadt alleen tekst: instructies,
  skills en commando's van het team ([Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)).
  Vanuit BonzaiWork komt er alleen iets in als de gebruiker het met `/delen` deelt, of in de app een taak van het team
  afvinkt, een eigen taak deelt of een notitie terugzet (en eenmalig het sjabloon in een lege repository); dan schrijft
  de server het erin
  ([Delen met het team](../architectuur/delen.md)). In code heet het `kind: "shared"` (tot fase 8 `project`).[^breinen][^readme][^delen]
- **Persoonlijk brein**: één per gebruiker, verplicht, met eigen voorkeuren, kennis en werkwijzen die in elk
  project meetellen.[^breinen][^delen] Het ontstaat bij de eerste start, vóór het eerste project, en laat zich niet loskoppelen. In de UI heet het
  "Mijn agent"; in code en tools nog `persoonlijk_brein_*` en `kind: "personal"`.[^readme]

Zie [Het projectmodel](../architectuur/projectmodel.md), [Breinen](../architectuur/breinen.md) en [Eén begrip Agent](../besluiten/functies/een-begrip-agent.md).

[^breinen]: Breinenplan §1.
[^readme]: README, "Genomen beslissingen" (A1).
[^delen]: Plan delen op verzoek, §3a en §9 (V0 en V1); afwijkingen, fase 3.
