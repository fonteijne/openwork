---
type: Glossary Term
title: "Brein"
description: "Een project waarvan de map een git-repo is die BonzaiWork synchroniseert: een gedeeld projectbrein, of het persoonlijke brein (in de UI Mijn agent)."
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
generated: {by: claude-fable-5-2, at: 2026-12-14T18:01:30.697Z}
status: draft
---
# Brein

- **Project-brein**: een git-repo die BonzaiWork via SSH clonet en synchroniseert, met de gedeelde kennis
  en werkwijzen van een team, in de indeling van het sjabloon (`AGENTS.md` als router).[^breinen][^readme]
- **Persoonlijk brein**: één per gebruiker, verplicht, met eigen voorkeuren, kennis en werkwijzen die in elk
  project meetellen.[^breinen][^delen] Het ontstaat bij de eerste start, vóór het eerste project, en laat zich niet loskoppelen. In de UI heet het
  "Mijn agent"; in code en tools nog `persoonlijk_brein_*` en `kind: "personal"`.[^readme]

Zie [Breinen](../architectuur/breinen.md) en [Eén begrip Agent](../besluiten/functies/een-begrip-agent.md).

[^breinen]: Breinenplan §1.
[^readme]: README, "Genomen beslissingen" (A1).
[^delen]: Plan delen op verzoek, §3a en §9 (V1).
