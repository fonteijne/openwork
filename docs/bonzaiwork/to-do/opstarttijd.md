# Opstarttijd: review en plan

Stand: 11 december 2026. Dit is een plan, geen bouwopdracht: het staat in [`to-do/`](./README.md) tot het
gebouwd is. Alles hieronder komt uit het lezen van de code op `nightly` (`9444bd3d`); er is **niets
gemeten op een Mac**. Wat nog gemeten moet worden, staat als **[VERIFIEER]**.

## Aanleiding en doel

| Mac | Opstarten nu |
|---|---|
| M1 Pro, 32 GB | 10 tot 12 minuten |
| M5 Max, 64 GB | 8 seconden |

**Doel:** op de M1 Pro binnen 10 seconden open. "Open" betekent hier: Voor jou staat er met de echte
projecten en recente sessies, en je kunt typen in de composer. Daarnaast: het venster met inhoud uit de
vorige keer staat er binnen 2 seconden.

## Conclusie in het kort

1. **Het verschil is geen hardware.** Een M5 Max is per kern ongeveer twee keer zo snel als een M1 Pro;
   hier zit een factor 75 tot 90 tussen. De M1 Pro heeft dus andere gegevens of een andere omgeving
   (projecten, breinen, netwerk, beveiliging), en de opstartcode laat de tijd daarmee oplopen.
2. **Een vaste duur van 10 tot 12 minuten wijst op wachttijden die aflopen**, niet op rekenwerk. In het
   opstartpad staan wachttijden zonder grens of met een grens van 60 seconden per stap (§3). Dit is een
   afleiding, geen meting.
3. **Alles start twee keer** (B1, bevestigd in de code). De UI vraagt bij elke start een herstart van de
   server aan terwijl die nog opstart. De 8 seconden op de M5 Max zijn dus al twee starts; op de M1 Pro
   verdubbelt het elke trage stap.
4. **De server meldt zich pas als alle BonzaiWork-onderdelen klaar zijn** (B2): modellen ophalen bij
   LiteLLM (zonder tijdslimiet), elk brein openen met git (na elkaar), routines en de agent. Tot dan
   ziet de gebruiker alleen het skelet.
5. **Welke stap op de M1 Pro de minuten kost, is niet vast te stellen zonder zijn logs.** Stap 0 van het
   plan is daarom meten; dat kost één opstart en het versturen van twee logbestanden (§4).

Verwachting: B1 en B2 oplossen (fase 1) haalt het grootste deel weg, ongeacht welke stap traag is, omdat
geen enkele trage stap de start dan nog tegenhoudt. Of 10 seconden daarmee gehaald wordt, hangt af van
wat de meting laat zien over de engine en de projectmappen (fase 2).

## 1. Hoe het opstarten nu loopt

```
Electron main (apps/desktop/electron/main.mjs, ongewijzigd upstream)
  app ready
  ├─ systeemcertificaten lezen (ca.bundle)            ← wacht, vóór het venster er is
  ├─ startRuntimeBootstrap()                          ← start 1, loopt op de achtergrond
  │    server.start (runtime.mjs → apps/server/src/embedded.ts)
  │      ├─ bestanden per project nalopen (na elkaar)
  │      ├─ HTTP-listener
  │      ├─ BonzaiWork-hooks: start() en WACHT        ← B2: LiteLLM ∥ breinen ∥ routines ∥ agent
  │      ├─ engine v2 starten (achtergrond, niemand wacht erop)
  │      ├─ `opencode --version` (synchroon), plugin-afhankelijkheden
  │      ├─ engine v1 starten en wachten (max. 15 s)  ← BonzaiWork gebruikt v1 niet
  │      └─ provider-sleutels naar v1
  └─ venster maken → index.html toont het skelet
        UI: createBackend()
          ├─ openworkServerInfo → "draait niet" (start 1 is nog bezig)
          ├─ openworkServerRestart                    ← B1: wacht op start 1, stopt alles, start 2
          ├─ 5 probes (max. 5 s)
          ├─ /bonzaiwork/status + projectenlijst      ← pas hierna verdwijnt het skelet
          └─ per project ± 8 verzoeken naar de engine ← B5: alle projectmappen tegelijk
```

Het skelet blijft staan tot `openworkServerRestart` antwoordt. Die aanroep heeft geen tijdslimiet. De
gebruiker ziet dus één stilstaand skelet gedurende start 1, het stoppen en start 2.

## 2. Bevindingen

"Bevestigd" betekent: zo staat het in de code. Hoeveel tijd het op de M1 Pro kost, is bij geen enkele
bevinding gemeten.

### B1. De server start twee keer (bevestigd)

- `apps/bonzaiwork/src/backend/live/index.ts:52` (`resolveConnection`): bij de eerste poging vraagt de UI
  `openworkServerInfo`. Draait de server nog niet, dan roept hij meteen `openworkServerRestart` aan
  (`desktop.ts:42`).
- `running` wordt pas waar als `startEmbeddedServer` helemaal klaar is (`runtime.mjs:487`,
  `runtime.mjs:2007`). Het venster laadt binnen een seconde; de server heeft seconden nodig. De eerste
  poging ziet dus altijd "draait niet" zodra er een project is.
- De herstart komt in de wachtrij achter start 1 (`withRuntimeLifecycle`, `runtime.mjs:1465`). Daarna stopt
  hij de net gestarte server met beide engines en start alles opnieuw (`runtime.mjs:1912`).
- Het stoppen wacht op een engine v2 die nog aan het starten is (tot 60 s) en op het spiegelen van de
  modellen (tot 60 s), en daarna op het afsluiten van beide engines
  (`apps/server/src/engine-v2-preview.ts:1284`, `stopRuntime`).
- De aanroep is bedoeld voor een start zonder project: dan start main de server niet zelf
  (`main.mjs:1731`, `no-local-workspace`).

Gevolg: opstarttijd ≈ start 1 + stoppen + start 2. Upstream heeft hiervoor al het commando
`runtimeBootstrap` (`main.mjs:2090`), dat aanhaakt bij de lopende start in plaats van opnieuw te starten.

**Bijkomend risico [VERIFIEER]:** elke serverstart maakt een nieuwe set hooks
(`apps/server/src/downstream-hooks.ts:204`), en het hookcontract kent geen `stop`. De hooks van start 1
blijven dus leven met hun timers: twee routineplanners op dezelfde `routines.json`, twee sets
breinsynchronisatie op dezelfde mappen. De server krijgt bij start 2 normaal dezelfde poort en hetzelfde
token, dus de oude set kan de nieuwe server bereiken. Mogelijk gevolg: een routine die twee keer loopt,
een routinewijziging die overschreven wordt, twee git-processen tegelijk in één brein. Dit is niet
waargenomen, alleen afgeleid.

### B2. De server wacht op alle hooks voordat hij bereikbaar is (bevestigd)

`apps/server/src/server.ts:1273` wacht op `startDownstreamServerHooks`. Daarin wacht
`packages/bonzaiwork-server-hooks/src/server-hooks.ts:51` op vier onderdelen tegelijk; de traagste bepaalt
de duur.

| Onderdeel | Wat het bij de start doet | Grens |
|---|---|---|
| LiteLLM (`bonzaiwork-litellm/src/server-hooks.ts:241`) | `GET /v1/models` per gekoppelde key, na elkaar | **geen** (B3) |
| Breinen (`bonzaiwork-brains/src/server-hooks.ts:1277`) | elk brein openen, na elkaar (B4) | 60 s per git-commando |
| Routines (`bonzaiwork-routines/src/routines.ts:436`) | laden, één tik | klein |
| Agent (`bonzaiwork-today/src/hooks.ts:279`) | instellingen laden, rondes bijwerken | klein |

Pas daarna start engine v2, en pas na de rest van de serverstart krijgt de UI een adres. De routes
hebben al een eigen wachtpoort (`whenStarted`, 30 s), dus de server hoeft hier niet op te wachten.

### B3. Modellen ophalen bij LiteLLM heeft geen tijdslimiet (bevestigd)

`listLiteLLMModels` (`packages/bonzaiwork-litellm/src/proxy.ts:140`) krijgt bij de start geen `signal`
mee. Het verzoek gaat via Electron `net.fetch` (systeemproxy, PAC). Reageert LiteLLM traag of niet (VPN
uit, proxy, DNS), dan wacht de start tot de netwerklaag het zelf opgeeft; dat kan minuten duren, en door
B1 gebeurt het twee keer. In key-modus `workspace` gebeurt het per key na elkaar. De modellenlijst van de
vorige keer wordt niet bewaard, dus zonder antwoord is er ook geen lijst.

### B4. Breinen openen: na elkaar, met git, bij elke start (bevestigd)

`reconcile` (`bonzaiwork-brains/src/server-hooks.ts:631`) opent de breinen één voor één. Per gedeeld
brein zijn dat ongeveer elf git-processen (`sync.ts:1184` `open`, met `guard`, `applyTrust` en `statusNow`),
waaronder twee keer `ls-tree -r` over de hele boom en `sparse-checkout set`, dat de werkmap opnieuw
naloopt, ook als er niets veranderd is. Elk commando mag 60 seconden duren voordat het wordt afgebroken
(`git.ts:154`).

Op een snelle schijf is dit per brein een fractie van een seconde. Het wordt traag als een processtart
traag is (beveiligingssoftware, §3 H4), als de map in een cloudmap staat (H2) of als de repository groot
is. Vijf commando's die tegen hun grens van 60 seconden lopen, zijn samen al vijf minuten per start.

### B5. Bij de start worden alle projectmappen tegelijk in de engine geladen (bevestigd)

De engine zet een projectmap op bij het eerste verzoek dat hem noemt. Twee plekken noemen bij de start
elk project:

- **De server:** zodra breinen en routines luisteren naar sessies, opent hij per lokaal project een
  eventstream (`apps/server/src/downstream-hooks.ts:282`, `createSessionActivityFeed`).
- **De UI:** vier hooks lopen elk over alle niet-gearchiveerde projecten en delen niets met elkaar:
  `attention.list` (elke 10 s), `chats.recent` (30 s), de samenvattingen in de zijbalk (20 s) en alle
  sessies (30 s). Samen per project ongeveer 3 keer de sessielijst en 4 keer `/api/session/active`, plus
  per lopende sessie nog 8 verzoeken (`apps/bonzaiwork/src/backend/live/index.ts:568`, `:866`, `:705`,
  `:755`). Er is geen limiet op gelijktijdigheid en geen beperking tot vastgezette of recente projecten.

De kosten groeien dus met het aantal projecten, ook voor projecten die niet in beeld zijn. Wat het
opzetten van één map kost, is niet gemeten **[VERIFIEER]**; upstream mat voor v1 4,7 tot 5,9 seconden
per map (`apps/server/src/engine-folder-warmup.ts`).

Zolang engine v2 nog start, antwoordt elk van die verzoeken met 503 en wacht de UI tot 120 seconden
(`index.ts:308`); daarna staat de engine op "start niet" tot de gebruiker opnieuw probeert.

### B6. Het eerste scherm wacht op één verzoek per project (bevestigd)

Het skelet verdwijnt pas als `status` en de projectenlijst er zijn (`apps/bonzaiwork/src/app.tsx:240`).
De projectenlijst doet per project, ook gearchiveerde, `GET /workspace/:id/default-model`
(`index.ts:671`), zonder limiet per verzoek behalve de standaard van 30 seconden. Eén traag project houdt
het hele scherm tegen. `/bonzaiwork/status` en `/workspaces` worden bij de start meerdere keren
opgehaald.

### B7. Voor jou leest bij elke oproep alle breinen van schijf (bevestigd)

`GET /bonzaiwork/today` doorloopt elk brein opnieuw (`packages/bonzaiwork-today/src/scan.ts:25`, `:91`):
de hele mappenboom, en tot 5000 Markdown-bestanden per brein worden volledig gelezen. Er is geen cache. De
UI vraagt dit elke 15 seconden op, en bij elke focus van het venster. In een cloudmap met bestanden die
alleen online staan, kan lezen een download starten (H2).

Vergelijkbaar: `GET /bonzaiwork/brains` (elke 10 s) start per brein twee tot drie git-processen voor de
status (`sync.ts:1138`).

### B8. Kleinere punten in de upstream-shell (bevestigd, effect onbekend)

- **Certificaten vóór het venster:** `main.mjs:3245` wacht op het lezen van de systeemcertificaten
  (`security find-certificate` over de sleutelhangers, plus Node's eigen lijst) voordat het venster
  gemaakt wordt. Op een Mac met veel certificaten of beheerprofielen kan dit seconden duren.
- **`opencode --version` synchroon:** `apps/server/src/selfhost-web.ts:94` blokkeert het hoofdproces tot
  10 seconden, bij elke start.
- **Engine v1 start mee** (`apps/server/src/embedded.ts:285`, wacht tot 15 s) terwijl de BonzaiWork-UI alleen v2
  gebruikt.
- **De app is niet ondertekend en niet genotariseerd** (`electron-builder.base.yml`: `notarize: false`;
  besluit O4 staat open). De bundel bevat grote losse programma's (twee engines, git met tientallen
  hulpprogramma's).

## 3. Waarom juist de M1 Pro: hypothesen

Geen van deze is bevestigd. De meting in §4 kiest ertussen.

| # | Hypothese | Raakt | Zo zie je het in de meting |
|---|---|---|---|
| H1 | Veel projecten, of projecten in grote mappen | B5, B6 | Aantal projecten; engine v2 lang "starting"; veel 503's in het serverlog |
| H2 | Een brein of project staat in iCloud, OneDrive of op een netwerkschijf | B4, B7 | Paden van de breinen; git-commando's die seconden duren |
| H3 | LiteLLM is traag of onbereikbaar vanaf die Mac bij de start (VPN, proxy) | B3 | Tijd tussen de serverstart en de regel "LiteLLM provider configured" |
| H4 | macOS of beveiligingssoftware controleert elk gestart programma (niet-genotariseerde app, quarantaine, EDR) | B4, B8 | `engine.version-probe` en `engine.v1.serve` duren lang; "stall"-regels; `syspolicyd` of een scanner druk in Activiteitenweergave |
| H5 | Gegevens gedeeld met een OpenWork-installatie (`~/Library/Application Support/com.differentai.openwork`), bijvoorbeeld oude v1-geschiedenis die v2 omzet | engine v2 | `engine.v2.serve` duurt lang of faalt |
| H6 | De sleutelhanger vraagt om toestemming of wacht (ad-hoc ondertekend: elke build is voor macOS een andere app) | LiteLLM-hook | "stall"-regel direct na de serverstart; een dialoog achter het venster |

Wachttijden in het opstartpad die samen minuten kunnen worden:

| Stap | Grens | Hoe vaak |
|---|---|---|
| `GET /v1/models` | geen | per key, per start |
| git-commando in een brein | 60 s | ± 11 per brein, per start |
| Stoppen bij de herstart: engine v2 nog bezig | 60 s + 60 s | één keer |
| `openworkServerRestart` vanuit de UI | geen | één keer |
| `opencode --version` | 10 s | per start |
| Engine v1 klaar | 15 s (daarna fout) | per start |
| Plugin-afhankelijkheden uitpakken | 300 s | alleen de eerste keer per map |

## 4. Stap 0: meten op de M1 Pro

Kost één opstart. Zonder deze stap is de volgorde van fase 2 en 3 gokken.

1. **Logs ophalen.** Start de app, wacht tot hij open is en gebruik dan "Feedback sturen", of kopieer:
   - `~/Library/Application Support/com.differentai.openwork/logs/desktop-startup.log` (en `.1`)
   - `~/Library/Application Support/com.differentai.openwork/logs/openwork-server.log`

   Het eerste bestand heeft per fase een duur (`ca.bundle`, `server.start`, `engine.v1.serve`,
   `engine.v2.serve`, `engine.version-probe`) en "stall"-regels als het hoofdproces langer dan 2 seconden
   vastzit. Staat er `server.restart.requested`, dan is B1 daarmee op die Mac aangetoond.
2. **Tellen:** aantal projecten (ook gearchiveerd), aantal breinen en waar ze staan (cloudmap?), grootte
   van `bonzaiwork/opencode/opencode.db`, hoe de app geïnstalleerd is (gedownloade dmg of lokaal gebouwd),
   of er beveiligingssoftware draait, en of OpenWork ook op die Mac staat of stond.
3. **Drie proeven, elk één start:**
   - Met een leeg profiel: `OPENWORK_ELECTRON_USERDATA=/tmp/bw-leeg /Applications/BonzaiWork.app/Contents/MacOS/BonzaiWork`.
     Is dat snel, dan ligt het aan de gegevens (H1, H2, H5); blijft het traag, dan aan de omgeving
     (H3, H4, H6). **[VERIFIEER]** of de projectenlijst en de key in dit profiel echt leeg zijn.
   - Met wifi uit. Wordt het sneller of juist trager, dan speelt H3.
   - Tijdens een trage start: Activiteitenweergave open, gesorteerd op CPU. Welke processen zijn druk
     (git, opencode, `syspolicyd`, `XprotectService`, een scanner, `fileproviderd`)?
4. **Dezelfde logs van de M5 Max**, als vergelijking en om de 8 seconden te verdelen.

Wat de logs nu niet laten zien, en fase 1 toevoegt: de duur van elke hook apart, de duur per brein, het
moment waarop engine v2 klaar is, en de mijlpalen in de UI (verbinding, eerste scherm, eerste sessielijst).

## 5. Verbeterpunten

Geen van deze punten verandert wat de gebruiker kan of ziet, behalve dat het sneller gaat; ze hoeven dus
niet achter een schakelaar. De uitzondering is 2.4 (scherm uit de vorige keer), dat wel zichtbaar ander
gedrag is.

### Fase 1: één start, en niets houdt hem tegen

Alles in eigen code (`apps/bonzaiwork`, `packages/bonzaiwork-*`), geen upstream-patch.

| # | Wat | Waar | Lost op |
|---|---|---|---|
| 1.1 | De UI haakt aan bij de lopende start (`runtimeBootstrap`) en wacht op het resultaat. Alleen als main niets startte (geen project) vraagt hij zelf een start aan. Met een tijdslimiet en een foutscherm met "Opnieuw proberen" in plaats van een eeuwig skelet. | `apps/bonzaiwork/src/backend/live/index.ts`, `desktop.ts` | B1 |
| 1.2 | `start()` van de hooks keert terug zodra het goedkope werk klaar is (bestanden laden, MCP-ingang en instructies registreren). Modellen ophalen en breinen openen lopen daarna op de achtergrond; hun routes wachten al via `whenStarted`. | `packages/bonzaiwork-server-hooks`, `-litellm`, `-brains` | B2 |
| 1.3 | Modellen ophalen krijgt een limiet (voorstel: 5 s bij de start, daarna opnieuw op de achtergrond). De laatste geslaagde lijst wordt bewaard en bij de start meteen gebruikt, zodat de engine met de juiste provider start en niet herladen hoeft te worden. | `packages/bonzaiwork-litellm` | B3 |
| 1.4 | Breinen openen tegelijk, met een maximum (voorstel: 4). `sparse-checkout set` alleen als de lijst veranderd is. Een korte limiet per commando bij het openen (voorstel: 10 s), met de status "nog niet gecontroleerd" in plaats van wachten. | `packages/bonzaiwork-brains/src/server-hooks.ts`, `sync.ts` | B4 |
| 1.5 | De hooks krijgen een `stop`, en een nieuwe start ruimt de vorige set op. Na 1.1 komt een tweede start alleen nog voor bij een echte herstart, maar dan mag er geen oude set blijven draaien. | `apps/server/src/downstream-hooks.ts` (bestaande patch), alle `bonzaiwork-*`-hooks | B1, risico |
| 1.6 | Meetpunten: duur per hook en per brein in het serverlog, het moment "engine v2 klaar", en de UI-mijlpalen. Ze komen mee in "Feedback sturen". | hooks, `apps/bonzaiwork/src/main.tsx` | meten |

Verwacht effect: op de M5 Max ruwweg een halvering. Op de M1 Pro verdwijnt de verdubbeling, en een trage
LiteLLM of een traag brein houdt de start niet meer tegen. Past 1.2 niet in één keer, dan is 1.1 alleen
al de moeite waard.

### Fase 2: niet meer laten oplopen met het aantal projecten

| # | Wat | Waar | Lost op |
|---|---|---|---|
| 2.1 | De server volgt alleen projecten waar iets loopt of net gestart is. `followSessions` opent een stream al vlak voor een beurt; de rest hoeft bij de start niet open. **[VERIFIEER]** of de engine één stream voor alle mappen kent; dan is dat de eenvoudigste vorm. | `apps/server/src/downstream-hooks.ts` | B5 |
| 2.2 | De UI haalt per project één keer op wat de vier hooks nu elk apart ophalen (sessielijst en lopende sessies), en deelt het via de cache. | `apps/bonzaiwork/src/backend/live/index.ts`, `queries.ts` | B5 |
| 2.3 | Bij de start alleen de projecten die in beeld zijn (vastgezet, recent, open tabbladen); de rest daarna, een paar tegelijk. Gearchiveerde projecten nooit. | idem, `use-listed-projects.ts` | B5, B6 |
| 2.4 | Het eerste scherm komt uit de vorige keer (projecten, recente sessies, status bewaard op het apparaat) en wordt daarna ververst. Zo staat er binnen 2 seconden een bruikbaar scherm, ook als de server nog start. Wat nog niet ververst is, mag niet als actueel gelden: geen acties op verouderde kaarten. | `apps/bonzaiwork/src/main.tsx`, `app.tsx` | B6, beleving |
| 2.5 | De projectenlijst wacht niet op het standaardmodel per project; dat komt per project na, alleen waar het nodig is. | `index.ts:669` | B6 |
| 2.6 | De taakindex onthoudt per bestand wat hij las en leest alleen opnieuw wat veranderd is (wijzigingstijd en grootte). Het interval gaat omhoog als het venster niet in beeld is. | `packages/bonzaiwork-today/src/scan.ts`, `service.ts` | B7 |
| 2.7 | De breinstatus komt uit het geheugen en wordt bijgewerkt na een beurt, een fetch of een actie, niet met git bij elke oproep. | `packages/bonzaiwork-brains/src/sync.ts` | B7 |

### Fase 3: platform, na de meting

Deze punten vragen een besluit of een wijziging in upstream-bestanden (`PATCHES.md`). Pak ze alleen op als
de meting laat zien dat ze tellen.

| # | Wat | Voorwaarde |
|---|---|---|
| 3.1 | Ondertekenen en notariseren (besluit O4). Dat haalt de controles van macOS op elk gestart programma weg. | H4 of H6 bevestigd |
| 3.2 | Engine v1 niet starten in BonzaiWork. Vraagt een haak in upstream; kandidaat voor een upstream-PR. **[VERIFIEER]** of v2 zonder v1 start (engine-pool, auto-upgrade). | `engine.v1.serve` + `engine.version-probe` kosten samen meer dan ± 1 s |
| 3.3 | Certificaten na het venster lezen, of de bundel van de vorige keer gebruiken en op de achtergrond verversen. | `ca.bundle` kost meer dan ± 0,5 s |
| 3.4 | De server meldt zijn adres zodra de listener staat, niet pas na de engines. De UI heeft voor het eerste scherm geen engine nodig. | na fase 1 nog niet onder de 10 s |
| 3.5 | Eigen map voor de app-gegevens, los van OpenWork (hoort bij O4). | H5 bevestigd |

### Fase 4: zorgen dat het zo blijft

- Een opstarttest in de CI: de verpakte app (`smoke-packaged.mjs`) met een profiel van 30 projecten en 10
  breinen, meet de tijd tot het eerste scherm en tot de eerste sessielijst, en faalt boven een grens.
- Dezelfde test controleert dat `server.start` precies één keer in `desktop-startup.log` staat.
- Een vaste regel in de kennisbank: niets in `start()` van een hook wacht op netwerk of op een
  kindproces.

## 6. Tijdsbudget voor 10 seconden op de M1 Pro

Schatting; de meting op de M5 Max (§4, punt 4) moet dit bijstellen.

| Tot | Budget | Nodig |
|---|---|---|
| Venster met scherm uit de vorige keer | 2 s | 2.4, eventueel 3.3 |
| Server bereikbaar, echte projectenlijst | 5 s | 1.1, 1.2, 1.3, 2.5 |
| Engine v2 klaar, sessies van de projecten in beeld | 8 s | 1.2, 2.1, 2.3 |
| Composer bruikbaar in het startproject | 10 s | 2.2, 2.3 |
| Overige projecten, breinstatus, taken | daarna, op de achtergrond | 1.4, 2.6, 2.7 |

## 7. Open vragen

1. Wat laat de meting op de M1 Pro zien (§4)? Dit bepaalt de volgorde na fase 1.
2. Mag het eerste scherm uit de vorige keer komen (2.4), of moet alles wat in beeld staat actueel zijn?
3. Hoeveel projecten en breinen moet de app aankunnen binnen het doel? Voorstel voor de test: 30 en 10.
4. Wordt O4 (ondertekenen, eigen gegevensmap) nu besloten, of wachten 3.1 en 3.5 daarop?
5. Loopt een routine nu weleens twee keer, of verdwijnt een wijziging aan een routine (B1, bijkomend
   risico)? Als dat voorkomt, gaat 1.1 met 1.5 voor op al het andere.

## 8. Volgorde

1. Stap 0 (meten) en 1.1 tegelijk: 1.1 is klein, staat los van de meting en halveert de start overal.
2. 1.6, 1.2, 1.3, 1.4, 1.5.
3. Opnieuw meten op beide Macs.
4. Fase 2 in de volgorde die de meting aanwijst; zonder aanwijzing: 2.5, 2.3, 2.2, 2.1, 2.4, 2.6, 2.7.
5. Fase 3 alleen waar de voorwaarde geldt. Fase 4 zodra fase 1 staat.
