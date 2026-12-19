# Bonzai: het ontwerpsysteem (v3)

> **Wat.** Het ontwerpsysteem in [`design-system/`](./design-system/README.md) is de volgende generatie van de app.
> Het is leidend: waar het botst met [`ui-v2.md`](./ui-v2.md), met `DESIGN.md` of met de app zoals die was, wint het
> ontwerpsysteem. Besloten door de eigenaar op 17 december 2026.
> **Bron.** De map `design-system/` is een export uit Claude Design, en Claude Design wordt aan die map gekoppeld. We
> veranderen er daarom niets in, behalve verzonnen namen in de voorbeelden (V3-6). Correcties en keuzes staan in dit
> document.
> **Vervangt.** De vormgeving en de teksten van `ui-v2.md`. De opbouw van v2 (tabbladen zijn sessies, de zijbalk met
> pagina's, vastgemaakt en recent, de demo en "live doet nooit alsof") blijft waar het ontwerpsysteem er niets anders
> over zegt.

## Besluiten

| # | Besluit |
|---|---|
| V3-1 | **Leidend en een volledige vervanging, zonder flag**, net als V2-1. We bouwen in stappen (zie "Bouw"); tussen twee stappen kan een scherm nog de oude vorm hebben. |
| V3-2 | **De app is Engels; de agent Nederlands.** Alles wat de app zelf zegt (knoppen, kopjes, meldingen, lege staten, fouten, datums en getallen) is Engels. Wat de agent schrijft en wat de gebruiker maakt, blijft in de taal van de gebruiker. De agent spreekt standaard Nederlands; de gebruiker kan dat in `SOUL.md` van Mijn agent veranderen. Elke tekst blijft in `copy.ts` of `copy/`. |
| V3-3 | **Een gewone zin bovenaan, de details eronder.** Het ontwerp toont namen van hulpmiddelen, echte parameters, exitcodes en tokens. De gebruikers zijn niet technisch: elke kaart begint met één zin in gewone woorden, en de technische details staan daaronder, kleiner of uitklapbaar. |
| V3-4 | **Schermen zonder ontwerp krijgen de nieuwe onderdelen.** For you, Tasks, Projects, Meetings, Settings, Routines, Mijn agent en de projectpagina worden opnieuw opgebouwd met de onderdelen en tokens van het ontwerpsysteem. De pagina "Design system" uit het prototype komt niet in de app. |
| V3-5 | **Eén agent.** Mijn agent is de standaard- en enige agent; er is geen keuze van agent meer. De projectkeuze bepaalt alleen de context die de agent krijgt en de key waarmee hij bij LiteLLM rekent. |
| V3-6 | **Claude Design en de map.** Claude Design wordt aan `design-system/` gekoppeld. De map blijft zoals de export hem maakte; alleen de voorbeelden kregen verzonnen namen, en het browsertabblad van het prototype een eigen voorbeeldpagina in plaats van een kopie van een echte website. Waar de export zichzelf tegenspreekt, gaan `tokens.css` en de README voor op `bundle.css`, `bundle.js` en het prototype. De bundel is alleen naslag: de app bouwt de onderdelen zelf, met React 19, Tailwind en Base UI. |
| V3-7 | **Sessies zijn privé (MVP).** Een sessie is alleen voor de gebruiker. Alleen `/delen` (in de Engelse app `/share`) maakt iets voor het team: de gekozen notities gaan naar de gedeelde teamkennis van het project, zoals bij D1. De pil "Only you" is daarom een status; "Everyone in project" bestaat niet. In het sessiemenu start "Share with team…" het delen. |
| V3-8 | **Modellen: Auto over vier Bonzai-modellen.** Executor, Analyst, Explorer en Architect zijn vier modellen in LiteLLM: `bonzai-executor`, `bonzai-analyst`, `bonzai-explorer` en `bonzai-architect`, in de app overal "Auto · Executor" enzovoort. Auto is de standaard, op Executor (de snelste); de schuif kiest één van de vier, van Faster naar Smarter. Een klik op "Auto" opent de lijst met de andere modellen van de key; met zo'n model gekozen wordt de schuif de effort-knop, met precies de standen die LiteLLM voor dat model geeft. Biedt de key de vier niet allemaal, dan staat Auto grijs in de lijst, met een regel die zegt welke ontbreken. Elk project heeft alle modellen van zijn key; sterren (op het apparaat, voor alle projecten) zetten modellen bovenaan (18 december 2026). |
| V3-9 | **Wat de engine niet kan, en wat we doen.** Undo op een bewerking draait alles na dat punt terug en zegt dat vooraf. "Review again" na weigeren en "Update" na een antwoord sturen een vervolgbericht. Komende stappen staan er alleen als de agent een takenlijst maakte. "Move to project" verplaatst de sessie. "Always allow" geldt voor het project; de naam tussen haakjes is de naam van het project. Inloggen bij een app gaat in de browser van het systeem, met een wachtvenster in de app; dat geldt voor elke aanmeldpagina, ook als weblinks later in de browser van de app openen. Het tabblad Browser is de browser in de app; HTML-bestanden openen daarin. App-chips zoeken in de verbindingen van het project. |
| V3-10 | **Donker thema.** Het ontwerp heeft er geen; wij maken het uit dezelfde tokens. Het volgt het systeem of de keuze in Settings. |
| V3-11 | **Smalle vensters en de telefoon.** Onder 920px verdwijnt de zijbalk en opent een menuknop hem als paneel. Een telefoonweergave komt later, met een eigen ontwerp. |
| V3-12 | **Staten zonder ontwerp maken we uit de tokens**: geen toegangscode, door jou gestopt, engine gestopt, gateway niet bereikbaar, laden, leeg, en een bevestiging vóór verwijderen. Onderdelen uit het prototype zonder documentatie bouwen we zoals het prototype ze toont: de beurtenbalk (turn rail), de afbeeldingenviewer, de Gateway-pil, hernoemen in het broodkruimelpad en Search. |
| V3-13 | **Fouten in het ontwerp lossen we op**: de tekst springt niet meer aan het eind van een antwoord (15,5px tijdens het schrijven, 16px daarna: wij houden 16px), app-chips laten de invoer niet naar een tweede regel springen, en groene tekst op groene tint (4,1:1) krijgt een donkerder groen. |
| V3-14 | **De app heet Bonzai.** Niet "Bonzai Work" en niet meer "BonzaiWork". Het icoon blijft het huidige. Technische namen blijven: `bonzaiwork` in mappen, pakketten, routes en variabelen, de `appId` en de opslag. Vervangt O4 voor de naam. |
| V3-15 | **Windows en Linux.** Daar staat de Gateway-pil links in de vensterbalk, waar macOS zijn knoppen heeft, en tekent het systeem rechts zijn eigen knoppen. De app tekent nergens zelf knoppen van macOS. |
| V3-16 | **Geen PRD, en Hermes.** Er is geen PRD bij het ontwerp; verwijzingen ernaar in de export zijn voorbeeldtekst. Hermes is de agent-omgeving die het prototype maakte en hoort niet bij de app. |

## Woorden

De Engelse woorden in de app, één per zaak (V3-2). In code, routes en docs blijven de oude namen.

| Zaak | In de app | Was (v2) | In code |
|---|---|---|---|
| Een gesprek met de agent | session | gesprek | `Chat`, `chatId` |
| Een opgenomen overleg met transcript en verslag | meeting | opname | `Recording` |
| Het persoonlijke brein, de agent zelf | My agent | Mijn agent | `personal` |
| De kennis van het team in een project | team knowledge | teamkennis | gedeelde laag, `_gedeeld/` |
| Een skill of commando | skill | werkwijze | `skill`, `command` |
| De LiteLLM-key | Bonzai Key | toegangscode | `key` |
| Delen met het team | Share with team (`/share`) | Delen (`/delen`) | `share` |

## Bouw

| Stap | Wat | Stand |
|---|---|---|
| 0 | Dit document, de besluiten in de kennisbank, verzonnen namen in de export | klaar |
| 1 | Fundament: tokens (licht en donker), Manrope, de onderdelen in `components/ui` | klaar |
| 2 | Engels en de naam Bonzai | klaar |
| 3 | Shell: vensterbalk, zijbalk, kop van 52px | klaar |
| 4 | Sessie: prompt, antwoord, Worked, kaarten, composer, modelkeuze, zijpaneel | klaar, op Undo en de browser na (stap 6) |
| 5 | De andere schermen en de staten zonder ontwerp | klaar, op twee open punten na (hieronder) |
| 6 | Gedrag op de engine: verplaatsen, undo, vervolgberichten, HTML in de browser | klaar, op verplaatsen en de inspanningsknop na: de engine kan ze niet (hieronder) |

## Keuzes tijdens de bouw

- **Tokens (stap 1).** `apps/bonzaiwork/src/styles.css` neemt de waarden van `design-system/tokens.css` over onder dezelfde
  namen (`--bw-*`, `--ds-*`). De oudere namen van de app (`--background`, `--muted`, `--primary`, de schalen ink, sand,
  stone en electric) verwijzen nu naar het ontwerpsysteem, zodat een scherm dat nog niet herbouwd is er al op lijkt. De
  typeschaal van het ontwerpsysteem zijn Tailwind-groottes (`text-nav`, `text-label`, `text-body`, …), met hun gewicht;
  `lib/cn.ts` kent ze, zodat tailwind-merge ze niet als kleur ziet.
- **Donker (V3-10).** Dezelfde rollen op lage helderheid: de shell `#131211`, de werkplek `#1d1c1a` erboven, zwevende
  lagen `#262523`. Eén afwijking van betekenis: Energetic Blue is op donker te donker voor tekst, dus `--blue` (tekst,
  focusrand, pictogrammen, wat loopt) is daar `#a3a3ff`, en de primaire knop en elke blauwe vulling gebruiken `--blue-fill`
  (`#4a4aff`, witte tekst 5,6:1). Gemeten: inkt, gedempte inkt, kicker, blauw, groen, amber en rood halen 4,5:1 op de
  werkplek, de shell en de zwevende lagen.
- **Knoppen.** De varianten van de app volgen de rollen van het ontwerpsysteem: `primary`, `secondary` (en `outline`,
  dezelfde canvasknop), `ghost` (wordt rood bij hover: voor weigeren, ongedaan maken, overslaan en verwijderen), `quiet`
  (28px tekstknop) en `link` (een tekstactie in een zin). Een rode knop heeft het ontwerp niet: de bevestiging van iets
  dat niet terug kan (Undo, verwijderen) is ghost, zodat Cancel de zwaarste van de twee is. Twee hoogtes: 34px en 28px.
  Elke knop draagt `data-variant`; tests zoeken daarop.
- **Links en tags.** Elke tekstlink is neutrale inkt met een onderstreping (`TEXT_LINK` in `components/ui/button.tsx`),
  ook "Open", "Review again" en "All sessions", en een link in een antwoord (`.bw-prose a`): blauw is verdiend
  (README), alleen voor wat gekozen is, wat loopt, de focusrand en de ene primaire knop. De weg terug is een kruimel:
  gedempte inkt die bij hover vol wordt, zonder onderstreping (`CRUMB_LINK` in `components/top-bar.tsx`), in de balk
  ("Projects") en boven een titel ("‹ Updates", "‹ Routines"). Een vaste tag is ook neutraal, zoals de Demo-badge en
  "From you"; het ontwerp geeft alleen "Recommended", de kicker van een vraag en de soort van een bestand een blauwe
  tint.
- **Meldingen (toast).** Nu een donkere pil onder de kop van de werkplek, zoals in het ontwerp. Het ontwerp wil er geen
  fouten in; de app meldt er nog wel fouten mee, tot stap 5 die naar de plek van de fout brengt.
- **Engels (stap 2).** Alle teksten in `copy.ts` en `copy/` zijn Engels, en ook de foutmeldingen van de backends. Datums en
  getallen staan in `en-GB` (`LOCALE` in `lib/format.ts`); sorteren op naam blijft Nederlands, omdat de inhoud dat is. De
  demo houdt Nederlandse inhoud: wat de agent zegt en wat de gebruiker schreef (V3-2).
- **Mijn agent op schijf.** De map en de opgeslagen naam van het persoonlijke project blijven "Mijn agent"
  (`PERSONAL_PROJECT_NAME` in `@bonzaiwork/policy`); de app noemt het "My agent". Dat de lijsten de naam van de app tonen
  in plaats van de opgeslagen naam, komt in stap 5.
- **De naam (V3-14).** `productName` is "Bonzai", dus de app heet `Bonzai.app`. De `appId`, de map met gegevens, de
  sleutelhanger en `~/BonzaiWork` blijven, zodat niemand iets kwijtraakt. Een oude `BonzaiWork.app` blijft bij een tester
  naast de nieuwe staan: dat hoort in de releasenotitie.
- **Shell (stap 3).** Vensterbalk 50px, zijbalk 240px, kop 52px. De knoppen terug, vooruit en zijbalk zijn uit de
  vensterbalk; hun sneltoetsen blijven. Onder 920px opent de menuknop de zijbalk als paneel (V3-11). De Gateway-pil is
  groen als de verbinding er is, amber met "locked" zonder toegangscode en grijs tijdens het controleren; op Windows en
  Linux staat hij links (V3-15).
- **De status van een sessie.** De tekens van SessionStatus: loopt, wacht op jou, klaar en mislukt. "Klaar" betekent:
  klaar terwijl je elders was, tot je de sessie opent. Wat wacht en wat loopt, staat bovenaan in Recent.
- **De kop van de sessie (stap 4).** Het broodkruimelpad "Project / Session"; een klik op de titel hernoemt. De pil
  "Only you" is een status (V3-7). Het ···-menu volgt het ontwerp: Rename, Pin, Move to group (tot stap 6 "Move to
  project" brengt), Model (tot de modelkeuze in de composer staat), Visibility, Session info, Archive en Delete. Onder
  Visibility staat "Only you" aangevinkt, en "Share with team…" start `/share`; in een project zonder teamkennis staat
  daar de weg om die toe te voegen, en in My agent niets. Net als in het ontwerp zijn "Make a copy", de uitvoermodus (die
  staat in de instellingen van het project) en de keuze van agent (V3-5) uit het menu. De tabbladen Answer en Sources
  zijn weg: de bronnen komen in de Worked-regel van elk antwoord (stap 4b).
- **Het gesprek (stap 4b).** De vraag is een warm blok dat bovenaan blijft staan zolang het antwoord gelezen wordt, met
  een schaduw alleen als hij vastzit; zonder "You" en zonder tijd. Kopiëren, verder in een kopie, terugdraaien en een
  routine maken staan in een kleine werkbalk op de onderrand, bij hover: het ontwerp heeft ze niet, maar ze hebben geen
  andere plek. Een antwoord staat in de volgorde waarin het gebeurde: elke reeks stappen is een Worked-regel met de
  bronnen als chips, met de tekst ertussen. Live staan de stappen op een blauwe lijn, en een cursor volgt de tekst
  zolang de agent schrijft, niet als hij op jou wacht. Elk antwoord eindigt met één voettekst "Copy · 14:04", met "Try
  another model" erbij. De leeskolom (720, 780 of 840px) volgt de breedte van het chatpaneel, niet die van het venster.
- **Beslissingen (stap 4c).** De toestemming en de vraag staan in het gesprek, aan het eind van hun antwoord, niet meer
  boven de composer; een nieuwe beslissing brengt de pagina daarheen. ⏎ en esc werken op de kaart zoals voorheen, maar
  de knoppen tonen de toetsen niet meer, zoals in het ontwerp. Een optie die eindigt op "(Recommended)" of
  "(Aanbevolen)" krijgt het label "Recommended".
- **De composer (stap 4d).** Het vak van het ontwerp: 22px rond, de focus op het hele vak, één balk met knoppen van
  32px. De knop "Add context with @" is weg: de placeholder zegt dat `@` een bestand toevoegt. De regel met de toetsen
  voor sturen en wachten is weg; de wachtrij komt in de QueueTray.
- **De modelkeuze (V3-8).** Met de vier Bonzai-modellen op de key zegt de pil "Auto · Executor" en kiest de schuif
  van Faster naar Smarter; "Models" opent de andere modellen van de key. Een nieuwe sessie begint op het
  standaardmodel van het project, en dat is voor een nieuw project Auto · Executor. Model staat niet meer in het
  ···-menu. De demo heeft de vier modellen; `?auto=deels` laat er twee weg. De kiezer opent onder zijn pil, en
  erboven alleen als hij daaronder niet past; het ontwerp opent hem altijd naar boven (18 december 2026).
- **De effort-knop (18 december 2026).** Een model uit de lijst neemt de kop van de kiezer over, en de schuif wordt
  zijn effort-knop: precies de standen die LiteLLM voor dat model geeft (`supported_reasoning_efforts`, zie de
  kennisbank, "De effort-standen komen uit LiteLLM"). Elke stand heeft overal dezelfde naam en regel (Off, Minimal,
  Low, Medium, High, Extra high, Max); de uiteinden van de as zijn de eerste en de laatste stand, zoals in het
  prototype. De knop begint op Medium, of anders op de middelste stand (bij twee de snelste). Een model met minder dan
  twee standen krijgt een regel in plaats van de knop. De stand gaat mee met het model van de sessie en met het
  standaardmodel van een project; een opgeslagen stand die het model niet meer heeft, valt terug op Medium (of de
  middelste). Instellingen → Agent → Model heeft dezelfde kiezer.
- **Alle modellen, sterren (18 december 2026).** Een project kan de modellen van zijn key niet meer beperken; de
  lijsten die projecten hadden, zijn één keer gewist. Sterren staan op het apparaat en gelden voor alle projecten; tot
  de gebruiker er één zet of weghaalt, zijn de voorkeursmodellen van de build de gesterde. Gesterde modellen staan
  bovenaan in de kiezer (onder "Starred", de rest onder "All models") en onder "Try another model". Het venster
  "New project" vraagt geen model meer, en "Check again" staat nu bij Access, naast het aantal modellen van de key.
- **De wachtrij (QueueTray).** Terwijl de agent werkt, zet ⏎ een bericht in de wachtrij van de sessie, en ⌘⏎ geeft
  het meteen aan de agent, die het meeneemt in wat hij doet. Dit is omgedraaid ten opzichte van v2, waar ⏎ stuurde. De
  wachtrij staat in een lade boven de composer, met de tabbladen Queue, Steps en (als er subagents zijn) Subagents.
  Elk bericht in de wachtrij heeft "Send now", Edit en Remove; na elke beurt gaat het volgende bericht weg. Een
  wachtrij blijft bewaard als je van tabblad wisselt, zolang de app open is.
- **App-chips (V3-9).** Noemt de vraag een verbinding van het project, bij de naam of een deel ervan dat de app noemt
  (niet "google" of "online"), dan staat die als chip op de balk: groen met ✓ als hij verbonden is; met een stippellijn
  als hij een aanmelding nodig heeft of mislukt is, en doorgestreept als hij uit staat. Die laatste twee leiden naar de
  verbindingen van het project. **Nog open:** "Connect" opent nu niet meteen de inlogpagina van de app, zoals het
  ontwerp wil. De app kan die aanmelding nog niet zelf starten; dat doet de engine pas als de agent de app gebruikt.
  Aan een verbinding "uit voor deze vraag" zetten kan nog niet: de engine kan dat niet per bericht.
- **Het zijpaneel (stap 4e).** Een kaart op het warme verloop van het paneel, met een balk van 52px met tabbladen: elk
  document dat in de sessie geopend werd, blijft een tabblad tot je het sluit; het laatste sluiten sluit het paneel.
  Het open document komt uit het adres (`?bestand=`), dus een link opent het nog steeds. Show in folder en Reload staan
  in de balk; het pad staat als kicker boven het document, dat in de Markdown van het paneel staat, met de eigen kop van
  het document en hoogstens 680px breed. Tussen chat en paneel zit de greep van het prototype: slepen, dubbelklikken
  voor de standaardbreedte, ← en →. De breedte wordt per computer onthouden; de chat houdt altijd 448px. Het tabblad
  Browser (de browser in de app) komt in stap 6, met de HTML-bestanden.
- **Kaarten in het antwoord (stap 4c).** Maakte de agent een takenlijst (`todowrite`), dan staat de laatste stand als
  PlanCard na de eerste Worked-regel. Een bewerking met de oude en de nieuwe tekst staat als DiffCard onder de
  Worked-regel van zijn reeks, met − en + voor elke regel, en View opent het bestand naast het antwoord. Undo op een
  bewerking komt in stap 6 (V3-9). Een subagent staat als kaart met zijn uitkomst, de duur en Open. De demo heeft
  in het weekoverzicht een takenlijst en een bewerking.
- **De beurtenbalk en de rest (stap 4f).** Rechts in de chat staat per vraag een streepje, het streepje van de vraag
  in beeld blauw; hover of focus toont de vraag, een klik brengt hem bovenaan. Alleen bij twee vragen of meer, en niet
  in een paneel smaller dan 520px. Een tabel in een antwoord is zo breed als zijn kolommen, met de rand eromheen
  (ChatTable). Een codeblok in een antwoord krijgt rechtsboven een kopieerknop (CodeCard), niet tijdens het schrijven.
  **Nog open:** de MediaCard en de afbeeldingenviewer (er komen nog geen afbeeldingen in antwoorden), en de
  bestandsnaam boven een codeblok.
- **Na de reviews van stap 4.** Een foutmelding van de backend komt uit één tabel (`backend/errors.ts`): de live- en de
  demo-backend geven alleen de code, de status en voor het logboek wat ze weten, en de zin is die van de code in
  `copy/server.ts`. De codes die de app zelf geeft (een onleesbaar antwoord, iets wat deze versie nog niet kan) staan
  daar ook. Eén agent zonder keuze (V3-5) komt uit één hook (`useSessionAgent`). De toestemmingskaart zegt wie een
  wijziging aan een bestand ziet (alleen jij: niets gaat naar het team zonder Share with team) en toont het verzoek
  zoals de engine het stuurde onder Technical details; Always allow noemt het project. Eén naam per actie (C2): een
  vraag bevestig je (Confirm, Confirmed), een bestand schrijven heet overal veranderen (Change files, Changing,
  Changed). Een open beslissing is het focuspunt: is hij hoger dan de ruimte, dan staat zijn bovenkant onder de vraag
  die bovenaan blijft staan, en de lade met de stappen wijkt zolang er niets in de wachtrij staat. Het project My agent
  heet in de app My agent; de map houdt de opgeslagen naam (`projectName`, `useProjectName`). Niet overgenomen: Show in
  folder als uitgeschakelde knop in de browser, want de app draait altijd in het bureaubladvenster, waar de knop er is;
  de menuknop voor een smal venster staat er al (links in de vensterbalk).
- **De andere schermen (stap 5).** Elke pagina heeft de balk van 52px met waar je bent en de acties, en daaronder de
  titel van 30px. De projectpagina's ook: "Projects / <naam>", met de projectwisselaar op de naam, en het pictogram
  van het project voor de titel, op elk tabblad gelijk. De zandband en "New project" op een projectpagina vervallen:
  een nieuw project begin je op Projects. My agent heeft geen kruimel Projects, want het staat niet in die lijst. For
  you toont de toestemmingen en vragen met de kaarten van het gesprek (één onderdeel), met waar ze vandaan komen en
  Open session; nergens staan nog toetschips op knoppen. Elke sessie in een lijst krijgt het statusteken van het
  ontwerp, met het woord achteraan in de regel. Het project My agent heet overal My agent (`useProjects`); de naam is
  geen instelling, want het heeft er maar één (besluit C5).
- **Fouten (stap 5).** Een toast bevestigt alleen (de Toast van het ontwerp: nooit fouten). Een fout met een eigen
  plek staat daar (`InlineError`): een kaart van een toestemming of vraag zegt het in de kaart. Een fout zonder eigen
  plek staat bovenaan de werkplek, in de kleuren van ToolError en met de oplossing ernaast (`reportFailure`), tot je
  hem sluit, de oplossing gebruikt of er een nieuwere komt; een andere pagina ruimt hem op. Wat hier niet kan, zoals
  eerst je naam invullen, staat er met een slot in neutrale inkt.
- **Staten zonder ontwerp (V3-12).** Ze bestonden al in v2 en volgen sinds stap 1 de tokens: geen toegangscode,
  gestopt door jou, de AI service gestopt, de Gateway niet bereikbaar, laden (skeletons), leeg, en een bevestiging
  vóór verwijderen.
- **Nog open na stap 5.** (1) Een sessie in My agent staat niet in Recent sessions en niet op Sessions, ook als je
  hem zelf begon: de eigen automatische runs van My agent (de rondes van Vandaag, dromen) draaien in hetzelfde
  project. Voorlopig blijft dat zo; de eigenaar komt erop terug (18 december 2026). (2) De serverpakketten van de
  breinen en Vandaag schrijven nog enkele zinnen voor de gebruiker in het Nederlands; de app toont ze zoals ze komen.
  Beter: de server stuurt een code en de app zegt de zin uit `copy`, zoals de planner van routines nu doet (stap 6).
  Dat wacht tot na de eerste release (de eigenaar, 18 december 2026).
- **Gedrag op de engine (stap 6).** My agent is de agent van elke sessie in elk project (V3-5): de agent "agent" van
  het harnas, dat hem in de config van de engine voor elk project zet; zolang de engine hem in een project niet kent
  (een oudere server), de standaard van de engine. Undo op een wijziging draait de sessie terug vanaf het bericht met
  de wijziging (de engine draait per bericht terug), nadat een vraag zegt dat ook alles daarna teruggaat; de melding
  biedt Restore. Een HTML-bestand opent in het tabblad Browser van het zijpaneel: een tabblad met een wereldbol, een
  adresbalk met het pad en de pagina in een sandbox, waarin haar scripts werken maar niets van de app bereiken. Een
  beslissing blijft naast haar beurt staan, op deze computer bewaard, omdat de engine er geen kaart uit kan
  terugbouwen: na weigeren "Review again", dat de agent met een vervolgbericht vraagt het opnieuw te vragen; na een
  antwoord "Update", dat "About “<vraag>”: " in de composer zet, zodat je vervolgbericht het nieuwe antwoord geeft.
- **Nog open na stap 6.** (1) Move to project: de engine heeft geen route om een sessie naar een andere map te
  verplaatsen, en een verplaatsing alleen in de app laat de agent in de map en met de toegangscode van het oude
  project werken. Tot de engine het kan, blijft Move to de groepen tonen. Zolang er geen opzet is voor hoe het
  verplaatsen werkt, biedt de app Move to project nergens aan (de eigenaar, 18 december 2026). (2) Een weblink opent
  nog in de browser van het systeem: een willekeurige website laadt niet in een frame in de app; daarvoor is een
  browservenster in de desktop-shell nodig. Komt dat er, dan opent een aanmeldpagina nog steeds in de browser van het
  systeem, nooit in Bonzai zelf (V3-9). (3) De inspanningsknop is sinds 18 december gebouwd: zie "De effort-knop" hierboven.
- **Na de reviews van stap 6.** De planner van routines bewaart waarom een run mislukte of een routine aandacht nodig
  heeft als code (`RunProblem`); de live-backend zegt hem met de zin uit `copy/server.ts`, de demo gebruikt die zin
  meteen. De woorden van een schema ("Every weekday at 09:00") staan in `copy` (`copy.routines.scheduleWords`); de
  feiten van een routine staan met een middot ertussen. In de wijzigingskaart staat View vóór Undo (eerst secondary,
  dan ghost), de vraag van Undo is één zin zonder beschrijving (P2), en het gekozen project op New session heeft de
  blauwe tint met blauwe tekst van het ontwerp. In de tweede ronde kwamen de links en tags hierboven erbij; een project
  zonder toegangscode op New session zegt zijn volgende stap nu in de Tooltip, zoals LockedButton, en de voorbeelden in
  de velden van een nieuwe verbinding staan in `copy`. In de derde ronde: een project zonder toegangscode op Projects
  heeft "Connect access code" als tweede regel (P4, `KeyLink`); de keuze van een model voor een nieuwe sessie zit in
  één hook (`useStartModel`), zodat ook de composer van For you de modelpil heeft (README van de Composer); de
  projectpagina geeft de composer bij aankomst geen focus als er een beslissing van het project boven staat (P7, T4);
  een routine zonder model vraagt overal "Choose another model" (C2). De werkwijzen van Bonzai (de commando's, de skill
  en de agent zelf) hebben hun Engelse naam en beschrijving in `copy` (`copy.settings.methods`): de beschrijving in hun
  eigen bestand is voor de agent en in zijn taal (V3-2). En de werkplek is gepositioneerd, zodat tekst die alleen voor
  schermlezers is (`sr-only`) binnen de werkplek blijft en het venster niet hoger maakt dan het scherm. In de vierde
  ronde: "Show 5 more" in plaats van "More 5" (een label begint met het werkwoord); de lege staten van My agent zeggen
  hoe je ze vult (C6); het standaardmodel van een project heet overal "Default model"; een routine zonder model is
  geblokkeerd, geen beslissing: het pictogram is neutraal en Run now staat er met een slot en de reden (C5, P4); een
  routine op `#/routines` zegt in de balk "Routines / <naam>" (`Crumbs`, zoals de projectpagina's); Session info is
  292px breed met hoeken van 14px, zoals het ontwerp. Niet overgenomen: een volgende stap naast "Failed" op Projects
  (de tweede regel is al de link naar de sessie die mislukte, en die zegt wat er gebeurde en wat je kunt doen); de
  instructie van een routine op wit (het is de vraag van de gebruiker, en die heeft in het ontwerp het warme vlak);
  "sync" vermijden (het woord van de clouddiensten zelf); en een ander voorbeeld in het veld voor een map buiten het
  project (het veld wil een pad). In de vijfde ronde: een geslaagde run is "✓ Done" in groen, zoals de Badge `done` van
  het ontwerp (`DoneBadge`, ook bij een subagent); taken in notities die nog niet in de takenlijst staan, heten zo, niet
  "plain text" (C3); "Default model", "Choose another model" en "Show 5 more" staan elk één keer in `copy`. Niet
  overgenomen: een woord naast de stip van Bonzai Gateway (het ontwerp toont een stip en de naam, en "Connected to …"
  bij hover). In de zesde ronde: de projectpil in een composer is 32px, zoals elke knop daar (Composer); "Waiting for
  you" bij het dagplan in zinshoofdletter; de getallen, tijden en datums in een `MetaLine` en bij Today zijn tabulair.
  Niet overgenomen: de rijen van Today terug naar 48px (het zijn rijen van twee regels, titel en feiten; S2 rekent met
  rijen van één regel); "Create routine" in plaats van "New routine" (de app opent een formulier overal met "New …":
  New session, New project, New skill; de knop in het formulier zegt wat hij doet); en Run now met een slot in de rij
  van een routine zonder model (de rij biedt haar ene oplossing, het model kiezen; Run now in het ···-menu is
  uitgeschakeld). **Nog open:** labels voor schermlezers die een onderdeel uit copy en een naam samenstelt
  ("Maandafsluiting voorbereiden: More", "Bonzai Gateway: Access code connected") horen als hele zin in `copy`; dat is
  een ronde door de hele app. En `/delen or /share` bij de werkwijze Share with team, en `/delen` in het
  `/`-menu, waar dezelfde werkwijze twee keer kan staan. Beide namen blijven staan, zoals besluit A26 zegt (de
  eigenaar, 18 december 2026).
