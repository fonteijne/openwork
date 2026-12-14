---
type: Decision
title: "Delen op verzoek vervangt vastleggen per beurt zonder schakelaar"
description: "Omdat breinen nog niet gebruikt worden, wordt vastleggen per beurt vervangen en niet achter een schakelaar gezet; een bewuste afwijking van de regel in AGENTS.md."
tags: [breinen, werkwijze, feature-flags]
decision_id: delen-op-verzoek/V7
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: agents
    resource: ../../../../../../AGENTS.md
    title: "AGENTS.md van de repo"
generated: {by: claude-code, at: 2026-12-14T09:49:42.360Z}
status: draft
---
# Delen op verzoek vervangt vastleggen per beurt zonder schakelaar

## Context

`AGENTS.md` vraagt dat een verandering in gedrag dat gebruikers zien achter een schakelaar komt, zodat ze
zonder release uit kan.[^agents] [Delen op verzoek](delen-op-verzoek.md) verandert zulk gedrag: een
projectbrein wordt niet meer na elke beurt gedeeld. BonzaiWork heeft nog geen actieve gebruikers, en er
zijn dus geen breinen in gebruik.[^plan]

## Besluit

Vastleggen per beurt wordt **vervangen**, niet uitgeschakeld: geen schakelaar, geen oud pad ernaast en geen
overgang voor bestaande breinen.[^plan]

## Gevolgen

- Er is één werkwijze om te bouwen, te testen en uit te leggen. De tests die op vastleggen of delen per
  beurt leunen worden herschreven in plaats van verdubbeld.[^plan]
- Het omzetten van bestaande projecten vervalt, en daarmee het enige onderdeel dat een upstream-bestand van
  de server raakte (chats meenemen als een werkmap verhuist).[^plan]
- Breinen waarmee nu getest wordt, werken na de bouw niet meer zoals nu en moeten opnieuw worden
  aangemaakt.[^plan]
- Dit is een afwijking van de regel, geen nieuwe regel: zodra er gebruikers zijn, geldt de schakelaar
  weer voor wat zij zien veranderen.

## Niet gekozen

- **Een instelling met een noodrem** (`BONZAIWORK_SHARE_ON_REQUEST=0`, naar het voorbeeld van dromen): twee
  paden onderhouden en testen voor gedrag dat niemand gebruikt.[^plan]

Het precedent is [De nieuwe UI vervangt de oude volledig, zonder flag](../platform/ui-v2-volledige-vervanging.md).

[^agents]: AGENTS.md, "Coding".
[^plan]: Plan delen op verzoek, §3a ("Uitgangspunt: breinen worden nog niet gebruikt") en §9 (V7).
