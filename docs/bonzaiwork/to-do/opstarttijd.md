# Opstarttijd: review en plan

Stand: 11 december 2026, bijgewerkt met de meting van die dag (§0). Dit is een plan, geen bouwopdracht:
het staat in [`to-do/`](./README.md) tot het gebouwd is. De bevindingen in §2 komen uit het lezen van de
code op `nightly` (`9444bd3d`); §0 zegt welke daarvan gemeten zijn. Wat nog gemeten moet worden, staat als
**[VERIFIEER]**.

## Aanleiding en doel

| Mac | Opstarten bij de melding | Gemeten op 11 december, zelfde build |
|---|---|---|
| M1 Pro, 32 GB | 10 tot 12 minuten | 592 s |
| M5 Max, 64 GB | 8 seconden | 12 s |

**Doel:** op de M1 Pro binnen 10 seconden open. "Open" betekent hier: Voor jou staat er met de echte
projecten en recente sessies, en je kunt typen in de composer.

## Conclusie in het kort

1. **Op de M1 Pro wacht elk programma uit de app ongeveer 10 seconden voordat het begint te draaien**
   (gemeten). Dat geldt voor de app zelf, zijn hulpprocessen, elke `git`-aanroep en de engines. De code
   is daar niet traag; ze wacht tot macOS het proces laat beginnen. De oorzaak daarvan is nog niet
   aangetoond.
2. **BonzaiWork start vóór het bruikbaar is ongeveer 60 programma's na elkaar.** Daardoor wordt 10
   seconden bijna 10 minuten. Twee bevindingen uit de code maken dat aantal zo groot, en de meting
   bevestigt beide: alles start twee keer (B1: 285 s voor de tweede start), en de breinen worden bij
   elke serverstart één voor één met git geopend terwijl de server daarop wacht (B2 en B4: 263 s per
   start, samen 89 % van de wachttijd).
3. **Het doel van 10 seconden vraagt dat de vertraging per proces verdwijnt.** Met de vertraging is de
   app pas na 10,8 s bij zijn eerste regel code en staat het venster er na 20 s; dat lost geen
   codewijziging op. Zonder de vertraging zou de M1 Pro ongeveer zo snel zijn als de M5 Max, zonder
   codewijziging. Dat is dus stap 0 (§4).
4. **De codewijzigingen blijven nodig**, omdat ze bepalen hoe de app zich gedraagt op elke Mac die deze
   vertraging heeft, en omdat ze de start overal halveren. Verwacht op de M1 Pro mét de vertraging:
   van ongeveer 590 s naar ongeveer 300 s (één start), naar ongeveer 60 s (breinen op de achtergrond),
   naar ongeveer 30 s (geen git bij een ongewijzigd brein, versiecontrole onthouden).
5. **Niet de oorzaak** (gemeten): LiteLLM, de certificaten, het aantal projecten, Rosetta en geheugen.

## 0. Meting van 11 december 2026

Zelfde build op beide Macs (`0.0.0-dev`, arm64, ondertekend en genotariseerd). Eén start per Mac; de
vorige start op de M1 Pro staat in het gerouleerde log met dezelfde duur binnen een halve seconde.

| Stap | M1 Pro | M5 Max | Bevinding |
|---|---|---|---|
| Proces gemaakt tot eerste regel code | 10,8 s | 0,3 s | vertraging per proces |
| Venster gemaakt en getoond | 20,0 s | 0,4 s | twee rondes hulpprocessen |
| **Serverstart, eerste keer** | **284,4 s** | **3,5 s** | B2 |
| waarvan modellen ophalen bij LiteLLM | 20,3 s | 2,2 s | B3; de tweede keer 0,4 s |
| waarvan breinen openen (ongeveer 26 git-aanroepen voor 5 projecten) | 263,5 s | 0,9 s | B4 |
| waarvan `opencode --version` | 10,0 s | 0,25 s | B8; het hoofdproces staat zo lang stil |
| waarvan beide engines starten | 10,6 s | 0,6 s | B8 |
| **Serverstart, tweede keer (herstart door de UI)** | **285,0 s** | **3,2 s** | B1 |
| Certificaten lezen (`ca.bundle`) | 0,33 s (de meting noemt de Mac niet) | | B8 |
| Totaal | ± 590 s | ± 8 s | |

Het verschil tussen de twee Macs buiten de app: de kopie op de M1 Pro heeft een quarantainevlag (gedownload
met een browser), de schijf is daar 99 % vol (14 GB vrij) en de Mac was vóór de start al zwaar belast
(load 23,9). De M5 Max heeft bijna drie keer zoveel projecten (14 tegen 5) en is 50 keer sneller.

Wat de meting met de bevindingen doet:

| Bevinding | Uitkomst |
|---|---|
| B1 dubbele start | **Bevestigd op beide Macs.** `server.restart.requested` bij elke start. De weggegooide eerste engine verklaart ook de "MCP sync failed"-fouten in beide logs. |
| B2 server wacht op de hooks | **Bevestigd.** Het venster is er na 20 s en blijft 570 s leeg. |
| B3 LiteLLM zonder tijdslimiet | **Niet de oorzaak.** LiteLLM antwoordt (152 modellen). De limiet blijft een verbetering, geen prioriteit. |
| B4 breinen met git, na elkaar | **Hier hoopt de tijd zich op.** Geen aanroep faalt of raakt zijn grens van 60 s; elke aanroep start gewoon traag. |
| B5, B6, B7 (na het eerste scherm) | Niet gemeten: de opname stopt als de app bruikbaar is. |
| B8 certificaten | **Niet de oorzaak** (0,33 s). 3.3 vervalt. |
| B8 engines en versiecontrole | Deels: 21 s per serverstart, alles door de vertraging per proces. Uitpakken van plugin-afhankelijkheden 0 ms, geen omzetting van geschiedenis gezien. |
| H4 macOS-controles | **Hoofdoorzaak, mechanisme open.** De aanname "niet ondertekend" klopte niet: de build is ondertekend en genotariseerd. |

Drie dingen die uit de cijfers volgen en nog niet in de meting stonden:

- **Programma's van macOS zelf starten waarschijnlijk wel snel.** De certificaatstap start
  `/usr/bin/security` en wacht op het antwoord (`apps/desktop/electron/system-ca.mjs:174`, grens 10 s);
  die stap duurt 0,33 s. Als dat de M1 Pro is, treft de vertraging de programma's uit de
  BonzaiWork-bundel en niet elk proces op die Mac. Dat maakt "de Mac zelf is overbelast" als hoofdoorzaak
  onwaarschijnlijk en wijst naar een controle op de app (de quarantainevlag, of beveiligingssoftware).
  **[VERIFIEER]** in het log van de M1 Pro: de duur van `ca.bundle`, en of de regel "system CA bundle
  sources" een aantal groter dan 0 geeft voor `macos-keychains`; anders is het programma niet gestart en
  zegt de duur niets. Proef 1 in §4 beslist dit hoe dan ook.
- **`opencode --version` duurt precies 10,00 s, en dat is ook de grens** (`apps/server/src/selfhost-web.ts:94`,
  `timeout: 10_000`). Waarschijnlijk is de controle dus afgebroken en niet geslaagd, en kan de echte
  vertraging iets langer zijn dan 10 s. Zonder versie slaat de server het klaarzetten van de
  plugin-afhankelijkheden over (`apps/server/src/embedded.ts:243`); de gemeten 0 ms past daarbij, maar
  ook bij "al klaargezet". **[VERIFIEER]** of het serverlog van de M1 Pro ooit "Bundled engine
  dependencies seeded" toont, en of de engine ze anders zelf ophaalt bij het eerste gebruik van een map.
- **De marge is klein.** Engine v1 moet binnen 15 s klaar zijn, anders start de app niet
  (`apps/server/src/managed-opencode.ts:305`); gemeten is 10,6 s. Wordt de vertraging een paar seconden
  langer, dan komt er een foutscherm in plaats van een trage start.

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

"Bevestigd" betekent: zo staat het in de code. Wat de meting van 11 december per bevinding liet zien,
staat in §0.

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
traag is (§3 H4), als de map in een cloudmap staat (H2) of als de repository groot is.

Gemeten (§0): ongeveer 26 aanroepen voor 5 projecten, 0,9 s op de M5 Max en 263,5 s op de M1 Pro, bij
elke serverstart. Het eerste geval is wat daar speelt: elke aanroep wacht ongeveer 10 s voordat git
begint.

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
- **Ondertekening:** de basisconfiguratie in de repo zet `notarize: false`
  (`electron-builder.base.yml`); de gemeten build is wel ondertekend en genotariseerd. De bundel bevat
  grote losse programma's (twee engines, git met tientallen hulpprogramma's) die elk apart gestart worden.

## 3. Waarom juist de M1 Pro

De meting (§0) heeft de hypothesen grotendeels beslist.

| # | Hypothese | Uitkomst |
|---|---|---|
| H1 | Veel projecten, of projecten in grote mappen | Weerlegd: 5 projecten tegen 14 op de snelle Mac |
| H2 | Een brein of project in een cloudmap of op een netwerkschijf | Niet gezien: de git-aanroepen zijn traag bij het starten, niet bij het werken |
| H3 | LiteLLM traag of onbereikbaar | Weerlegd |
| H4 | macOS of beveiligingssoftware controleert elk gestart programma uit de app | **Past bij alle cijfers; mechanisme open** |
| H5 | Gedeelde gegevens met OpenWork, omzetting van geschiedenis | Niet gezien |
| H6 | De sleutelhanger wacht | Niet gezien |

Wat H4 nog openlaat, en hoe stap 0 ertussen kiest:

| Mogelijke oorzaak | Past bij | Zo zie je het |
|---|---|---|
| De quarantainevlag: macOS beoordeelt de app opnieuw bij elk programma dat eruit start, en onthoudt de uitkomst niet | vlag alleen op de M1 Pro; systeemprogramma's snel; steeds ongeveer dezelfde duur | Na `xattr -dr com.apple.quarantine` is de vertraging weg |
| Een controle die online gaat en op een time-out loopt (firewall, VPN, DNS-filter) | steeds ongeveer dezelfde duur | Het systeemlog noemt de wachtende controle; met wifi uit verandert de duur |
| Beveiligingssoftware die elke processtart moet goedkeuren | alleen programma's van buiten macOS traag | `systemextensionsctl list` toont een beveiligingsextensie; haar proces is druk tijdens de start |
| De Mac zelf (schijf 99 % vol, load 24) | de omstandigheden | `/usr/bin/git --version` is ook traag. Onwaarschijnlijk als hoofdoorzaak, zie §0 |

Wachttijden in het opstartpad, met wat de meting ervan liet zien:

| Stap | Grens | Gemeten op de M1 Pro |
|---|---|---|
| `GET /v1/models` | geen | 20,3 s, daarna 0,4 s |
| git-commando in een brein | 60 s | ± 10 s per aanroep, geen enkele raakt de grens |
| `openworkServerRestart` vanuit de UI | geen | 285 s |
| `opencode --version` | 10 s | 10,00 s: de grens is geraakt |
| Engine v1 klaar | 15 s (daarna fout) | 10,6 s voor beide engines |
| Plugin-afhankelijkheden uitpakken | 300 s | 0 ms (overgeslagen of al gedaan) |

## 4. Stap 0: de vertraging per proces vinden en wegnemen

Vijf minuten op de M1 Pro. De eerste drie proeven staan al bij de meting; de laatste drie zijn nieuw.
Alles leest alleen, behalve proef 3, die de downloadvlag van de app haalt.

```bash
# 1. Elk programma traag, of alleen die uit BonzaiWork? En de tweede keer: onthouden of niet?
time /usr/bin/git --version
time /Applications/BonzaiWork.app/Contents/Resources/git/bin/git --version
time /Applications/BonzaiWork.app/Contents/Resources/git/bin/git --version
```

```bash
# 2. Wat macOS zegt terwijl er een start
/Applications/BonzaiWork.app/Contents/Resources/git/bin/git --version; log show --last 20s --style compact \
  --predicate 'process == "syspolicyd" OR process == "amfid" OR process == "trustd" OR process == "XProtectService" OR process == "kernel"' | tail -80
```

```bash
# 3. De vlag eraf en opnieuw meten (dit wijzigt de app-kopie)
xattr -dr com.apple.quarantine /Applications/BonzaiWork.app
time /Applications/BonzaiWork.app/Contents/Resources/git/bin/git --version
```

```bash
# 4. Vóór proef 3: welke vlag staat er precies, op de app en op een programma erin?
xattr -p com.apple.quarantine /Applications/BonzaiWork.app
xattr -p com.apple.quarantine /Applications/BonzaiWork.app/Contents/Resources/git/bin/git
```

```bash
# 5. Vóór proef 3: hoe lang duurt één volledige controle van de bundel?
time codesign --verify --deep --strict /Applications/BonzaiWork.app
spctl --assess --type execute -vv /Applications/BonzaiWork.app
```

```bash
# 6. Draait er beveiligingssoftware die processtarts goedkeurt?
systemextensionsctl list
```

Zo lees je het:

- **Alleen de BonzaiWork-kopie is traag en proef 3 lost het op:** de quarantainevlag is de oorzaak. Start
  BonzaiWork opnieuw; het hoort in ongeveer 10 seconden open te zijn. Duurt proef 5 ook ongeveer 10
  seconden, dan betaalt elk gestart programma kennelijk één volledige controle van de bundel. De
  blijvende oplossing zit dan in hoe de build verspreid wordt (3.1).
- **Alleen de BonzaiWork-kopie is traag en proef 3 helpt niet:** het log van proef 2 noemt de controle
  die wacht; proef 6 laat zien of er beveiligingssoftware tussen zit.
- **`/usr/bin/git` is ook traag:** de Mac zelf. Schijfruimte vrijmaken, herstarten, opnieuw meten.

Daarna opnieuw de opstarttijd meten, zonder verdere wijziging. Als de M1 Pro dan rond de 12 seconden zit
(zoals de M5 Max), dan is het doel met fase 1 (één start) binnen bereik.

Wat de logs nog niet laten zien, en fase 1 toevoegt: de duur van elke hook en elk brein apart, het aantal
gestarte programma's, het moment waarop engine v2 klaar is, en de mijlpalen in de UI.

## 5. Verbeterpunten

Geen van deze punten verandert wat de gebruiker kan of ziet, behalve dat het sneller gaat; ze hoeven dus
niet achter een schakelaar. De uitzondering is 2.4 (scherm uit de vorige keer), dat wel zichtbaar ander
gedrag is.

### Fase 1: één start, niets houdt hem tegen, en minder programma's starten

Alles in eigen code (`apps/bonzaiwork`, `packages/bonzaiwork-*`), geen upstream-patch.

| # | Wat | Waar | Lost op |
|---|---|---|---|
| 1.1 | De UI haakt aan bij de lopende start (`runtimeBootstrap`) en wacht op het resultaat. Alleen als main niets startte (geen project) vraagt hij zelf een start aan. Met een tijdslimiet en een foutscherm met "Opnieuw proberen" in plaats van een eeuwig skelet. | `apps/bonzaiwork/src/backend/live/index.ts`, `desktop.ts` | B1 |
| 1.2 | `start()` van de hooks keert terug zodra het goedkope werk klaar is (bestanden laden, MCP-ingang en instructies registreren). Modellen ophalen en breinen openen lopen daarna op de achtergrond; hun routes wachten al via `whenStarted`. | `packages/bonzaiwork-server-hooks`, `-litellm`, `-brains` | B2 |
| 1.3 | Modellen ophalen krijgt een limiet (voorstel: 5 s bij de start, daarna opnieuw op de achtergrond). De laatste geslaagde lijst wordt bewaard en bij de start meteen gebruikt, zodat de engine met de juiste provider start en niet herladen hoeft te worden. | `packages/bonzaiwork-litellm` | B3 |
| 1.4 | Breinen openen tegelijk, met een maximum (voorstel: 4). `sparse-checkout set` alleen als de lijst veranderd is. Een korte limiet per commando bij het openen (voorstel: 10 s), met de status "nog niet gecontroleerd" in plaats van wachten. | `packages/bonzaiwork-brains/src/server-hooks.ts`, `sync.ts` | B4 |
| 1.5 | De hooks krijgen een `stop`, en een nieuwe start ruimt de vorige set op. Na 1.1 komt een tweede start alleen nog voor bij een echte herstart, maar dan mag er geen oude set blijven draaien. | `apps/server/src/downstream-hooks.ts` (bestaande patch), alle `bonzaiwork-*`-hooks | B1, risico |
| 1.6 | Meetpunten: duur per hook en per brein in het serverlog, het aantal gestarte programma's, het moment "engine v2 klaar", en de UI-mijlpalen. Ze komen mee in "Feedback sturen". | hooks, `apps/bonzaiwork/src/main.tsx` | meten |
| 1.7 | Een brein dat niet veranderd is, opent zonder git. Het brein onthoudt bij welke stand (`HEAD` en de gedeelde tak) het voor het laatst is nagelopen; staan die nog zo, dan gelden de vorige uitkomst en status. De stand zelf is uit de bestanden in `.git` te lezen, zonder programma te starten. Alleen een veranderd brein doorloopt de volledige controle. Ontwerp nog te maken: de controle op `.git/config` en vertrouwen moet even streng blijven. | `packages/bonzaiwork-brains/src/sync.ts` | B4: nu ± 5 aanroepen per project |
| 1.8 | De breinstatus komt uit het geheugen en wordt bijgewerkt na een beurt, een fetch of een actie, niet met git bij elke oproep van de UI (elke 10 s). Op een Mac met de vertraging kost elke aanroep 10 s en raakt de rij nooit leeg. | `packages/bonzaiwork-brains/src/sync.ts` | B7 |
| 1.9 | De versie van de engine wordt per build onthouden in plaats van bij elke start gevraagd, of zonder het hoofdproces stil te zetten. Dit is een upstream-bestand: een kleine patch of een upstream-PR. | `apps/server/src/selfhost-web.ts`, `embedded.ts` | B8: 10 s stilstand per start |

Verwacht effect, uitgerekend met de cijfers uit §0:

| Na | M5 Max | M1 Pro mét de vertraging | Waarom |
|---|---|---|---|
| nu | ± 8 s | ± 590 s | |
| 1.1 | ± 4,5 s | ± 305 s | de tweede serverstart (3,2 s en 285 s) vervalt |
| 1.2 en 1.4 | ± 3,5 s | ± 60 s | 263 s aan git staat niet meer in de weg; 20 s venster, 20 s modellen (1.3 haalt die weg), 21 s engines en versie |
| 1.3, 1.7, 1.9 | ± 3 s | ± 30 s | modellen uit de vorige keer, geen versiecontrole; over blijft 20 s tot het venster en 10 s voor de engines |

Die laatste 30 seconden zijn drie rondes van programma's die de app niet kan overslaan (de app zelf, de
hulpprocessen van het venster, de engines). Verder omlaag kan alleen door stap 0. De regels voor de M1 Pro
zijn een rekensom, geen meting.

**Ook na de start [VERIFIEER]:** op een Mac met de vertraging blijft de app traag in gebruik. De UI vraagt
elke 10 seconden de breinstatus op, en dat start twee tot drie git-programma's per brein (B7): bij 5
breinen is dat meer dan 100 seconden werk per ronde. Vóór en na elke beurt in een chat draait een reeks
git-aanroepen (ophalen, vastleggen, delen). 1.8 haalt het eerste weg; het tweede vraagt minder aanroepen
per beurt en is hier nog niet uitgewerkt.

### Fase 2: niet meer laten oplopen met het aantal projecten

Niet gemeten: de opname stopt bij het eerste scherm. De M5 Max doet er met 14 projecten ongeveer 4 seconden
over (12 s tot bruikbaar, 8 s tot het einde van de serverstarts). Meet dit na fase 1 opnieuw voordat je
hier tijd in steekt.

| # | Wat | Waar | Lost op |
|---|---|---|---|
| 2.1 | De server volgt alleen projecten waar iets loopt of net gestart is. `followSessions` opent een stream al vlak voor een beurt; de rest hoeft bij de start niet open. **[VERIFIEER]** of de engine één stream voor alle mappen kent; dan is dat de eenvoudigste vorm. | `apps/server/src/downstream-hooks.ts` | B5 |
| 2.2 | De UI haalt per project één keer op wat de vier hooks nu elk apart ophalen (sessielijst en lopende sessies), en deelt het via de cache. | `apps/bonzaiwork/src/backend/live/index.ts`, `queries.ts` | B5 |
| 2.3 | Bij de start alleen de projecten die in beeld zijn (vastgezet, recent, open tabbladen); de rest daarna, een paar tegelijk. Gearchiveerde projecten nooit. | idem, `use-listed-projects.ts` | B5, B6 |
| 2.4 | Het eerste scherm komt uit de vorige keer (projecten, recente sessies, status bewaard op het apparaat) en wordt daarna ververst. Zo staat er binnen 2 seconden een bruikbaar scherm, ook als de server nog start. Wat nog niet ververst is, mag niet als actueel gelden: geen acties op verouderde kaarten. | `apps/bonzaiwork/src/main.tsx`, `app.tsx` | B6, beleving |
| 2.5 | De projectenlijst wacht niet op het standaardmodel per project; dat komt per project na, alleen waar het nodig is. | `index.ts:669` | B6 |
| 2.6 | De taakindex onthoudt per bestand wat hij las en leest alleen opnieuw wat veranderd is (wijzigingstijd en grootte). Het interval gaat omhoog als het venster niet in beeld is. | `packages/bonzaiwork-today/src/scan.ts`, `service.ts` | B7 |

### Fase 3: platform

Deze punten vragen een besluit of een wijziging in upstream-bestanden (`PATCHES.md`).

| # | Wat | Voorwaarde |
|---|---|---|
| 3.1 | De build zo verspreiden dat een verse download de vertraging niet heeft. Wat dat is, hangt af van stap 0: een andere verpakking (bijvoorbeeld een ondertekend installatiepakket in plaats van een dmg of zip), een andere plek voor de losse programma's in de bundel, of een instructie voor testers. Elke collega die de app met een browser downloadt, krijgt de vlag. | Stap 0 wijst de quarantainevlag aan |
| 3.2 | Engine v1 niet starten in BonzaiWork. Vraagt een haak in upstream; kandidaat voor een upstream-PR. **[VERIFIEER]** of v2 zonder v1 start (engine-pool, auto-upgrade). Scheelt één programma per start: 0,3 s op de M5 Max, tot 10 s met de vertraging. | Na fase 1, als de vertraging niet weg te krijgen is |
| 3.3 | Vervalt: certificaten lezen kost 0,33 s. | |
| 3.4 | De server meldt zijn adres zodra de listener staat, niet pas na de engines. De UI heeft voor het eerste scherm geen engine nodig. | na fase 1 nog niet onder de 10 s |
| 3.5 | Eigen map voor de app-gegevens, los van OpenWork (hoort bij O4). | Geen reden vanuit de opstarttijd: H5 is niet gezien |

### Fase 4: zorgen dat het zo blijft

- Een opstarttest in de CI: de verpakte app (`smoke-packaged.mjs`) met een profiel van 30 projecten en 10
  breinen, meet de tijd tot het eerste scherm en tot de eerste sessielijst, en faalt boven een grens.
- Dezelfde test controleert dat `server.start` precies één keer in `desktop-startup.log` staat.
- Een vaste regel in de kennisbank: niets in `start()` van een hook wacht op netwerk of op een
  kindproces.

## 6. Tijdsbudget voor 10 seconden op de M1 Pro

Dit budget geldt alleen als stap 0 de vertraging per proces wegneemt. Het uitgangspunt is de M5 Max na
fase 1 (ongeveer 3 tot 4 seconden tot de server er is, en ongeveer 4 seconden voor het eerste scherm met
14 projecten), met ruimte omdat de M1 Pro per kern ongeveer half zo snel is.

| Tot | Budget | Nodig |
|---|---|---|
| Venster met het skelet | 1 s | stap 0 |
| Server bereikbaar, echte projectenlijst | 5 s | stap 0, 1.1, 1.2, 1.3 |
| Engine v2 klaar, sessies van de projecten in beeld | 8 s | 1.2, eventueel 2.1 en 2.3 |
| Composer bruikbaar in het startproject | 10 s | eventueel 2.2 en 2.3 |
| Breinen nagelopen, taken, overige projecten | daarna, op de achtergrond | 1.4, 1.7, 1.8, 2.6 |

Blijft de vertraging, dan is de ondergrens ongeveer 30 seconden (§5, fase 1).

## 7. Open vragen

1. Wat veroorzaakt de vertraging per proces (stap 0, §4)?
2. Als het de quarantainevlag is: hoe krijgen testers de build voortaan (3.1)?
3. Is de app op de M1 Pro ook ná het opstarten traag (beurten in een chat, breinstatus)? Zie de
   kanttekening onder fase 1.
4. Mag het eerste scherm uit de vorige keer komen (2.4), of moet alles wat in beeld staat actueel zijn?
5. Loopt een routine nu weleens twee keer, of verdwijnt een wijziging aan een routine (B1, bijkomend
   risico)? De "MCP sync failed"-fouten laten zien dat de dubbele start bijwerkingen heeft.

## 8. Volgorde

1. Stap 0 op de M1 Pro (vijf minuten), en 1.1 bouwen. Die twee staan los van elkaar; 1.1 halveert de
   start op elke Mac.
2. Opnieuw meten op de M1 Pro. Zit hij rond de 6 seconden tot de server er is, dan is het doel in zicht en
   bepaalt een meting van het eerste scherm of fase 2 nodig is.
3. 1.2, 1.4, 1.5 en 1.6: de breinen uit het wachtpad. Dit beschermt elke Mac waar een programma traag
   start, ook als stap 0 voor deze ene Mac al een oplossing gaf.
4. 1.7, 1.8, 1.9 en 1.3: minder programma's starten.
5. 3.1 zodra stap 0 de oorzaak heeft aangewezen.
6. Fase 2 alleen waar een nieuwe meting het aanwijst. Fase 4 zodra fase 1 staat.
