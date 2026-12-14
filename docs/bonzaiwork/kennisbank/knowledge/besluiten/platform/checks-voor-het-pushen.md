---
type: Decision
title: "Vóór het pushen: de pipeline lokaal, vertrouwelijkheid, en een review op DRY, YAGNI en KISS"
description: "Niets gaat naar GitHub zonder dat de stappen van de pipeline hier geslaagd zijn en een reviewer de push op vertrouwelijkheid heeft vrijgegeven; een hook houdt de push tot dan tegen. Code krijgt daarbij een review op DRY, YAGNI en KISS. Reviewers zijn subagents die alleen rapporteren."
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
  - id: vertrouwelijk
    resource: ../../../../../../.claude/agents/vertrouwelijkheid-review.md
    title: "Subagent vertrouwelijkheid-review"
generated: {by: claude-fable-5-2, at: 2026-12-14T12:42:00.977Z}
status: draft
---
# Vóór het pushen: de pipeline lokaal, vertrouwelijkheid, en een review op DRY, YAGNI en KISS

## Context

De pipeline op GitHub kan door limieten niet draaien, en op een draft-PR draait hij nooit.[^readme] Wat
gepusht wordt, is dan door niets gecontroleerd. Ook de controle op vertrouwelijkheid draaide daar, en de
repo is openbaar: een lek is niet terug te draaien. Tegelijk begint de bouw van delen op verzoek, een grote
wijziging waarbij veel oude code weg moet en weinig nieuws erbij mag.

## Besluit

- **Eerst de pipeline hier, dan pushen.** `bun scripts/bonzaiwork/prepush.ts` draait de stappen van
  `.github/workflows/bonzaiwork.yml` op de eigen machine. Het leest ze uit dat bestand; ze staan nergens
  een tweede keer.[^prepush]
- **Een reviewer geeft de push vrij op vertrouwelijkheid.** De subagent `vertrouwelijkheid-review`
  beoordeelt wat de push openbaar maakt tegen de regel in `AGENTS.md` en de bestaande regels van Warden,
  en geeft de push vrij als hij niets vindt. Zijn rapport noemt plaatsen, nooit de inhoud.[^vertrouwelijk]
- **Een hook dwingt beide af.** In een Claude Code-sessie weigert een hook `git push` tot de commit die
  gepusht wordt geslaagd en vrijgegeven is. Een geslaagde run wordt voor de inhoud van de commit onthouden in de git-map, niet
  in de repo.[^prepush]
- **Code krijgt een review op drie principes:** DRY (dezelfde kennis op één plek), YAGNI (niet bouwen wat
  de eerste versie niet nodig heeft) en KISS (de eenvoudigste vorm die werkt). De subagent
  `principes-review` doet die review tegen de scope van het plan.[^skill]
- **De reviewer beoordeelt, de maker verbetert.** De subagent wijzigt niets en geeft een rapport terug
  aan de agent die het werk deed. Die lost de bevindingen op en start voor de volgende ronde een nieuwe
  reviewer.[^skill]

## Gevolgen

- Hoe het script werkt en waar het minder doet dan de pipeline staat in de README.[^readme]
- De review op de drie principes is een oordeel van een model en houdt een push niet tegen. De vrijgave
  op vertrouwelijkheid is ook een oordeel van een model, maar wel een voorwaarde: daar is de schade niet
  te herstellen.
- `check-patches.mjs` faalt als onze wijziging aan een upstream-bestand op de branch veranderde en zijn rij
  in `PATCHES.md` niet. Een waarschuwing zou in de uitvoer van de pipeline niet gezien worden.[^readme]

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
[^vertrouwelijk]: `vertrouwelijkheid-review`, de stappen 1, 2 en 4.
