---
type: Decision
title: "Per beurt vastleggen en versturen"
description: "Na elke beurt (alle chats stil plus 15 s) legt BonzaiWork vast en pusht; alleen Markdown gaat vanzelf mee, AI- en gebruikerswijzigingen in aparte commits."
tags: [breinen, git]
decision_id: project-breinen/B3
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
generated: {by: claude-fable-5-2, at: 2026-12-14T17:49:00.232Z}
status: draft
---
# Per beurt vastleggen en versturen

## Context

Een gedeeld brein moet voor het hele team actueel blijven, en conflicten moeten klein blijven.[^breinen]

## Besluit

- Vastleggen pas als **alle** chats in het project stil zijn, plus 15 s rust; één wachtrij en mutex per
  brein.[^breinen]
- Wat meegaat (N5): nieuwe en gewijzigde `.md`-bestanden, plus wijzigingen en verwijderingen van bestanden
  die al gedeeld waren. Een nieuw bestand dat geen Markdown is gaat niet vanzelf mee ("Toch delen").[^breinen]
- Wijzigingen van de AI en van de gebruiker zelf gaan in aparte commits; alleen de AI-commit krijgt
  "Via BonzaiWork" en de trailer `BonzaiWork-Chat: <id>`.[^breinen]
- Push geweigerd: `fetch` + `rebase` + opnieuw, max. 3 keer. Offline: lokaal bewaren en later
  opnieuw.[^breinen]

## Gevolgen

- Conflicten zijn klein en zeldzaam.[^breinen] De sync maakt `index.md` en `log.md` niet meer opnieuw en
  voegt ze niet meer per datum samen: een brein heeft ze niet meer als vaste bestanden.
- Vóór elke commit een geheimenscan; bestanden boven 10 MB gaan niet mee.[^breinen]

Besloten is dat [Delen op verzoek](delen-op-verzoek.md) dit vervangt. Dat is nog niet gebouwd; tot dan geldt wat
hier staat. Wel veranderd in fase 2: "alle chats stil" geldt per brein en telt elke workspace in de map van het
brein mee, en een chat in een ander project houdt dit brein niet meer bezig.

Zie [Modi per brein](modi-per-brein.md) en [Breinen](../../architectuur/breinen.md).

[^breinen]: Breinenplan §4.3, §4.5 en §7.2.
