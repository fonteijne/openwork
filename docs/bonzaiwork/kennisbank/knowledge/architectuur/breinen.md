---
type: System
title: "Breinen"
description: "Git-repo's met de kennis en werkwijzen van een team of persoon, gestart met een sjabloon; BonzaiWork werkt ze bij vóór een beurt en legt ze vast na een beurt, in code."
tags: [breinen, git, sjabloon]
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
  - id: delen
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
generated: {by: claude-fable-5-2, at: 2026-12-14T18:06:21.403Z}
status: draft
---
# Breinen

Een **project-brein** is een git-repo die BonzaiWork via SSH clonet in `~/BonzaiWork/<naam>`: de
gedeelde kennis en werkwijzen van een team, met `AGENTS.md` als ingang. Elke gebruiker heeft daarnaast
één **persoonlijk brein** dat in elk project meetelt, en kan in een chat lezen uit een ander brein op de
laptop.[^plan]

Een **nieuw** project-brein begint met het PARACODE-sjabloon uit fonteijne/project-brain-template, dat als
kopie in de app zit (`templates/project-brain/`).[^readme] Een **nieuw** persoonlijk brein, het brein van de
hoofdagent, begint met het sjabloon uit fonteijne/bonzaiwork-brain (`templates/personal-brain/`): `AGENTS.md`
als router, `SOUL.md`, `USER.md`, `_system/` en `HARNESS/`. De app haalt geen van beide op;
`scripts/pull-brain-template.ts` werkt de kopieën bij. Een lege repository inrichten met het sjabloon kan nog.
Een andere indeling kent de app niet, en ze controleert de vorm van de notities niet: een brein volgt OKF en
ICM niet meer ([Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md)). In een chat zoekt
`brein_zoeken` in een ander brein vanaf `_system/Index.md`, de inhoudsopgave van het
sjabloon.[^readme][^delen]

Het persoonlijke brein is **verplicht**: het ontstaat bij de eerste start, vóór het eerste project ([De BonzaiWork-app](ui-app.md)), de server weigert het los te koppelen
(`personal_required`) en een eerder losgekoppeld brein wordt niet hersteld. Het mag een eigen repository op afstand
hebben, maar hoeft niet. Een project-brein koppel je wel los; de map blijft dan een gewoon project
([Delen op verzoek](../besluiten/breinen/delen-op-verzoek.md)).[^delen]

Zet de gebruiker dromen aan (Instellingen → Agent → Dromen; standaard uit), dan droomt de agent elke nacht om
03:00: een routine in "Mijn agent" leest de chats van alle projecten sinds de vorige droom en stelt per wijziging
in `USER.md` of `SOUL.md` een kaart voor ([S4](../besluiten/breinen/dromen.md)).[^readme]

## Momenten

| Moment | Wat BonzaiWork doet |
|---|---|
| Project openen, en elke 5 min als het rustig is | `fetch`; bijwerken als de map schoon is |
| Vlak vóór elke beurt | project- en persoonlijk brein bijwerken (max. ~5 s wachten) |
| Alle chats in het brein stil, plus 15 s | vastleggen en versturen |
| Altijd | de AI mag geen git uitvoeren en niet in `.git/**` schrijven (engine-policy) |

Naar §2 van het plan.[^plan] Het einde van een beurt komt uit de eventstream van de engine
(`session.execution.*`), server-side, zodat ook routines en een gesloten venster meetellen.[^plan]

## Activiteit per brein

Een beurt hoort bij de workspace van de thuismap van de sessie, één keer ([Server-hooks](server-hooks.md)).
`brain-activity.ts` zoekt daarbij het brein: de workspace zelf als die een brein is, anders het dichtstbijzijnde
brein erboven. Een workspace in de map van een brein, zoals een werkmap in het persoonlijke brein, is dus
activiteit van dat brein.[^delen]

- Een brein is **stil** als zijn eigen workspace en elke workspace in zijn map stil zijn, ook in de engine zelf, en
  zo blijven. Een chat in een ander brein of project telt niet mee. Ziet het brein bij de stilte nog iets
  lopen, dan kijkt het later opnieuw; het wacht niet op een volgende beurt.
- Een beurt wordt in dat brein vastgelegd onder de **titel van de chat**; een beurt van een deeltaak onder die van
  de chat erboven.
- Schrijft een chat via de hulpmiddelen in het persoonlijke brein, dan hoort die vastlegging bij die chat en niet
  bij het project dat het eerst stil wordt. De hulpmiddelen zeggen niet welke chat ze aanroept; het zijn de
  chats die op dat moment liepen. Een wijziging vanuit Vandaag of aan een skill komt als "Eigen wijzigingen",
  zodra alles stil is.[^afwijkingen]

Een projectbrein legt nog per beurt vast en verstuurt, met zijn modi, conflicten en vertrouwen; een project is nog
geen map in het persoonlijke brein.

## Code

`packages/bonzaiwork-brains`: `git.ts` (meegeleverde git, systeem-ssh), `sync.ts` (wachtrij, mutex,
pull/commit/push, conflicten), `brain-activity.ts` (welk brein een beurt toebehoort en wanneer het stil is), `template.ts` (de sjablonen), `routes.ts`, `mcp.ts` (MCP "breinen") en
`secrets.ts`. `okf.ts` staat er nog, maar alleen voor de kennisbank van deze repo. De UI staat in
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
- [Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag](../besluiten/breinen/delen-op-verzoek.md) (besloten; de serverkant van fase 2 is gebouwd)
- [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](../besluiten/breinen/vervangen-zonder-schakelaar.md)
- [Modi per brein](../besluiten/breinen/modi-per-brein.md)
- [Vertrouwen per gebruiker](../besluiten/breinen/vertrouwen-per-gebruiker.md)
- [Een nieuw projectbrein begint met het PARACODE-sjabloon](../besluiten/breinen/projectbrein-sjabloon.md)
- [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](../besluiten/breinen/persoonlijk-brein-sjabloon.md)
- [Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md) (vervangen)
- [Voorkeuren alleen via een voorstelkaart](../besluiten/breinen/voorkeuren-via-kaart.md)
- [Skills komen uit de app](../besluiten/breinen/skills-uit-de-app.md)
- [BonzaiWork-onderdelen met versie en skills in drie lagen](../besluiten/breinen/bonzaiwork-onderdelen.md)

[^plan]: Breinenplan §1, §2, §3 en §3.3.
[^herzien]: Onderzoek persoonlijk brein §4.2.
[^readme]: README, beslissingen S1, S2, S3 en P1 en "Wat er staat".
[^harnas]: Plan BonzaiWork-onderdelen, fase 4 §4.1.
[^delen]: Plan delen op verzoek, §3a, §9 (V1 en V8) en §9a (A tot en met J).
[^afwijkingen]: Afwijkingen, B14, G11, G12 en G13.
