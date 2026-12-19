---
type: System
title: "Persoonlijke agent"
description: "Taken, mail, beloftes en afspraken op Voor jou en Taken, elk met de eerste stap al gedaan; de agent leest en stelt voor, de gebruiker verstuurt. Taken staan op twee lagen: eigen in het persoonlijke brein, van het team in de gedeelde laag."
tags: [vandaag, voor-jou, agent, taken]
resource: ../../../../../packages/bonzaiwork-today
sources:
  - id: plan
    resource: ../references/persoonlijke-agent-plan.md
    title: Persoonlijke agent op Vandaag
  - id: uiv2
    resource: ../references/ui-v2.md
    title: "De nieuwe UI (v2)"
  - id: routes
    resource: ../references/ontbrekende-server-routes.md
    title: "Ontbrekende server-routes"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: fase6
    resource: ../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: fase7
    resource: ../references/frontend-contract.md
    title: "Frontend-contract, §7.5 (fase 7)"
  - id: scan
    resource: ../../../../../packages/bonzaiwork-today/src/scan.ts
    title: "De taakindex"
  - id: service
    resource: ../../../../../packages/bonzaiwork-today/src/service.ts
    title: "De dienst van Vandaag"
  - id: mcp
    resource: ../../../../../packages/bonzaiwork-today/src/mcp.ts
    title: "De hulpmiddelen van Vandaag"
  - id: tick
    resource: ../../../../../apps/bonzaiwork/src/features/tasks/tick.ts
    title: "De vijf seconden in de app"
generated: {by: claude-fable-5-2, at: 2026-12-16T21:30:52.006Z}
status: draft
---
# Persoonlijke agent

Vandaag toonde eerst alleen wat op je wacht van agents. De persoonlijke agent voegt toe wat op je wacht
van de wereld: taken, mail, afspraken en beloftes. Het doel is **uitvoeren omzetten in
beoordelen**: elk item komt binnen met de eerste stap al gedaan.[^plan]

Sinds de nieuwe UI heet Vandaag **Voor jou** (`#/`): daar staan de kaarten, "Start hier" en de taken voor vandaag.
De to-do's staan op **Taken** (`#/taken`). In de instellingen heet het "Agent (Voor jou en Taken)". De UI-code staat
in `apps/bonzaiwork/src/features/home/`, `tasks/` en `today/`.[^uiv2] Taken toont de open taken van de gebruiker met een
datum tot 30 dagen vooruit onder "Komt eraan", en de rest (zonder datum, of verder weg) in een eigen groep "Zonder datum of
later"; de server geeft die laatste mee als `unlisted` ([Server-hooks](server-hooks.md#taken-die-komt-eraan-niet-noemt)).[^routes][^fase7]

## Opbouw

- `packages/bonzaiwork-today` (server): een taakindex over de breinen, "Start hier", kaarten voor mail,
  beloftes en afspraken, en de tools en rondes van de agent. `./model` deelt de logica met de UI.
- Taken zijn Markdown-checkboxen in het persoonlijke brein en in de gedeelde laag van een project
  ([hieronder](#taken-op-twee-lagen)); de server indexeert ze zonder model. De mappen waar BonzaiWork kopieën bewaart, `_bewaard` en `Niet gedeeld`, slaat de index over (zonder op
  hoofdletters te letten), zodat taken uit zo'n kopie niet dubbel verschijnen ([Delen met het team](delen.md#kopieën-in-de-werkmap)).[^afwijkingen]
- Vandaag en de rondes van de agent werken van het persoonlijke brein uit. Dat brein is verplicht en ontstaat bij
  de eerste start. Vóór de eerste start, als de app de gebruiker nog niet doorlaat, is Vandaag leeg, zijn er nog
  geen rondes en wordt een gedachte parkeren geweigerd.
- Outlook-agenda en -mail lopen via een lokale koppeling, niet via de OpenWork-cloud.
- Alles staat uit tot de gebruiker het per onderdeel aanzet; `BONZAIWORK_TODAY=0` zet het voor een
  installatie uit.[^plan]

De koppeling met Microsoft 365 is alleen tegen een nagebouwde tegenhanger getest.[^plan]

## Taken op twee lagen

Een taak staat **eigen** of **van het team**, zoals de rest van een project ([Het projectmodel](projectmodel.md)).[^fase6]

| Laag | Waar | Wie het ziet |
|---|---|---|
| Eigen, Mijn agent | `taken.md` in de wortel van het persoonlijke brein | alleen de gebruiker |
| Eigen, een project | `10 Projects/<map>/taken.md` in de werkmap van het project | alleen de gebruiker |
| Van het team | `taken.md` in de wortel van het brein van het team (de gedeelde laag); het bestand ontstaat bij de eerste gedeelde taak | het hele team |

Elke regel met een vakje telt, ook buiten `taken.md`. De index leest het persoonlijke brein en de kloon van elke
gedeelde laag; de koppeling `_gedeeld` in een werkmap volgt hij niet, dus een taak van het team staat er één keer.[^scan]

**Laag en project.** De server geeft bij elke taak mee uit welke laag hij komt (`layer`: `own` of `shared`) en bij welk
project hij hoort (`projectId`; null is Mijn agent), met één regel (`placeOf` in `scan.ts`): een taak in de kloon is van
het team en hoort bij het project van die laag; een taak in het persoonlijke brein onder de map van een project (zonder
op hoofdletters te letten) is eigen en hoort bij dat project; elke andere eigen taak hoort bij Mijn agent. Een project is
een workspace direct in `10 Projects/` van het persoonlijke brein, met of zonder gedeelde laag.[^scan]

**Toevoegen** (`POST /bonzaiwork/today/todos`) zet een taak altijd in een eigen lijst: bij een project in de werkmap,
anders in de wortel van het persoonlijke brein; nooit in de kloon. De dialoog biedt Mijn agent en elk project aan dat
niet gearchiveerd is; een project zonder eigen lijst weigert de server. Iets nieuws rechtstreeks voor het team kan niet:
eerst eigen en dan delen, of `/delen`.[^service][^fase6]

**Afvinken en weer openzetten** (`POST …/todos/:todoId/done`):

- Een **eigen taak** gaat meteen: de server schrijft het vakje en legt het vast in het persoonlijke brein.
- Een **taak van het team** toont de app meteen in de nieuwe stand, met "Ongedaan maken", en pas na vijf seconden vraagt
  ze het de server ([De vijf seconden lopen in de app](../besluiten/breinen/vijf-seconden-in-de-app.md)). Eén functie
  (`useTick`) kiest tussen meteen en wachten; een taak waarvan de laag niet bekend is, wacht ook.[^tick]
- De server zet het vakje als actie zonder kaart ([Delen met het team](delen.md#acties-zonder-kaart)): hij zoekt in de
  tekst van het team **de hele regel** zoals de index hem las (tekst, eigenaar, datum en stand) en verandert alleen dat
  vakje. Staan er meer regels die helemaal gelijk zijn, dan telt hij alleen daartussen. Vindt hij de regel niet, of
  staat hij al zo, dan is de taak veranderd (`409 todo_changed`) en haalt de app de lijst opnieuw op.[^scan][^service]

Taken en Voor jou tonen de taken in twee groepen, "Eigen taken" en "Taken van het team".

## Een eigen taak delen

Bij een open eigen taak uit de lijst van een project met een gedeelde laag staat "Delen met het team". Zo gaat het
([Een eigen taak delen toont eerst de hele regel](../besluiten/breinen/eigen-taak-delen-met-voorvertoning.md)):[^service]

1. De app vraagt een voorvertoning (`GET /bonzaiwork/today/todos/:todoId/share`): de regel precies zoals hij bij het team
   komt, en een versie. De bevestiging toont die regel letterlijk, nooit afgekapt, en zegt dat hij uit de eigen lijst
   weggaat. Elke keer opnieuw gevraagd, nooit uit een cache.
2. Alleen de knop van de bevestiging deelt (`POST …/share` met `{version}`). De server maakt de regel opnieuw uit wat er
   op schijf staat; wijkt de versie af, dan gaat er niets (`todo_changed`).
3. De regel komt in `taken.md` van het team, tenzij precies die regel er al staat ("Taak gedeeld"). Daarna gaat hij uit de
   eigen lijst, alleen als hij daar nog precies zo staat.

**Wat geweigerd wordt**, bij de voorvertoning en opnieuw bij het delen: een taak die al van het team is (`not_own`), die
bij geen project hoort (`no_project`), een project zonder gedeelde laag (`no_layer`), een afgevinkte taak (`not_open`),
een taak die niet in `taken.md` van de werkmap staat (`not_in_list`), een taak langer dan 500 tekens (`refused_too_long`; `TODO_TEXT_MAX` in `@bonzaiwork/policy`),
en een regel met een plaatje, een ingesloten notitie of HTML (`NOT_A_PLAIN_LINE`, ook in `@bonzaiwork/policy`), of met twee namen of twee datums (`refused_content`). Ook een
geheim (`refused_secret`), een onzichtbaar teken (`refused_hidden_characters`), code voor Obsidian (`refused_content`), een pad dat de
padregel weigert (`refused_path`) of een te groot bestand (`refused_too_large`) weigert al de voorvertoning: ze vraagt de server wat het
delen zou weigeren, zonder te versturen (`checkToTeam`, G94). Staat er in de lijst van
het team een codeblok dat niet gesloten is, dan zou de regel daarin verdwijnen; dan gaat er niets (`refused_content`).

**De eigenaar** is die van de regel. Heeft de regel er geen, dan zet de server de eigen naam erbij uit de teamlijst
(`team.md`) van de gedeelde laag van dít project; staat de gebruiker daar niet in, dan komt er geen eigenaar bij.

## De AI en de taken

De hulpmiddelen van de MCP-server "vandaag" sturen niets naar het team
([De AI deelt niets zonder kaart](../besluiten/breinen/ai-deelt-niets-zonder-kaart.md)):[^mcp]

- **`taken_lijst`** geeft de open taken, per taak met `eigen` of `team`.
- **`taak_toevoegen`** zet een taak in een eigen lijst: in het genoemde project, anders in het project van de chat, anders
  in het persoonlijke brein. Het project van de chat komt uit wat de engine bij de aanroep meestuurt. Het antwoord zegt
  dat alleen de gebruiker de taak ziet en dat delen in de app gaat.
- **`taak_afvinken`** vinkt alleen een eigen taak af. Bij een taak van het team weigert het met de zin dat de gebruiker
  dat zelf in de app doet, dat de AI moet zeggen dat de taak klaar lijkt, en dat iets nieuws voor het team via `/delen`
  gaat.
- Een belofte die de gebruiker op een kaart aanneemt, komt ook in een eigen lijst, bij het genoemde project of in Mijn
  agent.[^service]

Een chat die bij een eigen taak van een project start (Start hier), noemt het pad van de taak ten opzichte van de
werkmap, waar de chat draait.[^service]

## Besluiten

- [Taken als Markdown-checkbox in de breinen](../besluiten/functies/taken-als-checkbox.md)
- [De agent kiest één taak](../besluiten/functies/agent-kiest-taak.md)
- [Alleen de gebruiker verstuurt](../besluiten/functies/alleen-gebruiker-verstuurt.md)
- [De vijf seconden bij een taak van het team lopen in de app](../besluiten/breinen/vijf-seconden-in-de-app.md)
- [Een eigen taak delen toont eerst de hele regel](../besluiten/breinen/eigen-taak-delen-met-voorvertoning.md)
- [De AI deelt niets zonder kaart](../besluiten/breinen/ai-deelt-niets-zonder-kaart.md)

[^plan]: Plan persoonlijke agent, status, §0, §1 en §7.
[^uiv2]: UI v2, "Schermen", "Waar oude functies naartoe zijn" en "Code".
[^fase7]: Frontend-contract §7.5, "Taken: eigen en van het team" (`unlisted`, fase 7).
[^routes]: Ontbrekende server-routes, "Taken".
[^afwijkingen]: Afwijkingen, G67 (fase 5).
[^fase6]: Contract van fase 6, T3, T4, T5 en A5.
[^scan]: `scan.ts`: `markdownFiles`, `placeOf`, `lineOf` en `withTodoDone`.
[^service]: `service.ts`: `add`, `setDone`, `shareLine`, `shareTodo`, `startFocus` en `acceptCommitment`.
[^mcp]: `mcp.ts`, `TODAY_TOOLS` en `callTodayTool`.
[^tick]: `apps/bonzaiwork/src/features/tasks/tick.ts`, `useTick`.
