# Connecties van een project: plan zoals gebouwd

Hoe connecties van een project gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `US-…`,
`FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar. Aanmelden in de systeembrowser: 18 december 2026 (`af7a139f`). Voorstellen uit de build en het bestand met bouwinstellingen: 19 december 2026 (`a1f59f9a`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [personal-connections/plan.md](../personal-connections/plan.md) §2.8 (de voorgestelde connecties), [personal-connections/release-switch.md](../personal-connections/release-switch.md), [`frontend-contract.md`](../../frontend-contract.md) §5.5, [`ui-v3.md`](../../ui-v3.md) (V3-9, V3-13). Voor de lijst zelf is er geen eigen bouwplan |
| **Architectuur in de kennisbank** | [`architectuur/engine-v2.md`](../../kennisbank/knowledge/architectuur/engine-v2.md) (connecties per map), [`architectuur/persoonlijke-connecties.md`](../../kennisbank/knowledge/architectuur/persoonlijke-connecties.md), [`architectuur/server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie, constante of test, geen regelnummer: regels
  schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `live/` | `apps/bonzaiwork/src/backend/live/` |
  | `demo/` | `apps/bonzaiwork/src/backend/demo/` |
  | `scripts/` | `apps/bonzaiwork/scripts/` |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` |
  | `conn/` | `packages/bonzaiwork-connections/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream) |
  | `servertest/` | `apps/server/test/` |

- "Afgeleid" betekent: het volgt uit de code, maar geen test of document zegt het en het is niet nagebootst.
- Een connectie met de naam `<naam>` geeft de AI hulpmiddelen. Los heten ze `<naam>_<hulpmiddel>`. In een script (Code
  Mode, het hulpmiddel `execute`) heten ze `tools.<naam>.<hulpmiddel>()`. Zo biedt de engine een connectie standaard aan.
- Persoonlijke connecties staan in [personal-connections](../personal-connections/plan.md). Hier staat alleen het
  raakvlak.

## 1. Samenvatting

BonzaiWork bouwde voor projectconnecties geen eigen server. De app gebruikt vier bestaande routes van de OpenWork-server
en de aanmeldroutes van de engine. Van BonzaiWork zelf zijn:

- **de schermen**: de sectie "Connections" met venster en aanmelding (`app/features/settings/connections.tsx`), de
  chips in de composer (`app/features/chat/app-chips.tsx`) en de zinnen bij stappen (`app/lib/tools.ts`);
- **de live-backend**, die de lijst van de server en de stand van de engine samenvoegt, bij bewerken eerst leest wat er
  staat, en de aanmelding afwacht (`live/index.ts`, `live/engine.ts`);
- **de voorstellen uit de build**: een instelling die de build controleert, inbakt en via de server aan de app geeft
  (`conn/src/suggestions.ts`, `scripts/`, `desktop-main/main.ts`);
- **de demo**, die hetzelfde nadoet in `localStorage`.

De server bewaart de connectie in `runtime.sqlite` en registreert haar bij de engine voor de map van het project. De
engine legt de verbinding, houdt de stand bij en bewaart de aanmelding.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server en de hooks draaien in het hoofdproces van Electron. De bouwscripts zijn `.mjs` op Node; `scripts/build-electron-entry.mjs` importeert `conn/src/suggestions.ts` rechtstreeks, dus Node moet TypeScript zonder bouwstap kunnen laden (CI gebruikt Node 24.22.1) |
| App | React met Vite, TanStack Query (`^5.96.2`), Base UI (`^1.4.1`), iconen van `lucide-react` (`^0.577.0`) |
| Afhankelijkheden | `@bonzaiwork/connections` heeft er één: `@bonzaiwork/policy` (`isPersonalConnectionName`, de regel voor namen). De app gebruikt `openableLink` uit `@bonzaiwork/today` (`packages/bonzaiwork-today/src/link.ts`) |
| Opslag | `runtime.sqlite` van de server, met `bun:sqlite` of `node:sqlite`. De voorstellen in `build-config.json` |
| Engine | OpenCode v2, vastgezet op `2.2.6` (`constants.json` › `opencodeV2Version`). MCP is daar per map geregistreerd |
| Testen | `bun test` en een e2e-script voor `conn/`, `vitest` met `happy-dom` voor de app, `node --test` voor `scripts/` |
| Platformen | macOS, Windows, Linux. Niet per platform gemeten (`SC-08`). De controle op de rechten van het bestand met bouwinstellingen slaat Windows over |

## 3. Toets aan de harde eisen

| Eis | Hoe dit onderwerp eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Een online dienst vraagt niets op de computer | Een lokaal programma moet de gebruiker zelf hebben. Het voorbeeld "npx -y …" vraagt Node op de computer; dat zit niet in de app |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork` en importeren niets uit `apps/app` | – |
| **E3** Upstream blijft mergebaar | Projectconnecties gebruiken bestaande routes, zonder patch. De voorstellen lopen via het bestaande aanhaakpunt | De patch `engineMcp` in `server/engine-v2-preview.ts` en `server/downstream-hooks.ts` is er voor persoonlijke connecties |
| **E4** Alleen LiteLLM | Een connectie geeft hulpmiddelen, geen model | – |
| **E5** Keys nooit in configbestanden | De Bonzai Key komt er niet aan te pas. De aanmelding staat bij de engine | Een geheim in een zelf getypt adres, of een header die er al stond, staat leesbaar in `runtime.sqlite` (`BG-10`) |
| **E6** Geen verkeer naar de OpenWork-cloud | De app vraagt geen catalogus op. `openwork-cloud` staat niet in de lijst (`FR-004`) | De app verbergt die connectie alleen; wat het verkeer naar de OpenWork-cloud tegenhoudt, staat in [litellm-en-keys](../litellm-en-keys/plan.md) en [desktop-en-verpakking](../desktop-en-verpakking/plan.md) |
| **E7** Geen code uit `/ee` | Niets geïmporteerd. De catalogus van OpenWork komt uit Den en wordt daarom niet gebruikt | – |
| Gouden regel: importeren, niet aanpassen | Eigen pakketten en eigen app; upstream alleen via routes en het aanhaakpunt | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** Projectconnecties, de chips en de voorstellen hebben geen schakelaar | Een reden is niet vastgelegd. `personal-connections AC-13` eist wel dat projectconnecties werken als die andere vlag uit staat |

## 4. Architectuur

```
Build                       App (apps/bonzaiwork)                  Server (OpenWork + hooks)            Engine v2 (per map)
─────                       ─────────────────────                  ─────────────────────────            ───────────────────
build.env                   ConnectionsSection ─┐
  │ build-env.mjs           AppChips ───────────┤
  ▼                         Overzicht ──────────┤ config.*
build-electron-entry.mjs                        ▼
  │ readSuggestions         live/index.ts ──GET/POST/DELETE /workspace/:id/mcp──► mcp.ts ─► runtime.sqlite
  ▼                           │     │                                              │
build-config.json             │     │                             settleWorkspaceMcp / reconcileWorkspaceMcp
  │ desktop-main/main.ts      │     │                                              └─PUT/DELETE/connect──► MCP-registratie ─► dienst
  ▼                           │     └──GET /workspace/:id/opencode2/api/mcp ──────────(proxy)───────────► stand                of programma
BONZAIWORK_SUGGESTED_         │
CONNECTIONS ─► conn/hooks.ts  └──/workspace/:id/opencode2/api/integration… ──────────(proxy)───────────► aanmelding, bewaart ze
                 │                       │
                 └─GET …/capabilities ─► suggestedConnections, service-labels.ts
                                         └─ openExternal ─► browser van het systeem ─► aanmeldpagina van de dienst
```

**Wie wat doet**

| Onderdeel | Taak |
|---|---|
| `ConnectionsSection` | Lijst, knoppen, vensters. Kent alleen `Backend["config"]` |
| `useConnectionSignIn`, `SignInDialog`, `ConnectionDialog`, `ConnectionDetails`, `ServiceMark`, `connectionLabel` | Gedeeld met persoonlijke connecties; het verschil zit in de meegegeven `scope` en functies |
| `live/index.ts` | Twee antwoorden samenvoegen tot `Connection[]`; de vorm van een wijziging maken |
| `live/engine.ts` | `mcpStatus` (de stand) en `signInMcp` (de aanmelding) |
| `server/mcp.ts` | Controleren, bewaren en samenvoegen van de drie bronnen |
| `server/engine-v2-preview.ts` | De bewaarde lijst en de engine gelijk houden, per map, ook op de achtergrond |
| `conn/src/suggestions.ts` | De ene lezer van de voorstellen, voor de build en de server |
| `app/lib/service-labels.ts` | De labels uit de build, één keer gezet bij de start; gelezen door `connectionLabel` en `serviceName` |

De app zegt nooit zelf tegen de engine dat er een connectie bij moet: de proxy weigert dat (`engine_mcp_managed`, §7.2).

## 5. Opslag en schijfindeling

| Plek | Inhoud | Wie schrijft |
|---|---|---|
| `runtime.sqlite`, tabel `runtime_opencode_configs` | Per project één rij met de instellingen die in de app gemaakt zijn. De sleutel `mcp` houdt de connecties | `server/mcp.ts` via `writeRuntimeOpencodeConfig` |
| Het configuratiebestand in de projectmap | Kan een sleutel `mcp` hebben. Het eerste bestaande van `opencode.jsonc`, `opencode.json`, `.opencode/opencode.jsonc`, `.opencode/opencode.json` | Niemand voor dit onderwerp: alleen gelezen |
| Het configuratiebestand voor alle projecten | Idem: `opencode.jsonc` of `opencode.json` in de globale map van OpenCode (`resolveGlobalOpencodeConfigPath` in `packages/paths/index.mjs`) | Alleen gelezen |
| De opslag van de engine | De aanmeldingen, per naam en adres, voor elke map | De engine. BonzaiWork leest ze niet; de proxy weigert het lezen ervan (`engine_credentials_private`) |
| Het auditlog van het project | Een regel per wijziging: `mcp.add`, `mcp.remove`, `mcp.enable` of `mcp.disable`, met de naam | De server (`recordAudit`) |
| `~/.config/bonzaiwork/build.env` | Bouwinstellingen, op de computer van de bouwer | De bouwer |
| `apps/bonzaiwork/dist-electron/build-config.json` | Wat de build inbakt, met `suggestedConnections` | `scripts/build-electron-entry.mjs` |
| `localStorage`, `bonzaiwork.demo.v8.<vol of leeg>.<user of workspace>` | De demo, met `connections` per project | `demo/index.ts` |

**`runtime.sqlite`.** Het bestand staat naast het configuratiebestand van de server; `OPENWORK_RUNTIME_DB` geeft een
ander pad (`server/runtime-db.ts` › `runtimeDbPath`). De tabel (`server/workspace-kv-store.ts`):

| Kolom | Type | Inhoud |
|---|---|---|
| `workspace_id` | `TEXT`, sleutel | Het id van het project |
| `config_json` | `TEXT` | JSON; `mcp` is een object van naam naar instelling |
| `updated_at` | `INTEGER` | Tijd van de laatste wijziging |

```json
{
  "mcp": {
    "wiki": { "type": "remote", "url": "https://mcp.example.test/wiki/mcp", "enabled": true },
    "bestanden": { "type": "local", "command": ["npx", "-y", "voorbeeld-server"], "enabled": true }
  }
}
```

| Veld | Soort | Type | Door de app gezet | Wat de server aan de engine geeft |
|---|---|---|---|---|
| `type` | beide | `"remote"` of `"local"` | ja | `type` |
| `url` | online | tekst | ja | `url` |
| `headers` | online | object van tekst | nee, wel bewaard | `headers` |
| `oauth` | online | `false`, of `{ clientId?, clientSecret?, scope? }` | nee, wel bewaard | `oauth` met `client_id`, `client_secret`, `scope` |
| `command` | programma | lijst van tekst | ja | `command` |
| `environment` | programma | object van tekst | nee, wel bewaard | `environment` |
| `cwd` | programma | tekst | nee, wel bewaard | `cwd` |
| `enabled` | beide | boolean; ontbreekt = aan | ja | niets: bij `false` registreert de server de connectie niet |
| `timeout`, `codemode` | beide | getal, boolean | nee, wel bewaard | `timeout` (voor starten, catalogus en uitvoeren), `codemode` |

De omzetting staat in `mapRuntimeMcpToV2` (`server/engine-v2-preview.ts`). Een onbruikbare instelling levert niets op en
wordt dus niet geregistreerd.

**`build-config.json`**, alleen het deel van dit onderwerp:

```json
{ "suggestedConnections": [ { "name": "wiki", "label": "Wiki", "url": "https://mcp.example.test/wiki/mcp" } ] }
```

Zonder lijst staat er een lege lijst. Een ouder bestand zonder het veld betekent: geen voorstellen.

## 6. Levensloop

### 6.1 De start

1. `desktop-main/main.ts` leest `build-config.json` (`readBakedSettings`) en zet een niet-lege lijst als JSON in
   `BONZAIWORK_SUGGESTED_CONNECTIONS`. Een variabele die al een niet-lege waarde heeft, blijft (voor ontwikkeling).
2. De server laadt de hooks. `createConnectionsHooks` (`conn/src/hooks.ts`) leest de variabele één keer met
   `readSuggestions`. Bij `start` logt hij als waarschuwing "Suggested connections: some entries were ignored" met
   `{ ignored: <aantal> }`, als er iets wegviel.
3. Bij de start van de engine opent de server alleen de map van de actieve werkruimte (`warmActiveWorkspace`, en alleen
   als de v2-engine de sessies bedient). Elke andere map wordt geopend bij het eerste verzoek via de engine-proxy
   (`/workspace/:id/opencode2/…`), ook als de app alleen de stand ophaalt. `warmWorkspace` start dan op de achtergrond
   `syncWorkspaceMcp`, dat de connecties van dat project registreert; een map die al bekend is, slaat het over,
   ook als een ander project haar opende (§6.7).
   Bij een bericht in een chat opent `prepareExecution` (`server/server.ts`) zo ook de map waarin die chat draait.
   `GET /workspace/:id/mcp` opent geen map. Zonder draaiende engine gebeurt er niets.
4. De app maakt de live-backend (`createLiveBackend`). Die vraagt, tegelijk met de andere capabilities,
   `GET /bonzaiwork/connections/capabilities`. Elke fout geeft `{ on: false, suggestions: [] }`.
5. `suggestedConnections` in `live/read.ts` laat regels zonder naam, label of adres weg. `setSuggestedServiceLabels` zet
   de labels klaar. Daarna leest de app de lijst niet opnieuw.

### 6.2 De lijst lezen

1. `config.connections` vraagt tegelijk `GET /workspace/:id/mcp` (de server) en `GET …/opencode2/api/mcp` (de engine).
2. Mislukt het eerste, dan mislukt de lijst. Mislukt het tweede, dan telt dat als "geen stand bekend" en toont alles wat
   aan staat "Connecting…".
   Een engine die nog start, is geen mislukking. `request` (`live/http.ts`) leest een `503` met
   `engine_v2_preview_not_running` of `starting` (`STARTING_CODES`) als "nog niets gedaan": het wacht op
   `engineReady()` en probeert het hoogstens twee keer opnieuw. `Promise.all` houdt de hele lijst zolang op (`FR-064`).
   Heeft `waitForEngine` het opgegeven, dan weigert `engineReady()` meteen (`engineFailure`) tot `retryEngine()`, en
   komt de lijst zonder stand.
3. Per regel van de server:
   - geen naam of de naam `openwork-cloud`: overslaan;
   - online als `type` `remote` is of er een `url` is, anders een programma;
   - aan, tenzij `enabled` `false` is;
   - het doel is het adres, of de opdracht als tekst (`commandText`: een deel met witruimte krijgt dubbele
     aanhalingstekens; aanhalingstekens in een deel worden niet ontsnapt, `BG-23`);
   - de stand uit `connectionStatus` (§7.4), de fouttekst alleen bij `failed`;
   - het bereik `global` als `source` `config.global` is, anders `project`.
4. De server voegt samen in deze volgorde (`listMcpFromRuntimeSnapshot`): globaal (zonder namen die ook in het bestand van
   het project staan), project (zonder namen die ook in de runtime-opslag staan), runtime-opslag. Een naam die globaal én
   in de runtime-opslag staat, komt dus twee keer (`RG-06`). De app gebruikt de naam als React-sleutel, dus die is dan
   dubbel (afgeleid).

### 6.3 Toevoegen

1. `ConnectionDialog` toont `capabilities.suggestedConnections` zonder de namen uit `taken` (de namen van de lijst). Is er
   niets over, dan het formulier. Is de lijst nog niet geladen, dan is `taken` leeg en staan alle voorstellen er
   (afgeleid).
2. Een klik op een voorstel roept `submit` aan met `{ kind: "remote", url }`. Het formulier controleert eerst de naam
   (`NAME_PATTERN`) en of het doel niet leeg is, en haalt witruimte rond het doel weg.
3. `addConnection` maakt `{ type: "remote", url, enabled: true }` of `{ type: "local", command, enabled: true }` en
   stuurt `POST /workspace/:id/mcp`. `commandParts` splitst de opdracht met `/"[^"]*"|\S+/g` en haalt van elk deel een
   aanhalingsteken aan het begin en aan het eind weg. Staat het aanhalingsteken niet vooraan, dan wint `\S+`:
   `--map="a b"` wordt `--map="a` en `b`. Een getypt `""` geeft een leeg deel, dat de server weigert (`RG-10`).
4. De server: controle op schrijven, rol, naam en goedkeuring; `addMcp` (controle van de instelling, dan bewaren in één
   geordende schrijfactie; een bestaande naam wordt vervangen, actie `updated`); een poging op de v1-engine waarvan de
   fout genegeerd wordt; het auditlog; `settleWorkspaceMcp`; een herlaadgebeurtenis; de nieuwe lijst terug.
5. `settleWorkspaceMcp` registreert de connectie en wacht op haar hulpmiddelen. Lukt dat wachten niet, dan `503
   mcp_tools_not_ready`, ná het bewaren. `connectionChange` in de app slikt precies die code in (`FR-023`). Bij die `503`
   komt er geen herlaadgebeurtenis, want die volgt pas na het wachten. Draait de v2-engine niet, of bedient ze de sessies
   niet, dan keert `settleWorkspaceMcp` meteen terug: de bewaarde instelling is dan de hele wijziging, en de engine
   krijgt haar als de map opent.
6. De app maakt de querysleutel van dit project ongeldig, toont "Connection added" en sluit het venster. Bij een andere
   fout blijft het venster open met de zin uit `errorText`.

### 6.4 Bewerken

1. `updateConnection` leest `GET /workspace/:id/mcp` en zoekt de eerste regel met die naam. Niet gevonden:
   `not_found` (404). Bij een dubbele naam (`RG-06`) is dat de globale regel, terwijl "Edit" op de rij van de
   runtime-opslag staat. De app bewaart dan een samenvoeging op basis van de globale regel, en wat de eigen connectie aan
   verborgen instellingen had, gaat verloren (`BG-22`, afgeleid).
2. Zelfde soort: alle bestaande velden blijven, met een nieuw `url` of `command`. Andere soort: de velden uit
   `KIND_FIELDS` (`url`, `headers`, `oauth`, `command`, `environment`) vervallen. `cwd` staat daar niet in en blijft dus
   staan bij een online dienst, waar het niets doet (afgeleid).
3. Dezelfde `POST` als bij toevoegen. De server haalt bij een gewijzigde instelling eerst de oude registratie weg en
   registreert dan opnieuw, zodat een mislukte vervanging geen oude toegang laat staan.

Tussen lezen en schrijven zit geen vergrendeling: een wijziging van elders in die tijd gaat verloren (afgeleid).
Schakelen heeft hetzelfde gat, aan de kant van de server (§6.5).

### 6.5 Schakelen, opnieuw proberen, verwijderen

- **Schakelaar.** `POST …/mcp/:name/enabled`. De server wijzigt alleen een regel in de runtime-opslag; voor een andere
  regel `404 mcp_not_found` (`BG-02`). Uit: de connectie is niet meer gewenst en `reconcileWorkspaceMcp` haalt haar met
  `DELETE` bij de engine weg. `setMcpEnabled` leest de lijst vóór de geordende schrijfactie en schrijft daarna de hele
  gelezen lijst terug, anders dan `addMcp` en `removeMcp`, die binnen de schrijfactie lezen. De schakelaar en "Retry"
  hebben in de app geen bezig-stand, dus twee snelle klikken kunnen elkaar raken (`RG-17`, afgeleid).
- **"Retry".** Twee keer dezelfde route, `false` en dan `true`, daarna de lijst opnieuw en "Started again". Mislukt de
  tweede, dan blijft ze uit, en wordt ook `refresh()` overgeslagen: de rij toont nog de oude stand (`BG-05`). Er is nog
  een valkuil: de server onthoudt een herstart van een mislukte connectie 60 seconden (`attempts`), ook na het weghalen.
  Bij een connectie die langer op "Failed" staat, loopt die tijd bijna altijd, want de controle herstart haar zelf
  ongeveer elke minuut. Valt "Retry" in die tijd, dan haalt de server haar weg en registreert hij haar niet meteen
  opnieuw. De rij blijft dan "Connecting…" tot de volgende controle die buiten de wachttijd valt (`BG-16`, afgeleid).
- **Verwijderen.** Na de bevestiging `DELETE …/mcp/:name`. Alleen als er iets verwijderd is, haalt de server de
  registratie weg. Stond de naam niet in de runtime-opslag, dan antwoordt hij toch `200` met de lijst, en zegt de app
  "Connection deleted" (`BG-02`).
- Fouten lopen via `attempt` (`app/features/settings/shared.tsx`) naar `reportFailure`: de melding boven in de werkplek,
  en een regel in de recente fouten.

### 6.6 Aanmelden

1. `useConnectionSignIn.start` doet niets als er al een aanmelding loopt (`request.current`). Anders maakt het een
   `AbortController` en zet het `active` op `{ name, waiting: false }`: alle aanmeldknoppen uit.
2. `signInMcp` zoekt in `GET /api/integration` de regel met dezelfde `name` én `metadata.source === "mcp"`, en daarin de
   eerste methode met `type: "oauth"`. Ontbreekt iets: `connection_sign_in_unavailable`. De controle op `source` is nodig:
   er kan een gewone provider met dezelfde naam zijn (de test speelt dat na).
3. `POST /api/integration/{id}/connect/oauth` met `{ methodID }`. Dit verzoek krijgt bewust geen afbreeksignaal: het
   antwoord is nodig om de poging later te kunnen opruimen. Geen `attemptID`: `connection_sign_in_failed`.
4. Het adres moet door `openableLink` (alleen `http` en `https`) en `mode` moet `auto` zijn. Anders
   `connection_sign_in_failed`, zonder iets te openen.
5. `openExternal` (`live/desktop.ts`) opent de browser via de desktop-app. Zegt die `ok: false` zonder `pending: true`,
   dan `open_failed`; `ok: false` met `pending: true` telt niet als fout. Daarna
   `onBrowserOpened`: `waiting: true`, en het wachtvenster verschijnt. (Buiten de desktop-app, in ontwikkeling, valt
   `openExternal` terug op `window.open`.)
6. Elke 500 ms `GET …/connect/oauth/{attemptID}`. `complete`: klaar. `expired`: `connection_sign_in_expired`. Iets anders
   dan `pending`: `connection_sign_in_failed`. Mislukt het verzoek zelf (geen netwerk, of langer dan 30.000 ms), dan
   eindigt de lus met die fout; er is geen tweede poging (`FR-035`).
7. Klaar: `refresh()`. De lijst toont `pending` en ververst elke seconde tot de dienst verbonden is.
8. **Opruimen.** Eindigt de lus zonder `complete`, `expired` of `failed`, dan `DELETE` op de poging, hoogstens 3.000 ms, en
   een fout daarbij telt niet: een trage engine mag de echte fout niet verbergen.
9. **Afbreken.** "Cancel", het wachtvenster sluiten, het verdwijnen van de sectie of een andere `scope` roept `abort()`
   aan. Een afgebroken aanmelding geeft geen fout. Een andere fout komt bij de rij te staan (`error` met `scope`,
   `name`, `message`) en in de recente fouten als `failure: <zin>`.

### 6.7 Op de achtergrond

`reconcileWorkspaceMcp` vergelijkt per map wat gewenst is met wat geregistreerd is en met de echte stand:

| Toestand | Wat de server doet |
|---|---|
| Geregistreerd, niet meer gewenst | `DELETE /api/experimental/mcp/:name` |
| Instelling veranderd | weghalen, dan opnieuw registreren |
| Gewenst en niet geregistreerd, of door de engine vergeten | `PUT /api/experimental/mcp/:name` met `{ config }` |
| `failed` of `disabled` | `POST /api/experimental/mcp/:name/connect`; een gelijke `PUT` zou de engine negeren |
| `needs_auth` | niets, behalve als er uitdrukkelijk om herverbinden gevraagd is |
| `connected`, of nog bezig | niets |

Registreren en herstarten slaat hij over als er voor dezelfde instelling minder dan 60 seconden geleden een mislukte
registratie of een herstart was. Een `204` op `PUT` zegt alleen dat de engine de instelling aannam, niet dat er
verbinding is. Per map loopt er één ronde tegelijk; wat er intussen bijkomt, deelt één volgende ronde. De ronde start
bij het openen van een map (§6.1, stap 3), bij elke schrijfactie in de runtime-opslag en elke 60 seconden. Stopt de
engine, dan vergeet de server wat hij geregistreerd had.

De server houdt per map één ingang met één project bij (`mcpLocations`, met `workspaceId`). `syncWorkspaceMcp` zet dat
project op dat van de laatste aanroeper; `warmWorkspace` doet niets als de map al bekend is. Delen chats van
verschillende projecten een map (de root van My agent, achter `bonzaiworkRootChats`), dan gelden daar de connecties van
één van die projecten, of die van My agent, waarvan de root de eigen map is (`BG-24`, afgeleid):

- wie de root na een start van de engine het eerst opent, bepaalt de lijst;
- een connectie wijzigen of opnieuw verbinden werkt altijd op de eigen map van het project (`workspace.path`). Bij een
  project is dat de projectmap; alleen bij My agent is het de root, die daarna dus bij My agent hoort;
- de controle van elke 60 seconden en een schrijfactie in de runtime-opslag houden het project dat er al stond.

De app vraagt de stand op zonder sessie, dus voor de projectmap. Daarom tonen de instellingen en de chips het verschil
niet.

### 6.8 De build

1. `scripts/package.mjs` en `scripts/build-electron-entry.mjs` roepen `applyBuildEnv` aan. Die leest het bestand met
   bouwinstellingen en vult alleen variabelen aan die nog niet gezet zijn.
2. `build-electron-entry.mjs` leest de lijst met `readSuggestions`. Eén probleem, ook "Only the first 24 suggestions are
   used.", en de build stopt met code 1; elk probleem staat op een eigen regel met `[bonzaiwork]` ervoor.
3. Anders schrijft hij `build-config.json` en meldt hij alleen het aantal voorstellen.

Dit gebeurt vóórdat `dist-electron` gewist wordt, dus een mislukte build laat de vorige uitvoer staan.

## 7. Contracten

### 7.1 Routes van de server

Alle routes hieronder vragen het clienttoken (`Authorization: Bearer <token>`). Ze komen van OpenWork (`server/server.ts`,
`server/mcp.ts`), behalve de laatste.

| Route | Invoer | Uitvoer | Fouten |
|---|---|---|---|
| `GET /workspace/:id/mcp` | – | `{ items, engineSync, managedOAuthState }`. Een item: `name`, `config` (de hele instelling, ook headers), `source` (`config.global`, `config.project` of `config.remote`), `disabledByTools?`, `toolDenies?`, `managedOAuth`. De app gebruikt alleen `name`, `config` en `source`. `config.global` is het configuratiebestand voor alle projecten, `config.project` het configuratiebestand in de projectmap, en `config.remote` de runtime-opslag (dus niet "een online dienst") | – |
| `POST /workspace/:id/mcp` | `{ name, config }`; voegt toe of vervangt | `{ items }` | `400 invalid_mcp_name`, `400 invalid_mcp_config`, `400 invalid_payload` (geen `config`), `409 reserved_mcp_name`, `503 mcp_tools_not_ready` |
| `POST /workspace/:id/mcp/:name/enabled` | `{ enabled }`, alleen een echte boolean | `{ items }` | `400 invalid_payload`, `400 invalid_mcp_name`, `404 mcp_not_found`, `503 mcp_tools_not_ready` |
| `DELETE /workspace/:id/mcp/:name` | – | `{ items }`, ook als er niets te verwijderen was | `503 mcp_tools_not_ready` |
| `DELETE /workspace/:id/mcp/:name/auth` | – | `{ ok: true }` | Meldt af. **BonzaiWork gebruikt haar niet** (`FR-038`) |
| `GET /bonzaiwork/connections/capabilities` | – | `{ personalConnections: boolean, suggestions: [{ name, label, url }] }`, met `cache-control: no-store` | Geen eigen fouten. Antwoordt ook met de vlag uit (`conn/src/hooks.ts`) |

Voor elke wijzigende route geldt daarnaast `403 read_only` (de server mag alleen lezen) en `403 forbidden` (de rol is lager
dan `collaborator`). `requireApproval` vraagt goedkeuring; de desktop-app start de server met `approvalMode: "auto"`
(`apps/desktop/electron/runtime.mjs`), dus de gebruiker ziet die vraag niet.

**Controle van een instelling** (`server/validators.ts`): de naam past op `/^[A-Za-z0-9_-]+$/` en begint niet met `-`.
Gereserveerd, ongeacht hoofdletters: `openwork-cloud` en alles wat begint met `openwork-connect-`, `openwork-direct-` of
`openwork-app-host-connect-` (`server/organization-mcp-names.ts`). Een opdracht is een niet-lege lijst van niet-lege delen.
Een adres heeft geen witruimte eromheen, begint met `http://` of `https://` en is een geldige URL.

### 7.2 Routes van de engine, via de server

De app praat met de engine via `/workspace/:id/opencode2`. De server zet de map van het project erbij.

| Route | Waarvoor | Vorm |
|---|---|---|
| `GET /api/mcp` | De stand | `{ data: [{ name, status: { status, error? } }] }` |
| `GET /api/integration` | De aanmeldmethode zoeken | `{ data: [{ id, name, metadata: { source }, methods: [{ id, type }] }] }` |
| `POST /api/integration/{id}/connect/oauth` | Een poging starten | in: `{ methodID }`; uit: `{ data: { attemptID, url, mode } }` |
| `GET /api/integration/{id}/connect/oauth/{attemptID}` | De poging volgen | `{ data: { status } }`: `pending`, `complete`, `expired`, `failed` |
| `DELETE /api/integration/{id}/connect/oauth/{attemptID}` | De poging opruimen | – |
| Elke wijziging op `/api/mcp` of `/api/experimental/mcp` | Verboden voor de app | `403 engine_mcp_managed` |
| `POST /mcp/{name}/connect` | Eén connectie herverbinden. De server voert dit zelf uit (`reconnectMcp`: `syncWorkspaceMcp` met `reconnect: [name]`), ook binnen de wachttijd en bij `needs_auth`. **BonzaiWork gebruikt haar niet**; ze is er voor de app van OpenWork | uit: `true` |

Draait de engine niet, dan antwoordt de proxy `503` met `{ "error": "engine_v2_preview_not_running" }` (§6.2).

De server zelf gebruikt `PUT`, `DELETE` en `POST …/connect` op `/api/experimental/mcp/:name` (§6.7), en
`POST /api/rpc/<id>/waitForTools` met `{ input: { server } }` om op hulpmiddelen te wachten.

### 7.3 De backend-interface van de app

Uit `app/backend/types.ts`:

```ts
type ConnectionStatus = "connected" | "disabled" | "needs_auth" | "failed" | "pending";
type Connection = {
  name: string;
  kind: "remote" | "local";
  target: string;              // adres of opdracht als tekst
  enabled: boolean;
  status: ConnectionStatus;
  error: string | null;
  scope: "project" | "global" | "personal";
};
type ConnectionTarget = { kind: "remote"; url: string } | { kind: "local"; command: string };
type NewConnectionInput = ConnectionTarget & { name: string };
type SuggestedConnection = { name: string; label: string; url: string };
```

| Methode | Uitvoer | Belofte |
|---|---|---|
| `config.connections(projectId)` | `Connection[]` | Volgorde van de server, zonder `openwork-cloud` |
| `config.addConnection(projectId, input)` | – | Klaar als de connectie bewaard is, niet als ze verbonden is |
| `config.updateConnection(projectId, name, input)` | – | Naam, aan of uit en andere instellingen blijven |
| `config.setConnectionEnabled(projectId, name, enabled)` | – | Als toevoegen: bewaard, niet verbonden |
| `config.removeConnection(projectId, name)` | – | – |
| `config.signInConnection(projectId, name, { signal, onBrowserOpened })` | – | Klaar pas als de dienst de aanmelding bevestigt. `onBrowserOpened` komt hoogstens één keer, niet na afbreken |
| `capabilities.suggestedConnections` | `readonly SuggestedConnection[]` | Vast na de start, in de volgorde van de build |
| `capabilities.personalConnections` | boolean | De vlag van [personal-connections](../personal-connections/spec.md) |

### 7.4 Van de engine naar de stand

`connectionStatus(enabled, live)` in `live/index.ts`, ook gebruikt voor persoonlijke connecties:

| `enabled` | Stand van de engine | `ConnectionStatus` | `CHIP_STATUS` |
|---|---|---|---|
| nee | maakt niet uit | `disabled` | `idle` |
| ja | `connected` | `connected` | `idle` |
| ja | `needs_auth`, `needs_client_registration` | `needs_auth` | `waiting` |
| ja | `failed` | `failed` | `failed` |
| ja | iets anders of onbekend | `pending` | `running` |

### 7.5 Fouten en hun zin

De app zoekt eerst haar eigen zin bij de code (`app/backend/errors.ts` en `app/copy/server.ts`). Kent ze de code niet, dan de
`userMessage` van de server, en anders "The local server refused this request (error N)."

| Code | Zin |
|---|---|
| `connection_sign_in_failed` | "Sign-in didn’t finish. Choose Sign in again to retry." |
| `connection_sign_in_expired` | "Sign-in expired. Choose Sign in again to retry." |
| `connection_sign_in_unavailable` | "This connection doesn’t offer browser sign-in. Check how it’s set up." |
| `open_failed` | "The link did not open in your browser. Try again." |
| `invalid_mcp_name` | "Use lowercase letters, numbers and hyphens in the name." |
| `invalid_mcp_config` | "This connection is not valid. Check the address or command." |
| `mcp_tools_not_ready` | "The connection is saved, but is not ready yet. Try again shortly." Voor connecties nooit te zien: `connectionChange` slikt de code in |
| `not_found` | "This no longer exists. Refresh the list." |
| `read_only` | "This computer is read-only." |
| `forbidden` | "The local server does not allow this." |
| `write_denied` (de goedkeuring is geweigerd) | "The local server did not allow this change." |
| `workspace_not_found` | "This project no longer exists." |
| `unauthorized` | "The local server does not recognize this app. Restart Bonzai." |
| `network` | "The local server is not reachable. Check that Bonzai is still running." |
| `path_exists` **[DEMO]** | "Something with that name already exists." |
| `mcp_not_found`, `reserved_mcp_name` | Geen eigen zin |

### 7.6 De voorstellen

`readSuggestions(raw)` in `conn/src/suggestions.ts` geeft `{ suggestions, problems }` en gooit nooit. De volgorde van de
controle per regel bepaalt welke melding komt:

| Controle | Melding |
|---|---|
| Geen geldige JSON | "BONZAIWORK_SUGGESTED_CONNECTIONS is not valid JSON." |
| Geen lijst | "BONZAIWORK_SUGGESTED_CONNECTIONS must be a JSON list." |
| Geen object | "Suggestion N is not an object." |
| Een ander veld | "Suggestion N has a field other than name, label and url." |
| `readName`: patroon van `policy/personal-connections.ts`, niet `capabilities` of `projects` | "Suggestion N has no valid name." |
| Naam al gebruikt door een eerdere bruikbare regel | "Suggestion N repeats an earlier name." |
| Label na inkorten 1 tot en met 40 tekens (`LABEL_MAX`), geen stuurtekens | "Suggestion N has no label of 1 to 40 characters." |
| `readAddress`: hoogstens 2.048 tekens, geen witruimte, `http(s)`, geldige URL, geen gebruiker of wachtwoord | "Suggestion N has no valid address." |
| `https`, of `http` naar `localhost`, `127.0.0.1` of `[::1]` | "Suggestion N must use https." |
| Meer dan 24 regels (`SUGGESTIONS_MAX`) | "Only the first 24 suggestions are used." |

De eerste 24 regels tellen, ook als er onbruikbare tussen zitten. De meldingen noemen de plaats, nooit de inhoud.

### 7.7 Hulpmiddelen van de AI en gebeurtenissen

BonzaiWork voegt voor dit onderwerp geen eigen hulpmiddelen toe. De hulpmiddelen komen van de dienst; de AI krijgt ze via
de engine. Zo leest de app een aanroep terug (`describeTool`):

| Aanroep in de engine | Wat de app herkent |
|---|---|
| `<naam>_<hulpmiddel>` | De dienst tot de eerste onderstreping, de rest als actie. Daarom mag een naam in het formulier geen onderstreping hebben (afgeleid) |
| `my_<naam>_<hulpmiddel>` | Een persoonlijke connectie: de onderstreping van `my_` telt niet. Een projectconnectie met de naam `my` wordt ook zo gelezen: `my_list_issues` wordt "Used List: issues" (`RG-18`) |
| `drive_…` | De vaste zin "Worked with files in Drive", zonder de actie, met "Drive" als dienst; ook als een projectconnectie `drive` heet |
| `computer_…` | "Worked on your computer", zonder dienst |
| `breinen_…` | Alleen voor de hulpmiddelen van My agent en teamkennis eigen zinnen; een ander hulpmiddel met dit voorvoegsel volgt de eerste rij |
| De ingebouwde hulpmiddelen van OpenWork (`BUILT_IN`, zoals `browser_open` en `openwork_gmail_draft`) | Hun eigen vaste zin |
| Elk ander hulpmiddel met een onderstreping | Wordt als connectie gelezen, volgens de eerste rij |
| `execute` of `openwork_execute` met `{ code }` | Elke `tools.<naam>.<actie>(` of `tools["<naam>"]["<actie>"](` in het script (`TOOL_CALL`), zonder dubbele |
| Hetzelfde, met alleen `search({ query, namespace })` | Opzoeken (`SEARCH_CALL`) |

De vaste voorvoegsels gaan voor op de connecties, maar alleen bij een losse aanroep; in een script telt de naam na
`tools.`. In een script kort `truncate` de actie af op 48 tekens en de zoekvraag op 40; `humanAction` maakt van `_` en
`-` spaties.

**Toestemming.** De actie in een vraag om toestemming is `<naam>_<hulpmiddel>` (gemeten als `my_plain_send`,
`personal-connections M-7`). `readPermission` (`live/engine.ts`) vertaalt haar niet, en `copy.permission.actions` kent
alleen `mcp`. De kaart toont dus `copy.permission.fallbackAction`, "Perform an action" (`BG-19`). BonzaiWork levert via
de hook `enginePermissions` geen regel voor hulpmiddelen van een connectie; zonder regel voert de engine ze uit zonder
te vragen (`FR-063`). In `connections.e2e.ts` slaagt `svc.ping` zonder antwoord, en wacht alleen `my_svc_send`, waarvoor
`e2e/hooks-entry.ts` een regel met `ask` zet.

De server stuurt na een wijziging een herlaadgebeurtenis van de soort `mcp` (`emitReloadEvent`). De app gebruikt die niet
voor deze lijst; ze vraagt de lijst zelf op.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Naam en bestand |
|---|---|---|
| Lijst verversen zolang iets verbindt | 1.000 ms, zonder einde | `refetchInterval` in `ConnectionsSection` (`connections.tsx`); geen constante |
| Aanmelding opvragen | 500 ms, zonder eigen einde | `signInMcp` (`live/engine.ts`); geen constante |
| Poging opruimen | hoogstens 3.000 ms | idem |
| Capabilities lezen | hoogstens 5.000 ms per poging | `createLiveBackend` (`live/index.ts`) |
| Wachten op de engine | elke 1.500 ms vragen; hoogstens 120.000 ms, of 20.000 ms bij een `lastError`; elke vraag hoogstens 10.000 ms | `waitForEngine` (`live/index.ts`); geen constanten |
| Herhalen na `503` van een startende engine | hoogstens 2 keer, na `engineReady()` | `request`, `STARTING_CODES` (`live/http.ts`) |
| Een gewoon verzoek | hoogstens 30.000 ms per poging | `attemptRequest` (`live/http.ts`) |
| Opnieuw proberen van een query | 1 keer, en opnieuw bij terugkeer naar het venster | `app/main.tsx` |
| Versheid van de lijst voor de chips | 60.000 ms | `staleTime` in `AppChips` (`app-chips.tsx`) |
| Controle door de server | elke 60.000 ms | `ENGINE_V2_UPKEEP_WAITS.mcpHealthMs` (`server/engine-v2-preview.ts`) |
| Wachten tussen pogingen voor dezelfde instelling | 60.000 ms | `ENGINE_V2_UPKEEP_WAITS.mcpRetryMs` |
| Registreren of herverbinden bij de engine | hoogstens 30.000 ms | `register`, `restart` in `reconcileWorkspaceMcp` |
| Weghalen bij de engine | hoogstens 15.000 ms | `remove` |
| De stand lezen, door de server | hoogstens 5.000 ms | `readLiveMcpStatus` |
| Wachten op hulpmiddelen na een wijziging | hoogstens 30.000 ms | `settleWorkspaceMcp` |

De grenzen 24, 40 en 2.048 staan in §7.6. Een naam in het formulier en in een voorstel past op
`/^[a-z0-9][a-z0-9-]{0,62}$/`, dus 1 tot en met 63 tekens; de server zelf is ruimer (§7.1). Dat patroon staat op twee
plekken: `NAME_PATTERN` in `app/features/settings/shared.tsx` en `PERSONAL_CONNECTION_NAME_PATTERN` in
`policy/personal-connections.ts`. Van geen van deze waarden is een reden vastgelegd, behalve van het verversen terwijl
iets verbindt (`FR-008`). Bij de 20 seconden van `waitForEngine` zegt een opmerking dat het starten eerst de engine kan
installeren.

De 30 seconden van de app zijn korter dan wat de server in één wijziging kan wachten (registreren en daarna op
hulpmiddelen). Daar komt `RG-05` vandaan.

## 9. De app

### 9.1 Schermen en onderdelen

| Onderdeel | Waar | Wat het doet |
|---|---|---|
| `ConnectionsSection` | Instellingen van een project › "Access", na de mappen (`group-toegang.tsx`) | Kop "Connections", knop "Add connection" (`data-testid="settings-connection-add"`), de rijen, en de vensters |
| Rij | idem | `ServiceMark`, `connectionLabel`, `StatusChip`, de handeling en het menu met "Edit", "Technical details" en "Delete" |
| `ConnectionDialog` | Venster | Titel "Add connection", ook bij het formulier; bij bewerken "<naam> edit". Eén knop per voorstel en "Another service", in een groep met `aria-label` "Choose a service" (niet zichtbaar), of het formulier. "Another service" (`setCustom`) heeft geen weg terug. Bij de lijst met voorstellen geen voetknoppen; bij het formulier "Cancel" en "Add" of "Save", uit zolang het verzoek loopt; de voorstellen staan dan ook uit. Het venster sluit wel met Escape: het verzoek loopt door en meldt zich alleen als het lukt (`RG-19`). De focus begint op de naam, bij bewerken op het doel. Er is geen `<form>`: Enter verstuurt niet. Opslaan zonder wijziging stuurt hetzelfde nog eens en meldt ook "Connection updated" |
| `SignInDialog` | Venster | "Finish signing in to <naam> in your browser", zonder inhoud, met "Cancel" |
| `ConnectionDetails` | Venster | Titel: het label (`connectionLabel`). Rijen: "Name", "Type", "Address" of "Instruction" |
| `ConfirmDialog` | Venster | "<naam> delete?" |
| Rij "Connections" in het overzicht | `overview.tsx` | `connectionsSummary`, een stip bij `needs_auth` of `failed`, een link naar "Access". Alleen buiten de groep "Access" |
| `AppChips` | De balk van de composer (`composer.tsx`, `data-testid="composer-apps"`), dus overal waar `<Composer>` staat: `chat-view.tsx`, `project-home.tsx`, `new-session-page.tsx` en `home-composer.tsx` | De genoemde connecties van het gekozen project, met hun stand |
| Een stap | `describeTool` (`app/lib/tools.ts`), getoond door `message-view.tsx` | "Used <dienst>: <actie>"; `FailedStep` toont "Sign in to <dienst>" als tekst. `<dienst>` is de eerste niet-lege `describeTool(step).service` van de hele beurt, niet die van de mislukte stap (`BG-18`). `stepFixKind` kijkt alleen naar de fouttekst, in de volgorde slot, niet gevonden, toegang, aanmelden, tijd, te groot |
| De soort bij een vraag om toestemming | `interaction-cards.tsx` | "Perform an action" (`copy.permission.fallbackAction`). `copy.permission.actions.mcp`, "Use a connection", wordt voor een hulpmiddel van een connectie niet bereikt (§7.7, `BG-19`) |

### 9.2 Toestanden

| Toestand | Wat er staat |
|---|---|
| Laden, ook zolang de engine start (`FR-064`) | Een skelet; in het overzicht "…"; geen chips |
| Engine opgegeven | De lijst van de server, met "Connecting…" bij alles wat aan staat (`RG-03`) |
| Leeg | "No connections in this project yet"; in het overzicht "None" |
| Lijst mislukt | Dezelfde zin als leeg, want de sectie kijkt alleen naar `isLoading` en `data`; in het overzicht blijft "…" staan (afgeleid; `BG-03`) |
| Verbinden | "Connecting…", met een schakelaar; de lijst ververst |
| Fout bij een handeling | Boven in de werkplek (`reportFailure`) |
| Fout bij aanmelden | Onder het label van de rij (`InlineError`), zolang de stand `needs_auth` is |
| Fout in het venster | Onder het formulier of de lijst, `role="alert"` |
| Alleen lezen | De knoppen van projectconnecties blijven aan; de server weigert (`RG-12`). De groep "From My agent" krijgt `readOnly` wel mee |
| Op slot | Komt voor projectconnecties niet voor |

### 9.3 Namen

| Plek | Functie | Volgorde |
|---|---|---|
| Instellingen, het wachtvenster | `connectionLabel` (`connections.tsx`) | label uit de build → `KNOWN_LABELS` → `humanize` |
| Stappen | `serviceName` (`app/lib/tools.ts`) | `my_` eraf → label uit de build → de lijst hieronder (ongeacht hoofdletters) → eerste letter hoofdletter |
| Chips | `humanize` (`app/features/settings/shared.tsx`) | alleen de naam: streepjes worden spaties, eerste letter hoofdletter |

- `KNOWN_LABELS`: `notion` Notion, `linear` Linear, `github` GitHub, `atlassian` "Jira and Confluence", `hubspot` HubSpot,
  `google-drive` Google Drive, `mailchimp` Mailchimp, `exact-online` Exact Online, `gmail` Gmail.
- De lijst in `serviceName`: `github` GitHub, `gitlab` GitLab, `linear` Linear, `notion` Notion, `google` Google, `gmail`
  Gmail, `gdrive`, `drive` en `google-drive` Google Drive, `calendar` Agenda, `jira` Jira, `hubspot` HubSpot, `exact` Exact
  Online, `stripe` Stripe, `figma` Figma, `sentry` Sentry, `supabase` Supabase, `microsoft`, `ms365` en `m365` Microsoft
  365, `outlook` Outlook, `teams` Teams, `sharepoint` SharePoint.

### 9.4 De herkenning voor de chips

`namedConnections(text, connections)` in `app/features/chat/session-model.ts`:

1. de vraag in kleine letters, gesplitst op alles wat geen letter, cijfer, `_` of `-` is;
2. per connectie de hele naam, plus de delen (gesplitst op witruimte, `.`, `_` en `-`) van minstens vier letters die niet
   in `GENERIC_PARTS` staan: google, microsoft, online, cloud, server, service, local, files, remote;
3. een connectie telt mee als één van die woorden als heel woord in de vraag staat. De volgorde is die van het project.

De chip zoekt op de technische naam, niet op het label. Een dienst met een label dat anders is dan de naam, wordt dus niet
aan dat label herkend (afgeleid).

### 9.5 Capabilities en data

- Projectconnecties hebben geen capability. `suggestedConnections` bepaalt alleen wat het venster aanbiedt,
  `personalConnections` alleen of de groep "From My agent" er is.
- Querysleutel: `keys.connections(projectId)` = `["config", projectId, "connections"]` (`app/backend/queries.ts`). De
  sectie, het overzicht en de chips delen hem. Een wijziging maakt alleen de sleutel van dat project ongeldig.
- Op het apparaat bewaart de app niets, buiten de demo. De labels en de lopende aanmelding staan in het geheugen.

### 9.6 De demo

| Onderwerp | Live | Demo (`demo/index.ts`, `demo/personal-connections.ts`, `demo/seed.ts`) |
|---|---|---|
| Voorstellen | Uit de build | `DEMO_SUGGESTED_CONNECTIONS`: jira, confluence, github, miro, krea, brand-docs, sharepoint, figma, op `https://mcp.example.test/<naam>/mcp` |
| Toevoegen, bewerken | Zie §6 | 600 ms; online wordt `needs_auth`, een programma `connected` |
| Naam die al bestaat | Vervangt | `409 path_exists` |
| Schakelen | Server en engine | 240 tot 480 ms; weer aan geeft `connected`, ook als er nooit is aangemeld. Een `failed` wordt door "Retry" dus `connected` |
| Aanmelden | De browser | 600 ms, zonder browser; kan worden afgebroken |
| `pending` | Komt voor | Nooit |
| Beginstand | – | Connecties in drie projecten, met `connected`, `needs_auth`, `disabled` en één `failed` programma ("The program stopped right after it started.") |

De demo heeft geen "Failed" bij het toevoegen en geen connecties met `scope: "global"`. `?personalConnections=0` zet de
persoonlijke kant uit.

### 9.7 Gaten in de app

| Gat | Plek | Gevolg (spec) |
|---|---|---|
| Geen foutstaat voor de lijst | `ConnectionsSection`, `overview.tsx` | `BG-03` |
| Schakelaar, "Retry" en "Delete" bij een connectie uit een configuratiebestand | `ConnectionsSection` kijkt alleen bij "Edit" naar `scope`. De app kan een regel uit het projectbestand bovendien niet herkennen: die krijgt ook `scope: "project"` | `BG-02`, `RG-07` |
| `taken` houdt alleen voorstellen tegen, niet het formulier | `ConnectionDialog` | `BG-01` |
| Een leeg doel geeft alleen de naam van het veld | `save` in `ConnectionDialog` | `BG-07` |
| De chip ververst niet terwijl een connectie verbindt | `AppChips` heeft geen `refetchInterval` | `BG-17` |
| De chip gebruikt geen label uit de build | `AppChip` | `BG-08` |
| De drie redenen voor een plus op de chip zijn niet te onderscheiden | `AppChip` | `BG-06` |
| De raad bij een mislukte stap krijgt de dienst van de beurt | `message-view.tsx` | `BG-18` |
| De schakelaar en "Retry" gaan niet op slot terwijl een verzoek loopt | `action` in `ConnectionsSection` | `RG-17` |
| Een mislukte "Retry" leest de lijst niet opnieuw | `action`: `refresh()` staat binnen `attempt`, na de twee aanroepen | `BG-05` |
| Bewerken zoekt alleen op naam, zonder op `source` te letten | `updateConnection` | `BG-22` |
| `commandText` en `commandParts` zijn niet elkaars omgekeerde | `live/index.ts` | `BG-23` |

## 10. Schakelaars en koppelpunten

| Schakelaar of koppelpunt | Wat het doet |
|---|---|
| – | Projectconnecties, chips en voorstellen hebben geen releaseschakelaar |
| `bonzaiworkPersonalConnections` (`DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS`) **[VLAG UIT]** | Alleen de persoonlijke connecties. Zie [releaseschakelaars](../releaseschakelaars/spec.md) |
| `bonzaiworkRootChats` **[VLAG UIT]** | Projectchats draaien in de root van My agent en delen daar één registratie (§6.7, `BG-24`). Zie [project-chat-root](../project-chat-root/plan.md) |
| `BONZAIWORK_SUGGESTED_CONNECTIONS` | De voorstellen: bij de build ingebakken, in ontwikkeling rechtstreeks aan de server te geven |
| `BONZAIWORK_BUILD_ENV` | Het bestand met bouwinstellingen: een pad (moet bestaan), leeg (geen bestand), of niet gezet (`~/.config/bonzaiwork/build.env`, of onder `XDG_CONFIG_HOME`, als het bestaat). De regels ervan staan in [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| `OPENWORK_RUNTIME_DB` | Een ander pad voor `runtime.sqlite` (OpenWork) |
| `OPENWORK_SERVER_HOOKS` | De bundel met hooks. Zonder die bundel zijn er geen voorstellen; projectconnecties blijven werken |
| Hook `routes` | De route voor de capabilities, samengevoegd in `hooks/src/server-hooks.ts` › `createCombinedHooks` |
| Hook `engineMcp` | Alleen persoonlijke connecties. Een eigen instelling van het project met dezelfde naam bij de engine gaat voor |
| Host-methode `syncEngineMcp` | Alleen persoonlijke connecties. Kan ook uitdrukkelijk herverbinden, wat "Retry" van een projectconnectie niet doet |

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Wat afviel | Bron |
|---|---|---|---|
| De voorstellen zijn een instelling van de build | De adressen zijn van het team en de repository is openbaar; een gepubliceerd adres is niet terug te halen | Adressen in de broncode. Een bestand naast de app dat de gebruiker aanpast: de adressen horen bij de installatie, niet bij de persoon | [`voorgestelde-connecties-komen-uit-de-build`](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) (voorlopig) |
| De lijst staat in één bestand buiten de repository | Eén exemplaar voor elke worktree, en `git add -A` kan het niet meenemen | Alles op de opdrachtregel (blijft in de shellgeschiedenis). Een genegeerd bestand in de repository (`git clean -x` wist het, `git add -f` publiceert het alsnog). Ophalen bij de start (die dienst is er niet) | [`bouwinstellingen-in-een-bestand`](../../kennisbank/knowledge/besluiten/platform/bouwinstellingen-in-een-bestand.md) (voorlopig) |
| Eén lezer voor build en server, die nooit een fout gooit | Zo oordelen beide hetzelfde. De build is streng, de server laat weg wat onbruikbaar is | Twee controles naast elkaar. Reden om het zo te doen: `personal-connections/plan.md` §2.8 | `conn/src/suggestions.ts` |
| De voorstellen lopen niet via de vlag voor persoonlijke connecties | Het is de lijst van elke "Add connection", ook in een project | – | `voorgestelde-connecties-komen-uit-de-build` |
| De app leest de lijst via de server | De app leert de instelling pas van de server, zoals de andere capabilities. Een oudere server betekent: geen voorstellen | De lijst in de bundel van de app. Reden niet vastgelegd | Opmerkingen in `live/index.ts` en `service-labels.ts` |
| Aanmelden in de browser van het systeem, met een wachtvenster | Het besluit legt de regel vast, geen reden | Een venster van de app | `ui-v3/V3-9` ([`sessie-acties-op-de-engine`](../../kennisbank/knowledge/besluiten/functies/sessie-acties-op-de-engine.md)) |
| De engine voert de aanmelding uit en bewaart haar | In v2 is een MCP met OAuth een integratie van de engine; die ontvangt het antwoord van de dienst | – | Opmerking bij `signInMcp` |
| "Nog niet klaar" telt als bewaard | De server bewaart eerst en wacht daarna. Een fout zou onwaar zijn; de lijst toont de echte stand | De fout tonen | Opmerking bij `connectionChange` |
| Bij bewerken eerst lezen | De server vervangt de hele regel; headers, omgeving en aan of uit zouden wegvallen | Alleen sturen wat het formulier kent | Opmerking bij `updateConnection` |
| "Retry" is uit en weer aan | Reden niet vastgelegd. De proxy heeft wel een route om te herverbinden (§7.2); de app gebruikt die niet | – | `code` |
| Eén handeling per rij, die de stand vraagt | `DESIGN.md` `C3`, `C6`, `P3`: techniek onder "Technical details", een fout met haar oplossing | Alle knoppen naast elkaar | Opmerking bij `ConnectionsSection` |
| Initialen in plaats van een pictogram | Nooit een algemeen pictogram voor een bedrijf, tot de logo's er zijn | Een algemeen pictogram | `DESIGN.md` `V5`, opmerking bij `ServiceMark` |
| De chip kijkt alleen, en leidt naar de instellingen | Volgens `ui-v3.md` kan de engine een connectie niet per bericht uitzetten; zie rij V11 in §12 | Klikken om uit te zetten voor deze vraag, zoals het ontwerp `McpChip` toont | `ui-v3.md`, de app-chips |
| Chips op de balk | Typen mag het invoerveld niet verschuiven | Chips in of boven het veld | `ui-v3/V3-13` |
| Algemene woorden geven geen chip | "google" of "online" noemt een maker of een soort, niet de dienst | Elk deel van de naam laten tellen | Opmerking bij `GENERIC_PARTS` |
| Vensters en aanmelding gedeeld met persoonlijke connecties | Reden niet vastgelegd (afgeleid: één gedrag voor beide lijsten). Het plan eist dat een projectconnectie zich daarbij gedraagt als voorheen | – | `personal-connections/plan.md` §2.7 |

## 12. Verschillen tussen documentatie en code

| # | Document | Wat de code doet |
|---|---|---|
| V1 | `frontend-contract.md` §5.5: de catalogus van connecties is nog te bouwen | De voorstellen uit de build zijn er (`K1`) |
| V2 | `design-system/components/McpChip/README.md`: klikken om te schakelen, rechtstreeks naar de aanmeldpagina, een popover | Een link naar "Access" of niets (`K2`) |
| V3 | `ui-v3.md`, bij de app-chips: de app kan een aanmelding nog niet zelf starten | Vanuit de instellingen wel (`K3`) |
| V4 | `ui-ux-overhaul.md` en de regel `V5` van `DESIGN.md`: logo's | Initialen (`K4`) |
| V5 | Opmerking bij `ConnectionsSection`: een connectie voor alle projecten verandert niet vanuit één project | Alleen "Edit" ontbreekt (`K5`) |
| V6 | Dezelfde opmerking noemt "Technische details" en "Aanpassen"; `connectionsSummary` noemt een Nederlandse samenvatting; `attempt` noemt een toast voor fouten | De teksten zijn Engels, en een fout is een melding boven in de werkplek |
| V7 | `conn/src/suggestions.ts` en `app/lib/service-labels.ts` noemen `AC-9` | Het geval heet `AC-19` (`K7`) |
| V8 | Vervallen: `personal-connections/spec.md` is op 25 december 2026 bijgewerkt (`K6`) | – |
| V9 | Vervallen: `personal-connections/release-switch.md` noemt `suggestions` nu ook in het antwoord van de capabilities | – |
| V10 | `server/opencode-plugins/openwork-mcp-readiness-v2.ts` werkt alleen op engine `2.0.26` | `constants.json` zet `2.2.6` vast (`BG-15`) |
| V11 | `ui-v3.md`: een connectie uitzetten voor één vraag kan niet | `personal-connections M-6` mat op `2.2.6` dat `PATCH /api/session/{id}` met `permissions: [{ action, resource: "*", effect: "deny" }]` een hulpmiddel weigert vanaf de volgende beurt van die sessie, andere sessies met rust laat en weer op te heffen is. Niet gebouwd (`K10`, `OV-06`) |
| V12 | `frontend-contract.md`: gebruikte skills en connecties in een sessie zijn af te leiden | `usedCapabilities` in `app/lib/tools.ts` doet dat, maar geen scherm gebruikt haar |
| V13 | `copy.ts` (`envHint`) noemt "tokens for connections" als voorbeeld van een persoonlijke variabele | Zo'n variabele bereikt een lokale connectie niet (`BG-12`) |

## 13. Tests en metingen

De tests zijn voor deze specificatie niet opnieuw gedraaid. Bij het onderzoek is wel `build-env.test.mjs` geprobeerd: 10
van de 11 gevallen slaagden; het elfde kon `@bonzaiwork/policy` niet vinden, omdat de afhankelijkheden niet geïnstalleerd
waren. Dat zegt niets over de code. De uitslagen van 18 en 19 december 2026 staan in
[personal-connections/plan.md](../personal-connections/plan.md) §9.1.

### 13.1 Wat elk bestand bewijst

| Bestand | Bewijst | Draaien |
|---|---|---|
| `app/features/settings/connections.test.tsx` | Tegen een nagemaakte server en engine: de browser opent één keer, ook na een dubbele klik; "Connected" pas na bevestiging; nooit de afmeldroute; annuleren verwijdert alleen de poging en geeft geen fout; een browser die niet opent geeft een fout bij de rij, zonder terugval in de app; een `file:`-adres bereikt de shell niet; na verlopen kan het opnieuw | `pnpm --filter @bonzaiwork/app test` |
| `app/features/settings/personal-connections.test.tsx` | In de demo: de voorstellen in volgorde, met "Another service" als laatste; één klik met het vaste adres; niet nog eens aangeboden; het formulier als er niets is; dezelfde lijst in een project; oude namen blijven. En: geen code van chat, composer of shell kent persoonlijke connecties | idem |
| `live/personal-connections.test.ts` | De capabilities met de vlag aan en uit; onvolledige regels vallen weg; een andere vorm dan een lijst is geen voorstel; de labels worden klaargezet | idem |
| `app/lib/tools.test.ts` | De zinnen bij scripts met één of meer aanroepen en bij zoeken; `my_` komt niet in beeld | idem |
| `app/lib/tools.outcome.test.ts` | "401 Unauthorized" bij een stap geeft de oplossing "aanmelden" | idem |
| `app/features/chat/session-model.test.ts` | `namedConnections`: hele woorden, delen van een naam, algemene woorden geven niets | idem |
| `app/lib/router.test.ts` | Het oude adres opent de groep "Access" | idem |
| `app/copy.test.ts` | Geen tekst van de app noemt MCP, workspace of de leverancier | idem |
| `live/http.test.ts` | Een bekende code (`mcp_tools_not_ready`) krijgt de zin van de app; een onbekende code geeft nooit de Engelse zin van de server; een verzoek wacht terwijl de engine start en antwoordt daarna | idem |
| `conn/test/suggestions.test.ts` | Elke regel van §7.6, en dat een melding nooit inhoud noemt | `pnpm --filter @bonzaiwork/connections test` |
| `conn/test/validate.test.ts` | Namen en adressen | idem |
| `conn/test/hooks.test.ts` | De voorstellen komen mee met de vlag aan en uit; alleen het aantal in het log; een voorstel is geen connectie tot het is toegevoegd | idem |
| `packages/bonzaiwork-policy/test/personal-connections.test.ts` | De regel voor namen in `policy/personal-connections.ts`, die ook voor de voorstellen geldt (§7.6): 1 en 63 tekens mogen; leeg, 64 tekens, een hoofdletter, een spatie, een schuine streep, een koppelteken vooraan, `capabilities` en `projects` niet. Een naam volgens die regel begint nooit met `my_`, zodat een projectconnectie uit de app die van een persoonlijke niet kan krijgen. Dat geldt voor het formulier zolang `NAME_PATTERN` hetzelfde patroon heeft (§8); de test leest `NAME_PATTERN` zelf niet. Het omzetten van `notion` naar `my_notion` en terug hoort bij [personal-connections](../personal-connections/plan.md) | `pnpm --filter @bonzaiwork/policy test` |
| `hooks/test/server-hooks.test.ts` | De vlag staat standaard uit, en de route staat in de samengevoegde bundel | `pnpm --filter @bonzaiwork/server-hooks test` |
| `conn/e2e/connections.e2e.ts` | Met de echte server en engine: het bruikbare voorstel komt mee en het onbruikbare lekt niet; een projectconnectie `svc` naast `my_svc` wordt door de AI gebruikt, staat alleen in haar project en blijft werken met de vlag uit. De test telt `mcp_tools_not_ready` als bewaard | `pnpm --filter @bonzaiwork/connections e2e` (haalt de eerste keer de engine op) |
| `scripts/build-env.test.mjs` | Het bestand met bouwinstellingen; het voorbeeld bevat een goede lijst en alleen verzonnen adressen | `node --test apps/bonzaiwork/scripts/build-env.test.mjs` |
| `servertest/engine-v2-mcp-reconciliation.test.ts`, `engine-v2-mcp-mapping.test.ts`, `downstream-engine-mcp.test.ts`, `opencode-v2-mcp-readiness.test.ts` | De kant van OpenWork: vervangen, omzetten van een instelling, een eigen instelling gaat voor, wachten op hulpmiddelen | `cd apps/server && bun test test/<bestand>` |

`.github/workflows/bonzaiwork.yml` draait typecheck, test en e2e van `@bonzaiwork/connections`, en typecheck en test van `@bonzaiwork/policy`.

### 13.2 Metingen

De feiten over de engine (`M-1` tot en met `M-7` in de specificatie van persoonlijke connecties) zijn gemeten op `2.2.6`
met `scripts/bonzaiwork/spikes/connections/engine-probe.mjs` (in de hoofdmap van de repository) en nagemaakte diensten.
Voor dit onderwerp tellen: registratie per map, uitzetten geldt vanaf de volgende beurt, en een aanmelding hoort bij
naam en adres en overleeft het weghalen.

### 13.3 Niet getoetst

- Toevoegen, bewerken, schakelen en verwijderen via de live-backend, ook het behoud van headers en het inslikken van
  `mcp_tools_not_ready` (`SC-02`, `SC-03`).
- Het formulier (naam, leeg doel, wisselen van soort), "Retry", "Technical details" en het bevestigen van verwijderen.
- De component `AppChips` en de samenvatting `connectionsSummary`.
- `commandParts` en `commandText`, heen en terug, en twee wijzigingen tegelijk (`BG-23`, `RG-17`).
- De naam van de dienst in de raad bij een mislukte stap (`BG-18`), en de soort op de kaart die toestemming vraagt
  (`BG-19`).
- Connecties uit een configuratiebestand, een dubbele naam, en een lijst die niet op te halen is.
- Welke connecties een chat in de root van My agent heeft als meer projecten die map delen (`BG-24`).
- Een echte dienst, een verpakte app met een echte lijst, en elk platform apart (`SC-05`, `SC-06`, `SC-08`).

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `app/features/settings/connections.tsx` | `ConnectionsSection`, `ConnectionDialog`, `useConnectionSignIn`, `SignInDialog`, `ConnectionDetails`, `ServiceMark`, `connectionLabel`, `KNOWN_LABELS`, `CHIP_STATUS`, `connectionsSummary` |
| `app/features/settings/connections.test.tsx` | Het aanmelden |
| `app/features/settings/personal-connections.tsx`, `personal-connections.test.tsx` | De persoonlijke kant; de tests van de voorstellen staan hier |
| `app/features/settings/group-toegang.tsx` | De plek in "Access" |
| `app/features/settings/overview.tsx` | De rij in het overzicht |
| `app/features/settings/shared.tsx` | `NAME_PATTERN`, `humanize`, `attempt` |
| `app/features/chat/app-chips.tsx`, `composer.tsx` | De chips en hun plek |
| `app/features/chat/session-model.ts`, `session-model.test.ts` | `namedConnections`, `GENERIC_PARTS` |
| `app/features/chat/message-view.tsx` | De stap en `FailedStep` |
| `app/features/chat/worked-trace.tsx`, `queue-tray.tsx`, `announce.ts` | Tonen de zin van een stap of spreken haar uit |
| `app/features/chat/interaction-cards.tsx` | De kaart die toestemming vraagt, met de soort |
| `app/features/chat/chat-view.tsx`, `project-home.tsx`, `app/features/sessions/new-session-page.tsx`, `app/features/home/home-composer.tsx` | De vier plekken met een composer, en dus met chips |
| `app/lib/service-labels.ts` | De labels uit de build |
| `app/lib/tools.ts`, `tools.test.ts`, `tools.outcome.test.ts` | `describeTool`, `serviceName`, `describeConnectionCode`, `stepFixKind` |
| `app/lib/router.ts`, `router.test.ts` | `settingsGroupOf`: het oude adres |
| `app/lib/recent-errors.ts` | `recordError` |
| `app/lib/errors.ts` | `errorText`: de zin van een fout in het venster en bij de rij |
| `app/main.tsx` | De instellingen van de queries (opnieuw proberen) |
| `app/components/ui/failure.tsx` | `reportFailure` |
| `app/components/ui/chip.tsx` | `StatusChip`: de stand als teken met woord |
| `app/copy.test.ts` | Geen MCP in de teksten |
| `app/copy.ts`, `app/copy/server.ts`, `app/copy/session.ts`, `app/copy/tools.ts` | De teksten: `settings.connections`, `settings.connectionsSummary`, de fouten, `apps`, de zinnen bij stappen |
| `app/backend/types.ts` | De typen en methoden van §7.3 |
| `app/backend/queries.ts` | `keys.connections` |
| `app/backend/errors.ts` | De zinnen van het aanmelden bij hun code |
| `live/index.ts` | `config.*`, `connectionStatus`, `connectionChange`, `commandParts`, `commandText`, `KIND_FIELDS`, de capabilities |
| `live/engine.ts` | `mcpStatus`, `signInMcp` |
| `live/read.ts` | `suggestedConnections` |
| `live/http.ts`, `live/http.test.ts`, `live/desktop.ts` | `request`, het wachten op een startende engine en de foutzin; `openExternal` |
| `live/personal-connections.test.ts` | De capabilities en voorstellen |
| `demo/index.ts`, `demo/personal-connections.ts`, `demo/seed.ts`, `demo/replies.ts` | De demo: methoden, voorstellen, beginstand, een antwoord dat een connectie gebruikt |
| `conn/src/suggestions.ts`, `conn/test/suggestions.test.ts` | `readSuggestions` |
| `conn/src/validate.ts`, `conn/test/validate.test.ts` | `readName`, `readAddress` |
| `conn/src/hooks.ts`, `conn/test/hooks.test.ts` | De route voor de capabilities; de rest is persoonlijk |
| `conn/src/index.ts`, `conn/package.json`, `conn/tsconfig.json` | Het pakket `@bonzaiwork/connections` |
| `conn/src/store.ts`, `conn/test/store.test.ts` | Alleen persoonlijke connecties |
| `conn/e2e/connections.e2e.ts`, `conn/e2e/hooks-entry.ts` | De test met de echte server en engine |
| `policy/personal-connections.ts`, `packages/bonzaiwork-policy/test/personal-connections.test.ts` | De regel voor namen en `my_` |
| `packages/bonzaiwork-today/src/link.ts` | `openableLink` |
| `hooks/src/server-hooks.ts`, `hooks/test/server-hooks.test.ts` | De hooks samengevoegd |
| `apps/bonzaiwork/build.env.example` | Het voorbeeld van de bouwinstellingen |
| `docs/bonzaiwork/design-system/components/McpChip/` | Het ontwerp van de chip (`README.md`, `preview.html`; `K2`) |
| `scripts/build-env.mjs`, `scripts/build-env.test.mjs` | `buildEnvPath`, `loadBuildEnv`, `applyBuildEnv` |
| `scripts/build-electron-entry.mjs`, `scripts/package.mjs` | De controle en het inbakken |
| `desktop-main/main.ts` | Van `build-config.json` naar de omgeving van de server |
| `scripts/bonzaiwork/spikes/connections/` (in de hoofdmap) | `engine-probe.mjs`, `synthetic-service.mjs`, `capture-screens.mjs` |
| Upstream: `server/server.ts`, `mcp.ts`, `validators.ts`, `organization-mcp-names.ts`, `runtime-db.ts`, `runtime-opencode-config-store.ts`, `workspace-kv-store.ts`, `engine-v2-preview.ts`, `opencode-v2-mcp-readiness.ts`, `opencode-plugins/openwork-mcp-readiness-v2.ts`; `packages/paths/index.mjs` | Routes, controle, opslag, registratie en de paden van de configuratiebestanden |
| Upstream met een patch: `server/downstream-hooks.ts` | Het aanhaakpunt |

### 14.2 Van eis naar code en test

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001, FR-002 (plek) | `group-toegang.tsx`, `router.ts` (`settingsGroupOf`) | `router.test.ts` (FR-002) |
| FR-003, FR-004 (bronnen) | `server/mcp.ts` (`listMcpFromRuntimeSnapshot`), `live/index.ts` (`connections`) | geen |
| FR-005 tot en met FR-007 (rij, tegel, leeg) | `connections.tsx` (`ConnectionsSection`, `ServiceMark`) | geen eigen test |
| FR-008 (verversen) | `connections.tsx` (`refetchInterval`) | `connections.test.tsx` |
| FR-009 (overzicht) | `connections.tsx` (`connectionsSummary`), `overview.tsx`, `copy.ts` | geen |
| FR-064 (wachten op de engine) | `live/index.ts` (`connections`, `engineReady`, `waitForEngine`), `live/http.ts` (`request`) | `live/http.test.ts` (het wachten van een verzoek; niet de lijst of de tijden) |
| FR-010 tot en met FR-013 (stand en handeling) | `live/index.ts` (`connectionStatus`), `connections.tsx` (`action`, `CHIP_STATUS`) | `connections.test.tsx` (drie van de vijf standen) |
| FR-014 (menu) | `connections.tsx` | geen |
| FR-015 tot en met FR-017 (voorstellen aanbieden) | `connections.tsx` (`ConnectionDialog`) | `personal-connections.test.tsx` |
| FR-018 tot en met FR-022 (formulier) | `connections.tsx`, `shared.tsx` (`NAME_PATTERN`), `live/index.ts` (`addConnection`, `commandParts`), `server/validators.ts` | geen voor een project |
| FR-023 (bewaard telt) | `live/index.ts` (`connectionChange`) | geen in de app; `connections.e2e.ts` gaat er ook van uit |
| FR-024, FR-025 (bewerken) | `live/index.ts` (`updateConnection`, `KIND_FIELDS`) | geen |
| FR-026 (uitzetten) | `server/mcp.ts` (`setMcpEnabled`), `engine-v2-preview.ts` (`reconcileWorkspaceMcp`) | meting `M-2`; `downstream-engine-mcp.test.ts` voor het weghalen |
| FR-027 ("Retry") | `connections.tsx` (`action`) | geen |
| FR-028 (zelf herstellen) | `engine-v2-preview.ts` (`checkMcpHealth`, `ENGINE_V2_UPKEEP_WAITS`) | geen van BonzaiWork |
| FR-029 (verwijderen) | `connections.tsx`, `server/mcp.ts` (`removeMcp`) | geen |
| FR-030 (fout op haar plek) | `shared.tsx` (`attempt`), `failure.tsx` | geen voor connecties |
| FR-031 tot en met FR-036, FR-038 (aanmelden) | `live/engine.ts` (`signInMcp`), `live/desktop.ts`, `connections.tsx` (`useConnectionSignIn`, `SignInDialog`), `link.ts` | `connections.test.tsx` |
| FR-037 (fout bij de rij) | `connections.tsx`, `recent-errors.ts` | `connections.test.tsx` (de rij, niet de recente fouten) |
| FR-039 (niet bewaren) | De engine | metingen `M-4` en `M-5` |
| FR-040 tot en met FR-045 (de lijst van de build) | `suggestions.ts`, `validate.ts`, `build-electron-entry.mjs`, `build-env.mjs`, `main.ts`, `conn/src/hooks.ts`; `policy/personal-connections.ts` (de naam, FR-041) | `suggestions.test.ts`, `hooks.test.ts`, `build-env.test.mjs`, `connections.e2e.ts`; `packages/bonzaiwork-policy/test/personal-connections.test.ts` (de naam). Het stoppen van de build is op 18 en 19 december met de hand nagegaan |
| FR-046, FR-047 (los van de vlag, één keer lezen) | `conn/src/hooks.ts`, `live/index.ts`, `live/read.ts` | `hooks.test.ts`, `live/personal-connections.test.ts` |
| FR-048 (geen echt adres) | `build.env.example`, `demo/personal-connections.ts` | `build-env.test.mjs` (alleen het voorbeeld) |
| FR-049 (oude namen) | `connections.tsx` (`KNOWN_LABELS`) | `personal-connections.test.tsx` |
| FR-050, FR-051 (namen in de instellingen) | `connections.tsx` (`connectionLabel`), `service-labels.ts` | `personal-connections.test.tsx` (deels) |
| FR-052 (namen bij stappen) | `tools.ts` (`serviceName`) | `tools.test.ts` |
| FR-053, FR-054 (herkenning) | `session-model.ts` (`namedConnections`) | `session-model.test.ts` |
| FR-055, FR-056 (de chip) | `app-chips.tsx`, `composer.tsx` | geen |
| FR-057 (geen persoonlijke) | `app-chips.tsx` | `personal-connections.test.tsx` (de bewaker) |
| FR-058, FR-059 (zinnen) | `tools.ts` (`describeTool`, `describeConnectionCode`), `copy/tools.ts` | `tools.test.ts` |
| FR-060 (mislukte stap) | `tools.ts` (`stepFixKind`), `message-view.tsx` (`FailedStep`) | `tools.outcome.test.ts` (de keuze van de oplossing; niet de naam van de dienst) |
| FR-063 (geen regel die eerst vraagt) | Geen regel in `enginePermissions` van `hooks/src/server-hooks.ts`; `interaction-cards.tsx`, `copy.ts` (`permission`) voor de vraag | `connections.e2e.ts` (zonder regel slaagt de aanroep, met `ask` wacht ze) |
| FR-061, FR-062 (verschil) | `conn/src/hooks.ts`, `policy/personal-connections.ts`; de uitzondering in de root: `engine-v2-preview.ts` (`mcpLocations`, `syncWorkspaceMcp`, `warmWorkspace`) | `connections.e2e.ts`, `personal-connections.test.tsx`, `packages/bonzaiwork-policy/test/personal-connections.test.ts` (de namen raken elkaar niet); geen voor de uitzondering (`BG-24`) |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

1. [upstream-fork](../upstream-fork/spec.md): de server en het aanhaakpunt voor hooks.
2. [engine-en-toegang](../engine-en-toegang/spec.md): de engine per map, de proxy `/opencode2` en de regels voor
   toestemming.
3. [projecten](../projecten/spec.md) (een project is een map met een id) en
   [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (de backend-interface en de demo).
4. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) en [instellingen](../instellingen/spec.md) (de groep
   "Access"); voor de chips en stappen [chat](../chat/spec.md).
5. Voor de voorstellen [desktop-en-verpakking](../desktop-en-verpakking/spec.md): bouwinstellingen en `build-config.json`.

[personal-connections](../personal-connections/spec.md) komt erna en hergebruikt de vensters en de aanmelding.

### 15.2 Volgorde

1. De typen en methoden van §7.3, met de demo.
2. De lijst en de standen (§6.2, §7.4), met een test per stand.
3. Toevoegen, bewerken, schakelen en verwijderen in de live-backend. Schrijf hier de tests die nu ontbreken.
4. Aanmelden (§6.6), met de nagemaakte engine uit `connections.test.tsx`.
5. De voorstellen: eerst `readSuggestions`, dan de route, de app, de build en de desktop-start.
6. De namen, de zinnen bij stappen en de chips.

### 15.3 Valkuilen uit de eerste bouw

- **Aanmelden is geen afmelden.** De knop riep eerst `DELETE …/mcp/:name/auth` aan. Die route klinkt als "opnieuw
  aanmelden", maar meldt af. Een aanmelding begint bij `/api/integration` van de engine.
- **Zoek de integratie op naam én op `metadata.source`.** Een provider kan dezelfde naam hebben.
- **Een aanmelding die klaar is, is nog geen verbinding.** Blijf verversen terwijl de stand `pending` is.
- **`503 mcp_tools_not_ready` betekent bewaard.** Wie dit als fout toont, laat de gebruiker het nog eens doen. Met de
  huidige engine komt die code vermoedelijk bij elke wijziging (`BG-15`).
- **`POST …/mcp` vervangt alles.** Lees eerst, voeg samen, stuur dan. Anders zijn headers en omgeving weg.
- **Een dubbele naam wordt niet geweigerd door de server.** De demo verbergt dat. Beslis eerst `OV-01`.
- **De lijst bevat ook wat de app niet beheert.** Een `opencode.json` in een ontvangen map verschijnt gewoon, met bediening
  die niet werkt (`OV-02`). De server zegt in `source` waar een regel vandaan komt; neem `config.project` als aparte bron
  mee in plaats van als `project`.
- **"Retry" via uit en aan loopt tegen de wachttijd van de server aan** (`BG-16`). De server kent wel een uitdrukkelijke
  herverbinding (`syncWorkspaceMcp` met `reconnect`), die de wachttijd overslaat; persoonlijke connecties gebruiken die.
  Voor een projectconnectie is ze te bereiken via `POST …/opencode2/mcp/:name/connect` (§7.2); er is dus geen nieuwe route
  nodig.
- **De proxy staat geen wijziging van MCP toe**, behalve dat herverbinden. Alleen de server registreert.
- **Een map moet geopend zijn voordat haar connecties bestaan.** Zonder het openen uit §6.1 blijft elke rij op
  "Connecting…" staan tot iemand iets wijzigt.
- **Eén map is niet altijd één project.** Met chats in de root van My agent delen projecten een map, en daarmee één
  registratie (`BG-24`). Beslis hoe een chat daar de connecties van haar eigen project krijgt, voordat
  `bonzaiworkRootChats` aan gaat.
- **Lees binnen de schrijfactie.** `setMcpEnabled` doet dat niet (§6.5). Zet ook de handeling van de rij uit zolang het
  verzoek loopt (`RG-17`).
- **Zoek bij bewerken de juiste regel.** Neem de regel met `source` `config.remote`, en anders die met `config.project`
  (`BG-22`).
- **Schrijf `commandParts` en `commandText` als elkaars omgekeerde**, met een test heen en terug (`BG-23`).
- **Neem voor de raad de dienst van de mislukte stap zelf** (`describeTool(step).service`), en noem geen dienst bij een
  stap die geen connectie is (`BG-18`).
- **Toevoegen is geen toestemming vragen, maar ook geen rem.** Zonder regel voert de AI alles uit wat de dienst aanbiedt
  (`BG-20`). Beslis `OV-12` voordat er een dienst bij komt die iets verstuurt.
- **Leeg is iets anders dan mislukt.** Toon een lijst die niet op te halen is als fout.
- **Adressen van het team lekken makkelijk.** Een melding of logregel noemt de plaats of het aantal, nooit de waarde.
  Voorbeelden en tests gebruiken `example.test`.
- **De voorstellen staan in het pakket voor persoonlijke connecties**, maar horen niet bij die vlag. Laat ze niet mee
  uitvallen als dat pakket later komt of uit blijft.
- **Drie functies voor één naam** (§9.3) geven drie namen voor dezelfde dienst. Eén functie is genoeg (`OV-04`).

### 15.4 Wat de tests als aanvaller bewaken

- Een dienst die een `file:`-adres als aanmeldpagina geeft: er opent niets.
- Een voorstel met een gebruikersnaam of wachtwoord in het adres, een extra veld of `http` naar buiten: geweigerd, zonder
  dat de inhoud in een melding of het log komt.
- Een voorstel dat nog niet is toegevoegd: niets bewaard en niets geregistreerd.
- Een bestand met bouwinstellingen dat anderen kunnen lezen, of dat andere namen dan `BONZAIWORK_…` zet: de build stopt en
  noemt geen waarde.
- Een projectconnectie en een persoonlijke met dezelfde naam: ze raken elkaar niet.

Niet bewaakt en wel nodig bij herbouw: een connectie uit een vreemde projectmap, en een opdracht die iets anders doet dan ze
zegt (`BG-11`, `OV-05`).

### 15.5 Wat je niet overneemt

- De route om af te melden als aanmeldknop, en de vijf vaste diensten in de broncode (`CATALOG`, weg sinds `a1f59f9a`).
- De Nederlandse woorden in opmerkingen, en "Agenda" als naam voor `calendar`.
- De Nederlandse auditregels van de demo ("Connectie … toegevoegd").
- `AC-9` als verwijzing naar de voorstellen.
- `usedCapabilities` in `app/lib/tools.ts`: geen scherm gebruikt haar. Een lijst met gebruikte connecties per sessie
  bestaat niet, en een connectie telt niet mee bij "Sources".
- De afwijkingen van de demo in §9.6, tenzij de live-kant ze ook krijgt.
- `KNOWN_LABELS` voor nieuwe diensten: geef een label mee in de build. De oude namen blijven wel nodig (`FR-049`).

## 16. Open werk

| Wat | Verwijst naar |
|---|---|
| Beslissen of een naam die al bestaat geweigerd wordt | `OV-01`, `BG-01` |
| Beslissen wat de app met connecties uit een configuratiebestand doet, en nagaan of de engine ze zelf laadt | `OV-02`, `OV-09`, `BG-02` |
| Tests voor toevoegen, bewerken, schakelen en verwijderen in de live-backend | `SC-02`, `SC-03` |
| "Retry" laten herverbinden in plaats van uit en aan zetten | `BG-05`, `BG-16` |
| Bewerken bij een dubbele naam, en een opdracht met aanhalingstekens, zonder verlies | `BG-22`, `BG-23` |
| De connecties van het eigen project in een chat in de root van My agent | `BG-24` |
| Schakelen zonder een gelijktijdige wijziging te verliezen | `RG-17` |
| De juiste dienst in de raad bij een mislukte stap, en een eigen soort bij een vraag om toestemming | `BG-18`, `BG-19` |
| Beslissen of de AI eerst moet vragen voor hulpmiddelen die iets versturen of wijzigen | `OV-12`, `BG-20` |
| Een foutstaat voor de lijst, en een uitleg als "Connecting…" lang duurt | `BG-03`, `BG-04` |
| De gereedheidsbrug voor engine `2.0.26` nalopen; hoort bij [engine-en-toegang](../engine-en-toegang/spec.md) | `BG-15` |
| Eén naam per dienst, ook op de chip, en de knop bij een eerste aanmelding | `OV-03`, `OV-04` |
| Een waarschuwing bij een lokaal programma | `OV-05`, `BG-11` |
| Aanmelden vanaf de chip, uitzetten per sessie, en logo's | `OV-06`, `K10` |
| De besluiten over de bouwinstelling definitief maken en de lijst voor de eerste release vaststellen | `OV-07` |
| Meten met een echte dienst, een verpakte app met een lijst, en op elk platform | `SC-05`, `SC-06`, `SC-08` |
| Nagaan hoe lang een aanmelding open blijft en wat er gebeurt bij `needs_client_registration` | `OV-10`, `OV-11` |
| Een projectconnectie persoonlijk maken **[VOORSTEL]** | `OV-08` |
