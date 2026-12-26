# De desktop-app: starten, bouwen en verpakken: plan zoals gebouwd

Hoe het eigen begin van de app, de bouwinstellingen, de verpakking, de iconen, de meegeleverde git, de brug en de smoketest
gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `US-…`, `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…`
en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Linux wordt in de CI verpakt en gestart; macOS is op 4 december 2026 met de hand bekeken; Windows is nooit gebouwd of gedraaid. Ondertekenen, een versienummer per release en een updatekanaal zijn niet gebouwd |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`referentie.md`](../../referentie.md) (§6, werkstroom A), [`README.md`](../../README.md) ("Afwijkingen van de referentie", "Bevindingen voor werkstroom C", "Bouwinstellingen", "Ontwikkelen"), [`project-breinen-plan.md`](../../project-breinen-plan.md) §3.1 en [`project-breinen-fase0.md`](../../project-breinen-fase0.md) §1 (git), [`release-switch.md`](../teamkennis/release-switch.md), [`windows.md`](../../windows.md) |
| **Architectuur in de kennisbank** | [`upstream-laag`](../../kennisbank/knowledge/architectuur/upstream-laag.md), [`release-stroom`](../../kennisbank/knowledge/architectuur/release-stroom.md), [`engine-v2`](../../kennisbank/knowledge/architectuur/engine-v2.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `bw/` | `apps/bonzaiwork/` (de app: schermen, entry, scripts) |
  | `app/` | `apps/bonzaiwork/src/` |
  | `entry` | `apps/bonzaiwork/desktop-main/main.ts` |
  | `desk/` | `apps/desktop/` (de schil van OpenWork; upstream) |
  | `schil/` | `apps/desktop/electron/` (het hoofdproces en de preload; upstream) |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/src/` |
  | `<userData>` | De gebruikersmap van de app: `<appData>/com.differentai.openwork` |
  | `<state>` | `BONZAIWORK_STATE_DIR`; in de app `<userData>/bonzaiwork`, anders `~/.bonzaiwork` |
  | `<resources>` | De map `resources` van de verpakte app (`process.resourcesPath`) |
  | `<asar>` | `<resources>/app.asar`, het archief met de code van het hoofdproces |

- "De entry" is wat [spec.md](spec.md) "het eigen begin" noemt (`desktop-main/main.ts`). "De engine" is OpenCode v2 en "de oude
  engine" is OpenCode v1, die nog meedraait.
- "Upstream" is OpenWork. Een bestand van upstream dat hier staat, is het koppelvlak: BonzaiWork gebruikt het, maar bouwt het
  niet.
- "Afgeleid" betekent: het volgt uit de code, maar niemand zag het in een draaiende app of build.
- Dit onderwerp heeft geen eigen routes en geen hulpmiddelen van de AI (§7.7).

## 1. Samenvatting

Er zijn drie stukken: wat er draait als de app start, wat er draait als iemand een build maakt, en wat de build toetst.

- **De start.** `entry` is het `main`-bestand van de verpakte app. Het leest `build-config.json` naast zich, vult
  `process.env`, zet twee voorwerpen klaar op `globalThis` (de sleutelopslag en de bron voor meldingen) en importeert dan
  `schil/main.mjs`. Daarna draait er in het hoofdproces geen eigen code meer buiten die twee voorwerpen, één luisteraar op
  `ready` en de bundel met server-hooks, die de server van OpenWork zelf laadt.
- **De brug.** De schermen praten met de schil via `window.__OPENWORK_ELECTRON__`. `app/backend/live/desktop.ts` is de enige
  plek die opdrachten van de schil aanroept, op één na: de naam van de app (`app/lib/native-app-name.ts`).
- **De bouw.** `bw/scripts/package.mjs` roept zes stappen na elkaar aan. De eigen stappen zijn: instellingen laden
  (`build-env.mjs`), de schermen (Vite), git (`scripts/bonzaiwork/fetch-git.mjs`), entry en hooks bundelen
  (`build-electron-entry.mjs`) en verpakken met `desk/electron-builder.bonzaiwork.mjs`.
- **De iconen** maakt `bw/scripts/make-icons.mjs` los van de bouw; de uitvoer staat in git.
- **De toets** is `bw/scripts/smoke-packaged.mjs`: hij start de verpakte Linux-app en gebruikt hem.

In upstream zijn voor dit onderwerp twee bestanden gewijzigd: `schil/updater.mjs` en `schil/app-menu.mjs`.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | De entry is TypeScript, gebundeld naar één ES-module en gedraaid in het hoofdproces van Electron. De scripts zijn gewone `.mjs` voor Node |
| Node | `>=24.22.1 <25` (`bw/package.json`). `build-electron-entry.mjs` importeert `.ts`-bestanden rechtstreeks; Node 24 haalt de typen weg |
| Bundelaar | `bun build` voor entry en hooks; de CI gebruikt bun 1.3.13. De sjablonen en onderdelen worden als tekst geïmporteerd (`with { type: "text" }`) en zitten zo in de bundel |
| Schermen | Vite `^6.4.4`, React, Tailwind (`@tailwindcss/vite`), doel `es2022`. `base: "./"`: relatieve paden, omdat de schil `index.html` vanaf `file://` laadt (`FR-070`). Alle instellingen staan in §7.9 |
| Electron | `^43.8.1` in `desk/package.json`; `bw/package.json` heeft `^43.7.5`, alleen voor de typen |
| Verpakker | electron-builder `^26.18.0`, plus `yaml` om de configuratie van upstream te lezen |
| Git | dugite-native `v2.56.0-2` (git 2.56.0), het losse archief, niet het npm-pakket `dugite` |
| Iconen en smoketest | `playwright-core` 1.63.0: voor de iconen met een eigen Chromium, voor de smoketest alleen als besturing van de app |
| Pakketbeheer | pnpm 11.4.0 in de CI |
| Opslag | Bestanden (§5). Geen eigen database in dit onderwerp |
| Engine | OpenCode v2 (en v1, die meedraait); de bouw van upstream haalt de binaries op |
| Testen | `node:test` voor de bouwinstellingen, Vitest `^5.0.5` voor de app (standaard in `node`, met `happy-dom` 21.0.4 per bestand), `bun test` voor de pakketten, de smoketest onder `xvfb-run` |
| Platformen | macOS, Windows, Linux, elk x64 en arm64. Alleen Linux x64 wordt automatisch getest |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md).

| Eis | Hoe dit onderwerp eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Git, de engine en de server zitten in de app | SSH komt van het systeem |
| **E2** Eigen UI | De builder-config vervangt `../app/dist` door `../bonzaiwork/dist`. De app importeert niets uit `apps/app` | Upstreams schermen worden wel gebouwd, maar niet meegeleverd (`BG-16`) |
| **E3** Upstream blijft mergebaar | De entry importeert `schil/main.mjs` ongewijzigd. De builder-config leest die van upstream en is een nieuw bestand in een eigen pad | Twee gewijzigde bestanden, in `PATCHES.md` ([upstream-fork](../upstream-fork/spec.md)) |
| **E4** LiteLLM is de enige provider | De entry zet de gehoste en gratis modellen uit en geeft het adres van LiteLLM door | Het afdwingen staat bij [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E5** Keys in de sleutelhanger | `SafeStorageKeyStore` versleutelt met `safeStorage`. De build bevat geen key | Hangt aan de naam van de app (§11, keuze 3) |
| **E6** Geen verkeer naar de OpenWork-cloud | Updater uit, geen catalogus, `publish: null`, en een smoketest met een proxy die alles opschrijft | De proxy ziet de engine niet (`BG-04`). Zet bij het bouwen geen `OPENWORK_DESKTOP_SENTRY_DSN`: dan bakt upstream een adres voor foutmeldingen in |
| **E7** Geen code uit `/ee` | Geen script of entry importeert eruit | Geen controle gevonden |
| Gouden regel: importeren, niet aanpassen | Eerst een omgevingsvariabele, dan een hook, dan een patch. Voor de updater was een patch nodig: er was geen variabele | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | De twee patches hangen aan `OPENWORK_DISABLE_UPDATER` | De entry zet die altijd op `1`; zonder nieuwe build is dat niet te veranderen |

## 4. Architectuur

### 4.1 De draaiende app

```
Electron
 └─ entry  (<asar>/bonzaiwork/main.mjs)
     ├─ leest  build-config.json
     ├─ zet    process.env
     ├─ zet op globalThis
     │    Symbol.for("bonzaiwork.keyStore")          SafeStorageKeyStore
     │    Symbol.for("bonzaiwork.diagnosticsSource") ElectronDiagnosticsSource
     └─ import schil/main.mjs  (<asar>/electron/main.mjs)
          ├─ venster ── laadt <resources>/app-dist/index.html  (schermen van BonzaiWork)
          │               │
          │               └─ window.__OPENWORK_ELECTRON__  (preload van upstream)
          │                     invokeDesktop(opdracht, …) · shell.openExternal(url) · meta.platform
          └─ server van OpenWork, in hetzelfde proces, op 127.0.0.1
                └─ import OPENWORK_SERVER_HOOKS  (<asar>/bonzaiwork/server-hooks.js)
                     ├─ haalt sleutelopslag en meldingenbron van globalThis
                     ├─ git: BONZAIWORK_GIT_DIRECTORY  (<resources>/git)
                     └─ engineHistoryDatabase → <state>/opencode/opencode.db
```

Entry en hooks zijn twee losse bundels. Een gewone variabele in een gedeeld pakket bestaat dan twee keer. Daarom loopt het
overdragen via `globalThis` met `Symbol.for`, dat in beide bundels hetzelfde symbool geeft (afgeleid uit de opzet).

### 4.2 De bouw

```
~/.config/bonzaiwork/build.env ─► build-env.mjs ─► process.env
                                                      │
package.mjs ──────────────────────────────────────────┤
  1 desk/scripts/electron-build.mjs    server, engine, runtime-modules (upstream)
  2 vite build                         ─► bw/dist/
  3 scripts/bonzaiwork/fetch-git.mjs   ─► bw/resources/git/
  4 build-electron-entry.mjs           ─► bw/dist-electron/{main.mjs, server-hooks.js, build-config.json}
  5 electron-builder
      desk/electron-builder.bonzaiwork.mjs
        leest desk/electron-builder.yml → electron-builder.base.yml
        plus bw/dist, bw/dist-electron, bw/resources/git, bw/resources/icons
                                       ─► desk/dist-electron/bonzaiwork/

make-icons.mjs  (los, met de hand)     favicon.svg + styles.css ─► bw/resources/icons/  (in git)
smoke-packaged.mjs  (los, na stap 5)   start linux-unpacked/bonzaiwork
```

### 4.3 De indeling van de verpakte app

| Pad | Inhoud | Van |
|---|---|---|
| `<asar>/package.json` | `main: bonzaiwork/main.mjs`, `name: bonzaiwork`, `productName: Bonzai`, `desktopName: nl.bonzaiwork.desktop` | builder-config (`extraMetadata`) |
| `<asar>/bonzaiwork/main.mjs`, `server-hooks.js`, `build-config.json` | De entry, de hooks, de ingebakken instellingen | BonzaiWork |
| `<asar>/electron/` | Het hoofdproces en de preload | upstream |
| `<asar>/server/`, `<asar>/node_modules/` | De server en zijn modules | upstream |
| `<resources>/app-dist/` | De schermen | BonzaiWork |
| `<resources>/git/` | De uitgedunde git | BonzaiWork |
| `<resources>/icons/` | `linux/<n>x<n>.png` (Linux) of `icon.png` (Windows) | BonzaiWork |
| `<resources>/sidecars/` | De engine-binaries, v1 en v2 | upstream |
| `<resources>/helpers/` | Hulpprogramma's voor dicteren en computer use (macOS, Windows) | upstream |
| `<resources>/openwork-sentry.json`, `opencode-plugins/`, `openwork-docs/` | Instelling voor foutmeldingen (`dsn: null`), plugins, documentatie van OpenWork | upstream |

## 5. Opslag en schijfindeling

### 5.1 Bij het bouwen

| Pad | Inhoud | Wie schrijft | In git |
|---|---|---|---|
| `~/.config/bonzaiwork/build.env` | De bouwinstellingen (§5.3). Rechten 600 | De bouwer, met de hand | Nee, staat buiten de repository |
| `bw/build.env.example` | Het voorbeeld | – | Ja |
| `bw/dist/` | De gebouwde schermen | Vite | Nee |
| `bw/dist-electron/main.mjs`, `server-hooks.js` | De bundels | `build-electron-entry.mjs` | Nee |
| `bw/dist-electron/build-config.json` | De ingebakken instellingen (§5.4) | `build-electron-entry.mjs` | Nee |
| `bw/dist-electron/smoke-chat.png`, `smoke-feedback.png`, `smoke-failure.png` | Schermafdrukken van de smoketest | `smoke-packaged.mjs` | Nee; weg bij de volgende bouw |
| `bw/resources/.cache/<archief>` | Het gedownloade archief van git; tijdens het ophalen `<archief>.partial` | `fetch-git.mjs` | Nee |
| `bw/resources/git/` | De uitgedunde git, met `bonzaiwork-git.json` (§5.5) | `fetch-git.mjs` | Nee |
| `bw/resources/icons/` | De iconen (§5.6) | `make-icons.mjs` | Ja |
| `desk/dist-electron/bonzaiwork/` | De uitgepakte app en de installers | electron-builder | Nee |

`bw/.gitignore` negeert `dist-electron/`, `resources/git/`, `resources/.cache/` en, als vangnet, `build.env`.

### 5.2 Bij het draaien

| Pad | Inhoud | Wie schrijft |
|---|---|---|
| `<userData>/bonzaiwork/` | De datamap `<state>`. Wat erin staat, hoort bij de onderwerpen die het schrijven | De hooks |
| `<userData>/bonzaiwork/litellm-keys.json` | De versleutelde keys (§5.7) | `SafeStorageKeyStore` |
| `<state>/opencode/opencode.db` | De sessies van de engine. De map krijgt rechten `0700` en wordt vooraf gemaakt, het bestand maakt de engine | `prepareEngineHistoryDatabase` in `hooks/engine-history.ts` |
| `<userData>/logs/openwork-server.log` | De serverlog, tenzij `OPENWORK_SERVER_LOG_FILE` een ander pad noemt | upstream |
| `<userData>/logs/desktop-startup.log` | De startlog | upstream |
| `<userData>/openwork-server-tokens.json`, `openwork-server-state.json` | Tokens en toestand van de server | upstream |
| `<userData>/window-state.json` | `{ version: 1, bounds: { x, y, width, height }, maximized }`: maat en plek van het venster, gedeeld met OpenWork. Een andere `version` of onbruikbare `bounds` telt als niets bewaard. Geschreven via een tijdelijk bestand (`.tmp`) | upstream (`schil/window-state.mjs`) |
| `~/.config/openwork/desktop-bootstrap.json` | Instellingen van de schil, gedeeld met OpenWork | upstream |
| `~/OpenWork Chat` | De eerste werkmap van upstream; de app verbergt hem (`isUpstreamStarter` in `app/backend/live/index.ts`) | upstream |

Let op: `SafeStorageKeyStore.file` gebruikt altijd `<userData>/bonzaiwork`, niet `BONZAIWORK_STATE_DIR`. Wijst iemand die
variabele elders heen, dan verhuist de rest van de datamap wel, maar de keys niet (`RG-18`).

### 5.3 `build.env`

Het `.env`-formaat van Node (`parseEnv` uit `node:util`). Alleen namen met `BONZAIWORK_`.

```
# commentaar
BONZAIWORK_LITELLM_BASE_URL=https://litellm.example.test
BONZAIWORK_KEY_MODE=user
BONZAIWORK_DEFAULT_MODEL=model-a
BONZAIWORK_PREFERRED_MODELS=model-a,model-b
BONZAIWORK_SUGGESTED_CONNECTIONS='[
  { "name": "tickets", "label": "Tickets", "url": "https://mcp.example.test/tickets/mcp" },
  { "name": "wiki", "label": "Wiki", "url": "https://mcp.example.test/wiki/mcp" }
]'
```

In het voorbeeldbestand staan `BONZAIWORK_LITELLM_BASE_URL` en `BONZAIWORK_SUGGESTED_CONNECTIONS` aan en de andere drie als
commentaar.

### 5.4 `build-config.json`

```json
{
  "litellmBaseUrl": "https://litellm.example.test",
  "defaultModel": null,
  "keyMode": "user",
  "preferredModels": ["model-a", "model-b"],
  "suggestedConnections": [
    { "name": "tickets", "label": "Tickets", "url": "https://mcp.example.test/tickets/mcp" }
  ]
}
```

| Veld | Type | Bij het bouwen | Bij het lezen (`readBakedSettings` in `entry`) |
|---|---|---|---|
| `litellmBaseUrl` | tekst | Verplicht, zonder slot-slash en zonder `/v1` | Leeg of geen tekst: fout, de app start niet |
| `defaultModel` | tekst of `null` | `null` als er niets gezet is | Leeg of geen tekst: `null` |
| `keyMode` | `"user"` of `"workspace"` | Gecontroleerd | Alles behalve `"workspace"` wordt `"user"` |
| `preferredModels` | lijst van teksten | Altijd een lijst; niet gezet geeft de ingebouwde lijst | Geen lijst: `null` (een oudere build), en dan houdt de server de ingebouwde lijst. Wat geen tekst is, valt weg |
| `suggestedConnections` | lijst van `{ name, label, url }` | Altijd een lijst, mag leeg zijn | Leeg of geen lijst: `null`, geen voorstellen |

Het bestand bevat geen key. Het wordt geschreven met twee spaties inspringing en een regeleinde aan het eind.

### 5.5 `bonzaiwork-git.json`

```json
{
  "source": "https://github.com/desktop/dugite-native/releases/download/v2.56.0-2/dugite-native-v2.56.0-a44aeca-ubuntu-x64.tar.gz",
  "sha256": "1efd8ce0516b670b6b6d0f49ecaf395ceb8cf7fff3f5857259763d97a1238df9",
  "target": "linux-x64",
  "https": false
}
```

`package.mjs` leest alleen `target` (en `source` voor de melding). De app zelf leest dit bestand niet. Het veld `https` leest niets;
`sha256` evenmin (`BG-17`).

### 5.6 De iconen

| Bestand | Inhoud | Waarvoor |
|---|---|---|
| `icon.svg` | De tekening op 1024 px, met in een commentaar de sha256 van de SVG van alle maten samen | De koppeling met de bron |
| `icon.icns` | Tien ingangen, in deze volgorde: `ic04` (16, ARGB), `ic05` (32, ARGB), `ic11` (32), `ic12` (64), `ic07` (128), `ic13` (256), `ic08` (256), `ic14` (512), `ic09` (512), `ic10` (1024) | macOS |
| `icon.ico` | 16, 24, 32, 48, 64, 128, 256; elk een PNG van 32 bits | Windows |
| `icon.png` | 512 px | Windows bij het draaien: venster, meldingen, snelkoppeling |
| `linux/<n>x<n>.png` | 16, 24, 32, 48, 64, 96, 128, 256, 512 | Linux |

De tekening, met de constanten in `make-icons.mjs`:

| Onderdeel | Constante | Waarde | Waarom |
|---|---|---|---|
| Doek | `CANVAS` | 1024 bij 1024 | – |
| Vlak | `BODY` | 824 px, op (100, 100) | Het raster van Apple voor macOS; het icoon van upstream heeft hetzelfde vlak |
| Hoeken | `CORNER` | Elke hoek is een kwart superellips met exponent 3,25, over 283,4/824 van het vlak, getekend in 48 stappen | Dicht bij Apples doorlopende hoek met een straal van 185,4 px (22,5% van het vlak). Schaalt mee met het vlak |
| Schaduw | `SHADOW` | 10 omlaag, vervaging 12 (`stdDeviation`), zwart met dekking 0,28 | – |
| Bonsai | `GLYPH_DY` | De groep `<g fill="#ffffff">` uit `favicon.svg` (raster van 32 eenheden) vult het vlak zoals hij de favicon vult, en gaat 0,55 eenheid omhoog | In de favicon staat hij 0,75 eenheid te laag; zo staat hij optisch in het midden |
| Kleur | `readPrimary` | `--primary` uit het eerste `:root`-blok van `styles.css`; `var()` wordt gevolgd, hoogstens vijf keer opzoeken. De uitkomst moet `#rrggbb` zijn | Eén bron voor de kleur |
| Kleine maten | `SMALL` | 16 px: rand van 1 px, witte omtrek van 1,1 eenheid; 24 px: 2 px en 0,7; 32 px: 3 px en 0,5. De rand is in pixels van die maat, de omtrek in eenheden van de favicon | De stam is 1 eenheid breed en daar smaller dan een pixel. De rand valt op hele pixels |

Een punt van een hoek ligt, voor een hoek θ van 0 tot 90 graden, op `(L × (1 − cos(θ)^(2/n)), L × (1 − sin(θ)^(2/n)))` vanaf de
hoek van het vlak, met `L` = 283,4/824 van het vlak en `n` = 3,25.

Elke maat is een eigen schermafdruk van de SVG in Chromium zonder venster, met een doorzichtige achtergrond en
`--force-color-profile=srgb`: het schermprofiel van de maker mag niet meetellen. Een PNG is 8 bits RGBA zonder interlacing.

Het script schrijft `icns` en `ico` zelf. Een `icns` is de tekst `icns`, de totale lengte (32 bits, big-endian) en per ingang het
type, de lengte met de kop van 8 bytes erbij, en de inhoud. De inhoud is PNG, behalve bij `ic04` en `ic05`: daar is het de tekst
`ARGB` en dan de vlakken A, R, G en B, elk apart in de RLE van icns (n < 128: neem de volgende n + 1 bytes over; n ≥ 128: herhaal de
volgende byte n − 125 keer), met kleuren die niet met de dekking vermenigvuldigd zijn. In de `ico` staat 256 px als maat 0.

### 5.7 `litellm-keys.json`

```json
{ "user": "<base64>", "workspace:<id>": "<base64>" }
```

De sleutels van het object komen uit `scopeKey` in `packages/bonzaiwork-litellm/src/keys.ts`. De waarde is
`safeStorage.encryptString(key)` in base64. Bestand `0600`, map `0700`. Betekenis en gebruik staan in
[litellm-en-keys](../litellm-en-keys/spec.md).

## 6. Levensloop

### 6.1 De entry, stap voor stap

Alles staat op het hoogste niveau van `entry`, in deze volgorde:

1. `readBakedSettings()` leest en controleert `build-config.json`. Zonder adres: fout
   "build-config.json has no litellmBaseUrl.", en de app start niet.
2. Het maakt `environment`: `SERVER_ENVIRONMENT_DEFAULTS` uit `policy/index.ts`, dan de waarden uit de build, dan
   `OPENWORK_SERVER_HOOKS` (de bestands-URL van `server-hooks.js` naast de entry), en `BONZAIWORK_GIT_DIRECTORY` als
   `<resources>/git` bestaat. De hele lijst staat in §10.2.
3. Per naam: `process.env[naam] = process.env[naam]?.trim() || waarde`. Een gezette, niet-lege waarde wint.
4. `app.once("ready", …)` zet `BONZAIWORK_STATE_DIR` op de bestaande waarde of op `<userData>/bonzaiwork`. Deze luisteraar is
   eerder geregistreerd dan alles van upstream en loopt dus vóórdat de server start.
5. Zonder voorwaarde: `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE = "false"` en `OPENWORK_DISABLE_UPDATER = "1"`.
6. `registerKeyStore(new SafeStorageKeyStore())` en `registerDiagnosticsSource(new ElectronDiagnosticsSource())`.
7. Het zoekt `main.mjs` van upstream: eerst `../electron/main.mjs` (verpakt), dan `../../desktop/electron/main.mjs`
   (ontwikkeling). Geen van beide: fout "The OpenWork desktop shell (electron/main.mjs) was not found."
8. `await import(…)` van dat bestand.

Twee verboden vóór stap 8, uit het commentaar in `entry`: verander de naam van de app niet, en wacht niet op ander werk. Electron legt
de naam van het sleutelhanger-item vast aan het eind van het laden.

### 6.2 Wat upstream daarna doet

| Moment | Wat er gebeurt in `schil/main.mjs` |
|---|---|
| Tijdens het laden | Kiest de poort voor ontwikkelaars, zet de naam "OpenWork", meldt `openwork://` aan (verpakt, niet als AppImage), zet `userData`, opent de startlog |
| Eén exemplaar | `app.requestSingleInstanceLock()`. Een tweede start sluit zichzelf; het eerste exemplaar toont zijn venster |
| `ready` | Eerst de luisteraar van `entry` (de datamap), dan `whenReady` van upstream: certificaten, de naam nog eens, de eerste werkmap, het venster en de server |
| Engine aanwijzen | Vlak vóór de server laadt, zoekt `bundledEngineEnv` in `schil/runtime.mjs` de bestanden `opencode` en `opencode2` (op Windows met `.exe`; ook met het doel in de naam, zoals `opencode2-x86_64-unknown-linux-gnu`) in `resources/sidecars` van de schil, dan `<resources>/sidecars`, dan `sidecars` naast het programma. De gevonden paden komen in `OPENWORK_OPENCODE_BIN` en `OPENWORK_OPENCODE2_BIN`, over een bestaande waarde heen (`FR-073`); voor v1 gaat een pad voor dat de schil zelf gekozen heeft. In een verpakte app is een ontbrekend bestand een fout: `Missing packaged engine <naam>. Checked: …`, en de server start niet. In ontwikkeling blijft de variabele dan zoals hij was; is `OPENWORK_OPENCODE2_BIN` leeg, dan zoekt de server `opencode2` op PATH en downloadt hij hem anders ([engine-en-toegang](../engine-en-toegang/plan.md)) |
| Server | Draait in hetzelfde proces op `127.0.0.1` en laadt `OPENWORK_SERVER_HOOKS`. Lukt dat laden niet, dan start de server niet |
| Updater | `registerUpdaterIpc` stopt bij precies `OPENWORK_DISABLE_UPDATER === "1"` vóór elke registratie, ook die van de herstelopdrachten. Hij geeft `{ ensureAutoUpdater: async () => null, holdInstallForSessionEnd: () => {} }` terug: het hoofdproces haalt die twee uit het resultaat en roept ze aan, dus een kale `return` breekt de start |
| Menu | `app-menu.mjs` laat bij dezelfde waarde de lijst `updateItems` leeg. "Check for Updates..." verdwijnt dan uit het app-menu (macOS) en, met de streep eronder, uit Help (Windows en Linux) |
| Venster sluiten | `window-all-closed` roept `app.quit()` alleen buiten macOS aan. Op macOS draait het proces door; `activate` maakt of toont het venster weer (`FR-072`) |
| Afsluiten | `before-quit` gaat via `createQuitSequencer` (`schil/quit-sequence.mjs`). Die houdt het afsluiten tegen, toont "Stopping OpenWork services" in het venster en stopt tegelijk de server met zijn engine (`disposeRuntimeBeforeQuit`), `uiControlServer` en `computerControl`. Klaar, mislukt of na `stopDeadlineMs`: opnieuw `app.quit()`, altijd in een nieuwe taak en nooit vanuit `before-quit` zelf, want dan blijft op macOS een proces zonder venster over (commentaar in `quit-sequence.mjs`). Komt `will-quit` daarna niet binnen `exitFailsafeMs`, dan `app.exit(0)` |

### 6.3 De schermen

`app/main.tsx`, op volgorde: fouten bijhouden (`watchErrors`), de naam zetten (`applyNativeAppName`), het thema toepassen en
volgen, de route volgen, de `QueryClient` maken, `createBackend()`, tekenen. Na het maken van de backend, gelukt of niet, zet hij
de naam nog een keer.

1. `index.html` toont vóór alle code al een skelet en past het thema toe uit `localStorage` (`bonzaiwork.theme`).
2. `wantsLive()` in `app/backend/select.ts`: is de brug er, dan live. Anders demo, of in een ontwikkelbuild live met
   `?server=` en `token=`.
3. `resolveConnection` in `app/backend/live/index.ts` vraagt `openworkServerInfo` aan de schil. Geen bruikbaar antwoord: één keer
   `openworkServerRestart` na de eerste poging; geeft dat meteen gegevens, dan is hij klaar. Anders steeds 500 ms wachten, tot 20
   pogingen.
4. Een verzoek dat 503 krijgt met `engine_v2_preview_not_running` of `starting`, is niet uitgevoerd. De app wacht dan tot de engine
   klaar is en probeert het opnieuw, hoogstens twee keer (`request` in `app/backend/live/http.ts`).
5. Daarna leest de app de status. De balk over de engine hoort bij [engine-en-toegang](../engine-en-toegang/spec.md).

| Fout | Wat de gebruiker ziet | Verder |
|---|---|---|
| Geen server na 20 pogingen | Kale tekst: "The local server is not reachable. Check that Bonzai is still running." | De app sluiten en openen (`BG-13`) |
| Server gevonden, status niet te lezen | "The local server is not responding" met de reden en de knop "Retry" | "Retry" vraagt de status opnieuw |
| Geen element `root` | Fout "Root element not found" | Kan alleen door een fout in `index.html` |

### 6.4 De naam op macOS

| Moment | Naam |
|---|---|
| Laden van upstream | OpenWork; hier legt Electron "OpenWork Safe Storage" vast |
| De schermen laden | Bonzai (eerste aanroep) |
| `whenReady` van upstream, als het venster eerder open was | OpenWork |
| De backend is klaar of mislukt | Bonzai (tweede aanroep) |

Het is een volgorde in tijd, geen garantie (`RG-07`). `applyNativeAppName` gooit nooit een fout.

### 6.5 Een build maken

`bw/scripts/package.mjs`. De stappen 3, 4, 6 en 7 melden `[bonzaiwork] <opdracht> <argumenten>`; het ophalen van git (stap 5) niet.
Faalt een stap, dan stopt het script met diens exitcode; voor git is er een uitweg (stap 5).

1. `applyBuildEnv()` (§7.2). Fout: exit 1.
2. Is `BONZAIWORK_LITELLM_BASE_URL` leeg: melding uit §7.8, exit 1. Alleen aanwezigheid; de geldigheid komt in stap 6 (`BG-14`).
3. `node scripts/electron-build.mjs [--server-built]` in `desk/`.
4. `pnpm --filter @bonzaiwork/app build`.
5. `node scripts/bonzaiwork/fetch-git.mjs [--target <BONZAIWORK_GIT_TARGET>]`. Mislukt dat, dan kijkt `package.mjs` naar
   `bonzaiwork-git.json`: is `target` het gevraagde doel, dan gaat die git mee met een waarschuwing; anders stopt de bouw. De
   versie en `https` vergelijkt hij niet (`BG-17`).
6. `node bw/scripts/build-electron-entry.mjs`: instellingen opnieuw laden, `readSettings`, `readSuggestions`, dan pas
   `dist-electron/` wissen, de twee bundels maken en `build-config.json` schrijven. De bundels, vanuit `bw/`:

   ```
   bun build desktop-main/main.ts --outfile dist-electron/main.mjs --target node --format esm --external=electron
   bun build ../../packages/bonzaiwork-server-hooks/src/server-hooks.ts --outfile dist-electron/server-hooks.js --target node --format esm
   ```

   In de entry blijft alleen `electron` extern (en wat bij Node hoort); alle andere code zit in de bundel. Beide moeten
   ES-modules zijn: de entry wacht op het hoogste niveau op `import()`.
7. `pnpm exec electron-builder --config electron-builder.bonzaiwork.mjs <argumenten>` in `desk/`.

### 6.6 Git ophalen

`scripts/bonzaiwork/fetch-git.mjs`:

1. Het doel bepalen en de regel uit `BUILDS` pakken.
2. Het archief: `--tarball`, anders `.cache/<archief>`, anders downloaden naar `.partial` en hernoemen.
3. sha256 vergelijken. Een archief uit de cache dat niet klopt, haalt hij één keer opnieuw op. `--tarball` niet.
4. De uitvoermap wissen, uitpakken met `tar -xzf`.
5. `prune`: door de hele boom, op naam, zonder symlinks te volgen (§7.5).
6. `bonzaiwork-git.json` schrijven.
7. Bestaat de binary, en geeft `git --version` antwoord als het doel deze machine is.
8. Een regel met doel, map, omvang (`du -sk`; zonder `du` een `?`) en het aantal verwijderde onderdelen.

Stap 6 staat vóór stap 7. Daardoor kan een zojuist afgekeurde git toch meegaan (`BG-03`).

### 6.7 De smoketest

1. Leest het adres uit `bw/dist-electron/build-config.json` en start daar een nagespeelde LiteLLM. Die kent één key: een andere
   geeft 401. `GET /v1/models` geeft `smoke-model`, `POST /v1/chat/completions` stuurt "Hallo van LiteLLM" als stroom (SSE) in
   drie stukken, een ander pad geeft 404.
2. Start een proxy die elke bestemming opschrijft en alles weigert met 502.
3. Maakt een leeg profiel: `HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `Downloads` en `user-dirs.dirs`.
4. Controleert vóór de start of git draait en of de iconen de eigen zijn.
5. Start de app met `--proxy-server` en `--no-sandbox`, en met de omgeving uit de tabel hieronder.
6. Verbindt via de poort voor ontwikkelaars, en loopt de rest van de controles van `FR-053` af. Elke controle drukt `ok` of `FAIL`
   af. De test vult het project `Smoke` en de key in, wacht tot de engine modellen van `litellm` aanbiedt, herlaadt de pagina,
   stuurt "Zeg hallo" en wacht op "Hallo van LiteLLM".
7. Leest de databases: de tabel `session_v2` heeft rijen in de `opencode.db` onder `bonzaiwork/opencode/`, en ontbreekt in de
   gedeelde `~/.local/share/opencode/opencode.db` (of dat bestand is er niet). De oude engine mag de gedeelde database wel openen.
8. Opent "Send feedback", controleert het beeld, en vraagt en bewaart een rapport via de routes van §7.7.
9. Eindigt met `outbound destinations (all refused): …` en `smoke passed` (exit 0) of `smoke failed: <n> check(s)` (exit 1). Loopt
   de test vast of blijft het antwoord uit, dan ook de laatste 4000 tekens van de log.

| Variabele voor de app | Waarde | Waarom |
|---|---|---|
| `HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME` | In het lege profiel | Niets van de bouwer telt mee |
| `HTTP_PROXY`, `HTTPS_PROXY` | De proxy van de test. Proxyvariabelen van de bouwer (ook in kleine letters, en `ALL_PROXY`) gaan er eerst uit | Alle verkeer van de server zien |
| `NODE_USE_ENV_PROXY` | `1` | Dan gebruikt Node de proxyvariabelen (afgeleid) |
| `NO_PROXY` | `127.0.0.1,localhost,::1` | De server en de nagespeelde LiteLLM rechtstreeks |
| `OPENWORK_ELECTRON_REMOTE_DEBUG_PORT` | Een willekeurige poort (§8) | De besturing |
| `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` | Leeg | De standaard van de vlag toetsen |
| `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | `true` | Als aanvaller: de entry moet dit overschrijven |
| `BONZAIWORK_PREFERRED_MODELS` | `smoke-model` | Het enige model dat er is |

De schermafdrukken: `smoke-failure.png` alleen als het antwoord uitblijft, `smoke-chat.png` na de beurt, `smoke-feedback.png` als de
feedbackdialoog open is. Loopt de test eerder vast, dan is er geen.

### 6.8 Installeren, vervangen, verwijderen

Er is geen code voor. De installer van het platform vervangt de app; de gegevens staan erbuiten (§5.2). Bij het verwijderen ruimt
BonzaiWork niets op.

## 7. Contracten

### 7.1 Opdrachten

| Opdracht | Argumenten | Exit |
|---|---|---|
| `node apps/bonzaiwork/scripts/package.mjs` | `--dir`, `--mac`, `--linux`, `--win` en alles wat electron-builder kent; `--server-built` gaat naar de bouw van upstream | 0, 1 of die van de stap |
| `pnpm --filter @bonzaiwork/app build:electron-entry` | – | 0, 1 of die van bun |
| `node scripts/bonzaiwork/fetch-git.mjs` | `--target <doel>`, `--out <map>`, `--tarball <bestand>`, `--keep-https` | 0 of 1 |
| `pnpm --filter @bonzaiwork/app icons` | – ; `make-icons.mjs --check` controleert zonder browser | 0 of 1 |
| `xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs` | – | 0 of 1 |
| `pnpm --filter @bonzaiwork/app dev` | `PORT` in de omgeving | – |

De schermen ontwikkelen tegen een echte server (`FR-068`), zonder desktop-app. De opdracht is samengesteld uit de README's en de
code en is voor deze specificatie niet gedraaid:

```
pnpm --filter @bonzaiwork/server-hooks build
BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4000 \
OPENWORK_SERVER_HOOKS=$PWD/packages/bonzaiwork-server-hooks/dist/server-hooks.js \
OPENWORK_TOKEN=dev OPENWORK_HOST_TOKEN=dev-host OPENWORK_DEV_MODE=1 \
OPENWORK_DISABLE_FREE_INFERENCE=1 OPENWORK_APPROVAL_MODE=auto \
  sh -c 'cd apps/server && bun --conditions=development src/cli.ts --workspace <map> --port 8787 --cors http://127.0.0.1:5183'
pnpm --filter @bonzaiwork/app dev
```

Open daarna `http://127.0.0.1:5183/?server=http://127.0.0.1:8787&token=dev&hostToken=dev-host`.

- Gebruik `127.0.0.1` en niet `localhost`: de server laat alleen het adres achter `--cors` toe.
- Zonder `OPENWORK_APPROVAL_MODE=auto` wacht elke schrijfactie 30 seconden op goedkeuring en mislukt ze met `write_denied`. De
  desktop-app heeft daar geen last van.
- Zonder entry staan de andere vaste waarden van `FR-017` er niet, en de datamap is `~/.bonzaiwork` (`FR-024`).

### 7.2 `build-env.mjs`

| Functie | In | Uit |
|---|---|---|
| `buildEnvPath(environment, home)` | Een omgeving; `home` is standaard de thuismap | Het pad van `BONZAIWORK_BUILD_ENV`; `null` als die leeg is; anders het gewone pad als het bestaat, of `null` |
| `loadBuildEnv(environment, home)` | Standaard `process.env` | `{ path, added }`: het pad en de toegevoegde namen, nooit waarden. Gooit een `Error` vóórdat er iets gezet is |
| `applyBuildEnv()` | – | Meldt de namen op stdout. Bij een fout: melding op stderr en exit 1 |

Rechten: buiten Windows is elk bit in `0o077` een fout. Een naam die in de omgeving bestaat, ook leeg, wint.

### 7.3 De instellingen keuren

Bouw en app gebruiken dezelfde functies: `readSettings` in `policy/index.ts` en `readSuggestions` in
`packages/bonzaiwork-connections/src/suggestions.ts`. De regels staan in `FR-009`, `FR-010` en `FR-011`. Verschil in strengheid:

| Situatie | Bouw | Server in de app |
|---|---|---|
| Onbruikbaar adres | Stopt | `readSettings` geeft dezelfde fout en de server start niet |
| Onbekende keystand | Stopt | In `build-config.json`: de entry leest hem als `user`, zonder melding (§5.4). Alleen een onbekende waarde van `BONZAIWORK_KEY_MODE` uit de omgeving bereikt `readSettings` en geeft daar dezelfde fout; zie [litellm-en-keys](../litellm-en-keys/spec.md) (K13) |
| Eén onbruikbare voorgestelde connectie, of meer dan 24 | Stopt | Laat die weg en logt `Suggested connections: some entries were ignored` met `ignored: <aantal problemen>`: geen plaats en geen inhoud (`RG-19`). Alles boven de 24 telt als één probleem |

Patroon voor `name`: `/^[a-z0-9][a-z0-9-]{0,62}$/`, en niet `capabilities` of `projects`.

`label` (`readEntry`): eerst `trim()`, dan 1 tot `LABEL_MAX` (40) tekens en geen teken uit `CONTROL` (`/[\u0000-\u001F\u007F]/u`).
`url` (`readAddress` in `validate.ts`): gelijk aan zijn eigen `trim()`, hoogstens `ADDRESS_MAX` (2048) tekens, geen teken uit
`CONTROL`, geen `/\s/u`, begint met `/^https?:\/\//iu`, is een geldige `URL` en heeft geen gebruikersnaam of wachtwoord. Daarna
weigert `readEntry` `http:` buiten `LOOPBACK_HOSTS` (`localhost`, `127.0.0.1`, `[::1]`).

### 7.4 De builder-config

`desk/electron-builder.bonzaiwork.mjs` geeft het samengevoegde object terug. Samenvoegen (`merge`) doet wat electron-builder zelf
doet: objecten diep, lijsten als vereniging, bij losse waarden wint de laatste.

| Sleutel | Waarde |
|---|---|
| `appId` | `nl.bonzaiwork.desktop` (voorlopig) |
| `productName` | `Bonzai` |
| `protocols` | `[]` |
| `directories.output` | `dist-electron/bonzaiwork` |
| `artifactName` | `bonzaiwork-${os}-${arch}-${version}.${ext}` |
| `publish` | `null` |
| `extraMetadata` | `main`, `name`, `productName`, `desktopName` (§4.3) |
| `files` | Die van upstream, plus `../bonzaiwork/dist-electron` naar `bonzaiwork` |
| `extraResources` | Die van upstream, met `../app/dist` vervangen door `../bonzaiwork/dist` (`withOurUi`), plus `../bonzaiwork/resources/git` naar `git` als de map bestaat |
| `mac` | `icon.icns`; in `extendInfo` wordt "OpenWork" overal "Bonzai"; `dmg` en `zip` |
| `linux` | `executableName: bonzaiwork`, eigen iconen; `AppImage` en `tar.gz` |
| `win` | `icon.ico` en `icon.png`; `nsis` |

De iconenbewaking draait bij het laden van de config, dus vóór het verpakken:

| Situatie | Melding |
|---|---|
| Een eigen icoon ontbreekt | `BonzaiWork icon missing: <bestand> (pnpm --filter @bonzaiwork/app icons)` |
| Een waarde begint met `resources/icons` of `./resources/icons` | `OpenWork icon in the BonzaiWork build (<sleutel>: <waarde>)` |
| Een sleutel die op `icon` eindigt (hoofdletters tellen niet), wijst elders heen | `Icon not from ../bonzaiwork/resources/icons in the BonzaiWork build (<sleutel>: <waarde>)` |
| Iets uit een andere map gaat naar `icons` of `./icons`, of een map daaronder | `Runtime icon not from ../bonzaiwork/resources/icons in the BonzaiWork build (<van> -> <naar>); map it in OUR_ICONS` |

De haken van upstream draaien mee: `electron-after-pack.cjs` (kiest de engine-binaries van het doel, stopt met
`Missing packaged sidecar for target: …`), `electron-after-sign.cjs` (aanmelden bij Apple, alleen met `MACOS_NOTARIZE=true`) en
`windows-sign.cjs` (alleen met `SIGN_WINDOWS=true`). BonzaiWork zet geen van die variabelen.

### 7.5 De meegeleverde git

Archieven: `https://github.com/desktop/dugite-native/releases/download/v2.56.0-2/dugite-native-v2.56.0-a44aeca-<naamdeel>.tar.gz`.
Deze waarden staan ook in `embedded-git.json` van `dugite@3.3.2`.

| Doel | Naamdeel | sha256 |
|---|---|---|
| `darwin-arm64` | `macOS-arm64` | `1110de343de11cc6f469b782b60f36217b9199b5e06875dd65baa26dd60563c7` |
| `darwin-x64` | `macOS-x64` | `52cc663281e1ec2f1d76ba781193ca4847e62dbbf767f6c99ec9ec5b978a7659` |
| `linux-x64` | `ubuntu-x64` | `1efd8ce0516b670b6b6d0f49ecaf395ceb8cf7fff3f5857259763d97a1238df9` |
| `linux-arm64` | `ubuntu-arm64` | `d5ce120515bf3013a014e6a918aa87ec0f7a6f5f9687c48d50127e637cb9b6c2` |
| `win32-x64` | `windows-x64` | `f1e17876337d7be143e5d51976da36643d65528125cfbc14d57f171de0fd5f14` |
| `win32-arm64` | `windows-arm64` | `1834e7817589f25f97ae0f309ef4733578a6b8dbd438ed29f898d075e6ead4c2` |

Wat eruit gaat:

| Lijst in de code | Wat |
|---|---|
| `PRUNE` | Git Credential Manager en wat het meebrengt (de tabel hieronder); `git-lfs*`, `scalar*`, `git-daemon*`, `git-http-backend*`, `git-http-push*`, `git-imap-send*`, `git-instaweb*`, `git-gui*`, `gitk*`, `git-cvs*`, `git-svn*`, `git-p4*`, `git-send-email*`, `createdump`, `uninstall.sh` |
| `PRUNE_FOLDERS` | Alleen mappen, op hun pad: `share/{locale,doc,man,gitweb,gitk,git-gui,perl5}` op het hoogste niveau; dieper in de boom elke `…/share/{locale,doc,man,gitweb,gitk,git-gui}`, dus zonder `perl5`; en elke `…/lib/ssh` met een map erboven |
| `CULTURE` | De taalmappen van .NET onder `libexec/git-core`: mappen met een naam als `nl` of `pt-BR` (`/^[a-z]{2}(-[A-Za-z]{2,4})?$/`) |
| `HTTPS` (niet met `--keep-https`) | `git-remote-http`, `git-remote-https`, `git-remote-ftp`, `git-remote-ftps`, `git-http-fetch`, ook met `.exe` |
| `WINDOWS_SSH` (alleen bij een doel `win32-…`) | `ssh.exe`, `ssh-add.exe`, `ssh-agent.exe`, `ssh-keygen.exe`, `ssh-keyscan.exe`, `ssh-pkcs11-helper.exe`, `ssh-sk-helper.exe`, `scp.exe`, `sftp.exe`. `sh.exe` blijft: git voert `GIT_SSH_COMMAND` daarmee uit |

`PRUNE`, `HTTPS` en `WINDOWS_SSH` kijken naar de naam van elk bestand en elke map, overal in de boom. Hoofdletters tellen niet,
behalve bij `createdump` en `uninstall.sh`. Een `*` hieronder betekent: de naam begint zo. Wat bij Git Credential Manager hoort:

| Soort | Namen in `PRUNE` |
|---|---|
| Programma's | `git-credential-manager*`, `git-credential-helper-selector*`, `gcmcore*`, `msalruntime*` |
| Bibliotheken op `.dll`, `.dylib`, `.so`, `.pdb` of `.json` | Naam begint met het hele woord `System`, `Microsoft`, `Avalonia`, `SkiaSharp`, `HarfBuzzSharp`, `Tmds`, `Atlassian`, `GitHub` of `GitLab` |
| Bibliotheken op `.dll` | Naam begint met het hele woord `MicroCom`, `WindowsBase`, `mscorlib` of `netstandard` |
| Bibliotheken met `lib` ervoor | `libcoreclr*`, `libclrjit*`, `libclrgc*`, `libhostfxr*`, `libhostpolicy*`, `libSystem.*`, `libSkia*`, `libHarfBuzz*`, `libAvaloniaNative*`, `libav_libglesv2*`, `libmscordaccore*`, `libmscordbi*` |
| Overig | `av_libglesv2*`, en alles op `.deps.json` of `.runtimeconfig.json` |

Bij het draaien bepaalt `bundledGit` in `packages/bonzaiwork-brains/src/git.ts` het programma en de omgeving:

| Systeem | Programma | Omgeving |
|---|---|---|
| macOS, Linux | `bin/git` | `GIT_EXEC_PATH` = `libexec/git-core`, `GIT_TEMPLATE_DIR` = `share/git-core/templates`; op Linux ook `PREFIX` |
| Windows | `cmd\git.exe` | Mappen onder `ucrt64` (x64) of `clangarm64` (arm64, aangenomen: `W2`) in `PATH` en `GIT_EXEC_PATH` |

De verdere afscherming van git staat bij [teamkennis](../teamkennis/spec.md).

### 7.6 De brug

Wat de schermen van `window.__OPENWORK_ELECTRON__` gebruiken. Een teruggave die niet de verwachte vorm heeft, telt als geen
antwoord.

| Functie in `app/backend/live/desktop.ts` | Opdracht aan de schil | Teruggave en fouten |
|---|---|---|
| `hasDesktopBridge()` | – | Of de brug er is |
| `readServerInfo()` | `openworkServerInfo` | `{ baseUrl, token, hostToken }` als `running` waar is en er een `ownerToken` of anders `clientToken` is. Anders, of bij een fout, `null` |
| `restartServer()` | `openworkServerRestart` met `{ diagnosticsCause: "bonzaiwork-startup" }` | Als `readServerInfo` |
| `pickDirectory(titel)` | `pickDirectory` met `{ title }` | Een pad; `null` bij annuleren |
| `homeDirectory()` | `__homeDir` | De thuismap, of `null` |
| `revealItem(pad)` | `__revealItemInDir` | Niets. Bestaat het pad niet maar de map erboven wel, dan opent de schil die map. Anders geeft hij een tekst terug ("Path is required.", `Could not find "<pad>" on disk.` of de fout van het openen), maar de functie leest die niet (`BG-12`) |
| `openFolder(pad)` | `__openPath` | Niets. Een niet-lege tekst van de schil wordt een `Error` |
| `openExternal(url)` | `shell.openExternal(url)` | Niets. `ok: false` zonder `pending` geeft de fout `open_failed`. Zonder brug, of zonder `shell.openExternal` daarin: `window.open(url, "_blank", "noopener,noreferrer")` |

`app/lib/native-app-name.ts` › `applyNativeAppName(naam, shell)` roept `__applyBrandAppName` aan, alleen als `meta.platform`
`darwin` is. De schil antwoordt `{ ok: true, appName }`.

De interface van de backend (`app/backend/types.ts`) die hierbij hoort:

| Methode | Live | Demo |
|---|---|---|
| `desktop.pickFolder(): Promise<string \| null>` | `pickDirectory("Folder for this project")` | `null` |
| `desktop.revealPath(path): Promise<void>` | `revealItem` | Doet niets |
| `desktop.openFolder(path): Promise<void>` | `openFolder`; weigert als het systeem het niet kon | Doet niets |
| `desktop.openUrl(url): Promise<void>` | `openExternal` | `window.open` |
| `versions()` | `{ app, server, engine }`: `__APP_VERSION__`, de versie uit `/health`, de versie van de engine | `app` echt, `server` en `engine` `null` |

### 7.7 Routes en hulpmiddelen van de AI

Dit onderwerp heeft geen eigen routes en geen hulpmiddelen van de AI. De smoketest leunt wel op routes van anderen; wie er een
hernoemt, past hem aan:

| Route | Van |
|---|---|
| `GET /workspaces`, `GET /workspace/:id/opencode2/api/model` | upstream |
| `GET /bonzaiwork/status` | [litellm-en-keys](../litellm-en-keys/spec.md) |
| `GET /bonzaiwork/brains`, `GET /bonzaiwork/brains/capabilities` | [my-agent-opslag](../my-agent-opslag/spec.md), [releaseschakelaars](../releaseschakelaars/spec.md) |
| `POST /bonzaiwork/feedback/collect`, `POST /bonzaiwork/feedback/:id/save` | [feedback](../feedback/spec.md) |

Hij leunt ook op deze namen in de schermen: `data-testid` `litellm-key-input`, `litellm-key-submit`, `litellm-server`,
`project-name`, `composer-input`, `composer-send`, `chat-messages` en `help-menu`; `data-role="assistant"`; het menu-item
"Send feedback"; en de alt-tekst "Bonzai screenshot".

Van entry en hooks naar de server:

| Contract | Vorm | Fout |
|---|---|---|
| `OPENWORK_SERVER_HOOKS` | Absoluut pad of URL van een module met een functie als standaardexport | "OPENWORK_SERVER_HOOKS must default-export a function returning server hooks." |
| `Symbol.for("bonzaiwork.keyStore")` | `get`, `set`, `delete` en `persistent` (boolean); gecontroleerd door `isKeyStore` | Voldoet het niet: alsof er geen is |
| `Symbol.for("bonzaiwork.diagnosticsSource")` | `captureWindow(): Promise<Uint8Array \| null>`, `logFiles(): string[]`, `saveDirectory(): string` | Voldoet het niet: `headlessDiagnosticsSource` |
| `engineHistoryDatabase` | Een absoluut pad | "engineHistoryDatabase must return an absolute path." |

### 7.8 Meldingen van de bouw

| Wanneer | Tekst |
|---|---|
| Instellingen geladen | `[bonzaiwork] build settings from <pad>: <namen>` |
| Het benoemde bestand ontbreekt | `BONZAIWORK_BUILD_ENV names a file that does not exist: <pad>` |
| Anderen kunnen het bestand lezen | `<pad> can be read by other people on this computer; make it private with: chmod 600 "<pad>"` |
| Een vreemde naam | `<pad> may only set BONZAIWORK_ names; remove <naam>, <naam>.` |
| Geen adres | `BONZAIWORK_LITELLM_BASE_URL is required: it is baked into the build. Set it in the environment or in the build settings file (apps/bonzaiwork/build.env.example shows it).` |
| Geen adres, bij het los bundelen (`build:electron-entry`) | `[bonzaiwork] BONZAIWORK_LITELLM_BASE_URL is not set; it is baked into the build.` |
| Tekst die geen adres is | De fout van Node zelf, `[bonzaiwork] Invalid URL`, zonder de naam van de variabele. Noem die bij een herbouw wel |
| Adres met te veel | `BONZAIWORK_LITELLM_BASE_URL must not contain credentials, a query or a fragment.` |
| Adres zonder https | `BONZAIWORK_LITELLM_BASE_URL must use HTTPS (plain HTTP only for a loopback LiteLLM).` |
| Onbekende keystand | `BONZAIWORK_KEY_MODE is "<waarde>"; use "user" (one key per person) or "workspace" (one key per project).` |
| Voorstellen onleesbaar | `BONZAIWORK_SUGGESTED_CONNECTIONS is not valid JSON.` of `… must be a JSON list.` |
| Eén voorstel fout | `Suggestion <n> <reden>.`, met als reden `is not an object`, `has a field other than name, label and url`, `has no valid name`, `repeats an earlier name`, `has no label of 1 to 40 characters`, `has no valid address` of `must use https` |
| Te veel voorstellen | `Only the first 24 suggestions are used.` |
| Entry klaar | `[bonzaiwork] electron entry built for <url> (<user\|workspace> keys, <n> suggested connections)` |
| Eerdere git gaat mee | `[bonzaiwork] WARNING: fetching git failed; shipping the git fetched earlier (<bron>).` |
| Geen git voor dit doel | `[bonzaiwork] fetching git failed and there is no git for this target yet; connect to the internet and try again.` |
| `fetch-git.mjs` | `no git for <doel>; known: …`, `download failed: HTTP <status>`, `cached <naam> does not match its checksum; downloading it again`, `checksum mismatch for <naam>: expected …, got …`, `extracting failed`, `no git binary at <pad>`, `the pruned git does not run: …`; elk met `[fetch-git]` ervoor |
| `make-icons.mjs --check` faalt | Per probleem een regel met `make-icons --check:` ervoor, onder meer `icon.svg no longer matches public/favicon.svg, --primary or the drawing in this script: run pnpm --filter @bonzaiwork/app icons`, `<bestand> is missing` en `<bestand> differs from the other <n> px images`; exit 1 |
| `make-icons.mjs --check` slaagt | `make-icons --check: <map> is complete and matches its source` |
| Iconen maken zonder Chromium | `make-icons needs Chromium: pnpm --filter @bonzaiwork/app exec playwright-core install chromium,` en `or point PLAYWRIGHT_BROWSERS_PATH at an installed one.` |

### 7.9 De Vite-instellingen

`bw/vite.config.ts` bouwt de schermen en draait de ontwikkelserver en de tests:

| Instelling | Waarde | Waarom |
|---|---|---|
| `base` | `"./"` | Relatieve paden: de schil laadt `index.html` met `loadFile`, dus van `file://`. De app routeert met de hash, dus elke pagina is `index.html` (`FR-070`) |
| `plugins` | Tailwind, React | – |
| `define.__APP_VERSION__` | `version` uit `bw/package.json`, anders `0.0.0` | De versie die de app toont (`BG-10`) |
| `resolve.alias` | `~` is `bw/src` | Eigen code. De app importeert niets uit `apps/app` |
| `resolve.dedupe` | `react`, `react-dom` | Reden niet vastgelegd |
| `server` | Poort `PORT`, anders 5183; `strictPort` | `FR-067` |
| `build.target`, `build.outDir` | `es2022`, `dist` | – |
| Vaste delen (`manualChunks`) | `react`: `react`, `react-dom`, `scheduler`. `markdown`: `marked`, `dompurify` | React wordt door elk deel gebruikt en verandert het minst. De rest splitst langs de pagina's die pas bij gebruik laden: de projectenpagina laadt zo de chat en de instellingen niet |
| `test` | `src/**/*.test.{ts,tsx}`, omgeving `node` | Een test die een DOM nodig heeft, vraagt in het bestand zelf om `happy-dom` |

## 8. Achtergrondwerk en tijden

Dit onderwerp heeft geen werk dat steeds terugkomt. Er is geen controle op updates.

| Waarde | Naam in de code | Waar | Waarvoor |
|---|---|---|---|
| 20 pogingen, 500 ms ertussen, één herstart | Losse waarden in `resolveConnection` | `app/backend/live/index.ts` | De server zoeken. Reden niet vastgelegd |
| 30.000 ms | Standaard van een verzoek | `app/backend/live/http.ts` | Een verzoek aan de server |
| 10.000 ms | Losse waarde in `waitForEngine` | `app/backend/live/index.ts` | De status van de engine opvragen ([engine-en-toegang](../engine-en-toegang/plan.md)) |
| Hoogstens twee keer opnieuw | `request`, via `whenStarting` | `app/backend/live/http.ts` | Een verzoek dat 503 krijgt met `engine_v2_preview_not_running` of `starting` (`STARTING_CODES`), wacht op de engine |
| 45.000 ms; pauzes van 500 ms, verdubbelend tot 2.000 ms | `STARTING_PATIENCE_MS` | `app/backend/live/http.ts` | Hetzelfde voor een verbinding zonder `whenStarting`. In de app zijn dat alleen de verzoeken waarmee ze zelf op de engine wacht |
| 5.000 ms | `probe` | `app/backend/live/http.ts` | Kort kijken of de server antwoordt |
| 4.000 ms | `DEFAULT_TIMEOUT_MS` | `schil/open-external.mjs` | Daarna is de browser "nog bezig" (`pending`) |
| 120.000 ms | `PENDING_OPEN_FORGET_MS` | `schil/open-external.mjs` | Zolang het openen loopt, opent dezelfde link niet nog eens. Klaar of mislukt: meteen vergeten; deze tijd is de grens als het blijft hangen |
| 10.000 ms; 5.000 ms | `stopDeadlineMs`; `exitFailsafeMs` | `schil/quit-sequence.mjs` | Langer wacht het afsluiten niet op het stoppen van de diensten; blijft het proces daarna hangen, dan `app.exit(0)` |
| 500 ms | `SAVE_DELAY_MS` | `schil/window-state.mjs` | Maat en plek van het venster bewaren na de laatste verandering; bij sluiten meteen |
| 64 tekens | `MAX_APP_NAME_LENGTH` | `schil/brand-app-name.mjs` | Lengte van de naam |
| 9223 tot en met 9227 | – | `schil/main.mjs` | De poort voor ontwikkelaars |
| 24, 40, 2048 | `SUGGESTIONS_MAX`, `LABEL_MAX`, `ADDRESS_MAX` | `packages/bonzaiwork-connections/src/suggestions.ts`, `validate.ts` | Grenzen van voorstellen |
| `0o077`; `0600`, `0700` | – | `build-env.mjs`; `safe-storage-key-store.ts`, `hooks/engine-history.ts` | Rechten van bestanden |
| 5183 | – | `bw/vite.config.ts` | Ontwikkelpoort, strikt |
| Geen grens, geen herhaling | `download` | `scripts/bonzaiwork/fetch-git.mjs` | Git downloaden |
| 120 × 1 s | – | `smoke-packaged.mjs` | Wachten op het venster |
| 120 s | – | `smoke-packaged.mjs` | Welkomscherm, invoerveld, antwoord |
| 240 × 500 ms | – | `smoke-packaged.mjs` | De engine biedt de modellen aan |
| 60 s; 30 s | – | `smoke-packaged.mjs` | Invoerveld actief na herladen; beeld in de feedbackmelding |
| 9300 tot en met 9799 | – | `smoke-packaged.mjs` | Willekeurige poort voor de besturing |
| 45 en 30 min | `timeout-minutes` | `.github/workflows/bonzaiwork.yml` | De jobs `package-linux` en `checks` |

Schrijven van de keys gaat in een rij: één schrijfactie tegelijk, via een tijdelijk bestand. Een mislukte actie houdt de volgende
niet tegen.

## 9. De app

Dit onderwerp heeft geen eigen scherm. Het levert de eerste seconden, de rand van het venster en de knoppen die naar het systeem
gaan.

### 9.1 Onderdelen per toestand

| Onderdeel | Laden | Gewoon | Fout | Op slot of zonder desktop-app |
|---|---|---|---|---|
| Het skelet in `bw/index.html` | "Connecting to Bonzai" (voor een schermlezer), zonder code | Vervangen door React | – | – |
| `ShellSkeleton` in `app/app.tsx` | Hetzelfde skelet, zolang de status, de projecten of `GET /bonzaiwork/brains` voor het eerst laden, en zolang de code van de eerste start laadt | – | `Unavailable`: "The local server is not responding", de reden, "Retry" | – |
| `EngineBanner` in `app/features/shell/app-shell.tsx` | "The AI service is starting. The first time takes a moment." (`role="status"`) | Niets | "Bonzai could not start. Close Bonzai and open it again." met "Retry" (`role="alert"`) | – |
| `app/components/open-folder-button.tsx` | – | Een mapicoon met "Open in Finder", "Open in Explorer" of "Open in file manager" | "This folder did not open. Check whether it still exists." | Weg zonder `revealPath` of zonder pad |
| `app/components/external-link.tsx` | – | Een knop die eruitziet als een link. Tekent niets als `openableLink` het adres afwijst: alleen `http` en `https` | "The link did not open in your browser. Try again." | Demo: nieuw tabblad |
| `app/components/prose-html.tsx` | – | Vangt een klik met de linker- of middelste knop op een link in een antwoord. Een weblink opent hij uit `data-external-href`; daarna mag `onLink` (een Markdown-bestand van het project, in het zijpaneel); daarna laat `externalLinkHref` nog `mailto:` door. Bij iets anders roept hij `openUrl` niet aan, maar ook geen `preventDefault`: de schil opent de link (`BG-18`). De waarde van `data-external-href` toetst hij niet | Als hierboven | Als hierboven |
| `FoldersSection` in `app/features/settings/group-toegang.tsx` | Hoort bij [instellingen](../instellingen/spec.md) | Vraagt de mapkiezer | Hoort bij instellingen | Op slot bij de engine |

Een lege toestand is er niet. Het skelet staat twee keer in de code, in `index.html` en in `ShellSkeleton`. Niets bewaakt dat ze
gelijk blijven; een opmerking in de code vraagt erom.

Welke links openen (`FR-040`): `renderMarkdown` (`app/lib/markdown.ts`) maakt het antwoord schoon en verplaatst het adres van een
weblink naar `data-external-href`, met `href="#"`. Zo ziet de preload van upstream geen gewone link. `openableLink`
(`packages/bonzaiwork-today/src/link.ts`) toetst een los adres en het inlogadres van een connectie, `webUrl` in
`chat/session-model.ts` de bronnen van een sessie, en `normalizeLinkUrl` (`app/backend/links.ts`) een link die de gebruiker op het
tabblad Links toevoegt.

Een gat daarin (`BG-18`, en `BG-15` van [documentpaneel](../documentpaneel/spec.md); afgeleid, niet geprobeerd): `renderMarkdown`
haalt `data-external-href` niet weg uit ruwe HTML (`FORBID_ATTR` bevat alleen `style`) en overschrijft het alleen als `href` zelf een
webadres is. `ProseHtml` geeft de waarde dan zonder toets aan `openUrl`, ook als het geen `http`, `https` of `mailto` is.

Wat er met een andere link in een antwoord gebeurt (`BG-18`; afgeleid uit de code, niet geprobeerd): `renderMarkdown` maakt van een
`file:`-adres een kaal pad en geeft elke link die geen webadres is `target="_blank"`. Het geeft DOMPurify geen eigen
`ALLOWED_URI_REGEXP`, dus de standaard geldt: `tel`, `sms`, `callto`, `ftp`, `ftps`, `cid`, `xmpp`, `matrix` en paden blijven staan;
`javascript:` en onbekende schema's vallen weg. `ProseHtml` laat de klik lopen en `setWindowOpenHandler` in `schil/main.mjs` krijgt
het adres. De pagina staat op `file://`, dus een pad wordt een `file://`-adres: dat gaat naar `shell.openPath`. Elk ander adres dat
geen `http(s)` is, gaat naar `openExternalUrl`. De tabel per soort link staat in het plan van
[documentpaneel](../documentpaneel/plan.md) (§6.6).

### 9.2 Waar de knoppen staan

| Knop | Bestanden onder `app/features/` |
|---|---|
| Map openen | `settings/group-project.tsx`, `settings/group-technisch.tsx`, `settings/group-toegang.tsx`, `brain/personal-page.tsx`, `brain/brain-tab.tsx`, `brain/brains-section.tsx` |
| "Show in folder" (`revealPath`) | `chat/document-panel.tsx`, `project/files-tab.tsx`, `project/details.tsx`. In `feedback/feedback-dialog.tsx` heet de knop "Open folder"; daar toont de app de map na het bewaren ook vanzelf |
| Link openen (`openUrl`) | Via `external-link.tsx` en `prose-html.tsx`, en rechtstreeks in de berichten van een sessie, het tabblad Links en de feedbackdialoog |

Het inlogscherm van een connectie opent `openExternal` vanuit de live-backend zelf (`signInMcp`).

### 9.3 De rand van het venster

De preload van upstream zet op `html` de klassen `openwork-electron` en `openwork-platform-mac`, `-windows` of `-linux`. De regels
in `app/styles.css`:

| Regel | Waarde |
|---|---|
| Sleepgebied | Elementen met `data-titlebar="tabs"` (de tabbalk en het skelet) of `"strip"` (de eerste start) |
| Geen sleepgebied binnen `tabs` | `a, button, input, select, textarea, label, [role="button"], [tabindex]` |
| macOS, niet in volledig scherm | `padding-inline-start: 84px`, ook als `--titlebar-start` |
| Windows en Linux | `padding-inline-end: 148px` |

Het venster zelf is van upstream: op macOS `hiddenInset` met de knoppen op 20 en 18 px, elders een overlay van 40 px hoog.
Zolang er niets bewaard is, opent het met 1180 bij 820. Daarna geldt `window-state.json` (`FR-071`, `schil/window-state.mjs`):

- **Bewaren** (`track`): 500 ms na verplaatsen, vergroten, maximaliseren of terugzetten, en meteen bij sluiten. Bewaard wordt de
  maat van vóór het maximaliseren (`getNormalBounds`), plus `maximized`. Geminimaliseerd of in volledig scherm bewaart hij niets.
- **Terugzetten** (`initialOptions`, `fitBoundsToDisplays`): van de bovenste strook van 40 px (`MIN_VISIBLE_HEIGHT`) moet op één
  scherm minstens 120 px breed (`MIN_VISIBLE_WIDTH`) en 20 px hoog zichtbaar zijn. Zo niet, dan geldt de standaardmaat, zonder
  plek. Zo wel, dan kiest hij het scherm met de meeste overlap, verkleint tot het werkgebied en schuift het venster er helemaal op.
  Was het gemaximaliseerd, dan maximaliseert hij het in beide gevallen, vlak vóór het tonen.

`app/lib/platform.ts` bepaalt het systeem in de schermen: `isMac`, `fileManager`, `windowButtonsOnRight` en de tekens voor
sneltoetsen.

### 9.4 Capabilities, query keys en opslag

| Wat | Waarde |
|---|---|
| `folderPicker`, `revealPath` | Waar als de brug er is; in de demo onwaar |
| `notifications`, `globalConfig` | Live altijd onwaar |
| Query keys | Dit onderwerp voegt er geen toe. `keys.status` haalt de status opnieuw op bij "Retry"; `keys.versions` toont de versies |
| `localStorage` | Alleen gelezen: `bonzaiwork.theme`, in `index.html` |
| Teksten | `app/copy.ts`: `copy.appName`, `copy.boot.*` en `copy.ui.openFolder`. `app/copy/server.ts`: de foutteksten `open_failed`, `network` en `engine_failed` |

### 9.5 De demo

De demo draait in een browser, zonder brug, server of hoofdproces. Hij bootst van dit onderwerp niets na: de knoppen voor mappen
ontbreken, een link opent met `window.open`, en de versies van server en engine zijn leeg.

## 10. Schakelaars en koppelpunten

### 10.1 Bij het bouwen

| Naam | Werking |
|---|---|
| De vijf instellingen van `FR-009` | Komen in `build-config.json` |
| `BONZAIWORK_BUILD_ENV`, `XDG_CONFIG_HOME` | Welk bestand met instellingen |
| `VITE_BONZAIWORK_FEEDBACK_REPO` | De repository (`eigenaar/naam`) waar een feedbackmelding heen gaat. Vite zet hem in de schermen; leeg of niet gezet is `fonteijne/openwork`. Alleen via de omgeving: in `build.env` weigert de bouw de naam (`FR-005`, `K10`; [feedback](../feedback/spec.md)) |
| `BONZAIWORK_GIT_TARGET` | Het doel van de git. Stuurt de engine en electron-builder niet |
| `PLAYWRIGHT_BROWSERS_PATH` | Chromium voor de iconen |
| `TARGET`, `CARGO_CFG_TARGET_TRIPLE`, `TAURI_ENV_TARGET_TRIPLE` | Upstream: het doel van de engine-binaries |
| `OPENWORK_DESKTOP_SENTRY_DSN`, `OPENWORK_DESKTOP_SENTRY_TRACES_SAMPLE_RATE`, `MACOS_NOTARIZE`, `SIGN_WINDOWS`, `CSC_NAME` | Upstream. BonzaiWork zet ze niet; de eerste mag niet (`E6`) |
| `BONZAIWORK_ELECTRON_BUILD` | Gezet door `package.mjs`, nergens gelezen (`K9`) |

### 10.2 Bij de start

| Naam | Waarde die de entry zet | Wint de omgeving? |
|---|---|---|
| `OPENWORK_DISABLE_FREE_INFERENCE`, `OPENWORK_DISABLE_HOSTED_MODELS`, `VITE_DISABLE_OPENWORK_MODELS`, `OPENCODE_DISABLE_MODELS_FETCH` | `1` | Ja |
| `OPENCODE_MODELS_URL` | `http://127.0.0.1:9/` (`OFFLINE_MODELS_URL`) | Ja |
| `OPENCODE_CLAUDE_PATH` | `/nonexistent/bonzaiwork/claude-code-disabled` (`NO_CLAUDE_CODE_PATH`) | Ja |
| `BONZAIWORK_LITELLM_BASE_URL`, `BONZAIWORK_KEY_MODE` | Uit de build, altijd | Ja |
| `BONZAIWORK_DEFAULT_MODEL` | Uit de build, als er een is | Ja |
| `BONZAIWORK_PREFERRED_MODELS` | Met komma's; een lege lijst wordt een lege tekst: geen voorkeursmodellen | Ja |
| `BONZAIWORK_SUGGESTED_CONNECTIONS` | Als JSON, als er voorstellen zijn | Ja |
| `OPENWORK_SERVER_HOOKS` | De bundel naast de entry | Ja |
| `BONZAIWORK_GIT_DIRECTORY` | `<resources>/git`, als die bestaat | Ja |
| `BONZAIWORK_STATE_DIR` | `<userData>/bonzaiwork`, op `ready` | Ja |
| `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | `false` | **Nee** |
| `OPENWORK_DISABLE_UPDATER` | `1` | **Nee** |

De schil zet daarna zelf `OPENWORK_OPENCODE_BIN` en `OPENWORK_OPENCODE2_BIN`, over de omgeving heen (§6.2).

De oude engine erft de hele omgeving. De engine krijgt van de vaste waarden alleen `OPENCODE_MODELS_URL` en
`OPENCODE_CLAUDE_PATH` (`apps/server/src/managed-opencode-v2.ts`).

De entry leest deze niet, maar ze werken wel als ze bij de start gezet zijn:

| Naam | Werking |
|---|---|
| `BONZAIWORK_HARNESS=0`, `BONZAIWORK_TODAY=0`, `BONZAIWORK_DREAMING=0` | Een onderdeel uit |
| `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`, `DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS`, `DEN_FEATURE_BONZAIWORK_ROOT_CHATS` | Met `true` een vlag aan; een andere waarde zet niets aan ([releaseschakelaars](../releaseschakelaars/spec.md)) |
| `OPENCODE_DB` | Een andere database voor de engine |
| `OPENWORK_SERVER_LOG_FILE` | Een ander pad voor de serverlog |
| `OPENWORK_ELECTRON_USERDATA`, `OPENWORK_ELECTRON_APP_IDENTIFIER` | Upstream: een andere gebruikersmap |
| `OPENWORK_ELECTRON_START_URL`, anders `ELECTRON_START_URL` | Upstream: laad dit adres in plaats van `app-dist` |
| `OPENWORK_ELECTRON_REMOTE_DEBUG_PORT` | Upstream: boven 0 een vaste poort. Sluit de poort nooit |
| `OPENWORK_ELECTRON_DISABLE_PROTOCOL_REGISTRATION=1` | Upstream: geen `openwork://` |
| `BONZAIWORK_TEST_QUIET_MS`, `BONZAIWORK_TEST_FILE_REMOTES` | Alleen voor tests |

### 10.3 Koppelpunten met upstream

| Punt | Soort | Wat er breekt als upstream het verandert |
|---|---|---|
| `schil/updater.mjs` | Gewijzigd (het begin van `registerUpdaterIpc`, §6.2) | De updater komt terug; de smoketest vangt dat |
| `schil/app-menu.mjs` | Gewijzigd (de lijst `updateItems`, §6.2) | Het menu-item voor updates komt terug |
| Het pad en de naam van `schil/main.mjs` | Import | De app start niet |
| `openworkServerInfo`, `openworkServerRestart`, `pickDirectory`, `__homeDir`, `__revealItemInDir`, `__openPath`, `__applyBrandAppName` | Opdracht | De functie valt stil uit; voor de eerste en de laatste merkt de smoketest het |
| De klassen en `data-window-fullscreen` van de preload | Afspraak | De ruimte voor de knoppen klopt niet |
| `electron-builder.yml` en `electron-builder.base.yml` | Gelezen | Nieuwe instellingen komen vanzelf mee; een nieuw icoon stopt de bouw |
| `desk/scripts/electron-build.mjs` en de vlag `--server-built` | Aangeroepen | De bouw stopt |
| De namen van de logs | Afspraak | Een feedbackmelding mist de log |

De rijen in `PATCHES.md` en het volgen van nieuwe versies horen bij [upstream-fork](../upstream-fork/spec.md).

## 11. Ontwerpkeuzes en wat niet gekozen is

Bestanden zonder map staan in `docs/bonzaiwork/kennisbank/knowledge/besluiten/platform/`. De links staan in bijlage A van
[spec.md](spec.md).

| # | Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|---|
| 1 | Een eigen entry die upstreams `main.mjs` ongewijzigd importeert | Gouden regel: importeren geeft bij een samenvoeging geen conflict | Een eigen hoofdproces, of `main.mjs` aanpassen | [`gouden-regel`](../../kennisbank/knowledge/eisen/gouden-regel.md), README "Afwijkingen" |
| 2 | Instellingen via omgevingsvariabelen, vóór de import | Bestaande configuratiepunten gaan voor een patch. Dat een gezette waarde wint, is bedoeld voor ontwikkeling | Overschrijven alleen als de app niet verpakt is: niet overwogen in een document (OV-04) | Commentaar in `entry` |
| 3 | De naam pas na `ready`, vanuit de schermen, met de opdracht van upstream | Vóór `ready` verandert de naam van het sleutelhanger-item en is elke bewaarde key onleesbaar | De naam vóór `ready` zetten: key kwijt. Een kleine patch in `main.mjs`: geen flits, wel een rij in `PATCHES.md` en een test op Windows; kan alsnog. `brandAppName` in `desktop-bootstrap.json`: vraagt een adres van Den en slaat de eerste werkmap over | `naam-pas-na-ready` |
| 4 | Gebruikersmap en sleutelhanger-item gedeeld met OpenWork laten | Losmaken kost elke tester zijn key; hoort bij het besluit over de `appId` | Nu al losmaken | `app-naam`, `naam-pas-na-ready` |
| 5 | Sleutelopslag en meldingenbron via `globalThis` met `Symbol.for` | De server draait in hetzelfde proces, dus er is geen verkeer tussen processen nodig. Dat een gewone variabele niet kan omdat het twee bundels zijn, is afgeleid | Niet vastgelegd | `keys-keychain-proxy` |
| 6 | De datamap kiezen op `ready` | `userData` staat pas vast nadat `main.mjs` geladen is, bijvoorbeeld bij een ontwikkelprofiel | Het pad vooraf zelf berekenen; reden niet vastgelegd | Commentaar in `entry` |
| 7 | De updater en de externe opslag dwingend uit | De eerste release is persoonlijk; een volgende installer vervangt de build met de hand | Een updateadres bij de bouw: `BONZAIWORK_PUBLISH_URL` bestond tot 18 december 2026 en is verwijderd (commit `78cb7286`) | `eerste-release-persoonlijk` |
| 8 | Een eigen database voor de engine, via een hook | Anders toont de app sessies van een losse OpenCode en zet hij die database om | `OPENCODE_DB` voor het hele proces: bereikt ook de oude engine, die dat bestand niet kan openen; de verpakte app startte niet | `eigen-v2-geschiedenis` |
| 9 | Het adres van LiteLLM in de build | Besloten door de eigenaar (`O3`); de eerste start vraagt zo alleen de key | De gebruiker het adres laten invullen | `litellm-url-ingebakken` |
| 10 | Eén bestand met instellingen buiten de repository, alleen `BONZAIWORK_`-namen | Elke worktree gebruikt hetzelfde bestand, `git add -A` neemt het niet mee, en het kan geen `NODE_OPTIONS` of tokens meegeven | Alles op de opdrachtregel: een lange lijst blijft in de geschiedenis van de shell. Een genegeerd bestand in de repository: kopie per worktree, weg bij `git clean -x`, te publiceren met `git add -f`. Ophalen bij de start: die dienst bestaat niet | `bouwinstellingen-in-een-bestand` |
| 11 | Voorgestelde connecties als bouwinstelling | De adressen zijn van het team en de repository is openbaar | In de broncode: niet terug te halen. Een bestand naast de app: de adressen horen bij de installatie | `functies/voorgestelde-connecties-komen-uit-de-build` |
| 12 | De bouw importeert `readSettings` uit de TypeScript-bron | Bouw en app keuren met dezelfde regels | De regels nog eens in het script; niet vastgelegd als alternatief | Commentaar in `build-electron-entry.mjs` |
| 13 | De builder-config als `.mjs` die de YAML van upstream leest | Wijzigingen van upstream komen vanzelf mee | Een YAML-bestand met `extends` (zoals `referentie.md` §6.A5 voorstelde): dat voegt lijsten samen, dus dan zitten beide schermen in `app-dist` en blijft het publicatieadres staan | `builder-config-mjs` |
| 14 | De bouw stopt bij elk icoon dat niet van BonzaiWork is | Een nieuwe versie van upstream die een icoon toevoegt, moet hier stoppen en niet het beeldmerk van OpenWork meeleveren | Niet vastgelegd | Commentaar in `electron-builder.bonzaiwork.mjs` |
| 15 | Iconen in git, los van het verpakken gemaakt | Een bouw op een Mac heeft zo geen Chromium nodig | Bij elke bouw maken | Commentaar in `make-icons.mjs` |
| 16 | Elke maat apart getekend, 16, 24 en 32 px aangepast | De stam is daar smaller dan een pixel | Verkleinen uit één afbeelding | Commentaar in `make-icons.mjs` |
| 17 | Git meeleveren, uitgedund | De app moet zelfstandig werken (`E1`), zonder de vraag van Xcode op macOS. Volledig is 107 tot 152 MB | Het npm-pakket `dugite`: downloadt bij het installeren en komt in de asar | `breinen/git-meegeleverd`, fase 0 §1 |
| 18 | De hulpmiddelen voor HTTPS uit git halen | Dan kan de git geen HTTPS, in plaats van dat het alleen afgesproken is | HTTPS met tokens | `breinen/alleen-ssh`, fase 0 §1.1 |
| 19 | De ssh van git op Windows weglaten | De ssh van het systeem heeft de sleutels en de agent van de gebruiker | De meegeleverde ssh gebruiken | Fase 0 §2.3 |
| 20 | Vaste controlesommen en één keer opnieuw ophalen | Alleen in de code vastgelegd | – | `fetch-git.mjs` |
| 21 | Een eigen afhandeling voor elke weblink | De preload van upstream stuurt gewone links naar een browserpaneel dat BonzaiWork niet toont | Niet vastgelegd | Commentaar in `external-link.tsx` en `prose-html.tsx` |
| 22 | Knoppen voor mappen weglaten zonder desktop-app | Reden niet vastgelegd; vermoedelijk omdat een browser geen map kan openen (afgeleid) | Op slot tonen met de reden, zoals `live-doet-niet-alsof` (`V2-6`) voorschrijft voor een functie zonder route; niet vastgelegd waarom dat hier anders is | Commentaar in `open-folder-button.tsx` |
| 23 | De smoketest op de echte, verpakte app, met een proxy die weigert | Toont fouten die alleen verpakt bestaan, en verkeer naar buiten | – | README "Verificatie" |
| 24 | Relatieve paden in de schermen en routeren met de hash | De schil laadt `index.html` van `file://`; met de standaard `/` van Vite vindt het venster zijn scripts niet | Een lokale webserver of een eigen protocol; niet vastgelegd als alternatief | Commentaar in `vite.config.ts` |

Reden niet vastgelegd: 20 pogingen van 500 ms, de strikte ontwikkelpoort, en dat de poort voor ontwikkelaars open blijft.

## 12. Verschillen tussen documentatie en code

De tabel met tegenspraken (K1 tot en met K13) staat in [spec.md](spec.md) §13. Hier staat wat alleen voor een bouwer telt.

| Document of commentaar | Zegt | De code |
|---|---|---|
| `scripts/bonzaiwork/upstream-sync-report.mjs`, lijst `WATCH` | "updater-feed staat op upstream (werkstroom C)" | De updater is sinds 18 december 2026 uit te zetten en staat uit |
| `referentie.md` §6.A5 | Een YAML-bestand over dat van upstream | Een `.mjs` (keuze 13) |
| Fase 0 §1.2 | Een map per platform onder `apps/desktop/resources` | Eén map, `bw/resources/git`, voor één doel per bouw |
| Kennisbank `upstream-laag` | De builder-config vervangt schermen, entry, identiteit en `publish` | Ook iconen en git |
| README "Bevindingen" › Iconen | De smoketest vergelijkt de Linux-iconen byte voor byte | Klopt. De iconen voor macOS en Windows controleert alleen `--check`, niet in een verpakte app |
| Commentaar in `smoke-packaged.mjs` | "starts with the preferred models only" | Voorkeursmodellen zijn tegenwoordig sterren op het apparaat ([modellen](../modellen/spec.md)) |

## 13. Tests en metingen

De tests zijn voor deze specificatie **niet opnieuw gedraaid**, op drie controles zonder geïnstalleerde pakketten na (Node 22,
Linux):

- `make-icons.mjs --check` slaagde.
- `build-env.test.mjs`: 10 van de 11 geslaagd. De elfde leest het voorbeeldbestand met de regels van `@bonzaiwork/policy`, en die
  was niet geïnstalleerd. Dat zegt niets over de code.
- `window-state.test.mjs` van upstream: 6 van de 6 geslaagd.

### 13.1 De tests

| Test | Wat hij bewijst | Draaien |
|---|---|---|
| `bw/scripts/build-env.test.mjs` (11) | De keuze van het bestand; formaat en toegevoegde namen; de omgeving wint, ook als hij leeg is; een ontbrekend, voor anderen leesbaar of vreemd bestand zet niets; meldingen tonen geen waarde; het voorbeeld is te lezen en bevat alleen `example.test` | `node --test apps/bonzaiwork/scripts/build-env.test.mjs` |
| `make-icons.mjs --check` | De set is volledig, elke maat overal gelijk, en `icon.svg` hoort bij de bron | `node apps/bonzaiwork/scripts/make-icons.mjs --check` |
| `packages/bonzaiwork-policy/test/policy.test.ts` | Het adres is https behalve op het eigen apparaat, een onbekende keystand stopt, voorkeursmodellen, de catalogus en Claude Code gaan nergens heen | `bun test` in `packages/bonzaiwork-policy` |
| `packages/bonzaiwork-connections/test/suggestions.test.ts` | De regels voor voorstellen; een melding noemt de plaats, nooit de inhoud | `bun test` in `packages/bonzaiwork-connections` |
| `packages/bonzaiwork-server-hooks/test/server-hooks.test.ts` | Eén module met onder meer de routes van LiteLLM, My agent en teamkennis, en geen route dubbel; de eigen database, ook zonder desktop-app; de standaard van de vlaggen | `bun test` in `packages/bonzaiwork-server-hooks` |
| `packages/bonzaiwork-brains/test/units.test.ts` ("meegeleverde git: …") | De paden van `bundledGit` voor macOS en Windows | `bun test` in `packages/bonzaiwork-brains` |
| `apps/server/test/downstream-hooks.test.ts` | De hook vervangt de gedeelde database, niet die van de server zelf; een kapotte module wordt geweigerd | `bun test test/downstream-hooks.test.ts` in `apps/server` |
| `app/lib/native-app-name.test.ts` | Eén opdracht op macOS, geen op Windows en Linux, niets zonder brug, en een fout gaat stil voorbij | `pnpm --filter @bonzaiwork/app test` |
| `app/backend/live/default-folder.test.ts` | De thuismap van de desktop-app bepaalt de eerste map | Als hierboven |
| `app/features/settings/connections.test.tsx` | `openExternal` opent het inlogadres één keer, en nooit een `file:`-adres | Als hierboven |
| `app/lib/markdown.test.ts` | `externalLinkHref` geeft alleen `http`, `https` en `mailto` terug, en `null` bij onder meer `file:` en `javascript:`. Wat een klik op zo'n andere link doet, toetst hij niet (`BG-18`) | Als hierboven |
| `app/backend/live/http.test.ts` | Een verzoek wacht als de engine nog start (niet de 45 seconden) | Als hierboven |
| `packages/bonzaiwork-today/test/units.test.ts` | `openableLink` weigert andere adressen dan webpagina's | `bun test` in `packages/bonzaiwork-today` |
| `schil/window-state.test.mjs` (upstream, 6) | Alleen de huidige versie met bruikbare maten telt; terug naar de standaard als het scherm weg is; verschuiven en verkleinen; bewaren bij sluiten | `node --test apps/desktop/electron/window-state.test.mjs` |
| `desk/test/sidecar-layout.test.mjs` (upstream) | `bundledEngineEnv` vindt beide binaries per platform, ook met het doel in de naam, en geeft een fout als er een ontbreekt | `node --test apps/desktop/test/sidecar-layout.test.mjs`, met geïnstalleerde pakketten |
| CI-stap op de meegeleverde git | Ophalen, controlesom, uitdunnen, en de tests van `packages/bonzaiwork-brains` op de uitgedunde Linux-git | `fetch-git.mjs`, dan de tests met `BONZAIWORK_GIT_DIRECTORY` |
| `bw/scripts/smoke-packaged.mjs` | De verpakte Linux-app als geheel (`FR-053`) | Zie hieronder |

De smoketest draaien:

```
BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4010 node apps/bonzaiwork/scripts/package.mjs --dir --linux
xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs
```

In de CI (`.github/workflows/bonzaiwork.yml`) draait `checks` de controles en de losse tests, en `package-linux` deze twee
opdrachten. Die bewaart de schermafdrukken als `bonzaiwork-smoke`.

### 13.2 Metingen uit de documenten

| Meting | Uitkomst | Waar |
|---|---|---|
| Git volledig | 107 tot 152 MB | Fase 0 §1.1 |
| Git uitgedund, na de bouw | macOS 11, Linux 14, Windows 52 MB | Plan voor de projectgeschiedenis (`project-breinen-plan`), fase 1 |
| Verkeer in de smoketest | Niets naar `*.openworklabs.com`; wel `redirector.gvt1.com` | README |
| Icoon en naam op een Mac | Goed bevonden op 4 december 2026 | README |

### 13.3 Wat niet getest is

- `entry`, `safe-storage-key-store.ts`, `diagnostics-source.ts` en `app/backend/live/desktop.ts` hebben geen eigen test. De
  smoketest raakt een deel. In het bijzonder: of een bestaande key na een nieuwe build leesbaar blijft.
- `package.mjs` (ook niet het gebruik van een eerdere git), `build-electron-entry.mjs`, de fouten van `fetch-git.mjs` en de
  meldingen van de builder-config.
- "Open in Finder", "Show in folder", de mapkiezer en de rand van het venster.
- Het sluiten van het venster en het afsluiten (`quit-sequence.mjs` heeft geen test).
- Een link in ruwe HTML met een eigen `data-external-href` (`BG-18`).
- Een klik op een link in een antwoord die geen webadres, `mailto` of Markdown-bestand van het project is (`BG-18`).
- Elke build voor macOS of Windows, arm64, en elke echte installer.
- Of de meegeleverde git ondertekenen en aanmelden bij Apple doorstaat.
- Het verkeer van de engine (`BG-04`).

### 13.4 Met de hand op een Mac

Er is geen automatische toets op de naam, het icoon en het behoud van de key (`NFR-04`, `SC-05`, `SC-06`). Loop na een bouw dit na;
de stappen komen uit de README, "Branding". Voor deze specificatie zijn ze niet uitgevoerd.

1. `plutil -p <map>/Bonzai.app/Contents/Info.plist | grep -E 'CFBundle(Name|DisplayName|IconFile)'` geeft `Bonzai`, `Bonzai` en
   `icon.icns`.
2. `security find-generic-password -s "OpenWork Safe Storage"` (zonder `-w`, dus zonder de waarde te tonen) vindt het item. Met
   `"BonzaiWork Safe Storage"` vindt hij niets, en met `"Bonzai Safe Storage"` ook niet: de app heet nu Bonzai, dus een te vroeg
   gezette naam zou dat item maken (afgeleid; de README noemt alleen de eerste twee).
3. Installeer de build over een oudere met een key. Het welkomscherm komt niet terug en een beurt geeft antwoord.
4. Kijk naar het icoon in het Dock, in de Finder op 16 px, in de app-wisselaar, in Launchpad en in het venster van de `dmg`, en naar
   hoe lang "OpenWork" bij het starten in de menubalk staat. Dit is nooit apart gemeten.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**De entry en de schermen**

| Bestand | Wat |
|---|---|
| `apps/bonzaiwork/desktop-main/main.ts` | De entry |
| `apps/bonzaiwork/desktop-main/safe-storage-key-store.ts` | De sleutelopslag (betekenis: [litellm-en-keys](../litellm-en-keys/spec.md)) |
| `apps/bonzaiwork/desktop-main/diagnostics-source.ts` | Beeld, logs en Downloads voor een feedbackmelding ([feedback](../feedback/spec.md)) |
| `apps/bonzaiwork/index.html` | Titel, thema vóór de eerste tekening, skelet |
| `apps/bonzaiwork/src/main.tsx`, `src/app.tsx` | Opstarten; skelet en "The local server is not responding" |
| `apps/bonzaiwork/src/backend/select.ts` | Live of demo |
| `apps/bonzaiwork/src/backend/live/desktop.ts` | De brug |
| `apps/bonzaiwork/src/backend/live/index.ts` | `resolveConnection`, capabilities, `desktop`, `versions` |
| `apps/bonzaiwork/src/backend/live/http.ts`, `http.test.ts` | Verzoeken, tijdgrenzen en wachten op de engine |
| `apps/bonzaiwork/src/backend/live/default-folder.ts`, `default-folder.test.ts` | De eerste map, met de thuismap van de brug |
| `apps/bonzaiwork/src/backend/demo/index.ts`, `src/backend/types.ts`, `src/backend/queries.ts` | De demo, de interface, de query keys |
| `apps/bonzaiwork/src/lib/native-app-name.ts`, `native-app-name.test.ts` | De naam op macOS |
| `apps/bonzaiwork/src/lib/platform.ts` | Systeem, bestandsbeheer, sneltoetsen |
| `apps/bonzaiwork/src/components/external-link.tsx`, `prose-html.tsx`, `prose-html.test.tsx`, `open-folder-button.tsx` | Links en mappen openen (de test gaat over kopieerknoppen, niet over links) |
| `apps/bonzaiwork/src/features/shell/app-shell.tsx`, `tab-bar.tsx` | De balk over de engine; de bovenbalk |
| `apps/bonzaiwork/src/features/settings/group-toegang.tsx`, `connections.test.tsx` | De mapkiezer; de test van `openExternal` |
| `apps/bonzaiwork/src/features/onboarding/onboarding.tsx` | Het sleepgebied `strip` tijdens de eerste start |
| `apps/bonzaiwork/src/lib/markdown.ts`, `markdown.test.ts`, `src/backend/links.ts` | Welke links openen (`externalLinkHref`, `webLinkHref`, `normalizeLinkUrl`) |
| `apps/bonzaiwork/src/features/feedback/feedback-dialog.tsx`, `issue-url.ts` | De map tonen na het bewaren; `VITE_BONZAIWORK_FEEDBACK_REPO` ([feedback](../feedback/spec.md)) |
| `apps/bonzaiwork/src/env.d.ts` | De typen van `__APP_VERSION__` en `VITE_BONZAIWORK_FEEDBACK_REPO` |
| `apps/bonzaiwork/src/styles.css` | De rand van het venster |
| `apps/bonzaiwork/src/copy.ts`, `src/copy/server.ts` | `copy.appName`, `copy.boot.*` en `copy.ui.openFolder`; de foutteksten |

**Bouwen en verpakken**

| Bestand | Wat |
|---|---|
| `apps/bonzaiwork/scripts/package.mjs` | De hele bouw |
| `apps/bonzaiwork/scripts/build-env.mjs`, `build-env.test.mjs` | Het bestand met instellingen |
| `apps/bonzaiwork/scripts/build-electron-entry.mjs` | De bundels en `build-config.json` |
| `apps/bonzaiwork/scripts/make-icons.mjs` | Iconen maken en controleren |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De smoketest |
| `scripts/bonzaiwork/fetch-git.mjs` | Git ophalen en uitdunnen |
| `apps/desktop/electron-builder.bonzaiwork.mjs` | De builder-config |
| `apps/bonzaiwork/build.env.example` | Het voorbeeld van de instellingen |
| `apps/bonzaiwork/package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore` | Opzet van de app; de bouw van de schermen (§7.9) |
| `apps/bonzaiwork/public/favicon.svg` | Bron van het icoon |
| `apps/bonzaiwork/resources/icons/` | `icon.svg`, `icon.icns`, `icon.ico`, `icon.png` en `linux/` met negen maten |
| `scripts/bonzaiwork/upstream-sync-report.mjs` | De lijst `WATCH` noemt nog de oude stand van de updater (§12; [upstream-fork](../upstream-fork/spec.md)) |
| `PATCHES.md` | De rijen van `updater.mjs` en `app-menu.mjs` |
| `.github/workflows/bonzaiwork.yml` | De jobs ([ontwikkelproces](../ontwikkelproces/spec.md)) |

**Pakketten**

| Bestand | Wat |
|---|---|
| `packages/bonzaiwork-policy/src/index.ts`, `test/policy.test.ts` | Vaste waarden en `readSettings` |
| `packages/bonzaiwork-connections/src/suggestions.ts`, `src/validate.ts`, `test/suggestions.test.ts` | Voorgestelde connecties |
| `packages/bonzaiwork-connections/src/hooks.ts` | Laat bij de start weg wat niet klopt en logt hoeveel (§7.3) |
| `packages/bonzaiwork-policy/src/personal-connections.ts` | Het patroon voor `name` |
| `packages/bonzaiwork-today/src/link.ts`, `test/units.test.ts` | `openableLink` |
| `packages/bonzaiwork-server-hooks/src/release-features.ts`, `packages/features/src/registry.ts` | De vlaggen lezen; hun standaard ([releaseschakelaars](../releaseschakelaars/spec.md)) |
| `packages/bonzaiwork-routines/src/routines.ts`, `packages/bonzaiwork-today/src/hooks.ts`, `packages/bonzaiwork-brains/src/server-hooks.ts` | Lezen elk zelf de datamap (`FR-024`) |
| `packages/bonzaiwork-server-hooks/src/server-hooks.ts`, `src/engine-history.ts`, `test/server-hooks.test.ts` | De bundel met hooks; de eigen database |
| `packages/bonzaiwork-brains/src/git.ts`, `test/units.test.ts` | `bundledGit` |
| `packages/bonzaiwork-litellm/src/keys.ts`, `packages/bonzaiwork-feedback/src/diagnostics.ts` | De symbolen op `globalThis` |

**Upstream, gebruikt**

| Bestand | Wat |
|---|---|
| `apps/desktop/electron/updater.mjs`, `app-menu.mjs` | Gewijzigd: de updater en zijn menu-item |
| `apps/desktop/electron/main.mjs`, `preload.mjs`, `runtime.mjs` | Venster, opdrachten, server, de engines aanwijzen (`bundledEngineEnv`) |
| `apps/desktop/electron/window-state.mjs`, `window-state.test.mjs` | Maat en plek van het venster onthouden |
| `apps/desktop/electron/quit-sequence.mjs` | Het afsluiten, met tijdgrenzen |
| `apps/desktop/test/sidecar-layout.test.mjs` | Test van `bundledEngineEnv` en de plek van de binaries |
| `apps/desktop/electron/open-external.mjs`, `brand-app-name.mjs`, `startup-log.mjs`, `workspace-store.mjs` | Links, naam, startlog, eerste werkmap |
| `apps/desktop/electron-builder.yml`, `electron-builder.base.yml`, `package.json` | De configuratie waarop de eigen verder bouwt |
| `apps/desktop/scripts/electron-build.mjs`, `prepare-sidecar.mjs`, `electron-after-pack.cjs`, `electron-after-sign.cjs`, `windows-sign.cjs` | De bouw en de haken van de verpakker |
| `apps/desktop/build/installer.nsh` | De toevoeging aan de Windows-installer |
| `apps/server/src/downstream-hooks.ts`, `opencode-history.ts`, `engine-v2-preview.ts`, `managed-opencode-v2.ts`, `test/downstream-hooks.test.ts` | De hooks laden, de database kiezen, de omgeving van de engine |

**Documenten**

`docs/bonzaiwork/windows.md`, `docs/bonzaiwork/release-notes.md`, `docs/bonzaiwork/screenshots/app-icon/preview.png` (de iconen
op licht en donker) en `apps/bonzaiwork/README.md`.

### 14.2 Van eis naar code en test

"Geen" betekent: geen geautomatiseerde test.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-008 (het bestand met instellingen) | `build-env.mjs` (`buildEnvPath`, `loadBuildEnv`, `applyBuildEnv`) | `build-env.test.mjs` |
| FR-009 en FR-010 (instellingen, adres) | `packages/bonzaiwork-policy/src/index.ts` (`readSettings`, `readPreferredModels`), `build-electron-entry.mjs` | `policy.test.ts` |
| FR-011 (voorgestelde connecties) | `suggestions.ts` (`readSuggestions`), `validate.ts` | `suggestions.test.ts` |
| FR-012 (zelfde regels) | `build-electron-entry.mjs`; `packages/bonzaiwork-connections/src/hooks.ts` voor de mildere start | `suggestions.test.ts` voor wat bruikbaar blijft; de bouw en de regel in de log geen |
| FR-013 (geen waarden tonen) | `build-env.mjs`, `build-electron-entry.mjs` | `build-env.test.mjs` voor het laden; de regel na het bundelen geen |
| FR-014 (het voorbeeld) | `build.env.example`, `apps/bonzaiwork/.gitignore` | `build-env.test.mjs`; `.gitignore` geen |
| FR-015 (geen geheim) | `build-electron-entry.mjs` (schrijft vijf velden) | Geen |
| FR-016 (volgorde van de start) | `desktop-main/main.ts` | `smoke-packaged.mjs`, als geheel |
| FR-017 (vaste waarden) | `packages/bonzaiwork-policy/src/index.ts` (`SERVER_ENVIRONMENT_DEFAULTS`) | `policy.test.ts` voor catalogus en Claude Code; `smoke-packaged.mjs` voor het verkeer |
| FR-018 en FR-019 (instellingen, hooks en git doorgeven) | `desktop-main/main.ts` | `smoke-packaged.mjs` voor het adres, de hooks en dat git in de app zit |
| FR-020 (oudere build) | `desktop-main/main.ts` (`readBakedSettings`) | Geen |
| FR-021 (de omgeving wint) | `desktop-main/main.ts` | Alleen zijdelings: de smoketest geeft `BONZAIWORK_PREFERRED_MODELS` mee |
| FR-022 (twee vaste waarden) | `desktop-main/main.ts`; `updater.mjs` | `smoke-packaged.mjs`, als aanvaller voor de externe opslag |
| FR-023 (datamap) | `desktop-main/main.ts` | `smoke-packaged.mjs` via de plek van de database |
| FR-024 (zonder desktop-app) | `engine-history.ts`, `routines.ts` en de `hooks.ts` of `server-hooks.ts` van connecties, Voor jou en My agent | `server-hooks.test.ts` voor de database |
| FR-025 (gedeeld met OpenWork) | `main.mjs` van upstream | Geen |
| FR-026 (keys) | `safe-storage-key-store.ts` | Geen eigen test; de smoketest gebruikt een key, maar niet na een herstart |
| FR-027 (bron voor een feedbackmelding) | `diagnostics-source.ts` | `smoke-packaged.mjs` |
| FR-028 (eigen database) | `engine-history.ts`, `downstream-hooks.ts`, `opencode-history.ts` | `server-hooks.test.ts`, `downstream-hooks.test.ts`, `smoke-packaged.mjs` |
| FR-029 (server zoeken) | `live/index.ts` (`resolveConnection`), `live/desktop.ts` | Geen |
| FR-073 (meegeleverde engine) | `bundledEngineEnv` in `runtime.mjs` van upstream | `sidecar-layout.test.mjs`; `smoke-packaged.mjs`, als geheel |
| FR-030 (naam) | `electron-builder.bonzaiwork.mjs`, `index.html`, `copy.appName` | `smoke-packaged.mjs` (titel van het venster) |
| FR-031 (niets vóór klaar) | `desktop-main/main.ts` (commentaar) | Geen |
| FR-032 tot en met FR-034 (naam op macOS) | `native-app-name.ts`, `main.tsx` | `native-app-name.test.ts`; `smoke-packaged.mjs` voor het commando |
| FR-035 (bovenbalk) | `styles.css`, `tab-bar.tsx`, `onboarding.tsx` | Geen |
| FR-071 (maat en plek van het venster) | `window-state.mjs` en `createMainWindow` in `main.mjs` van upstream | `window-state.test.mjs` |
| FR-072 (sluiten en afsluiten) | `main.mjs` (`window-all-closed`, `activate`, `before-quit`, `will-quit`) en `quit-sequence.mjs` van upstream | Geen |
| FR-036 (eigen schermen) | `electron-builder.bonzaiwork.mjs` (`withOurUi`) | `smoke-packaged.mjs` |
| FR-037 (geen updates in het menu) | `app-menu.mjs` | Geen; de smoketest toetst alleen de updater |
| FR-038 en FR-039 (vragen aan het systeem) | `live/desktop.ts`, `open-folder-button.tsx`, `platform.ts` | Geen |
| FR-040 en FR-041 (links, fouten) | `external-link.tsx`, `prose-html.tsx`, `markdown.ts` (`externalLinkHref`), `link.ts` (`openableLink`), `links.ts` (`normalizeLinkUrl`), `session-model.ts` (`webUrl`), `file-links.ts` (`markdownLinkTarget`), `live/desktop.ts` (`openExternal`), `open-external.mjs`; voor andere links `setWindowOpenHandler` in `schil/main.mjs` (`BG-18`) | `markdown.test.ts` en `units.test.ts` van `packages/bonzaiwork-today` voor welke adressen; `connections.test.tsx` voor het inlogadres; het openen zelf, een klik op een andere link en de fouten geen |
| FR-042 (antwoord controleren) | `live/desktop.ts` | Geen |
| FR-043 tot en met FR-045 (de bouw) | `package.mjs`, `electron-builder.bonzaiwork.mjs` | De CI bouwt met `--dir --linux`; andere doelen geen |
| FR-046 tot en met FR-048 (de verpakking) | `electron-builder.bonzaiwork.mjs` | Alleen dat de Linux-app start; teksten en id geen |
| FR-049 (iconenbewaking) | `electron-builder.bonzaiwork.mjs` (`OUR_ICONS`, `withOurIcons`) | `smoke-packaged.mjs` voor de Linux-iconen; de meldingen geen |
| FR-070 (schermen van schijf) | `vite.config.ts` (`base`), `src/lib/router.ts` (de hash), `main.mjs` van upstream (`loadFile`) | `smoke-packaged.mjs`: zonder relatieve paden komt het welkomscherm er niet |
| FR-050 tot en met FR-052 (iconen) | `make-icons.mjs` | `make-icons.mjs --check` |
| FR-053 en FR-054 (smoketest) | `smoke-packaged.mjs` | Is zelf de test |
| FR-055 tot en met FR-059 (git) | `fetch-git.mjs` | CI-stap op de meegeleverde git, alleen `linux-x64`; `units.test.ts` voor de paden |
| FR-060 (eerdere git) | `package.mjs` | Geen |
| FR-061 tot en met FR-063 (installeren) | Geen code; `release-notes.md` | Geen |
| FR-064 en FR-065 (schakelen) | De hooks van elk onderdeel; `release-features.ts`; `packages/features/src/registry.ts` | `server-hooks.test.ts` voor de vlaggen; verder in de andere onderwerpen |
| FR-066 (alleen voor tests) | `packages/bonzaiwork-brains/src/` | Geen |
| FR-067 en FR-068 (ontwikkelen) | `vite.config.ts`, `backend/select.ts`, `live/index.ts` | Geen |
| FR-069 (regels voor Windows) | `docs/bonzaiwork/windows.md` §4; `platform` als parameter, zoals in `bundledGit` | `units.test.ts` voor de paden van git |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

| Nodig | Waarvoor | Specificatie |
|---|---|---|
| De schil en de server van OpenWork, met het aanhaakpunt voor hooks en de twee wijzigingen in de schil | Alles | [upstream-fork](../upstream-fork/spec.md) |
| `readSettings` en de vorm van een `KeyStore` | De bouw en de entry | [litellm-en-keys](../litellm-en-keys/spec.md) |
| Schermen die zonder server draaien, met een interface voor de backend | Iets om te verpakken | [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| De keuze van de engine en de hook voor zijn database | `FR-028` | [engine-en-toegang](../engine-en-toegang/spec.md) |

Wie erop bouwt: elk onderwerp met een hook, want de bundel met hooks bevat ze allemaal.

### 15.2 Volgorde

1. **`readSettings` en `SERVER_ENVIRONMENT_DEFAULTS`**, met tests. Bouw en app delen ze.
2. **De entry**, met `build-electron-entry.mjs`. Start hem los met de Electron van upstream en controleer: de hooks laden, de
   naam van het sleutelhanger-item, de datamap.
3. **De brug** (`live/desktop.ts`) en `resolveConnection`.
4. **De builder-config** met `--dir`. Eerst de schermen en de entry, dan de identiteit, dan `publish: null`.
5. **De smoketest**, zodra er een Linux-app is. Begin met drie controles: het venster opent, het ingebakken adres staat er, geen
   verkeer naar buiten.
6. **De updater uit**, met de controle in de smoketest.
7. **Git**: `fetch-git.mjs`, `bundledGit`, de tests van `packages/bonzaiwork-brains` op de uitgedunde git.
8. **De iconen** en hun bewaking.
9. **De naam op macOS**, op een echte Mac.
10. **Het bestand met instellingen**, met tests.
11. **De knoppen** voor mappen en links.

Kies bij een herbouw de definitieve `appId`, gebruikersmap en naam van het sleutelhanger-item vóór de eerste gebruiker. Daarna
kost dat elke gebruiker zijn key (OV-01).

### 15.3 Valkuilen

Uit de eerste bouw, volgens de documenten en het commentaar:

- **De naam te vroeg zetten.** `app.setName` ná de import maar vóór `ready`, of `OPENWORK_ELECTRON_APP_NAME`, verandert het
  sleutelhanger-item. Bestaande keys zijn dan niet meer te lezen.
- **Traag werk afwachten vóór de import.** Dan ligt de naam van het sleutelhanger-item mogelijk vast voordat `main.mjs` de naam
  "OpenWork" zet. Het commentaar in `entry` verbiedt het daarom.
- **De datamap te vroeg lezen.** `app.getPath("userData")` geeft vóór de import een ander pad.
- **`OPENCODE_DB` voor het hele proces.** De oude engine kan de database van de engine (OpenCode v2) niet openen; de verpakte
  app startte niet.
- **`extends` in electron-builder.** Lijsten worden samengevoegd: twee sets schermen in `app-dist`.
- **Absolute paden in de schermen.** Onder `file://` laadt dan geen script of stijl en blijft het skelet staan (`FR-070`).
- **Een kale `return` in `registerUpdaterIpc`.** Het hoofdproces roept twee functies uit het resultaat aan (§6.2).
- **Een gewone weblink in de schermen.** De preload vangt hem af en er gebeurt niets.
- **`app.getPath("downloads")` in een leeg Linux-profiel.** Zonder `user-dirs.dirs` is dat de thuismap; de smoketest maakt dat
  bestand daarom zelf.
- **Een bericht sturen voordat de engine de modellen heeft.** De smoketest herlaadt de pagina eerst.
- **De ssh van git op Windows.** Die kent de sleutels van de gebruiker niet.
- **PNG in de kleine ingangen `icp4`, `icp5` en `icp6` van een `icns`.** macOS kan die vervormd tonen; gebruik `ic04` en `ic05`
  met ARGB.

Afgeleid uit de code; doe het bij een herbouw anders:

- **Schrijf `bonzaiwork-git.json` als laatste**, na `git --version` (`BG-03`).
- **Vergelijk bij een eerdere git ook `sha256` en `https: false`**, niet alleen `target` (`BG-17`).
- **Keur de instellingen vóór de lange bouw** (`BG-14`).
- **Importeer op Windows via een `file:`-URL**, en start een programma niet via een shell zonder aanhalingstekens (`BG-08`).
- **Houd elke klik op een link in een antwoord tegen** (`preventDefault`), ook als de app hem niet opent, en open alleen de
  toegestane soorten zelf. Nu opent de schil wat de app laat lopen (`BG-18`). Haal `data-external-href` weg uit ruwe HTML, of toets
  de waarde vóór het openen.
- **Geef de melding na 20 pogingen een knop** (`BG-13`) en meld het als "Show in folder" mislukt (`BG-12`).
- **Lees de datamap op één plek.** Nu zit de sleutelopslag vast aan `userData` (`RG-18`) en leest elke hook
  `BONZAIWORK_STATE_DIR` zelf. In de desktop-app is die altijd gevuld; zonder desktop-app werkt een lege waarde per onderdeel
  anders (`FR-024`). Houd één regel aan: leeg is niet gezet.

  | Waar | Bij een lege waarde | Thuismap |
  |---|---|---|
  | `packages/bonzaiwork-brains/src/server-hooks.ts`, `packages/bonzaiwork-connections/src/hooks.ts` | `~/.bonzaiwork` (`?.trim() \|\|`) | `homedir()` |
  | `hooks/engine-history.ts` | `~/.bonzaiwork` (`?.trim() \|\|`) | `HOME` uit de omgeving, anders `homedir()` |
  | `packages/bonzaiwork-routines/src/routines.ts` | Een leeg pad, zonder spaties weg te halen (`??`) | `homedir()` |
  | `packages/bonzaiwork-today/src/hooks.ts` | Een leeg pad (`?.trim() ??`) | `homedir()` |

### 15.4 Wat de tests als aanvaller bewaken

| Aanval | Verwacht | Test |
|---|---|---|
| De omgeving zet `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE=true` | De app meldt `remotePersonalStorage: false` | `smoke-packaged.mjs` |
| De schermen roepen de updater aan | De aanroep mislukt: er is niets geregistreerd | `smoke-packaged.mjs` |
| Een verzoek naar buiten | De proxy schrijft het op en weigert; `*.openworklabs.com` laat de test falen | `smoke-packaged.mjs` |
| Het rapport vragen zonder host-token | 401 of 403 | `smoke-packaged.mjs` |
| De key in een rapport | Komt er niet in voor | `smoke-packaged.mjs` |
| Een geheime waarde in een fout bestand met instellingen | De melding toont hem niet | `build-env.test.mjs` |
| Een echt adres in het voorbeeldbestand | De test faalt | `build-env.test.mjs` |
| `NODE_OPTIONS` in het bestand met instellingen | De bouw weigert en zet niets | `build-env.test.mjs` |
| Een gedeelde database van een andere OpenCode | Blijft ongemoeid | `downstream-hooks.test.ts`, `smoke-packaged.mjs` |
| Een `file:`-adres als inlogadres | Opent niet | `connections.test.tsx` |

Schrijf bij een herbouw ook de ontbrekende: een beschadigd archief van git, een icoon van upstream in de configuratie, een key die
een herstart overleeft, en `OPENWORK_DISABLE_UPDATER=0` in de omgeving.

### 15.5 Wat je niet overneemt

- `BONZAIWORK_ELECTRON_BUILD`: niets leest hem.
- De oorzaak `bonzaiwork-startup` bij een herstart: upstream kent hem niet en schrijft hem niet op.
- De bouw van de schermen van OpenWork, als de bouw van upstream die stap laat overslaan (`BG-16`).
- Het `SIGKILL` aan het eind van de smoketest: dat wordt nooit gestuurd, want `app.killed` is al waar na `SIGTERM` (afgeleid).
- De verwijzing in de README naar de bundel van `packages/bonzaiwork-litellm` (`K5`).
- Menu-items die in Bonzai niets doen: "Settings...", "Toggle Sidebar" en de zoom (`RG-12`).
- De aanmelding voor `openwork://`, zolang de app er niets mee doet (`BG-07`, OV-03).

## 16. Open werk

De open vragen OV-01 tot en met OV-09 staan in [spec.md](spec.md) §14, de grenzen in §12. Nog te bouwen of te doen:

| Werk | Stand | Waar beschreven |
|---|---|---|
| Definitieve `appId`, ondertekenen, aanmelden bij Apple | **[OPEN]** | `O4`, OV-01 |
| Een releasecommando dat het releasedoel en het updatetoken uit `build.env` leest | **[VOORSTEL]** | `bouwinstellingen-in-een-bestand` |
| Een eigen updatekanaal | **[OPEN]** | [release-switch.md](../teamkennis/release-switch.md), OV-01 |
| Een versienummer per release | **[OPEN]** | OV-05 |
| De poort voor ontwikkelaars sluiten | **[OPEN]**; vraagt een wijziging in upstream en een andere weg voor de smoketest | OV-02 |
| Niet meer aanmelden voor `openwork://` | **[OPEN]** | OV-03 |
| Een Windows-stap in de CI, en de lijst op een echte machine | **[VOORSTEL]** | [windows.md](../../windows.md) §3 (de lijst) en §5 (de stap in de CI), OV-07 |
| De eerste echte installer maken en testen, per systeem | Niet vastgesteld of dat gedaan is | OV-09 |
| Een kapotte git niet laten meegaan | Fout in de code, niet gemeld in een ander document | `BG-03` |
| Een eerdere git met HTTPS of van een oudere versie niet laten meegaan | Fout in de code, niet gemeld in een ander document | `BG-17` |
| Elke klik op een link in een antwoord tegenhouden, zodat tekst van de AI geen lokaal bestand of programma opent | **[OPEN]**; eerst nagaan in een verpakte app | `BG-18`, en OV-01 en OV-11 van [documentpaneel](../documentpaneel/spec.md) |
| Bouwen op Windows | Vermoedelijk kapot, niet geprobeerd | `BG-08` |
| Documenten bijwerken: README "Bevindingen" en "Ontwikkelen", `app-naam`, `naam-pas-na-ready`, `git-meegeleverd`, `release-notes.md`, de lijst `WATCH` | Verouderd | [spec.md](spec.md) §13 en §12 hierboven |
