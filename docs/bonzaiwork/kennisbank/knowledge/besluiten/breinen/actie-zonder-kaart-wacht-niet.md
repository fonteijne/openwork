---
type: Decision
title: "Een actie zonder kaart wacht niet op verbinding en voegt nooit samen"
description: "Afvinken, een eigen taak delen en terugzetten gaan langs één ingang; de server maakt de inhoud zelf, met een vaste titel. Zonder verbinding mislukt de actie; wijzigde het team het bestand, dan past de server haar opnieuw toe, hooguit drie keer."
tags: [breinen, delen, taken, conflicten]
decision_id: delen-op-verzoek/P40
decision_status: genomen
sources:
  - id: contract
    resource: ../../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: uitwerking
    resource: ../../../../to-do/delen-op-verzoek-fase6/uitwerking.md
    title: "Fase 6: de uitwerking van het contract"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: action
    resource: ../../../../../../packages/bonzaiwork-brains/src/team-action.ts
    title: "De ene ingang naar het team zonder kaart"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Een actie zonder kaart wacht niet op verbinding en voegt nooit samen

## Context

Drie handelingen in de app gaan naar het team zonder deelkaart: een taak van het team afvinken of weer openzetten, een
eigen taak delen, en een notitie in de gedeelde laag terugzetten. In de kloon van het team mag niemand schrijven;
wat daar verandert, gaat bij het bijwerken terug. Een deelvoorstel heeft een wachtrij voor als er geen verbinding is,
en voegt bij `taken.md` samen met wat een collega toevoegde. Bij een vinkje zou samenvoegen een taak dubbel kunnen
laten staan.[^contract][^uitwerking]

## Besluit

- **Eén ingang, en de server maakt de inhoud.** Alle drie lopen langs `shareToTeam`. De aanroeper noemt alleen de
  soort actie, het pad en `apply`: servercode die de nieuwe tekst maakt uit de tekst van het team (die ene regel
  afgevinkt, de regel uit de eigen `taken.md`, de versie uit de geschiedenis van het team). Er gaat nooit tekst uit een
  verzoek naar het team; het verzoek noemt alleen waar het om gaat.[^contract][^action]
- **Een vaste titel per soort actie** (`TEAM_ACTION_TITLES`): "Taak afgevinkt", "Taak weer open", "Taak gedeeld",
  "Notitie teruggezet", met de zin "Gedeeld via BonzaiWork". Nooit de tekst van de taak of de notitie. De auteur is de
  ingestelde naam en het e-mailadres; ontbreken die, dan gaat er niets.[^contract][^action]
- **Geen wachtrij.** Zonder verbinding mislukt de actie met een zin, staat de kloon weer op de stand van het team en
  staat alles weer zoals het stond. Er komt niets in de lijst van deelvoorstellen en niets in `Niet gedeeld/`. De
  uitkomst is het antwoord van de route.[^contract][^action]
- **Nooit samenvoegen.** De actie stuurt het bestand als gewone wijziging. Wijzigde het team het bestand intussen,
  dan leest de server opnieuw en past hij de actie opnieuw toe, hooguit drie keer; daarna is de taak "veranderd". Zo
  komt een regel nooit dubbel in het bestand.[^contract][^action]
- **Dezelfde regels als delen, op wat de actie verandert.** De padregel geldt zonder uitzondering. De regels voor de
  inhoud toetsen bij afvinken en delen alleen de regels die de actie toevoegt of wijzigt; een regel waarvan alleen het
  vakje verandert, is een regel van het team. Bij terugzetten gelden ze voor de hele oude versie, behalve witruimte
  aan het eind van een regel: die tekst had het team zelf zo.[^action]

- **De soorten en de foutcodes staan één keer**, in `@bonzaiwork/policy` (`TeamActionKind`, `TeamActionResult` en
  `teamActionError`): de breinen, Vandaag en de demo gebruiken dezelfde. De server legt een uitkomst één keer vast als
  status en code; wat een route zelf noemt (`todo_changed`, `note_changed`) geeft de route mee. "Staat al zo" komt als
  uitkomst terug, niet als bijwerking op een object dat de aanroeper meegeeft (G95).[^action]

## Gevolgen

- Een vakje in een bestand dat de padregel weigert (`_system/…` behalve de index, `harness/…`, een instructiebestand)
  staat wel in de lijst maar kan niet afgevinkt worden; de app zegt waarom.[^contract]
- Wat het team elders in het bestand heeft (een spatie aan het eind, code voor Obsidian, iets wat op een sleutel
  lijkt), houdt een vinkje niet tegen.[^action]
- Bij "geen verbinding" kan een verzending toch zijn aangekomen; de gebruiker ziet dat pas na het bijwerken.[^afwijkingen]
- Het samenvoegen van aanvullingen blijft alleen voor een deelvoorstel met kaart
  ([Alles of niets bij een conflict](alles-of-niets-bij-conflict.md)).
- De drie routes vragen dezelfde sleutel als het akkoord op een deelvoorstel
  ([Alleen de gebruiker geeft akkoord](alleen-de-gebruiker-geeft-akkoord.md)).

## Niet gekozen

- **Een tweede wachtrij naast die van de deelvoorstellen:** meer om bij te houden, voor iets wat de gebruiker even later
  opnieuw kan doen.[^afwijkingen]
- **Samenvoegen zoals bij een kaart:** bij dezelfde gewijzigde regel blijven beide versies staan, een dubbele taak.[^uitwerking]
- **Het hele bestand toetsen:** een eigenaardigheid van het team ergens in `taken.md` zou dan elke taak in dat bestand
  blokkeren.

Zie [Delen met het team](../../architectuur/delen.md#acties-zonder-kaart).

[^contract]: Contract van fase 6, de vaste eis, T2, T6, T7, A1 en A2.
[^uitwerking]: Uitwerking van fase 6, §0 punt 2 en §1.
[^afwijkingen]: Afwijkingen, P40 en G91 (fase 6), G95 (fase 8).
[^action]: `team-action.ts`: `shareToTeam`, `TEAM_ACTION_ATTEMPTS`; de titels in `packages/bonzaiwork-policy/src/team-action-titles.ts`; `CheckedNote.scope` in `share.ts`; de soorten en `teamActionError` in `packages/bonzaiwork-policy/src/team-action.ts`.
