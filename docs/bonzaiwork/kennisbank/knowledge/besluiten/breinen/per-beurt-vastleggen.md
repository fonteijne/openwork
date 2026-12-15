---
type: Decision
title: "Per beurt vastleggen en versturen"
description: "Deels vervangen door delen op verzoek: een project legt niet meer per beurt vast en verstuurt niet meer; het persoonlijke brein wel (alle chats stil plus 15 s, alleen Markdown vanzelf mee)."
tags: [breinen, git]
decision_id: project-breinen/B3
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
generated: {by: claude-fable-5-2, at: 2026-12-15T02:29:35.527Z}
status: draft
---
# Per beurt vastleggen en versturen

> **Deels vervangen** door [Delen op verzoek](delen-op-verzoek.md), gebouwd in fase 3. Het geldt nog voor het
> **persoonlijke brein**: daarin legt BonzaiWork na elke beurt vast en verstuurt het, als het brein een repository
> op afstand heeft. Het geldt **niet meer voor een project**: de gedeelde laag van een project ontvangt alleen,
> er wordt nooit in vastgelegd en er gaat niets naartoe. Een beurt in een project komt in de geschiedenis van het
> persoonlijke brein ([Het projectmodel](../../architectuur/projectmodel.md)). Wat per beurt naar het team gaat,
> gaat sinds fase 5 alleen op verzoek, met [Delen met het team](../../architectuur/delen.md).[^plan]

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

Sinds fase 2 geldt "alle chats stil" per brein en telt elke workspace in de map van het brein mee, en een chat
in een ander project houdt dit brein niet meer bezig. Omdat elk project in het persoonlijke brein staat, is dat nu
bijna altijd het persoonlijke brein.

Zie [Modi per brein](modi-per-brein.md) (vervangen) en [Breinen](../../architectuur/breinen.md).

[^breinen]: Breinenplan §4.3, §4.5 en §7.2.
[^plan]: Plan delen op verzoek, §3a, §9 (V0) en §9a; afwijkingen, fase 3.
