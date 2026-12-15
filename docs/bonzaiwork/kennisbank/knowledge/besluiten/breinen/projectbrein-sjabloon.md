---
type: Decision
title: "Een nieuw projectbrein begint met het PARACODE-sjabloon"
description: "Een lege repository die als gedeelde laag wordt gekoppeld krijgt het sjabloon uit fonteijne/project-brain-template, als kopie in de app; het persoonlijke brein heeft sinds S3 een eigen sjabloon."
tags: [breinen, sjabloon]
decision_id: readme/S2
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: breinen
    resource: ../../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
status: draft
generated: {by: claude-sonnet-5-5, at: 2026-12-15T02:28:21.655Z}
---
# Een nieuw projectbrein begint met het PARACODE-sjabloon

## Context

Een nieuw gedeeld brein kreeg tot de komst van delen op verzoek het teamsjabloon uit de app: `AGENTS.md` als ICM-ingang, `_meta/`,
`_templates/`, een OKF-bundel in `knowledge/` en `workflows/`.[^breinen] Voor gedeelde projectbreinen is
een eigen startpunt gemaakt, de privérepository fonteijne/project-brain-template.[^readme]

## Besluit

- Een lege repository die als gedeelde laag van een project wordt gekoppeld ("Van je team" of "Gedeelde laag
  toevoegen") begint met dat sjabloon, bestand voor bestand: één commit "Brein ingericht", die wordt verstuurd.
  "Deel als nieuw brein" bestaat niet meer. Een repository met inhoud maar zonder `_system/Registry.md` wordt
  geweigerd; een andere indeling kent de app niet.[^readme][^afwijkingen]
- De app haalt het sjabloon niet op: een kopie staat in `packages/bonzaiwork-brains/templates/project-brain/`
  en gaat mee in de build. Bijwerken doet een ontwikkelaar met `pnpm --filter @bonzaiwork/brains template:pull`.
  Een brein werkt nooit bij vanuit het sjabloon.[^readme]
- Het persoonlijke brein houdt zijn eigen sjabloon.[^readme] Sinds S3 is dat het sjabloon uit
  fonteijne/bonzaiwork-brain: [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](persoonlijk-brein-sjabloon.md).
- Het oude OKF/ICM-teamsjabloon en zijn schakelaar zijn weg, zonder overgang
  ([Delen op verzoek](delen-op-verzoek.md), V8 en §9a H).[^plan]

## Gevolgen

- Dat is het enige dat nu naar het team gaat; `/delen` komt in fase 5 ([Het projectmodel](../../architectuur/projectmodel.md)).
- Het sjabloon staat daarmee in deze openbare repository en in elke build.
- De eerste commit neemt ook de bestanden mee die geen Markdown zijn (`.gitkeep`, `.gitignore`,
  `.gitlab-ci.yml`, het Python-controlescript); daarna gaat alleen Markdown vanzelf mee.
- Een nieuw projectbrein heeft geen `knowledge/` en geen `workflows/`. De app controleert de vorm van de
  notities niet bij het vastleggen ([Kennis in OKF, acties in ICM](okf-en-icm.md) is vervangen).[^plan]
- Bestaande breinen veranderen niet: wat erin staat blijft leesbaar, ook een `knowledge/`.

## Niet gekozen

- Het sjabloon ophalen bij het inrichten: de repository is privé, dus elke gebruiker zou er toegang toe
  moeten hebben.
- Ophalen bij het bouwen: elke build-machine heeft dan toegang nodig, en het sjabloon gaat toch mee in de app.

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (S2).
[^breinen]: Breinenplan §6.1.
[^plan]: Plan delen op verzoek, §9 (V8) en §9a (F, H en J).
[^afwijkingen]: Afwijkingen, P8 en P9 (fase 3).
