---
type: Decision
title: "Uitgesloten mappen zijn weggehaald, zonder vaste privémap ervoor in de plaats"
description: "Het persoonlijke brein heeft geen instelling voor uitgesloten mappen meer en geen vaste privémap: alles in Mijn agent komt in de geschiedenis en gaat naar de eigen opslag, en de AI kan elke map openen. De eigenaar koos weghalen; het advies was vereenvoudigen."
tags: [breinen, privacy, poort]
decision_id: delen-op-verzoek/Q
decision_status: genomen
sources:
  - id: poort
    resource: ../../../../to-do/delen-op-verzoek-fase8/poort-uitgesloten-mappen.md
    title: "Poort: uitgesloten mappen (fase 8, ronde 1)"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-17T09:29:00.931Z}
status: draft
---
# Uitgesloten mappen zijn weggehaald, zonder vaste privémap ervoor in de plaats

## Context

In de instellingen van Mijn agent ("Privacy") typte de gebruiker mapnamen. Wat daarin stond, kwam niet meer in de geschiedenis
van Mijn agent en ging niet naar de eigen opslag; de AI opende zo'n map niet met de gewone hulpmiddelen en niet met die van het
persoonlijke brein; wat een ander apparaat erin zette, kwam hier niet binnen. Het gold alleen voor het persoonlijke brein, en
per apparaat.[^poort] Het plan vroeg vóór de livegang te beslissen of de functie blijft: houden, vereenvoudigen of
weghalen (Q, §9b).[^plan]

## Besluit

**Weghalen.** De eigenaar besliste op 17 december 2026 (P52): het persoonlijke brein heeft geen instelling voor uitgesloten
mappen meer en ook geen vaste privémap ervoor in de plaats. Er is geen schakelaar en geen overgang. De functie is uit de
server, de app, Vandaag en het contract gehaald.[^afwijkingen]

- **Reden:** er zijn nog geen breinen in gebruik, dus er is niets om te bewaren en geen overgang nodig. Wat op een
  testmachine uitgesloten was, gaat bij de volgende beurt mee.[^afwijkingen]
- **Advies dat niet gevolgd is:** de poort adviseerde vereenvoudigen tot één vaste privémap, op elke diepte, voor iedereen
  gelijk en zonder instelling, met een naam zonder accent. Wat daarin stond, zou nooit naar de opslag zijn gegaan en de
  hulpmiddelen van het brein zouden hem niet openen. Het argument: de lijst per apparaat veroorzaakt de bekende problemen,
  en weghalen laat gebruikers zonder plek voor privénotities. De eigenaar koos toch weghalen.[^poort][^afwijkingen]

## Gevolgen

- **Alles in Mijn agent komt in de geschiedenis** en gaat naar de eigen opslag, als die gekoppeld is.[^afwijkingen]
- **De AI kan elke map van Mijn agent openen**, met de hulpmiddelen van het persoonlijke brein en met de gewone
  hulpmiddelen van de engine. De regels van de engine kennen nog maar één vaste uitzondering: het voorkeurenbestand.[^afwijkingen]
- **De bekende fouten G59 en G60 punt 1 en 4 vervallen** met de functie: notities van het andere apparaat die verdwijnen bij
  het uitsluiten van een gedeelde map, de lijst die per apparaat geldt en het bijwerken stopt, en de korte naam die Windows
  aan een map geeft.[^afwijkingen]
- **Wat altijd buiten de geschiedenis bleef, blijft zo, los van de instelling:** wat geen gewone Markdown-notitie is, de mappen
  van de engine (`.opencode`, `.claude`, `.agents`), de mappen die nooit een apparaat verlaten (`.obsidian`, `.trash`,
  `.logseq`, `_bewaard`, `_gedeeld` in een werkmap) en `_tools/` in de wortel.[^afwijkingen]
- Wie iets privé wil houden, zet het buiten Mijn agent. Of de app of de documentatie dat moet zeggen, is aan de UX-expert; het
  staat nergens.[^afwijkingen]
- Vervallen in de code: het veld in het register, de route `PUT …/excluded`, `setExcluded`, de weigering `excluded` met haar
  melding, `inExcluded`, de rij in de app en de demo, en de varianten per apparaat in de tests.[^poort]

## Niet gekozen

- **Vereenvoudigen tot één vaste privémap:** het advies van de poort, zie boven.[^poort]
- **Houden** (G59 oplossen en een uitlegzin onder de instelling): kost minstens G59 in het riskantste deel van de code.[^poort]

[^poort]: Poort uitgesloten mappen (fase 8, ronde 1), §1 tot en met §5, nagegaan op commit `d192e8163`.
[^plan]: Plan delen op verzoek, §9 (Q) en §9b.
[^afwijkingen]: Afwijkingen, P52 (fase 8), met G59 en G60 (fase 4).
