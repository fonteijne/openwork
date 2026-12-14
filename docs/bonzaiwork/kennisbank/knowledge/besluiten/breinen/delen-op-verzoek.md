---
type: Decision
title: "Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag"
description: "Een project krijgt zijn werkmap in het persoonlijke brein en het projectbrein wordt een gedeelde kloon ernaast; delen gebeurt alleen met /delen. Besloten, nog niet gebouwd: tot dan geldt vastleggen per beurt."
tags: [breinen, git, delen, privacy]
decision_id: delen-op-verzoek/V0
decision_status: genomen
sources:
  - id: plan
    resource: ../../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: metingen
    resource: ../../../../to-do/delen-op-verzoek-metingen.md
    title: "Delen op verzoek: metingen voor het omgekeerde model"
generated: {by: claude-fable-5-2, at: 2026-12-14T15:08:44.071Z}
status: draft
---
# Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag

## Context

Een projectbrein wordt na elke beurt vastgelegd en verstuurd. Wie in een project werkt, deelt dus alles wat
daar als Markdown ontstaat met het hele team. Een projectmanager die van een transcript notulen laat maken,
kan het gevoelige deel niet voor zichzelf houden. De oorzaak is dat de map van het project zelf de
git-werkmap van het brein is.[^plan]

## Besluit

Het is **nog niet gebouwd**; tot het gebouwd is beschrijft
[Per beurt vastleggen en versturen](per-beurt-vastleggen.md) wat de app doet.

- **Het persoonlijke brein is verplicht** en ontstaat bij de eerste start. Het mag een eigen repository
  op afstand hebben; dat is niet verplicht.[^plan]
- **De werkmap van elk project staat in het persoonlijke brein**, onder `10 Projects/<Project>/`. Daar
  draaien de sessies. Een project blijft een workspace, dus een key per project blijft kunnen.[^plan]
- **Het projectbrein is een gedeelde laag**: een eigen map die via git gesynchroniseerd wordt, naast het
  persoonlijke brein. De AI leest erin en schrijft er niet in.[^plan]
- **Delen gebeurt alleen op verzoek**, met `/delen` of `/share`. De gebruiker kiest wat er gaat; de server
  schrijft het na akkoord als volwaardige notitie in de gedeelde laag, legt vast en verstuurt. De AI doet
  nog steeds geen git ([Synchronisatie is code](sync-is-code.md)).[^plan]
- **In de eerste versie gaat delen rechtstreeks naar de hoofdbranch**: gebruikers hoeven niets van git te
  weten.[^plan]
- **De modus via voorstel gaat weg voor projectbreinen**, samen met `auto` en `manual`. De voorstelkaarten
  voor voorkeuren en identiteit zijn een ander mechanisme en blijven; de deelkaart bouwt daarop
  voort.[^plan]
- **De synchronisatie van een persoonlijk brein met een eigen repository blijft**, met het bijwerken en het
  samenvoegen van conflicten. De code maakt geen onderscheid tussen een projectbrein en een persoonlijk
  brein, alleen of er een repository op afstand is. Weg gaat wat een projectbrein per beurt vastlegt en
  verstuurt, en de modi.[^plan]
- **Een brein volgt OKF en ICM niet meer.** De kennislijst, "Klopt" en de vertrouwenstrede, de OKF-controle
  bij het vastleggen, de werkwijzen in stappen met hun controle, de routines "Wat is er nieuw in je breinen" en
  "Wekelijks onderhoud", "Brein inrichten" als sessie en de oude sjablonen zijn uit de app (fase 1). Een lege
  repository inrichten met het sjabloon blijft, en `brein_zoeken` begint bij `_system/Index.md`. De kennisbank
  van deze repo volgt OKF zelf nog; zie [Kennis in OKF, acties in ICM](okf-en-icm.md).[^plan]
- **Een bestaande map als extra map koppelen komt niet in de MVP.** De functie bestaat niet zoals het plan
  hem bedoelde, en het scherm "Nieuw project" zegt er niets over.[^plan]

Wat er per onderdeel gebeurt (taken, geschiedenis, vertrouwen, conflicten, en wat eruit gaat) staat in het
plan, §9a; wat vóór de livegang nog moet in §9b.[^plan]

## Gevolgen

- De gedeelde kloon is altijd schoon, omdat alleen de server erin schrijft. Bijwerken en versturen blijven
  zoals ze gebouwd zijn.[^plan]
- Alles wat in een sessie ontstaat is vanzelf privé en heeft geschiedenis in het persoonlijke brein.[^plan]
- Het kan zonder patch op de engine; de vragen waar het op leunt zijn gemeten.[^metingen]
- Bij de bouw vervangt dit [Per beurt vastleggen en versturen](per-beurt-vastleggen.md) (B3) en verandert
  het [Modi per brein](modi-per-brein.md) (B4),
  [Een project is een workspace](../platform/project-is-workspace.md) en B6 ("een brein is altijd een eigen
  project").[^plan]
- Besloten is dat dit [Modi per brein](modi-per-brein.md) voor projectbreinen vervangt. De code van die modi
  is nog niet weg; dat gebeurt in fase 3 van het bouwplan. Tot dan geldt wat daar staat.[^plan]
- De opruiming is kleiner dan het plan schat, omdat het bijwerken en het samenvoegen van conflicten blijven.
  Twee apparaten op één persoonlijke repository is niet getest; beoordelen vóór de livegang.[^afwijkingen]
- Tot een bestaande map als extra map gekoppeld kan worden, kan werk in een map buiten het persoonlijke
  brein niet aan een project hangen.[^afwijkingen]
- Er komt geen overgang voor bestaande breinen en geen schakelaar: zie
  [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](vervangen-zonder-schakelaar.md).

## Niet gekozen

- **De projectmap blijft de git-werkmap, met selectief vastleggen:** een map met niet-vastgelegd werk wordt
  dan normaal, en bijwerken en conflicten moeten daarmee leren omgaan. Dat was het zwaarste en riskantste
  deel van het eerste plan.[^plan]
- **Een privémap in het project** (uitgesloten van git): een tweede plek voor hetzelfde, zonder
  geschiedenis en zonder de indeling van een brein.[^plan]
- **Alleen nieuwe projecten, of bestaande projecten omzetten:** niet nodig, want er zijn nog geen breinen
  in gebruik.[^plan]

Zie [Breinen](../../architectuur/breinen.md).

[^plan]: Plan delen op verzoek, §3a, §4, §9 (ook V8), §9a, §9b en §9d (F2, F3 en F4, besloten op 14 december 2026).
[^afwijkingen]: Afwijkingen, P1, P2 en P3.
[^metingen]: Metingen, samenvatting en §1 tot en met §4.
