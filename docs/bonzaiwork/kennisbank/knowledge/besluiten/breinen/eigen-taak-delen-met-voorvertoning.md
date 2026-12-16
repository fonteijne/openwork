---
type: Decision
title: "Een eigen taak delen toont eerst de hele regel, en de klik geldt voor precies die regel"
description: "Een eigen taak van een project gaat naar de takenlijst van het team na een bevestiging die de hele regel toont; het verzoek noemt de versie van die regel, en is de regel intussen veranderd, dan gaat er niets. Wat geen gewone taakregel is, gaat via /delen."
tags: [taken, delen, beveiliging]
decision_id: delen-op-verzoek/P39
decision_status: genomen
sources:
  - id: contract
    resource: ../../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: service
    resource: ../../../../../../packages/bonzaiwork-today/src/service.ts
    title: "De dienst van Vandaag"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Een eigen taak delen toont eerst de hele regel, en de klik geldt voor precies die regel

## Context

Een taak die de gebruiker voor zichzelf in een project zette, moet hij alsnog met het team kunnen delen. De rij in de
lijst kapt de tekst af en toont de eigenaar niet, terwijl de hele regel naar het team gaat. Een AI die is omgepraat,
kan in de eigen lijst een regel zetten met een gewoon begin en daarachter iets wat een collega schaadt, zoals een
plaatje op afstand met gegevens in het adres. Zonder dat de gebruiker de hele regel ziet, is de klik geen akkoord op
wat er gaat: dezelfde eis als bij de deelkaart.[^contract][^afwijkingen]

## Besluit

- **Twee stappen.** De app vraagt een voorvertoning (`GET /bonzaiwork/today/todos/:todoId/share`): de regel precies zoals
  hij in `taken.md` van het team komt, en een versie daarvan. De bevestiging toont die regel letterlijk en volledig.
  Alleen haar knop deelt, met die versie (`POST …/share`, `{version}`).[^service]
- **De server maakt de regel zelf**, uit wat er nu op schijf staat, nooit uit het verzoek. Wijkt de versie af (ook alleen
  de eigenaar, de datum of het vinkje), dan gaat er niets (`todo_changed`).[^service]
- **Alleen een gewone taakregel**: een open taak, uit `taken.md` in de werkmap van een project met een gedeelde laag,
  hoogstens zo lang als een taak die de AI mag toevoegen (500 tekens), zonder plaatje, ingesloten notitie of HTML, en
  zo dat de opnieuw opgebouwde regel dezelfde tekst, eigenaar en datum heeft (een regel met twee namen of twee datums
  zou bij het team iets anders zeggen). Wat daar niet aan voldoet, gaat via `/delen`, met een kaart.[^service]
- **De eigenaar** is die van de regel zelf; heeft de regel er geen, dan de eigen naam uit de teamlijst (`team.md`) van
  dít project, en anders geen. Namen uit andere projecten tellen niet.[^service]
- **De regel verhuist.** Hij komt bij het team erbij, tenzij precies dezelfde regel er al staat. Vóór het versturen
  controleert de server dat de regel in de tekst die gaat als taak gelezen wordt (een niet afgesloten codeblok zou hem
  inslikken); anders gaat er niets. Pas als de taak bij het team staat, gaat de eigen regel weg, en alleen als hij nog
  precies de regel van de versie is.[^service]

## Gevolgen

- De taak heeft bij het team een nieuw kenmerk; uit "Start hier" of een vastgezette plek valt hij weg.[^contract]
- Is de eigen regel intussen veranderd, dan staat de taak bij het team en blijft de eigen regel ook staan.[^service]
- De voorvertoning weigert al wat het delen weigert: een geheim, een onzichtbaar teken, code voor Obsidian, een pad dat
  de padregel weigert of een te groot bestand. Ze vraagt de server (`checkToTeam`, hetzelfde als het delen, zonder te
  versturen) en geeft dezelfde codes; dan toont de bevestiging de reden en geen knop om te delen. Alleen wat het team
  intussen veranderde, blijkt pas bij het delen. De demo doet hetzelfde (G94).[^afwijkingen]
- Iets nieuws rechtstreeks voor het team toevoegen kan niet: eerst eigen en dan delen, of `/delen`.[^contract]

## Niet gekozen

- **De klik op "Delen met het team" als akkoord, zonder bevestiging** (het eerste besluit): de gebruiker zag dan niet
  wat er ging.[^afwijkingen]

Zie [Persoonlijke agent](../../architectuur/persoonlijke-agent.md#een-eigen-taak-delen),
[Acties zonder kaart](../../architectuur/delen.md#acties-zonder-kaart) en
[Wat op de kaart staat, is wat er gaat](kaart-toont-wat-er-gaat.md).

[^contract]: Contract van fase 6, T5, A5 en A6.
[^afwijkingen]: Afwijkingen, P39 en G94 (fase 6; opgelost in fase 8).
[^service]: `service.ts`: `shareLine`, `sharePreview` en `shareTodo`; `checkToTeam` in `team-action.ts` van de breinen.
