# Delen op verzoek: van altijd synchroniseren naar `/delen`

**Gebouwd in december 2026** (fase 0 tot en met 8 van het bouwplan). Het besluit staat in de kennisbank
([`delen-op-verzoek`](../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md)) en in de
[README](../README.md) onder "Genomen beslissingen" (D1). Wat anders liep dan dit plan zegt en wat er nog open
staat, staat in de afwijkingen; wat de eigenaar nog beslist, staat bij het laatste stoppunt in het bouwplan (§2).

De tekst hieronder is het plan van 14 december 2026, van vóór de bouw, en is daarna niet bijgewerkt. De getallen
bij "Omvang" zijn schattingen uit het lezen van de code, geen metingen. Wat toen nog gemeten moest worden, staat
als **[VERIFIEER]**.

In welke volgorde het gebouwd wordt, en door welke subagents, staat in
[`delen-op-verzoek-bouwplan.md`](./delen-op-verzoek-bouwplan.md). Wat tijdens de bouw anders liep dan dit
plan zegt, staat in [`delen-op-verzoek-afwijkingen.md`](./delen-op-verzoek-afwijkingen.md).

## Waarom

Een projectbrein wordt nu na elke beurt vastgelegd en verstuurd. Wie in een project werkt, deelt dus
alles wat daar als Markdown ontstaat met het hele team, zonder dat iemand ervoor kiest.

Het scenario waar dit plan uit voortkomt: een projectmanager stuurt een meetingnotitie of een transcript
in een sessie van een project en laat er notulen van maken. Een deel daarvan is gevoelig en hoort niet bij
het team. Nu kan dat niet: wat in de map staat, gaat mee.

Wat er moet komen: kennis delen is een bewuste handeling. De gebruiker geeft `/delen` (of `/share`),
kiest wat er gedeeld wordt (de hele sessie, de hele notitie, of losse onderwerpen en passages) en waar
het heen gaat. Wat gedeeld wordt, komt als volwaardige notitie in het projectbrein; de indeling van dat
brein blijft zoals hij is. Dit plan gaat alleen over **projectniveau**. Delen op organisatieniveau komt
later; §8 zegt wat het ontwerp daarvoor al regelt.

## 1. Hoe het nu werkt

Een project waarvan de map een git-repo is, is een brein: de projectmap **is** de werkmap van git
([`project-is-workspace`](../kennisbank/knowledge/besluiten/platform/project-is-workspace.md), B6). Een
sessie in dat project schrijft dus rechtstreeks in wat gedeeld wordt.

Er zijn vier plekken waar iets zonder vraag naar het team gaat, alle in
`packages/bonzaiwork-brains/src/`:

| Moment | Code | Wat er gebeurt |
|---|---|---|
| Alle chats stil, plus 15 s | `server-hooks.ts` `finish` (:722) → `sync.ts` `finishTurn` (:791) | Alles wat gewijzigd is en alle nieuwe Markdown wordt vastgelegd; in de modus automatisch of via voorstel ook verstuurd |
| Vlak vóór elke beurt | `server-hooks.ts` `pull` (:1032) → `prepareTurn` → `update` (:639) | Eigen wijzigingen van de gebruiker (Obsidian, Finder) worden vastgelegd als "Eigen wijzigingen" en gaan met de volgende push mee |
| Een wijziging buiten een chat (taak afvinken, skill verplaatsen) | `todayAccess.changed` (:1257) → `recordOwn` (:808) | Vastleggen, en in automatisch ook versturen |
| Weer online | `retry` (:670) | Versturen wat wachtte |

Wat daarbij opvalt:

- **Elke vastlegging veegt de hele map mee.** `stage()` (`sync.ts:367`) neemt alle gewijzigde gedeelde
  bestanden en alle nieuwe `.md`-bestanden. Er zijn twaalf plekken die zo vastleggen (`commit`,
  `commitOwn`), ook bij acties die over één bestand gaan, zoals "Klopt" en "Herstellen".
- **De modus handmatig is niet wat we zoeken.** "Met de knop" legt nog steeds na elke beurt alles lokaal
  vast; de knop "Wijzigingen delen" verstuurt daarna alles. Er valt niets te kiezen.
- **Bijwerken leunt op een schone map.** Omdat alles steeds wordt vastgelegd, is de map vóór een `fetch`
  altijd schoon. `integrate()` (:538) weigert een rebase zodra er iets niet is vastgelegd.
- **De UI stuurt het delen niet aan.** De app roept alleen vóór een prompt `brains.prepare` aan
  (`apps/bonzaiwork/src/backend/live/index.ts:837`); het delen daarna doet de server. De UI laat het
  alleen zien ("Gedeeld met het brein", `turn-line.tsx`).
- **Het sjabloon zegt zelf iets anders dan de app doet.** Het PARACODE-sjabloon voor een projectbrein
  schrijft voor: privémateriaal in een persoonlijke werkruimte, alleen delen wat voor alle leden bedoeld
  is, en geen automatische synchronisatie van een gedeelde map
  (`templates/project-brain/README.md:31-32`, `ARCHITECTURE.md:11-13`, `AGENTS.md:42`,
  `HARNESS/vault/capture.md:23`). Dit plan brengt de app in lijn met het sjabloon.
- **Privé bestaat alleen als uitzondering.** De inbox van een chat (`.opencode/openwork/inbox/`) en
  `_bewaard/` staan in `.git/info/exclude`. Uitgesloten mappen bestonden alleen in het persoonlijke brein, en
  zijn op 17 december 2026 weggehaald (§9b).
  Het sjabloon kent geen veld voor zichtbaarheid; de Registry zegt uitdrukkelijk dat mappen, tags en
  status geen toegang regelen.

Wat **niet** verandert en waar we op kunnen bouwen: de AI doet geen git
([`sync-is-code`](../kennisbank/knowledge/besluiten/breinen/sync-is-code.md)), de geheimenscan en de
grens van 10 MB vóór een commit, de vraagkaart van de
engine (enkele keuze, meerkeuze en vrije tekst; `interaction-cards.tsx`), de voorstelkaart
(`voorkeur_voorstellen`, `identiteit_voorstellen`: de AI stelt voor, de gebruiker klikt, de server
schrijft), en commando's uit `@bonzaiwork/harness` die de composer vanzelf toont.

## 2. Het principe

> Bijwerken blijft vanzelf gaan. Delen gebeurt alleen op verzoek, per onderdeel.

- **Ontvangen** is niet gevoelig: `fetch` bij openen, elke vijf minuten en vóór elke beurt blijft.
- **Versturen** gebeurt alleen nadat de gebruiker heeft gekozen wat er gaat en dat heeft bevestigd.
- **De keuze** maken de gebruiker en de AI samen in de sessie. **Het uitvoeren** blijft code: de server
  schrijft de gekozen notities in de gedeelde laag, legt vast en verstuurt. De AI doet geen git.
- Wat niet gedeeld is, staat in het persoonlijke brein van de gebruiker. Dat houdt zijn vastlegging per
  beurt: daar wordt niets met een team gedeeld, en het is de geschiedenis om iets te herstellen.

## 3. De nieuwe flow

1. De gebruiker stuurt in een sessie van het project een notitie of transcript; de AI maakt notulen. Die
   staan in de werkmap van het project, in het persoonlijke brein van de gebruiker, en zijn dus privé.
2. De gebruiker geeft `/delen` of `/share`, eventueel met een aanwijzing ("alleen de besluiten").
3. De AI zet op een rij wat de sessie opleverde en vraagt met een vraagkaart **wat** er gedeeld wordt:
   de hele notitie, losse onderwerpen (meerkeuze) of iets anders (vrije tekst). **Waar** is in deze fase
   altijd de gedeelde laag van dit project; de kaart noemt het wel.
4. De AI schrijft per gekozen onderdeel een volwaardige notitie volgens de werkwijze van het brein zelf
   (`HARNESS/vault/note-create.md`, `_system/Registry.md`): het juiste type, de verplichte velden, de
   juiste map, de bron erbij. Een passage wordt een notitie die op zichzelf leesbaar is. Niet-gekozen
   onderwerpen komen er niet in voor, ook niet als verwijzing naar een privébestand.
5. De AI biedt de notities aan met het hulpmiddel `brein_delen`. De gebruiker ziet op een deelkaart
   precies wat er gaat en bevestigt.
6. De server controleert (geheimen, grootte, veilige paden), schrijft de notities in de gedeelde laag,
   legt ze vast met de naam van de sessie en verstuurt ze rechtstreeks naar de hoofdbranch (V6). De
   sessie meldt wat er gedeeld is.

## 3a. Het model

**Het idee.** Nu draait een sessie in de map van het project, en die map is het gedeelde brein. Het
persoonlijke brein komt erbij: vier bestanden (`AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md`, `USER.md`,
samen hooguit 32 KiB) gaan in elke chat mee, de rest via de `persoonlijk_brein_*`-hulpmiddelen. Dat
draait om:

- **Het persoonlijke brein is verplicht** en ontstaat bij de eerste start, niet meer via "Maak je agent".
- **Een project maken doet twee dingen:** een map onder `10 Projects/<Project>/` in het persoonlijke
  brein (de werkmap van de sessies), en een eigen map die via git gesynchroniseerd wordt: de gedeelde
  laag van het team.
- **De agent werkt altijd vanuit het persoonlijke brein** en krijgt de gedeelde laag van het project als
  extra context mee.
- **De synchronisatie van de gedeelde laag blijft** zoals hij is: steeds bijwerken.
- **Een key per project blijft**: een project blijft een workspace, en de key hangt aan de workspace
  (`packages/bonzaiwork-litellm/src/keys.ts`).

**Wat dit oplost.** De werkmap en de gedeelde kloon zijn niet meer dezelfde map. De AI schrijft nooit in
de gedeelde kloon, dus die is altijd schoon: bijwerken en versturen blijven zoals ze gebouwd zijn. Alles
wat in een sessie ontstaat is vanzelf privé en heeft geschiedenis in het persoonlijke brein. Het is ook de
opzet die de sjablonen beschrijven: de projectrepository naast het persoonlijke brein, niet erin.

**Wat er verandert.**

| Onderdeel | Nu | Straks |
|---|---|---|
| Instructies, skills en commando's van het team | De engine leest `AGENTS.md` en `.opencode/` uit de map waarin de sessie draait | De app koppelt ze per project uit de kloon, alleen wat uit tekst bestaat (§9a, N) |
| Lezen in het gedeelde brein | Gewone leeshulpmiddelen in de eigen map | Een junction `_gedeeld` in de werkmap |
| Schrijven in het gedeelde brein | Gewone schrijfhulpmiddelen, daarna vastleggen per beurt | Alleen via `brein_delen`: de server schrijft na akkoord; één globale regel sluit schrijven voor de AI af |
| Project maken en een brein van het team ophalen | De kloon wordt het project (`~/BonzaiWork/<naam>`) | Werkmap in het persoonlijke brein plus hub, de kloon op een eigen plek, en de koppeling tussen beide (`BrainRecord.path` is nu de projectmap) |
| Bestanden, taken (`taken.md`), geschiedenis, Updates | Werken op de projectmap als brein | Per onderdeel in §9a |
| Het persoonlijke brein | Een keuze; alleen eigen notities | Verplicht; bevat ook al het projectwerk |
| Eerste start | Eén scherm: projectnaam en key | Het persoonlijke brein erbij |

**Besluiten die dit raakt:** [`project-is-workspace`](../kennisbank/knowledge/besluiten/platform/project-is-workspace.md)
(de workspace wordt de map in het persoonlijke brein), B6 ("een brein is altijd een eigen project"), P1
en P2 (waar een project staat), S3 (het persoonlijke brein is een keuze), §5.1 van het breinenplan
("het persoonlijke brein schrijft nooit naar een projectbrein en omgekeerd") en B3 (vastleggen per beurt).

**Gemeten.** Vier vragen waar dit model op leunt zijn gemeten op de echte engine en server; geen van de
vier houdt het tegen. De antwoorden, en twee dingen die bij de bouw eerst recht moeten (`AGENTS.md` staat
dubbel in de context, en de server schrijft een beurt aan elke workspace toe), staan in
[`delen-op-verzoek-metingen.md`](./delen-op-verzoek-metingen.md).

**Er zijn nog geen gebruikers.** BonzaiWork heeft geen actieve gebruikers en er zijn dus geen breinen in
het veld. Het model vervangt daarom wat er is, voor elk project:

- geen schakelaar en geen oud pad ernaast (V7; het precedent is
  [`ui-v2-volledige-vervanging`](../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md));
- geen overgang: geen bestaande projecten omzetten, geen werkmap verhuizen, geen uitleg bij een update;
- de tests die op vastleggen of delen per beurt leunen (ongeveer 48 van de 112 in
  `packages/bonzaiwork-brains`) worden herschreven, niet verdubbeld;
- de modi `auto` en `manual` voor een projectbrein vervallen.

**Omvang.** Werkdagen voor één ontwikkelaar, geschat uit het lezen van de code:

| Werkpakket | Dagen |
|---|---|
| 1. Persoonlijk brein bij de eerste start | 1,5-2,5 |
| 2. Projectmodel: een project maken en een brein ophalen geven een werkmap in het persoonlijke brein, de hub, de kloon op een eigen plek en de koppeling | 5-7 |
| 3. De contextlaag per project: junction `_gedeeld`, instructies, skills en commando's koppelen, de globale regels, `AGENTS.md` één keer | 3-4 |
| 4. Delen: `brein_delen`, de deelkaart, de server schrijft in de kloon en verstuurt, `/delen` en `/share`, proef met transcripten | 5-7 |
| 5. Beurten aan de juiste workspace toeschrijven; geschiedenis van de werkmap onder de naam van de chat | 1-2 |
| 6. Onderdelen die op de projectmap als brein werken (§9a, K tot en met Q) | 2-3 |
| 7. UI: nieuw project, eerste start, teksten, demo | 3-4 |
| 8. Tests, e2e, documentatie, kennisbank | 3-4 |
| **Totaal** | **ongeveer 24-34** |

Daarnaast gaat er code weg die niemand meer raakt (§9a: de oude modi, de sparse-checkout voor
vertrouwen, de oude sjablonen, de OKF- en ICM-onderdelen). Dat was geschat op 3 tot 5 dagen en zit niet in
het totaal. Het samenvoegen van conflicten blijft, voor een persoonlijk brein met een privérepo (§9d);
de opruiming is daardoor kleiner.

## 4. Niet gekozen

- **De projectmap blijft de werkmap van git, met vastleggen per pad.** Een map met niet-vastgelegd werk
  wordt dan normaal; bijwerken en conflicten moeten daarmee leren omgaan. Dat was het eerste plan (13 tot
  19 dagen), met het zwaarste en riskantste werk in de synchronisatie.
- **Een privémap in het project**, uitgesloten van git: een tweede plek voor hetzelfde, zonder
  geschiedenis en zonder de indeling van een brein.
- **Delen via de toestemmingskaart van de engine**, met alleen de paden: kan niet meer, want de AI schrijft
  niet in de gedeelde laag.
- **Een schakelaar met een noodrem**, en een overgang voor bestaande breinen: er zijn geen gebruikers.

De uitwerking van het eerste plan (impact per onderdeel, risico's, omvang) staat in de geschiedenis van
dit bestand. §5 tot en met §7 zijn daarmee vervallen; de nummers erna zijn gelijk gebleven omdat de
kennisbank en de reviewer ernaar verwijzen.

## 8. Later

- **Organisatieniveau.** Delen naar een ander brein dan dat van het project. De vraag "waar" komt dan
  in de vraagkaart. Het doelbrein moet op de laptop staan, en de AI leest eerst de indeling van dat brein.
  De server schrijft al in een kloon na akkoord, dus dit bouwt daarop voort. Schatting: 3-5 dagen.
- **Opgenomen gesprekken.** Live nog niet gebouwd (`capabilities.recordings` is uit). "Start een sessie
  hierover" stuurt het verslag als bijlage naar een sessie; daarna is het dezelfde flow.
- **Een werkwijze `share` in de sjablonen** (`fonteijne/project-brain-template`), zodat het brein zelf
  zegt hoe delen gaat.

### Na de MVP

Functies die uit de eerste versie blijven en later terug kunnen:

- **Goedkeuren in de app.** Wat gedeeld wordt komt eerst als voorstel, en een teamlid ziet het in
  BonzaiWork met één knop ("Akkoord om op te slaan") die het samenvoegt. Gebruikers zien geen merge
  request en geen git. De app bewaart geen tokens (B2): samenvoegen kan dan niet via de API van GitLab of
  GitHub, wel doordat de app van degene die goedkeurt de branch ophaalt, samenvoegt en verstuurt over SSH.
  **[VERIFIEER]** of dat met beschermde branches werkt voor wie mag goedkeuren.
- **"Wat is er nieuw in je breinen"** (D): een overzicht van wat het team deelde, uit de geschiedenis van
  de gedeelde laag.
- **Wekelijks onderhoud** (E): een routine die het brein naloopt met de werkwijze `review` van het sjabloon.
- **Hulp bij een conflict** (O): de twee versies naast elkaar, of laten samenvoegen door de AI.

## 9. Besloten

Besloten op 11 en 14 december 2026; vastgelegd in de kennisbank als
[Delen op verzoek](../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) en
[Vervangen zonder schakelaar](../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md).

| | Vraag | Besloten |
|---|---|---|
| V0 | Het model uit §3a: helemaal, of in een kleinere snede? | Helemaal, voor elk project, als vervanging: er zijn nog geen breinen in gebruik |
| V1 | Is het persoonlijke brein verplicht, en mag het een eigen repository op afstand hebben? | Verplicht, bij de eerste start. Een eigen repository mag, hoeft niet; standaard lokaal met alleen geschiedenis |
| V3 | Deelt een klik op iets gedeelds (een taak afvinken) meteen dat ene bestand? | Ja, na 5 seconden wachten, zodat een misklik nog teruggedraaid kan worden zonder dat er iets gedeeld is |
| V4 | Wat gebeurt er met bestaande breinen? | Niets: er is geen overgang |
| V5 | Wordt gedeeld werk een volwaardige notitie op zijn eindplek, of eerst een seed in `00 Inbox/`? | Een volwaardige notitie |
| V6 | Deelt een projectbrein rechtstreeks of als voorstel? | Rechtstreeks naar de hoofdbranch, zonder merge request. Gebruikers hoeven niets van git te weten; goedkeuren in de app komt na de MVP (§8) |
| V7 | Vervangen zonder schakelaar, als afwijking van de regel in `AGENTS.md`? | Ja, met het besluit over UI v2 als precedent |
| V8 | Gaan de OKF-onderdelen en de ICM-werkwijzen mee naar het nieuwe model? | Nee (§9a) |
| V9 | Kan een project nog op een bestaande map buiten het persoonlijke brein staan (P1, P2)? | Nee; een bestaande map kan als extra map gekoppeld worden. Die functie bestaat nog niet en komt niet in de MVP (§9d) |

### 9a. Wat er per onderdeel gebeurt

Onderdelen die uitgaan van de oude indeling van een brein (`knowledge/` volgens OKF, `workflows/` volgens
ICM) of van een sessie die ín het brein draait. Besloten op 14 december 2026.

**Kennis (OKF)**

| | Onderdeel | Waar | Besloten |
|---|---|---|---|
| A | De kennislijst op het tabblad Brein en de pagina Agent | `features/brain/knowledge.tsx` | Eruit |
| B | "Klopt" en de vertrouwenstrede bij een notitie | `features/brain/concept-facts.tsx`, de routes `/concept` en `/verify` | Eruit |
| C | De OKF-controle bij het vastleggen | `okf.ts`, aangeroepen in `sync.ts` | Uit de sync. `okf.ts` zelf blijft: de kennisbank van deze repo gebruikt hem (`scripts/bonzaiwork/kennisbank.ts`) |
| D | De routine "Wat is er nieuw in je breinen" | `personal-page.tsx` | Eruit; als functie na de MVP (§8) |
| E | "Wekelijks onderhoud" | `brain-tab.tsx`, vraagt de skill `okf-lint`, die de app niet meer levert | Eruit; als functie na de MVP (§8) |
| F | "Brein inrichten" als sessie | `brain-tab.tsx`, vraagt de skill `icm-architect`, die de app niet meer levert | Eruit. Een lege repository inrichten met het sjabloon blijft |
| G | Zoeken in een ander brein begint bij `knowledge/index.md` | `mcp.ts`, `brein_zoeken` | Aanpassen: beginnen bij `_system/Index.md`, de inhoudsopgave van het sjabloon |
| H | De oude sjablonen en hun schakelaars | `template.ts`, `templates/common/` | Eruit |

**Werkwijzen (ICM)**

| | Onderdeel | Waar | Besloten |
|---|---|---|---|
| I | Werkwijzen in stappen: runs, een stap starten, laten controleren, de controlekaart boven de composer | `workflows.ts`, `features/brain/workflows.tsx`, de routes `/workflows/…` | Eruit |
| J | De controle van stapcontracten bij het vastleggen | `icm.ts`, aangeroepen in `sync.ts` | Eruit |

**Onderdelen die een nieuwe plek krijgen**

| | Onderdeel | Besloten |
|---|---|---|
| K | Taken (`taken.md`) | Beide: eigen taken in de werkmap, teamtaken in de gedeelde laag. Een taak die privé staat kan de gebruiker alsnog met het team delen. Afvinken in de gedeelde laag deelt na 5 seconden (V3) |
| L | Geschiedenis en "Herstellen" | Beide tonen, apart. Iets terugzetten in de gedeelde laag is een deelactie en vraagt een bevestiging |
| M | Updates van een project | Alleen wat er gedeeld is, van wie |
| N | Vertrouwen (kaart "Toestaan", sparse-checkout) | De app koppelt uit de gedeelde laag alleen skills en commando's die uit tekst bestaan. Wat iets kan uitvoeren (koppelingen, plugins, agents, scripts, commando's met shell) laadt niet. Heeft een skill of commando een koppeling nodig, dan legt de gebruiker die zelf aan. De kaart en de sparse-checkout vervallen |
| O | Conflicten | Altijd opmerken, niets kwijtraken: wijzigde een collega dezelfde notitie net eerder, dan wordt de eigen versie niet gedeeld, krijgt de gebruiker een melding en blijft zijn versie in de werkmap. Geen hulp bij samenvoegen in de MVP (§8). Voor `taken.md` en de hub van het project, waar iedereen regels aan toevoegt, behoudt de app beide toevoegingen |
| P | "Deel als nieuw brein" en "Als brein synchroniseren" | Vervangen door één actie op een project (werktitel "Gedeelde laag toevoegen"). De tekst bepaalt een UX-expert; alle teksten staan in `src/copy.ts` en zijn zonder verdere wijziging aan te passen |
| Q | Uitgesloten mappen van het persoonlijke brein | Blijft zoals het is. Vóór de livegang van de MVP beoordelen of het in de nieuwe opzet nog nodig is (§9b). Uitkomst op 17 december 2026: weggehaald |

### 9b. Voorwaarden en poorten voor de livegang van de MVP

**Voorwaarde.** Delen gaat in de MVP rechtstreeks naar de hoofdbranch (V6). De repositories van de
projectbreinen zetten we zelf op: ze moeten zo ingesteld zijn dat teamleden rechtstreeks naar de
hoofdbranch mogen versturen. Het projectbrein-sjabloon schrijft nu een beschermde branch met merge requests
voor; die tekst en de checklist in het sjabloon gaan mee.

**Poort: uitgesloten mappen beoordelen (Q).** Vóór de livegang beslissen of deze functie blijft. De vragen:

- Is hij nog nodig nu een sessie in een project alleen via de hulpmiddelen van het persoonlijke brein bij
  de rest van dat brein komt?
- Wat beschermt hij nog dat de nieuwe opzet niet al beschermt (een sessie in "Mijn agent" zelf)?
- Wat kost het om hem te houden (instelling, regels in de engine, uitzondering in de geschiedenis) tegen
  wat het kost om hem weg te halen?

Uitkomst: houden, vereenvoudigen of weghalen, vastgelegd als besluit.

**Uitkomst (17 december 2026): weghalen.** De eigenaar besliste bij het laatste stoppunt dat de functie weggaat,
zonder vaste privémap ervoor in de plaats. Ze is uit de server en de app gehaald (afwijking P52). Het advies van
de poort (vereenvoudigen) staat in `delen-op-verzoek-fase8/poort-uitgesloten-mappen.md`.

### 9c. Controles en reviewers tijdens de bouw

Wat er nu is staat in de README ("Vóór het pushen"): de pipeline lokaal, de reviewer op DRY, YAGNI en
KISS, en de reviewer op vertrouwelijkheid. Voor elke reviewer geldt: hij rapporteert alleen, de bouwer
lost op, en elke ronde krijgt een nieuwe reviewer.

Wat erbij komt, bij het werkpakket uit §3a waar het voor nodig is:

| Reviewer of toets | Bij werkpakket | Wat hij doet |
|---|---|---|
| Lektoets voor `/delen` | 4 (delen) | Een vaste set transcripten met gemarkeerde gevoelige onderwerpen; een beoordelaar die de notities niet zelf schreef gaat na dat niets wat niet gekozen is in een gedeelde notitie staat |
| `/security-review` | na 4 (delen) | De server schrijft in een kloon en er komt een junction; geen eigen reviewer, het bestaande commando |
| Ontwerp en teksten | 7 (UI) | Screenshots van de demo tegen `DESIGN.md` en `.warden/skills/design-spec-review`: gewone woorden, geen begrippen uit git |
| Gebruikerstest | 4 en 7, zodra de flow klikbaar is | Een agent die de flow headless doorloopt als iemand die het plan niet kent en meldt waar hij vastloopt |

### 9d. Besloten aan het eind van fase 0

Besloten op 14 december 2026, na de metingen en de verkenning van fase 0 (bouwplan §4).

| | Vraag | Besloten |
|---|---|---|
| F1 | Wie beoordeelt een push op vertrouwelijkheid, nu een reviewer zijn vrijgave soms niet mag zetten? | Een pre-push-hook van git zelf, die de push weigert als er geen geldig oordeel komt. Antwoordt de beoordeling niet, dan geeft de gebruiker zelf vrij. Een hook van het type agent is gemeten en niet gekozen: hij laat een push door bij een timeout en mist verschillende manieren om een push te schrijven |
| F2 | Blijft de modus via voorstel (`proposals.ts`)? | Nee, hij gaat weg voor projectbreinen, samen met `auto` en `manual`. De voorstelkaarten voor voorkeuren en identiteit zijn een ander mechanisme en blijven; de deelkaart bouwt daarop voort |
| F3 | Wat gebeurt er met de synchronisatie van een persoonlijk brein met een eigen repository (V1)? | Die blijft, met het bijwerken en het samenvoegen van conflicten. De code maakt geen onderscheid tussen een projectbrein en een persoonlijk brein, alleen of er een repository op afstand is. Weg gaat wat een projectbrein per beurt vastlegt en verstuurt, en de modi |
| F4 | Komt "een bestaande map als extra map koppelen" (V9) in de MVP? | Nee. De functie bestaat niet zoals V9 hem bedoelt; het scherm "Nieuw project" zegt er niets over |
| F5 | Hoe wordt de lektoets gedraaid zonder key voor een model in de bouwomgeving? | Met een agent die de rol van het product speelt. Vóór de livegang draait een mens hem één keer met het model van het product |
| F6 | Wacht de bouw op het samenvoegen van een PR per fase? | Nee. De fasen komen als opeenvolgende reeksen commits op één branch en één PR; de gebruiker voegt samen wanneer hij wil |

## 10. Nog te meten

- Gemeten op 14 december 2026 ([metingen](./delen-op-verzoek-metingen.md) §6.1): een commando stelt de
  vraag niet zelf, maar de AI kan het in een beurt die met een commando begint. Het vraaghulpmiddel van
  de engine heet `question`; de vraag komt als `form.created` met meerkeuze en vrije tekst, de beurt
  wacht, en na het antwoord werkt hij verder met het antwoord in de context. Sluit de gebruiker de vraag,
  dan stopt de beurt. Of een écht model de opdracht in `/delen` opvolgt, blijkt pas in de gebruikerstest.

Wat op macOS en Windows nog gemeten moet worden, staat in
[`delen-op-verzoek-metingen.md`](./delen-op-verzoek-metingen.md) §5.
