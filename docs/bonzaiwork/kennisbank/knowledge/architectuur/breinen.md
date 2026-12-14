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
generated: {by: claude-code, at: 2026-12-14T09:49:42.360Z}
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
afdwingt), `routes.ts`, `mcp.ts` (MCP "breinen") en `secrets.ts`. De UI staat in
`apps/bonzaiwork/src/features/brain/`.[^plan][^readme]

## De BonzaiWork-onderdelen en eigen skills

De commando's `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close`
en `/onthoud`, de skill `brein-mensen` en de agent "Agent" levert de app zelf uit `packages/bonzaiwork-harness`
(`harness.json` met versie en vingerafdruk per onderdeel), via de config-map van de engine in elk project. Een
brein krijgt er geen kopie van; elk commando volgt `HARNESS/vault/` van het brein waarin de sessie loopt.
`packages/bonzaiwork-brains/src/harness.ts` stelt die onderdelen samen met de eigen skills en commando's van Mijn
agent (`.opencode/skills/`, `.opencode/commands/`), die zo in elk project meetellen; bij dezelfde naam wint het
project, dan eigen, dan BonzaiWork. `BONZAIWORK_HARNESS=0` zet het geheel uit.[^herzien][^readme][^harnas]

## Besluiten

- [Synchronisatie is code, geen instructie](../besluiten/breinen/sync-is-code.md)
- [Git gaat mee in de app](../besluiten/breinen/git-meegeleverd.md)
- [Alleen SSH met de sleutels die er al zijn](../besluiten/breinen/alleen-ssh.md)
- [Per beurt vastleggen en versturen](../besluiten/breinen/per-beurt-vastleggen.md)
- [Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag](../besluiten/breinen/delen-op-verzoek.md) (besloten, nog niet gebouwd)
- [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](../besluiten/breinen/vervangen-zonder-schakelaar.md)
- [Modi per brein](../besluiten/breinen/modi-per-brein.md)
- [Vertrouwen per gebruiker](../besluiten/breinen/vertrouwen-per-gebruiker.md)
- [Een nieuw projectbrein begint met het PARACODE-sjabloon](../besluiten/breinen/projectbrein-sjabloon.md)
- [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](../besluiten/breinen/persoonlijk-brein-sjabloon.md)
- [Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md)
- [Voorkeuren alleen via een voorstelkaart](../besluiten/breinen/voorkeuren-via-kaart.md)
- [Skills komen uit de app](../besluiten/breinen/skills-uit-de-app.md)
- [BonzaiWork-onderdelen met versie en skills in drie lagen](../besluiten/breinen/bonzaiwork-onderdelen.md)

[^plan]: Breinenplan §1, §2, §3 en §3.3.
[^herzien]: Onderzoek persoonlijk brein §4.2.
[^readme]: README, beslissingen S1, S2, S3 en P1 en "Wat er staat".
[^harnas]: Plan BonzaiWork-onderdelen, fase 4 §4.1.
