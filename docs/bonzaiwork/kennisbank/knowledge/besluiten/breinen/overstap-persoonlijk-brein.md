---
type: Decision
title: "Een bestaand persoonlijk brein wordt een project; Mijn agent begint leeg"
description: "Een persoonlijk brein op het oude sjabloon wordt bij de eerste start automatisch een projectbrein met zijn geschiedenis; het nieuwe Mijn agent begint uit het bonzaiwork-brain-sjabloon, krijgt de taken en inbox en biedt Overnemen uit je vorige brein."
tags: [breinen, agent, sjabloon, overstap]
decision_id: readme/P2
decision_status: genomen
sources:
  - id: readme
    resource: ../../references/readme.md
    title: "BonzaiWork README"
  - id: plan
    resource: ../../references/brein-harnas-plan.md
    title: "Plan: BonzaiWork-onderdelen en het agent-brein"
generated: {by: claude-fable-5-1, at: 2026-12-08T19:52:55.000Z}
status: draft
---
# Een bestaand persoonlijk brein wordt een project; Mijn agent begint leeg

## Context

Sinds S3 begint een nieuw persoonlijk brein met het sjabloon uit `fonteijne/bonzaiwork-brain`, maar een bestaand
persoonlijk brein op het oude sjabloon (`AGENTS.md`, `_meta/voorkeuren.md`, ook een gekoppelde notitiemap) stapte
niet over. De release notes beschreven drie handmatige stappen (loskoppelen, een nieuwe agent maken, bestanden
kopiëren), met de waarschuwing dat uitgesloten mappen daarna open gaan en een privérepo stopt.[^plan]

## Besluit

- Bij de eerste start met het agent-sjabloon in gebruik wordt een `kind: "personal"`-brein dat geen PARACODE-brein
  is (geen `_system/Registry.md` en `HARNESS/MAP.md`) automatisch een projectbrein, één keer (`brains.json`:
  `harness.migratedAt`, `harness.previousPersonal`). Zelfde map, geschiedenis buiten de map, privérepo en uitgesloten
  mappen; niets wordt verwijderd. Zijn regels blijven die van een eigen map: alleen Markdown in de geschiedenis,
  uitsluitingen, geen vertrouwensstap voor eigen bestanden. De app hernoemt het project naar
  "<naam> (tot <datum>)".[^readme]
- Het nieuwe Mijn agent begint leeg uit het sjabloon ("Maak je agent"). Daarna verhuizen `taken.md` en `inbox.md`
  één keer uit het oude brein (in het oude blijft één regel waar ze heen gingen; de oude tekst staat in zijn
  geschiedenis), mag Mijn agent het oude brein lezen zonder te vragen, en biedt de pagina Agent de rij "Overnemen uit
  je vorige brein": een sessie met de agent "Agent" die voorkeuren als voorstelkaart, wie je bent als voorstel voor
  `USER.md`, en mensen en kennis als concepten overneemt. Eigen skills uit het oude brein neemt de gebruiker zelf
  over met "Overal gebruiken".[^readme]
- Een persoonlijk brein dat al PARACODE is, blijft wat het is. Met `BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0` of
  `BONZAIWORK_HARNESS=0` gebeurt er niets: het nieuwe Mijn agent zou dan weer het oude sjabloon krijgen.[^readme]

## Gevolgen

- De handmatige overstap uit de release notes vervalt; Loskoppelen blijft bestaan.
- Taken en inbox verhuizen in plaats van kopiëren: regels zonder eigenaar in een projectbrein tellen op Taken als
  teambacklog, dus een kopie stond dubbel. Andere afvinkregels in notities van het oude brein tellen daarna als
  backlog van dat project.
- De rondes van de agent en dromen volgen het nieuwe Mijn agent; hun rungeschiedenis begint opnieuw. Een open
  voorkeursvoorstel blijft staan tot het nieuwe Mijn agent er is.
- De eigen skills van het oude brein tellen niet meer in elk project tot ze bij Mijn agent staan.

## Niet gekozen

- Een knop die de overstap doet (fonteijne/openwork#45, gesloten): de overstap heeft geen keuze nodig en gebeurt
  nu bij de start, zonder synchronisatierisico (het oude brein wordt alleen anders geregistreerd).
- Kopiëren van taken en inbox in plaats van verhuizen: dubbel op Taken.
- De hernoeming op de server: de host kent geen projectnamen, die zijn van de app.

Zie [Breinen](../../architectuur/breinen.md) en [Een nieuw persoonlijk brein begint met het
bonzaiwork-brain-sjabloon](persoonlijk-brein-sjabloon.md).

[^readme]: README, "Genomen beslissingen" (P2).
[^plan]: Plan BonzaiWork-onderdelen, fase 4 §4.4.
