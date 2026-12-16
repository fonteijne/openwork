---
type: Decision
title: "Code voor Obsidian die buiten BonzaiWork om bij het team komt: bekende grens, de eigenaar heeft nog niet beslist"
description: "Code voor Obsidian (dataviewjs, Templater) die iemand buiten BonzaiWork om naar de repository van het team pusht, wordt bij het ontvangen niet gecontroleerd. Gevonden in de review van fase 8, niet gebouwd. Open tot de eigenaar beslist."
tags: [breinen, beveiliging, delen]
decision_id: delen-op-verzoek/G118
decision_status: open
sources:
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-sonnet-5-5, at: 2026-12-16T22:00:00.000Z}
status: draft
---
# Code voor Obsidian die buiten BonzaiWork om bij het team komt: bekende grens, de eigenaar heeft nog niet beslist

## Context

Wat via BonzaiWork naar het team gaat, wordt gecontroleerd (fase 5; [Delen met het team](../../architectuur/delen.md)).
Iemand kan ook buiten BonzaiWork om naar de repository van het team pushen. Staat er dan code voor Obsidian
(`dataviewjs`, Templater en dergelijke) in, dan controleert BonzaiWork die niet bij het ontvangen, en staat ze daarna via
`_gedeeld` in de kluis van een collega.[^afwijkingen]

## Besluit

**Nog niet beslist.** De huidige stand: het kan, en het is niet gebouwd. Het voorstel in de afwijkingen is na de MVP:
bij het ontvangen melden wat de regels van het delen zou weigeren, en tot dan in de beheerdocumentatie zeggen dat alleen
leden die je vertrouwt naar de repository mogen schrijven.[^afwijkingen]

## Gevolgen

- Tot dan rust de bescherming op de leden van het team die naar de repository mogen schrijven, niet op een controle bij
  het ontvangen (`sync.ts`).
- De regel dat de AI niets uitvoert wat van het team komt ([Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md))
  gaat over de AI, niet over Obsidian in de kluis van een collega.

## Niet gekozen

Er is nog niets afgewezen.

[^afwijkingen]: Afwijkingen, G118 (fase 8).
