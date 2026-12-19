---
type: Decision
title: "Updates toont van het brein alleen wat het team heeft, en \"van jou\" volgt uit het e-mailadres"
description: "Updates van een project toont de wijzigingen in het brein van het team, ook die van de gebruiker zelf; de eigen werkmap staat er niet in. De server zegt per wijziging of ze van de gebruiker is, op het e-mailadres, zonder dat adres door te geven. Onder een beurt in een project staat alleen nog de uitkomst van een deelactie."
tags: [breinen, delen, updates, ui]
decision_id: delen-op-verzoek/P43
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
  - id: turn
    resource: ../../../../../../apps/bonzaiwork/src/features/brain/turn-line.tsx
    title: "De regel onder een beurt"
generated: {by: claude-fable-5-2, at: 2026-12-16T02:54:20.553Z}
status: draft
---
# Updates toont van het brein alleen wat het team heeft, en "van jou" volgt uit het e-mailadres

## Context

Wat in een project ontstaat, is privé tot de gebruiker het deelt. Updates is wat er in het project met het team
gebeurde. Wijzigingen in de eigen werkmap horen daar niet bij, en wat de gebruiker zelf deelde, is ook iets wat het
team heeft.[^contract][^afwijkingen]

## Besluit

- **Updates toont van het brein alleen de geschiedenis van het team**: elke wijziging, ook een die niet via BonzaiWork
  kwam, met wie het deed, en die van de gebruiker zelf als "Jij deelde dit met het team". Een project zonder gedeelde
  laag heeft van het brein niets in Updates. Wat Updates verder toont (gesprekken, routines), blijft.[^contract][^afwijkingen]
- **"Van jou" bepaalt de server**: het e-mailadres van de wijziging is dat van de ingestelde auteur, zonder op
  hoofdletters te letten; zonder ingestelde auteur is niets van jou. Het adres zelf gaat niet naar de app. De app
  gebruikt dit overal waar "Jij" staat, ook in de geschiedenissen op het tabblad Brein, en "Terwijl je weg was"
  slaat het over.[^history]
- **De regel onder een beurt.** In een chat in een project staat onder een beurt alleen nog de uitkomst van een
  deelactie. In "Mijn agent" met een eigen repository blijft de regel over bewaren, zonder het woord "gedeeld".[^contract][^turn]

## Gevolgen

- Wie naar de repository van het team mag schrijven, kan een wijziging maken met het e-mailadres van de gebruiker;
  Updates toont die dan als "Jij …". Dat is een grens van git.[^afwijkingen]
- Eigen werk in een project staat in de eigen geschiedenis op het tabblad Brein, niet in Updates.

Zie [Het projectmodel](../../architectuur/projectmodel.md#geschiedenis-en-updates) en
[De BonzaiWork-app](../../architectuur/ui-app.md#geschiedenis-updates-en-de-regel-onder-een-beurt).

[^contract]: Contract van fase 6, U1 en C1.
[^afwijkingen]: Afwijkingen, P43 en G90 (fase 6).
[^history]: `team-history.ts`, `withMine`.
[^turn]: `turn-line.tsx` (`BrainTurnLine`) en `chat-view.tsx`.
