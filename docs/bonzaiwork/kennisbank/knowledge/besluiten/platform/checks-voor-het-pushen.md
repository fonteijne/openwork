---
type: Decision
title: "Vóór het pushen: de pipeline lokaal en een review op DRY, YAGNI en KISS"
description: "Niets gaat naar GitHub zonder dat de stappen van de pipeline hier geslaagd zijn; een hook houdt de push tot dan tegen. Code krijgt daarbij een review op DRY, YAGNI en KISS door een aparte subagent die alleen rapporteert."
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
    resource: ../../../../../../.claude/agents/principes-review.md
    title: "Subagent principes-review"
generated: {by: claude-code, at: 2026-12-14T12:06:31.285Z}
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
  de eerste versie niet nodig heeft) en KISS (de eenvoudigste vorm die werkt). De subagent
  `principes-review` doet die review tegen de scope van het plan.[^skill]
- **De reviewer beoordeelt, de maker verbetert.** De subagent wijzigt niets en geeft een rapport terug
  aan de agent die het werk deed. Die lost de bevindingen op en start voor de volgende ronde een nieuwe
  reviewer.[^skill]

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
- **Een skill die beoordeelt en ook oplost:** in de tweede ronde beoordeelt hij dan zijn eigen werk, en
  dat geeft minder goede verbeteringen.
- **Drie aparte reviewers, één per principe:** dezelfde werkwijze drie keer, met drie keer dezelfde diff en
  hetzelfde plan.

[^readme]: README, "CI" en "Vóór het pushen: de pipeline op je eigen machine".
[^prepush]: `prepush.ts`, de kop en `--gate`.
[^skill]: `principes-review`, de kop en de stappen 2 tot en met 4.
