# De shell van de app: specificatie

Wat er om elke pagina heen staat en waarom: het venster, de zijbalk, de tabbladen, het opdrachtenpalet, de sneltoetsen,
de adressen en het thema. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd, zonder releaseschakelaar (V3-1). Zoeken in berichten vanuit het palet werkt alleen in de demo. De teller bij "Meetings" is overal leeg, ook in de demo, omdat opnames op slot staan. Een eigen weergave voor de telefoon, tabbladen die meegaan naar een ander apparaat en een echte controle van de verbinding zijn niet gebouwd. Wanneer dit in `nightly` kwam, is uit de gelezen (ondiepe) geschiedenis niet op te maken. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`ui-v3.md`](../../ui-v3.md) (leidend: V3-1, V3-2, V3-10 tot en met V3-15 en "Shell (stap 3)"); [`ui-v2.md`](../../ui-v2.md) (V2-1 tot en met V2-6 en "Opbouw van het venster"; de maten en teksten zijn achterhaald); [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) (alleen achtergrond bij adressen, sneltoetsen en breedtes); [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md); [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) (concept); `apps/bonzaiwork/README.md`; `DESIGN.md`; [`design-system/README.md`](../../design-system/README.md) |
| **Besluiten** | in de kennisbank, zie bijlage A |
| **Grenst aan** | [onboarding](../onboarding/spec.md) (wanneer de eerste start verschijnt en wat er staat), [sessies](../sessies/spec.md) (welke sessies in de lijsten staan, de pagina's "Sessions" en "New session", acties op een sessie), [chat](../chat/spec.md) (het sessiescherm), [projecten](../projecten/spec.md) (de projectpagina en haar tabs), [voor-jou](../voor-jou/spec.md), [taken](../taken/spec.md), [opnames](../opnames/spec.md), [routines](../routines/spec.md), [my-agent](../my-agent/spec.md) en [instellingen](../instellingen/spec.md) (de inhoud van die pagina's), [documentpaneel](../documentpaneel/spec.md) (een document in het adres), [feedback](../feedback/spec.md) (de feedbackdialoog), [engine-en-toegang](../engine-en-toegang/spec.md) (starten en falen van de engine), [litellm-en-keys](../litellm-en-keys/spec.md) (de Bonzai Key), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (venstermaat, systeemmenu, naam op macOS), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) (kleuren, toast, tooltip, woordkeuze), [teamkennis](../teamkennis/spec.md) (deelkaarten), [mobiele-app](../mobiele-app/spec.md) (weergave voor de telefoon, voorstel), [releaseschakelaars](../releaseschakelaars/spec.md) (de vlaggen), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (de demo) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit is een specificatie volgens spec-driven development. `spec.md` zegt wat het product doet en waarom, `plan.md` hoe
  het gebouwd is. Een volgende ronde begint hier: eerst de specificatie, dan het plan, dan de code.
- De specificatie beschrijft wat er nu is, niet wat er moet komen. Waar een document en de code verschillen, volgt ze de
  code en noemt ze het verschil in §13. Gedrag dat zwak of fout lijkt, staat er ook zoals het is, met een bekende grens
  (§12) of een open vraag (§14).
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont. `<naam>` en `<n>` zijn ingevulde
  waarden. Adressen staan in codeopmaak (`#/taken`).
- **mod** is ⌘ op een toetsenbord van Apple en Ctrl daarbuiten. `mod+shift+N` is dus ⌘⇧N of Ctrl+Shift+N.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` tegenspraak tussen bronnen, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`V3-11`, `V2-4`, `kennisbank/…`), een regel uit
  `DESIGN.md` zoals de code die noemt (`S6`, `P4`, `C6`), `overhaul` (`ui-ux-overhaul.md`), `ontwerpsysteem`
  (`docs/bonzaiwork/design-system/`), of `code` als alleen de code of een opmerking daarin het zegt.
- "Afgeleid" betekent: het volgt uit de code, maar geen test of document zegt het en het is niet nagespeeld. Voor deze
  specificatie is de app niet gestart en zijn er geen tests gedraaid.
- Merktekens in deze specificatie:
  - **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat;
  - **[DEMO]** werkt alleen in de demo;
  - **[OP SLOT]** zichtbaar, maar op slot of uitgeschakeld;
  - **[VOORSTEL]** niet gebouwd;
  - **[OPEN]** de eigenaar moet nog beslissen;
  - **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem.

## 1. In het kort

De shell is alles wat blijft staan als de gebruiker van pagina wisselt. Het venster heeft drie delen:

- **De vensterbalk** bovenaan. Daarin staan de open sessies als tabbladen, zoals in een browser, met "+" voor een nieuwe
  sessie, en de pil "Bonzai Gateway", die zegt of er een Bonzai Key is.
- **De zijbalk** links: zoeken en een nieuwe sessie, de vier vaste plekken ("For you", "Tasks", "Projects", "Meetings"),
  wat de gebruiker vastmaakte, de acht belangrijkste recente sessies, "Settings" en het gebruikersmenu.
- **De werkplek**: het witte vlak met de pagina.

Een tabblad is altijd een sessie, nooit een pagina. Een sessie openen geeft haar vanzelf een tabblad. Sluiten haalt alleen
het tabblad weg; de sessie blijft bewaard. Na een herstart staan de tabbladen er weer.

Alles is ook zonder muis te bereiken. `mod+K` opent het opdrachtenpalet: één zoekveld voor sessies, projecten, routines,
instellingen en acties. Past er niets, dan begint de getypte tekst een sessie. Voor wat vaak gebeurt, zijn er
sneltoetsen, die allemaal uit één tabel komen.

Elke pagina heeft een adres na `#`. De app houdt zelf bij waar de gebruiker was, voor terug en vooruit. In een smal venster
(onder 920 px) wordt de zijbalk een paneel achter een knop. Het thema volgt het systeem of de keuze van de gebruiker.

## 2. Waarom

**Het probleem.** De gebruiker laat de AI aan meerdere dingen tegelijk werken, in meerdere projecten. Hij moet zien
wat op hem wacht zonder alles te openen, snel wisselen tussen wat hij open heeft, en niets kwijtraken als hij iets sluit.
De eerste opzet had een projectlijst met de sessies per project in de zijbalk en een balk boven elke pagina. In v2 kregen
de sessies tabbladen bovenin en de projecten een eigen pagina (V2-3, V2-4). In v3 bleef die opbouw en kwam het uiterlijk uit het
ontwerpsysteem (V3-1).

**Voor wie.** Kenniswerkers die niet technisch zijn (V3-3).

**De principes waar de rest uit volgt**

1. **Een tabblad is een open sessie, geen archief.** Sluiten is opruimen, geen beslissing over het werk. Daarom archiveert
   het kruisje niets, en zegt de tooltip dat ook (V2-4).
2. **Eén actie heeft één plek.** Een knop, het palet en een sneltoets doen precies hetzelfde, en de toets staat overal
   hetzelfde omdat alles één tabel leest (`S6`).
3. **Wat wacht, stijgt.** Tellers en de volgorde in de zijbalk laten zien waar een sessie stilstaat tot de gebruiker
   iets doet (ontwerpsysteem, SessionStatus).
4. **Niets springt en niets verdwijnt stil.** Tijdens het laden staat de indeling er al. Een onbekend adres laat de
   zijbalk staan en zegt waar je heen kunt (`C6`).
5. **De app zegt niet meer dan ze weet.** De pil zegt dat er een key is, niet dat de verbinding werkt, want dat controleert
   ze niet (`P4`; V2-6).
6. **Focus is van de gebruiker.** De app verplaatst focus alleen als die nergens meer is. Losse toetsen zoals Enter horen
   bij de kaart met focus, nooit bij het venster: een toestemming mag niet per ongeluk gegeven worden (`S5`, `S6`, `T4`).

**Waarom eigen terug en vooruit.** Het venster van de desktop-app heeft geen browserknoppen (`overhaul`; `code`). Daarom
houdt de app zelf een lijst van bezochte adressen bij.

**Waarom adressen na `#`.** Dezelfde build draait op een webserver (de demo) en vanaf `file://` in de desktop-app. Daar
zou een gewoon pad na herladen niet werken (`code`).

**Waarom geen schakelaar.** `AGENTS.md` vraagt om zichtbare veranderingen achter een vlag te zetten. De eigenaar koos twee
keer voor een volledige vervanging zonder vlag (V2-1, daarna V3-1). Terug naar de oude vorm kan dus alleen met een andere
release.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Shell | – | `AppShell`, in documenten ook "schil" | Vensterbalk, zijbalk en werkplek samen |
| Vensterbalk | – | `TabBar`, `data-titlebar="tabs"`; oude naam: tabbalk | De balk van 50 px bovenaan het venster |
| Tabblad | "Open sessions" (de rij) | `SessionTab` | Een open sessie in de vensterbalk |
| Tab van een project | "Sessions", "Files", … | `ProjectTab` | Een onderdeel van een projectpagina; iets anders dan een tabblad |
| Zijbalk | "Sidebar" | `Sidebar` | De kolom links |
| Lade | "Sidebar" | `Sheet`, `drawer` | Dezelfde zijbalk als paneel over de pagina, in een smal venster |
| Werkplek | – | `data-content-card`, "workspace" in het ontwerpsysteem | Het witte vlak met de pagina |
| Balk van de pagina | "Where you are" (naam voor schermlezers) | `PageHeader`, testid `page-bar` | De balk van 52 px boven aan elke pagina |
| Opdrachtenpalet, palet | "Search" | `CommandPalette` | De dialoog met één zoekveld voor alles |
| Gebruikersmenu | "Your menu", "Menu for `<naam>`" | `UserMenu`, testid `help-menu` | Het menu onderaan de zijbalk |
| Pil | "Bonzai Gateway" | `GatewayPill`, testid `gateway-pill` | De stip met naam die zegt of er een Bonzai Key is |
| Statusteken | "Running", "Waiting for you", "Done", "Failed" | `SessionGlyph` | Het teken voor een sessie |
| Ongelezen | "Done" | `useUnread`, `ready` | Klaar geworden terwijl de sessie niet open was |
| Toetscombinatie | – | `chord` | Een sneltoets met mod |
| Adres | – | `Route`, hash | Wat na `#` in de link staat |
| Terugstapel | "Back", "Forward" | `watchRouteHistory` | De lijst van bezochte adressen |
| Open project | – | `routeProjectId` | Het project in het adres: van een projectpagina, van een sessie, en ook het gekozen project op `#/nieuw/<project>`. Pil, palet, New session en het laatst gebruikte project rekenen ermee; de zijbalk markeert op New session geen project |
| Projectwisselaar | "Switch project" | `ProjectSwitcher` | Het menu op de projectnaam |
| Fout bovenaan | – | `reportFailure`, `FailureNotice` | De melding boven aan de werkplek |
| Backend | – | `Backend` | De verbinding van de app met de server, of met de demo |

Woorden die meer dan één ding betekenen:

- **Tab** is in de code zowel een tabblad (sessie) als een tab van een project. Deze specificatie schrijft "tabblad" voor
  het eerste en "tab van een project" voor het tweede.
- **"Search"** opent het palet. De pagina "Sessions" heeft een eigen zoekveld.
- **"Done"** is het teken voor ongelezen. In "Session info" is het het woord voor een sessie in rust
  ([sessies](../sessies/spec.md)).
- **"Sessions"** is de pagina met alle sessies en de eerste tab van een project.
- **Pil** is de pil "Bonzai Gateway". De projectpil onder het invoerveld van een projectpagina (FR-107) is iets anders: de
  tweede projectwisselaar.
- **Venster** is altijd het venster van de app. Wat eroverheen opent, heet hier een dialoog.
- **"agent"** is als adres van de instellingen (`#/instellingen/agent`) de groep "For you and Tasks"; de groep "My agent"
  heeft het adres `breinen`.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De gebruiker wisselt met één klik of toets tussen de sessies die hij open heeft (V2-4).
- **D-2** Iets sluiten kost nooit werk (V2-4).
- **D-3** Wat op de gebruiker wacht, is te zien vanaf elke pagina (V2-3; ontwerpsysteem).
- **D-4** Elke plek en elke veelgebruikte actie is met het toetsenbord te bereiken (`S6`).
- **D-5** Het venster toont meteen zijn indeling, ook als de server traag is of niet antwoordt (`code`).
- **D-6** Oude links blijven werken (V2-1).

**Bewust niet gebouwd**

- **Knoppen voor zijbalk, terug en vooruit in de vensterbalk.** V2 had ze; v3 haalde ze weg en hield de sneltoetsen
  (`ui-v3.md`, "Shell (stap 3)"). De reden is niet vastgelegd.
- **Een vlag of een weg terug naar de oude vorm** (V3-1).
- **Een balk onderaan of een eigen weergave voor de telefoon.** Komt later, met een eigen ontwerp (V3-11) **[VOORSTEL]**.
- **Tabbladen op een ander apparaat.** Daar is een route per gebruiker voor nodig. De app doet niet alsof
  (`ontbrekende-server-routes.md`) **[VOORSTEL]**.
- **Een controle of LiteLLM bereikbaar is.** Daarvoor ontbreekt een route; de pil zegt alleen of er een key is
  (`ontbrekende-server-routes.md`) **[VOORSTEL]**.
- **Archiveren bij het sluiten van een tabblad.** Archiveren is een aparte actie in het sessiemenu (V2-4).
- **Sessies van My agent in de zijbalk.** Voorlopig besloten: in hetzelfde project draaien ook de automatische runs
  (`kennisbank/sessies-van-mijn-agent`; OV-01). In het palet zijn ze wel te vinden (FR-128).
- **Eigen vensterknoppen tekenen.** Het systeem tekent ze (V3-15).
- **De pagina "Design system" uit het prototype** (V3-4).
- **Een fout in een toast.** Die verdwijnt met de oplossing (`kennisbank/fouten-op-hun-plek`).
- **Een eigen animatie bij het openen van het palet.** Het gaat vaak open, en dan stoort beweging (`V6`; `code`).

## 5. Wie ermee te maken heeft

| Rol | Wat hij ermee doet |
|---|---|
| Gebruiker | Navigeert, opent en sluit tabbladen, zoekt, stelt het thema in |
| Gebruiker van een toetsenbord of schermlezer | Doet hetzelfde zonder muis; de shell geeft namen, focus en toetsen |
| De AI | Heeft geen hulpmiddelen in de shell. Haar sessies geven de tekens en tellers |
| De server | Levert status, projecten, sessies en wat er wacht. De shell heeft geen eigen opslag op de server |
| De engine | Levert de stand van sessies en van zichzelf ("ready", "starting", "failed") |
| Het venster van de desktop-app | Tekent de vensterknoppen, onthoudt maat en plek, en heeft een eigen systeemmenu ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)) |
| Bouwer van een build | Bepaalt met de vlaggen of tekens en tellers ook teamkennis meenemen ([releaseschakelaars](../releaseschakelaars/spec.md)) |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. P1 is de kern: zonder P1 is de app niet te gebruiken. Voor de zijbalk, het palet, het
gebruikersmenu, de pil, het thema, de focus en smalle vensters is geen automatische test gevonden; daar staat hoe het met
de hand te toetsen is, in de demo. In de demo staan teamkennis en eigen opslag online aan: de tab "Members" bestaat en
deelkaarten tellen mee. Met `?teamKnowledge=0&remotePersonalStorage=0&personalConnections=0` toont de demo de stand van de
eerste release.

### US-1 De app opent en laat meteen iets zien (P1)

Als gebruiker wil ik dat het venster direct zijn vorm heeft, zodat ik weet dat de app start en waar alles komt.

**Waarom P1.** Zonder start is er niets.
**Los te toetsen.** De demo openen met een vertraagde verbinding, in licht en donker. `gate.test.ts` toetst de poort naar
de eerste start.

1. **Gegeven** een gestart venster, **wanneer** er nog geen script draait, **dan** staat er al een skelet van vensterbalk,
   zijbalk en werkplek, in het juiste thema.
2. **Gegeven** dat skelet, **wanneer** de status, de projecten en de gegevens van My agent en teamkennis bekend zijn, **dan** komt de shell met de
   pagina van het adres in beeld. Zonder adres is dat "For you".
3. **Gegeven** een gebruiker zonder My agent of zonder eigen project, **wanneer** de app opent, **dan** staat de eerste
   start in beeld, zonder shell ([onboarding](../onboarding/spec.md)).
4. **Gegeven** een pagina die nog niet geladen is, **wanneer** de gebruiker haar opent, **dan** blijven vensterbalk en
   zijbalk staan en toont de werkplek een skelet in dezelfde kolom als de pagina, zodat de titel niet verspringt.

### US-2 Ergens heen via de zijbalk (P1)

Als gebruiker wil ik vanaf elke pagina naar de vaste plekken, mijn vastgemaakte dingen en mijn laatste sessies.

**Waarom P1.** Het is de hoofdweg door de app.
**Los te toetsen.** Met de hand in de demo, met vastgemaakte en niet vastgemaakte projecten en sessies.

1. **Gegeven** een willekeurige pagina, **wanneer** de gebruiker op "For you", "Tasks", "Projects" of "Meetings" klikt,
   **dan** opent die pagina en krijgt de rij een witte vulling.
2. **Gegeven** drie dingen die op For you wachten, **dan** staat er een amber "3" bij "For you", en hoort een schermlezer
   "For you, 3 items waiting for you".
3. **Gegeven** een vastgemaakt project en een vastgemaakte sessie, **dan** staan ze onder "Pinned", projecten eerst.
   Archiveert de gebruiker die sessie, **dan** verdwijnt ze daar.
4. **Gegeven** niets vastgemaakt, **dan** is er geen kop "Pinned".
5. **Gegeven** twaalf niet vastgemaakte sessies, **dan** staan er acht onder "Recent sessions" en opent "All" de pagina met alle sessies.
6. **Gegeven** nog geen sessie, **dan** staat er "Your sessions appear here".
7. **Gegeven** dat geen enkel project zijn sessies geeft, **dan** staat er "Could not load sessions".
8. **Gegeven** dat één project zijn sessies niet geeft, **dan** staan de andere er wel, met de link "Not all sessions
   loaded" naar de pagina met alle sessies.

### US-3 Sessies openhouden als tabbladen (P1)

Als gebruiker wil ik de sessies waar ik mee bezig ben naast elkaar openhouden en er zonder zorgen een sluiten.

**Waarom P1.** De gebruiker laat meer sessies tegelijk lopen; dit is hoe hij ertussen wisselt.
**Los te toetsen.** `tabs-model.test.ts` en `tab-sync.test.tsx`.

1. **Gegeven** een sessie zonder tabblad, **wanneer** de gebruiker haar opent, langs welke weg dan ook, **dan** komt er
   achteraan een tabblad met haar titel, en is dat het actieve.
2. **Gegeven** een sessie die al een tabblad heeft, **wanneer** hij haar opent, **dan** blijft het tabblad op zijn plek.
3. **Gegeven** een nieuwe sessie met het tabblad "New session", **wanneer** de engine haar een naam geeft, **dan** neemt het
   tabblad die naam over.
4. **Gegeven** drie tabbladen met het middelste open, **wanneer** hij dat sluit, **dan** opent het rechter; was het het
   laatste, dan het linker; was het het enige, dan de pagina van het project. De sessie blijft bewaard.
5. **Gegeven** een tabblad dat niet open is, **wanneer** hij dat sluit, **dan** blijft hij op de pagina waar hij was.
6. **Gegeven** open tabbladen, **wanneer** de app opnieuw start, **dan** staan ze er weer, in dezelfde volgorde.
7. **Gegeven** twintig tabbladen, **wanneer** hij een andere sessie opent, **dan** verdwijnt het meest linkse tabblad.
8. **Gegeven** een open sessie die elders verwijderd is, **dan** verdwijnt haar tabblad zodra de app alle sessies van het project
   gelezen heeft (FR-065), en blijft de pagina staan: het sessiescherm zegt "This session no longer exists". Verwijdert hij haar zelf in het sessiemenu, **dan** opent de buur.
9. **Gegeven** een open sessie waarvan hij het tabblad sloot zonder dat de pagina wisselde, **wanneer** de lijsten
   verversen, **dan** komt het tabblad niet vanzelf terug. Pas als hij opnieuw bij de sessie aankomt.
10. **Gegeven** een project dat gearchiveerd of verwijderd wordt, **dan** verdwijnen de tabbladen van dat project.

### US-4 Iets vinden of doen met het palet (P1)

Als gebruiker wil ik één plek waar ik typ wat ik zoek of wil, zonder te weten waar het staat.

**Waarom P1.** Zoeken bestaat in de zijbalk alleen als palet; er is geen andere zoekplek over alles heen.
**Los te toetsen.** Met de hand in de demo; geen eigen test gevonden.

1. **Gegeven** een willekeurige pagina, **wanneer** de gebruiker `mod+K` drukt of op "Search" klikt, **dan** opent het palet
   met een leeg veld en toont het wat wacht, wat loopt, recente sessies, projecten, routines en de hoofdacties.
2. **Gegeven** het open palet, **wanneer** hij "cafe" typt, **dan** vindt hij ook "Café".
3. **Gegeven** twee getypte woorden, **dan** blijven alleen regels over waar beide in staan: in de titel, de tweede regel, de
   projectnaam of de trefwoorden.
4. **Gegeven** resultaten, **wanneer** hij Enter drukt, **dan** opent de gekozen regel. Tijdens typen is dat de eerste.
5. **Gegeven** een gekozen routine, **wanneer** hij `mod+Enter` drukt, **dan** sluit het palet, start de routine en meldt de app
   "Started" met "Open session".
6. **Gegeven** een gekozen routine, **wanneer** het verzoek om te starten zelf mislukt, **dan** staat de fout bovenaan de werkplek.
   Antwoordt de server wel, maar mislukte de start daar, dan zegt de app toch "Started" ([routines](../routines/spec.md), RG-15).
7. **Gegeven** een tekst waar niets op past, **dan** staat onderaan "Start a session in `<project>`:" met die tekst. Enter in
   het veld doet niets; pas na pijl omlaag en Enter, of een klik, begint de sessie met die tekst als eerste bericht.
8. **Gegeven** een project zonder Bonzai Key of zonder model, **dan** staat die regel op slot met "No Bonzai Key"
   **[OP SLOT]**.
9. **Gegeven** de demo en een woord uit een bericht, **wanneer** hij het typt, **dan** staan treffers met een stukje tekst onder
   "In messages" **[DEMO]**.

### US-5 Teruggaan en een link volgen (P1)

Als gebruiker wil ik terug naar waar ik was, en wil ik dat een link in de app altijd ergens uitkomt.

**Waarom P1.** Het venster heeft geen browserknoppen.
**Los te toetsen.** `router.test.ts` en `router-history.test.ts`.

1. **Gegeven** dat de gebruiker van For you naar Tasks en dan naar een sessie ging, **wanneer** hij twee keer `mod+[` drukt,
   **dan** staat hij weer op For you. Met `mod+]` gaat hij vooruit.
2. **Gegeven** dat hij een stap terugging, **wanneer** hij een andere pagina opent, **dan** is er geen vooruit meer.
3. **Gegeven** dat hij een open tabblad sloot, **wanneer** hij één keer teruggaat, **dan** komt hij niet op dat gesloten tabblad
   uit. Een eerder bezoek aan dezelfde sessie, verder terug, blijft wel staan (BG-16).
4. **Gegeven** een adres dat niet bestaat, **dan** staat er "This page does not exist", "This link is no longer valid" en de
   knop "Go to For you". Vensterbalk en zijbalk blijven staan.
5. **Gegeven** een oud adres zoals `#/vandaag` of `#/p/<id>/instellingen/skills`, **dan** opent de pagina waar dat nu staat.

### US-6 Weten wat er mis is (P1)

Als gebruiker wil ik lezen wat er niet werkt en wat ik kan doen, op een plek die blijft staan.

**Waarom P1.** Zonder server of engine doet de app niets; dan moet ze dat zeggen.
**Los te toetsen.** `failure.test.tsx` voor de melding bovenaan; de rest met de hand door de server of engine te stoppen.

1. **Gegeven** een lokale server die niet antwoordt bij het openen, **dan** staat er "The local server is not responding", met
   één zin uitleg en "Retry".
2. **Gegeven** dat scherm, **wanneer** hij "Retry" kiest en de server antwoordt, **dan** verschijnt de app, zonder de pagina te
   herladen.
3. **Gegeven** een engine die nog start, **dan** staat boven de pagina "The AI service is starting. The first time takes a
   moment."
4. **Gegeven** een engine die niet start, **dan** staat daar in rood wat er is, met "Retry", en zegt het gebruikersmenu "AI service
   stopped · Retry".
5. **Gegeven** een actie die mislukt en geen eigen plek heeft, **dan** staat de fout bovenaan de werkplek tot de gebruiker haar
   sluit, haar oplossing kiest, een nieuwere fout komt of hij naar een andere pagina gaat.
6. **Gegeven** een fout die ontstaat terwijl de app naar een andere pagina gaat, **dan** blijft ze op die pagina staan.
7. **Gegeven** een app die al open is, **wanneer** het verversen van de status mislukt, **dan** vervangt "The local server is not
   responding" de hele shell, tot "Retry" een antwoord geeft (FR-127).

### US-7 Zien welke sessie mij nodig heeft (P2)

Als gebruiker wil ik aan de tabbladen en de zijbalk zien wat loopt, wacht, klaar is of mislukt is.

**Waarom P2.** For you toont het ook; dit bespaart een omweg.
**Los te toetsen.** Met de hand in de demo; geen test gevonden voor het bijhouden van "Done".

1. **Gegeven** een lopende sessie, **dan** draait er een boog voor haar titel, in de zijbalk en in haar tabblad.
2. **Gegeven** een sessie die een vraag stelt, **dan** staat er een uitroepteken in een cirkel en stijgt ze naar boven in "Recent
   sessions".
3. **Gegeven** een lopende sessie die niet open is, met de zijbalk in beeld, **wanneer** ze klaar is, **dan** krijgt ze een groene
   vink ("Done"), tot de gebruiker haar opent.
4. **Gegeven** een ingeklapte zijbalk of gesloten lade, **wanneer** een sessie klaar is, **dan** komt er geen vink (BG-01).
5. **Gegeven** teamkennis aan en een sessie in rust met een open deelkaart, **dan** telt ze als "Waiting for you"
   **[VLAG UIT]** (`bonzaiworkTeamKnowledge`). Met de vlag uit toont ze rust.

### US-8 Veel tabbladen beheren (P2)

Als gebruiker met veel open sessies wil ik ze ordenen en er een terugvinden die buiten beeld valt.

**Waarom P2.** Met een paar tabbladen is het niet nodig.
**Los te toetsen.** `tabs-model.test.ts` voor verplaatsen; de rest met de hand met twintig tabbladen in een smal venster.

1. **Gegeven** twee tabbladen, **wanneer** de gebruiker het ene op het andere sleept, **dan** komt het op die plek en blijft die
   volgorde bewaard.
2. **Gegeven** een tabblad met focus, **wanneer** hij Alt+Shift+pijl rechts drukt, **dan** schuift het één plek op en houdt het de
   focus.
3. **Gegeven** meer tabbladen dan er passen, **dan** vervaagt de rand waar er meer zijn, scrolt het muiswiel de rij opzij, en opent
   de knop "All open tabs (`<n>`)" een menu met alle tabbladen.
4. **Gegeven** een muis met een middelste knop, **wanneer** hij daarmee op een tabblad klikt, **dan** sluit het.

### US-9 Werken met sneltoetsen (P2)

Als gebruiker die veel typt, wil ik niet naar de muis hoeven.

**Waarom P2.** Alles kan ook met de muis; terug, vooruit en de zijbalk inklappen hebben geen knop en lopen met de muis via het
palet.
**Los te toetsen.** `shortcuts.test.ts` voor herkennen en tonen.

1. **Gegeven** een pagina, **wanneer** de gebruiker een sneltoets uit de tabel (§7 J) drukt, **dan** gebeurt hetzelfde als met de
   knop of de regel in het palet.
2. **Gegeven** focus in een dialoog, menu of lijst, **wanneer** hij `mod+N` drukt, **dan** gebeurt er niets.
3. **Gegeven** focus in een tekstveld, **wanneer** hij `mod+K` drukt, **dan** opent het palet.
4. **Gegeven** een vergeten toets, **wanneer** hij `mod+shift+/` drukt of "Keyboard shortcuts" kiest, **dan** opent het overzicht
   met alle toetsen, zoals ze op zijn toetsenbord heten.
5. **Gegeven** de demo in een browser, **dan** staan "Close tab", "Next tab" en "Previous tab" niet in het overzicht, omdat de
   browser die toetsen zelf gebruikt.

### US-10 Werken in een smal venster (P2)

Als gebruiker wil ik de app naast een ander venster kunnen zetten.

**Waarom P2.** Het gewone venster is 1180 px breed, ruim boven de grens.
**Los te toetsen.** Met de hand: het venster smaller en breder maken rond 920 en 640 px.

1. **Gegeven** een venster smaller dan 920 px, **dan** is de zijbalk weg en staat links in de vensterbalk de knop "Open sidebar".
2. **Gegeven** dat venster, **wanneer** hij die knop kiest, **dan** schuift de zijbalk van links over de pagina.
3. **Gegeven** een open lade, **wanneer** hij een andere plek kiest, Esc drukt, ernaast klikt of het venster over de grens van
   920 px trekt, **dan** sluit de lade.
4. **Gegeven** een venster smaller dan 640 px, **dan** loopt de werkplek tot de rand, zonder hoeken en rand.

### US-11 Van project wisselen (P2)

Als gebruiker wil ik vanaf een projectpagina naar een ander project zonder langs de lijst te gaan.

**Waarom P2.** De zijbalk en "Projects" kunnen het ook.
**Los te toetsen.** `project-home.test.tsx` toetst dat de twee wisselaars niet samen openen.

1. **Gegeven** een projectpagina, **wanneer** de gebruiker op de projectnaam klikt of `mod+shift+P` drukt, **dan** opent een menu
   met dit project (met vinkje), de andere projecten met hun stand, "All projects" en "New project".
2. **Gegeven** een sessie of een pagina buiten een project, **wanneer** hij `mod+shift+P` drukt, **dan** opent het palet.
3. **Gegeven** drie vastgemaakte projecten, **wanneer** hij `mod+2` drukt, **dan** opent het tweede op naam.

### US-12 Persoonlijke plekken en hulp vinden (P2)

Als gebruiker wil ik bij My agent, mijn routines, hulp en de versies van de app.

**Waarom P2.** Het zijn plekken die hij minder vaak nodig heeft; daarom staan ze in een menu.
**Los te toetsen.** De smoketest van de verpakte app opent dit menu; verder met de hand.

1. **Gegeven** de zijbalk, **wanneer** hij onderaan op zijn rij klikt, **dan** opent een menu met "My agent", "Routines",
   "Keyboard shortcuts", "Send feedback", "About Bonzai", de versies en de stand van de AI service.
2. **Gegeven** twee routines die aandacht nodig hebben, **dan** heet de regel "Routines (2 need attention)".
3. **Gegeven** de eerste release, **dan** heet de rij "You" met een persoonicoon, want de app kent geen naam.

### US-13 Zien of er een Bonzai Key is (P2)

Als gebruiker wil ik weten of ik kan werken, en waar ik het regel als dat niet zo is.

**Waarom P2.** Zonder key zegt ook elke composer dat er een nodig is.
**Los te toetsen.** Met de hand in de demo, met en zonder key.

1. **Gegeven** een key, **dan** is de stip van "Bonzai Gateway" groen en zegt de tooltip "Bonzai Key connected".
2. **Gegeven** geen key, **dan** is de stip amber, staat er "No Bonzai Key" bij, en brengt een klik hem naar "Access".
3. **Gegeven** Windows of Linux, **dan** staat de pil links, omdat het systeem rechts zijn vensterknoppen tekent.

### US-14 De app volgen met een schermlezer of toetsenbord (P2)

Als gebruiker zonder muis of zonder zicht wil ik weten waar ik ben en overal bij kunnen.

**Waarom P2.** De app is zonder dit te gebruiken door de meeste mensen, maar niet door iedereen.
**Los te toetsen.** Met de hand, met een schermlezer. Dat is niet gedaan **[NIET GEMETEN]**.

1. **Gegeven** een routewissel waarna niets focus heeft, **dan** gaat de focus naar de titel van de pagina.
2. **Gegeven** een pagina die zelf focus zet, bijvoorbeeld in de composer, **dan** blijft die staan.
3. **Gegeven** een rij tabbladen, **dan** heet elk kruisje "Close `<titel>`", niet steeds hetzelfde.

### US-15 Licht of donker (P3)

Als gebruiker wil ik dat de app bij mijn systeem past, of juist niet.

**Waarom P3.** Zonder keuze volgt de app het systeem al.
**Los te toetsen.** Met de hand; geen test gevonden.

1. **Gegeven** geen keuze, **wanneer** het systeem van licht naar donker gaat, **dan** gaat de app meteen mee.
2. **Gegeven** "Dark" bij Settings › Appearance, **dan** blijft de app donker, ook na een herstart, op dit apparaat.

## 7. Functionele eisen

### A. Opstarten en laden

- **FR-001** Voordat er een script draait, toont het venster een stil beeld van vensterbalk, zijbalk en werkplek, voor
  schermlezers "Connecting to Bonzai". Reden: het venster is nooit leeg en verandert niet zichtbaar als de app het
  overneemt (`code`; zie BG-05).
- **FR-002** Het thema staat vast vóór dat eerste beeld, zodat een donker venster niet eerst wit opflitst (`code`; de reden is
  afgeleid).
- **FR-003** De app start in deze volgorde: fouten gaan bijhouden voor feedback, de naam op macOS zetten, het thema toepassen en
  het systeemthema volgen, de terugstapel starten, verbinding maken met de backend, en dan pas tekenen (`code`).
- **FR-004** Op macOS vraagt de app het venster om "Bonzai" te heten, bij de start en nog eens als de verbinding er is of mislukte.
  Reden: het venster noemt zich bij het starten "OpenWork" (`code`; V3-14; verder in
  [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **FR-005** In de desktop-app praat de app met de lokale server; in een gewone browser draait de demo. Alleen een ontwikkelbuild kan
  ook in de browser met een server praten, met `?server=…&token=…` (`code`;
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **FR-006** De app toont het skelet tot de status en de projecten bekend zijn, en ook de gegevens van My agent en teamkennis
  als de server die kent (`code`).
- **FR-007** Is de status niet op te halen, dan toont de app het merk, "The local server is not responding", één zin met de oorzaak (bij een
  netwerkfout "The local server is not reachable. Check that Bonzai is still running.") en "Retry". "Retry" vraagt de status
  opnieuw op en herlaadt de pagina niet (`C6`; `code`).
- **FR-127** Dit geldt ook als de app al open is. De app leest een status die ouder is dan 30 seconden opnieuw als het venster naar voren
  komt of als er een onderdeel in beeld komt dat de status gebruikt. Mislukt dat, ook bij de ene herhaling, dan vervangt het
  foutscherm de hele shell. Na "Retry" en een antwoord komt de shell terug op hetzelfde adres (`code`, afgeleid; BG-19).
- **FR-008** Mislukt alleen de lijst van projecten, of die van My agent en teamkennis, dan komt de shell gewoon in beeld. Reden: een haperende lijst mag
  niemand terugsturen naar de eerste start (`code`, getest).
- **FR-009** Kan de verbinding met de backend helemaal niet gemaakt worden, dan staat in het venster alleen de tekst van de fout
  (`code`; zie BG-06).
- **FR-010** Zonder key in de stand met één key per gebruiker gaat elk adres naar `#/welkom`. Zonder My agent of zonder ander project
  gaan alleen de pagina's buiten een project daarheen. De regels staan in [onboarding](../onboarding/spec.md) (`code`).
- **FR-011** Wie vanaf een projectadres naar `#/welkom` ging, komt daar terug als de poort opengaat zonder dat het
  welkomformulier een nieuw project opende. Was er geen projectadres, dan komt hij op For you. Rondt de gebruiker het formulier af, dan
  opent het nieuwe project, ook als hij van een ander projectadres kwam. Al deze stappen vervangen het adres, zodat terug niet naar de
  eerste start gaat (`code`; [onboarding](../onboarding/spec.md), FR-014 en FR-048).
- **FR-012** Elke pagina behalve For you laadt bij het eerste bezoek. Intussen blijft de shell staan en toont de werkplek een
  skelet in de kolom van de pagina (`code`).
- **FR-013** De projectpagina laadt eerder: meteen als het adres met `#/p/` begint, anders zodra de gebruiker een link naar een
  project aanwijst, aanraakt of focus geeft, en anders na 10 seconden, als de app niets te doen heeft. Reden: een project openen
  is bijna altijd de volgende stap (`code`).
- **FR-014** De titel van het venster is "`<titel van de pagina>` · Bonzai", en "Bonzai" zolang er geen titel is. Op een projectpagina
  is dat "`<tab>` · `<project>` · Bonzai" (`code`).

### B. Adressen

- **FR-015** Elke pagina heeft een adres na `#`, zodat dezelfde build op een webserver en vanaf `file://` werkt (`code`).
- **FR-016** Deze adressen bestaan (V2-1; `code`, getest):

| Adres | Pagina |
|---|---|
| `#/`, ook `#/vandaag` en `#/voor-jou` | "For you" |
| `#/taken` | "Tasks" |
| `#/opnames`, `#/opnames/<id>` | "Meetings"; één opname |
| `#/sessies` | "Sessions": alle sessies |
| `#/nieuw`, `#/nieuw/<project>` | "New session", eventueel met een project gekozen |
| `#/projecten` | "Projects" |
| `#/routines`, `#/routines/<id>` | "Routines"; één routine |
| `#/brein` | "My agent" |
| `#/instellingen`, `#/instellingen/<groep>` | "Settings"; zonder groep opent "Access"; groepen `toegang`, `weergave`, `agent`, `breinen`, `alle`, `technisch` |
| `#/welkom` | de eerste start |
| `#/p/<project>` | de pagina van een project, tab "Sessions" |
| `#/p/<project>/c/<sessie>` | een sessie |
| `#/p/<project>/opnames`, `/bestanden`, `/updates`, `/leden`, `/links` | de tabs "Meetings", "Files", "Updates", "Members", "Links" |
| `#/p/<project>/routines`, `/routines/<id>` | routines van het project, in de tab "Updates" |
| `#/p/<project>/instellingen`, `/instellingen/<groep>` | de tab "Settings"; groepen `project`, `agent`, `toegang`, `brein`, `technisch` |
| `#/p/<project>/brein` | dezelfde tab, groep `brein` |

- **FR-017** De adressen zijn Nederlands en veranderden niet mee toen de app Engels werd: in adressen blijven de oude namen (V3-2,
  "Woorden"). `#/sessions`, `#/new` en `#/gesprekken` bestaan niet.
- **FR-018** De groepen van de instellingen heten in de app "Access" (`toegang`), "Appearance" (`weergave`), "For you and Tasks"
  (`agent`), "My agent" (`breinen`), "For all projects" (`alle`; in de regel van het palet "All projects") en "Technical"
  (`technisch`) (`code`).
- **FR-019** De tab "Members" bestaat alleen met teamkennis aan **[VLAG UIT]** (`bonzaiworkTeamKnowledge`). Met de vlag uit staat de tab er
  niet en toont `/leden` de tab "Sessions". Het project My agent heeft nooit de tabs "Members" en "Links"; die adressen tonen daar
  ook "Sessions" (OV-01 van teamkennis; `code`; [projecten](../projecten/spec.md)).
- **FR-020** Oude adressen van projectinstellingen blijven werken onder `#/p/<project>/instellingen/`: `general` gaat naar
  `project`; `instructions`, `skills` en `commands` naar `agent`; `key`, `connections` en `permissions` naar `toegang`; `activity` naar
  `technisch`; `brain` naar `brein`; `files` naar de tab "Files". Een oud adres opent de groep
  waar de inhoud nu staat, bovenaan; de app schuift niet door naar een regel (V2-1; `code`; de adressen zijn getest;
  [instellingen](../instellingen/spec.md), FR-004 en FR-005).
- **FR-021** Een onbekende groep opent bij een project de groep `project`, en bij de app-instellingen de groep "Access" (`toegang`), net als
  `#/instellingen` zonder groep (`code`).
- **FR-022** Een adres met een onbekend eerste deel, `#/p` zonder project, een onbekend deel na `#/p/<project>/` en `#/p/<project>/c` zonder
  sessie tonen "This page does not exist", "This link is no longer valid" en "Go to For you". Vensterbalk en zijbalk blijven staan
  (`C6`). Extra delen achter een bekend adres en dubbele schuine strepen tellen niet mee: `#/taken/iets` opent "Tasks" (`code`).
- **FR-023** Een goed adres van een project dat niet meer bestaat, is geen onbekende pagina: de projectpagina zegt het zelf
  (`code`; [projecten](../projecten/spec.md)).
- **FR-024** Wat na `?` staat, bepaalt niet welke pagina opent. `?bestand=<pad>` hoort bij
  [documentpaneel](../documentpaneel/spec.md) (`code`).
- **FR-025** Namen in een adres worden gecodeerd en weer gelezen, ook met een schuine streep of spatie. Een kapotte codering wordt gelezen
  zoals ze er staat (`code`, getest).

### C. Terug en vooruit

- **FR-026** De app onthoudt de laatste 100 adressen, alleen zolang ze draait. Reden: het venster heeft geen browserknoppen (`overhaul`,
  `code`; waarom 100 is niet vastgelegd).
- **FR-027** Terug en vooruit gaan met `mod+[` en `mod+]`, en met "Back" en "Forward" in het palet. Die regels staan er alleen als er
  iets is om naartoe te gaan. In de vensterbalk staan geen knoppen (`ui-v3.md`, stap 3).
- **FR-028** Een nieuwe pagina openen na teruggaan wist wat vooruit lag (`code`).
- **FR-029** Opent de gebruiker precies het adres dat in de stapel ernaast ligt, dan telt dat als teruggaan of vooruitgaan. Twee dezelfde
  adressen staan nooit naast elkaar (`code`).
- **FR-030** Een stap die een pagina vervangt (een tabblad sluiten, een sessie verwijderen, de poort naar de eerste start) neemt in de
  terugstapel de plek van de huidige pagina in (`code`, getest). Eerdere bezoeken aan hetzelfde adres blijven in de stapel: wie ver
  genoeg teruggaat, kan alsnog op een gesloten of verwijderde sessie uitkomen. Een gesloten sessie krijgt dan weer een tabblad
  (`code`, afgeleid; BG-16).
- **FR-031** Navigeren naar het adres waar hij al is, doet niets (`code`).

### D. Het venster

- **FR-032** Bovenaan staat de vensterbalk van 50 px, links de zijbalk van 240 px, en daarnaast de werkplek: wit, met hoeken van 16 px en
  een dunne rand, op een steenkleurige ondergrond (ontwerpsysteem; `ui-v3.md`, stap 3).
- **FR-033** Vanaf 640 px heeft de werkplek 12 px ruimte rechts en onder, en ook links als er geen zijbalk staat. Daaronder loopt hij tot de
  rand (ontwerpsysteem; `code`).
- **FR-034** Vanaf 920 px is de zijbalk een kolom. Daaronder is hij een lade van links, zo breed als de zijbalk maar hoogstens 88% van het
  venster, achter de knop "Open sidebar" (V3-11).
- **FR-035** Een andere pagina openen of de grens van 920 px passeren sluit de lade en een open projectwisselaar. Reden: een lade die open
  bleef, mag na een maatwissel niet vanzelf terugkomen (`code`). Ook Esc, een klik naast de lade, en het openen van New session, een
  nieuw project, feedback of het overzicht van sneltoetsen sluiten de lade. Het palet openen sluit haar niet (`code`).
  Kiest de gebruiker in de lade de pagina die al open is, dan verandert het adres niet en blijft de lade staan (`code`, afgeleid).
- **FR-036** Vanaf 920 px klapt `mod+/` de zijbalk in en uit. Het apparaat onthoudt dat. Onder 920 px opent dezelfde toets de lade; dat
  wordt niet onthouden (`code`). De code wil haar er ook mee sluiten, maar met de focus in de lade doet de toetscombinatie niets, omdat de
  lade een dialoog is (FR-102; afgeleid; BG-18). Sluiten gaat met Esc of een klik ernaast.
- **FR-037** In de desktop-app versleept de lege ruimte in de vensterbalk het venster. Links en knoppen erin blijven klikbaar (`code`).
- **FR-038** De app tekent zelf geen vensterknoppen (V3-15). Ze houdt er ruimte voor vrij: 84 px links op macOS, behalve in volledig
  scherm, en 148 px rechts op Windows en Linux **[NIET GEMETEN]** op Windows.
- **FR-039** In de werkplek staan van boven naar beneden: de melding over de engine, de fout bovenaan, en de pagina (`code`).
- **FR-040** Elke pagina begint met een balk van 52 px, die bij scrollen blijft staan, met waar de gebruiker is en de acties van de pagina.
  Daaronder staat de titel van 30 px. De pagina's buiten een project hebben dezelfde kolom van hoogstens 1024 px, zodat titels op
  dezelfde plek beginnen. Uitzondering: de pagina van één opname heeft een kolom van hoogstens 832 px, ook met het slot (`code`; reden
  niet vastgelegd). Een sessie heeft alleen de balk, met haar naam erin ([chat](../chat/spec.md))
  (`kennisbank/kop-van-elke-pagina`; `code`).

### E. De zijbalk

- **FR-041** Bovenaan staan het merk met "Bonzai" (een link naar For you, naam "Bonzai, go to For you"), "Search" en "New session". De tooltip bij
  zoeken is "Search projects, sessions and actions" (V2-3).
- **FR-042** In de demo staat naast het merk "Demo", met "Sample data in this browser. Nothing is sent to a server." (`code`) **[DEMO]**
- **FR-043** "New session" in de zijbalk, "+" in de vensterbalk, `mod+N` en de regel in het palet openen dezelfde pagina "New session",
  met het open project gekozen als er een is (`S6`). Op die pagina is de knop in de zijbalk ingedrukt (`code`).
- **FR-044** Daaronder staan "For you", "Tasks", "Projects" en "Meetings" (V2-3). De open plek is wit gevuld. Bij een open opname blijft
  "Meetings" gemarkeerd.
- **FR-045** "For you" telt wat op die pagina wacht, precies zoals de titel daar: beslissingen, plus de kaarten van de agent als die aan
  staat, zonder wat net beantwoord is en zonder projecten die niet in de lijst staan (V2-3; `code`; zie
  [voor-jou](../voor-jou/spec.md)).
- **FR-046** "Tasks" telt de eigen taken voor vandaag en te laat. Staat de agent uit, dan is er geen teller (`code`; [taken](../taken/spec.md)).
- **FR-047** "Meetings" telt opnames waarvan het verslag klaar is en nog niet bekeken **[OP SLOT]**. Opnames staan in de echte app
  én in de demo op slot, dus er is nu nooit een teller (V2-6; `code`; [opnames](../opnames/spec.md)).
- **FR-048** Een teller is een klein amber vakje; bij nul staat er niets. Schermlezers horen de hele zin: "For you, `<n>` items waiting for
  you" (bij 1 "item"), "Tasks, `<n>` due today or late", "Meetings, `<n>` to review" (`code`).
- **FR-049** "Pinned" toont eerst vastgemaakte projecten, op naam, en dan vastgemaakte sessies, de laatst gewijzigde eerst. Zonder iets
  vastgemaakt staat de kop er niet (V2-3). Een schermlezer hoort ", pinned" achter een vastgemaakte sessie (`code`).
  Een gearchiveerde sessie staat er niet, ook niet als ze vastgemaakt is. Ze blijft wel vastgemaakt en komt terug als ze uit het
  archief gaat (`code`).
- **FR-050** "Recent sessions" toont hoogstens 8 sessies, zonder de vastgemaakte (die staan onder "Pinned") en de gearchiveerde: eerst wat
  wacht, dan wat loopt, dan de rest, telkens de nieuwste eerst. Mislukt en "Done" horen bij de rest en stijgen niet. Welke sessies
  verder meedoen, staat in [sessies](../sessies/spec.md) (`kennisbank/zijbalk-voor-jou`; ontwerpsysteem; `code`).
- **FR-051** "All" opent de pagina met alle sessies en is daar gemarkeerd. Tijdens het laden staan er drie grijze regels. Leeg: "Your
  sessions appear here". Mislukt: "Could not load sessions". Mislukt een deel van de projecten: de rest, met de link "Not all sessions
  loaded" (`code`).
- **FR-052** Een vastgemaakt project heeft rechts het teken van zijn stand: wacht, mislukt of loopt. Zonder key of in rust staat er niets
  (`code`).
- **FR-053** Op een pagina van een vastgemaakt project is de rij van dat project gemarkeerd; in een sessie ervan de rij van de sessie, als
  die in de lijst staat (`code`).
- **FR-054** Onderaan staan "Settings" en het gebruikersmenu, die niet meescrollen. De lijst erboven vervaagt aan de onderkant, zodat te zien is
  dat er meer staat (`code`).
- **FR-055** Een rij is 34 px hoog, en 44 px op een aanraakscherm (ontwerpsysteem; `code`).

### F. De vensterbalk en de tabbladen

- **FR-056** Een tabblad is een open sessie. Pagina's krijgen er geen (V2-4).
- **FR-057** De open sessie heeft altijd een tabblad, langs welke weg ze ook geopend is, behalve als de gebruiker het sloot terwijl ze open
  stond (`code`, getest).
- **FR-058** Een nieuw tabblad komt achteraan. Openen verplaatst een bestaand tabblad nooit (V2-4; getest).
- **FR-059** Het tabblad toont de naam van de sessie en volgt die, ook als de sessie niet open is, voor zover ze in de lijst van de zijbalk zit
  (niet voor sessies van My agent en oude, niet vastgemaakte sessies, zie BG-02 en BG-03). Zolang er geen naam is, staat er "New
  session" (`code`).
- **FR-060** Er zijn hoogstens 20 tabbladen. Bij het 21e valt het meest linkse andere weg, zonder melding (`code`, getest; geen besluit of
  reden voor het aantal gevonden).
- **FR-061** Een tabblad sluit met het kruisje, een klik met de middelste muisknop, `mod+shift+W` of "Close tab" in het palet; de laatste twee
  voor de open sessie. De sessie blijft bewaard en wordt niet gearchiveerd (V2-4). Het sessiescherm van een sessie die er niet meer is, heeft
  ook een knop "Close tab" als ze nog een tabblad heeft (`code`; [chat](../chat/spec.md)).
- **FR-062** Het kruisje heet "Close `<titel>`" en zegt "Close only the tab: the session stays saved" (`code`).
- **FR-063** Was het de open sessie, dan opent het tabblad rechts ernaast, anders het linker, anders de pagina van het project. Een ander
  tabblad sluiten verandert de pagina niet (V2-4; getest).
- **FR-064** Een gesloten tabblad komt niet terug door een verversing. Het komt terug als de gebruiker opnieuw bij de sessie aankomt
  (`code`, getest).
- **FR-065** Wat er met het tabblad van een verwijderde sessie gebeurt, hangt af van waar ze verwijderd is (V2-4; `code`;
  [sessies](../sessies/spec.md)):
  - door de gebruiker in het sessiemenu: het tabblad verdwijnt, en was de sessie open, dan opent de buur (FR-063);
  - elders, terwijl ze open is: het tabblad verdwijnt zodra de app alle sessies van het project gelezen heeft, en de pagina wisselt
    niet. Zijn er oudere bladzijden met sessies, dan leest het sessiescherm die eerst vanzelf, hoogstens 20 bladzijden van 60. Daarna
    zegt het dat ze er niet meer is. Is er na 20 bladzijden nog meer, of mislukt het lezen, dan blijft het tabblad staan; mislukt het,
    dan zegt het scherm "Could not load this project's sessions" (`code`, afgeleid; [sessies](../sessies/spec.md));
  - elders, terwijl ze niet open is: het tabblad blijft staan tot de gebruiker haar opent (afgeleid; BG-17).

  Archiveren van een sessie laat het tabblad staan.
- **FR-066** Ontbrak een geopende sessie bij aankomst al in de volledige lijst van haar project, dan leest de app die lijst eerst één keer
  opnieuw. Pas als ze er dan nog niet in staat, verdwijnt het tabblad. Reden: de lijst kan ouder zijn dan de sessie, zoals bij een
  run van een routine (`code`, getest). Een lijst die pas na de aankomst volledig geladen is, telt meteen (`code`, afgeleid).
- **FR-067** Tabbladen van een verwijderd of gearchiveerd project verdwijnen vanzelf (`code`).
- **FR-068** Tabbladen en hun volgorde blijven bewaard op dit apparaat en staan er na een herstart weer. Ze gaan niet mee naar een ander
  apparaat (V2-4).
- **FR-069** Een tabblad is 34 px hoog en 96 tot 210 px breed, met statusteken, titel en kruisje. Het actieve is wit, en
  zijn teken is in rust blauw, net als dat van de open sessie in de zijbalk. Een lange titel vervaagt aan
  het eind in plaats van met puntjes te eindigen, en staat met het woord van de status in de tooltip (`code`; zie K7).
- **FR-070** Het kruisje staat op het actieve tabblad, en op een ander bij aanwijzen of focus. Op een aanraakscherm staat het er altijd en is het
  32 px groot (ontwerpsysteem; `code`).
- **FR-071** De gebruiker ordent tabbladen door te slepen, met Alt+Shift+pijl links of rechts op een tabblad met focus, of met "Move tab left"
  en "Move tab right" in het palet. Reden: wie niet kan slepen, moet het ook kunnen (WCAG 2.5.7). In een schrift van rechts naar links
  keren de pijlen mee (`code`).
- **FR-072** Passen ze niet, dan scrolt de rij opzij, ook met het muiswiel, vervaagt de kant waar meer staat, en verschijnt "All open tabs
  (`<n>`)" met de hele lijst. Het actieve tabblad scrolt vanzelf in beeld (`ui-v2.md`, "Opbouw van het venster"; `code`).
- **FR-073** `mod+shift+]` en `mod+shift+[` gaan naar het volgende en vorige tabblad en lopen rond. Vanaf een pagina die geen sessie is, openen ze
  het eerste en het laatste (`code`).
- **FR-074** Vanaf 920 px met de zijbalk in beeld beginnen de tabbladen waar de werkplek begint. Is de zijbalk ingeklapt of het venster
  smaller, dan beginnen ze links, na de knop "Open sidebar" (alleen onder 920 px) en, op Windows en Linux, de pil. Direct na de
  tabbladen staat "+" ("New session") (ontwerpsysteem; `code`).

### G. De pil "Bonzai Gateway"

- **FR-075** De pil heeft drie standen: grijs tijdens het laden ("Checking the Bonzai Key"), groen met een key ("Bonzai Key connected"), en amber
  met "No Bonzai Key" zonder (V3-12; `code`).
- **FR-076** Met één key per gebruiker telt die key. Met een key per project telt de key van het open project, en buiten een project een key op
  welk project dan ook (`code`; [litellm-en-keys](../litellm-en-keys/spec.md)).
- **FR-077** Zonder key zegt de tooltip "No Bonzai Key connected. Connect one in Settings › Access.", of met een key per project "One
  Bonzai Key per project. This project does not have one yet." (`C6`). Die tweede zin staat er ook buiten een project als geen enkel
  project een key heeft; hij spreekt dan van "this project" terwijl er geen open is (`code`).
- **FR-078** Een klik opent Settings › Access, of met een key per project de groep "Access" van het open project (`code`).
- **FR-079** De pil controleert niet of LiteLLM bereikbaar is of de key klopt, en zegt dat ook niet. Dat blijkt pas bij een sessie (`P4`;
  `ontbrekende-server-routes.md`).
- **FR-080** De pil staat rechts in de vensterbalk, en op Windows en Linux in de desktop-app links (V3-15). Onder 640 px blijft alleen de stip
  over; de naam is dan alleen voor schermlezers.

### H. Status en ongelezen

- **FR-081** Een sessie heeft in de zijbalk en in haar tabblad hetzelfde teken: een ballon (rust, zonder woord), een draaiende boog
  ("Running"), een uitroepteken in een cirkel ("Waiting for you"), een vink in een cirkel ("Done") of een driehoek ("Failed"). Vorm en
  kleur verschillen, nooit alleen de kleur (ontwerpsysteem, SessionStatus; `ui-v3.md`, "De status van een sessie"; V3-1).
- **FR-082** Gelden er meer, dan wint mislukt, dan wacht, dan loopt, dan "Done", dan rust (ontwerpsysteem).
- **FR-083** Een sessie krijgt "Done" als de app haar in de sessielijst eerst als lopend en bij de volgende lezing als rust ziet, terwijl ze niet
  open is. Openen wist dat (`ui-v3.md`, "De status van een sessie"). De lijst wordt elke 30 s gelezen, en bij focus en na een
  verversing. Een beurt die helemaal tussen twee lezingen valt, of die het laatst als wachtend of mislukt gezien is, geeft geen vink
  (`code`, afgeleid).
- **FR-084** "Done" bestaat alleen zolang de app draait, en wordt alleen bijgehouden met de zijbalk in beeld (`code`; BG-01).
- **FR-085** Met teamkennis aan telt een sessie in rust met een open deelkaart als "Waiting for you" **[VLAG UIT]**
  (`bonzaiworkTeamKnowledge`). Met de vlag uit telt een deelkaart nergens mee: niet in het teken, de tellers of het palet (`code`;
  [teamkennis](../teamkennis/spec.md)).

### I. Het opdrachtenpalet

- **FR-086** `mod+K` en "Search" openen het palet met een leeg veld: "Search for a session, project or action, or type what you want to
  do". Esc of een klik ernaast sluit het (`S6`).
- **FR-087** Zoeken let niet op hoofdletters en accenten. Alle getypte woorden moeten voorkomen in de titel, de tweede regel, de projectnaam of de
  trefwoorden van een regel (`code`).
- **FR-088** Het palet toont deze groepen, in deze volgorde. Lege groepen staan er niet (`code`; de reden van de aantallen is niet vastgelegd):

| Groep | Zonder tekst | Met tekst | Inhoud |
|---|---|---|---|
| "Waiting for you" | 5 | 8 | sessies die op toestemming of antwoord wachten of mislukt zijn, routines die aandacht vragen, en met teamkennis deelkaarten **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) |
| "Running" | 5 | 8 | lopende sessies |
| "Recent" | 5 | 8 | recente sessies, die van het open project eerst |
| "In messages" | 0 | 8 | treffers in berichten **[DEMO]** |
| "Projects" | 5 | 8 | projecten, vastgemaakte eerst met hun toets |
| "Routines" | 3 | 8 | routines die niet gearchiveerd zijn |
| "Settings" | 0 | 10 | de groepen van de app en van het open project, en de bestanden en routines van dat project |
| "Actions" | 6 | 20 | acties; zonder tekst alleen de hoofdacties |

- **FR-128** "Running" en "Recent" komen uit de 24 nieuwste sessies over alle projecten zonder archief. De sessiegroepen van het palet tellen
  sessies van My agent mee; de zijbalk en de pagina "Sessions" niet. Een sessie of routine die al onder "Waiting for you" staat, komt
  niet nog eens onder "Running", "Recent" of "Routines". Dat geldt ook voor wat door de grens van "Waiting for you" (5 of 8 regels)
  niet getoond wordt: dat staat dan in geen van deze groepen, tot de getypte tekst het binnen de grens brengt (`code`).
- **FR-089** Een regel toont een titel, eventueel een tweede regel, het project, een stand of een tijd, en de sneltoets als die er is.
  Woorden voor een stand zijn onder meer "Missed", "Paused" en "Needs attention"; bij een sessie met een vraag is de tweede regel
  "Question". Een tijd staat er alleen als er geen stand is. De groepen van de instellingen zijn ook op verwante woorden te vinden,
  zoals "theme" voor "Appearance" en "connections" voor "Access" (`S6`; `code`; per soort regel in [plan.md](plan.md) §9.3).
- **FR-090** Pijl omhoog en omlaag kiezen een regel, Enter opent hem. Tijdens typen is de eerste al gekozen; bij een leeg veld nog geen. Onderin
  staan de toetsen die nu iets doen: "open" en "close", en bij een gekozen routine ook "run now". Staat alleen de startregel er
  (FR-095), dan "choose" (pijl omlaag) en "close". Op een aanraakscherm staat deze rij er niet (`code`).
- **FR-091** Bij een routine staat een knop om haar nu te starten, ook met `mod+Enter`. Daarna sluit het palet en meldt de app
  "Started", met "Open session" als er een sessie is, ook als de start op de server mislukte. Alleen als het verzoek zelf mislukt,
  staat de fout bovenaan de werkplek (`code`; [routines](../routines/spec.md), RG-15).
- **FR-092** Zoeken in berichten begint vanaf 2 tekens, 300 ms na de laatste toets, en alleen in één project: het open project, anders het laatst
  gebruikte, anders het eerste vastgemaakte, anders het eerste **[DEMO]**. Live ontbreekt de serverroute en staat de groep er niet
  (`code`).
- **FR-093** Het palet heeft deze acties (`code`):
  - de hoofdacties, ook zonder getypte tekst: "New session", "New project", "Go to For you", "Go to Tasks", "Go to settings" en
    "Keyboard shortcuts";
  - de overige, alleen met getypte tekst: "Move tab left", "Move tab right", "Close tab", "Park a thought", "Switch project", "Go to
    Meetings", "All sessions", "All projects", "Go to routines", "Go to your agent", "Toggle sidebar", "Back", "Forward", "Send
    feedback" en "Switch theme".

  Ze staan in deze volgorde: "New session", "Move tab left", "Move tab right", "Close tab", "New project", "Go to For you", "Park a
  thought", "Switch project", "Go to Tasks", "Go to Meetings", "All sessions", "All projects", "Go to routines", "Go to your agent", "Go
  to settings", "Toggle sidebar", "Back", "Forward", "Keyboard shortcuts", "Send feedback", "Switch theme".
- **FR-094** Deze acties vallen weg als ze nu niets doen (`code`):
  - "Move tab left", "Move tab right" en "Close tab" buiten een sessie, en "Move tab left" of "Move tab right" aan het uiterste eind;
  - "New project" als de server alleen lezen toestaat;
  - "Go to For you", "Go to Tasks", "Go to Meetings" en "All sessions" op die pagina zelf;
  - "Switch project" buiten de tabs van een project, ook in een sessie;
  - "Toggle sidebar" in een smal venster;
  - "Back" en "Forward" als er niets is om naartoe te gaan;
  - "Park a thought" als de server geen agent voor vandaag heeft.

  "All projects", "Go to routines", "Go to your agent" en "Go to settings" staan er altijd, ook op die pagina zelf.
- **FR-095** Past er niets, dan kan de getypte tekst een sessie beginnen (`code`):
  - a. onderaan staat "Start a session in `<project>`:" met de tekst, in hetzelfde project als bij FR-092;
  - b. die regel is nooit vooraf gekozen, zodat Enter niet per ongeluk een opdracht verstuurt;
  - c. tijdens het maken staat er "Starting session", en daarna opent de sessie meteen;
  - d. mislukt het maken, dan staat bovenaan de werkplek "The session could not be started. `<reden>`" en opent er niets (getest);
  - e. mislukt alleen het versturen, dan staat er "Your message was not sent. `<reden>`" met "Resend", en staat de tekst nog in het
    invoerveld van de sessie ([chat](../chat/spec.md)).
- **FR-096** Zonder key of zonder model staat die regel op slot met "No Bonzai Key" **[OP SLOT]** (`P4`; `code`).

### J. Sneltoetsen

- **FR-097** Dit zijn de sneltoetsen van het venster. De luisteraar, het palet, de tooltips, de menu's en het overzicht lezen dezelfde tabel
  (`S6`):

| Toets | Tekst in het overzicht | Wat er gebeurt |
|---|---|---|
| `mod+0` | "For you" | opent For you |
| `mod+K` | "Search" | opent het palet |
| `mod+N` | "New session" | opent New session, in het open project |
| `mod+shift+N` | "New project" | opent de dialoog voor een nieuw project; niets als de server alleen lezen toestaat |
| `mod+shift+P` | "Switch project" | opent de projectwisselaar, of het palet waar er geen is |
| `mod+1` tot en met `mod+9` | "Pinned projects 1 through 9" | opent het zoveelste vastgemaakte project, op naam |
| `mod+/` | "Toggle sidebar" | klapt de zijbalk in of uit, of opent de lade |
| `mod+,` | "Settings" | opent Settings |
| `mod+[`, `mod+]` | "Back", "Forward" | terug en vooruit |
| `mod+shift+/` | "Show keyboard shortcuts" | opent of sluit het overzicht |
| `mod+shift+U` | "All caught up" | gaat naar For you en markeert alles als gezien (zie BG-04) |
| `mod+shift+G` | "Park a thought" | opent de dialoog om een gedachte te bewaren; de pagina blijft staan ([voor-jou](../voor-jou/spec.md)) |
| `mod+shift+W` | "Close tab" | sluit het tabblad van de open sessie |
| `mod+shift+]`, `mod+shift+[` | "Next tab", "Previous tab" | volgend en vorig tabblad |

- **FR-098** De toetsen van de drie laatste regels toont de app alleen in de desktop-app (in het overzicht, de tooltip en het palet), omdat een
  browser die toetsen zelf gebruikt. De actie "Close tab" staat ook in de browser in het palet, dan zonder toets. De app luistert
  overal naar de toetsen (`code`; het tonen is getest).
- **FR-099** Een tabblad sluit niet met `mod+W`, omdat die toets in het systeemmenu het venster sluit. Wisselen gaat niet met Ctrl+Tab, omdat een
  browser die pakt (`code`).
- **FR-100** Alleen de eigen mod-toets van het platform telt: Ctrl op een Mac doet niets. Beide samen, of Alt erbij, ook niet (`code`; getest
  voor toetsenborden zonder ⌘). Uitzondering: `mod+Enter` in het palet werkt op elk platform met ⌘ en met Ctrl (`code`).
- **FR-101** De app herkent de plek van de toets op het toetsenbord, zodat `mod+[` op elke indeling werkt. Voor toetscombinaties zonder shift
  telt ook het teken zelf (`code`, getest).
- **FR-102** Met de focus in een dialoog, menu of lijst doen de toetscombinaties niets, behalve `mod+shift+/`. In een tekstveld werken ze wel (`code`).
- **FR-103** Losse toetsen (Enter, Esc, 1 tot en met 9) horen bij de kaart met focus en nooit bij het venster. Reden: een Enter ergens
  anders mag geen toestemming geven (`S6`, `T4`; `overhaul`; zie [voor-jou](../voor-jou/spec.md) en [chat](../chat/spec.md)).
- **FR-104** Het overzicht heet "Keyboard shortcuts" en toont elke actie met haar toets, de negen projecttoetsen op één regel, en als
  laatste "Only on the focused card" met "⏎ · esc · 1–9" (`code`).
- **FR-105** Op Apple staan toetsen als "⌘⇧N", elders als "Ctrl+Shift+N" (`code`; alleen de vorm met Ctrl is getest).
- **FR-129** Op een aanraakscherm toont de app geen toetsen, behalve in het overzicht. Reden: een telefoon heeft geen Esc en geen
  cijfertoetsen (`code`, getest).

### K. Projectwisselaar en projectlijst

- **FR-106** De projectwisselaar toont het huidige project eerst, met een vinkje, dan de andere projecten, elk met hun stand, en dan "All
  projects" en "New project" (`code`).
- **FR-107** Elke tab van een project heeft een wisselaar op de naam in de balk. De tab "Sessions" heeft er een tweede, op de projectpil
  onder het invoerveld. Een klik opent alleen de eigen; de sneltoets opent die in de balk (`code`, getest).
- **FR-108** Zijbalk, palet, wisselaar, For you en New session gebruiken dezelfde lijst en volgorde: zonder archief en zonder My agent,
  vastgemaakte eerst op naam, dan de rest op laatste activiteit en dan op naam. Reden: de toetsen `mod+1` tot en met `mod+9` wijzen
  zo steeds naar hetzelfde project (`overhaul`; `code`).
- **FR-109** De stand van een project heeft overal dezelfde voorrang: geen key, wacht, mislukt, loopt, rust. De zijbalk, de projectwisselaar,
  New session en For you lezen hem uit de samenvatting van het project. De pagina "Projects" telt daarnaast de aandachtslijst mee: een
  toestemming, een vraag, een mislukte sessie en, met teamkennis aan **[VLAG UIT]** (`bonzaiworkTeamKnowledge`), een open deelkaart. Het
  palet rekent hem uit de aandachtslijst (zonder deelkaarten) en de recente sessies. Daardoor kan "Projects" iets melden dat de zijbalk
  niet toont (`code`; BG-12; [projecten](../projecten/spec.md), FR-065 en RG-11).
- **FR-110** De app onthoudt op dit apparaat het project waar de gebruiker het laatst was. New session en het palet beginnen daar als er geen
  project open is (`code`).

### L. Het gebruikersmenu

- **FR-111** Het menu bevat "My agent", "Routines", "Keyboard shortcuts", "Send feedback" en "About Bonzai" (opent Settings › Technical) (V2-3).
- **FR-112** Vragen routines aandacht, dan heet de regel "Routines (`<n>` need attention)", bij één "needs" (`code`).
- **FR-113** Onderaan staat "Version `<app>` · server `<versie>` · AI service `<versie>`"; een onbekend deel valt weg. Daaronder staat "AI service
  ready", "AI service starting", of de knop "AI service stopped · Retry" (`code`).
- **FR-114** De rij toont de naam van de gebruiker met initialen. Die naam komt uit de auteur die bij My agent en teamkennis hoort, en de app leest hem alleen met
  teamkennis of met online opslag voor My agent aan **[VLAG UIT]** (`bonzaiworkTeamKnowledge`, `bonzaiworkPersonalRemote`). Met beide
  vlaggen uit, zoals in de eerste release, staat er "You" met een persoonicoon (`code`). Een bewaarde naam "You" of
  "Jij" (van voordat de app Engels werd), in hoofdletters of kleine letters, telt als geen naam. Daarom staat er ook in de demo "You",
  hoewel de vlaggen daar aan staan (`code`).
- **FR-115** De knop heet "Menu for `<naam>`" of "Your menu". Staat de engine stil, dan komt er ", agent stopped" achter en staat er een
  waarschuwingsteken (`code`).

### M. Meldingen van de shell

- **FR-116** Zolang de engine start, staat boven de pagina "The AI service is starting. The first time takes a moment." (`C6`).
- **FR-117** Start hij niet, dan staat daar in rood wat er is, met "Retry". De zinnen en tijden staan in
  [engine-en-toegang](../engine-en-toegang/spec.md). De demo heeft geen engine en toont dit nooit (`code`).
- **FR-118** Een mislukte actie zonder eigen plek staat bovenaan de werkplek, met haar oplossing als knop en een sluitknop. Er is er één
  tegelijk; een nieuwe vervangt de oude (`kennisbank/fouten-op-hun-plek`).
- **FR-119** Iets wat hier niet kan, staat op dezelfde plek met een slot in neutrale kleur, niet in rood, en komt niet in de
  recente fouten (`C5`).
- **FR-120** Naar een andere pagina gaan ruimt de fout op, behalve als ze minder dan 2 seconden oud is. Reden: dan hoort ze bij de stap
  naar die pagina (`kennisbank/fouten-op-hun-plek`; getest).
- **FR-121** De app onthoudt in het geheugen de laatste 20 fouten, elk hoogstens 500 tekens en niet twee keer dezelfde achter elkaar, voor
  [feedback](../feedback/spec.md). Dat zijn fouten bovenaan (behalve die met een slot), een antwoord op een kaart met een toestemming
  of vraag dat niet aankwam, een mislukte aanmelding bij een connectie (niet als de gebruiker die zelf afbrak), en onverwachte fouten van
  het venster. Fouten die een formulier of dialoog zelf toont, komen er niet in (`code`; [feedback](../feedback/spec.md), FR-047).

### N. Thema

- **FR-122** De gebruiker kiest "System", "Light" of "Dark" bij Settings › Appearance. Zonder keuze volgt de app het systeem (V3-10).
- **FR-123** Bij "System" gaat de app meteen mee als het systeem verandert (`code`).
- **FR-124** "Switch theme" in het palet kiest het tegendeel van wat er nu te zien is, en legt dat vast. De app volgt het systeem dan niet meer
  (`code`).

### O. Focus

- **FR-125** Heeft na een andere pagina niets de focus, dan krijgt de titel van de pagina die. De app kijkt na 300 en na 700 ms, omdat
  een sluitende lade de focus pas laat teruggeeft. Reden: een schermlezer hoort zo waar hij is (`code`; de tijden zelf zijn niet
  verantwoord).
- **FR-126** Focus die de gebruiker of een pagina zelf zette, blijft staan. Bij het openen van de app verplaatst de shell niets (`S5`; `code`).

## 8. Niet-functionele eisen

| # | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Het eerste beeld wacht niet op scripts. In het eerste deel van de code zitten alleen For you en de shell; elke andere pagina, het palet, het overzicht en de dialogen voor een nieuw project en feedback laden bij het eerste gebruik | Opbouw van de code; geen meting gevonden |
| **NFR-02** | Een tabblad sluiten, de zijbalk inklappen of een pagina verlaten verwijdert nooit iets van de gebruiker | `tabs-model.test.ts` ("closes without archiving") |
| **NFR-03** | Tabbladen, zijbalkstand, laatste project en thema staan alleen op dit apparaat. Kan de app daar niet lezen of schrijven, of is de inhoud kapot, dan werkt ze gewoon door zonder dat gemak | `tabs-model.test.ts` voor tabbladen; de rest alleen in de code |
| **NFR-04** | De shell bewaart van een sessie alleen het project, het id en de titel. Recente fouten blijven in het geheugen | Alleen in de code |
| **NFR-05** | Zonder handeling ververst de shell: deelkaarten elke 5 s (alleen met teamkennis, **[VLAG UIT]**), wat wacht elke 10 s, My agent en teamkennis elke 10 s, de dag elke 15 s, projectstanden elke 20 s, sessies en routines elke 30 s, en opnames ook, zodra ze van het slot zijn. Komt het venster naar voren, dan ververst ook wat verouderd is | Vaste waarden in de code |
| **NFR-06** | Een mislukte leesvraag wordt één keer herhaald, een mislukte wijziging nooit vanzelf. De reden is niet vastgelegd | Vaste waarden in de code |
| **NFR-07** | Alles werkt met het toetsenbord. Vensterdelen, tabbladen, tellers en tekens hebben een naam; status is nooit alleen kleur; slepen heeft een ander pad; op een aanraakscherm zijn de navigatierijen van de zijbalk 44 px (de rij van het gebruikersmenu blijft 38 px) | Regels uit `DESIGN.md` en WCAG 2.4.6 en 2.5.7; geen test met een schermlezer **[NIET GEMETEN]** |
| **NFR-08** | Vraagt het systeem om minder beweging, dan staan animaties stil, ook de draaiende boog | Alleen in de code |
| **NFR-09** | De shell werkt op macOS, Windows en Linux, en in de browser voor de demo | De smoketest van de verpakte app draait op Linux ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)). Vensterbalk op Windows **[NIET GEMETEN]** |
| **NFR-10** | Teksten zijn Engels en noemen geen "LiteLLM", "workspace" of "MCP" (V3-2) | `copy.test.ts`; [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **NFR-11** | Zoekmachines mogen de demo niet opnemen (`noindex, nofollow`) | Alleen in de code |

## 9. Kernbegrippen en toestanden

**Wat de shell vasthoudt**

| Gegeven | Inhoud | Waar en hoe lang |
|---|---|---|
| Tabbladen | per tabblad project, sessie en titel, in volgorde | dit apparaat, `bonzaiwork.tabs.v1` |
| Zijbalkstand | ingeklapt of niet | dit apparaat, `bonzaiwork.sidebar` |
| Laatste project | id van het project | dit apparaat, `bonzaiwork.lastProject` |
| Thema | licht of donker; niets betekent "System" | dit apparaat, `bonzaiwork.theme` |
| Terugstapel | hoogstens 100 adressen en de plek daarin | tot de app sluit |
| Ongelezen | sessies met "Done" | tot openen, of tot de app sluit |
| Gesloten tabbladen | sessies waarvan de gebruiker het tabblad sloot | tot hij er weer aankomt, of tot de app sluit |
| Fout bovenaan | één zin, met of zonder oplossing | tot sluiten, oplossen, een nieuwere of een andere pagina |
| Recente fouten | hoogstens 20 | tot de app sluit |

**De app**

| Toestand | Wanneer | Wat er staat | Gaat naar |
|---|---|---|---|
| laden | bij het openen | skelet | een van de volgende |
| geen server | de status mislukt, bij het openen of bij een verversing | "The local server is not responding" | laden, met "Retry"; was de app al open, dan open |
| eerste start | geen key, geen My agent of geen project | het welkomscherm, zonder shell | open |
| open | al het andere | shell met pagina | eerste start, als de key of het laatste project verdwijnt; geen server, als het verversen van de status mislukt (FR-127) |

**De engine** (gezien vanuit de shell)

| Toestand | Boven de pagina | In het gebruikersmenu |
|---|---|---|
| start | "The AI service is starting. The first time takes a moment." | "AI service starting" |
| klaar | niets | "AI service ready" |
| gestopt | de fout, met "Retry" | "AI service stopped · Retry" en een waarschuwingsteken |

**Een tabblad**

| Van | Door | Naar |
|---|---|---|
| geen | de sessie openen | open, achteraan |
| open | een nieuwe naam | open, met die naam |
| open | slepen, Alt+Shift+pijl of het palet | open, op een andere plek |
| open | kruisje, middelklik, `mod+shift+W`, "Close tab" | gesloten |
| gesloten | opnieuw bij de sessie aankomen | open, achteraan |
| open | de sessie verwijderd in het sessiemenu | weg |
| open | de sessie elders verwijderd terwijl ze open is | weg zodra alle sessies van het project gelezen zijn; tot dan open (FR-065) |
| open | de sessie elders verwijderd terwijl ze niet open is | open, tot de gebruiker haar opent |
| open | de open sessie is onvindbaar in de volledige lijst, project weg of gearchiveerd, of een 21e tabblad | weg |

**De zijbalk**

| Venster | Standen | Bewaard |
|---|---|---|
| 920 px en breder | kolom, ingeklapt | ja |
| smaller dan 920 px | lade dicht, lade open | nee |

## 10. Succescriteria

Voor deze specificatie zijn geen tests gedraaid. "Test aanwezig" betekent: gelezen, niet uitgevoerd.

| # | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Elk adres uit FR-016 opent zijn pagina, heen en terug, ook de oude | `router.test.ts` | Test aanwezig |
| **SC-02** | De vervangen plek zelf komt met terug niet terug | `router-history.test.ts` | Test aanwezig |
| **SC-03** | Tabbladen verschuiven niet bij openen, sluiten kiest de juiste buur, en kapotte opslag geeft een lege rij | `tabs-model.test.ts` | Test aanwezig |
| **SC-04** | Een nieuwe sessie krijgt haar tabblad, een gesloten blijft dicht, een onvindbare valt weg | `tab-sync.test.tsx` | Test aanwezig |
| **SC-05** | Elke sneltoets is uniek en reageert op de juiste mod-toets | `shortcuts.test.ts` | Test aanwezig |
| **SC-06** | Een haperende lijst stuurt niemand naar de eerste start | `gate.test.ts` | Test aanwezig |
| **SC-07** | Een fout blijft staan tot ze gesloten of opgelost is, en reist mee als ze vers is | `failure.test.tsx` | Test aanwezig |
| **SC-08** | De twee projectwisselaars openen nooit samen | `project-home.test.tsx` | Test aanwezig |
| **SC-09** | De gebruiker ziet vanaf elke pagina dat er iets op hem wacht | `tasks/model.test.ts` en `recordings/model.test.ts` voor de telling bij "Tasks" en "Meetings" | Test aanwezig voor die telling; de teller van For you, de volgorde en de zijbalk zelf niet gemeten |
| **SC-10** | De app is zonder muis en met een schermlezer te gebruiken | – | Niet gemeten |
| **SC-11** | Het eerste beeld staat er direct | – | Niet gemeten; geen streefwaarde vastgelegd |

De telling voor "Tasks" en "Meetings" is getoetst (`features/tasks/model.test.ts`, `features/recordings/model.test.ts`). Geen test
gevonden voor: de zijbalk zelf, de volgorde in "Recent sessions", de weergave van de tellers, het palet, het gebruikersmenu, de
pil, het thema, de focus na een routewissel, het
bijhouden van "Done", het vooruit laden en smalle vensters.

## 11. Randgevallen

| # | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Het laatste tabblad sluiten terwijl het open is | De pagina van het project opent |
| **RG-02** | De gebruiker gaat van A naar B en klikt daarna op een link naar A | Dat telt als teruggaan: vooruit brengt hem weer naar B |
| **RG-03** | `mod+shift+]` zonder tabbladen | Niets |
| **RG-04** | `mod+5` met drie vastgemaakte projecten | Niets |
| **RG-05** | `mod+shift+W` op een pagina die geen sessie is | Niets; in een browser kan de browser de toets zelf pakken |
| **RG-06** | `mod+shift+/` met het palet open | Het palet sluit en het overzicht opent |
| **RG-07** | `mod+K` met het palet open | Niets; Esc sluit het |
| **RG-08** | Een sneltoets tijdens het laden, de eerste start of "The local server is not responding" | Niets: de sneltoetsen horen bij de shell |
| **RG-09** | Eén bewaard tabblad heeft een verkeerde vorm | De hele rij begint leeg (BG-07) |
| **RG-10** | Dezelfde sessie staat twee keer in de opslag, of er staan er meer dan 20 | De eerste van de dubbele blijft; van te veel blijven de rechtse 20 |
| **RG-11** | De browser weigert opslag | Alles werkt; na herladen is de keuze weg. Het eerste beeld is dan licht, waarna de app het systeem volgt |
| **RG-12** | Een adres van een niet-bestaande sessie, terwijl de app nog niet alle sessies van het project gelezen heeft | De sessie krijgt eerst een tabblad "New session". Is de lijst van het project daarna volledig geladen en staat ze er niet in, dan verdwijnt het tabblad. Oudere bladzijden met sessies leest het sessiescherm zelf, hoogstens 20 van 60 sessies; is er daarna nog meer of mislukt het lezen, dan blijft het tabblad staan. Het sessiescherm zegt zelf dat ze niet bestaat, of dat het lezen mislukte (afgeleid) |
| **RG-13** | "Park a thought" terwijl de agent uit staat | De app meldt "Turn on your agent first (Settings › For you and Tasks) to park thoughts." |
| **RG-14** | "New project" in de projectwisselaar terwijl de server alleen lezen toestaat | De dialoog opent, maar de knop om te maken staat op slot. `mod+shift+N` doet niets en het palet toont de actie niet |
| **RG-15** | `#/welkom` openen terwijl alles er al is | For you opent |
| **RG-16** | De key van de gebruiker verdwijnt terwijl de app open is | Zodra de app dat ziet, opent de eerste start, vanaf elk adres (afgeleid) |
| **RG-17** | De app staat twee keer open, bijvoorbeeld de demo in twee browsertabs | Tabbladen en thema lopen niet gelijk tot herladen. Wie het laatst iets aan de tabbladen verandert, bepaalt wat bewaard blijft (afgeleid) |
| **RG-18** | De gebruiker laat een tabblad los op zijn eigen plek | Niets verandert |
| **RG-19** | Een sessie van My agent openen | Ze krijgt een tabblad, maar staat niet in de zijbalk (BG-02) |

## 12. Bekende grenzen

| # | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | "Done" wordt alleen bijgehouden met de zijbalk in beeld | Met een ingeklapte zijbalk, of in een smal venster met de lade dicht, ziet de gebruiker niet dat een sessie klaar is, ook niet in het tabblad. Openen wist een eerder teken dan ook niet | Afgeleid; OV-02 |
| **BG-02** | Sessies van My agent ontbreken in de lijst waar zijbalk en tabbladen hun teken uit halen | Hun tabblad toont altijd rust, ook als ze lopen of wachten, en volgt een nieuwe naam alleen als de sessie open is. In het palet zijn ze wel te vinden, met hun stand | Afgeleid; volgt uit een voorlopig besluit (OV-01) |
| **BG-03** | Diezelfde lijst heeft per project alleen de nieuwste 60 sessies (in de echte app, deeltaken meegeteld) en de vastgemaakte | Het tabblad van een oude, niet vastgemaakte sessie kan rust tonen terwijl ze loopt | Afgeleid; zie [sessies](../sessies/spec.md) |
| **BG-04** | `mod+shift+U` vanaf een andere pagina geeft het signaal voordat For you er is | For you opent, maar de lijst wordt waarschijnlijk niet geleegd. Een tweede keer drukken werkt wel | Afgeleid; OV-03 |
| **BG-05** | Het skelet heeft oude maten: een balk van 56 px, een zijbalk van 256 px vanaf 1024 px breed, en een smallere kolom | Een kleine sprong als de app verschijnt; tussen 920 en 1024 px verschijnt de zijbalk pas dan. Het skelet staat ook op twee plekken die met de hand gelijk moeten blijven | Afgeleid, niet bekeken |
| **BG-06** | Een fout bij het maken van de verbinding met de backend geeft kale tekst zonder opmaak of knop | De gebruiker kan alleen de app sluiten en openen | OV-05 |
| **BG-07** | Eén ongeldig item in de opslag maakt de hele rij tabbladen leeg | De gebruiker verliest zijn rij, niet zijn sessies | Bewust: de test legt het vast |
| **BG-08** | "Settings...", "Toggle Sidebar" (`mod+B`) en de zoomregels in het systeemmenu doen niets; de app luistert er niet naar | Op macOS een zichtbare menuregel zonder werking. Op Windows en Linux is de menubalk verborgen; daar gaat het alleen om de toetsen van het menu ("Settings" onder "File", `mod+B`, zoom) | Komt van upstream; OV-04 |
| **BG-09** | Het systeemmenu gebruikt ook `mod+,` en `mod+0` (instellingen en ware grootte) | Pakt het menu ze eerst, dan openen Settings en For you niet met hun sneltoets | **[NIET GEMETEN]**; OV-04 |
| **BG-10** | De pil kan groen zijn terwijl LiteLLM onbereikbaar is of de key geweigerd wordt | De gebruiker merkt het pas in een sessie | Wacht op een serverroute |
| **BG-11** | Mislukt "Start a session in …", dan staat de fout bovenaan de werkplek, achter het palet dat open blijft | De gebruiker ziet de fout mogelijk pas na het sluiten | Afgeleid; OV-06 |
| **BG-12** | Het palet meldt niet dat een lijst niet laadde, en haalt de stand van projecten uit de aandachtslijst en de recente sessies in plaats van uit de samenvatting. De pagina "Projects" telt de aandachtslijst op bij de samenvatting (FR-109) | Een sessie of project kan in het palet ontbreken. Een project kan in het palet of op "Projects" een andere stand hebben dan in de zijbalk en de wisselaar | Afgeleid |
| **BG-13** | De kleur die de pagina aan de browser opgeeft, volgt het systeem en niet de keuze in de app | Bij een andere keuze kan de rand van een browservenster afwijken | Alleen in de browser te merken (afgeleid) |
| **BG-14** | Het meest linkse tabblad verdwijnt bij het 21e zonder melding | De gebruiker kan denken dat er iets weg is; de sessie staat nog in "Sessions" | Zo gebouwd en getest; geen besluit of reden voor het aantal gevonden (OV-11) |
| **BG-15** | Er is geen weergave voor de telefoon | Op een klein scherm werkt alleen de smalle vorm | Later (V3-11) |
| **BG-16** | Alleen de vervangen plek verdwijnt uit de terugstapel, niet eerdere bezoeken aan hetzelfde adres | Wie van sessie A naar Tasks en weer naar A ging en A dan sluit, komt met twee keer terug weer op A uit; een gesloten sessie krijgt dan weer een tabblad | Afgeleid; de test kijkt alleen naar de vervangen plek |
| **BG-17** | Het tabblad van een sessie die elders verwijderd is terwijl ze niet open was, blijft staan | De gebruiker opent een sessie die er niet meer is; dan pas verdwijnt het tabblad, en alleen als de app alle sessies van het project kan lezen (FR-065, RG-12) | Afgeleid |
| **BG-18** | `mod+/` sluit de lade niet zolang de focus erin staat, en ook de andere toetscombinaties doen daar niets, behalve `mod+shift+/` | De gebruiker moet Esc drukken of ernaast klikken | Afgeleid, niet nagespeeld |
| **BG-19** | Eén mislukte verversing van de status (na één herhaling) haalt de hele app uit beeld | De gebruiker verliest zijn plek uit beeld, ook als de rest nog werkt. Na "Retry" komt hij terug op hetzelfde adres | Afgeleid, niet nagespeeld |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `ui-v2.md`, de README van de app, `zijbalk-voor-jou` en `ui-app.md` noemen een grens van 1024 px; de README ook een zijbalk van 256 px, en `ui-v2.md` titels van 40 px | 920, 240 en 30 px (V3-11, `ui-v3.md`, code) |
| K2 | `ui-v2.md`, de README en `tabbladen-zijn-sessies` noemen knoppen voor zijbalk, terug en vooruit in de vensterbalk | Die zijn weg; alleen "Open sidebar" in een smal venster. Ongebruikte teksten staan nog in de code |
| K3 | `ui-v2.md` en de README noemen een witte knop "Nieuw gesprek" | Een pictogram "New session" naast "Search" |
| K4 | Kennisbank, README en `ui-v2.md` gebruiken Nederlandse namen; `ui-app.md` zegt onder "Stack" dat alle teksten Nederlands zijn; de README noemt opmaak volgens `nl-NL` | De app is Engels (V3-2) en gebruikt `en-GB` voor datums en getallen. Projecten sorteren op naam gaat nog volgens het Nederlands |
| K5 | `ui-v2.md` noemt `#/gesprekken`; opmerkingen in de code noemen `#/sessions` en `#/new` | `#/opnames`, `#/sessies` en `#/nieuw` |
| K6 | `ui-v3.md` zegt dat de pil groen is "als de verbinding er is", en amber met "locked" | Groen met een key, amber met "No Bonzai Key"; de verbinding wordt niet gecontroleerd |
| K7 | Het ontwerpsysteem zegt: tabbladen tot 260 px, met puntjes aan het eind | Tot 210 px, met een vervaging, naar het prototype |
| K8 | Het ontwerpsysteem zegt dat "Failed" verdwijnt als de sessie geopend wordt | Alleen "Done" verdwijnt; "Failed" blijft zolang de sessie mislukt is |
| K9 | `ui-ux-overhaul.md` beschrijft een balk onderaan op de telefoon; `ui-v2.md` haalt hem weg | Die is er niet (V3-11) |
| K10 | `vandaag-als-start` zegt dat de app op Vandaag opent | Vervallen; de app opent op For you (V2-3). Het oude adres werkt nog |
| K11 | `AGENTS.md` wil zichtbare veranderingen achter een vlag; V2-1 en V3-1 niet | De shell heeft geen vlag |
| K12 | `ui-v2.md`, de README en `tabbladen-zijn-sessies` zeggen dat er geen balk boven de pagina meer is | Die is er weer: 52 px op elke pagina (`kennisbank/kop-van-elke-pagina`, nieuwer) |

## 14. Open vragen

- **OV-01** **[OPEN]** Moeten sessies van My agent in de zijbalk staan, zonder de automatische runs, en moet hun tabblad hun echte stand tonen
  (BG-02)? Voorlopig besloten op 18 december 2026; de eigenaar komt erop terug.
- **OV-02** **[OPEN]** Moet "Done" ook bijgehouden worden met de zijbalk uit beeld (BG-01), en een herstart overleven?
- **OV-03** **[OPEN]** Moet `mod+shift+U` vanaf elke pagina alles als gezien markeren (BG-04)? De tekst van de toets belooft dat.
- **OV-04** **[OPEN]** Wat moet er met de regels in het systeemmenu die niets doen (BG-08): laten werken of weghalen? En werken `mod+,` en
  `mod+0` in de verpakte app (BG-09)? Dat laatste is te meten.
- **OV-05** **[OPEN]** Moet een mislukte verbinding met de backend hetzelfde scherm met "Retry" krijgen als een server die niet antwoordt
  (BG-06)?
- **OV-06** **[OPEN]** Moet het palet zijn eigen fout tonen als een sessie niet begint (BG-11)?
- **OV-07** **[OPEN]** Komen de tabbladen op een ander apparaat terug? Daarvoor is `GET` en `PUT /bonzaiwork/ui/tabs` of een opslag voor
  voorkeuren nodig (`ontbrekende-server-routes.md`).
- **OV-08** **[OPEN]** Krijgt de pil een echte controle, met `GET /bonzaiwork/gateway/health` (`ontbrekende-server-routes.md`)?
- **OV-09** **[OPEN]** Waar komt de naam van de gebruiker vandaan in de eerste release, nu die alleen met teamkennis of online
  opslag gelezen wordt
  (FR-114)? `ontbrekende-server-routes.md` stelt `GET /bonzaiwork/me` voor.
- **OV-10** **[OPEN]** Wanneer komt er een weergave voor de telefoon (V3-11)? Zie [mobiele-app](../mobiele-app/spec.md).
- **OV-11** **[OPEN]** De redenen van deze waarden zijn nergens gevonden: 20 tabbladen, 100 adressen, 300 en 700 ms voor de focus,
  2 seconden voor een fout, en
  de aantallen per groep in het palet. Bij een herbouw is dit te kiezen of zo te houden.

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [Het ontwerpsysteem is leidend](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | V3-1, V3-4, V3-10, V3-11, V3-12, V3-15 | FR-032, FR-033, FR-034, FR-038, FR-080, FR-081, FR-122; V3-12 (onderdelen uit het prototype zonder eigen documentatie): FR-075; K1, K11 |
| [De app in het Engels](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-017, NFR-10; K4 |
| [De naam van de app](../../kennisbank/knowledge/besluiten/platform/app-naam.md) en [de naam pas na ready](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md) | V3-14, kennisbank/naam-pas-na-ready | FR-004, FR-014 |
| [De tabbladen zijn sessies](../../kennisbank/knowledge/besluiten/functies/tabbladen-zijn-sessies.md) | V2-4 | FR-056, FR-058, FR-061, FR-063, FR-065, FR-068; K2, K12 |
| [De zijbalk begint bij Voor jou](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) | V2-3 | FR-041, FR-044, FR-045, FR-049, FR-050, FR-111 |
| [Elke pagina heeft de balk](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md) | kennisbank/kop-van-elke-pagina | FR-040; K12 |
| [Een fout staat op haar plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | kennisbank/fouten-op-hun-plek | FR-118, FR-119, FR-120 |
| [Sessies van My agent buiten de lijsten](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) (voorlopig) | kennisbank/sessies-van-mijn-agent | FR-050; BG-02, OV-01 |
| [Live doet niet alsof](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | FR-079, FR-047, FR-092, FR-096 |
| [Eerste release is persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | OV-01 van teamkennis | FR-019, FR-085, FR-114 |
| `ui-v3.md`, "Shell (stap 3)" en "De status van een sessie" | – | FR-027, FR-032, FR-081, FR-083; K6 |
| `DESIGN.md` | S5, S6, T4, P4, C5, C6, V6 | FR-007, FR-022, FR-043, FR-077, FR-079, FR-086, FR-089, FR-096, FR-097, FR-103, FR-116, FR-119, FR-126; V6: §4 |
| `ui-ux-overhaul.md` (achtergrond) | – | FR-026, FR-103, FR-108 |
| Alleen de code | – | de overige eisen |

**Vervangen besluiten**

- [De nieuwe UI vervangt de oude volledig](../../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md) (V2-1): vervangen door
  V3-1. De adressen (FR-016) en het blijven werken van oude adressen (FR-020) komen hiervandaan en gelden in de code nog.
- [De app opent op Vandaag](../../kennisbank/knowledge/besluiten/functies/vandaag-als-start.md): vervangen door V2-3.
- [Sessie en gesprek](../../kennisbank/knowledge/besluiten/functies/sessie-en-gesprek.md) (V2-2): vervangen door de woorden van V3-2.
