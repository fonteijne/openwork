---
type: Decision
title: "Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie"
description: "Een deelvoorstel onthoudt dat de gebruiker op Delen klikte; verloopt het, wordt het vervangen, gaat de laag weg of haalt het bij de start de controle niet meer, dan komt zijn versie eerst in Niet gedeeld/ en eindigt het als mislukt."
tags: [breinen, delen, privacy]
decision_id: delen-op-verzoek/P35
decision_status: genomen
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: ronde7
    resource: ../../../../to-do/delen-op-verzoek-fase5/bevindingen-ronde7-server.md
    title: "Fase 5: bevindingen van de reviews op de derde oplosronde van de server"
  - id: readme
    resource: ../../../../../../packages/bonzaiwork-brains/README.md
    title: "README van @bonzaiwork/brains"
status: draft
generated: {by: claude-fable-5-2, at: 2026-12-15T20:21:11.331Z}
---
# Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie

## Context

Na een herstart staat een voorstel dat bezig was of wachtte weer open ([Na een herstart staat alles weer open](na-herstart-weer-open.md)).
Daarna gedroeg het zich als een voorstel waar nog niemand naar keek, en kon het zonder kopie verdwijnen: het verliep
na 24 uur, een nieuw voorstel in dezelfde chat verving het, de laag werd losgekoppeld, of het haalde bij het laden de
controle niet meer (een nieuwere versie met strengere regels). Bij een notitie die de AI schreef, was `shares.json`
dan vaak de enige kopie.[^ronde7][^afwijkingen]

## Besluit

- Een voorstel onthoudt in `shares.json` dat de gebruiker op "Delen" klikte (`approved`). De app ziet dat kenmerk niet.
- Er is één plek waar een voorstel de lijst verlaat zonder "Niet delen" van de gebruiker (`retire` in `sharing.ts`).
  Een goedgekeurd voorstel dat open staat of wacht, gaat daar eerst met `keep()` naar `Niet gedeeld/<stempel>/` in de
  werkmap, en eindigt als `failed`: bij een laag die weg is met `layer_gone`, anders met `unknown`. De uitkomst is
  "later" en de gebruiker ziet hem onder de beurt.
- Lukt de kopie in de werkmap niet, dan blijft het voorstel met zijn tekst in `shares.json` en verloopt het niet.
- Zonder akkoord valt een voorstel weg zonder kopie: de gebruiker gaf er geen akkoord op, en wat de controle niet
  haalt, mag de kaart ook niet tonen. Wijst de gebruiker het zelf af, dan komt er ook geen kopie.[^readme][^afwijkingen]

## Gevolgen

- Een voorstel dat bij de start de controle niet haalt omdat `previous` niet de tekst van zijn `base` is, valt onder
  dezelfde regel ([Delen met het team](../../architectuur/delen.md#uitkomsten-en-bewaren)).
- Een `shares.json` van vóór dit kenmerk krijgt het niet alsnog: een voorstel daaruit telt als niet goedgekeurd.[^afwijkingen]
- De regel in de chat gebruikt de algemene tekst voor een mislukte deling; een eigen tekst volgt in fase 7.[^afwijkingen]
- Verder blijft de herstart zoals hij was: na een herstart gaat niets zonder nieuwe klik.

Zie [Na een mislukte verzending staat de eigen versie in Niet gedeeld](na-mislukt-delen-eigen-versie-bewaard.md).

[^afwijkingen]: Afwijkingen, P35, G80 (fase 5).
[^ronde7]: Bevindingen ronde 7, Z2 en S1.
[^readme]: README, "Wat de gebruiker goedkeurde, gaat nooit zonder kopie".
