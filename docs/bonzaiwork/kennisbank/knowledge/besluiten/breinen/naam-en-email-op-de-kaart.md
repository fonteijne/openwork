---
type: Decision
title: "De naam en het e-mailadres staan op de kaart, zonder stille terugval"
description: "Delen vraagt een ingestelde naam en e-mailadres; de kaart toont ze en laat ze invullen. Een gok uit wat toevallig op de computer staat, bestaat niet."
tags: [breinen, delen, privacy, kaart]
decision_id: delen-op-verzoek/P27
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: fase7
    resource: ../../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: hooks
    resource: ../../../../../../packages/bonzaiwork-brains/src/server-hooks.ts
    title: "server-hooks.ts"
  - id: policy
    resource: ../../../../../../packages/bonzaiwork-policy/src/index.ts
    title: "@bonzaiwork/policy"
generated: {by: claude-fable-5-2, at: 2026-12-16T13:40:00.872Z}
status: draft
---
# De naam en het e-mailadres staan op de kaart, zonder stille terugval

## Context

Wat naar het team gaat, staat in de geschiedenis van het team met een naam en een e-mailadres. Het plan zei niet
welke. Zonder keuze valt een programma terug op wat toevallig op de computer is ingesteld, en dat kan een adres zijn
dat de gebruiker nooit aan collega's wilde laten zien.[^afwijkingen]

## Besluit

Delen gebruikt de naam en het e-mailadres die de gebruiker in BonzaiWork instelde. De kaart toont ze ("Als <naam>
(<adres>)") en laat ze invullen als ze ontbreken. Zonder naam of adres weigert de server het akkoord. Er is geen
terugval op de instellingen van de computer.[^afwijkingen]

## Gevolgen

- Wat de gebruiker op de kaart ziet, is wat het team ziet.
- Verandert de auteur na het tonen, dan hoort de versie van de kaart daar bij ([Wat op de kaart staat, is wat er gaat](kaart-toont-wat-er-gaat.md)).

## Sinds fase 7 (werkbesluit C6)

Vóór fase 7 vulde de server de naam en het e-mailadres toch nog in uit de instellingen van git op de computer als ze in
BonzaiWork ontbraken, wat dit besluit niet wilde. Sinds fase 7 geven `GET` en `PUT /bonzaiwork/brains/settings` geen
voorstel meer (het veld `suggested` is uit het antwoord) en leest de server die instellingen niet meer: zonder ingestelde auteur legt hij
vast als BonzaiWork zelf, en delen weigert (`author_missing`). De app vraagt naam en e-mailadres één keer, en keurt het
adres met dezelfde regel als de server (`isAuthorEmail` in `@bonzaiwork/policy`: iets voor en na één `@`, zonder
spaties). Het team ziet deze naam blijvend; een voorstel uit de computer is vaak niet de naam die iemand het team wil laten
zien. De gebruiker bevestigt dit bij het stoppunt van fase 7.[^fase7][^hooks][^policy]

## Niet gekozen

- **Een stille terugval op de git-instellingen van de computer:** er kan dan een naam of adres naar het team gaan
  dat de gebruiker niet zag.[^afwijkingen]
- **Een voorstel uit de computer, zichtbaar als "voorstel, nog niet bewaard"**, of de naam van een account voorstellen:
  het eerste liet de naam toch van de computer komen, het tweede kan niet, want er is geen account in de app.[^fase7]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P27 (fase 5) en P49 (fase 7).
[^fase7]: Fase 7, besluiten van de regie, C6, en werklijst, C6.
[^hooks]: `packages/bonzaiwork-brains/src/server-hooks.ts`, `author`.
[^policy]: `packages/bonzaiwork-policy/src/index.ts`, `isAuthorEmail`.
