# Connecties van een project: specificatie

Wat connecties van een project doen en waarom: een dienst op internet of een programma op de computer koppelen, zodat de
AI die in dat project kan gebruiken. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar. De chips in de composer kwamen op 18 december 2026 (`14a6d9e1`), het aanmelden in de systeembrowser op 18 december (`af7a139f`), de voorgestelde connecties uit de build op 19 december (`a1f59f9a`). Persoonlijke connecties staan achter `bonzaiworkPersonalConnections`, die standaard uit staat. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`frontend-contract.md`](../../frontend-contract.md) §5.5; [`ui-v3.md`](../../ui-v3.md) (V3-9, V3-13 en de app-chips); [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) (de groep Access); [personal-connections/release-switch.md](../personal-connections/release-switch.md) (de voorgestelde connecties); [`DESIGN.md`](../../../../DESIGN.md) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/functies/`](../../kennisbank/knowledge/besluiten/functies/) en [`platform/`](../../kennisbank/knowledge/besluiten/platform/) (bijlage A) |
| **Grenst aan** | [personal-connections](../personal-connections/spec.md) (leidend voor connecties die je één keer in My agent beheert), [instellingen](../instellingen/spec.md) (de groep Access, het overzicht, omgevingsvariabelen), [chat](../chat/spec.md) (hoe de composer en een stap er verder uitzien, de kaart die toestemming vraagt), [engine-en-toegang](../engine-en-toegang/spec.md) (toestemming en regels voor hulpmiddelen), [agent-rondes](../agent-rondes/spec.md) (de koppeling van de agent met Microsoft 365), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (het bestand met bouwinstellingen), [releaseschakelaars](../releaseschakelaars/spec.md) (de vlaggen), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (de demo), [app-shell](../app-shell/spec.md) (de werkplek en de foutmelding bovenaan), [projecten](../projecten/spec.md) (een project is een map), [project-chat-root](../project-chat-root/spec.md) (chats in de root van My agent delen de registratie van connecties), [feedback](../feedback/spec.md) (de recente fouten), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) (onderdelen en teksten) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Wat nog beslist moet worden, staat in §14.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Add connection"). `<naam>` is
  een ingevulde waarde.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak, `OV` open vraag. Nummers uit de specificatie van persoonlijke
  connecties staan er als `personal-connections AC-19` en `personal-connections OV-3`.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`V3-9`, `uit-de-build`), een regel van `DESIGN.md` (`C3`,
  `V5`, `T2`), een document (`contract` is `frontend-contract.md`), `test` als alleen een test het vastlegt, of `code`
  als alleen de code het zegt. `uit-de-build` is het besluit `voorgestelde-connecties-komen-uit-de-build`.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[DEMO]** geldt alleen in de demo;
  - **[NIET GEMETEN]** niet getest met het echte systeem of op dat platform;
  - **[OPEN]** de eigenaar moet nog beslissen.

## 1. In het kort

Een connectie geeft de AI in één project toegang tot iets buiten het project: een dienst op internet ("Online service"),
zoals een takensysteem of een wiki, of een programma op de eigen computer ("Program on this computer"). Technisch is het
een MCP-server; dat woord staat niet in de app.

De gebruiker beheert connecties in de instellingen van het project, groep "Access", onder "Connections". Hij voegt er een
toe met één klik op een dienst die de build voorstelt, of met een naam en een adres. Vraagt de dienst om een aanmelding,
dan staat er "Sign-in required" en opent een knop de aanmeldpagina in de browser van het systeem. Daarna staat er
"Connected" en kan de AI de hulpmiddelen van de dienst gebruiken. Per connectie kan hij uitzetten, opnieuw proberen,
bewerken en verwijderen.

In een sessie is een connectie op twee plekken te zien. Noemt de gebruiker een connectie van het project in zijn vraag,
dan staat die als chip op de balk van de composer, met haar stand. En gebruikt de AI haar, dan staat de naam van de dienst bij
de stap ("Used Linear: …").

De lijst met voorgestelde diensten is een instelling van de build. De repository bevat er geen: de adressen zijn van het
team zelf en de repository is openbaar.

Een connectie geldt alleen in het project waarin ze is toegevoegd (uitzondering: chats in de root van My agent, BG-24
**[VLAG UIT]**). Connecties die je één keer beheert en die in elk
project aan staan, heten persoonlijke connecties **[VLAG UIT]**; die staan in
[personal-connections](../personal-connections/spec.md).

## 2. Waarom

**Het probleem.** De AI werkt met de bestanden van een project, maar veel werk staat ergens anders: in een takensysteem,
een wiki, een klantsysteem. Zonder connectie moet de gebruiker dat steeds zelf ophalen en plakken.

**Waarom per project.** Voor de engine hoort een connectie bij een map, en een project is een map. Alle sessies, skills,
connecties en bestanden van een project horen bij die map (`contract` §2). Dat heeft een nadeel: wie in vijf projecten
werkt, meldt zich vijf keer aan bij dezelfde dienst. Daarvoor zijn persoonlijke connecties gemaakt. Een projectconnectie
wordt nooit vanzelf persoonlijk, want dat zou aanmelding en bereik stil veranderen (`persoonlijke-connecties-staan-overal-aan`).

**De principes waar de rest uit volgt:**

1. **De gebruiker beheert connecties, geen techniek (`C3`).** De app zegt "connection", niet "MCP server config". De
   technische naam en het adres staan onder "Technical details".
2. **De stand bepaalt de handeling.** Een rij toont één handeling: de handeling die de stand vraagt. Wie zich moet
   aanmelden, ziet de knop om aan te melden en geen schakelaar.
3. **Aanmelden gebeurt nooit in BonzaiWork (`V3-9`).** De aanmeldpagina opent in de browser van het systeem, met een
   wachtvenster in de app. Dat geldt ook als weblinks later in de app zelf openen. Het besluit legt de regel vast, maar
   geen reden.
4. **Adressen van het team staan niet in de repository (`uit-de-build`).** De repository is openbaar, en een adres dat
   gepubliceerd is, is niet terug te halen. De lijst hoort bij de installatie, niet bij de persoon.
5. **Een fout staat op haar plek (`T2`).** Een mislukte aanmelding staat bij de rij, een geweigerde invoer in het venster.

**Geschiedenis die een keuze verklaart.**

- Tot 18 december 2026 riep de knop "Sign in again" de route aan die afmeldt. Hij meldde dus af in plaats van aan. Sinds
  `af7a139f` start hij een aanmelding bij de engine, en een test bewaakt dat de afmeldroute nooit wordt aangeroepen.
- Tot 19 december 2026 stelde het venster vijf diensten voor uit een lijst in de broncode. Die werden niet ondersteund.
  De eigenaar wilde een vaste lijst van het team zelf, met vaste adressen en één klik per dienst (`uit-de-build`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Connectie | "Connection" | MCP-server, `mcp`, `Connection` | Een koppeling tussen een project en een dienst of programma, met een naam, een soort, een doel en een stand. |
| Projectconnectie | "Connections" in de instellingen van een project | `scope: "project"` | Een connectie die alleen in dit project geldt. Waar deze specificatie "connectie" zegt, is dit bedoeld. |
| Persoonlijke connectie **[VLAG UIT]** | "From My agent" | `scope: "personal"`, `my_<naam>` | Eén keer beheerd in My agent, in elk project aan. Zie [personal-connections](../personal-connections/spec.md). |
| Online dienst | "Online service" | `kind: "remote"`, `url` | Een connectie met een webadres. |
| Lokaal programma | "Program on this computer" | `kind: "local"`, `command` | Een connectie die een programma op de computer start. |
| Doel | "Address" of "Instruction" | `target` | Het adres van de dienst of de opdracht die het programma start. |
| Naam | "Name" | `name` | De sleutel van de connectie: kleine letters, cijfers en koppeltekens. Ligt vast na het toevoegen. |
| Label | de naam op de rij en in een stap; niet op de chip (FR-054) | `label` | Hoe mensen de dienst noemen, zoals "GitHub" voor `github`. |
| Voorgestelde connectie | een rij in het venster "Add connection" (de groep heet "Choose a service", alleen voor schermlezers) | `suggestedConnections`, `BONZAIWORK_SUGGESTED_CONNECTIONS` | Een naam, een label en een vast adres uit de build. Pas na een klik is het een connectie. |
| Stand | "Connected", "Off", "Sign-in required", "Failed", "Connecting…" | `ConnectionStatus` | Hoe het nu met de connectie gaat (§9). |
| Aanmelding | "Sign in again" | OAuth, `attempt` | De toestemming van de gebruiker bij de dienst. De engine bewaart haar, BonzaiWork niet. |
| Merkteken | – | `ServiceMark` | De tegel met initialen voor de naam. |
| Chip | – | `AppChips`, app-chip, McpChip | Een connectie die de vraag noemt, op de balk van de composer. |
| Runtime-opslag | – | `runtime.sqlite` | De database van de server met wat in de app is ingesteld. Hier staan connecties die in de app zijn toegevoegd. |
| Configuratiebestand | – | `opencode.json` | Een bestand van de engine, voor alle projecten of in de projectmap. Ook daarin kunnen connecties staan. |

Woorden die meer dan één ding betekenen:

- **Connectie** is in deze specificatie een koppeling voor de AI in een project. De koppeling waarmee de agent agenda en
  mail leest voor Voor jou en Taken, is een andere en staat in [agent-rondes](../agent-rondes/spec.md).
- **Aanmelden en afmelden.** De app kan alleen aanmelden. Uitzetten of verwijderen meldt niet af (BG-09).
- **Off** op een rij betekent dat de connectie voor dit project uit staat. "Off" in het overzicht kan ook betekenen dat
  alle connecties nog verbinden (RG-09).
- **Verbinding** met de lokale server is iets anders; die zin luidt "The local server is not reachable. …".

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De AI in een project kan een dienst of programma van de gebruiker gebruiken.
- **D-2** Iemand zonder technische kennis kan een ondersteunde dienst toevoegen zonder een adres te kennen
  (`uit-de-build`).
- **D-3** De gebruiker ziet per connectie hoe het ermee staat en wat hij kan doen (`C6`, `T2`).
- **D-4** Een aanmelding verloopt in de eigen browser van de gebruiker (`V3-9`).
- **D-5** De adressen van een team komen niet in de openbare repository (`uit-de-build`).
- **D-6** Bewerken gooit geen instellingen weg die de app niet toont (`code`; bij een dubbele naam gaat het mis, BG-22).

**Bewust niet gebouwd**

- **Adressen van diensten in de broncode.** De repository is openbaar (`uit-de-build`).
- **Een lijst met voorstellen die de gebruiker zelf aanpast.** De adressen horen bij de installatie, niet bij de persoon
  (`uit-de-build`).
- **De catalogus van OpenWork.** Die komt uit Den, en BonzaiWork gebruikt Den niet (`contract` §5.5, harde eis `E7`).
- **De aanmeldpagina in de app zelf.** Nooit (`V3-9`).
- **Een schakelaar per sessie of per vraag.** Voor persoonlijke connecties is dat besloten: nog een plek om te vergeten,
  en het project is de eenheid die je overziet (`persoonlijke-connecties-staan-overal-aan`). Het ontwerp van de chip
  vraagt wel "uit voor deze vraag"; `ui-v3.md` noemt dat niet mogelijk, omdat de engine het niet per bericht kan. Een
  latere meting laat zien dat een weigering per sessie wel werkt (K10). Er is niets mee gebouwd.
- **Een projectconnectie persoonlijk maken.** Een later, eigen besluit, omdat het aanmelding en bereik raakt
  (`personal-connections OV-3`).
- **Velden voor headers, tokens of omgevingsvariabelen in het venster.** Reden niet vastgelegd. Wat al in een
  connectie staat, blijft bij bewerken bewaard (FR-024).
- **Logo's van diensten.** Er staan initialen tot de echte logo's er zijn (`V5`, opmerking in de code).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Voegt connecties toe aan een project, meldt zich aan, zet ze uit of verwijdert ze. Noemt een dienst in zijn vraag. |
| De AI | Gebruikt de hulpmiddelen van de connecties die aan staan en verbonden zijn. |
| De app | Toont de lijst en de stand, opent de aanmeldpagina in de browser, en noemt diensten bij hun label. |
| De server | Bewaart connecties die in de app zijn toegevoegd en registreert ze bij de engine, per projectmap. Geeft de voorstellen van de build door. |
| De engine | Legt de verbinding, houdt de stand bij, voert de aanmelding uit en bewaart haar. |
| De bouwer van een build | Zet de lijst met voorgestelde connecties in de bouwinstellingen. Een andere lijst is een andere build. |
| De dienst | Vraagt de gebruiker om toestemming op haar eigen aanmeldpagina. |

## 6. Gebruikersverhalen en acceptatiescenario's

P1 is de kern: zonder P1 heeft de AI geen diensten.

### US-1 Een voorgestelde dienst toevoegen (P1)

Een gebruiker wil een dienst van zijn team in een project gebruiken, zonder een adres op te zoeken.

**Waarom P1.** Dit is de gewone weg voor iemand zonder technische kennis.
**Los te toetsen.** `personal-connections.test.tsx` (het deel over de voorstellen, ook in een project),
`suggestions.test.ts` en `hooks.test.ts` van het pakket.

1. **Gegeven** een build met voorgestelde connecties, **wanneer** de gebruiker op "Add connection" klikt, **dan** toont
   het venster "Add connection" precies die diensten, in de volgorde van de build, en daaronder "Another service".
2. **Wanneer** hij op een dienst klikt, **dan** voegt BonzaiWork haar meteen toe met de naam en het adres van de build,
   zonder formulier en zonder bevestiging. Het venster sluit en de app meldt "Connection added".
3. **Dan** staat de dienst in de lijst. Vraagt ze om een aanmelding, dan toont de rij "Sign-in required" met een knop. De
   aanmelding start niet vanzelf.
4. **Gegeven** een connectie met dezelfde naam als een voorstel, **dan** biedt het venster dat voorstel niet meer aan.
5. **Gegeven** een build zonder lijst, of een project waarin alle voorstellen al staan, **dan** opent het formulier van
   US-2 meteen.
6. **Gegeven** een toevoeging die mislukt, **dan** blijft het venster open en staat de fout erin.

### US-2 Een eigen connectie toevoegen (P1)

**Waarom P1.** Zonder lijst in de build is dit de enige weg.
**Los te toetsen.** Met de hand in de demo of de app. Er is geen test van het toevoegen in de live-backend (SC-02).

1. **Gegeven** het formulier, **wanneer** de gebruiker een naam en een adres invult en op "Add" klikt, **dan** staat de
   connectie in de lijst en zegt de app "Connection added".
2. **Wanneer** hij "Program on this computer" kiest, **dan** vraagt het formulier om "Instruction" in plaats van
   "Address". Wat hij al had getypt, blijft staan.
3. **Gegeven** een naam met een spatie, een onderstrepingsteken of meer dan 63 tekens, **wanneer** hij op "Add" klikt,
   **dan** zegt het venster "Lowercase letters and hyphens, for example my-crm" en gaat er niets naar de server.
   Hoofdletters worden tijdens het typen kleine letters.
4. **Gegeven** een leeg adres, **dan** staat er als fout alleen "Address" (bij een programma "Instruction") (BG-07).
5. **Gegeven** een adres dat niet met `http://` of `https://` begint, **dan** weigert de server het en zegt het venster
   "This connection is not valid. Check the address or command." De invoer blijft staan.
6. **Gegeven** een naam die al in de runtime-opslag van dit project staat, **dan** vervangt de nieuwe connectie de oude
   zonder waarschuwing (BG-01, OV-01).

### US-3 Aanmelden bij een dienst (P1)

**Waarom P1.** De meeste online diensten geven zonder aanmelding niets.
**Los te toetsen.** `connections.test.tsx`, tegen een nagemaakte engine. Met een echte dienst **[NIET GEMETEN]**.

1. **Gegeven** een rij met "Sign-in required", **wanneer** de gebruiker op "Sign in again" klikt, **dan** opent de
   aanmeldpagina in de browser van het systeem. In de app verschijnt "Finish signing in to <naam> in your browser", met
   alleen de knop "Cancel".
2. **Wanneer** hij in de browser klaar is, **dan** sluit het venster en leest de app de lijst opnieuw. De rij toont eerst
   "Connecting…" en daarna "Connected". Er komt geen melding.
3. **Wanneer** hij twee keer klikt, **dan** start er één aanmelding. Zolang die loopt, zijn alle aanmeldknoppen in de
   lijst uit.
4. **Wanneer** hij "Cancel" kiest, het wachtvenster sluit, de pagina verlaat of naar een ander project gaat, **dan**
   stopt het wachten. De rij blijft op "Sign-in required" en er staat geen fout.
5. **Gegeven** een aanmelding die verloopt, **dan** staat bij de rij "Sign-in expired. Choose Sign in again to retry." en
   kan hij het opnieuw proberen.
6. **Gegeven** een browser die niet opent, **dan** staat bij de rij "The link did not open in your browser. Try again."
   De app opent de pagina niet zelf.
7. **Gegeven** een dienst die een adres geeft dat geen gewoon webadres is (zoals `file:`), **dan** opent er niets en zegt
   de rij "Sign-in didn’t finish. Choose Sign in again to retry."
8. **Gegeven** een connectie zonder aanmelding via de browser, **dan** zegt de rij "This connection doesn’t offer browser
   sign-in. Check how it’s set up."
9. **Gegeven** een wachtende aanmelding, **wanneer** de app één keer niet te horen krijgt hoe het ermee staat, **dan**
   stopt de aanmelding en staat de fout bij de rij, ook al is de gebruiker nog bezig in de browser (FR-035).

### US-4 Zien hoe een connectie ervoor staat (P1)

**Waarom P1.** Zonder stand weet de gebruiker niet waarom de AI een dienst niet gebruikt.
**Los te toetsen.** `connections.test.tsx` voor "Sign-in required", "Connecting…" en "Connected"; de andere standen met
de hand.

1. **Gegeven** connecties in een project, **dan** toont elke rij een tegel met initialen, het label, de stand, één
   handeling en een menu.
2. **Gegeven** een connectie die nog verbindt, **dan** staat er "Connecting…" en ververst de lijst elke seconde, tot geen
   connectie meer verbindt.
3. **Gegeven** een connectie die mislukte, **dan** staat er "Failed", met de fouttekst van de engine erachter als die er
   is.
4. **Gegeven** een project zonder connecties, **dan** staat er "No connections in this project yet".
5. **Gegeven** een lijst die niet op te halen is, **dan** staat er dezelfde zin als bij een lege lijst (afgeleid; BG-03).
6. **Gegeven** het overzicht van de projectinstellingen, **dan** toont de rij "Connections" een samenvatting, zoals
   "2 connected · 1 needs attention", met een stip als er iets aandacht vraagt.

### US-5 De AI een connectie laten gebruiken (P1)

**Waarom P1.** Hier is een connectie voor.
**Los te toetsen.** `tools.test.ts` (de zinnen) en `connections.e2e.ts` van het pakket (een echte engine roept een
projectconnectie aan).

1. **Gegeven** een connectie die aan staat en verbonden is, **wanneer** de AI haar in een sessie gebruikt, **dan** staat
   er een stap "Using <dienst>:" met de actie, en als hij klaar is "Used <dienst>:".
2. **Gegeven** een stap waarin de AI meer dan één actie uitvoert, **dan** noemt de stap de eerste, met " and 1 other
   action" of " and N other actions" erachter.
3. **Gegeven** een stap die mislukt met een fouttekst over aanmelden (zoals "401 Unauthorized"), **dan** staat bij de stap
   "Sign in to <dienst>" of "Sign in to the connection". Dat is tekst, geen link. <dienst> is de eerste dienst van de
   beurt, niet per se die van de mislukte stap (FR-060, BG-18).
4. **Gegeven** een regel die eerst toestemming vraagt voor een hulpmiddel van een connectie, **dan** toont de sessie de
   vraag met de soort "Perform an action", en gebeurt er niets tot de gebruiker toestemt. De engine noemt als actie de
   naam `<naam>_<hulpmiddel>`, en daar heeft de app geen eigen soort voor (BG-19).
5. **Gegeven** geen regel voor een hulpmiddel van een connectie, **wanneer** de AI het gebruikt, **dan** voert ze het uit
   zonder toestemming te vragen, ook als het iets verstuurt of wijzigt. BonzaiWork zet zelf geen regel die eerst vraagt
   (FR-063, BG-20).

### US-6 Een connectie uitzetten en weer aanzetten (P2)

**Waarom P2.** Nuttig, maar verwijderen kan ook.
**Los te toetsen.** Met de hand. Dat uitzetten de volgende beurt ingaat, is op engine 2.2.6 gemeten voor het weghalen van
een registratie (`personal-connections M-2`).

1. **Gegeven** een verbonden connectie, **wanneer** de gebruiker de schakelaar omzet, **dan** staat er "Off" en heeft de
   AI vanaf de volgende beurt de hulpmiddelen niet meer, ook in een sessie die al open was.
2. **Wanneer** hij haar weer aanzet, **dan** verbindt ze opnieuw. De aanmelding geldt nog.
3. **Gegeven** een connectie met "Sign-in required" of "Failed", **dan** is er geen schakelaar. Uitzetten kan dan niet,
   verwijderen wel.
4. **Gegeven** een connectie uit een configuratiebestand, **wanneer** hij de schakelaar omzet, **dan** weigert de server
   en zegt de app "The local server refused this request (error 404)." (BG-02).

### US-7 Een mislukte connectie opnieuw proberen (P2)

**Waarom P2.** De server probeert het ook zelf; de knop maakt het directer.
**Los te toetsen.** Met de hand; er is geen test van "Retry".

1. **Gegeven** een connectie met "Failed", **wanneer** de gebruiker op "Retry" klikt, **dan** zet BonzaiWork haar uit en
   weer aan, leest het de lijst opnieuw en zegt het "Started again".
2. **Gegeven** dat "Started again" verscheen, **wanneer** de dienst toch niet verbindt, **dan** staat de rij weer op
   "Failed": de melding zegt alleen dat het verzoek gelukt is.
3. **Gegeven** dat het aanzetten mislukt nadat het uitzetten lukte, **dan** blijft de connectie uit staan en staat de
   fout boven in de werkplek. De app leest de lijst dan niet opnieuw: de rij kan nog "Failed" met "Retry" tonen, en
   toont "Off" pas als de lijst om een andere reden opnieuw gelezen wordt (afgeleid; BG-05). Probeerde de server de
   connectie minder dan een minuut eerder zelf opnieuw, dan kan de rij langer op "Connecting…" blijven staan (afgeleid;
   BG-16).
4. **Wanneer** de gebruiker niets doet, **dan** probeert de server een mislukte connectie zelf opnieuw: hij kijkt elke
   60 seconden en wacht minstens 60 seconden tussen twee pogingen.

### US-8 Een connectie bewerken (P2)

**Waarom P2.** Een adres verandert zelden.
**Los te toetsen.** Met de hand; er is geen test van het behoud van headers (SC-03).

1. **Gegeven** een projectconnectie, **wanneer** de gebruiker in het menu "Edit" kiest, **dan** opent het formulier met
   de titel "<naam> edit", de huidige soort en het huidige doel. De naam staat vast: "The name stays the same. To use
   another name, add a new connection."
2. **Wanneer** hij alleen het doel wijzigt en op "Save" klikt, **dan** blijven alle andere instellingen staan, ook
   headers, omgevingsvariabelen en aan of uit. De app zegt "Connection updated", ook als er niets gewijzigd was.
3. **Wanneer** hij de soort wijzigt, **dan** vervallen de instellingen die alleen bij de oude soort horen.
4. **Gegeven** een connectie die intussen verdwenen is, **dan** zegt het venster "This no longer exists. Refresh the
   list."
5. **Gegeven** een connectie die voor alle projecten in een configuratiebestand staat, **dan** ontbreekt "Edit".

### US-9 Een connectie verwijderen (P2)

**Waarom P2.** Opruimen, en de enige weg om een connectie met "Failed" of "Sign-in required" kwijt te raken.
**Los te toetsen.** Met de hand; er is geen test van het verwijderen in de live-backend.

1. **Wanneer** de gebruiker "Delete" kiest, **dan** vraagt de app "<naam> delete?" met "Your agent can no longer use this
   service in this project."
2. **Wanneer** hij bevestigt, **dan** verdwijnt de connectie uit dit project en bij de engine, en zegt de app "Connection
   deleted". Andere projecten veranderen niet.
3. **Gegeven** een connectie uit een configuratiebestand, **dan** zegt de app ook "Connection deleted", maar blijft de rij
   staan (afgeleid; BG-02).

### US-10 Tijdens het typen zien of een dienst klaarstaat (P2)

**Waarom P2.** Het voorkomt een vraag aan een dienst die uit staat, maar de AI werkt ook zonder.
**Los te toetsen.** `session-model.test.ts` (de herkenning). De chip zelf heeft geen test.

1. **Gegeven** een project met de connectie `linear`, **wanneer** de gebruiker "Linear" in zijn vraag typt, **dan** staat
   er een chip op de balk van de composer, met de naam "Linear".
2. **Gegeven** dat ze verbonden is, **dan** is de chip groen met een vinkje, met de titel "<naam> is connected", en is hij
   niet klikbaar.
3. **Gegeven** dat ze verbindt, **dan** staat er "<naam>…" met "<naam> is connecting".
4. **Gegeven** dat ze uit staat, **dan** is de naam doorgestreept en leidt de chip naar de connecties van het project
   ("<naam> is turned off in this project's connections").
5. **Gegeven** dat ze een aanmelding nodig heeft of mislukt is, **dan** heeft de chip een stippellijn en een plus, en
   leidt hij naar dezelfde plek ("Sign in to <naam> in this project's connections").
6. **Gegeven** alleen een algemeen woord, zoals "google" of "online", **dan** verschijnt er geen chip.
7. **Gegeven** een chip, **wanneer** de gebruiker haar ziet of aanklikt, **dan** zet ze niets aan of uit, start ze geen
   aanmelding en verandert ze niet wat de AI kan gebruiken.
8. **Gegeven** een connectie `atlassian` met een ander label, zoals "Jira and Confluence", **wanneer** hij "Jira" typt,
   **dan** verschijnt er geen chip: alleen de technische naam telt.

### US-11 De voorstellen van een build instellen (P2)

De bouwer van een build geeft het team zijn eigen lijst met diensten mee.

**Waarom P2.** Zonder lijst werkt toevoegen nog, met een naam en een adres.
**Los te toetsen.** `suggestions.test.ts`, `build-env.test.mjs` en `connections.e2e.ts`. Een verpakte app met een echte
lijst **[NIET GEMETEN]**.

1. **Gegeven** `BONZAIWORK_SUGGESTED_CONNECTIONS` in het bestand met bouwinstellingen, **wanneer** hij de app bouwt,
   **dan** zit de lijst in de app en toont "Add connection" haar.
2. **Gegeven** een lijst waar iets mis mee is, **wanneer** hij bouwt, **dan** stopt de build met een melding, nooit met de
   inhoud erin. Bij een onbruikbare regel noemt ze de plaats en wat er mis is ("Suggestion 2 must use https."), bij meer
   dan 24 regels "Only the first 24 suggestions are used.", en bij iets anders dan een JSON-lijst dat het geen geldige
   JSON of geen lijst is.
3. **Gegeven** een server die toch een onbruikbare regel krijgt (bijvoorbeeld in ontwikkeling), **dan** laat hij die regel
   weg, houdt hij de goede regels, en logt hij alleen het aantal.
4. **Gegeven** dat persoonlijke connecties uit staan, **dan** werkt de lijst gewoon.

### US-12 Technische details bekijken (P3)

**Waarom P3.** Alleen nodig bij hulp of controle.
**Los te toetsen.** Met de hand.

1. **Wanneer** de gebruiker "Technical details" kiest, **dan** toont een venster met als titel het label van de connectie de
   rijen "Name" (de technische naam), "Type" en "Address" of "Instruction".
2. **Gegeven** een connectie met headers, omgevingsvariabelen of andere verborgen instellingen, **wanneer** hij "Technical
   details" kiest, **dan** toont het venster die niet.

### US-13 Project- en persoonlijke connecties naast elkaar (P3) **[VLAG UIT]**

**Waarom P3.** De eerste release heeft alleen projectconnecties.
**Los te toetsen.** `personal-connections.test.tsx` en `connections.e2e.ts`.

1. **Gegeven** `bonzaiworkPersonalConnections` uit (de stand van de eerste release), **dan** toont de app nergens
   persoonlijke connecties en werken projectconnecties zoals hier beschreven.
2. **Gegeven** de vlag aan, **dan** staat onder de projectconnecties de groep "From My agent" en telt het overzicht beide
   soorten mee.
3. **Gegeven** een projectconnectie en een persoonlijke connectie met dezelfde naam, **dan** bestaan ze naast elkaar en
   delen ze geen aanmelding.

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Plek en lijst

- **FR-001** Connecties staan in de instellingen van een project, groep "Access", sectie "Connections". My agent is ook
  een project en heeft dezelfde sectie (`code`).
- **FR-002** Het oude adres `#/p/<id>/instellingen/connections` opent de groep "Access" (`test`).
- **FR-003** De lijst toont connecties uit drie bronnen: het configuratiebestand voor alle projecten, het
  configuratiebestand in de projectmap, en de runtime-opslag. In die volgorde (`code`).
- **FR-004** De ingebouwde connectie `openwork-cloud` van OpenWork staat niet in de lijst (`code`).
- **FR-005** Een rij toont een tegel met initialen, het label, de stand, één handeling en een menu "<naam>: More"
  (`code`).
- **FR-006** De tegel toont de eerste letters van de eerste twee woorden van het label, in hoofdletters. Nooit een
  algemeen pictogram voor een bedrijf (`V5`).
- **FR-007** Tijdens het laden toont de sectie een skelet; zonder connecties "No connections in this project yet"
  (`code`).
- **FR-008** Zolang een connectie "Connecting…" toont, haalt de app de lijst elke 1.000 ms opnieuw op. Reden: een
  aanmelding kan klaar zijn voordat de dienst opnieuw verbonden is (`code`).
- **FR-009** Het overzicht van de projectinstellingen toont "1 connected" of "N connected", en "1 needs attention" of
  "N need attention", gescheiden door " · ". Aandacht vragen "Sign-in required" en "Failed". Is er een lijst maar geldt
  geen van beide, dan staat er "Off"; zonder connecties "None"; tijdens het laden, en ook als de lijst niet op te halen
  is, "…" (`code`).
- **FR-064** De lijst wacht op de engine zolang die start. Tot dan staan het skelet en de "…" er; er staan nog geen rijen.
  De app vraagt elke 1.500 ms of de engine draait, en geeft op na 120 seconden, of na 20 seconden als de engine een fout
  meldt. Daarna toont de lijst wat de server bewaarde, met "Connecting…" bij alles wat aan staat. Reden van het wachten:
  zo'n antwoord betekent dat er nog niets gedaan is (`code`; de reden van deze tijden is niet vastgelegd, behalve dat de
  eerste start de engine nog kan moeten installeren).

### B. Stand en handeling

- **FR-010** Een connectie heeft één van vijf standen: "Connected", "Off", "Sign-in required", "Failed" of "Connecting…"
  (§9) (`code`).
- **FR-011** De schakelaar van de gebruiker gaat voor: staat een connectie uit, dan is de stand "Off", wat de engine ook
  zegt (`code`).
- **FR-012** Bij "Sign-in required" is de handeling "Sign in again", bij "Failed" "Retry", en bij de andere standen een
  schakelaar (`code`).
- **FR-013** Bij "Failed" staat de fouttekst van de engine achter de stand, als de engine er een geeft (`code`).
- **FR-014** Het menu heeft "Edit", "Technical details" en "Delete". "Edit" ontbreekt bij een connectie uit het
  configuratiebestand voor alle projecten, omdat je die niet vanuit één project wijzigt (`code`).

### C. Toevoegen

- **FR-015** "Add connection" toont eerst de voorgestelde connecties die nog niet in de lijst van dit project staan, in de
  volgorde van de build, en daarna "Another service". Een voorstel telt als aanwezig als de naam gelijk is. Het venster
  heet "Add connection", ook als het formulier open staat. Na "Another service" is er geen knop terug naar de
  voorstellen; sluiten en opnieuw openen begint opnieuw (`personal-connections AC-19`, verder `code`).
- **FR-016** Zijn er geen voorstellen of is er geen over, dan opent het formulier direct (`personal-connections AC-19`).
- **FR-017** Een klik op een voorstel voegt de connectie toe met de vaste naam en het vaste adres, zonder verdere vraag
  (`uit-de-build`).
- **FR-018** Het formulier vraagt "Name", "Type" ("Online service" of "Program on this computer") en "Address"
  (voorbeeld "https://…") of "Instruction" (voorbeeld "npx -y …"). Online is de beginstand (`code`).
- **FR-019** Een naam heeft 1 tot en met 63 tekens: kleine letters, cijfers en koppeltekens, en begint met een letter of
  cijfer. De app zet hoofdletters om (`code`).
- **FR-020** Een adres begint met `http://` of `https://` en is een geldig webadres; de server controleert dat (`code`).
- **FR-021** Een opdracht wordt gesplitst op witruimte. Alleen een deel dat met een dubbel aanhalingsteken begint, blijft
  tot het volgende aanhalingsteken heel; die aanhalingstekens vallen weg. Een aanhalingsteken midden in een deel telt
  niet: `--map="a b"` wordt twee delen, `"--map=a b"` blijft één deel (`code`; RG-10).
- **FR-022** Een nieuwe connectie staat aan. Een geslaagde toevoeging meldt "Connection added"; een mislukte laat het
  venster en de invoer staan, met de fout erin (`T2`, `code`).
- **FR-023** Een wijziging die de server al bewaard heeft, telt als gelukt, ook als de hulpmiddelen van de connectie nog
  niet klaar zijn. De lijst toont daarna de echte stand. Zonder deze regel zou de app een fout tonen voor iets wat bewaard
  is (`code`).

### D. Bewerken, schakelen, opnieuw proberen, verwijderen

- **FR-024** Bewerken wijzigt de soort en het doel. De naam, aan of uit en alle instellingen die de app niet toont,
  blijven. Reden: de server vervangt de hele connectie, dus moet het systeem eerst lezen wat er staat (`code`). Twee
  uitzonderingen zijn bekende grenzen: een dubbele naam (BG-22) en een opdracht met aanhalingstekens (BG-23).
- **FR-025** Wisselt de soort, dan vervallen het adres, de headers en de aanmeldinstellingen van een online dienst, of de
  opdracht en de omgevingsvariabelen van een programma (`code`).
- **FR-026** Uitzetten haalt de connectie bij de engine weg voor de map van dit project. De AI heeft de hulpmiddelen dan
  vanaf de volgende beurt niet meer (`code`; `personal-connections M-2`).
- **FR-027** "Retry" zet de connectie uit en weer aan en meldt "Started again" (`code`; reden niet vastgelegd).
- **FR-028** De server controleert elke 60 seconden de connecties van bekende projectmappen en start een mislukte opnieuw,
  met minstens 60 seconden tussen twee pogingen. Een connectie die een aanmelding nodig heeft, start hij niet vanzelf
  opnieuw (`code`, OpenWork).
- **FR-029** Verwijderen vraagt een bevestiging, haalt de connectie uit de runtime-opslag en bij de engine weg, en meldt
  "Connection deleted" (`code`).
- **FR-030** Een fout bij schakelen, opnieuw proberen of verwijderen staat als melding boven in de werkplek, niet als
  toast. Een toast bevestigt alleen (`T2`, `code`).

### E. Aanmelden

- **FR-031** De aanmeldpagina opent in de browser van het systeem, nooit in een venster van BonzaiWork (`V3-9`).
- **FR-032** Alleen een adres met `http` of `https` gaat naar de browser (`test`).
- **FR-033** Er loopt hoogstens één aanmelding tegelijk in een lijst (`test`).
- **FR-034** Het wachtvenster verschijnt pas als de browser geopend is, en heeft alleen "Cancel" (`V3-9`, `code`).
- **FR-035** De app vraagt elke 500 ms hoe het met de aanmelding staat. Ze heeft zelf geen tijdslimiet; de engine bepaalt
  wanneer een aanmelding verloopt. Mislukt één zo'n vraag (de server is niet bereikbaar, of antwoordt niet binnen 30
  seconden), dan stopt de aanmelding, breekt de app de poging bij de engine af en staat de fout bij de rij. Ook een stand
  die de app niet kent, geldt als mislukt (`code`).
- **FR-036** Annuleren, het wachtvenster sluiten, de pagina verlaten of van project wisselen breekt de wachtende
  aanmelding af. Een aanmelding die er al was, blijft (`test` voor annuleren, verder `code`).
- **FR-037** Een mislukte of verlopen aanmelding staat bij de rij, zolang die "Sign-in required" toont. De zin gaat ook
  naar de recente fouten voor een melding via [Feedback](../feedback/spec.md) (`T2`, `code`).
- **FR-038** Aanmelden roept nooit de afmeldroute aan (`test`).
- **FR-039** De app bewaart geen aanmelding. De engine bewaart haar per naam en adres, voor elke map
  (`personal-connections M-4`, `M-5`).

### F. Voorgestelde connecties uit de build

- **FR-040** De lijst is de bouwinstelling `BONZAIWORK_SUGGESTED_CONNECTIONS`: een JSON-lijst van
  `{ "name", "label", "url" }`. Niet gezet of leeg betekent: geen voorstellen (`uit-de-build`).
- **FR-041** Een regel is bruikbaar als ze alleen die drie velden heeft; een naam volgens FR-019 die niet `capabilities` of
  `projects` is en niet eerder in de lijst staat; een label van 1 tot en met 40 tekens zonder stuurtekens; en een adres
  van hoogstens 2.048 tekens, zonder spaties, gebruikersnaam of wachtwoord (`code`).
- **FR-042** Het adres is `https`. `http` mag alleen naar deze computer: `localhost`, `127.0.0.1` of `[::1]` (`code`).
- **FR-043** De lijst telt hoogstens 24 regels; de server gebruikt de eerste 24 (`code`; reden voor het getal niet
  vastgelegd).
- **FR-044** Een build met een onbruikbare regel, met meer dan 24 regels of met iets wat geen JSON-lijst is, stopt. De
  meldingen noemen de plaats van een onbruikbare regel, of wat er met de hele lijst mis is; nooit de inhoud
  (`uit-de-build`).
- **FR-045** De server laat onbruikbare regels weg en logt alleen "Suggested connections: some entries were ignored" met het
  aantal (`uit-de-build`).
- **FR-046** De lijst werkt los van `bonzaiworkPersonalConnections` en is dezelfde in elk project (`uit-de-build`).
- **FR-047** De app leest de lijst één keer, bij de start, en wacht per poging hoogstens 5.000 ms. Zegt de server dat
  hij nog start, dan wacht de app tot de engine draait en probeert ze het hoogstens twee keer opnieuw. Antwoordt de
  server niet of kent hij de lijst niet, dan zijn er geen voorstellen (`code`).
- **FR-048** Geen echt adres van een team staat in de repository, de tests of de schermafbeeldingen (`uit-de-build`).
- **FR-049** Een connectie die onder een oude voorgestelde naam is toegevoegd (`notion`, `linear`, `github`, `atlassian`,
  `hubspot`), houdt haar naam en label (`uit-de-build`).

### G. Namen van diensten

- **FR-050** In de instellingen is de naam van een dienst eerst het label uit de build, dan een bekende naam, en anders de
  technische naam met spaties in plaats van koppeltekens en een hoofdletter vooraan (`code`).
- **FR-051** De bekende namen in de instellingen zijn: Notion, Linear, GitHub, "Jira and Confluence" (`atlassian`),
  HubSpot, Google Drive, Mailchimp, Exact Online en Gmail (`code`).
- **FR-052** Bij een stap in een sessie is de volgorde: het label uit de build, dan een eigen lijst met bekende namen, en
  anders de technische naam met een hoofdletter. Het voorvoegsel `my_` van een persoonlijke connectie komt nooit in beeld
  (`test` voor `my_`, verder `code`).

Deze specificatie is leidend voor de herkenning, de stand en de naam van een connectie, ook in de groepen H en I. Hoe de
composer en een stap er verder uitzien, staat in [chat](../chat/spec.md).

### H. De chip in de composer

- **FR-053** De chips tonen de connecties van het project die de vraag noemt, elk één keer, in de volgorde van het project
  (`V3-9`). Dat geldt in elke composer: in een sessie, op de pagina van het project, bij een nieuwe sessie en op Voor jou.
  Waar de gebruiker eerst een project kiest, gaat het om de connecties van dat project (`code`).
- **FR-054** Een connectie wordt herkend aan haar hele naam of aan een deel ervan van minstens vier letters, als heel
  woord en ongeacht hoofdletters. Deze delen tellen niet: google, microsoft, online, cloud, server, service, local,
  files, remote. Reden: die noemen een maker of een soort, niet de dienst. Alleen de technische naam telt, niet het
  label. Ook de chip en haar titel tonen de technische naam, met spaties in plaats van koppeltekens en een hoofdletter
  vooraan (`code`, `test` voor de herkenning).
- **FR-055** Een chip toont de stand volgens US-10. Een chip die uit staat of aandacht vraagt, leidt naar de groep
  "Access" (`code`).
- **FR-056** De chips staan op de balk van de composer, zodat typen het invoerveld niet verschuift (`V3-13`).
- **FR-057** De chips tonen alleen projectconnecties, geen persoonlijke (`test`).

### I. Stappen in de sessie

- **FR-058** Een stap met een connectie noemt de dienst en de actie in gewone woorden: "Used <dienst>:" of
  "Using <dienst>:" (`C4`). In een script wordt de actie afgekort op 48 tekens, met "…" aan het eind. Koppeltekens en
  onderstrepingen in de actie worden spaties, en dezelfde actie van dezelfde dienst telt één keer (`code`).
- **FR-059** Zoekt de AI alleen op wat een connectie kan, dan zegt de stap "Searched <dienst> for" of "Searched your
  connections for", met de zoekvraag of "options". De zoekvraag staat tussen aanhalingstekens en wordt afgekort op 40
  tekens. Is er geen dienst te herkennen: "Used your connections" (`code`).
- **FR-060** Een mislukte stap waarvan de fouttekst over aanmelden gaat (zoals 401, 403, "unauthorized", "sign in" of
  "token expired"), krijgt "Sign in to <dienst>", of "Sign in to the connection" als de beurt geen dienst noemt. <dienst>
  is de eerste dienst van de beurt (BG-18). Het geldt voor elke mislukte stap, ook een zonder connectie. Gaat de tekst ook
  over een slot, iets wat niet gevonden is, of geweigerde toegang tot bestanden, dan gaat de raad daarvoor voor; bij
  geweigerde toegang is dat "Give Bonzai access to this folder" (`T2`, `code`).
- **FR-063** BonzaiWork zet voor de hulpmiddelen van een connectie zelf geen regel die eerst toestemming vraagt, en ook
  geen regel die iets toestaat. Zonder regel voert de AI ze uit zonder te vragen, ook als ze iets versturen of wijzigen.
  Is er wel een regel die eerst vraagt, dan wacht de aanroep op de gebruiker (`code`; `connections.e2e.ts`; reden niet
  vastgelegd).

### J. Verschil met persoonlijke connecties

- **FR-061** Projectconnecties hebben geen releaseschakelaar en werken ongeacht `bonzaiworkPersonalConnections`
  (`personal-connections AC-13`).
- **FR-062** Een projectconnectie blijft in haar project. Het systeem maakt haar nooit vanzelf persoonlijk en voegt haar
  nooit samen omdat de namen gelijk zijn (`persoonlijke-connecties-staan-overal-aan`). Uitzondering: chats in de root
  van My agent delen één registratie (`bonzaiworkRootChats`, BG-24) **[VLAG UIT]**.

De verschillen op een rij, voor wie beide bouwt. De rechterkolom geldt alleen met `bonzaiworkPersonalConnections` aan:

| | Projectconnectie | Persoonlijke connectie **[VLAG UIT]** |
|---|---|---|
| Beheer | in de instellingen van het project | in My agent |
| Bereik | één project | elk project, per project uit te zetten |
| Naam bij de engine | `<naam>` | `my_<naam>` |
| Naam die al bestaat | vervangt de oude (BG-01) | geweigerd |
| "Retry" | uit en weer aan | een eigen handeling die opnieuw verbindt |
| Headers, omgevingsvariabelen | niet in te vullen, wel bewaard bij bewerken | niet toegestaan |

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Vertrouwelijkheid van adressen | Adressen van een team staan niet in de repository en niet in meldingen of logregels over de voorstellen | `suggestions.test.ts` en `hooks.test.ts` (alleen plaats of aantal); voorbeelden gebruiken `example.test` |
| **NFR-02** Inloggegevens | Een voorgesteld adres met een gebruikersnaam of wachtwoord wordt geweigerd. Voor een zelf getypt adres geldt dat niet (BG-10) | `suggestions.test.ts` |
| **NFR-03** Aanmelden | De app opent alleen webadressen, alleen in de systeembrowser, en bewaart geen aanmelding | `connections.test.tsx` |
| **NFR-04** Geen extra rechten | Een connectie toevoegen wijzigt geen regels: een regel die eerst vraagt, blijft vragen. Dat betekent niet dat er eerst gevraagd wordt: zonder zo'n regel voert de AI de hulpmiddelen meteen uit (FR-063, BG-20) | Voor persoonlijke connecties getest; voor projectconnecties `code` |
| **NFR-05** Geen verlies | Bewerken bewaart instellingen die de app niet toont | Alleen `code`; geen test (SC-03) |
| **NFR-06** Tijden | Lijst verversen 1.000 ms; aanmelding opvragen 500 ms; afbreken hoogstens 3.000 ms; voorstellen lezen hoogstens 5.000 ms per poging; een gewoon verzoek hoogstens 30.000 ms per poging; wachten op een startende engine hoogstens 120.000 ms, of 20.000 ms als die een fout meldt, met elke 1.500 ms een vraag; de chips mogen 60.000 ms oud zijn | Waarden in de code. Redenen niet vastgelegd |
| **NFR-07** Grenzen | Naam 63 tekens; 24 voorstellen; label 40 tekens; adres van een voorstel 2.048 tekens | `suggestions.test.ts` (24, 40); `packages/bonzaiwork-policy/test/personal-connections.test.ts` (63, voor de naam van een voorstel) |
| **NFR-08** Rechten | Wijzigen vraagt een server die schrijven toestaat en een gebruiker die mag meewerken. De desktop-app keurt de goedkeuringsvraag van de server vanzelf goed | `code` (OpenWork) |
| **NFR-09** Platformen | macOS, Windows en Linux **[NIET GEMETEN]** | Geen meting |
| **NFR-10** Toegankelijkheid | De schakelaar heet "<naam>: on" of "<naam>: off"; de tegel is verborgen voor schermlezers; de chips melden zich rustig (`aria-live="polite"`); een fout heeft de rol `alert` | `code` |
| **NFR-11** Ontwerp en taal | De schermen volgen het ontwerpsysteem en `DESIGN.md`. De app is Engels (`V3-2`). Het woord MCP staat niet in de app (`C3`) | `copy.test.ts` (geen MCP in de teksten van de app); de rest in review |

## 9. Kernbegrippen en toestanden

| Begrip | Wat het vasthoudt |
|---|---|
| Connectie | naam, soort (online of programma), doel, aan of uit, stand, fouttekst (alleen bij "Failed"), bereik (dit project, alle projecten, persoonlijk) |
| Bewaarde connectie | soort, adres of opdracht, aan of uit, en eventueel headers, aanmeldinstellingen of omgevingsvariabelen. In de runtime-opslag van de server, niet in de projectmap; ze gaat dus niet mee met Git of teamkennis |
| Voorgestelde connectie | naam, label, adres. Wordt niet als connectie bewaard |
| Aanmelding | bij de engine, per naam en adres, voor alle mappen |
| Lopende aanmelding | de connectie, en of de browser al open is. Alleen in het geheugen van de app |

**Van de engine naar de stand op de rij**

| Schakelaar | Wat de engine zegt | Stand | Kleur |
|---|---|---|---|
| uit | maakt niet uit | "Off" | neutraal |
| aan | verbonden | "Connected" | neutraal |
| aan | aanmelding nodig | "Sign-in required" | oranje |
| aan | registratie als client nodig | "Sign-in required" | oranje |
| aan | mislukt | "Failed" | rood |
| aan | iets anders, niets, of de app heeft het wachten op de engine opgegeven (FR-064) | "Connecting…" | pulserend |

**Overgangen**

| Van | Gebeurtenis | Naar |
|---|---|---|
| – | toevoegen | "Connecting…", daarna "Connected", "Sign-in required" of "Failed" |
| "Sign-in required" | aanmelding gelukt | "Connecting…", daarna "Connected" |
| "Sign-in required" | geannuleerd, verlopen of mislukt | blijft |
| "Failed" | "Retry", of de server probeert het zelf | "Connecting…", daarna de uitkomst |
| "Connected", "Connecting…" | schakelaar uit | "Off" |
| "Off" | schakelaar aan | "Connecting…", daarna de uitkomst |
| elke stand | "Delete" en bevestigen | weg |

**Toestanden van een aanmelding:** rust → starten (knoppen uit) → browser open (wachtvenster) → klaar, verlopen, mislukt
of afgebroken → rust.

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Aanmelden opent één keer de systeembrowser en meldt nooit af | `connections.test.tsx`, met een nagemaakte engine | Test aanwezig; voor deze specificatie niet opnieuw gedraaid |
| **SC-02** | Toevoegen, schakelen en verwijderen van een projectconnectie werken via de app op de echte server | Test van de live-backend | Niet gemeten: die test is er niet. `connections.e2e.ts` voegt er wel een toe via de route van de server en laat de AI haar gebruiken |
| **SC-03** | Bewerken bewaart headers, omgevingsvariabelen en aan of uit | Test van de live-backend | Niet gemeten: geen test |
| **SC-04** | Een voorstel van de build is met één klik toe te voegen, in de volgorde van de build | `personal-connections.test.tsx`, `suggestions.test.ts` | Test aanwezig; niet opnieuw gedraaid |
| **SC-05** | Een echte dienst is toe te voegen, aan te melden en te gebruiken | Handmatig met een echte dienst | Niet gemeten; er is geen vastlegging van |
| **SC-06** | Een verpakte app toont de lijst uit de bouwinstellingen | Handmatig met een verpakte app | Niet gemeten |
| **SC-07** | De chips herkennen een dienst en zwijgen bij algemene woorden | `session-model.test.ts` | Test aanwezig voor de herkenning, niet voor de chip |
| **SC-08** | Het werkt op macOS, Windows en Linux | Metingen per platform | Niet gemeten |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Een naam die OpenWork voor zichzelf houdt: `openwork-cloud`, of een naam die begint met `openwork-connect-`, `openwork-direct-` of `openwork-app-host-connect-` | De server weigert. De app heeft er geen eigen zin voor: "The local server refused this request (error 409)." |
| **RG-02** | De naam `capabilities` of `projects` | Voor een eigen projectconnectie mag het; als voorstel van de build niet |
| **RG-03** | De engine draait niet of antwoordt niet | Start de engine nog, dan wacht de lijst: een skelet, en "…" in het overzicht, hoogstens 120 seconden (FR-064). Heeft de app het starten opgegeven, of antwoordt de engine met een andere fout, dan toont de lijst wat de server bewaarde. Alles wat aan staat, toont dan "Connecting…" en de app blijft elke seconde vragen (BG-04; afgeleid) |
| **RG-04** | De connectie is bewaard, maar haar hulpmiddelen zijn niet klaar (ook: ze heeft nog een aanmelding nodig) | De server antwoordt met een fout nadat hij bewaard heeft. De app toont die niet; de rij toont de stand (FR-023) |
| **RG-05** | Verbinden duurt langer dan 30 seconden na een wijziging | Het verzoek van de app loopt af en ze zegt "The local server is not reachable. Check that Bonzai is still running.", terwijl de wijziging al bewaard kan zijn (afgeleid) |
| **RG-06** | Dezelfde naam staat in het configuratiebestand van de projectmap en in de runtime-opslag | De lijst toont alleen die uit de runtime-opslag. Staat de naam in het configuratiebestand voor alle projecten en in de runtime-opslag, dan staan er twee rijen (afgeleid). "Edit" op de eigen rij neemt dan de verkeerde als basis (BG-22) |
| **RG-07** | De gebruiker bewerkt een connectie uit het configuratiebestand van de projectmap | De server bewaart een eigen versie in de runtime-opslag, die voorgaat; het bestand verandert niet. Na "Delete" komt de versie uit het bestand terug in de lijst (afgeleid) |
| **RG-08** | Dezelfde connectie, met dezelfde naam en hetzelfde adres, wordt verwijderd en opnieuw toegevoegd | De aanmelding bij de engine kan nog gelden, want verwijderen meldt niet af (`personal-connections M-4`) |
| **RG-09** | Alle connecties verbinden nog | Het overzicht zegt "Off" (afgeleid) |
| **RG-10** | Een opdracht met enkele of ontsnapte aanhalingstekens | Die tellen niet als aanhalingsteken; de opdracht wordt op de spaties gesplitst (afgeleid). Een dubbel aanhalingsteken werkt alleen aan het begin van een deel: schrijf `"--map=a b"`, niet `--map="a b"`. Een leeg deel (`""`) weigert de server met "This connection is not valid. Check the address or command." |
| **RG-11** | Een ander adres bij dezelfde naam | De gebruiker moet zich mogelijk opnieuw aanmelden, want een aanmelding hoort bij naam en adres (`personal-connections M-5`) |
| **RG-12** | Een apparaat met alleen leesrecht | De instellingen zeggen "This device is read-only. Ask this computer’s administrator for access." De knoppen van projectconnecties blijven aan; de server weigert, met "This computer is read-only." |
| **RG-13** | De gebruiker zet een connectie uit terwijl een beurt loopt | Die beurt kan nog klaarkomen met de hulpmiddelen die ze had (`personal-connections BG-2`) |
| **RG-14** | Een oudere server die geen voorstellen kent | Geen voorstellen; het formulier opent direct |
| **RG-15** | De omgeving van een build zet de lijst ook | De waarde uit de omgeving gaat voor het bestand met bouwinstellingen. Bij het starten van de app gaat een al gezette, niet-lege variabele voor de ingebouwde lijst |
| **RG-16** | De demo **[DEMO]** | Acht vaste voorstellen op `mcp.example.test`; aanmelden is nagebootst en duurt 600 ms; een lokaal programma is meteen verbonden; "Connecting…" komt niet voor; een naam die al bestaat, wordt geweigerd met "Something with that name already exists." |
| **RG-17** | De gebruiker zet twee connecties snel na elkaar om, of klikt twee keer op "Retry" | De schakelaars en "Retry" gaan niet op slot terwijl een verzoek loopt, en een schakelaar springt pas om als de lijst opnieuw gelezen is. Lopen twee wijzigingen door elkaar, dan kan de ene de andere ongedaan maken (afgeleid) |
| **RG-18** | Een projectconnectie heet `drive`, `computer` of `my` | De naam mag. Roept de AI een hulpmiddel ervan los aan, dan noemt de stap de verkeerde zaak: "Worked with files in Drive" of "Worked on your computer" zonder de actie, en bij `my` het eerste woord van de actie als dienst (`my_list_issues` wordt "Used List: issues"). In een script gaat het bij `drive` en `computer` wel goed (afgeleid) |
| **RG-19** | De gebruiker sluit het venster met Escape terwijl een toevoeging of wijziging loopt | Het verzoek loopt door. Lukt het, dan komt de melding alsnog; mislukt het, dan ziet de gebruiker de fout niet (afgeleid) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Toevoegen met een naam die al in de runtime-opslag staat, vervangt die connectie zonder waarschuwing | Adres, headers en andere instellingen van de oude connectie zijn weg. Ook een voorstel kan dat doen: zolang de lijst nog niet geladen is, biedt het venster alle voorstellen aan. De demo weigert het wel, dus daar valt het niet op | Afgeleid uit de code. **[OPEN]** (OV-01) |
| **BG-02** | Connecties uit een configuratiebestand hebben bediening die niet werkt | De schakelaar en "Retry" geven een fout; "Delete" meldt succes terwijl de rij blijft staan | Afgeleid. **[OPEN]** (OV-02) |
| **BG-03** | Een lijst die niet op te halen is, ziet er in de sectie uit als een lege lijst; in het overzicht blijft "…" staan | De gebruiker denkt dat zijn connecties weg zijn | Afgeleid |
| **BG-04** | "Connecting…" heeft geen einde en geen uitleg | Blijft de engine weg, dan ziet de gebruiker niet wat er mis is | Afgeleid |
| **BG-05** | "Retry" is twee stappen | Mislukt de tweede, dan staat de connectie uit, terwijl de rij nog "Failed" kan tonen omdat de app de lijst dan niet opnieuw leest | Afgeleid |
| **BG-06** | De chip zegt bij een mislukte connectie "Sign in to …" | De gebruiker zoekt een aanmelding terwijl de dienst of het programma het probleem is | `ui-v3.md` beschrijft dezelfde stijl voor beide |
| **BG-07** | De hint en de fouten van het formulier zijn karig | Een leeg adres geeft alleen "Address"; de hint bij de naam noemt geen cijfers, terwijl die mogen | Gezien bij het lezen van de code |
| **BG-08** | Dezelfde dienst kan drie namen hebben | `exact-online` is "Exact Online" in de instellingen, "Exact-online" in de stappen en "Exact online" op de chip. `github` is "GitHub" in de instellingen en de stappen, en "Github" op de chip; `atlassian` is "Jira and Confluence" in de instellingen en "Atlassian" in de stappen; `calendar` heet in de stappen "Agenda", een Nederlands woord in een Engelse app | Gezien bij het lezen van de code (OV-04) |
| **BG-09** | De app kan niet afmelden | Uitzetten of verwijderen laat de aanmelding bij de engine staan | Gelaten voor persoonlijke connecties (`personal-connections OV-2`); voor projectconnecties niet besloten |
| **BG-10** | Een zelf getypt adres mag `http` zijn en inloggegevens bevatten | Verkeer kan onversleuteld gaan, en een geheim in het adres is leesbaar onder "Technical details" | Regels van OpenWork; niet strenger gemaakt |
| **BG-11** | Een lokaal programma draait met de rechten van de gebruiker | Een onbetrouwbare opdracht kan alles wat de gebruiker kan. Het venster waarschuwt daar niet voor | **[OPEN]** (OV-05) |
| **BG-12** | Headers, tokens en omgevingsvariabelen van een connectie zijn in de app niet in te vullen | Een dienst die een vaste sleutel in een header wil, is niet via het venster toe te voegen. Ook een lokaal programma dat een token uit een omgevingsvariabele leest, is zo niet te gebruiken. De instellingen noemen bij de persoonlijke variabelen wel "For example, tokens for connections", maar die variabelen bereiken de engine en haar programma's niet (zie [instellingen](../instellingen/spec.md) BG-03) | Niet gebouwd |
| **BG-13** | De knop heet "Sign in again", ook bij de eerste keer | Een nieuwe gebruiker kan denken dat hij al was aangemeld | Reden niet vastgelegd (OV-03) |
| **BG-14** | Een andere lijst met voorstellen vraagt een nieuwe build | De bouwer kan geen dienst toevoegen aan een app die al geïnstalleerd is | Gevolg van `uit-de-build` |
| **BG-15** | De controle of hulpmiddelen klaar zijn, is geschreven voor engine `2.0.26`, terwijl `2.2.6` is vastgezet | De server meldt vermoedelijk bij elke wijziging "nog niet klaar". De app verbergt dat (FR-023); een andere client ziet een fout | Afgeleid, niet nagebootst. Zie [engine-en-toegang](../engine-en-toegang/spec.md) |
| **BG-16** | "Retry" kan een connectie tijdelijk helemaal weghalen. De server onthoudt een herstart van een mislukte connectie 60 seconden, ook nadat ze is uitgezet. Bij een connectie die langer op "Failed" staat, herstart hij ongeveer elke minuut, dus die tijd loopt dan bijna altijd | Klikt de gebruiker binnen die tijd, dan verbindt de server niet meteen opnieuw. De rij toont "Connecting…" tot een volgende controle, terwijl de app "Started again" zegt | Afgeleid, niet nagebootst |
| **BG-17** | De chip ververst niet vanzelf terwijl een connectie verbindt | "<naam>…" kan blijven staan nadat de dienst verbonden is, tot de lijst om een andere reden opnieuw gelezen wordt | Afgeleid |
| **BG-18** | De raad bij een mislukte stap noemt de eerste dienst van de beurt, niet die van de stap zelf | Bij twee connecties, of bij een webpagina die 401 of 403 geeft, kan er een dienst staan die gewoon werkte | Afgeleid; zie ook [chat](../chat/spec.md) BG-09 |
| **BG-19** | De tekst "Use a connection" bestaat voor een vraag om toestemming, maar wordt voor een hulpmiddel van een connectie niet bereikt | De gebruiker leest "Perform an action" en ziet aan de soort niet dat het om een connectie gaat | Afgeleid; de naam van de actie is gemeten voor persoonlijke connecties (`personal-connections M-7`) |
| **BG-20** | BonzaiWork laat de AI hulpmiddelen van een connectie gebruiken zonder eerst te vragen | Verstuurt of wijzigt een hulpmiddel iets, dan gebeurt dat meteen. Alleen de connectie uitzetten of een eigen regel houdt het tegen | Zo gebouwd; reden niet vastgelegd (OV-12) |
| **BG-21** | Aanmeldingen bij connecties staan in de gegevensmap van de engine, die elke OpenCode op het apparaat deelt | Alleen de geschiedenis is gescheiden: een andere OpenCode op dit apparaat kan bij dezelfde aanmeldingen | Grens van de engine; zie [engine-en-toegang](../engine-en-toegang/spec.md) BG-18 |
| **BG-22** | Staat een naam in het configuratiebestand voor alle projecten én in de runtime-opslag, dan neemt "Edit" de versie uit het bestand als basis | Headers, omgevingsvariabelen en aan of uit van de eigen connectie gaan verloren; die uit het bestand komen ervoor in de plaats. Dat gaat tegen FR-024 in | Afgeleid |
| **BG-23** | Bij bewerken toont de app een opdracht als tekst en splitst ze die bij opslaan opnieuw. Die twee zijn niet elkaars omgekeerde | Een deel dat zelf een aanhalingsteken bevat, kan veranderen, en een leeg deel verdwijnt, ook als de gebruiker niets wijzigde | Afgeleid |
| **BG-24** **[VLAG UIT]** (`bonzaiworkRootChats`) | De server registreert connecties per map, en alle chats in de root van My agent delen één map. Welke connecties daar staan, hangt af van het project (of My agent zelf) waarvoor de server de root het eerst opende of het laatst bijwerkte | De connecties van een project kunnen in zijn eigen chat in de root ontbreken, of bruikbaar zijn in de chat van een ander project. De instellingen en de chips tonen dat niet: die lezen de lijst en de stand van de projectmap | Afgeleid uit de code **[NIET GEMETEN]**; zie [project-chat-root](../project-chat-root/spec.md) BG-8 |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `frontend-contract.md` §5.5 noemt de catalogus van connecties nog te bouwen | De voorstellen uit de build bestaan (FR-015, FR-040). Een grotere catalogus is er niet |
| K2 | Het ontwerp van de chip (`McpChip`) laat klikken om uit te zetten voor deze vraag, en direct naar de aanmeldpagina gaan | Niet gebouwd. De chip leidt naar de connecties van het project (FR-055, OV-06) |
| K3 | `ui-v3.md` zegt bij de chips dat de app een aanmelding nog niet zelf kan starten | De app kan het sinds `af7a139f` wel, vanuit de instellingen. De chip doet het nog niet |
| K4 | `ui-ux-overhaul.md` vraagt connecties met een logo; `DESIGN.md` `V5` ook | Er staan initialen (FR-006) |
| K5 | Een opmerking in de code zegt dat je een connectie voor alle projecten niet vanuit één project wijzigt | Alleen "Edit" ontbreekt; de schakelaar en "Delete" staan er wel (BG-02) |
| K6 | Vervallen: de specificatie van persoonlijke connecties is op 25 december 2026 bijgewerkt en noemt nu ook `nightly`, achter een vlag die uit staat | – |
| K7 | Opmerkingen in de code noemen `AC-9` bij de voorgestelde connecties | Het geval heet nu `AC-19` in [personal-connections](../personal-connections/spec.md) |
| K8 | De demo weigert een naam die al bestaat | De live-server vervangt de connectie (BG-01) |
| K9 | De hint bij de naam zegt "Lowercase letters and hyphens" | Cijfers mogen ook (FR-019) |
| K10 | `ui-v3.md` zegt dat een connectie uitzetten voor één vraag niet kan. `personal-connections M-6` mat later op engine 2.2.6 dat een weigering per sessie wel werkt, vanaf de volgende beurt, en weer op te heffen is | Niet gebouwd: de chip zet niets uit. Of ze dat moet doen, is open (OV-06) |

## 14. Open vragen

- **OV-01** **[OPEN]** Moet toevoegen met een naam die al bestaat geweigerd worden, zoals in de demo en bij persoonlijke
  connecties?
- **OV-02** **[OPEN]** Wat moet de app doen met connecties uit een configuratiebestand: verbergen, alleen tonen, of echt
  laten beheren? Een projectmap die iemand ontvangt, kan zo'n bestand bevatten.
- **OV-03** **[OPEN]** Moet de knop bij een eerste aanmelding "Sign in" heten?
- **OV-04** **[OPEN]** Moet een dienst overal dezelfde naam hebben, ook op de chip?
- **OV-05** **[OPEN]** Moet het venster waarschuwen dat een lokaal programma met de rechten van de gebruiker draait?
- **OV-06** **[OPEN]** Moet de chip direct een aanmelding starten, zoals het ontwerp wil? Moet ze een connectie voor één
  sessie kunnen uitzetten, nu de engine dat blijkt te kunnen (K10)? En wanneer komen er logo's?
- **OV-07** **[OPEN]** De besluiten over de voorstellen en over het bestand met bouwinstellingen staan op `voorlopig`.
  Worden ze definitief, en welke diensten komen er in de lijst van de eerste release?
- **OV-08** **[OPEN]** Wanneer biedt de app aan om een projectconnectie persoonlijk te maken? Zie
  `personal-connections OV-3`.
- **OV-09** Onduidelijk gebleven: laadt de engine zelf connecties uit een `opencode.json`, en welke stand krijgen die in de
  lijst? De server registreert alleen connecties uit de runtime-opslag.
- **OV-10** Onduidelijk gebleven: hoe lang een aanmelding bij de engine open blijft staan voordat ze verloopt.
- **OV-11** Onduidelijk gebleven: wat er gebeurt bij een dienst die eerst een registratie als client vraagt. De rij toont
  "Sign-in required"; of aanmelden dan kan, is niet vastgesteld.
- **OV-12** **[OPEN]** Moet BonzaiWork eerst toestemming vragen voor hulpmiddelen van een connectie die iets versturen of
  wijzigen (BG-20)?

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`functies/voorgestelde-connecties-komen-uit-de-build`](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) (voorlopig) | `kennisbank/voorgestelde-connecties-komen-uit-de-build` | D-2, D-5, FR-017, FR-040, FR-044 tot en met FR-046, FR-048, FR-049; OV-07 |
| [`platform/bouwinstellingen-in-een-bestand`](../../kennisbank/knowledge/besluiten/platform/bouwinstellingen-in-een-bestand.md) (voorlopig) | `kennisbank/bouwinstellingen-in-een-bestand` | FR-040, RG-15; OV-07 |
| [`functies/sessie-acties-op-de-engine`](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md) | `ui-v3/V3-9` | D-4, FR-031, FR-034, FR-053 |
| [`platform/ontwerpsysteem-leidend`](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) en [`ui-v3.md`](../../ui-v3.md) | `ui-v3/V3-1`, V3-13 | FR-056, NFR-11 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | `ui-v3/V3-2` | NFR-11 |
| [`functies/persoonlijke-connecties-staan-overal-aan`](../../kennisbank/knowledge/besluiten/functies/persoonlijke-connecties-staan-overal-aan.md) | `kennisbank/persoonlijke-connecties-staan-overal-aan` | FR-062; §4 |
| [personal-connections](../personal-connections/spec.md) | AC-13, AC-19, M-2, M-4, M-5, M-6, M-7 | FR-015, FR-016, FR-026, FR-039, FR-061; BG-19, K10 |
| [project-chat-root](../project-chat-root/spec.md) | BG-8 | FR-062 (de uitzondering); BG-24 |
| [`DESIGN.md`](../../../../DESIGN.md) | C3, C4, C6, T2, V5 | FR-006, FR-022, FR-030, FR-037, FR-058, FR-060, NFR-11 |
| [Harde eisen](../../kennisbank/knowledge/eisen/harde-eisen.md) | E7 | §4 (geen catalogus uit Den) |

Er zijn geen vervangen besluiten over dit onderwerp. De lijst van vijf diensten in de broncode was geen vastgelegd besluit;
ze is vervangen door `voorgestelde-connecties-komen-uit-de-build`.
