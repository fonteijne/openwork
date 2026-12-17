---
type: Decision
title: "Terugzetten in de gedeelde laag gaat alleen per notitie, na een bevestiging"
description: "In de gedeelde geschiedenis van een project kan één notitie terug naar haar versie van vóór een wijziging, als deelactie met een bevestiging; nooit een hele wijziging en nooit een bestand weghalen. Kwam er na wat de gebruiker zag iets bij voor die notitie, dan gaat er niets."
tags: [breinen, delen, geschiedenis]
decision_id: delen-op-verzoek/P42
decision_status: genomen
sources:
  - id: contract
    resource: ../../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: history
    resource: ../../../../../../packages/bonzaiwork-brains/src/team-history.ts
    title: "De geschiedenissen en het terugzetten"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Terugzetten in de gedeelde laag gaat alleen per notitie, na een bevestiging

## Context

Een project heeft twee geschiedenissen: de eigen (de beurten in het persoonlijke brein die de werkmap raakten) en de
gedeelde (die van het team). Terugzetten in de eigen geschiedenis is privé. Terugzetten bij het team verandert wat
iedereen ziet, en een hele wijziging terugdraaien kan werk van collega's raken.[^contract][^afwijkingen]

## Besluit

- **Eén notitie, als deelactie.** In de gedeelde geschiedenis kan alleen "Zet deze notitie terug". De app vraagt eerst
  een bevestiging die zegt dat het team dit krijgt. De server haalt de oude versie uit de geschiedenis van het team,
  nooit uit het verzoek, en stuurt haar langs dezelfde ingang als de andere acties zonder kaart, met de titel
  "Notitie teruggezet" ([Een actie zonder kaart wacht niet](actie-zonder-kaart-wacht-niet.md)). De hele oude versie gaat
  door de regels van het delen.[^contract][^history]
- **Wat de gebruiker zag, telt.** Het verzoek noemt de bovenste regel van de gedeelde geschiedenis in de app (`seen`).
  Kwam er daarna iets bij voor die notitie, of pusht een collega na de controle, dan gaat er niets
  (`note_changed`).[^contract][^history]
- **Alleen een wijziging die deze notitie raakte**, met één ouder; anders `commit_not_found`. Bestond de notitie vóór die
  wijziging niet, dan zou terugzetten haar weghalen, en dat kan niet (`would_remove`). Staat de notitie al zo, dan
  `nothing_to_restore`.[^history]
  Sinds fase 7 zegt de geschiedenis dat vooraf: elke regel noemt in `created` de paden die de wijziging nieuw maakte,
  en de app zet "Zet deze notitie terug" daar op slot ([Wat gedeeld is, haal je niet terug](gedeeld-haal-je-niet-terug.md)).
- **In de eigen geschiedenis van een project** kan ook alleen een notitie terug, in het persoonlijke brein. Een hele beurt
  terugdraaien raakt ook wat buiten de werkmap veranderde; dat blijft op de pagina van "Mijn agent".[^contract]

## Gevolgen

- Een notitie die na de gekozen wijziging hernoemd is, komt onder de oude naam terug, naast de nieuwe.[^afwijkingen]
- Een notitie die het team later weghaalde, kan zo terugkomen: de versie van vóór de wijziging wordt dan opnieuw
  geschreven.[^history]

## Niet gekozen

- **Een hele wijziging bij het team terugdraaien:** kan werk van collega's raken. Na de MVP.[^afwijkingen]

Zie [Het projectmodel](../../architectuur/projectmodel.md#geschiedenis-en-updates).

[^contract]: Contract van fase 6, H2, H3, A3 en A4.
[^afwijkingen]: Afwijkingen, P42 en G91 (fase 6).
[^history]: `team-history.ts`, `restoreSharedNote`; `BrainSync.teamVersion` in `sync.ts`.
