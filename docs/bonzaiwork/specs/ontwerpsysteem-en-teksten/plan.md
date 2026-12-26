# Ontwerpsysteem en teksten: plan zoals gebouwd

Hoe het uiterlijk, de gedeelde onderdelen en de teksten van BonzaiWork gebouwd zijn. Wat ze doen en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `RG-…` en `BG-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en live, zonder schakelaar. Het ontwerpsysteem is leidend sinds 17 december 2026 (V3-1); de teksten zijn Engels sinds 18 december 2026 (V3-2, commit `8892707d`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`ui-v3.md`](../../ui-v3.md) (besluiten, woordenlijst en keuzes tijdens de bouw), [`design-system/`](../../design-system/README.md) (de export), [`ui-v2.md`](../../ui-v2.md) (vervangen vormgeving, geldt nog voor de opbouw), [`frontend-contract.md`](../../frontend-contract.md) (foutcodes), [`DESIGN.md`](../../../../DESIGN.md) in de root |
| **Architectuur in de kennisbank** | [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md). Een deel van de maten daarin is oud (§12) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie, constante of klasse, geen regelnummer: regels
  schuiven.
- De waarden zelf (kleuren, schaduwen, typeschaal, maten, zin per foutcode) staan één keer, in bijlage B tot en met E van
  [spec.md](spec.md). Dit plan zegt waar ze in de code horen en onder welke naam.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app gezien.
- "Bibliotheek" betekent Base UI (`@base-ui/react`), dat gedrag en toegankelijkheid levert zonder opmaak.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `ui/` | `apps/bonzaiwork/src/components/ui/` |
  | `parts/` | `apps/bonzaiwork/src/components/` |
  | `lib/` | `apps/bonzaiwork/src/lib/` |
  | `copy/` | `apps/bonzaiwork/src/copy/` |
  | `export/` | `docs/bonzaiwork/design-system/` |
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `today/` | `packages/bonzaiwork-today/src/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |

- In de engine heet een hulpmiddel met de naam van zijn MCP-server ervoor: `brein_delen` is `breinen_brein_delen`.

## 1. Samenvatting

- **Het uiterlijk** staat in één bestand, `app/styles.css`: alle waarden als CSS-variabelen, licht op `:root` en donker op
  `:root[data-theme="dark"]`. Tailwind CSS v4 maakt er met `@theme inline` klassen van (`bg-canvas`, `text-ink-muted`). Een
  onderdeel noemt nooit een losse kleur. De export in `export/` is naslag; de app importeert er niets uit.
- **De onderdelen** staan in `ui/` (24 bestanden) en `parts/` (8). Het gedrag komt van Base UI, de opmaak van Tailwind.
  Dialogen, menu's, tooltips en toasts laden pas op een rustig moment of bij het eerste gebruik.
- **Meldingen** gaan langs twee functies die ook buiten React werken: `toast` bevestigt, `reportFailure` meldt een fout.
- **De teksten** staan in één object, `copy`, in `app/copy.ts` en `copy/`. Een zin met gegevens is een functie die de hele
  zin teruggeeft.
- **Een fout van de server** is een code. `app/backend/errors.ts` zoekt daar de zin van de app bij, voor de live-backend
  en de demo gelijk.
- **Wat de server en de AI zeggen** is Nederlands en staat in de pakketten: `brains/messages.ts`, `brains/personal.ts`,
  `brains/mcp.ts`, `today/mcp.ts` en `policy/`.
- **De bewaking** is smal: tests voor een deel van de onderdelen en drie verboden woorden, en een reviewer voor de rest.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript `^5.6.3`, ES-modules, Node `>=24.22.1 <25` voor het bouwen |
| App | React 19 (uit de catalogus van de werkruimte), in Electron `^43.7.5` of als demo in een browser |
| Bundelaar | Vite `^6.4.4` met `@vitejs/plugin-react` en `@tailwindcss/vite`. `base: "./"`, omdat Electron `index.html` van schijf laadt. Doel `es2022`. Eigen brokken voor `react` (met `react-dom` en `scheduler`) en `markdown` (`marked` en `dompurify`) |
| Opmaak | Tailwind CSS `^4.3.3`, geen los configbestand: de namen staan in `app/styles.css` |
| Gedrag van onderdelen | `@base-ui/react ^1.4.1` |
| Klassen samenvoegen | `tailwind-merge ^3.6.0`, uitgebreid in `lib/cn.ts` |
| Iconen | `lucide-react ^0.577.0`; de tekens van een sessie en het merkteken zijn eigen SVG in de code |
| Lettertype | `@fontsource-variable/manrope ^5.3.0`, met de app meegeleverd |
| Opgemaakte tekst | `marked ^17.0.1` en `dompurify ^3.4.17` |
| Datums en getallen | `Intl` van de browser, `en-GB` |
| Tests | Vitest `^5.0.5` in omgeving `node`; schermtests met `happy-dom` 21.0.4. De pakketten van de server testen met Bun |
| Upstream | Niets uit `apps/app`. De alias `~` wijst naar `app/`. `openwork://`, vensterklassen en `openExternal` komen van de shell van OpenWork |
| Platformen | macOS, Windows, Linux en een browser (demo). Op Windows en Linux is het uiterlijk niet gemeten |

## 3. Toets aan de harde eisen

| Eis | Hoe dit onderwerp eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Letters, iconen en teksten zitten in de bundel; er wordt niets van buiten geladen | – |
| **E2** Volledig eigen UI | Alle onderdelen staan in `apps/bonzaiwork`; `vite.config.ts` geeft geen pad naar `apps/app` | – |
| **E3** Upstream blijft mergebaar | Geen upstream-bestand gewijzigd voor dit onderwerp. De naam in de macOS-menubalk gaat via een bestaand commando van de shell (`__applyBrandAppName`) | `DESIGN.md` is van upstream en blijft staan; `ui-v3.md` zegt waar hij niet geldt |
| **E4** LiteLLM is de enige provider | Niet van toepassing. De teksten noemen de leverancier niet (`app/copy.test.ts`) | – |
| **E5** Keys in de keychain | `SecretInput` bewaart de sleutel niet in de toestand van React en geeft hem één keer af (`take()`) | De opslag zelf: [litellm-en-keys](../litellm-en-keys/spec.md) |
| **E6** Geen verkeer naar de OpenWork-cloud | Dit deel doet geen enkel verzoek naar buiten. Een weblink opent alleen na een klik, in de browser van het systeem | – |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Base UI, `marked` en `dompurify` worden gebruikt zoals ze zijn; eigen gedrag zit eromheen | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** Het nieuwe uiterlijk en de Engelse teksten kwamen zonder schakelaar (V3-1), een keuze van de eigenaar | Terug kan alleen met een nieuwe release (BG-20) |

## 4. Architectuur

### 4.1 Overzicht

```text
export/tokens.css ──(met de hand overgenomen)──► app/styles.css
                                                   │  :root, :root[data-theme=dark]  → CSS-variabelen
                                                   │  @theme inline                  → klassen van Tailwind
                                                   ▼
index.html ─ script: thema ─► skelet ─► app/main.tsx ─► BackendProvider ─► QueryClientProvider ─► ToastProvider ─► App
                                                                                                     │
        features/* (schermen) ◄── ui/* en parts/* (onderdelen) ◄── lib/* (hulp) ◄────────────────────┘
              │      │
              │      └─ toast() · reportFailure() ──► FailureNotice in features/shell/app-shell.tsx
              │                                  └──► lib/recent-errors.ts ──► feedback
              └─ copy (app/copy.ts + copy/*) ◄── app/backend/errors.ts ◄── code ── app/backend/live/http.ts ◄── server
                                                                      ◄── code ── app/backend/demo/*
```

### 4.2 Wie roept wie aan

| Deel | Wordt gebruikt door | Gebruikt zelf |
|---|---|---|
| `app/styles.css` | `app/main.tsx` (import), alle klassen | Tailwind |
| `lib/cn.ts` | alle onderdelen | `tailwind-merge` |
| `ui/button.tsx`, `ui/icon-button.tsx` | bijna elk scherm, `overlay`, `locked-button`, `prompt-dialog` | `lib/cn.ts` |
| `ui/overlay.tsx` (`Dialog`, `ConfirmDialog`, `Sheet`) | alle vensters, zijbalk en zijpaneel op smalle vensters | Base UI Dialog en AlertDialog, `lib/lazy-module.ts`, `lib/use-opened-once.ts` |
| `ui/menu.tsx`, `ui/tooltip.tsx` | lijsten, koppen, composer | Base UI, `lib/idle.ts`, `lib/lazy-module.ts`; `tooltip` ook `lib/use-media.ts` |
| `ui/toast.tsx` | schermen, via `toast(…)`; `ToastProvider` in `app/main.tsx` | Base UI Toast, `lib/idle.ts`, `lib/lazy-module.ts` |
| `ui/failure.tsx` | schermen en hooks, via `reportFailure(…)`; `FailureNotice` in `features/shell/app-shell.tsx` | `lib/recent-errors.ts` |
| `ui/callout.tsx` | kaarten voor toestemming, vraag, voorstel, delen en routines | `lib/card-keys.ts`, `ui/chip.tsx` |
| `ui/command.tsx` | `features/shell/command-palette.tsx`, `features/home/home-composer.tsx` | Base UI Combobox |
| `parts/top-bar.tsx` | elke pagina, ook "niet gevonden" in `app/app.tsx` (`PageHeader`); Routines en teamkennis binnen een project (`TopBar`) | `copy`, React-portals |
| `parts/prose-html.tsx` | antwoorden, documentpaneel, overleggen, kaarten van For you | `lib/markdown.ts`, `backend.desktop.openUrl` |
| `app/backend/errors.ts` | `backend/live/*` en `backend/demo/*` | `copy`, `lib/pick.ts` |
| `lib/errors.ts` (`errorText`, `useFailure`) | `errorText`: alle schermen; `useFailure`: alleen `features/chat/interaction-cards.tsx` | `BackendError`, `copy` |
| `lib/tools.ts` | de beurt in een sessie | `copy.tools`, `lib/service-labels.ts` |

### 4.3 De lagen van de waarden

`app/styles.css` heeft vijf soorten waarden. De volgorde hieronder is die van de opbouw, niet die van het bestand:

1. **Basiswaarden** `--bw-*` (wit, steen, blauw, groen, amber, rood) onder de namen van de export.
2. **Rollen** `--ds-*`, plus losse rollen als `--blue`, `--green-soft`, `--diff-del-ink` en `--trace-fill`. Een onderdeel
   gebruikt alleen rollen.
3. **Projectkleuren**: per kleur drie tinten (3, 9 en 11), voor licht en donker. Ze staan in `:root` tussen de oude
   schalen; `[data-project-color]`, verderop in het bestand, koppelt ze aan `--project-solid`, `--project-soft` en
   `--project-ink`.
4. **De oude laag**: `--ink-1` tot en met `--ink-12`, `--sand-*`, `--stone-*`, `--electric-*`, en namen als
   `--background`, `--muted` en `--primary` die naar de rollen wijzen (tabel hieronder). Ze is nog volop in gebruik,
   niet alleen in schermen van vóór v3. Gedeelde onderdelen gebruiken haar: `button` (`TEXT_LINK`), `progress`, `tabs`,
   `checkbox`, `chip`, `command`, `misc`, `switch`, `choice-pills`, `overlay` (`Sheet`), `field`, `disclosure`,
   `select`, `segmented` en `project-icon`. Ook de basislaag van `body` (`--background`, `--foreground`, `--text-sm`),
   `parts/brand.tsx` (`--primary`, `--primary-foreground`), `scripts/make-icons.mjs` (`--primary`) en de projectkleur
   `sage` (`--ink-3`, `--ink-10`, `--ink-11`) hangen eraan. Weghalen kan pas als elke klasse op een rol staat (§15.5).
   Nieuw werk gebruikt alleen rollen.
5. **Maten en veren**: `--bw-sidebar-width`, `--bw-header-height`, `--bw-window-bar-height`, `--ds-t-measure`,
   `--bw-reading-wide`, `--bw-reading-xl`, `--bw-panel-min` en `--bw-worked-max-h` (280px, de hoogste stand van de
   uitklap met stappen), en `--ease-spring`, `--ease-panel` en `--ease-out-soft`.

Donker zet alleen de waarden opnieuw. Welke variabele een rol heeft, verandert niet, dus een onderdeel heeft geen
`dark:`-klasse nodig. Eén uitzondering: de gekozen pil in `ui/choice-pills.tsx` is in donker een stap lichter, omdat ze
anders wegvalt tegen de dialoog.

De oude namen en waar ze naar wijzen:

| Oude naam | Rol |
|---|---|
| `--background`, `--card` | `--ds-bg-canvas` |
| `--foreground`, `--popover-foreground` | `--ds-ink` |
| `--popover` | `--ds-bg-popover` |
| `--muted`, `--dls-user-bubble` | `--ds-bg-subtle` |
| `--muted-foreground` | `--ds-ink-muted` |
| `--subtle-foreground` | `--ds-ink-kicker` |
| `--border`; `--input`; `--ring` | `--ds-border-card`; `--ds-border-control`; `--blue` |
| `--primary`; `--primary-hover`; `--primary-foreground` | `--blue-fill`; `--bw-blue-500`; `--ds-pill-active-ink` |
| `--destructive`; `--destructive-foreground` | `--ds-danger-fill`; `--ds-danger` |
| `--success-foreground`; `--warning-foreground` | `--ds-green`; `--ds-amber-ink` |
| `--shell`; `--surface-soft` | `--ds-bg-shell`; `--bw-stone-50` |
| `--dls-hover`; `--dls-active` | `--ds-bg-field`; `--blue-soft` |
| `--dls-sidebar`, `--dls-card-shadow`, `--dls-shell-shadow`, `--dls-popover-shadow` | zie het blok in `app/styles.css` |

## 5. Opslag en schijfindeling

Op de server bewaart dit onderwerp niets. Op het apparaat staat één sleutel.

| Plek | Sleutel | Type | Voorbeeld | Betekenis | Wie |
|---|---|---|---|---|---|
| `localStorage` | `bonzaiwork.theme` | tekst | `dark` | `light` of `dark`. Afwezig of iets anders: volg het systeem | `lib/theme.ts` › `KEY`; ook gelezen door het script in `index.html` |

Regels voor de opslag op het apparaat, in `lib/storage.ts`:

- Het is de enige toegang tot `localStorage` in de app, op het script in `index.html` na. Geen functie gooit ooit een fout:
  een geblokkeerde opslag kost alleen het gemak.
- `writeLocal(key, null)` verwijdert. `readLocalJson` geeft `null` bij alles wat geen geldige JSON is.
- `subscribeLocal(prefix, listener)` hoort wijzigingen in dit venster, en via het `storage`-event ook die uit een ander
  venster van de app.
- Het bestand noemt ook de namen `DECLINED_SHARES_PREFIX` (`bonzaiwork.share-declined.v1.`) en `STARRED_MODELS_KEY`
  (`bonzaiwork.starred-models.v1`). Hun inhoud hoort bij [teamkennis](../teamkennis/plan.md) (afgewezen
  deelvoorstellen) en [modellen](../modellen/plan.md) (sterren).

In het geheugen, weg bij het sluiten van de app:

| Wat | Vorm | Waar |
|---|---|---|
| De ene foutmelding | `{ id: number, sentence: string, action?: { label, onClick }, blocked: boolean, at: number }` of `null` | `ui/failure.tsx` › `current` |
| Toasts die wachten op het laden | lijst van `{ title, timeout, priority: "low", actionProps? }` | `ui/toast.tsx` › `queued` |
| Foutenlogboek | hoogstens 20 regels tekst, elk `<ISO-tijd> <tekst>`, bijvoorbeeld `2026-12-25T09:00:00.000Z failure: This folder did not open. …` | `lib/recent-errors.ts` › `entries` |
| Opgemaakte tekst | `Map` van bron naar HTML, hoogstens 200 | `lib/markdown.ts` › `cache` |
| Kaarten die door de app de focus kregen | `WeakMap` van element naar tijdstip | `lib/card-keys.ts` › `scripted` |
| Namen van voorgestelde diensten | `Map` van naam naar label | `lib/service-labels.ts` › `suggested` |
| Taken voor een rustig moment | lijst van functies | `lib/idle.ts` › `queue` |

Namen op schijf die Nederlands blijven, omdat ze opslag zijn en geen tekst: de map en het project "Mijn agent"
(`PERSONAL_PROJECT_NAME`), `taken.md`, `inbox.md`, `_gedeeld/`, `_bewaard/`, `_meta/voorkeuren.md` en de titels in de
geschiedenis. De app vertaalt ze bij het tonen (`features/brain/model.ts` › `noteName`, `entryTitle`).

## 6. Levensloop

### 6.1 De app start

1. `index.html` voert een klein script uit vóór er iets getekend wordt: het leest `bonzaiwork.theme`, kijkt zo nodig naar
   `prefers-color-scheme`, en zet `data-theme` en `color-scheme` op `<html>`. Gooit het lezen een fout, dan wordt het
   `light`.
2. Het skelet van de shell in dezelfde HTML staat in beeld, met `aria-busy` en het label "Connecting to Bonzai".
3. `app/main.tsx` laadt het lettertype en `styles.css`, en roept achter elkaar aan: `watchErrors()` (fouten van het venster
   naar het logboek), `applyNativeAppName(copy.appName)`, `applyTheme()`, `watchSystemTheme()` en `watchRouteHistory()`.
4. Het maakt de `QueryClient`: opvragen één keer opnieuw en bij terugkeer naar het venster, wijzigen nooit opnieuw.
5. `createBackend()` kiest live of demo. Lukt dat, dan wordt `App` getekend binnen `StrictMode`, `BackendProvider`,
   `QueryClientProvider` en `ToastProvider`. Lukt het niet, dan komt de tekst van de fout kaal in het venster.
6. Daarna nog eens `applyNativeAppName`: opent iemand tijdens het starten een tweede venster, dan kan de shell van
   OpenWork de naam in de menubalk intussen teruggezet hebben.
7. Bij het maken van de backend zet `setSuggestedServiceLabels(capabilities.suggestedConnections)` de namen van diensten
   één keer klaar, live en in de demo.

### 6.2 Een ander thema

1. Settings › Appearance of "Switch theme" roept `setTheme(preference)` aan.
2. Die schrijft de sleutel, of haalt hem weg bij `system`; zet `data-theme` en `color-scheme`; en waarschuwt wie
   `useTheme()` gebruikt.
3. Wijzigt het systeem, dan luistert `watchSystemTheme` en past het toe, alleen als de voorkeur `system` is.
4. De twee `theme-color`-regels in `index.html` hangen aan het systeem en veranderen niet mee (BG-12).

### 6.3 Een onderdeel dat later laadt

1. `lazyModule(load)` houdt één belofte vast. `useModule(module, wanted)` geeft het onderdeel zodra het gewenst en geladen
   is, en anders `null`.
2. `overlay.tsx` zet Dialog en AlertDialog bij het inlezen in de rij voor een rustig moment (`whenIdle`).
3. Een menu begint als de gewone knop met `aria-haspopup="menu"`. In een rustig moment wordt het een echt menu; een klik
   haalt dat naar voren en opent het direct (`defaultOpen`).
4. Een tooltip doet hetzelfde, maar alleen op een apparaat dat voldoet aan `(hover: hover) and (pointer: fine)`.
5. Had de knop de focus toen hij vervangen werd, dan zet een `useLayoutEffect` de focus terug op de nieuwe.
6. De rij in `lib/idle.ts` doet één taak per rustig moment, en geen enkele tussen `pointerdown` en `pointerup`.
7. Mislukt het laden, dan blijft de belofte afgewezen staan: `pending ??=` probeert het niet opnieuw. Het onderdeel komt
   dan niet tot de app herstart (afgeleid uit de code). In de gebouwde app komt het bestand van schijf.

### 6.4 Een dialoog

1. `useOpenedOnce(open)`: vóór de eerste keer openen is er niets getekend. Een lijst met een dialoog per rij kost dus niets.
2. Bij het openen gaat de focus naar `initialFocus` of het eerste element. Base UI houdt haar vast, sluit bij esc, en
   zet de focus terug op de knop. `Dialog` en `Sheet` sluiten ook bij klikken ernaast; `ConfirmDialog` is een
   AlertDialog en doet dat niet.
3. Na het sluiten blijft de dialoog bestaan, zodat hij kan wegbewegen.
4. In een groot formulier meet `useMoreBelow` met een `ResizeObserver` en een scroll-luisteraar of er meer dan 1px onder de
   rand zit. Dan vervaagt de onderste 3rem en krijgt de voet een lijn.
5. `forceRender` op de achtergrond zorgt dat een dialoog boven een andere dialoog ook dimt.

### 6.5 Een handeling lukt of mislukt

1. Gelukt: het scherm roept `toast("…")` aan, met `action` voor "Undo". Is de toast nog niet geladen, dan gaat hij in
   `queued` en laadt het onderdeel meteen.
2. Mislukt met een eigen plek: het scherm houdt de zin zelf vast en toont hem bij het veld (`Field` met `error`) of in
   `InlineError`. `InlineError` staat in `features/chat/interaction-cards.tsx`, `features/settings/connections.tsx` en
   `features/settings/personal-connections.tsx`. Alleen de kaarten in `interaction-cards.tsx` gebruiken daar
   `useFailure()` voor: `fail(error)` maakt er met `errorText` een zin van en zet die in het logboek.
3. Mislukt zonder eigen plek: `reportFailure(errorText(error), { action })`. `FailureNotice` tekent de ene melding boven
   de pagina, met `role="alert"`, of `role="status"` als het om een slot gaat (`blocked`). Een slot gaat niet in het logboek.
4. De knop in de melding wist haar eerst en doet daarna zijn werk.
5. Bij een nieuwe route roept `app-shell.tsx` `clearFailure(FAILURE_CARRIES_MS)` aan: alleen een melding van twee seconden
   of ouder gaat weg.

### 6.6 Van een antwoord van de server naar een zin

1. `attemptRequest` in `app/backend/live/http.ts` kiest de code: `code`, dan `name`, dan een kale `error` die past op
   `/^[a-z0-9_]+$/`, dan `not_found` bij status 404, dan `request_failed`.
2. De zin is `sentenceFor(code)`; anders `userMessage` van de server; anders `copy.errors.server.refused(status)`.
3. Wat de server zelf zei (`userMessage`, `message` of `error`) gaat naar `BackendError.detail`, voor "Technical details".
   Het hele antwoord gaat naar `data`.
4. Geen verbinding of een afgebroken verzoek is de code `network`. Een 503 met `starting` of
   `engine_v2_preview_not_running` (`STARTING_CODES`) betekent dat de engine nog start; beide hebben dezelfde zin.
5. `errorText(error)`: een `BackendError` geeft zijn eigen zin, een `TypeError` die van `network`, en al het andere
   `copy.errors.generic`. Een mislukte `fetch` is ook een `TypeError`, dus een fout in de app zelf leest dan als een
   onbereikbare server (BG-25).
6. Een handeling voor het team gaat eerst langs `teamErrorText(error, action)` in `features/tasks/team-errors.ts`:
   `copy.team.refused[action][code]`, dan `copy.team.errors[code]`, dan `errorText`.
7. Gestopte teamkennis gaat langs `stoppedSentence(status)` in `features/brain/model.ts`: een zin met de gegevens van de
   server, dan de zin bij de code, dan de algemene.

### 6.7 Een andere pagina

1. `PageTitle` zet de titel van het venster met `useDocumentTitle`, als de titel een tekst is.
2. `app-shell.tsx` kijkt na 300 en 700 ms of de focus nog ergens staat. Zo niet, dan gaat ze naar `[data-page-title]`,
   zonder te scrollen. Bij de eerste pagina gebeurt dit niet.
3. Staat een pagina in een tabblad van een project, dan zet `TopBar` haar knoppen via een portal in de kop van het project
   (`TopBarHost`, naast de tabbladen) en tekent ze zelf geen kop.

### 6.8 Een kaart met een vraag

1. Komt de focus door de app op een kaart (`focusCard`), dan onthoudt `scripted` het tijdstip tot de focus weggaat.
2. `cardKeys` negeert een toets met Cmd, Ctrl of Alt (Shift niet), in een tekstveld, op een knop, link, keuzelijst, menu
   of lijst in de kaart, en een ingehouden toets. Zo houdt een knop met de focus haar eigen Enter. Een keuzerondje laat
   de toets door naar de kaart.
3. Enter binnen `SCRIPT_FOCUS_GRACE_MS` na zo'n focus doet niets; voor cijfers geldt die wachttijd niet. Esc doet niets
   zolang de focus van de app kwam, behalve als weigeren niets kan versturen (`escapeSafe`).
4. Een druk op de kaart (`ownCardFocus`) maakt de focus van de gebruiker; vanaf dan telt esc.

### 6.9 Een stuk opgemaakte tekst

1. Terwijl de AI schrijft, sluit `closeOpenMarkdown` een open codeblok, `` ` ``, `**` of `*` op de laatste regel.
2. `renderMarkdown` maakt HTML met `marked` (`gfm`, zonder harde regeleinden) en schoont op met DOMPurify. Verboden:
   `style`, `form`, `input`, `button`, `iframe` en `img`, en het attribuut `style`.
3. Twee haken van DOMPurify: een `file:`-link wordt een kaal pad; een weblink verhuist naar `data-external-href`, met `#`
   als adres. Elke link krijgt `rel="noopener noreferrer"`.
4. `ProseHtml` zet na het tekenen een kopieerknop in elk codeblok, tenzij `copyCode={false}` (tijdens het schrijven).
5. Bij een klik met de linker- of middelste knop: een weblink naar `backend.desktop.openUrl`; anders mag het scherm eerst
   (`onLink`, bijvoorbeeld een bestand in het zijpaneel); anders geeft de app alleen `http:`, `https:` en `mailto:`
   zelf door. Een andere link houdt haar gewone gedrag (`target="_blank"`) en loopt door naar de desktopschil. De waarde van
   `data-external-href` wordt bij de klik niet opnieuw getoetst, ook niet als ruwe HTML haar meebracht
   ([documentpaneel](../documentpaneel/plan.md), §6.6).

## 7. Contracten

Dit onderwerp heeft geen eigen routes, geen eigen hulpmiddelen voor de AI en geen gebeurtenissen. Het levert functies,
onderdelen, namen in de HTML en de afspraak over fouten.

### 7.1 Van server naar app: een fout

De meeste routes geven bij een fout deze vorm:

```json
{ "code": "proposal_not_found", "message": "No such proposal.", "userMessage": "…" }
```

Niet elke route doet dat. Sommige sturen alleen `{ "error": "een_code" }` of een `name`; `userMessage` is overal
optioneel. De app leest al die vormen (§6.6, stap 1). Nieuwe routes gebruiken `code`.

| Veld | Type | Betekenis |
|---|---|---|
| `code` | tekst, kleine letters en `_` | **Het contract.** De app kiest hier haar zin bij |
| `message` | tekst, meestal Engels | Voor het logboek en "Technical details" |
| `userMessage` | tekst, optioneel, Nederlands | Terugval: alleen in beeld bij een code die de app niet kent |
| andere velden | vrij | Gegevens bij de code, voor de app in `BackendError.data` (bijvoorbeeld `offered` bij `host_key_mismatch`) |

`BackendError` (`app/backend/types.ts`): `code: string`, `message: string` (de zin), `status: number | null`,
`detail: string | null`, `data: unknown`. De tabel van alle codes en zinnen: bijlage E van [spec.md](spec.md). Per route
staan de codes in het onderwerp dat de route heeft en in
[frontend-contract-en-demo](../frontend-contract-en-demo/plan.md).

Codes waarvan de zin bij een scherm hoort in plaats van in `copy/server.ts` (`SCREEN_SENTENCES`):

| Code | Zin uit `copy` |
|---|---|
| `invalid_name`, `name_too_long`, `project_exists` | `newProject.nameInvalid`, `.nameTooLong`, `.nameTaken` |
| `personal_missing` | `brain.personalMissing` |
| `already_shared`, `not_a_project_folder`, `receive_only` | `brain.shared.already`, `.notAProjectFolder`, `.receiveOnly` |
| `job_not_found` | `brain.shared.problems.sentences.interrupted` |
| `proposal_not_found` | `brain.proposal.gone` |
| `version_missing`, `share_changed`; `share_decided` | `share.errors.changed`; `share.errors.decided` |
| `connection_sign_in_failed`, `…_expired`, `…_unavailable` | `settings.connections.signInFailed`, `.signInExpired`, `.signInUnavailable` |

### 7.2 Functies die overal aan te roepen zijn

| Functie | Bestand | Invoer | Effect of uitvoer |
|---|---|---|---|
| `toast` | `ui/toast.tsx` | `title: string`, `{ action?: { label, onClick } }` | Een bevestiging. Nooit een fout |
| `reportFailure` | `ui/failure.tsx` | `sentence: string`, `{ action?, blocked? }` | De melding bovenaan; in het logboek als `failure: <zin>`, behalve bij `blocked` |
| `clearFailure` | idem | `olderThan = 0` (ms) | Wist de melding als ze minstens zo oud is |
| `errorText` | `lib/errors.ts` | `unknown` | Eén zin, nooit ruwe tekst |
| `useFailure` | idem | – | `{ failure, fail(error), clear() }` voor een fout naast de actie; nu alleen in `interaction-cards.tsx` |
| `sentenceFor` | `app/backend/errors.ts` | `code: string \| null` | De zin of `null` |
| `serverError` | idem | `code: KnownCode`, `status?`, `detail?` | Een `BackendError`. `KnownCode` bevat alleen codes met een zin: een ontbrekende zin is een typefout |
| `pick` | `lib/pick.ts` | tabel, sleutel | De waarde, alleen bij een eigen sleutel (`Object.hasOwn`), anders `null` |
| `recordError`, `recentErrors`, `watchErrors` | `lib/recent-errors.ts` | tekst; –; – | Het foutenlogboek |
| `readTheme`, `applyTheme`, `setTheme`, `watchSystemTheme`, `useTheme` | `lib/theme.ts` | `ThemePreference` = `"system" \| "light" \| "dark"` | Zie §6.2 |
| `cn` | `lib/cn.ts` | klassen of niets | Samengevoegde klassen; de laatste wint |
| `lazyModule`, `useModule`; `whenIdle`, `useIdleReady`; `useOpenedOnce` | `lib/lazy-module.ts`, `idle.ts`, `use-opened-once.ts` | – | Zie §6.3 |
| `useMediaQuery`, `SMALL_UP`, `DESKTOP`, `WIDE`, `scrollBehavior` | `lib/use-media.ts` | een media-query | Grenzen 640, 920 en 1280px (`WIDE`: de tweede kolom op For you); `auto` bij minder beweging, anders `smooth` |
| `SCROLLER`, `scrollerOf`, `scrollToTop`, `inView` | `lib/scroller.ts` | elementen | Zet alleen de scrollpositie van het gebied met `data-scroller`; nu is dat het gesprek |
| `cardKeys`, `focusCard`, `ownCardFocus` | `lib/card-keys.ts` | `{ enter?, escape?, escapeSafe?, digit? }` | Zie §6.8 |
| `renderMarkdown`, `closeOpenMarkdown`, `externalLinkHref`, `webLinkHref`, `EXTERNAL_HREF_ATTR` | `lib/markdown.ts` | tekst of adres | Zie §6.9 |
| `isMac`, `fileManager`, `MOD`, `SHIFT`, `chordLabel`, `windowButtonsOnRight` | `lib/platform.ts` | – | `finder`, `explorer` of `files`; "⌘⇧N" of "Ctrl+Shift+N" |
| `applyNativeAppName` | `lib/native-app-name.ts` | naam | Alleen op macOS: `invokeDesktop("__applyBrandAppName", naam)`. Gooit nooit |
| `setSuggestedServiceLabels`, `suggestedServiceLabel` | `lib/service-labels.ts` | `{ name, label }[]`; naam | Label of `undefined` |

### 7.3 Methoden van de backend die dit deel gebruikt

| Methode | Live | Demo | Fout |
|---|---|---|---|
| `backend.desktop.openUrl(url)` | `openExternal` van de shell; zonder shell een nieuw tabblad | nieuw tabblad met `noopener,noreferrer` | `{ ok: false }` zonder `pending` wordt de code `open_failed` |
| `backend.desktop.openFolder(path)` | `__openPath` van de shell | doet niets | Een tekst als antwoord is een fout; de app toont `copy.ui.openFolder.failed` |
| `backend.capabilities.revealPath` | waar in de desktop-app | onwaar | – |
| `backend.capabilities.suggestedConnections` | uit de build | uit de demo | – |

`ExternalLink` en `ProseHtml` melden een fout met `reportFailure`. `ExternalLink` tekent niets als `openableLink(url)`
(`today/model.ts`) geen webadres vindt.

### 7.4 Onderdelen

Alle maten: bijlage D van [spec.md](spec.md). Een onderdeel met één keuze controleert of de gemelde waarde echt in de
lijst staat, zodat er geen typeomzetting nodig is.

| Onderdeel | Eigenschappen | Bouw en bijzonderheden |
|---|---|---|
| `Button` | `variant`: `primary`, `secondary` (standaard), `outline`, `ghost`, `quiet`, `link`; `size`: `sm`, `md` (standaard), `lg`, `icon-sm`, `icon`, `icon-lg`, `icon-xl` | `type="button"` en `data-variant`. `outline` is gelijk aan `secondary`. `sm` 28px, `md` en `lg` 34px. Indrukken schaalt naar 0,96; alleen `primary` komt 1px omhoog; `ghost` wordt rood bij aanwijzen. Uit: 45% zichtbaar, maar `primary` krijgt een vlakke grijze vulling |
| `TEXT_LINK` | – | De ene stijl voor een tekstlink: neutraal en onderstreept |
| `IconButton` | `label` (verplicht), `variant`: `canvas` of `chrome`, `pressed` | `canvas` is een cirkel van 32px met rand, `chrome` een vierkant van 28px op de shell |
| `LockedButton` | `label`, `reason`, `testId`, `variant?`, `size?` | Een slot in plaats van het icoon. De omhullende `span` draagt de tooltip, omdat een knop die uit staat geen muis ziet; de reden is ook `aria-describedby` |
| `Input`, `Textarea` | die van HTML, `size`: `md` of `lg` | Op telefoonbreedte 16px, anders zoomt de browser in |
| `Field` | `label`, `hint?`, `error?`, `optional?`, `size?`, `children(id, describedBy)` | De fout vervangt de uitleg en heeft `role="alert"`. Het scherm moet `describedBy` zelf doorgeven |
| `SecretInput` | `id`, `placeholder?`, `disabled?`, `invalid?`, `describedBy?`, `testId?`, `size?`, `autoFocus?`, `onPresenceChange?`, `onSubmit?`; via de ref `take()`, `has()`, `focus()`, `clear()` | Niet door React beheerd. `take()` geeft de waarde één keer en leegt het veld. `autocomplete="off"`, `data-1p-ignore` en `data-lpignore`. Enter verstuurt het formulier, ook als de knop uit staat |
| `Dialog` | `open`, `onOpenChange`, `title`, `description?`, `footer?`, `size`: `md`, `lg`, `xl`; `variant`: `default` of `hero`; `eyebrow?`, `initialFocus?` | Onder 640px een vel van onderaf. `hero` heeft hoeken van 18px, een grotere titel en de vervagende rand |
| `ConfirmDialog` | `open`, `onOpenChange`, `title`, `body?`, `confirmLabel`, `onConfirm`, `busy?`, `tone`: `danger` (standaard) of `primary` | AlertDialog: altijd in het midden, `max-w-sm` en 2rem smaller dan het venster, hoeken 18px, geen grootste hoogte en geen scrollgebied. Klikken ernaast sluit niet (afgeleid: gedrag van Base UI). Open in 150 ms, dicht in 100 ms. Bij `danger` is de bevestiging `ghost` en "Cancel" dus zwaarder |
| `Sheet` | `open`, `onOpenChange`, `side`: `left` of `right`, `label` | Paneel van de zijkant, met ruimte voor de inkeping van het scherm. Zonder eigen breedte 88% van het venster, hoogstens 340px; beide gebruikers geven een eigen breedte mee: de zijbalk `w-[min(88vw,240px)]`, het documentpaneel `w-[min(100vw,36rem)]` |
| `Menu`, `MenuItem`, `MenuSeparator`, `MenuLabel`, `SubMenu` | `trigger`, `align`, `side`; per regel `icon`, `danger`, `disabled`, `shortcut`, `checked`, `reason` | Onderdelen tekenen alleen in een geladen menu. Een submenu opent naar links |
| `Popover`, `PopoverClose` | `trigger`, `label?`, `open?`, `onOpenChange?`, `side`, `align`, `initialFocus?`, `modal?` | `modal` houdt de focus vast (kiezers met invoer) |
| `Tooltip` | `label`, `shortcut?`, `side`, `delay` (400) | Het kind moet één element zijn dat ref en handlers doorgeeft; een samengesteld onderdeel als `Select` raakt zijn plek kwijt |
| `Select` | `value`, `onValueChange`, `items: { value, label, hint?, disabled? }[]`, `label`, `variant`: `field` of `pill` | Vinkje bij de keuze |
| `SegmentedControl` | `value`, `items`, `label`, `size`: `sm`, `md`, `lg`; `fill?`, `wrap?`, `scroll?` | Base UI RadioGroup |
| `ChoicePills` | `value`, `items` met `lockedReason?`, `label?` of `labelledBy?`, `size`: `md` of `lg` | Op slot: slot, tooltip en beschrijving |
| `RadioCards` | `value`, `items: { value, label, hint?, icon? }[]`, `label` | Gekozen rij: blauwe lijn van 45% en een tint van 3% |
| `Checkbox` | `checked`, `onCheckedChange`, `children` (de tekst), `label?` (alleen `aria-label`), `trailing?`, `disabled?`, `className?` | De hele regel is het doel, op een aanraakscherm 40px hoog |
| `Switch` | `checked`, `onCheckedChange`, `label`, `disabled?`, `id?` | 32 bij 20px; alleen op een aanraakscherm vergroot `::after` het raakvlak tot 44 bij 44px |
| `Tabs`, `TabPanel` | `value`, `items: { value, label, count?, icon?, href? }[]`, `variant`: `pill`, `stone`, `underline` | Met `href` is een tab een echte link en `activateOnFocus` uit. De lijst scrolt de actieve tab zelf in beeld, zonder `scrollIntoView` |
| `Command`, `CommandInput`, `CommandList`, `CommandGroup`, `CommandItem`, `CommandFooter` | `query`, `onQueryChange`, `onHighlight?`, `autoHighlight?` | Combobox die altijd open is. Na het typen is de eerste treffer gemarkeerd, tenzij `autoHighlight` uit staat; ervoor niets. Een keuze schrijft haar label niet in het zoekveld (`item-press` wordt genegeerd) |
| `Disclosure` | `label`, `open?`, `defaultOpen?`, `trailing?`, `size`, `keepMounted?` | Het label verklapt de inhoud niet |
| `Callout` | `label` (soort kaart), `title`, `icon?`, `kicker?`, `badge?`, `chip?`, `state?`, `actions?`, `link?`, `decision?`, `kind`: `question` of `approval`, `tone`: `neutral` of `failure`, `keyShortcuts?`, `inPage?`, `testId?` | `role="group"` met naam uit soort en titel en beschrijving uit `state`. Alleen de inhoud scrolt, tenzij `inPage` |
| `Chip`, `DoneBadge`, `StatusChip` | `icon?`, `mono?`, `size?`; –; `status`: `idle`, `running`, `waiting`, `failed`, `locked`, `label?`, `detail?`, `pill?` | Icoon en woord samen. `idle` zonder label tekent niets |
| `SessionStatusIcon`, `sessionGlyph`, `sessionGlyphWord` | `status`: `idle`, `running`, `waiting`, `ready`, `error`; `selected?` | Voorrang in `sessionGlyph(status, unreadDone)`: fout, wacht, loopt, klaar, rust |
| `Skeleton`, `Spinner`, `Kbd`, `KbdRow`, `EmptyState`, `Row`, `Section`, `InlineError`, `Locked`, `MetaLine` | zie `ui/misc.tsx` | `Kbd` verdwijnt bij een grove aanwijzer; `pointer-coarse:inline-flex` zet hem terug. `MetaLine` leest een komma voor in plaats van de punt |
| `Avatar`, `initials` | `name`, `size`: `sm` of `md`, `label?` | Zonder `label` onzichtbaar voor schermlezers. De naam wordt gesplitst op witruimte, punt, liggend streepje en koppelteken. Tussenvoegsels (`PARTICLES`): van, de, der, den, het, ten, ter, te, op, in, 't, 's, von, da, di, du, la, le. Een e-mailadres telt tot de `@`; leeg wordt "?" |
| `Progress` | `value` (of `null`), `max?`, `label`, `valueText?`, `caption?`, `tone`: `neutral`, `warning`, `exceeded` | – |
| `PageHeader`, `PageTitle`, `Crumbs`, `TopBar`, `TopBarHost` | `title`, `eyebrow?`, `crumbs?`, `actions?`, `children?` | De balk is `100cqw` breed vanuit de paginakolom, dus het omringende vak is een container (`wsmain`) en `main` heeft `overflow-x-hidden` |
| `PromptDialog` | `title`, `label`, `initialValue?`, `submitLabel`, `onSubmit(value): Promise` | Eén waarde; blijft open bij een fout |
| `ProjectIcon` | `icon`, `color`, `size`: `sm`, `md`, `lg` | Zet `data-project-color`; onbekend icoon wordt `Folder` |
| `ExternalLink`, `OpenFolderButton`, `ProseHtml`, `BrandMark` | `url`, `label`; `path`; `html`, `onLink?`, `copyCode?`; – | Een weblink is een knop, geen `<a>` (§11) |

### 7.5 Namen in de HTML

| Naam | Waar | Waarvoor |
|---|---|---|
| `data-theme` | `<html>` | Licht of donker |
| `data-titlebar="tabs"` of `"strip"` | vensterbalk; balk van de eerste start | Slepen van het venster en ruimte voor de vensterknoppen |
| `data-page-title` | `h1` van een pagina | Doel voor de focus |
| `data-scroller` | scrollgebied van het gesprek (`features/chat/chat-view.tsx`) | `lib/scroller.ts` |
| `data-content-card`, container `wsmain` | de werkplek | Breedte van de balk en de smalle marges |
| `data-project-color` | icoon, kiezer | Zet `--project-solid`, `--project-soft` en `--project-ink` |
| `data-external-href` | link in opgemaakte tekst | Het echte adres |
| `data-variant`, `data-status`, `data-tone`, `data-decision`, `data-more-below` | knop, status, kaart, dialoog | Voor tests en opmaak |
| `.openwork-electron`, `.openwork-platform-mac`, `-windows`, `-linux`, `data-window-fullscreen` | `<html>`, gezet door de shell van OpenWork | Titelbalk: links 84px vrij op macOS (niet in volledig scherm), rechts 148px elders |

Testnamen die een contract zijn met `apps/bonzaiwork/scripts/smoke-packaged.mjs`: `litellm-key-input`,
`litellm-key-submit`, `litellm-server`, `project-name`, `help-menu`, `composer-input`, `composer-send` en
`chat-messages`. Andere vaste testnamen uit dit deel: `page-bar`, `failure-notice` en `open-folder`.

### 7.6 De teksttabel

`copy` is één object, `as const`. Elke waarde is een tekst, een functie die een hele zin geeft, of (bij stappen) een paar
`[verleden, tegenwoordig]`. Omvang: 2055 teksten, waarvan 272 functies.

| Blok | Bestand | Inhoud |
|---|---|---|
| `appName`, `time`, `boot`, `nav`, `home`, `today`, `shell`, `project`, `attention`, `onboarding`, `keys`, `projects`, `newProject`, `colors`, `icons`, `chatList`, `chat`, `permission`, `question`, `settings`, `routines`, `feedback`, `palette`, `brain`, `share`, `ui`, `common`, `errors.generic`, `errors.chat` | `app/copy.ts` | De meeste schermen |
| `errors.server` | `copy/server.ts` | Zin per code van de server |
| `team` | `copy/team.ts` | Handelingen in de lijst van het team: `errors`, `refused`, `tick` |
| `tools` | `copy/tools.ts` | Stappen van een beurt, in twee tijden |
| `starters` | `copy/starters.ts` | Vier voorbeeldprojecten en drie voorbeeldroutines |
| `ui2.shell`, `.session`, `.project`, `.home`, `.global` | `copy/shell.ts`, `session.ts`, `project.ts`, `home.ts`, `global.ts` | De schermen sinds v2. De naam `ui2` is gebleven |
| `problemCopy`, `TEAM_KNOWLEDGE`, `TEAM_KNOWLEDGE_TITLE` | `copy/problems.ts` | Zinnen over gestopte teamkennis; rechtstreeks geïmporteerd |

Vaste woorden als constante in `app/copy.ts` of `copy/problems.ts`: `TEAM_KNOWLEDGE` ("team knowledge"), `DEFAULT_MODEL`
("Default model"), `CHOOSE_ANOTHER_MODEL`, `showMore(n)`, `PROJECT_REMOVE_BODY`, `commandNames` en `listNames` ("A, B
and C"). De grens in de zin over een te lange mapnaam komt uit `PROJECT_FOLDER_NAME_MAX` van `@bonzaiwork/policy`. Niet
elke zin gebruikt die constanten: `brain.shared.removeBody` in `app/copy.ts` schrijft "team knowledge" zelf, en
`copy/shell.ts`, `copy/project.ts` en `showAllLines` hebben een eigen "Show … more" (BG-26). `satisfies Record<…>`
dwingt af dat elke soort fout, elk icoon, elke soort in de geschiedenis en elke stand van effort een tekst heeft.

### 7.7 Van een stap van de AI naar een zin

`lib/tools.ts` › `describeTool(part)` geeft `{ kind, verb, object, code, service }`; `toolSentence` maakt er een zin van.

| Regel | Waarde |
|---|---|
| Verborgen (`HIDDEN_TOOLS`) | `todowrite`, `todoread`, `invalid`, `openwork_context`, `openwork_query`, `question`; ook het lezen van het register en de skills van het team (`isTeamSystemFile`) |
| Lengte van het voorwerp | opdracht 56, webzoekvraag 48, zoekwoord 40, deeltaak 60 tekens, dan "…"; een actie van een connectie 48. De standaard van 64 in de functie gebruikt niemand |
| Opdracht met eigen `description` | die tekst, letterlijk |
| Gestopt | `/^(gestopt\|aborted\|interrupted\|cancel)/i` op de fouttekst |
| Geweigerd | `/^(geweigerd\|denied\|rejected)/i` |
| Oplossing (`stepFixKind`), eerste die past | `locked`, `missing`, `access`, `signIn`, `timeout`, `tooLarge`; zin uit `copy.chat.stepFix` |
| Hersteld (`isRecoveredStep`) | een mislukte wijziging telt niet meer als elk bestand later in de beurt wel gewijzigd is (FR-170); `unresolvedFailures` geeft wat overblijft |
| Naam van een dienst | eerst de build, dan de vaste lijst in `serviceName`, dan de naam met een hoofdletter; `my_` is nooit zichtbaar |

### 7.8 Wat de server en de AI zeggen

De hulpmiddelen zelf (invoer, uitvoer, fouten) staan in [teamkennis](../teamkennis/plan.md), [my-agent](../my-agent/plan.md)
en [taken](../taken/plan.md). Voor teksten geldt:

| Plek | Inhoud | Regel |
|---|---|---|
| `brains/messages.ts` | `remoteProblemMessage`, `fetchProblemMessage`, `checkProblemMessage`, `SYNC_MESSAGES`, `INCOMING`, `NOT_AT_ONCE`, `SHARE_MESSAGES`, `megabytes` | Wat er gebeurde en wat je kunt doen. De tekst van git of SSH gaat alleen naar het logboek. `key_locked` en `ssh_missing` hebben op Windows (`win32`) een andere zin |
| `policy/shared-layer-messages.ts` | `SHARED_LAYER_MESSAGES`: `offline`, `fetchOffline`, `fetchUnreachable`, `notABrain`, `hostChanged` | In het beleidspakket, omdat server en demo ze allebei gebruiken |
| `policy/team-action-titles.ts` | **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) `TEAM_ACTION_TITLES`: `todo_done` "Taak afgevinkt", `todo_open` "Taak weer open", `todo_shared` "Taak gedeeld", `note_restored` "Notitie teruggezet" | Vaste titel van een vastlegging, met daaronder "Gedeeld via BonzaiWork". Nooit de tekst van de taak zelf |
| `brains/personal.ts` | `appRules(teamKnowledge, remotePersonalStorage)`, `APP_RULES` (beide aan), `composeInstructions` | De kop "# Werken in BonzaiWork", dan "# Persoonlijke instructies van de gebruiker" met eerst een alinea over de map van My agent (`personalPaths`; die komt ook als alleen de engine `AGENTS.md` meebrengt), dan `AGENTS.md` (als de engine die niet zelf vindt), `_meta/voorkeuren.md`, `SOUL.md` en `USER.md`. Boven 32 KiB wordt afgekapt, met daarachter de regel "[Ingekort: …]". Vindt de engine `AGENTS.md` zelf, omdat My agent in de thuismap staat, dan telt dat bestand niet mee voor het afkappen; is het totaal dan te groot, dan is er alleen een `warning` (FR-161) |
| `brains/mcp.ts`, `brains/share.ts` | `BRAIN_TOOLS`, `SHARE_TOOL` | Beschrijving en antwoord Nederlands; een weigering heeft `isError` en zegt wat de AI dan wel doet |
| `today/mcp.ts`, `today/service.ts` | `TODAY_TOOLS` (13), `TodayError`, `SHARE_SENTENCES` | Dezelfde zin gaat naar de AI en als `message` en `userMessage` naar de app (`today/hooks.ts` › `failure`). Zonder teamkennis hebben vier hulpmiddelen een andere beschrijving |
| `today/agent.ts` | opdrachten van de drie rondes, `startPrompt`, `cleanupPrompt` | Inhoud voor de AI; staan als bericht in de sessie |

## 8. Achtergrondwerk en tijden

Er is geen periodieke taak. De tijden hieronder spelen in het venster; de grenzen voor instructies en notities in de server.

| Wat | Waarde | Constante of plek |
|---|---|---|
| Rustig moment, uiterlijk; zonder `requestIdleCallback` | 2.000 ms; 16 ms | `schedule` in `lib/idle.ts` |
| Toast; met een knop; tegelijk | 3.500 ms; 6.000 ms; 3 | `toast` en `ToastHost` in `ui/toast.tsx` |
| Fout blijft staan bij een nieuwe pagina | jonger dan 2.000 ms | `FAILURE_CARRIES_MS` in `features/shell/app-shell.tsx` |
| Focus naar de titel | na 300 en 700 ms | `app-shell.tsx` |
| Enter na focus door de app | na 300 ms | `SCRIPT_FOCUS_GRACE_MS` in `lib/card-keys.ts` |
| Tooltip | 400 ms, per plek te wijzigen | `delay` in `ui/tooltip.tsx` |
| Vinkje op een codeblok | 1.500 ms | `useCodeCopyButtons` in `parts/prose-html.tsx` |
| Dialoog en popover open; bevestiging; menu en keuzelijst; paneel | 240; 150; 180; 200 ms | klassen in `ui/overlay.tsx`, `popover.tsx`, `menu.tsx`, `select.tsx` |
| Sluiten | 75 ms (menu, keuzelijst, popover), 100 ms (dialoog, bevestiging), 150 ms (paneel) | idem |
| Kaart verschijnt | 180 ms | `.bw-enter` |
| Stip; cursor; draaiende boog; glans op de lopende stap | 1,3 s; 0,9 s; 950 ms; 1,8 s | `.bw-pulse`, `.bw-cursor` en `.bw-streaming`, `.bw-spin`, `.bw-shimmer` |
| Minder beweging | elke duur 1 ms, één herhaling; stip, cursor en boog staan stil | `@media (prefers-reduced-motion: reduce)` |
| Foutenlogboek | 20 regels van 500 tekens; een directe herhaling één keer | `LIMIT` in `lib/recent-errors.ts` |
| Bewaarde opgemaakte teksten | 200, alleen bronnen korter dan 20.000 tekens | `CACHE_LIMIT` in `lib/markdown.ts` |
| Relatieve tijd | 45 s, 1 uur, 6 uur of dezelfde dag, 7 dagen | `relativeTime` in `lib/format.ts` |
| Persoonlijke instructies | 32 KiB | `PERSONAL_INSTRUCTIONS_LIMIT` in `brains/personal.ts` |
| Notitie lezen; schrijven; wijziging van `USER.md` of `SOUL.md` | 512 KiB; 256 KiB; 8 KiB | `MAX_READ`, `MAX_WRITE`, `MAX_IDENTITY` in `brains/mcp.ts` |
| Verzoek aan de server | 30 s | `attemptRequest`; het geduld bij het starten (45 s) staat in [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md) |
| Opvragen opnieuw proberen; wijzigen | 1 keer; nooit | `QueryClient` in `app/main.tsx` |

## 9. De app

### 9.1 Wat waar in beeld komt

| Plek | Onderdeel | Bestand |
|---|---|---|
| Boven de pagina, in de werkplek | `EngineBanner`, daaronder `FailureNotice` | `features/shell/app-shell.tsx` |
| Onder de kop, gecentreerd | toasts, laag 60 | `ui/toast.tsx` |
| Bovenaan elke pagina | `PageHeader`: balk op laag 20, dan de titel | `parts/top-bar.tsx` |
| Zwevend | dialoog, paneel, menu, popover, tooltip, keuzelijst: laag 50 | `ui/*` |
| Settings › Appearance | rij Theme (`SegmentedControl` met "System", "Light", "Dark") en rij Language | `features/settings/app-settings.tsx` |
| Opdrachtenpalet | "Switch theme" | `features/shell/command-palette.tsx` |

Pagina's met `PageHeader`: For you, Tasks, Projects, een project, Meetings, een overleg, Settings, New session, Sessions
en My agent, Routines op haar eigen adres, en de pagina "niet gevonden" (`app/app.tsx`). Binnen een project tekenen
Routines en teamkennis alleen een `TopBar`, die haar knoppen in de rij met tabbladen zet. Een overleg geeft `PageHeader`
een eigen, zwaardere titel en staat in een kolom van 52rem; het welkomscherm (`features/onboarding/onboarding.tsx`)
heeft een eigen `h1` zonder balk.

### 9.2 Toestanden

| Toestand | Hoe | Waarmee |
|---|---|---|
| De app laadt | Skelet van de shell | `index.html`, en dezelfde opmaak in `ShellSkeleton` (`app/app.tsx`) |
| Een pagina laadt | Grijze blokken in de vorm van de pagina, geen woord | `Skeleton` |
| Leeg | Eén zin en hoogstens één knop | `EmptyState` |
| Fout met een plek | Rode zin met icoon, `role="alert"` | `InlineError`, `Field error`, `ProblemLine` |
| Fout zonder plek | Rode regel boven de pagina | `reportFailure` |
| Op slot | Neutraal, slot en reden | `LockedButton`, `Locked`, `ChoicePills` met `lockedReason`, `MenuItem` met `reason`, `reportFailure` met `blocked` |
| Bezig | Knop uit, of een `Spinner` | per scherm |
| De app start niet | Tekst van de fout, zonder opmaak | `app/main.tsx` |

### 9.3 Capabilities, query-sleutels en het apparaat

- Capabilities: `revealPath` (zonder die staat de mapknop er niet) en `suggestedConnections` (namen van diensten).
- Dit deel heeft geen eigen query-sleutels. `features/tasks/team-errors.ts` leest de naam voor het team met
  `useBrainAuthor()`; die staat in [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md).
- Op het apparaat staat alleen `bonzaiwork.theme`.

### 9.4 De demo

- Dezelfde onderdelen, dezelfde teksttabel en dezelfde zinnen. De meeste fouten maakt de demo met `serverError(code)`.
  Enkele met `new BackendError` en een eigen zin: `host_known`, `invalid_body`, `personal_required`, `not_shared`,
  `no_shared_layer`, `invalid_name`, en de codes voor het team in `demo/team-layer.ts`.
- De inhoud (berichten, notities, antwoorden) is Nederlands en verzonnen, zonder namen van personen
  (`app/backend/demo/`).
- Geen mapknop, geen ruimte voor vensterknoppen en geen naam in een menubalk. Een weblink opent een tabblad.
- Drie schakelaars van de release staan aan: teamkennis, eigen opslag voor My agent en persoonlijke connecties. Er zijn
  dus meer schermen dan in een gewone installatie. Voor `bonzaiworkRootChats` doet de demo niets.

## 10. Schakelaars en koppelpunten

| Schakelaar | Standaard | Effect hier |
|---|---|---|
| Uiterlijk, thema, taal | geen schakelaar | – |
| `bonzaiworkTeamKnowledge` | uit | `appRules` laat de regels over `/delen`, `_gedeeld/` en andere breinen weg; vier hulpmiddelen van Taken krijgen een tekst zonder "team" |
| Opslag van My agent op afstand (`bonzaiworkPersonalRemote`) | uit | `appRules` zegt dat wijzigingen lokaal vastgelegd worden, in plaats van dat de nieuwste versie vóór de beurt wordt opgehaald |
| `bonzaiworkPersonalConnections` | uit | Alleen andere schermen |
| `bonzaiworkRootChats` | uit | Geen ander scherm en geen andere tekst in de app, die de stand niet krijgt; alleen de plaats en context van een nieuwe sessie ([project-chat-root](../project-chat-root/plan.md)) |

Zie [releaseschakelaars](../releaseschakelaars/spec.md). Omstandigheden die het uiterlijk wijzigen zonder schakelaar:
`prefers-color-scheme`, `prefers-reduced-motion`, `(hover: hover) and (pointer: fine)`, `pointer: coarse`, de breedtes
640, 920 en 1280px, en de klassen van de shell op `<html>`.

Koppelpunten:

- **App-shell** tekent `FailureNotice`, zet de container `wsmain` en levert `TopBarHost` via het project.
- **Desktop en verpakking**: `scripts/make-icons.mjs` maakt de iconen uit `public/favicon.svg` en `--primary` in
  `styles.css`. Wijzigt een van de twee, dan moet `pnpm --filter @bonzaiwork/app run icons` opnieuw, en de uitvoer in de
  repository. `--check` vergelijkt zonder browser.
- **Feedback** leest `recentErrors()`; de server schoont op.
- **Ontwikkelproces**: `.claude/agents/ontwerp-teksten-review.md`.

## 11. Ontwerpkeuzes en wat niet gekozen is

| Wat | Waarom | Niet gekozen, en waarom niet | Bron |
|---|---|---|---|
| De export is leidend, maar de app laadt er niets uit | De bundel gebruikt React 18.3.1 als globale naam en CSS met klassen van het prototype; de app heeft React 19 en Tailwind | De bundel inladen | V3-6, [`ontwerpsysteem-leidend`](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) |
| Het nieuwe uiterlijk zonder schakelaar | De eigenaar koos opnieuw één volledige vervanging, in stappen | Achter een vlag, zoals `AGENTS.md` vraagt | V3-1, idem |
| De map van de export blijft van het ontwerpgereedschap; correcties staan in `ui-v3.md` | De map wordt aan dat gereedschap gekoppeld | Fouten in de map zelf verbeteren | V3-6 |
| Donker uit dezelfde rollen, met een gesplitst blauw | Het merkblauw is op een donker vlak te donker voor tekst | Eén blauw houden | V3-10 |
| Base UI voor gedrag, Tailwind voor opmaak | Focus, pijltjes en rollen komen van de bibliotheek; zelfgebouwde kiezers misten die (opmerking in `ui/segmented.tsx`) | Zelf bouwen | `code` |
| Dialogen, menu's, tooltips en toasts buiten het eerste laden | Een lijst zet op elke rij een menu; elk gesloten menu kost al werk (opmerking in `ui/menu.tsx`) | Alles meteen laden | `code` |
| Eén taak per rustig moment, nooit tijdens een druk | Veel kleine onderdelen samen worden anders één lange taak, en een knop mag niet verdwijnen onder een klik | Alles in één keer | `code`, `lib/idle.ts` |
| Een toast bevestigt alleen; een fout staat op haar plek of bovenaan | Een fout die vanzelf verdwijnt, neemt haar oplossing mee | Een rode toast. Elke fout bij haar knop: een gesloten menu of een hook heeft geen plek | [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| Eén melding bovenaan tegelijk | Reden niet vastgelegd | – | `ui/failure.tsx` |
| Elke pagina dezelfde balk en titel | Een pagina met een eigen kop sprong tussen de tabbladen | De zandkleurige band op de projectpagina houden | [`kop-van-elke-pagina`](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md) |
| Geen rode knop; `ghost` wordt rood bij aanwijzen | Rood is voor wat misging. In een bevestiging is "Cancel" zo de zwaarste | Een gevulde rode knop | `ui-v3.md`, "Knoppen" |
| Tekstlinks neutraal | Blauw moet iets betekenen: gekozen, bezig, focus of hoofdknop | Blauwe links | `ui-v3.md`, "Links en tags" |
| Een weblink is een knop, en in opgemaakte tekst een link met `#` | De shell van OpenWork vangt elke klik op `<a href="https://…">` af en stuurt die naar een browserpaneel dat BonzaiWork niet heeft; er gebeurde dan niets | Een gewone link. De shell aanpassen (gouden regel) | `code`, `parts/external-link.tsx` |
| Een script zet alleen de scrollpositie van het gebied zelf: het gesprek via `data-scroller`, het documentpaneel en `Tabs` hun eigen vlak. Alleen de tabbladen in de vensterbalk (`features/shell/tab-bar.tsx`) en de keuzelijst van de composer (`features/chat/composer.tsx`) gebruiken `scrollIntoView`, met `block: "nearest"` | `scrollIntoView` schuift elke ouder mee: in een laag venster verdwenen kop en tabbladen voorgoed. Waarom het op die twee plekken wel gebruikt wordt, is niet vastgelegd | `scrollIntoView` overal | `code`, `lib/scroller.ts` |
| Enter op een kaart telt pas na 300 ms, esc pas na eigen focus | De toets kan nog van het vorige antwoord zijn, en weigeren is niet terug te draaien | Sneltoetsen op het venster | DESIGN P8, A51, `lib/card-keys.ts` |
| De sleutel staat niet in de toestand van React | Zo komt hij niet in ontwikkelgereedschap, een nieuwe tekening of een foutmelding | Een gewoon beheerd veld | `code`, `ui/field.tsx` |
| Het script voor het thema staat in de HTML | Een thema dat na het laden komt, flitst | Alleen in React | `code` |
| App Engels, AI Nederlands | Het ontwerp is Engels en scheidt de taal van de app van die van de inhoud | Nederlandse stukken uit het prototype overnemen: dan spreekt één scherm twee talen | V3-2, [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) |
| Alle teksten in één tabel, als hele zin | Een UX-expert moet een zin kunnen aanpassen zonder code; een zin uit stukken kan hij niet als geheel zien | Zinnen in de schermen | P47, [`woorden-in-de-app`](../../kennisbank/knowledge/besluiten/functies/woorden-in-de-app.md) |
| De server geeft een code, de app de zin | Dan is de zin overal gelijk, live en in de demo, en van één taal | De tekst van de server tonen | V3-2 |
| Teamzinnen niet in de algemene tabel | Dezelfde code (`read_only`, `offline`, `no_access`) komt ook van routes zonder team | Eén tabel voor alles | `code`, `app/backend/errors.ts` |
| Nederlandse serverzinnen voorlopig gebleven | Verschoven tot na de eerste release; verdere reden niet vastgelegd | Eerst alles naar codes | eigenaar, 18 december 2026 |
| De app heet Bonzai, de techniek `bonzaiwork` | Zo raakt niemand gegevens kwijt | "Bonzai Work" of "BonzaiWork" als naam; ook de technische namen wijzigen | V3-14, [`app-naam`](../../kennisbank/knowledge/besluiten/platform/app-naam.md) |
| `/delen` en `/share` op één regel | Opnieuw bevestigd op 18 december 2026; reden niet vastgelegd | Eén naam | A26 |
| Een reviewer die beelden en teksten bekijkt en niets wijzigt | De andere reviewers lezen code, niet het scherm | Alleen de skill `design-spec-review`: die kijkt naar een verschil in code van `apps/app` | [`ontwerp-teksten-review`](../../kennisbank/knowledge/besluiten/platform/ontwerp-teksten-review.md) |

## 12. Verschillen tussen documentatie en code

### 12.1 Documenten en opmerkingen die achterlopen

| Waar | Zegt | De code |
|---|---|---|
| `apps/bonzaiwork/README.md` | Titels 40 en 32px, zandkleur, hoeken 24px, zijbalk 256px, grens 1024px, `nl-NL`, blauwe links, Nederlandse teksten | 30px, 16 en 14px, 240px, 920px, `en-GB`, neutrale links, Engels |
| `architectuur/ui-app.md` | Grens 1024px | 920px |
| Kop van `app/copy.ts`; opmerkingen in `lib/errors.ts`, `lib/tools.ts` en `app/backend/live/http.ts` | Nederlandse zinnen | Engels |
| Naam van een test in `app/backend/live/http.test.ts` | "says brain codes in Dutch" | De app toont ze in het Engels |
| `ui/overlay.tsx`, `ui/field.tsx`, `ui/tabs.tsx` | Dialoog 32px hoeken en 40px titel, veld `lg` 48px, "sand pill" | 18px, 30px, veld `lg` 44px (48px alleen op een aanraakscherm) |
| `ui/overlay.tsx` en `app/styles.css` | `cn()` houdt `rounded-dialog` naast `rounded-window` | `lib/cn.ts` registreert beide als hoek, dus de laatste wint (afgeleid) |
| `parts/external-link.tsx`; `attempt` in `features/settings/shared.tsx`; `features/brain/actions.ts`; `features/today/today-action.ts`; `teamErrorToast` in `features/tasks/team-errors.ts` (ook de naam) | Een fout komt in een toast ("says so in a toast", "a failure becomes an error toast") | `reportFailure` |
| `lib/idle.ts`, `lib/lazy-module.ts` | "CLAUDE.md Performance" | Dat hoofdstuk bestaat niet |
| `copy/shell.ts` | `#/sessions`, `#/new` | `#/sessies`, `#/nieuw` |
| `ui-v3.md` en de reviewer | "access code" | "Bonzai Key" |
| `ui-v3.md` | "Meldingen (toast)" meldt nog fouten | "Fouten (stap 5)" geldt |
| `app/styles.css`, `export/tokens.css` | Groene tekst op tint minstens 6:1 | 5,8:1 |
| Besluit `ontwerpsysteem-leidend` | Veertig onderdelen | 38 in `export/manifest.json`, en een `Cover` met alleen een voorbeeld |

### 12.2 Fouten en halve onderdelen

- `noteName` in `features/brain/model.ts` noemt elk pad dat precies `taken.md` is "Team task list", zonder te kijken naar
  het soort brein of de schakelaar (RG-20).
- `features/project/links-tab.tsx`: na het verwijderen van een link staat de bevestiging in `reportFailure` en een
  mislukte "Undo" in `toast`. Precies omgekeerd (BG-01).
- `park-dialog.tsx` zegt met `toast(copy.today.parkOff)` dat de agent uit staat. Dat hoort `reportFailure` met `blocked` te zijn
  (BG-22).
- Het skelet in `index.html` en `ShellSkeleton` gebruiken `h-14`, `w-64`, `lg:` en `max-w-4xl` in plaats van de maten van
  de shell (BG-02).
- "AI service" staat in `copy.ts` voor de engine (`boot.engineStarting`, `shell.versions`, `shell.engine`,
  `settings.versionEngine` en `settings.technical.engine`) en voor LiteLLM (`newProject.keyUnreachable` en
  `attention.chatFailed.reason.litellm_unreachable`). De code `litellm_unreachable` heeft daarnaast twee zinnen met
  "server": `errors.chat` in `copy.ts` en `serverErrorCopy` in `copy/server.ts` (BG-28).
- `composeInstructions` geeft een `warning` als de instructies te groot zijn, met een eigen zin voor "ingekort" en voor
  "gaat helemaal mee"; de app toont die nergens (BG-14).
- Codes zonder zin in de app: `changed`, `personal_required`, `proposal_stale`, `today_failed`, `unsafe_note` (Nederlands in
  beeld; `changed` komt uit `addTodo` en `setTodoDone` in `today/scan.ts`);
  `harness_off`, `not_personal_brain`, `not_shared`, `feedback_not_found`, `feedback_save_failed` (alleen een nummer)
  (BG-03). `host_known` en `host_not_changed` hebben ook geen zin in de tabel, maar het scherm vangt ze zelf af
  (`link-field.tsx` en `not_changed` in `backend/live/brains.ts`). `invalid_item`, `meeting_not_found` en `team_todo`
  krijgt alleen de
  AI (afgeleid).

### 12.3 Ongebruikt

Geen verwijzing gevonden; neem ze niet als functie over (BG-16).

| Soort | Namen |
|---|---|
| Teksten | `today.focusBreak`, `today.settings.hoursValue`, `shell.today`, `shell.routines`, `shell.version`, `shell.status.waitingShort`, `project.files.folderRoot`, `chat.fork`, `settings.delete`, `brain.harness.saved`, `ui2.shell.tabs.sidebarShow`, `ui2.shell.tabs.sidebarHide`, `ui2.home.forYou.openTasks`; `ui2.project.band.newProject` alleen nog in een test |
| Hulp | `usedCapabilities` in `lib/tools.ts` |
| Mogelijkheden van onderdelen | `wordHidden` van `StatusChip`; `surface="sand"` en de standaardvariant `pill` van `Tabs`; `radius` van `Callout` (schermen geven hem mee, het onderdeel doet er niets mee) |
| Opmaak | klassen `bg-stage`, `bg-surface-hover`, `shadow-starter` en `shadow-starter-hover`; `--electric-on-ink`; de bewegingen `bw-fade`, `bw-pop`, `bw-slide-right`, `bw-slide-left` en `bw-slide-up` |
| Verwijzing naar niets | `--ds-focus-color` in `.bw-code-copy`; de terugval `--blue` geldt |
| Export zonder tegenhanger | `CommandPart`, `CompactionDivider`, `CopySurface`, `MediaCard`, `EmptySession`, `Cover` (BG-17). Ook het merkteken in `export/assets/Logos` wordt niet gebruikt (V3-14) |

## 13. Tests en metingen

De tests zijn voor deze specificatie niet opnieuw gedraaid: de afhankelijkheden waren niet geïnstalleerd. Wat hieronder
staat, komt uit het lezen van de testbestanden.

### 13.1 Draaien

```bash
pnpm --filter @bonzaiwork/app test          # Vitest, alle tests van de app
pnpm --filter @bonzaiwork/app exec vitest run src/copy.test.ts
pnpm --filter @bonzaiwork/app typecheck     # dwingt een zin per bekende code af
cd packages/bonzaiwork-brains && bun test   # zinnen en regels van de breinen
cd packages/bonzaiwork-today && bun test
cd packages/bonzaiwork-policy && bun test
```

### 13.2 Per bestand

| Bestand | Wat het bewijst |
|---|---|
| `ui/primitives.test.tsx` | `cn` houdt eigen hoeken en tekstgroottes; `MetaLine` slaat lege delen over en tekent niets zonder delen; `initials` met tussenvoegsels en e-mail; `ChoicePills` is een radiogroep met een optie op slot die zegt waarom; `Switch` houdt 32 bij 20px met een raakvlak van 44px |
| `ui/failure.test.tsx` | Een fout is een `alert` met een oplossing die wist en uitvoert; sluiten; een nieuwere vervangt; een slot is een `status`; een verse melding overleeft een andere pagina, een oude niet |
| `ui/kbd.test.tsx` | Toetshints verdwijnen op een aanraakscherm, ook met eigen klassen, en kunnen terug |
| `parts/prose-html.test.tsx` | Eén kopieerknop per codeblok, ook na een wijziging; geen tijdens het schrijven |
| `lib/markdown.test.ts` | Open opmaak sluiten; `externalLinkHref` kiest alleen `http`, `https` en `mailto` |
| `lib/native-app-name.test.ts` | Alleen op macOS, en gooit nooit |
| `lib/shortcuts.test.ts` | Eén actie per toetscombinatie en de juiste notatie ([app-shell](../app-shell/plan.md)) |
| `lib/schedule.test.ts` | Een schema in gewoon Engels, met een vreemde tijdzone erbij |
| `lib/tools.test.ts`, `lib/tools.outcome.test.ts` | Namen van stappen en diensten, nooit `my_`; gestopt, geweigerd en mislukt; de oplossing bij een herkende fout |
| `app/copy.test.ts` | Geen tekst bevat `litellm`, `workspace` of `MCP` (hoofdletters maken niet uit) |
| `app/backend/live/http.test.ts` | Bekende code: de zin van de app. Onbekende code: `userMessage`, nooit de Engelse servertekst. Eén zin per code op elke route. Kale 404 is niet gevonden |
| `features/brain/model.test.ts`, `share-model.test.ts`, `harness-model.test.ts` | Zin per code bij gestopte teamkennis met de servertekst alleen als detail; Engelse naam en uitleg voor elke geleverde skill; geen woorden uit git; tweede namen op één regel |
| `features/tasks/tick.test.ts` | Voor elke code van het team een eigen zin, met wat er niet gebeurde |
| `features/chat/announce.test.ts` | Wat een schermlezer over een beurt hoort |
| `features/recordings/recordings.test.tsx` | De titel van een sessie uit een overleg |
| `packages/bonzaiwork-brains/test/personal.test.ts` | Volgorde van de regels en instructies, inkorten boven 32 KiB, de waarschuwing |
| `packages/bonzaiwork-brains/test/share.test.ts` | `APP_RULES` noemt `/delen` en `brein_delen`, verbiedt git en zegt niet dat alles gedeeld wordt |
| `packages/bonzaiwork-brains/test/ssh.test.ts`, `sync.test.ts`, `sharing.test.ts`, `share-routes.test.ts`, `units.test.ts` | Gebruiken de zinnen uit `brains/messages.ts`; hun eigenlijke onderwerp staat in [teamkennis](../teamkennis/plan.md) |
| `packages/bonzaiwork-policy/test/policy.test.ts` | De vier vaste titels uit `TEAM_ACTION_TITLES` |

### 13.3 Wat de test op teksten overslaat

`strings` in `app/copy.test.ts` loopt het object `copy` af en roept elke functie aan met `("x", 2, "y")`. Een functie die
een fout geeft of geen tekst teruggeeft, telt stil niet mee (BG-09):

| Soort | Teksten |
|---|---|
| Geeft een fout op de proefwaarden | `attention.brain.askAgentPrompt`, `settings.methods.commandChip`, `routines.scheduleWords.list`, `palette.crumb`, `brain.harness.kinds.command` |
| Geeft een paar in plaats van een tekst | `tools.usedService`, `tools.searchedService`, `tools.brainSearch` |

### 13.4 Metingen

| Meting | Uitkomst | Hoe |
|---|---|---|
| Teksten | 2055, waarvan 272 functies; 2047 leesbaar met de proefwaarden | Eigen script dat het object afloopt |
| Verboden woorden | 0 in die 2047; ook 0 voor git, repository, repo, branch, commit, merge, push, clone, SSH en terminal | Hetzelfde script |
| Contrast | Bijlage B van [spec.md](spec.md) | Berekend met de WCAG-formule uit de waarden |
| Gelijkheid met de export | Van de 151 namen in `export/tokens.css` staan er 78 in het lichte blok van de app; 53 komen nergens in de app voor. Van de gedeelde namen wijken er in licht twee af: `--muted` en `--ds-danger-soft`; andere verschillen zijn alleen notatie | Vergelijking met een script |

Kleuren en vlakken uit de export die de app niet heeft: `--ds-badge-bg`, `--ds-badge-border`, `--ds-pill-bg`,
`--ds-pill-border`, `--ds-pill-active-bg`, `--ds-bg-pref`, `--ds-border-pref`, `--ds-bg-surface-warm`,
`--ds-border-warm`, `--beige`, `--callout-bg`, `--field`, `--offwhite`, `--rule`, `--user-bg`, `--ink`, `--green`,
`--white` en de schaduw `--ds-shadow-shell`. De andere ontbrekende namen zijn maten. Waarom ze ontbreken, is niet
vastgelegd.

### 13.5 Niet getest

Waarden en contrast, het donkere thema, `lib/theme.ts`, `lib/format.ts`, `lib/idle.ts`, `lib/storage.ts`,
`lib/card-keys.ts` los van de kaarten, `Dialog`, `Menu`, `Tooltip`, `Toast`, `PageHeader`, minder beweging, gelijkheid
van de twee skeletten, taal en woordkeus van teksten, ongebruikte teksten, een echte schermlezer, en het uiterlijk op
Windows en Linux.

`SecretInput` heeft geen eigen test. `onboarding.test.tsx` dekt typen en Enter; dat het veld na `take()` leeg is, wordt
niet nagekeken. De tests van `lib/markdown.ts` en `lib/file-links.ts` toetsen de losse stappen; de weg van een link in
tekst tot wat er bij een klik gebeurt, heeft geen test.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**De export (naslag, niet geladen)**

| Bestand | Rol |
|---|---|
| `export/README.md` | Principes, regels voor tekst en beeld, contract per patroon |
| `export/manifest.json` | De lijst van 38 onderdelen, bestanden en groepen beeld |
| `export/tokens.css`, `export/tokens.json` | De waarden, alleen licht |
| `export/components/<Naam>/README.md`, `preview.html` | Regels en voorbeeld per onderdeel |
| `export/components/bundle.css`, `bundle.js`, `index.d.ts`, `lib/react.production.min.js`, `lib/react-dom.production.min.js` | De bundel met React 18.3.1 |
| `export/api/` | Gemaakte beschrijving per onderdeel, van de waarden en van het beeld. Niet met de hand wijzigen |
| `export/assets/Icons/` (36 iconen en een README), `export/assets/Logos/` (een merkteken en een README) | Beeld |
| `export/bonzai-work-io-craft-prototype.html` | Het prototype |

De mappen in `export/components/`: `ApprovalCard`, `ArtifactCard`, `AssistantMessage`, `Badge`, `Button`, `ChatTable`,
`ClarifyCard`, `CodeCard`, `CommandPart`, `CompactionDivider`, `Composer`, `CopySurface`, `Cover`, `DiffCard`,
`EmptySession`, `FileChip`, `FileOutputCard`, `IconButton`, `JumpToLatest`, `McpChip`, `MediaCard`, `Menu`, `ModelPicker`,
`PanelMarkdown`, `PanelTab`, `PlanCard`, `QueueTray`, `SessionInfo`, `SessionStatus`, `SidebarItem`, `SourceChip`,
`StreamingTrace`, `SubagentCard`, `Toast`, `ToolError`, `UserPrompt`, `VisibilityPill`, `WindowTab`, `WorkedTrace`.

**Start en opmaak**

| Bestand | Rol |
|---|---|
| `apps/bonzaiwork/index.html` | Titel, kleur van de vensterrand, script voor het thema, skelet |
| `apps/bonzaiwork/vite.config.ts`, `package.json` | Bundelen, testen, versies |
| `app/main.tsx` | De start (§6.1) |
| `app/app.tsx` | `ShellSkeleton`, `PageSkeleton`; verder [app-shell](../app-shell/plan.md) |
| `app/styles.css` | Alle waarden, thema's, klassen, titelbalk, projectkleuren, opgemaakte tekst, beweging |
| `apps/bonzaiwork/public/favicon.svg` | De enige bron van het merkteken als bestand |
| `apps/bonzaiwork/scripts/make-icons.mjs` | Iconen van de app uit het merkteken en `--primary` |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De rooktest die de vaste testnamen gebruikt |

**Onderdelen in `ui/`**

| Bestand | Rol |
|---|---|
| `avatar.tsx`, `button.tsx`, `callout.tsx`, `checkbox.tsx`, `chip.tsx`, `choice-pills.tsx` | Initialen; knop; kaart; vakje; tag en status; pillen |
| `command.tsx`, `disclosure.tsx`, `failure.tsx`, `field.tsx`, `icon-button.tsx`, `locked-button.tsx` | Zoeklijst; uitklap; foutmelding; velden; icoonknop; knop op slot |
| `menu.tsx`, `misc.tsx`, `overlay.tsx`, `popover.tsx`, `progress.tsx`, `radio-cards.tsx` | Menu; kleine onderdelen; dialogen en paneel; zwevend vlak; voortgang; keuzerijen |
| `segmented.tsx`, `select.tsx`, `switch.tsx`, `tabs.tsx`, `toast.tsx`, `tooltip.tsx` | Keuzebalk; keuzelijst; schakelaar; tabbladen; bevestiging; hint |
| `failure.test.tsx`, `kbd.test.tsx`, `primitives.test.tsx` | Tests |

**Onderdelen in `parts/`**

| Bestand | Rol |
|---|---|
| `brand.tsx`, `external-link.tsx`, `open-folder-button.tsx`, `project-icon.tsx` | Merkteken; weblink; mapknop; icoon van een project |
| `prompt-dialog.tsx`, `prose-html.tsx`, `prose-html.test.tsx`, `session-status.tsx`, `top-bar.tsx` | Eén waarde vragen; opgemaakte tekst en test; teken van een sessie; kop van een pagina |

**Hulp in `lib/`**

| Bestand | Rol |
|---|---|
| `cn.ts`, `theme.ts`, `storage.ts`, `use-media.ts`, `scroller.ts` | Klassen; thema; opslag op het apparaat; breedtes; scrollen |
| `idle.ts`, `lazy-module.ts`, `use-opened-once.ts` | Later laden |
| `errors.ts`, `recent-errors.ts`, `pick.ts` | Zin bij een fout; logboek; veilig opzoeken |
| `card-keys.ts` | Toetsen op een kaart |
| `markdown.ts`, `markdown.test.ts`, `file-links.ts`, `file-links.test.ts` | Opgemaakte tekst; links naar bestanden van het project ([documentpaneel](../documentpaneel/plan.md)) |
| `format.ts`, `schedule.ts`, `schedule.test.ts` | Datums en getallen; schema's ([routines](../routines/plan.md)) |
| `platform.ts`, `native-app-name.ts`, `native-app-name.test.ts` | Toetsen en bestandsbeheer per systeem; naam in de menubalk |
| `tools.ts`, `tools.test.ts`, `tools.outcome.test.ts`, `service-labels.ts` | Stap naar zin; namen van diensten |
| `shortcuts.ts`, `shortcuts.test.ts`, `router.ts`, `router.test.ts`, `router-history.test.ts` | Horen bij [app-shell](../app-shell/plan.md); dit deel gebruikt `isEditable` en `navigate` |

**Teksten**

| Bestand | Rol |
|---|---|
| `app/copy.ts` | De tabel `copy` en de vaste woorden |
| `copy/global.ts`, `home.ts`, `problems.ts`, `project.ts`, `server.ts`, `session.ts`, `shell.ts`, `starters.ts`, `team.ts`, `tools.ts` | Delen van de tabel (§7.6) |
| `app/copy.test.ts` | De drie verboden woorden |
| `app/backend/errors.ts`, `app/backend/types.ts` (`BackendError`, `PROJECT_COLORS`, `PROJECT_ICONS`), `app/backend/live/http.ts`, `http.test.ts` | Van code naar zin |
| `features/tasks/team-errors.ts`, `tick.test.ts` | Zin per handeling voor het team |
| `features/brain/model.ts`, `model.test.ts`, `problem-line.tsx`, `harness-model.ts`, `harness-model.test.ts`, `share-model.test.ts` | Zinnen over teamkennis; namen van notities en skills |
| `features/chat/announce.test.ts`, `features/recordings/recordings.test.tsx` | Tests op gesproken tekst en titels |

**Waar de app ze ophangt**

| Bestand | Rol |
|---|---|
| `features/shell/app-shell.tsx` | `FailureNotice`, focus na een paginawissel, de werkplek |
| `features/shell/command-palette.tsx`, `features/settings/app-settings.tsx` | Thema kiezen |

**Server en AI**

| Bestand | Rol |
|---|---|
| `brains/messages.ts`, `personal.ts`, `mcp.ts`, `share.ts`, `sharing.ts` | Zinnen; vaste regels; hulpmiddelen; delen |
| `policy/shared-layer-messages.ts`, `policy/team-action-titles.ts` | Zinnen en titels voor server en demo |
| `today/service.ts`, `today/hooks.ts`, `today/mcp.ts`, `today/agent.ts` | Fouten, antwoorden en opdrachten van Taken en de rondes |
| `packages/bonzaiwork-brains/test/personal.test.ts`, `share.test.ts`, `ssh.test.ts`, `sync.test.ts`, `sharing.test.ts`, `share-routes.test.ts`, `units.test.ts`; `packages/bonzaiwork-policy/test/policy.test.ts` | Tests |

**Regels en review**

| Bestand | Rol |
|---|---|
| `docs/bonzaiwork/ui-v3.md` | Besluiten en woordenlijst |
| `docs/bonzaiwork/ui-v2.md` | Vervangen vormgeving |
| `DESIGN.md` | Gedragsregels waar het ontwerp zwijgt |
| `.claude/agents/ontwerp-teksten-review.md` | De reviewer |

### 14.2 Van eis naar code en test

"Reviewer" betekent: geen test, alleen de beoordelaar van schermafbeeldingen. "Geen" betekent: niets bewaakt het.

| Eisen | Code | Test |
|---|---|---|
| FR-001 tot en met FR-005 (bronnen) | `ui-v3.md`, `export/`, `app/styles.css` | Reviewer |
| FR-006 (naam en merkteken) | `copy.appName`, `parts/brand.tsx`, `lib/native-app-name.ts`, `index.html` | `native-app-name.test.ts` |
| FR-007 tot en met FR-012 (kleur) | `app/styles.css`, `ui/callout.tsx`, `ui/button.tsx`; de uitzondering van FR-010 in `features/onboarding/onboarding.tsx` (`bg-shell`, daarin `rounded-window bg-background shadow-card`) | Reviewer |
| FR-013 tot en met FR-018 (thema) | `lib/theme.ts`, `lib/storage.ts`, `index.html`, `features/settings/app-settings.tsx`, `features/shell/command-palette.tsx`, donker blok in `styles.css` | Geen |
| FR-019 (projectkleuren) | `PROJECT_COLORS`, `[data-project-color]` in `styles.css`, `copy.colors` | Compiler voor de namen |
| FR-020 tot en met FR-029 (letters en maten) | `app/styles.css`, `lib/use-media.ts`, `parts/top-bar.tsx`, `features/shell/app-shell.tsx`, `features/chat/chat-view.tsx` (`COLUMN`) | `primitives.test.tsx` voor `cn`; verder reviewer |
| FR-030 tot en met FR-034 (beweging) | `.bw-pulse`, `.bw-cursor`, `.bw-streaming`, `.bw-spin` en de regel voor minder beweging in `styles.css`; `scrollBehavior` | Geen |
| FR-035 (alleen het gebied scrollen) | `lib/scroller.ts`, `ui/tabs.tsx`, `features/shell/tab-bar.tsx`, `features/chat/composer.tsx`, `features/chat/document-panel.tsx` | `chat-view.test.tsx` en `share-card.test.tsx`: een voorstel en een notitie komen in beeld zonder `scrollIntoView` |
| FR-036 tot en met FR-043 (kop) | `parts/top-bar.tsx`, `features/project/frame.tsx`, `features/project/project-page.tsx`, `features/brain/personal-page.tsx` | Geen in dit onderwerp |
| FR-044 (focus na een paginawissel) | `features/shell/app-shell.tsx`, `PAGE_TITLE` | Geen in dit onderwerp |
| FR-045 tot en met FR-050, FR-171 (knoppen en links) | `ui/button.tsx`, `ui/icon-button.tsx`, `ui/overlay.tsx` | Reviewer; het type dwingt `label` op `IconButton` af |
| FR-051, FR-052 (slot) | `ui/locked-button.tsx`, `ui/misc.tsx` (`Locked`) | `failure.test.tsx` (slot is `status`), `primitives.test.tsx` (pil op slot) |
| FR-053 tot en met FR-056 (link en map) | `parts/external-link.tsx`, `parts/prose-html.tsx`, `parts/open-folder-button.tsx`, `app/backend/live/desktop.ts` | `markdown.test.ts` voor welke adressen de app zelf doorgeeft |
| FR-057 tot en met FR-060 (velden) | `ui/field.tsx`, `parts/prompt-dialog.tsx` | Geen |
| FR-061 tot en met FR-063 (sleutelveld) | `SecretInput` in `ui/field.tsx` | `onboarding.test.tsx` voor typen en Enter; leegmaken na `take()` niet |
| FR-064 tot en met FR-069, FR-071 (dialogen) | `ui/overlay.tsx`, `lib/use-opened-once.ts` | Geen |
| FR-070 (knop uit tijdens de handeling) | `ConfirmDialog` met `busy` in `features/projects/projects-page.tsx`, `features/chat/chat-actions.tsx`, `features/brain/project-history.tsx` en `features/brain/brain-tab.tsx`; zonder `busy`, dicht bij de klik, onder meer in `features/settings/group-project.tsx` | Geen: geen test toetst dat de knop uit gaat |
| FR-072 tot en met FR-076 (menu's en lijsten) | `ui/menu.tsx`, `ui/tooltip.tsx`, `ui/command.tsx`, `ui/select.tsx` | Geen |
| FR-077 tot en met FR-081 (keuzes) | `ui/segmented.tsx`, `ui/choice-pills.tsx`, `ui/radio-cards.tsx`, `ui/tabs.tsx`, `ui/checkbox.tsx`, `ui/switch.tsx` | `primitives.test.tsx` |
| FR-082 tot en met FR-086 (status en tags) | `ui/chip.tsx`, `parts/session-status.tsx`, `copy.ui.status`, `copy.ui2.shell.status` | Reviewer |
| FR-087 (initialen) | `initials` in `ui/avatar.tsx` | `primitives.test.tsx` |
| FR-088 (iconen) | `parts/project-icon.tsx`, `copy.icons` | Compiler (`satisfies`) |
| FR-089 (feiten op een regel) | `MetaLine` in `ui/misc.tsx` | `primitives.test.tsx` |
| FR-090, FR-091 (leeg en voortgang) | `EmptyState`, `ui/progress.tsx` | Reviewer |
| FR-092 tot en met FR-094, FR-097 (kaarten) | `ui/callout.tsx`, `.bw-scroll-fade` | Reviewer |
| FR-095, FR-096 (toetsen op een kaart) | `lib/card-keys.ts` | Geen eigen test; kaarten in [chat](../chat/plan.md) en [teamkennis](../teamkennis/plan.md) |
| FR-098 (geen toetshints bij aanraken) | `Kbd`, `KbdRow` | `kbd.test.tsx` |
| FR-099 tot en met FR-101 (toast) | `ui/toast.tsx` | Geen |
| FR-102 (fout op haar plek) | `InlineError`, `Field`, `useFailure`, `features/brain/problem-line.tsx` | Reviewer |
| FR-103 tot en met FR-105 (melding bovenaan) | `ui/failure.tsx`, `app-shell.tsx` | `failure.test.tsx` |
| FR-106 (algemene zin) | `errorText` in `lib/errors.ts` | `http.test.ts` voor fouten van de server |
| FR-107 (logboek) | `lib/recent-errors.ts` | Geen in dit onderwerp |
| FR-108 (eerst een eigen plek) | Regel voor nieuw werk | Reviewer |
| FR-109 (opmaak) | `lib/markdown.ts`, `.bw-prose`, `.bw-prose-lg`, `.bw-prose-panel` | Reviewer |
| FR-110 tot en met FR-112 (opschonen en afsluiten) | `renderMarkdown`, `closeOpenMarkdown`, `externalLinkHref`; `markdownLinkTarget` in `lib/file-links.ts` | `markdown.test.ts` (de keuze van `http`, `https` en `mailto`, los van de klik), `file-links.test.ts` (link naar pad); de weg tot de klik en het verwijderen van formulieren en afbeeldingen heeft geen test |
| FR-113 (kopiëren) | `useCodeCopyButtons` in `parts/prose-html.tsx` | `prose-html.test.tsx` |
| FR-114, FR-115 (skelet) | `Skeleton`, `index.html`, `ShellSkeleton` en `PageSkeleton` in `app/app.tsx` | Geen |
| FR-116, FR-117 (later laden) | `lib/lazy-module.ts`, `lib/idle.ts`, `ui/menu.tsx`, `ui/tooltip.tsx` | Geen |
| FR-118 tot en met FR-131 (taal en woorden) | `app/copy.ts`, `copy/*`, `lib/format.ts`; de woordenlijst in `ui-v3.md` | `copy.test.ts` voor FR-126; verder reviewer |
| FR-132 tot en met FR-135 (code naar zin) | `attemptRequest`, `app/backend/errors.ts`, `ProblemLine` | `http.test.ts` |
| FR-136 tot en met FR-138 (handelingen voor het team) | `features/tasks/team-errors.ts`, `copy/team.ts` | `tick.test.ts` |
| FR-139, FR-140 (gestopte teamkennis, beheerder) | `stoppedSentence` in `features/brain/model.ts`, `copy/problems.ts` | `model.test.ts` |
| FR-141 (geen code zonder zin) | `KnownCode`, `satisfies Record<…>` | Compiler |
| FR-142 tot en met FR-146 (stappen) | `lib/tools.ts`, `copy/tools.ts`, `copy.chat.stepFix` | `tools.test.ts`, `tools.outcome.test.ts` |
| FR-170 (herstelde stap) | `isRecoveredStep`, `unresolvedFailures` in `lib/tools.ts` | `tools.outcome.test.ts` |
| FR-147 (dienst) | `lib/service-labels.ts`, `serviceName` | `tools.test.ts` |
| FR-148 tot en met FR-150 (skills) | `features/brain/harness-model.ts`, `copy.settings.methods` | `harness-model.test.ts`, `model.test.ts` |
| FR-151 tot en met FR-154 (tijden en getallen) | `lib/format.ts`, `copy.time` | Geen |
| FR-155 (schema) | `describeSchedule` in `lib/schedule.ts` | `schedule.test.ts` |
| FR-156, FR-157 (zoeken en sorteren) | `fold` in `lib/format.ts`; `localeCompare(…, "nl")` in de schermen | Geen in dit onderwerp |
| FR-158 (weigering aan de AI) | `brains/mcp.ts`, `brains/share.ts`, `today/mcp.ts` | Tests van de pakketten ([teamkennis](../teamkennis/plan.md), [taken](../taken/plan.md)) |
| FR-159 tot en met FR-161 (vaste regels) | `appRules`, `composeInstructions`; `today/mcp.ts` | `personal.test.ts`, `share.test.ts` |
| FR-162, FR-163 (kaart en sleutel) | `SHARE_MESSAGES`, `brains/sharing.ts` | Tests van [teamkennis](../teamkennis/plan.md) |
| FR-164, FR-165 (zinnen van de server) | `brains/messages.ts` | `ssh.test.ts`, `units.test.ts` gebruiken ze |
| FR-166 (titels van het team) | `policy/team-action-titles.ts` | `policy.test.ts` |
| FR-167 | `app/copy.test.ts` | `copy.test.ts` zelf |
| FR-168 | `.claude/agents/ontwerp-teksten-review.md` | Reviewer |
| FR-169 | `features/onboarding/onboarding.tsx`, `features/projects/project-form.tsx`, `features/shell/user-menu.tsx`, `features/chat/composer.tsx`, `features/chat/chat-view.tsx` | `smoke-packaged.mjs` (niet gedraaid) |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

- Een leeg venster dat `index.html` laadt: [desktop-en-verpakking](../desktop-en-verpakking/spec.md). In de demo is een
  browser genoeg.
- De vorm van een fout (`code`, `message`, `userMessage`): [frontend-contract-en-demo](../frontend-contract-en-demo/plan.md),
  §6.4 en §7.8.
- De export in `docs/bonzaiwork/design-system/`, en bijlage B tot en met E van [spec.md](spec.md).

Dit onderwerp komt vóór elk scherm: [app-shell](../app-shell/spec.md), [chat](../chat/spec.md) en de rest bouwen erop.

### 15.2 Bouwvolgorde

1. `styles.css`: basiswaarden en rollen in licht, dan donker, dan `@theme inline`, de basislaag (body 13px op gewicht 500,
   lettertekens `ss01` en `cv02`, focusrand, smalle schuifbalk) en de regel voor minder beweging.
2. `lib/cn.ts` met de eigen namen. Zonder die uitbreiding ziet `tailwind-merge` `text-nav` als een kleur en gooit het een
   van de twee weg.
3. `lib/storage.ts`, `lib/theme.ts` en het script in `index.html`; dan `main.tsx`.
4. `copy.ts` met `appName`, `common` en `errors`; daarna `lib/pick.ts`, `backend/errors.ts`, `lib/recent-errors.ts` en
   `lib/errors.ts`. Zet `copy.test.ts` er meteen naast.
5. `Button`, `IconButton`, `Field`, `Input`, `SecretInput`, en de kleine onderdelen uit `misc.tsx` en `chip.tsx`.
6. `lib/idle.ts`, `lib/lazy-module.ts`, dan `Dialog`, `ConfirmDialog`, `Sheet`, `Menu`, `Tooltip` en `toast`.
7. `reportFailure` met `FailureNotice`, en de plek ervoor in de shell.
8. De keuzes, `Command`, `Disclosure`, `Callout` met `lib/card-keys.ts`.
9. `PageHeader`, `lib/format.ts`, `lib/markdown.ts` met `ProseHtml`.
10. `lib/tools.ts` en de zinnen van de server en de AI, samen met de onderwerpen die ze gebruiken.

### 15.3 Valkuilen uit de eerste bouw

- **Weblinks doen niets in de desktop-app** als ze een gewone `<a href="https://…">` zijn (§11). Test dit in de shell, niet
  in de browser: daar werkt het wel.
- **Een knop die uit staat**, ziet geen muis. De tooltip met de reden hoort op een omhullend element.
- **Een geneste dialoog** heeft zonder `forceRender` geen gedimde achtergrond.
- **`outline-none` verwijdert ook de focusrand van Tailwind**: zet daarna expliciet `focus-visible:outline-solid`.
- **De hoofdknop heeft een verloop als achtergrondbeeld**: een vlakke kleur bij "uit" werkt pas na `disabled:bg-none`.
- **De balk van een pagina is breder dan haar kolom** (`100cqw`). Vergeet je `overflow-x-hidden` op `main`, dan scrolt de
  pagina opzij.
- **Een `TypeError`** is niet altijd een netwerkfout. Maak van alleen een mislukt verzoek de code `network` (BG-25).
- **Een code als `constructor`** bestaat op elk object. Zoek alleen eigen sleutels op (`pick`).
- **De tekst terwijl de AI schrijft** moet even groot zijn als erna, anders verspringt het antwoord (V3-13).
- **Een sluitteken in opmaak** hoort vóór de spaties: `**vet **` is niet vet.
- **De naam in de menubalk** mag pas na het starten van Electron veranderen, anders zijn opgeslagen sleutels niet meer
  leesbaar (opmerking in `lib/native-app-name.ts`; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **Een ingehouden toets** mag geen tweede kaart beantwoorden: negeer `event.repeat`.

### 15.4 Wat de tests als aanvaller bewaken

- `externalLinkHref` kiest alleen `http`, `https` en `mailto` om zelf door te geven (`markdown.test.ts`). Dat is geen slot:
  zie [documentpaneel](../documentpaneel/spec.md), BG-01, BG-15 en BG-16. Een `file:`-link wordt een kaal
  pad en opent als Markdownbestand in het documentpaneel; `file-links.test.ts` toetst die vertaling, ook voor paden
  buiten het project.
- Een onbekende code toont nooit de ruwe Engelse tekst van de server (`http.test.ts`).
- Niet bewaakt, wel nodig: de hele weg van een link in tekst tot de klik, dat formulieren, knoppen en afbeeldingen uit
  opgemaakte tekst verdwijnen, dat het sleutelveld na `take()` leeg is, en dat een sleutel niet in het foutenlogboek
  komt. Voeg die tests bij een herbouw toe.

### 15.5 Wat je niet moet overnemen

- Alles in §12.3, en de omgekeerde melding bij links in een project (BG-01).
- De oude laag met namen (`--ink-*`, `--sand-*`, `--stone-*`, `--electric-*`, `--background` en verwanten; `text-sm`,
  `rounded-lg`), maar alleen als je elke klasse in de onderdelen van §4.3 meteen op een rol zet. Neem je een onderdeel
  ongewijzigd over, houd dan deze namen als verwijzing naar de rollen (de tabel in §4.3); anders verliest het zijn
  kleur. De projectkleuren blijven nodig, en `sage` heeft dan eigen waarden nodig (bijlage B van [spec.md](spec.md)).
- `TopBar` en `TopBarHost`, als elke pagina meteen `PageHeader` of een tabblad krijgt; de naam `ui2` in de teksttabel; de
  dubbele variant `outline` en de gelijke maten `md` en `lg` van `Button`.
- Twee met de hand gelijk gehouden skeletten. Maak er één bron van met de maten van de shell.
- Twee lijsten met namen van diensten (`serviceName` en `KNOWN_LABELS`).
- Engelse zinnen die niet kloppen (BG-05) en Nederlandse zinnen van de server als terugval (BG-03).
- Het herkennen van "gestopt" en "geweigerd" aan woorden, als de engine een code kan geven (BG-08).

## 16. Open werk

- Vragen voor de eigenaar en de tekstschrijver: OV-01 tot en met OV-08 in [spec.md](spec.md).
- Na de eerste release: de server geeft overal alleen een code, zonder Nederlandse zin (V3-2). **[VOORSTEL]**
- Uit `ui-v3.md`: labels voor schermlezers die uit een woord en een naam zijn samengesteld, als hele zin in de tabel
  (BG-15); `MediaCard` en de afbeeldingenviewer.
- Tests voor §13.5, te beginnen met het thema, `lib/format.ts` en een vergelijking van `styles.css` met
  `export/tokens.css`. **[VOORSTEL]**
- Later, met een eigen ontwerp: de telefoonweergave (V3-11), zie [mobiele-app](../mobiele-app/spec.md).
