---
type: System
title: "Breinen"
description: "Git-repo's met de kennis en werkwijzen van een persoon (het persoonlijke brein) of een team (een gedeelde laag die alleen ontvangt), gestart met een sjabloon; BonzaiWork synchroniseert ze in code."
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
  - id: werkwijze
    resource: ../../../../../packages/bonzaiwork-harness/harness.json
    title: "harness.json"
  - id: harnas
    resource: ../references/brein-harnas-plan.md
    title: "Plan: BonzaiWork-onderdelen en het agent-brein"
  - id: delen
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: contract
    resource: ../../../frontend-contract.md
    title: "Frontend-contract: werkwijzen van Mijn agent"
  - id: rootplan
    resource: ../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
generated: {by: claude-sonnet-5-5, at: 2026-12-18T21:30:35.590Z}
status: draft
---
# Breinen

Een **persoonlijk brein** heeft elke gebruiker: een git-repo in de map "Mijn agent", met `AGENTS.md` als
ingang. Elk **project** is een werkmap daarin. Het **brein van het team** is een git-repo die BonzaiWork via SSH
clonet als **gedeelde laag** van een project, in de map van de app, en alleen bijwerkt. Hoe dat zit staat in
[Het projectmodel](projectmodel.md). In een chat kun je ook lezen uit een ander brein op de laptop.[^plan][^delen]

Een **lege** repository die als gedeelde laag wordt gekoppeld begint met het PARACODE-sjabloon uit
fonteijne/project-brain-template, dat als kopie in de app zit (`templates/project-brain/`).[^readme] Een **nieuw** persoonlijk brein, het brein van de
hoofdagent, begint met het sjabloon uit fonteijne/bonzaiwork-brain (`templates/personal-brain/`): `AGENTS.md`
als router, `SOUL.md`, `USER.md`, `_system/` en `HARNESS/`. De app haalt geen van beide op;
`scripts/pull-brain-template.ts` werkt de kopieën bij. Een repository zonder `_system/Registry.md` die niet leeg is, wordt geweigerd. Een andere indeling kent de app niet, en ze controleert de vorm van de notities niet: een brein volgt OKF en
ICM niet meer ([Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md)). In een chat zoekt
`brein_zoeken` in een ander brein vanaf `_system/Index.md`, de inhoudsopgave van het
sjabloon.[^readme][^delen]

Het persoonlijke brein is **verplicht**: het ontstaat bij de eerste start, vóór het eerste project ([De BonzaiWork-app](ui-app.md)), de server weigert het los te koppelen
(`personal_required`) en een eerder losgekoppeld brein wordt niet hersteld. Het mag een eigen repository op afstand
hebben, maar hoeft niet. Een gedeelde laag haal je wel weg: de kloon gaat weg, het project en zijn werkmap
blijven ([Delen op verzoek](../besluiten/breinen/delen-op-verzoek.md)).[^delen]

Zet de gebruiker dromen aan (Instellingen → Agent → Dromen; standaard uit), dan droomt de agent elke nacht om
03:00: een routine in "Mijn agent" leest de chats van alle projecten sinds de vorige droom en stelt per wijziging
in `USER.md` of `SOUL.md` een kaart voor ([S4](../besluiten/breinen/dromen.md)).[^readme]

## Het projectmodel

Zie [Het projectmodel](projectmodel.md): een project als werkmap in het persoonlijke brein, de gedeelde laag, de
drie wegen en de mapnaam.

## Momenten

| Moment | Wat BonzaiWork doet |
|---|---|
| Project openen, en elke 5 min als het rustig is | `fetch`; bijwerken als de map schoon is |
| Vlak vóór elke beurt | de gedeelde laag en het persoonlijke brein bijwerken (max. ~5 s wachten) |
| Alle chats in het persoonlijke brein stil, plus 15 s | vastleggen, en versturen als het een repository op afstand heeft |
| Altijd | de AI mag geen git uitvoeren en niet in `.git/**` schrijven (engine-policy) |

Naar §2 van het plan.[^plan] Het einde van een beurt komt uit de eventstream van de engine
(`session.execution.*`), server-side, zodat ook routines en een gesloten venster meetellen.[^plan]

## Activiteit per brein

Een beurt hoort bij de workspace van de thuismap van de sessie, één keer ([Server-hooks](server-hooks.md)).
`brain-activity.ts` zoekt daarbij het brein: de workspace zelf als die een brein is, anders het dichtstbijzijnde
brein erboven. Een werkmap in het persoonlijke brein is dus activiteit van het persoonlijke brein. De activiteit
kent alleen dat brein: in een gedeelde laag draait geen chat.[^delen]

- Een brein is **stil** als zijn eigen workspace en elke workspace in zijn map stil zijn, ook in de engine zelf, en
  zo blijven. Een chat in een ander brein of project telt niet mee. Ziet het brein bij de stilte nog iets
  lopen, dan kijkt het later opnieuw; het wacht niet op een volgende beurt.
- Een beurt wordt in dat brein vastgelegd onder de **titel van de chat**; een beurt van een deeltaak onder die van
  de chat erboven.
- Schrijft een chat via de hulpmiddelen in het persoonlijke brein, dan hoort die vastlegging bij die chat en niet
  bij het project dat het eerst stil wordt. De hulpmiddelen zeggen niet welke chat ze aanroept; het zijn de
  chats die op dat moment liepen. Een wijziging vanuit Vandaag of aan een skill komt als "Eigen wijzigingen",
  zodra alles stil is.[^afwijkingen]

Het persoonlijke brein legt per beurt vast en handelt zijn eigen conflicten af. Een gedeelde laag niet: die
ontvangt alleen. Sinds fase 4 ziet een sessie de gedeelde laag in haar werkmap en krijgt ze er de tekst van het
team uit ([De contextlaag](projectmodel.md#de-contextlaag)). Naar het team gaat alleen iets met `/delen` ([Delen met het team](delen.md)). Taken, geschiedenis en Updates staan
op beide lagen (fase 6), en sinds fase 7 meldt de app wat is overgeslagen of bewaard.

## Code

`packages/bonzaiwork-brains`: `git.ts` (meegeleverde git, systeem-ssh), `sync.ts` (wachtrij, mutex,
pull/commit/push, conflicten; soort `personal` en soort `shared`, de gedeelde laag), `project-folder.ts` (de werkmap van een project), `brain-activity.ts` (welk brein een beurt toebehoort en wanneer het stil is), `context-layer.ts` en `trust.ts` (de koppeling `_gedeeld` en het filter op tekst), `template.ts` (de sjablonen), `routes.ts`, `mcp.ts` (MCP "breinen") en
`secrets.ts`. Voor een nieuwe projectchat in de root van My agent (voorstel, achter een vlag): `project-root.ts` (waar zo'n chat
draait, zijn sessieregels en zijn context) en `engine-scope.plugin.mjs` (de zoekbeperking, een plugin van de
engine).[^rootplan] `okf.ts` staat er nog, maar alleen voor de kennisbank van deze repo. De UI staat in
`apps/bonzaiwork/src/features/brain/`.[^plan][^readme]

## De BonzaiWork-onderdelen en eigen skills

De commando's `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close`
en `/onthoud` en `/delen` (`/share`), de skill `brein-mensen` en de agent "Agent" levert de app zelf uit `packages/bonzaiwork-harness`
(`harness.json` met versie en vingerafdruk per onderdeel), via de config-map van de engine in elk project. Een
brein krijgt er geen kopie van; elk commando volgt `HARNESS/vault/` van het brein waarin de sessie loopt.
`packages/bonzaiwork-brains/src/harness.ts` stelt die onderdelen samen met de eigen skills en commando's van Mijn
agent (`.opencode/skills/`, `.opencode/commands/`), die zo in elk project meetellen; bij dezelfde naam wint het
project, dan eigen, dan BonzaiWork. Ligt het persoonlijke brein in de thuismap, dan vindt de engine zijn `AGENTS.md`, skills en commando's zelf (de werkmap
ligt eronder), en geeft de app ze niet een tweede keer mee; ligt het daarbuiten, dan blijft het zoals het was.
`BONZAIWORK_HARNESS=0` zet het geheel uit.[^herzien][^readme][^harnas][^afwijkingen]

De commando's gaan uit van het projectmodel (harness 1.1.0 en later). Elk commando werkt in het persoonlijke brein, met de
`persoonlijk_brein_*`-hulpmiddelen, en volgt `AGENTS.md` en `HARNESS/vault/<naam>.md` daar. In een project is de map van
de chat de map van dat project in het persoonlijke brein (`10 Projects/<project>/`). `_gedeeld/` is het brein van het
team: daar leest de AI alleen, en naar het team gaat iets alleen met `/delen`. `/onthoud` legt vast in het persoonlijke
brein en schrijft niets in `_gedeeld/`.[^afwijkingen]

**Eigen commando's** (fase 8, G116). Een eigen commando neemt de naam van een meegeleverd commando niet over, in welke
letters ook, ook niet een tweede naam als `share`. Het gaat ook door dezelfde controle als tekst van het team
([Alleen tekst uit de gedeelde laag](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)): een shell-aanroep,
een verwijzing met `@`, `{file:…}` of `{env:…}` houdt het buiten. Wat dat niet doorstaat, geeft de server niet aan de
engine en staat niet in de lijst van werkwijzen (`ownRefused` in `harness.ts`). Zo kan een eigen commando `/delen` niet
vervangen. In de thuismap is het anders: daar laadt de engine de eigen commando's zelf, en wint een eigen commando
nog steeds van een meegeleverd commando met dezelfde naam (gemeten, probe C7). De lijst toont dan wat de engine doet:
het eigen commando staat erin, het meegeleverde met die naam niet.[^afwijkingen][^contract]

`/share` is een tweede naam van `/delen`: alleen `harness/commands/delen.md` staat op schijf, en het manifest
(`scripts/manifest.mjs`) geeft dezelfde tekst ook als `commands/share.md`, met een eigen regel in `harness.json`. Een
test eist dat beide gelijk zijn. Hoe `/delen` werkt: [Delen met het team](delen.md).[^afwijkingen]

**Harnas 1.2.0.** Elk commando en de skill `brein-mensen` hebben één beschrijving in gewone woorden, in de kop
(`description:`) van hun eigen bestand in de harness; de app toont die en heeft geen eigen tabel met beschrijvingen meer.
De nieuwe beschrijvingen zijn een nieuwe versie van het harnas, 1.2.0, met de vingerafdrukken van 1.1.0 ongewijzigd: een
kopie van 1.1.0 telt dus als ongewijzigd en krijgt de nieuwe versie aangeboden, niet als "aangepast door de gebruiker". Een
test bouwt de bestanden van 1.1.0 na en bewijst dat. De app geeft alleen een eigen Nederlandse naam aan wat geen gewoon
Nederlands woord heet ([Werkwijze](../begrippen/werkwijze.md)).[^werkwijze]

## De hulpmiddelen van het persoonlijke brein

De AI leest en schrijft in het persoonlijke brein met `persoonlijk_brein_lezen`, `_schrijven` en `_bewerken` (`mcp.ts`),
alleen Markdown. Het pad gaat door `brainPath` (`personal.ts`). Voor schrijven en bewerken geldt sinds fase 8
(G116):[^afwijkingen]

- **Niet in een map van de engine** (`.opencode`, `.claude`, `.agents`), op welke diepte ook en hoe het pad ook is
  geschreven (hoofdletters, een korte naam van Windows).
- **Niet in een instructiebestand** dat een engine laadt (`AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`), op welke diepte ook.
  Alleen de `AGENTS.md` in de wortel komt door dit pad; de hulpmiddelen weigeren hem daarna met een eigen zin, net als
  `_meta/voorkeuren.md`, `SOUL.md` en `USER.md`: die stelt de AI voor met `voorkeur_voorstellen` en `identiteit_voorstellen`.
- **Niet in een map `_gedeeld`**, op welke diepte ook, ook als die er nog niet is: een eigen map met die naam zou de
  koppeling naar het team in de weg staan, en `/delen` zou haar als teamkennis lezen.

Een map die de AI niet opent omdat de gebruiker haar uitsloot, bestaat niet meer: de AI kan elke map van Mijn agent openen en alles
wat daar staat komt in de geschiedenis ([Uitgesloten mappen zijn weggehaald](../besluiten/breinen/uitgesloten-mappen-weggehaald.md)).

Zo kan een chat geen commando, skill of instructie neerzetten die in elk project meetelt. **Wat blijft:**[^afwijkingen]

- Ligt het persoonlijke brein in de thuismap (de standaard), dan laadt de engine `.opencode/` van dat brein zelf. Een
  eigen commando met de naam van een meegeleverd commando wint daar nog ([hierboven](#de-bonzaiwork-onderdelen-en-eigen-skills)).
- Het **gewone schrijfhulpmiddel van de engine** en de shell kunnen nog in `.opencode/` en in een `AGENTS.md` van een
  werkmap schrijven (G56). Dat afsluiten sluit ook het maken van eigen werkwijzen in een gesprek af. De
  eigenaar besliste op 17 december 2026 dat dit voor de MVP een bekende grens blijft.
- Een naam met een letterteken dat op een ander lijkt, en een eigen skill met de naam van een commando, worden niet
  geweigerd.

Twee grenzen horen hierbij: [een blijvende instructie in de werkwijzen via tekst die de AI stuurt](../besluiten/breinen/werkwijzen-via-tekst-van-de-ai.md),
voor de MVP een bekende grens, en [code voor Obsidian die buiten BonzaiWork om bij het team komt](../besluiten/breinen/obsidian-code-buiten-bonzaiwork-om.md),
waarover nog niet beslist is.

## Besluiten

- [Synchronisatie is code, geen instructie](../besluiten/breinen/sync-is-code.md)
- [Git gaat mee in de app](../besluiten/breinen/git-meegeleverd.md)
- [Alleen SSH met de sleutels die er al zijn](../besluiten/breinen/alleen-ssh.md)
- [Per beurt vastleggen en versturen](../besluiten/breinen/per-beurt-vastleggen.md) (deels vervangen: geldt nog voor het persoonlijke brein)
- [Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag](../besluiten/breinen/delen-op-verzoek.md) (besloten; gebouwd t/m fase 7)
- [Delen met het team](delen.md) en [De lektoets](lektoets.md)
- [Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md), met sinds fase 8 de regel dat de AI niets uitvoert wat van het team komt
- [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](../besluiten/breinen/vervangen-zonder-schakelaar.md)
- [Modi per brein](../besluiten/breinen/modi-per-brein.md) (vervangen)
- [Een brein is altijd een eigen project](../besluiten/breinen/een-brein-een-eigen-project.md) (vervangen)
- [Een project staat in het persoonlijke brein, in precies één map](../besluiten/breinen/project-staat-in-het-persoonlijke-brein.md)
- [Het persoonlijke brein schrijft nooit naar het brein van het team, behalve via delen](../besluiten/breinen/persoonlijk-en-teambrein-schrijven-alleen-via-delen.md)
- [Uit de gedeelde laag laadt alleen tekst, dus er is geen vraag om vertrouwen meer](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)
- [Vertrouwen per gebruiker](../besluiten/breinen/vertrouwen-per-gebruiker.md) (vervangen)
- [Een nieuw projectbrein begint met het PARACODE-sjabloon](../besluiten/breinen/projectbrein-sjabloon.md)
- [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](../besluiten/breinen/persoonlijk-brein-sjabloon.md)
- [Kennis in OKF, acties in ICM](../besluiten/breinen/okf-en-icm.md) (vervangen)
- [Voorkeuren alleen via een voorstelkaart](../besluiten/breinen/voorkeuren-via-kaart.md)
- [Skills komen uit de app](../besluiten/breinen/skills-uit-de-app.md)
- [BonzaiWork-onderdelen met versie en skills in drie lagen](../besluiten/breinen/bonzaiwork-onderdelen.md)
- [Een nieuwe projectchat draait in de root van My agent](../besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorstel, achter een vlag)
- [De grenzen van een chat in de root](../besluiten/breinen/grenzen-van-een-chat-in-de-root.md) (voorstel, achter een vlag)

[^plan]: Breinenplan §1, §2, §3 en §3.3.
[^herzien]: Onderzoek persoonlijk brein §4.2.
[^readme]: README, beslissingen S1, S2, S3 en P1 en "Wat er staat".
[^werkwijze]: `packages/bonzaiwork-harness/harness.json` (versie 1.2.0) en `test/harness.test.ts`.
[^harnas]: Plan BonzaiWork-onderdelen, fase 4 §4.1.
[^delen]: Plan delen op verzoek, §3a, §9 (V1 en V8) en §9a (A tot en met J).
[^afwijkingen]: Afwijkingen, B14, G11, G12 en G13 (fase 2), P7 tot en met P11 en G25 tot en met G28 (fase 3), P20 (fase 4), G62 (fase 5) en G56, G116, G117 en G118 (fase 8).
[^contract]: Frontend-contract, bij `HarnessInfo` (fase 8, M1).
[^rootplan]: Plan van projectchats in de root, §3.2 tot en met §3.5.
