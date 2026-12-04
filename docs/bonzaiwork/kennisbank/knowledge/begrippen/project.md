---
type: Glossary Term
title: "Project"
description: "Eén map op schijf met zijn sessies, skills, connecties en bestanden; in de backend een lokale OpenWork-workspace."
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
generated: {by: claude-opus-5-5, at: 2026-12-04T13:58:45.091Z}
status: draft
---
# Project

Eén map op schijf. Alle [sessies](sessie.md), skills, connecties en bestanden van het project horen bij die map.
In de backend is het een OpenWork-workspace (`workspaceType: "local"`). Elke sessie start binnen een
project.[^contract]

In de UI heeft een project de tabbladen Sessies, Gesprekken, Bestanden, Updates, Leden, Links en Instellingen
(`#/p/:id`), en een klant en een zichtbaarheid (alleen jij of delen met het team).[^uiv2] Live is een project altijd
"alleen jij": delen staat op slot tot de server het kan. De klant staat live alleen op dit apparaat, zolang
`/bonzaiwork/projects` ontbreekt.[^routes]

Zie [Project is een workspace](../besluiten/platform/project-is-workspace.md) en
[Demo werkt volledig, live doet nooit alsof](../besluiten/platform/live-doet-niet-alsof.md).

[^contract]: Frontend-contract §2.
[^uiv2]: UI v2, "Schermen" en "Code".
[^routes]: Ontbrekende server-routes, "Zichtbaarheid en delen met het team" en "Klant van een project".
