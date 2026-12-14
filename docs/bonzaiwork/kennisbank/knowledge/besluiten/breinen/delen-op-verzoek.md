---
type: Decision
title: "Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag"
description: "Een project krijgt zijn werkmap in het persoonlijke brein en het projectbrein wordt een gedeelde kloon ernaast; delen gebeurt alleen met /delen. Besloten; de serverkant van fase 2 staat er (beurten per workspace, het verplichte persoonlijke brein), de werkmap in het persoonlijke brein en /delen nog niet."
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
generated: {by: claude-fable-5-2, at: 2026-12-14T18:01:30.697Z}
status: draft
---
# Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag

## Context

Een projectbrein wordt na elke beurt vastgelegd en verstuurd. Wie in een project werkt, deelt dus alles wat
daar als Markdown ontstaat met het hele team. Een projectmanager die van een transcript notulen laat maken,
kan het gevoelige deel niet voor zichzelf houden. De oorzaak is dat de map van het project zelf de
git-werkmap van het brein is.[^plan]

## Besluit

Het is **deels gebouwd**. De serverkant van fase 2 staat er: het persoonlijke brein is verplicht en een
workspace in de map van een brein telt als activiteit van dat brein (zie de gevolgen). De werkmap in het
persoonlijke brein, de gedeelde laag en `/delen` ontbreken nog; tot dan beschrijft
[Per beurt vastleggen en versturen](per-beurt-vastleggen.md) wat een projectbrein doet.

- **Het persoonlijke brein is verplicht** en ontstaat bij de eerste start, niet meer via "Maak je agent": het eerste scherm maakt eerst het persoonlijke
  brein en dan het eerste project, en de poort gaat pas open als beide er zijn. Een bestaande map als persoonlijk
  brein kiezen kan niet meer; het plan zegt er niets over. Het
  mag een eigen repository op afstand hebben; dat is niet verplicht.[^plan] Dit vervangt de keuze om
  het persoonlijke brein wel of niet te hebben.[^plan] De server weigert het los te koppelen
  (`personal_required`).[^afwijkingen]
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
- **Een beurt hoort bij één workspace.** De eventstroom van de engine is niet per map. De server geeft elke
  beurt daarom één keer door, aan de workspace van de thuismap van de sessie (een kindsessie telt bij zijn
  ouder); een thuismap zonder workspace geeft niets.[^metingen] De vraag "welke chats lopen er in deze
  map" filtert de engine ook niet: het antwoord is voor elke map alle lopende chats. De server filtert daarom zelf
  op de thuismap van de sessie, op de precieze map en niet op een voorvoegsel.[^metingen][^afwijkingen]
- **Een workspace in de map van een brein telt als activiteit van dat brein.** Het brein van een workspace is
  de workspace zelf als die een brein is, anders het dichtstbijzijnde brein erboven. Een beurt wordt in dat
  brein vastgelegd onder de titel van de chat, en een brein is stil als zijn eigen workspace en elke workspace
  in zijn map stil zijn.[^plan]
- **Wie de naam krijgt in het persoonlijke brein:** schrijft een chat er via de hulpmiddelen in, dan hoort de
  vastlegging bij die chat en niet bij het project dat het eerst stil wordt. De hulpmiddelen zeggen niet welke
  chat ze aanroept; het zijn de chats die op dat moment liepen. Een wijziging vanuit Vandaag of aan een skill
  komt als "Eigen wijzigingen", zodra alles stil is.[^afwijkingen]
- Hangt de key aan een project, dan koppelt de eerste start dezelfde key aan het persoonlijke brein en aan het
  eerste project. Een verse server kent geen standaardmap: de app vraagt de thuismap aan de desktop-app
  ([De BonzaiWork-app](../../architectuur/ui-app.md)).
- Een persoonlijk brein verplaatsen naar een andere map kan niet meer via loskoppelen en opnieuw kiezen.
  Bouwen als het nodig blijkt.[^afwijkingen]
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
[^afwijkingen]: Afwijkingen, P1, P2 en P3 (fase 0), B14, G11, G12 en G13 (fase 2).
[^metingen]: Metingen, samenvatting en §1 tot en met §4, in het bijzonder §2.1 (`m6.active.*`) en §2.3.
