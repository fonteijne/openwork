---
type: Decision
title: "De agent droomt elke nacht en stelt wijzigingen in USER.md en SOUL.md voor"
description: "Een routine in Mijn agent leest elke nacht de chats van alle projecten sinds de vorige droom en maakt per wijziging in USER.md of SOUL.md een kaart; zonder klik verandert er niets."
tags: [breinen, persoonlijk-brein, routines, dromen]
decision_id: readme/S4
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
status: draft
generated: {by: claude-code, at: 2026-12-05T12:19:47.133Z}
---
# De agent droomt elke nacht en stelt wijzigingen in USER.md en SOUL.md voor

## Context

`SOUL.md` (wie de agent is) en `USER.md` (wie de gebruiker is) gaan sinds
[S3](persoonlijk-brein-sjabloon.md) mee in elke chat, en de AI mag ze daarom niet zelf schrijven
([Voorkeuren alleen via een voorstelkaart](voorkeuren-via-kaart.md)). Toch moet vooral `USER.md` meegroeien met
wat de gebruiker in chats laat zien.[^readme]

## Besluit

- Een routine die BonzaiWork zelf bijhoudt, "Agent: dromen", draait elke nacht om 03:00 in het project
  "Mijn agent", met `gpt-6-luna`. Tijd, model en aan/uit kiest de gebruiker op de pagina Routines.[^readme]
- De droom leest alle chats sinds de vorige droom, in alle projecten, ook die met een projectbrein: wat de
  gebruiker en de AI schreven, zonder hulpmiddelen, subtaken of de eigen rondes van de agent.[^readme]
- Elke wijziging is een kaart (`identiteit_voorstellen`) met wat er nu staat en wat het wordt; de gebruiker
  kiest Bijwerken, Aanpassen of Weigeren. Zonder klik verandert er niets.[^readme]
- Een nacht waarin de app dicht was, droomt hij één keer zodra de app weer open is. Wat gelezen is, telt pas
  als de droom goed afloopt.[^readme]
- Het hulpmiddel dat alle chats leest, werkt alleen tijdens een droom en vraagt in elke andere chat eerst
  toestemming. `BONZAIWORK_DREAMING=0` zet dromen uit.[^readme]

## Gevolgen

- De woorden van gedeelde projectchats komen in een chat in het persoonlijke brein en gaan naar het model van
  de droom. Wat er van blijft, staat alleen in `USER.md` of `SOUL.md` na een klik.
- Dit wijkt af van de regel dat routines een gemiste run niet inhalen: een droom dekt "sinds de vorige", dus
  een late droom mist niets, en zonder inhalen zou hij op een laptop die 's nachts dicht is nooit draaien.
- Een agent zonder `USER.md` of `SOUL.md` (van vóór S3) krijgt dat bestand bij het eerste geaccepteerde
  voorstel.
- Een droom leest hooguit 48 KB; de rest leest de volgende.

## Niet gekozen

- `USER.md` en `SOUL.md` door de droom zelf laten schrijven: tekst uit een chat of een document zou dan zonder
  klik in elke volgende chat staan.
- Alleen de chats in "Mijn agent" lezen: het meeste werk gebeurt in projecten.
- Gemiste nachten overslaan, zoals bij andere routines.

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (S4).
