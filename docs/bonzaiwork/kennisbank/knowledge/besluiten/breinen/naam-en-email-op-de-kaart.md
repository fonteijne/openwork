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
generated: {by: claude-fable-5-2, at: 2026-12-15T13:37:44.164Z}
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

## Niet gekozen

- **Een stille terugval op de git-instellingen van de computer:** er kan dan een naam of adres naar het team gaan
  dat de gebruiker niet zag.[^afwijkingen]

Zie [Delen met het team](../../architectuur/delen.md).

[^afwijkingen]: Afwijkingen, P27 (fase 5).
