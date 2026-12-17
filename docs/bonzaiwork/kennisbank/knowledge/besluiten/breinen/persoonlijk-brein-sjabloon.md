---
type: Decision
title: "Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon"
description: "Het brein van de hoofdagent (Mijn agent) krijgt bij het aanmaken het sjabloon uit fonteijne/bonzaiwork-brain, als kopie in de app; projectbreinen houden het PARACODE-sjabloon."
tags: [breinen, sjabloon, persoonlijk-brein]
decision_id: readme/S3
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
generated: {by: claude-fable-5-2, at: 2026-12-16T21:30:52.006Z}
status: draft
---
# Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon

## Context

Een nieuw persoonlijk brein ("Maak je agent") kreeg tot de komst van delen op verzoek het oude persoonlijke sjabloon uit de app: `AGENTS.md`
als ICM-ingang, `_meta/voorkeuren.md`, `_templates/`, een OKF-bundel in `knowledge/` en `workflows/`.[^breinen]
Voor het brein van de hoofdagent is een eigen startpunt gemaakt, de privérepository fonteijne/bonzaiwork-brain:
`AGENTS.md` als router, `SOUL.md` (wie de agent is), `USER.md` (wie de gebruiker is), `_system/Registry.md`,
`HARNESS/` en de mappen `00 Inbox/` tot `31 People/`. Die repository wordt vanuit BonzaiWork niet bijgewerkt;
hij is het startpunt bij het opzetten van een nieuwe agent.[^readme]

## Besluit

- Een nieuw persoonlijk brein begint met dat sjabloon, bestand voor bestand. Projectbreinen houden het
  PARACODE-sjabloon ([S2](projectbrein-sjabloon.md)).[^readme]
- Zoals bij S2 haalt de app niets op: een kopie staat in `packages/bonzaiwork-brains/templates/personal-brain/`
  en gaat mee in de build. Bijwerken doet een ontwikkelaar met
  `pnpm --filter @bonzaiwork/brains template:pull:personal`. Een brein werkt nooit bij vanuit het sjabloon, en
  BonzaiWork schrijft nooit naar die repository.[^readme]
- `SOUL.md` (wie de agent is) en `USER.md` (wie de gebruiker is) gaan mee in elke sessie, in elk project ook in
  een projectbrein: de persoonlijke instructies zijn `AGENTS.md` + `_meta/voorkeuren.md` + `SOUL.md` + `USER.md`,
  in die volgorde binnen 32 KiB, met erboven dat paden daarin paden in het persoonlijke brein zijn. Daarmee zijn
  het instructiebestanden: de AI past ze niet zelf aan ([Voorkeuren alleen via een voorstelkaart](voorkeuren-via-kaart.md)).
  Bijwerken gaat via een kaart, elke nacht voorgesteld door de droom ([S4](dromen.md)).[^readme]
- Een brein waarvan de `AGENTS.md` met de kop van de router begint ("AGENTS.md — …"), heet naar zijn map.
- **De kopie hier is in fase 8 aangepast, de repository van het sjabloon nog niet** (G110): de controle van het sjabloon slaat
  de bestanden van de app in een werkmap over (G27). `template:pull:personal` haalt de oude tekst terug, tot dezelfde
  wijziging in die repository is gedaan en de vastgelegde commit in `src/personal-brain-template.ts` opnieuw is gezet. Dat
  moet vóór de livegang gebeuren.[^afwijkingen]
- Het oude persoonlijke sjabloon en zijn schakelaar zijn weg, zonder overgang
  ([Delen op verzoek](delen-op-verzoek.md), V8 en §9a H). Ook met `BONZAIWORK_HARNESS=0` begint een nieuw
  persoonlijk brein met dit sjabloon.[^readme][^plan]

## Gevolgen

- Het sjabloon staat daarmee in deze openbare repository en in elke build.
- Een nieuw persoonlijk brein heeft geen `knowledge/` en geen `_meta/voorkeuren.md`: het voorkeurenbestand komt
  er bij de eerste geaccepteerde voorkeur. De app controleert de vorm van de notities niet
  ([Kennis in OKF, acties in ICM](okf-en-icm.md) is vervangen).[^plan]
- De geschiedenis van een persoonlijk brein blijft alleen Markdown: het controlescript staat in de map, niet in
  de geschiedenis.
- De `AGENTS.md`, `CLAUDE.md` en `SOUL.md` van het sjabloon spreken nog van een proefbrein in een grotere vault
  (`paracode-brain/`); ze gaan mee zoals ze in de repository staan.
- Bestaande persoonlijke breinen veranderen niet.
- Het persoonlijke brein is verplicht en ontstaat bij de eerste start, met dit sjabloon, vóór het eerste project; "Maak je agent" als
  keuze is vervangen door [Delen op verzoek](delen-op-verzoek.md) (V1).[^plan]

## Niet gekozen

- Het sjabloon ophalen bij het aanmaken van een agent: de repository is privé, dus elke gebruiker zou er toegang
  toe moeten hebben, en een nieuwe agent zou internet nodig hebben.
- Ophalen bij het bouwen: elke build-machine heeft dan toegang nodig, en het sjabloon gaat toch mee in de app.
- `SOUL.md` en `USER.md` alleen laten lezen als de router het zegt, zodat de agent `SOUL.md` zelf kan bijwerken:
  de identiteit moet in elke sessie staan, ook in een projectbrein, en een bestand dat in elke chat gaat mag de
  AI niet vrij schrijven.
- `SOUL.md` en `USER.md` in elke chat én vrij schrijfbaar voor de AI: tekst die de AI ergens leest, zou dan
  blijvend in elke chat kunnen komen.

Zie [Breinen](../../architectuur/breinen.md).

[^readme]: README, "Genomen beslissingen" (S3).
[^breinen]: Breinenplan §6.7.
[^plan]: Plan delen op verzoek, §3a, §9 (V1 en V8) en §9a (H).
[^afwijkingen]: Afwijkingen, G110 (fase 8).
