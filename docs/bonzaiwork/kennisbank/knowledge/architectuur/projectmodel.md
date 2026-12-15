---
type: System
title: "Het projectmodel"
description: "Een project is een werkmap in het persoonlijke brein, met een hubnotitie en AGENTS.md; het brein van het team komt erbij als gedeelde laag die alleen ontvangt. Gebouwd t/m fase 5: de contextlaag met alleen tekst uit de gedeelde laag en delen met /delen; taken nog niet."
tags: [breinen, projecten, git, delen]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: plan
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: metingen
    resource: ../../../to-do/delen-op-verzoek-metingen.md
    title: "Delen op verzoek: metingen voor het omgekeerde model"
status: draft
generated: {by: claude-fable-5-2, at: 2026-12-15T16:13:54.482Z}
---
# Het projectmodel

Een **project** is een werkmap in het persoonlijke brein: `<Mijn agent>/10 Projects/<map>/`. Daar draaien de
sessies en daar komt alles wat ze maken, dus alles is vanzelf privé en heeft geschiedenis in het persoonlijke
brein. Het project blijft een workspace ([Project is een workspace](../besluiten/platform/project-is-workspace.md)),
dus een key per project kan nog. De workspace staat op dat pad; een map kiezen kan niet meer.[^plan]

Wat het team deelt, het brein van het team, is een aparte **gedeelde laag**. Dit is de stand na fase 5 van het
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
  (`sync.ts`, soort `project`). Zo is hij altijd schoon. Verandert er toch iets in de kloon, buiten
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

## Wat nog niet gebouwd is

- **Taken, geschiedenis en Updates per laag** (fase 6).
- **Meldingen in de app** over wat is overgeslagen of bewaard (fase 7): nu staat het alleen in het logboek.

## Bekende grenzen

- De bewaarde kopieën in `_bewaard/` in de werkmap hebben geen grens en geen opruiming (G52).[^afwijkingen]
- Een workspace op het pad van de kloon, alleen buiten de app om, laadt wel alles wat het team vastlegde, ook
  plugins (G48).[^afwijkingen]

- Alleen Markdown komt in de geschiedenis van het persoonlijke brein; een presentatie of script in een
  projectmap staat er niet in en wordt ook niet als niet vastgelegd gemeld (G25).[^afwijkingen]
- Sluit een gebruiker `10 Projects` uit van het persoonlijke brein, dan heeft geen project nog geschiedenis
  (G26).[^afwijkingen]
- Dat een project niet op een bestaande map buiten het persoonlijke brein kan staan, dwingt alleen de app af
  (P10).[^afwijkingen]

## Code

`packages/bonzaiwork-brains`: `project-folder.ts` (de werkmap), `context-layer.ts` en `trust.ts` (de contextlaag en het filter), `sync.ts` (soort `project`, de kloon, het
inrichten van een lege repository), `server-hooks.ts` (de routes). `packages/bonzaiwork-policy`:
`project-folder-name.ts`. De app: `apps/bonzaiwork/src/features/brain/`.

## Besluiten

- Delen met het team staat in [Delen met het team](delen.md), met de besluiten daar.
- [Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag](../besluiten/breinen/delen-op-verzoek.md)
- [Uit de gedeelde laag laadt alleen tekst, dus er is geen vraag om vertrouwen meer](../besluiten/breinen/alleen-tekst-uit-de-gedeelde-laag.md)
- [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](../besluiten/breinen/vervangen-zonder-schakelaar.md)

Zie ook [Breinen](breinen.md) en [Project](../begrippen/project.md).

[^plan]: Plan delen op verzoek, §3a en §9 (V0, V1 en V9) en §9a.
[^afwijkingen]: Afwijkingen, P7 tot en met P11 en G25 tot en met G28 (fase 3), P15 tot en met P20, B21 tot en met B23 en G48 tot en met G55 (fase 4), P22 (fase 5).
[^metingen]: Metingen §7.
