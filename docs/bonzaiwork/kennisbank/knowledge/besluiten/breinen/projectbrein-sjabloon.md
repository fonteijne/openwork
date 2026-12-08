---
type: Decision
title: "Een nieuw projectbrein begint met het PARACODE-sjabloon"
description: "Een nieuw gedeeld projectbrein krijgt het sjabloon uit fonteijne/project-brain-template, als kopie in de app; het persoonlijke brein heeft sinds S3 een eigen sjabloon."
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
status: draft
generated: {by: claude-fable-5-1, at: 2026-12-08T17:36:47.413Z}
---
# Een nieuw projectbrein begint met het PARACODE-sjabloon

## Context

Een nieuw gedeeld brein kreeg het teamsjabloon uit de app: `AGENTS.md` als ICM-ingang, `_meta/`,
`_templates/`, een OKF-bundel in `knowledge/` en `workflows/`.[^breinen] Voor gedeelde projectbreinen is
een eigen startpunt gemaakt, de privérepository fonteijne/project-brain-template.[^readme]

## Besluit

- Een nieuw gedeeld projectbrein ("Inrichten" in een lege repository, of "Deel als nieuw brein") begint met
  dat sjabloon, bestand voor bestand.[^readme]
- De app haalt het sjabloon niet op: een kopie staat in `packages/bonzaiwork-brains/templates/project-brain/`
  en gaat mee in de build. Bijwerken doet een ontwikkelaar met `pnpm --filter @bonzaiwork/brains template:pull`.
  Een brein werkt nooit bij vanuit het sjabloon.[^readme]
- Het persoonlijke brein houdt zijn eigen sjabloon.[^readme] Sinds S3 is dat het sjabloon uit
  fonteijne/bonzaiwork-brain: [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](persoonlijk-brein-sjabloon.md).
- `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0` zet het oude OKF/ICM-teamsjabloon terug.[^readme]

## Gevolgen

- Het sjabloon staat daarmee in deze openbare repository en in elke build.
- De eerste commit neemt ook de bestanden mee die geen Markdown zijn (`.gitkeep`, `.gitignore`,
  `.gitlab-ci.yml`, het Python-controlescript); daarna gaat alleen Markdown vanzelf mee.
- Een nieuw projectbrein heeft geen `knowledge/`: de OKF-controles doen er niets, en "Brein inrichten",
  de nieuwsroutine en het wekelijks onderhoud gaan nog uit van `knowledge/`.
- Bestaande breinen veranderen niet vanzelf. Komt er een app-versie met een nieuwer sjabloon, dan toont
  BonzaiWork per bestuurd sjabloonbestand een kaart (Bijwerken, Toevoegen, Verschillen bekijken, Versie van
  BonzaiWork overnemen, Zo laten); elke opgehaalde sjablooncommit staat daarvoor met een vingerafdruk per bestand
  in `template-versions.json`, en de eerste commit van een brein noemt zijn inrichtversie.

## Niet gekozen

- Het sjabloon ophalen bij het inrichten: de repository is privé, dus elke gebruiker zou er toegang toe
  moeten hebben.
- Ophalen bij het bouwen: elke build-machine heeft dan toegang nodig, en het sjabloon gaat toch mee in de app.

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (S2).
[^breinen]: Breinenplan §6.1.
