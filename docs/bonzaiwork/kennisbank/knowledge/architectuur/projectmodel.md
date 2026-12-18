---
type: System
title: "Het projectmodel"
description: "Een project is een werkmap in het persoonlijke brein, met een hubnotitie en AGENTS.md; het brein van het team komt erbij als gedeelde laag die alleen ontvangt. Gebouwd t/m fase 6: de contextlaag met alleen tekst, delen met /delen, en taken, geschiedenis en Updates op beide lagen."
tags: [breinen, projecten, git, delen]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: fase7
    resource: ../references/frontend-contract.md
    title: "Frontend-contract, §7.5 (fase 7)"
  - id: plan
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: metingen
    resource: ../../../to-do/delen-op-verzoek-metingen.md
    title: "Delen op verzoek: metingen voor het omgekeerde model"
  - id: fase6
    resource: ../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: history
    resource: ../../../../../packages/bonzaiwork-brains/src/team-history.ts
    title: "De geschiedenissen en het terugzetten"
  - id: rootplan
    resource: ../../../specs/project-chat-root/plan.md
    title: "Projectchats starten in de root van My agent: plan"
status: draft
generated: {by: claude-sonnet-5-5, at: 2026-12-18T21:30:35.590Z}
---
# Het projectmodel

Een **project** is een werkmap in het persoonlijke brein: `<Mijn agent>/10 Projects/<map>/`. Daar draaien de
sessies en daar komt alles wat ze maken, dus alles is vanzelf privé en heeft geschiedenis in het persoonlijke
brein. Het project blijft een workspace ([Project is een workspace](../besluiten/platform/project-is-workspace.md)),
dus een key per project kan nog. De workspace staat op dat pad; een map kiezen kan niet meer.[^plan] Met de vlag
`bonzaiworkRootChats` (uit; een voorstel) draait een nieuwe chat van een project in de root van Mijn agent en blijft hij van het
project ([besluit](../besluiten/breinen/chat-draait-in-de-root-van-my-agent.md)).[^rootplan]

Wat het team deelt, het brein van het team, is een aparte **gedeelde laag**. Dit is de stand na fase 6 van het
bouwplan.[^plan]

## Wat er in de werkmap staat

De server maakt de werkmap (`project-folder.ts`, route `POST /bonzaiwork/brains/project-folder`) en legt het
vast in het persoonlijke brein. Het zijn drie dingen:

- een **hubnotitie** `<map>/<map>.md`, uit `_system/templates/Project.md` van het persoonlijke brein;
- een regel in `_system/Index.md`, onder `## Projects`;
- een `AGENTS.md` met de vaste instructies van het project.

Elke stap voegt alleen toe wat ontbreekt. Een tweede poging na een fout gaat dus verder waar de eerste stopte.
Bestaat de map al, bijvoorbeeld omdat de gebruiker hem zelf maakte, dan wordt die map het project met wat erin
staat. Hangt er al een project aan die map, dan wordt de naam geweigerd.[^afwijkingen]

## De mapnaam

De mapnaam volgt uit de projectnaam met één regel, voor elk platform gelijk (`projectFolderName` in
`packages/bonzaiwork-policy/src/project-folder-name.ts`): tekens die een pad of Windows breken, of een
koppeling in Obsidian, worden een koppelteken; spaties worden één spatie; punten en spaties aan de randen
vallen weg. Een naam die dan leeg is, geen enkele letter of cijfer bevat of een gereserveerde Windows-naam is
(ook met een extensie erachter), is ongeldig; een naam van meer dan 80 tekens wordt geweigerd en nooit
ingekort. `sameFolderName` ziet twee namen als één map bij gelijke Unicode-vorm en hoofdletters.[^plan] De
naam van het persoonlijke brein zelf is bezet: een project kan niet "Mijn agent" heten.[^afwijkingen]

Een project hernoemen verandert alleen de naam die de app toont. De map en de hub houden de oude naam.[^afwijkingen]

## De gedeelde laag

De gedeelde laag is een aparte kloon in de map van de app, `<stateDir>/shared/<workspaceId>/`. Er draait nooit
een sessie in.[^plan]

- Hij **ontvangt alleen**: hij wordt bijgewerkt, er wordt nooit in vastgelegd en er gaat niets naartoe
  (`sync.ts`, soort `shared`). Zo is hij altijd schoon. Verandert er toch iets in de kloon, buiten
  BonzaiWork om (bijvoorbeeld in Obsidian via `_gedeeld`), dan gaat de kloon bij het bijwerken terug naar de
  stand van het team, maar de wijziging wordt eerst bewaard in de werkmap van het project, in `_bewaard/`.
  Lukt het bewaren niet, dan wordt de kloon niet teruggezet en krijgt de laag een fout. Een kopie van `AGENTS.md`,
  `CLAUDE.md` of `CONTEXT.md` heet daar `X (bewaard).md`, zodat een engine hem niet als instructies laadt
  ([Kopieën in de werkmap](delen.md#kopieën-in-de-werkmap)).[^afwijkingen]
- Een link in de repository van het team komt nooit als link op schijf (`core.symlinks=false`).[^afwijkingen]
- Eén uitzondering op "alleen ontvangen": een **lege repository** krijgt het vaste sjabloon van een teambrein, één commit "Brein
  ingericht", en wordt verstuurd. Verder gaat er alleen iets naar het team als de gebruiker er met `/delen` voor kiest en op de kaart akkoord geeft ([Delen met het team](delen.md)).[^afwijkingen]
- Een repository zonder `_system/Registry.md` wordt **geweigerd**: delen schrijft later notities volgens de
  indeling van het brein zelf.[^afwijkingen]
- Toevoegen is een job (`POST /bonzaiwork/brains/:workspaceId/shared`, in `server-hooks.ts`). Alleen een project
  direct in `10 Projects` kan een gedeelde laag krijgen.
- **Weghalen** haalt eerst de contextlaag weg (de koppeling, dan de sleutels) en gooit dan de kloon weg. Het project en zijn werkmap blijven. Loopt het ophalen nog, dan wordt het
  afgezegd en blijft er niets achter. Een project verwijderen haalt eerst de gedeelde laag weg.

Alles wat het team vastlegde staat in de kloon. Er is geen vraag om vertrouwen meer: de app koppelt er alleen
tekst uit ([hieronder](#de-contextlaag)).

## De contextlaag

De contextlaag brengt de gedeelde laag in de werkmap van een project (`context-layer.ts`, `syncContextLayer`).
Hij is alleen om te lezen en bestaat uit twee dingen:[^plan][^afwijkingen]

- Een **koppeling `_gedeeld`** in de werkmap naar de kloon (op Windows een junction). De server haalt hem weg met
  `unlink`, vóór de kloon, en raakt nooit aan wat erachter ligt. Heeft de gebruiker zelf een map `_gedeeld`, dan blijft
  die staan en wordt de laag niet gekoppeld (G49). `_gedeeld` blijft buiten de geschiedenis van het persoonlijke
  brein.
- **Drie sleutels** in het configuratiebestand van de werkmap, dat ook van upstream en van de gebruiker is: de
  instructies van het team (`AGENTS.md` in de kloon), de skills en de commando's. De rest van het bestand blijft
  staan. Eigen instructies en skills van de gebruiker blijven; de sleutel `commands` is van de server (G51).
  De skills wijzen niet naar de kloon maar naar een gecontroleerde kopie in een map van de server
  ([Alleen tekst uit de gedeelde laag](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)).

De server trekt dit gelijk na het toevoegen van de laag, vóór een beurt, periodiek, na herstellen en bij starten,
en haalt het weg als de laag weggaat. De app toont de bestanden van het team op het tabblad Bestanden van het
project, als aparte groep "Van je team" ([De BonzaiWork-app](ui-app.md)).

**Alleen wat uit tekst bestaat.** Een skill laadt als alles erin gewone Markdown is en binnen vaste grenzen
blijft; een commando is één Markdown-bestand. Alles met een shell-aanroep, `@`-verwijzing, `{file:…}` of `{env:…}`,
script, afbeelding of link, en elke naam die botst met een skill of commando van de app of van de gebruiker, wordt
overgeslagen en gelogd. Agents, plugins, MCP-servers en configuratie van het team laden nooit. Het besluit staat in
[Uit de gedeelde laag laadt alleen tekst](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md).

**Regels van de engine** (`BASE_ENGINE_POLICIES`, [Server-hooks](server-hooks.md)): schrijven in `_gedeeld` is dicht
vanuit de werkmap en vanuit Mijn agent, elk configuratiebestand van de engine is voor de AI dicht, en lezen, de
lijst opvragen en zoeken in de gedeelde laag van een ander project via de koppeling is dicht. Zoeken vanuit Mijn
agent kan de engine niet afsluiten (G55). De regels zijn een vangrail: de shell gaat erlangs.[^metingen]

## De drie wegen

| Weg | Wat er gebeurt |
|---|---|
| Leeg project | Alleen de werkmap, de hub, de regel in de index en `AGENTS.md`. |
| Van je team | Eerst het project, dan de gedeelde laag eraan. Mislukt het ophalen, dan staat het project er zonder gedeelde laag en kan de gebruiker het opnieuw proberen.[^afwijkingen] |
| Gedeelde laag toevoegen | Op een bestaand project, op het tabblad Brein, sectie "Gedeelde laag". |

In de app heet het scherm "Nieuw project", met de bronnen "Leeg project" en "Van je team". Een rij om een map te
kiezen is er niet meer. Een bestaande map als project of als extra map kan niet.[^plan]

## Delen met het team

Wat in de werkmap ontstaat, blijft privé. Naar de gedeelde laag gaat alleen wat de gebruiker in een chat met `/delen`
kiest en op de deelkaart goedkeurt; de server schrijft het in de kloon, legt het vast en verstuurt het. Wat niet
gedeeld kon worden, komt in de werkmap in `Niet gedeeld/`. Zie [Delen met het team](delen.md).

## Taken

Eigen taken van een project staan in `taken.md` in de werkmap, taken van het team in `taken.md` van de gedeelde laag.
Een nieuwe taak komt altijd in een eigen lijst; een taak van het team afvinken en een eigen taak delen gaan als actie
zonder kaart naar het team. Zie [Persoonlijke agent](persoonlijke-agent.md#taken-op-twee-lagen).[^fase6]

## Geschiedenis en Updates

Een project heeft twee geschiedenissen, op het tabblad Brein (`GET /bonzaiwork/brains/:workspaceId/history?layer=own|shared`):[^fase6][^history]

| | Wat | Terugzetten |
|---|---|---|
| **Eigen geschiedenis** (`own`) | de wijzigingen in het persoonlijke brein die de werkmap van dit project raakten, met alleen de bestanden onder die map | één notitie, in het persoonlijke brein; een hele beurt terugdraaien kan alleen op de pagina van Mijn agent, omdat zo'n beurt ook buiten de werkmap iets veranderde |
| **Gedeelde geschiedenis** (`shared`, de standaard) | de geschiedenis van de kloon van het team, ook wat niet via BonzaiWork kwam | één notitie, als actie zonder kaart, na een bevestiging |

Een project zonder gedeelde laag toont alleen de eigen geschiedenis. Voor het persoonlijke brein zelf geeft de route
zijn hele geschiedenis, zoals de pagina van Mijn agent die toont.[^history]

Elke regel heeft `kind` (de soort van de wijziging: de app maakt de regel zelf, met de naam van de notitie), de titel van
een teruggedraaide beurt zonder voorvoegsel, en `created`: de paden die de wijziging nieuw maakte. Een nieuw project
begint met een eigen regel "Project gemaakt" (`project_made`), geen "Eigen wijzigingen". Zie [Server-hooks](server-hooks.md#de-geschiedenis-van-een-brein).[^fase7]

**Terugzetten in de gedeelde laag** (`POST /bonzaiwork/brains/:workspaceId/shared/restore`, `{commit, path, seen}`) zet
één notitie terug naar haar versie van vóór `commit`, uit de geschiedenis van het team, met de titel "Notitie
teruggezet" ([Acties zonder kaart](delen.md#acties-zonder-kaart)). `seen` is de bovenste regel van de gedeelde
geschiedenis die de app toonde. Er gaat niets als:[^history]

- er na `seen` iets bijkwam voor die notitie, of een collega na de controle pusht (`note_changed`);
- `commit` niet in de geschiedenis van het team staat, meer dan één ouder heeft of deze notitie niet veranderde
  (`commit_not_found`);
- de notitie vóór `commit` niet bestond, want terugzetten haalt nooit iets weg (`would_remove`); de geschiedenis zegt dat
  per wijziging vooraf met `created`, en de app zet de knop dan op slot;
- de oude versie geen gewone notitie is of te groot (`refused`, `refused_too_large`), of de notitie al zo staat
  (`nothing_to_restore`).

Een hele wijziging terugdraaien kan niet ([Terugzetten gaat alleen per notitie](../besluiten/breinen/terugzetten-per-notitie.md)).

**"Van jou"** bepaalt de server per regel (`mine`): het e-mailadres van de wijziging is dat van de ingestelde auteur,
zonder op hoofdletters te letten; zonder ingestelde auteur is niets van jou. Het adres gaat niet naar de app.[^history]

**Updates** toont van het brein alleen de geschiedenis van de gedeelde laag, met wie het deed, en wat van de gebruiker
is als "Jij deelde dit met het team". Wijzigingen in de eigen werkmap staan er niet in; een project zonder gedeelde
laag heeft van het brein niets in Updates. Gesprekken en routines blijven
([Updates toont wat gedeeld is](../besluiten/breinen/updates-toont-wat-gedeeld-is.md)).[^fase6]

## Wat de app van de koppeling zegt

Sinds fase 7 staat wat eerst alleen in het logboek stond, in de lijst van breinen en de status. `link` in
`GET /bonzaiwork/brains` zegt hoe de gedeelde laag de laatste keer in de werkmap is gekoppeld (`state`), waarom niet of
niet helemaal (`blockedBy`: een eigen map `_gedeeld` in de weg, of een onleesbare `opencode.jsonc`) en welke skills en
commando's van het team niet geladen worden (`skipped`, met naam en soort). Wat buiten BonzaiWork om in de kopie van het
team wijzigde en bewaard is in `_bewaard/`, komt als `kept_shared` in `notices` van de status, met de map. De app maakt
er de zinnen bij, onder de naam teamkennis ([Server-hooks](server-hooks.md#codes-in-plaats-van-zinnen)).[^fase7]

## Bekende grenzen

- De bewaarde kopieën in `_bewaard/` in de werkmap hebben geen grens en geen opruiming (G52).[^afwijkingen]
- Een workspace op het pad van de kloon, alleen buiten de app om, laadt wel alles wat het team vastlegde, ook
  plugins (G48).[^afwijkingen]

- Alleen Markdown komt in de geschiedenis van het persoonlijke brein; een presentatie of script in een
  projectmap staat er niet in en wordt ook niet als niet vastgelegd gemeld (G25).[^afwijkingen]
- Sluit een gebruiker `10 Projects` uit van het persoonlijke brein, dan heeft geen project nog geschiedenis
  (G26).[^afwijkingen]
- Een projectmap die de gebruiker zelf anders spelt dan de app haar maakte (hoofdletters), geeft op een schijf zonder
  onderscheid in hoofdletters een lege eigen geschiedenis (G91).[^afwijkingen]
- Dat een project niet op een bestaande map buiten het persoonlijke brein kan staan, dwingt alleen de app af
  (P10).[^afwijkingen]

## Code

`packages/bonzaiwork-brains`: `project-folder.ts` (de werkmap), `team-history.ts` (de twee geschiedenissen, `mine` en
terugzetten in de gedeelde laag), `context-layer.ts` en `trust.ts` (de contextlaag en het filter), `sync.ts` (soort `shared`, de kloon, het
inrichten van een lege repository), `server-hooks.ts` (de routes). `packages/bonzaiwork-policy`:
`project-folder-name.ts`, en `PROJECTS_FOLDER` (de map `10 Projects`) en `SHARED_FOLDER` (`_gedeeld`), die server, Vandaag en app delen. De app: `apps/bonzaiwork/src/features/brain/` (`project-history.tsx` voor de twee geschiedenissen) en
`apps/bonzaiwork/src/features/project/updates-tab.tsx`.

## Besluiten

- Delen met het team staat in [Delen met het team](delen.md), met de besluiten daar.
- [Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag](../besluiten/breinen/delen-op-verzoek.md)
- [Uit de gedeelde laag laadt alleen tekst, dus er is geen vraag om vertrouwen meer](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)
- [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](../besluiten/breinen/vervangen-zonder-schakelaar.md)
- [Terugzetten in de gedeelde laag gaat alleen per notitie, na een bevestiging](../besluiten/breinen/terugzetten-per-notitie.md)
- [Updates toont van het brein alleen wat het team heeft](../besluiten/breinen/updates-toont-wat-gedeeld-is.md)
- [Een nieuwe projectchat draait in de root van My agent](../besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorstel)

Zie ook [Breinen](breinen.md) en [Project](../begrippen/project.md).

[^plan]: Plan delen op verzoek, §3a en §9 (V0, V1 en V9) en §9a.
[^rootplan]: Plan van projectchats in de root, §3.2 en §3.6.
[^afwijkingen]: Afwijkingen, P7 tot en met P11 en G25 tot en met G28 (fase 3), P15 tot en met P20, B21 tot en met B23 en G48 tot en met G55 (fase 4), P22 (fase 5), G91 (fase 6).
[^metingen]: Metingen §7.
[^fase6]: Contract van fase 6, T4, H1 tot en met H3, U1, A3 en A4.
[^fase7]: Frontend-contract §7.5, "Codes voor de zinnen van de app (fase 7, B1.3)" en de routes voor geschiedenis.
[^history]: `team-history.ts`: `brainHistory`, `withMine` en `restoreSharedNote`; `BrainSync.history` en `teamVersion` in `sync.ts`.
