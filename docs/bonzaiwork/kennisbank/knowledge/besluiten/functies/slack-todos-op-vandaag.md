---
type: Decision
title: "Slack-to-do's als eigen lijst op Taken"
description: "Je eigen Slack-to-do's staan in een eigen lijst op Taken en worden daar in Slack zelf afgevinkt; ze worden geen taak in een brein en de agent komt er niet aan."
tags: [taken, slack]
decision_id: persoonlijke-agent/T12
decision_status: genomen
sources:
  - id: agent
    resource: ../../references/persoonlijke-agent-plan.md
    title: "Persoonlijke agent op Vandaag"
  - id: uiv2
    resource: ../../references/ui-v2.md
    title: "De nieuwe UI (v2)"
generated: {by: claude-opus-5-5, at: 2026-12-04T16:21:03.000Z}
status: draft
---
# Slack-to-do's als eigen lijst op Taken

## Context

Slack heeft sinds oktober 2026 een eigen to-do-lijst (Later heet nu To-dos). De gebruiker wil die bij
de rest van zijn dag zien en daar afvinken. Slack heeft er geen openbare API voor; alleen de interne `saved.*`-methodes
van de webclient, die met de sessie van het Slack-script werken.[^agent]

## Besluit

- Een **eigen lijst** "To-do's in Slack" op **Taken** (`#/taken`), onder de emmers met je eigen to-do's;
  geen kopie als taak in een brein. Slack blijft de bron; afvinken op Taken vinkt in Slack af
  (`todo_done`), met "Ongedaan maken". Ook "Weer openzetten" in "Klaar vandaag" zet hem in Slack terug.[^agent]
- Eerst stond de lijst op Vandaag naast "Komt eraan". Met de nieuwe UI verhuisden de to-do's van Vandaag
  naar Taken, en Voor jou toont alleen nog een regel met het aantal; daarom staat deze lijst nu ook op
  Taken.[^uiv2]
- Het Slack-script krijgt `todos` en `todo_done`; BonzaiWork praat niet zelf met Slack.[^agent]
- De agent krijgt **geen tool** voor deze lijst. Afvinken gebeurt alleen na de klik van de gebruiker.[^agent]
- Een eigen schakelaar (`slackTodos`, standaard uit), alleen zichtbaar met Slack aan (T10).[^agent]

## Gevolgen

- Slack kan de interne methodes zonder aankondiging veranderen; dan zegt de sectie waarom ze niet te
  lezen is en blijft de rest van Taken werken.
- Een Slack-to-do telt niet mee in "Start hier", de emmers of de takenregel op Voor jou, wel in "Klaar
  vandaag".

## Niet gekozen

- Slack-to-do's als regel in `taken.md`: twee bronnen die uit elkaar lopen, en een vinkje in Slack zou
  BonzaiWork niet zien.
- Opnemen in de emmers (Te laat, Vandaag, Deze week, Later): de meeste Slack-to-do's hebben geen datum en
  zouden daar wegvallen.
- De lijst op Voor jou: daar staan sinds de nieuwe UI geen to-do-lijsten meer, alleen een regel naar Taken.
- De agent ze laten kiezen voor "Start hier": groter, en eerst zien of de lijst zelf bevalt.

[^agent]: Plan persoonlijke agent §1 (T12) en §3.1.
[^uiv2]: UI v2, "Schermen" en "Waar oude functies naartoe zijn".
