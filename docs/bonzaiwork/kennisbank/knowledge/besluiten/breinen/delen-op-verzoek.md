---
type: Decision
title: "Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag"
description: "Een project krijgt zijn werkmap in het persoonlijke brein en het projectbrein wordt een gedeelde kloon ernaast; delen gebeurt alleen met /delen. Besloten; gebouwd t/m fase 7 (project als werkmap, gedeelde laag die alleen ontvangt, de contextlaag met alleen tekst, /delen met de deelkaart, taken, geschiedenis en Updates op beide lagen, en de teksten en meldingen in de app)."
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
generated: {by: claude-fable-5-2, at: 2026-12-17T09:29:00.931Z}
status: draft
---
# Delen op verzoek: de werkmap in het persoonlijke brein, het projectbrein als gedeelde laag

## Context

Een projectbrein wordt na elke beurt vastgelegd en verstuurd. Wie in een project werkt, deelt dus alles wat
daar als Markdown ontstaat met het hele team. Een projectmanager die van een transcript notulen laat maken,
kan het gevoelige deel niet voor zichzelf houden. De oorzaak is dat de map van het project zelf de
git-werkmap van het brein is.[^plan]

## Besluit

Het is gebouwd tot en met fase 7 (`/delen`, de acties zonder kaart, de teksten en de meldingen: zie [Delen met het team](../../architectuur/delen.md)). Het persoonlijke brein is verplicht, een project is een werkmap in
het persoonlijke brein, en het brein van het team is een gedeelde laag die alleen ontvangt; zie
[Het projectmodel](../../architectuur/projectmodel.md). Sinds fase 4 ziet een sessie de gedeelde laag in haar werkmap
(de koppeling `_gedeeld`) en krijgt ze de instructies, skills en commando's van het team, alleen als die uit tekst
bestaan; zie [Uit de gedeelde laag laadt alleen tekst](alleen-tekst-uit-de-gedeelde-laag.md). Sinds fase 6 staan taken,
geschiedenis en Updates op beide lagen ([Het projectmodel](../../architectuur/projectmodel.md#geschiedenis-en-updates)).
Sinds fase 7 zegt de app ook wat is overgeslagen of bewaard (zie [Het projectmodel](../../architectuur/projectmodel.md#wat-de-app-van-de-koppeling-zegt)). De slotcontrole van fase 8 loopt.

- **Het persoonlijke brein is verplicht** en ontstaat bij de eerste start, niet meer via "Maak je agent": het eerste scherm maakt eerst het persoonlijke
  brein en dan het eerste project, en de poort gaat pas open als beide er zijn. Een bestaande map als persoonlijk
  brein kiezen kan niet meer; het plan zegt er niets over. Het
  mag een eigen repository op afstand hebben; dat is niet verplicht.[^plan] Dit vervangt de keuze om
  het persoonlijke brein wel of niet te hebben.[^plan] De server weigert het los te koppelen
  (`personal_required`).[^afwijkingen]
- **De werkmap van elk project staat in het persoonlijke brein**, onder `10 Projects/<map>/`, met een hubnotitie,
  een regel in `_system/Index.md` en een `AGENTS.md`. Daar draaien de sessies. Een project blijft een
  workspace, dus een key per project blijft kunnen. Gebouwd in fase 3.[^plan][^afwijkingen]
- **Het projectbrein is een gedeelde laag**: een aparte kloon in de map van de app (`<stateDir>/shared/<id>/`)
  die alleen ontvangt: bijwerken ja, vastleggen en versturen nooit. Een lege repository krijgt eenmalig het
  vaste sjabloon. De AI schrijft er niet in. Gebouwd in fase 3.[^plan][^afwijkingen]
- **Delen gebeurt alleen op verzoek**, met `/delen` of `/share`. De gebruiker kiest wat er gaat; de server
  schrijft het na akkoord als volwaardige notitie in de gedeelde laag, legt vast en verstuurt. De AI doet
  nog steeds geen git ([Synchronisatie is code](sync-is-code.md)).[^plan]
- **In de eerste versie gaat delen rechtstreeks naar de hoofdbranch**: gebruikers hoeven niets van git te
  weten.[^plan]
- **De modi per brein zijn weg**, ook de modus via voorstel en het voorstel op afstand, samen met "Als brein
  synchroniseren", "Deel als nieuw brein" en een bestaande map als project. Gedaan in fase 3. De voorstelkaarten
  voor voorkeuren en identiteit zijn een ander mechanisme en blijven; de deelkaart bouwt daarop
  voort.[^plan][^afwijkingen]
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
  hem bedoelde, en het scherm "Nieuw project" kent alleen de bronnen "Leeg project" en "Van je team".
  Dat een project niet op een bestaande map buiten het persoonlijke brein kan staan, dwingt alleen de app
  af.[^plan][^afwijkingen]

Wat er per onderdeel gebeurt (taken, geschiedenis, vertrouwen, conflicten, en wat eruit gaat) staat in het
plan, §9a; wat vóór de livegang nog moet in §9b.[^plan]

## Gevolgen

- De gedeelde kloon is altijd schoon, omdat alleen de server erin schrijft. Bijwerken en versturen blijven
  zoals ze gebouwd zijn.[^plan]
- Alles wat in een sessie ontstaat is vanzelf privé en heeft geschiedenis in het persoonlijke brein.[^plan]
- Het kan zonder patch op de engine; de vragen waar het op leunt zijn gemeten.[^metingen]
- Dit vervangt [Modi per brein](modi-per-brein.md) (B4) en, voor een project,
  [Per beurt vastleggen en versturen](per-beurt-vastleggen.md) (B3); dat laatste geldt nog voor het persoonlijke
  brein. Het verandert [Een project is een workspace](../platform/project-is-workspace.md) en B6 ("een brein is
  altijd een eigen project").[^plan]
- De code van die modi, het voorstel op afstand (`proposals.ts`) en het per beurt vastleggen en versturen van
  een projectbrein is in fase 3 weggehaald. Het persoonlijke brein houdt zijn eigen synchronisatie en
  conflictafhandeling.[^plan][^afwijkingen]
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
- Een beurt in een project komt in de geschiedenis van het persoonlijke brein, niet in de gedeelde laag. De
  activiteit kent alleen het persoonlijke brein, want in een gedeelde laag draait geen chat.[^afwijkingen]
- Hangt de key aan een project, dan koppelt de eerste start dezelfde key aan het persoonlijke brein en aan het
  eerste project. Een verse server kent geen standaardmap: de app vraagt de thuismap aan de desktop-app
  ([De BonzaiWork-app](../../architectuur/ui-app.md)).
- Een persoonlijk brein verplaatsen naar een andere map kan niet meer via loskoppelen en opnieuw kiezen.
  Bouwen als het nodig blijkt.[^afwijkingen]
- De opruiming is kleiner dan het plan schat, omdat het bijwerken en het samenvoegen van conflicten blijven.
  Twee apparaten op één persoonlijke repository is niet getest; beoordelen vóór de livegang.[^afwijkingen]
- **`AGENTS.md` van het persoonlijke brein staat één keer in de context.** Ligt het persoonlijke brein in de
  thuismap, dan vindt de engine het zelf (de werkmap ligt eronder) en geeft de app het niet meer apart mee; hetzelfde
  voor de eigen skills en commando's. Ligt het daarbuiten, dan blijft het zoals het was (P20).[^afwijkingen]
- **Het vertrouwen is weg** (fase 4): er is geen kaart "Toestaan" en geen sparse-checkout meer, want uit de
  gedeelde laag laadt alleen tekst ([Vertrouwen per gebruiker](vertrouwen-per-gebruiker.md) is vervangen). Een link
  uit de repository van het team komt nooit als link op schijf (`core.symlinks=false`).[^plan][^afwijkingen]
- **Niets raakt stil kwijt in de kopie van het team.** Wat daar buiten BonzaiWork om is gewijzigd, bijvoorbeeld
  in Obsidian via `_gedeeld`, gaat bij het bijwerken terug naar de stand van het team, maar wordt eerst bewaard
  in de werkmap van het project, in `_bewaard/` (P18). Die bewaarde kopieën stapelen zich op (G52).[^afwijkingen]
- Sinds fase 7 meldt de app wat is overgeslagen of bewaard: skills en commando's van het team die niet laden, en wat in de
  kopie van het team bewaard is.[^plan][^afwijkingen]
- **Naar het team gaat iets alleen na een handeling van de gebruiker**: een klik op de deelkaart, of een van de drie
  acties zonder kaart in de app (een taak van het team afvinken, een eigen taak delen, een notitie terugzetten). Zie
  [Een actie zonder kaart wacht niet](actie-zonder-kaart-wacht-niet.md) en
  [De AI deelt niets zonder kaart](ai-deelt-niets-zonder-kaart.md).[^afwijkingen]
- Tot een bestaande map als extra map gekoppeld kan worden, kan werk in een map buiten het persoonlijke
  brein niet aan een project hangen.[^afwijkingen]
- Er komt geen overgang voor bestaande breinen en geen schakelaar: zie
  [Delen op verzoek vervangt vastleggen per beurt zonder schakelaar](vervangen-zonder-schakelaar.md).
- Het persoonlijke brein heeft geen uitgesloten mappen: alles in Mijn agent komt in de geschiedenis en de AI kan elke map
  openen. Zie [Uitgesloten mappen zijn weggehaald](uitgesloten-mappen-weggehaald.md).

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
[^afwijkingen]: Afwijkingen, P1, P2 en P3 (fase 0), B14, G11, G12 en G13 (fase 2), P7 tot en met P11 en G25 tot en met G28 (fase 3), P15 tot en met P20, B21 tot en met B23 en G48 tot en met G55 (fase 4), P38 tot en met P43 (fase 6).
[^metingen]: Metingen, samenvatting en §1 tot en met §4, in het bijzonder §2.1 (`m6.active.*`) en §2.3.
