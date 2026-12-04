---
type: Decision
title: "De eerste MVP heeft geen Slack en geen Bridge-agenda"
description: "Voor de eerste MVP zijn de Slack-koppeling en de agenda voor Bridge zonder flag uit de code gehaald; ze kunnen later terugkomen als aparte werkstroom, de oude code staat in de git-geschiedenis."
tags: [mvp, agent, taken]
decision_id: kennisbank/mvp-zonder-slack-en-bridge
decision_status: genomen
sources:
  - id: plan
    resource: ../../references/persoonlijke-agent-plan.md
    title: "Persoonlijke agent op Vandaag"
  - id: app
    resource: ../../references/app-readme.md
    title: "README van de BonzaiWork-app"
generated: {by: claude-code, at: 2026-12-04T18:14:52.910Z}
status: draft
---
# De eerste MVP heeft geen Slack en geen Bridge-agenda

## Context

De eerste MVP moet klein zijn: alleen de basisfuncties die blijven. Twee functies vielen daarbuiten:

- **Slack**: de Slack-to-do's op Taken, Slack-berichten als kaart op Voor jou met antwoorden vanuit de app,
  het eigen Slack-script als koppeling, de Slack-tools van de agent en Slack in de rondes.
- **De agenda voor Bridge**: per kwartier bijhouden in welk project je werkte (sessie-activiteit, focus van
  het venster, afwezigheid), een Bridge-post per project, een boekdocument voor de Bridge CLI, de statusrij
  in de zijbalk, het paneel (⌘J) en de instellingen.

## Besluit

- Beide functies zijn uit de code en de documentatie gehaald, zonder feature flag en zonder dode code.
  Besloten door de gebruiker.
- Ze kunnen later terugkomen als een aparte werkstroom met een eigen plan. De oude code en documentatie
  staan in de git-geschiedenis.
- Gegevens die eerdere builds opsloegen (de agendabestanden, Slack-instellingen en -kaarten) blijven op de
  schijf staan. De app negeert ze en ruimt ze niet op.

## Gevolgen

- Microsoft 365 (Outlook-agenda en -mail) is de enige koppeling van de persoonlijke agent naar buiten. Taken
  uit de breinen, "Start hier" en de rondes werken zonder koppeling.[^plan]
- Onderaan de zijbalk staan alleen Instellingen en het gebruikersmenu; ⌘J doet niets meer.[^app]
- "Agenda" betekent in BonzaiWork voortaan alleen de Outlook-agenda.
- De functies stonden alleen in `nightly`, nooit in `main`. Daarom staat er niets over in de release notes.

## Niet gekozen

- Een feature flag die beide functies uitzet: dan blijft hun code bestaan en onderhouden, en blijft de MVP
  groter dan nodig.
- De kennis over beide functies bewaren met `status: deprecated`: de functies zijn helemaal weg, en de
  git-geschiedenis bewaart de oude concepten.

[^plan]: Plan persoonlijke agent §3 (koppelingen) en §6 (aanzetten).
[^app]: App-README, "Shell".
