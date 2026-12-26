# De mobiele app: plan (voorstel)

Hoe de iPhone-app gebouwd zou worden, volgens het voorstel van 3 december 2026. **Er is niets van gebouwd.** Wat de app doet
en waarom, staat in [spec.md](spec.md); de nummers `US-…`, `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `OV-…` en `K…` verwijzen daarheen.

| | |
|---|---|
| **Status** | **[VOORSTEL]** Niet gebouwd. Geen pakket, geen iOS-project, geen route, geen scherm, geen test, geen verslag van fase 0 |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`mobiele-app-plan.md`](../../mobiele-app-plan.md) (3 december 2026; op 4 december ging er een functie uit) en de [verwijzing in de kennisbank](../../kennisbank/knowledge/references/mobiele-app-plan.md) |
| **Architectuur in de kennisbank** | Er is geen concept over dit onderwerp. Waar het op aansluit: [`ui-app`](../../kennisbank/knowledge/architectuur/ui-app.md), [`server-hooks`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`upstream-laag`](../../kennisbank/knowledge/architectuur/upstream-laag.md), [`release-stroom`](../../kennisbank/knowledge/architectuur/release-stroom.md) |

## Hoe je dit leest

- **Heel dit plan is [VOORSTEL].** De zinnen staan in de tegenwoordige tijd omdat ze zeggen hoe het gebouwd moet worden.
  Alleen waar **"code nu"** staat, gaat het over code die op de peildatum bestaat en is nagelezen.
- `P§5.2` is een paragraaf van `mobiele-app-plan.md`, `P-K3` keuze K3 en `P-KV1` vraag KV1 uit dat plan. `K1`, `K2`, …
  zonder `P-` zijn de tegenspraken in §13 van de specificatie.
- **"Afgeleid"** betekent: het volgt uit het voorstel of uit de code, maar staat er niet. **"Werknaam"** betekent: het
  voorstel noemt het gegeven, maar geen naam; de naam hier is alleen bedoeld om het op te kunnen schrijven. **"Niet
  gekozen"** betekent dat het voorstel het openlaat. Wie dit bouwt, legt die punten eerst vast (§16).
- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer. De regelnummers in
  het voorstel zijn van 3 december 2026 en kloppen vaak niet meer.
- De Nederlandse schermteksten zijn werkteksten uit het voorstel, geen teksten van de app (`OV-13`).
- Afkortingen voor paden:

  | Afkorting | Pad | Bestaat |
  |---|---|---|
  | `remote/` | `packages/bonzaiwork-remote/` | nee |
  | `ios/` | `apps/bonzaiwork/ios/` | nee |
  | `native/` | `apps/bonzaiwork/src/native/` | nee |
  | `app/` | `apps/bonzaiwork/src/` | ja |
  | `live/` | `apps/bonzaiwork/src/backend/live/` | ja |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` | ja |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` | ja |
  | `feedback/` | `packages/bonzaiwork-feedback/` | ja |
  | `server/` | `apps/server/src/` (de OpenWork-server) | ja |
  | `electron/` | `apps/desktop/electron/` (de shell van OpenWork) | ja |
  | `<state>` | de map in `BONZAIWORK_STATE_DIR`; in de app `<userData>/bonzaiwork` (`desktop-main/main.ts`) | ja |

- Er zijn geen hulpmiddelen van de AI in dit onderwerp.

## 1. Samenvatting

Er komen drie stukken bij, en OpenWork verandert niet.

- **De poortwachter**, een nieuw pakket `@bonzaiwork/remote` in `remote/`. Hij draait op de Mac in het proces van de server,
  luistert op een vaste poort op `127.0.0.1` en stuurt alleen door wat op zijn lijst staat. Tailscale Serve wijst naar hem.
  Het pakket levert ook de routes waarmee de Mac telefoontoegang instelt en telefoons koppelt.
- **De Mac-kant van de app**: een groep in Settings (`app/features/settings/group-telefoon.tsx`), `Backend.remote` in de
  live-backend en de demo, en een bron in het hoofdproces die de Mac wakker houdt.
- **De iOS-app**: een Capacitor-schil in `ios/` met dezelfde React-code, gebouwd met `VITE_BONZAIWORK_TARGET=ios`. In de
  live-backend komt een derde verbindingsbron, "remote", met een verbindingsstatus voor de hele app, koppelschermen,
  sloten en een laag voor de sleutelhanger, de camera en het toetsenbord.

De bouw gaat in fasen: eerst meten op echte apparaten (0), dan de poortwachter (1), dan de iOS-app (2), dan TestFlight via de
CI (3). Fase 0 kan het ontwerp nog omgooien: of een antwoord woord voor woord binnenkomt in het webvenster van iOS, is niet
gemeten.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime op de Mac | TypeScript. De poortwachter gebruikt `node:http` en draait in het hoofdproces van Electron, net als de server en de hooks |
| Pakket `@bonzaiwork/remote` | Zelfde opzet als `@bonzaiwork/feedback` (code nu): `private`, `type: module`, export `./src/index.ts`, `test` = `bun test`, `typecheck` = `tsc -p tsconfig.json --noEmit` |
| App | Dezelfde React-code als de desktop, met Vite. Extra bouwdoel `ios` |
| iOS-schil | Capacitor 9 als de plug-ins meekunnen, anders 8.6.x (onderhoud tot 30 mei 2027). Keuze in fase 2 |
| Eisen van Capacitor 9 | Xcode 27 (macOS Tahoe 26.6 of nieuwer), iOS 16 of nieuwer, Node 24 |
| Plug-ins | `@capacitor/app`, `@capacitor/browser`, `@capacitor/barcode-scanner`, `@capacitor/keyboard`, `@capacitor/status-bar`, en een eigen plug-in in Swift voor sleutelhanger en Face ID |
| QR-code tekenen op de Mac | Een kleine bibliotheek, niet gekozen. Minstens 3 dagen oud (`minimumReleaseAge: 4320` minuten in `pnpm-workspace.yaml`, code nu) en zonder bouwscript |
| Swift-pakketten | Swift Package Manager. CocoaPods alleen als de symlinks van pnpm het onmogelijk maken |
| Netwerk | Tailscale op Mac en iPhone; Tailscale Serve geeft HTTPS op `https://<mac>.<tailnet>.ts.net` |
| Opslag | Eén bestand op de Mac in `<state>/remote/`; de sleutelhanger en `localStorage` op de iPhone |
| Engine | OpenCode v2, via de proxy van de server (`/workspace/:id/opencode2/*`). Er verandert niets aan |
| Testen | `bun test` met een nagebootste server, een e2e tegen de echte server, Vitest, headless Chromium op 390×844, de Simulator in de CI, een echte iPhone |
| Platformen | iPhone met iOS 16 of nieuwer, alleen staand; een Mac als host. Windows en Linux als host noemt het voorstel niet |

## 3. Toets aan de harde eisen

De eisen staan in [`harde-eisen`](../../kennisbank/knowledge/eisen/harde-eisen.md) en
[`gouden-regel`](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Hoe het voorstel eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | **Wijkt af.** Tailscale is een extra app op Mac en iPhone. De desktop-app zelf blijft zelfstandig | Open: `OV-02`. Geldt alleen voor wie een telefoon koppelt |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork` | – |
| **E3** Upstream blijft mergebaar | De poortwachter staat voor de server in plaats van erin. Geen nieuwe rij in `PATCHES.md` | Kiest de eigenaar voor een vlag in het featureregister (`OV-15`), dan veranderen vier bestanden van OpenWork waarvoor al een rij bestaat (§10.3) |
| **E4** Alleen LiteLLM | De telefoon kiest uit dezelfde modellen; de engine en de proxy blijven op de Mac | De weg naar LiteLLM staat niet op de lijst |
| **E5** Keys in de sleutelhanger van de computer | De Bonzai Key verlaat de Mac niet, en geen enkele route geeft hem terug | – |
| **E6** Geen verkeer naar de OpenWork-cloud | De telefoon praat alleen met de Mac | Tailscale is een eigen dienst; verkeer kan via een tussenstation van Tailscale gaan **[NIET GEMETEN]** |
| **E7** Geen code uit `/ee` | Niets uit `/ee`, ook niet `packages/remote-sessions` | – |
| Gouden regel: importeren, niet aanpassen | Nieuwe code in `packages/bonzaiwork-remote` en `apps/bonzaiwork`; de routes komen binnen via het bestaande aanhaakpunt | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | Schakelaar per gebruiker, standaard uit, plus `BONZAIWORK_REMOTE=0` per installatie | De iOS-app zelf heeft er geen: hij bestaat alleen voor wie een uitnodiging heeft (FR-088) |
| `AGENTS.md`: vertrouwelijkheid | Nepnamen in verslagen, tests en schermafbeeldingen; het team-id van Apple buiten het projectbestand (§5.5) | – |
| `DESIGN.md` | De regels die het voorstel noemt: P4 (op slot met reden), P10 (schermafbeeldingen), C5, C6 (fouten) | Een telefoonweergave krijgt later een eigen ontwerp (V3-11): `OV-14` |

## 4. Architectuur

### 4.1 Het geheel

```
 iPhone                                      Mac
 ──────                                      ───
 iOS-app (Capacitor, WKWebView)
   herkomst capacitor://localhost
   dezelfde React-code, ingebouwd
   token en gateKey uit de sleutelhanger
        │ HTTPS · Authorization: Bearer owt_…
        ▼
 Tailscale-app (VPN) ═══ tailnet ═══► Tailscale Serve     https://<mac>.<tailnet>.ts.net (443 of 8443)
                                        │ http; Host blijft <mac>.<tailnet>.ts.net
                                        │ + Tailscale-User-Login, X-Forwarded-For
                                        ▼
                                      Poortwachter        127.0.0.1:<vaste poort>      NIEUW, in het proces van de server
                                        │ Host → Funnel → Origin → OPTIONS → ping → login → koppelen
                                        │ → token → apparaat → lijst → doorsturen
                                        ▼
                                      OpenWork-server     127.0.0.1:<wisselende poort>  ongewijzigd
                                        ├─ /workspace/:id/opencode2/* ─► engine (OpenCode v2) ─► LiteLLM
                                        └─ /bonzaiwork/*              ─► hooks van BonzaiWork
                                                                          └─ /bonzaiwork/remote/*   NIEUW

 Mac-app (Electron) ── host-token ──► /bonzaiwork/remote/settings, devices, pairings
 hoofdproces: keep-awake-source ◄── globaal symbool ── @bonzaiwork/remote
```

### 4.2 Onderdelen en wie wat aanroept

| Onderdeel | Taak | Roept aan | Wordt aangeroepen door |
|---|---|---|---|
| `remote/src/gate.ts` | De poortwachter: luisteren, controleren, doorsturen; ping, koppelen en `self` zelf afhandelen; open verbindingen per telefoon bijhouden | `devices.ts`, `tailscale.ts`, de server op loopback | Tailscale Serve; `routes.ts` |
| `remote/src/devices.ts` | Gekoppelde telefoons, verwachte login, `gateKey`, `pendingRevoke`; atomisch schrijven | het bestandssysteem | `gate.ts`, `routes.ts` |
| `remote/src/tailscale.ts` | Het commando `tailscale` vinden en uitvoeren: adres, login, `whois`, zelftest | `tailscale` | `gate.ts`, `routes.ts` |
| `remote/src/routes.ts` | De routes `/bonzaiwork/remote/*` voor de Mac-app; maakt en trekt tokens in | `POST /tokens`, `DELETE /tokens/:id` op loopback; de poortwachter | de Mac-app, en de telefoon voor `status` |
| `hooks/src/server-hooks.ts` | Voegt de routes toe en start de poortwachter, met een eigen `catch` | `remote/` | de server, via `OPENWORK_SERVER_HOOKS` |
| `desktop-main/keep-awake-source.ts` | De Mac wakker houden op netstroom | Electron | `remote/`, via een globaal symbool |
| `group-telefoon.tsx` | De groep in Settings op de Mac | `Backend.remote` | de instellingenpagina |
| `live/connection.ts` | Kiest de verbinding: desktop, remote of dev | de bridge van Electron, `native/`, de URL | `createLiveBackend` |
| `live/connectivity.ts` | De verbindingsstatus, alleen bij "remote" | ping met bewijs | alle schermen van de iOS-app |
| `features/pairing/*` | Koppelen, "Mac niet bereikbaar", bijwerken, ontkoppelen | `native/`, de poortwachter | `main.tsx` |
| `native/*` | Sleutelhanger, Face ID, QR-scan, voorgrond en achtergrond, links, toetsenbord, statusbalk | Capacitor-plug-ins | de iOS-build; in ontwikkeling een neplaag |

### 4.3 Eén poortwachter per proces

De server en zijn hooks starten bij een herstart opnieuw in hetzelfde Electron-proces. De poortwachter mag dan niet twee keer
luisteren. Daarom is er één per proces, onder een globaal symbool, zoals `KEY_STORE_GLOBAL` in `packages/bonzaiwork-litellm/src/keys.ts`
en `DIAGNOSTICS_SOURCE_GLOBAL` in `feedback/src/diagnostics.ts` (code nu).

Wat het aanhaakpunt biedt (code nu, `server/downstream-hooks.ts`):

- `loadDownstreamServerHooks` roept bij elke start van de server de fabriek opnieuw aan. De routes en hun handlers zijn dus
  nieuw; ze moeten de poortwachter via het symbool opzoeken en geen eigen exemplaar vasthouden (afgeleid).
- `start(host)` krijgt `host.port`, de poort die de server echt heeft. Bij elke start geeft de hook die door.
- **Er is geen aanroep als de server stopt.** De poortwachter merkt dat pas als doorsturen naar de oude poort mislukt. Dat
  is het moment voor 503 (afgeleid).
- Een route van een hook kent alleen `none`, `client` en `host-token` (`DownstreamRouteAuth`), en krijgt het `Request` zelf.
  Zo kan de route die bevestigt het host-token uit het verzoek lezen.

### 4.4 Eén verzoek van de telefoon

1. De app doet `fetch("https://<mac>.<tailnet>.ts.net/…")` met het telefoontoken als Bearer. iOS stuurt het door de VPN van
   Tailscale.
2. Tailscale Serve stuurt het naar `http://127.0.0.1:<vaste poort>`. Serve laat de kop `Host` staan, zet `X-Forwarded-For` op
   het tailnet-adres van de iPhone, haalt vervalste koppen `Tailscale-User-Login` weg en zet de echte erin. Via Funnel, vanaf
   de Mac zelf en vanaf een getagd apparaat komt er geen login mee (P§4, uit de documentatie en broncode van Tailscale;
   **[NIET GEMETEN]**).
3. De poortwachter loopt zijn controles af (§7.3).
4. Hij stuurt het verzoek ongebufferd door naar de server, met alleen de toegestane koppen. De server controleert het token
   opnieuw (`requireClient`, scope `collaborator`) en handelt het af zoals voor de desktop.
5. Het antwoord gaat ongebufferd terug, met de CORS-koppen van de poortwachter in plaats van die van de server.

### 4.5 Het voorstel en de code van nu

| Punt | Code nu |
|---|---|
| Adres van de server | `127.0.0.1` met een wisselende poort: eerst de huidige, dan een onthouden poort per werkmap, anders een vrije (`resolveOpenworkPort`, `electron/runtime.mjs`) |
| Omgeving van de server | `corsOrigins: ["*"]`, `approvalMode: "auto"` (`electron/runtime.mjs`) |
| CORS | `withCors` in `server/server.ts` zet `Access-Control-Allow-Origin: *` en `Vary: Origin`, zonder `Access-Control-Max-Age` |
| Tokens | `TokenService` in `server/tokens.ts`; een token is `owt_` plus 32 hextekens. De server bewaart alleen de SHA-256 |
| Backendkeuze | `wantsLive` in `app/backend/select.ts`: live met de bridge van Electron, of in ontwikkeling met `?server=` en `?token=`; anders de demo. Een iOS-build toont nu dus de demo (RG-14) |
| Alleen-lezen | `readOnly` = er is geen host-token (`fetchStatus` in `live/index.ts`). `headers` in `live/http.ts` weigert een beheeractie dan zelf met `read_only`, vóór er iets verstuurd wordt |
| Opstartfout | `main.tsx` zet de foutmelding als kale tekst in `#root` |
| Live stroom | `followEvents` in `live/engine.ts`: `fetch` met `getReader`, geen bewaking van een stille stroom |

## 5. Opslag en schijfindeling

Van dit onderwerp staat er **nu niets op schijf**. Alles in §5.1 tot en met §5.3 en §5.5 is **[VOORSTEL]**.

### 5.1 Op de Mac: `<state>/remote/devices.json`

Rechten `0600`, atomisch geschreven. Een onleesbaar bestand geeft een lege lijst en een regel in het log (NFR-04, RG-05). Alleen
`remote/src/devices.ts` schrijft het. Het voorstel noemt de gegevens, niet de veldnamen; behalve `gateKey` en `pendingRevoke` zijn
dit werknamen.

| Veld | Type | Betekenis |
|---|---|---|
| `version` | getal | Versie van het bestand (afgeleid; het voorstel noemt er geen) |
| `expectedLogin` | tekst of `null` | De login van de Mac zelf; de enige die mag verbinden |
| `gateKey` | tekst | Geheim voor het bewijs van de poortwachter. Eén voor alle telefoons (BG-13, `OV-17`) |
| `devices[]` | lijst | De gekoppelde telefoons |
| `devices[].tokenId` | tekst | Het id van het token bij de server (een UUID, code nu) |
| `devices[].name` | tekst | De naam die de gebruiker gaf |
| `devices[].hash` | tekst | SHA-256 van het token. Moet gelijk zijn aan wat `hashToken` in `server/utils.ts` geeft (hex) als je ze wilt vergelijken (afgeleid) |
| `devices[].login` | tekst | De login van Tailscale bij het koppelen |
| `devices[].stableId` | tekst of `null` | Het apparaat (StableID van Tailscale); `null` zonder het commando `tailscale` |
| `devices[].pairedAt` | getal | Gekoppeld op |
| `devices[].lastSeenAt` | getal | Laatst gezien; hierop rust de 30 dagen (FR-077) |
| `pendingRevoke[]` | lijst van tekst | Id's van tokens die weg zijn maar die de server nog kent (FR-076) |

```json
{
  "version": 1,
  "expectedLogin": "<login>",
  "gateKey": "<geheim>",
  "devices": [
    { "tokenId": "<uuid>", "name": "iPhone werk", "hash": "<64 hextekens>", "login": "<login>",
      "stableId": "<stable-id>", "pairedAt": 1767225600000, "lastSeenAt": 1767229200000 }
  ],
  "pendingRevoke": ["<uuid>"]
}
```

**Is het bestand weg of onleesbaar, dan is ook de `gateKey` weg** (afgeleid; het voorstel beschrijft het niet). Een gekoppelde telefoon met de
oude sleutel ziet dan alleen een fout bewijs. Hij stuurt zijn token niet, krijgt dus nooit 401 en komt nooit bij "Opnieuw koppelen": hij
blijft op "Mac niet bereikbaar" staan. Dat scherm heeft daarom ook een weg nodig om de koppeling op de telefoon te wissen en opnieuw te
koppelen. Nog te beslissen (`OV-17`, RG-05).

**Niet gekozen:** in welk bestand de schakelaar, het adres van de Mac en "Houd de Mac wakker" staan. Het voorstel zegt alleen dat
`PUT /bonzaiwork/remote/settings` ze zet. Ze moeten een herstart overleven (afgeleid): zonder schakelaar en adres luistert de
poortwachter na een herstart niet.

### 5.2 Alleen in het geheugen van de Mac

| Gegeven | Hoe lang |
|---|---|
| Koppelcode, met de naam en het moment van verval | 2 minuten, één keer |
| Bij een ingeruilde code: login en apparaat | tot de koppeling klaar is of vervalt |
| Het nieuwe token zelf, tussen bevestigen en ophalen | niet gekozen (K6, `OV-17`). Nooit op schijf, want het bestand bevat alleen de hash |
| Lopende antwoorden en stromen per token, om ze bij ontkoppelen af te breken | zolang ze open zijn |
| Uitkomst van `whois`, per tailnet-adres | kort; hoe lang is niet gekozen (§7.3, regel 11) |
| Tellers van mislukte pogingen, per login en per IP | niet gekozen |
| De poort van de server | tot de volgende start van de server |

Dat de koppelcode alleen in het geheugen staat, is afgeleid: hij leeft 2 minuten en `devices.json` noemt hem niet.

### 5.3 Op de iPhone

| Plek | Wat | Regels |
|---|---|---|
| Sleutelhanger | Het telefoontoken en de `gateKey` | `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`: alleen dit apparaat, alleen ontgrendeld, niet naar iCloud |
| Niet gekozen | Het adres en de naam van de Mac | Nodig bij elke start, maar het voorstel zegt niet waar ze staan. Geen geheim, maar ze horen wel bij de koppeling: in hetzelfde item bewaren en samen wissen ligt voor de hand (afgeleid) |
| `localStorage` van het webvenster | Projectgegevens, los van de Mac (`P-K13`), en wat de app nu ook op de desktop bewaart, zoals het thema (`bonzaiwork.theme`) | Nooit het token of de `gateKey` |
| Geheugen | Het token, in één module | Nooit in React-state, querysleutels, foutobjecten, een URL of een log (FR-036) |

`@capacitor/preferences` valt af: dat is `UserDefaults`, geen sleutelhanger.

Code nu: `deviceMetaStore` in `live/meta.ts` bewaart projectgegevens onder een sleutel met het adres van de server erin. Op de
telefoon is dat `<mac>.<tailnet>.ts.net`, dus de sleutel blijft gelijk zolang de Mac zijn naam houdt (afgeleid). Vorm per project:
`description`, `color`, `icon`, `pinned`, `archivedAt`, `pinnedChatIds`, `archivedChatIds`, `chatNotes`, `client`, `links`. Zie
[frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).

### 5.4 Bestaande bestanden die het voorstel gebruikt (code nu)

| Bestand | Inhoud | Wat het voorstel ermee doet |
|---|---|---|
| `tokens.json`, naast de configuratie van de server of in `OPENWORK_TOKEN_STORE` | `{schemaVersion: 1, updatedAt, tokens: [{id, hash, scope, createdAt, label?}]}` (`TokenStoreFile`, `server/tokens.ts`) | Elk telefoontoken staat erin met scope `collaborator` en label `BonzaiWork-telefoon: <naam>`. Alleen de server schrijft het |
| `openwork-server-tokens.json` in `userData` | Host-, client- en owner-token van de desktop | Alleen lezen, en alleen in de proef van fase 0. Gaat nooit naar de telefoon |
| `openwork-server-state.json` in `userData` | De onthouden poort per werkmap | Alleen in fase 0, om de poort te vinden |

### 5.5 In de repository

- `ios/` met het door `cap add ios` gemaakte `.gitignore`; `Package.resolved` gaat mee, zodat de CI dezelfde versies bouwt.
- `apps/bonzaiwork/.gitignore` krijgt `dist-ios/`, `*.p8`, `*.p12`, `*.cer`, `*.mobileprovision` en `ios/App/Local.xcconfig`. Code nu
  staan er alleen `dist-electron/`, `resources/git/`, `resources/.cache/` en `build.env`.
- `DEVELOPMENT_TEAM` komt uit `ios/App/Local.xcconfig` (niet in git) of uit een variabele van de CI, nooit uit `project.pbxproj`.

## 6. Levensloop

### 6.1 De Mac start (FR-008, FR-009, FR-048)

1. `hooks/src/server-hooks.ts` start de hooks. De poortwachter krijgt de nieuwe poort van de server. Faalt hij, dan logt zijn
   eigen `catch` dat en draait de rest door, zoals de andere onderdelen nu al doen.
2. Staat `BONZAIWORK_REMOTE` op `0`: niets starten, `killed: true` in de status, groep verborgen. Klaar.
3. Staat de schakelaar uit: niet luisteren. Klaar.
4. Zijn het adres en de verwachte login bekend en staat Funnel uit voor de poort, dan luistert hij op
   `127.0.0.1:<vaste poort>`. Ontbreekt er iets of staat Funnel aan: niet luisteren, en de reden in de status.
5. Is de poort bezet: niet luisteren, melden in de groep (FR-015).
6. Stond "Houd de Mac wakker" aan en is er netstroom, dan houdt het hoofdproces de Mac wakker.

### 6.2 Telefoontoegang aanzetten (US-1)

1. De gebruiker zet de schakelaar aan: `PUT /bonzaiwork/remote/settings` met het host-token.
2. `tailscale.ts` zoekt het commando (volgorde in FR-012) en leest `tailscale status --json`: het adres uit `Self.DNSName`, de login
   uit `LoginName` van de gebruiker van `Self`. De veldnamen moet fase 0 bevestigen **[NIET GEMETEN]**.
3. Is het commando er niet, of duurt het langer dan 3 seconden, dan typt de gebruiker adres en login. De controle op het
   apparaat valt weg en de groep zegt dat (BG-05). Dat een time-out hetzelfde is als "niet gevonden", is afgeleid.
4. De login wordt vastgelegd. Nooit uit het eerste verzoek: dan zou de eerste beller bepalen wie er mag.
5. De poortwachter gaat luisteren. De groep toont `tailscale serve --bg <vaste poort>` met een kopieerknop.
6. "Houd de Mac wakker" gaat mee aan.

### 6.3 De zelftest (FR-016 tot en met FR-019)

1. Lees `tailscale serve status --json`.
2. Kijk of `AllowFunnel` aan staat voor de poort. Zo ja: waarschuwen, en de poortwachter stopt met luisteren.
3. Kijk of een doorverwijzing ergens anders heen gaat dan de poortwachter. Wijst er een naar de poort van de server, dan is dat de
   ergste fout: elk token van de desktop werkt dan op afstand.
4. Kijk of Serve naar de poortwachter wijst terwijl die niet luistert.
5. Doe een ping via het adres van Serve en controleer het bewijs. Of een Mac zijn eigen Serve-adres bereikt, is
   **[NIET GEMETEN]**; anders test de gebruiker vanaf de iPhone.

### 6.4 Koppelen (US-2)

```mermaid
sequenceDiagram
  participant M as Mac-app
  participant R as Routes en poortwachter
  participant S as Server
  participant P as iPhone
  M->>R: POST /bonzaiwork/remote/pairings (naam, host-token)
  R-->>M: koppelcode, 2 minuten geldig
  M->>M: QR-code tonen
  P->>P: scannen, QR controleren, "Koppelen met ‹mac› (‹host›)?"
  P->>R: POST /bonzaiwork/remote/pair {code, name}
  R->>R: login en apparaat vastleggen bij de code
  R-->>P: nog wachten
  M->>R: GET /bonzaiwork/remote/pairings/:id
  R-->>M: login en apparaat
  M->>M: "Koppelen met ‹login› op ‹apparaat›?"
  M->>R: POST /bonzaiwork/remote/pairings/:id/confirm (host-token)
  R->>S: POST /tokens {scope: collaborator, label} (host-token van dit verzoek)
  S-->>R: id en token
  R->>R: id en hash bewaren, token kort vasthouden
  R-->>M: bevestigd, zonder token
  P->>R: POST /bonzaiwork/remote/pair (elke 2 s)
  R-->>P: token en gateKey, één keer
  P->>P: beide in de sleutelhanger
  P->>R: GET /bonzaiwork/remote/status
  R-->>P: klaar
```

Bijzonderheden:

1. De code ontstaat pas na de klik op "Koppel een iPhone", niet bij het openen van de groep.
2. De QR-code verdwijnt als het venster de focus verliest en als het feedbackvenster opengaat. De feedback maakt een beeld van
   het venster (`ElectronDiagnosticsSource.captureWindow` in `desktop-main/diagnostics-source.ts`, code nu). In fase 1 onderzoeken:
   `setContentProtection(true)` op het venster zolang de code zichtbaar is.
3. De app vraagt pas toestemming en stuurt pas iets nadat de inhoud van de QR-code klopt (§7.6).
4. Is er al een koppeling met dezelfde StableID, dan gaat het vorige token op `pendingRevoke`, of wordt het meteen ingetrokken: er is
   op dat moment een verzoek met het host-token (afgeleid).
5. Mislukt `POST /tokens`, dan is er geen koppeling. De server geeft 403 `read_only` als hij zelf alleen mag lezen
   (`ensureWritable` in `server/server.ts`, code nu). Wat beide schermen dan tonen, is niet gekozen.
6. Weigeren op de Mac en verlopen tijdens het wachten zijn niet beschreven (`OV-19`).

### 6.5 De app opstarten op de telefoon (FR-037 tot en met FR-039, FR-047)

1. Face ID of de toegangscode.
2. Geen koppeling in de sleutelhanger: "Koppel met je Mac". Klaar.
3. `GET /bonzaiwork/remote/ping?nonce=<n>`, zonder token, hoogstens 5 seconden. Geen antwoord of een verkeerd bewijs: "Mac niet
   bereikbaar". Het token is dan niet verstuurd.
4. `GET /bonzaiwork/remote/status`, met het token:
   - 401: "Opnieuw koppelen";
   - `remoteApi` onder `REMOTE_API_MIN`: "Werk BonzaiWork op je Mac bij"; boven `REMOTE_API_MAX`: "Werk de app bij via TestFlight";
   - netwerkfout: een opstartfout, geen ontbrekende functies.
5. Pas daarna de `probe`-aanroepen die nu al vaststellen wat de server kan. `probe` (`live/http.ts`, code nu) telt alles behalve 404
   en 405 als "bestaat", dus ook 401 en 403, en een netwerkfout als "bestaat niet". Gaan ze vóór stap 4, dan krijgt een ontkoppelde
   telefoon een app die alles lijkt te kunnen, en een slapende Mac een app zonder functies.
   Elke route waar een `probe` op gaat, moet bovendien op de lijst van de poortwachter staan (FR-093). Dat zijn `/bonzaiwork/projects`,
   `/bonzaiwork/routines`, `/bonzaiwork/brains`, `/bonzaiwork/today/settings` en `/bonzaiwork/harness` (`createLiveBackend`, code nu). De eerste
   bestaat niet op de server: een 403 van de poortwachter maakt daar "bestaat" van (§7.4).
6. De app starten met de bron "remote", zonder host-token.

### 6.6 Een bericht sturen (US-3)

Code nu, `chats.send` in `live/index.ts`, en wat er op de telefoon van wordt:

| Stap nu | Op de telefoon |
|---|---|
| Per bijlage `POST /workspace/:id/inbox`, met een time-out van 120 seconden | gaat door |
| `brains.prepare` (`POST /bonzaiwork/brains/:id/pull`, host-token) | De client weigert zelf met `read_only`. `send` slikt elke fout behalve `team_context_blocked`, dus de hele stap valt stil weg, ook met teamkennis uit: vastleggen of ophalen in My agent (`prepareTurn` of `fetchOnly`), de beurt aanmelden (`activity.announce`), de gebeurtenissen van het project volgen (`followSessions`), de teamlaag bijwerken en de vaste context verversen (`refreshGlobalContext`); zie `pull` in `packages/bonzaiwork-brains/src/server-hooks.ts` (BG-12, `OV-18`) |
| `POST …/session/:id/model`, bij **elk** bericht | Staat niet uitdrukkelijk op de lijst van P§5.8. Zonder aanvulling mislukt versturen (BG-10) |
| `POST …/session/:id/agent`, als er een agent gekozen is | idem |
| Met skills: `POST …/session/:id/permission` vooraf | idem |
| `POST …/session/:id/prompt` of `/command` | gaat door |

Het antwoord komt binnen over één stroom per open project: `GET /workspace/:id/opencode2/api/event`. Een toestemmingsvraag wordt
beantwoord met `POST …/session/:id/permission/:requestId/reply`. De server staat dat toe voor `collaborator`
(`assertOpencodeProxyAllowed` in `server/server.ts`, code nu).

### 6.7 Mac weg, en weer terug (US-4)

1. **Terugkeer naar de voorgrond** (of het netwerk meldt "online"): de lopende stroom afbreken met `controller.abort()`, niet wachten
   op `reader.read()`. Meteen een ping met bewijs.
2. **Ping goed**: verbonden. De stroom direct openen, zonder de wachttijd van `followEvents`; mogelijkheden opnieuw proben;
   queries verversen; gemiste berichten uit de geschiedenis halen.
3. **Ping mislukt**: onbereikbaar, met de vijf oorzaken en "Opnieuw proberen".
4. **Tijdens gebruik**: twee netwerkfouten op rij geven meteen onbereikbaar, zonder nieuwe ping (K20).
5. **"Opnieuw proberen"** begint weer bij de ping.
6. **401 op de status**: "Opnieuw koppelen". Dat werkt alleen als het antwoord CORS-koppen heeft: anders ziet het webvenster een
   netwerkfout.

### 6.8 De server start opnieuw (FR-059, RG-04)

1. Doorsturen naar de oude poort mislukt: de poortwachter antwoordt 503 met CORS-koppen.
2. De hook krijgt bij `start` de nieuwe poort en geeft die door. Nieuwe verzoeken gaan daarheen.
3. Code nu: `request` in `live/http.ts` wacht en probeert opnieuw bij 503 met de code `engine_v2_preview_not_running` of `starting`
   (`STARTING_CODES`). Geeft de poortwachter `code: "starting"`, dan wacht de app op de engine (`whenStarting` → `waitForEngine` in
   `live/index.ts`). Dat herstelt vanzelf als `GET /experimental/engine-v2-preview/status` op de lijst staat en de server binnen 45 s terug
   is; anders staat de engine op `failed` tot de gebruiker opnieuw probeert (afgeleid; het voorstel noemt geen code).
4. De open stroom valt weg; `followEvents` opent hem opnieuw.

### 6.9 Ontkoppelen (US-5)

| Weg | Stappen |
|---|---|
| Op de Mac | `DELETE /bonzaiwork/remote/devices/:id` met het host-token → telefoon uit de lijst → `DELETE /tokens/:id` bij de server met hetzelfde host-token → open verbindingen van dat token sluiten |
| Op de iPhone | `DELETE /bonzaiwork/remote/self` met het eigen token → de poortwachter vergeet de telefoon, zet het id op `pendingRevoke` en sluit de verbindingen → de app wist de sleutelhanger |
| Vanzelf | 30 dagen geen verbinding → uit de lijst, id op `pendingRevoke` |
| Opnieuw gekoppeld | Het vorige token van dat apparaat vervalt |
| Alles | Zoals op de Mac, voor elke telefoon |

**`pendingRevoke` leegmaken.** De poortwachter bewaart geen host-token. Bij elk verzoek met het host-token op zijn routes trekt hij
precies de id's op de lijst in, met het token van dat verzoek. Nooit op label: een label kan ook van iets anders zijn. Geeft de
server 404 `token_not_found`, dan is het token al weg en kan het id van de lijst; bij een andere fout blijft het staan (afgeleid).

Kan de iPhone de Mac niet bereiken bij "Ontkoppel deze iPhone", dan kan stap één niet. Of de app de sleutelhanger dan toch wist, zegt
het voorstel niet (`OV-19`).

### 6.10 Uitzetten (US-11)

1. De poort dicht en alle verbindingen sluiten. Koppelingen blijven staan; sessies op de Mac lopen door.
2. De Mac biedt `tailscale serve reset` aan. Anders blijft Serve naar de poort wijzen en krijgt het volgende programma op die
   poort het verkeer. Dat commando wist alle instellingen van Serve, ook die van een ander gebruik (afgeleid; de groep moet dat
   zeggen).
3. Weer aan: bestaande koppelingen werken nog.

### 6.11 Een build naar TestFlight (US-13)

1. Een promotie naar `main` levert de desktop-release. Iemand start van dezelfde commit de uploadtaak met de hand
   (`workflow_dispatch`), in een beschermde omgeving met goedkeuring.
2. `VITE_BONZAIWORK_TARGET=ios vite build --outDir dist-ios`, daarna `pnpm --filter @bonzaiwork/app exec cap sync ios`, dan bouwen,
   ondertekenen en uploaden.
3. Versie: `CFBundleShortVersionString` uit `apps/bonzaiwork/package.json`; `CFBundleVersion` = `github.run_number`, of met de hand
   een tijdstempel `JJJJMMDDUUmm`.
4. De tekst voor testers ("What to Test") komt uit `release-notes.md`.

### 6.12 De CI voor iOS (P§6.5)

**Bij een pull request:** een taak in `bonzaiwork.yml`, geen eigen workflow (§11).

- `needs: [scope, checks]`, `runs-on: xcode-27`. Dat is de gewone runner met Apple silicon, macOS 27 en Xcode 27; `xcode-27-xlarge` is een
  grotere, betaalde runner.
- Stappen: `pnpm install --filter @bonzaiwork/app...`, `build:ios`, `cap sync ios`, en `xcodebuild … CODE_SIGNING_ALLOWED=NO` voor de
  Simulator. Er wordt dus niets ondertekend.
- Hij draait alleen bij wijzigingen in `apps/bonzaiwork/ios/`, `capacitor.config.ts`, `src/native/` of `package.json` van de app, en bij elke
  push naar `nightly`. Dat vraagt een extra uitvoer van `ci-scope.mjs`; code nu geeft dat script alleen `code=true` of `code=false`.
- Begint de taak rood, dan eerst groen krijgen in een aparte branch, zoals bij Windows.
- De bestaande taak `checks` krijgt de typecheck en de tests van `@bonzaiwork/remote`.

**De uploadtaak:** alleen `workflow_dispatch` op `main`, in een beschermde GitHub-omgeving met goedkeuring die alleen deze taak gebruikt, met een
eigen `concurrency`-groep en `cancel-in-progress: false`. Geen taak op `pull_request` verwijst naar die omgeving. De geheimen zijn geheimen van
die omgeving:

| Geheim | Waarvoor |
|---|---|
| API-key van App Store Connect: `.p8`, key-id en issuer-id | uploaden |
| Distributiecertificaat: `.p12` met wachtwoord | ondertekenen |
| Provisioning-profiel | ondertekenen |

Voor de laatste twee kan ook fastlane `match` in de stand alleen-lezen. De geheimen komen in de tabel onder "Eenmalig instellen" van
`docs/bonzaiwork/README.md`. De eerste upload gaat met de hand vanuit Xcode (fase 0c).

**Kosten en alternatief:** gewone macOS-runners zijn gratis zolang de repository openbaar is; privé kost een minuut ongeveer 10 keer een
Linux-minuut. Alternatief: Xcode Cloud, 25 uur per maand bij het Apple Developer Program.

## 7. Contracten

Geen van deze routes bestaat. Het voorstel noemt pad, toegang en doel; de vorm van antwoorden en de foutcodes werkt het niet uit.
Wat hier als werknaam staat, is een voorstel om op verder te bouwen, geen besluit.

### 7.1 Routes voor de Mac-app en de status (hooks op de server)

"Wie" is de toegang van het aanhaakpunt: `client` is een geldig Bearer-token, `host-token` alleen de kop `X-OpenWork-Host-Token`.

| Methode en pad | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/remote/status` | `client` | – | aan of uit, `killed`, poort, luistert of niet, adres, `appVersion`, `remoteApi` | 401 van de server of de poortwachter |
| `PUT /bonzaiwork/remote/settings` | `host-token` | aan of uit, adres, wakker houden | niet uitgewerkt; de nieuwe status ligt voor de hand | 401 zonder host-token |
| `GET /bonzaiwork/remote/devices` | `host-token` | – | per telefoon: id, naam, apparaat, gekoppeld op, laatst gezien. Verwerkt ook `pendingRevoke` | 401 |
| `DELETE /bonzaiwork/remote/devices/:id` | `host-token` | – | niet uitgewerkt. Verwerkt ook `pendingRevoke` | 401; onbekend id niet uitgewerkt |
| `POST /bonzaiwork/remote/pairings` | `host-token` | de naam van de telefoon | id van de koppeling en de koppelcode, met adres en naam van de Mac voor de QR-code (afgeleid) | 401; niet luisteren of geen adres niet uitgewerkt |
| `GET /bonzaiwork/remote/pairings/:id` | `host-token` | – | de stand, met login en apparaat zodra de code is ingeruild | 401; verlopen niet uitgewerkt |
| `POST /bonzaiwork/remote/pairings/:id/confirm` | `host-token` | – | bevestigd. Nooit het token | 401; verlopen of nog niet ingeruild niet uitgewerkt |

De route `status` is `client`: de engine kan hem dus ook lezen, want die heeft het client-token. Er staat geen geheim in.

**Wat de routes van het voorstel missen** (afgeleid; onderdeel van `OV-17` en `OV-19`):

- de login die de gebruiker zelf typt als het commando `tailscale` ontbreekt (FR-011): `settings` neemt volgens P§6.1 alleen het
  adres aan;
- een route voor "Controleer" (FR-016), en een plek voor de waarschuwingen en de bezette poort in de status;
- een route voor "Alle telefoons ontkoppelen" (FR-078), of de keuze om de telefoons één voor één te ontkoppelen;
- een route om een koppeling te weigeren.

### 7.2 Routes in de poortwachter zelf (nooit doorgestuurd)

| Methode en pad | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/remote/ping?nonce=<n>` | iedereen die het adres bereikt; zonder token en zonder login | `nonce`, door de telefoon gekozen | `{ok: true, proof}`; `proof` = HMAC-SHA256(`gateKey`, nonce). Codering niet gekozen | 403 bij een verkeerde Host of via Funnel |
| `POST /bonzaiwork/remote/pair` | de verwachte login met een geldige code | `{code, name}` | vóór de bevestiging: nog wachten; daarna één keer het token en de `gateKey` | ongeldige, gebruikte of verlopen code: geweigerd (status niet gekozen; 401 ligt voor de hand, afgeleid); 403 bij een andere login; 429 |
| `DELETE /bonzaiwork/remote/self` | het telefoontoken | – | niet uitgewerkt | 401 |

De ping staat open zonder login omdat ook de Mac zelf hem gebruikt, en verkeer van de Mac zelf heeft geen login.

"Eén keer" botst met een netwerkfout: valt de verbinding weg terwijl het token onderweg is, dan heeft de telefoon niets en is de code op.
De gebruiker koppelt dan opnieuw, en het verloren token vervalt omdat het om hetzelfde apparaat gaat (afgeleid). Zonder het commando
`tailscale` is er geen StableID om dat aan te zien, en blijft er een telefoon in de lijst staan die nooit verbindt.

### 7.3 De controles van de poortwachter, in volgorde

| # | Controle | Regel | Uitkomst |
|---|---|---|---|
| 0 | Luisteren | Alleen op `127.0.0.1:<vaste poort>`; schakelaar aan, adres en login bekend, geen Funnel op de poort | anders is de poort dicht |
| 1 | Host | Precies `<mac>.<tailnet>.ts.net`, met `:<poort>` als die niet 443 is | 403 |
| 2 | Funnel | De kop `Tailscale-Funnel-Request` is er | altijd 403 |
| 3 | Origin | Er is een kop `Origin` en die is anders dan `capacitor://localhost`. Een verzoek zonder `Origin`, zoals de ping van de Mac, gaat door (afgeleid) | 403 (status afgeleid; P§5.8 zegt alleen "weigert") |
| 4 | `OPTIONS` | Zelf beantwoorden, zonder token | 204 met CORS-koppen |
| 5 | Ping | `GET /bonzaiwork/remote/ping` | antwoord met bewijs |
| 6 | Login | `Tailscale-User-Login` ontbreekt of is een andere | geweigerd, met 403 |
| 7 | Te vaak | Eerder te veel 401's of mislukte koppelpogingen, per login en per IP | een tijd 429; grens en duur niet gekozen |
| 8 | Koppelen | `POST /bonzaiwork/remote/pair` met een geldige code | zie §7.2 |
| 9 | Host-token | De kop `X-OpenWork-Host-Token` is er | 403 |
| 10 | Token | De SHA-256 van het Bearer-token staat in de lijst van telefoons; geldt ook voor `/health` | 401 |
| 11 | Apparaat | Het adres in `X-Forwarded-For` van **dit verzoek** hoort bij het apparaat van het koppelen: `tailscale whois --json <X-Forwarded-For>`, StableID gelijk | 403. Zonder het commando vervalt de controle |
| 12 | Pad | Eerst ontcijferen en vereenvoudigen. Weiger `%2F`, `%2E%2E`, `//`, `/w/<id>/`, `/opencode/*` en elk verzoek met `Upgrade` | 403 |
| 13 | Lijst | Methode en patroon staan op de lijst (§7.4) | 403 |
| 14 | Doorsturen | Ongebufferd in beide richtingen; "laatst gezien" bijwerken | 503 als de server er niet is |

De volgorde komt uit P§5.8. Drie controles staan daar wel beschreven, maar hebben in die volgorde geen plek: Origin (regel 3), Te vaak
(regel 7) en Host-token (regel 9). Ze staan hier waar ze logisch passen (afgeleid):

- **Origin** vóór `OPTIONS`, zodat ook de vraag vooraf van een vreemde webpagina wordt geweigerd (FR-056).
- **Te vaak** vóór het nakijken van een koppelcode of token, zodat een geblokkeerde beller niet kan blijven raden.
- **Host-token** vlak vóór Token, omdat P§5.8 hem bij die controle beschrijft.

**Regel 11 wijkt af van de letter van P§5.8**, dat het apparaat "per nieuwe verbinding" één keer nakijkt (K21). De verbinding die de
poortwachter ziet, komt van Serve en niet van de telefoon, en kan verzoeken van meer apparaten dragen (afgeleid; **[NIET GEMETEN]**). Onthoud
de uitkomst van `whois` daarom kort **per adres**, niet per TCP-verbinding. Hoe lang, is niet gekozen.

### 7.4 De lijst: wat erdoor mag

De definitieve lijst maakt fase 1 uit wat de app op de telefoon werkelijk aanroept (FR-064). Hieronder de lijst van P§5.8, gelegd naast
de aanroepen die de live-client nu doet zonder host-token (code nu: `live/index.ts`, `live/engine.ts`, `live/brains.ts`,
`live/today.ts`). `E/` staat voor `/workspace/:id/opencode2/api/`.

**Uitdrukkelijk in het voorstel**

| Methode en pad | Waarvoor |
|---|---|
| `GET /workspaces` | projecten |
| `GET E/session`, `GET E/session/:sid`, `GET E/session/:sid/message` | sessies tonen en lezen |
| `POST E/session/:sid/prompt`, `POST E/session/:sid/command`, `POST E/session/:sid/interrupt` | sturen en stoppen |
| `GET E/session/:sid/permission`, `POST E/session/:sid/permission/:requestId/reply` | een toestemmingsvraag beantwoorden |
| `GET E/session/:sid/form`, `GET E/session/:sid/form/:formId`, `POST E/session/:sid/form/:formId/reply` | een vraag met velden beantwoorden |
| `GET E/event` | de live stroom |
| `GET E/agent`, `GET E/command`, `GET E/skill`, `GET E/mcp`, `GET E/info` | lijsten in het invoerveld, versie |
| `POST /workspace/:id/inbox` | een bijlage |
| `POST /workspace/:id/files/sessions`, `GET /files/sessions/:id/catalog/snapshot`, `DELETE /files/sessions/:id` | bestanden bekijken; nooit `/files/sessions/:id/ops` |
| `GET /bonzaiwork/remote/status`, `DELETE /bonzaiwork/remote/self` | eigen stand (doorgestuurd) en ontkoppelen (niet doorgestuurd) |

**In het voorstel als groep ("leesroutes die de UI gebruikt"); noem ze één voor één**

| Pad (alles `GET`) | Waarvoor |
|---|---|
| `/workspace/:id/default-model`, `/session-groups`, `/skills`, `/skills/:name`, `/commands`, `/mcp`, `/permissions/mode`, `/authorized-folders`, `/audit`, alle onder `/workspace/:id` | projectschermen |
| `/workspace/:id/files/content?path=…` | een bestand en `AGENTS.md` lezen |
| `/bonzaiwork/status`, `/bonzaiwork/harness` | sleutelstand (zonder sleutel), modellen, onderdelen |
| `/bonzaiwork/brains`, `/bonzaiwork/brains/capabilities`, `/proposals`, `/shares`, `/dreaming`, `/settings` onder `/bonzaiwork/brains`, en `/bonzaiwork/brains/:id/status`, `/files`, `/history`, `/reads` | My agent en teamkennis |
| `/bonzaiwork/connections`, `/bonzaiwork/connections/capabilities` | connecties lezen |
| `/bonzaiwork/routines`, `/bonzaiwork/routines/:id/runs` | routines |
| `/bonzaiwork/today`, `/bonzaiwork/today/settings`, `/bonzaiwork/today/todos`, `/bonzaiwork/today/todos/:id/share` | Voor jou en Taken |

**De app roept dit aan, maar het voorstel noemt het niet** (BG-10, `OV-16`)

| Methode en pad | Wat er zonder gebeurt | Voorstel voor fase 1 |
|---|---|---|
| `GET /experimental/engine-v2-preview/status` | `waitForEngine` krijgt 403 en zet de engine op `failed`. De app toont een gestopte engine terwijl de Mac werkt | doorlaten |
| `GET /bonzaiwork/projects` (bestaat nu niet op de server) | De poortwachter geeft 403 en `probe` telt dat als "bestaat". De app kiest dan `serverMetaStore`: `projectMeta` en `links` worden `"server"`, `usage` en `contentSearch` gaan aan, en `projects.list` mislukt omdat `meta.all()` dezelfde route opvraagt | doorlaten, zodat de server zelf 404 geeft (FR-093). Of: `probe` telt bij "remote" ook 403 als "bestaat niet" (afgeleid) |
| `PUT /experimental/engine-v2-preview` | Alleen nodig als de engine uit staat; een fout wordt genegeerd | weigeren (afgeleid: dit is beheer) |
| `POST E/session/:sid/model` | Elk bericht mislukt | doorlaten |
| `POST E/session/:sid/agent` | Een bericht met een gekozen agent mislukt | doorlaten |
| `POST E/session/:sid/permission` | Een bericht met een skill mislukt | doorlaten |
| `DELETE E/session/:sid/form/:formId` | Een vraag met velden overslaan kan niet | doorlaten |
| `GET E/session/active` | De fout wordt geslikt (`activeRequests` in `live/index.ts`). Geen enkele sessie lijkt te lopen of te wachten, en Voor jou toont geen kaart voor een toestemmingsvraag of formulier: de app zoekt die alleen in lopende sessies | doorlaten |
| `POST E/session` | Geen nieuwe sessie | **[OPEN]** (`OV-16`) |
| `PATCH`/`DELETE E/session/:sid`, `POST …/fork`, `POST …/revert/stage` (zet met `files: true` ook bestanden terug), `DELETE …/revert` | De functie geeft een fout | **[OPEN]** (`OV-16`) |
| `POST`, `PATCH`, `DELETE` op `/workspace/:id/session-groups…` | idem | **[OPEN]** (`OV-16`) |
| `PUT /workspace/:id/default-model` | De app doet dit ook uit zichzelf: `moveToAutoOnce` in `projects.list` zet per apparaat één keer (sleutel `bonzaiwork.moved-to-auto.v1` in `localStorage`) elk project zonder standaardmodel, of met het oude automatische model, op Auto. Doorgelaten wijzigt een nieuwe telefoon zo projecten op de Mac; geweigerd probeert hij het bij elke projectlijst opnieuw (BG-17) | `moveToAutoOnce` overslaan bij de bron "remote" (afgeleid); de keuze door de gebruiker: **[OPEN]** (`OV-16`) |
| `GET E/integration`, `POST E/integration/:id/connect/oauth`, `GET` en `DELETE E/integration/:id/connect/oauth/:attemptId` | Inloggen bij een connectie kan niet. De app vraagt de stand van de poging elke 0,5 s op en verwijdert een afgebroken poging (`signInMcp` in `live/engine.ts`) | **[OPEN]** (`OV-16`) |
| `GET /health` | De versie ontbreekt | doorlaten, met token |
| `POST /bonzaiwork/models/refresh`, `POST /bonzaiwork/routines/preview` | Modellen verversen en een schema vooraf tonen kunnen niet | niet gekozen; de tweede hoort bij het wijzigen van routines, dat op slot staat |
| `GET /workspace/:id/export` | Exporteren kan niet | weigeren (BG-11, afgeleid) |

**Moet 403 geven** (uit P§5.8 en P§9, plus wat de code nu verder kent)

- Schrijven op `/workspace/:id/mcp…`, `/permissions/mode`, `/authorized-folders`, `/plugins`, `/opencode-config`, `/config`, `/skills`,
  `/commands`; `/files/content` en `/files/raw` met `POST`; `/files/sessions/:id/ops`.
- `/experimental/ui-control/*`, `/bonzaiwork/litellm/*`, `/bonzaiwork/brains/mcp`, `/bonzaiwork/today/mcp`, `/opencode/*`, `/w/<id>/`.
- Lezen van `/workspace/:id/config`, `/opencode-config`, `/runtime-config` en `/export` (BG-11).
- Elke andere route met toegang `client`. De server kent er nu ook voor extensies, `mcp-apps`, `artifacts`, `claude-import`,
  `engine/reload` en `/experimental/connect/*`.

**Let op met jokers.** Het voorstel schrijft `session*`. Als patroon laat dat ook verwijderen en terugzetten door. Schrijf elk pad
uit, met de methode erbij.

### 7.5 Koppen

**Naar de server:** alleen `Authorization`, `Content-Type`, `Content-Length`, `Accept`, `Last-Event-ID` en `X-OpenWork-Client-Id`. `Host`
wordt `127.0.0.1:<poort van de server>`. Daardoor is `OPENWORK_ALLOWED_HOSTS` niet nodig, en komen `Tailscale-*`,
`X-Forwarded-*`, `Connection`, `Upgrade` en `x-opencode-directory` niet bij de server. Die laatste is belangrijk: de v2-proxy van de
server haalt hem niet weg (`forwardOpencodeV2Request` in `server/server.ts`, code nu).

**Terug naar de telefoon**, op elk antwoord, ook op eigen 401, 403, 429 en 503:

| Kop | Waarde |
|---|---|
| `Access-Control-Allow-Origin` | `capacitor://localhost`, precies één keer. De `*` van de server **vervangen**, niet aanvullen |
| `Vary` | `Origin` |
| `Access-Control-Expose-Headers` | `X-Next-Cursor`, `Link` |

**Op `OPTIONS`** bovendien `Access-Control-Max-Age: 600`. Het voorstel vergeet twee koppen die een browser nodig heeft:
`Access-Control-Allow-Methods` en `Access-Control-Allow-Headers`. Zonder die weigert het webvenster elk verzoek met `Authorization`
(afgeleid). De server noemt nu `GET,POST,PUT,PATCH,DELETE,OPTIONS`, en onder meer `Authorization`, `Content-Type` en
`X-OpenWork-Client-Id` (`withCors`, code nu). Laat `X-OpenWork-Host-Token` weg.

### 7.6 De QR-code

JSON, geen link, zodat de Camera-app van iOS er niets mee opent:

```json
{"v":1,"url":"https://mac.tail0000.ts.net","code":"<koppelcode>","mac":"<naam>"}
```

De app accepteert alleen `"v": 1` en een `url` die past op `^https://[a-z0-9-]+\.[a-z0-9-]+\.ts\.net(:\d+)?$`. Dat sluit `http://`, een
gebruikersnaam, een pad, een query en elk ander domein uit. In een ontwikkelbuild accepteert het veld "Plak koppelgegevens" dezelfde
JSON; in TestFlight bestaat dat veld niet.

### 7.7 Routes van de server die het voorstel gebruikt (code nu)

| Route | Wie | Antwoord |
|---|---|---|
| `POST /tokens` met `{scope, label}` | `host` | 201 met `{id, token, scope, createdAt, label?}`; 400 `invalid_scope`; 403 `read_only` |
| `GET /tokens` | `host` | `{items}`, zonder hash |
| `DELETE /tokens/:id` | `host` | `{ok: true}`; 404 `token_not_found`; 403 `read_only` |

`host` betekent: het host-token, of een Bearer-token met scope `owner` (`requireHost` in `server/server.ts`). Het voorstel gebruikt alleen
het eerste.

### 7.8 De backend-interface van de app

Voorstel voor `app/backend/types.ts`. Code nu bestaat niets hiervan; `Backend` heeft `mode`, `capabilities` en `engine`.

| Lid | Vorm | Betekenis |
|---|---|---|
| `Backend.connection` | `"desktop" \| "remote" \| "dev"` | De verbindingsbron. Alles wat op de telefoon anders is, hangt hieraan |
| De verbindingsstatus | `online \| controleren \| onbereikbaar \| ontkoppeld` | Alleen bij "remote". Naam van het lid niet gekozen; `Backend.engine` (met `current`, `subscribe`, `retry`) is het patroon in de code (afgeleid) |
| `Backend.remote` | status, instellingen, koppelen, bevestigen, ontkoppelen | De Mac-kant, in live en demo. Elke methode is één route uit §7.1. Namen niet gekozen |
| `Capabilities.remoteAccess` | boolean | De Mac-app toont de groep |
| `Capabilities.feedbackDiagnostics` | boolean | Schermfoto en logs bij feedback |
| `Capabilities.keyManagement` | boolean | Bonzai Key en eerste start |
| `Capabilities.saveToDisk` | boolean | Bestanden opslaan op dit apparaat (het voorstel legt de naam niet uit) |
| `Capabilities.projectAdmin` | boolean | Connecties, uitvoerstand, mappen, skills, commando's en instructies (de instructies staan niet in het voorstel; afgeleid) |

### 7.9 De brug naar het hoofdproces

`desktop-main/keep-awake-source.ts` registreert zich als globaal symbool, zoals `registerDiagnosticsSource`. De hooks zijn een eigen bundel
en kunnen het hoofdproces niet importeren. De bron gebruikt `powerSaveBlocker` met `"prevent-app-suspension"` en
`powerMonitor.isOnBatteryPower()`. Zonder bron (de server los, of in een test) gebeurt er niets.

### 7.10 De plug-ins van iOS

| Onderdeel | Plug-in | Bijzonder |
|---|---|---|
| Sleutelhanger en Face ID | eigen plug-in in Swift: lezen, schrijven, wissen, ontgrendelen | Terugval `capacitor-secure-storage-plugin` 0.15.0, niet getest |
| QR-scan | `@capacitor/barcode-scanner` | vraagt `NSCameraUsageDescription` |
| Voorgrond en achtergrond | `@capacitor/app` | start de controle van de verbinding |
| Links | `@capacitor/browser` | opent in de app |
| Toetsenbord | `@capacitor/keyboard` met `resize: "native"` | het webvenster krimpt mee |
| Statusbalk | `@capacitor/status-bar` | volgt `bonzaiwork.theme` |

### 7.11 Gebeurtenissen

Er komen geen nieuwe gebeurtenissen. De telefoon volgt dezelfde stroom als de desktop, `GET E/event`. De Mac-app vraagt de stand van een
koppeling op; hoe vaak, is niet gekozen.

## 8. Achtergrondwerk en tijden

### 8.1 Waarden van het voorstel

De constanten bestaan nog niet; de kolom noemt het bestand waar de waarde hoort. Namen van constanten zijn niet gekozen, behalve
`REMOTE_API_MIN` en `REMOTE_API_MAX`.

| Wat | Waarde | Waar |
|---|---|---|
| Koppelcode | 128 bits, één keer, 2 minuten | `remote/src/gate.ts` |
| De telefoon vraagt of de Mac bevestigd heeft | elke 2 s | `app/features/pairing/` |
| Commando `tailscale` | hoogstens 3 s | `remote/src/tailscale.ts` |
| Vanzelf ontkoppelen | na 30 dagen zonder verbinding | `remote/src/gate.ts` of `devices.ts`. Wanneer de controle loopt, is niet gekozen; bij de start en bij elk verzoek volstaat (afgeleid) |
| Te veel mislukte pogingen | grens en duur niet gekozen | `remote/src/gate.ts` |
| Voorafgaande vraag onthouden | 600 s | `remote/src/gate.ts` |
| Ping | hoogstens 5 s | `live/connectivity.ts` |
| Gewone verzoeken bij "remote" | 15 s (desktop: 30 s) | `live/http.ts` |
| Onbereikbaar | na 2 netwerkfouten op rij, of een mislukte ping | `live/connectivity.ts` |
| Melding na openen of terugkeer | binnen 6 s | eis (NFR-05) |
| Stroom terug na de achtergrond | binnen 3 s | eis (NFR-06) |
| Open stroom dicht na ontkoppelen | binnen 1 s | eis (NFR-07) |
| App-slot opnieuw | na 5 minuten op de achtergrond | `native/` |
| Wakker houden | zolang er netstroom is | `desktop-main/keep-awake-source.ts` |
| Build van TestFlight | 90 dagen geldig, uiterlijk elke 8 weken een nieuwe | README en CI |

### 8.2 Bestaande waarden waar de telefoon mee te maken krijgt (code nu)

| Wat | Waarde | Waar |
|---|---|---|
| Standaard time-out van een verzoek | 30 s | `attemptRequest` in `live/http.ts` |
| Bijlage versturen | 120 s | `uploadToInbox` in `live/index.ts`. De 15 s van het voorstel geldt alleen voor gewone verzoeken |
| `probe` | 5 s | `live/http.ts` |
| Wachten op een server die start (503 met een code uit `STARTING_CODES`) | De app wacht tot de engine klaar is (`whenStarting`, grenzen in de rij hieronder) en probeert het verzoek dan opnieuw, hoogstens 2 keer. Alleen een verbinding zonder `whenStarting` herhaalt zelf, tot 45 s (`STARTING_PATIENCE_MS`); zo vraagt `waitForEngine` de status op | `request` in `live/http.ts`, `live/index.ts` |
| Wachten op de engine | elke 1,5 s; mislukt na 2 minuten, of na 20 s als er een fout is | `waitForEngine` in `live/index.ts` |
| Stroom opnieuw openen | na `min(15 000, 500 · 2^min(poging, 5))` ms: 1 tot 15 s | `followEvents` in `live/engine.ts` |
| Bijwerken van lijsten (telt mee voor het verkeer, NFR-09) | voorstellen en deelvoorstellen elke 5 s; My agent en teamkennis (`useBrains`) en wat op de gebruiker wacht (`useAttention`) elke 10 s; Voor jou en Taken (`useToday`) en de runs van een routine elke 15 s; routines, recente sessies en de lijst van alle sessies elke 30 s | `app/backend/queries.ts` |
| Bijlage als formulier | hoogstens 250 MB (`INBOX_MULTIPART_MAX_BYTES`) | `server/routes/files.ts` |

De app doet niets op de achtergrond (FR-046). De poortwachter heeft geen eigen timer nodig, behalve voor codes en tellers.

## 9. De app

Geen van deze schermen bestaat. Alle teksten zijn werkteksten (`OV-13`).

### 9.1 Op de Mac: de groep voor de telefoon

`app/features/settings/group-telefoon.tsx`, een geval in `GroupContent` (`features/settings/app-settings.tsx`) en een groep in
`APP_SETTINGS_GROUPS` (`app/lib/router.ts`). Code nu zijn dat er zes: `toegang`, `weergave`, `agent`, `breinen`, `alle`, `technisch`.

| Toestand | Wat de groep toont |
|---|---|
| `killed` | Niets: de groep staat niet in de lijst |
| Uit | De schakelaar "Toegang vanaf je telefoon". Bij het uitzetten het aanbod `tailscale serve reset`, met de waarschuwing dat dit alle instellingen van Serve wist (FR-080) |
| Aan, `tailscale` niet gevonden | Velden voor adres en login, met de regel dat de controle op het apparaat ontbreekt |
| Aan, luistert | Adres, commando met kopieerknop, "Controleer", "Koppel een iPhone", de telefoons, "Alle telefoons ontkoppelen", "Houd de Mac wakker" |
| Poort bezet | Een melding, met `BONZAIWORK_REMOTE_PORT` als uitweg |
| Waarschuwing van de zelftest | Funnel staat aan; Serve wijst ergens anders heen; Serve wijst hierheen maar er luistert niets |
| QR-code | De code, alleen na de klik; weg bij verlies van de focus en bij het feedbackvenster. De koppelcode erin verloopt na 2 minuten; of de QR-code dan ook verdwijnt, zegt het voorstel niet |
| Ingeruild | `Koppelen met <login> op <apparaat>?` met "Koppelen" |
| Geen telefoons, laden, fout | Niet beschreven in het voorstel. De regels van `DESIGN.md` voor lege lijsten en fouten gelden (afgeleid) |

### 9.2 Op de iPhone: schermen voor de verbinding

`app/features/pairing/*`. `main.tsx` kiest bij "remote" een van deze schermen in plaats van de kale foutmelding.

| Scherm | Wanneer | Inhoud |
|---|---|---|
| "Koppel met je Mac" | Geen koppeling | Uitleg, "Scan de QR-code op je Mac", en eerlijk wat een gekoppelde telefoon kan (FR-033) |
| "Sta de camera toe" | Camera geweigerd | Knop naar de iOS-instellingen (`UIApplication.openSettingsURLString`) |
| `Koppelen met <mac> (<host>)?` | Na een geldige QR-code | "Ja" stuurt de code op |
| Wachten op de Mac | Na "Ja" | Niet beschreven, ook niet hoe het eindigt als de code verloopt (`OV-19`) |
| "Mac niet bereikbaar" | Onbereikbaar, ook als de app al draaide | De vijf oorzaken en "Opnieuw proberen". Een weg om opnieuw te koppelen ontbreekt in het voorstel, maar is nodig als de Mac zijn `gateKey` kwijt is (§5.1, `OV-17`) |
| "Opnieuw koppelen" | 401 | Naar het koppelscherm |
| "Werk BonzaiWork op je Mac bij", "Werk de app bij via TestFlight" | `remoteApi` buiten het bereik | Verder niets: geen half werkende schermen |
| App-slot | Openen, en na 5 minuten op de achtergrond | Face ID of de toegangscode |
| "Ontkoppel deze iPhone" | In Settings op de telefoon | Zie §6.9 |

### 9.3 Mogelijkheden op de telefoon

De live-backend stelt mogelijkheden nu vast met `probe` en met `hasDesktopBridge()`. Dat laatste wordt `source.kind`.

| Mogelijkheid | Op de telefoon | Gevolg |
|---|---|---|
| `routines`, `today` | zoals op de Mac, via `probe` | lezen werkt. De schermen van Voor jou, Taken en Routines kijken nu niet naar `readOnly` (code nu): ze moeten op slot gebouwd worden, met "Doe dit op je Mac" (BG-19) |
| `brains`, `harness` | zoals op de Mac, via `probe` | lezen werkt. De pagina van My agent en het tabblad met teamkennis gebruiken `readOnly` al; de kaarten met voorstellen, de deelkaart en de instellingen van dromen niet (code nu) |
| `folderPicker`, `revealPath` | `false` | knoppen verborgen (nu al zo zonder bridge) |
| `notifications` | `false` | – |
| `projectMeta`, `links` | `"device"` | eigen gegevens op de telefoon. Komt de route `/bonzaiwork/projects` er, dan volgt de app die vanzelf. Dat klopt alleen als de poortwachter die route doorlaat (§7.4, FR-093). Beschrijving, uiterlijk, klant en links zijn bij `readOnly` nu uitgeschakeld en dus niet in te vullen (BG-18, `OV-21`) |
| `usage`, `contentSearch` | `false` | hangen aan dezelfde `probe` als `projectMeta` |
| `teamKnowledge`, `personalConnections`, `suggestedConnections` | van de Mac | volgt de vlaggen van de Mac |
| `keyManagement` | `false` | geen eerste start, maar "Rond de installatie af op je Mac" |
| `projectAdmin` | `false` | connecties, uitvoerstand, mappen, skills, commando's en instructies op slot: "Doe dit op je Mac". De instructies blijven te lezen |
| `feedbackDiagnostics` | `false` | alleen het formulier op GitHub |
| `saveToDisk` | niet uitgelegd | – |
| `remoteAccess` | `false` | de groep van §9.1 hoort op de Mac (afgeleid) |

`readOnly` is waar, want er is geen host-token. Dat zet niet alles op slot: connecties, uitvoerstand, mappen, skills, commando's
en instructies gaan in de client nu zonder host-token (`setInstructions` in `live/index.ts` doet `POST /workspace/:id/files/content`). Daarom is `projectAdmin` nodig, en daarom is de lijst van de poortwachter de grens (FR-053).

### 9.4 Wijzigingen in de gedeelde schermen

Elke wijziging hangt aan `backend.connection === "remote"` of het bouwdoel, nooit aan `pointer: coarse` of een breedte (FR-073). Eén
uitzondering: de stroom afbreken en meteen opnieuw openen bij terugkeer en bij "online" (`followEvents` in `live/engine.ts`) mag ook voor de
desktop gelden, want dat herstelt bedoeld gedrag (P§6.3). Het opstartscherm in `main.tsx` geldt alleen voor "remote".

| Bestand | Wijziging |
|---|---|
| `app/features/shell/tab-bar.tsx`, `apps/bonzaiwork/index.html`, `app/app.tsx` | De uitsparing van het scherm eet hoogte van de balk: `pt-[env(safe-area-inset-top)]` valt binnen een vaste hoogte. De hoogte wordt de balk plus de uitsparing. Code nu is de balk `h-[50px]` en zijn de vormen tijdens het laden `h-14` (56 px); de `3.5rem` uit het voorstel klopt dus niet meer (K13) |
| `app/app.tsx`, onboarding, sleutelinstellingen | Zonder `keyManagement` geen eerste start |
| `app/features/feedback/feedback-dialog.tsx` | Zonder `feedbackDiagnostics` niet verzamelen en niet opslaan |
| `app/features/shell/user-menu.tsx` | Volgens het voorstel verbergen. **Niet zo overnemen**: het menu is nu de vaste weg naar My agent en Routines (K14, `OV-14`) |
| Hints voor sneltoetsen | Verbergen |
| `app/features/today/*`, `app/features/tasks/*`, `app/features/routines/*`, en `cards.tsx`, `share-card.tsx` en `dreaming-settings.tsx` in `app/features/brain/` | Wijzigen, aanvaarden en weigeren op slot bij de bron "remote". Het voorstel noemt deze bestanden niet; code nu lezen ze `readOnly` niet (BG-19) |
| `app/features/home/attention-cards.tsx` | Per kaart, niet het hele bestand. **Op slot bij "remote"**, want hun knoppen vragen het host-token: `ProposalCard` (voorstel van de AI) en `RoutineCard` (nu uitvoeren, ander model). **Blijven werken**: `PermissionAttention` en `QuestionAttention`, want toestemming geven en een formulier beantwoorden is het doel van de app (FR-061, US-3); `ShareAttentionCard` en `BrainCard`, die alleen een link tonen (het akkoord op een deelvoorstel zit in `share-card.tsx`, hierboven); `StorageCard`, die bij sluiten alleen in `localStorage` van het apparaat schrijft. `FailedChatCard` ("opnieuw") draait eerst een bericht terug en volgt daarom `OV-16`. Niet in het voorstel (afgeleid uit de code nu, BG-19) |
| `app/features/settings/instructions.tsx` | Zonder `projectAdmin` alleen te lezen, met "Doe dit op je Mac". Dan ook geen knoppen met voorbeeldregels, en niets vanzelf opslaan: niet na `AUTOSAVE_MS` (800 ms) en niet bij het verlaten van het scherm. Code nu leest `InstructionsSection` `readOnly` niet, en de poortwachter weigert het schrijven (§7.4). Niet in het voorstel (afgeleid, BG-19) |
| `app/features/settings/group-project.tsx`, `app/features/project/settings-rows.tsx`, `app/features/project/links-tab.tsx` | Alleen als `OV-21` ja is: projectgegevens die op het apparaat staan niet uitschakelen bij `readOnly` (BG-18) |
| `live/index.ts` | `moveToAutoOnce` overslaan bij "remote" (BG-17) |
| `app/copy/server.ts`, `app/copy.ts` | Varianten van "This computer is read-only.", "The local server …" en "Restart Bonzai." die over de Mac gaan |
| `live/http.ts` | Bij "remote" de tekst voor alleen-lezen en een time-out van 15 s |

### 9.5 Data

- **Querysleutels.** Voor `Backend.remote` komen er sleutels bij in `keys` (`app/backend/queries.ts`); namen niet gekozen. De
  bestaande sleutels blijven gelijk, en er staat nooit een token in.
- **Na herverbinden** ververst de app alle queries en stelt hij de mogelijkheden opnieuw vast. Code nu worden die één keer bepaald, in
  `createLiveBackend`, en is `capabilities` vast. Dat moet dus anders: een nieuwe backend maken of het veld laten veranderen
  (afgeleid).
- **Op het apparaat**: zie §5.3. Ontkoppelen wist de sleutelhanger. Of ook de projectgegevens in `localStorage` weggaan, is niet
  beschreven.

### 9.6 De demo

De demo krijgt `Backend.remote` met alle standen van §9.1, zodat de groep zonder Tailscale te bekijken is. Voor de telefoonschermen komt er een
neplaag voor `native/`, zodat ze headless te toetsen zijn op 390×844. Verder verandert de demo niet (NFR-12). Nu speelt de demo niets
van dit onderwerp na.

## 10. Schakelaars en koppelpunten

### 10.1 Schakelaars (geen ervan bestaat)

| Schakelaar | Waar | Standaard | Wat hij doet |
|---|---|---|---|
| "Toegang vanaf je telefoon" | Settings op de Mac, per gebruiker | uit | De poortwachter luistert |
| `BONZAIWORK_REMOTE=0` | omgeving, per installatie | niet gezet | Groep verborgen, poortwachter start nooit |
| `BONZAIWORK_REMOTE_PORT` | omgeving | niet gekozen; onder 49152 | De vaste poort |
| "Houd de Mac wakker" | Settings op de Mac | aan zodra telefoontoegang aan gaat | Niet slapen op netstroom |
| `VITE_BONZAIWORK_TARGET=ios` | bouwdoel | niet gezet | `select.ts` kiest de live-backend met de bron "remote" |
| `REMOTE_API_MIN`, `REMOTE_API_MAX` | vast in de iOS-build | niet gekozen | Welke Mac de telefoon aankan |

Het patroon voor de eerste twee is `BONZAIWORK_TODAY=0` met `killed` in de instellingen (`packages/bonzaiwork-today/src/hooks.ts`, code nu).

### 10.2 Koppelpunten

- **Aanhaakpunt van de server:** `routes` en `start` van `DownstreamServerHooks`. Meer is niet nodig.
- **`createCombinedHooks`** in `hooks/src/server-hooks.ts`: de routes erbij, en in `start` een eigen `.catch`. De functie weigert twee
  routes met dezelfde methode en hetzelfde pad.
- **`desktop-main/main.ts`:** `registerKeepAwakeSource(…)` naast `registerKeyStore` en `registerDiagnosticsSource`, vóór de shell van
  OpenWork geladen wordt.
- **`app/backend/select.ts`:** een derde tak, vóór de demo.

### 10.3 Een vlag in het featureregister?

Het voorstel koos een eigen schakelaar omdat het register van OpenWork via Den zou werken. Dat klopt niet meer: `resolveReleaseFeatures` in
`hooks/src/release-features.ts` leest vier vlaggen uit de omgeving, zonder Den (K8). Kiest de eigenaar voor een vlag (`OV-15`), dan komt er een
regel in `packages/features/src/registry.ts` en veranderen de test en de twee gegenereerde helm-bestanden. Die vier staan al in
`PATCHES.md`: geen nieuwe rij, wel een grotere wijziging. Zie [releaseschakelaars](../releaseschakelaars/spec.md).

### 10.4 Instellingen van het iOS-project

| Instelling | Waarde | Waarom |
|---|---|---|
| `server.url` | niet gezet | De schermen zitten in de app |
| `webDir` | `dist-ios` | – |
| `plugins.CapacitorHttp.enabled` | `false`, uitdrukkelijk | Die laag geeft een antwoord pas aan het eind |
| `loggingBehavior` | `"none"` | Anders kan een ontwikkelbuild het token in de console zetten **[NIET GEMETEN]** |
| `ios.webContentsDebuggingEnabled` | alleen in ontwikkeling | – |
| CSP | als begin `default-src 'self'; connect-src https://*.ts.net:*; script-src 'self'` | Tweede slot naast DOMPurify in `app/components/prose-html.tsx`. Het themascript in `index.html` staat in de pagina zelf en vraagt een hash of een eigen bestand; afbeeldingen vragen `img-src` met `data:` en `blob:`. Of inline stijlen erdoor komen, moet fase 2 nagaan (afgeleid) |
| `Info.plist` | `NSCameraUsageDescription`, `NSFaceIDUsageDescription`, `ITSAppUsesNonExemptEncryption = NO` | Geen uitzondering op ATS, geen `NSLocalNetworkUsageDescription`, geen Bonjour, geen URL-schema |
| `PrivacyInfo.xcprivacy` | in het doel `App` | Na de eerste upload controleren op een mail met ITMS-91053 |
| `TARGETED_DEVICE_FAMILY` | `1`, alleen staand | Alleen iPhone |
| Icoon | 1024×1024, zonder alfakanaal | – |
| Bundle-id | voorlopig `nl.bonzaiwork.mobile` | `OV-04`; ligt vast na de eerste upload |

### 10.5 Toegangsregel van Tailscale (schets)

**[NIET GEMETEN]** Alleen nodig als er anderen in de tailnet zitten; de gebruiker zet hem zelf in de beheerconsole (P§5.6).

```json
{
  "hosts": { "bonzai-mac": "100.x.y.z" },
  "grants": [
    { "src": ["<eigen-login>"], "dst": ["bonzai-mac"], "ip": ["tcp:443"] }
  ]
}
```

- Haal de standaardregel weg: `{"src":["*"],"dst":["*"],"ip":["*"]}` in `grants`, of de regel die alles toestaat in `acls`. Regels tellen bij
  elkaar op, dus zolang die er staat, beperkt de regel hierboven niets.
- Daarna werkt tussen de eigen apparaten alleen nog wat er staat. Zet erbij wat al nodig was, bijvoorbeeld ssh.
- Haal `funnel` uit `nodeAttrs` als het er staat, en deel de Mac niet met andere tailnets.
- Met `--https=8443` hoort die poort in de regel in plaats van 443 (afgeleid).
- Goedkeuring van apparaten hoort aan; Tailnet Lock kan erbij.

## 11. Ontwerpkeuzes en wat niet gekozen is

De hoofdkeuzes `P-K1` tot en met `P-K13` staan met hun stand in §2 van de specificatie. Geen ervan is als besluit vastgelegd. Hieronder wat
voor de bouw telt.

| Keuze | Waarom | Wat afviel, en waarom | Bron |
|---|---|---|---|
| Een poortwachter tussen Serve en de server | De poort van de server wisselt; en zo komen alleen telefoontokens en de lijst door | Serve rechtstreeks naar de server: elk token van de desktop werkt dan op afstand, ook het host-token | `P-K3` |
| In het proces van de server, één per proces | De server start opnieuw in hetzelfde proces | Een los programma: reden niet vastgelegd | P§6.1 |
| Alleen `127.0.0.1` | Alleen Serve komt erbij | Luisteren op het netwerk | `P-K2` |
| Een lijst met wat mag | `readOnly` in de schermen houdt niets tegen | Een lijst met wat niet mag; een token dat alleen leest (kan niet chatten) | P§5.5, `P-K4` |
| Het bestaande `POST /tokens` met scope `collaborator` | Intrekbaar, zonder wijziging in OpenWork | Een nieuw niveau `device` in de server: een extra rij in `PATCHES.md` | `P-K10`, P§6.2 |
| Geen host-token in de poortwachter; `pendingRevoke` | Een component die van buiten bereikbaar is, hoort de sleutel van alles niet te hebben (afgeleid) | Het host-token bewaren om direct in te trekken | P§5.4 |
| Intrekken op id | Precies de juiste tokens | Opruimen op label | P§5.4 |
| Een code in de QR en een bevestiging op de Mac | Een QR-code wordt gefotografeerd en gedeeld | Het token in de QR-code. Kost twee routes en een klik minder | `P-K7`, `P-KV12` |
| Een bewijs vóór het token | Een ander programma kan de vaste poort pakken | Het token meteen sturen | P§5.8 |
| De verwachte login uit `tailscale status` | De eerste beller mag niet bepalen wie er mag | Vastleggen bij het eerste verzoek | P§5.8 |
| Login controleren terwijl een lokaal programma de kop kan nabootsen | Een extra laag naast het token | Weglaten | P§5.8 |
| Funnel op zijn eigen kop weigeren | Funnel gebruikt dezelfde naam, dus de controle op Host is niet genoeg | Vertrouwen op "Funnel staat uit" | P§5.8 |
| De herkomst bij naam noemen | Of het webvenster van iOS `*` accepteert bij `capacitor://` is niet nagegaan | De `*` van de server doorgeven | P§4 |
| Capacitor met de schermen ingebouwd | Dezelfde React-code | Een externe pagina laden; `CapacitorHttp` | `P-K6` |
| `apps/bonzaiwork/ios/` | Valt onder de eigen paden, dus geen lijst hoeft te veranderen | Een pakket `apps/bonzaiwork-ios`: vier eigen bestanden aanpassen | P§6.4 |
| Een eigen plug-in voor de sleutelhanger | Niet afhankelijk van een plug-in met één beheerder | `capacitor-secure-storage-plugin`: terugval | P§5.3 |
| Eén live-backend met een derde bron | De demo en de desktop blijven gelijk | Een aparte backend voor de telefoon: reden niet vastgelegd | P§6.3 |
| Een eigen bron om de Mac wakker te houden | Die van OpenWork (`createKeepAwake`, `electron/keep-awake.mjs`) geldt per venster en vervalt als het venster sluit | `desktopSetKeepAwake` hergebruiken | P§3, P§6.1 |
| Een taak in `bonzaiwork.yml` | `fork-workflows.mjs` zet elke andere workflow uit | Een eigen workflow: drie lijsten bijwerken | P§6.5 |
| Geen bewaking van een stille stroom | Eerst meten of het nodig is | Meteen bouwen | P§6.3 |
| Tekenen in een beschermde omgeving | Een pull request uit deze repository kan gewone geheimen lezen; `permissions: contents: read` beschermt alleen `GITHUB_TOKEN` | Geheimen van de repository | P§6.5 |
| Alleen iPhone, alleen staand | iPad als doel geeft vermoedelijk een uploadfout over multitasking **[NIET GEMETEN]** | iPad | P§6.4 |

## 12. Verschillen tussen documentatie en code

Er is geen code om het voorstel mee te vergelijken. Dit zijn de plekken waar de code **waar het op aansluit** anders is dan het
voorstel zegt. De keuzes staan in §13 van de specificatie.

| Het voorstel zegt | Code nu | Gevolg voor de bouw |
|---|---|---|
| Teksten voor servercodes staan in `live/http.ts` (`SERVER_MESSAGES`) | Ze staan in `app/copy/server.ts` (`serverErrorCopy`), via `sentenceFor` in `app/backend/errors.ts` | Telefoonvarianten daar maken |
| Tabbalk (de vensterbalk, bovenaan) `h-14`, overal `calc(3.5rem + …)` | `h-[50px]`; tijdens het laden nog `h-14` | K13 |
| Het featureregister is niet te gebruiken | Vier vlaggen van BonzaiWork staan erin | K8, §10.3 |
| 50 (elders 56) beheerroutes, 16 leesroutes | 54 met `host-token`, 22 met `client`, 10 met `none` | De lijst opnieuw maken (K4) |
| De stand van "de kandidaat" vraagt het host-token | Die route bestaat niet; wel `GET /bonzaiwork/brains/jobs/:jobId` met `host-token` | K15 |
| De stap vóór een bericht werkt alleen het brein bij | Hij legt ook vast in My agent, meldt de beurt aan, ververst de vaste context en kan de beurt stoppen (`team_context_blocked`). Ook met teamkennis uit | BG-12, `OV-18` |
| `allowedModels` per project | Wordt alleen nog opgeruimd (`withoutModelLists` in `live/meta.ts`) | K11 |
| Het gebruikersmenu verbergen | Het menu is de vaste weg naar My agent en Routines | K14 |
| De lijst dekt wat de app aanroept | Aanroepen voor het opstarten en voor gewoon chatten ontbreken | §7.4 |
| Voor jou en routines wijzigen staat op slot door de alleen-lezen-stand | Die schermen lezen `readOnly` niet | §9.3, §9.4, BG-19 |
| Projectgegevens staan apart op de telefoon | Een deel is zonder host-token niet te bewerken | BG-18, `OV-21` |
| De voorafgaande vraag krijgt herkomst en `Max-Age` | Ook methoden en koppen zijn nodig | §7.5 |
| Routes voor de Mac-kant | De getypte login, de zelftest, alles ontkoppelen en weigeren ontbreken | §7.1 |

## 13. Tests en metingen

**Er bestaat geen enkele test van dit onderwerp**, want er is geen code. Er is niets gedraaid en niets gemeten: ook fase 0 is niet
begonnen. De bestaande tests in §13.3 zijn voor deze specificatie niet opnieuw gedraaid.

### 13.1 Geplande tests

| Waar | Wat het moet bewijzen | Draaien |
|---|---|---|
| `remote/test/`, toegang | Onbekend token en desktop-token 401; `X-OpenWork-Host-Token` 403; verkeerde Host 403, ook zonder de poort bij 8443; Funnel 403; zonder login alleen de ping; andere login 403; ander apparaat 403, ook over dezelfde TCP-verbinding; te veel 401's geeft 429; een gekoppeld token komt door | `pnpm --filter @bonzaiwork/remote test` |
| idem, lijst | Elke schrijfroute met `client` die niet op de lijst staat 403; `%2F`, `%2E%2E`, `//`, `/w/<id>/`, `/opencode/*` en `Upgrade` 403; de lijst zelf komt door; elke route waar de app een `probe` op doet, bereikt de server (FR-093) | idem |
| idem, CORS | `OPTIONS` geeft 204 met herkomst bij naam en `Max-Age: 600`; elk antwoord heeft precies één `Access-Control-Allow-Origin`; een andere herkomst geweigerd, ook op `OPTIONS`; de ping zonder `Origin` komt door | idem |
| idem, koppen | Bij de nagebootste server komen alleen de toegestane koppen aan; Host is `127.0.0.1:<poort>` | idem |
| idem, streaming | Een nagebootste stroom met elke 100 ms een regel: elke regel komt aan vóór de volgende. Een bijlage van 50 MB loopt door | idem |
| idem, koppelen | Eén keer, 2 minuten; geen token zonder bevestiging; altijd `collaborator`; opnieuw koppelen zet het oude token op `pendingRevoke` | idem |
| idem, ping | Juiste HMAC; werkt zonder token en login | idem |
| idem, ontkoppelen | Open stroom sluit; laatst gezien klopt; `pendingRevoke` gaat bij het volgende verzoek met host-token weg; 30 dagen | idem |
| idem, herstart | Verzoeken gaan naar de nieuwe poort; ertussen 503 met CORS-koppen | idem |
| idem, bestand en log | Atomisch, `0600`, onleesbaar geeft een lege lijst; geen token, login, query, koppelcode of QR-inhoud in het log | idem |
| `feedback/test/feedback.test.ts`, uitbreiden | `redactReport` haalt `owt_…`, `*.ts.net`, `100.x.y.z` en `naam@github` weg | `pnpm --filter @bonzaiwork/feedback test` |
| Een e2e tegen de echte server | Koppelen met bevestiging, een sessie via de poortwachter, `PUT /workspace/:id/permissions/mode` geeft 403, na `DELETE /tokens/:id` 401 | zoals `pnpm --filter @bonzaiwork/litellm e2e` |
| Vitest: verbindingsbron | 401 geeft "Opnieuw koppelen"; netwerkfout is een opstartfout; projectgegevens los van de Mac, ook als `/bonzaiwork/projects` 404 geeft; geen `PUT …/default-model` uit zichzelf; mogelijkheden per bron | `pnpm --filter @bonzaiwork/app test` |
| Vitest: verbindingsstatus | Twee fouten of een mislukte ping geeft onbereikbaar; terugkeer breekt de stroom af; een verkeerd bewijs stuurt geen token | idem |
| Vitest: versie en koppelen | Het juiste bijwerkscherm; een QR-code met een andere versie, `http://`, pad, query of ander domein geweigerd; plakveld alleen in ontwikkeling | idem |
| Headless Chromium, 390×844 | Koppelscherm, "Mac niet bereikbaar", sloten met reden (ook op Voor jou, Taken, Routines, de kaarten met voorstellen en de instructies van een project); op Voor jou werken de kaarten voor een toestemmingsvraag en een formulier wel; alle standen van de groep op de Mac | met de hand, schermafbeeldingen in de PR |
| Desktop ongewijzigd | Geen `@capacitor` in `apps/bonzaiwork/dist`; schermafbeeldingen gelijk. Het sneller opnieuw verbinden (§9.4) mag wel meekomen | bestaande tests en vergelijken |
| Simulator in de CI | De iOS-app bouwt zonder ondertekening | taak in `bonzaiwork.yml` op `xcode-27` (§6.12) |

### 13.2 Alleen te meten op een echte Mac en iPhone

Het voorstel wil deze lijst bijhouden tot en met fase 3: de live stroom in het webvenster via Serve; slaap en wisselen van netwerk; App
Nap; de varianten van Tailscale op macOS; `whois` en de koppen van Serve; goedkeuring van apparaten; Face ID; TestFlight. De vragen van fase
0 staan in §14 van de specificatie. "Lokale tests bewijzen geen echte installatie" (P§9).

### 13.3 Bestaande tests rond de koppelpunten (code nu)

| Bestand | Wat het nu bewaakt |
|---|---|
| `live/http.test.ts` | Codes worden zinnen van de app; wachten tijdens het starten; een kale 404 |
| `live/engine.test.ts`, `live/index.test.ts`, `live/meta.test.ts` | De live-client waar de derde bron in komt |
| `hooks/test/server-hooks.test.ts` | Het samenvoegen van routes en hooks |
| `feedback/test/feedback.test.ts` | Opschonen van wat de Mac verlaat |
| `apps/server/test/downstream-hooks.test.ts` | Het aanhaakpunt |
| `scripts/bonzaiwork/check-patches.mjs` | Geen wijziging in OpenWork zonder rij (SC-07) |

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Bestaand.** Alleen documenten; er is geen code van dit onderwerp.

| Bestand | Wat |
|---|---|
| `docs/bonzaiwork/mobiele-app-plan.md` | Het voorstel |
| `docs/bonzaiwork/kennisbank/knowledge/references/mobiele-app-plan.md` | De verwijzing in de kennisbank |
| `docs/bonzaiwork/kennisbank/knowledge/architectuur/ui-app.md` | Eén zin: "nog niet gebouwd of besloten" |
| `docs/bonzaiwork/README.md` | Eén regel in de structuurlijst |

**Nieuw volgens het voorstel** (bestaat niet)

| Bestand | Wat | Fase |
|---|---|---|
| `docs/bonzaiwork/mobiele-app-fase0.md` | Het verslag van de metingen, met nepnamen | 0 |
| `packages/bonzaiwork-remote/package.json`, `tsconfig.json` | Het pakket `@bonzaiwork/remote` | 1 |
| `packages/bonzaiwork-remote/src/gate.ts` | De poortwachter | 1 |
| `packages/bonzaiwork-remote/src/devices.ts` | De gekoppelde telefoons | 1 |
| `packages/bonzaiwork-remote/src/tailscale.ts` | Het commando `tailscale` en de zelftest | 1 |
| `packages/bonzaiwork-remote/src/routes.ts` | De routes voor de Mac-app | 1 |
| `packages/bonzaiwork-remote/test/*.test.ts` | De tests van §13.1 | 1 |
| `apps/bonzaiwork/desktop-main/keep-awake-source.ts` | De Mac wakker houden | 1 |
| `apps/bonzaiwork/src/features/settings/group-telefoon.tsx` | De groep in Settings | 1 |
| `apps/bonzaiwork/src/backend/live/remote.ts` | `Backend.remote` in de live-backend | 1 |
| `apps/bonzaiwork/src/backend/live/connection.ts` | `resolveDesktop`, `resolveRemote`, `resolveDev` | 2 |
| `apps/bonzaiwork/src/backend/live/connectivity.ts` | De verbindingsstatus | 2 |
| `apps/bonzaiwork/src/features/pairing/*` | De schermen van §9.2 | 2 |
| `apps/bonzaiwork/src/native/*` | De laag voor iOS, met een neplaag voor ontwikkeling | 2 |
| `apps/bonzaiwork/capacitor.config.ts` | De instellingen van §10.4 | 2 |
| `apps/bonzaiwork/ios/` | Het iOS-project, met de eigen plug-in, `PrivacyInfo.xcprivacy` en het icoon | 2 |
| `docs/bonzaiwork/iphone.md` | Wat alleen op een echte iPhone te toetsen is, zoals `windows.md` | 3 |

**Te wijzigen volgens het voorstel** (bestaat, nog niet gewijzigd)

| Bestand | Wijziging |
|---|---|
| `packages/bonzaiwork-server-hooks/src/server-hooks.ts`, `package.json` | De routes en de start van de poortwachter |
| `packages/bonzaiwork-feedback/src/redact.ts`, `test/feedback.test.ts` | Patronen `owt_[0-9a-f]{32}`, `[a-z0-9-]+\.[a-z0-9-]+\.ts\.net`, `100\.\d+\.\d+\.\d+`, `\S+@(github\|passkey)\b` |
| `apps/bonzaiwork/desktop-main/main.ts` | De bron registreren |
| `apps/bonzaiwork/src/features/settings/app-settings.tsx`, `src/lib/router.ts` | De groep (de router noemt het voorstel niet; afgeleid) |
| `apps/bonzaiwork/src/env.d.ts` | `VITE_BONZAIWORK_TARGET?: "ios"` |
| `apps/bonzaiwork/src/backend/types.ts`, `queries.ts`, `select.ts` | De interface, sleutels en de derde tak |
| `apps/bonzaiwork/src/backend/live/index.ts`, `http.ts`, `engine.ts`, `today.ts` | `createLiveBackend(source)`, teksten, time-out, sneller opnieuw verbinden |
| `apps/bonzaiwork/src/backend/demo/*` | `Backend.remote` in de demo |
| `apps/bonzaiwork/src/main.tsx`, `src/app.tsx`, `index.html` | Opstartschermen, geen eerste start, hoogte van de balk |
| `apps/bonzaiwork/src/features/shell/tab-bar.tsx`, `user-menu.tsx` | De uitsparing; het menu (K14) |
| `apps/bonzaiwork/src/features/feedback/feedback-dialog.tsx` | Alleen het formulier |
| `apps/bonzaiwork/src/features/today/*`, `features/tasks/*`, `features/routines/*`, `features/brain/cards.tsx`, `share-card.tsx`, `dreaming-settings.tsx` | Op slot bij de bron "remote" (niet in het voorstel; afgeleid, BG-19) |
| `apps/bonzaiwork/src/features/home/attention-cards.tsx` | Alleen `ProposalCard` en `RoutineCard` op slot bij "remote"; toestemmingsvraag en formulier blijven werken (§9.4; niet in het voorstel; afgeleid, BG-19) |
| `apps/bonzaiwork/src/features/settings/instructions.tsx` | Instructies alleen lezen en niet vanzelf opslaan zonder `projectAdmin` (niet in het voorstel; afgeleid, BG-19) |
| `apps/bonzaiwork/src/features/project/settings-rows.tsx`, `links-tab.tsx`, `features/settings/group-project.tsx` | Projectgegevens op het apparaat bewerkbaar, als `OV-21` ja is (niet in het voorstel) |
| De projectinstellingen in `apps/bonzaiwork/src/features/settings/` | Op slot zonder `projectAdmin` |
| `apps/bonzaiwork/src/copy.ts`, `src/copy/server.ts` | Teksten |
| `apps/bonzaiwork/package.json`, `.gitignore`, `README.md` | Script `build:ios`, afhankelijkheden, genegeerde bestanden, uitleg |
| `.github/workflows/bonzaiwork.yml`, `scripts/bonzaiwork/ci-scope.mjs` | Tests van het pakket, de bouw in de Simulator met een extra uitvoer van `ci-scope.mjs`, de uploadtaak (§6.12) |
| `scripts/bonzaiwork/upstream-sync-report.mjs` | In `WATCH`: `server/tokens.ts`, `server/routes/core.ts`, `server/server.ts`, `server/allowed-hosts.ts`, `electron/runtime.mjs` |
| `docs/bonzaiwork/frontend-contract.md`, `release-notes.md`, `README.md` | De routes, de aankondiging, de geheimen onder "Eenmalig instellen" |

### 14.2 Van eis naar code en test

Alle code en tests in deze tabel zijn **gepland**; niets ervan bestaat.

| Eisen in spec.md | Code (voorstel) | Tests (voorstel) |
|---|---|---|
| FR-001 tot en met FR-003 (alleen schermen, zelfde code, Serve) | `capacitor.config.ts`, `ios/`, `connection.ts`, `select.ts` | Vitest verbindingsbron; echte iPhone |
| FR-004 tot en met FR-006 (server op de Mac, vaste poort, geen patch) | `gate.ts` | `remote/test/` herstart; `check-patches.mjs` |
| FR-007 (zonder Mac niets) | `connectivity.ts`, `features/pairing/` | Vitest verbindingsstatus |
| FR-008, FR-009 (standaard uit, noodrem) | `routes.ts`, `gate.ts`, `group-telefoon.tsx` | `remote/test/`; headless |
| FR-010 tot en met FR-012 (adres, login, commando vinden) | `tailscale.ts` | `remote/test/`; echte Mac |
| FR-013 tot en met FR-015 (de groep) | `group-telefoon.tsx` | headless in de demo |
| FR-016 tot en met FR-019 (zelftest) | `tailscale.ts`, `routes.ts` | `remote/test/`; echte Mac |
| FR-020 tot en met FR-022 (code en QR) | `gate.ts`, `routes.ts`, `group-telefoon.tsx` | `remote/test/` koppelen; headless |
| FR-023 tot en met FR-025 (scannen, vragen, geen link) | `features/pairing/`, `native/`, `Info.plist` | Vitest koppelen |
| FR-026 tot en met FR-030 (bevestigen, token, opnieuw koppelen) | `gate.ts`, `routes.ts`, `devices.ts` | `remote/test/` koppelen; e2e |
| FR-031 tot en met FR-033 (camera, plakken, eerlijk zeggen) | `features/pairing/` | Vitest; Simulator |
| FR-034 (wat de Mac bewaart) | `devices.ts` | `remote/test/` bestand |
| FR-035 tot en met FR-037 (sleutelhanger, app-slot) | `native/`, de eigen plug-in | echte iPhone |
| FR-038 tot en met FR-044 (bewijs, volgorde, standen) | `connectivity.ts`, `live/index.ts`, `gate.ts` (ping, CORS) | Vitest; `remote/test/` ping en CORS |
| FR-045 tot en met FR-047 (terugkeer, achtergrond, opstartschermen) | `live/engine.ts`, `connectivity.ts`, `main.tsx` | Vitest; echte iPhone |
| FR-048 tot en met FR-059 (de poortwachter) | `gate.ts` | `remote/test/` toegang, CORS, koppen, streaming, herstart; e2e |
| FR-060 tot en met FR-064 (de lijst) | `gate.ts` | `remote/test/` lijst; e2e |
| FR-093 (een weigering is geen "bestaat") | `gate.ts`, eventueel `probe` in `live/http.ts` | `remote/test/` lijst; Vitest verbindingsbron |
| FR-065 tot en met FR-070 (wat werkt en wat op slot staat) | `types.ts`, `live/index.ts`, projectinstellingen (ook `features/settings/instructions.tsx`), `features/today/`, `features/tasks/`, `features/routines/`, `features/home/attention-cards.tsx`, `features/brain/`, `copy/server.ts`, `feedback-dialog.tsx` | Vitest; headless 390×844 |
| FR-071 tot en met FR-073 (toetsenbord, statusbalk, bron) | `native/`, `tab-bar.tsx`, `index.html`, `app.tsx` | Simulator; echte iPhone; desktop ongewijzigd |
| FR-074 tot en met FR-078 (ontkoppelen) | `routes.ts`, `gate.ts`, `devices.ts`, `features/pairing/` | `remote/test/` ontkoppelen; echte iPhone |
| FR-079 tot en met FR-081 (uitzetten, wakker houden) | `gate.ts`, `group-telefoon.tsx`, `keep-awake-source.ts` | `remote/test/`; echte Mac |
| FR-082, FR-083 (versies) | `routes.ts` (`remoteApi`), `features/pairing/`, CI | Vitest versiecontrole |
| FR-084 tot en met FR-088 (verspreiding) | `bonzaiwork.yml`, `ios/` | de eerste upload; eerste test na fase 3 |
| FR-089, FR-090 (logs en opschonen) | `gate.ts`, `redact.ts` | `remote/test/` log; `feedback.test.ts` |
| FR-091, FR-092 (openbare repository) | `.gitignore`, `Local.xcconfig` | nalezen vóór elke PR |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

Er is geen eerste bouw geweest. De valkuilen komen uit het voorstel, uit de code waar het op aansluit en uit het nalezen voor deze specificatie.

### 15.1 Wat er eerst moet zijn

| Nodig | Specificatie |
|---|---|
| De server met het aanhaakpunt, zijn tokens en de engine v2 | [upstream-fork](../upstream-fork/spec.md), [engine-en-toegang](../engine-en-toegang/spec.md) |
| De Electron-entry met globale bronnen en `<state>` | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| De backend-interface, de live-client en de demo | [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| De schermen: [sessies](../sessies/spec.md), [chat](../chat/spec.md), [projecten](../projecten/spec.md), [voor-jou](../voor-jou/spec.md), [taken](../taken/spec.md), [instellingen](../instellingen/spec.md), [app-shell](../app-shell/spec.md) | – |
| Het opschonen van feedback | [feedback](../feedback/spec.md) |
| De CI en de promotie naar `main` | [ontwikkelproces](../ontwikkelproces/spec.md) |

De telefoon is het laatste onderdeel om te bouwen: hij gebruikt alles en niets hangt ervan af.

### 15.2 Volgorde

0. **Beslis** `OV-20` (komt dit er), `OV-01`, `OV-02`, `OV-14` en `OV-15`. Pas dan deze specificatie aan.
1. **Fase 0: meten** (2–3 werkdagen), buiten de repository:
   1. Tailscale, MagicDNS en HTTPS aan. Eerst de toegangsregel en de goedkeuring van apparaten.
   2. Een tijdelijk token maken, met het host-token direct uit het bestand, zodat het niet op het scherm of in de geschiedenis van de shell
      komt. De poort staat in `openwork-server-state.json`, of is te vinden met `lsof -nP -iTCP -sTCP:LISTEN`.

      ```bash
      curl -X POST http://127.0.0.1:<serverpoort>/tokens \
        -H "X-OpenWork-Host-Token: $(jq -r '.credentials.hostToken' "<userData>/openwork-server-tokens.json")" \
        -H "Content-Type: application/json" \
        -d '{"scope":"collaborator","label":"spike fase 0"}'
      ```
   3. Serve **in de voorgrond**, naar een wegwerpproxy van ongeveer 30 regels die het host-token weggooit, alleen het proeftoken doorlaat
      en de koppen toont.
   4. Een wegwerpproject met Capacitor, met de schermen ingebouwd en zonder `server.url`. Bouwen met
      `NODE_ENV=development pnpm --dir apps/bonzaiwork exec vite build --outDir <proef>/www`: alleen dan is `import.meta.env.DEV` waar en
      werkt `?server=…&token=…`. `--mode development` is niet genoeg. Zet `ios.webContentsDebuggingEnabled: true` in de proef, en op de iPhone
      Ontwikkelaarsmodus en Web Inspector (Instellingen → Safari → Geavanceerd) aan. De start-URL heeft geen query; voer daarom in de
      console van Safari (Ontwikkel → de iPhone → de app) uit:
      `location.replace('capacitor://localhost/?server=https://<mac>.<tailnet>.ts.net&token=<token>')`. Een gratis profiel verloopt na 7
      dagen. Kan de Mac geen Xcode 27 draaien: Capacitor 8.6.x met Xcode 26.
   5. Loopt dat vast: de ontwikkelserver van Vite. Vite 6 weigert onbekende Host-namen, dus start hem met
      `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<mac>.<tailnet>.ts.net pnpm --dir apps/bonzaiwork exec vite --host 127.0.0.1` (een interne
      variabele van Vite, alleen voor deze proef) en, ook in de voorgrond, `tailscale serve --https=8443 5183`. Open op de iPhone in een
      privévenster van Safari `https://<mac>.<tailnet>.ts.net:8443/?server=https://<mac>.<tailnet>.ts.net&token=<token>`. Het token staat dan in
      een URL: trek het dezelfde dag in. De ontwikkelserver kan bestanden van de Mac tonen; laat hem niet langer open dan de proef.
   6. Opruimen: token intrekken, `tailscale serve reset`, en controleren dat `tailscale serve status` leeg is.
2. **Fase 0c: Apple** (vanaf week 1, loopt mee): `OV-03` en `OV-04` beslissen, inschrijven, de app aanmelden, een lege build met de hand
   in TestFlight.
3. **Fase 1: de poortwachter en de Mac** (8–10 werkdagen). Eerst `devices.ts` en `gate.ts` met de tests als aanvaller, dan de lijst uit de echte
   aanroepen, dan koppelen, dan de groep in Settings en wakker houden (volgorde binnen de fase afgeleid).
4. **Fase 2: de iOS-app** (13–18 werkdagen). Eerst `cap add ios`, `cap sync ios` en een build in de Simulator binnen deze pnpm-workspace:
   Swift Package Manager wijst via symlinks naar `node_modules/.pnpm`, en dat dekt de documentatie van Capacitor niet. Dan de bron
   "remote", de verbindingsstatus, de schermen, de sloten en de plug-ins.
5. **Fase 3: TestFlight via de CI** (3–5 werkdagen), en de eerste test van een werkdag.

Elke fase is één PR, behalve fase 0 (een verslag) en 0c (buiten de repository). Wanneer een fase klaar is, staat in §10 van de specificatie.

**Terugdraaien.** Fase 1: de schakelaar uit of `BONZAIWORK_REMOTE=0`; tokens van gekoppelde telefoons eerst intrekken, want die blijven anders bij
de server staan (afgeleid). Fase 2 en 3: de build in TestFlight laten verlopen; de desktop-app bevat er niets van.

### 15.3 Valkuilen

| Valkuil | Gevolg | Wat je doet |
|---|---|---|
| Serve rechtstreeks naar de server zetten, "even om te proberen", met `--bg` | De echte server staat blijvend open op de tailnet, ook voor het host-token. De desktop onthoudt zijn poort, dus het blijft werken | Alleen via een proxy en in de voorgrond |
| De lijst van P§5.8 letterlijk overnemen | De engine lijkt gestopt en elk bericht mislukt | §7.4 |
| Een route waar de app een `probe` op doet niet op de lijst zetten | De 403 van de poortwachter telt als "bestaat"; de app gebruikt een functie die er niet is, en bij `/bonzaiwork/projects` mislukt de projectlijst | Elke geprobede route doorlaten (§6.5, stap 5), of 403 bij "remote" als "bestaat niet" tellen |
| De verbinding van Serve als "de telefoon" behandelen | Een ander apparaat lift mee op een goedgekeurde verbinding; ontkoppelen kan ook de stroom van een andere telefoon sluiten (afgeleid) | Het apparaat controleren op `X-Forwarded-For` per verzoek, en per token de lopende antwoorden bijhouden en afbreken |
| `moveToAutoOnce` laten draaien op de telefoon | Koppelen wijzigt het standaardmodel van projecten op de Mac | Overslaan bij "remote" (BG-17) |
| `session*` als patroon | Verwijderen en terugzetten van bestanden komen mee | Elk pad met methode uitschrijven |
| "Alles onder een project lezen" als patroon | Configuratie en export komen mee | idem |
| CORS-koppen toevoegen in plaats van vervangen | Twee waarden; het webvenster weigert het antwoord | Vervangen, en testen op precies één |
| CORS-koppen vergeten op eigen fouten | "Opnieuw koppelen" wordt "Mac niet bereikbaar" | Op elk antwoord zetten |
| `Allow-Headers` en `Allow-Methods` vergeten | Geen enkel verzoek met een token komt door | §7.5 |
| `probe` vóór de status aanroepen | 401 telt als "bestaat" | Eerst ping, dan status, dan `probe` |
| `reader.read()` laten aflopen na de achtergrond | De app hangt zonder melding | Afbreken bij terugkeer |
| `CapacitorHttp` aan laten staan | Het antwoord komt in één keer aan het eind | Uitdrukkelijk uitzetten |
| De poortwachter per start van de hooks maken | De poort is bezet na een herstart van de server | Eén per proces (§4.3) |
| Wachten op een seintje dat de server stopt | Dat komt niet | 503 als doorsturen mislukt |
| De controle op het apparaat stil overslaan als `tailscale` ontbreekt | De gebruiker denkt dat een gestolen token op een ander apparaat niet werkt | In de groep zeggen dat de controle ontbreekt (BG-05) |
| Vertrouwen op het bewijs tegen een programma van dezelfde gebruiker | De `gateKey` staat in een bestand dat elk programma van de gebruiker kan lezen, ook de AI met een shell (BG-16) | Het bewijs is een vangrail; niet anders voorstellen |
| `readOnly` gebruiken als slot | Connecties, uitvoerstand en instructies zijn nog te wijzigen; Voor jou, Taken en Routines tonen knoppen die pas bij het klikken falen | `projectAdmin` en sloten op de bron "remote" in de schermen (§9.4), de lijst als grens |
| Schermen aanpassen op breedte of aanraken | Een Windows-laptop met aanraakscherm verandert mee | Alleen op de verbindingsbron |
| Het gebruikersmenu verbergen | De vaste weg naar My agent en Routines is weg | `OV-14` |
| Echte namen in een verslag of schermafbeelding | De repository is openbaar | `mac.tail0000.ts.net` en nepwaarden |
| Uploadtaak in de gewone groep van de workflow | `cancel-in-progress: true` breekt een lopende upload af | Een eigen groep met `cancel-in-progress: false` |

### 15.4 Wat de tests als aanvaller moeten bewaken

- Een token van de desktop, een onbekend token en het host-token komen niet door, ook niet voor `/health`.
- Een andere login, een ander apparaat, Funnel, een verkeerde Host en een andere herkomst worden geweigerd.
- Elke schrijfroute die niet op de lijst staat geeft 403. Laat de test de routes van de echte server opsommen, zodat een nieuwe route na een
  merge vanzelf meedoet (afgeleid).
- Trucs met het pad: gecodeerde schuine strepen en punten, dubbele schuine strepen, `/w/<id>/`, `/opencode/*`, `Upgrade`.
- Een koppelcode werkt één keer, 2 minuten, en geeft nooit een token zonder bevestiging op de Mac.
- Een ontkoppelde telefoon houdt geen open stroom.
- Een verkeerd bewijs: het token verlaat de telefoon niet.
- Er staat geen geheim in het log.

### 15.5 Wat je niet overneemt

- De regelnummers van het voorstel, en `SERVER_MESSAGES`, `allowedModels`, "de kandidaat" en "Vandaag": die bestaan niet meer.
- De Nederlandse schermteksten: de app is Engels.
- De maat `3.5rem` voor de vensterbalk (in het voorstel: tabbalk).
- De reden dat het featureregister niet kan.
- `packages/remote-sessions` en de schermen voor verbinden op afstand die OpenWork zelf heeft weggehaald.
- De wegwerpcode van fase 0.

Er is geen dode code: er is niets gebouwd.

## 16. Open werk

Alles is open. De volgorde waarin het nodig is:

| Wanneer | Wat | Waar |
|---|---|---|
| Vóór alles | Komt de iPhone-app er, en wanneer | `OV-20` |
| Vóór fase 0 | Wat versie 1 kan; Tailscale als extra app; een eigen telefoonontwerp eerst of later | `OV-01`, `OV-02`, `OV-14` |
| Week 1 | Het account bij Apple, de id en de naam | `OV-03`, `OV-04` |
| Fase 0 | De metingen | §14 van de specificatie |
| Vóór fase 1 | Vlag of eigen schakelaar; de lijst; standaardpoort, 429, foutcodes, veldnamen, ontbrekende routes, sleutel per telefoon, opnieuw koppelen zonder `gateKey`; weigeren en verlopen; chatten zonder de stap vóór een bericht; de overige aanbevelingen | `OV-06` tot en met `OV-12`, `OV-15` tot en met `OV-19` |
| Vóór fase 2 | Engelse teksten; Capacitor 9 of 8.6; Swift Package Manager met pnpm; de plug-in voor de sleutelhanger; waar het adres van de Mac staat; eigen projectgegevens bewerkbaar of niet | `OV-13`, `OV-21`, §2, §5.3 |
| Vóór een release met teamkennis aan | Chatten met teamkennis die niet vooraf bijgewerkt is; delen vanaf de telefoon | `OV-18` |
| Na elke beslissing | Een besluit in de kennisbank (`mobiele-app-plan/K<n>`), en na het bouwen een concept onder `architectuur/` | P§13 |
| Later, met een eigen plan | Schrijven op Voor jou en Taken, meldingen, Android | §4 van de specificatie |
