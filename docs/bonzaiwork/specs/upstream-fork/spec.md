# De fork van OpenWork en het aanhaakpunt: specificatie

Hoe BonzaiWork op OpenWork staat: wat van ons is en wat van upstream, het ene aanhaakpunt in de server waar alle
serverfuncties van BonzaiWork aan hangen, de lijst van wijzigingen in upstream-bestanden, en hoe een nieuwe versie van
OpenWork binnenkomt. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. De fork staat op OpenWork `v0.18.66`, gemerged op 14 november 2026. Twee onderdelen van het aanhaakpunt dienen functies achter een vlag die uit staat: connecties per map en de plaats van een nieuwe sessie. De sync bij een echt conflict werkt niet: vijf keer gemeten in november 2026 (BG-01). Daarna is er geen release meer overgenomen. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [README](../../README.md), [referentie](../../referentie.md) (de oorspronkelijke opdracht), `PATCHES.md` en `bonzaiwork.upstream.json` in de root, [server-hooks](../../kennisbank/knowledge/architectuur/server-hooks.md), [upstream-laag](../../kennisbank/knowledge/architectuur/upstream-laag.md), [releasestroom](../../kennisbank/knowledge/architectuur/release-stroom.md), [metingen van delen op verzoek](../../to-do/delen-op-verzoek-metingen.md) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/platform/`](../../kennisbank/knowledge/besluiten/platform/), de [gouden regel](../../kennisbank/knowledge/eisen/gouden-regel.md) en [niet doen](../../kennisbank/knowledge/eisen/niet-doen.md) (bijlage A) |
| **Grenst aan** | [litellm-en-keys](../litellm-en-keys/spec.md): de provider, de proxy en de keys. [engine-en-toegang](../engine-en-toegang/spec.md): welke regels de AI krijgt en wanneer de enginemappen opnieuw laden. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): de Electron-entry, de builder-config, de installer. [releaseschakelaars](../releaseschakelaars/spec.md): wat de vier vlaggen doen. [ontwikkelproces](../ontwikkelproces/spec.md): de CI, de controle vóór de push, promoveren naar `main`. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de eigen clients van de app. Wat een hook inhoudelijk doet, staat bij de functie: [my-agent](../my-agent/spec.md), [my-agent-opslag](../my-agent-opslag/spec.md), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md), [teamkennis](../teamkennis/spec.md), [routines](../routines/spec.md), [voor-jou](../voor-jou/spec.md), [feedback](../feedback/spec.md), [personal-connections](../personal-connections/spec.md), [project-chat-root](../project-chat-root/spec.md). |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet wat er
  moet komen. Waar een document en de code verschillen, volgt ze de code en noemt ze het verschil in §13.
- De gebruikers van dit onderwerp zijn vooral bouwers: wie een serverfunctie schrijft, wie de fork bijhoudt, en de
  ontwikkelagent die dat werk doet. De namen van hooks, hostleden, bestanden, commando's en branches die zij zien, staan
  daarom ook in scenario's en eisen, in codeopmaak. Dat zijn contractnamen. Namen van binnen de code staan in het plan.
- Teksten van de app, de server en de scripts staan zoals ze verschijnen, tussen aanhalingstekens. Die van de server en van
  de controle zijn Engels; het rapport bij een sync is Nederlands.
- Nummers: `D` doel, `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `OV` open vraag, `K` tegenspraak tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt: een harde eis (`E3`), een besluit (de bestandsnaam of het id), een
  bevinding uit de bouw (`G11`), `PATCHES.md`, of `code` als alleen de code het zegt. "Afgeleid" betekent: geen bron zegt
  het zo, het volgt uit de code.
- Merktekens: **[VLAG UIT]** gebouwd, achter een schakelaar die standaard uit staat. **[NIET GEMETEN]** niet getest op dat
  platform of met het echte systeem. **[OPEN]** de eigenaar moet nog beslissen. Zonder teken: gebouwd en werkt in de echte
  app of in de repository.

## 1. In het kort

BonzaiWork is een fork van OpenWork, een open-source desktop-app voor werken met AI. BonzaiWork gebruikt daarvan de
Electron-schil, de lokale server en de engine. De schermen, de koppeling met LiteLLM, de breinen, de routines en de rest
zijn eigen code.

OpenWork verandert snel: een release om de paar dagen, honderden commits per maand. Om die te kunnen blijven overnemen, geldt
één regel: **importeren, niet aanpassen**. Eigen code staat in eigen mappen. Moet een bestand van OpenWork toch veranderen,
dan zo weinig mogelijk, en met een regel in `PATCHES.md` die zegt waarom. Een controle in de CI bewaakt dat.

De server van OpenWork heeft daarom één algemeen aanhaakpunt. De omgevingsvariabele `OPENWORK_SERVER_HOOKS` wijst een module
aan; die module geeft de server hooks: extra routes, de lijst van toegestane providers, regels voor de engine, en nog enkele
andere. De module krijgt een klein `host`-object terug, en verder niets van de server. Zonder de variabele gedraagt de server
zich als OpenWork, op twee kleine punten na (FR-007). BonzaiWork levert precies één module, een bundel van zes eigen
pakketten. De desktop-app zet de variabele bij de start.

Elke dag kijkt een workflow of er een nieuwe release van OpenWork is. Dan maakt hij een branch `upstream-sync/<tag>` met die
release erin, en een PR naar `nightly` met een rapport: wat er veranderde, welke patches geraakt zijn en wat iemand moet
nakijken. Er staat hooguit één zo'n PR open, en mergen doet altijd een mens. Botst de release met onze wijzigingen in
upstream-bestanden, dan mislukt het maken van de PR (BG-01).

Op de peildatum zijn er 12 gewijzigde upstream-bestanden en 14 nieuwe bestanden in mappen van upstream.

## 2. Waarom

**Upstream moet mergebaar blijven (`E3`).** BonzaiWork wil de verbeteringen van OpenWork blijven krijgen. Upstream had bij
het begin ongeveer 790 commits per 30 dagen en een release elke 2 à 4 dagen. Een fork die overal in die code wijzigt, is na
een paar weken niet meer bij te werken. De grondgedachte staat in de opdracht: een import van upstream-code geeft bij een
merge nooit een conflict, een wijziging in een upstream-bestand wel. Verandert upstream iets waar wij op leunen, dan blijkt
dat als compileerfout in onze code, en die is te vinden en te herstellen.

**Eén aanhaakpunt, en algemeen.** BonzaiWork heeft eigen routes in de server nodig, waaronder een proxy die het antwoord van
een model direct doorstroomt. Het bestaande uitbreidingsmechanisme van OpenWork kan dat niet: dat is JSON in, JSON uit. Een
patch per functie zou de lijst laten groeien. Daarom is er één aanhaakpunt, zonder logica van BonzaiWork. Breinen,
routines, Voor jou en feedback kwamen er bij zonder nieuw gepatcht bestand. En omdat het algemeen is, kan het aan upstream
aangeboden worden; dan vervallen de patches.

**Een smalle host.** De module krijgt geen onderdelen van de server zelf, alleen het `host`-object. Zo blijft zichtbaar waar
BonzaiWork op leunt, en breekt een verbouwing binnen de server niet meteen onze pakketten (afgeleid uit de opzet; de code
zegt alleen dat de module geen serverinternals krijgt).

**Eén slot op providers is niet genoeg.** De server bepaalt welke providers hij aan de engine doorgeeft, maar de engine
zoekt ze ook zelf, bijvoorbeeld in de `opencode.json` van een project. In een proef slaagde een sessie met zo'n provider
gewoon. Daarom geeft het aanhaakpunt de lijst twee keer door: aan de poort van de server en als regel aan de engine.

**Een beurt hoort bij één project.** De engine zegt niet bij welke map een lopende sessie of een gebeurtenis hoort: elke
map hoort alles van de hele engine (gemeten). Voordat de server dat zelf uitzocht, telde een beurt in een ander project
mee als bezig in dit project, en kon werk onder de naam van een verkeerde sessie vastgelegd worden (`G11`). De server
zoekt het daarom zelf uit, op één plek, voor alle pakketten.

**Releases, niet de ontwikkelbranch.** Upstreams branch `dev` krijgt tientallen commits per dag. Een release is door
upstream gebouwd en uitgebracht. Een kale tag telt niet, want upstream zet de tag voordat de releasebuild geslaagd is.

**Een mens merget.** Een schone merge zegt niet dat het gedrag klopt. Bij `v0.18.65` veranderde upstream de keuze van de
geschiedenisdatabase, bij `v0.18.66` kwam er een provider bij die Claude Code op het apparaat gebruikt. Beide gaven geen
conflict, en beide waren zonder maatregel fout geweest voor BonzaiWork.

**De proef vooraf.** De aanpak is getoetst door de eerste versie op `v0.18.58` te bouwen en daarna `v0.18.63` te mergen: 450
commits en 3.258 gewijzigde bestanden van upstream. Er waren 3 conflicten: twee bij onze aanhaakpunten en één in de
lockfile. In eigen paden waren er geen, en onze code gaf geen typefouten. Conclusie toen: de aanpak is houdbaar.

Vier beloftes waar de rest uit volgt:

1. Zonder `OPENWORK_SERVER_HOOKS` doet de server wat OpenWork doet, op twee punten na (FR-047 en FR-049).
2. Elke wijziging in een bestand van upstream is te vinden, met de reden.
3. Een fout in één onderdeel van BonzaiWork houdt de server niet tegen, behalve als de module zelf niet klopt.
4. Er gaat vanuit de fork niets vanzelf naar upstream, en niets van upstream vanzelf naar gebruikers.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Upstream | – | `different-ai/openwork`, remote `upstream` | De repository van OpenWork, waar deze een fork van is. |
| Gouden regel | – | "importeren, niet aanpassen", README "Gouden regel" | Eigen code in eigen mappen; upstream-code importeren en eromheen bouwen. |
| Eigen pad | – | de lijst in `check-patches.mjs` | Een map of bestand van BonzaiWork. Staat niet in `PATCHES.md`. |
| Patch | – | rij in `PATCHES.md`, "patched upstream file" | Onze wijziging in een bestand dat ook bij upstream bestaat. |
| Nieuw bestand in een upstream-map | – | "new file in upstream folders" | Een bestand van ons buiten de eigen paden. Geeft zelden een conflict, maar heeft ook een rij. |
| Aanhaakpunt | – | `downstream-hooks.ts`, "extension point", "downstream" | De plek in de server waar een module van buiten hooks levert. |
| Hook | – | lid van het hooks-object | Eén ding dat de module levert: een lijst of een functie die de server op een vast moment aanroept. |
| Hooks-module | – | `OPENWORK_SERVER_HOOKS`, `server-hooks.js` | De module die de server laadt. |
| Host | – | `host`, `DownstreamServerHost` | Wat de module van de server terugkrijgt: 19 leden (§9). |
| Bundel | – | `packages/bonzaiwork-server-hooks` | De ene module van BonzaiWork, met de hooks van zes pakketten. |
| Project | "project" | `workspace`, `/workspace/:id` | Een id en een map. My agent is er in de server ook een: waar deze specificatie project zegt, valt My agent daar ook onder. |
| Thuis | – | `home` | De map van het project waar een sessie bij hoort. Niet de thuismap: dat is de persoonlijke map van de gebruiker op de computer. |
| Breinen | – | `packages/bonzaiwork-brains` | Het pakket voor My agent en teamkennis. |
| Instructie-ingang | – | `instructions/entries` | Een benoemd stuk extra instructie dat de server per sessie bij de engine zet. |
| Uitvoermap | – | `directory`, execution directory | De map waarin de engine de sessie draait. Bijna altijd gelijk aan het thuis. |
| Beurt | – | `session.execution.*`, activity | Eén keer werken van de AI in een sessie, van start tot einde. |
| Upstream-basis | – | `commit` in `bonzaiwork.upstream.json` | De commit van upstream die in de fork zit. De controle vergelijkt daarmee. |
| Sync-PR | – | `upstream-sync/<tag>` | De PR die één release van upstream in `nightly` brengt. |
| Raakvlak | – | "watchlist" | Een upstream-bestand waar we op leunen en dat de sync apart meldt. In de regel wijzigen we het niet. |
| Provider | – | `provider` | Een aanbieder van modellen, zoals de engine hem kent. BonzaiWork laat er één toe: `litellm`. |
| Host-token | – | header `x-openwork-host-token` | Bewijs dat een verzoek van het beheerde venster komt. |
| Clienttoken | – | `Authorization: Bearer …` | Het gewone toegangsbewijs van de app bij de server. |

Woorden met meer dan één betekenis:

- **Host** is hier het object dat de module krijgt. Het host-token is een toegangsbewijs, en een git-host is een dienst als
  GitHub.
- **Fork** is de repository (deze fork van OpenWork), en ook een sessie die uit een andere gesplitst is.
- **Hook** is hier een hook van de server. De hooks van git en van Claude Code horen bij
  [ontwikkelproces](../ontwikkelproces/spec.md).
- **Policy** en **permission** zijn twee soorten regels van de engine: een policy sluit iets uit of laat het toe, een
  permission kan ook vragen aan de gebruiker.
- **Thuis** gaat over de sessie; de **thuismap** is de persoonlijke map van de gebruiker op de computer.
- **`dev`** is upstreams ontwikkelbranch, en in onze repository de spiegel daarvan. Er wordt niet op gewerkt.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een release van upstream is over te nemen zonder conflicten in eigen code, en met zo weinig mogelijk in
  upstream-bestanden (`E3`).
- **D-2** Een nieuwe serverfunctie van BonzaiWork vraagt geen nieuw gepatcht bestand (`readme/afwijking-3`).
- **D-3** Elke afwijking van upstream staat met reden op één plek, en dat kan niet ongemerkt achterlopen (gouden regel).
- **D-4** De server blijft zonder onze module een gewone OpenWork-server, zodat het aanhaakpunt aan upstream aan te bieden is.
- **D-5** De gebruiker krijgt nooit een update of een release van OpenWork in plaats van BonzaiWork (`teamkennis/OV-01`,
  README).

**Bewust niet gebouwd**

- **Het uitbreidingsmechanisme van OpenWork gebruiken** (`apps/server/src/extensions/`). Het kan geen doorstromende proxy
  dragen (`readme/afwijking-3`).
- **De schermen van OpenWork aanpassen of importeren.** Importeren mocht van de opdracht, maar de app doet het niet. Eén
  scherm sleepte 499 bestanden mee, met cloudcode, analytics en telemetrie, en die bestanden veranderen steeds
  (`readme/afwijking-2`; [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **Rebasen op upstream.** De geschiedenis moet terug te volgen blijven en meer mensen werken eraan (referentie §5.2).
- **Upstreams `dev` of een kale tag mergen** (`kennisbank/releases-mergen`).
- **Automatisch mergen van een sync-PR.** Mergen doet een mens (`kennisbank/releases-mergen`).
- **Een eigen aftakking van de Electron-schil.** De entry van BonzaiWork laadt de schil van upstream ongewijzigd
  ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **Een overlay in YAML voor de builder-config.** Dan zouden de schermen van upstream naast de onze komen en bleef hun
  publicatiedoel staan (`readme/afwijking-6`).
- **De workflows van upstream verwijderen of wijzigen.** Uitzetten op GitHub raakt geen bestand en geeft dus geen conflict
  (`kennisbank/upstream-workflows-uit`).
- **Een route die de Claude Code-koppeling van de engine weigert.** Dat kan niet zonder nieuwe patch, en de regels van de
  engine sluiten het gebruik al uit (`kennisbank/claude-agent-niet-weigeren`;
  [engine-en-toegang](../engine-en-toegang/spec.md)).
- **Iets uit `ee/` importeren of aanpassen.** Commerciële licentie (`E7`).
- **Een eigen updater.** De eerste release heeft er geen (`teamkennis/OV-01`). De updater van upstream staat uit (US-11).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Bouwer van een serverfunctie | Schrijft een eigen pakket met hooks. Kent alleen het contract van het aanhaakpunt, niet de server. |
| Ontwikkelagent | Doet hetzelfde werk. Leest de projectregels in `AGENTS.md`; Claude Code via `CLAUDE.md`. |
| Beheerder van de fork | Beoordeelt en merget de sync-PR, houdt `PATCHES.md` kloppend, beheert het secret en de instellingen op GitHub. |
| De bundel | Voegt de hooks van de zes pakketten samen en verbindt ze. |
| De server | Laadt de module, roept de hooks aan en geeft de host. |
| De engine | Draait de sessies. Krijgt de regels, de connecties en de globale instructies via de server. |
| Gebruiker van de app | Merkt hier zelden iets van. Wel: er is geen "Check for Updates...", en een sessie in een project met een onveilige context wordt geweigerd. |
| GitHub Actions | Draait de dagelijkse sync, de controle en het uitzetten van workflows. |
| Upstream (OpenWork) | Weet van niets. Kan later het aanhaakpunt aangeboden krijgen. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op onderwerp: eerst het aanhaakpunt (US-1 tot en met US-10), dan de app (US-11), dan het bijhouden van de fork
(US-12 tot en met US-16).

### US-1 Een serverfunctie toevoegen zonder upstream aan te raken (P1)

Een bouwer schrijft een functie met eigen routes. Hij levert hooks, en hoeft de server van OpenWork niet te wijzigen.

**Waarom P1.** Alles wat BonzaiWork in de server doet, loopt hierlangs.
**Los te toetsen.** `apps/server/test/downstream-hooks.test.ts` (laden, foute module, routes).

1. **Gegeven** geen `OPENWORK_SERVER_HOOKS`, of een lege, **wanneer** de server start, **dan** laadt hij niets en gedraagt hij
   zich als OpenWork, op twee punten na (FR-047 en FR-049).
2. **Gegeven** een absoluut pad of een file-URL naar een module met een functie als default export, **wanneer** de server
   start, **dan** roept hij die functie aan, wacht hij op het antwoord en controleert hij de vorm ervan.
3. **Gegeven** een module zonder functie als default export, **dan** start de server niet, met "OPENWORK_SERVER_HOOKS must
   default-export a function returning server hooks."
4. **Gegeven** een module die iets met een verkeerde vorm teruggeeft (bijvoorbeeld een hook die geen functie is, of een
   route met een onbekende soort toegang), **dan** start de server niet, met "OPENWORK_SERVER_HOOKS returned an invalid hooks
   object."
5. **Gegeven** een route van de module, **wanneer** er een verzoek op komt, **dan** gaat die route vóór een route van
   OpenWork met hetzelfde pad.
6. **Gegeven** een route met `:naam` in het pad of `/*` aan het eind, **dan** krijgt de module die delen los mee, de rest
   onder de sleutel `*`.
7. **Gegeven** een route met toegang `client` of `host-token` en een verzoek zonder het goede token, **dan** antwoordt de
   server 401 `unauthorized` en ziet de module het verzoek niet.
8. **Gegeven** een route onder `/workspace/:id/opencode2` of een ander pad van de engineproxy, **dan** werkt die route nooit:
   de server handelt die paden eerder af.

### US-2 De module start naast de server (P1)

**Waarom P1.** Een trage of kapotte functie mag de app niet onbruikbaar maken.
**Los te toetsen.** De tests van US-1 voor de host; een mislukte start van één pakket heeft geen test (SC-04).

1. **Gegeven** een geladen module met een `start`, **wanneer** de server zijn poort gebonden heeft, **dan** roept hij `start`
   aan met de host. Pas als die klaar is, start engine v2.
2. **Gegeven** een verzoek op een route terwijl `start` nog loopt, **dan** komt dat verzoek al bij de module. De routes van
   LiteLLM en de breinen wachten dan zelf, hoogstens 30 seconden, en geven daarna 503 `starting`, "BonzaiWork is still
   starting." Uitzondering: `GET /bonzaiwork/brains/capabilities` antwoordt meteen, ook tijdens het starten.
3. **Gegeven** een `start` die mislukt, **dan** staat dat in het logboek als "Downstream server hooks failed to start" en
   werken de server en de engine door.
4. **Gegeven** een `start` die lang duurt, **dan** wacht engine v2 zo lang mee (`BG-06`).
5. **Gegeven** een antwoord 503 `starting`, **wanneer** de app het krijgt, **dan** wacht zij tot de engine draait en probeert zij
   het hoogstens twee keer opnieuw. Blijft het antwoord hetzelfde, dan toont zij "Bonzai is still starting. Try again in 30
   seconds." ([frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).

### US-3 Alleen toegestane providers bereiken de engine (P1)

**Waarom P1.** Dit draagt de harde eis dat LiteLLM de enige provider is (`E4`).
**Los te toetsen.** `downstream-hooks.test.ts` en de E2E van LiteLLM, die via de `opencode.json` van een project een andere
provider probeert toe te laten.

1. **Gegeven** een module met een lijst van toegestane providers, **wanneer** de server providers aan de engine doorgeeft,
   **dan** gaan alleen die uit de lijst door, wat een organisatie of project ook instelt, ook zonder aanmelding bij de
   cloud van OpenWork.
2. **Gegeven** een project met een eigen provider in `opencode.json`, **wanneer** de engine die map laadt, **dan** is die
   provider uitgesloten, ook als het project hem in dezelfde config probeert toe te staan.
3. **Gegeven** een hook met extra regels waar er één over een provider gaat, **dan** vervalt die ene regel: alleen de lijst
   gaat over providers.
4. **Gegeven** geen lijst, **dan** geldt het beleid van OpenWork ongewijzigd.

### US-4 De engine blijft dicht als de context niet veilig is (P1)

Een onderdeel kan zeggen: deze map mag de AI nu niet openen. BonzaiWork gebruikt dat om geen oude teamkennis te laden als
teamkennis uit staat.

**Waarom P1.** Zonder deze controle leest de AI context die de gebruiker niet meer hoort te hebben, en dat geldt ook in de
eerste release, met alle vlaggen uit.
**Los te toetsen.** `downstream-hooks.test.ts` ("fails closed without exposing filesystem errors").

1. **Gegeven** een project waarvan de module de context afkeurt, **wanneer** de app iets aan de engine vraagt voor dat
   project, **dan** antwoordt de server 503 met de code van de module, en als tekst altijd "The workspace context could not be
   prepared." Een pad of een oorspronkelijke fout gaat niet mee.
2. **Gegeven** een fout zonder eigen code, **dan** is de code `workspace_context_unavailable`.
3. **Gegeven** een sessie die in een andere map draait dan die van zijn project, **wanneer** een beurt begint, **dan**
   controleert de server ook die andere map.
4. **Gegeven** teamkennis uit en teamcontext die niet uit de map te halen is, **dan** is de code `team_context_blocked`
   ([teamkennis](../teamkennis/release-switch.md)).
5. **Gegeven** de code `team_context_blocked`, **wanneer** de app die krijgt, **dan** toont zij "Bonzai couldn't prepare this
   project safely. Reopen the project and try again." en probeert zij het niet vanzelf opnieuw.

### US-5 Een beurt telt bij precies één project (P1)

Onderdelen die op beurten reageren (vastleggen in My agent, routines, de keuze van de key) moeten weten welk project het is.

**Waarom P1.** Fout toeschrijven betekent werk vastleggen onder een verkeerde sessie, of de key van een ander project
gebruiken.
**Los te toetsen.** `downstream-hooks.test.ts`, met een nagespeelde engine waarvan elke stroom alles hoort.

1. **Gegeven** een sessie in een project, **wanneer** een beurt begint en eindigt, **dan** krijgt elke luisteraar één keer
   "loopt" en daarna één keer "klaar" met de uitkomst (geslaagd, mislukt of onderbroken), met het id van dat project.
2. **Gegeven** een project in de map van een ander project (elk project ligt in My agent), **dan** telt de beurt alleen bij
   het project waarvan de map gelijk is aan het thuis, niet bij de map erboven.
3. **Gegeven** een subtaak, **dan** telt hij bij het project van zijn ouder.
4. **Gegeven** een thuis dat geen project is, **dan** meldt de server niets.
5. **Gegeven** een thuis dat niet te lezen is, **dan** probeert de server het na 250 milliseconden en na 1 seconde
   opnieuw. Lukt het niet, dan staat er één waarschuwing in het logboek en gaat die gebeurtenis niet door.
6. **Gegeven** een lopende sessie met een onleesbaar thuis, **wanneer** een onderdeel vraagt wat er loopt, **dan** telt die
   sessie 10 minuten lang in elk project mee, vanaf de eerste fout. Liever te lang wachten dan te vroeg vastleggen.
7. **Gegeven** een project dat net gemaakt is, **wanneer** een onderdeel vóór de beurt om volgen vraagt, **dan** opent de
   server de stroom meteen en zegt hij binnen ongeveer 3 seconden of het gelukt is. Zonder die vraag kan het 5 seconden duren,
   en de engine speelt niets opnieuw af.

### US-6 Een onderdeel stuurt de engine bij terwijl de app draait (P1)

**Waarom P1.** De modellijst, de hulpmiddelen van My agent en de instructies veranderen tijdens het gebruik.
**Los te toetsen.** `downstream-hooks.test.ts` ("host: …").

1. **Gegeven** een nieuwe lijst modellen, **wanneer** LiteLLM die doorgeeft, **dan** hoort het of er iets veranderde, en
   krijgt de draaiende engine hem. Draait de engine niet of lukt het niet, dan zet de server het klaar en probeert hij het
   later, als alles stil is.
2. **Gegeven** gewijzigde globale instructies, skills, commando's of agents, **wanneer** een onderdeel ze zet, **dan** gelden ze
   in elke sessie van elk project, ook in subtaken. Wat niet meer in de lijst staat, verdwijnt.
3. **Gegeven** gewijzigde regels voor mappen die al open zijn, **wanneer** een onderdeel de mappen opnieuw laat opbouwen,
   **dan** gelden de nieuwe regels en registreert de server meteen daarna de connecties opnieuw. Open vragen in sessies
   vervallen daarbij, dus het onderdeel wacht tot er niets loopt.
4. **Gegeven** een onderdeel dat zelf een sessie start (een routine), **dan** loopt dat verzoek via dezelfde weg als de
   sessies van de app: met de connecties, de providers en de instructies klaar. Het kan opvragen op welk model een nieuwe
   sessie in dat project begint.

### US-7 Eén bundel, waarin een kapot onderdeel de rest niet meeneemt (P1)

**Waarom P1.** De server kent maar één module.
**Los te toetsen.** `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts`.

1. **Gegeven** de bundel, **wanneer** de server hem laadt, **dan** zijn de hooks van LiteLLM, de breinen, routines, Voor jou,
   feedback en connecties samen één set.
2. **Gegeven** twee pakketten met dezelfde methode en hetzelfde pad, **dan** laadt de bundel niet: "Route <methode> <pad> is
   registered twice." De server start dan niet.
3. **Gegeven** een pakket dat niet start, **dan** starten de andere wel en staat er één regel in het logboek: "LiteLLM hooks
   failed to start", "Brains failed to start", "Routines failed to start", "Vandaag failed to start" of "Personal connections
   failed to start".
4. **Gegeven** breinen waarvan de start mislukt vóór de context is goedgekeurd, terwijl teamkennis uit staat (de standaard),
   **dan** is de lijst met modellen er wel, maar weigert de server elk verzoek aan de engine met 503 `team_context_blocked`
   (`BG-05`).
5. **Gegeven** breinen waarvan de start daarna mislukt, bij het zetten van hun connectie, **dan** werken sessies wel, maar zonder
   de hulpmiddelen van My agent (`BG-05`).

### US-8 BonzaiWork heeft zijn eigen geschiedenis van sessies (P1)

**Waarom P1.** BonzaiWork is een gesloten omgeving: het mag geen sessies uit een andere OpenCode tonen of omzetten.
**Los te toetsen.** `downstream-hooks.test.ts`, `server-hooks.test.ts` en de smoketest van de verpakte app.

1. **Gegeven** een apparaat waarop ook een losse OpenCode staat, **wanneer** engine v2 voor het eerst zijn geschiedenis kiest,
   **dan** gebruikt hij de eigen database van BonzaiWork en blijft de gedeelde onaangeroerd.
2. **Gegeven** bestaande sessies in de eigen v2-database van de server, **dan** houdt de server die aan.
3. **Gegeven** een ingestelde `OPENCODE_DB` en geen sessies in de eigen v2-database van de server, **dan** wint die (voor
   ontwikkelen en testen).
4. **Gegeven** een gemaakte keuze, **dan** wisselt de server daarna niet meer van database, ook niet als de laatste sessie weg
   is.

### US-9 Connecties per map **[VLAG UIT]** (P3)

Achter `bonzaiworkPersonalConnections`. De hook staat altijd in de server; met de vlag uit geeft BonzaiWork er niets mee.

**Waarom P3.** Het dient één functie die niet uitgebracht is ([personal-connections](../personal-connections/spec.md)).
**Los te toetsen.** `apps/server/test/downstream-engine-mcp.test.ts`.

1. **Gegeven** een module die een map een connectie geeft, **wanneer** de server die map bijwerkt, **dan** staat de connectie in
   de engine, zonder ooit in een configbestand te staan.
2. **Gegeven** een connectie die de module niet meer geeft, **dan** haalt de server haar uit de engine.
3. **Gegeven** een eigen connectie van het project met dezelfde naam, **dan** wint die van het project.
4. **Gegeven** een hook die faalt, **dan** krijgt de map geen connecties van de module: waarover niet beslist kan worden, wordt
   niet aangesloten.
5. **Gegeven** een wijziging die meteen moet gelden, **wanneer** de module daarom vraagt, **dan** wacht ze op alle bekende
   mappen en hoort ze alleen fouten over de connecties die ze noemde.
6. **Gegeven** de vlag uit, **dan** registreert de module niets en verandert er in een project niets.

### US-10 Een nieuwe sessie in een andere map dan haar project **[VLAG UIT]** (P3)

Achter `bonzaiworkRootChats`, alleen als teamkennis uit staat, en niet op Windows: daar start een nieuwe sessie altijd in de map
van het project, ook met de vlag aan (`kennisbank/chat-draait-in-de-root`). De regels staan in
[project-chat-root](../project-chat-root/spec.md); hier staat wat de server garandeert.

**Waarom P3.** Een voorstel. Scenario 5 en 6 gelden wel altijd, ook met alle vlaggen uit.
**Los te toetsen.** `apps/server/test/opencode-v2-session-placement.test.ts`.

1. **Gegeven** een module die voor een project een andere map noemt, **wanneer** de app een sessie maakt, **dan** draait die
   sessie in die map maar blijft ze van het project: haar lijst, gebeurtenissen, bijlagen en key.
2. **Gegeven** een module die een andere map noemt, **wanneer** de app een sessie maakt, **dan** kiest de server het id van de
   sessie en legt hij het thuis vast voordat de engine haar maakt. Een id, map, rechten of kenmerken die
   de app meestuurt, vervallen.
3. **Gegeven** een subtaak, **dan** vraagt de server niet om een andere map.
4. **Gegeven** een hook die faalt, of geen map noemt (de vlag uit, of Windows), **dan** start de sessie in de map van het
   project. Bij een fout staat er een waarschuwing in het logboek.
5. **Gegeven** een sessie die uit een andere gesplitst is (fork), **dan** hoort de nieuwe bij hetzelfde project als de bron.
6. **Gegeven** een sessie van een ander project, **wanneer** iemand haar via dit project opvraagt, **dan** antwoordt de server 404
   `session_not_found`.
7. **Gegeven** een module die tekst voor de sessie heeft, **wanneer** een beurt begint, **dan** krijgt de AI die tekst als
   instructie, zonder extra bericht in de sessie. Faalt de hook, dan gaat de beurt door zonder die tekst. Lukt het zetten
   van de tekst niet, dan gaat de beurt niet door (502 `engine_instruction_sync_failed`).

### US-11 Geen updates van OpenWork in BonzaiWork (P1)

**Waarom P1.** De updater van upstream kijkt naar de releases van OpenWork. Zonder deze maatregel kan de app zichzelf door
OpenWork vervangen.
**Los te toetsen.** De smoketest van de verpakte app: "the upstream updater is not registered". Het menu heeft geen test.

1. **Gegeven** een BonzaiWork-app, **wanneer** hij start, **dan** staat de updater van upstream uit, wat de omgeving ook zegt.
2. **Gegeven** een BonzaiWork-app, **wanneer** de gebruiker het menu opent, **dan** staat er geen "Check for Updates...": niet
   in het app-menu op macOS en niet onder Help op Windows en Linux.
3. **Gegeven** een nieuwe versie van BonzaiWork, **dan** installeert de gebruiker die zelf over de oude
   ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)).

### US-12 Een wijziging in een upstream-bestand verantwoorden (P1)

**Waarom P1.** Zonder bijgehouden lijst weet bij de volgende sync niemand meer waarom een regel anders is.
**Los te toetsen.** `node scripts/bonzaiwork/check-patches.mjs` op een schone checkout. Het script heeft geen eigen tests.

1. **Gegeven** een gewijzigd upstream-bestand zonder rij in `PATCHES.md`, **wanneer** de controle draait, **dan** faalt ze met
   "PATCHES.md misses change: <pad>". Bij een nieuw bestand buiten de eigen paden met "PATCHES.md misses new file: <pad>".
2. **Gegeven** een rij voor een bestand dat niet meer afwijkt, **dan** faalt ze met "PATCHES.md lists <pad>, which no longer
   differs from upstream".
3. **Gegeven** een patch die op deze branch veranderde terwijl zijn rij letterlijk gelijk bleef, **dan** faalt ze met
   "PATCHES.md: the patch to <pad> changed on this branch and its row did not. Update the row."
4. **Gegeven** een release van upstream die een gepatcht bestand elders wijzigt, **dan** eist de controle niets: onze patch
   bleef gelijk.
5. **Gegeven** meer dan 10 gewijzigde upstream-bestanden, **dan** waarschuwt ze, maar slaagt ze.
6. **Gegeven** alles in orde, **dan** meldt ze de telling. Op de peildatum: "12 patched upstream file(s), 14 new file(s) in
   upstream folders", met de waarschuwing.

### US-13 Een nieuwe release van OpenWork ligt klaar als PR (P1)

**Waarom P1.** Zonder dagelijkse controle loopt de fork achter, en wordt elke volgende merge zwaarder.
**Los te toetsen.** Met de hand: de workflow "Upstream sync" starten. Er zijn drie geslaagde en vijf
mislukte syncs geweest (§9).

1. **Gegeven** een nieuwe release die niet in `nightly` zit en geen open sync-PR, **wanneer** de workflow draait, **dan** maakt
   hij `upstream-sync/<tag>` vanaf `nightly`, merget hij de release erin, legt hij de nieuwe upstream-basis vast, maakt hij de
   lockfile opnieuw en opent hij een PR "Upstream-sync: <tag> (<n> commits)" naar `nightly`.
2. **Gegeven** een open sync-PR en een nieuwere release, **dan** komt er geen tweede PR maar één reactie op de open PR, die
   bij een volgende release bijgewerkt wordt.
3. **Gegeven** een conflict in alleen de lockfile, **dan** lost de workflow dat zelf op.
4. **Gegeven** een conflict in een ander bestand, **dan** zet de workflow de branch op de release zelf en zet hij die online,
   en mislukt daarna het maken van de PR. De run eindigt met een fout, en de volgende run slaat de release over. In het echt
   vijf keer gebeurd (`BG-01`). De bedoeling was een PR als concept, zodat GitHub de conflicten toont.
5. **Gegeven** een controle op `PATCHES.md` die faalt, **dan** komt de PR er wel, als concept.
6. **Gegeven** een gesloten sync-PR waarvan de branch bleef staan, **dan** biedt de workflow die release niet opnieuw aan.
   Wie de branch verwijdert, krijgt hem weer.
7. **Gegeven** eigen commits op `dev`, **dan** stopt de run met een fout en gebeurt er verder niets.
8. **Gegeven** een release die iemand met de hand kiest, **dan** neemt de workflow die tag, zolang hij de vorm `vX.Y.Z` heeft.

### US-14 Een sync-PR beoordelen en mergen (P1)

**Waarom P1.** Een schone merge kan gedrag veranderen (§2).
**Los te toetsen.** `scripts/bonzaiwork/upstream-sync-report.mjs` op een bereik van commits draaien.

1. **Gegeven** een sync-PR, **dan** bevat de tekst een telling, een afvinklijst "Wat moet er gebeuren om te mergen", de
   gepatchte bestanden die upstream wijzigde, de geraakte raakvlakken met de reden, gewijzigde manifests en workflows, de
   uitkomst van de controle en de lijst van commits. Een deel zonder inhoud valt weg. De afvinklijst heeft één punt per
   gepatcht bestand dat upstream wijzigde en één per geraakt raakvlak, en altijd een groene CI en het bijwerken van de stand
   in de README.
2. **Gegeven** een sync-PR, **wanneer** de beheerder hem beoordeelt, **dan** legt hij per gepatcht bestand onze wijziging
   naast die van upstream, en haalt hij een patch weg die overbodig werd.
3. **Gegeven** een groene CI (typecheck, unittests, E2E met de engine en de smoketest) en een afgewerkte lijst, **dan** merget
   hij met een mergecommit, niet met squash of rebase.
4. **Gegeven** een PR als concept, **dan** draait de CI pas als de beheerder hem op "Ready for review" zet.

### US-15 De workflows van upstream blijven uit (P2)

**Waarom P2.** Ze publiceren, vragen secrets of wachten eindeloos op servers die de fork niet heeft. Hinderlijk en
verwarrend, maar het product werkt ook zonder deze maatregel.
**Los te toetsen.** `fork-workflows.mjs --dry-run` met een token op de fork.

1. **Gegeven** een actieve workflow die niet op de lijst van vier staat, **wanneer** het script draait, **dan** zet het die uit op
   GitHub, zonder een bestand te wijzigen.
2. **Gegeven** een gemergde sync-PR met nieuwe workflows, **dan** gaan die ongeveer 30 seconden na de push naar `nightly` uit en
   worden hun runs voor die commit geannuleerd.
3. **Gegeven** een workflow die iemand op GitHub aanzet zonder hem op de lijst te zetten, **dan** gaat hij bij de volgende run
   weer uit.

### US-16 Een release met de hand binnenhalen (P3)

**Waarom P3.** De terugval als de workflow niet draait of als er conflicten zijn.
**Los te toetsen.** De procedure in de README volgen op een proefbranch.

1. **Gegeven** een checkout met de volledige geschiedenis, **wanneer** de beheerder de tags van upstream ophaalt, een branch
   `upstream-sync/<tag>` vanaf `nightly` maakt en de tag merget, **dan** lost hij de conflicten op, zet hij
   `bonzaiwork.upstream.json` op de commit van de tag, draait hij de controle en de E2E van LiteLLM, verpakt hij de app voor
   Linux en draait hij daarop de smoketest.
2. **Gegeven** een conflict in de lockfile, **dan** neemt hij die van upstream en draait hij `pnpm install`.
3. **Gegeven** een conflict in een ander gegenereerd bestand, zoals de Helm-waarden van de vlaggen, **dan** merget hij de bron
   en genereert hij het opnieuw (`pnpm features:sync`), niet met de hand (afgeleid).

## 7. Functionele eisen

"Het systeem" is de server met het aanhaakpunt, de bundel en het gereedschap in de repository samen. "De module" is de
hooks-module.

### A. De gouden regel

- **FR-001** Nieuwe functies staan in eigen mappen: `apps/bonzaiwork` en `packages/bonzaiwork-*`, met de documentatie in
  `docs/bonzaiwork` en de scripts in `scripts/bonzaiwork` (gouden regel, `E3`).
- **FR-002** Is een wijziging in een upstream-bestand echt nodig, dan geldt deze volgorde: een bestaand configuratiepunt; een zo
  klein mogelijk aanhaakpunt met de logica in eigen code; daarna een PR naar upstream voor dat aanhaakpunt, zodat de patch
  kan vervallen (gouden regel).
- **FR-003** `apps/app/**` en `ee/**` worden niet aangepast. Uit `ee/**` en, in de praktijk, uit `apps/app` importeert BonzaiWork
  ook niets (niet doen, `E7`, `readme/afwijking-2`).
- **FR-004** Eigen pakketten gebruiken van upstream alleen gedeelde pakketten: `@openwork/paths`, `@openwork/types` en
  `@openwork/features`. Een pakket met hooks importeert geen code uit de server (`code`).
- **FR-005** Het aanhaakpunt bevat geen logica van BonzaiWork, zodat het aan upstream aan te bieden is
  (`readme/afwijking-3`).

### B. De module laden

- **FR-006** De server leest `OPENWORK_SERVER_HOOKS` één keer, bij de start, vóór hij routes maakt. Witruimte eromheen telt
  niet. De waarde is een absoluut pad of een file-URL (`code`).
- **FR-007** Zonder waarde laadt de server niets en is zijn gedrag dat van upstream, op twee punten na: de fork van een sessie
  (FR-047) en een beheerde instructie-ingang die geen client mag schrijven (FR-049) (`code`).
- **FR-008** De default export van de module is een functie, die ook een belofte mag teruggeven. Haar resultaat is een object
  met alleen optionele leden (§9) (`code`).
- **FR-009** De server controleert de vorm van elk bekend lid. Klopt die niet, of laadt de module niet, dan start de server
  niet. Reden om hier wel hard te stoppen: niet vastgelegd; zonder de module zou de server zonder de regels voor
  providers draaien (afgeleid).
- **FR-010** Onbekende leden en de latere antwoorden van hooks controleert de server niet (`code`).
- **FR-011** Per proces is er één set hooks. Een test of een host in hetzelfde proces kan die set ook rechtstreeks zetten, zonder
  de variabele (`code`).

### C. Routes

- **FR-012** Een route heeft een methode, een pad, een soort toegang en een handler. De routes van de module staan vóór die van
  OpenWork; de eerste die past, wint (`code`).
- **FR-013** `:naam` in een pad is één deel. `/*` aan het eind vangt de rest, die niet leeg mag zijn (`code`).
- **FR-014** Er zijn drie soorten toegang: `none` (de module controleert zelf), `client` (een geldig clienttoken) en `host-token`
  (het token van het beheerde venster). Andere soorten van OpenWork zijn voor een module niet beschikbaar (`code`).
- **FR-015** De paden van de engineproxy kan een module niet overnemen: `/workspace/:id/opencode`, `/workspace/:id/opencode2`,
  `/w/:id/opencode` en `/opencode`, elk ook met iets erachter. De laatste twee gaan altijd naar v1. Van
  `/w/<id>/workspace/<id>/…` haalt de server eerst `/w/<id>` weg; verschillen de twee id's, dan is het antwoord 404
  `not_found` (`code`; `kennisbank/claude-agent-niet-weigeren`).
- **FR-016** Een nette fout van een handler houdt zijn eigen status en code. Een afgebroken verzoek geeft 499
  `request_aborted`, elke andere fout 500 `internal_error`, "Unexpected server error" (`code`).
- **FR-017** De server controleert bij een route van de module niet of het apparaat alleen-lezen is. Elk pakket doet dat zelf met
  `host.readOnly` en antwoordt 403 `read_only`. Uitzonderingen: `BG-09` (`code`).
- **FR-018** Alle routes van BonzaiWork beginnen met `/bonzaiwork/`. Gewone antwoorden zijn JSON met `cache-control: no-store`;
  een fout heeft een code en een zin. De adressen staan per functie bij het onderwerp van die functie, en samen in
  [plan.md](plan.md) (`code`).

### D. Starten

- **FR-019** De server roept `start` aan nadat zijn poort gebonden is, met de host. Reden: de module moet de echte poort kennen,
  ook als die anders werd dan gevraagd (`code`).
- **FR-020** Een fout in `start` wordt gelogd en stopt de server nooit (`code`).
- **FR-021** Engine v2 start pas na `start`, zodat de providers en regels al in zijn eerste config staan (`code`; de reden is
  afgeleid).
- **FR-022** Omdat routes al antwoorden tijdens `start`, wachten routes die de start nodig hebben daar zelf op. LiteLLM en de
  breinen doen dat hoogstens 30 seconden en geven dan 503 `starting`. Dit kwam uit de merge-test: een vroeg verzoek om een key
  op te slaan gaf toen 404 (README, "Merge-test"). Uitzondering: `GET /bonzaiwork/brains/capabilities` antwoordt meteen. De app
  zet teamkennis en eigen opslag online uit als dat antwoord ontbreekt (`code`).

### E. Providers en regels voor de engine

- **FR-023** Geeft de module een lijst van toegestane providers, dan gaat die vóór het beleid van een organisatie, ook zonder
  aanmelding bij de cloud van OpenWork. Het beleid van OpenWork zelf was niet bruikbaar: het verdwijnt zodra er geen
  aanmelding is (referentie §6.B).
- **FR-024** Dezelfde lijst gaat als regels naar engine v2: eerst alles dicht, dan elke toegestane provider open. De engine
  past de laatste passende regel toe en leest deze regels na de config van een project, dus een project kan niets terugzetten.
  Engine v1 krijgt deze regels niet, maar een lege lijst van toegestane providers (`BG-04`) (`code`).
- **FR-025** De module kan extra regels geven voor hulpmiddelen en koppelingen (`tool.use`, `integration.use`; toestaan of
  weigeren). Een regel over een provider uit deze hook vervalt (`code`).
- **FR-026** De module kan toestemmingsregels geven (toestaan, vragen, weigeren per handeling). Die staan vooraan, zodat de regels
  van OpenWork, die later komen, sterker zijn (`code`).
- **FR-027** De server leest beide soorten regels opnieuw bij elke keer dat hij de config van de engine schrijft. Het
  verversen van de providers veroorzaakt zo'n schrijfbeurt (`code`).
- **FR-028** De bundel levert de extra regels en toestemmingsregels zoals [engine-en-toegang](../engine-en-toegang/spec.md) ze
  beschrijft, en de lijst van providers zoals [litellm-en-keys](../litellm-en-keys/spec.md) hem beschrijft (`code`).

### F. Toegang tot de engine

- **FR-029** De module kan per project de toegang tot de engine weigeren. De server vraagt het bij elk verzoek via de proxy van
  een project, voor v1 en v2, en vóór een beurt ook voor een afwijkende uitvoermap (`teamkennis/OV-01`, `code`).
- **FR-030** Een weigering is altijd 503 met een code en een vaste zin. De oorspronkelijke fout gaat niet mee, zodat er geen pad
  van het apparaat naar buiten komt (`code`).
- **FR-031** Deze controle geldt altijd, ook met alle vlaggen uit. In de eerste release is dat juist het geval waarvoor ze er is:
  liever geen sessie dan een sessie met oude teamkennis (`teamkennis/OV-01`).

### G. Beurten en lopende sessies

- **FR-032** Een beurt hoort bij het project waarvan de map gelijk is aan het thuis van de sessie. De server vergelijkt hele
  mappen, met koppelingen gevolgd, en nooit het begin van een pad (`G11`, metingen §2.1 en §2.3).
- **FR-033** Het thuis komt eerst uit wat de server zelf vastlegde, en anders uit de engine. Een subtaak heeft het thuis van
  zijn ouder (`code`).
- **FR-034** Een beurt geeft precies één melding "loopt" en één "klaar", per sessie in die volgorde (`code`).
- **FR-035** De server volgt de engine alleen zolang er iemand luistert. Na een verbroken stroom verbindt hij opnieuw na 2
  seconden, en elke 5 seconden kijkt hij of er projecten bij kwamen of weggingen (`code`).
- **FR-036** Een onderdeel dat een beurt zeker wil horen, vraagt vooraf om volgen. Het antwoord is ja zodra de engine de stroom
  aannam, of nee na 3 seconden, zonder luisteraar of bij een onbekend project (`code`).
- **FR-037** De vraag welke sessies in een project lopen, geeft alleen de sessies met dat thuis, of "onbekend" als de engine
  het niet kan zeggen. Vragen die tegelijk komen delen één verzoek; een afgerond antwoord wordt nooit hergebruikt
  (`G11`, `code`).
- **FR-038** Een map die nog niet bestaat of even weg is (een externe schijf), wordt later opnieuw bekeken en niet voorgoed
  verkeerd onthouden (`code`).
- **FR-039** Een fout in een luisteraar wordt gelogd en raakt andere luisteraars niet (`code`).

### H. De host

- **FR-040** De module krijgt van de server alleen de 19 leden van de host (§9). Verkeer dat het apparaat verlaat, gaat via het
  lid daarvoor, dat in de desktop-app de proxy van het systeem volgt (`code`).
- **FR-041** Een verzoek aan de engine namens een onderdeel loopt via de eigen proxy van de server, met het clienttoken,
  alleen voor een lokaal project en hoogstens 60 seconden (`code`).
- **FR-042** Globale instructies komen als `AGENTS.md` in de configmap van de engine. Skills komen er als koppeling, commando's en
  agents als kopie: de engine merkt een wijziging achter een koppeling niet. Een koppeling is van een soort die op Windows geen
  extra rechten vraagt (`code`).
- **FR-043** Bij het zetten van de globale context blijft staan wat in de map met skills geen koppeling is, met een regel in het
  logboek. Een naam die niet uit letters, cijfers en streepjes bestaat (hoogstens 64 tekens, niet beginnend met een streepje),
  wordt overgeslagen (`code`).
- **FR-044** Na het opnieuw opbouwen van de mappen registreert de server de connecties van elk lokaal project meteen opnieuw.
  Anders miste een sessie tot de volgende onderhoudsronde, 60 seconden later, zijn hulpmiddelen (`code`). Wanneer BonzaiWork
  de mappen laat opbouwen, staat in [engine-en-toegang](../engine-en-toegang/spec.md).

### I. Plaats en context van een sessie

- **FR-045** **[VLAG UIT]** De server vraagt de module één keer per nieuwe sessie waar die draait, vóór ze bestaat, en nooit voor
  een subtaak. Geen antwoord of een fout betekent: in de map van het project. Op Windows geeft BonzaiWork nooit een
  andere map, ook niet met de vlag aan: het is alleen op macOS en Linux gemeten (`kennisbank/chat-draait-in-de-root`, `code`).
- **FR-046** **[VLAG UIT]** Geeft de module een map, dan kiest de server het id, legt hij eerst het thuis vast en neemt hij
  van de client geen id, map, rechten of kenmerken over. Zo beslist noch de engine noch de client van welk project de sessie
  is (`kennisbank/chat-draait-in-de-root`).
- **FR-047** Een fork krijgt het thuis van de sessie waar hij uit komt. Dit geldt ook met alle vlaggen uit (`code`).
- **FR-048** De server vraagt de module vóór elke beurt om een tekst voor de sessie. Is die er, dan zet hij hem in één eigen
  instructie-ingang; is die er niet, dan verandert er niets (`code`). BonzaiWork geeft alleen tekst voor een sessie die in de
  root van My agent draait voor een project. Dat blijft zo als de vlag daarna uitgaat, want de sessie draait nog daar.
- **FR-049** Een client kan die ingang niet schrijven: 403 `engine_instructions_managed`, "OpenWork instructions are managed by
  the server" (`code`).

### J. Connecties

- **FR-050** De module kan globale connecties zetten, die in elk project gelden. Zo bereikt de AI de hulpmiddelen van de breinen
  en van Voor jou (`code`).
- **FR-051** **[VLAG UIT]** De module kan een map eigen connecties geven. De server leest ze bij elke registratieronde en
  schrijft ze nooit in een config; een versie zonder deze hook ziet er dus niets van
  (`kennisbank/uitzetten-haalt-de-connectie-uit-de-engine`).
- **FR-052** **[VLAG UIT]** De module kan vragen de registratie nu te doen en daarop te wachten. Ze krijgt alleen fouten over de
  connecties die ze noemt, zodat een kapotte connectie van het ene project een wijziging in het andere niet laat mislukken.
  Draait de engine niet, dan is ze meteen klaar (`code`).

### K. De bundel

- **FR-053** BonzaiWork levert één module, uit zes pakketten: LiteLLM, breinen, routines, Voor jou, feedback en connecties
  (`code`; verdeling in §9).
- **FR-054** De pakketten importeren elkaar niet. Wat ze van elkaar nodig hebben, geeft de bundel door: routines laten hun
  leesvragen door de breinen beantwoorden, de breinen maken van het dromen een routine, en Voor jou werkt met de taken in de
  breinen en maakt zijn rondes als routine (README van het pakket).
- **FR-055** Twee gelijke routes laten het laden mislukken. De vergelijking is op tekst: twee patronen die elkaar overlappen, ziet
  ze niet (`code`).
- **FR-056** De pakketten starten tegelijk. Een mislukte start van het ene stopt de start van het andere niet, en krijgt een
  eigen regel in het logboek (`code`).
- **FR-057** De database van de sessies is `opencode/opencode.db` in de map met de status van BonzaiWork. Die map is
  `BONZAIWORK_STATE_DIR` (in de app `<userData>/bonzaiwork`), en anders `~/.bonzaiwork`. De map krijgt rechten voor alleen de
  gebruiker (`kennisbank/eigen-v2-geschiedenis`).
- **FR-058** Die keuze geldt alleen voor engine v2, en alleen zolang de eigen v2-database van de server geen sessies heeft en
  `OPENCODE_DB` leeg is. Eerst stond `OPENCODE_DB` voor het hele proces; die bereikte ook v1, dat het bestand niet kan openen,
  en de verpakte app startte niet (`kennisbank/eigen-v2-geschiedenis`).
- **FR-059** De bundel leest de vier vlaggen van BonzaiWork uit de omgeving, één keer bij het laden. Alleen `true` of `false`
  telt; elke andere waarde geeft zonder melding de standaard, uit. Meer dan die vier variabelen leest hij niet: er is geen
  uitrol per organisatie en geen uitzondering per persoon. De betekenis per vlag en de route waarmee de app twee ervan leest
  (`GET /bonzaiwork/brains/capabilities`), staan in [releaseschakelaars](../releaseschakelaars/spec.md) (`code`). De
  desktop-app zet `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` altijd op `false`, wat er ook in de omgeving staat
  (`teamkennis/OV-01`).

### L. De desktop-app

- **FR-060** De entry van BonzaiWork zet `OPENWORK_SERVER_HOOKS` op de meegeleverde bundel, tenzij de variabele al gezet is, en
  laadt daarna de schil van upstream ongewijzigd ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)). Daarvóór dwingt hij
  ook de vlag voor eigen opslag online uit (FR-059).
- **FR-061** De entry zet `OPENWORK_DISABLE_UPDATER` altijd op `1`, ook als de omgeving iets anders zegt. Alleen de waarde `1`
  telt (`teamkennis/OV-01`).
- **FR-062** Met die waarde start de updater van upstream niet, en biedt hij de schermen niets aan om updates te zoeken, klaar te
  zetten of te installeren (`PATCHES.md`).
- **FR-063** Met die waarde toont het menu geen "Check for Updates...". Een actie die niets kan, hoort er niet te staan
  (`PATCHES.md`).

### M. `PATCHES.md` en de controle

- **FR-064** `PATCHES.md` heeft één rij per gewijzigd upstream-bestand en per nieuw bestand buiten de eigen paden, met de kolommen
  Bestand, Reden, Soort, Upstream-PR en Sinds, in twee tabellen (gouden regel).
- **FR-065** Eigen paden zijn: `apps/bonzaiwork/`, alles wat met `packages/bonzaiwork-` begint, `docs/bonzaiwork/`,
  `scripts/bonzaiwork/`, `.github/workflows/bonzaiwork.yml`, `.github/workflows/upstream-sync.yml`,
  `apps/desktop/electron-builder.bonzaiwork.mjs`, `PATCHES.md` en `bonzaiwork.upstream.json`. Ook `pnpm-lock.yaml` heeft geen
  rij: pnpm maakt hem opnieuw (`code`).
- **FR-066** `bonzaiwork.upstream.json` legt de upstream-basis vast: `repository`, `ref` (voor mensen, zoals "v0.18.66 (synced
  2026-11-11)") en `commit` (waar de controle mee vergelijkt) (`code`).
- **FR-067** De controle faalt bij een ontbrekende rij, een rij zonder afwijking, en een patch die op de branch veranderde zonder
  dat zijn rij veranderde. Dat laatste is een fout en geen waarschuwing, omdat een waarschuwing in de uitvoer van de CI niet
  gezien wordt (`kennisbank/checks-voor-het-pushen`).
- **FR-068** De controle vergelijkt de patch en niet het bestand, met de stand waar de branch van `nightly` afsplitste. Zo
  dwingt een sync die het bestand elders wijzigt, niets af (README). De grens daarvan: `RG-12`.
- **FR-069** Boven 10 gewijzigde upstream-bestanden waarschuwt de controle: "More than 10 patched upstream files: revisit the
  approach (README "Gouden regel")." Nieuwe bestanden tellen niet mee, gegenereerde, test- en documentatiebestanden wel
  (`code`).
- **FR-070** De controle draait als laatste stap van de CI-job `checks`, in de controle vóór de push, en in de sync. Een wijziging
  aan alleen `PATCHES.md` slaat de CI niet over, andere documentatie wel ([ontwikkelproces](../ontwikkelproces/spec.md)).

### N. De dagelijkse sync

- **FR-071** De sync draait elke dag om 04:37 UTC en met de hand, met een optionele `tag`. Er draait er één tegelijk, hoogstens 30
  minuten (`code`).
- **FR-072** De branch `dev` is een spiegel van upstreams `dev`. De sync zet hem alleen vooruit, nooit met geweld. Staat er
  iets op wat upstream niet heeft, dan stopt de run met een fout (`kennisbank/releases-mergen`).
- **FR-073** Zonder opgegeven tag neemt de sync de nieuwste release op GitHub, geen concept en geen voorlopige versie. Alleen een
  tag van de vorm `vX.Y.Z` telt, omdat de naam in branches en scripts terechtkomt (`code`).
- **FR-074** Er is hooguit één open sync-PR. Is er een nieuwere release, dan zegt één reactie op de PR dat, en dat de PR niet
  vanzelf wordt bijgewerkt. Die reactie wordt bij de volgende keer bewerkt in plaats van herhaald (`code`).
- **FR-075** Zit de release al in `nightly`, dan gebeurt er niets. Bestaat de branch `upstream-sync/<tag>` al, dan geldt de
  release als afgewezen en biedt de sync hem niet opnieuw aan (`code`).
- **FR-076** De sync merget met een mergecommit "Merge upstream <tag> into nightly", werkt daarna `bonzaiwork.upstream.json` en de
  lockfile bij in "chore(bonzaiwork): pin upstream <tag>", draait de controle en zet de branch online (`code`).
- **FR-077** Een conflict in alleen de lockfile lost de sync op met die van upstream, waarna hij opnieuw gemaakt wordt. Elk ander
  conflict laat hij aan een mens (`code`; zie `BG-01`).
- **FR-078** De PR is een concept als de controle niet slaagde. Bij een conflict buiten de lockfile is een concept ook de
  bedoeling, maar dan komt er geen PR (`BG-01`) (`code`).
- **FR-079** De sync opent nooit een PR of reactie bij upstream. Alle opdrachten aan GitHub gaan naar de eigen repository, en
  is dat toch die van upstream, dan weigert hij (README, `code`).
- **FR-080** De sync gebruikt het secret `UPSTREAM_SYNC_TOKEN`: een token op alleen de fork, met lees- en schrijfrecht op
  Contents, Pull requests en Workflows. Het gewone token van GitHub mag geen workflowbestanden versturen, en een PR die ermee
  gemaakt is, start de CI niet. Zonder het secret waarschuwt de run en gaat hij met het gewone token verder (README).
- **FR-081** De tekst van de PR volgt US-14, scenario 1. De lijst van commits is ingeklapt en stopt bij 300. De raakvlakken
  zijn een vaste lijst van 15 upstream-bestanden waar BonzaiWork op leunt: de Electron-schil, de builder-config, de config van
  de engine, de versies van de engine en de manifests. Een daarvan, de updater, is inmiddels ook gepatcht (`code`; de lijst en
  de opbouw van de tekst staan in [plan.md](plan.md)).
- **FR-082** **[NIET GEMETEN]** Volgens de README beoordeelt een geplande Claude-sessie buiten de repository elke dag om 07:43
  (Amsterdam) open sync-PR's, met per commit één oordeel als reactie. Dit is geen onderdeel van wat herbouwd moet worden, en het
  is vanuit de repository niet na te gaan.
- **FR-083** Alleen een mens merget een sync-PR (`kennisbank/releases-mergen`).
- **FR-090** De repository op GitHub is eenmalig ingericht: `nightly` bestaat en is de standaardbranch (zonder die branch faalt de
  sync meteen), en het secret uit FR-080 staat er. Eén set regels geldt voor `nightly` en `main`: niet aanmaken, bijwerken,
  verwijderen of overschrijven, en een PR verplicht met nul goedkeuringen. Alleen het account van de eigenaar mag ze passeren, en
  ook dat alleen via een PR. GitHub eist geen geslaagde CI: "alleen met groene CI" is een afspraak (`K19`;
  [ontwikkelproces](../ontwikkelproces/spec.md), `BG-03` en `BG-17`). Zonder het secret moet GitHub Actions toestemming hebben om
  PR's te maken. Het uitzetten van workflows gebruikt altijd het gewone token van de run, want het secret heeft geen recht op
  Actions (README, "Eenmalig instellen"; `code`; de regels op GitHub). De stappen staan in [plan.md](plan.md).

### O. Workflows van upstream

- **FR-084** In de fork blijven vier workflows aan: `bonzaiwork.yml`, `upstream-sync.yml`, `codeql.yml` en `features-check.yml`.
  Elke andere actieve workflow met een eigen bestand gaat uit, ook een nieuwe (`kennisbank/upstream-workflows-uit`).
- **FR-085** Uitzetten is een instelling op GitHub en wijzigt geen bestand (`kennisbank/upstream-workflows-uit`).
- **FR-086** Dit gebeurt bij elke sync, vóór en na het vooruitzetten van `dev`, en bij elke push naar `nightly`. De tweede
  keer wacht de run 30 seconden, omdat runs en nieuwe workflows pas na enkele seconden zichtbaar zijn, en annuleert hij de
  runs die de push startte (`code`).
- **FR-087** Een workflow blijvend aanzetten kan alleen door hem op de lijst in het script te zetten (README).

### P. Projectregels in upstream-mappen

- **FR-088** `AGENTS.md` van upstream krijgt twee toevoegingen: eerst de specificatie en het plan, dan de code; en hoe je de
  schermen van BonzaiWork zonder venster controleert. `CLAUDE.md` importeert `AGENTS.md`, zodat elke ontwikkelagent dezelfde
  regels leest (`PATCHES.md`).
- **FR-089** De instellingen en beoordelaars voor Claude Code staan onder `.claude/`. Upstream negeert die map in git; onze
  bestanden zijn er bewust toch in gezet, zodat upstreams regel niet hoefde te wijzigen (`PATCHES.md`). Wat ze doen, staat in
  [ontwikkelproces](../ontwikkelproces/spec.md).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Mergebaar | Een release van upstream geeft geen conflict in eigen paden | De merge-test: 0 van 3 conflicten in eigen paden. In de vijf syncs met een conflict (november 2026) ook geen: alle conflicten zaten in gepatchte bestanden en de lockfile |
| **NFR-02** Weinig patches | Ongeveer 10 gewijzigde upstream-bestanden is de grens waarbij de aanpak herzien wordt | De controle waarschuwt. Op de peildatum 12, dus erboven (`BG-02`) |
| **NFR-03** Geen verschil zonder module | Zonder hooks verandert de server niet, op twee punten na (FR-047 en FR-049) | `downstream-hooks.test.ts` ("without hooks nothing changes") en `opencode-v2-session-placement.test.ts` ("without a placement the creation is exactly what it was") |
| **NFR-04** Dicht bij twijfel | Een afgekeurde context, een connectie waarover niet beslist kan worden en een provider buiten de lijst: niet toegestaan | Tests per geval |
| **NFR-05** Open bij een storing van een onderdeel | Een mislukte `start`, plaatsing of contexthook houdt server en beurt niet tegen. Uitzondering: `BG-05` | Tests voor plaatsing; een mislukte `start` van één pakket heeft geen test |
| **NFR-06** Geen lek | Een geweigerde context noemt geen pad van het apparaat; connecties van de module staan nooit in een config; de map van de database en die van de engineconfig zijn alleen voor de gebruiker (0700) | `downstream-hooks.test.ts`, `server-hooks.test.ts`. De rechten 0700 staan alleen in de code; geen test controleert ze |
| **NFR-07** Tijd | Volgen vóór een beurt: hoogstens 3 seconden. Verzoek aan de engine namens een onderdeel: 60 seconden. Lezen bij de engine: 10 seconden. Mappen opnieuw opbouwen: 60 seconden. Context zetten: 15 seconden. Wachten van een route op de start: 30 seconden. Wachten van de app op de engine: hoogstens 2 minuten | Waarden in de code ([plan.md](plan.md)) |
| **NFR-08** Grenzen | Hoogstens 1000 geplaatste sessies onthouden; een onleesbare lopende sessie telt 10 minuten overal mee | `downstream-hooks.test.ts` voor de 10 minuten |
| **NFR-09** Weinig belasting | Vragen naar lopende sessies die samen komen, kosten één verzoek aan de engine | `downstream-hooks.test.ts` (11 projecten, één verzoek) |
| **NFR-10** Platform | macOS, Windows en Linux | De tests en de CI draaien op Linux. Op macOS slaagt de pipeline, met de tests van het aanhaakpunt, sinds 18 december 2026 (`kennisbank/checks-voor-het-pushen`, `G123`); de verpakte app is daar voor dit onderwerp niet gemeten. Windows **[NIET GEMETEN]** |
| **NFR-11** Licentie | Geen code uit `ee/` (`E7`) | Afspraak; geen automatische controle gevonden. De twee gegenereerde Helm-bestanden met "ee" in de mapnaam staan buiten `ee/` en gaan niet mee in de app |
| **NFR-12** Rechten van de sync | Het token werkt alleen op de fork | Instelling op GitHub, buiten de repository |

Toegankelijkheid en ontwerp: niet van toepassing. Dit onderwerp heeft geen schermen; het haalt alleen een menu-item weg.

## 9. Kernbegrippen en toestanden

**De hooks: wat de module kan leveren.** Alle leden zijn optioneel.

| Hook | Wat | Wanneer gevraagd | Bij een fout | In de bundel van |
|---|---|---|---|---|
| `allowedProviderIds` | Lijst van toegestane providers | Bij het doorgeven van providers en het schrijven van de config | – (een vaste lijst) | LiteLLM: alleen `litellm` |
| `routes` | Eigen routes | Bij het maken van de routes | Per verzoek (FR-016) | alle zes |
| `enginePolicies` | Extra regels, toestaan of weigeren | Bij elke schrijfbeurt van de engineconfig | Niet afgevangen | breinen |
| `enginePermissions` | Toestemmingsregels, ook vragen | Idem | Niet afgevangen | breinen, dan Voor jou |
| `engineHistoryDatabase` | Pad van de database voor engine v2; absoluut | Eén keer, bij de eerste keuze | Een pad dat niet absoluut is, is een fout | de bundel zelf |
| `assertEngineWorkspace` | Weigert een project door een fout te geven | Bij elk verzoek via de proxy van een project | 503 met code | breinen |
| `engineMcp` | Connecties voor één map | Bij elke registratieronde | Geen connecties van de module, zonder regel in het logboek | connecties **[VLAG UIT]** |
| `sessionPlacement` | Een andere map voor een nieuwe sessie | Eén keer per nieuwe sessie | De map van het project, met waarschuwing | breinen **[VLAG UIT]** |
| `sessionContext` | Tekst voor de instructie-ingang van een sessie | Vóór elke beurt | Geen tekst, met waarschuwing | breinen |
| `start` | Starten, met de host | Eén keer, na het binden van de poort | Gelogd | alle behalve feedback, dat geen start heeft |

**De host: wat de module terugkrijgt.**

| Lid | Wat |
|---|---|
| `port`, `readOnly` | De echte poort; of het apparaat alleen-lezen is |
| `workspaces` | Alle projecten, met id en map |
| `log` | Een regel in het logboek van de server |
| `externalFetch` | Verkeer dat het apparaat verlaat, via de proxy van het systeem |
| `workspaceForSession`, `sessionInfo` | Bij welk project een sessie hoort; haar titel en ouder |
| `onSessionActivity`, `followSessions`, `runningSessions` | Beurten horen, vooraf laten volgen, en wat er nu loopt |
| `engineRequest` | Een verzoek aan de engine zoals de app het doet |
| `workspaceDefaultModel` | Het model waarop een nieuwe sessie in een project begint, of niets |
| `updateEngineProviders`, `reloadEngineProviders` | Providers aanpassen; de engine laten verversen |
| `updateEngineMcp`, `syncEngineMcp` | Globale connecties aanpassen; connecties nu registreren |
| `setEngineGlobalContext`, `engineConfigDirectory` | Globale instructies, skills, commando's en agents zetten; waar ze staan |
| `reloadEngineFolders` | De geladen mappen van de engine opnieuw opbouwen |

**Toestanden van de hooks in de server**

| Toestand | Gebeurtenis | Volgende |
|---|---|---|
| Geen hooks | De variabele is leeg | Blijft zo: gedrag van upstream, op twee punten na (FR-007) |
| Geen hooks | De module laadt goed | Geladen; routes staan klaar |
| Geen hooks | De module klopt niet | De server start niet |
| Geladen | De poort is gebonden | Aan het starten: routes antwoorden, engine v2 nog niet |
| Aan het starten | Klaar, of mislukt en gelogd | Gestart: engine v2 start |

**Toestanden van een release in de sync**

| Toestand | Hoe te herkennen | Volgende |
|---|---|---|
| Al binnen | De commit van de release zit in `nightly` | – |
| Nieuw | Geen branch met die naam, geen open sync-PR | Branch en PR |
| Klaar voor beoordeling | PR open, controle groen | Een mens merget of sluit hem |
| Concept | PR open, controle faalde | Herstellen en op "Ready for review" zetten |
| Branch zonder PR | Conflict buiten de lockfile; het maken van de PR mislukte (`BG-01`) | Niets: de release wordt niet meer aangeboden, tot iemand de branch verwijdert |
| Ingehaald | Er is een nieuwere release terwijl de PR open is | Een reactie; na merge of sluiten komt de nieuwste |
| Afgewezen | PR gesloten, branch staat er nog | Niets, tot iemand de branch verwijdert |

**De syncs tot nu toe**

| Release | Commits van upstream | Branch gemaakt | In `nightly` | Wat het vroeg |
|---|---|---|---|---|
| `v0.18.64` | 224 | 4 november 2026 | 5 november 2026 | Een conflict in alleen de lockfile; de workflow loste het zelf op (FR-077) |
| `v0.18.65` | 105 | 6 november 2026 | 9 november 2026 | Een eigen database voor de geschiedenis (FR-057) |
| `v0.18.66` | 109 | 11 november 2026 | 14 november 2026 | Claude Code als provider dichtzetten, zonder patch |

Daarna mislukte elke sync die een branch maakte. De conflicten zaten steeds in gepatchte bestanden (GitHub-runs van
`upstream-sync.yml`):

| Release | Run | Conflicten | Stand |
|---|---|---|---|
| `v0.18.67` | 14 november 2026 | `organization-provider-gate.ts`, `server.ts` | Branch zonder PR |
| `v0.18.68` | 18 november 2026 | Die twee, `AGENTS.md` en de lockfile | Branch zonder PR |
| `v0.18.71` | 20 november 2026 | Dezelfde vier | Branch zonder PR |
| `v0.18.72` | 23 november 2026 | Dezelfde vier en `engine-v2-preview.ts` | Branch zonder PR |
| `v0.18.73` | 26 november 2026 | Dezelfde vijf | Branch zonder PR |

**De 12 gewijzigde upstream-bestanden**

| Bestand | Reden | Soort in `PATCHES.md` | Voor upstream |
|---|---|---|---|
| `apps/server/src/server.ts` | De module laden, haar routes registreren, haar starten, toegang tot de engine laten weigeren, en plaats en context van een sessie | hook | kandidaat |
| `apps/server/src/organization-provider-gate.ts` | De lijst van de module gaat vóór het beleid van een organisatie | hook | kandidaat |
| `apps/server/src/managed-opencode-v2.ts` | De lijst en de regels van de module in de config van de engine | hook | kandidaat; dicht ook een gat bij upstream |
| `apps/server/src/engine-v2-preview.ts` | De eigen database voor de geschiedenis; connecties per map | hook | kandidaat |
| `apps/desktop/electron/updater.mjs` | De updater niet starten als hij uit staat | hook | kandidaat |
| `apps/desktop/electron/app-menu.mjs` | Dan ook geen menu-item | config | kandidaat |
| `packages/features/src/registry.ts` | De vier vlaggen van BonzaiWork, alle vier standaard uit | config | nee |
| `packages/features/src/resolve.test.ts` | De test van de standaardwaarden kan nu ook vlaggen aan die alleen zelfbeheerd bestaan | test | kandidaat |
| `packaging/helm/openwork-ee/values.yaml` | Gegenereerd uit de vlaggen | gegenereerd | – |
| `packaging/helm/openwork-ee/values.schema.json` | Gegenereerd uit de vlaggen | gegenereerd | – |
| `AGENTS.md` | Projectregels (FR-088) | docs | nee |
| `.gitignore` | De sessiemap `.playwright-cli/` negeren | config | nee |

**De 14 nieuwe bestanden in upstream-mappen**

| Bestand | Reden | Voor upstream |
|---|---|---|
| `apps/server/src/downstream-hooks.ts` | Het aanhaakpunt zelf | kandidaat |
| `apps/server/test/downstream-hooks.test.ts` | Tests van het aanhaakpunt, met een nagespeelde engine | – |
| `apps/server/test/downstream-engine-mcp.test.ts` | Test van connecties per map | – |
| `apps/server/test/opencode-v2-session-placement.test.ts` | Tests van plaats en context van een sessie | – |
| `.github/ISSUE_TEMPLATE/bonzaiwork-bug.yml`, `.github/ISSUE_TEMPLATE/bonzaiwork-idee.yml` | Formulieren voor [feedback](../feedback/spec.md) | nee |
| `CLAUDE.md` | Importeert `AGENTS.md` | nee |
| `.claude/settings.json` | Hooks van Claude Code: kennisbank, controle op specificaties, en de pre-push-hook aanzetten | nee |
| `.claude/agents/principes-review.md`, `vertrouwelijkheid-review.md`, `ontwerp-teksten-review.md` in dezelfde map | Beoordelaars die alleen rapporteren | nee |
| `.claude/agents/lektoets-uitvoerder.md`, `lektoets-beoordelaar.md`, `gebruikerstest.md` in dezelfde map | Toetsen van het delen met het team | nee |

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Een release van upstream is over te nemen zonder conflict in eigen paden | Merge-test van 450 commits; acht syncs | Gehaald voor eigen paden. Drie releases zijn overgenomen zonder conflict dat een mens moest oplossen, de laatste op 14 november 2026. De vijf daarna botsten met onze patches en zijn niet overgenomen (§9) |
| **SC-02** | Elke afwijking van upstream heeft een rij | `check-patches.mjs` | Gehaald: voor deze specificatie gedraaid, exitcode 0 |
| **SC-03** | Hoogstens ongeveer 10 gewijzigde upstream-bestanden | Telling van de controle | Niet gehaald: 12 |
| **SC-04** | Een kapot pakket haalt de rest niet weg | Test met een mislukte start | Niet gemeten; alleen uit de code gelezen. Voor de breinen klopt het niet helemaal (`BG-05`) |
| **SC-05** | Een beurt telt bij precies één project | Tests met een nagespeelde engine; metingen tegen de echte engine | Volgens de tests gehaald; voor deze specificatie niet opnieuw gedraaid |
| **SC-06** | Alleen LiteLLM bereikt engine v2 | E2E met een project dat een andere provider probeert | Volgens de README gehaald; niet opnieuw gedraaid. Voor v1 niet nagegaan (`BG-04`) |
| **SC-07** | De verpakte app heeft geen updater van upstream | Smoketest, op Linux | Zit in de CI. Op macOS en Windows niet gemeten |
| **SC-08** | De sync met een echt conflict levert een PR als concept | De GitHub-runs van de sync | Niet gehaald: vijf keer een echt conflict, vijf keer geen PR (`BG-01`) |
| **SC-09** | Een patch verdwijnt doordat upstream hem overneemt | Kolom "Upstream-PR" | Niet gehaald: volgens `PATCHES.md` is er nog niets aangeboden |
| **SC-10** | De app werkt met de huidige release op macOS met een echte LiteLLM | Met de hand | Niet gedaan voor `v0.18.64` tot en met `v0.18.66`; laatst getest op `v0.18.63` (README) |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| RG-01 | De server draait op een andere poort dan gevraagd | De module krijgt de echte poort, want `start` komt na het binden |
| RG-02 | Een lege rest bij een route op `/*` | De route past niet |
| RG-03 | Een module met een lid dat de server niet kent | Wordt genegeerd |
| RG-04 | De engine herstart of de stroom breekt | De server verbindt na 2 seconden opnieuw. Wat er intussen gebeurde, hoort niemand: de engine herhaalt niets |
| RG-05 | De map van een project ontbreekt bij de start en komt later terug | Beurten tellen weer mee zodra de map er is |
| RG-06 | De engine antwoordt met iets wat niet als sessie te lezen is | De sessie telt als van geen project, zonder nieuwe poging en zonder waarschuwing (`G22`) |
| RG-07 | Een onleesbare sessie wordt weer leesbaar en daarna weer niet | De 10 minuten en de waarschuwing beginnen opnieuw |
| RG-08 | Iemand zet zelf iets in de map met skills van de engine | Een koppeling verdwijnt; iets anders blijft staan, met een regel in het logboek |
| RG-09 | De app stuurt bij een nieuwe sessie een eigen id of eigen rechten mee | Bij een plaatsing vervallen die; zonder plaatsing gaan ze door zoals bij OpenWork, behalve de map |
| RG-10 | De vlag voor sessies in de root gaat uit terwijl er zulke sessies zijn | Ze blijven werken en houden hun context; nieuwe sessies starten in hun projectmap |
| RG-11 | Een wijziging aan een upstream-bestand is nog niet gecommit | De controle ziet haar niet: ze vergelijkt de laatste commit, maar leest `PATCHES.md` van schijf |
| RG-12 | Upstream wijzigt een regel vlak naast onze patch | De controle eist dan toch een gewijzigde rij, omdat de omliggende regels meetellen (gemeten in een proefrepository) |
| RG-13 | Een nieuw bestand van ons verandert, ook een test | De hele inhoud telt als patch, dus de rij moet mee veranderen |
| RG-14 | Een ondiepe kloon zonder de upstream-basis | De controle stopt met een fout van git. De CI haalt daarom de hele geschiedenis op |
| RG-15 | `origin/nightly` is er lokaal niet | De controle op een veranderde patch zonder veranderde rij slaat zichzelf stil over |
| RG-16 | Alleen `AGENTS.md`, `CLAUDE.md` of een issue-formulier verandert | De CI slaat over; een vergeten rij valt pas op bij de volgende wijziging aan code (afgeleid) |
| RG-17 | Een patch wordt hernoemd of verplaatst | Telt als een verwijderd en een nieuw bestand, dus twee rijen |
| RG-18 | Upstream brengt tussen twee syncs meer releases uit | Alleen de nieuwste wordt aangeboden; de tussenliggende komen in die merge mee (afgeleid) |
| RG-19 | Iemand vraagt met de hand een oudere tag terwijl er een sync-PR open staat | De reactie op de PR zegt toch dat upstream "intussen" die versie uitbracht (afgeleid) |
| RG-20 | `dev` heeft eigen commits, of het token mag geen workflows versturen | De run stopt voordat hij naar releases kijkt. Er komt dus ook geen sync-PR |
| RG-21 | Een sync-PR wordt met squash of rebase gemerged | De release zit dan voor git niet in `nightly`. De volgende sync herkent hem alleen nog aan de branch, als die er nog is (afgeleid) |
| RG-22 | Het account van het token plaatst zelf ook reacties op de sync-PR | De sync bewerkt de laatste reactie van dat account en kan zo een andere reactie overschrijven (afgeleid) |
| RG-23 | De fork heeft meer dan 100 workflows, of meer dan 100 runs voor één commit | Het script ziet alleen de eerste 100. Op de peildatum zijn er 62 workflowbestanden |
| RG-24 | Een workflow zonder eigen bestand (van GitHub zelf) | Blijft ongemoeid |
| RG-25 | De app wordt gestart met een eigen `OPENWORK_SERVER_HOOKS` | Die wint van de meegeleverde bundel. Bedoeld voor ontwikkelen |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| BG-01 | Bij een conflict buiten de lockfile zet de sync zijn werkmap op de release van upstream. Daarin bestaat het script voor het rapport niet, en dat draait pas daarna | Het maken van de PR mislukt, terwijl de branch al online staat. De volgende run houdt de release dan voor afgewezen, eindigt groen en biedt hem niet meer aan | In het echt opgetreden: op 14, 18, 20, 23 en 26 november 2026 (`v0.18.67`, `v0.18.68`, `v0.18.71`, `v0.18.72` en `v0.18.73`) stopte de run met "Cannot find module" voor het rapport. De vijf branches staan zonder PR online (GitHub-runs). **[OPEN]** (`OV-01`) |
| BG-02 | Er zijn 12 gewijzigde upstream-bestanden, boven de eigen grens van ongeveer 10 | De controle waarschuwt alleen. Dat de aanpak herzien is, staat nergens | **[OPEN]** (`OV-02`) |
| BG-03 | De vier vlaggen staan in het register van upstream en kosten vier patches, waarvan één door een andere kolombreedte een heel blok raakt | Elke vlag die upstream toevoegt, kan een conflict geven in de Helm-waarden, en de sync maakt alleen de lockfile opnieuw (afgeleid) | De patches van 18 december 2026 zijn nog door geen sync gegaan (`OV-03`) |
| BG-04 | De lijst van providers is alleen voor engine v2 sluitend. v1 krijgt van de server een lege lijst van toegestane providers; via v1 hoort dus ook LiteLLM niet te werken. Of een project die lijst kan verruimen, is niet nagegaan. Het pad `/opencode` zonder project gaat naar v1 en slaat de controle van US-4 over | Een programma met het clienttoken kan daar mogelijk om de regels heen | De app gebruikt alleen v2. Gelezen in de code. **[NIET GEMETEN]** **[OPEN]** (`OV-05`) |
| BG-05 | De start van de breinen kan op twee momenten mislukken. Vóór de context is goedgekeurd, terwijl teamkennis uit staat: dan is de context van geen enkel project goedgekeurd. Daarna, bij het zetten van de connectie `breinen`: dan is de context al goedgekeurd | In het eerste geval krijgt elke sessie 503 `team_context_blocked`: de modellen zijn er, maar de app is niet te gebruiken. Was git toen nog niet klaar, dan geven ook alle routes van de breinen behalve `capabilities` blijvend 503 `starting`; de app meldt dan dat Bonzai nog start, terwijl het zonder herstart niet meer goed komt. In het tweede geval werken sessies wel, maar zonder de hulpmiddelen van My agent en zonder het achtergrondwerk van de breinen | Afgeleid uit de code; geen test. Of het eerste geval zo bedoeld is: **[OPEN]** (`OV-04`) |
| BG-06 | Een trage `start` houdt engine v2 op. LiteLLM haalt in zijn start de modellen op via het netwerk. De controle van US-4 wacht zonder grens op de breinen | De eerste sessie kan langer op zich laten wachten | Duur **[NIET GEMETEN]** |
| BG-07 | Een module die niet klopt, laat de server niet starten | De app werkt dan helemaal niet. Wat de gebruiker te zien krijgt, is niet nagegaan | Gelaten; zie FR-009 |
| BG-08 | De engine herhaalt geen gebeurtenissen | Een beurt tijdens een breuk kan ongehoord blijven. Onderdelen kijken daarom ook zelf op vaste tijden | Grens van de engine |
| BG-09 | De server bewaakt alleen-lezen niet voor routes van de module. De routes van feedback controleren het niet, en de MCP-routes van de breinen en van Voor jou gaan niet door die controle, ook niet voor hulpmiddelen die schrijven | Op een alleen-lezen apparaat hangt het van elk pakket af | Zie [my-agent](../my-agent/spec.md), [voor-jou](../voor-jou/spec.md) en [feedback](../feedback/spec.md) |
| BG-10 | De controle bewaakt dat een rij meebeweegt, niet of de reden klopt | Een rij kan een onware reden geven | Gelaten. De drie scripts voor de fork hebben geen eigen tests |
| BG-11 | Mislukt het maken van de PR om een andere reden nadat de branch online staat | Ook dan geldt de release daarna als afgewezen, tot iemand de branch verwijdert | Afgeleid uit de code; hoort bij `OV-01` |
| BG-12 | `features-check.yml` staat aan, maar draait vanzelf alleen bij een push naar `dev`, de spiegel. De CI van BonzaiWork controleert de vlaggen in `nightly` niet | Een vergeten `pnpm features:sync` valt niet op | **[OPEN]** (`OV-06`) |
| BG-13 | De wekelijkse run van CodeQL op `nightly` vraagt voor JavaScript/TypeScript en Swift servers van Blacksmith, die de fork niet heeft | Die taken worden na 24 uur afgebroken. Alleen de analyse van Actions en Python slaagt; onze TypeScript in `nightly` wordt dus niet geanalyseerd | Gezien op 9, 16 en 23 november 2026 (op 2 november alleen Swift). De runs op `dev` gebruiken sinds 13 november gewone servers van GitHub, omdat upstream het daar veranderde. **[OPEN]** (`OV-06`) |
| BG-14 | De plek van de status wordt niet overal gelijk bepaald. Bij een lege `BONZAIWORK_STATE_DIR` nemen routines en Voor jou de lege waarde, de rest `~/.bonzaiwork`. Ook de thuismap verschilt: de keuze van de geschiedenis neemt eerst `HOME` uit de omgeving en maakt het pad absoluut, de pakketten nemen de thuismap van het besturingssysteem | De database en de rest van de status kunnen in twee mappen terechtkomen. Alleen buiten de app te merken; de app zet de variabele altijd | Leg bij een herbouw één regel vast |
| BG-15 | De tests van upstream rond de gepatchte serverbestanden draaien niet in de CI van BonzaiWork; daar draaien alleen onze drie testbestanden van de server | Een sync of een patch kan gedrag van upstream breken terwijl de CI groen is | Eén keer met de hand gedraaid, bij de eerste bouw: 17 testbestanden, 88 geslaagd, 11 overgeslagen, 0 fout (README, "Verificatie") |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `architectuur/upstream-laag.md` en `server-hooks-aanhaakpunt.md`: vier upstream-bestanden met "een hook van een paar regels", één nieuw serverbestand, twee formulieren en één regel in `AGENTS.md` | 12 gewijzigd en 14 nieuw (controle gedraaid). `server.ts` heeft 65 regels erbij |
| K2 | README, "Bevindingen" en "Volgende stappen": de updater vraagt nog een patch. `app-naam.md`: de app kan zich naar OpenWork bijwerken. De raakvlakkenlijst: de feed staat op upstream | De updater en het menu-item staan sinds 18 december 2026 uit (US-11) |
| K3 | README, "Afwijkingen" 1: de fork staat op `dev` | `nightly` staat op release `v0.18.66` |
| K4 | README, CI: een sync "dwingt niets af" bij de vergelijking van patches | Wel als upstream vlak naast de patch wijzigt (RG-12) |
| K5 | README, "Upstream mergen": de controle "werkt PATCHES.md bij" | Ze schrijft niets; een mens werkt de rij bij |
| K6 | README, CI: `features-check` draait bij wijzigingen aan het register | Alleen bij een push naar `dev`, dus niet bij onze wijzigingen (`BG-12`) |
| K7 | README, "Volgende stappen" 3 spreekt van drie hooks, `PATCHES.md` van vier | Vier upstream-bestanden in de server met een aanhaakpunt |
| K8 | README, "Volgende stappen" 5, wil voor de vlag van de opnames een eigen register, zodat dat van upstream niet gepatcht hoeft te worden | De vier vlaggen die er sindsdien kwamen (18 en 19 december 2026), staan wel in het register van upstream. Reden niet vastgelegd (`OV-03`) |
| K9 | README, "Upstream automatisch syncen": bij conflicten is er een PR als concept | Dat mislukt, vijf van de vijf keer (`BG-01`) |
| K10 | README van het pakket: "een brein dat niet opstart, haalt de modellen niet weg" | De lijst met modellen blijft, maar met teamkennis uit weigert de server elke sessie (`BG-05`) |
| K11 | README en `package.json` van het pakket, de kennisbank en opmerkingen in de Electron-entry en het bouwscript noemen vier of vijf pakketten in de bundel | Zes. Connecties ontbreken in al die teksten, en in de opmerkingen ook Voor jou |
| K12 | README, "Ontwikkelen", laat de server de bundel van alleen LiteLLM laden | De app laadt de bundel van alle zes. Met de opdracht uit de README ontbreken breinen, routines, Voor jou, feedback en connecties; neem `packages/bonzaiwork-server-hooks/dist/server-hooks.js` |
| K13 | De kennisbank noemt de keuze van de geschiedenisdatabase een methode van de host, en de patch ervoor "één regel" | Het is een hook. Het gepatchte bestand bevat inmiddels ook de connecties per map |
| K14 | De kennisbank zegt dat routes "gestart" worden nadat de poort gebonden is | Ze antwoorden al vóór de module klaar is met starten; routes wachten zelf (FR-022) |
| K15 | Referentie §5.1 en §5.2: sync-branches vanaf `main`, elke 1 à 2 weken | Vanaf `nightly`, elke dag gecontroleerd, met `dev` als spiegel |
| K16 | Referentie §3 en §4: importeren uit `apps/app` mag | De app doet het niet (`readme/afwijking-2`) |
| K17 | De referentie spreekt van een grens van "±10 regels" in `PATCHES.md`, `PATCHES.md` zelf van "±10 patched files" | De controle telt alleen gewijzigde bestanden, niet de nieuwe |
| K18 | README: ongeveer 50 workflows van upstream | 60 bestanden, plus de twee van ons |
| K19 | README, "Eenmalig instellen": `nightly` met een PR en een groene CI; `main` zonder force-push en verwijderen, en alleen wie promoveert mag pushen | De regels op GitHub zoals ze zijn: één set voor beide branches, met een verplichte PR en zonder verplichte CI (FR-090) |

## 14. Open vragen

- **OV-01** Hoe moet de sync omgaan met een echt conflict (`BG-01`, `BG-11`)? Bijvoorbeeld het rapport maken vóór de werkmap
  van inhoud wisselt (het leest ook `PATCHES.md` uit die werkmap), en een release pas als afgewezen zien als er een gesloten
  PR is. Tot dan: verwijder na een mislukte run de branch en volg US-16. Wat gebeurt er met de vijf branches die er nu staan?
- **OV-02** Wordt de aanpak herzien nu er 12 gewijzigde upstream-bestanden zijn? Telt de grens ook gegenereerde, test- en
  documentatiebestanden, of alleen code?
- **OV-03** Horen de vier vlaggen in het register van upstream, of in een eigen register? Een eigen register haalt vier patches
  weg en brengt de telling op 8.
- **OV-04** Moet de app werken als de breinen niet starten (`BG-05`), of is weigeren juist de bedoeling zolang niet zeker is
  dat er geen oude teamkennis in de map staat?
- **OV-05** Moet de toegang via v1 dicht, nu BonzaiWork alleen v2 gebruikt (`BG-04`)?
- **OV-06** Hoort `pnpm features:check` in de CI van BonzaiWork (`BG-12`), en moet CodeQL op `nightly` op gewone servers draaien
  (`BG-13`)?
- **OV-07** Worden de kandidaten aan upstream aangeboden, en wanneer? Eén ervan dicht ook een gat bij upstream: hun beleid "Only
  models you provide" laat een provider uit de config van een project door.
- **OV-08** Waarom staat GitHub Actions stil? De dagelijkse sync draaide tot en met 26 november 2026. De run van 27 november
  staat nog in de wachtrij, en daarna is er in de repository geen run meer (ook [ontwikkelproces](../ontwikkelproces/spec.md),
  `BG-01` daar). De oorzaak is niet nagegaan. Dat er na `v0.18.66` geen release meer gemerged is, kwam eerder: elke nieuwe
  release botste met onze patches en de PR werd niet gemaakt (`BG-01`).
- **OV-09** Moeten de scripts van de fork eigen tests krijgen (`BG-10`)?

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`, tenzij er een andere map staat. Bijna alle concepten
in de kennisbank hebben de status `draft`: niet door een mens nagekeken.

| Besluit | Id | Eisen |
|---|---|---|
| [`eisen/harde-eisen`](../../kennisbank/knowledge/eisen/harde-eisen.md) | E3, E4, E7 | FR-001, FR-003, D-1, NFR-11 |
| [`eisen/gouden-regel`](../../kennisbank/knowledge/eisen/gouden-regel.md) | – | FR-001, FR-002, FR-064, FR-069, D-3 |
| [`eisen/niet-doen`](../../kennisbank/knowledge/eisen/niet-doen.md) | – | FR-003, §4 |
| [`platform/server-hooks-aanhaakpunt`](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md) | readme/afwijking-3 | D-2, FR-005, §4; K1 |
| [`platform/litellm-enige-provider`](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) | referentie/E4 | FR-023, FR-024 |
| [`platform/claude-agent-niet-weigeren`](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md) | kennisbank/claude-agent-niet-weigeren | FR-015, §4 |
| [`platform/eigen-v2-geschiedenis`](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) | kennisbank/eigen-v2-geschiedenis | FR-057, FR-058; K13 |
| [`platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | teamkennis/OV-01 | FR-029, FR-031, FR-059, FR-061, D-5 |
| [`platform/uitzetten-haalt-de-connectie-uit-de-engine`](../../kennisbank/knowledge/besluiten/platform/uitzetten-haalt-de-connectie-uit-de-engine.md) (voorlopig) | kennisbank/uitzetten-haalt-de-connectie-uit-de-engine | FR-051 |
| [`breinen/chat-draait-in-de-root-van-my-agent`](../../kennisbank/knowledge/besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorlopig) | kennisbank/chat-draait-in-de-root | FR-045, FR-046, FR-048 |
| [`platform/eigen-ui`](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md) | readme/afwijking-2 | FR-003; K16 |
| [`platform/builder-config-mjs`](../../kennisbank/knowledge/besluiten/platform/builder-config-mjs.md) | readme/afwijking-6 | §4 |
| [`platform/checks-voor-het-pushen`](../../kennisbank/knowledge/besluiten/platform/checks-voor-het-pushen.md) | kennisbank/checks-voor-het-pushen | FR-067, FR-070, NFR-10 |
| [`platform/releases-mergen`](../../kennisbank/knowledge/besluiten/platform/releases-mergen.md) | kennisbank/releases-mergen | FR-066, FR-072, FR-073, FR-083, §4; K15 |
| [`platform/upstream-workflows-uit`](../../kennisbank/knowledge/besluiten/platform/upstream-workflows-uit.md) | kennisbank/upstream-workflows-uit | FR-084, FR-085, FR-087 |
| [`platform/specificatie-eerst`](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md) | kennisbank/specificatie-eerst | FR-088 |
| [`to-do/delen-op-verzoek-afwijkingen`](../../to-do/delen-op-verzoek-afwijkingen.md) | G11, G22, G123 | FR-032, FR-037, RG-06, NFR-10 |
| [`README.md`](../../README.md) van BonzaiWork | – | FR-022, FR-068, FR-074 tot en met FR-077, FR-079, FR-080, FR-082, FR-087, FR-090, BG-15 |
| `PATCHES.md` in de root | – | FR-062, FR-063, FR-088, FR-089 |
| README van `packages/bonzaiwork-server-hooks` | – | FR-054 |

Alleen uit de code, zonder besluit: FR-004, FR-006 tot en met FR-014, FR-016 tot en met FR-021, FR-025 tot en met FR-028, FR-030,
FR-033 tot en met FR-036, FR-038 tot en met FR-044, FR-047, FR-049, FR-050, FR-052, FR-053, FR-055, FR-056, FR-060, FR-065,
FR-071, FR-078, FR-081 en FR-086.
