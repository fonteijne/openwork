# Delen op verzoek: bouwplan in fasen

Bij: [`delen-op-verzoek.md`](./delen-op-verzoek.md) (het plan) en
[`delen-op-verzoek-metingen.md`](./delen-op-verzoek-metingen.md) (de metingen). Stand: 16 december 2026.
Fase 0 tot en met 5 zijn gebouwd, gepusht en vrijgegeven; de bevindingen van de reviews van fase 5 staan in `delen-op-verzoek-fase5/`. Fase 6 is gebouwd, gereviewd en gepusht (`delen-op-verzoek-fase6/`). Fase 7 is gebouwd, gereviewd, gepusht en op 16 december 2026 vrijgegeven (`delen-op-verzoek-fase7/`, met de lijst teksten voor de UX-expert). Fase 8 is gebouwd, gereviewd en gepusht (`delen-op-verzoek-fase8/`, met het advies over uitgesloten mappen) en stond op 17 december 2026 bij het laatste stoppunt. De eigenaar besliste daar dat uitgesloten mappen weggaan; dat is de laatste ronde van fase 8. De lijst van wat in de bouwomgeving niet kon, staat in de PR-tekst en hieronder bij fase 8. Wat anders liep dan dit bestand of het plan zegt,
staat in [`delen-op-verzoek-afwijkingen.md`](./delen-op-verzoek-afwijkingen.md).

Dit bestand is de opdracht voor een **regie-agent**: een agent die het werk verdeelt over subagents, hun
resultaat samenvoegt en bewaakt dat elke fase af is voordat de volgende begint. Wat er gebouwd wordt en
waarom staat in het plan; dit bestand zegt alleen in welke volgorde, door wie en wanneer iets af is.
Spreken dit bestand en het plan elkaar tegen, dan geldt het plan (§3a, §9, §9a, §9b) en meld je het
verschil aan de gebruiker.

## Zo lees je dit

1. Lees eerst `AGENTS.md`, het plan, de metingen en in `docs/bonzaiwork/README.md` het deel "Vóór het
   pushen". Lees geen broncode: dat doen de subagents.
2. Werk de fasen in volgorde af. Binnen een fase lopen de taken in dezelfde **ronde** tegelijk, elk in een
   eigen subagent.
3. Een fase is af als alles onder "Af als" klopt. Sla geen punt over en meld eerlijk wat niet lukte.
4. Stop alleen op een **stoppunt** (§2) of als iets de bouw echt blokkeert. In alle andere gevallen ga je
   door.

## 1. Regels voor de regie-agent

**Wat je zelf doet.** Verdelen, samenvoegen, de controles draaien, committen, pushen, de PR bijwerken en
de gebruiker op de hoogte houden. Je schrijft zelf geen productcode en beoordeelt geen werk dat je zelf
hebt samengevoegd: daarvoor zijn de bouwers en de reviewers.

**Wat altijd geldt.**

- De regels van de repo: alleen pnpm; geen `any`, geen typecast en geen `as` tenzij het niet anders kan;
  een upstream-bestand zo min mogelijk raken, en elke wijziging of elk nieuw bestand buiten de eigen
  mappen krijgt een rij in `PATCHES.md` (`check-patches.mjs` blokkeert anders).
- **Geen schakelaar en geen oud pad ernaast** (V7). Wat vervangen wordt, gaat weg in dezelfde fase.
- **De AI in het product doet geen git** en BonzaiWork bewaart geen tokens: alles wat vastlegt of
  verstuurt is code op de server, over SSH.
- **Vertrouwelijkheid.** De repo is openbaar. Geen branchnaam, commit, PR-tekst, fixture of screenshot
  maakt een klant, prospect, partner of buitenstaander herkenbaar. Proefmateriaal (transcripten, namen van
  projecten en mensen) is verzonnen. Vind je een lek dat al gepusht is: meld het, herschrijf geen
  geschiedenis.
- **De kennisbank** (`docs/bonzaiwork/kennisbank`): `log.md`, `index.md` en de `generated`-velden schrijft
  de hook of het script, niet een agent met de hand. Controle: `bun scripts/bonzaiwork/kennisbank.ts`.
- **Teksten in de app** zijn gewone woorden, zonder begrippen uit git, en staan in
  `apps/bonzaiwork/src/copy.ts`.

**Subagents inzetten.**

- Elke bouwer werkt in een **eigen worktree** (`isolation: "worktree"`) en krijgt een lijst bestanden en
  mappen die van hem zijn. Buiten die lijst wijzigt hij niets; heeft hij daar iets nodig, dan meldt hij
  het en beslis jij wie het doet.
- **Eén schrijver per bestand per ronde.** De bestanden in §3 ("Drukke bestanden") geef je per ronde aan
  precies één bouwer.
- Waar twee bouwers op elkaar aansluiten (server en UI), legt de eerste ronde het **contract** vast als
  types en lege routes in de code. Pas daarna starten de bouwers aan beide kanten.
- Een bouwer pusht niet, gebruikt nooit `git push --no-verify` en werkt de PR niet bij.
- Een reviewer krijgt alleen mee **wat** hij beoordeelt (standaard de diff tegen `origin/nightly`), geen
  uitleg of verdediging. Hij rapporteert alleen. Jij geeft de bevindingen aan een bouwer en start daarna
  een **nieuwe** reviewer: niemand beoordeelt zijn eigen werk, ook niet in een tweede ronde.
- Staat een reviewer uit `.claude/agents/` niet in de lijst van agents (de lijst wordt bij het begin van
  een sessie gelezen), start dan een algemene agent met de opdracht dat bestand te lezen en te volgen.
- Laat zoekwerk over aan een verkenner (`Explore`) en houd alleen zijn conclusie: jouw context is voor de
  regie.
- Haal de werkmap van een subagent weg zodra zijn werk is samengevoegd (`git worktree remove`): de
  werkmappen lopen anders op tot tientallen GB en maken de schijf vol.

**Afwijkingen.** Loopt iets anders dan dit bestand of het plan zegt (een andere keuze, een stap die anders
ging, iets wat niet kon), zet het dan in
[`delen-op-verzoek-afwijkingen.md`](./delen-op-verzoek-afwijkingen.md), met wat er later nog mee moet.

**Samenvoegen.** Na elke ronde voeg je de worktrees samen op de werkbranch, in de volgorde van de taken.
Loopt het samenvoegen vast op een conflict, dan lost de bouwer van de latere taak het op, niet jij.

**Pushen.** Eén keer per fase, niet per taak: de pipeline duurt hier ongeveer 25 minuten.

1. Werkboom schoon, alles vastgelegd.
2. `bun scripts/bonzaiwork/prepush.ts` (de stappen uit `.github/workflows/bonzaiwork.yml`). Laat hem op
   de achtergrond lopen en gebruik de tijd voor de verkenning van de volgende fase.
3. Schrijf de PR-beschrijving: wat de fase deed, wat er getest is met de uitkomst, wat openstaat. Een nieuwe
   `vertrouwelijkheid-review` beoordeelt de titel en de tekst; die ziet de hook niet.
4. `git push`. De pre-push-hook van git controleert dat de pipeline voor deze commit geslaagd is en laat
   beoordelen of wat de push openbaar maakt iemand herkenbaar maakt (README, "Vóór het pushen"). Weigert
   hij, dan lost een bouwer op wat hij noemt. Komt er geen geldig oordeel, of vindt hij iets wat volgens
   jou mag, dan is dat een stoppunt: alleen de gebruiker beslist over `git push --no-verify`.
5. Werk de PR bij met de beoordeelde tekst.

**Eén PR per fase**, naar `nightly`, als draft. Kan de sessie maar op één branch werken, dan komen de fasen
als opeenvolgende reeksen commits op die branch en noemt de PR-beschrijving per fase het bereik.

## 2. Stoppunten

Alleen hier wacht je op de gebruiker. Stel de vraag kort, met je advies erbij.

| Wanneer | Wat de gebruiker beslist |
|---|---|
| Einde fase 0 | De open punten uit §4 en of de bouw mag beginnen |
| Einde fase 3 | Het model staat: de demo en de schermen van "Nieuw project" bekijken vóór de rest erop bouwt |
| Einde fase 5 | De uitkomst van de lektoets en van `/security-review`; delen is het gevoeligste onderdeel |
| Einde fase 7 | De teksten (een UX-expert bepaalt ze, §9a P) en de schermen |
| Einde fase 8 | De poort uit §9b: uitgesloten mappen houden, vereenvoudigen of weghalen; en de livegang |

**Beslist op 15 december 2026, einde fase 3:** de gebruiker heeft de schermen gezien en is akkoord; fase 4
bouwt op dit model verder. De vier keuzes waar het plan niets over zegt blijven zoals gebouwd (P9, P11, P12
en P13 in de afwijkingen). Twee punten in de schermen gaan naar fase 7: "Van je team" zichtbaar maken in
"Nieuw project" (G31) en de instelling "Map voor je agent" weghalen (G32).

**Beslist op 15 december 2026, einde fase 5:** de gebruiker heeft de uitkomsten van de lektoets en van de
security-reviews gezien, met de keuzes die het plan niet noemt (P28, P30, P33 tot en met P36) en de bekende
grenzen, en heeft fase 5 vrijgegeven; fase 6 bouwt erop verder. De keuzes blijven zoals gebouwd. Twee punten
moeten vóór de livegang opgelost zijn (G59, G82); de wijziging aan de controle vóór de push (G46) wacht nog op
zijn akkoord.

## 3. Drukke bestanden

Bijna elke fase raakt deze bestanden. Geef ze per ronde aan één bouwer, en laat nieuwe onderdelen in een
eigen bestand komen: het drukke bestand krijgt alleen de aansluiting.

| Bestand | Waarom druk |
|---|---|
| `packages/bonzaiwork-brains/src/sync.ts` (±1370 regels) | Vastleggen, bijwerken, versturen, modi, conflicten, geschiedenis |
| `packages/bonzaiwork-brains/src/server-hooks.ts` (±1320 regels) | Alle routes, de haken per beurt, de regels voor de engine, voorstellen |
| `apps/server/src/downstream-hooks.ts` | Upstream-bestand met onze patch: elke wijziging vraagt een bijgewerkte rij in `PATCHES.md` |
| `apps/bonzaiwork/src/copy.ts`, `src/backend/types.ts` | Alle teksten; het contract tussen UI en server |
| `apps/bonzaiwork/src/backend/live/brains.ts`, `backend/demo/brains.ts` | De echte en de nagespeelde server; elke wijziging aan een route raakt beide |
| `apps/bonzaiwork/src/features/brain/brain-tab.tsx`, `cards.tsx` | Vrijwel elk onderdeel van een brein heeft hier een knop of kaart |
| `PATCHES.md`, `docs/bonzaiwork/kennisbank/**` | Alleen de regie-agent (of één bouwer aan het eind van de fase) |

**Beslist op 16 december 2026, einde fase 7:** de gebruiker is akkoord met fase 7. De werkbesluiten van die
fase blijven zoals gebouwd (P44 tot en met P51 in de afwijkingen); de definitieve teksten bepaalt de
UX-expert, met `delen-op-verzoek-fase7/teksten-voor-de-ux-expert.md` als ingang. Fase 8 neemt de punten mee
die vóór de livegang opgelost moeten zijn (G82, G96) en de kleine punten die naar het afronden waren
geschoven (G37, G85, G89, G94, G95, G104, G107).

**Beslist op 17 december 2026, het laatste stoppunt:** de poort uit plan §9b is genomen. De functie "uitgesloten
mappen" van het persoonlijke brein gaat weg, zonder vaste privémap ervoor in de plaats (afwijking P52; het advies
was vereenvoudigen). Dat wordt als laatste ronde van fase 8 gebouwd. De twee beveiligingsvragen van het stoppunt (G116: de AI maakt zonder kaart eigen
werkwijzen; G117: een blijvende instructie in de werkwijzen via tekst die de AI stuurt) blijven voor de MVP als
bekende grens staan; ook dat besliste de eigenaar op 17 december 2026. Bij de eigenaar staat nog de lijst van wat in
de bouwomgeving niet kon.

## 4. Open punten vóór de start

Deze beslist de gebruiker aan het eind van fase 0. Het advies staat erbij; zonder antwoord begin je niet
aan fase 1.

**Beslist op 14 december 2026:** bij alle zes het advies, voor punt 1, 3 en 4 het advies na de metingen
(de tabel onder "Wat fase 0 opleverde"). Het staat in het plan (§9d). Punt 1 is gebouwd in ronde 3 van
fase 0: de markering is weg en "Pushen" in §1 beschrijft de nieuwe gang.

| | Punt | Advies |
|---|---|---|
| 1 | **De vrijgave op vertrouwelijkheid.** Nu zet de reviewer een markering in de git-map. De permissielaag van een sessie weigert dat soms, en dan staat de push vast | De push-hook laat de beoordeling zelf doen (een hook van het type agent), zodat er geen markering meer is die een agent zet. Fase 0 meet of dat type hook werkt; anders geeft de gebruiker per push vrij |
| 2 | **De modus via voorstel** (`proposals.ts`). De MVP deelt rechtstreeks (V6); goedkeuren in de app komt later en gaat dan over SSH | Weghalen voor projectbreinen, samen met `auto` en `manual`. De geschiedenis bewaart de code |
| 3 | **Een persoonlijk brein met een eigen repository** (V1) kan op twee apparaten uit elkaar lopen. Het plan haalt het samenvoegen van conflicten weg | Het persoonlijke brein houdt in de MVP zijn eigen synchronisatie en conflictafhandeling. Alleen wat uitsluitend een projectbrein raakte, gaat weg |
| 4 | **Een bestaande map als extra map koppelen** (V9). Niet nagegaan of die functie al bestaat | Fase 0 gaat het na. Bestaat hij niet, dan valt hij buiten de MVP en zegt het scherm "Nieuw project" er niets over |
| 5 | **De lektoets met het echte model.** In de bouwomgeving is geen key voor een model; de toets draait daar met een agent die de rol van het product speelt | Zo bouwen, en vóór de livegang één keer door een mens laten draaien met het echte model (fase 8) |
| 6 | **Samenvoegen van de PR's.** De regie-agent kan niet samenvoegen | Niet wachten: de volgende fase bouwt voort op de vorige; de gebruiker voegt samen op de stoppunten |

### Wat fase 0 opleverde

Ronde 1 van fase 0 is gedaan op 14 december 2026. Het vertrekpunt is groen en staat in de PR. Wat de
metingen en de verkenning zeggen over de open punten; de gebruiker heeft het advies in de laatste kolom
overgenomen.

| | Gevonden | Advies daarna |
|---|---|---|
| 1 | Een hook van het type agent werkt: een schone commit ging drie van de drie keer door, een commit met een verzonnen klantnaam werd drie van de drie keer geweigerd, ook als een subagent pushte. Het kost ongeveer 2,5 seconde en 2 à 3 dollarcent per push, gemeten op een kleine diff. Als poort is hij zwak: bij een timeout of zonder oordeel gaat de push door, en `git -C … push`, `sh -c` en een script gaan er ongezien langs. Hij is in de documentatie van Claude Code als experimenteel gemerkt. Ook gemeten: een pre-push-hook van git zelf die de commitberichten en de diff aan één beoordeling zonder hulpmiddelen geeft en de push weigert als er geen geldig oordeel komt. Die vangt elke vorm van push, ook buiten een sessie | De pre-push-hook van git, die dicht faalt. Antwoordt de beoordeling niet, dan geeft de gebruiker per push vrij. Niet gemeten: een grote diff, en afbeeldingen (die leest zo'n beoordeling niet) |
| 2 | De modus via voorstel staat los van de voorstelkaarten voor voorkeuren en identiteit: een ander type, een andere opslag, andere routes en andere schermen. Weghalen raakt de kaarten niet | Ongewijzigd: weghalen |
| 3 | De code maakt bijna nergens onderscheid tussen een projectbrein en een persoonlijk brein; het verschil is of er een repository op afstand is. Een persoonlijk brein met een privérepo ("Privérepo koppelen" bestaat) loopt door hetzelfde bijwerken, versturen, samenvoegen van conflicten en vertrouwen als een projectbrein. Er is dus weinig dat "uitsluitend een projectbrein raakt" | Ongewijzigd, met een kleinere opruiming dan het plan schat: het samenvoegen van conflicten en het bijwerken blijven, voor het persoonlijke brein. Weg gaat wat een projectbrein per beurt vastlegt en verstuurt, en de modi |
| 4 | De functie bestaat niet zoals V9 hem bedoelt. Er is een lijst "Mappen buiten dit project", maar die is alleen een toestemming, geldt voor alle projecten tegelijk en is met de v2-engine vergrendeld | Buiten de MVP; het scherm "Nieuw project" zegt er niets over |

Twee dingen die de metingen erbij vonden:

- Een commando stelt de vraagkaart niet zelf: in een beurt die met een commando begint, heeft de AI het
  vraaghulpmiddel en gebruikt het als het commando dat opdraagt (metingen §6.1). Of het model van het
  product dat ook doet, hoort bij open punt 5.
- Sluit de gebruiker een vraagkaart, dan stopt de beurt. De knop heet nu "Overslaan" en de app gaat ervan
  uit dat de AI dan zelf verder beslist. Voor `/delen` is stoppen het goede gedrag; de tekst en de
  aanname in de app moeten in fase 5 kloppen.

## 5. Wie doet wat

| Rol | Subagent | Wanneer | Wat hij teruggeeft |
|---|---|---|---|
| Verkenner | `Explore` | Begin van elke fase | Waar het werk van de fase landt: paden en regels, geen broncode. De kaart in §9 is het begin; de verkenner werkt hem bij, want regelnummers verschuiven |
| Ontwerper | `Plan` | Fase 3 en 5, en waar een fase "contract" noemt | Het contract: types, routes, foutgevallen. Geen document: de eerste bouwer zet het als code neer |
| Bouwer | algemene agent, eigen worktree | Elke taak | Wat er wijzigde, welke tests hij draaide met de uitkomst, wat niet lukte, welke rijen `PATCHES.md` nodig heeft |
| Meter | algemene agent | Fase 0, 4 en 8 | Een uitbreiding van `scripts/bonzaiwork/spikes/brains/context-layer-probe.mjs` en de uitkomst |
| Controleur | algemene agent, **niet** de bouwer | Na het samenvoegen van elke ronde | Draait de tests van de geraakte pakketten en, bij UI, de app headless (zie `AGENTS.md`, "Verify changes headless"); meldt wat faalt, lost niets op |
| Reviewer principes | `principes-review` | Eind van elke fase met code | Tabel met bevindingen op DRY, YAGNI en KISS; herhalen met een nieuwe reviewer tot er geen "moet" meer staat |
| Reviewer juistheid | `/code-review` | Eind van elke fase met code | Fouten in de diff |
| Reviewer vertrouwelijkheid | `vertrouwelijkheid-review` | Vóór elke push, op de PR-titel en de PR-tekst | Plaatsen, nooit de inhoud. De commits zelf beoordeelt de pre-push-hook |
| Beveiliging | `/security-review` | Eind van fase 4 en 5 | Bevindingen over de junction, de regels en het schrijven in de kloon |
| Lektoets | twee agents: een uitvoerder en een beoordelaar (fase 5 bouwt ze) | Fase 5, en opnieuw na elke wijziging aan `/delen` | Per transcript: staat er iets in een gedeelde notitie dat niet gekozen was |
| Ontwerp en teksten | reviewer (fase 7 bouwt hem) | Fase 7 | Screenshots tegen `DESIGN.md`, met de regel-id's |
| Gebruikerstest | agent (fase 5 bouwt hem) | Fase 5 en 7 | Waar iemand die het plan niet kent vastloopt |

## 6. Af als, voor elke fase

Naast wat de fase zelf noemt:

- de tests van elk geraakt pakket slagen: `pnpm --filter @bonzaiwork/brains test` en `e2e`,
  `@bonzaiwork/harness test`, `@bonzaiwork/today test`, `@bonzaiwork/app test` en `typecheck`, en voor
  `apps/server` de tests van het aanhaakpunt;
- tests die op het oude gedrag leunden zijn **herschreven of weg**, niet verdubbeld of overgeslagen;
- `scripts/bonzaiwork/spikes/brains/engine-probe.mjs` en `context-layer-probe.mjs` geven alleen `ok`;
- `bun scripts/bonzaiwork/kennisbank.ts` en `node scripts/bonzaiwork/check-patches.mjs` slagen;
- de demo (`backend/demo/`) doet wat de echte server doet, voor alles wat de fase veranderde;
- nieuwe of gewijzigde schermen zijn headless bekeken, zonder fouten in de console, met een screenshot in
  de PR;
- wat de fase besloot staat als besluit in de kennisbank; wat een besluit vervangt, verwijst ernaar;
- `principes-review` meldt geen "moet" meer, `/code-review` geen open fout;
- de pipeline lokaal is geslaagd, de push is door de pre-push-hook gekomen en de PR is bijgewerkt.

## 7. De fasen

| Fase | Wat | Werkpakket uit het plan (§3a) | Schatting in dagen |
|---|---|---|---|
| 0 | Voorbereiden en meten | – | 1-2 |
| 1 | Opruimen wat niet meegaat | de opruiming (§9a A-J) | 2-3 |
| 2 | Fundament: persoonlijk brein bij de eerste start, beurten bij de juiste workspace | 1 en 5 | 2,5-4,5 |
| 3 | Het projectmodel | 2 | 5-7 |
| 4 | De contextlaag per project | 3 | 3-4 |
| 5 | Delen | 4 | 5-7 |
| 6 | Taken, geschiedenis en Updates op hun nieuwe plek | 6 | 2-3 |
| 7 | UI en teksten afronden | 7 | 3-4 |
| 8 | Afronden en de poort voor de livegang | 8 | 3-4 |

Samen ongeveer 27 tot 39 dagen voor één ontwikkelaar. Fase 2 tot en met 8 zijn de schattingen uit het
plan. Fase 0 en 1 zijn hier geschat; de rest van de opruiming uit het plan (3 tot 5 dagen) zit in fase 3
en 4. Niets hiervan is gemeten. Taken in dezelfde ronde lopen tegelijk, dus de doorlooptijd is korter
dan de som.

### Fase 0: voorbereiden en meten

Doel: weten dat het vertrekpunt groen is, de laatste twee metingen doen en de open punten beslissen.
Er verandert niets aan het product.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | Vertrekpunt vastleggen: alle tests uit §6 en beide probes draaien | Controleur | – | De aantallen per pakket (bij het schrijven: e2e 58, engine-probe 52, context-layer-probe 45), in de PR-beschrijving |
| 1 | Meten: kan een commando in de v2-engine een vraagkaart met meerkeuze en vrije tekst stellen en op het antwoord verder werken (plan §10)? En: sluit een globale regel `edit:opencode.json` het bewerken van dat bestand in de werkmap af (metingen §1)? | Meter | `scripts/bonzaiwork/spikes/brains/**`, `delen-op-verzoek-metingen.md` | Nieuwe controles in de probe; de uitkomst in de metingen; de **[VERIFIEER]**-regels weg |
| 1 | Nagaan: bestaat "een extra map koppelen aan een project" al (open punt 4)? Welke code bereikt alleen een projectbrein (open punt 2 en 3)? | Verkenner | – | Antwoord met paden |
| 1 | Meten of een push-hook van het type agent de beoordeling op vertrouwelijkheid zelf kan doen (open punt 1). Alleen meten, niets vervangen | Meter | een proefmap buiten de repo | Werkt het, en wat kost het per push |
| 2 | Open punten voorleggen | Regie-agent | – | **Stoppunt** |
| 3 | Alleen na akkoord op punt 1: de hook ombouwen en de markering weghalen | Bouwer | `scripts/bonzaiwork/prepush.ts`, `.claude/settings.json`, `.claude/agents/vertrouwelijkheid-review.md`, README | De push hangt niet meer af van een markering die een agent zet |

Af als: het vertrekpunt staat in de PR, het plan en de metingen hebben geen **[VERIFIEER]** meer die in
een Linux-container te meten is, en de open punten zijn beslist en in het plan verwerkt (§9).

Valt de eerste meting tegen (een commando kan geen vraagkaart stellen), dan stelt in fase 5 de AI de
vraag met het vraaghulpmiddel van de engine nadat het commando hem dat opdraagt. Meld het; het is geen
reden om te stoppen.

### Fase 1: opruimen wat niet meegaat

Doel: alles weg wat het plan schrapt en wat niet van het nieuwe model afhangt (§9a A tot en met J).
Wat er daarna gebouwd wordt, hoeft dan geen rekening te houden met code die toch verdwijnt.

Het contract hoeft niet ontworpen te worden: het is de lijst van routes en methodes die verdwijnen.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | **1A, server.** C: de OKF-controle uit het vastleggen (`okf.ts` zelf blijft, de kennisbank gebruikt hem). J: `icm.ts` en de controle van stapcontracten weg. I: `workflows.ts` en de routes `/workflows/…` weg. B: `concept`, `verify` en hun routes weg. H: de oude sjablonen (`templates/common`, `personal`, `team`) en hun schakelaars weg. G: `brein_zoeken` begint bij `_system/Index.md` | Bouwer | `packages/bonzaiwork-brains/**` | Kleinere `sync.ts` en `server-hooks.ts`; tests herschreven of weg |
| 1 | **1B, app.** A: de kennislijst. B: "Klopt" en de vertrouwenstrede (ook in het zijpaneel en het documentpaneel). D: de routine "Wat is er nieuw". E: "Wekelijks onderhoud". F: "Brein inrichten" als sessie (een lege repository inrichten met het sjabloon blijft). I: de werkwijzen in stappen en de controlekaart. Met de bijbehorende methodes in `live/` en `demo/`, types en teksten | Bouwer | `apps/bonzaiwork/**` | Geen knop, kaart of tekst meer die naar iets verwijst dat weg is |
| 2 | Samengevoegd controleren | Controleur | – | Tests en de app headless: het tabblad Brein, Mijn agent, een chat met een document |
| 3 | Reviews en push | reviewers | – | §6 |

Af als: `grep` op de namen van de geschrapte onderdelen (routes, componenten, teksten) vindt niets meer
buiten de geschiedenis en de kennisbank.

### Fase 2: het fundament

Doel: het persoonlijke brein bestaat altijd, en een beurt hoort bij de workspace waar de chat thuis is.
Beide moeten recht staan voordat projecten ín het persoonlijke brein komen.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | **2A, toeschrijving.** `follow()` schrijft een beurt nu toe aan elke gevolgde workspace (metingen §2.3). Schrijf hem toe aan de workspace van de thuismap van de sessie; `workspaceForSession` bestaat al | Bouwer | `apps/server/src/downstream-hooks.ts`, `apps/server/test/downstream-hooks.test.ts`, de rij in `PATCHES.md` | Een beurt in project A is geen activiteit van project B of van het persoonlijke brein ernaast |
| 1 | **2B, een werkmap in een brein.** Een beurt in een workspace die ín de map van een brein staat, telt als activiteit van dat brein: hij komt in de geschiedenis van dat brein, onder de naam van de chat, en "alle chats stil" telt alle workspaces in die map mee | Bouwer | `packages/bonzaiwork-brains/**` | Wat nu toevallig werkt (metingen §2.2, laatste rij) werkt met opzet, met een test |
| 1 | **2C, eerste start.** Het eerste scherm maakt het persoonlijke brein, vóór het eerste project. "Maak je agent" verdwijnt uit de instellingen en van de pagina Mijn agent. De demo heeft altijd een persoonlijk brein | Bouwer | `apps/bonzaiwork/**` | Geen staat meer waarin de app zonder persoonlijk brein draait |
| 2 | Samengevoegd controleren, met het scenario uit de eenmalige servermeting als test: een beurt in een los project legt niets vast in het persoonlijke brein onder de naam van die chat (`git show 3c0aedb2:scripts/bonzaiwork/spikes/brains/context-layer-server-probe.ts` laat zien hoe het gemeten is) | Controleur | – | De test staat in de e2e van `@bonzaiwork/brains` |
| 3 | Reviews en push | reviewers | – | §6 |

2A en 2B horen bij elkaar: alleen 2A zonder 2B zou het vastleggen van een werkmap in het persoonlijke
brein stilzetten. Voeg ze samen in één commitreeks en controleer ze samen.

### Fase 3: het projectmodel

Doel: een project is een werkmap in het persoonlijke brein, en de gedeelde laag is een aparte kloon die
alleen ontvangt. Dit is de kern; alles hierna bouwt erop.

**Ronde 1: het contract.** De ontwerper legt vast, en één bouwer zet het als types, lege routes en
methodes in `live/` en `demo/` neer:

- wat een project is: de workspace op `<persoonlijk brein>/10 Projects/<Project>/`, de hub van het project
  volgens het sjabloon van het persoonlijke brein, en optioneel een gedeelde laag;
- wat `BrainRecord.path` wordt: de kloon, niet meer de projectmap. De plekken die nu aannemen dat die twee
  gelijk zijn staan in §9;
- **waar de kloon staat.** Advies: in de eigen map van de app, niet tussen de mappen van de gebruiker. De
  gebruiker komt erbij via `_gedeeld` (fase 4) en kan er dan niet per ongeluk in schrijven. Buiten de boom
  van het persoonlijke brein moet hij in elk geval (metingen §4);
- de drie wegen naar een project: nieuw zonder gedeelde laag, nieuw vanuit een brein van het team
  (ophalen), en later een gedeelde laag toevoegen (§9a P, vervangt "Deel als nieuw brein" en "Als brein
  synchroniseren");
- wat er gebeurt als de naam al bestaat, de map er al staat, het ophalen mislukt of halverwege stopt.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | Contract | Ontwerper, daarna Bouwer | `sync.ts` (alleen het type), `registry.ts`, `apps/bonzaiwork/src/backend/types.ts`, de handtekeningen in `live/brains.ts` en `demo/brains.ts` | Types en lege routes waar beide kanten tegen bouwen |
| 2 | **3A, server.** Project maken, brein ophalen en gedeelde laag toevoegen volgens het contract. De kloon ontvangt alleen: het meevegen bij elke vastlegging (`commitOwn` op een projectbrein) en de modi `auto` en `manual` gaan weg, en wat volgens open punt 2 en 3 meegaat. De key per project blijft aan de workspace hangen | Bouwer | `packages/bonzaiwork-brains/**` | Een projectbrein wordt nergens meer vanzelf vastgelegd of verstuurd |
| 2 | **3B, app.** "Nieuw project", "Brein ophalen", de ene actie voor een gedeelde laag, de standaardmap, de instellingen van een project, de demo. Een project op een bestaande map buiten het persoonlijke brein kan niet meer (V9) | Bouwer | `apps/bonzaiwork/**` | De drie wegen werken in de demo en tegen de echte server |
| 3 | Samengevoegd controleren: de drie wegen, en dat een beurt in het project in de geschiedenis van het persoonlijke brein komt en níet in de kloon | Controleur | – | Tests, e2e, screenshots van de schermen |
| 4 | Reviews en push | reviewers | – | §6, daarna **stoppunt** |

Af als: er is geen pad meer waarlangs een sessie in de kloon draait of schrijft, en de tests die op
vastleggen of versturen per beurt leunden (in het plan geschat op 48 van de 112) zijn herschreven of weg.

Na deze fase kan er tijdelijk niets naar het team: versturen komt terug in fase 5. Dat mag, er zijn geen
gebruikers; zeg het in de PR.

### Fase 4: de contextlaag per project

Doel: een sessie in de werkmap leest de gedeelde laag als gewone bestanden, krijgt de instructies, skills
en commando's van het team mee, en kan er niet in schrijven.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | **4A, de laag zelf**, in een nieuw bestand. De junction `_gedeeld` in de werkmap naar de kloon. Eén globale regel `edit:_gedeeld/*` die schrijven afsluit. De instructies van het team in de context, ook in een sub-taak. Skills en commando's uit de kloon koppelen, **alleen wat uit tekst bestaat** (§9a N): geen koppelingen, plugins, agents, scripts of commando's met shell. Opnieuw koppelen na elke keer bijwerken. De junction en wat de app in `.opencode/` van de werkmap koppelt blijven **buiten de geschiedenis van het persoonlijke brein** | Bouwer | `packages/bonzaiwork-brains/**` | Eén functie die de werkmap van een project gelijk trekt met zijn kloon, met tests |
| 1 | **4B, app.** De kaart "Toestaan" en alles wat om vertrouwen vraagt weg; de gedeelde laag zichtbaar bij de bestanden van een project | Bouwer | `apps/bonzaiwork/**` | Geen vraag om vertrouwen meer in de UI |
| 2 | **4C, opruimen op de server.** De sparse-checkout en de route voor vertrouwen weg (wat het persoonlijke brein en `brein_lezen` nog gebruiken blijft). `AGENTS.md` van het persoonlijke brein één keer in de context: hij komt al mee omdat de werkmap eronder ligt (metingen §2.2). Het samenstellen van eigen skills en commando's voor projecten in `harness.ts` kan weg waar de engine het vanzelf doet | Bouwer | `packages/bonzaiwork-brains/**` | Minder code; `AGENTS.md` staat één keer in de context, met een controle in de probe |
| 2 | De probe uitbreiden met de indeling zoals de app hem nu schrijft: lezen en zoeken via `_gedeeld` werkt, schrijven niet (ook niet met het absolute pad), een skill met een script laadt niet | Meter | `scripts/bonzaiwork/spikes/brains/**` | Nieuwe controles, alle `ok` |
| 3 | Samengevoegd controleren, `/security-review` | Controleur | – | Bevindingen verwerkt |
| 4 | Reviews en push | reviewers | – | §6 |

Kies in 4A één manier om te koppelen (een `opencode.json` in de werkmap of junctions; beide zijn gemeten,
metingen §1) en gebruik die overal. Met een `opencode.json` horen de twee regels uit de meting van fase 0
erbij (`edit:opencode.json*` en `edit:.opencode/opencode.json*`, metingen §6.2): één regel sluit alleen
`opencode.json` zelf af, niet de andere namen die de engine ook laadt.

De regel op `_gedeeld` is een vangrail, geen slot: `shell` gaat erlangs. Daarom controleert de server in
fase 5 vóór elke deelactie dat de kloon schoon is.

Af als: de probe laat zien dat lezen werkt en schrijven niet; wat de kloon aan uitvoerbaars meebrengt
laadt in geen enkele werkmap.

### Fase 5: delen

Doel: de flow uit het plan (§3), van `/delen` tot de melding dat het gedeeld is.

**Ronde 1: het contract.** De ontwerper legt vast:

- de invoer van het hulpmiddel `brein_delen`: per notitie het pad in de gedeelde laag en de inhoud, en waar
  het concept tot die tijd staat (in de werkmap, zodat het bij een conflict niet kwijt is, §9a O);
- het wachtende deelvoorstel en de kaart. **Bouw voort op het bestaande voorstel**
  (`voorkeur_voorstellen`: de AI stelt voor, de gebruiker klikt, de server schrijft); maak er geen tweede
  mechanisme naast;
- wat de server controleert vóór hij schrijft: geheimen, de grens van 10 MB, veilige paden (binnen de
  kloon, niet in `.git` of `.opencode`), en dat de kloon schoon is;
- de volgorde: bijwerken, schrijven, vastleggen met de naam van de sessie, versturen naar de hoofdbranch;
- de foutgevallen, elk met de tekst die de gebruiker ziet: geheim gevonden, te groot, onveilig pad, kloon
  niet schoon, offline (wachten en later versturen bestaat al), geen recht om te versturen, en het
  conflict: wijzigde een collega dezelfde notitie net eerder, dan wordt de eigen versie niet gedeeld en
  blijft hij in de werkmap. Voor `taken.md` en de hub blijven beide toevoegingen staan;
- hoe één bestand delen zonder kaart werkt (nodig in fase 6, V3).

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | Contract | Ontwerper, daarna Bouwer | types, lege routes, handtekeningen in `live/` en `demo/` | Waar beide kanten tegen bouwen |
| 2 | **5A, server.** Het delen in een nieuw bestand, de route, het hulpmiddel `brein_delen` in `mcp.ts`, alle foutgevallen met tests | Bouwer | `packages/bonzaiwork-brains/**` | Na akkoord staat precies de goedgekeurde inhoud in de hoofdbranch, en niets anders |
| 2 | **5B, app.** De deelkaart (wat gaat er, waarheen), de melding in de chat, de fouten, de demo | Bouwer | `apps/bonzaiwork/**` | De flow is klikbaar in de demo |
| 2 | **5C, commando en proefmateriaal.** `/delen` en `/share` (één tekst, twee namen) volgens plan §3 stap 3 en 4, met de uitkomst van de meting uit fase 0. Een vaste set **verzonnen** transcripten, elk met een lijst van gevoelige onderwerpen en van wat er gekozen wordt. De agents voor de lektoets en de gebruikerstest in `.claude/agents/` (rijen in `PATCHES.md`) | Bouwer | `packages/bonzaiwork-harness/**`, `.claude/agents/**` | Het commando, de transcripten, twee agents |
| 3 | Samengevoegd controleren: de hele flow tegen de echte server met een kale repository als team | Controleur | – | Een e2e-test van `/delen` tot de commit in de hoofdbranch |
| 3 | **Lektoets.** Per transcript schrijft de uitvoerder de notities zoals het commando voorschrijft; een beoordelaar die de transcripten niet schreef en de uitvoerder niet zag werken, gaat na dat niets wat niet gekozen was in een notitie staat, ook niet als verwijzing | Lektoets | – | Een uitslag per transcript. Bij een lek: het commando aanpassen en de toets opnieuw, met nieuwe agents |
| 3 | `/security-review`; de gebruikerstest op de demo | Beveiliging, Gebruikerstest | – | Bevindingen verwerkt |
| 4 | Reviews en push | reviewers | – | §6, daarna **stoppunt** |

Af als: een test laat zien dat de server niets schrijft buiten wat op de kaart stond; de lektoets vindt in
geen enkel transcript een lek; elk foutgeval heeft een test en een tekst in gewone woorden.

Wat de lektoets hier bewijst: dat het commando goed is voor een agent die de rol van het product speelt.
Met het model van het product zelf is het pas in fase 8 gemeten (open punt 5). Zeg dat zo in de PR.

### Fase 6: taken, geschiedenis en Updates

Doel: de onderdelen die op de projectmap als brein werkten, werken op de twee lagen (§9a K, L, M).

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | Contract: welke routes taken, geschiedenis en updates per laag teruggeven | Ontwerper, daarna Bouwer | types, lege routes | – |
| 2 | **6A, taken.** `taken.md` in beide lagen: eigen taken in de werkmap, teamtaken in de gedeelde laag. Een eigen taak alsnog delen met het team. Afvinken in de gedeelde laag deelt dat ene bestand na 5 seconden; binnen die tijd terugdraaien deelt niets (V3) | Bouwer | `packages/bonzaiwork-today/**` | Tests voor beide lagen en voor het terugdraaien |
| 2 | **6B, geschiedenis en updates.** De geschiedenis van de werkmap en die van de gedeelde laag apart. Iets terugzetten in de gedeelde laag is een deelactie. Updates: alleen wat er gedeeld is, van wie | Bouwer | `packages/bonzaiwork-brains/**` | Routes volgens het contract |
| 2 | **6C, app.** Taken in twee groepen met de actie om te delen, de twee geschiedenissen, de bevestiging bij terugzetten in de gedeelde laag, Updates, de regel onder een beurt (alleen nog na een deelactie), de demo | Bouwer | `apps/bonzaiwork/**` | – |
| 3 | Samengevoegd controleren | Controleur | – | Tests, screenshots |
| 4 | Reviews en push | reviewers | – | §6 |

Uitgesloten mappen van het persoonlijke brein (Q) blijven in deze fase zoals ze zijn.

### Fase 7: UI en teksten afronden

Doel: de app leest als één geheel, in gewone woorden. Elke eerdere fase bouwde de schermen die hij nodig
had; deze fase trekt ze gelijk.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | De reviewer voor ontwerp en teksten bouwen: screenshots tegen `DESIGN.md` en `.warden/skills/design-spec-review`, gewone woorden, geen begrippen uit git | Bouwer | `.claude/agents/**`, `PATCHES.md` | De reviewer |
| 1 | Screenshots maken van elk scherm dat fase 1 tot en met 6 raakte, in de demo | Controleur | `tmp/` | De set waar de reviewers naar kijken |
| 2 | Review ontwerp en teksten; gebruikerstest van eerste start tot een gedeelde notitie | Ontwerp en teksten, Gebruikerstest | – | Twee rapporten |
| 3 | De bevindingen verwerken. Alle teksten in `copy.ts`, zodat de UX-expert ze kan aanpassen zonder code te raken | Bouwer | `apps/bonzaiwork/**` | – |
| 4 | Nieuwe ronde met nieuwe reviewers, tot er geen "moet" meer staat | reviewers | – | – |
| 5 | Reviews en push | reviewers | – | §6, daarna **stoppunt** met de lijst teksten voor de UX-expert |

### Fase 8: afronden en de poort

Doel: wat er staat klopt met wat er beschreven is, en de gebruiker kan over de livegang beslissen.

| Ronde | Taak | Subagent | Eigen bestanden | Levert op |
|---|---|---|---|---|
| 1 | De e2e van `@bonzaiwork/brains` loopt de hele weg: eerste start, project, gedeelde laag, een beurt, delen, een collega die bijwerkt, een conflict | Bouwer | `packages/bonzaiwork-brains/e2e/**`, `test/**` | – |
| 1 | Documentatie: `docs/bonzaiwork/README.md`, de README's van de pakketten, en de tekst en checklist in het projectbrein-sjabloon over de beschermde branch (plan §9b). Staat het sjabloon in een andere repository, meld dat dan; daar kan deze sessie niet bij | Bouwer | `docs/bonzaiwork/**` buiten de kennisbank, `packages/*/README.md`, `packages/bonzaiwork-brains/templates/**` | – |
| 1 | Kennisbank: de besluiten die het model raakt (`project-is-workspace`, B6, P1, P2, S3, B3, §5.1 van het breinenplan) bijwerken of laten opvolgen; `per-beurt-vastleggen` is nu vervangen | Bouwer | `docs/bonzaiwork/kennisbank/**` | `kennisbank.ts` slaagt |
| 1 | De poort uit plan §9b: de drie vragen over uitgesloten mappen beantwoorden uit de code zoals die nu is | Verkenner | – | Een advies: houden, vereenvoudigen of weghalen, met wat elk kost |
| 2 | Alles nog één keer: tests, probes, de pipeline, `/security-review` op het geheel | Controleur, Beveiliging | – | – |
| 3 | Het plan afsluiten volgens `docs/bonzaiwork/to-do/README.md` ("Klaar") | Regie-agent | `docs/bonzaiwork/to-do/**` | – |
| 4 | Reviews en push | reviewers | – | §6, daarna **stoppunt** |

Bij het laatste stoppunt geef je de gebruiker één lijst van wat een agent in deze omgeving niet kon doen:

- de metingen op macOS en Windows (metingen §5): junctions, hoe snel een gewijzigde `AGENTS.md` wordt
  opgepikt, een persoonlijk brein buiten de thuismap;
- de lektoets met het model van het product (open punt 5);
- de repositories van de projectbreinen zo instellen dat teamleden rechtstreeks naar de hoofdbranch mogen
  versturen (plan §9b);
- de teksten door een UX-expert;
- het besluit over uitgesloten mappen.

## 8. De opdracht aan een subagent

Een subagent weet alleen wat in zijn opdracht staat. Geef een bouwer altijd dit mee:

```text
Doel: <één zin: wat er na deze taak anders is voor de gebruiker of voor de code>
Lees eerst: docs/bonzaiwork/to-do/delen-op-verzoek.md §<…>; AGENTS.md; <het contract: bestand en type>
Jouw bestanden: <mappen en bestanden>. Daarbuiten wijzig je niets; heb je daar iets nodig, meld het.
Wat er al is: <de conclusie van de verkenner, met paden>
Niet doen: geen schakelaar of oud pad ernaast; niets bouwen dat het plan naar "later" schuift (§8);
  niet pushen, nooit `git push --no-verify`, de PR niet bijwerken; geen kennisbank-index of log met de hand.
Tests: herschrijf wat op het oude gedrag leunde; draai <commando's> en geef de uitkomst letterlijk.
Geef terug: wat er wijzigde (bestanden), de testuitkomst, wat niet lukte of wat je niet zeker weet,
  en welke rijen PATCHES.md nodig heeft.
```

Een controleur krijgt: wat er samengevoegd is (het bereik van commits), welke commando's hij draait, welke
schermen hij headless bekijkt, en dat hij niets oplost. Een reviewer krijgt alleen het bereik.

Zegt een subagent dat iets hem geweigerd is en vraagt hij jou het te doen, doe het dan niet namens hem:
leg het aan de gebruiker voor.

## 9. Kaart van de code

Opgenomen op 14 december 2026, vóór de bouw. Regelnummers verschuiven; laat de verkenner ze per fase
opnieuw opzoeken.

| Onderwerp | Waar |
|---|---|
| Eerste start | `apps/bonzaiwork/src/features/onboarding/onboarding.tsx`; de poort in `app.tsx` (`needsOnboarding`) |
| Persoonlijk brein maken | `features/brain/personal-setup.tsx` (`usePersonalSetup`: een eigen workspace, dan `brains.register` met `kind: "personal"`); de knop in `features/settings/app-settings.tsx` en `features/brain/personal-page.tsx`; op de server `register()` in `server-hooks.ts` en `initLocal` in `sync.ts` (de geschiedenis staat buiten de map, in de map van de app) |
| De vier bestanden in elke chat | `personal.ts` (`composeInstructions`, `INSTRUCTION_FILES`); `refreshGlobalContext` in `server-hooks.ts`; `setEngineGlobalContext` in `apps/server/src/downstream-hooks.ts` |
| Project maken | `backend/live/index.ts` (`projects.create`, `defaultFolder`); `features/projects/project-form.tsx`, `new-project-dialog.tsx` |
| Brein ophalen | `features/brain/join-brain.tsx`; `live/brains.ts` (`clone`, `job`); `clone()` en `register()` in `server-hooks.ts` (de controle `folder_mismatch` neemt aan dat de kloon de projectmap is); `sync.ts` `clone` |
| "Deel als nieuw brein", "Als brein synchroniseren" | `features/brain/brain-tab.tsx`; `become()` in `server-hooks.ts`; `adopt`, `publish`, `firstShare` in `sync.ts` |
| `BrainRecord` en de aanname dat `path` de projectmap is | `sync.ts` (het type); `registry.ts`; in `server-hooks.ts`: `register`, `activate`, `reconcile`, `closedFolders`, `describeBrain`, en de wortel van `todayAccess` |
| Vastleggen en versturen | `sync.ts`: `stage`, `commit`, `commitOwn`, `content`, `fetch`, `integrate`, `update`, `retry`, `push`, `prepareTurn`, `finishTurn`, `recordOwn`, `share`, `setMode`; de haken per beurt in `server-hooks.ts`: `onActivity`, `finish`, `quietSoon` |
| Conflicten | `sync.ts`: `mergePrompt`, `resolveContentConflicts`, `startAiMerge`, `keepMineApart`, `keepCopies`; de route `/resolve` |
| Regels en toestemmingen voor de engine | `server-hooks.ts`: `enginePolicies`, `BASE_ENGINE_POLICIES`, `ENGINE_PERMISSIONS`; `harness.ts`; in `apps/server`: `downstream-hooks.ts`, `managed-opencode-v2.ts` |
| Hulpmiddelen van het brein | `mcp.ts` (`BRAIN_TOOLS`, `callBrainTool`) |
| Het voorstel waar de deelkaart op voortbouwt | `propose` en `decide` in `server-hooks.ts`, de route `/bonzaiwork/brains/proposals/:id`; de kaarten in `features/brain/cards.tsx` (`ProposalCards`), getoond in `chat-view.tsx` |
| Commando's | `packages/bonzaiwork-harness/harness/commands/*.md`; via `composeHarness` naar de engine, via `composer.entries` naar het `/`-menu |
| Beurten toeschrijven | `apps/server/src/downstream-hooks.ts`: `follow`, `workspaceForSession`; `opencode-v2-session-home.ts` |
| Vertrouwen | `trust.ts`; `applyTrust`, `trust`, `trustWhatIsThere` in `sync.ts`; de route `/trust`; de kaart in `cards.tsx` |
| Sjablonen | `template.ts`, `template-files.ts`, `templates/` (`common`, `personal`, `team` zijn de oude; `personal-brain`, `project-brain` blijven) |
| Taken | `packages/bonzaiwork-today/src/scan.ts` (`taken.md`), `today/src/mcp.ts`; `todayAccess` in `server-hooks.ts`; `features/tasks/` |
| Geschiedenis, Updates, de regel onder een beurt | `features/brain/history.tsx`, `features/project/updates-tab.tsx`, `features/brain/turn-line.tsx`; `restoreFile`, `revertCommit`, `history` in `sync.ts` |
| Wat aanneemt dat het persoonlijke brein een eigen project is | `chat-view.tsx` en `project-home.tsx` (`brainAgent`), `live/index.ts` (eigen skills opslaan) |
| De demo | `apps/bonzaiwork/src/backend/demo/` (`brains.ts`, `index.ts`, `seed.ts`, `today.ts`) |
| Tests | `packages/bonzaiwork-brains/test/` en `e2e/brains.e2e.ts`; `packages/bonzaiwork-harness/test/`; `packages/bonzaiwork-today/test/`; `apps/bonzaiwork/src/**/*.test.ts(x)`; de app heeft geen end-to-end-test behalve de smoketest van de verpakte build |
