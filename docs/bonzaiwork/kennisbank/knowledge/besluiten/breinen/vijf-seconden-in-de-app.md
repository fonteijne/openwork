---
type: Decision
title: "De vijf seconden bij een taak van het team lopen in de app"
description: "Een taak van het team afvinken of weer openzetten toont de app meteen, met Ongedaan maken; pas na vijf seconden roept ze de server aan. De server kent geen wachtende vinkjes, en één functie kiest tussen meteen en wachten."
tags: [taken, delen, ui]
decision_id: delen-op-verzoek/P38
decision_status: genomen
sources:
  - id: contract
    resource: ../../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: tick
    resource: ../../../../../../apps/bonzaiwork/src/features/tasks/team-tick.ts
    title: "De vijf seconden in de app"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# De vijf seconden bij een taak van het team lopen in de app

## Context

Een vinkje bij een taak van het team gaat naar iedereen in het team. Een misklik moet terug te draaien zijn voordat
er iets bij het team is. Het plan zegt dat afvinken in de gedeelde laag na vijf seconden deelt, maar niet waar die
tijd loopt.[^afwijkingen]

## Besluit

- **De wachttijd is van de app.** Na een klik toont de app de taak meteen in de nieuwe stand, met "Ongedaan maken".
  Pas na vijf seconden (`TEAM_TICK_MS`) vraagt ze de server de taak af te vinken of weer open te zetten. Binnen die
  tijd terugdraaien stuurt niets.[^contract][^tick]
- **De server kent geen wachtende vinkjes.** Sluit de gebruiker de app binnen de vijf seconden, dan is er niets
  gedeeld en staat de taak de volgende keer weer zoals hij stond.[^contract]
- **Eén opslag voor de hele app**, buiten elke pagina: een andere pagina openen stopt de wachttijd niet, en Taken en
  Voor jou tonen dezelfde stand.[^tick]
- **Eén functie kiest** (`useTick`): een eigen taak gaat meteen, een taak van het team wacht. Een taak waarvan de app de
  laag niet kent (een taak die niet in het overzicht staat), wacht ook. Een tweede klik tijdens het wachten is de weg
  terug. Elke plek die kan afvinken (Taken, Klaar vandaag, Start hier, de focusregel) roept alleen die functie
  aan.[^tick]

## Gevolgen

- Weigert de server, dan staat de taak weer zoals hij stond, met een zin per foutcode; is de taak bij het team
  veranderd of weg, dan haalt de app de lijst opnieuw op.[^tick]
- Twee vensters kunnen vijf seconden lang een andere stand tonen.[^afwijkingen]
- Is de vraag eenmaal bij de server, dan is er geen "Ongedaan maken" meer: de taak weer openzetten is een nieuwe
  actie, met weer vijf seconden.

## Niet gekozen

- **Een wachtrij op de server:** ingewikkelder, en een misklik zou al bij de server liggen. Met de tijd in de app komt
  er niets bij het team tot de gebruiker vijf seconden niets terugdraaide.[^afwijkingen]

Zie [Persoonlijke agent](../../architectuur/persoonlijke-agent.md#taken-op-twee-lagen) en
[Acties zonder kaart](../../architectuur/delen.md#acties-zonder-kaart).

[^contract]: Contract van fase 6, T1.
[^afwijkingen]: Afwijkingen, P38 en G91 (fase 6).
[^tick]: `team-tick.ts`: `TEAM_TICK_MS`, `startTeamTick`, `undoTeamTick` en `useTick`.
