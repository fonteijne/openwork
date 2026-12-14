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
  - id: metingen
    resource: ../../../../to-do/delen-op-verzoek-metingen.md
    title: "Delen op verzoek: metingen voor het omgekeerde model"
generated: {by: claude-code, at: 2026-12-14T11:26:09.144Z}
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

- **Het persoonlijke brein is verplicht** en ontstaat bij de eerste start, niet meer via "Maak je
  agent". Het mag een eigen repository op afstand hebben; dat is niet verplicht.[^plan]
- **Een project maken doet twee dingen:** een werkmap onder `10 Projects/<Project>/` in het persoonlijke
  brein, waarin de sessies draaien, en een eigen map die via git gesynchroniseerd wordt: de gedeelde laag
  van het team. Een project blijft een workspace, dus een key per project blijft kunnen.[^plan]
- **Elk project heeft zijn werkmap in het persoonlijke brein.** Een project op een bestaande map daarbuiten
  bestaat niet meer; zo'n map kan als extra map gekoppeld worden.[^plan]
- **Bijwerken blijft vanzelf gaan; delen gebeurt alleen op verzoek.** De gebruiker geeft `/delen` of
  `/share` en kiest wat er gaat: de hele notitie, losse onderwerpen of passages. Wat gedeeld wordt, komt
  als volwaardige notitie in het projectbrein, volgens de indeling van dat brein zelf.[^plan]
- **De AI schrijft niet in de gedeelde laag.** De server schrijft de gekozen notities erin na akkoord van
  de gebruiker en legt vast en verstuurt. De AI doet nog steeds geen git
  ([Synchronisatie is code](sync-is-code.md)).[^plan]
- **Een klik op iets gedeelds deelt dat ene bestand.** Een taak afvinken in de gedeelde laag is zelf het
  verzoek; het wordt na 5 seconden gedeeld, zodat een misklik nog teruggedraaid kan worden.[^plan]
- **In de eerste versie gaat delen rechtstreeks naar de hoofdbranch**, zonder merge request: gebruikers
  hoeven niets van git te weten. Goedkeuren in de app, met één knop, komt daarna.[^plan]
- **De OKF-onderdelen en de ICM-werkwijzen gaan eruit**: de kennislijst, "Klopt", de OKF- en ICM-controle
  bij het vastleggen, de nieuwsroutine, het wekelijks onderhoud, "Brein inrichten" als sessie, werkwijzen
  in stappen en de oude sjablonen. De nieuwsroutine en het onderhoud kunnen na de eerste versie terug.[^plan]
- **Taken** staan privé in de werkmap of gedeeld in de gedeelde laag; een privétaak kan alsnog gedeeld
  worden. **Geschiedenis** is er voor beide, apart. **Updates** tonen alleen wat gedeeld is.[^plan]
- **Uit de gedeelde laag laadt alleen tekst.** De app koppelt skills en commando's van het team die uit
  tekst bestaan. Wat iets kan uitvoeren (koppelingen, plugins, agents, scripts, commando's met shell)
  laadt niet; een koppeling die een skill of commando nodig heeft, legt de gebruiker zelf aan. De kaart
  "Toestaan" en de sparse-checkout vervallen daarmee.[^plan]
- **Een conflict wordt altijd opgemerkt en er gaat niets verloren.** Wijzigde een collega dezelfde notitie
  net eerder, dan wordt de eigen versie niet gedeeld en blijft hij in de werkmap. Voor `taken.md` en de hub
  van het project behoudt de app beide toevoegingen. Hulp bij samenvoegen komt na de eerste versie.[^plan]
- **Zoeken in een ander brein** begint bij `_system/Index.md`.[^plan]

## Gevolgen

- De gedeelde kloon is altijd schoon, omdat alleen de server erin schrijft. Vastleggen per pad, bijwerken
  met niet-vastgelegd werk en de meeste conflicten vervallen.[^plan]
- Alles wat in een sessie ontstaat is vanzelf privé en heeft geschiedenis in het persoonlijke brein.[^plan]
- Het kan zonder patch op de engine. Gemeten: instructies, skills en commando's per project laden uit de
  kloon; een workspace in de map van het persoonlijke brein; lezen in de eigen kloon via een junction
  `_gedeeld` met één globale regel die schrijven afsluit.[^metingen]
- Twee dingen moeten daarbij recht: `AGENTS.md` van het persoonlijke brein staat dubbel in de context van
  een project eronder, en de server schrijft een beurt toe aan elke workspace die hij volgt.[^metingen]
- Bij de bouw vervangt dit [Per beurt vastleggen en versturen](per-beurt-vastleggen.md) (B3) en verandert
  het [Modi per brein](modi-per-brein.md) (B4),
  [Een project is een workspace](../platform/project-is-workspace.md) en B6 ("een brein is altijd een eigen
  project").[^plan]
- Er komt geen overgang voor bestaande breinen en geen schakelaar: zie
  [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](vervangen-zonder-schakelaar.md).

## Nog te doen vóór de livegang

De repositories van de projectbreinen moeten rechtstreeks versturen naar de hoofdbranch toelaten; we zetten
ze zelf op. En vóór de livegang beoordelen we of de uitgesloten mappen van het persoonlijke brein in deze
opzet nog nodig zijn.[^plan]

## Niet gekozen

- **De projectmap blijft de git-werkmap, met selectief vastleggen:** een map met niet-vastgelegd werk wordt
  dan normaal, en bijwerken en conflicten moeten daarmee leren omgaan. Dat was het zwaarste en riskantste
  deel van het eerste plan.[^plan]
- **Een privémap in het project** (uitgesloten van git): een tweede plek voor hetzelfde, zonder
  geschiedenis en zonder de indeling van een brein.[^plan]
- **Alleen nieuwe projecten, of bestaande projecten omzetten:** niet nodig, want er zijn nog geen breinen
  in gebruik.[^plan]

Zie [Breinen](../../architectuur/breinen.md).

[^plan]: Plan delen op verzoek, §3a ("Het omgekeerde model" en "Uitgangspunt: breinen worden nog niet gebruikt"), §4 (K1), §8 ("Na de MVP"), §9, §9a en §9b.
[^metingen]: Metingen, samenvatting en §1 tot en met §4.
