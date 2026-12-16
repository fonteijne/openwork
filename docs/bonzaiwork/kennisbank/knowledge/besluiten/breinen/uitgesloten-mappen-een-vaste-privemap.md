---
type: Decision
title: "Uitgesloten mappen: advies is één vaste privémap, de eigenaar heeft nog niet beslist"
description: "De poort over de uitgesloten mappen van het persoonlijke brein (Q) is nagegaan. Het advies is vereenvoudigen tot één vaste privémap zonder instelling; houden en weghalen zijn de andere keuzes. Open tot de eigenaar beslist."
tags: [breinen, privacy, poort]
decision_id: delen-op-verzoek/Q
decision_status: open
sources:
  - id: poort
    resource: ../../../../to-do/delen-op-verzoek-fase8/poort-uitgesloten-mappen.md
    title: "Poort: uitgesloten mappen (fase 8, ronde 1)"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
generated: {by: claude-sonnet-5-5, at: 2026-12-16T21:30:02.000Z}
status: draft
---
# Uitgesloten mappen: advies is één vaste privémap, de eigenaar heeft nog niet beslist

## Context

In de instellingen van Mijn agent ("Privacy") typt de gebruiker mapnamen. Wat daarin staat, komt niet meer in de geschiedenis
van Mijn agent en gaat niet naar de eigen opslag; de AI opent zo'n map niet met de gewone hulpmiddelen en niet met die van het
persoonlijke brein; wat een ander apparaat erin zet, komt hier niet binnen. Het geldt alleen voor het persoonlijke brein, en
per apparaat.[^poort] Het plan vroeg vóór de livegang te beslissen of de functie blijft: houden, vereenvoudigen of
weghalen (Q, §9b).[^plan]

## Besluit

**Nog niet beslist.** De huidige stand is: de functie blijft zoals hij is. Het advies uit de poort, nagelezen in de code
(niets gemeten op de engine):[^poort]

- **Vereenvoudigen tot één vaste privémap**, op elke diepte, voor iedereen gelijk en zonder instelling. Kies een naam zonder
  accent (een naam met accent kan op macOS anders op schijf staan dan in de regel van de engine). Wat in die map staat, gaat
  nooit naar de opslag, op elk apparaat, en de hulpmiddelen van het brein openen hem niet.
- **Waarom:** de lijst per apparaat veroorzaakt de bekende problemen (G59: notities van het andere apparaat verdwijnen bij het
  uitsluiten van een gedeelde map; G60 punt 1: de lijst geldt per apparaat en stopt het bijwerken; punt 4: de korte naam die
  Windows aan een map geeft). Een vaste map is overal gelijk en komt nooit in de geschiedenis. Houden kost minstens G59 in het
  riskantste deel van de code, en weghalen laat gebruikers zonder plek voor privénotities terwijl de zware code rond het
  bijwerken toch nodig blijft.
- **Eerlijk zeggen in de app:** zoeken met grep en de shell in Mijn agent komen er wel bij.

## Gevolgen

- Voor een project doet de huidige functie nog maar één ding: de hulpmiddelen van het persoonlijke brein slaan de map over. Het
  persoonlijke brein zelf is voor een gesprek in een project al dicht voor de gewone hulpmiddelen.[^poort]
- Bij vereenvoudigen vervallen het veld in het register, de route, `setExcluded`, de weigering "excluded" met haar melding,
  de rij in de app en de demo, en de varianten per apparaat in de tests. Er zijn geen gebruikers, dus geen overgang.[^poort]
- Niet nagegaan: wat er op de engine gebeurt met een gesprek in een project dat na toestemming zoekt in het persoonlijke
  brein; of de regel van de engine een naam in een andere Unicode-vorm (NFD) tegenhoudt; twee apparaten op één eigen opslag
  zijn niet getest.[^poort]

## Niet gekozen

Nog niets gekozen. Overwogen: **houden** (G59 oplossen en een uitlegzin onder de instelling) en **weghalen** (geen privéplek
meer in Mijn agent; notities die nu uitgesloten zijn, gaan bij de volgende beurt mee naar de eigen opslag).[^poort]

[^poort]: Poort uitgesloten mappen (fase 8, ronde 1), §1 tot en met §5, nagegaan op commit `d192e8163`.
[^plan]: Plan delen op verzoek, §9 (Q) en §9b.
