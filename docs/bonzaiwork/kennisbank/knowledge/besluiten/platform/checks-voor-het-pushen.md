---
type: Decision
title: "Vóór het pushen: de pipeline lokaal, een pre-push-hook van git voor vertrouwelijkheid, en een review op DRY, YAGNI en KISS"
description: "Niets gaat naar GitHub zonder dat de pipeline hier geslaagd is en een pre-push-hook van git de push op vertrouwelijkheid heeft laten beoordelen; zonder geldig oordeel geen push. Code krijgt daarbij een review op DRY, YAGNI en KISS. Reviewers zijn subagents die alleen rapporteren."
tags: [werkwijze, ci, kwaliteit, vertrouwelijkheid]
decision_id: kennisbank/checks-voor-het-pushen
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: prepush
    resource: ../../../../../../scripts/bonzaiwork/prepush.ts
    title: "prepush.ts"
  - id: hook
    resource: ../../../../../../scripts/bonzaiwork/git-hooks/pre-push
    title: "De pre-push-hook van git"
  - id: aanzetten
    resource: ../../../../../../scripts/bonzaiwork/git-hooks/aanzetten.sh
    title: "aanzetten.sh"
  - id: skill
    resource: ../../../../../../.claude/agents/principes-review.md
    title: "Subagent principes-review"
  - id: vertrouwelijk
    resource: ../../../../../../.claude/agents/vertrouwelijkheid-review.md
    title: "Subagent vertrouwelijkheid-review"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Plan delen op verzoek"
  - id: bouwplan
    resource: ../../../../to-do/delen-op-verzoek-bouwplan.md
    title: "Bouwplan delen op verzoek"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Afwijkingen tijdens de bouw van delen op verzoek"
generated: {by: claude-opus-5-5, at: 2026-12-18T15:18:27.295Z}
status: draft
---
# Vóór het pushen: de pipeline lokaal, een pre-push-hook van git voor vertrouwelijkheid, en een review op DRY, YAGNI en KISS

## Context

De pipeline op GitHub kan door limieten niet draaien, en op een draft-PR draait hij nooit.[^readme] Wat
gepusht wordt, is dan door niets gecontroleerd. Ook de controle op vertrouwelijkheid draaide daar, en de
repo is openbaar: een lek is niet terug te draaien. Tegelijk begint de bouw van delen op verzoek, een grote
wijziging waarbij veel oude code weg moet en weinig nieuws erbij mag.

Eerst gaf een reviewer de push vrij met een markering in de git-map, en een hook van Claude Code hield
`git push` tegen tot die er was. Op 14 december 2026 bleek dat vast te lopen: de permissielaag van een
sessie weigerde een reviewer soms zijn vrijgave, en dan stond de push vast.[^plan][^afwijkingen]

## Besluit

Sinds 14 december 2026 geldt:

- **Eerst de pipeline hier, dan pushen.** Ongewijzigd: `bun scripts/bonzaiwork/prepush.ts` draait de stappen
  van `.github/workflows/bonzaiwork.yml` op de eigen machine. Het leest ze uit dat bestand; ze staan nergens
  een tweede keer. Een geslaagde run wordt per inhoud van de commit onthouden in de git-map, niet in de
  repo.[^prepush]
- **De controle vóór de push doet een pre-push-hook van git zelf.** Git dwingt hem af, dus elke push gaat
  erlangs: uit een sessie, uit een script of met de hand. De hook controleert het record van de pipeline en
  laat de branchnaam, de commitberichten, de toegevoegde regels, de bestandsnamen en de toegevoegde
  afbeeldingen in één aanroep beoordelen op vertrouwelijkheid.[^hook][^prepush]
- **Geen geldig oordeel betekent geen push.** De hook faalt dicht. Zijn uitvoer noemt alleen plaatsen, nooit
  de inhoud.[^prepush]
- **De hook staat aan per clone.** `aanzetten.sh` kopieert hem naar de git-map en zet `core.hooksPath`
  daarheen. Een sessie doet dat bij de start; wie zonder sessie werkt, doet het één keer zelf.[^aanzetten]
- **De terugval is de gebruiker.** Weigert de hook en weet de gebruiker zeker dat de push mag, dan geeft hij
  zelf vrij met `git push --no-verify`. Een agent doet dat alleen op zijn uitdrukkelijke verzoek.[^readme]
- **De reviewer `vertrouwelijkheid-review` blijft voor wat de hook niet ziet:** de PR-titel en de PR-tekst.
  Hij geeft niets meer vrij; er is geen markering meer die een agent zet. Zijn rapport noemt plaatsen, nooit
  de inhoud.[^vertrouwelijk]
- **Code krijgt een review op drie principes:** DRY (dezelfde kennis op één plek), YAGNI (niet bouwen wat
  de eerste versie niet nodig heeft) en KISS (de eenvoudigste vorm die werkt). De subagent
  `principes-review` doet die review tegen de scope van het plan.[^skill]
- **De reviewer beoordeelt, de maker verbetert.** De subagent wijzigt niets en geeft een rapport terug
  aan de agent die het werk deed. Die lost de bevindingen op en start voor de volgende ronde een nieuwe
  reviewer.[^skill]
- **De reviewers draaien op Sonnet, met gemiddelde inspanning.** Elk bestand in `.claude/agents/` zet in zijn kop
  `model: sonnet` en `effort: medium`, ook de agents van de lektoets en de gebruikerstest. Zonder die regels kreeg een
  reviewer het model van de sessie die hem startte. Zo draait alleen de regie op het zwaarste model; besloten door de
  eigenaar op 18 december 2026.[^skill][^vertrouwelijk]
- **Voor schermen en teksten is er een eigen reviewer**, `ontwerp-teksten-review`, die schermafbeeldingen beoordeelt. Hij
  hoort bij fase 7 en wijzigt niets ([Een eigen reviewer voor ontwerp en teksten](ontwerp-teksten-review.md)).

## Gevolgen

- Hoe het script en de hook werken en waar ze minder doen dan de pipeline staat in de README.[^readme]
- Elke push kost een modelaanroep: gemeten 1 à 2 dollarcent bij een kleine push en ongeveer 33 dollarcent
  bij 2.000 toegevoegde regels, in enkele seconden.[^readme]
- De beoordeling is soms te streng en weigert dan onterecht. Dan beslist de gebruiker met
  `--no-verify`.[^readme]
- De controle vangt vergissingen van iemand die te goeder trouw pusht; ze is geen slot. Wie haar wil
  omzeilen heeft `--no-verify`, en een ongebruikelijke lokale instelling van git kan het materiaal nog
  veranderen. Na vier reviewrondes is het zoeken naar zeldzamere wegen gestopt.[^readme][^afwijkingen]
- Elke commit in een push wordt apart beoordeeld, en er is een grens aan de grootte van één beoordeling:
  een grote push of het terugmergen van `nightly` kan daarboven komen en wordt dan geweigerd.[^afwijkingen]
- Meer dan één ref tegelijk pushen wordt geweigerd.[^prepush]
- Namen en adressen van auteur en committer worden niet beoordeeld.[^prepush]
- `--no-verify` slaat ook de controle op het pipeline-record over, niet alleen de beoordeling.[^readme]
- De pipeline draait op Linux. Op een Mac slaagt hij sinds 18 december 2026 ook, zonder de verpakte
  Linux-build. Vier tests van `@bonzaiwork/brains` worden daar overgeslagen, met de reden in de uitvoer: drie
  hebben een schijf nodig die hoofdletters onderscheidt (met `TMPDIR` op zo'n volume draaien ze), en B6 een git
  die een naam in NFD houdt. De vijftien fouten van daarvoor kwamen door de sshd en `ssh-keyscan` van OpenSSH
  10.5, APFS, git op macOS, een fout van JavaScriptCore in Bun (ook op Linux), Bun 1.3.14 op macOS, en tests
  die uitgingen van een toetsenbord zonder ⌘.[^afwijkingen]
- De regels komen uit de checkout die pusht; een checkout zonder de controle laat de hook weigeren.[^hook]
- De review op de drie principes is een oordeel van een model en houdt een push niet tegen. De beoordeling
  op vertrouwelijkheid is ook een oordeel van een model, maar wel een voorwaarde: daar is de schade niet
  te herstellen.
- `check-patches.mjs` faalt als onze wijziging aan een upstream-bestand op de branch veranderde en zijn rij
  in `PATCHES.md` niet. Een waarschuwing zou in de uitvoer van de pipeline niet gezien worden.[^readme]

## Niet gekozen

- **Een markering die een reviewer zet, met een Claude-hook die `git push` tegenhoudt.** Dit was het
  besluit; het is vervangen om de reden hierboven, en omdat die hook `git push` alleen in een sessie
  zag.[^afwijkingen]
- **Een hook van het type agent:** gemeten. Hij laat een push door bij een timeout of zonder oordeel, en
  mist `git -C … push`, `sh -c` en scripts.[^bouwplan][^afwijkingen]
- **De bestaande `.githooks/pre-push` van upstream aanpassen:** dat is een upstream-bestand. We zetten een
  eigen hook ernaast via `core.hooksPath`, wat de upstream-hooks van `pnpm hooks:install` in die clone
  vervangt.[^aanzetten]
- **De stappen overnemen in een eigen script:** twee lijsten die uit elkaar gaan lopen.
- **Een skill die beoordeelt en ook oplost:** in de tweede ronde beoordeelt hij dan zijn eigen werk, en
  dat geeft minder goede verbeteringen.
- **Drie aparte reviewers, één per principe:** dezelfde werkwijze drie keer, met drie keer dezelfde diff en
  hetzelfde plan.

[^readme]: README, "CI" en "Vóór het pushen: de pipeline op je eigen machine".
[^prepush]: `prepush.ts`, de kop en de modus `--pre-push`.
[^hook]: `git-hooks/pre-push`: weigert zonder `prepush.ts --pre-push` in de checkout die pusht.
[^aanzetten]: `git-hooks/aanzetten.sh`: kopie in de git-map en `core.hooksPath`.
[^skill]: `principes-review`, de kop en de stappen 2 tot en met 4.
[^vertrouwelijk]: `vertrouwelijkheid-review`, de kop en "Wat je bekijkt".
[^plan]: Plan delen op verzoek, §9d, rij F1.
[^bouwplan]: Bouwplan delen op verzoek, §4 ("Wat fase 0 opleverde", rij 1).
[^afwijkingen]: Afwijkingen, B1, B2, B11, G8 en G123.
