# Delen op verzoek: van altijd synchroniseren naar `/delen`

Stand: 14 december 2026. Er is niets van gebouwd. De richting is besloten: het omgekeerde model uit §3a,
als vervanging en zonder schakelaar (§9). §4 tot en met §7 beschrijven de eerdere variant en blijven staan
als vergelijking. De getallen bij "Omvang" zijn schattingen uit het lezen van de code, geen
metingen. Wat nog gemeten moet worden, staat als **[VERIFIEER]**.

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
  `_bewaard/` staan in `.git/info/exclude`. Uitgesloten mappen bestaan alleen in het persoonlijke brein.
  Het sjabloon kent geen veld voor zichtbaarheid; de Registry zegt uitdrukkelijk dat mappen, tags en
  status geen toegang regelen.

Wat **niet** verandert en waar we op kunnen bouwen: de AI doet geen git
([`sync-is-code`](../kennisbank/knowledge/besluiten/breinen/sync-is-code.md)), de geheimenscan en de
grens van 10 MB vóór een commit, de modus via voorstel (`proposals.ts`, gebouwd), de vraagkaart van de
engine (enkele keuze, meerkeuze en vrije tekst; `interaction-cards.tsx`), de voorstelkaart
(`voorkeur_voorstellen`, `identiteit_voorstellen`: de AI stelt voor, de gebruiker klikt, de server
schrijft), en commando's uit `@bonzaiwork/harness` die de composer vanzelf toont.

## 2. Het principe

> Bijwerken blijft vanzelf gaan. Delen gebeurt alleen op verzoek, per onderdeel.

- **Ontvangen** is niet gevoelig: `fetch` bij openen, elke vijf minuten en vóór elke beurt blijft.
- **Versturen** gebeurt alleen nadat de gebruiker heeft gekozen wat er gaat en dat heeft bevestigd.
- **De keuze** maken de gebruiker en de AI samen in de sessie. **Het uitvoeren** blijft code: de server
  legt precies de gekozen bestanden vast en verstuurt ze. De AI doet nog steeds geen git.
- Wat niet gedeeld is, blijft op de laptop van de gebruiker en is als zodanig zichtbaar.

Het persoonlijke brein en een brein zonder repository op afstand (`local_only`) vallen hierbuiten: daar
wordt niets met een team gedeeld, en de vastlegging per beurt is er de geschiedenis om iets te herstellen.

## 3. De nieuwe flow

1. De gebruiker stuurt in een sessie van het project een notitie of transcript; de AI maakt notulen. Die
   blijven privé: in de sessie, en als notitie in het persoonlijke brein van de gebruiker, onder het
   project met dezelfde naam (K1).
2. De gebruiker geeft `/delen` of `/share`, eventueel met een aanwijzing ("alleen de besluiten").
3. De AI zet op een rij wat de sessie opleverde en vraagt met een vraagkaart **wat** er gedeeld wordt:
   de hele notitie, losse onderwerpen (meerkeuze) of iets anders (vrije tekst). **Waar** is in deze fase
   altijd het brein van dit project; de kaart noemt het wel.
4. De AI schrijft per gekozen onderdeel een volwaardige notitie volgens de werkwijze van het brein zelf
   (`HARNESS/vault/note-create.md`, `_system/Registry.md`): het juiste type, de verplichte velden, de
   juiste map, de bron erbij. Een passage wordt een notitie die op zichzelf leesbaar is. Niet-gekozen
   onderwerpen komen er niet in voor, ook niet als verwijzing naar een privébestand.
5. De AI biedt de notities aan met het hulpmiddel `brein_delen`. De gebruiker ziet precies wat er gaat
   en bevestigt (K2).
6. De server controleert (geheimen, grootte, veilige paden, alleen paden in de projectmap), legt alleen die
   bestanden vast met de naam van de sessie, en verstuurt ze: rechtstreeks, of als voorstel met een
   merge request. De sessie meldt wat er gedeeld is.

## 3a. Het omgekeerde model (richting van 11 december 2026)

Na de eerste versie van dit plan is een grotere richting voorgesteld. Die staat hier; §4 tot en met §7
beschrijven nog de variant waarin de projectmap de werkmap van git blijft, en dienen als vergelijking
tot de metingen hieronder gedaan zijn.

**Het idee.** Nu draait een sessie in de map van het project, en die map is het gedeelde brein. Het
persoonlijke brein komt erbij: vier bestanden (`AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md`, `USER.md`,
samen hooguit 32 KiB) gaan in elke chat mee, de rest via de `persoonlijk_brein_*`-hulpmiddelen. Dat
draait om:

- **Het persoonlijke brein is verplicht** en ontstaat bij de eerste start, niet meer via "Maak je agent".
- **Een project maken doet twee dingen:** een map onder `10 Projects/<Project>/` in het persoonlijke
  brein (de werkmap van de sessies), en een eigen map die via git gesynchroniseerd wordt: de gedeelde
  contextlaag van het team.
- **De agent werkt altijd vanuit het persoonlijke brein** en krijgt het gedeelde brein van het project
  als extra context mee.
- **De synchronisatie van het gedeelde brein blijft** zoals hij is: steeds bijwerken.
- **Een key per project blijft**: een project blijft een workspace, en de key hangt aan de workspace
  (`packages/bonzaiwork-litellm/src/keys.ts`).

**Wat dit oplost.** De werkmap en de gedeelde kloon zijn niet meer dezelfde map. De AI schrijft dan nooit
in de gedeelde kloon (de engine-policies sluiten andere breinmappen nu al af, `closedFolders` in
`server-hooks.ts`), dus die kloon is altijd schoon. Het zware en riskante deel van §5.1 (vastleggen per
pad, bijwerken met niet-vastgelegd werk, conflicten) vervalt grotendeels: delen wordt "de server schrijft
de gekozen notities in de kloon en legt vast en verstuurt zoals nu". Alles wat in een sessie ontstaat is
vanzelf privé en heeft geschiedenis in het persoonlijke brein. Het is ook de opzet die de sjablonen
beschrijven: de projectrepository naast het persoonlijke brein, niet erin.

**Wat het kost.** Het projectmodel verandert, en dat raakt meer dan het delen:

| Onderdeel | Wat er nu op leunt dat de sessie in het brein draait | Wat er moet komen |
|---|---|---|
| Instructies, skills en commando's van het team | De engine leest `AGENTS.md` en `.opencode/` uit de map waarin de sessie draait | Per project inladen uit de kloon; nu kan dat alleen globaal (config-map van de engine) of via de map zelf |
| Lezen in het gedeelde brein | Gewone leeshulpmiddelen in de eigen map | Een uitzondering per project op de gesloten mappen, of `brein_lezen` en `brein_zoeken` zonder vraag |
| Schrijven in het gedeelde brein | Gewone schrijfhulpmiddelen, daarna vastleggen per beurt | Alleen via `brein_delen`: de server schrijft na akkoord (K2-2 wordt de basis in plaats van de uitbreiding) |
| Project maken en een brein van het team ophalen | De kloon wordt het project (`~/BonzaiWork/<naam>`) | Werkmap in het persoonlijke brein plus hub, de kloon op een eigen plek, en de koppeling tussen beide (`BrainRecord.path` is nu de projectmap) |
| Bestanden, werkwijzen (`workflows/`), taken (`taken.md`), "Klopt", Updates | Werken op de projectmap als brein | Per onderdeel kiezen: werkmap, kloon of beide |
| Bestaande projecten | De map is de kloon; chats horen bij de map; het id van een workspace is een hash van het pad (`apps/server/src/workspaces.ts`) | Naast elkaar laten bestaan of omzetten; omzetten mag geen chats kosten |
| Projecten op een bestaande map (geen brein) | De map is het project (P1, P2) | Bepalen of die map de werkmap blijft of een extra map wordt |
| Het persoonlijke brein | Alleen eigen notities, geschiedenis met alleen Markdown | Bevat straks al het projectwerk, ook bestanden die geen notitie zijn; en heeft het een eigen repository op afstand, dan gaat privé projectwerk daarheen |
| Eerste start | Eén scherm: projectnaam en key | Het persoonlijke brein erbij; bestaande gebruikers krijgen het bij de update |

**Besluiten die dit raakt:** [`project-is-workspace`](../kennisbank/knowledge/besluiten/platform/project-is-workspace.md)
(de workspace wordt de map in het persoonlijke brein), B6 ("een brein is altijd een eigen project"), P1
en P2 (waar een project staat), S3 (het persoonlijke brein is een keuze) en §5.1 van het breinenplan
("het persoonlijke brein schrijft nooit naar een projectbrein en omgekeerd"). B3 vervalt ook hier.

**Gemeten (11 december 2026).** De vier vragen die hier open stonden zijn gemeten op de echte engine
en server; alles staat in [`delen-op-verzoek-metingen.md`](./delen-op-verzoek-metingen.md). Geen van de
vier houdt het model tegen.

| Vraag | Antwoord | Wat het betekent |
|---|---|---|
| Per project instructies, skills en commando's laden uit de kloon | Ja, via `instructions` en `skills` in de `opencode.json` van de werkmap of via junctions; ook in sub-taken, en live na een pull. De MCP's en plugins van de kloon laden niet | Geen nieuw mechanisme; vertrouwen wordt eenvoudiger, want alleen wat de app koppelt laadt |
| Een project als workspace in het persoonlijke brein | Ja. `AGENTS.md`, skills, commando's en `opencode.json` van het persoonlijke brein erboven komen vanzelf mee | Eigen skills gelden daar zonder samenstellen. `AGENTS.md` staat dubbel in de context en moet één keer |
| Chats als de werkmap verhuist | Niet vanzelf: de server bewaart per chat de thuismap. Met een omzetting (thuismap plus `session/move` in de engine) gaan ze mee, met geschiedenis. Blijft de map staan en gaat alleen de kloon eruit, dan verandert er niets | De kleinere stap kost geen chats; echt verhuizen vraagt een functie op de server |
| Regels per project (lezen in de eigen kloon) | Nee, een project kan een globale regel niet opheffen. Het hoeft ook niet: een junction `_gedeeld` in de werkmap geeft lezen, één globale regel `edit:_gedeeld/*` sluit schrijven af | De gedeelde laag is te lezen als gewone bestanden; schrijven doet alleen de server |

Bijvangst, los van dit plan: de server schrijft een beurt toe aan elke workspace die hij volgt, omdat
de eventstroom van de engine niet per map is. Een beurt in het ene project legt nu het persoonlijke brein
vast onder de naam van die chat (metingen §2.3). In het omgekeerde model moet dat eerst recht.

**Omvang na de metingen.** De metingen maken het werk niet kleiner, wel zekerder: er is geen onderdeel
meer waarvan onbekend is of het kan. Werkdagen voor één ontwikkelaar, nog steeds een schatting uit de
code:

| Werkpakket | Dagen |
|---|---|
| 1. Persoonlijk brein verplicht bij de eerste start, ook voor bestaande gebruikers | 2-3 |
| 2. Projectmodel: een project maken en een brein van het team ophalen geven een werkmap in het persoonlijke brein, de hub, de kloon op een eigen plek en de koppeling (`BrainRecord.path` los van de werkmap) | 6-8 |
| 3. De contextlaag per project: junction `_gedeeld`, instructies, skills en commando's koppelen na vertrouwen, de globale regels, `AGENTS.md` één keer | 3-4 |
| 4. Delen: `brein_delen`, de deelkaart, de server schrijft in de kloon en verstuurt, `/delen` en `/share`, proef met transcripten | 6-8 |
| 5. Beurten aan de juiste workspace toeschrijven; geschiedenis van de werkmap onder de naam van de chat, nu met opzet | 1-2 |
| 6. Onderdelen die op de projectmap als brein werken: Bestanden, werkwijzen, taken, "Klopt", Updates, het tabblad Brein | 4-6 |
| 7. Bestaande projecten: de kloon uit de map halen (chats blijven); een werkmap echt verhuizen met thuismap en id | 4-6 |
| 8. UI: nieuw project, eerste start, teksten, demo | 4-5 |
| 9. Tests, e2e, documentatie, kennisbank | 3-4 |
| **Totaal** | **33-46** |

Twee kleinere sneden:

- **Alleen nieuwe projecten** (pakketten 1 tot en met 5 en 9, zonder 6 voor wat een nieuw project niet
  gebruikt): ongeveer 20 tot 27 dagen. Bestaande brein-projecten delen dan nog per beurt.
- **Daarbij bestaande brein-projecten omzetten zonder te verhuizen** (de kloon uit de map, de map blijft
  de werkmap): ongeveer 3 tot 4 dagen erbij. Daarmee werkt het scenario van de projectmanager ook in
  een bestaand project.

**Een kleinere stap in dezelfde richting.** De winst zit in "werkmap en gedeelde kloon zijn twee mappen",
niet in waar de werkmap staat. Blijft de werkmap van een bestaand project waar hij is en komt alleen de
kloon op een eigen plek (met de hub in het persoonlijke brein als koppeling), dan blijven chats, keys en
routines staan; dat is gemeten. Nieuwe projecten kunnen dan in het persoonlijke brein beginnen.

### Uitgangspunt: breinen worden nog niet gebruikt (11 december 2026)

BonzaiWork heeft nog geen actieve gebruikers en er zijn dus geen breinen in het veld. Dat verandert het
plan: er hoeft niets omgezet te worden en er hoeven geen twee werkwijzen naast elkaar te bestaan. De drie
sneden hierboven vallen samen tot één: het omgekeerde model voor elk project, als vervanging.

Wat vervalt:

- **Bestaande projecten** (pakket 7): geen kloon uit een map halen, geen werkmap verhuizen, geen
  omzetting van thuismappen op de server en dus geen regel in `PATCHES.md` daarvoor.
- **De schakelaar en het oude pad** (K6): vastleggen per beurt wordt vervangen, niet uitgeschakeld. Het
  precedent is de nieuwe UI ([`ui-v2-volledige-vervanging`](../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md)).
  `AGENTS.md` vraagt een schakelaar voor gedrag dat gebruikers zien; zonder gebruikers ziet niemand
  een verandering. Dit is een afwijking van die regel en moet als besluit vastgelegd worden (V7).
- **De overgang**: geen eenmalige uitleg, geen keuze voor vastleggingen die nog niet verstuurd zijn, geen
  persoonlijk brein achteraf aanmaken voor bestaande gebruikers.
- **Twee reeksen tests**: de ongeveer 48 tests die op vastleggen of delen per beurt leunen worden
  herschreven in plaats van verdubbeld.
- **De modi** `auto` en `manual` voor een projectbrein: er blijft "delen op verzoek", rechtstreeks of als
  voorstel, en alleen lezen.

Wat kleiner wordt:

- **Onderdelen die op de projectmap als brein werken** (pakket 6). De OKF-onderdelen ("Klopt", de
  kennislijst, de nieuwsroutine, het wekelijks onderhoud) en de ICM-werkwijzen doen in een brein van het
  PARACODE-sjabloon nu al niets. Zonder oude breinen hoeven ze niet mee naar het nieuwe model (V8).
- **Het projectmodel** (pakket 2): één manier om een project te maken en één om een brein op te halen,
  zonder het oude pad waarin de kloon het project is.

Wat blijft: de metingen, de contextlaag per project, het delen zelf, de toeschrijving van beurten en het
persoonlijke brein bij de eerste start.

| Werkpakket | Was | Zonder bestaande breinen |
|---|---|---|
| 1. Persoonlijk brein bij de eerste start | 2-3 | 1,5-2,5 |
| 2. Projectmodel | 6-8 | 5-7 |
| 3. De contextlaag per project | 3-4 | 3-4 |
| 4. Delen: `brein_delen`, deelkaart, `/delen` en `/share`, proef met transcripten | 6-8 | 5-7 |
| 5. Beurten aan de juiste workspace toeschrijven | 1-2 | 1-2 |
| 6. Onderdelen die op de projectmap als brein werken | 4-6 | 2-3 |
| 7. Bestaande projecten | 4-6 | 0 |
| 8. UI | 4-5 | 3-4 |
| 9. Tests, e2e, documentatie, kennisbank | 3-4 | 3-4 |
| **Totaal** | **33-46** | **ongeveer 24-34** |

Daarnaast kan er code weg die niemand meer raakt: de oude modi, het samenvoegen van conflicten door de AI,
"Bewaar mijn versie apart", de sparse-checkout voor vertrouwen, de oude sjablonen en `BONZAIWORK_HARNESS=0`.
Dat is 3 tot 5 dagen opruimen en kan na de bouw; het zit niet in het totaal.

Het grootste verschil zit niet in de dagen maar in het risico: het enige onderdeel dat een upstream-bestand
van de server raakte (chats meenemen bij een verhuizing) is weg.

## 4. Ontwerpkeuzes

Elke open keuze heeft een advies. Voor K1 is de richting gekozen; K2 bepaalt het grootste deel van de
spreiding in de omvang.

### K1. Waar staat werk dat nog niet gedeeld is?

**Gekozen richting (11 december 2026): privé werk staat in het persoonlijke brein.** Het persoonlijke brein
(het sjabloon `bonzaiwork-brain`) heeft dezelfde indeling als een projectbrein, met onder `10 Projects/`
dezelfde projecten: `10 Projects/<Project>/Resources/Meetings/`, `ADRs/`, `Sources/` en `Notes/`. Notulen
uit een sessie komen daar, met de `persoonlijk_brein_*`-hulpmiddelen die in elk project al werken.
`/delen` maakt van wat daar staat een notitie op dezelfde plek in het projectbrein.

Waarom dit past:

- Het is wat de sjablonen zelf voorschrijven: het persoonlijke brein is de plek voor eigen vastlegging en
  privécontext, het projectbrein voor wat bewust gedeeld is (`templates/project-brain/ARCHITECTURE.md:5`).
- Privé werk heeft er geschiedenis: het persoonlijke brein wordt per beurt vastgelegd, lokaal of naar de
  eigen repository van de gebruiker.
- Type, velden en map zijn in beide breinen gelijk (dezelfde Registry), dus een notitie verhuist zonder
  vertaling. Alleen wat niet gekozen is en verwijzingen naar privénotities blijven achter.
- `/onthoud` doet het omgekeerde al: uit een projectsessie schrijven in het persoonlijke brein.

Wat er wel bij komt:

- **De projectmap blijft de werkmap van git.** De AI en de gebruiker kunnen er nog steeds in schrijven,
  dus het stoppen met vastleggen per beurt en het delen per pad (§5.1) blijven nodig. Het persoonlijke
  brein vervangt alleen de plek voor privé werk, niet die ingreep.
- **De hub van het project** in het persoonlijke brein moet bestaan (`10 Projects/<Project>/<Project>.md`).
  Bestaat hij niet, dan stelt de AI voor hem te maken en wacht op akkoord, zoals `/onthoud` nu doet.
- **Niet elke gebruiker heeft een persoonlijk brein** ("Maak je agent" is een keuze). Zonder persoonlijk
  brein blijven notulen in de sessie en werkt `/delen` vanuit de sessie zelf (V1).
- **Dat notulen in het persoonlijke brein komen is een instructie**, geen code. Schrijft de AI toch in de
  projectmap, dan is dat niet gedeeld tot iemand het deelt; het staat wel op de lijst "Niet gedeeld".

Niet gekozen:

- **Een privémap in het project** (`_prive/`, uitgesloten van git): een tweede plek voor hetzelfde, zonder
  geschiedenis en zonder de indeling van een brein.
- **De gedeelde map op slot**, waarin alleen de server schrijft: breekt eigen bewerkingen in Obsidian,
  werkwijzen en routines die in het brein schrijven.

### K2. Hoe bevestigt de gebruiker wat er gaat?

| | Variant | Voor | Tegen |
|---|---|---|---|
| 1 | **Toestemmingskaart van de engine** (advies voor de eerste versie). De AI schrijft de notities in de map en roept `brein_delen` aan met de paden; die actie staat op `ask`, zoals `brein_lezen` nu. De kaart noemt de bestanden. | Bestaande kaart, weinig nieuwe UI. De klik is code, geen instructie. | De kaart toont paden, niet de inhoud; die staat in de sessie en in de map. |
| 2 | **Eigen deelkaart** met voorbeeld per notitie, afvinken per notitie en "Delen". De AI geeft de inhoud mee; de server schrijft pas na akkoord. | De gebruiker ziet exact wat de laptop verlaat. Niets in de map vóór akkoord. Werkt ook naar een ander brein (§8). | Nieuwe kaart, opslag en routes; ongeveer een week extra. |

Advies: **beginnen met 1, daarna 2.** De hoofdprimitief op de server ("leg precies deze paden vast en
verstuur ze") is voor beide dezelfde.

### K3. Wat nooit gedeeld kan worden

`brein_delen` neemt alleen paden in de projectmap aan. Paden in het persoonlijke brein, in `_bewaard/`
en in de inbox van een chat weigert de server, wat de AI ook vraagt. Een privénotitie komt dus alleen
in het projectbrein als nieuwe notitie die de gebruiker heeft bevestigd, nooit als kopie van het bestand.

### K4. De modi

Er hoeft geen modus bij; de betekenis verschuift. Geldt voor projectbreinen met een repository op afstand.

| Modus | Nu | Straks |
|---|---|---|
| `auto` "Na elke beurt" | standaard | vervalt voor projectbreinen (blijft alleen bestaan zolang de schakelaar uit K6 uit staat) |
| `manual` "Met de knop" | alles lokaal vastleggen, knop verstuurt alles | **standaard**, "Op verzoek": niets vanzelf, `/delen` of een keuze op het tabblad Brein |
| `proposal` "Als voorstel" | na elke beurt naar een branch met merge request | op verzoek naar een branch met merge request; past bij "topic branch en merge request" uit het sjabloon |
| `read_only` | nooit | ongewijzigd |

### K5. Wijzigingen buiten `/delen`

- **Eigen bewerkingen** (Obsidian) en wat de AI in een gewone beurt in een gedeelde notitie verandert:
  blijven staan als "niet gedeeld", zichtbaar op het tabblad Brein, daar aan te vinken en te delen.
- **Een klik op iets gedeelds** (een taak afvinken in `taken.md`, "Klopt", "Herstellen", "Inrichten"):
  open vraag V3. Advies: de klik is het verzoek, dus die ene wijziging wordt gedeeld, maar alleen dat
  ene bestand.
- **Routines** die in een projectbrein schrijven: het resultaat blijft niet gedeeld en de routine eindigt
  met een verzoek om te delen dat op de gebruiker wacht (zoals R2).

### K6. Achter een schakelaar

Dit verandert gedrag dat gebruikers zien, dus het komt achter een schakelaar die zonder release uit kan:
een instelling in `brains.json` met `BONZAIWORK_SHARE_ON_REQUEST=0` als noodrem, naar het voorbeeld van
dromen (`dreams.json`, `BONZAIWORK_DREAMING=0`). Uit: alles werkt zoals nu.

## 5. Impact per onderdeel

### 5.1 Synchronisatie (`packages/bonzaiwork-brains/src/sync.ts`): zwaar

- **Vastleggen per pad.** `stage()` en `commit()` krijgen een lijst paden in plaats van "alles". Alle
  twaalf aanroepen worden nagelopen, naast `finishTurn` en `update` ook `share`, `recordOwn`, `verify`,
  `restoreFile`, `revertCommit`, `setUp`, `firstShare`, `startAiMerge`, `keepMineApart` en `attachRemote`.
- **Einde van een beurt.** `finishTurn` legt voor een projectbrein met een repository op afstand niets
  meer vast; voor het persoonlijke brein en `local_only` blijft het zoals het is.
- **Bijwerken met niet-vastgelegd werk.** `update()` legt eigen wijzigingen niet meer vast. Een
  fast-forward werkt zolang de ander geen bestand wijzigde dat hier ook gewijzigd is; anders wacht het
  bijwerken met een duidelijke melding (die bestaat al: `localChanges`).
- **Delen.** Nieuw: ophalen, bijwerken, controleren, de gekozen paden vastleggen, versturen. Wint iemand
  anders de race, dan wordt de vastlegging teruggenomen, opnieuw bijgewerkt en opnieuw geprobeerd
  (hooguit drie keer), zodat er nooit een rebase over niet-vastgelegd werk loopt. **[VERIFIEER]** dat dit
  met de meegeleverde git zo werkt, ook op Windows.
- **Conflict.** Alleen nog als twee mensen dezelfde notitie delen. "Bewaar mijn versie apart" blijft;
  "Laat de AI het samenvoegen" gaat ervan uit dat alles is vastgelegd en moet worden aangepast of in de
  eerste versie voor dit geval uit.
- **Status.** `unshared` wordt de lijst van alles wat niet gedeeld is (gewijzigd, nieuw, te groot, geen
  Markdown), niet alleen wat nu "niet vanzelf meegaat". `ahead` betekent voortaan "gedeeld, wacht op
  verzenden" (offline).
- **OKF-breinen.** `index.md`, `log.md` en `generated` schrijft de sync bij een commit; bij delen per pad
  gaan die afgeleide bestanden met de gekozen notities mee.
- **Overgang.** Een brein dat nog vastleggingen heeft die niet verstuurd zijn (handmatig, offline): de
  gebruiker kiest één keer tussen alsnog delen en terugnemen naar "niet gedeeld".

### 5.2 Server (`server-hooks.ts`, `mcp.ts`, `registry.ts`): middel

- `finish`, `pull`, `todayAccess.changed` en `retry` volgen het nieuwe gedrag. `retry` verstuurt alleen
  nog wat de gebruiker al deelde terwijl hij offline was.
- MCP-hulpmiddel `brein_delen` op de server `breinen`, met `ask` in `ENGINE_PERMISSIONS` (K2-1), of met
  een eigen kaart, opslag en routes (K2-2).
- `POST /bonzaiwork/brains/:id/sync` krijgt een lijst paden; `GET …/status` geeft de nieuwe lijst
  "niet gedeeld".
- De app-regels in de globale instructies: in een projectbrein gaat werk uit een sessie naar het
  persoonlijke brein (onder het project met dezelfde naam), en delen gaat via `/delen`.
- De schakelaar uit K6 en de standaardmodus bij registreren (`registry.ts`, nu `auto`).

### 5.3 Commando's (`packages/bonzaiwork-harness`): klein in code, middel in afstemmen

- Nieuw: `commands/delen.md` en `commands/share.md` (de composer kent geen aliassen; twee bestanden met
  dezelfde tekst).
- Aanpassen: `/onthoud` ("Schrijf niets in het projectbrein; dat gebeurt al" klopt niet meer),
  `/session-close` en `/capture` waar ze ervan uitgaan dat schrijven delen is.
- `harness.json` naar een nieuwe versie, `manifest` draaien.
- Het echte werk is de tekst afstemmen op echte transcripten: wordt een passage een notitie die op
  zichzelf staat, en lekt er niets uit de onderwerpen die niet gekozen zijn? Dat laatste verdient een
  vaste proef met voorbeeldtranscripten.

### 5.4 UI (`apps/bonzaiwork/src`): klein (K2-1) tot middel (K2-2)

- `backend/types.ts`, `backend/live/brains.ts` en `backend/demo/brains.ts`: `share` met paden, de nieuwe
  statuslijst, de demostaten (`?brein=niet-gedeeld`).
- `features/brain/brain-tab.tsx`: de lijst "Niet gedeeld" met aanvinken en "Delen" in plaats van
  "Wijzigingen delen"; de moduskeuze en de teksten (`copy.ts:1182`).
- `features/brain/turn-line.tsx`: "Gedeeld met het brein" alleen nog na een deelactie.
- `features/brain/model.ts`: labels en chip voor "niet gedeeld".
- De toestemmingskaart voor `brein_delen` in gewone woorden (`lib`, "tools in woorden"), of de eigen
  deelkaart in de sessie en op Voor jou (K2-2).
- Een eenmalige uitleg bij de overgang ("Delen gaat voortaan op verzoek").
- `DESIGN.md` volgen, screenshots van nieuwe UI in de PR.

### 5.5 Tests

Van de 112 tests in `packages/bonzaiwork-brains` raken er ongeveer 48 aan vastleggen of delen per beurt
(`sync.test.ts` 23 van 25, `okf.test.ts` 8, `todos.test.ts` 5, `server-hooks.test.ts` 5). De testwereld
begint in `auto`. Zolang de schakelaar bestaat, blijven die tests gelden voor het oude pad en komt er een
tweede reeks voor delen op verzoek: ongeveer 25 tot 30 nieuwe tests, en de e2e (`e2e/brains.e2e.ts`, drie
controles die op vastleggen na een beurt leunen) krijgt een tweede doorloop. In de app zijn er nauwelijks
tests op het tabblad Brein; die komen erbij voor de nieuwe lijst.

### 5.6 Documentatie en kennisbank

- Nieuw besluit "Delen op verzoek"; `per-beurt-vastleggen.md` (B3) wordt `deprecated` met een link.
- Bijwerken: `modi-per-brein.md` (B4), `sync-is-code.md` (het moment `Stop`), `architectuur/breinen.md`
  (de tabel "Momenten"), `begrippen/brein.md`, de README ("Genomen beslissingen"), `brein-beheer.md` §3-4,
  de release notes.
- `project-breinen-plan.md` blijft als bron staan (de kennisbank verwijst ernaar) met een regel bovenaan.

## 6. Risico's

| Risico | Wat we eraan doen |
|---|---|
| **Niet-gekozen inhoud lekt toch**, omdat de AI een notitie schrijft waar meer in staat dan gekozen | De bevestiging gaat over de echte bestanden; een vaste proef met transcripten; een bestand uit het persoonlijke brein kan nooit mee (K3) |
| **Geen geschiedenis voor wat in de projectmap staat en niet gedeeld is**: "Herstellen" werkt nu op vastleggingen per beurt | Privé werk staat in het persoonlijke brein en heeft daar geschiedenis (K1). Voor losse wijzigingen in de projectmap: voor nu benoemen, later een lokale geschiedenis buiten de map (§8) |
| **De hub in het persoonlijke brein heet anders dan het project**, zodat notulen op de verkeerde plek komen | De AI zoekt de hub eerst (`project-create` stap 1) en vraagt bij twijfel; **[VERIFIEER]** hoe vaak namen uiteenlopen |
| **Het team loopt achter**, omdat niemand meer deelt | "Niet gedeeld" zichtbaar maken (tabblad Brein, chip); eventueel later een zachte herinnering aan het eind van een sessie |
| **Bijwerken loopt vast** op een notitie die hier gewijzigd en elders gedeeld is | De bestaande melding met "Bewaar mijn versie apart"; meten hoe vaak het voorkomt |
| **Bestaande breinen** met vastleggingen die nog niet verstuurd zijn | De eenmalige keuze uit §5.1 |
| **Een ander teamlid heeft de oude app** en deelt nog per beurt | Geen technisch conflict (het blijft git), wel een verwachting: release notes en de eenmalige uitleg |
| **Notities die niet aan de Registry voldoen** | De werkwijze van het brein volgen; in de modus via voorstel controleert de CI van de repository. Een controle in de app zelf hoort bij PR B van het harnasplan (`paracode.ts`) |

## 7. Omvang

Werkdagen voor één ontwikkelaar, uit het lezen van de code. De spreiding zit vooral in §5.1.

| Werkpakket | Eerste versie (K2-1) | Volledig (K2-2 erbij) |
|---|---|---|
| 0. Metingen en besluiten (de **[VERIFIEER]**-punten, V1-V6) | 1-2 | 1-2 |
| 1. Synchronisatie: per pad, einde beurt, bijwerken, delen, overgang, tests | 5-7 | 5-7 |
| 2. Server: haken, `brein_delen`, routes, instructies, schakelaar | 2-3 | 4-5 |
| 3. Commando's `/delen` en `/share`, bestaande commando's, proef met transcripten | 2-3 | 2-3 |
| 4. UI: lijst "Niet gedeeld", modi, teksten, demo, eenmalige uitleg | 2-3 | 5-6 |
| 5. Documentatie en kennisbank | 1 | 1 |
| **Totaal** | **13-19 dagen** | **18-24 dagen** |

Volgorde in PR's, elk achter de schakelaar en elk op zichzelf te mergen:

1. **Synchronisatie per pad** (werkpakket 1 zonder gedragswijziging: alle bestaande aanroepen leggen
   alleen hun eigen paden vast). Kan los, en maakt de rest kleiner.
2. **Delen op verzoek op de server** (einde beurt, bijwerken, `brein_delen`, schakelaar, uit).
3. **Commando's** `/delen` en `/share`.
4. **UI** en de schakelaar aan voor nieuwe breinen.
5. **Overgang** voor bestaande breinen, documentatie, kennisbank.
6. Later: de eigen deelkaart (K2-2).

## 8. Later, en wat dit plan daarvoor regelt

- **Organisatieniveau.** Delen naar een ander brein dan dat van het project. De vraag "waar" komt dan
  in de vraagkaart. De AI kan niet in de map van een ander brein schrijven (de engine-policies sluiten
  die af), dus daar schrijft de server na akkoord: dat is K2-2. Het doelbrein moet op de laptop staan
  ("alleen breinen die al op deze laptop staan"), en de AI leest eerst de indeling van dat brein.
  Schatting: 3-5 dagen bovenop K2-2.
- **Geschiedenis voor wat niet gedeeld is**, in een eigen git-map buiten het project. 3-4 dagen.
- **Opgenomen gesprekken.** Live nog niet gebouwd (`capabilities.recordings` is uit). "Start een sessie
  hierover" stuurt het verslag als bijlage naar een sessie; daarna is het dezelfde flow.
- **Een werkwijze `share` in de sjablonen** (`fonteijne/project-brain-template`), zodat het brein zelf
  zegt hoe delen gaat. Bestaande breinen werken niet bij vanuit het sjabloon (PR B van het harnasplan).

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

## 9. Besloten en nog open

Besloten op 11 en 14 december 2026; vastgelegd in de kennisbank als
[Delen op verzoek](../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) en
[Vervangen zonder schakelaar](../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md).

| | Vraag | Besloten |
|---|---|---|
| V0 | Het omgekeerde model (§3a): helemaal, of in een kleinere snede? | Helemaal, voor elk project, als vervanging: er zijn nog geen breinen in gebruik |
| K1 | Waar staat werk dat nog niet gedeeld is? | In het persoonlijke brein, dat verplicht wordt bij de eerste start |
| V4 | Wat gebeurt er met bestaande breinen? | Niets: er is geen overgang |
| V5 | Wordt gedeeld werk een volwaardige notitie op zijn eindplek, of eerst een seed in `00 Inbox/`? | Een volwaardige notitie |
| V7 | Vervangen zonder schakelaar, als afwijking van de regel in `AGENTS.md`? | Ja, met het besluit over UI v2 als precedent |
| V8 | Gaan de OKF-onderdelen en de ICM-werkwijzen mee naar het nieuwe model? | Nee; per onderdeel op slot of eruit |
| V9 | Kan een project nog op een bestaande map buiten het persoonlijke brein staan (P1, P2)? | Nee; een bestaande map kan als extra map gekoppeld worden |
| V1 | Mag het persoonlijke brein een eigen repository op afstand hebben, nu er projectwerk in komt? | Het mag, het is niet verplicht. Standaard lokaal met alleen geschiedenis |
| V3 | Deelt een klik op iets gedeelds (een taak afvinken) meteen dat ene bestand (K5)? | Ja, na 5 seconden wachten, zodat een misklik nog teruggedraaid kan worden zonder dat er iets gedeeld is |

Vervallen door het omgekeerde model: V2 (de toestemmingskaart als eerste stap). De AI schrijft niet meer in
de gedeelde laag, dus de server schrijft na akkoord en de eigen deelkaart is de basis.

| V6 | Deelt een projectbrein rechtstreeks of als voorstel? | In de MVP rechtstreeks naar de hoofdbranch, zonder merge request. Gebruikers hoeven niets van git te weten; goedkeuren in de app komt na de MVP (§8) |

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
| Q | Uitgesloten mappen van het persoonlijke brein | Blijft zoals het is. Vóór de livegang van de MVP beoordelen of het in de nieuwe opzet nog nodig is (§9b) |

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

## 10. Nog te meten

- **[VERIFIEER]** Een commando kan in de v2-engine een vraagkaart met meerkeuze en vrije tekst stellen en
  op het antwoord verder werken.
- **[VERIFIEER]** `ask` op `breinen_brein_delen` toont de paden uit de aanroep in de toestemmingskaart
  (bij `brein_lezen` leest de UI het brein uit de aanroep).
- **[VERIFIEER]** Fast-forward met niet-vastgelegd werk, en het terugnemen van een vastlegging na een
  geweigerde push, met de meegeleverde git op macOS, Linux en Windows.
- **[VERIFIEER]** Hoe vaak raakt een gewone beurt nu een al gedeelde notitie aan? Dat bepaalt hoe vaak
  bijwerken straks moet wachten.
