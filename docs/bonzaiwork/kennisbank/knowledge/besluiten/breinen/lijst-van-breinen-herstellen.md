---
type: Decision
title: "De lijst van breinen komt terug uit de laatste goede versie, nooit uit een gok"
description: "Is brains.json bij het starten onleesbaar, dan gebruikt de server de laatste goede versie die hij bij elke geslaagde schrijfactie bewaart. Hij raadt nooit uit de mappen welke breinen er waren; de app meldt wat er gebeurde."
tags: [breinen, herstel, server]
decision_id: delen-op-verzoek/G82
decision_status: genomen
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: contract
    resource: ../../../../frontend-contract.md
    title: "Frontend-contract"
generated: {by: claude-sonnet-5-5, at: 2026-12-16T21:30:02.000Z}
status: draft
---
# De lijst van breinen komt terug uit de laatste goede versie, nooit uit een gok

## Context

`brains.json` is de lijst van alle breinen. Was hij onleesbaar, dan ging hij opzij en startte de server met een lege lijst:
alle breinen waren weg uit de app, ook het persoonlijke, en de app stuurde naar het scherm van de eerste start. De mappen en
klonen stonden nog op schijf, maar een weg terug was er niet (G82).[^afwijkingen]

## Besluit

- **De server bewaart bij elke geslaagde schrijfactie dezelfde lijst ook als `brains.json.laatste-goede`.** Is `brains.json`
  bij de start onleesbaar, dan gaat hij opzij als `brains.json.onleesbaar-<stempel>`, gebruikt de server de laatste goede
  versie en schrijft hem meteen terug naar `brains.json`. Zonder die terugschrijving zou een afsluiting vóór de eerste
  wijziging de lijst alsnog kwijt zijn.[^contract]
- **Nooit raden uit de mappen.** Ontbreekt een goede versie, dan start de server met een lege lijst. Welke mappen breinen
  zijn, bepaalt de server niet zelf.[^contract]
- **De app meldt wat er gebeurde**, via `storage` in `GET /bonzaiwork/brains` (per bestand een code):
  `restored` (hersteld, er is niets verloren; één keer melden), `lost` (geen goede versie; de eerste start zegt dat opnieuw
  toevoegen alles terughaalt, want de mappen en de geschiedenis staan nog op schijf), `kept_aside` (`shares.json` of
  `proposals.json` is opzij gezet), `not_saved` (het bestand kon niet gelezen of opzij gezet worden: de server bewaart wat
  verandert tot een herstart niet; de app raadt een herstart aan).[^contract]
- **Een open deelvoorstel dat na een herstart de regels van deze versie niet meer haalt** verdwijnt niet meer zonder
  uitleg: het staat als mislukt in Voor jou, met de reden en zonder knop. Een goedgekeurd voorstel krijgt een kopie, een open
  voorstel zonder akkoord niet (G89).[^contract][^afwijkingen]

## Gevolgen

- Een onleesbaar bestand kost de gebruiker bijna nooit meer iets; alleen bij `lost` moet hij zijn breinen opnieuw toevoegen.
- Op één punt van G89 blijft het bewust zo: de kopie van een voorstel uit een met de hand bewerkt `shares.json` kan een
  notitie missen. Dat kan alleen met een pad dat geen voorstel kan hebben.[^afwijkingen]

## Niet gekozen

- **De breinen afleiden uit de mappen op schijf:** een gok kan een map als brein aanwijzen die de gebruiker had weggehaald.

Zie [Server-hooks](../../architectuur/server-hooks.md#de-bestanden-van-de-server).

[^afwijkingen]: Afwijkingen, G82 en G89 (fase 5, opgelost in fase 8).
[^contract]: Frontend-contract, `GET /bonzaiwork/brains` (`storage`) en `GET /bonzaiwork/brains/shares`.
