# Releaseschakelaars en functies op slot: specificatie

Wat iemand in een release van BonzaiWork krijgt, wat uit staat, wat zichtbaar op slot staat, en wie daar iets aan kan
veranderen, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Teamkennis en eigen opslag kregen hun vlag op 18 december 2026; die voor persoonlijke connecties kwam op 19 december en die voor projectsessies in My agent op 21 december 2026 in `nightly`. Alle vier de vlaggen staan standaard uit. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [release-instellingen van teamkennis](../teamkennis/release-switch.md), [release-instellingen van persoonlijke connecties](../personal-connections/release-switch.md), [projectchats in de root](../project-chat-root/spec.md), [ontbrekende serverroutes](../../ontbrekende-server-routes.md), [ui-v2](../../ui-v2.md), [ui-v3](../../ui-v3.md), [plan van de persoonlijke agent](../../persoonlijke-agent-plan.md), [release notes](../../release-notes.md), `AGENTS.md` ("Coding"), `DESIGN.md` (P4, C5) en `.opencode/skills/add-a-feature/SKILL.md` |
| **Besluiten** | [`kennisbank/knowledge/besluiten/`](../../kennisbank/knowledge/besluiten/), in `platform/`, `breinen/` en `functies/` (bijlage A) |
| **Grenst aan** | [teamkennis](../teamkennis/spec.md), [my-agent-opslag](../my-agent-opslag/spec.md), [personal-connections](../personal-connections/spec.md), [project-chat-root](../project-chat-root/spec.md): wat die functies doen als ze aan staan. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de demo en het hele contract tussen app en server. [upstream-fork](../upstream-fork/spec.md): hoe het register van OpenWork is aangepast. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): bouwinstellingen, installer en updater. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): hoe een slot eruitziet. [dromen](../dromen/spec.md), [agent-rondes](../agent-rondes/spec.md), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md): de functies die een noodrem of een keuze van de gebruiker uitzet. [instellingen](../instellingen/spec.md): het scherm voor eigen variabelen ("Personal variables"). |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is,
  niet wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, letterlijk zoals de app ze toont. Zinnen van de server
  staan zoals de server ze stuurt, in het Engels of het Nederlands.
- Namen van omgevingsvariabelen, adressen, bestanden en foutcodes staan in codeopmaak. Een beheerder ziet en gebruikt
  ze, daarom staan ze ook in scenario's en eisen.
- Nummers: `US` gebruikersverhaal, `D` doel, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium,
  `RG` randgeval, `BG` bekende grens, `K` verschil tussen bronnen, `OV` open vraag. Een `OV`-nummer zonder de naam van
  een andere specificatie is een open vraag uit §14.
- De `FR`-nummers zijn per groep in blokken van tien uitgegeven. Een gat betekent dus niet dat er een eis ontbreekt. Een
  eis die later kwam, kan een nummer buiten het blok van haar groep hebben.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`OV-01` van teamkennis, `V2-5`, `V2-6`, `V3-7`, `S4`,
  `T10`, `P1`, `P46`, `A69`), een regel uit `DESIGN.md` (`P4`, `C5`) of `code` als alleen de code, een opmerking of een
  test het zegt. "Afgeleid" betekent: het volgt uit de code, maar geen bron zegt het en er is geen test voor gevonden.
  "Reden niet vastgelegd" betekent dat er naar een reden gezocht is en dat er geen gevonden is.
- Merktekens: **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat. **[OP SLOT]** zichtbaar, maar niet
  te gebruiken. **[DEMO]** werkt alleen in de demo. **[OPEN]** de eigenaar moet nog beslissen. **[NIET GEMETEN]** niet
  nagegaan op dat platform of in een geïnstalleerde app. Zonder teken: gebouwd en werkt in de echte app.

## 1. In het kort

Niet alles wat in BonzaiWork gebouwd is, krijgt een gebruiker ook. De eerste release is persoonlijk: My agent en eigen
projecten, zonder team en zonder opslag buiten de computer. De rest zit wel in de code, maar staat uit.

Er zijn vijf soorten schakelaars:

| Soort | Wat het is | Wie zet hem | Wanneer hij werkt |
|---|---|---|---|
| **Releasevlag** | Vier functies die standaard uit staan: teamkennis, eigen opslag online voor My agent, persoonlijke connecties, projectsessies in de root van My agent | De beheerder, met een omgevingsvariabele `DEN_FEATURE_…`; in de desktop-app kan het ook met een eigen variabele in Settings (FR-014) | Na een herstart van de app of de server |
| **Noodrem** | Drie functies die een beheerder voor een hele installatie uit kan zetten: de meegeleverde skills, dromen, en de agent op Voor jou en Taken | De beheerder, met een omgevingsvariabele `BONZAIWORK_…=0`; ook hier kan het met een eigen variabele (FR-014) | Na een herstart |
| **Keuze van de gebruiker** | Dromen en de agent op Voor jou staan uit tot de gebruiker ze aanzet; een persoonlijke connectie staat aan tot een project haar uitzet | De gebruiker, in de app | Meteen |
| **Bouwinstelling** | Wat een build meekrijgt, zoals de voorgestelde connecties | De bouwer van de build | Bij het starten van die build |
| **Mogelijkheid** (capability) | Wat de app bij de start van de server afleidt: 19 waarden die zeggen wat er kan | Niemand; de app leidt ze af | Eén keer, bij het laden van het venster |

Voor de gebruiker zijn er dan twee manieren waarop iets er niet is. Wat door een releasevlag uit staat, is **uit
beeld**: de app ziet eruit alsof de functie niet bestaat. Wat de server of deze versie nog niet kan, staat er **met een
slot en de reden**: de plek is te zien, met in één zin waarom het niet werkt.

Uitzetten wist nooit iets. Wie een vlag weer aanzet, heeft zijn oude gegevens terug.

## 2. Waarom

**De eerste release is persoonlijk.** De eigenaar wil eerst een app voor My agent en eigen projecten, en het delen met
het team na de eerste release opnieuw beoordelen (besluit `eerste-release-persoonlijk`, 18 december 2026). Teamkennis
was toen al gebouwd. Hij koos ervoor de code te houden en een schakelaar te maken die standaard uit staat. Bij dezelfde
keuze horen: geen opslag van My agent buiten de computer, en geen updater.

**Zichtbaar gedrag moet uit kunnen zonder nieuwe build.** Dat is de regel uit `AGENTS.md`: elke verandering in wat
gebruikers zien, komt achter een vlag. Vrij zijn herstel van bedoeld gedrag, afwerking, refactors, tests en
beheerschermen. Bij twijfel komt er een vlag.

**De app doet niet alsof.** De schetsen van de app toonden functies die de server nog niet kan leveren, zoals opnames,
leden en delen met het team. Een functie zonder serverroute staat daarom zichtbaar op slot, met de reden, en toont nooit
voorbeeldgegevens alsof ze echt zijn (`V2-6`, `live-doet-niet-alsof`). Dat sluit aan op `DESIGN.md` P4: een plek met een
slot is beter dan een plek die ontbreekt.

Uit deze drie volgen vier beloftes:

1. Een functie die uit staat, is ook echt uit: in de app, op de server en voor de AI. Verbergen in de app is niet
   genoeg.
2. Bij twijfel staat een functie uit. Een onbekende waarde, een half antwoord of geen antwoord telt als uit.
3. Uitzetten kost geen gegevens.
4. Wat zichtbaar is en niet werkt, zegt waarom.

**Waarom twee vormen, uit beeld en op slot.** Waarom een functie achter een releasevlag uit beeld gaat in plaats van op
slot, is niet vastgelegd voor teamkennis en eigen opslag. Voor persoonlijke connecties zegt de specificatie het wel: met
de vlag uit ziet de app eruit en gedraagt ze zich als daarvoor.

**Waarom twee families van schakelaars.** De noodremmen zijn ouder dan de vlaggen. Bij dromen koos de eigenaar bewust
niet voor het register van OpenWork, zodat BonzaiWork dat bestand niet hoefde aan te passen (`dromen`). De vier latere
vlaggen staan er wel in. De reden voor die verschuiving is niet vastgelegd.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Releasevlag, vlag | – | feature flag, feature; `bonzaiworkTeamKnowledge` en drie andere | Een functie in het register van OpenWork die standaard uit staat en per installatie aan kan |
| Register | – | `FEATURES` in `packages/features` | De lijst van alle vlaggen, met naam, uitleg, datum, eigenaar en standaard |
| Operatorslot | – | operator lock, `DEN_FEATURE_…` | De omgevingsvariabele waarmee een beheerder een vlag aan of uit zet |
| Noodrem | "Turned off by your administrator; only they can turn it on." | kill switch, `killed` | Een omgevingsvariabele die een functie voor een hele installatie uitzet, wat de gebruiker ook koos |
| Mogelijkheid | – | capability, `Capabilities` | Wat de app bij de start vaststelt over wat de server en deze versie kunnen |
| Proefverzoek | – | `probe` | Een verzoek bij de start dat alleen nagaat of een route bestaat |
| Slot | een hangslot met een zin | `Locked`, `LockedButton`, `lockedReason` | Een plek die zichtbaar is, niet werkt en zegt waarom |
| Uit beeld | – | hidden | Een plek die er niet is, zonder uitleg |
| Eigen variabele | "Personal variables" | `env.json`, user env | Een variabele die de gebruiker in Settings bewaart; de desktop-app zet hem in de omgeving van de server ([instellingen](../instellingen/spec.md)) |
| Eerste release | – | de persoonlijke stand | De desktop-app zonder extra omgevingsvariabelen of eigen variabelen: alle vier de vlaggen uit |
| Losse server | – | headless server | De server zonder de desktop-app, gestart voor een test of bij het ontwikkelen |
| Bouwinstelling | – | `build-config.json`, `build.env` | Een waarde die de bouwer aan een build meegeeft |

Woorden die meer dan één ding betekenen:

- **Schakelaar** is in deze specificatie het verzamelwoord. Een schakelaar in de app die de gebruiker zelf omzet, heet
  hier "de keuze van de gebruiker".
- **Slot** (in de app) is iets anders dan het **operatorslot** (de variabele van de beheerder).
- **Sharing** in de mogelijkheden (`sharing`) gaat over een project zichtbaar maken voor het team. Notities delen met
  het team hoort bij `teamKnowledge`.
- **Beheerder** (in de app "your administrator") is wie de installatie start en haar omgeving bepaalt. In de eerste
  release kan dat de gebruiker zelf zijn.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De eerste release bevat alleen wat voor één persoon bedoeld is, terwijl de rest in de code blijft (`OV-01` van
  teamkennis).
- **D-2** Een functie kan uit zonder nieuwe build (`AGENTS.md`).
- **D-3** Uitzetten wist geen notities, geschiedenis, koppelingen, instellingen of aanmeldingen (`OV-01` van teamkennis).
- **D-4** Wat uit staat, is ook voor de AI en voor rechtstreekse verzoeken aan de server uit (`OV-01` van teamkennis,
  code).
- **D-5** De app doet nooit alsof iets werkt (`V2-6`).
- **D-6** Wie iets ziet dat niet werkt, leest waarom (`P4`).
- **D-7** De demo houdt opnames, leden en zichtbaarheid op slot, net als de echte app (`A69`, `P46`).

**Bewust niet gebouwd**

- **Een centrale plek om vlaggen te zetten.** BonzaiWork heeft geen OpenWork Den en gebruikt het niet (harde eisen E6 en
  E7). Uitrollen per organisatie, per lid of voor iedereen, zoals OpenWork dat kent, bestaat dus niet.
- **Een scherm met de stand van de vlaggen.** Er is er geen; reden niet vastgelegd. Voor projectsessies in de root is
  het wel besloten: de app toont niet dat het aan staat (`OV-4` van project-chat-root).
- **Een updater.** De eerste build heeft geen updatekanaal; een volgende installer vervangt de build met de hand
  (`OV-01` van teamkennis).
- **Een schakelaar voor delen op verzoek tegenover vastleggen per beurt** (`V7`). Er waren nog geen gebruikers, dus twee
  paden onderhouden had geen zin. De bedachte naam `BONZAIWORK_SHARE_ON_REQUEST=0` bestaat niet in de code.
- **De oude schermen naast de nieuwe** (`V2-1`, `V3-1`). De eigenaar koos twee keer voor een volledige vervanging zonder
  vlag.
- **Zichtbaarheid per sessie** (`V3-7`). Een sessie is altijd alleen van de gebruiker.
- **De keuze "With your team" weghalen tot leden uitnodigen bestaat** (`P46`). Ze blijft staan, op slot. Weghalen was
  een zichtbare verandering die buiten die bouwfase viel.
- **Een noodrem voor routines, feedback of connecties van een project.** Ze bestaan niet; reden niet vastgelegd.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Ziet wat aan staat, wat op slot staat en waarom. Zet dromen en de agent op Voor jou zelf aan of uit. Een scherm met vlaggen is er niet, maar in Settings, "Technical", bij "Personal variables" kan hij een variabele met de naam van een vlag of noodrem bewaren (FR-014). |
| Beheerder | Start de app of de server met omgevingsvariabelen. Zet daarmee een vlag aan of een noodrem erop, per computer. |
| Bouwer van een build | Geeft bouwinstellingen mee. Kan geen vlag in een build bakken. |
| Ontwikkelaar | Zet nieuw zichtbaar gedrag achter een vlag, en geeft de vlag een naam, uitleg, datum, eigenaar en document. |
| Beoordelaar | Bekijkt de demo in de browser, met alles aan of in de stand van de release. |
| De server | Leest de vlaggen en noodremmen bij de start, weigert wat uit staat en meldt de app wat er kan. |
| De app | Leidt bij het laden af wat er kan, en toont, verbergt of sluit elke plek. |
| De AI | Krijgt bij een functie die uit staat de hulpmiddelen, commando's en instructies ervan niet. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. P1 is de kern van een veilige release, P2 is bediening, P3 is een proef.

### US-1 De eerste release is persoonlijk (P1)

Een gebruiker installeert de app en krijgt My agent en eigen projecten, zonder iets te merken van wat er voor een team
gebouwd is.

**Waarom P1.** Dit is de vorm waarin BonzaiWork uitkomt (`OV-01` van teamkennis).
**Los te toetsen.** `smoke-packaged.mjs` start de verpakte app en leest de stand van teamkennis, eigen opslag en
updater; `server-hooks.test.ts` van de samengevoegde hooks; de demo met
`?teamKnowledge=0&remotePersonalStorage=0&personalConnections=0`.

1. **Gegeven** de desktop-app zonder extra omgevingsvariabelen, **wanneer** de gebruiker haar opent, **dan** staan alle
   vier de vlaggen uit en ziet hij nergens teamkennis, delen, teamtaken of persoonlijke connecties. **[VLAG UIT]**
   (alle vier)
2. **Gegeven** die stand, **wanneer** de gebruiker "New project" opent, **dan** staan er geen keuze "Start from" en geen
   vraag "Who can see this project". Een project heeft geen tabblad "Members".
3. **Gegeven** die stand, **wanneer** hij onder een sessie `/` typt, **dan** staat `/share` er niet bij. Typt hij zelf
   `/share` of `/delen`, dan blijft de verzendknop uit en gaat er niets.
4. **Gegeven** die stand, **wanneer** hij op de pagina van My agent bij "Own storage" kijkt, **dan** staat er "None;
   everything stays on this computer", zonder knop en zonder slot.
5. **Gegeven** die stand, **dan** werken My agent, lokale projecten, sessies, skills, routines en de lokale geschiedenis
   gewoon. "Tasks" toont eigen taken pas nadat de gebruiker de agent op Voor jou en Taken heeft aangezet (US-7).
6. **Gegeven** de desktop-app, **wanneer** hij Settings opent bij "Updates", **dan** staat daar een slot met "Automatic
   updates will come with the first signed release", en het programmamenu heeft geen "Check for Updates...".
7. **Gegeven** een verzoek aan een route van teamkennis buiten de app om, **dan** antwoordt de server 404
   `feature_disabled` met "Team knowledge is turned off on this server."

### US-2 Een beheerder zet een functie aan voor een proef, en weer terug (P1)

**Waarom P1.** Zonder deze weg is een vlag alleen dode code: niemand kan de functie beoordelen of veilig terugdraaien.
**Los te toetsen.** `server-hooks.test.ts` van de samengevoegde hooks (standaard, aan, uit, typefout), en met de hand
volgens de twee documenten met release-instellingen.

1. **Gegeven** een testprofiel, **wanneer** de beheerder de server of app start met
   `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE=true`, **dan** antwoordt `GET /bonzaiwork/brains/capabilities` met
   `teamKnowledge: true` en toont de app teamkennis.
2. **Gegeven** een vlag die aan staat, **wanneer** hij de variabele weghaalt of op `false` zet en opnieuw start, **dan**
   is de functie weer weg en staan de gegevens er nog.
3. **Gegeven** een draaiende app, **wanneer** iemand de variabele wijzigt zonder te herstarten, **dan** verandert er
   niets.
4. **Gegeven** een typefout, bijvoorbeeld `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE=yes`, **dan** blijft de functie uit. Er
   komt geen melding, ook niet in het logboek (BG-02).
5. **Gegeven** `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE=true` in de omgeving, **wanneer** hij de desktop-app start,
   **dan** blijft eigen opslag uit: de app zet deze vlag zelf op `false`. Alleen een losse server kan hem aanzetten.
6. **Gegeven** alleen de vlag voor teamkennis, **dan** gaan eigen opslag en persoonlijke connecties niet mee aan.
7. **Gegeven** de desktop-app zonder de variabele in haar omgeving, **wanneer** de gebruiker in Settings, "Technical", bij
   "Personal variables" `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` met de waarde `true` bewaart en de app herstart, **dan** staat
   teamkennis aan. Dezelfde weg met `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` doet niets (afgeleid, FR-014).
   **[NIET GEMETEN]**

### US-3 Teamkennis gaat uit terwijl ze al in gebruik was (P1)

Iemand had teamkennis op zijn computer. De beheerder zet de vlag uit. De AI mag de tekst van het team dan niet meer
gebruiken, en er mag niets verloren gaan.

**Waarom P1.** Anders blijft tekst van het team de AI sturen terwijl de gebruiker denkt dat het uit staat.
**Los te toetsen.** De tests over de releaseschakelaar in `packages/bonzaiwork-brains/test/server-hooks.test.ts`;
`knowledge.test.ts` en `queries.knowledge.test.tsx` in de app.

1. **Gegeven** een project met `_gedeeld`, **wanneer** de server start met de vlag uit, **dan** maakt hij die koppeling
   en zijn eigen instellingen in de config van het project los. De kopie van het team, de lijst met My agent en
   teamkennis en de voorstellen blijven op schijf staan.
2. **Gegeven** hetzelfde project, **wanneer** iets de koppeling terugzet, **dan** maakt de server haar binnen 10
   seconden weer los, en in elk geval vóór de volgende beurt.
3. **Gegeven** dat losmaken niet veilig lukt, bijvoorbeeld door een config die niet te lezen is, **wanneer** de
   gebruiker een bericht stuurt, **dan** begint de AI niet en zegt de app "Bonzai couldn't prepare this project safely.
   Reopen the project and try again."
4. **Gegeven** een oude sessie met deelkaarten en stappen met hulpmiddelen van teamkennis, **wanneer** hij die opent,
   **dan** laat de app die onderdelen weg. De berichten op schijf blijven zoals ze zijn.
5. **Gegeven** een dagplan met taken van het team erin, **wanneer** hij Voor jou opent, **dan** staat het hele plan er
   niet. Een half plan goedkeuren zou ook iets doen met taken die hij niet ziet.
6. **Gegeven** dat de vlag later weer aan gaat, **dan** is de teamkennis er weer, zonder opnieuw ophalen of verbinden.

### US-4 Zien waarom iets niet werkt (P1)

Een gebruiker ziet een plek die hij niet kan gebruiken, en leest in één zin waarom.

**Waarom P1.** Zonder reden denkt de gebruiker dat de app stuk is, of dat hij iets fout doet (`V2-6`, `P4`).
**Los te toetsen.** De tests van de schermen onder `apps/bonzaiwork/src/features/` voor taken, opnames, nieuw project,
teamkennis, persoonlijke connecties en eerste start; voor dicteren, taal, plug-ins, updates en verbruik met de hand in
de demo of de app.

1. **Gegeven** het invoerveld van een sessie, **wanneer** de gebruiker de microfoon aanwijst, **dan** leest hij
   "Dictation will come later, possibly with a local model". Een klik doet niets. **[OP SLOT]**
2. **Gegeven** "Meetings" in de zijbalk of het tabblad in een project, **wanneer** hij het opent, **dan** staat er op de
   plek van de lijst "Recording is not available in this version yet. Ask your administrator when it will be available."
   **[OP SLOT]**
3. **Gegeven** Settings, **dan** staat bij "Language" de waarde "Dutch" met het slot "More languages will follow later".
   Bij de technische instellingen van een project staat "Plugins are coming in a future version". **[OP SLOT]**
4. **Gegeven** de instellingen van een project, groep "Access", **dan** staan "What your agent may do" en de mappen
   buiten het project op slot met de reden, want de engine die BonzaiWork gebruikt, kent die instellingen niet.
   **[OP SLOT]**
5. **Gegeven** dezelfde groep, **dan** staat het verbruik op slot met "Per-project usage will be available once the app
   can retrieve it from the Bonzai Key". **[OP SLOT]** Alleen de demo toont bedragen. **[DEMO]**
6. **Gegeven** teamkennis aan, **wanneer** hij "Members" opent, **dan** staat "With your team" op slot, en staat onder
   de leden een rij "Invite team members" met een slot en de reden, zonder knop. **[VLAG UIT]** (`bonzaiworkTeamKnowledge`)
   **[OP SLOT]**
7. **Gegeven** een schermlezer op een knop die op slot staat, **dan** leest die ook de reden voor.

### US-5 De app klopt met wat de server kan (P1)

De app en de server kunnen van een andere versie zijn, of de server kan traag zijn. De app toont dan minder, nooit te
veel.

**Waarom P1.** De app mag niet doen alsof (`V2-6`), en een oudere server zou uit zichzelf iets kunnen versturen (FR-084).
**Los te toetsen.** "live: release capabilities" in `apps/bonzaiwork/src/backend/live/index.test.ts`.

1. **Gegeven** een server zonder de route voor de stand van teamkennis, of met een half antwoord of een waarde die geen
   ja of nee is, **wanneer** de app laadt, **dan** staan teamkennis én eigen opslag uit, en doet de app geen enkel
   verzoek dat iets van of naar een andere opslag kan halen.
2. **Gegeven** een server die een route niet kent (404 of 405), **dan** staat de functie op slot of is ze weg. Elk ander
   antwoord, ook een fout, telt als aanwezig. De uitzondering is een server die zegt dat hij nog start (BG-16).
3. **Gegeven** een server die niet binnen 5 seconden antwoordt, **dan** telt de functie als afwezig tot het venster
   opnieuw laadt. Alleen de eerste start heeft daarvoor een knop: "Retry", naast "This server cannot create your agent,
   and without an agent there can be no project. Open Bonzai on your own computer, or ask your administrator to update
   the server."
4. **Gegeven** een server zonder agent op Voor jou, **wanneer** de gebruiker "Tasks" opent, **dan** leest hij "Tasks are
   not available in this version yet" en "This server does not keep track of tasks yet. Update Bonzai; your tasks will
   appear here afterwards."
5. **Gegeven** een functie die in de app uit staat, **wanneer** een onderdeel van de app haar toch aanroept, **dan**
   weigert de app zelf, vóór er een verzoek naar de server gaat.

### US-6 Een beheerder zet een functie uit voor de hele installatie (P2)

**Waarom P2.** Het is een rem voor als er iets misgaat; de functies werken zonder.
**Los te toetsen.** `harness.test.ts` en `dream.test.ts` in `packages/bonzaiwork-brains/test/`, `hooks.test.ts` in
`packages/bonzaiwork-today/test/`; de demo met `?brein=dromen-slot`.

1. **Gegeven** `BONZAIWORK_DREAMING=0`, **wanneer** de gebruiker in Settings bij "Your agent dreams at night" kijkt,
   **dan** staat er in plaats van de schakelaar een slot: "Turned off by your administrator; only they can turn it on."
   De nachtelijke routine is weg.
2. **Gegeven** `BONZAIWORK_TODAY=0`, **dan** staat hetzelfde slot bij "Your agent works on For you and Tasks", draaien
   er geen rondes, en zegt "Tasks": "Tasks are off for this installation" en "Your administrator turned off the personal
   agent. That is why no tasks appear here."
3. **Gegeven** `BONZAIWORK_HARNESS=0`, **dan** zijn de meegeleverde skills, commando's en de meegeleverde agent er niet,
   en ontbreekt de lijst met skills op de pagina van My agent. De eigen skills van de gebruiker blijven werken, zijn
   eigen commando's alleen als My agent in zijn thuismap ligt. De app zegt niet waarom er iets weg is (BG-06).
4. **Gegeven** een gebruiker die dromen had aangezet, **wanneer** de noodrem erop gaat, **dan** is dromen uit, wat hij
   ook koos. **Wanneer** de beheerder de noodrem weghaalt, **dan** telt zijn eerdere keuze weer.
5. **Gegeven** een poging om dromen aan te zetten met de noodrem erop, buiten het scherm om, **dan** weigert de server
   met 409 `dreaming_killed`, en de app zegt "Dreaming is turned off for Bonzai on this computer."

### US-7 De gebruiker zet zelf aan wat zijn agent uit zichzelf doet (P2)

**Waarom P2.** Dromen en rondes lezen veel van wat de gebruiker deed en sturen dat naar een model; de gebruiker kiest dat
zelf (`S4`, `T10`).
**Los te toetsen.** `dream.test.ts` en `packages/bonzaiwork-today/test/hooks.test.ts`.

1. **Gegeven** een nieuwe installatie, **dan** staan dromen en de agent op Voor jou uit.
2. **Gegeven** een nieuwe installatie, **wanneer** de gebruiker een van beide aanzet, **dan** werkt dat meteen, zonder
   herstart.
3. **Gegeven** de agent uit, **wanneer** hij "Tasks" opent, **dan** staat er "Your agent is off" met de knop "Set up
   agent". Dat is een lege plek met een volgende stap, geen slot.
4. **Gegeven** een gemaakte keuze, **wanneer** de app en de server opnieuw starten, **dan** geldt de keuze nog, want ze
   staat op de server.

### US-8 Eigen opslag voor My agent zien, aan en uit (P2)

**Waarom P2.** In de eerste release staat dit overal uit; het gaat om de grens, niet om het gebruik.
**Los te toetsen.** `server-hooks.test.ts` in `packages/bonzaiwork-brains/test/` (opslag uit terwijl teamkennis werkt)
en `smoke-packaged.mjs`.

1. **Gegeven** de vlag uit en een adres dat al gekoppeld was, **dan** doet de app geen verzoek naar die opslag, toont ze
   geen adres, en blijft het adres bewaard. De geschiedenis gaat lokaal door.
2. **Gegeven** de vlag aan op een losse server, **dan** staat bij "Own storage" de knop "Connect", met vooraf de zin
   "All My agent notes go to this place; anyone with access to it can see them. Disconnecting is not available in this
   version yet." **[VLAG UIT]** (`bonzaiworkPersonalRemote`)
3. **Gegeven** een gekoppelde opslag, **wanneer** hij het menu opent, **dan** staat "Disconnect" op slot met "Not
   available in this version yet. Ask your administrator when it will be available." **[VLAG UIT]**
   (`bonzaiworkPersonalRemote`) **[OP SLOT]**

### US-9 Persoonlijke connecties, aan en uit (P2)

**Waarom P2.** Een uitbreiding op connecties per project, die ook zonder werken.
**Los te toetsen.** `server-hooks.test.ts` van de samengevoegde hooks,
`packages/bonzaiwork-connections/e2e/connections.e2e.ts` en `personal-connections.test.ts` in de app.

1. **Gegeven** de vlag uit, **dan** heeft My agent geen onderdeel met connecties, heeft een project geen groep "From My
   agent", en krijgt geen enkel project een persoonlijke connectie, ook niet als er eerder een was opgeslagen.
2. **Gegeven** de vlag weer aan, **dan** zijn de connecties terug, met de keuze van elk project en zonder opnieuw
   aanmelden. **[VLAG UIT]** (`bonzaiworkPersonalConnections`)
3. **Gegeven** een build met voorgestelde connecties, **wanneer** de gebruiker in een project een connectie toevoegt,
   **dan** ziet hij die voorstellen, met de vlag aan én uit.

### US-10 Projectsessies in de root van My agent proberen (P3)

**Waarom P3.** Een proef van de eigenaar; de app werkt hetzelfde zonder.
**Los te toetsen.** `project-root.test.ts` en `project-chat-root.e2e.ts` in `packages/bonzaiwork-brains/`.

1. **Gegeven** `DEN_FEATURE_BONZAIWORK_ROOT_CHATS=true` en teamkennis uit, op macOS of Linux, **wanneer** de gebruiker
   een sessie in een project begint, **dan** draait die in de root van My agent. De app toont dat nergens.
   **[VLAG UIT]** (`bonzaiworkRootChats`)
2. **Gegeven** teamkennis aan, of Windows, **dan** doet de vlag niets.
3. **Gegeven** dat de vlag weer uit gaat, **dan** houden sessies die in de root begonnen hun plek en hun context, en
   beginnen nieuwe sessies weer in de map van het project.

### US-11 De demo bekijken zoals de release (P2)

**Waarom P2.** Beoordelaars kijken in de demo. Die staat ruimer dan de release, dus ze moeten kunnen terugschakelen.
**Los te toetsen.** `apps/bonzaiwork/src/backend/demo/index.test.ts` en met de hand in een browser.

1. **Gegeven** de demo zonder iets in het adres, **dan** staan teamkennis, eigen opslag en persoonlijke connecties aan.
   **[DEMO]**
2. **Gegeven** de demo, **wanneer** de beoordelaar `?teamKnowledge=0` in het adres zet, **dan** toont
   de demo de app zonder teamkennis. Hetzelfde geldt voor `remotePersonalStorage=0` en `personalConnections=0`. Alleen `0` telt.
3. **Gegeven** de demo, **dan** staan opnames, leden en "With your team" op slot, net als in de echte app (`A69`).
4. **Gegeven** de demo, **wanneer** hij `?engine=v2` toevoegt, **dan** staan ook de uitvoermodus en de mappen op slot,
   zoals in de echte app.

### US-12 Een ontwikkelaar voegt zichtbaar gedrag toe (P2)

**Waarom P2.** Dit houdt belofte 1 en 2 ook bij nieuwe functies in stand.
**Los te toetsen.** `pnpm features:check` en `packages/features/src/resolve.test.ts`.

1. **Gegeven** een verandering die gebruikers zien, **dan** komt er eerst een vlag in het register, uit, met naam,
   uitleg, datum, eigenaar en een document, en pas daarna de code.
2. **Gegeven** een vlag zonder eigenaar of document, **dan** faalt de controle.
3. **Gegeven** een vlag waarvan de maand `since` in het register meer dan zes kalendermaanden terug ligt, **wanneer** de
   controle draait, **dan** faalt ze en vraagt ze om een beslissing. Voor de vier vlaggen van BonzaiWork (sinds december
   2026) is dat vanaf juli 2027.
4. **Gegeven** een functie die op de server nog niet bestaat, **dan** komt ze op slot met een reden, niet met
   voorbeeldgegevens.

## 7. Functionele eisen

### A. Releasevlaggen

De vier vlaggen, met de variabele die een beheerder zet:

| Vlag | Variabele | Uit betekent, in het kort |
|---|---|---|
| `bonzaiworkTeamKnowledge` | `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` | Projecten gebruiken alleen lokale notities |
| `bonzaiworkPersonalRemote` | `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | Notities en geschiedenis van My agent blijven op deze computer |
| `bonzaiworkPersonalConnections` | `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS` | Connecties horen bij één project |
| `bonzaiworkRootChats` | `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` | Een nieuwe sessie draait in de map van het project |

- **FR-001** Elk van de vier vlaggen staat uit als de beheerder niets instelt (`OV-01` van teamkennis; voor de andere
  twee hun eigen specificatie).
- **FR-002** Alleen de omgevingsvariabele zet een vlag aan. Er is geen verbinding met OpenWork Den, geen uitrol per
  organisatie of persoon en geen scherm voor vlaggen (E6, E7, code). In de desktop-app kan die variabele ook uit de eigen
  variabelen van de gebruiker komen (FR-014).
- **FR-003** Alleen de waarde `true` zet een vlag aan. Spaties eromheen tellen niet mee. `false`, leeg en elke andere
  waarde laten hem uit (code, test).
- **FR-004** Een waarde die niet geldig is, geeft geen melding (code; reden niet vastgelegd, BG-02).
- **FR-005** De server leest de vlaggen één keer, bij de start. Een wijziging werkt pas na een herstart (code).
- **FR-006** De vlaggen staan los van elkaar: de ene aanzetten zet nooit een andere aan (code, test).
- **FR-007** Er is één afhankelijkheid: projectsessies in de root werken alleen met teamkennis uit
  (`chat-draait-in-de-root-van-my-agent`).
- **FR-008** De desktop-app zet eigen opslag bij elke start op uit, ook als de omgeving `true` zegt. Reden: de release
  houdt My agent lokaal (`OV-01` van teamkennis, opmerking in de code).
- **FR-009** De desktop-app zet de andere drie vlaggen niet; die volgen de omgeving waarmee ze start, en anders de eigen
  variabelen van de gebruiker (FR-014) (code; waarom alleen eigen opslag hard uit staat, is niet vastgelegd).
- **FR-010** Een vlag kan niet als bouwinstelling mee: het bouwbestand weigert elke naam die niet met `BONZAIWORK_`
  begint (code). Een build is dus voor iedereen gelijk, en de omgeving bepaalt de stand.
- **FR-011** De stand van een vlag wordt nergens bewaard en een wijziging wordt nergens vastgelegd (code).
- **FR-012** Een vlag gebruikt een vaste, blijvende naam. Die naam bepaalt de variabele, dus hernoemen is een nieuwe
  vlag (`add-a-feature`).
- **FR-013** De vlaggen gelden alleen voor een zelfbeheerde installatie, niet voor OpenWork Cloud (`release-switch`).
- **FR-014** Bij elke start van de server zet de desktop-app de eigen variabelen van de gebruiker (Settings, "Technical",
  "Personal variables") in de omgeving van de server, vóór die de vlaggen en noodremmen leest. Een vlag of noodrem telt zo
  dus ook mee. Een naam die al in de omgeving stond toen de app startte, of die de app zelf of de build zette, wint: eigen
  opslag blijft uit, en een beheerder die `false` in de omgeving zet, houdt een vlag uit. Namen die met `OPENWORK_` of
  `OPENCODE_` beginnen, vallen weg. Of een gebruiker dit mag, is niet besloten (OV-01; BG-04 en OV-08 van
  [instellingen](../instellingen/spec.md)) (afgeleid). **[NIET GEMETEN]**

### B. Teamkennis uit

- **FR-020** Met de vlag uit weigert de server elke route voor het ophalen, lezen, delen en terugzetten van teamkennis
  met 404 `feature_disabled`. De routes van de breinen zeggen "Team knowledge is turned off on this server."; de routes om
  een taak met het team te delen zeggen "Teamkennis staat uit." (code).
- **FR-021** De routes die een server testen of vertrouwen, volgen de soort die in het verzoek staat: team of
  persoonlijk. Zonder soort werken ze alleen als beide vlaggen aan staan, met anders "Unscoped remote access is turned
  off on this server." Een onbekende soort geeft 400 `invalid_body`. Reden: een oude app mag niet via de ene functie de
  andere bereiken (code).
- **FR-022** De AI krijgt de vier hulpmiddelen van teamkennis niet te zien (`breinen_lijst`, `brein_zoeken`,
  `brein_lezen`, `brein_delen`). Roept hij er toch een aan, dan weigert de engine, en de server antwoordt "Teamkennis
  staat uit." (code).
- **FR-023** De commando's `/delen` en `/share` worden niet geïnstalleerd, ook niet als eigen commando met een van die
  namen (code).
- **FR-024** De vaste instructies aan de AI noemen het team en het delen niet (code).
- **FR-025** De AI kan de bewaarde mappen met teamkennis niet lezen of via de shell noemen (code). Voor de shell is dat
  een vangrail.
- **FR-026** Er wordt niets bij een team opgehaald: het ophalen om de 10 minuten draait alleen als teamkennis of eigen
  opslag aan staat (code).
- **FR-027** Bestaande koppelingen `_gedeeld`, en wat de app in de config van een werkmap zette, maakt de server los:
  bij de start, elke 10 seconden en vóór elke beurt (`release-switch`, code).
- **FR-028** Lukt dat niet, dan start de AI niet in die werkmap: 503 `team_context_blocked` (`release-switch`). Reden:
  anders zou hij met de oude tekst van het team werken.
- **FR-029** De kopie van het team, de lijst met My agent en teamkennis en de voorstellen blijven staan. Aanzetten koppelt
  ze weer, zonder opnieuw op te halen (`OV-01` van teamkennis, test).
- **FR-030** Voor jou en Taken lezen alleen My agent en de eigen taken van projecten. Een taak delen geeft 404
  `feature_disabled` met "Teamkennis staat uit." (code).
- **FR-031** Een dagplan waarin een taak van het team staat, is niet te zien en niet goed te keuren of weg te gooien;
  het blijft bewaard (`release-switch`, code).
- **FR-032** Een fout bij het lokaal vastleggen van notities blijft zichtbaar, ook met beide vlaggen uit
  (`release-switch`, test).

Wat de gebruiker ziet:

| Plek | Teamkennis aan | Teamkennis uit |
|---|---|---|
| "New project" | "Start from" met "Empty project" en "With team knowledge", en "Who can see this project" | Beide weg |
| Pagina van een project, onder het invoerveld | Twee pillen: wie het ziet, en "Team knowledge" of "No team knowledge" | Beide pillen weg |
| Tabblad "Members" | Er, behalve bij My agent | Weg; het adres ervan toont de sessies |
| Instellingen van een project, vierde groep | "Team knowledge" | Heet "Your history" en toont alleen de eigen geschiedenis |
| Instellingen › "Access" | Groep "Other projects" | Weg |
| Instellingen › "Project" en "Overview" | Rij "Who can see this project" | Weg |
| Menu van een sessie | "Visibility" met "Only you" en "Share with team…" | Submenu weg; de pil "Only you" in de kop blijft |
| Menu met `/` en de knoppen onder het invoerveld | `/share`, of op slot (FR-070) | Weg |
| Sessie | Deelkaart, uitkomst van het delen, stappen met teamhulpmiddelen | Weg, ook uit oude berichten |
| Bestanden en documentpaneel | Eigen groep met bestanden van het team | Alleen eigen bestanden; een link naar `_gedeeld` opent niets |
| Routine maken of wijzigen | Keuze van projecten om uit te lezen | Weg |
| "Updates" | Onderdeel over teamkennis | Weg |
| Voor jou en Taken | Deelkaarten en taken van het team | Weg |
| Instellingen van de app › "My agent" | "Name and email shown with what you share" | Alleen nog als eigen opslag aan staat |

- **FR-033** De app toont elke plek volgens deze tabel (code, tests per scherm).
- **FR-034** De app hergebruikt geen gegevens uit haar geheugen die met teamkennis aan zijn opgehaald (code, test).
- **FR-035** De app weigert een bericht dat met `/share` of `/delen` begint: de verzendknop blijft uit, en zo'n bericht
  dat nog in de wachtrij stond, gaat niet weg. Er staat geen reden bij (code; BG-07).
- **FR-036** Vóór een beurt laat de app de werkmap klaarzetten. Alleen `team_context_blocked` houdt de beurt daar tegen;
  een andere fout bij het bijwerken niet (code; reden niet vastgelegd).

### C. Eigen opslag online voor My agent uit

- **FR-040** Met de vlag uit weigert de server koppelen, synchroniseren, een conflict oplossen en een nieuwe
  serversleutel bevestigen voor My agent, met 404 `feature_disabled` en "Remote personal storage is turned off on this
  server." (code).
- **FR-041** De geschiedenis van My agent gaat lokaal door, ook als er al een opslag gekoppeld was (`release-switch`).
- **FR-042** Een adres dat al was opgeslagen, wordt niet gewist, niet getoond en niet gebruikt (`release-switch`, code).
- **FR-043** My agent toont één rij "Own storage" met "None; everything stays on this computer", zonder knop, slot of
  uitleg (code; reden niet vastgelegd).
- **FR-044** De instructies aan de AI zeggen of de notities alleen lokaal worden vastgelegd (code).

### D. Persoonlijke connecties uit

- **FR-050** Met de vlag uit weigert de server elke route behalve die voor de stand, met 404 `feature_disabled` en
  "Personal connections are off." (spec van personal-connections, AC-13).
- **FR-051** Het bestand met de connecties wordt dan niet gelezen en geen project krijgt er een (AC-13, code).
- **FR-052** Connecties die al in een map stonden, gaan daar weg (`uitzetten-haalt-de-connectie-uit-de-engine`).
- **FR-053** My agent heeft geen onderdeel met connecties en een project geen groep "From My agent" (AC-13).
- **FR-054** Definities, keuzes per project en aanmeldingen blijven bewaard. Aanzetten geeft ze terug zonder opnieuw
  aanmelden (AC-14).
- **FR-055** De lijst met voorgestelde connecties staat los van de vlag: ze komt uit de build en vult ook "Add
  connection" in een project. Zonder lijst vraagt dat scherm meteen een naam en een adres
  (`voorgestelde-connecties-komen-uit-de-build`).

### E. Projectsessies in de root uit

- **FR-060** Met de vlag uit begint elke nieuwe sessie in de map van haar project (spec van project-chat-root).
- **FR-061** **[VLAG UIT]** (`bonzaiworkRootChats`) Met de vlag aan begint een nieuwe sessie in de root van
  My agent. Dat gebeurt niet op Windows, niet zonder My agent, en niet als de map van het project niet rechtstreeks onder
  `10 Projects` staat (spec van project-chat-root, BG-3).
- **FR-062** **[VLAG UIT]** (`bonzaiworkRootChats`) Een sessie die in de root begon, houdt haar plek en
  context als de vlag later uit gaat (code, test).
- **FR-063** De app toont niet dat deze vlag aan staat, en de server meldt het niet (`OV-4` van project-chat-root).
- **FR-064** Deze vlag en die voor persoonlijke connecties horen niet samen aan: een persoonlijke connectie die een project
  uitzette, kan in zijn sessie in de root toch werken (BG-9 van [personal-connections](../personal-connections/spec.md), BG-8
  van [project-chat-root](../project-chat-root/spec.md)). Dat geldt ook voor sessies die in de root begonnen toen deze vlag
  aan stond (FR-062). De code houdt de combinatie niet tegen.

### F. Sloten in de app

- **FR-070** Een plek op slot toont een hangslot en één zin met de reden, in gewone inkt en nooit in rood (`P4`, `C5`).
  Kan de gebruiker er zelf iets aan doen, dan staat die stap erbij. Zo zegt `/share` in een project zonder teamkennis
  "This project is not sharing anything with a team yet", met "Add team knowledge".
- **FR-071** Een knop op slot is niet te bedienen, en een schermlezer leest de reden voor (code).
- **FR-072** Een vast slot is in de demo gelijk aan de echte app (`A69`, `V2-5`).

Altijd op slot in deze versie **[OP SLOT]**:

| Functie | Waar | Tekst | Reden |
|---|---|---|---|
| Dicteren | Microfoon in het invoerveld | "Dictation will come later, possibly with a local model" | De knop is bewust voor dicteren en niet voor opnemen; er is nog geen spraakherkenning (`V2-5`) |
| Opnames | "Meetings": lijst, één opname en tabblad in een project | "Recording is not available in this version yet. Ask your administrator when it will be available." | De server heeft er geen routes voor (`ontbrekende-server-routes`) |
| Leden uitnodigen | "Members" | "Invite team members", met "Not available in this version yet. Ask your administrator when it will be available." | Idem |
| "With your team" | "New project", "Members" en instellingen van een project | "Working together in a project is not available in this version yet. Ask your administrator when it will be available." | Elk project is privé (`P46`) |
| Taal | Settings, "Language" met waarde "Dutch" | "More languages will follow later" | Reden niet vastgelegd |
| Updates | Settings, "Updates" | "Automatic updates will come with the first signed release" | De eerste build heeft geen updatekanaal (`OV-01` van teamkennis) |
| Plug-ins | Instellingen van een project, "Technical" | "Plugins are coming in a future version" | Reden niet vastgelegd |
| Eigen opslag ontkoppelen | My agent, menu van "Own storage", alleen met een gekoppelde opslag | "Not available in this version yet. Ask your administrator when it will be available." | De server kan het niet (code) |
| Persoonlijke connectie in het project van My agent | Instellingen van My agent, "From My agent" | "Always on in My agent" | Ze wordt daar beheerd (spec van personal-connections) |

- **FR-073** Deze negen plekken staan, waar ze in beeld zijn, altijd op slot, met deze teksten (code; besluiten in de
  tabel). In de eerste release zijn vier ervan niet te zien: "Invite team members" en "With your team" (teamkennis uit),
  "Disconnect" (eigen opslag uit, in de desktop-app altijd) en "Always on in My agent" (persoonlijke connecties uit).

Op slot als de server of de engine het niet kan **[OP SLOT]**:

| Functie | Wanneer | Tekst |
|---|---|---|
| "What your agent may do" | De server meldt dat het niet kan. Dat is altijd zo met de engine die BonzaiWork gebruikt (OpenCode v2) | "With the current service, your agent asks for permission for each action. A fixed skill by project is not available yet." In "Overview": "Ask about sensitive actions" met een hangslot |
| Mappen buiten het project | Zelfde antwoord | "With the current service, your agent can also read and write outside the project folder. A list or allowed folders is not available yet." |
| Verbruik | De route ontbreekt (nu altijd) | "Per-project usage will be available once the app can retrieve it from the Bonzai Key" |
| Routines, en "Updates" van een project | De route ontbreekt | "Routines will be available once the planner is in this version of the app" |
| Taken | De route ontbreekt | "Not available in this version yet" · "Tasks are not available in this version yet" · "This server does not keep track of tasks yet. Update Bonzai; your tasks will appear here afterwards." |
| "Add task" op "Tasks" | De route ontbreekt | De knop blijft op zijn plek, met een hangslot en "Not available in this version yet: update Bonzai to add tasks." Staat alleen de agent uit, of ligt de noodrem erop, dan is de knop er niet: de lege plek zegt dan waarom |
| Dromen, agent op Voor jou (Settings) | De route ontbreekt | "Not in this version yet · update Bonzai" |
| My agent en teamkennis | De route ontbreekt | "These features require a newer version of the app." |
| Links van een project | De app bewaart ze alleen lokaal (nu altijd) | "Only on this computer: these links are not sent to the server." Links werken dan wel |
| Links van een project, als de app ze niet kan bewaren | De mogelijkheid voor links is er niet (komt nu niet voor) | "Saving links is not available in this version of the app yet." |
| Skills voor alle projecten | Er is nog geen project | "Skills for all projects appear once there is a project" |
| Skills voor alle projecten | Er is geen My agent, of de lijst met meegeleverde onderdelen ontbreekt, zoals met `BONZAIWORK_HARNESS=0` | De skills zijn alleen te lezen, met "You can edit per project; here you see what applies to all projects" |
| Eigen opslag **[VLAG UIT]** (`bonzaiworkPersonalRemote`) | Alleen met eigen opslag aan: My agent staat al in een map van iCloud, OneDrive, Dropbox of Google Drive. De app herkent dat aan het pad en mist daarbij paden van Windows. De server controleert zelf en weigert koppelen dan met 409 `cloud_folder` | "This folder already syncs through a cloud service" |

- **FR-074** Deze plekken gaan op slot in de genoemde situatie, met deze teksten (code).
- **FR-075** De technische reden die de server bij de uitvoermodus stuurt, toont de app niet; ze gebruikt haar eigen zin
  (code).
- **FR-076** Op een computer die alleen-lezen is, zegt de app "This device is read-only. Ask this computer’s
  administrator for access." Dat betekent dat de app op deze computer geen recht heeft om te beheren; het is geen
  releaseschakelaar. Een server die zelf alleen-lezen is gestart, geeft deze melding niet, alleen een fout bij het schrijven
  (RG-24 van [instellingen](../instellingen/spec.md)) (code).
- **FR-077** Zolang de app nog niet weet welke projecten teamkennis hebben, is `/share` open en niet op slot (code).
  **[VLAG UIT]** (`bonzaiworkTeamKnowledge`)

### G. Wat de app van de server afleidt

- **FR-080** De app stelt bij het laden vast wat er kan, met zeven verzoeken tegelijk, en verandert dat daarna niet tot
  het venster opnieuw laadt (code).
- **FR-081** Bij een proefverzoek telt elk antwoord behalve 404 en 405 als "aanwezig". Geen antwoord binnen 5 seconden
  of een netwerkfout telt als "afwezig". Zegt de server tijdens het laden dat hij nog start, dan telt dat ook als
  "afwezig" (BG-16) (code).
- **FR-082** Zegt een server dat hij nog start (503 `starting` of `engine_v2_preview_not_running`), dan wacht de app op de
  engine en probeert ze het verzoek opnieuw volgens NFR-06. Dat werkt alleen voor verzoeken na het laden. Bij de zeven
  verzoeken van FR-080 lukt het niet, hoewel de code het bedoelt (BG-16) (afgeleid).
- **FR-083** De stand van teamkennis en eigen opslag telt alleen als beide waarden echt ja of nee zijn. Anders zijn
  beide uit (code, test).
- **FR-084** Zonder die bevestigde stand slaat de app ook het bijwerken vóór een beurt over. Reden: een oudere server
  zou daarbij uit zichzelf iets kunnen ophalen of versturen (opmerking in de code, test).
- **FR-085** Persoonlijke connecties staan alleen aan als de server precies `true` meldt (code, test).
- **FR-086** De app weigert een functie die uit staat zelf, zonder verzoek aan de server, met "This is not available in
  this version of Bonzai yet." (code, test).
- **FR-087** De echte app geeft voor een functie zonder route niets terug of een fout, nooit voorbeeldgegevens. Een
  zichtbaarheid die toch wordt meegestuurd, valt weg: het project blijft privé (`V2-6`).
- **FR-141** Zolang het deel van de server voor My agent en teamkennis nog start, wachten zijn routes hoogstens 30 seconden.
  Daarna antwoorden ze 503 `starting` met "BonzaiWork is still starting." De route met de stand (FR-089) wacht niet
  (code).

De 19 mogelijkheden (de namen in de code staan in [plan.md](plan.md), §7.6):

| Mogelijkheid | Echte app | Demo | Gevolg als het er niet is |
|---|---|---|---|
| Routines | Aan als de route er is | Aan | Slot bij Routines en "Updates"; dromen niet te zetten; geen routine maken van een bericht |
| Verbruik | Uit (route ontbreekt) | Aan | Slot bij "Access"; geen rij in "Overview", geen bedrag in de lijst met projecten |
| Zoeken in berichten | Uit (route ontbreekt) | Aan | Het zoekveld heet "Search titles" in plaats van "Search titles and messages" |
| Waar gegevens van een project staan | Op dit apparaat | Op de server | Geen; geen scherm leest hem |
| Een map kiezen | Aan | Uit | Een pad typen in plaats van een map kiezen |
| Een map openen | Aan | Uit | De knop om een map te openen ontbreekt |
| Meldingen | Uit | Uit | Geen; geen scherm leest hem |
| Commando's voor alle projecten | Uit | Aan | Geen commando's voor alle projecten maken |
| My agent en projecten | Aan als de route er is | Aan | Geen My agent en geen projecten; de eerste start zegt waarom |
| Teamkennis | De vlag | Aan | Groep B |
| Eigen opslag | De vlag; in de desktop-app altijd uit | Aan | Groep C |
| Taken en de agent op Voor jou | Aan als de route er is | Aan | Slot bij Taken en in Settings |
| Opnames | Uit | Uit | Slot bij "Meetings" |
| Leden | Uit | Uit | Alleen de gebruiker zelf; uitnodigen op slot |
| Een project delen met het team | Uit | Uit | "With your team" op slot |
| Links van een project | Op dit apparaat | Op de server | Zie de tabel bij FR-074 |
| Lijst met meegeleverde skills | Aan als My agent er is en de route er is | Aan | Geen lijst met skills op My agent |
| Persoonlijke connecties | De vlag | Aan | Groep D |
| Voorgestelde connecties | De lijst uit de build | Acht voorbeelden op `example.test` | Alleen het formulier met naam en adres |

- **FR-088** De mogelijkheden hebben deze waarden en gevolgen (code).
- **FR-089** De eerste drie vlaggen bereiken de app via de server. `GET /bonzaiwork/brains/capabilities` geeft
  `teamKnowledge` en `remotePersonalStorage`, `GET /bonzaiwork/connections/capabilities` geeft `personalConnections` en
  de voorstellen. Een gewoon clienttoken is genoeg om ze te lezen (`release-switch`, code).

### H. Noodremmen

| Variabele | Wat uit gaat | Wat blijft |
|---|---|---|
| `BONZAIWORK_HARNESS=0` | De meegeleverde skills, commando's en agent, en het bewerken van de skills voor alle projecten in Settings | Eigen skills van de gebruiker, My agent met zijn sjabloon, projecten. Eigen commando's blijven alleen als My agent in de thuismap ligt, omdat de engine ze dan zelf vindt |
| `BONZAIWORK_DREAMING=0` | De nachtelijke routine en haar hulpmiddel ("Dromen staat uit op deze laptop.") | De keuze van de gebruiker; in een gewone sessie mag de AI nog wel een voorkeur voorstellen |
| `BONZAIWORK_TODAY=0` | Rondes, hulpmiddelen en acties van de agent op Voor jou en Taken, en daarmee ook de takenlijst op "Tasks" | De opgeslagen instellingen, en de taken zelf in de notities |

- **FR-090** Elke noodrem zet zijn functie voor de hele installatie uit, zonder nieuwe build (`P1`, `S4`, `T10`).
- **FR-091** Alleen de waarde `0` zet uit; elke andere waarde laat de functie aan (code).
- **FR-092** Een noodrem wint van de keuze van de gebruiker (`dromen`, code, tests).
- **FR-093** De keuze van de gebruiker blijft bewaard en telt weer als de noodrem weg is (afgeleid).
- **FR-094** Bij dromen en de agent op Voor jou komt het slot op de plek van de schakelaar, met "Turned off by your
  administrator; only they can turn it on." (`P4`).
- **FR-095** Dromen aanzetten met de noodrem erop geeft 409 `dreaming_killed`. Staat de agent op Voor jou uit, door
  de noodrem of door de gebruiker, dan geeft de takenlijst opvragen, een taak wijzigen of de agent iets laten doen 409
  `today_off`, en zegt de app "Your agent is off. Turn it on in Settings › For you and Tasks." Opruimen blijft wel werken:
  een focus stoppen, een melding wegklikken of naar later zetten, en een dagplan goedkeuren of laten vallen (code).
- **FR-096** Met `BONZAIWORK_HARNESS=0` antwoordt `GET /bonzaiwork/harness` 404 `harness_off` (code, test).
- **FR-097** Een noodrem werkt pas na een herstart en is niet als bouwinstelling mee te geven door de desktop-app
  (code).

### I. Keuzes van de gebruiker

- **FR-100** Dromen staat uit tot de gebruiker het aanzet. Reden: de droom stuurt wat de gebruiker en de AI in alle
  projecten schreven sinds de vorige droom, hoogstens 48 × 1024 tekens per keer, naar een model (`S4`).
- **FR-101** De agent op Voor jou en Taken staat uit tot de gebruiker hem aanzet; agenda en mail zet hij apart aan
  (`T10`).
- **FR-102** Een persoonlijke connectie staat in elk project aan tot het project haar uitzet
  (`persoonlijke-connecties-staan-overal-aan`). **[VLAG UIT]** (`bonzaiworkPersonalConnections`)
- **FR-103** Deze keuzes staan op de server en werken zonder herstart (`dromen`, code).

### J. De desktop-app en de updater

- **FR-110** De desktop-app zet de updater van OpenWork bij elke start uit, wat de omgeving ook zegt (`OV-01` van
  teamkennis, code).
- **FR-111** Het programmamenu heeft dan geen "Check for Updates..." (code).
- **FR-112** Bij gewone bouwinstellingen is het omgekeerd: een waarde die al in de omgeving staat, wint van de waarde
  uit de build. Reden: bij het ontwikkelen moet een andere waarde kunnen (opmerking in de code).

### K. De demo

- **FR-120** De demo toont teamkennis, eigen opslag en persoonlijke connecties standaard aan (code). **[DEMO]**
- **FR-121** `teamKnowledge=0`, `remotePersonalStorage=0` en `personalConnections=0` in het adres zetten elk één functie
  uit; een andere waarde doet niets (code).
- **FR-122** De demo past dezelfde beperkingen toe als de echte app als een functie uit staat (code, test).
- **FR-123** De demo houdt opnames, leden en "With your team" op slot, net als de echte app. Reden: ze liet eerder iets
  zien wat de echte app niet heeft (`A69`, `P46`). Verbruik, zoeken in berichten, commando's voor alle projecten en
  (zonder `?engine=v2`) de uitvoermodus en de mappen buiten het project werken in de demo wel, hoewel de echte app ze niet
  kan (code). **[DEMO]**
- **FR-124** `?engine=v2` toont de sloten van de uitvoermodus en de mappen; `?brein=dromen-slot` toont de noodrem van
  dromen (code). De overige schakelaars van de demo staan in
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).

### L. De regel voor nieuwe functies

- **FR-130** Een verandering in wat gebruikers zien, komt achter een vlag die uit begint. Uitgezonderd zijn herstel van
  bedoeld gedrag, afwerking, refactors, tests en beheerschermen. Bij twijfel een vlag (`AGENTS.md`).
- **FR-131** Een vlag heeft een naam, een uitleg in gewone woorden met wat uit betekent, een datum, een eigenaar en een
  document in de repository (`add-a-feature`, test).
- **FR-132** Een vlag waarvan de maand `since` in het register meer dan zes kalendermaanden terug ligt, laat de controle
  falen tot hij weg is of blijvend is verklaard. `since` schuift mee als de vlag wordt gewijzigd; de datum waarop hij erbij
  kwam niet (`add-a-feature`, code).
- **FR-133** Van de regel is meer dan eens afgeweken. Deze lijst noemt de afwijkingen die over schakelaars zelf gaan of de
  hele app raken. Ze is niet volledig: elke specificatie van een functie zegt of haar functie een schakelaar heeft. Zo
  kwamen ook [feedback](../feedback/spec.md), [modellen](../modellen/spec.md), [routines](../routines/spec.md) en
  [connecties per project](../connecties/spec.md) zonder releasevlag.

| Afwijking | Reden | Bron |
|---|---|---|
| Delen op verzoek verving vastleggen per beurt, zonder schakelaar | Er waren nog geen gebruikers. Zodra die er zijn, geldt de regel weer | `V7` |
| De tweede versie van de app, zonder vlag | Volledige vervanging naar de schetsen; later vervangen door V3-1 | `V2-1` |
| Het ontwerpsysteem, zonder vlag | De eigenaar koos opnieuw voor één vervanging | `V3-1` |
| My agent, de voorstellen en de hulpmiddelen, zonder vlag | Er was nog geen gebruiker; het oude pad is vervangen | `V7` |
| De Engelse teksten, zonder vlag | Onderdeel van dezelfde vervanging als het ontwerpsysteem | `V3-1`, `V3-2` |
| De noodrem van dromen staat niet in het register | BonzaiWork houdt eigen schakelaars, zodat het register niet aangepast hoeft | `dromen` |

### M. Welke schakelaar bij welke functie hoort

De functie zelf staat in de genoemde specificatie.

| Functie | Schakelaar of slot | Specificatie |
|---|---|---|
| Teamkennis toevoegen, volgen, weghalen en herstellen; leeslijst; bestanden en geschiedenis van het team; een teamserver vertrouwen | `bonzaiworkTeamKnowledge` | [teamkennis](../teamkennis/spec.md) |
| `/delen`, vraagkaart, deelkaart, uitkomsten, naam en e-mail voor het team | `bonzaiworkTeamKnowledge` | [teamkennis](../teamkennis/spec.md) |
| Een taak van het team afvinken, een eigen taak delen | `bonzaiworkTeamKnowledge` | [taken](../taken/spec.md), [teamkennis](../teamkennis/spec.md) |
| Eigen opslag koppelen, synchroniseren, conflict oplossen, regel onder een beurt in My agent | `bonzaiworkPersonalRemote` | [my-agent-opslag](../my-agent-opslag/spec.md) |
| Connecties beheren in My agent en per project uitzetten | `bonzaiworkPersonalConnections` | [personal-connections](../personal-connections/spec.md) |
| Plaats en context van een projectsessie in de root | `bonzaiworkRootChats` | [project-chat-root](../project-chat-root/spec.md) |
| Opnames | vast slot | [opnames](../opnames/spec.md) |
| Leden en zichtbaarheid van een project | vast slot, en alleen in beeld met teamkennis | [projecten](../projecten/spec.md) |
| Dicteren | vast slot | [chat](../chat/spec.md) |
| Uitvoermodus, mappen buiten het project, taal, updates | slot | [instellingen](../instellingen/spec.md) |
| Verbruik | slot; alleen in de demo | [litellm-en-keys](../litellm-en-keys/spec.md), [projecten](../projecten/spec.md) |
| Zoeken in berichten | alleen in de demo | [sessies](../sessies/spec.md) |
| Commando's voor alle projecten | alleen in de demo | [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| Meegeleverde skills | noodrem `BONZAIWORK_HARNESS` | [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) |
| Dromen | keuze van de gebruiker en noodrem `BONZAIWORK_DREAMING` | [dromen](../dromen/spec.md) |
| De agent op Voor jou en Taken | keuze van de gebruiker en noodrem `BONZAIWORK_TODAY` | [agent-rondes](../agent-rondes/spec.md) |

- **FR-140** Elke functie in deze tabel volgt de genoemde schakelaar of staat op het genoemde slot (code).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Bij twijfel uit | Een ongeldige waarde, een half antwoord, een verkeerd type, een oudere server of geen verbinding zet een releasevlag nooit aan | `server-hooks.test.ts` (samengevoegde hooks), `live/index.test.ts` |
| **NFR-02** Overal uit | Teamkennis, eigen opslag of persoonlijke connecties die uit staan, werken op drie plekken niet: de server weigert, de AI krijgt het niet, de app toont en verstuurt het niet. De vlag voor de root bepaalt alleen waar een nieuwe sessie draait; daar valt niets te weigeren of te verbergen | Tests op de server, tests in de app op verzoeken die niet mogen vertrekken |
| **NFR-03** Geen verlies | Uitzetten verandert of wist geen notities, geschiedenis, koppelingen, adressen, voorstellen, definities, keuzes of aanmeldingen | Tests met bewaarde gegevens, uit en weer aan |
| **NFR-04** Veilig falen | Is oude tekst van het team niet los te maken, dan start de AI niet in die map | `packages/bonzaiwork-brains/test/server-hooks.test.ts` |
| **NFR-05** Privacy | In de eerste release gaat er niets van My agent naar een externe git-opslag en niets naar een team | `smoke-packaged.mjs` voor eigen opslag; tests op verzoeken |
| **NFR-06** Tijd | Een proefverzoek duurt hoogstens 5 seconden. Zegt de server na het laden dat hij nog start, dan vraagt de app elke 1,5 seconde of de engine draait, hoogstens 2 minuten (meldt de engine een fout, dan 20 seconden), en doet ze het verzoek daarna opnieuw, hoogstens twee keer. Zegt de server ook op die vraag dat hij nog start, dan herhaalt de app haar na 500 ms, steeds verdubbeld tot hoogstens 2 seconden, tot 45 seconden na het begin. Een verzoek voor My agent of teamkennis wacht op de server hoogstens 30 seconden op de start. Oude teamcontext verdwijnt bij de start, elke 10 seconden en vóór elke beurt | Waarden in de code |
| **NFR-07** Herstart | Vlaggen en noodremmen vragen een herstart; keuzes van de gebruiker niet | Geen test gevonden voor de herstart |
| **NFR-08** Toegankelijkheid | De reden van een knop op slot is ook met een schermlezer te lezen. Een slot is nooit rood | Schermtests; `DESIGN.md` P4 en C5 |
| **NFR-09** Eén zin per reden | Dezelfde functie heeft overal dezelfde reden. "With your team" heeft één zin op alle plekken | De teksten staan op één plek |
| **NFR-10** Platformen | De vlaggen werken op macOS, Windows en Linux gelijk, behalve de root: die doet niets op Windows | **[NIET GEMETEN]** in een geïnstalleerde app op macOS en Windows |
| **NFR-11** Harde eisen | Geen verbinding met OpenWork Den of de OpenWork-cloud (E6), en geen code uit `/ee` (E7) | De vlaggen komen alleen van de eigen computer: de omgeving en de eigen variabelen (FR-014) |
| **NFR-12** Vertrouwelijk | De openbare repository bevat geen echte adressen van voorgestelde connecties; het logboek noemt alleen hoeveel er zijn overgeslagen | Bouwinstelling buiten de repository; voorbeelden op `example.test` |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt | Waar het blijft |
|---|---|---|
| Releasevlag | Sleutel, naam, uitleg, datum, eigenaar, document, soort installatie, standaard | De lijst in de code. De stand komt uit de omgeving en wordt niet bewaard, behalve als de gebruiker er een eigen variabele voor maakte (FR-014) |
| Noodrem | Eén variabele met `0` of iets anders | De omgeving, of een eigen variabele (FR-014) |
| Mogelijkheid | Een ja of nee, een plek (server, dit apparaat) of een lijst | In de app, tot het venster opnieuw laadt |
| Keuze voor dromen | Aan of uit, en tot wanneer er gelezen is | De server |
| Keuze voor de agent op Voor jou | Aan of uit, agenda, mail en meer | De server |
| Persoonlijke connecties | Definities en per project wat uit staat | `personal-connections.json` in de map van de server; met de vlag uit niet gelezen |
| Voorgestelde connecties | Naam, label en adres, hoogstens 24 | De build |

**Een releasevlag**

| Van | Gebeurtenis | Naar |
|---|---|---|
| Uit (standaard) | `DEN_FEATURE_…=true` en herstart | Aan; oude gegevens doen weer mee |
| Aan | Variabele weg, `false` of een typefout, en herstart | Uit; gegevens blijven, oude teamcontext gaat los. Sessies die in de root begonnen, houden hun plek en context (FR-062) |
| Aan of uit | Variabele wijzigen zonder herstart | Geen verschil |
| Uit, met oude teamcontext | Losmaken mislukt | De map is geblokkeerd voor de AI, tot losmaken lukt |

Voor eigen opslag in de desktop-app bestaat alleen "uit".

**Dromen en de agent op Voor jou**

| Noodrem | Route aanwezig | Keuze van de gebruiker | Wat hij ziet in Settings |
|---|---|---|---|
| Nee | Ja | Uit | De schakelaar, uit |
| Nee | Ja | Aan | De schakelaar, aan, met de verdere instellingen |
| Ja | Ja | Maakt niet uit | Slot: "Turned off by your administrator; only they can turn it on." |
| Maakt niet uit | Nee | Maakt niet uit | Slot: "Not in this version yet · update Bonzai" |

**Een plek in de app**

| Toestand | Wanneer | Wat de gebruiker ziet |
|---|---|---|
| Werkt | De functie is aan en de server kan het | De functie |
| Uit beeld | Een releasevlag staat uit | Niets, zonder uitleg |
| Op slot | De server, de engine of deze versie kan het niet, of een noodrem staat erop | Hangslot en reden |
| Nog niet aangezet | De gebruiker koos nog niet | Een schakelaar, of een lege plek met een knop |

Uitzonderingen op deze indeling staan in BG-06 en BG-07.

**Vlaggen samen**

| Combinatie | Wat er gebeurt |
|---|---|
| Teamkennis aan, eigen opslag uit | Werkt en is getest |
| Teamkennis aan, root aan | De root doet niets |
| Root aan, persoonlijke connecties aan | Technisch mogelijk, afgeraden (FR-064) |
| Overige | Onafhankelijk |

## 10. Succescriteria

Voor deze specificatie zijn geen tests opnieuw gedraaid. "Test aanwezig" betekent dat er een test is die dit nagaat.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Zonder instelling staan teamkennis, eigen opslag en persoonlijke connecties uit | Test van de samengevoegde hooks | Test aanwezig |
| **SC-02** | Zonder instelling staat de vlag voor de root uit | `project-chat-root.e2e.ts` tegen een echte server, met en zonder de variabele | Test aanwezig; de unittest van de samengevoegde hooks controleert deze vlag niet |
| **SC-03** | De verpakte app start zonder teamkennis, zonder eigen opslag (ook met `true` in de omgeving) en zonder updater | `smoke-packaged.mjs` | Script aanwezig; hier niet gedraaid. Persoonlijke connecties controleert het niet |
| **SC-04** | Een typefout zet niets aan | Test met de waarde `typo` | Test aanwezig voor teamkennis en persoonlijke connecties |
| **SC-05** | Teamkennis uit en weer aan verliest niets en laat geen oude tekst laden | Test met bewaarde gegevens | Test aanwezig |
| **SC-06** | De app doet in de persoonlijke stand geen enkel verzoek voor team of externe opslag | "live: release capabilities" | Test aanwezig |
| **SC-07** | Een noodrem wint van de keuze van de gebruiker | Tests van de drie noodremmen | Test aanwezig |
| **SC-08** | Elk slot heeft een reden | Schermtests | Deels: geen test gevonden voor dicteren, taal, updates, plug-ins en verbruik |
| **SC-09** | De demo houdt opnames, leden en zichtbaarheid op slot | `demo/index.test.ts` | Test aanwezig |
| **SC-10** | De vlaggen werken in een geïnstalleerde app op macOS en Windows | Met de hand | **[NIET GEMETEN]** |
| **SC-11** | Een gebruiker begrijpt waarom iets op slot staat en wat hij kan doen | Gebruikerstest | **[NIET GEMETEN]** |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| RG-01 | De waarde van een vlag heeft spaties eromheen | De spaties tellen niet mee |
| RG-02 | De waarde is `1`, `yes` of `TRUE` | Uit, zonder melding |
| RG-03 | `BONZAIWORK_TODAY` staat op een `0` met een spatie | De noodrem werkt niet. Bij de andere twee tellen spaties niet mee, dus daar werkt hij wel |
| RG-04 | De server start langzaam en antwoordt niet binnen 5 seconden | De app kan een functie die er is als afwezig zien, tot het venster opnieuw laadt. Is dat My agent, dan zegt de eerste start dat de server geen agent kan maken, met "Retry" |
| RG-05 | De route geeft bij het laden een fout zoals 401 of 500 | Telt als aanwezig; de fout komt pas bij gebruik |
| RG-06 | Een oude server zonder routes voor de stand | Teamkennis, eigen opslag en persoonlijke connecties staan uit, zonder voorstellen |
| RG-07 | Alleen een van de twee waarden in de stand is geldig | Teamkennis en eigen opslag staan allebei uit |
| RG-08 | Iemand opent een bewaard adres van "Members" met teamkennis uit | De app toont de sessies van het project |
| RG-09 | Iemand opent een oude link naar een bestand onder `_gedeeld` | Het bestand opent niet; een open paneel sluit |
| RG-10 | Er stond nog een `/share` in de wachtrij toen teamkennis uit ging | De app toont en verstuurt hem niet |
| RG-11 | Een project staat niet meer in de lijst, maar zijn map heeft nog een `_gedeeld` | De server maakt ook die koppeling los |
| RG-12 | Een aanroep van een onbekende taak met teamkennis uit | De app antwoordt dat de taak niet bestaat, ook als het een taak van het team is |
| RG-13 | `BONZAIWORK_HARNESS=0` bij een nieuwe installatie | My agent krijgt wel zijn sjabloon |
| RG-14 | De gebruiker zet dromen uit terwijl de noodrem erop staat | Dat mag en wordt bewaard; alleen aanzetten wordt geweigerd |
| RG-15 | Een verzoek om de agent op Voor jou aan te zetten met de noodrem erop | De server weigert niet. Hij bewaart de keuze en antwoordt dat de agent uit staat |
| RG-16 | Het bestand met persoonlijke connecties is niet te lezen, met de vlag aan | Geen enkele connectie doet mee: 503 `connections_store_unreadable`. Met de vlag uit wordt het bestand niet gelezen |
| RG-17 | De build geeft een onbruikbare voorgestelde connectie mee | Het bouwen stopt. Komt ze langs een andere weg binnen, dan slaat de server haar over en noemt alleen het aantal |
| RG-18 | De app wordt in een gewone browser geopend | Dat is altijd de demo. In ontwikkeling kan de echte app met `?server=…&token=…` |
| RG-19 | De sleutelopslag van de computer werkt niet | Er staat een slot met "Bonzai Keys stay in memory only until the app stops." Dat is een toestand, geen schakelaar; zie [litellm-en-keys](../litellm-en-keys/spec.md) |
| RG-20 | De server kan My agent en teamkennis niet starten, bijvoorbeeld omdat git niet klaar te zetten is, terwijl teamkennis uit staat | De server weet dan niet of oude teamcontext weg is. Elke sessie blijft dicht met 503 `team_context_blocked` tot een volgende start wel lukt (code). De app zegt "Bonzai couldn't prepare this project safely. Reopen the project and try again."; opnieuw openen helpt hier niet (afgeleid). Stond git nog niet klaar, dan antwoorden de routes voor My agent en teamkennis 503 `starting`. Laadt de app daarna, dan ziet ze My agent als afwezig (BG-16) en zegt de eerste start dat de server geen agent kan maken (afgeleid) |
| RG-21 | De gebruiker bewaart een eigen variabele met de naam van een vlag of noodrem, terwijl die naam al in de omgeving van de app staat | De waarde uit de omgeving telt, ook als die leeg is; de eigen variabele doet niets, zonder melding. Haalt hij de eigen variabele weg, dan is ze bij de volgende start van de server ook uit de omgeving (FR-014) (afgeleid) **[NIET GEMETEN]** |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | Vlaggen en noodremmen gelden per computer en vragen een herstart | Er is geen centrale noodstop. Een beheerder moet elk apparaat langs | Volgt uit de keuze om OpenWork Den niet te gebruiken |
| BG-02 | Een ongeldige waarde van een vlag geeft geen melding | Wie een typefout maakt, denkt dat de functie aan staat | De server ontdekt het wel maar gooit de melding weg; reden niet vastgelegd |
| BG-03 | Nergens is te zien welke vlaggen en noodremmen aan staan | Bij een vraag van een gebruiker moet de beheerder de omgeving of de routes nakijken. De vlag voor de root is ook via de routes niet te zien | Voor de root besloten (`OV-4` van project-chat-root); voor de rest niet vastgelegd |
| BG-04 | De app stelt maar één keer vast wat er kan | Een trage start laat een functie ontbreken tot het venster opnieuw laadt. Alleen de eerste start biedt daar een knop voor | Voor de eerste start gezien (opmerking in de code); elders gelaten |
| BG-05 | Alleen eigen opslag is in de desktop-app hard uit | Een gebruiker kan de andere drie vlaggen aanzetten in een gewone release: met zijn omgeving, of zonder die te kennen met "Personal variables" in de app (FR-014) | De weg via de omgeving is zo gedocumenteerd voor een interne test. De weg via de app is afgeleid, **[NIET GEMETEN]** en **[OPEN]** (OV-01; OV-08 van [instellingen](../instellingen/spec.md)) |
| BG-06 | De noodrem van de meegeleverde skills verschijnt niet als slot | Op de pagina van My agent is de lijst met skills weg zonder reden, anders dan bij dromen en Voor jou. In Settings zijn de skills voor alle projecten alleen te lezen, met een zin die de noodrem niet noemt (FR-074) | Afwijking van `P4`; reden niet vastgelegd |
| BG-07 | Een vlag die uit staat, geeft geen uitleg | Wie `/share` typt, ziet alleen een verzendknop die niet werkt. "Own storage" zegt "None" en niet dat het uit staat | Reden niet vastgelegd |
| BG-08 | `BONZAIWORK_TODAY` gaat anders met spaties om dan de andere noodremmen | Zie RG-03 | Fout in de code, niet vastgelegd |
| BG-09 | De code houdt de combinatie van root en persoonlijke connecties niet tegen | Een persoonlijke connectie die een project uitzette, kan in zijn sessie in de root toch aangeroepen worden, terwijl de schakelaar uit toont. Afgeleid uit de code, niet op de engine gemeten **[NIET GEMETEN]** | Alleen een afspraak (BG-9 van [personal-connections](../personal-connections/spec.md), BG-8 van [project-chat-root](../project-chat-root/spec.md)) |
| BG-10 | Veel sloten zeggen "Ask your administrator" | In de eerste release is de gebruiker vaak zelf de beheerder en heeft hij niemand om te vragen | **[OPEN]** (OV-04) |
| BG-11 | Er is gebouwde code achter een vast slot: leden met rollen, de schermen voor opnames, zichtbaarheid voor het team | Die code is in de app niet te bereiken en veroudert | Gelaten tot er serverroutes zijn |
| BG-12 | De mogelijkheden voor meldingen en voor waar projectgegevens staan leest geen enkel scherm | Geen gevolg voor de gebruiker | Dode code; niet nodig bij opnieuw bouwen |
| BG-13 | De regels voor de AI via de shell zijn een vangrail | Een AI met een shell kan een verboden map langs een omweg toch noemen. Losmaken van `_gedeeld` haalt de makkelijkste weg weg | Vangrail, geen slot |
| BG-14 | De zin over de uitvoermodus klopt niet goed: "A fixed skill by project" en "A list or allowed folders" | De gebruiker begrijpt de reden minder goed | Lijkt een vertaalfout (afgeleid) |
| BG-15 | De rij "Language" zegt "Dutch", terwijl de app Engels is | De gebruiker leest een onjuiste waarde | Overblijfsel van vóór de Engelse app (afgeleid) |
| BG-16 | De nieuwe kans voor een server die nog start, werkt niet bij het laden. Het wachten leest gegevens die de app dan nog niet heeft klaargezet, en dat geeft een fout | De app telt de functie als afwezig en de stand als uit, tot het venster opnieuw laadt. Bij een gewone trage start merkt niemand het verschil: de server wacht dan langer dan de 5 seconden van het proefverzoek | Fout in de code, afgeleid uit de code en niet in een draaiende app gezien; niet vastgelegd |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `live-doet-niet-alsof` en `ontbrekende-server-routes.md`: in de demo werkt alles, ook opnames, leden en delen. `A69` en `P46`: de demo volgt de echte app | De code: in de demo staan die drie op slot |
| K2 | `release-notes.md`: met `BONZAIWORK_HARNESS=0` heeft de gebruiker "geen eigen skills in elk project". De README van de breinen en de test: alleen de meegeleverde onderdelen gaan uit | De code en de test: eigen skills blijven |
| K3 | `release-notes.md` noemt opnames, leden en delen "al te zien in de demo", en beschrijft delen met het team als nieuw voor testgebruikers | De demo heeft de drie op slot, en in de eerste release staat teamkennis uit |
| K4 | Vervallen: het plan van teamkennis noemt de schakelaar sinds 25 december 2026 ook | Er is een schakelaar, sinds 18 december 2026 |
| K5 | Vervallen: de release-instellingen van persoonlijke connecties noemen `suggestions` sinds 25 december 2026 ook | Het antwoord heeft `personalConnections` en `suggestions` |
| K6 | Vervallen: die release-instellingen en de specificaties van persoonlijke connecties en van de root zeggen sinds 25 december 2026 dat het gebouwd is en in `nightly` staat | Beide zijn samengevoegd in `nightly` en staan uit. Het gedrag is gebouwd; het uitbrengen is niet besloten |
| K7 | `dromen`: BonzaiWork houdt eigen schakelaars, zodat het register niet wordt aangepast. Het register heeft nu vier vlaggen van BonzaiWork | Beide bestaan naast elkaar. Nieuw zichtbaar gedrag volgt `AGENTS.md`: het register |
| K8 | `add-a-feature`: lees nooit een omgevingsvariabele om te bepalen of een functie aan staat. De noodremmen doen dat wel | De noodremmen bestaan en werken zo. Voor nieuwe functies geldt de regel |
| K9 | `add-a-feature`: een vlag rolt uit via `/admin`, per organisatie, per lid of voor iedereen, met een noodstop | Voor BonzaiWork bestaat dat niet; alleen het operatorslot werkt |
| K10 | `microfoon-is-dicteren` en `ontbrekende-server-routes.md` citeren Nederlandse teksten en oude namen ("Gesprekken") | De Engelse teksten in de app, en "Meetings" |
| K11 | `V2-6` en `P4`: wat niet werkt, staat zichtbaar op slot. Een releasevlag die uit staat, haalt de plek juist weg | De code: uit beeld bij een vlag, op slot bij een ontbrekende route |
| K12 | `wie-het-project-ziet-en-teamkennis`: de kop van het project toont twee pillen | Ze staan onder het invoerveld op de pagina van het project, en alleen met teamkennis aan |

## 14. Open vragen

### Voor de eerste release

- **OV-01 [OPEN]** Moet de desktop-app ook de andere drie vlaggen hard uitzetten, zoals eigen opslag? Nu kan iemand ze
  aanzetten in een gewone release, met een omgevingsvariabele of met "Personal variables" in Settings (FR-014). Horen
  `DEN_FEATURE_` en `BONZAIWORK_` daarom bij de namen die daar verboden zijn (OV-08 van
  [instellingen](../instellingen/spec.md))?
- **OV-02 [OPEN]** Moet een ongeldige waarde van een vlag in het logboek komen? Het register geeft de melding al.
- **OV-03 [OPEN]** Moet er een plek zijn waar een beheerder ziet wat aan en uit staat, bijvoorbeeld bij de versies in
  Settings of in een feedbackmelding?
- **OV-04 [OPEN]** Klopt "Ask your administrator" als de gebruiker de app zelf beheert?
- **OV-05 [OPEN]** Moet de app het opnieuw vragen als een functie bij de start niet antwoordde?

### Over de vlaggen

- **OV-06 [OPEN]** Wanneer mag teamkennis aan? De lijst staat in
  [plan.md van teamkennis, §11](../teamkennis/plan.md#11-lijst-voor-de-livegang).
- **OV-07 [OPEN]** Wanneer mogen persoonlijke connecties en de root uit de proef, en moet de code de combinatie eerst
  tegenhouden of veilig maken (BG-09; OV-4 en OV-7 van [personal-connections](../personal-connections/spec.md))?
- **OV-08 [OPEN]** Vanaf juli 2027 faalt de controle op de vier vlaggen. Worden ze dan verwijderd of blijvend? Er is
  geen plan vastgelegd.
- **OV-09 [OPEN]** Blijven de drie noodremmen aparte variabelen, of gaan ze naar het register?

### Over de sloten

- **OV-10 [OPEN]** Moeten leden, zichtbaarheid en opnames op slot blijven staan, of uit beeld gaan tot ze bestaan? Zie
  ook OV-05 en OV-06 van [teamkennis](../teamkennis/spec.md).
- **OV-11 [OPEN]** Past een lokaal spraakmodel voor dicteren bij de eis dat alles via LiteLLM loopt (E4)? Geen bron
  bespreekt het (`microfoon-is-dicteren`).
- **OV-12 [OPEN]** Moet de noodrem van de meegeleverde skills ook een slot met reden tonen (BG-06)?
- **OV-13 [OPEN]** Mogen de zinnen over de uitvoermodus en de mappen, en de waarde "Dutch", verbeterd worden (BG-14,
  BG-15)?

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`.

| Besluit | Id | Eisen |
|---|---|---|
| [`platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | OV-01 van teamkennis | D-1, D-3, FR-001, FR-008, FR-029, FR-041, FR-110 |
| [`platform/live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) (het deel over de demo is achterhaald) | V2-6 | D-5, FR-070, FR-087; K1, K11 |
| [`platform/ontwerpsysteem-leidend`](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | V3-1 | FR-133 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-133 |
| [`platform/uitzetten-haalt-de-connectie-uit-de-engine`](../../kennisbank/knowledge/besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md) (voorlopig) | – | FR-052 |
| [`breinen/vervangen-zonder-schakelaar`](../../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md) | V7 | §4, FR-133 |
| [`breinen/wie-het-project-ziet-en-teamkennis`](../../kennisbank/knowledge/besluiten/breinen/wie-het-project-ziet-en-teamkennis.md) | P46 | D-7, FR-073, FR-123; K12 |
| [`breinen/dromen`](../../kennisbank/knowledge/besluiten/breinen/dromen.md) | S4 | FR-090, FR-092, FR-100, FR-103, FR-133; K7 |
| [`breinen/bonzaiwork-onderdelen`](../../kennisbank/knowledge/besluiten/breinen/bonzaiwork-onderdelen.md) | P1 | FR-090, FR-096 |
| [`breinen/chat-draait-in-de-root-van-my-agent`](../../kennisbank/knowledge/besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorlopig) | – | FR-007, FR-060 tot en met FR-064 |
| [`functies/microfoon-is-dicteren`](../../kennisbank/knowledge/besluiten/functies/microfoon-is-dicteren.md) | V2-5 | FR-072, FR-073; K10 |
| [`functies/sessies-prive`](../../kennisbank/knowledge/besluiten/functies/sessies-prive.md) | V3-7 | §4, FR-033 |
| [`functies/persoonlijke-connecties-staan-overal-aan`](../../kennisbank/knowledge/besluiten/functies/persoonlijke-connecties-staan-overal-aan.md) | – | FR-073, FR-102 |
| [`functies/voorgestelde-connecties-komen-uit-de-build`](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) (voorlopig) | – | FR-055 |
| [Release-instellingen van teamkennis](../teamkennis/release-switch.md) | – | FR-013, FR-027 tot en met FR-032, FR-041, FR-042, FR-089 |
| [Specificatie van persoonlijke connecties](../personal-connections/spec.md) | AC-13, AC-14 | FR-050 tot en met FR-054 |
| [Plan van de persoonlijke agent](../../persoonlijke-agent-plan.md) | T10 | FR-090, FR-101 |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | A69 | D-7, FR-072, FR-123; K1 |
| `AGENTS.md` en `.opencode/skills/add-a-feature/SKILL.md` | – | D-2, FR-012, FR-130 tot en met FR-133 |
| [Harde eisen](../../kennisbank/knowledge/eisen/harde-eisen.md) | E6, E7 | FR-002, NFR-11 |
| **Vervangen:** [`platform/ui-v2-volledige-vervanging`](../../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md) | V2-1 | Alleen als geschiedenis in FR-133 |

Eisen met alleen `code` als herkomst hebben geen besluit in de kennisbank.
