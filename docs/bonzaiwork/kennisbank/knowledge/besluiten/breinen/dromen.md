---
type: Decision
title: "De agent droomt elke nacht en stelt wijzigingen in USER.md en SOUL.md voor"
description: "Staat uit tot de gebruiker het aanzet in Instellingen → Agent; dan leest een routine in Mijn agent elke nacht de chats van alle projecten sinds de vorige droom en maakt per wijziging in USER.md of SOUL.md een kaart; zonder klik verandert er niets."
tags: [breinen, persoonlijk-brein, routines, dromen, feature-flag]
decision_id: readme/S4
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
status: draft
generated: {by: claude-code, at: 2026-12-07T11:19:01.143Z}
---
# De agent droomt elke nacht en stelt wijzigingen in USER.md en SOUL.md voor

## Context

`SOUL.md` (wie de agent is) en `USER.md` (wie de gebruiker is) gaan sinds
[S3](persoonlijk-brein-sjabloon.md) mee in elke chat, en de AI mag ze daarom niet zelf schrijven
([Voorkeuren alleen via een voorstelkaart](voorkeuren-via-kaart.md)). Toch moet vooral `USER.md` meegroeien met
wat de gebruiker in chats laat zien.[^readme]

## Besluit

- Dromen staat uit tot de gebruiker het aanzet: de schakelaar "Je agent droomt 's nachts" in Instellingen →
  Agent → Dromen, met in één alinea wat de droom doet. De server bewaart de schakelaar, zodat aan of uit geen
  release nodig heeft (T10).[^readme]
- Staat hij aan, dan draait een routine die BonzaiWork zelf bijhoudt, "Agent: dromen", elke nacht om 03:00 in
  het project "Mijn agent", met `gpt-6-luna`. Tijd en model kiest de gebruiker op de pagina Routines, waar de
  routine ook te pauzeren is; de schakelaar uit haalt hem weg.[^readme]
- De droom leest alle chats sinds de vorige droom, in alle projecten, ook die met een projectbrein: wat de
  gebruiker en de AI schreven, zonder hulpmiddelen, subtaken of de eigen rondes van de agent.[^readme]
- Elke wijziging is een kaart (`identiteit_voorstellen`) met wat er nu staat en wat het wordt; de gebruiker
  kiest Bijwerken, Aanpassen of Weigeren. Zonder klik verandert er niets.[^readme]
- Een nacht waarin de app dicht was, droomt hij één keer zodra de app weer open is. Wat gelezen is, telt pas
  als de droom goed afloopt.[^readme]
- Het hulpmiddel dat alle chats leest, werkt alleen tijdens een droom en vraagt in elke andere chat eerst
  toestemming. `BONZAIWORK_DREAMING=0` zet dromen uit voor de hele installatie; de schakelaar toont dan een
  slot.[^readme]
- `identiteit_voorstellen` valt niet onder de schakelaar. Ook met dromen uit stelt de AI in een gewone chat
  een wijziging in `USER.md` of `SOUL.md` voor als de gebruiker erom vraagt; zelf schrijven mag hij die
  bestanden niet.[^readme]

## Gevolgen

- De woorden van gedeelde projectchats komen in een chat in het persoonlijke brein en gaan naar het model van
  de droom. Wat er van blijft, staat alleen in `USER.md` of `SOUL.md` na een klik.
- Dit wijkt af van de regel dat routines een gemiste run niet inhalen: een droom dekt "sinds de vorige", dus
  een late droom mist niets, en zonder inhalen zou hij op een laptop die 's nachts dicht is nooit draaien.
- Een agent zonder `USER.md` of `SOUL.md` (van vóór S3) krijgt dat bestand bij het eerste geaccepteerde
  voorstel.
- Een droom leest hooguit 48 KB; de rest leest de volgende.

## Niet gekozen

- Dromen standaard aan: de droom stuurt de woorden van alle chats, ook gedeelde projectchats, naar een model.
  Dat kiest de gebruiker zelf, met uitleg erbij.
- `identiteit_voorstellen` ook achter de schakelaar: met dromen uit zou een gebruiker dan in geen enkele chat
  `USER.md` of `SOUL.md` kunnen laten bijwerken, behalve met de hand.
- De vlag in het Den-register (`packages/features`): BonzaiWork houdt zijn eigen schakelaars, zodat het register
  niet gepatcht hoeft te worden, net als Voor jou.

- `USER.md` en `SOUL.md` door de droom zelf laten schrijven: tekst uit een chat of een document zou dan zonder
  klik in elke volgende chat staan.
- Alleen de chats in "Mijn agent" lezen: het meeste werk gebeurt in projecten.
- Gemiste nachten overslaan, zoals bij andere routines.

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (S4).
