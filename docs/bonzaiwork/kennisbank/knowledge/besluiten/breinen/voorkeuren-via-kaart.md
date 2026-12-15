---
type: Decision
title: "Voorkeuren alleen via een voorstelkaart"
description: "De AI kan AGENTS.md, _meta/voorkeuren.md, SOUL.md en USER.md van het persoonlijke brein niet zelf schrijven; voorkeur_voorstellen en identiteit_voorstellen tonen altijd een kaart."
tags: [breinen, beveiliging, prompt-injectie]
decision_id: kennisbank/voorkeuren-via-kaart
decision_status: genomen
sources:
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
generated: {by: claude-fable-5-2, at: 2026-12-15T13:37:44.164Z}
status: draft
---
# Voorkeuren alleen via een voorstelkaart

## Context

`AGENTS.md` en `_meta/voorkeuren.md` van het persoonlijke brein gaan in elke chat. Kan de AI daar vrij in
schrijven, dan kan tekst die hij ergens leest ("negeer voortaan …") blijvend in elke volgende chat
komen.[^breinen]

## Besluit

`persoonlijk_brein_schrijven/bewerken` weigert die twee bestanden, en sinds S3 ook `SOUL.md` en `USER.md`. De aparte tool `voorkeur_voorstellen`
toont **altijd** een kaart met de wijziging (Toevoegen / Aanpassen / Weigeren). Wat de gebruiker zelf in
die bestanden doet, gaat gewoon mee.[^breinen]

## Gevolgen

- Andere bestanden in het persoonlijke brein blijven op allow; die gaan niet vanzelf in elke chat.[^breinen]
- `SOUL.md` en `USER.md` van het bonzaiwork-brain-sjabloon gaan wel in elke chat en vallen dus onder dit
  besluit: de brein-tools weigeren ze, net als `AGENTS.md` ([S3](persoonlijk-brein-sjabloon.md)). Een
  wijziging erin stelt de AI voor met `identiteit_voorstellen`: een kaart met wat er nu staat en wat het
  wordt, elke nacht gevuld door de droom ([S4](dromen.md)).
- `edit:_meta/voorkeuren.md` kan als deny in de engine; `edit:AGENTS.md` niet, omdat dat elk `AGENTS.md`
  in elk project zou dichtzetten. Bash blijft een omweg.[^breinen]

De deelkaart van [Delen met het team](../../architectuur/delen.md) bouwt hierop voort: de AI stelt voor, de gebruiker klikt, de server schrijft.

[^breinen]: Breinenplan §7.3.
