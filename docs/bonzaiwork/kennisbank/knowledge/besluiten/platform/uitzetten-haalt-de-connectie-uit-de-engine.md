---
type: Decision
title: "Uitzetten haalt de connectie uit de engine van dat project"
description: "Een persoonlijke connectie die een project uitzet, wordt voor de map van dat project niet meer geregistreerd, zodat de engine elke aanroep weigert; de schakelaar blijft aan als de engine het weghalen niet bevestigt, en alles faalt dicht."
tags: [connecties, engine, server, beveiliging, voorstel]
decision_id: kennisbank/uitzetten-haalt-de-connectie-uit-de-engine
decision_status: voorlopig
sources:
  - id: spec
    resource: ../../../../specs/personal-connections/spec.md
    title: "Personal connections: specification"
  - id: plan
    resource: ../../../../specs/personal-connections/plan.md
    title: "Personal connections: plan"
  - id: bewijs
    resource: ../../../../../../packages/bonzaiwork-connections/e2e/connections.e2e.ts
    title: "De end-to-end test op de echte engine"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T20:42:36.608Z}
status: draft
---
# Uitzetten haalt de connectie uit de engine van dat project

## Context

Uit moet echt uit zijn: de hulpmiddelen weg en een aanroep geweigerd, niet een knop die verdwijnt of een vraag aan het
model. De engine registreert connecties per map (M-1), en elke wijziging van connecties via de proxy van de app wordt
geweigerd (`engine_mcp_managed`); alleen code van de server zelf kan registreren.[^spec]

## Besluit

- De hook `engineMcp` geeft een map geen `my_<naam>` meer als het project hem uitzette. De bestaande registratie per map
  haalt hem weg, en de route wacht op die bevestiging (`syncEngineMcp`) voordat ze antwoordt.[^plan]
- Lukt het weghalen niet, dan draait de server de keuze terug en antwoordt `502 connection_not_turned_off`: de app toont
  nooit "uit" terwijl de connectie nog aangeroepen kan worden.[^spec]
- Gemeten op OpenCode 2.2.6: vanaf de volgende beurt weigert de engine de aanroep, ook in een chat die al open was, en de
  dienst ziet geen aanvraag; aanzetten brengt hem terug zonder opnieuw aanmelden (M-2 tot M-4).[^spec][^bewijs]
- Het gezag is het project van de geauthenticeerde route, niet een naam in de prompt en niet de map waarin een chat draait.
- Alles faalt dicht: schakelaar uit, onleesbare opslag, of twee projecten in één map (uit in één project is uit voor beide).

## Gevolgen

- Twee projecten in één map, zoals het prototype *My agent root execution* ze maakt, kunnen niet verschillen (BG-1). Het pad
  daarvoor, een weigerregel per chat bij het begin van een beurt, is gemeten (M-6) maar niet gebouwd; of subtaken zo'n
  regel erven is niet gemeten (OV-4).[^plan]
- Een chat die al open was, heeft de naam misschien nog in zijn instructies. Het model mag het proberen en wordt
  geweigerd; een nieuwe chat hoort er niets van (BG-8).[^spec]
- Het besluit blijft voorlopig tot de eigenaar de tak vrijgeeft en het pad voor twee projecten in één map bekend is.

## Niet gekozen

- **Alleen de scherm- of promptkant:** de engine zou de dienst nog kunnen aanroepen.
- **Alleen een weigerregel per chat:** elke weg naar een chat moet erlangs, een chat die al bestond moet worden bijgewerkt en
  subtaken erven hem misschien niet. Dit komt later erbij als tweede laag.
- **Een gateway die per aanroep het project toetst:** dat bouwt de aanmelding en het transport opnieuw, veel meer dan de
  garantie vraagt.

[^spec]: Specification, §2 (punt 4), §5 (AC-3, AC-15 en AC-17), §7 (M-1 tot M-7) en §8 (BG-1 en BG-8).
[^plan]: Plan, §2.3 en §2.4 (de naad en het uitzetten), §3 (niet gekozen) en §7 (twee projecten in één map).
[^bewijs]: `packages/bonzaiwork-connections/e2e/connections.e2e.ts`.
