# Feedback sturen: plan zoals gebouwd

Hoe feedback sturen gebouwd is. Wat het doet en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`,
`BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Samengevoegd op 1 november 2026: PR #5 (de functie) en PR #12 (het host-token in plaats van een client-token, voor beide routes). Op 18 december 2026 kreeg de fout bij het openen van GitHub haar plek bovenaan de werkplek (`67bae974`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`feedback.md`](../../feedback.md) (ontwerp, stappen, besluiten B1 tot en met B5), [`frontend-contract.md`](../../frontend-contract.md) (de tweede §7.5) |
| **Architectuur in de kennisbank** | [`architectuur/feedback.md`](../../kennisbank/knowledge/architectuur/feedback.md), [`architectuur/server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `pkg/` | `packages/bonzaiwork-feedback/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `app/` | `apps/bonzaiwork/src/` |
  | `desktop-main/` | `apps/bonzaiwork/desktop-main/` |
  | `scripts/` | `apps/bonzaiwork/scripts/` |
  | `electron/` | `apps/desktop/electron/` (de desktop-app van OpenWork; upstream) |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream, met één aanhaakpunt voor hooks) |

- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken.
- Er zijn voor dit onderwerp geen hulpmiddelen van de AI, dus ook geen namen in de engine.

## 1. Samenvatting

Feedback bestaat uit drie delen:

- **Een pakket op de server**, `@bonzaiwork/feedback` (`pkg/`), met twee routes. `collect` maakt een schermfoto, leest de
  logs, schoont ze op en onthoudt het rapport. `save` schrijft een onthouden rapport naar Downloads.
- **Een bron in de desktop-app**, `ElectronDiagnosticsSource` (`desktop-main/`). Die geeft het pakket het venster, de paden
  van de logs en de map Downloads. Ze wordt via een globaal symbool geregistreerd voordat de server start.
- **Een dialoog in de app**, `FeedbackDialog` (`app/features/feedback/`). Die verzamelt vóórdat ze zichtbaar wordt, laat de
  gebruiker typen en kiezen, laat opslaan, wijst de map aan en opent een vooraf ingevuld formulier op GitHub.

Niets gaat vanuit de app of de server naar GitHub. Het enige wat het apparaat verlaat, is een link die de browser van de
gebruiker opent.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron (`electron` `^43.8.1` in `apps/desktop/package.json`, waaruit de app verpakt wordt; `apps/bonzaiwork/package.json` noemt `^43.7.5`. In het lockbestand staat alleen 43.8.1). `pkg/` gebruikt alleen ingebouwde modules van Node en de standaardtypen `Request` en `Response` |
| App | React met Vite, TanStack Query (`^5.96.2`), Zustand (`^5.0.12`), Base UI (`^1.4.1`), iconen van `lucide-react` |
| Afhankelijkheden | `pkg/` heeft geen runtime-afhankelijkheden, alleen `typescript`, `@types/node` en `bun-types` om te bouwen en testen. `apps/bonzaiwork` en `hooks/` nemen het pakket op als `workspace:*` |
| Opslag | Rapporten in het geheugen van de server. Bestanden alleen in Downloads. Niets in de map van de app, niets in `localStorage` |
| Engine | Niet betrokken. Alleen haar versie staat in het omgevingsblok |
| Buiten | Eén adres: `https://github.com/<repository>/issues/new`, geopend door de browser |
| Testen | `bun test` voor `pkg/`, `vitest` voor de app, en de smoketest van de verpakte app op Linux |
| Platformen | macOS, Windows, Linux. Alleen Linux heeft een test met een echt venster |

## 3. Toets aan de harde eisen

| Eis | Hoe feedback eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Schermfoto, logs en opslaan zitten in de app | Voor het afmaken zijn een browser en een GitHub-account nodig (`BG-01`). Dat volgt uit B2 |
| **E2** Eigen UI | De dialoog staat in `apps/bonzaiwork` en importeert niets uit `apps/app` | – |
| **E3** Upstream blijft mergebaar | Geen upstream-bestand gewijzigd. Twee nieuwe bestanden staan in een map van upstream (`.github/ISSUE_TEMPLATE/`) en in `PATCHES.md` | De bron leest paden van logs die upstream bepaalt. Verandert upstream die, dan ontbreken de logs, zonder fout (`FR-018`) |
| **E4** Alleen LiteLLM | Niet van toepassing: er komt geen model aan te pas | – |
| **E5** Keys nooit in configbestanden | Keys (`sk-…`, `bwk_local_…`) gaan uit de logs voordat iemand ze ziet | Opschonen is een vangrail, geen garantie (`BG-05`) |
| **E6** Geen verkeer naar de OpenWork-cloud | Alleen de lokale server en, via de browser, GitHub | De smoketest controleert het verkeer van de app en de server op `*.openworklabs.com`. Verkeer dat engine v2 zelf maakt, ziet hij niet (`docs/bonzaiwork/README.md`). Voor feedback maakt dat niet uit: de engine is er niet bij betrokken |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Eigen pakket, aangesloten via het bestaande aanhaakpunt (`OPENWORK_SERVER_HOOKS`) en de eigen Electron-entry. Dit pakket had geen nieuwe patch nodig (besluit [`server-hooks-aanhaakpunt`](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md)) | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** Er is geen schakelaar. `feedback.md` §6 beriep zich op de toenmalige regel "never flag additive UI" | De regel is sindsdien omgekeerd (`K10`, `OV-06`) |

## 4. Architectuur

```
App (apps/bonzaiwork)                         Hoofdproces van Electron                        Buiten
─────────────────────                         ────────────────────────                        ──────
gebruikersmenu ─┐                             desktop-main/main.ts
opdrachtenpalet ┴► useUi.setFeedback(true)      └─ registerDiagnosticsSource(…) ─► globalThis[Symbol]
                     │                                                                  ▲
                     ▼                                                                  │ per verzoek opgezocht
              FeedbackDialog                  OpenWork-server + server-hooks.js         │
                 │  backend.feedback.collect ─HTTP, host-token─► collect ───────────────┤
                 │                                 │             ├─ captureWindow()     │
                 │                                 │             ├─ logFiles() → tailFile
                 │                                 │             ├─ redactReport
                 │                                 │             └─ Map met hoogstens 5 rapporten
                 │  backend.feedback.save ────HTTP, host-token─► save ─► <Downloads>/BonzaiWork-feedback-…/
                 │  backend.desktop.revealPath ─brug─► shell.showItemInFolder
                 └─ backend.desktop.openUrl ────brug─► shell.openExternal ──────────────► browser ─► GitHub
recent-errors.ts ─► notes (gaat mee met collect)
```

| Onderdeel | Roept aan | Wordt aangeroepen door |
|---|---|---|
| `registerDiagnosticsSource` (`pkg/src/diagnostics.ts`) | `globalThis` | `desktop-main/main.ts`, naast `registerKeyStore`, vóór het laden van `electron/main.mjs` |
| `createFeedbackRoutes` (`pkg/src/routes.ts`) | de bron, `tailFile`, `redactReport`, `systemSummary` | `createCombinedHooks` (`hooks/src/server-hooks.ts`), dat de routes naast die van de andere pakketten zet |
| `addDownstreamRoutes` (`server/downstream-hooks.ts`) | `route.handle(request, params)` | De server, die eerst het token controleert (`requireHostToken` in `server/server.ts`) |
| `FeedbackDialog` | `backend.feedback`, `backend.desktop`, `backend.settings.versions`, `recentErrors`, `issueUrl` | `AppShell` (`app/features/shell/app-shell.tsx`) |

**Waarom een globaal symbool.** De Electron-entry (`main.mjs`) en de hooks (`server-hooks.js`) zijn twee aparte bundels
(`scripts/build-electron-entry.mjs`). Ze draaien in hetzelfde proces, maar hebben elk hun eigen kopie van `pkg/`. Een gewone
variabele in een module is dan niet gedeeld; `Symbol.for("bonzaiwork.diagnosticsSource")` op `globalThis` wel (afgeleid; de
opmerking in de code zegt alleen "like the KeyStore").

**Een fout melden**

```mermaid
sequenceDiagram
  participant G as Gebruiker
  participant A as App
  participant S as Server
  participant D as Desktop-app
  participant B as Browser
  G->>A: Send feedback
  A->>S: POST /bonzaiwork/feedback/collect {notes}
  S->>D: captureWindow(), logFiles()
  S-->>A: {id, system, logs, screenshot}, opgeschoond
  A->>G: dialoog (bij het antwoord, of na 1.500 ms)
  G->>A: tekst, Continue on GitHub
  A->>S: POST /bonzaiwork/feedback/{id}/save {screenshot}
  S-->>A: {folder, files}
  A->>D: map aanwijzen
  A->>B: vooraf ingevuld formulier
  A->>G: Almost done
```

## 5. Opslag en schijfindeling

### 5.1 Wat feedback schrijft

| Pad | Inhoud | Wie schrijft |
|---|---|---|
| `<Downloads>/BonzaiWork-feedback-<JJJJ-MM-DD-UUMMSS>[-n]/logs.txt` | De opgeschoonde logs plus één regeleinde, UTF-8. Altijd | `save` in `pkg/src/routes.ts` |
| `<Downloads>/BonzaiWork-feedback-<JJJJ-MM-DD-UUMMSS>[-n]/screenshot.png` | De PNG van het venster, byte voor byte zoals verzameld. Alleen als er een schermfoto is en de gebruiker hem aan liet | `save` |

- De stempel (`stamp`) is de **lokale tijd van het verzamelen** (`createdAt`), niet van het opslaan. Voorbeeld:
  `BonzaiWork-feedback-2026-12-25-143005`.
- `freshFolder` probeert eerst de naam zonder achtervoegsel en daarna `-2`, `-3` enzovoort, tot de map niet bestaat.
- `logs.txt` wordt vóór `screenshot.png` geschreven. De app ruimt mappen nooit op (`BG-12`).

De vorm van `logs.txt`, met een lege regel tussen de delen:

```
Systeem: macOS 15.1 (arm64), Electron 43.7.5

Bonzai 0.1.0, screen: project
Latest errors in the app:
2026-12-25T13:29:41.120Z failure: The link did not open in your browser. Try again.

== openwork-server.log (laatste 300 regels) ==
{…één JSON-object per regel…}

== desktop-startup.log (laatste 300 regels) ==
{…één JSON-object per regel…}
```

Een leeg logbestand geeft de kop met `(leeg)` eronder. Is er geen enkel bestand te lezen, dan staat er op de plek van de
logs `Geen logbestanden gevonden.`

### 5.2 Wat feedback leest

| Pad | Van wie | Opmerking |
|---|---|---|
| `OPENWORK_SERVER_LOG_FILE`, anders `<userData>/logs/openwork-server.log` | Upstream (`resolveOpenworkServerLogFile` in `electron/runtime.mjs`; `server/server-log-file.ts`) | JSON per regel; roteert bij 20 MiB naar `.1`. Upstream vervangt waarden van velden met een naam als `token`, `password` of `cookie` al door `<redacted>`. Upstream zet de variabele zelf bij de start van de server |
| `<userData>/logs/desktop-startup.log` | Upstream (`electron/startup-log.mjs`) | Roteert bij 256 KiB naar `.1` |

De bestanden met `.1` gaan niet mee.

### 5.3 Geheugen

**Server**, in de closure van `createFeedbackRoutes`: `Map<string, Report>`, op volgorde van toevoegen.

| Veld van `Report` | Type | Betekenis |
|---|---|---|
| `id` | string | `randomUUID()` |
| `createdAt` | number | Milliseconden sinds 1970, het moment van verzamelen |
| `logs` | string | De hele opgeschoonde tekst, zonder het laatste regeleinde |
| `screenshot` | `Uint8Array` of `null` | PNG; 0 bytes wordt `null` |

**App**:

- `entries` in `app/lib/recent-errors.ts`: hoogstens 20 regels `<ISO-tijd> <tekst>`, oudste eerst, en `last`, de laatste tekst
  zonder tijd.
- `feedbackOpen` in de store `useUi`. Niet bewaard.
- De toestand van de dialoog (§9.2). Niet bewaard.

## 6. Levensloop

### 6.1 Start van de app

1. `desktop-main/main.ts` zet de omgeving, registreert de keyopslag en de bron (`registerDiagnosticsSource(new
   ElectronDiagnosticsSource())`) en importeert daarna pas upstreams `main.mjs`.
2. De server laadt de module uit `OPENWORK_SERVER_HOOKS`. `createCombinedHooks` maakt de routes; een route die twee keer
   voorkomt, laat het laden mislukken. Feedback heeft geen `start()` en geen timers.
3. In het venster is `watchErrors()` de eerste aanroep in `app/main.tsx`, zodat ook fouten tijdens het starten tellen.

### 6.2 Openen en verzamelen

1. Een ingang roept `setFeedback(true)` aan. Dat zet `feedbackOpen` en sluit de lade en het palet.
2. `AppShell` laadt de dialoog bij de eerste keer openen (`lazy`, `Suspense` met `fallback={null}`) en laat haar daarna staan
   (`useOpenedOnce`), zodat ze met een animatie kan sluiten.
3. Het effect op `[props.open, backend]` zet alles terug naar het begin (§9.2). Het bouwt de notities:
   `copy.feedback.notesHead(__APP_VERSION__, <naam van de route>)`, en als er recente fouten zijn een regel met
   `copy.feedback.recentErrors` en elke fout op een eigen regel, verbonden met `\n`. De naam is `name` uit `Route` in
   `app/lib/router.ts` (bijvoorbeeld `home`, `tasks`, `sessions`, `project`, `project-files`, `project-routines`, `settings`),
   dus de naam uit de code en niet het adres: `#/taken` geeft `tasks` en een open sessie geeft `project`. De notities nemen de
   pagina bij het openen, het omgevingsblok de pagina bij het doorgaan.
4. Tegelijk starten een timer van 1.500 ms (`COLLECT_PATIENCE_MS`) en `backend.feedback.collect(notes)`. Wie het eerst klaar
   is, zet de fase van `collecting` op `editing`. De dialoog is zichtbaar bij `props.open && phase !== "collecting"`.
5. Elke fout van `collect` wordt `null` (`.catch(() => null)`). Daarna: rapport zetten, `collected` op waar.
6. Sluit de dialoog, dan zet het opruimen `current` op onwaar en stopt het de timer. Een later antwoord verandert niets meer.
   Het verzoek zelf wordt niet afgebroken; de server houdt het rapport.

### 6.3 `collect` op de server

1. `readBody`: de tekst lezen. Leeg, langer dan 65.536 tekens, geen JSON of geen object betekent `{}`.
2. `notes`: alleen als het tekst is, de eerste 16.000 tekens, daarna `trim()`.
3. De bron kiezen, bij elk verzoek opnieuw: `options.source` (tests), anders de geregistreerde bron, anders
   `headlessDiagnosticsSource`.
4. Tegelijk `captureWindow()` (een fout wordt `null`) en `collectLogs(logFiles())`.
5. `Systeem: <systemSummary()>`, de notities en de logs samenvoegen met `\n\n`; lege delen vallen weg.
6. `redactReport` over het geheel, met de geheimen uit de omgeving (§7.4).
7. `remember`: eerst rapporten weghalen die bij dit nieuwe rapport meer dan 30 minuten oud zijn, dan toevoegen, dan de oudste
   weghalen tot er 5 zijn.
8. Antwoorden.

`tailFile(path, bytes, lines)`: het bestand openen, vanaf `max(0, grootte − bytes)` lezen, als UTF-8 op `\r?\n` splitsen, de
eerste regel weglaten als er niet vanaf het begin gelezen is, lege regels aan het eind weglaten, de laatste `lines` regels
teruggeven. Bij elke fout `null`. Het bestand gaat altijd weer dicht.

### 6.4 Doorgaan (`submit` in de dialoog)

Bij een fout (`bug`) met een rapport, zolang opslaan nog niet mislukt is:

1. `backend.feedback.save(report.id, { screenshot })` geeft het pad van de map.
2. `backend.desktop.revealPath(map)` wijst de map aan.
3. `issueUrl(…)` bouwt de link en `backend.desktop.openUrl(link)` opent de browser.
4. De fase wordt `saved`.

| Wat misgaat | Gevolg |
|---|---|
| Stap 1 of 2 gooit een fout | `saveFailed` wordt waar, stap 3 en 4 vervallen. De volgende klik slaat opslaan over |
| Stap 3 gooit een fout | `reportFailure(errorText(fout))`; fase, tekst en rapport blijven. De bestanden staan er al (`RG-06`) |

In elk ander geval (idee, geen rapport, nog bezig met verzamelen, eerder mislukt opslaan): alleen de link openen, dan
`toast(copy.feedback.opened)` en de dialoog sluiten. Gooit het openen een fout, dan geldt de tweede regel van de tabel.

`busy` staat aan zolang `submit` loopt; de knop is dan uit en een tweede aanroep doet niets.

### 6.5 `save` op de server

1. Rapport opzoeken; onbekend geeft `404`. De leeftijd wordt niet getoetst (`RG-04`).
2. De schermfoto gaat mee, tenzij `screenshot` precies `false` is of het rapport er geen heeft.
3. `freshFolder` onder `saveDirectory()` (`mkdir` met `recursive: true`, dus ook een ontbrekende map erboven), dan `logs.txt`, dan
   `screenshot.png`.
4. Elke fout daarbij geeft `500`. Wat al geschreven is, blijft staan (`RG-08`).
5. Het rapport blijft bestaan en mag opnieuw opgeslagen worden.

### 6.6 Einde

Rapporten verdwijnen bij een herstart van de server. Bij het afsluiten of herladen van de app verdwijnt de lijst van recente
fouten. Er is niets op te ruimen of te herstellen bij een volgende start.

## 7. Contracten

### 7.1 Routes

Beide routes hebben `auth: "host-token"`: de kop `X-OpenWork-Host-Token` moet gelijk zijn aan het host-token van de server.
Een client-token als `Authorization: Bearer`, ook dat van de eigenaar, is niet genoeg. Zonder of met een verkeerd host-token antwoordt de
server `401` met `{ code: "unauthorized", message: "Invalid host token" }`, vóórdat feedback iets doet.

**`POST /bonzaiwork/feedback/collect`**

| | |
|---|---|
| Invoer | `{ "notes": string }`, niet verplicht. Iets anders of een onleesbare inhoud telt als geen notities |
| Uitvoer `200` | `{ "id": string, "system": string, "logs": string, "screenshot": string \| null }`. `screenshot` is `data:image/png;base64,…` |
| Fouten | Geen eigen fouten. Een onverwachte fout wordt door de server `500 internal_error` |

**`POST /bonzaiwork/feedback/:id/save`**

| | |
|---|---|
| Invoer | `{ "screenshot": boolean }`, niet verplicht; alleen `false` laat de schermfoto weg (`RG-18`) |
| Uitvoer `200` | `{ "folder": string, "files": string[] }`. `folder` is het volledige pad. `files` is `["screenshot.png", "logs.txt"]` of `["logs.txt"]` |
| `404` | `feedback_not_found`, "This feedback report expired; collect a new one." |
| `500` | `feedback_save_failed`, "The feedback files could not be written." |

De fouten van feedback hebben de vorm `{ code, message }`. Antwoorden van feedback hebben de kop `cache-control: no-store`.
De app kent geen eigen zin voor de twee codes en heeft die niet nodig: de dialoog toont bij elke fout van `save` dezelfde
tekst. De routes kijken niet of de server alleen-lezen is (`RG-20`).

Voorbeeld van een antwoord van `collect`:

```json
{
  "id": "5f0c2b6e-6c0f-4b59-9a55-0d7f5a1f2c11",
  "system": "macOS 15.1 (arm64), Electron 43.7.5",
  "logs": "Systeem: macOS 15.1 (arm64), Electron 43.7.5\n\nBonzai 0.1.0, screen: project\n\n== openwork-server.log (laatste 300 regels) ==\n…",
  "screenshot": "data:image/png;base64,iVBORw0KGgo…"
}
```

### 7.2 De bron van venster en logs

`DiagnosticsSource` in `pkg/src/diagnostics.ts`:

| Methode | Uitvoer | In de desktop-app (`ElectronDiagnosticsSource`) | Zonder desktop-app (`headlessDiagnosticsSource`) |
|---|---|---|---|
| `captureWindow()` | `Promise<Uint8Array \| null>` | Het venster met focus, anders het eerste dat zichtbaar en niet vernietigd is. `webContents.capturePage()`, dan `toPNG()`; een leeg beeld is `null` | `null` |
| `logFiles()` | `string[]` | De twee paden van §5.2, in die volgorde | Het pad uit `OPENWORK_SERVER_LOG_FILE`, of een lege lijst |
| `saveDirectory()` | `string` | `app.getPath("downloads")` | `~/Downloads` als die bestaat, anders de tijdelijke map |

`registerDiagnosticsSource(source)` zet de bron op `globalThis[DIAGNOSTICS_SOURCE_GLOBAL]`. `registeredDiagnosticsSource()`
geeft hem terug als de drie namen functies zijn, en anders `null`.

### 7.3 Wat het pakket uitvoert

`pkg/src/index.ts` geeft alles uit `diagnostics.ts` en `redact.ts`, en uit `routes.ts`: `createFeedbackRoutes`, `systemSummary`,
`tailFile` en de typen `FeedbackRoute` en `FeedbackRoutesOptions`. De opties `source` en `secrets` gebruiken alleen de tests.
`now` (de klok) wordt nergens meegegeven, ook niet in een test; daarom zijn de 30 minuten en de datum in de mapnaam niet
getoetst. De app geeft geen opties mee.

`systemSummary()` geeft `<naam> <versie> (<architectuur>)` en in Electron `, Electron <versie>`. De naam is `macOS`, `Windows` of
`Linux`, anders `process.platform`. De versie komt uit `process.getSystemVersion()` van Electron, en anders uit `os.release()`:
Node kent alleen de versie van de kernel (opmerking in de code).

### 7.4 Opschonen

`redactReport(text, secrets)` in `pkg/src/redact.ts`, in deze volgorde:

1. Elke geheime waarde van minstens 8 tekens letterlijk vervangen door `[redacted]`. `environmentSecrets()` levert de waarden
   (na `trim()`, minstens 8 tekens) van omgevingsvariabelen van het serverproces waarvan de naam past op
   `/TOKEN|KEY|SECRET|PASSWORD/i`.
2. De eigen thuismap (`homedir()`) letterlijk vervangen door `~`, alleen als het pad langer is dan één teken: met `/` als thuismap
   zou anders elke `/` een `~` worden (afgeleid).
3. De patronen, in deze volgorde:

```
/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi              →  $1 [redacted]
/\b(?:sk|bwk_local)[-_][A-Za-z0-9_-]{6,}/g              →  [redacted]
/[A-Za-z0-9_+=-]{40,}/g                                 →  [redacted]
/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g       →  [email]
/\/Users\/[^/\s"'`]+/g                                  →  ~
/\/home\/[^/\s"'`]+/g                                   →  ~
/[A-Za-z]:\\Users\\[^\\\s"'`]+/gi                       →  ~
```

`BONZAIWORK_KEY_MODE` heeft `KEY` in de naam. Met de waarde `workspace` (een key per project) telt dat woord als geheim, en
wordt elk "workspace" in de logs `[redacted]` (`RG-19`; nagegaan met `redactReport`). Met `user` gebeurt dat niet: 4 tekens.

### 7.5 De backend-interface van de app

In `app/backend/types.ts`:

```ts
type FeedbackReport = { id: string; system: string | null; logs: string; screenshot: string | null };

feedback: {
  collect(notes: string): Promise<FeedbackReport | null>;
  save(reportId: string, input: { screenshot: boolean }): Promise<string>; // het pad van de map
}
```

| Methode | Live (`app/backend/live/index.ts`) | Demo (`app/backend/demo/index.ts`) |
|---|---|---|
| `feedback.collect` | `POST …/collect`. Zonder `id` in het antwoord `null`. Status 403, 404 of 405 geeft `null`; andere fouten gaan door | `null` |
| `feedback.save` | `POST …/save`, geeft `folder`. Zonder `folder` de fout `invalid_response` | De fout `unsupported`, status 501 |
| `settings.versions` | `{ app, server, engine }`: de versie van de build, `version` uit `/health` (time-out 5.000 ms) en de versie van de engine, gevraagd via het eerste project in de lijst van de server (`listWorkspaces`). Zonder project of bij een fout is de waarde `null` en ontbreekt de regel in het omgevingsblok | Alleen `app` |
| `desktop.revealPath` | `__revealItemInDir` van de desktop-app. Zonder desktop-app gebeurt er niets | Doet niets |
| `desktop.openUrl` | `shell.openExternal` van de desktop-app; anders `window.open(url, "_blank", "noopener,noreferrer")` | `window.open`, hetzelfde |

- Zonder host-token doet de client geen verzoek: `headers` in `live/http.ts` gooit `read_only` met status 403. Een app zonder
  host-token komt daardoor vanzelf bij `null` uit.
- `openExternal` (`live/desktop.ts`) gooit `open_failed` als de desktop-app `{ ok: false }` geeft, behalve met `pending: true`.
- `__revealItemInDir` geeft een foutzin terug in plaats van te gooien, en `revealItem` gebruikt die niet. Bestaat de map niet
  meer, dan opent upstream de map erboven (`RG-21`).

### 7.6 De link

`issueUrl({ repo?, category, message, environment })` in `app/features/feedback/issue-url.ts` bouwt met `URL` en `searchParams`:

`https://github.com/<repo>/issues/new?template=…&title=…&beschrijving=…&omgeving=…`

- `template`: `bonzaiwork-bug.yml` bij `bug`, `bonzaiwork-idee.yml` bij `idea`.
- `title` (`issueTitle`): de eerste regel die na samenvoegen van witruimte niet leeg is. Langer dan 80 tekens: de eerste 79,
  zonder spatie aan het eind, plus `…`. Leeg: `Feedback`; de dialoog laat dat niet toe.
- `beschrijving`: de tekst na `trim()`; langer dan 2.000 tekens: de eerste 2.000 plus `…`.
- `omgeving`: `environmentText` in `feedback-dialog.tsx`, regels met `\n` ertussen (spec FR-036).

De tekens tellen vóór de codering van de link (`RG-10`).

### 7.7 De formulieren op GitHub

`.github/ISSUE_TEMPLATE/bonzaiwork-bug.yml` en `bonzaiwork-idee.yml` zijn issue-formulieren met `name`, `description`, `title`,
`labels` en een `body` van velden met `type: textarea`. De volgorde en alle teksten staan in spec FR-037:

- fout: `beschrijving` (`required: true`), `stappen` (met `placeholder`), `bijlagen`, `omgeving`;
- idee: `beschrijving` (`required: true`), `waarom`, `omgeving`.

De bestandsnamen en de velden `beschrijving` en `omgeving` horen bij `issue-url.ts`. Geen test vergelijkt ze (§13.3).

### 7.8 Gebeurtenissen

Geen. De server meldt niets vanzelf en de app vraagt niets herhaald op.

## 8. Achtergrondwerk en tijden

Er is geen achtergrondwerk op de server: geen timer, geen interval, geen herhaling. Opruimen van rapporten gebeurt alleen bij
een nieuw rapport.

| Wat | Waarde | Constante | Bestand |
|---|---|---|---|
| Wachten voordat de dialoog toch verschijnt | 1.500 ms, vanaf het moment dat de dialoog geladen is | `COLLECT_PATIENCE_MS` | `app/features/feedback/feedback-dialog.tsx` |
| Versies blijven vers; ouder worden ze bij het openen opnieuw opgehaald, en tot dan geldt de oude waarde | 5 minuten | `staleTime` | `feedback-dialog.tsx` |
| Bewaartijd van een rapport, getoetst bij een nieuw rapport | 30 minuten | `REPORT_TTL_MS` | `pkg/src/routes.ts` |
| Rapporten in het geheugen | 5 | `KEEP_REPORTS` | `routes.ts` |
| Logs per bestand | 262.144 bytes (256 × 1024) | `TAIL_BYTES` | `routes.ts` |
| Regels per bestand | 300 | `TAIL_LINES` | `routes.ts` |
| Notities | 16.000 tekens | `NOTES_LIMIT` | `routes.ts` |
| Inhoud van een verzoek | 65.536 tekens (`text.length`, geen bytes) | `BODY_LIMIT` | `routes.ts` |
| Geheim uit de omgeving | vanaf 8 tekens | geen naam | `environmentSecrets`, `redactReport` in `pkg/src/redact.ts` |
| Key na `sk-` of `bwk_local_` | vanaf 6 tekens | `PATTERNS` | `redact.ts` |
| Lange reeks | vanaf 40 tekens | `PATTERNS` | `redact.ts` |
| Titel in de link | 80 tekens | `TITLE_LIMIT` | `app/features/feedback/issue-url.ts` |
| Tekst in de link | 2.000 tekens | `MESSAGE_LIMIT` | `issue-url.ts` |
| Recente fouten | 20 | `LIMIT` | `app/lib/recent-errors.ts` |
| Lengte van een recente fout | 500 tekens, zonder de tijd | geen naam | `recordError` |
| Regels van de plek van een fout | 3 | geen naam | `describe` in `recent-errors.ts` |
| Time-out van een verzoek van de app | 30.000 ms, tot de koppen van het antwoord er zijn | standaard van `timeoutMs` | `attemptRequest` in `app/backend/live/http.ts` |
| Time-out van `/health` voor de versie van de server; daarna ontbreekt de regel | 5.000 ms | `timeoutMs` | `settings.versions` in `app/backend/live/index.ts` |
| De foutmelding bovenaan de werkplek verdwijnt bij een andere pagina als ze minstens zo oud is | 2.000 ms | `FAILURE_CARRIES_MS` | `app/features/shell/app-shell.tsx` |
| Browser "start nog", telt als gelukt (`RG-24`) | 4.000 ms | `DEFAULT_TIMEOUT_MS` | `electron/open-external.mjs` (upstream) |
| Dezelfde link niet nog eens openen zolang hij nog opent; telt ook als gelukt (`RG-24`) | 120.000 ms | `PENDING_OPEN_FORGET_MS` | `electron/open-external.mjs` (upstream) |
| Toast | 3.500 ms | geen naam | `toast` in `app/components/ui/toast.tsx` |

De app herhaalt een verzoek alleen bij `503` met code `starting` of `engine_v2_preview_not_running`. Ze wacht dan
eerst tot de engine klaar is en probeert het hoogstens twee keer opnieuw (`request` in `app/backend/live/http.ts`). Een verbinding
zonder `whenStarting` wacht 500 ms, 1.000 ms en daarna steeds 2.000 ms, tot er 45.000 ms voorbij zijn (`STARTING_PATIENCE_MS`).
De routes van feedback geven die codes niet zelf.

## 9. De app

### 9.1 Ingangen

| Plek | Waar | Wat |
|---|---|---|
| Gebruikersmenu onderaan de zijbalk | `UserMenu` in `app/features/shell/user-menu.tsx` | Item met icoon `Megaphone` en `copy.ui2.shell.user.feedback`. De knop van het menu heeft `data-testid="help-menu"`; de smoketest zoekt daarop |
| Opdrachtenpalet | `app/features/shell/command-palette.tsx` | Regel met id `feedback` in de groep `actions`, tekst `copy.shell.feedback`. Niet `primary`, dus alleen zichtbaar als er getypt is. Geen `keywords` en geen sneltoets |

Er is geen adres (route) voor feedback. De dialoog opent over het scherm waar de gebruiker is.

### 9.2 Toestand van de dialoog

| Toestand | Begin bij elke keer openen | Verandert door |
|---|---|---|
| `phase`: `collecting`, `editing`, `saved` | `collecting` | rapport, timer, geslaagd doorgaan |
| `category`: `bug`, `idea` | `bug` | de keuze van de gebruiker |
| `message` | leeg | typen |
| `report` | `null` | antwoord van `collect` |
| `collected` | onwaar | antwoord of fout van `collect` |
| `screenshot` | waar | de schakelaar |
| `folder` | `null` | antwoord van `save` |
| `saveFailed` | onwaar | mislukt opslaan |
| `busy` | wordt niet teruggezet | begin en eind van `submit` |

### 9.3 Wat de dialoog toont

Onderdeel `Dialog` (`app/components/ui/overlay.tsx`), standaardvorm, maat `md`. Alle teksten staan in `copy.feedback`
(`app/copy.ts`) en in spec FR-008 tot en met FR-014. Van boven naar beneden:

1. titel "Send feedback" en het kruisje;
2. `CategoryPicker`: twee knoppen naast elkaar, `role="radiogroup"` met `role="radio"` en `aria-checked`;
3. `Field` met `Textarea` van 4 regels; dit veld krijgt de focus (`initialFocus`). Bij een idee is `copy.feedback.githubHint` de `hint`
   van het veld: eronder, gekoppeld met `aria-describedby`;
4. alleen bij een fout: een `section` met de kop "Include" en `Attachments`;
5. voet met "Cancel" en "Continue on GitHub".

| Toestand | Wat er staat |
|---|---|
| Verzamelen, tot 1,5 seconde | Niets |
| Laden (zichtbaar, `collected` onwaar) | "Collecting logs…" onder "Include" |
| Leeg (geen rapport) | "The screenshot and logs are not available here. Describe the error as precisely as possible." |
| Rapport met schermfoto | Miniatuur (`h-16 w-28`: 112 pixels breed en 64 hoog; `object-cover object-top`, dus bijgesneden met de bovenkant in beeld; 40% dekking als de schakelaar uit is), "Include screenshot", "View logs", uitleg |
| Rapport zonder schermfoto | Een vlak met "No screenshot available"; de schakelaar staat uit en is uitgeschakeld |
| Fout bij opslaan | Een regel met `role="alert"` onder de bijlagen; de knop heet "Continue on GitHub anyway" |
| Fout bij de browser | Geen verandering in de dialoog; de foutmelding staat in `FailureNotice` bovenaan de werkplek (`BG-09`) |
| Klaar (`saved`) | Titel "Almost done", één alinea met de naam van de map, "Open folder" (als `capabilities.revealPath`) en "Done" |
| Op slot | Bestaat niet |

"View logs" is een `details`-element, dicht bij openen. De tekst staat in een `pre` van hoogstens 160 pixels hoog
(`max-h-40`) die scrolt en lange regels afbreekt. De naam van de map is het laatste deel van het pad, gesplitst op `/` en `\`.

### 9.4 Recente fouten

| Wie schrijft | Vorm |
|---|---|
| `reportFailure` (`app/components/ui/failure.tsx`), niet als `blocked` | `failure: <zin>` |
| `useFailure().fail` (`app/lib/errors.ts`), alleen gebruikt door `PermissionCard` en `QuestionCard` (`app/features/chat/interaction-cards.tsx`); die staan in een sessie (`app/features/chat/chat-view.tsx`) en op Voor jou (`app/features/home/attention-cards.tsx`) | `failure: <zin>` |
| Inloggen bij een connectie (`app/features/settings/connections.tsx`), niet na afbreken | `failure: <zin>` |
| `watchErrors`: `error` op `window` | `error: <naam>: <bericht>` met hoogstens 3 regels van de stack |
| `watchErrors`: `unhandledrejection` op `window` | `unhandled rejection: …`, hetzelfde |

`recordError` voegt witruimte samen, dus ook de regels van de stack worden één regel. Daarna `trim()` en afkappen op 500
tekens. Is de tekst gelijk aan de vorige, dan gebeurt er niets.

- Is de waarde bij `watchErrors` geen `Error`, dan staat er alleen `String(waarde)`. Heeft een `error`-gebeurtenis geen foutobject,
  dan staat haar bericht er.
- Fouten die een formulier of dialoog in eigen toestand bewaart, komen **niet** in de lijst (`BG-14`). Dat zijn de plekken met
  `setError(errorText(…))` of `setFailure(errorText(…))`: `components/prompt-dialog.tsx`, en onder `features/`:
  `settings/shared.tsx`, `settings/werkwijzen.tsx`, `settings/app-settings.tsx`, `settings/connections.tsx` (het formulier),
  `project/links-tab.tsx`, `routines/routine-editor.tsx`, `today/agent-settings.tsx`, `today/today-sections.tsx`,
  `today/park-dialog.tsx`, `brain/link-field.tsx` en `brain/dreaming-settings.tsx`. `projects/project-form.tsx` en
  `brain/use-add-shared.ts` doen hetzelfde in een eigen vorm. Ook laadfouten van een pagina (`errorText(query.error)`) ontbreken.
- De foutkaart van een mislukt antwoord van de AI (`TurnError` in `app/features/chat/message-view.tsx`, `data-testid="turn-error"`,
  tekst uit `copy.errors.chat[kind]`) schrijft ook niet in de lijst (`BG-14`). Dat geldt voor elke soort, ook `key_missing`,
  `key_rejected` en `budget_exceeded`. Mislukte stappen van hulpmiddelen evenmin: `FailedStep` in hetzelfde bestand en de regels in
  `app/features/chat/worked-trace.tsx`. Een bericht dat niet verstuurd kan worden, staat er wel in: `chat-view.tsx` meldt dat via
  `reportFailure`.
- Het verwijderen van een link in een project gebruikt ook `reportFailure`, om "Undo" aan te bieden (`links-tab.tsx`). Die
  geslaagde actie komt daardoor als `failure: Link removed` in de lijst (`RG-25`).

### 9.5 Poorten en data

- Capabilities: alleen `capabilities.revealPath`, voor "Open folder". Live is die gelijk aan "er is een desktop-app", in de demo
  altijd onwaar. Er is geen capability voor feedback zelf.
- Query: `keys.versions` (`["versions"]`), alleen als de dialoog open is. Het gebruikersmenu gebruikt dezelfde sleutel, dus
  de versies zijn er meestal al.
- `collect` en `save` zijn gewone aanroepen, geen queries of mutaties. Er is geen cache die verouderd kan raken.
- Op het apparaat staat niets.

### 9.6 De demo

De demo toont dezelfde dialoog, zonder rapport. `collect` geeft `null`, de versies zijn alleen die van de app, en doorgaan opent
het echte formulier op GitHub in een nieuw tabblad. Er is geen schakelaar in de URL om een rapport of een mislukte opslag na te
spelen; die toestanden zijn in de demo dus niet te zien.

### 9.7 Gaten in de app

| Gat | Gevolg |
|---|---|
| `phase` staat bij opnieuw openen nog op de vorige stand tot het effect loopt | Mogelijk een flits van de dialoog, of de dialoog op de foto (`BG-06`, afgeleid) |
| `submit` weet niet of de dialoog intussen gesloten en opnieuw geopend is | De eerste melding kan de tweede dialoog op "Almost done" zetten of sluiten (`RG-23`, afgeleid) |
| Geen pijltjestoetsen in `CategoryPicker` | `BG-11` |
| Fout van de browser achter de gedimde achtergrond | `BG-09` |

## 10. Schakelaars en koppelpunten

| Naam | Soort | Wat het doet |
|---|---|---|
| `VITE_BONZAIWORK_FEEDBACK_REPO` | Omgeving bij het bouwen van de app | `eigenaar/repository`; leeg of afwezig is `fonteijne/openwork`. Vite bakt hem in. Hij mag niet in het bestand met bouwinstellingen: `scripts/build-env.mjs` accepteert daar alleen namen die met `BONZAIWORK_` beginnen. Zet hem dus in de omgeving van de bouw |
| `OPENWORK_SERVER_LOG_FILE` | Omgeving van de server | Het pad van de serverlog. Zonder desktop-app de enige bron van logs |
| `OPENWORK_SERVER_HOOKS` | Omgeving van de server | Laadt de samengestelde hooks. Zonder deze variabele bestaan de routes niet (404) en valt de app terug op alleen het formulier. Het moet de samengestelde bundel van `hooks/` zijn, niet die van `packages/bonzaiwork-litellm` (V14) |
| `Symbol.for("bonzaiwork.diagnosticsSource")` | Koppelpunt in het proces | De bron van venster en logs |
| `capabilities.revealPath` | Capability | Alleen de knop "Open folder" |

Van het aanhaakpunt van de server gebruikt feedback alleen `routes`; geen `start`, geen regels voor de engine en geen context
voor sessies. Het pakket krijgt de `host` van de server niet.

**Er is geen schakelaar om feedback uit te zetten.** Uitzetten vraagt een nieuwe build (`OV-06`). Zou er een komen, dan zijn er
drie plekken: het item in het gebruikersmenu, de regel in het palet en de routes in `createCombinedHooks`.

**Uitrol en terugdraaien.** De functie gaat mee met de app; er is geen migratie en geen opgeslagen toestand. Terugdraaien is een
build zonder de functie. De formulieren op GitHub werken los van de app, maar oudere builds blijven hun namen gebruiken:
hernoem of verwijder ze niet zolang die builds in gebruik zijn (afgeleid).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen | Bron |
|---|---|---|---|
| Item in het gebruikersmenu | Het oude Help-menu ging op in het gebruikersmenu | Een eigen knop onderaan de zijbalk (`feedback.md` §3) | [`zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) (V2-3) |
| Doorsturen naar een vooraf ingevuld formulier | Geen sleutel, geen eigen dienst en geen server nodig | Een sleutel in de app: alles in een app is eruit te halen. Een relay: een eigen dienst die de sleutel bewaart; kan later alsnog, met dezelfde dialoog en gegevens | [`feedback-redirect`](../../kennisbank/knowledge/besluiten/functies/feedback-redirect.md) (B2), `feedback.md` §2 |
| Bestanden via Downloads, slepen door de gebruiker | GitHub kapt lange links af | Logs in de link | `feedback.md` §9 |
| Schermfoto en logs via een route van de server | De server draait in het hoofdproces en kan bij venster, logs en Downloads. De preload van upstream heeft daar geen commando voor | Een nieuw commando in de preload; dat vraagt een wijziging in upstream (afgeleid uit E3) | `feedback.md` §4 |
| Host-token voor **beide** routes | Venster en logs zijn van de host; een client-token mag daar niet bij | Alleen een client-token | Opmerking in `routes.ts`, `feedback.md` §4 |
| Verzamelen vóór de dialoog | Anders staat de dialoog op de foto | Verzamelen bij het versturen | Opmerking bij `COLLECT_PATIENCE_MS`, `feedback.md` §3 |
| Hoogstens 1.500 ms wachten | "Past this the dialog opens anyway"; waarom juist 1.500 is niet vastgelegd | Wachten tot het rapport er is | `feedback-dialog.tsx` |
| De server onthoudt het rapport; `save` krijgt alleen het nummer | Afgeleid uit de code: wat de gebruiker zag, is precies wat er geschreven wordt, en de schermfoto gaat niet nog eens over de lijn | Tekst en foto terugsturen bij `save` | `routes.ts` |
| Notities bij `collect` in plaats van bij `save` | Afgeleid uit de code: zo gaan ze door het opschonen en ziet de gebruiker ze | Notities bij `save`, zoals het ontwerp zei | `feedback.md` §4 tegen `routes.ts` (V2) |
| Opschonen op één plek, op de server, met tests | De app toont precies wat er opgeslagen wordt | – | `feedback.md` §5 |
| Liever te veel weghalen | "A log line without its id is still useful, a leaked key is not" | Alleen bekende sleutels | Opmerking in `redact.ts` |
| `/` hoort niet bij de lange reeks | Paden blijven leesbaar | – | Opmerking in `redact.ts` |
| Schermfoto niet opschonen | De gebruiker ziet een miniatuur en kan hem uitzetten | – | `feedback.md` §5 en §9 |
| Ontbrekende logs overslaan | Upstream kan paden veranderen; dat mag feedback niet stukmaken | Een fout geven | `feedback.md` §9 |
| De gebruiker kiest de soort | Reden niet vastgelegd | Een voorstel door het model ("kan later") | `feedback.md` §8, B3 |
| Eén dialoog voor beide stappen | Het venster blijft staan terwijl de inhoud verandert | Een tweede dialoog | Opmerking in `feedback-dialog.tsx` |
| Fout van opslaan in de dialoog, fout van de browser bovenaan de werkplek | Een toast verdwijnt, met de oplossing | Een rode toast | [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| Eigen formulieren naast `bug.yml` en `feature.yml` van upstream | Velden in gewone taal voor een niet-technische gebruiker; upstream blijft ongewijzigd | De formulieren van upstream | `feedback.md` §4 |

Regels uit `DESIGN.md` die het ontwerp noemt: P3, P7, P9, S6, C1, C2, C6 en C7 (`feedback.md` §3).

## 12. Verschillen tussen documentatie en code

| # | Documentatie zegt | Code doet |
|---|---|---|
| V1 | `feedback.md` §3: een knop onderaan de zijbalk, met Nederlandse teksten | Een item in het gebruikersmenu en een regel in het palet, in het Engels (`K1`, `K2`) |
| V2 | `feedback.md` §4: `save` krijgt `{ screenshot, notes }` en geeft `{ folder }`; `collect` geeft geen `system` | `notes` gaat naar `collect`; `save` geeft `{ folder, files }`; `collect` geeft `system`. `frontend-contract.md` klopt (`K3`) |
| V3 | `feedback.md` §4: alleen bij `401` of `403` opent GitHub zonder bestanden | De live-backend geeft `null` bij 403, 404 en 405; de dialoog doet het bij elke fout (`K7`) |
| V4 | `feedback.md` §5: `logs.txt` bevat het omgevingsblok | Een systeemregel en `Bonzai <versie>, screen: <route>` (`K5`) |
| V5 | `feedback.md` §1: de map opent vanzelf | `revealPath` wijst haar aan in Downloads (`K4`) |
| V6 | `feedback.md` §1: ook in de link geen sleutel of e-mailadres | De link wordt niet opgeschoond (`K6`) |
| V7 | `feedback.md` §7: 6 tests; de schermfoto in Electron is niet getest | 7 tests; de smoketest toetst de schermfoto op Linux (`K11`) |
| V8 | `architectuur/feedback.md`: de knop slaat altijd op en opent dan het formulier | Alleen bij een fout met een rapport (`K8`) |
| V9 | `architectuur/server-hooks.md`: een server die alleen mag lezen, geeft `403 read_only` op routes die iets veranderen | De routes van feedback toetsen dat niet; `save` schrijft dan nog steeds in Downloads (`K14`, `RG-20`) |
| V10 | `frontend-contract.md` heeft twee paragrafen 7.5 | Alleen een fout in de nummering |
| V11 | De schermafbeeldingen `docs/bonzaiwork/screenshots/feedback-*.png` | Tonen de oude Nederlandse app. In `feedback-1-fout.png` is de miniatuur met de hand ingevoegd (`feedback.md` §7) |
| V12 | Opmerking in `app/lib/errors.ts` en `live/http.ts`: foutzinnen zijn Nederlands | Ze zijn Engels (`app/copy/server.ts`) |
| V13 | Besluit `fouten-op-hun-plek`: elke foutmelding komt in het logboek van recente fouten | Alleen `reportFailure`, de kaarten met een toestemming of vraag, het inloggen bij een connectie en onverwachte fouten; fouten in formulieren, laadfouten, een mislukt antwoord van de AI (`TurnError`) en mislukte stappen van hulpmiddelen niet (§9.4, `K15`, `BG-14`) |
| V14 | `docs/bonzaiwork/README.md`, Ontwikkelen: `OPENWORK_SERVER_HOOKS` wijst naar `packages/bonzaiwork-litellm/dist/server-hooks.js` | Daarin zit feedback niet: `collect` geeft 404 en de app opent alleen het formulier. Gebruik `hooks/dist/server-hooks.js`, gebouwd met `pnpm --filter @bonzaiwork/server-hooks build` |

## 13. Tests en metingen

Voor dit plan zijn op 25 december 2026 alleen de 7 tests van `pkg/` gedraaid (Bun 1.4.5, Linux): geslaagd. De tests van de app en de
smoketest zijn voor deze specificatie **niet opnieuw gedraaid**; wat hieronder over ze staat, komt uit het lezen van de tests.

### 13.1 Geautomatiseerd

| Bestand | Tests | Bewijst | Draaien |
|---|---|---|---|
| `pkg/test/feedback.test.ts` | 7 | Zie hieronder | `pnpm --filter @bonzaiwork/feedback test` |
| `app/features/feedback/issue-url.test.ts` | 3 | Het juiste formulier, de titel en de velden in de link; 10.000 letters geven een link korter dan 2.400 tekens; de titel uit de eerste regel met tekst, `Feedback` bij leeg, precies 80 tekens bij te lang | `pnpm --filter @bonzaiwork/app test` |
| `app/components/ui/failure.test.tsx` | 4 | De foutmelding bovenaan de werkplek: tonen met de oplossing ernaast; sluiten, en een nieuwere vervangt de oudere; iets dat hier niet kan is een `status`, geen `alert`; blijven bij een nieuwe pagina vlak na de foutmelding en verdwijnen als ze ouder is. Niet dat de fout in de recente fouten komt | idem |
| `hooks/test/server-hooks.test.ts` | 5, waarvan 1 hierbij hoort | Geen route is dubbel. Feedback wordt niet bij naam getoetst | `pnpm --filter @bonzaiwork/server-hooks test` |
| `scripts/smoke-packaged.mjs` | 6 controles op feedback | Zie hieronder | `xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs`, na `node apps/bonzaiwork/scripts/package.mjs --dir --linux` met `BONZAIWORK_LITELLM_BASE_URL=http://127.0.0.1:4010` |

De 7 tests van `feedback.test.ts`:

1. opschonen haalt een `sk-`-sleutel, `Bearer`, een meegegeven token, een e-mailadres, thuismappen van drie systemen en een lange reeks weg;
2. een gewone logregel met een pad en een kort nummer blijft gelijk;
3. `environmentSecrets` neemt een lange waarde mee en een korte niet;
4. `tailFile` geeft de laatste regels zonder halve regel, en `null` bij een ontbrekend bestand;
5. beide routes hebben `host-token`;
6. verzamelen en opslaan met schermfoto; een ontbrekend logbestand wordt niet genoemd; `logs.txt` is gelijk aan de getoonde
   tekst plus een regeleinde; nog eens opslaan maakt een andere map; `screenshot: false` laat het bestand weg;
7. zonder venster en logs werkt het, en een onbekend rapport geeft 404.

De controles van de smoketest, in de verpakte app met een echt venster:

1. menu, "Send feedback", en binnen 30 seconden een miniatuur;
2. een verzoek met alleen het client-token van de eigenaar wordt geweigerd (de controle accepteert 401 of 403; de server geeft 401);
3. het rapport heeft een PNG;
4. de kop `openwork-server.log` staat in de logs;
5. een key die in de notities gezet is, is weg;
6. de map staat onder Downloads met beide bestanden.

De smoketest maakt vooraf `user-dirs.dirs` aan, omdat Electron op Linux anders de thuismap als Downloads geeft (`RG-17`). Hij bewaart
`dist-electron/smoke-feedback.png`; de CI bewaart die als artefact `bonzaiwork-smoke`.

De CI (`.github/workflows/bonzaiwork.yml`) draait typecheck en tests van `@bonzaiwork/feedback`, `@bonzaiwork/server-hooks` en
`@bonzaiwork/app` in de job `checks`, en de smoketest in `package-linux`.

### 13.2 Met de hand (30 oktober 2026, `feedback.md` §7)

De gebundelde hooks in de echte server met headless Chrome: dialoog, `logs.txt` in Downloads en het geopende adres, live en in de
demo, op 1280×800 en 390×844. Dat was met de Nederlandse teksten van toen.

### 13.3 Niet getoetst

- De dialoog zelf: het wachten van 1,5 seconde, "Collecting logs…", terugval zonder rapport, mislukt opslaan, een browser die niet
  opent, "Almost done".
- `recent-errors.ts`: 20 regels, 500 tekens, herhaling.
- De grens van 5 rapporten, de 30 minuten, `feedback_save_failed`, een te lang verzoek, de 16.000 tekens.
- Van het opschonen: `bwk_local_…`, `Basic …`, `sk_…` met een laag streepje, en omgevingsvariabelen met een naam in kleine letters of
  met `SECRET` of `PASSWORD`.
- `headlessDiagnosticsSource` (het pad uit `OPENWORK_SERVER_LOG_FILE`, `~/Downloads` of de tijdelijke map) en een leeg logbestand
  (`(leeg)`). Het registreren via het globale symbool raakt alleen de smoketest.
- `feedback.collect` en `feedback.save` van de live-backend.
- Of de namen in `issue-url.ts` gelijk zijn aan die in de formulieren, en of GitHub de velden vult.
- Schermfoto, aanwijzen van de map en Downloads op macOS en Windows; Windows-paden met dubbele backslashes.
- Of de dialoog, het menu of het palet op de schermfoto staat.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `pkg/package.json`, `pkg/tsconfig.json` | Het pakket `@bonzaiwork/feedback`, privé; strikte TypeScript |
| `apps/bonzaiwork/package.json`, `hooks/package.json` | Nemen `@bonzaiwork/feedback` op als `workspace:*` |
| `pkg/src/index.ts` | Wat het pakket uitvoert |
| `pkg/src/routes.ts` | De twee routes, logs lezen, rapporten onthouden, opslaan |
| `pkg/src/redact.ts` | Opschonen |
| `pkg/src/diagnostics.ts` | `DiagnosticsSource`, registratie, de bron zonder desktop-app |
| `pkg/test/feedback.test.ts` | Tests van het pakket |
| `hooks/src/server-hooks.ts` | Voegt de routes samen met die van de andere pakketten |
| `hooks/test/server-hooks.test.ts` | Toetst dat geen route dubbel is |
| `desktop-main/diagnostics-source.ts` | De bron in de desktop-app |
| `desktop-main/main.ts` | Registreert de bron |
| `app/features/feedback/feedback-dialog.tsx` | De dialoog, het omgevingsblok, verzamelen en doorgaan |
| `app/features/feedback/issue-url.ts`, `issue-url.test.ts` | De link, en de test |
| `app/lib/recent-errors.ts` | De lijst van recente fouten |
| `app/lib/errors.ts`, `app/components/ui/failure.tsx`, `app/features/settings/connections.tsx` | Schrijven in die lijst |
| `app/features/chat/interaction-cards.tsx` | `PermissionCard` en `QuestionCard`: schrijven via `useFailure` in die lijst, in een sessie en op Voor jou |
| `app/lib/router.ts` | `Route`: de namen van de pagina's |
| `app/components/ui/failure.test.tsx` | Test van de foutmelding bovenaan de werkplek |
| `app/main.tsx` | Start `watchErrors` |
| `app/backend/types.ts` | `FeedbackReport` en de interface `feedback` |
| `app/backend/live/index.ts`, `live/http.ts`, `live/desktop.ts` | De uitvoering live |
| `app/backend/errors.ts` | `serverError` en `sentenceFor`: van foutcode naar zin |
| `app/backend/demo/index.ts` | De uitvoering in de demo |
| `app/backend/queries.ts` | `keys.versions` |
| `app/features/shell/user-menu.tsx`, `command-palette.tsx` | De ingangen |
| `app/features/shell/ui-store.ts`, `app-shell.tsx` | `feedbackOpen`, en de plek van de dialoog |
| `app/components/ui/overlay.tsx`, `field.tsx`, `switch.tsx`, `button.tsx`, `toast.tsx`, `app/lib/use-opened-once.ts` | Gedeelde onderdelen die de dialoog gebruikt |
| `app/copy.ts` (`feedback`, `shell.feedback`), `app/copy/shell.ts` (`user.feedback`), `app/copy/server.ts` (`open_failed`) | De teksten |
| `app/env.d.ts` | Het type van `VITE_BONZAIWORK_FEEDBACK_REPO` en `__APP_VERSION__` |
| `apps/bonzaiwork/vite.config.ts` | Zet `__APP_VERSION__` uit de versie in `apps/bonzaiwork/package.json` |
| `scripts/build-electron-entry.mjs` | Bundelt `main.mjs` en `server-hooks.js` |
| `scripts/build-env.mjs` | Het bestand met bouwinstellingen; accepteert alleen namen met `BONZAIWORK_` |
| `scripts/smoke-packaged.mjs` | De smoketest |
| `server/downstream-hooks.ts`, `server/server.ts` | Het aanhaakpunt voor routes en `requireHostToken` (upstream) |
| `server/server-log-file.ts`, `electron/runtime.mjs`, `electron/startup-log.mjs` | De twee logbestanden (upstream) |
| `electron/main.mjs`, `electron/open-external.mjs` | `__revealItemInDir` en `openExternalUrl` (upstream) |
| `.github/ISSUE_TEMPLATE/bonzaiwork-bug.yml`, `bonzaiwork-idee.yml` | De formulieren |
| `.github/workflows/bonzaiwork.yml` | De CI |
| `PATCHES.md` | Noemt beide formulieren als nieuw bestand in een map van upstream |
| `docs/bonzaiwork/feedback.md` | Ontwerp en besluiten |
| `docs/bonzaiwork/frontend-contract.md`, `docs/bonzaiwork/README.md`, `apps/bonzaiwork/README.md`, `docs/bonzaiwork/kennisbank/knowledge/architectuur/server-hooks.md` | Noemen de routes, het pakket en de ingang. Het pakket zelf heeft geen README |
| `docs/bonzaiwork/kennisbank/knowledge/architectuur/feedback.md`, `besluiten/functies/feedback-redirect.md`, `references/feedback.md` | De kennisbank |
| `docs/bonzaiwork/screenshots/feedback-1-fout.png`, `feedback-2-idee.png`, `feedback-3-bijna-klaar.png`, `feedback-4-telefoon.png`, `feedback-5-demo.png` | Oude schermafbeeldingen |

### 14.2 Van eis naar code en test

"Geen" betekent: geen geautomatiseerde test.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-003 (ingangen) | `user-menu.tsx`, `command-palette.tsx`, `ui-store.ts` (`setFeedback`) | `smoke-packaged.mjs` voor het menu; het palet geen |
| FR-004 tot en met FR-007 (openen) | `feedback-dialog.tsx` (het effect, `COLLECT_PATIENCE_MS`), `app-shell.tsx` | Geen; de smoketest ziet alleen dat de dialoog met een miniatuur verschijnt |
| FR-008 tot en met FR-014 (de dialoog) | `feedback-dialog.tsx` (`CategoryPicker`, `Attachments`), `copy.ts` | `smoke-packaged.mjs` voor de miniatuur; `feedback.test.ts` voor gelijke tekst in `logs.txt` (FR-013); de rest geen |
| FR-015 (host-token) | `routes.ts` (`auth`), `server/server.ts` (`requireHostToken`) | `feedback.test.ts`, `smoke-packaged.mjs` |
| FR-016 (schermfoto) | `diagnostics-source.ts` (`captureWindow`), `routes.ts` (`collect`) | `feedback.test.ts` zonder venster; `smoke-packaged.mjs` op Linux |
| FR-017 tot en met FR-019 (logs) | `diagnostics-source.ts` (`logFiles`), `routes.ts` (`tailFile`, `collectLogs`, `systemSummary`), `feedback-dialog.tsx` (notities) | `feedback.test.ts`, `smoke-packaged.mjs` |
| FR-020 tot en met FR-022 (grenzen en geheugen) | `routes.ts` (`readBody`, `NOTES_LIMIT`, `remember`), `feedback-dialog.tsx` | `feedback.test.ts` voor het onthouden en ongewijzigd opslaan (FR-021 a); de grenzen van FR-020, FR-021 b tot en met d en FR-022 geen |
| FR-023 tot en met FR-025 (opschonen) | `redact.ts`, `routes.ts` (`collect`) | `feedback.test.ts`, `smoke-packaged.mjs`; niet voor elk patroon (§13.3) |
| FR-026 (wat niet opgeschoond wordt) | `routes.ts`, `issue-url.ts` | Geen |
| FR-027 (wanneer opslaan) | `feedback-dialog.tsx` (`submit`) | Geen |
| FR-028 tot en met FR-030 (map en bestanden) | `routes.ts` (`save`, `stamp`, `freshFolder`), `diagnostics-source.ts` (`saveDirectory`) | `feedback.test.ts`, `smoke-packaged.mjs`; de vorm van de datum geen |
| FR-031 (opslaan mislukt) | `feedback-dialog.tsx` (`saveFailed`) | Geen |
| FR-032 en FR-033 (map aanwijzen) | `feedback-dialog.tsx`, `live/desktop.ts` (`revealItem`) | Geen |
| FR-034 en FR-035 (de link) | `issue-url.ts` | `issue-url.test.ts` |
| FR-036 (omgevingsblok) | `feedback-dialog.tsx` (`environmentText`), `live/index.ts` (`versions`) | Geen |
| FR-037 (formulieren) | `bonzaiwork-bug.yml`, `bonzaiwork-idee.yml` | `issue-url.test.ts` voor de namen in de link; de formulieren zelf geen |
| FR-038 en FR-039 (repository, afzender) | `issue-url.ts` (`FEEDBACK_REPO`), `env.d.ts` | Geen voor de variabele; de test geeft de repository zelf mee |
| FR-040 en FR-041 (afloop) | `feedback-dialog.tsx` (`submit`, `saved`) | Geen |
| FR-042 (browser opent niet) | `feedback-dialog.tsx`, `live/desktop.ts` (`openExternal`), `electron/open-external.mjs`, `failure.tsx` | `failure.test.tsx` voor de foutmelding zelf |
| FR-043 tot en met FR-045 (zonder rapport) | `feedback-dialog.tsx`, `live/index.ts`, `demo/index.ts`, `diagnostics.ts` (`headlessDiagnosticsSource`) | `feedback.test.ts` met een nagespeelde bron zonder venster en logs; `headlessDiagnosticsSource` en de app geen |
| FR-046 tot en met FR-049 (recente fouten) | `recent-errors.ts`, `failure.tsx`, `errors.ts`, `interaction-cards.tsx`, `connections.tsx`, `main.tsx` | Geen; `feedback.test.ts` toetst dat notities opgeschoond worden |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

| Nodig | Uit |
|---|---|
| Het aanhaakpunt voor routes en het host-token | [upstream-fork](../upstream-fork/spec.md) |
| De eigen Electron-entry, de bundels, de brug naar map en browser, en de smoketest | [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| De backend-interface met live en demo | [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| Dialoog, veld, schakelaar, toast en de foutmelding bovenaan de werkplek | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| Gebruikersmenu, opdrachtenpalet en de plek voor dialogen | [app-shell](../app-shell/spec.md) |

### 15.2 Volgorde

1. `redact.ts` met zijn tests. Begin hier: alles wat het apparaat kan verlaten, gaat hierdoor.
2. `diagnostics.ts` en `routes.ts` met tests op een nagespeelde bron.
3. De routes opnemen in de samengestelde hooks.
4. `ElectronDiagnosticsSource` registreren in de Electron-entry, vóór het laden van upstream.
5. De formulieren op GitHub, en daarna `issue-url.ts` met dezelfde namen. Zorg dat het label `feedback` bestaat (`OV-05`).
6. `feedback` in de backend-interface: eerst de demo (`null`), dan live.
7. `recent-errors.ts`, aangeroepen als eerste in `main.tsx`, en de drie plekken die erin schrijven (§9.4). Laat bij herbouw
   ook elk formulier zijn fout vastleggen, bijvoorbeeld via `useFailure`, en ook een mislukt antwoord van de AI en een mislukte stap: dat is wat `fouten-op-hun-plek` vraagt (V13).
8. De dialoog, de ingangen en de teksten.
9. De controles in de smoketest.

### 15.3 Valkuilen

- **De foto vóór de dialoog.** Toon niets voordat `collect` klaar is of de tijd om is, ook geen laadteken. Laat de dialoog bij
  opnieuw openen niet beginnen in de vorige fase (§9.7).
- **`collect` lijkt lezen, maar is het niet.** In de eerste versie waren beide routes
  open voor een client-token; PR #12 maakte er het host-token van. Een route die een foto van
  het venster geeft, mag nooit op een client-token open.
- **Een symbool, geen modulevariabele.** Twee bundels delen geen variabelen (§4). Zoek de bron per verzoek op, niet bij het laden.
- **Regel-einden en halve regels.** Een venster van bytes knipt midden in een regel, en soms midden in een teken. Gooi de eerste
  regel weg als er niet vanaf het begin gelezen is.
- **De volgorde van het opschonen.** Eerst letterlijke geheimen en de eigen thuismap, dan de patronen. Schoon de hele tekst op, ook
  de notities.
- **Paden in JSON.** De serverlog is JSON. Een Windows-pad heeft daar dubbele backslashes en glipt langs het patroon en langs de
  eigen thuismap (`OV-02`). Neem een test met een echte JSON-regel op.
- **`KEY` in de naam is geen geheim in de waarde.** `BONZAIWORK_KEY_MODE=workspace` maakt een gewoon woord onleesbaar (§7.4).
- **Aanwijzen gooit niet, opslaan wel.** `save` en `revealPath` staan in één `try`. Gooit het aanwijzen toch, dan zegt de app ten
  onrechte dat er niets opgeslagen is (`RG-07`). Behandel ze bij herbouw apart.
- **Een browser die langzaam start, is geen fout.** `{ ok: false, pending: true }` telt als gelukt.
- **Downloads op Linux** is zonder `user-dirs.dirs` de thuismap (`47b74fc7` paste daarom het profiel van de smoketest aan).
- **`data-testid="help-menu"`** hoort bij de smoketest. Verander ze samen, net als de alt-tekst "Bonzai screenshot".
- **De namen in de formulieren** zijn een contract met elke build die al in gebruik is.
- **React in ontwikkelmodus** (`StrictMode`) kan het effect bij de eerste keer laden twee keer uitvoeren; dan zijn er twee
  rapporten (afgeleid).

### 15.4 Wat de tests als aanvaller bewaken

- Een key, een `Bearer`, een eigen token, een e-mailadres en een thuismap in de logs of notities komen er niet door.
- Een programma met alleen een client-token krijgt geen foto en geen logs.
- Een eerdere map wordt nooit overschreven.

Voeg bij herbouw toe: een pad met dubbele backslashes, `password=` met een korte waarde, een token met punten, een
`owt_`-token, een UUID als token, een `glpat-`-token, een lange reeks met `/`, de patronen die §13.3 noemt, en een test die de
veldnamen in de formulieren vergelijkt met `issue-url.ts`.

### 15.5 Wat je niet overneemt

- De Nederlandse schermteksten en de plek in de zijbalk uit `feedback.md` §3, en de oude schermafbeeldingen.
- `notes` bij `save` uit `feedback.md` §4.
- Namen in voorbeelden en testgegevens. Gebruik daar een rol ("een teamlid") of een duidelijk verzonnen woord.
- De `onSubmit` van het `form` in de dialoog doet waarschijnlijk niets: de knop staat in de voet, buiten het formulier, en Enter in
  een tekstvak van meer regels verstuurt niet (afgeleid). Kies bij herbouw bewust of er een toets voor versturen komt.
- Er is verder geen dode code gevonden.

## 16. Open werk

| Wat | Verwijst naar |
|---|---|
| Beslissen of schermfoto's en logs in een openbare repository mogen komen, en wat de dialoog daarover zegt. Dit is het zwaarste punt vóór een livegang | `OV-01`, `BG-03` |
| Dubbele backslashes opschonen, met een test | `OV-02`, `BG-05` |
| De tokens van de server zelf (`owt_…`, UUID's), korte toegangstokens van git-hosts en reeksen met `/` opschonen. `mobiele-app-plan.md` stelt al een patroon voor `owt_` voor | `BG-05` |
| Fouten in formulieren, laadfouten, een mislukt antwoord van de AI (`TurnError`) en mislukte stappen van hulpmiddelen in de recente fouten zetten | `K15`, `BG-14` |
| `BONZAIWORK_KEY_MODE` niet als geheim behandelen | `RG-19` |
| Beslissen of feedback een schakelaar krijgt | `OV-06` |
| Nagaan of het label `feedback` bestaat | `OV-05` |
| Meten in de verpakte app: staat de dialoog, het menu of het palet op de foto, ook bij een tweede keer | `OV-07`, `BG-06` |
| Meten op macOS en Windows: schermfoto, aanwijzen van de map, Downloads | `SC-07` |
| Meten op GitHub: vult het formulier zich, ook met een lange link, en vervangt de titel de vaste titel | `SC-02`, `RG-10`, `OV-10` |
| De fout van de browser in de dialoog tonen | `OV-08`, `BG-09` |
| Waarschuwen bij afkappen en bij doorgaan zonder bestanden | `OV-09`, `BG-07` |
| Taal en naam van de vaste teksten | `OV-03`, `OV-04` |
| Tests voor de dialoog en voor `recent-errors.ts` | §13.3 |
| **[VOORSTEL]** Feedback vanaf een telefoon: capability `feedbackDiagnostics` en extra patronen voor het opschonen | [mobiele-app](../mobiele-app/spec.md) |
