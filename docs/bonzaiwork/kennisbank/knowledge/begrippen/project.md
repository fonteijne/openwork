---
type: Glossary Term
title: "Project"
description: "Een werkmap in het persoonlijke brein (10 Projects) met zijn gesprekken, skills, connecties en bestanden; in de backend een lokale OpenWork-workspace. Het team deelt er teamkennis aan."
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
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Project

Een werkmap in het persoonlijke brein: `<Mijn agent>/10 Projects/<map>/`, met een hubnotitie en een `AGENTS.md`.
Alle [gesprekken](gesprek.md), skills, connecties en bestanden van het project horen bij die map. In de backend is het
een OpenWork-workspace (`workspaceType: "local"`) op dat pad. Een map kiezen kan niet; de mapnaam volgt uit de
projectnaam. Elk gesprek start binnen een project.[^contract][^delen] Het brein van het team komt er als
aparte [teamkennis](teamkennis.md) naast ([Het projectmodel](../architectuur/projectmodel.md)). Wat in een gesprek ontstaat, gaat alleen naar
het team als de gebruiker het met `/delen` kiest en op de deelkaart goedkeurt ([Delen met het team](../architectuur/delen.md)).
Taken en geschiedenis heeft een project op beide lagen: eigen taken in de werkmap en taken van het team in de gedeelde
laag, een eigen en een gedeelde geschiedenis ([Het projectmodel](../architectuur/projectmodel.md#geschiedenis-en-updates)).

In de UI heeft een project de tabbladen Gesprekken, Opnames, Bestanden, Updates, Leden, Links en Instellingen
(`#/p/:id`), en een klant en twee dingen die elk een eigen naam hebben: wie het project ziet (Alleen jij of Met je team)
en de [teamkennis](teamkennis.md) ([Wie een project ziet en de teamkennis zijn twee dingen](../besluiten/breinen/wie-het-project-ziet-en-teamkennis.md)).[^uiv2] Live is een project altijd
"alleen jij": Met je team staat op slot tot de server het kan. De klant staat live alleen op dit apparaat, zolang
`/bonzaiwork/projects` ontbreekt.[^routes]

Zie [Project is een workspace](../besluiten/platform/project-is-workspace.md) en
[Demo werkt volledig, live doet nooit alsof](../besluiten/platform/live-doet-niet-alsof.md).

[^contract]: Frontend-contract §2.
[^delen]: Plan delen op verzoek, §3a en §9 (V0 en V9).
[^uiv2]: UI v2, "Schermen" en "Code".
[^routes]: Ontbrekende server-routes, "Zichtbaarheid en delen met het team" en "Klant van een project".
