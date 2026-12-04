# Mobiele app (iPhone): implementatieplan

Status: **voorstel**, nog niets gebouwd. Datum: 2026-12-03 (herzien na review, zelfde dag). Opdracht van de product
owner: een iPhone-app die **alleen de BonzaiWork-UI** draait en via Tailscale verbindt met de OpenWork-server op de
eigen MacBook, verspreid als TestFlight-bèta. Verwant: [`ui-v2.md`](./ui-v2.md) (de UI die ook op de telefoon draait)
en [`ontbrekende-server-routes.md`](./ontbrekende-server-routes.md) (functies die nog op een route wachten).

Codeverwijzingen zijn `pad:regel` vanaf de root van de repo, gecontroleerd op 2026-12-03 (upstream `v0.18.66`).
Wat niet in de code of in documentatie is nagekeken, staat er als *(niet geverifieerd)* bij. E- en O-nummers staan in
[`referentie.md`](./referentie.md) en in de besluitentabel van [`README.md`](./README.md).

## 0. Het idee

De iPhone wordt een scherm voor je Mac. De app op de telefoon bevat dezelfde React-UI als de desktop-app, maar
geen engine, geen bestanden en geen keys. Hij praat over HTTPS met je Mac, via Tailscale Serve
(`https://<mac>.<tailnet>.ts.net`). Op de Mac zet een kleine **poortwachter** (eigen code) dat verkeer door naar de
OpenWork-server, die zoals nu alleen op `127.0.0.1` luistert. De poortwachter laat alleen door wat de telefoon nodig
heeft. De telefoon krijgt een **eigen token** dat je op de Mac met één klik intrekt. Staat de Mac uit of slaapt hij,
dan zegt de app dat, en meer niet.

Klaar als (einde fase 3):

1. De product owner installeert de app via interne TestFlight, koppelt hem met een QR-code op de Mac en bevestigt
   de koppeling op de Mac.
2. Vanaf de iPhone kun je chatten in elk project, het antwoord live zien binnenkomen en een toestemmingsvraag van de
   agent beantwoorden.
3. Vandaag, de agenda, breinen en bestanden zijn te lezen. Wat alleen op de Mac kan, staat zichtbaar op slot met de
   reden (DESIGN P4, C5).
4. Slaapt de Mac, of staat Tailscale uit, dan toont de app binnen 6 seconden "Mac niet bereikbaar" met
   "Opnieuw proberen".
5. Op de Mac zie je welke telefoons gekoppeld zijn en wanneer ze voor het laatst verbinding hadden. "Ontkoppelen"
   blokkeert de telefoon direct, ook een lopende stroom.
6. Via Tailscale komt alleen door wat op de lijst van de poortwachter staat; elke andere schrijfroute krijgt 403.
7. `PATCHES.md` heeft geen nieuwe rij.

## 1. Doel en niet-doelen

**Doel**

- Onderweg doorwerken met je eigen BonzaiWork: chatten, antwoorden volgen, toestemming geven, lezen.
- De Mac blijft de enige bron. Bestanden, breinen, de engine en de LiteLLM-key verlaten de Mac niet (E5).
- Veilig genoeg voor een persoonlijke tailnet: een apart, intrekbaar token per telefoon, een poortwachter die alleen
  de nodige routes doorlaat, een app-slot op de telefoon, en niets open naar internet.

**Niet-doelen** (zie ook §12)

- Geen cloud, geen eigen server en geen Den (E6, E7). Ook geen Tailscale Funnel: de Mac is nooit publiek bereikbaar,
  en de poortwachter weigert Funnel-verkeer (§5.8).
- Geen engine, geen projectbestanden en geen key op de telefoon. Geen offline-modus.
- Geen beheer vanaf de telefoon in deze iteratie: key koppelen, projecten maken, connecties, breinen, routines en
  agenda-correcties gebeuren op de Mac (K5).
- Geen Android in deze iteratie. Capacitor en de poortwachter maken het later mogelijk; dat is een aparte beslissing.
- Geen App Store en geen externe TestFlight-testers (K9).

## 2. Beslissingen

"Opdracht" komt van de product owner. "Voorstel" geldt tot iemand het afwijst. "Open" wacht op een antwoord in §11.

| # | Beslissing | Gevolg | Stand |
|---|---|---|---|
| K1 | **Alleen de UI op de iPhone.** Bestanden, breinen, engine en LiteLLM-key blijven op de Mac. | Geen projectdata en geen key op de telefoon. Zonder Mac doet de app niets, behalve dat zeggen. | opdracht |
| K2 | **Verbinding alleen via Tailscale Serve** (HTTPS binnen je tailnet). | De server blijft op `127.0.0.1`. Geen Funnel, geen LAN-bind, geen eigen certificaten, geen uitzonderingen in App Transport Security. | opdracht |
| K3 | **Een poortwachter in eigen code** op een vaste loopback-poort. Tailscale Serve wijst naar de poortwachter, niet naar de server. | Nodig omdat de serverpoort niet vast is (§3). De poortwachter laat alleen gekoppelde telefoontokens van het verwachte account door, en alleen de routes op zijn lijst (standaard weigeren, §5.8). Hij dwingt ontkoppelen af. Geen upstream-patch. | voorstel |
| K4 | **Eén eigen token per iPhone**, scope `collaborator`, met label. De poortwachter maakt het pas na bevestiging op de Mac, met de bestaande `POST /tokens` op loopback. | Apart in te trekken. De telefoon krijgt nooit het host-token, een owner-token of het client-token van de desktop (§5.1). De renderer kiest niet wat er geregistreerd wordt. | voorstel |
| K5 | **Versie 1 is chatten en lezen.** De telefoon draait zonder host-token; de UI staat in de alleen-lezen-modus die hij al heeft. | Chat, toestemming en lezen werken. Beheer staat op slot met "Doe dit op je Mac". De grens is de lijst van de poortwachter, niet `readOnly` in de UI (§5.5). | voorstel (KV1) |
| K6 | **Capacitor-schil met de gebundelde UI**, in `apps/bonzaiwork/ios/`. | Dezelfde React-code met een build-doel `ios`. Geen `server.url` (externe pagina), en `CapacitorHttp` staat uit. | voorstel |
| K7 | **Koppelen met een QR-code met een eenmalige code**, bevestigd op de Mac. Het token gaat in de iOS-keychain, alleen voor dit apparaat, achter Face ID. | De QR-code bevat geen token. Het token staat nooit als tekst op het scherm en gaat niet mee naar iCloud. | voorstel (KV12) |
| K8 | **Standaard uit.** Een schakelaar "Toegang vanaf je telefoon" op de Mac, plus de kill switch `BONZAIWORK_REMOTE=0`. | Volgt de feature-flag-regel uit AGENTS.md op de BonzaiWork-manier, zoals `BONZAIWORK_TODAY` (§6.6). | voorstel |
| K9 | **Interne TestFlight**, met builds van een gepromoveerde `main`-commit. | Geen App Review en geen externe testers in deze iteratie. | opdracht (TestFlight), voorstel (intern; KV5) |
| K10 | **Geen upstream-wijziging.** | Alles in `apps/bonzaiwork/`, `packages/bonzaiwork-*`, `scripts/bonzaiwork/` en `.github/workflows/bonzaiwork.yml`. `PATCHES.md` blijft gelijk. | voorstel |
| K11 | **Tailscale is een extra app** op de Mac en op de iPhone. Dat wijkt af van E1 ("geen extra apps"). | Expliciet vastleggen. De desktop-app zelf blijft zelfstandig. | open (KV2) |
| K12 | **De telefoon meet niets van de Mac.** Geen agenda-aanwezigheid melden, geen screenshot of logs bij feedback. | Die routes meten de Mac, niet de telefoon (§6.3). | voorstel |
| K13 | **Projectgegevens staan op de telefoon apart**, tot de serverroute `/bonzaiwork/projects` bestaat. | Beschrijving, kleur, pins, archief, chatnotities, links en toegestane modellen van de Mac zie je op de telefoon niet; de telefoon begint leeg (§3, §6.3). | voorstel |

## 3. Hoe het nu werkt

| Onderdeel | Plek | Gedrag nu |
|---|---|---|
| Server starten | `apps/desktop/electron/runtime.mjs:1919`, `apps/desktop/electron/runtime.mjs:1977-1997` | De desktop start de server in hetzelfde proces, op `127.0.0.1`, met `corsOrigins: ["*"]`, `approvalMode: "auto"` en eigen tokens. |
| Env-variabelen | `apps/server/src/config.ts:282-286`, `apps/server/src/config.ts:321-327`, `apps/server/src/config.ts:350-351`, `apps/server/src/embedded.ts:83-84` | `OPENWORK_HOST`, `_PORT`, `_TOKEN`, `_HOST_TOKEN` en `_CORS_ORIGINS` bestaan, maar de desktop geeft die waarden zelf mee en dat wint. In de desktop doen ze dus niets. `OPENWORK_ALLOWED_HOSTS` werkt wel: de desktop geeft `allowedHosts` niet mee. |
| Poort | `apps/desktop/electron/runtime.mjs:33-34`, `apps/desktop/electron/runtime.mjs:734-749`, `apps/desktop/electron/runtime.mjs:1550-1592`, `apps/desktop/electron/runtime.mjs:2057` | Eerst de huidige poort, dan een onthouden poort per eerste werkmap (`openwork-server-state.json`), anders kiest het OS een poort. De poort kan dus veranderen, maar blijft vaak lang gelijk. |
| Host-check | `apps/server/src/allowed-hosts.ts:10-18`, `apps/server/src/server.ts:1087-1096` | Zonder `allowedHosts` (de desktop) antwoordt de server op elke Host-naam. Met een lijst: loopback (`localhost`, `*.localhost`), IP-adressen, de bind-host en de genoemde namen; `*` laat alles door. Anders volgt 403 `host_not_allowed`, nog vóór OPTIONS en auth. |
| CORS | `apps/server/src/server.ts:2487-2512` | `Access-Control-Allow-Origin: *` voor elke origin, op elk antwoord. `Authorization` en `X-OpenWork-Host-Token` zijn toegestaan; `X-Next-Cursor` en `Link` zijn zichtbaar voor de client. Er is geen `Access-Control-Max-Age`. |
| Auth | `apps/server/src/routes/registry.ts:7`, `apps/server/src/server.ts:1174-1183`, `apps/server/src/server.ts:2515-2556` | Vijf modi: `none`, `client` (Bearer), `host` (host-token óf Bearer met scope `owner`), `host-token` (alleen de kop `X-OpenWork-Host-Token`) en `policy` (als `client`, tenzij het beleid van een beheerde desktop de evaluatie zelf afhandelt). Voor dit plan tellen `client`, `host` en `host-token`. De vergelijking met het host-token is een gewone `===`. |
| Tokens | `apps/server/src/tokens.ts:109-148`, `apps/server/src/routes/core.ts:394-419` | `POST /tokens` maakt een token (`owt_` plus 32 hextekens) met scope en label. `GET /tokens` toont ze zonder hash, `DELETE /tokens/:id` trekt er een in; alle drie zijn `host`. De server bewaart alleen de SHA-256. Het client-token van de desktop telt als `collaborator`. Er is geen verloopdatum, geen "laatst gebruikt" en geen afbakening per project. |
| Tokens van de desktop | `apps/desktop/electron/runtime.mjs:1494-1497`, `apps/desktop/electron/runtime.mjs:1875-1889`, `apps/desktop/electron/runtime.mjs:2018-2032` | Client- en host-token staan in `openwork-server-tokens.json` in de userData-map (`credentials.hostToken`). De desktop maakt zelf een owner-token via `POST /tokens`. De UI krijgt owner- en host-token via de bridge (`apps/bonzaiwork/src/backend/live/desktop.ts:26-40`). |
| Engine-token | `apps/server/src/embedded.ts:267` | De engine krijgt het client-token (`collaborator`) als `OPENWORK_SERVER_TOKEN`. |
| BonzaiWork-routes | `apps/server/src/downstream-hooks.ts:20`, `apps/server/src/downstream-hooks.ts:186-189`, `packages/bonzaiwork-server-hooks/src/server-hooks.ts:41` | Hooks kennen alleen `none`, `client` en `host-token`. 56 BonzaiWork-routes zijn `host-token` (bijna alles wat iets wijzigt, plus de GET's voor de status van een breinkloon en de kandidaat), 20 zijn `client` (lezen, plus `POST` presence, models/refresh en routines/preview), 10 zijn `none` (de MCP-routes en de LiteLLM-proxy, met een eigen token). |
| Backendkeuze | `apps/bonzaiwork/src/backend/select.ts:9-25`, `apps/bonzaiwork/src/backend/live/index.ts:53-72` | Live alleen met de Electron-bridge, of in dev (`import.meta.env.DEV`) met `?server=…&token=…`. Een iOS-build valt nu terug op de demo. |
| Alleen-lezen | `apps/bonzaiwork/src/backend/live/http.ts:27-34`, `apps/bonzaiwork/src/backend/live/index.ts:385` | Zonder host-token weigert de client host-acties zelf ("Dit apparaat is alleen-lezen.") en is `readOnly` waar. Chatten werkt: de brein-update vooraf faalt stil (`apps/bonzaiwork/src/backend/live/index.ts:837`). Dit is geen slot: `client`-schrijfroutes (connecties, permissiestand, mappen) roept de UI aan zonder host-token (§5.5). |
| Live-updates | `apps/bonzaiwork/src/backend/live/engine.ts:610-666` | Eén SSE-stroom per project via `fetch` en `getReader()`. Opnieuw verbinden na 1 tot 15 s, pas nadat `read()` eindigt of faalt. Geen controle op een stille stroom. De rest is polling elke 5 tot 60 s (`apps/bonzaiwork/src/backend/queries.ts`). Gewone verzoeken hebben 30 s timeout (`apps/bonzaiwork/src/backend/live/http.ts:156`). |
| Mogelijkheden bij opstarten | `apps/bonzaiwork/src/backend/live/http.ts:192-200`, `apps/bonzaiwork/src/backend/live/index.ts:222-248` | Een probe telt alles behalve 404/405 als "route bestaat", ook 401; een netwerkfout telt als "bestaat niet". De route `/bonzaiwork/projects` bestaat nog niet (alleen de client probeert hem). Projectmeta (beschrijving, kleur, icoon, pins, archief, chatnotities, toegestane modellen, klant, links; `apps/bonzaiwork/src/backend/live/meta.ts:9-28`) staat daarom altijd in localStorage van het apparaat, ook op de Mac. |
| Alleen desktop | `apps/bonzaiwork/src/backend/live/desktop.ts:22-87` | Map kiezen, tonen in Finder, map openen en de serverinfo lopen via Electron. Zonder bridge geven ze niets terug. Links openen valt terug op `window.open`. |
| Mac-levensloop | `apps/desktop/electron/main.mjs:3354-3358`, `apps/desktop/electron/main.mjs:2131-2140`, `apps/desktop/electron/keep-awake.mjs:15-31` | Venster dicht op macOS: app en server draaien door. Afsluiten (⌘Q) stopt de server. Upstream heeft `desktopSetKeepAwake` (IPC, per venster; vervalt als het venster sluit). BonzaiWork gebruikt die niet, en hij is ongeschikt omdat de Mac ook met gesloten venster wakker moet blijven; daarom een eigen bron in het hoofdproces (§6.1). |
| Upstream | `changelog/release-tracker-2026-10-07.md:30`, `apps/server/README.md:43`, `apps/server/src/cli.ts:271` | Upstream heeft "workspace delen" en "verbinden op afstand" uit de desktop gehaald (v0.18.57). Voor `openwork-server web` raadt upstream zelf `tailscale serve` met `--allowed-hosts` aan. |

**Correcties op de eerste inschatting.** (1) `OPENWORK_HOST`, `_PORT`, `_TOKEN`, `_HOST_TOKEN` en `_CORS_ORIGINS`
hebben in de desktop geen effect; alleen `OPENWORK_ALLOWED_HOSTS` wel. (2) De poort komt niet uit 48000–51000: die
constanten worden nergens gebruikt. (3) Er is naast het client- en het host-token een owner-token, en de server
kan per apparaat extra tokens maken.

## 4. Hoe het werkt

```
 iPhone                                         MacBook
 ──────                                         ───────
 BonzaiWork-app (Capacitor, WKWebView)
   origin capacitor://localhost
   UI = dezelfde React-build, gebundeld
   token uit de iOS-keychain (Face ID)
        │ HTTPS · Authorization: Bearer owt_…
        ▼
 Tailscale-app (VPN) ══ tailnet ══▶ Tailscale Serve      https://<mac>.<tailnet>.ts.net (443)
                                       │ http · Host blijft <mac>.<tailnet>.ts.net
                                       │ + Tailscale-User-Login, X-Forwarded-For
                                       ▼
                                    Poortwachter         127.0.0.1:<vaste poort>   (eigen code, in het serverproces)
                                       │ Host · login · gekoppeld token · lijst van routes · eigen CORS + Max-Age
                                       ▼
                                    OpenWork-server      127.0.0.1:<wisselende poort>   (ongewijzigd)
                                       │ /workspace/<id>/opencode2/*      /bonzaiwork/*  (BonzaiWork-hooks)
                                       ▼
                                    OpenCode-engine v2   127.0.0.1:<eigen poort>
                                       │ /bonzaiwork/litellm/v1/*  (lokaal token, key uit de Mac-keychain)
                                       ▼
                                    LiteLLM
```

Stap voor stap, voor één verzoek van de telefoon:

1. De UI doet `fetch("https://<mac>.<tailnet>.ts.net/…")` met het telefoontoken als Bearer. iOS stuurt het via de
   Tailscale-VPN. Een Tailscale-verbinding geeft geen "lokaal netwerk"-vraag op de iPhone, en het
   Let's Encrypt-certificaat van Serve voldoet aan App Transport Security zonder uitzonderingen (bron: Apple TN3179
   en de ATS-documentatie; fase 0 bevestigt het).
2. Tailscale Serve stuurt het door naar `http://127.0.0.1:<vaste poort>`. Serve laat de Host-kop ongemoeid, zet
   `X-Forwarded-For` op het tailnet-adres van de iPhone, voegt `Tailscale-User-Login` toe en haalt vervalste
   kopieën daarvan eerst weg. Via Funnel, vanaf de Mac zelf en vanaf een getagd apparaat komt er geen login-kop mee
   (bron: Tailscale-documentatie en `ipn/ipnlocal/serve.go`, branch `main`).
3. De poortwachter controleert de Host, de login, het token en het pad (§5.8). Een preflight (`OPTIONS`)
   beantwoordt hij zelf.
4. De poortwachter stuurt het verzoek ongebufferd door naar `http://127.0.0.1:<serverpoort>`, met alleen toegestane
   koppen. De server controleert het token opnieuw (scope `collaborator`) en handelt het af zoals voor de desktop.

**Origin, hosts en CORS.** De origin van de app is `capacitor://localhost`, de standaard van Capacitor op iOS.
Gelijke origin met de Mac kan dus niet. De server stuurt al `Access-Control-Allow-Origin: *`, maar of WKWebView `*`
accepteert voor een eigen schema als `capacitor://` is *(niet geverifieerd)*. Daarom zet de poortwachter zelf de
CORS-koppen, op elk antwoord: hij noemt de toegestane origin bij naam en stuurt `Access-Control-Max-Age: 600`.
Zonder Max-Age onthoudt WebKit een preflight maar 5 seconden, en elke poll kost dan een extra verzoek over Tailscale
(bron: WebKit, `CrossOriginPreflightResultCache.cpp`). De Host-naam die de server ziet, wordt `127.0.0.1:<poort>`.
Daarom is `OPENWORK_ALLOWED_HOSTS` voor de telefoon niet nodig.

**Streaming.** Live-updates lopen via één SSE-stroom per open project:
`GET /workspace/<id>/opencode2/api/event` (`apps/bonzaiwork/src/backend/live/engine.ts:619`). Tailscale Serve buffert
`text/event-stream` niet: Go's `ReverseProxy` stuurt zulke antwoorden direct door (bron: Go-broncode). De
poortwachter moet hetzelfde doen. `CapacitorHttp` blijft uit, omdat die het hele antwoord pas aan het eind afgeeft;
de app gebruikt de gewone `fetch` van WKWebView, die streaming ondersteunt. Gaat de app naar de achtergrond, dan
schort iOS hem na een paar seconden op en valt de stroom weg. Bij terugkeer breekt de app de oude stroom af,
verbindt meteen opnieuw (§6.3) en haalt de gemiste berichten uit de geschiedenis, zoals de desktop nu al doet. Al
het andere is polling.

## 5. Koppelen en beveiliging

### 5.1 Welk token krijgt de telefoon

| Token | Waar het staat | Wat het kan | Naar de telefoon? |
|---|---|---|---|
| Host-token | `openwork-server-tokens.json` op de Mac | Alles, ook `/env` met geheime waarden (`apps/server/src/routes/core.ts:437-448`), providerinstellingen en tokens maken. Eén vast token, niet in te trekken. | **Nooit** |
| Owner-token van de desktop | idem | Alle `host`-routes, waaronder tokens maken en intrekken, ook dat van de desktop zelf. | **Nooit** |
| Client-token (`config.token`) | idem, en in de omgeving van de engine | `collaborator`. Gedeeld met de engine; intrekken betekent de desktop zelf omgooien. | **Nooit** |
| Viewer-token | – | Alleen GET. Kan niet chatten en geen toestemming geven (`apps/server/src/server.ts:720-741`). | Nee, onbruikbaar |
| **Telefoontoken** (nieuw per iPhone) | `tokens.json` op de Mac (alleen de hash) en de keychain van de iPhone | `collaborator` bij de server (§5.5). Via de poortwachter alleen: chatten, toestemming geven, een bijlage sturen en lezen (§5.8). | **Ja** |

### 5.2 Koppelen

1. Op de Mac: Instellingen → Telefoon → "Toegang vanaf je telefoon" aan (K8). BonzaiWork start de poortwachter, zoekt
   het Tailscale-adres en de login van de Mac op (§6.1) en toont het `tailscale serve`-commando om één keer uit te
   voeren.
2. "Koppel een iPhone", met een naam ("iPhone werk"). Pas na deze klik maakt de poortwachter een **koppelcode**:
   128 bits willekeurig, één keer bruikbaar, 2 minuten geldig (`POST /bonzaiwork/remote/pairings`, `host-token`).
   Er bestaat dan nog geen token.
3. De Mac toont een QR-code. De inhoud is JSON, geen link: `{"v":1,"url":"https://<mac>.<tailnet>.ts.net","code":"…","mac":"<naam>"}`.
   Zo opent de Camera-app van iOS er niets mee, en er staat geen token in. De QR-code verdwijnt als het venster de
   focus verliest of het feedbackvenster opengaat (de feedback maakt een screenshot van het Mac-venster,
   `packages/bonzaiwork-feedback/src/routes.ts:130-136`). Te onderzoeken in fase 1: `setContentProtection(true)` op
   het venster zolang de code zichtbaar is; of dat schermopname op het huidige macOS tegenhoudt, is
   *(niet geverifieerd)*.
4. De iPhone-app scant de code (alleen in de app) en controleert hem: alleen `"v": 1`, en `url` moet passen op
   `^https://[a-z0-9-]+\.[a-z0-9-]+\.ts\.net(:\d+)?$` (geen gebruikersnaam, pad of query). Dan vraagt de app
   "Koppelen met <mac> (<host>)?". Na "Ja" ruilt hij de code in: `POST /bonzaiwork/remote/pair {code, name}`. Die route
   behandelt de poortwachter zelf; hij stuurt hem nooit door.
5. De poortwachter legt bij de code de `Tailscale-User-Login` en het apparaat vast (§5.8). De Mac toont
   "Koppelen met <login> op <apparaat>?". Pas na "Koppelen" op de Mac (`POST /bonzaiwork/remote/pairings/:id/confirm`,
   `host-token`) maakt die route het token: `POST http://127.0.0.1:<serverpoort>/tokens` met de
   `X-OpenWork-Host-Token` uit dat verzoek zelf, scope altijd `collaborator`, label `BonzaiWork-telefoon: <naam>`.
   De poortwachter bewaart id en hash, nooit het host-token. De renderer ziet het token niet.
6. De telefoon vraagt elke 2 s opnieuw (`POST /bonzaiwork/remote/pair`) en krijgt dan één keer, over TLS, het token
   en de `gateKey` (§5.8). Hij bewaart beide in de keychain en vraagt `GET /bonzaiwork/remote/status` (§6.3). Lukt
   dat, dan is de koppeling klaar.
7. Een verlopen of gebruikte code werkt niet meer; opnieuw koppelen begint bij stap 2. Koppel je hetzelfde apparaat
   opnieuw, dan trekt de Mac het vorige token van dat apparaat in.

- **Zonder camera:** weigert de gebruiker de camera, dan toont het koppelscherm "Sta de camera toe" met een knop naar
  de iOS-instellingen van de app (`UIApplication.openSettingsURLString`).
- **Simulator en ontwikkeling:** alleen in debug-builds een veld "Plak koppelgegevens" (dezelfde JSON als de QR). In
  TestFlight-builds bestaat dat veld niet, zodat koppelgegevens niet via het klembord gaan (K7).
- **Geen URL-schema en geen universal link** voor koppelen: anders kan elke website of app een koppeling aanbieden.

### 5.3 Opslag op de iPhone

Het token en de `gateKey` staan in de iOS-keychain met `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`: alleen dit
apparaat, alleen als het ontgrendeld is. De app doet niets op de achtergrond, dus meer is niet nodig. Geen
iCloud-sleutelhanger, geen `@capacitor/preferences` (dat is `UserDefaults`), geen `localStorage`. Voorstel: een kleine
eigen Capacitor-plugin in Swift in het iOS-project (lezen, schrijven, wissen, Face ID). Dat voorkomt een
afhankelijkheid van een community-plugin met één beheerder. Terugval: `capacitor-secure-storage-plugin`
*(0.15.0, peer `@capacitor/core >=9`; niet getest)*.

- **App-slot:** bij openen en na 5 minuten op de achtergrond vraagt de app Face ID of de toegangscode
  (LocalAuthentication, of een keychain-item met `.userPresence`). Zonder slot gaat wie de ontgrendelde telefoon
  pakt meteen naar de Mac.
- **In de app:** het token zit in één module in het geheugen. Nooit in React-state, query-keys, foutobjecten, een URL,
  logs of een foutmelding.
- **Webview:** `loggingBehavior: "none"` in `capacitor.config.ts`; anders kan een debug-build de uitkomst van de
  keychain-plugin in de console zetten *(niet geverifieerd)*. De iOS-build krijgt een CSP-metatag, als begin:
  `default-src 'self'; connect-src https://*.ts.net:*; script-src 'self'`. Het inline themascript in
  `apps/bonzaiwork/index.html:12` vraagt dan een hash in `script-src` of een eigen bestand, en afbeeldingen uit
  bestanden (`data:`, `blob:`) een `img-src`; fase 2 test de CSP. De UI toont model- en bestandsinhoud als HTML na
  DOMPurify (`apps/bonzaiwork/src/components/prose-html.tsx:51`); de CSP is het tweede slot als daar iets misgaat.

### 5.4 Ontkoppelen en intrekken

- **Op de Mac:** Instellingen → Telefoon toont elke gekoppelde telefoon met naam, apparaat, gekoppeld op en laatst
  gezien. "Ontkoppelen" haalt de telefoon uit de poortwachter en trekt het token in (`DELETE /tokens/:id`, met het
  host-token van dat verzoek). De poortwachter sluit dan ook de open verbindingen van dat token. Dat is nodig: de
  server controleert het token van de engine-proxy maar één keer, vóór hij de stroom doorzet, dus een lopende
  SSE-stroom zou anders blijven lopen (`apps/server/src/server.ts:1023-1027`, `apps/server/src/server.ts:1104-1106`).
- **Op de iPhone:** "Ontkoppel deze iPhone" vraagt de poortwachter de eigen koppeling te vergeten
  (`DELETE /bonzaiwork/remote/self`, met het eigen token) en wist daarna de keychain. Daarna werkt het token niet meer
  via Tailscale.
- **Intrekken bij de server:** de poortwachter heeft zelf geen host-token. Daarom houdt `devices.json` een lijst
  `pendingRevoke` met token-id's bij (na ontkoppelen vanaf de telefoon, na vanzelf verlopen, na opnieuw koppelen).
  Zodra de poortwachter een `host-token`-verzoek van de Mac-UI afhandelt (bijvoorbeeld `GET /bonzaiwork/remote/devices`),
  trekt hij precies die id's in met het host-token van dat verzoek. Niet opruimen op label. Tot dan werkt zo'n token
  alleen nog rechtstreeks op de Mac, niet via Tailscale.
- **Vanzelf verlopen:** heeft een telefoon 30 dagen geen verbinding gehad, dan ontkoppelt de poortwachter hem en zet
  hij het token op `pendingRevoke` (KV13).
- **Alles uit:** de schakelaar uitzetten sluit de poort en alle verbindingen. Koppelingen blijven bewaard. De Mac
  biedt dan `tailscale serve reset` aan, zodat geen ander proces op de vaste poort het verkeer krijgt (§5.8).
  "Alle telefoons ontkoppelen" trekt alles in.
- **Eerlijk zeggen:** het servertoken blijft geldig tot de Mac het intrekt. Een telefoon uit de tailnet halen trekt
  niets in (§5.7).

### 5.5 Wat iemand met het token kan

Wees eerlijk tegen de gebruiker: **een telefoontoken is een sleutel van je Mac.** Met scope `collaborator` kan
iemand bij de server zelf:

- chatten in **elk** project. Er is geen afbakening per project: `GET /workspaces` toont alles
  (`apps/server/src/routes/core.ts:388-392`);
- de agent opdrachten laten uitvoeren op de Mac (shell-tools) en de toestemmingsvraag zelf beantwoorden;
- bestanden schrijven (`apps/server/src/routes/files.ts:1171`, `apps/server/src/routes/files.ts:1232`), een
  MCP-server met een lokaal commando toevoegen (`apps/server/src/server.ts:4371-4389`), de opencode-config wijzigen
  (`apps/server/src/server.ts:3702`, `apps/server/src/server.ts:3761`), en plugins, skills en commands toevoegen
  (`apps/server/src/server.ts:3921`, `:4012`, `:4599`);
- de permissiestand van een project op "run-everything" zetten (`apps/server/src/server.ts:3179-3199`) en de
  toegestane mappen uitbreiden (`apps/server/src/server.ts:3301`);
- de UI aansturen via `/experimental/ui-control` (`apps/server/src/routes/ui-control.ts:22`, `:42`) en de engine via
  de v1-proxy `/opencode/*` (`apps/server/src/server.ts:1130-1135`).

Goedkeuring aan de serverkant staat in de desktop op `auto` (`apps/desktop/electron/runtime.mjs:1981`). In de
praktijk is dat code uitvoeren als de gebruiker van de Mac.

**De grens is de poortwachter, niet de UI.** `readOnly` in de UI is geen slot: de gedeelde UI roept connectie-,
permissie- en mapwijzigingen aan zonder host-token (`apps/bonzaiwork/src/backend/live/index.ts:1054`, `:1078`,
`:1084`). Via Tailscale laat de poortwachter alleen zijn lijst door (§5.8); elke andere `client`-schrijfroute krijgt
403. Wat het token ook bij de server **niet** kan: `host`- en `host-token`-routes (`/env`, providerinstellingen,
Den-sessie), tokens maken of intrekken, projecten maken of verwijderen, en de 56 BonzaiWork-beheerroutes. De
LiteLLM-key gaat via geen enkele route naar buiten.

Maar de agent draait als de gebruiker van de Mac. "Kan niet" geldt dus alleen voor de routes, niet voor wat de agent
doet na een beantwoorde toestemmingsvraag. De bescherming rust daarom op: alleen bereikbaar binnen je tailnet (met een
beperkte policy, §5.6), alleen gekoppelde tokens van het verwachte account en apparaat, de lijst van de poortwachter,
opslag in de keychain achter Face ID, en snel intrekken.

### 5.6 Tailscale-toegang

Serve deelt alleen binnen je tailnet. Funnel staat uit, en de poortwachter weigert Funnel-verkeer (§5.8). Een nieuwe
tailnet staat standaard alles toe tussen alle apparaten (bron: Tailscale, "ACL samples"), en grants tellen bij
elkaar op: een extra regel beperkt niets zolang de standaardregel er nog staat. Met alleen je eigen apparaten in de
tailnet volstaat de standaardregel. Zitten er anderen in, gebruik dan een volledige policy *(schets, niet getest;
namen invullen)*:

```jsonc
{
  "hosts": { "bonzai-mac": "100.x.y.z" },
  "grants": [
    { "src": ["<eigen-login>"], "dst": ["bonzai-mac"], "ip": ["tcp:443"] }
    // plus wat je al nodig hebt tussen je eigen apparaten, bijvoorbeeld ssh
  ]
}
```

- Haal de standaardregel weg: `{"src":["*"],"dst":["*"],"ip":["*"]}` in `grants`, of de accept-all-regel in `acls`.
  Let op: daarna werkt tussen je eigen apparaten alleen nog wat je zelf toestaat.
- Deel de Mac niet met andere tailnets (node sharing).
- Haal het attribuut `funnel` uit `nodeAttrs` als het er staat.
- Zet device approval aan, zodat een nieuw of verwijderd apparaat pas na goedkeuring (weer) meedoet *(voor zover
  bekend staat dat standaard uit)*. Tailnet Lock kan erbij.
- Fase 0 test dat een apparaat van een ander lid, of een getagd apparaat, poort 443 van de Mac niet bereikt.

Let op: met HTTPS aan staan machinenamen in de openbare Certificate Transparency-logs. Geef de Mac een neutrale
naam.

### 5.7 Telefoon kwijt

1. Op de Mac: Instellingen → Telefoon → die telefoon ontkoppelen. Het token werkt direct niet meer.
2. Zoek mijn → "Wis iPhone". Dat wist ook de keychain met het token.
3. In de Tailscale-beheerconsole: het apparaat verwijderen. Dit trekt **niets** in: het token blijft geldig bij de
   server. Een ontgrendelde (of later ontgrendelde) telefoon komt vaak met een paar tikken terug in de tailnet,
   omdat de inlog bij de identiteitsprovider nog loopt, en heeft dan dezelfde login. Daarom vooraf:
   - **Bij het koppelen:** device approval aan (§5.6), en key expiry aan laten voor de iPhone. Een verwijderde
     telefoon komt dan niet terug zonder goedkeuring.
   - **App-slot:** Face ID of de toegangscode bij openen en na 5 minuten op de achtergrond (§5.3).
   - **Vanzelf verlopen:** na 30 dagen zonder verbinding ontkoppelt de poortwachter de telefoon (§5.4).
4. Als de Mac niet bij de hand is: stap 2 en 3 kunnen op afstand. Het servertoken blijft geldig tot de Mac de
   telefoon ontkoppelt; tot dan beschermen device approval en het app-slot.

### 5.8 Regels van de poortwachter

- **Luisteren:** alleen op `127.0.0.1:<vaste poort>`, en alleen als de schakelaar aan staat, er een Mac-adres en een
  verwachte login is, en Funnel niet aan staat voor die poort (§6.1, zelftest).
- **Volgorde per verzoek:** Host → Funnel-kop → `OPTIONS` → ping → login → koppelen → token → apparaat → lijst van
  routes → doorsturen.
- **Host:** moet het ingestelde `<mac>.<tailnet>.ts.net` zijn, met `:<serve-poort>` als de gebruiker niet 443
  gebruikt; anders 403. Serve geeft de Host van de iPhone ongewijzigd door, inclusief poort (`serve.go`,
  `r.Out.Host = r.In.Host`).
- **Funnel:** een verzoek met `Tailscale-Funnel-Request` weigert hij altijd (die kop zet Serve bij Funnel-verkeer,
  `serve.go`). Zo blijft de Mac dicht, ook als iemand of een agent per ongeluk `tailscale funnel` uitvoert; Funnel
  gebruikt dezelfde hostnaam, dus de Host-check alleen is niet genoeg.
- **Preflight** (`OPTIONS`) beantwoordt hij zelf, zonder token (een preflight heeft nooit `Authorization`), met de
  origin bij naam en `Access-Control-Max-Age: 600`.
- **Ping en gate-bewijs:** `GET /bonzaiwork/remote/ping?nonce=<n>` werkt zonder token en zonder login, en antwoordt
  `{ok:true, proof}` met `proof` = HMAC-SHA256(`gateKey`, nonce). De telefoon stuurt zijn token pas als het bewijs
  klopt: bij opstarten, bij terugkeer naar de voorgrond en na een netwerkfout. Zo krijgt een ander proces dat de vaste
  poort pakt, terwijl Serve er nog naar wijst, het token niet. De zelftest van de Mac gebruikt dezelfde ping.
- **Login:** zonder `Tailscale-User-Login` (verkeer van de Mac zelf, van een getagd apparaat of via Funnel) weigert
  hij alles behalve de ping. Een andere login dan de verwachte: 403. De verwachte login legt hij vast bij het aanzetten,
  uit `tailscale status --json` van de Mac zelf (de `LoginName` van de gebruiker van `Self`; veldnamen na te gaan in
  fase 0), niet uit het eerste verzoek. Op loopback kan een lokaal proces de kop vervalsen; dat is aanvaardbaar omdat
  de login-check een extra slot is naast het token.
- **Koppelen:** `POST /bonzaiwork/remote/pair` (§5.2) werkt zonder token, alleen met de verwachte login en een
  geldige code.
- **Token:** elk ander verzoek, ook `/health`, heeft een Bearer-token nodig waarvan de hash in de lijst van gekoppelde
  telefoons staat. Een verzoek met `X-OpenWork-Host-Token` wordt geweigerd. Zo werken de tokens van de desktop niet
  via Tailscale, ook niet als ze uitlekken. 401's en mislukte koppelpogingen telt hij per login en per IP; te veel
  geeft een tijdje 429 *(grens in fase 1)*.
- **Apparaat:** per nieuwe verbinding vraagt hij één keer `tailscale whois --json <X-Forwarded-For>` en vergelijkt de
  StableID van de node met die van het koppelen. Een tweede apparaat van dezelfde gebruiker komt dan niet binnen met
  een gestolen token. Zonder `tailscale`-commando valt deze controle weg, en dat staat in Instellingen → Telefoon.
- **Lijst van routes (standaard weigeren):** eerst decodeert en normaliseert hij het pad. Hij weigert `%2F`,
  `%2E%2E`, `//`, mounts onder `/w/<id>/`, de v1-proxy `/opencode/*` en elk verzoek met `Upgrade` (de UI gebruikt geen
  WebSocket). Daarna gaat alleen methode plus padpatroon van de lijst door. Die lijst komt in fase 1 uit wat de
  telefoon-UI van v1 echt aanroept, ongeveer:
  - `GET`-leesroutes die de UI gebruikt: `/workspaces`, de leesroutes onder `/workspace/:id/`, en de
    `client`-leesroutes van `/bonzaiwork/*`;
  - chatten via de engine-proxy: `/workspace/:id/opencode2/api/session*` (lijst, ophalen, berichten, prompt, command,
    onderbreken, toestemming en formulier beantwoorden), `GET …/api/event` en `GET …/api/agent|command|skill|mcp|info`;
  - `POST /workspace/:id/inbox` (bijlage);
  - bestanden lezen: `POST /workspace/:id/files/sessions`, `GET /files/sessions/:id/catalog/snapshot` en
    `DELETE /files/sessions/:id`, nooit `/files/sessions/:id/ops`;
  - de eigen `GET /bonzaiwork/remote/status` en `DELETE /bonzaiwork/remote/self`.

  Een test in fase 1 controleert dat elke andere `client`-schrijfroute 403 krijgt, met name `/workspace/:id/mcp`,
  `permissions/mode`, `authorized-folders`, `plugins`, `opencode-config`, `config`, `skills`, `commands`, bestanden
  schrijven, `/experimental/ui-control/*`, `/bonzaiwork/litellm/*` en de MCP-routes.
- **CORS op elk antwoord:** ook op zijn eigen 401, 403, 429 en 503 (tijdens een herstart van de server) zet hij
  `Access-Control-Allow-Origin: capacitor://localhost`, `Vary: Origin` en `Access-Control-Expose-Headers` met
  `X-Next-Cursor` en `Link`, zoals de server. Anders ziet WKWebView alleen een netwerkfout, en kan de app
  "Opnieuw koppelen" (401) niet onderscheiden van "Mac niet bereikbaar"
  (`apps/bonzaiwork/src/backend/live/http.ts:156-168`). Op doorgestuurde antwoorden **vervangt** hij de CORS-koppen van
  de server (die stuurt `*`, `apps/server/src/server.ts:2487-2512`); hij voegt geen tweede waarde toe. Een verzoek met
  een andere `Origin` dan `capacitor://localhost` weigert hij.
- **Koppen naar de server:** alleen `Authorization`, `Content-Type`, `Content-Length`, `Accept`, `Last-Event-ID` en
  `X-OpenWork-Client-Id`. Host wordt `127.0.0.1:<serverpoort>`. Zo komen `Tailscale-*`, `X-Forwarded-*`,
  `Connection`/`Upgrade` en `x-opencode-directory` niet bij de server en de engine (de v2-proxy haalt die laatste niet
  weg, `apps/server/src/server.ts:1493-1500`).
- **Doorsturen** gebeurt ongebufferd, in beide richtingen (SSE en uploads).
- **Logs:** nooit de `Authorization`-kop, de `Tailscale-User-Login`, een query-string, een koppelcode of de inhoud van
  de QR-code.
- Hij houdt per telefoon "laatst gezien" bij en sluit open verbindingen bij ontkoppelen.

## 6. Wijzigingen per onderdeel

### 6.1 Desktop (Mac)

**Nieuw**

| Bestand | Inhoud |
|---|---|
| `packages/bonzaiwork-remote/package.json`, `tsconfig.json` | Pakket `@bonzaiwork/remote`, zelfde opzet als `@bonzaiwork/agenda` (`bun test`, `tsc --noEmit`) |
| `packages/bonzaiwork-remote/src/gate.ts` | De poortwachter (§5.8) met `node:http`, inclusief ping, koppelen en `self`. Eén per proces (globaal symbool, zoals de key store), want de server en zijn hooks starten bij een herstart opnieuw. Bij elke serverstart krijgt hij de nieuwe serverpoort (`apps/server/src/downstream-hooks.ts:53-55`). |
| `packages/bonzaiwork-remote/src/devices.ts` | Gekoppelde telefoons in `<BONZAIWORK_STATE_DIR>/remote/devices.json`: token-id, naam, hash, gekoppeld op, laatst gezien, login, StableID van het apparaat. Daarnaast de verwachte login, de `gateKey` en `pendingRevoke`. Atomisch schrijven, mode `0600`. |
| `packages/bonzaiwork-remote/src/tailscale.ts` | Het `tailscale`-commando zoeken op vaste plekken, in deze volgorde: `/Applications/Tailscale.app/Contents/MacOS/Tailscale`, `/usr/local/bin/tailscale`, `/opt/homebrew/bin/tailscale`, daarna `PATH`. Een app uit Finder erft het shell-PATH niet; upstream vult het voor zijn eigen tools ook aan (`apps/desktop/electron/runtime.mjs:650-690`). Timeout 3 s. Gebruikt voor: het adres (`tailscale status --json`, `Self.DNSName`, zoals upstream in `packaging/docker/den-dev-up.sh:67`) en de verwachte login; `tailscale whois` (§5.8); en de zelftest, die `tailscale serve status --json` leest en waarschuwt als `AllowFunnel` aan staat voor de poort (dan luistert de poortwachter niet), als een handler ergens anders heen wijst dan de poortwachter (vooral de serverpoort), of als Serve naar de poortwachter wijst terwijl die niet luistert. Een ontbrekend commando is geen fout: dan typt de gebruiker adres en login, en valt de apparaat-check weg. |
| `packages/bonzaiwork-remote/src/routes.ts` | Routes van de hooks: `GET /bonzaiwork/remote/status` (`client`: aan/uit, `killed`, poort, luistert, adres, `appVersion`, `remoteApi`), `PUT /bonzaiwork/remote/settings` (`host-token`: aan/uit, adres, wakker houden), `GET /bonzaiwork/remote/devices` en `DELETE /bonzaiwork/remote/devices/:id` (`host-token`; verwerken ook `pendingRevoke`), `POST /bonzaiwork/remote/pairings`, `GET /bonzaiwork/remote/pairings/:id` en `POST /bonzaiwork/remote/pairings/:id/confirm` (`host-token`; confirm maakt het token op loopback, §5.2). In de poortwachter zelf, nooit doorgestuurd: `GET /bonzaiwork/remote/ping`, `POST /bonzaiwork/remote/pair` en `DELETE /bonzaiwork/remote/self`. |
| `packages/bonzaiwork-remote/test/*.test.ts` | Zie §9 |
| `apps/bonzaiwork/desktop-main/keep-awake-source.ts` | Electron `powerSaveBlocker("prevent-app-suspension")`, alleen op netstroom (`powerMonitor.isOnBatteryPower()`). Geregistreerd als global, zoals `presence-source.ts`. Nodig omdat upstreams `desktopSetKeepAwake` per venster werkt en vervalt als het venster sluit (§3). |
| `apps/bonzaiwork/src/features/settings/group-telefoon.tsx` | Instellingen → Telefoon: schakelaar, adres, `tailscale serve`-commando met kopieerknop, zelftest met waarschuwingen, "Koppel een iPhone" met QR (alleen na een klik, weg bij focusverlies), "Koppelen met <login> op <apparaat>?", lijst met apparaat en "Ontkoppelen", wakker houden. |

**Gewijzigd (allemaal eigen paden)**

| Bestand | Wijziging |
|---|---|
| `packages/bonzaiwork-server-hooks/src/server-hooks.ts`, `package.json` | `@bonzaiwork/remote` erbij, met een eigen `catch` bij het starten |
| `packages/bonzaiwork-feedback/src/redact.ts`, test | Patronen voor `owt_[0-9a-f]{32}`, `[a-z0-9-]+\.[a-z0-9-]+\.ts\.net`, `100\.\d+\.\d+\.\d+` en `\S+@(github\|passkey)\b`, met unit-tests. Nu valt een kaal telefoontoken (36 tekens) onder de grens van 40, en een login als `naam@github` niet onder het e-mailpatroon (`packages/bonzaiwork-feedback/src/redact.ts:10-18`). De poortwachter logt in hetzelfde proces waarvan feedback de logs verzamelt. |
| `apps/bonzaiwork/desktop-main/main.ts` | `registerKeepAwakeSource(...)` naast de andere bronnen (`apps/bonzaiwork/desktop-main/main.ts:72-74`) |
| `apps/bonzaiwork/src/features/settings/app-settings.tsx` | Groep "telefoon" in `GroupContent` (`apps/bonzaiwork/src/features/settings/app-settings.tsx:367-395`), verborgen als `killed` |
| `apps/bonzaiwork/src/backend/types.ts`, `live/index.ts`, `live/remote.ts` (nieuw), `demo/*`, `queries.ts` | `Backend.remote` (status, instellingen, koppelen, bevestigen, ontkoppelen) en `Capabilities.remoteAccess` |
| `apps/bonzaiwork/package.json` | Een kleine QR-bibliotheek voor de Mac-UI (keuze in fase 1; minstens 3 dagen oud, zonder build-script) |
| `apps/bonzaiwork/src/copy.ts` | Teksten |

### 6.2 Server en upstream

| Nodig | Zonder patch? | Hoe |
|---|---|---|
| Vaste poort voor Tailscale Serve | ja | De poortwachter luistert op een eigen vaste poort. Standaard een poort onder het bereik dat macOS zelf uitdeelt (49152–65535, *voor zover bekend*), te wijzigen met `BONZAIWORK_REMOTE_PORT`. |
| Apart, intrekbaar token | ja | Bestaande `POST`, `GET` en `DELETE /tokens`, door de route van de poortwachter op loopback aangeroepen met het host-token van het verzoek van de Mac-UI |
| Desktop-tokens weigeren op afstand | ja | De poortwachter laat alleen gekoppelde hashes door |
| Alleen de nodige routes op afstand | ja | De lijst van de poortwachter (§5.8) |
| Open stromen sluiten bij intrekken | ja | De poortwachter houdt per token zijn verbindingen bij |
| CORS met origin bij naam, Max-Age | ja | De poortwachter zet de CORS-koppen op elk antwoord |
| Host-check voor het Tailscale-adres | ja | In de poortwachter |
| Schrijfacties van de telefoon (Vandaag, agenda) | nee | Niet in deze iteratie (§12). Een nieuw auth-niveau vraagt een wijziging in `AuthMode` (`apps/server/src/routes/registry.ts:7`, upstream, nieuwe PATCHES-rij) en in de dispatch van `apps/server/src/server.ts:1176-1183`, naast `apps/server/src/downstream-hooks.ts:20`. Alternatief zonder upstream-wijziging: een hook-route met `auth: "client"` die zelf controleert of de hash van het Bearer-token een gekoppeld apparaat is. |
| Host-token in constante tijd vergelijken | nee | `apps/server/src/server.ts:2530-2556` gebruikt `===`. Kandidaat voor een upstream-PR; geen blokkade, want de poortwachter laat het host-token niet door. |

`scripts/bonzaiwork/upstream-sync-report.mjs` (eigen bestand) krijgt in de `WATCH`-lijst
(`scripts/bonzaiwork/upstream-sync-report.mjs:32-45`) `apps/server/src/tokens.ts`, `apps/server/src/routes/core.ts`
(de `/tokens`-routes), `apps/server/src/server.ts` (CORS in `withCors`; `assertOpencodeProxyAllowed`: collaborators
mogen toestemming geven) en `apps/server/src/allowed-hosts.ts` (de Host-check), plus
`apps/desktop/electron/runtime.mjs` (poort, tokens, `corsOrigins`). Daar leunt dit ontwerp op.

### 6.3 App (de gedeelde UI)

De live-backend blijft één backend. Er komt een derde **verbindingsbron** bij; de desktop- en demo-build veranderen
niet. Elke wijziging in de gedeelde UI hangt af van `backend.connection === "remote"` (of
`VITE_BONZAIWORK_TARGET === "ios"`), nooit van `pointer: coarse` of schermbreedte: een Windows-laptop met aanraakscherm
draait de desktop-build (`docs/bonzaiwork/windows.md`). Het nieuwe opstartfoutscherm in `main.tsx` geldt alleen voor
"remote". Het sneller opnieuw verbinden in `engine.ts` is een herstel van bedoeld gedrag en mag voor iedereen gelden.

| Bestand | Wijziging |
|---|---|
| `apps/bonzaiwork/src/env.d.ts` | `VITE_BONZAIWORK_TARGET?: "ios"` |
| `apps/bonzaiwork/src/backend/select.ts` | Derde tak vóór de demo: is het build-doel `ios`, dan de live-backend met de bron "remote" |
| `apps/bonzaiwork/src/backend/live/connection.ts` (nieuw) | `resolveDesktop()` (de huidige bridge-lus), `resolveRemote()` (koppeling uit de keychain) en `resolveDev()` (de huidige query-tak), uit `apps/bonzaiwork/src/backend/live/index.ts:53-72` |
| `apps/bonzaiwork/src/backend/live/index.ts` | `createLiveBackend(source)`. Mogelijkheden volgen uit `source.kind`, niet uit `hasDesktopBridge()` (`apps/bonzaiwork/src/backend/live/index.ts:230`). Bij "remote" eerst `GET /bonzaiwork/remote/status`: 401 → "Opnieuw koppelen"; `remoteApi` buiten het bereik → het bijwerk-scherm. Pas daarna de probes, want die tellen 401 als "route bestaat" (`apps/bonzaiwork/src/backend/live/http.ts:198`). Een netwerkfout bij het opstarten is een opstartfout, geen "route bestaat niet". Projectmeta blijft op het apparaat, apart van de Mac (K13). Na herverbinden opnieuw proben. Telefoontekst voor `engine_failed` (`apps/bonzaiwork/src/backend/live/index.ts:326-331`). |
| `apps/bonzaiwork/src/backend/types.ts` | `Backend.connection: "desktop" \| "remote" \| "dev"` en de verbindingsstatus. Nieuwe mogelijkheden: `presence`, `feedbackDiagnostics`, `keyManagement`, `saveToDisk`, `projectAdmin` (connecties, permissiestand, mappen, skills, commands) (tabel hieronder) |
| `apps/bonzaiwork/src/backend/live/http.ts` | Bij "remote" zegt de alleen-lezen-fout "Doe dit op je Mac" in plaats van "Dit apparaat is alleen-lezen.", en zeggen de serverteksten "je Mac" in plaats van "de lokale server" (`apps/bonzaiwork/src/backend/live/http.ts:43-82`, `:168`). Gewone verzoeken krijgen bij "remote" 15 s timeout in plaats van 30 s (`:156`). |
| `apps/bonzaiwork/src/backend/live/connectivity.ts` (nieuw) | Alleen bij "remote": één verbindingsstatus voor de hele app (`online` \| `controleren` \| `onbereikbaar` \| `ontkoppeld`). Volgt uit de SSE-status en uit de ping met gate-bewijs (§5.8, timeout 5 s): bij opstarten, bij terugkeer naar de voorgrond, bij "online" en na twee netwerkfouten op rij. Bij `onbereikbaar` verschijnt "Mac niet bereikbaar" ook als de app al draaide. "Opnieuw proberen" pingt; bij succes worden de mogelijkheden opnieuw geprobed en de queries ververst. |
| `apps/bonzaiwork/src/backend/live/engine.ts` | Bij terugkeer naar de voorgrond en bij "online" breekt `followEvents` de lopende stroom af (`controller.abort()`) en opent direct een nieuwe, niet pas na de wachttijd (`apps/bonzaiwork/src/backend/live/engine.ts:658`); wachten op `reader.read()` kan eindeloos hangen. Een waakhond voor een stille stroom komt erbij als fase 0 laat zien dat dat nodig is. |
| `apps/bonzaiwork/src/backend/live/agenda.ts` | `reportPresence` doet niets bij "remote" (`apps/bonzaiwork/src/backend/live/agenda.ts:117-126`). De server houdt één project voor aanwezigheid bij (`packages/bonzaiwork-agenda/src/presence.ts:69`), dus een melding van de telefoon zou het project van de Mac overschrijven. |
| `apps/bonzaiwork/src/main.tsx` | Alleen bij "remote": een opstartfout geeft een scherm, geen kale tekst (`apps/bonzaiwork/src/main.tsx:46-48`): "Koppel met je Mac" zonder koppeling, "Mac niet bereikbaar" bij een netwerkfout, "Opnieuw koppelen" bij 401, en de bijwerk-schermen |
| `apps/bonzaiwork/src/features/pairing/*` (nieuw) | Koppelscherm (uitleg, "Scan de QR-code op je Mac", bevestigen, "Sta de camera toe", het plakveld alleen in debug); scherm "Mac niet bereikbaar" met "Opnieuw proberen" en mogelijke oorzaken (Mac slaapt, BonzaiWork afgesloten, Tailscale uit op de Mac of de iPhone, een andere VPN staat aan op je iPhone, Tailscale-sleutel van de Mac verlopen); versiecontrole: de iOS-build kent `REMOTE_API_MIN` en `REMOTE_API_MAX`, en valt de Mac erbuiten, dan komt vóór al het andere "Werk BonzaiWork op je Mac bij" of "Werk de app bij via TestFlight", nooit half werkende schermen; "Ontkoppel deze iPhone" in de instellingen |
| `apps/bonzaiwork/src/native/*` (nieuw, alleen in de iOS-build) | Keychain met Face ID, QR-scan, voorgrond/achtergrond, links openen, toetsenbord, statusbalk. In dev een nep-laag, zodat de schermen headless te testen zijn. |
| `apps/bonzaiwork/src/features/shell/tab-bar.tsx`, `apps/bonzaiwork/index.html`, `apps/bonzaiwork/src/app.tsx` | In `tab-bar.tsx:252` eet de padding `pt-[env(safe-area-inset-top)]` de 56 px van `h-14` op. De skeletten (`index.html:18`, `app.tsx:85`) hebben geen safe-area-padding, liggen dus onder de notch en springen als de echte balk komt. Alle drie krijgen de hoogte `calc(3.5rem + env(safe-area-inset-top))`. In een browser zie je dit niet; alleen in de Simulator of op een iPhone. |
| `apps/bonzaiwork/src/app.tsx`, onboarding, key-instellingen | Zonder `keyManagement`: geen onboarding-poort, maar een slot "Rond de installatie af op je Mac" (P4) |
| `apps/bonzaiwork/src/features/feedback/feedback-dialog.tsx` | Zonder `feedbackDiagnostics`: geen collect/save, alleen het GitHub-formulier |
| Projectinstellingen (connecties, uitvoerstand, mappen, skills, commands) | Zonder `projectAdmin`: op slot met "Doe dit op je Mac" |
| `apps/bonzaiwork/src/features/shell/user-menu.tsx`, sneltoets-hints | Verbergen bij "remote" (niet op aanraakschermen in het algemeen; zie boven) |
| `apps/bonzaiwork/src/copy.ts`, `apps/bonzaiwork/src/backend/live/http.ts`, `live/index.ts`, `live/agenda.ts`, `live/today.ts` | Telefoonvarianten van "lokale server" en "Sluit BonzaiWork": `apps/bonzaiwork/src/copy.ts:25`, `:694`, `:900`, `:1388`, `:1559`; `apps/bonzaiwork/src/backend/live/http.ts:43-82` (`SERVER_MESSAGES`) en `:168`; `apps/bonzaiwork/src/backend/live/index.ts:64`, `:70`, `:326-331`; `apps/bonzaiwork/src/backend/live/agenda.ts:101`; `apps/bonzaiwork/src/backend/live/today.ts:21-25` |

Wat er op de iPhone kan in versie 1:

| Functie | Op de iPhone | Waarom |
|---|---|---|
| Chatten, live antwoord, toestemming geven | werkt | `collaborator` via de engine-proxy; op de lijst van de poortwachter |
| Bijlage in een chat | werkt | Inbox-upload is een `client`-route op de lijst |
| Bestanden lezen | werkt | `client`-routes op de lijst. Schrijven laat de poortwachter niet door; de UI zet uploaden ook uit bij `readOnly` (`apps/bonzaiwork/src/features/project/files-tab.tsx:121`) |
| Vandaag, agenda, breinen, routines lezen | werkt | `client`-routes, bijvoorbeeld `packages/bonzaiwork-today/src/hooks.ts:202-203` en `:216`. De status van een breinkloon en de kandidaat zijn `host-token` en staan dus op slot (`packages/bonzaiwork-brains/src/server-hooks.ts:918`, `:1004`). |
| Vandaag, agenda, routines, breinen wijzigen | op slot: "Doe dit op je Mac" | `host-token` (K5) |
| Connecties, uitvoerstand, toegestane mappen, skills, commands | op slot: "Doe dit op je Mac" | `client`-routes, maar niet op de lijst van de poortwachter (§5.5, §5.8) |
| Project maken, hernoemen, verwijderen | op slot | `/workspaces/local` en verwante routes zijn `host` |
| Projectgegevens: beschrijving, kleur, pins, archief, chatnotities, links, toegestane modellen | apart op de telefoon, begint leeg | `/bonzaiwork/projects` bestaat nog niet; ook op de Mac staan ze alleen lokaal (§3, K13). Zonder `allowedModels` toont de telefoon alle modellen van de key (een UI-filter, geen slot). Komt de serverroute uit `frontend-contract.md` §7.1, dan gebruikt de telefoon die vanzelf (probe). |
| Key koppelen, eerste installatie | op slot: "Rond de installatie af op je Mac" | `keyManagement: false` (KV6) |
| Map kiezen, tonen in Finder, map openen | verborgen, zoals nu zonder bridge | `folderPicker` en `revealPath` zijn al `false` |
| Links openen | in de app (SFSafariViewController) | `@capacitor/browser` |
| Feedback met screenshot en logs | alleen het GitHub-formulier | De collect-route maakt een screenshot van het **Mac**-venster (`packages/bonzaiwork-feedback/src/routes.ts:130-170`) |
| Agenda-aanwezigheid | uit | `presence: false` (K12, KV7) |
| Boekdocument opslaan in Downloads | kopiëren | Opslaan gebeurt op de Mac (`saveToDisk: false`); delen via het deelblad kan later |
| Meldingen | nee | `notifications` is al `false`; pushmeldingen vragen meer (KV11) |

### 6.4 iOS-project

- **Waar:** `apps/bonzaiwork/capacitor.config.ts` en `apps/bonzaiwork/ios/`. Dat valt onder de eigen paden van
  `scripts/bonzaiwork/check-patches.mjs:10-20` en `scripts/bonzaiwork/kennisbank-hook.ts:31-42`, dus geen lijst hoeft
  te veranderen. De JS-kant van de plugins moet toch een afhankelijkheid van de UI zijn. Het desktop-pakket neemt
  alleen `dist`, `dist-electron` en (indien aanwezig) `resources/git` mee
  (`apps/desktop/electron-builder.bonzaiwork.mjs:41`, `:51`, `:56`), dus de desktop-app wordt er niet groter van. Een
  apart pakket `apps/bonzaiwork-ios` kan ook, maar vraagt aanpassingen in vier eigen bestanden (OWN-lijst,
  WATCHED-lijst, de zin over eigen paden in `PATCHES.md`, de structuurlijst in de README).
- **Build:** `build:ios` = `VITE_BONZAIWORK_TARGET=ios vite build --outDir dist-ios`, daarna
  `pnpm --filter @bonzaiwork/app exec cap sync ios`. `webDir: "dist-ios"`. Vite `base: "./"` en hash-routing werken al
  vanaf `capacitor://localhost` (`apps/bonzaiwork/vite.config.ts:15`).
- **`.gitignore`:** `apps/bonzaiwork/.gitignore` (eigen pad, geen PATCHES-rij) krijgt `dist-ios/`; de root negeert
  alleen `dist/`. Het door `cap add ios` gemaakte `ios/.gitignore` (Pods, `App/App/public`, de gegenereerde
  `capacitor.config.json`, DerivedData) wordt mee-gecommit. `Package.resolved` van de Swift-pakketten wordt
  gecommit, zodat CI dezelfde versies bouwt. Zie ook §6.7.
- **Config:** geen `server.url`. `plugins.CapacitorHttp.enabled: false`, expliciet. `loggingBehavior: "none"`.
  `ios.webContentsDebuggingEnabled` alleen in debug.
- **Plugins:** `@capacitor/app` (voorgrond/achtergrond), `@capacitor/browser` (links), `@capacitor/barcode-scanner`
  (QR, Apple Vision; vraagt `NSCameraUsageDescription`), de eigen keychain-plugin (§5.3). Vanaf het begin ook
  `@capacitor/keyboard` met `resize: "native"` (de WKWebView krimpt mee met het toetsenbord) en
  `@capacitor/status-bar`, die het thema van de app volgt (`bonzaiwork.theme`, `apps/bonzaiwork/index.html:12`; dat
  kan afwijken van het systeem). Zonder toetsenbord-plugin schuift WebKit de pagina en raakt de composer onderaan de
  `h-dvh`-schil uit beeld (`apps/bonzaiwork/src/features/chat/chat-view.tsx:781`); de UI heeft geen
  `visualViewport`-afhandeling.
- **Versie:** Capacitor 9 vraagt Xcode 27 (macOS Tahoe 26.6 of nieuwer), iOS 16+ en Node 24; dat laatste heeft de
  repo al (bron: Capacitor-site; `@capacitor/cli` 9.0.0 vraagt `node >=24.0.0`). Capacitor 9 kwam uit op 2026-11-30.
  Kies in fase 2: Capacitor 9 als de plugins meekunnen, anders 8.6.x (onderhoud tot 2027-05-30). Capacitor 9.0.0 en de
  gebruikte plugins hebben geen install-scripts (npm, gecontroleerd 2026-12-03), dus `allowBuilds` is niet nodig.
  `pnpm-workspace.yaml` weigert versies jonger dan 3 dagen (`minimumReleaseAge`): de meeste zijn vanaf 2026-12-03 te
  installeren, `capacitor-secure-storage-plugin` 0.15.0 vanaf 2026-12-04. Het eerste werk van fase 2 is
  `cap add ios` en `cap sync ios` in deze pnpm-workspace, met een Simulator-build: Swift Package Manager wijst daar via
  symlinks naar `node_modules/.pnpm`, en dat dekt de documentatie van Capacitor niet. Lukt dat niet, dan eerst een
  Capacitor-instelling voor de pakketpaden *(na te gaan)*, en pas daarna CocoaPods.
- **Info.plist:** geen ATS-uitzonderingen, geen `NSLocalNetworkUsageDescription`, geen Bonjour, geen URL-schema.
  `NSFaceIDUsageDescription` voor het app-slot. `ITSAppUsesNonExemptEncryption = NO` voor TestFlight-exportvragen
  *(alleen HTTPS; na te gaan)*.
- **Privacy manifest:** `ios/App/App/PrivacyInfo.xcprivacy` in de app-target, met de required-reason-API's van
  Capacitor en de plugins (bron: Capacitor, "Privacy Manifest"). Controleer na de eerste upload de mail van
  App Store Connect op ITMS-91053. De eigen keychain-plugin gebruikt geen required-reason-API.
- **Icoon en startscherm:** een BonzaiWork-icoon van 1024×1024 zonder alfakanaal in `AppIcon`; geen
  Capacitor-standaardicoon.
- **Apparaten:** alleen iPhone (`TARGETED_DEVICE_FAMILY = 1`) en alleen staand. Met iPad als doel zou het vastzetten
  van de oriëntatie een uploadfout over iPad-multitasking geven *(voor zover bekend)*.
- **CSP:** zie §5.3.
- **Bundle-id:** zie KV4.

### 6.5 CI en distributie

- **Pull requests:** een nieuwe job in `.github/workflows/bonzaiwork.yml`. `scripts/bonzaiwork/fork-workflows.mjs:14-19`
  zet alles uit wat niet in `ENABLED` staat (nu vier bestanden). Een eigen iOS-workflow zou daar plus in de OWN-lijst
  (`scripts/bonzaiwork/check-patches.mjs:10-20`) en de WATCHED-lijst (`scripts/bonzaiwork/kennisbank-hook.ts:31-42`)
  bij moeten; we kiezen voor een job in `bonzaiwork.yml` om dat te vermijden. Patroon: `needs: [scope, checks]`,
  `runs-on: xcode-27` (de standaard Apple-silicon-runner met macOS 27 en Xcode 27, bron: `actions/runner-images`;
  niet `xcode-27-xlarge`, dat is een grotere, betaalde runner), alleen installeren wat nodig is
  (`pnpm install --filter @bonzaiwork/app...`), `build:ios`, `cap sync ios`, en een simulator-build zonder signing
  (`xcodebuild … CODE_SIGNING_ALLOWED=NO`). Alleen bij wijzigingen in `apps/bonzaiwork/ios/`, `capacitor.config.ts`,
  `src/native/` of `package.json` van de app (een extra uitvoer van `scripts/bonzaiwork/ci-scope.mjs`), en bij elke
  push naar `nightly`. Een job die rood begint, eerst op groen krijgen in een aparte branch (zoals bij Windows).
- **`checks`:** typecheck- en testregels voor `@bonzaiwork/remote`.
- **TestFlight-upload:** de eerste met de hand vanuit Xcode op een Mac (fase 0c). Daarna een job die alleen met
  `workflow_dispatch` op `main` draait. Signing-secrets komen als environment-secrets in een beschermde
  GitHub-environment (met goedkeuring) die alleen die uploadjob gebruikt; geen enkele job die op `pull_request` draait
  verwijst naar die environment. `permissions: contents: read` (`.github/workflows/bonzaiwork.yml:26-27`) geldt alleen
  voor `GITHUB_TOKEN` en beschermt secrets niet: een PR-run vanuit een branch in deze repo kan repository-secrets lezen
  (de workflow draait op `pull_request`, `.github/workflows/bonzaiwork.yml:18-19`). Secrets: een App Store Connect
  API-key (`.p8`, key-id, issuer-id), een distributiecertificaat (`.p12` + wachtwoord) en een provisioning-profiel, of
  fastlane `match` in alleen-lezen-modus. Ze komen in de tabel "Eenmalig instellen" van de README. Nooit
  signing-materiaal in deze openbare repo.
- **De upload-job** krijgt een eigen `concurrency`-groep met `cancel-in-progress: false`. De groep van de workflow
  (`.github/workflows/bonzaiwork.yml:22-24`) breekt anders een lopende upload af als er een tweede start.
- **Versies:** `CFBundleShortVersionString` = de versie uit `apps/bonzaiwork/package.json`; `CFBundleVersion` =
  `github.run_number` in CI en een tijdstempel `JJJJMMDDUUmm` bij een upload met de hand. Dubbele buildnummers weigert
  App Store Connect.
- **Verlopen:** een TestFlight-build werkt 90 dagen (bron: App Store Connect-hulp). Uiterlijk elke 8 weken een nieuwe
  build van `main`, ook zonder wijzigingen; dit komt in de README.
- **Kosten:** standaard macOS-runners zijn gratis voor een openbare repo. Wordt de repo privé, dan kost een
  macOS-minuut ongeveer 10× een Linux-minuut (bron: GitHub-prijzen). Xcode Cloud (25 uur per maand bij het Apple
  Developer Program) is een alternatief.
- **Branches:** TestFlight-builds komen van een gepromoveerde `main`-commit (README, "Branches"). Elke promotie naar
  `main` levert de desktop-release én een TestFlight-build van dezelfde commit, zodat telefoon en Mac bij elkaar
  passen (`remoteApi`, §6.3). De tekst voor testers ("What to Test") komt uit `release-notes.md`.

### 6.6 Flag en uitzetten

AGENTS.md vraagt een feature flag voor alles wat gebruikers zien. Het upstream-register werkt via Den en kunnen we
niet gebruiken (E7). We volgen dus het BonzaiWork-patroon van Vandaag (`packages/bonzaiwork-today/src/hooks.ts:203`):

- **Per gebruiker:** "Toegang vanaf je telefoon" staat standaard uit. Uit betekent dat de poortwachter niet luistert.
- **Per installatie:** `BONZAIWORK_REMOTE=0` verbergt de groep Telefoon (`killed`) en de poortwachter start nooit.
- **De iOS-app zelf** heeft geen flag. Hij bestaat alleen voor wie een TestFlight-uitnodiging krijgt.
- **Gedeelde UI:** wijzigingen hangen af van de bron "remote" (§6.3), zodat de desktop-build niets ziet.
- **Wat er gebeurt bij uitzetten:** open verbindingen sluiten. De telefoon toont "Mac niet bereikbaar". Gekoppelde
  telefoons blijven bewaard. Lopende chats op de Mac lopen gewoon door. De Mac biedt `tailscale serve reset` aan.

### 6.7 Openbare repo

De repo is openbaar (AGENTS.md, "Confidentiality"). In het fase-0-verslag, PR-screenshots, testfixtures en logs komt
nooit de echte machine- of tailnetnaam, het Apple Team ID, het e-mailadres van de Apple-account, een token, een
koppelcode of een QR-code met echte gegevens. Gebruik `mac.tail0000.ts.net` en nepwaarden. `DEVELOPMENT_TEAM` komt uit
een niet-gecommitte `ios/App/Local.xcconfig` (lokaal) of uit een CI-variabele, niet uit `project.pbxproj`.
`apps/bonzaiwork/.gitignore` krijgt als vangnet `*.p8`, `*.p12`, `*.cer`, `*.mobileprovision` en
`ios/App/Local.xcconfig`; de root-`.gitignore` heeft die patronen niet.

## 7. Wat de gebruiker instelt

### 7.1 Op de Mac (eenmalig)

1. Tailscale installeren (Mac App Store of de losse app) en inloggen. Alle varianten kunnen een poort delen met Serve.
2. In de Tailscale-beheerconsole: MagicDNS aan, en onder DNS → HTTPS Certificates "Enable HTTPS". Geef de Mac een
   neutrale naam (CT-logs, §5.6). Zet bij de Mac op de pagina Machines "Disable key expiry" aan; anders valt de Mac na
   hoogstens 180 dagen uit de tailnet tot je opnieuw inlogt (bron: Tailscale, "Key expiry"). Laat de iPhone wel
   verlopen: die log je makkelijk opnieuw in. Device approval aan, en de policy uit §5.6 als er anderen in de tailnet
   zitten.
3. Het `tailscale`-commando beschikbaar maken. Losse app: Instellingen → CLI integration. App Store-app:
   `/Applications/Tailscale.app/Contents/MacOS/Tailscale` (bron: Tailscale-documentatie). BonzaiWork zoekt op beide
   plekken (§6.1).
4. In BonzaiWork: Instellingen → Telefoon → aan. Voer het getoonde commando één keer uit:
   `tailscale serve --bg <vaste poort>`. Met `--bg` blijft het na een herstart staan; daarom waarschuwt de zelftest als
   Serve naar de poort wijst terwijl de poortwachter niet luistert. Controleer met `tailscale serve status`. Gebruik je
   Serve al op 443, kies dan `--https=8443`; dan staat de poort ook in de QR-code.
5. "Controleer" in BonzaiWork: de zelftest leest `tailscale serve status --json` (§6.1) en pingt de poortwachter via
   het Serve-adres. *(Of de Mac zijn eigen Serve-adres bereikt, is niet geverifieerd; anders test je vanaf de iPhone.)*

### 7.2 Op de iPhone

1. De Tailscale-app installeren (iOS 16+), met hetzelfde account inloggen en de VPN aanzetten. De standaard
   "On Demand"-instelling houdt hem aan na een herstart. Een andere VPN op de iPhone (werk, privacy) zet Tailscale
   uit; er kan maar één VPN tegelijk aan staan. Zet daarna Tailscale weer aan (bron: Tailscale, "VPN On Demand").
2. BonzaiWork installeren via de TestFlight-uitnodiging.
3. BonzaiWork openen → "Koppel met je Mac" → de QR-code op de Mac scannen → op de Mac bevestigen. Daarna vraagt de app
   Face ID.

### 7.3 De Mac bereikbaar houden

- BonzaiWork moet draaien. Het venster sluiten mag; **afsluiten (⌘Q) niet**.
- De Mac mag niet slapen. De schakelaar "Houd de Mac wakker" (alleen op netstroom) voorkomt slapen bij niets doen.
  **Een dichtgeklapt deksel laat de Mac altijd slapen**, tenzij hij aan de stroom hangt met een extern scherm,
  toetsenbord en muis (bron: Apple-support). Ook handig: in macOS-instellingen "Voorkom automatische sluimerstand
  met netstroom als het scherm uit is".
- De Mac moet ingelogd zijn: de App Store-app en de losse app van Tailscale draaien niet vóór het inloggen.
- Of macOS App Nap een server zonder zichtbaar venster afremt, is *(niet geverifieerd)*. Dat test fase 0.

## 8. Fasering

Elke fase is één PR (fase 0 is een verslag, fase 0c is werk buiten de repo) met eigen acceptatiecriteria. De
inschatting geldt voor één ontwikkelaar die de code kent.

### Fase 0: uitzoeken (2–3 werkdagen, geen productcode)

Alles met wat er al is, op een echte Mac en iPhone. Niets ervan komt in de repo.

1. Tailscale, MagicDNS en HTTPS aan (§7.1). **Eerst** de policy en device approval uit §5.6. Een tijdelijk token
   maken, zonder het host-token in de shellgeschiedenis of op het scherm:
   `curl -X POST http://127.0.0.1:<serverpoort>/tokens -H "X-OpenWork-Host-Token: $(jq -r '.credentials.hostToken' "<userData>/openwork-server-tokens.json")" -H "Content-Type: application/json" -d '{"scope":"collaborator","label":"spike fase 0"}'`.
   De serverpoort staat in `openwork-server-state.json` of via `lsof -nP -iTCP -sTCP:LISTEN`.
2. Serve **in de voorgrond**, zonder `--bg`, zodat Ctrl-C het beëindigt. Bij voorkeur niet direct naar de server, maar
   naar een wegwerp-proxy van ongeveer 30 regels (buiten de repo) die `X-OpenWork-Host-Token` weggooit, alleen het
   spike-token doorlaat en de binnenkomende koppen logt (vraag hieronder). Direct naar de server werkt elk
   desktop-token op afstand, ook het host-token (`/env` met geheime waarden), en de desktop onthoudt zijn poort
   (`apps/desktop/electron/runtime.mjs:1550-1592`): een vergeten `--bg` zet de echte server blijvend open.
3. **0b, WKWebView (voorkeur):** een wegwerp-Capacitor-project **buiten de repo** (geen wijziging aan
   `pnpm-lock.yaml` of `pnpm-workspace.yaml`), met de UI gebundeld als `webDir` en **zonder** `server.url`, zodat de
   origin echt `capacitor://localhost` is. Bouw met
   `NODE_ENV=development pnpm --dir apps/bonzaiwork exec vite build --outDir <spike>/www`; alleen zo is
   `import.meta.env.DEV` waar, en die tak is nodig voor `?server=…&token=…` (`apps/bonzaiwork/src/backend/select.ts:13`,
   `apps/bonzaiwork/src/backend/live/index.ts:66-71`). `--mode development` is niet genoeg (bron: Vite, "Env Variables
   and Modes"). De start-URL heeft geen query. Open daarom Safari → Ontwikkel → <iPhone> → de app en voer in de console
   `location.replace('capacitor://localhost/?server=https://<mac>.<tailnet>.ts.net&token=<token>')` uit
   (`ios.webContentsDebuggingEnabled: true` in de spike-config). Vooraf: Ontwikkelaarsmodus aan op de iPhone en Web
   Inspector aan (Instellingen → Safari → Geavanceerd). Een profiel met gratis provisioning verloopt na 7 dagen. Kan de
   Mac geen Xcode 27 draaien, doe de spike dan met Capacitor 8.6.x en Xcode 26.
4. **0a, browser (alleen als 0b vastloopt):** de Vite-dev-server op de Mac. Vite 6 weigert onbekende Host-namen; voor
   de spike: `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<mac>.<tailnet>.ts.net pnpm --dir apps/bonzaiwork exec vite --host 127.0.0.1`
   (een interne Vite-variabele, alleen voor deze test) en, ook in de voorgrond, `tailscale serve --https=8443 5183`.
   De dev-server kan bestanden serveren; laat hem niet langer open staan dan de test. Op de iPhone in een
   **privévenster** van Safari: `https://<mac>.<tailnet>.ts.net:8443/?server=https://<mac>.<tailnet>.ts.net&token=<token>`.
   Dat gebruikt de bestaande dev-tak (`apps/bonzaiwork/src/backend/live/index.ts:66-71`). Het token staat dan in een
   URL; trek het dezelfde dag in.
5. Opruimen: token intrekken (`DELETE /tokens/:id`, weer met het host-token inline), `tailscale serve reset`,
   `tailscale serve status` moet leeg zijn.

Klaar als er een kort verslag ligt (`docs/bonzaiwork/mobiele-app-fase0.md`, zoals `project-breinen-fase0.md`, met
nepnamen, §6.7) met antwoord op:

- Komt een chatantwoord woord voor woord binnen in WKWebView (en zo nodig Safari), of pas aan het eind?
- Werkt de preflight vanaf `capacitor://localhost` met `*`, of moet de origin bij naam?
- Is een toestemmingsvraag vanaf de iPhone te beantwoorden?
- Komt de stroom terug na 1 minuut op de achtergrond en na een wissel van wifi naar 4G, en ontbreken er berichten?
  Blijft een stroom ooit stil hangen (nodig voor de waakhond)? Stuurt de v2-engine een hartslag op `/api/event`, en
  hoe vaak? Sterft een stroom zonder data in WKWebView na N seconden?
- Wat gebeurt er als de Mac slaapt, het deksel dicht is, het venster dicht is, of BonzaiWork afgesloten? Na hoeveel
  seconden faalt een verzoek van de iPhone als de Mac slaapt, als BonzaiWork afgesloten is (502 van Serve?) en als
  Tailscale op de Mac uit staat?
- Loopt een open stroom door na `DELETE /tokens/:id`?
- Hoeveel OPTIONS-verzoeken per minuut stuurt de app?
- Welke koppen komen er aan achter Serve? Lees met de wegwerp-proxy (of een echo-server van tien regels) `Host`,
  `Tailscale-User-Login`, `X-Forwarded-For` en `Tailscale-Funnel-Request`, vanaf de iPhone én vanaf de Mac zelf.
  Geeft `tailscale whois --json <ip>` de StableID van de iPhone? Welke velden van `tailscale status --json` geven de
  login van de Mac?
- Bereikt een apparaat van een ander lid, of een getagd apparaat, poort 443 van de Mac niet (na de policy)?
- Vraagt iOS om toegang tot het lokale netwerk? Is `window.isSecureContext` waar in WKWebView, en werkt "Kopieer"
  (`navigator.clipboard`, `apps/bonzaiwork/src/features/chat/turn-result.tsx:29`)?
- Gaat het verkeer op 4G direct of via een DERP-relay (`tailscale status`), en wat is de vertraging per verzoek?
- Werkt `tailscale status --json` vanuit een gewone shell **én** vanuit de vanuit Finder gestarte BonzaiWork, bij de
  geïnstalleerde Tailscale-variant?

### Fase 0c: Apple-account en een lege build in TestFlight (parallel aan fase 1, start in week 1)

- KV3 en KV4 beslissen in week 1. Het bundle-id ligt vast na de eerste upload.
- Inschrijving starten. Organisatie: eerst het D-U-N-S-nummer (tot 5 werkdagen), dan tot 2 werkdagen tot Apple het
  heeft (bron: Apple, D-U-N-S-hulp), dan de beoordeling door Apple (soms weken). Apple vraagt voor een organisatie
  ook een openbare website op het eigen domein *(na te gaan)*.
- App-record in App Store Connect, bundle-id, de product owner als interne tester.
- De 0b-schil, met het definitieve bundle-id en alleen intern, met de hand via Xcode naar TestFlight.

Klaar als de product owner die lege build via TestFlight op de eigen iPhone heeft. Fase 3 is daarna alleen nog de
CI-upload, de secrets en de eerste echte test.

### Fase 1: poortwachter en koppelen op de Mac (8–10 werkdagen)

- Pakket `@bonzaiwork/remote` (§6.1) met de lijst van routes, koppelen met code en bevestiging, gate-bewijs,
  `pendingRevoke` en vanzelf verlopen; inhaken in `server-hooks`; nieuwe patronen in `redact.ts`; wakker houden in
  desktop-main; groep Telefoon in Instellingen; `Backend.remote` in live en demo; routes in `frontend-contract.md`
  (nieuwe §7.x); CI-regels; `WATCH`-lijst; tekst in `release-notes.md`.

Klaar als: `pnpm --filter @bonzaiwork/remote test` en `typecheck` groen zijn; de groep Telefoon in de demo en headless
(BonzaiWork-Vite met Playwright-Chromium, AGENTS.md) alle staten toont, met screenshots in de PR zonder echte namen
(P4, C5, C6, P10, §6.7); de spike uit fase 0 nu via de poortwachter werkt met een gekoppeld token; het owner-token en
het host-token via `https://<mac>.<tailnet>.ts.net` 403 krijgen; elke andere `client`-schrijfroute via de poortwachter
403 krijgt; Funnel-verkeer en verzoeken zonder login (behalve de ping) geweigerd worden; foutantwoorden van de
poortwachter CORS-koppen hebben; de poortwachter geen `Authorization`, login, query-string, koppelcode of QR-inhoud
logt; ontkoppelen een open stroom binnen een seconde sluit; `BONZAIWORK_REMOTE=0` de groep verbergt en de poort dicht
houdt; `check-patches.mjs` groen is zonder nieuwe rij.

### Fase 2: iOS-schil en de remote-modus in de app (13–18 werkdagen)

- Eerst `cap add ios` en `cap sync ios` in de pnpm-workspace met een Simulator-build (§6.4). Dan: verbindingsbron
  "remote", verbindingsstatus, versiecontrole, nieuwe mogelijkheden, koppel- en foutschermen (ook zonder camera),
  opnieuw verbinden bij terugkeer, safe-area, toetsenbord en statusbalk, app-slot, CSP, links in de app,
  telefoonteksten (§6.3). Keychain-plugin, QR-scan, privacy manifest, icoon (§6.4). Simulator-build in CI (§6.5).

Klaar als: de desktop-build en de demo niet veranderen (alle bestaande tests en e2e groen, geen `@capacitor` in
`apps/bonzaiwork/dist`, en de desktop-build toont geen nieuw en geen verborgen element: desktop-screenshots
ongewijzigd); de CI-simulator-build groen is; op een echte iPhone koppelen (met bevestiging op de Mac), chatten met
live antwoord, toestemming geven, Vandaag lezen en ontkoppelen (vanaf beide kanten) werken; Face ID gevraagd wordt bij
openen; schrijfacties op slot staan met de reden; "Mac niet bereikbaar" binnen 6 s na openen of terugkeer verschijnt
als de Mac slaapt, en verdwijnt na "Opnieuw proberen"; de stroom binnen 3 s terug is na terugkeer uit de achtergrond;
met het toetsenbord open de composer en de tabbalk zichtbaar en typbaar blijven, op een iPhone met notch en in de
Simulator met een kleine iPhone; de statusbalk leesbaar is in licht en donker; er Simulator-screenshots zijn van een
iPhone met notch (P10).

### Fase 3: TestFlight via CI (3–5 werkdagen)

- De upload-job op `main` met de beschermde environment, versienummers en eigen `concurrency` (§6.5), de secrets in de
  README, testers als App Store Connect-gebruiker. De Apple-account en de eerste upload met de hand zijn al gedaan in
  fase 0c.

Klaar als: de product owner de build via TestFlight installeert en de eerste test hieronder doet; de secrets in de
README staan en alleen de upload-job in de beschermde environment ze ziet; "Wat niet tegen het echte is getest" (§9)
bijgewerkt is.

**Eerste test na fase 3.** Een werkdag met de Mac thuis aan de stroom en de iPhone onderweg: een paar chats op 4G,
één toestemmingsvraag, Vandaag bekijken, de app een uur op de achtergrond laten en dan verder. Noteer wat er misging
en welke schrijfacties je miste (input voor KV1).

**Totaal:** 6 tot 9 weken doorlooptijd voor één ontwikkelaar die de code kent **en ervaring heeft met Xcode en
signing** (zonder die ervaring: +1 week). Daarin zit 20% buffer voor reviews en uitkomsten van fase 0. De
Apple-inschrijving loopt parallel vanaf week 1 (fase 0c); als organisatie kan die alleen al 2–4 weken duren
(D-U-N-S tot 5 + 2 werkdagen, plus de beoordeling door Apple). De grootste onzekerheden: SSE in WKWebView (fase 0
beslist) en de Apple-inschrijving (fase 0c).

## 9. Tests en verificatie

| Wat | Hoe | Verwachte uitkomst |
|---|---|---|
| Poortwachter: toegang | `bun test` met een nep-server achter de poortwachter | Onbekend token 401; desktop-token 401; `X-OpenWork-Host-Token` 403; verkeerde Host 403 (ook zonder `:8443` bij poort 8443); `Tailscale-Funnel-Request` 403; zonder `Tailscale-User-Login` alleen de ping; andere login 403; ander apparaat 403; te veel 401's geeft 429; gekoppeld token komt door |
| Poortwachter: lijst van routes | idem | Elke `client`-schrijfroute die niet op de lijst staat 403 (`mcp`, `permissions/mode`, `authorized-folders`, `plugins`, `opencode-config`, `config`, `skills`, `commands`, bestanden schrijven, `files/sessions/:id/ops`, `ui-control`); `%2F`, `%2E%2E`, `//`, `/w/<id>/`, `/opencode/*` en `Upgrade` 403; de lijst zelf komt door |
| Poortwachter: CORS | idem | `OPTIONS` zonder token geeft 204, de origin bij naam en `Max-Age: 600`; elk antwoord, ook 401, 403, 429 en 503, heeft precies één `Access-Control-Allow-Origin` (`capacitor://localhost`) en `Vary: Origin`; een andere `Origin` wordt geweigerd |
| Poortwachter: koppen | idem | Bij de nep-server komen alleen de toegestane koppen aan; Host is `127.0.0.1:<poort>` |
| Poortwachter: streaming | idem, nep-SSE die elke 100 ms een regel stuurt | Elke regel komt vóór de volgende aan (niet gebufferd); een upload van 50 MB loopt door |
| Poortwachter: koppelen | idem | Een code werkt één keer en 2 minuten; zonder bevestiging op de Mac geen token; het token is altijd `collaborator`; opnieuw koppelen van hetzelfde apparaat zet het oude token op `pendingRevoke` |
| Poortwachter: ping | idem | Juiste HMAC over de nonce; werkt zonder token en zonder login |
| Poortwachter: ontkoppelen | idem | Een open stroom sluit; "laatst gezien" wordt bijgewerkt; `pendingRevoke` wordt bij het volgende `host-token`-verzoek ingetrokken; na 30 dagen zonder verbinding ontkoppeld |
| Poortwachter: herstart | idem, serverpoort wisselt | Verzoeken gaan naar de nieuwe poort; tijdens de herstart 503 met CORS-koppen |
| Poortwachter: logs en redactie | `bun test` | De poortwachter logt geen `Authorization`, login, query-string, koppelcode of QR-inhoud; `redact.ts` haalt `owt_…`, `*.ts.net`, `100.x.y.z` en `naam@github` weg |
| Koppelingen | `bun test` | Atomisch schrijven, mode `0600`, een corrupt bestand geeft een lege lijst en een logregel |
| Tegen de echte server | e2e met `openwork-server` (zoals `@bonzaiwork/litellm e2e`) | Koppelen met bevestiging → chat via de poortwachter; `PUT /workspace/:id/permissions/mode` via de poortwachter → 403; `DELETE /tokens/:id` → 401 |
| App: verbindingsbron | Vitest | Remote: 401 bij status geeft "Opnieuw koppelen"; netwerkfout geeft een opstartfout; projectmeta op het apparaat, los van de Mac; mogelijkheden per bron |
| App: verbindingsstatus | Vitest | Twee netwerkfouten of een mislukte ping → `onbereikbaar`; terugkeer naar de voorgrond breekt de stroom af en pingt; verkeerd gate-bewijs → geen token verstuurd |
| App: versiecontrole | Vitest | Mac buiten het bereik → het juiste bijwerk-scherm; binnen het bereik → normaal opstarten |
| App: koppelen | Vitest + Simulator | QR met een andere `v`, `http://`, een pad, een query of een andere host dan `*.ts.net` wordt geweigerd; geweigerde camera → uitleg met knop; plakveld alleen in debug |
| App: UI | Demo + headless Chromium op 390×844, met een nep-native laag | Koppelscherm, "Mac niet bereikbaar", sloten met reden; screenshots in de PR |
| Desktop ongewijzigd | Bestaande e2e en desktop-screenshots | Geen nieuw en geen verborgen element in de desktop-build |
| iOS | Simulator in CI, en een echte iPhone | §8 fase 2 |

**Wat niet tegen het echte is getest** (tot en met fase 3 bijhouden): WKWebView met `capacitor://localhost` en SSE
over Tailscale Serve; gedrag na slaap en bij een netwerkwissel; App Nap; de Tailscale-varianten op macOS; `whois` en
de koppen van Serve bij de geïnstalleerde versie; device approval; Face ID; het TestFlight-proces zelf. Lokale tests
bewijzen geen echte installatie.

## 10. Risico's en maatregelen

| Risico | Maatregel |
|---|---|
| De Mac slaapt of het deksel is dicht | Schakelaar "Houd de Mac wakker" (netstroom); uitleg in §7.3 en op het scherm "Mac niet bereikbaar". Het deksel kan de app niet tegenhouden. |
| BonzaiWork is afgesloten, of Tailscale staat uit | Hetzelfde scherm, met de mogelijke oorzaken en "Opnieuw proberen" |
| Een andere VPN staat aan op de iPhone | Staat bij de oorzaken op het scherm en in §7.2 |
| De Tailscale-sleutel van de Mac verloopt (standaard na 180 dagen) | "Disable key expiry" voor de Mac (§7.1); staat bij de oorzaken op het scherm |
| Het token lekt | Alleen binnen de tailnet; alleen gekoppelde tokens; verwachte login en apparaat; lijst van routes; keychain "alleen dit apparaat" achter Face ID; nooit in URL's of logs, en `redact.ts` herkent het; ontkoppelen sluit ook open stromen |
| De QR-code lekt (foto, schermdeling, screenshot) | Geen token in de QR: een eenmalige code van 2 minuten, plus bevestiging op de Mac (§5.2) |
| Telefoon kwijt en terug in de tailnet | Device approval, Wis iPhone, app-slot, vanzelf verlopen; de Mac trekt het token in (§5.7) |
| Een collaborator-token is in feite code uitvoeren op de Mac | Eerlijk zeggen in de koppel-UI (§5.5). De poortwachter laat alleen zijn lijst door. Geen viewer: die kan niet chatten. Geen schrijfroutes openzetten voor "elke collaborator", want de engine heeft er ook een (`apps/server/src/embedded.ts:267`). |
| Funnel gaat per ongeluk aan (door de gebruiker of een agent) | De poortwachter weigert Funnel-verkeer en verzoeken zonder login; de zelftest ziet `AllowFunnel` en dan luistert de poortwachter niet; `funnel` uit `nodeAttrs` (§5.6) |
| Een ander proces pakt de vaste poort terwijl Serve er nog naar wijst | De telefoon stuurt zijn token pas na het gate-bewijs (§5.8); de zelftest waarschuwt; bij uitzetten `tailscale serve reset` |
| SSE in WKWebView of via Serve werkt niet zoals verwacht | Fase 0 beslist vóór er gebouwd wordt. `CapacitorHttp` uit. Opnieuw verbinden bij terugkeer. |
| Een preflight bij elk verzoek | `Max-Age: 600` vanuit de poortwachter |
| De poortwachter-poort is bezet | Melding in Instellingen → Telefoon; `BONZAIWORK_REMOTE_PORT` |
| Versies van telefoon en Mac lopen uiteen | `remoteApi` in de status en een bijwerk-scherm (§6.3); promotie naar `main` levert beide (§6.5) |
| De telefoon-UI roept een route aan die de poortwachter weigert | De lijst komt uit de echte aanroepen van v1; die functies staan op slot in de UI (`projectAdmin`); test in fase 1 en 2 |
| De telefoon ziet pins, notities en links van de Mac niet | Bekend in v1 (K13). De serverroute uit `frontend-contract.md` §7.1 lost het op; eigen plan |
| Een upstream-merge verandert `/tokens`, de auth, CORS of de start van de desktop | De bestanden staan op de `WATCH`-lijst; de e2e-test draait tegen de echte server |
| Een TestFlight-build verloopt na 90 dagen | Uiterlijk elke 8 weken een nieuwe build (§6.5) |
| Identificerende gegevens in de openbare repo | Nepnamen in verslagen en screenshots, Team ID buiten `project.pbxproj`, `.gitignore`-vangnet (§6.7) |
| App Review | Alleen interne TestFlight. Extern vraagt een demo-server en botst mogelijk met richtlijn 4.2.3 (een andere app, Tailscale, is nodig). |
| Kosten | Apple Developer Program $99 per jaar; Tailscale Personal gratis (tot 6 gebruikers); macOS-CI gratis zolang de repo openbaar is |
| Capacitor 9 is nieuw, plugins met één beheerder | Keuze in fase 2 met terugval op 8.6.x; eigen keychain-plugin; SPM met pnpm-symlinks als eerste test |
| De telefoon verstoort Mac-metingen (agenda, feedback) | `presence` en `feedbackDiagnostics` uit op de telefoon (K12) |
| Een chat vanaf de telefoon slaat de brein-update vooraf over | Bekend in v1 (`apps/bonzaiwork/src/backend/live/index.ts:837`, de pull-route is `host-token`); nakijken in fase 0 wat dat betekent voor gedeelde breinen |
| Machinenaam in openbare CT-logs | Neutrale naam (§5.6) |

## 11. Open vragen voor de product owner

| # | Vraag | Aanbeveling (standaard tot er een antwoord is) |
|---|---|---|
| KV1 | Wat moet de telefoon in de eerste TestFlight-versie kunnen? | Chatten (met toestemming geven) en lezen. Schrijfacties op Vandaag en agenda later, met een eigen plan (§12), op basis van de eerste test. |
| KV2 | Accepteren we Tailscale als extra app (afwijking van E1)? | Ja, alleen voor de iPhone-app; de desktop blijft zelfstandig. Vastleggen in de besluitentabel van de README. |
| KV3 | Apple Developer-account op naam van een persoon of van een organisatie? Wie wordt Account Holder? | Organisatie, als de app ooit buiten het eigen team gaat (vraagt een D-U-N-S-nummer). Beslissen en aanvragen in week 1 (fase 0c), want dat kost weken. |
| KV4 | Bundle-id en naam in TestFlight? Hangt aan O4 en O5. | Voorlopig `nl.bonzaiwork.mobile`; beslissen in week 1 (fase 0c). Een bundle-id ligt vast na de eerste upload *(voor zover bekend)*; de weergavenaam is later te wijzigen. |
| KV5 | Alleen interne TestFlight (tot 100 App Store Connect-gebruikers, geen review)? | Ja, in deze iteratie. |
| KV6 | Mag je de LiteLLM-key of de eerste installatie vanaf de telefoon doen? | Nee: "Rond de installatie af op je Mac". |
| KV7 | Moet telefoongebruik meetellen in de agenda? | Nee in v1: de telefoon meldt geen aanwezigheid. Chatbeurten vanaf de telefoon tellen wel mee, want de agenda volgt op de server de sessie-activiteit in elk project, wie de beurt ook startte (`packages/bonzaiwork-agenda/src/agenda.ts:170`, `apps/server/src/downstream-hooks.ts:66`). Fase 0 kijkt het na op de Mac. |
| KV8 | Mag BonzaiWork de Mac wakker houden als telefoontoegang aan staat? | Ja, alleen op netstroom, met een eigen schakelaar die standaard aan staat zodra telefoontoegang aan gaat. |
| KV9 | Stelt de gebruiker `tailscale serve` zelf in, of doet BonzaiWork dat? | V1: de gebruiker, één keer, met een kopieerknop. Automatisch later. |
| KV10 | Mag de telefoon bij alle projecten, of alleen bij gekozen projecten? | Alle. Upstream kent geen afbakening per project; die bouwen kost een filter in de poortwachter. |
| KV11 | Pushmeldingen als de agent op je wacht? | Niet in v1. Vraagt APNs en een sleutel op de Mac; eigen plan. |
| KV12 | Een eenmalige koppelcode in de QR in plaats van het token? | Ja, al in v1 (§5.2): het token is een sleutel van je Mac en hoort niet in een QR-code die gefotografeerd of gedeeld kan worden. Het kost twee routes en een bevestiging op de Mac. |
| KV13 | Na hoeveel dagen zonder verbinding ontkoppelt de Mac een telefoon vanzelf? | 30 dagen. |

Technische punten die fase 0 tot en met 2 beslissen (geen vraag voor de product owner): Capacitor 9 of 8.6; of
Swift Package Manager werkt met de pnpm-symlinks; eigen keychain-plugin of `capacitor-secure-storage-plugin`; welke
QR-bibliotheek op de Mac; of de v2-engine een hartslag stuurt op `/api/event`; App Nap; de precieze lijst van routes
van de poortwachter; de grenzen voor 429.

## 12. Niet in deze iteratie

- Schrijfacties op BonzaiWork-routes vanaf de telefoon (Vandaag afvinken, agenda-correcties). Later, alleen voor
  routes met weinig risico, met een van twee wegen: een nieuw auth-niveau `device` in `AuthMode`
  (`apps/server/src/routes/registry.ts:7`, upstream, nieuwe PATCHES-rij) en in de dispatch van
  `apps/server/src/server.ts`, naast `apps/server/src/downstream-hooks.ts`; of zonder upstream-wijziging een hook-route
  met `auth: "client"` die zelf controleert of de hash van het Bearer-token een gekoppeld apparaat is. Nooit voor keys,
  `/env`, breinen klonen en beheren of routines. Nooit opengezet voor elke `collaborator`, want de engine heeft er ook
  een.
- Het host-token of een owner-token op de telefoon.
- Afbakening per project. Een vaste verloopdatum op het servertoken zelf (de poortwachter ontkoppelt wel na 30 dagen
  zonder verbinding, §5.4).
- Projectgegevens van de Mac op de telefoon (wacht op `/bonzaiwork/projects`, K13).
- Pushmeldingen, widgets, Siri, delen naar de app.
- Een offline-kopie van chats of bestanden op de telefoon.
- Android, iPad-indeling, App Store, externe TestFlight.
- Tailscale Funnel, LAN met Bonjour, of Tailscale in de app ingebouwd (TailscaleKit). Funnel maakt de Mac publiek;
  LAN geeft geen vertrouwd certificaat en werkt alleen thuis; TailscaleKit is complex en WKWebView gaat er niet
  vanzelf doorheen.
- `tailscale serve` automatisch instellen, en de Mac op afstand wekken.
- Den, Workbot of `packages/remote-sessions` (E6, E7), en het terughalen van de verwijderde upstream-UI voor
  verbinden op afstand.
- Upstream-patches (constante-tijd-vergelijking, stromen sluiten in de server): kandidaat voor een upstream-PR, niet
  nodig door de poortwachter.

## 13. Documentatie en kennisbank

- Na de antwoorden op §11: een Reference `docs/bonzaiwork/kennisbank/knowledge/references/mobiele-app-plan.md` en een
  Decision per genomen besluit in `docs/bonzaiwork/kennisbank/knowledge/besluiten/platform/` (`decision_id`
  `mobiele-app-plan/K<n>`), plus een rij in de besluitentabel van [`README.md`](./README.md) voor K11 (E1) en de
  andere besluiten van de product owner.
- Fase 1: `frontend-contract.md` (§7.x, routes van `/bonzaiwork/remote`), `release-notes.md`, de README-structuurlijst
  (`packages/bonzaiwork-remote/`).
- Fase 2: `apps/bonzaiwork/README.md` (build-doel `ios`, testen in de Simulator).
- Fase 3: de secrets in de tabel "Eenmalig instellen" van de README, en de regel "elke 8 weken een nieuwe build";
  een `docs/bonzaiwork/iphone.md` met wat alleen op een echte iPhone te testen is (zoals `windows.md`).
- Na het bouwen: een System-concept in `docs/bonzaiwork/kennisbank/knowledge/architectuur/` en bijwerken van de
  upstream-laag.
