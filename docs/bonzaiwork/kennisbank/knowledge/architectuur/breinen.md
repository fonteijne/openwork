---
type: System
title: "Breinen"
description: "Git-repo's met gedeelde kennis (OKF) en werkwijzen (ICM); BonzaiWork werkt ze bij vóór een beurt en legt ze vast na een beurt, in code."
tags: [breinen, git, okf, icm]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: plan
    resource: ../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: herzien
    resource: ../references/persoonlijk-brein-herzien-onderzoek.md
    title: "Onderzoek: het persoonlijke brein herzien"
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
  - id: harnas
    resource: ../references/brein-harnas-plan.md
    title: "Plan: BonzaiWork-onderdelen en het agent-brein"
generated: {by: claude-fable-5-1, at: 2026-12-08T18:56:53.829Z}
status: draft
---
# Breinen

Een **project-brein** is een git-repo die BonzaiWork via SSH clonet in `~/BonzaiWork/<naam>`: de
gedeelde kennis en werkwijzen van een team. Wat het team weet staat als OKF-bundel in `knowledge/`, wat
het doet als ICM-werkwijzen in `workflows/`, met `AGENTS.md` als ingang. Elke gebruiker heeft daarnaast
één **persoonlijk brein** dat in elk project meetelt, en kan in een chat lezen uit een ander brein op de
laptop.[^plan]

Een **nieuw** project-brein begint niet meer met die structuur maar met het PARACODE-sjabloon uit
fonteijne/project-brain-template, dat als kopie in de app zit (`templates/project-brain/`).[^readme] Een
**nieuw** persoonlijk brein, het brein van de hoofdagent, begint met het sjabloon uit
fonteijne/bonzaiwork-brain (`templates/personal-brain/`): `AGENTS.md` als router, `SOUL.md`, `USER.md`,
`_system/` en `HARNESS/`. De app haalt geen van beide op; `scripts/pull-brain-template.ts` werkt de kopieën
bij.[^readme]

Een **bestaand** persoonlijk brein op het oude sjabloon wordt bij de eerste start met het agent-sjabloon in gebruik
een gewoon projectbrein ("<naam> (tot <datum>)"): zelfde map, geschiedenis buiten de map, privérepo en uitgesloten
mappen, met de regels van een eigen map (alleen Markdown, geen vertrouwensstap). Het nieuwe Mijn agent begint leeg
uit het sjabloon, krijgt `taken.md` en `inbox.md` van het oude brein (verhuisd, één keer) en mag het oude brein
lezen; de pagina Agent biedt "Overnemen uit je vorige brein". Blijft uit met `BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0`
([P2](../besluiten/breinen/overstap-persoonlijk-brein.md)).[^readme]

Een bestaand brein verandert niet vanzelf mee. Elke opgehaalde sjablooncommit staat met een vingerafdruk per
bestuurd bestand (`AGENTS.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `HARNESS/**`, `_system/Registry.md`,
`_system/templates/*`) in `template-versions.json`, en de eerste commit van een brein noemt zijn inrichtversie
("Sjabloon: <naam>@<commit>"). Is het sjabloon in de app nieuwer, dan staat op Instellingen › Brein en op Agent een
kaart per bestand: Bijwerken of Toevoegen (één commit), of bij een door het team aangepast bestand Verschillen
bekijken, Versie van BonzaiWork overnemen of Zo laten. Niets wordt stil bijgewerkt; notities raakt het niet.[^readme]

Zet de gebruiker dromen aan (Instellingen → Agent → Dromen; standaard uit), dan droomt de agent elke nacht om
03:00: een routine in "Mijn agent" leest de chats van alle projecten sinds de vorige droom en stelt per wijziging
in `USER.md` of `SOUL.md` een kaart voor ([S4](../besluiten/breinen/dromen.md)).[^readme]

## Momenten

| Moment | Wat BonzaiWork doet |
|---|---|
| Project openen, en elke 5 min als het rustig is | `fetch`; bijwerken als de map schoon is |
| Vlak vóór elke beurt | project- en persoonlijk brein bijwerken (max. ~5 s wachten) |
| Alle chats in het project stil, plus 15 s | vastleggen en versturen |
| Altijd | de AI mag geen git uitvoeren en niet in `.git/**` schrijven (engine-policy) |

Naar §2 van het plan.[^plan] Het einde van een beurt komt uit de eventstream van de engine
(`session.execution.*`), server-side, zodat ook routines en een gesloten venster meetellen.[^plan]

## Code

`packages/bonzaiwork-brains`: `git.ts` (meegeleverde git, systeem-ssh), `sync.ts` (wachtrij, mutex,
pull/commit/push, conflicten), `okf.ts` en `icm.ts` (wat BonzaiWork vóór een commit en bij een run zelf
afdwingt in een oud brein), `paracode.ts` (het schema van `_system/Registry.md` vóór een commit in een
PARACODE-brein, als waarschuwing), `harness.ts` en `template-versions.json` (sjabloonversies en de
verouderd-kaart), `routes.ts`, `mcp.ts` (MCP "breinen") en `secrets.ts`. De UI staat in
`apps/bonzaiwork/src/features/brain/`.[^plan][^readme]

## De BonzaiWork-onderdelen en eigen skills

De commando's `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close`
en `/onthoud`, de skill `brein-mensen` en de agent "Agent" levert de app zelf uit `packages/bonzaiwork-harness`
(`harness.json` met versie en vingerafdruk per onderdeel), via de config-map van de engine in elk project. Een
brein krijgt er geen kopie van; elk commando volgt `HARNESS/vault/` van het brein waarin de sessie loopt.
`packages/bonzaiwork-brains/src/harness.ts` stelt die onderdelen samen met de eigen skills en commando's van Mijn
agent (`.opencode/skills/`, `.opencode/commands/`), die zo in elk project meetellen, en met de **teamrepo**: één
alleen-lezen repository met `harness.json`, `skills/`, `commands/` en `agents/` die de gebruiker bij Instellingen →
Breinen koppelt ("Skills van je team"), gekloond naar `<state>/harness-repo/` als `BrainSync` zonder workspace en
elke tien minuten opgehaald; onderdelen die iets kunnen uitvoeren wachten op Toestaan. Bij dezelfde naam wint het
project, dan eigen, dan team, dan BonzaiWork. Een projectbrein met een oude kopie van zo'n onderdeel (stempel
`harness: <naam>@<versie>`) krijgt die op de verouderd-kaart met Bijwerken of Uit het project halen.
`BONZAIWORK_HARNESS=0` zet het geheel uit.[^herzien][^readme][^harnas]

## Besluiten

- [Synchronisatie is code, geen instructie](../besluiten/breinen/sync-is-code.md)
- [Git gaat mee in de app](../besluiten/breinen/git-meegeleverd.md)
- [Alleen SSH met de sleutels die er al zijn](../besluiten/breinen/alleen-ssh.md)
- [Per beurt vastleggen en versturen](../besluiten/breinen/per-beurt-vastleggen.md)
- [Modi per brein](../besluiten/breinen/modi-per-brein.md)
- [Vertrouwen per gebruiker](../besluiten/breinen/vertrouwen-per-gebruiker.md)
- [Een nieuw projectbrein begint met het PARACODE-sjabloon](../besluiten/breinen/projectbrein-sjabloon.md)
- [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](../besluiten/breinen/persoonlijk-brein-sjabloon.md)
- [Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md)
- [Voorkeuren alleen via een voorstelkaart](../besluiten/breinen/voorkeuren-via-kaart.md)
- [Skills komen uit de app](../besluiten/breinen/skills-uit-de-app.md)
- [BonzaiWork-onderdelen met versie en skills in drie lagen](../besluiten/breinen/bonzaiwork-onderdelen.md)
- [Een bestaand persoonlijk brein wordt een project](../besluiten/breinen/overstap-persoonlijk-brein.md)

[^plan]: Breinenplan §1, §2, §3 en §3.3.
[^herzien]: Onderzoek persoonlijk brein §4.2.
[^readme]: README, beslissingen S1, S2, S3, P1 en P2 en "Wat er staat".
[^harnas]: Plan BonzaiWork-onderdelen, fase 4 §4.1.
