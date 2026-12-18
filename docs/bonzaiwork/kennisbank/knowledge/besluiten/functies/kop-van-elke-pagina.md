---
type: Decision
title: "Elke pagina heeft de balk van 52px en een titel van 30px, ook een project"
description: "Elke pagina begint met de balk van het ontwerpsysteem (waar je bent, de acties) en een titel van 30px; de projectpagina's ook, met 'Projects / <naam>' en de projectwisselaar. De zandband en 'New project' op een projectpagina vervallen."
tags: [ui, ui-v3, projecten, schermen]
decision_id: kennisbank/kop-van-elke-pagina
decision_status: genomen
sources:
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: ds
    resource: ../../references/ontwerpsysteem.md
    title: "Het ontwerpsysteem (export uit Claude Design)"
  - id: code
    resource: ../../../../../../apps/bonzaiwork/src/features/project/frame.tsx
    title: "frame.tsx (de kop van een project)"
generated: {by: claude-opus-5-5, at: 2026-12-18T05:00:00.000Z}
status: draft
---
# Elke pagina heeft de balk van 52px en een titel van 30px, ook een project

## Context

Het ontwerpsysteem tekent alleen de sessie: een balk van 52px met het kruimelpad en de acties. De andere schermen
bouwen we met zijn onderdelen (V3-4).[^uiv3][^ds] In v2 had een projectpagina een zandkleurige band met een groot
pictogram, de naam van 40px en de knop "Nieuw project".

## Besluit

- **Elke pagina begint met de balk van 52px**, met waar je bent en de acties, en daaronder de titel van 30px.[^uiv3]
- **Een projectpagina ook**: "Projects / <naam>" in de balk, met de projectwisselaar op de naam, en het pictogram van
  het project voor de titel, op elk tabblad gelijk, zodat er niets verspringt.[^code]
- **De zandband vervalt, en "New project" staat niet meer op een projectpagina**: een nieuw project begin je op
  Projects (of met de sneltoets). My agent heeft geen kruimel Projects, want het staat niet in die lijst, en houdt in
  de balk de weg naar zijn andere pagina ([Eén begrip Agent](een-begrip-agent.md)).[^code]

## Gevolgen

- De balk en de titel komen uit één onderdeel (`PageHeader`); de kop van een project bouwt daarop (`ProjectHeader`).

## Niet gekozen

- **De zandband houden voor projecten**: dan heeft één soort pagina een eigen kop die het ontwerp niet kent, en
  springt de kop tussen de tabbladen.[^uiv3]

[^uiv3]: `ui-v3.md`, V3-4 en "De andere schermen (stap 5)".
[^ds]: `design-system/README.md` en het prototype (`.ws-header`).
[^code]: `ProjectHeader` in `src/features/project/frame.tsx`.
