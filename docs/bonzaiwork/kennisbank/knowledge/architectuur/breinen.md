---
type: System
title: "Breinen"
description: "Git-repo's met gedeelde kennis (OKF) en werkwijzen (ICM); BonzaiWork werkt ze bij vóór een beurt en legt ze vast na een beurt, in code."
tags: [breinen, git, okf, icm]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: harnas
    resource: ../references/brein-harnas-plan.md
    title: "Plan: BonzaiWork-onderdelen en het agent-brein"
  - id: plan
    resource: ../references/project-breinen-plan.md
    title: "Project-breinen: implementatieplan"
  - id: herzien
    resource: ../references/persoonlijk-brein-herzien-onderzoek.md
    title: "Onderzoek: het persoonlijke brein herzien"
  - id: readme
    resource: ../references/readme.md
    title: BonzaiWork README
generated: {by: claude-fable-5-1, at: 2026-12-07T12:37:04.612Z}
status: draft
---
# Breinen

Een **project-brein** is een git-repo die BonzaiWork via SSH clonet in `~/BonzaiWork/<naam>`: de
gedeelde kennis en werkwijzen van een team. Wat het team weet staat als OKF-bundel in `knowledge/`, wat
het doet als ICM-werkwijzen in `workflows/`, met `AGENTS.md` als ingang. Elke gebruiker heeft daarnaast
één **persoonlijk brein** dat in elk project meetelt, en kan in een chat lezen uit een ander brein op de
laptop.[^plan]

Een **nieuw** project-brein begint niet meer met die structuur maar met het PARACODE-sjabloon uit
fonteijne/project-brain-template, dat als kopie in de app zit (`templates/project-brain/`); Mijn agent begint
met fonteijne/bonzaiwork-brain (`templates/agent-brain/`, met `SOUL.md` en `USER.md`). Per opgehaalde
sjablooncommit bewaart `template-versions.json` de vingerafdruk van elk bestuurd bestand, zodat een brein dat
achterloopt een kaart krijgt (Bijwerken, Toevoegen, Verschillen bekijken, Zo laten) en nooit stil bijwerkt.[^readme][^harnas]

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
pull/commit/push, conflicten), `paracode.ts` (de controle van een PARACODE-brein vóór een commit; `okf.ts` en
`icm.ts` voor oude breinen), `harness.ts` (de BonzaiWork-onderdelen in de config-map, verouderde
sjabloonbestanden en kopieën), `template.ts` (de twee sjablonen), `routes.ts`, `mcp.ts` (MCP "breinen",
met `gesprekken_lezen` voor Mijn agent) en `secrets.ts`. `packages/bonzaiwork-harness` bevat de onderdelen zelf. De UI staat in
`apps/bonzaiwork/src/features/brain/`.[^plan][^readme]

## De BonzaiWork-onderdelen

De commando's `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close`
en `/onthoud`, de skill `brein-mensen` en de agent "Agent" levert de app zelf, via de config-map van de engine
in elk project (junction per skill, kopie per commando en agent). Elk commando routeert naar `HARNESS/vault/`
van het brein. Een brein krijgt er geen kopie van. Daarnaast tellen een teamrepo ("Skills van je team",
alleen lezen) en de eigen skills in Mijn agent mee; bij dezelfde naam wint project, dan eigen, dan team, dan
BonzaiWork. `BONZAIWORK_HARNESS=0` zet het uit.[^herzien][^readme][^harnas]

## Besluiten

- [Synchronisatie is code, geen instructie](../besluiten/breinen/sync-is-code.md)
- [Git gaat mee in de app](../besluiten/breinen/git-meegeleverd.md)
- [Alleen SSH met de sleutels die er al zijn](../besluiten/breinen/alleen-ssh.md)
- [Per beurt vastleggen en versturen](../besluiten/breinen/per-beurt-vastleggen.md)
- [Modi per brein](../besluiten/breinen/modi-per-brein.md)
- [Vertrouwen per gebruiker](../besluiten/breinen/vertrouwen-per-gebruiker.md)
- [Een nieuw projectbrein begint met het PARACODE-sjabloon](../besluiten/breinen/projectbrein-sjabloon.md)
- [Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md)
- [Voorkeuren alleen via een voorstelkaart](../besluiten/breinen/voorkeuren-via-kaart.md)
- [Skills komen uit de app](../besluiten/breinen/skills-uit-de-app.md)
- [BonzaiWork-onderdelen met versie](../besluiten/breinen/bonzaiwork-onderdelen.md)
- [Mijn agent begint uit bonzaiwork-brain; een bestaand persoonlijk brein stapt vanzelf over](../besluiten/breinen/agent-brein-sjabloon.md)

[^plan]: Breinenplan §1, §2, §3 en §3.3.
[^herzien]: Onderzoek persoonlijk brein §4.2.
[^readme]: README, beslissingen S1, S2 en P1–P3 en "Wat er staat".
[^harnas]: Plan BonzaiWork-onderdelen, fase 3.
