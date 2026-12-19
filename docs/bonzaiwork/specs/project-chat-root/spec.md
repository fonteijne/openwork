# Projectchats starten in de root van My agent: specificatie

Wat er moet gebeuren en waarom. Hoe het gebouwd wordt en hoe het bewezen wordt, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | **Voorstel, niet uitgebracht.** Prototype achter een vlag die uit staat, ter beoordeling in een draft-PR naar `nightly`. Geen release en geen uitrol: een review is geen goedkeuring om de vlag aan te zetten. Dit is niet het standaardgedrag van een build. |
| **Peildatum** | 18 december 2026, basis `nightly` op `0ad96f9fb`. |
| **Vlag** | `bonzaiworkRootChats` (register van `@openwork/features`, alleen self-hosted, standaard uit). Operatorslot: `DEN_FEATURE_BONZAIWORK_ROOT_CHATS`. |
| **Werkt alleen** | in de persoonlijke build: met teamkennis uit (`bonzaiworkTeamKnowledge`). Met teamkennis aan doet de vlag niets. |
| **Beslist door** | de eigenaar van BonzaiWork: richting van de alpha afgesproken; publicatie is nog niet vrijgegeven. |
| **Stand** | Lokaal prototype gebouwd; acceptatiecases AC-1 tot en met AC-12 zijn lokaal met de vastgezette engine aangetoond (plan §8). |
| **Bewijs** | Alleen met een stand-in voor het model. Wat een echt model doet is niet bewezen (§9). |

## Hoe je dit leest

- Spec-driven: eerst deze specificatie en het plan, dan de code. Een gevonden feit van de engine dat een eis tegenspreekt
  verandert de eis niet stilletjes: het staat in §11 (Revisies) met de meting erbij, en een eis die niet te halen is wordt
  een gemeld obstakel, geen versoepeling.
- Nummers: `AC` acceptatiecase, `FR` eis, `NFR` niet-functionele eis, `BG` bekende grens, `OV` open vraag.
- Alle gegevens in tests, voorbeelden en bewijs zijn verzonnen (projecten "Alpha", "Beta", "Gamma", sleutels
  `sk-synthetic-…`). Er staat niets van een echte gebruiker, klant of alpha-chat in.

## 1. In het kort

Een nieuwe chat in een project draait nu in de map van dat project (`<My agent>/10 Projects/<map>/`). De werkwijzen van My agent
(`HARNESS/vault/capture.md`, `_system/Registry.md`, `_system/templates/…`) staan één of twee niveaus hoger. Met de vlag aan
draait een nieuwe projectchat in **de root van My agent**, en blijft het gesprek **van het project**. De server geeft de chat
de hub van dat project als beginscontext, met de instructies van het project en een duidelijke standaardmap voor wat de
chat maakt. De rest blijft zoals het was: het project bezit de chats, de gebeurtenissen, de bijlagen, de uitvoer en (in de
modus één key per project) de key en de modellen.

## 2. Waarom

Alpha-feedback: een chat in een project las `HARNESS/vault/capture.md` en `_system/Registry.md` als relatief pad en kreeg
twee keer "file not found". De zin in de globale instructies ("lees zo'n pad met de `persoonlijk_brein_*`-tools") en het goede
hulpmiddel waren er allebei; het model gebruikte ze niet. Tekst lost dit dus niet op. Als de chat in de root draait, bestaat
het pad gewoon.

## 3. Begrippen

| Begrip | Betekenis |
|---|---|
| Uitvoermap | De map waarin de engine de chat draait (`location.directory`). Relatieve paden en standaardzoekopdrachten beginnen hier. |
| Thuis | De werkmap van het project waar het gesprek bij hoort. De server legt dat vast (`opencode_v2_session_homes`); het bepaalt lijst, gebeurtenissen, bijlagen, uitvoer en key. Bestaat al voor chats die naar een worktree verhuizen. |
| Root van My agent | De map van het persoonlijke brein. |
| Hub | `10 Projects/<map>/<map>.md`, de hubnotitie van het project. |
| Sessieregels | De regels (`permissions`) die de engine bij het maken van de chat meekrijgt. Sub-taken en forks nemen ze over. |

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een normale `read` van `HARNESS/vault/capture.md`, `_system/Registry.md` en het vergadersjabloon werkt in een nieuwe projectchat.
- **D-2** De chat kent zijn project: hub, instructies, pad en standaardmap voor uitvoer, via de eigen instructie-ingang van de engine.
- **D-3** Uitvoermap en thuis zijn gescheiden, en het thuis blijft bij aanmaken, gebeurtenissen, heropenen en forks het project.
- **D-4** Geen toegang erbij: de chat bereikt niet meer dan een chat in de projectmap nu bereikt.

**Niet**

- Bestaande chats verhuizen of anders instellen. Ze blijven waar ze zijn.
- Teamkennis, `_gedeeld` of de contextlaag. Die vragen een eigen ontwerp (OV-5).
- Een nieuwe sleutelmodus. Eén key per persoon blijft zoals het is.
- Het gedrag van de shell veranderen (BG-1).
- Een echt model of een echte LiteLLM bewijzen (§9).
- Een gebruikersscherm, een instelling of tekst in de app. De vlag heeft geen eigen scherm.

## 5. Gewenst gedrag

- **FR-1** Met de vlag aan, teamkennis uit en een project direct onder `10 Projects` van het persoonlijke brein: een nieuwe chat
  in dat project krijgt als uitvoermap de root van My agent en als thuis de map van het project.
- **FR-2** Het thuis wordt door de server vastgelegd **vóór** de chat bij de engine bestaat. De server kiest het chat-id.
  Een door de client meegestuurd id, `location`, `permissions` of `metadata` wordt niet overgenomen.
- **FR-3** Een `session.created`-gebeurtenis (of een fork) schrijft het thuis nooit om naar de root.
- **FR-4** Vóór elke beurt zet de server één instructie-ingang op de chat met: de standaardmap voor uitvoer, het pad van het
  project, wat de chat mag, de `AGENTS.md` van het project en de hub (elk begrensd, als aangehaald materiaal; de hub is geen
  toestemming). De server leest alleen de map van het project waar de aanvraag bij hoort.
- **FR-5** De chat krijgt sessieregels die lezen en schrijven in de root beperken tot: de map van het project (lezen en
  schrijven), `HARNESS/` en `_system/` (alleen lezen). Paden buiten de root blijven bij de eigen regels van de engine.
  Harde beleidsregels van de server (`.git`, `opencode.json`, de configmap) gaan voor.
- **FR-6** `grep` en `glob` zoeken standaard in de map van het project en komen niet in een ander project of in de
  persoonlijke bestanden van My agent.
- **FR-7** De key van een chat volgt uit het thuis, nooit uit de uitvoermap, de tekst van het verzoek of meegestuurde
  workspace-gegevens. Een project zonder key krijgt een weigering, geen key van de root of van een ander project.
- **FR-8** Een bijlage in een project blijft bereikbaar: de bijlagenotitie noemt een pad dat vanaf de root klopt.
- **FR-9** Vlag uit: nieuwe chats starten in de projectmap, zoals nu. Bestaande chats die met de vlag aan zijn gemaakt
  blijven werken, met dezelfde beperking.
- **FR-10** Een chat wordt alleen in de root gezet als de engine zelf meldt dat de zoekbeperking (FR-6) draait op de plek waar
  de chat gaat lopen. Meldt hij dat niet (mislukt, niet in de lijst, geen antwoord binnen 5 seconden) dan start de chat in de
  projectmap en staat er een waarschuwing in het log. Nooit een chat in de root waarvan `grep` of `glob` onbeperkt is.

## 6. Acceptatiecases

Elke case noemt hoe hij bewezen wordt (plan §4). "E2E" is de nieuwe echte-server-proef met de vastgezette engine
(`packages/bonzaiwork-brains/e2e/project-chat-root.e2e.ts`); "Unit" is een gewone test naast de code.

| # | Case | Bewijs |
|---|---|---|
| **AC-1** | **De alpha-fout.** Gegeven een persoonlijk brein met `HARNESS/vault/capture.md`, `_system/Registry.md` en een vergadersjabloon, en een chat in project Alpha. *Vlag uit:* een `read` van `HARNESS/vault/capture.md` en van `_system/Registry.md` geeft de bestandsfout (dit is de "voor"-uitkomst, letterlijk vastgelegd). *Vlag aan:* alle drie de `read`'s (capture, Registry, sjabloon) geven de inhoud. | E2E |
| **AC-2** | **Context.** De eerste beurt van een nieuwe chat bevat de hub en `AGENTS.md` van Alpha, het pad `10 Projects/Alpha/` en de standaardmap voor uitvoer, als instructie-ingang van de engine; er is geen extra gebruikersbericht en niets van een ander project. | E2E, Unit |
| **AC-3** | **Twee projecten, één startmap.** Alpha en Beta starten allebei in de root en hebben verschillende hub-context, aparte chatlijsten, aparte uitvoer en eigen sleutels. De lijst van Alpha toont de chat van Beta niet. | E2E |
| **AC-4** | **Gelijktijdige inferentie.** Beide chats lopen tegelijk (modus één key per project). Het stand-in-model ziet bij elk verzoek de key van het eigen project en de hub van het eigen project, nooit die van het andere. | E2E |
| **AC-5** | **Ontbrekende key.** Project Gamma heeft geen key. Zijn beurt wordt geweigerd (`litellm_key_missing`, 401); het stand-in-model krijgt geen verzoek met een key van de root, van Alpha of van Beta. In de modus één key per persoon blijft alles zoals het is. | E2E, Unit |
| **AC-6** | **Toegang.** In Alpha: lezen en schrijven in `10 Projects/Alpha/` werkt; `HARNESS/` en `_system/` zijn leesbaar maar niet schrijfbaar; lezen of schrijven in `10 Projects/Beta/`, in `USER.md`, `00 Inbox/` of de rest van de root wordt geweigerd; `grep` en `glob` vinden niets van Beta of `USER.md`; een sub-taak en een fork houden dezelfde grenzen; `edit` van `opencode.json` en `.git` blijft geweigerd. | E2E, Unit |
| **AC-7** | **Vergadering.** Een synthetische `.vtt` die in Alpha is bijgevoegd is leesbaar, en de vergadernotitie die het model maakt staat in `10 Projects/Alpha/…` en niet in Beta of de root. | E2E, Unit |
| **AC-8** | **Het thuis blijft.** Na `session.created` (voor en na het antwoord op de aanmaakaanvraag), een herstart van de server en een fork is de chat nog van Alpha: in de lijst van Alpha, niet in die van My agent, met de key van Alpha. | E2E, Unit |
| **AC-9** | **Bestaande chats.** Een chat die vóór de vlag in de projectmap was gemaakt, blijft daar, ook met de vlag aan, en krijgt geen hub-ingang. | E2E |
| **AC-10** | **Vlag uit en terugdraaien.** Met de vlag uit draaien nieuwe chats in de projectmap en verandert er niets aan de engine-aanvragen die de server doet. Na terugdraaien blijven chats die met de vlag aan zijn gemaakt werken, met dezelfde beperkingen en hub-ingang. Met teamkennis aan doet de vlag niets. | E2E, Unit |
| **AC-11** | **Eén key per persoon.** In die modus gebruikt elk project dezelfde key van de persoon, ook in een chat in de root. | E2E |
| **AC-12** | **De zoekbeperking draait niet.** Meldt de engine de plugin als mislukt, ontbreekt hij in de lijst, blijft de lijst leeg, geeft de engine een fout of antwoordt hij niet, dan wordt de chat niet in de root gezet en staat er één waarschuwing in het log. Met de plugin draaiend, ook vlak na een start (de eerste vraag geeft een lege lijst), wordt de chat wel geplaatst. Kan de plugin niet worden geschreven, dan wordt er niets geplaatst en krijgt de engine geen plugin. | Unit, proef (M15, M16), E2E (geen waarschuwing in het log), mutatie (plan §8.4) |

## 7. Fout- en terugdraaigedrag

| Situatie | Gedrag |
|---|---|
| De root of het project ontbreekt, of het project is geen directe map van `10 Projects` | Geen plaatsing: de chat start in de projectmap, zoals nu. |
| De plaatsing geeft een fout | De fout wordt gelogd en de chat start in de projectmap. Nooit een chat in de root zonder sessieregels. |
| De hub of `AGENTS.md` ontbreekt of is onleesbaar | De ingang bevat dan alleen pad, standaardmap en grenzen; de beurt gaat door. Een bestand dat via een koppeling buiten het project wijst wordt niet gelezen. |
| De hub is te groot | Ingekort tot 32 KiB, met een zin die dat zegt. |
| De sessieregels of de zoekbeperking kunnen niet worden toegepast | De chat wordt niet in de root gezet. |
| De engine meldt de plugin niet als draaiend (FR-10) | De chat start in de projectmap; waarschuwing in het log met de reden (mislukt met de foutmelding van de engine, niet in de lijst, geen antwoord). |
| De plugin kan niet naar de statusmap worden geschreven | Geen plaatsing, geen plugin in de engine-config, waarschuwing bij de start. |
| Vlag uit na gebruik | Nieuwe chats starten in de projectmap. Bestaande chats in de root blijven werken en beperkt: de regels staan in de chat zelf en de zoekbeperking is altijd actief in de persoonlijke build. |
| Een client probeert de sessieregels te wijzigen | Geweigerd (`engine_permissions_managed`). |

## 8. Bekende grenzen

- **BG-1** De shell is nooit beperkt geweest (ook nu gemeten: `cat` van een ander project werkt vanuit de projectmap). De
  standaardmap van de shell is nu de root: een `ls` of `find` zonder pad ziet alle projecten. Hetzelfde soort gat, makkelijker te raken.
- **BG-2** Skills, commando's, agents, plugins en `opencode.json(c)` in de projectmap laden niet in een chat in de root; de
  engine laadt ze vanaf de uitvoermap. De `AGENTS.md` van het project komt wel mee (FR-4). Skills en commando's van My agent
  zelf (`.opencode/` in de root) en de BonzaiWork-onderdelen werken wel.
- **BG-3** Windows is niet gemeten, en zonder meting zeggen we niet dat de grenzen daar houden: op Windows wordt niets
  geplaatst. Een nieuwe chat start daar in de projectmap, zoals nu.
- **BG-4** Raakt het thuis-record in `runtime.sqlite` kwijt, dan lost de engine een chat in de root op naar My agent.
- **BG-5** Een project met een eigen `opencode.json` (MCP, instructies) of een map met teamkennis (`_gedeeld`) hoort niet bij deze
  vlag (OV-5).
- **BG-6** De engine laadt na een `read` in een map de `AGENTS.md` van die map als gebruikersbericht dat hij zelf toevoegt
  ("Loaded …"). De instructies van het project kunnen daardoor twee keer in een chat staan: in de ingang (FR-4) en na de
  eerste `read` in het project. Dat is dubbel, niet fout; het blijft zo tot de engine dit anders doet.
- **BG-7** De werkwijze "vastleggen" zoekt in My agent als geheel. In een chat in de root beperkt FR-6 dat tot het project;
  voor de rest van My agent zijn de `persoonlijk_brein_*`-tools de weg (OV-7).
- **BG-8** Niet samen uitrollen met de vlag voor persoonlijke verbindingen (een aparte wijziging). Wat een chat in de root van de
  verbindingen en tools van My agent ziet, en wat project-specifieke toegang vanuit de gedeelde map betekent, is niet nagegaan
  (BG-2 zegt alleen wat er niet laadt); tot dat is gecontroleerd blijven de twee vlaggen niet samen aan.

## 9. Wat "bewezen" betekent

- De E2E start de echte `openwork-server` met de echte BonzaiWork-hooks en de vastgezette OpenCode v2 (`2.2.6`), en een
  **stand-in** die zich als LiteLLM en als model gedraagt: hij roept hulpmiddelen aan op een script en legt elke aanvraag vast
  (sleutel, chat-id, context). Daarmee zijn bewezen: wat de server en de engine doen (paden, regels, ingangen, thuis, key).
- **Niet bewezen:** of een echt model het pad `HARNESS/vault/capture.md` nu wel zo leest, wat het met de hub doet, en hoe de
  gebruiker het ervaart. Dat vraagt een proef met een echt model, door de eigenaar of in de alpha.
- De gemeten uitkomsten per case en per meting staan in [plan.md](plan.md) §8.
- De proef staat niet in `evals/`: de testkit daar (`seed.appWeb`) draait de OpenWork-app, niet de Bonzai-app, en kent geen
  Bonzai-oppervlak (plan §4.2).

## 10. Open vragen

- **OV-1** Starten ook chats die een routine in een project maakt in de root? Het prototype doet dat, omdat ze langs dezelfde
  route lopen. Zo niet, dan is een onderscheid nodig dat de server nu niet heeft.
- **OV-2** Is BG-2 (geen skills of MCP uit de projectmap) acceptabel voor de alpha?
- **OV-3** Moet de shell in een chat in de root standaard in de map van het project werken? Dat maakt `cat HARNESS/…` in de shell
  relatief weer kapot; alleen een keuze van de eigenaar.
- **OV-4** Welke ingang noemt de gebruiker: moet de app tonen dat een chat in de root draait?
- **OV-5** Hoe werkt dit met teamkennis aan (`_gedeeld`, contextlaag, `opencode.jsonc` per project)?
- **OV-6** Een echt model: leest het de werkwijzen nu goed, en volgt het de standaardmap voor uitvoer?
- **OV-7** Moet de werkwijze "vastleggen" in een projectchat de `persoonlijk_brein_*`-tools noemen voor wat buiten het project
  staat, nu `grep` in de root daar niet meer komt (BG-7)? Dat is een tekst van de werkwijze, niet van deze wijziging.

## 11. Revisies

| Datum | Wat | Waarom |
|---|---|---|
| 18 december 2026 | Eerste versie. | – |
| 18 december 2026 | BG-3: op Windows wordt niets geplaatst (eerst: "niet gemeten"). | De regels zijn daar niet gemeten. Een grens die we niet hebben aangetoond zeggen we niet toe; de chat start daar in de projectmap, zoals nu. Geen eis versoepeld. |
| 18 december 2026 | BG-8 toegevoegd: niet samen uitrollen met de vlag voor persoonlijke verbindingen. | Afspraak bij het openen van de PR. Geen eis versoepeld; het beperkt de uitrol. |
| 18 december 2026 | FR-10 en AC-12 toegevoegd; BG-6, BG-7 en OV-7 toegevoegd. | Metingen M15 en M16 (een plugin die niet laadt blijft onopgemerkt; de eerste lijst is leeg) en een waarneming in de E2E (de engine voegt de `AGENTS.md` van een map zelf toe). Strenger dan de eerste versie, niet soepeler. |
