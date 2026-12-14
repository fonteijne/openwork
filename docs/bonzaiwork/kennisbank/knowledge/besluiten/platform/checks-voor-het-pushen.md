---
type: Decision
title: "Vóór het pushen: de pipeline lokaal en een review op DRY, YAGNI en KISS"
description: "Niets gaat naar GitHub zonder dat de stappen van de pipeline hier geslaagd zijn; een hook houdt de push tot dan tegen. Code krijgt daarbij een review op DRY, YAGNI en KISS tegen de scope van het plan."
tags: [werkwijze, ci, kwaliteit]
decision_id: kennisbank/checks-voor-het-pushen
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: prepush
    resource: ../../../../../../scripts/bonzaiwork/prepush.ts
    title: "prepush.ts"
  - id: skill
    resource: ../../../../../../.claude/skills/principes-review/SKILL.md
    title: "Skill principes-review"
generated: {by: claude-fable-5-2, at: 2026-12-14T11:44:42.265Z}
status: draft
---
# Vóór het pushen: de pipeline lokaal en een review op DRY, YAGNI en KISS

## Context

De pipeline op GitHub kan door limieten niet draaien, en op een draft-PR draait hij nooit.[^readme] Wat
gepusht wordt, is dan door niets gecontroleerd. Tegelijk begint de bouw van delen op verzoek, een grote
wijziging waarbij veel oude code weg moet en weinig nieuws erbij mag.

## Besluit

- **Eerst de pipeline hier, dan pushen.** `bun scripts/bonzaiwork/prepush.ts` draait de stappen van
  `.github/workflows/bonzaiwork.yml` op de eigen machine. Het leest ze uit dat bestand; ze staan nergens
  een tweede keer.[^prepush]
- **Een hook dwingt het af.** In een Claude Code-sessie weigert een hook `git push` tot de commit die
  gepusht wordt geslaagd is. Een geslaagde run wordt per commit onthouden in de git-map, niet in de
  repo.[^prepush]
- **Code krijgt een review op drie principes:** DRY (dezelfde kennis op één plek), YAGNI (niet bouwen wat
  de eerste versie niet nodig heeft) en KISS (de eenvoudigste vorm die werkt). De skill `principes-review`
  doet die review tegen de scope van het plan.[^skill]

## Gevolgen

- Een wijziging die alleen documentatie raakt slaagt meteen, volgens dezelfde regel als de
  pipeline.[^readme]
- De verpakte Linux-build met smoketest draait alleen op Linux. Op een andere machine is de run dus
  minder dan de pipeline; het script zegt dat.[^prepush]
- De hook geldt voor Claude Code-sessies. Wie op een andere manier pusht, draait het script zelf.[^readme]
- De review is een oordeel van een model, geen vaste controle: hij houdt een push niet tegen.

## Niet gekozen

- **De stappen overnemen in een eigen script:** twee lijsten die uit elkaar gaan lopen.
- **De bestaande `pre-push`-hook van git aanpassen:** dat is een upstream-bestand en zou een patch zijn.
- **Drie aparte skills, één per principe:** dezelfde werkwijze drie keer, met drie keer dezelfde diff en
  hetzelfde plan.

[^readme]: README, "CI" en "Vóór het pushen: de pipeline op je eigen machine".
[^prepush]: `prepush.ts`, de kop en `--gate`.
[^skill]: `principes-review`, stappen 2 en 3.
