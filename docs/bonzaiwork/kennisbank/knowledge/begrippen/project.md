---
type: Glossary Term
title: "Project"
description: "Een werkmap in het persoonlijke brein (10 Projects) met zijn sessies, skills, connecties en bestanden; in de backend een lokale OpenWork-workspace. Het team deelt er een gedeelde laag aan."
tags: [begrippen, projecten]
sources:
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: delen
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Project

Een werkmap in het persoonlijke brein: `<Mijn agent>/10 Projects/<map>/`, met een hubnotitie en een `AGENTS.md`.
Alle [sessies](sessie.md), skills, connecties en bestanden van het project horen bij die map. In de backend is het
een OpenWork-workspace (`workspaceType: "local"`) op dat pad. Een map kiezen kan niet; de mapnaam volgt uit de
projectnaam. Elke sessie start binnen een project.[^contract][^delen] Het brein van het team is er een aparte
gedeelde laag naast ([Het projectmodel](../architectuur/projectmodel.md)). Wat in een chat ontstaat, gaat alleen naar
het team als de gebruiker het met `/delen` kiest en op de deelkaart goedkeurt ([Delen met het team](../architectuur/delen.md)).
Taken en geschiedenis heeft een project op beide lagen: eigen taken in de werkmap en taken van het team in de gedeelde
laag, een eigen en een gedeelde geschiedenis ([Het projectmodel](../architectuur/projectmodel.md#geschiedenis-en-updates)).

In de UI heeft een project de tabbladen Sessies, Gesprekken, Bestanden, Updates, Leden, Links en Instellingen
(`#/p/:id`), en een klant en een zichtbaarheid (alleen jij of delen met het team).[^uiv2] Live is een project altijd
"alleen jij": delen staat op slot tot de server het kan. De klant staat live alleen op dit apparaat, zolang
`/bonzaiwork/projects` ontbreekt.[^routes]

Zie [Project is een workspace](../besluiten/platform/project-is-workspace.md) en
[Demo werkt volledig, live doet nooit alsof](../besluiten/platform/live-doet-niet-alsof.md).

[^contract]: Frontend-contract §2.
[^delen]: Plan delen op verzoek, §3a en §9 (V0 en V9).
[^uiv2]: UI v2, "Schermen" en "Code".
[^routes]: Ontbrekende server-routes, "Zichtbaarheid en delen met het team" en "Klant van een project".
