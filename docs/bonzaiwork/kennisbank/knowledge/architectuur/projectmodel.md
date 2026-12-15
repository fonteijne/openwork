---
type: System
title: "Het projectmodel"
description: "Een project is een werkmap in het persoonlijke brein, met een hubnotitie en AGENTS.md; het brein van het team komt erbij als gedeelde laag die alleen ontvangt. Fase 3 is gebouwd; de contextlaag, delen en taken nog niet."
tags: [breinen, projecten, git, delen]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: plan
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
status: draft
generated: {by: claude-fable-5-2, at: 2026-12-15T02:53:46.123Z}
---
# Het projectmodel

Een **project** is een werkmap in het persoonlijke brein: `<Mijn agent>/10 Projects/<map>/`. Daar draaien de
sessies en daar komt alles wat ze maken, dus alles is vanzelf privé en heeft geschiedenis in het persoonlijke
brein. Het project blijft een workspace ([Project is een workspace](../besluiten/platform/project-is-workspace.md)),
dus een key per project kan nog. De workspace staat op dat pad; een map kiezen kan niet meer.[^plan]

Wat het team deelt, het brein van het team, is een aparte **gedeelde laag**. Dit is de stand na fase 3 van het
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
  BonzaiWork om, dan vervalt dat bij het bijwerken: de kloon gaat terug naar de stand van het team.[^afwijkingen]
- Eén uitzondering: een **lege repository** krijgt het vaste sjabloon van een teambrein, één commit "Brein
  ingericht", en wordt verstuurd. Dat is het enige dat nu naar het team gaat.[^afwijkingen]
- Een repository zonder `_system/Registry.md` wordt **geweigerd**: delen schrijft later notities volgens de
  indeling van het brein zelf.[^afwijkingen]
- Toevoegen is een job (`POST /bonzaiwork/brains/:workspaceId/shared`, in `server-hooks.ts`). Alleen een project
  direct in `10 Projects` kan een gedeelde laag krijgen.
- **Weghalen** gooit de kloon weg. Het project en zijn werkmap blijven. Loopt het ophalen nog, dan wordt het
  afgezegd en blijft er niets achter. Een project verwijderen haalt eerst de gedeelde laag weg.

Wat een gedeelde laag kan uitvoeren laadt nog pas na akkoord van de gebruiker
([Vertrouwen per gebruiker](../besluiten/breinen/vertrouwen-per-gebruiker.md)).

## De drie wegen

| Weg | Wat er gebeurt |
|---|---|
| Leeg project | Alleen de werkmap, de hub, de regel in de index en `AGENTS.md`. |
| Van je team | Eerst het project, dan de gedeelde laag eraan. Mislukt het ophalen, dan staat het project er zonder gedeelde laag en kan de gebruiker het opnieuw proberen.[^afwijkingen] |
| Gedeelde laag toevoegen | Op een bestaand project, op het tabblad Brein, sectie "Gedeelde laag". |

In de app heet het scherm "Nieuw project", met de bronnen "Leeg project" en "Van je team". Een rij om een map te
kiezen is er niet meer. Een bestaande map als project of als extra map kan niet.[^plan]

## Wat nog niet gebouwd is

- **De contextlaag in de werkmap** (fase 4): de koppeling `_gedeeld` naar de gedeelde laag, en het koppelen van
  de instructies en skills van het team. Tot dan ziet een sessie de gedeelde laag niet in haar werkmap, en
  bestaan de kaart "Toestaan" en de sparse-checkout nog.
- **`/delen` en de deelkaart** (fase 5): tot dan kan er niets naar het team, behalve het inrichten van een
  lege repository.
- **Taken, geschiedenis en Updates per laag** (fase 6).

## Bekende grenzen

- Alleen Markdown komt in de geschiedenis van het persoonlijke brein; een presentatie of script in een
  projectmap staat er niet in en wordt ook niet als niet vastgelegd gemeld (G25).[^afwijkingen]
- Sluit een gebruiker `10 Projects` uit van het persoonlijke brein, dan heeft geen project nog geschiedenis
  (G26).[^afwijkingen]
- Dat een project niet op een bestaande map buiten het persoonlijke brein kan staan, dwingt alleen de app af
  (P10).[^afwijkingen]

## Code

`packages/bonzaiwork-brains`: `project-folder.ts` (de werkmap), `sync.ts` (soort `project`, de kloon, het
inrichten van een lege repository), `server-hooks.ts` (de routes). `packages/bonzaiwork-policy`:
`project-folder-name.ts`. De app: `apps/bonzaiwork/src/features/brain/`.

## Besluiten

- [Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag](../besluiten/breinen/delen-op-verzoek.md)
- [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](../besluiten/breinen/vervangen-zonder-schakelaar.md)

Zie ook [Breinen](breinen.md) en [Project](../begrippen/project.md).

[^plan]: Plan delen op verzoek, §3a en §9 (V0, V1 en V9) en §9a.
[^afwijkingen]: Afwijkingen, P7 tot en met P11 en G25 tot en met G28 (fase 3).
