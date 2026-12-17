---
type: Decision
title: "Een eigen reviewer voor ontwerp en teksten, met beelden als invoer, en elke ronde een nieuwe"
description: "De subagent ontwerp-teksten-review beoordeelt schermafbeeldingen van de app tegen het ontwerpsysteem en ui-v3.md (sinds v3; daarvoor DESIGN.md) en op gewone woorden, één naam per zaak en teksten in de tekstbestanden. Hij wijzigt niets; de maker verwerkt zijn rapport en start daarna een nieuwe reviewer. Fase 7 gebruikte hem in twee rondes."
tags: [werkwijze, kwaliteit, ui, teksten]
decision_id: kennisbank/ontwerp-teksten-review
decision_status: genomen
sources:
  - id: agent
    resource: ../../../../../../.claude/agents/ontwerp-teksten-review.md
    title: "Subagent ontwerp-teksten-review"
  - id: bouwplan
    resource: ../../../../to-do/delen-op-verzoek-bouwplan.md
    title: "Bouwplan delen op verzoek, fase 7"
  - id: besluiten
    resource: ../../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: uiv3
    resource: ../../references/ui-v3.md
    title: "Bonzai: het ontwerpsysteem (v3)"
  - id: checks
    resource: checks-voor-het-pushen.md
    title: "Vóór het pushen"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# Een eigen reviewer voor ontwerp en teksten, met beelden als invoer, en elke ronde een nieuwe

## Context

Elke eerdere fase van "delen op verzoek" bouwde de schermen die hij nodig had. Fase 7 moest ze gelijktrekken tot één
geheel in gewone woorden, voor kenniswerkers zonder technische achtergrond. De bestaande reviewers kijken naar code en
vertrouwelijkheid ([Vóór het pushen](checks-voor-het-pushen.md)), niet naar wat er op een scherm staat.[^bouwplan]

## Besluit

- **De subagent `ontwerp-teksten-review`** (`.claude/agents/ontwerp-teksten-review.md`) beoordeelt de schermen van
  `apps/bonzaiwork`. Hij leest `DESIGN.md` en de skill `design-spec-review` (alleen de toets per regel, niet de diff) en
  hangt elke bevinding aan een regel-id. Daarnaast toetst hij de teksten: gewone woorden zonder begrippen uit git of de
  bouw, één naam per actie en per zaak, een fout met een volgende stap, een zin die klopt met het scherm, en elke tekst in
  `copy.ts` of `copy/`.[^agent]
- **Invoer is een map met beelden** en een lijst die per beeld zegt welk scherm het is en hoe je er komt. Hij krijgt geen
  uitleg of verdediging van de schermen. Wat een beeld niet laat zien, bekijkt hij in de demo, headless.[^agent]
- **Hij wijzigt niets**, ook geen bestanden of commits. Zijn rapport is één tabel (scherm, wat hij zag, regel of eis,
  voorstel, "moet" of "kan"), daarna de woorden voor hetzelfde, wat hij niet kon bekijken, en één slotregel. De
  voorgestelde teksten zijn voorstellen: de definitieve tekst kiest een UX-expert.[^agent]
- **De maker verwerkt, en start voor de volgende ronde een nieuwe reviewer**, zoals bij de andere reviewers.[^agent]

## Hoe fase 7 hem gebruikte

1. **Ronde 1:** de reviewer is gebouwd en een controleur maakte 203 schermafbeeldingen van elk scherm dat fase 1 tot en
   met 6 raakten, in de demo.[^besluiten]
2. **Ronde 2:** vier reviews (samen 124 rijen "moet" en 82 "kan") en een gebruikerstest van de eerste start tot een
   gedeelde notitie. Een ordenaar voegde die met 27 opgespaarde punten samen tot de werklijst, met deel A (fouten), B
   (teksten en een woordenlijst), C (besluiten), D (buiten dit plan) en E (kan).[^besluiten]
3. **Ronde 3:** de bouwers verwerkten de werklijst: in 3a de server en de eerste appbouwer (eerste start, projecten, Mijn agent), in 3b de tweede (terugzetten, delen in een gesprek, Taken en Voor jou, de demo en de rest van de teksten).[^besluiten]
4. **Ronde 4:** vier nieuwe reviewers bekeken 215 nieuwe beelden en vonden nog 38 "moet"; die zijn in dezelfde fase
   verwerkt en daarna opnieuw bekeken.[^afwijkingen]

## Gevolgen

- **Sinds v3** toetst hij tegen het ontwerpsysteem in `design-system/` en de besluiten in `ui-v3.md`, en alleen waar die
  niets zeggen tegen `DESIGN.md`. De teksten van de app toetst hij als Engels; inhoud van de agent niet op taal.[^uiv3]
- De werklijst werd groter dan het bouwplan schatte (drie tot vier dagen): de reviewers bekeken elk scherm dat fase 1 tot
  en met 6 raakten, niet alleen de schermen van het delen.[^afwijkingen]
- Deel D (schermen die dit plan niet bouwde) en deel E (rijen "kan") zijn niet gedaan en wachten op een eigen
  ronde.[^afwijkingen]
- Het bestand van de reviewer is door de regie met `git add -f` vastgelegd, nadat de subagent dat geweigerd kreeg en de gebruiker er
  toestemming voor gaf.[^afwijkingen]

## Niet gekozen

- **De bestaande skill `design-spec-review` alleen:** die kijkt naar een diff in `apps/app`, niet naar schermen van
  `apps/bonzaiwork` en niet naar de teksten.[^agent]

[^uiv3]: `ui-v3.md`, V3-1, V3-2 en V3-6.
[^agent]: `ontwerp-teksten-review`, de kop en de stappen 1 tot en met 6.
[^bouwplan]: Bouwplan, fase 7 (doel en rondes).
[^besluiten]: Fase 7, besluiten van de regie, de alinea over ronde 1 en 2 en de tabel "Wie doet wat".
[^afwijkingen]: Afwijkingen, B32 en B33 (fase 7).
