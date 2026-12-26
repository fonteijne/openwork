# De shell van de app: plan zoals gebouwd

Hoe de shell gebouwd is: het opstarten, de adressen, het venster, de zijbalk, de tabbladen, het palet en de
sneltoetsen. Wat ze doet en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `RG-…`, `BG-…`, `K…` en `OV-…`
verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd, zonder releaseschakelaar (V3-1). Zoeken in berichten in het palet werkt alleen in de demo **[DEMO]**. De teller bij "Meetings" is gebouwd, maar opnames staan overal op slot **[OP SLOT]**. Tabbladen op een ander apparaat, een echte controle van de gateway en een weergave voor de telefoon zijn niet gebouwd **[VOORSTEL]** |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`ui-v3.md`](../../ui-v3.md) (leidend), [`ui-v2.md`](../../ui-v2.md), [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §4 (achtergrond), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), [`design-system/README.md`](../../design-system/README.md) |
| **Architectuur in de kennisbank** | [`ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) (concept; op punten verouderd, zie §12) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `shell/` | `apps/bonzaiwork/src/features/shell/` |
  | `lib/` | `apps/bonzaiwork/src/lib/` |
  | `ui/` | `apps/bonzaiwork/src/components/ui/` |
  | `desktop/` | `apps/desktop/electron/` (upstream) |

- In de code heet een sessie `Chat` en haar id `chatId`. "Tabblad" is een open sessie in de vensterbalk; "tab" is een
  deel van de pagina van een project.
- Dit onderwerp heeft geen eigen serverroutes en geen eigen hulpmiddelen voor de AI. Het leest alles via de
  backend-interface van de app.
- "Afgeleid uit de code" betekent: geen document of test zegt het, maar het volgt uit wat de code doet.
- De merktekens **[DEMO]**, **[OP SLOT]**, **[VLAG UIT]**, **[VOORSTEL]**, **[OPEN]** en **[NIET GEMETEN]** betekenen
  hetzelfde als in de specificatie.

## 1. Samenvatting

De shell is React-code in de browser of in het venster van Electron. Ze heeft geen eigen server en geen eigen database.

- **Opstarten.** `index.html` toont een skelet zonder script. `app/main.tsx` kiest een backend (echt of demo) en tekent
  `App`. `App` leest de status, de projecten en de gegevens van My agent en teamkennis (`brains`) en kiest dan: skelet, foutscherm, eerste start of shell.
- **Adressen.** `lib/router.ts` is een eigen router op het deel van het adres na `#`. Hetzelfde bestand houdt de
  terugstapel bij.
- **De shell** is `AppShell` in `shell/app-shell.tsx`: vensterbalk (`TabBar`), zijbalk (`Sidebar`, kolom of lade) en de
  werkplek met de pagina erin. Daar staan ook de ene luisteraar voor sneltoetsen, de meldingen en de zorg voor focus.
- **Tabbladen** zijn een lijst van hoogstens 20 sessies. De regels zijn zuivere functies (`tabs-model.ts`), de opslag is
  een zustand-store (`tabs-store.ts`), en `tab-sync.tsx` houdt de lijst gelijk met het adres en de sessies.
- **Het palet** (`command-palette.tsx`) bouwt regels uit dezelfde queries als de rest van de app.
- **Bewaard** worden alleen vier sleutels in `localStorage`: tabbladen, zijbalkstand, laatste project en thema.

## 2. Technische context

| | |
|---|---|
| **Taal en runtime** | TypeScript, Node `>=24.22.1 <25` om te bouwen; de verpakte app draait in de Electron van `apps/desktop` (`^43.8.1`; `apps/bonzaiwork` heeft zelf `^43.7.5` als devDependency), of in een browser |
| **App** | React, Vite `^6.4.4`, Tailwind `^4.3.3`, `@base-ui/react` `^1.4.1` (dialoog, menu, combobox), `@tanstack/react-query` `^5.96.2`, `zustand` `^5.0.12`, `lucide-react` `^0.577.0`, `@fontsource-variable/manrope` `^5.3.0` |
| **Router** | Eigen code, geen bibliotheek |
| **Opslag** | `localStorage` en geheugen |
| **Bouw** | `apps/bonzaiwork/vite.config.ts`: `base: "./"` zodat de build vanaf `file://` werkt, alias `~` naar `src`, doel `es2022`, aparte delen `react` en `markdown`, `__APP_VERSION__` als constante; ontwikkelserver op poort 5183 (`PORT`), met `strictPort` |
| **Tests** | `vitest` `^5.0.5`, omgeving `node`; een test die een document nodig heeft vraagt zelf om `happy-dom` |
| **Platforms** | macOS, Windows en Linux in Electron; de demo in een browser. De vensterbalk op Windows is **[NIET GEMETEN]** |
| **Schaal** | 20 tabbladen, 100 adressen, 8 recente sessies in de zijbalk, 24 recente sessies voor het palet, per project de eerste bladzijde van 60 sessies (deeltaken vallen daarna weg) plus alle vastgemaakte sessies daarbuiten in de lijst over projecten heen |

## 3. Toets aan de harde eisen

| Eis | Hoe |
|---|---|
| **E1, een zelfstandige app** | De shell vraagt niets aan andere apps. Alleen de naam op macOS en de vensterstijl komen van de schil van Electron |
| **E2, eigen UI** | Alles staat in `apps/bonzaiwork` en importeert niets uit `apps/app` |
| **E3, upstream blijft te mergen** | De shell heeft geen eigen wijziging in upstream nodig. Ze gebruikt wat `desktop/preload.mjs` en `desktop/main.mjs` al aanbieden: klassen op het document en het commando `__applyBrandAppName`. De regel voor `app-menu.mjs` in `PATCHES.md` gaat over de updater ([upstream-fork](../upstream-fork/spec.md)) |
| **E4, LiteLLM is de enige provider** | De pil in de vensterbalk weet alleen of er een key is. Het palet begint een sessie met het startmodel van het project (`startModel`) en zet die regel op slot zonder key of zonder model (`intentLocked`). Hoe het model bepaald wordt, staat in [modellen](../modellen/spec.md) |
| **E5, keys in de sleutelhanger** | De shell krijgt nooit een key te zien, alleen `hasKey` |
| **E6, geen verkeer naar de cloud van OpenWork** | De shell doet zelf geen netwerkverzoeken; ze gaat via de backend-interface naar de lokale server |
| **E7, geen code uit `/ee`** | Geen import uit `/ee` |
| **Importeren, niet aanpassen** | De naam op macOS loopt over het bestaande commando van upstream |
| **Vlaggen (`AGENTS.md`)** | Bewuste afwijking: V2-1 en V3-1 kozen voor vervangen zonder vlag (K11) |

## 4. Architectuur

```text
index.html                 skelet, thema vóór het eerste beeld
  └─ main.tsx              fouten, naam, thema, terugstapel, QueryClient, createBackend()
      └─ App (app.tsx)     status + projecten + brains -> skelet | fout | eerste start | shell
          └─ AppShell (shell/app-shell.tsx)
              ├─ useShortcuts          één luisteraar op window  <- lib/shortcuts.ts
              ├─ useTabsHousekeeping   weg/hernoemd project of sessie -> tabs-store
              ├─ ActiveSessionTab      alleen op een sessie-adres  -> tabs-store
              ├─ TabBar                tabbladen, "+", overloopmenu, GatewayPill
              ├─ Sidebar               in <aside> vanaf 920 px, anders in Sheet
              │   └─ UserMenu          versies, engine, menu
              ├─ werkplek [data-content-card]
              │   ├─ EngineBanner      backend.engine
              │   ├─ FailureNotice     ui/failure.tsx
              │   └─ Page              lui geladen per route
              ├─ ParkDialog            altijd aanwezig, luistert naar bonzaiwork:park
              └─ CommandPalette, NewProjectDialog, FeedbackDialog, ShortcutsSheet
                                       pas geladen bij de eerste keer openen
```

Wie wat aanroept:

| Onderdeel | Leest | Schrijft of roept aan |
|---|---|---|
| `lib/router.ts` | `location.hash` | `location.hash`, `history.replaceState`, event `hashchange` |
| `shell/ui-store.ts` (`useUi`) | `localStorage` bij de start | open en dicht van lade, palet en dialogen; `navigate` naar New session |
| `shell/tabs-model.ts` | niets | niets: zuivere functies |
| `shell/tabs-store.ts` (`useTabs`) | `localStorage` bij de start | `localStorage` bij elke echte verandering |
| `shell/session-tabs.ts` | `useTabs` | sluiten, verplaatsen, doorlopen, met `navigate` waar nodig |
| `shell/tab-sync.tsx` | de store van het project, `useAllSessions`, `useRecentChats`, `useProjects` | `useTabs`, `runtime.reload()` |
| `shell/unread.ts` | alle sessies van `useAllSessions`, door `Sidebar` doorgegeven (ook die niet in beeld staan) | een verzameling in het geheugen |
| `lib/shortcuts.ts` | `copy`, `lib/platform.ts` | niets; het is de ene tabel (`S6`) |
| `ui/failure.tsx` | niets | één fout in het geheugen, `recordError` |

De teksten staan in `app/copy/shell.ts` (`copy.ui2.shell`) en in de blokken `boot`, `nav`, `shell` en `palette` van
`app/copy.ts`.

## 5. Opslag en schijfindeling

De shell schrijft niets op schijf buiten `localStorage`. Alle toegang loopt via `lib/storage.ts`, dat nooit een fout
gooit: kan er niet gelezen worden, dan is de waarde `null`; kan er niet geschreven worden, dan gaat alleen het gemak
verloren.

| Sleutel | Vorm | Constante | Weggehaald als |
|---|---|---|---|
| `bonzaiwork.tabs.v1` | JSON-lijst van `{ projectId, chatId, title }` | `TABS_KEY` in `shell/tabs-store.ts` | nooit; een lege rij is `[]` |
| `bonzaiwork.sidebar` | de tekst `collapsed` | `SIDEBAR_KEY` in `shell/ui-store.ts` | de zijbalk weer uitklapt |
| `bonzaiwork.lastProject` | het id van een project | `LAST_PROJECT_KEY` in `shell/ui-store.ts` | nooit; een nieuwer project overschrijft het |
| `bonzaiwork.theme` | `light` of `dark` | `KEY` in `lib/theme.ts`, en met de hand in `index.html` | de gebruiker "System" kiest |

Voorbeeld van `bonzaiwork.tabs.v1`:

```json
[
  { "projectId": "p-offertes", "chatId": "c-week", "title": "Weekoverzicht offertes" },
  { "projectId": "p-planning", "chatId": "c-rooster", "title": "New session" }
]
```

Regels bij het lezen (`parseStoredTabs`):

1. Geen lijst: leeg.
2. Eén item zonder drie teksten, of met een leeg `projectId` of `chatId`: de hele rij is leeg (BG-07). Een lege titel mag.
3. Staat een `chatId` er twee keer, dan blijft de eerste.
4. Meer dan 20: de meest rechtse 20 blijven.

Alleen in het geheugen:

| Gegeven | Waar | Vorm |
|---|---|---|
| Terugstapel | `stack` en `index` in `lib/router.ts` | lijst van adressen en een plek daarin |
| Gesloten tabbladen | `closed` in `shell/tabs-store.ts` | verzameling `chatId`'s |
| Ongelezen | `useUnread` in `shell/unread.ts` | `done: ReadonlySet<string>` |
| Fout bovenaan | `current` in `ui/failure.tsx` | `{ id, sentence, action?: { label, onClick }, blocked, at }` |
| Recente fouten | `entries` in `lib/recent-errors.ts` | teksten: ISO-tijd, spatie, en `failure: <zin>`, `error: …` of `unhandled rejection: …`; de laatste twee met naam, melding en hoogstens drie regels stack. Witruimte wordt één spatie |
| Open dialogen | `useUi` in `shell/ui-store.ts` | zie §7.5 |

## 6. Levensloop

### 6.1 De app start

1. Het kleine script in `index.html` leest `bonzaiwork.theme`, zet `data-theme` en `color-scheme` op het document en valt
   bij een fout terug op licht. Daaronder staat het skelet als gewone HTML.
2. `main.tsx` begint met `watchErrors()`, daarna `applyNativeAppName(copy.appName)`, `applyTheme()`,
   `watchSystemTheme()` en `watchRouteHistory()`.
3. `createBackend()` in `app/backend/select.ts` kiest. Echt is het als `window.__OPENWORK_ELECTRON__` bestaat, of in een
   ontwikkelbuild met zowel `server` als `token` in het adres. Anders de demo, met opties uit `location.search`. Alleen
   de gekozen helft wordt geladen.
4. Lukt dat niet, dan zet `main.tsx` de tekst van de fout kaal in `#root` (BG-06). Lukt het, dan tekent het `App` binnen
   `StrictMode`, `BackendProvider`, `QueryClientProvider` en `ToastProvider`.
5. Slaagt of faalt de backend, dan volgt `applyNativeAppName` nog een keer. Reden: het venster kan openen vóór upstream
   de app "OpenWork" noemt.

`applyNativeAppName` doet alleen iets op macOS en gooit nooit. Op Windows zou hetzelfde commando snelkoppelingen in het
startmenu herschrijven. Waarom de naam pas na `ready` mag veranderen, staat in
[het besluit over de naam](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md).

### 6.2 `App` kiest wat er te zien is

In deze volgorde:

| # | Voorwaarde | Wat er staat |
|---|---|---|
| 1 | de status laadt, of de projecten laden en er zijn nog geen gegevens, of idem voor My agent en teamkennis (`useBrains`) als de server ze kent | `ShellSkeleton` |
| 2 | de status is mislukt, ook na een mislukte verversing: `App` toetst alleen `status.isError`, niet of er nog gegevens zijn | `Unavailable` met `errorText` en "Retry" (haalt de status opnieuw op) |
| 3 | de poort is dicht | `Onboarding`, zonder shell |
| 4 | anders | `AppShell` met `Page` |

De poort is dicht als de stand één key per gebruiker is en er geen key is, of als `needsFirstStart` waar is en het adres
buiten een project ligt (`needsOnboarding`: `home`, `tasks`, `recordings`, `recording`, `sessions`, `new-session`, `projects`,
`routines`, `settings`, `brain` en `onboarding`; een onbekend adres en de adressen onder `#/p/` niet). Een effect stuurt dan,
als de status bekend is, met `replace` naar `#/welkom`. Alleen een adres met een project (`routeProjectId`, ook
`#/nieuw/<project>`) wordt in `bounced` onthouden; anders is `bounced` leeg. Gaat de poort open terwijl de gebruiker op
`#/welkom` staat, dan gaat hij met `replace` naar `bounced`, en zonder `bounced` naar For you; daarna is `bounced` weer leeg.
Voor die laatste stap leest het effect het adres opnieuw, zodat het niet handelt op een oude route. Rondt de gebruiker het
welkomformulier af, dan stuurt `begin` in `onboarding/onboarding.tsx` zelf met `replace` naar het nieuwe project. Die bestemming
wint van `bounced` en van For you: staat het adres niet meer op `#/welkom`, dan doet het effect niets.

Rij 2 geldt ook als de app al open is (FR-127, afgeleid uit de code). `useStatus` is vers voor 30 s. Daarna leest de app de
status opnieuw als het venster naar voren komt of als er een onderdeel in beeld komt dat `useStatus` gebruikt. Mislukt dat ook bij
de ene herhaling, dan is `isError` waar, ook met oude gegevens in de cache, en vervangt `Unavailable` de shell (BG-19).
De regels van `needsFirstStart` staan in [onboarding](../onboarding/spec.md).

### 6.3 Een pagina laadt

1. `useRoute()` geeft het adres als `Route`. `Page` kiest het onderdeel.
2. For you zit in het eerste deel van de code. De andere pagina's zijn luie delen; tot ze er zijn staat `PageSkeleton` in
   de werkplek en blijft de shell staan.
3. De projectpagina laadt eerder. Begint het adres met `#/p/`, dan meteen. Anders wacht `prefetchProjectPage` op
   `pointerover`, `touchstart` of `focusin` op een link die met `#/p/` begint, of op 10 seconden en daarna
   `requestIdleCallback`, zonder uiterste tijd; kent de browser die niet, dan meteen. Het gebeurt één keer.

### 6.4 Navigeren en de terugstapel

`navigate(route)` zet `location.hash`; is het adres al hetzelfde, dan gebeurt er niets. `navigate(route, { replace: true })`
gebruikt `history.replaceState`, onthoudt dat de volgende stap een vervanging is (`pendingReplace`) en stuurt zelf een
`hashchange`. `watchRouteHistory` hoort elke `hashchange` en roept `record` aan:

1. Is het een vervanging, dan komt het nieuwe adres op de plek van het oude. Staat er dan hetzelfde adres naast, dan gaat
   de dubbele weg.
2. Is het adres gelijk aan de buur links of rechts, dan schuift alleen de plek. Zo telt een klik op een link naar de vorige
   pagina als teruggaan (RG-02).
3. Anders valt alles rechts van de plek weg en komt het adres achteraan. Boven 100 valt het oudste weg.

`goBack` en `goForward` zetten het adres van de buur; stap 2 verschuift dan de plek.

Stap 1 raakt alleen de huidige plek. Eerdere bezoeken aan hetzelfde adres blijven in de stapel (BG-16).

### 6.5 Een tabblad: openen, verversen, sluiten

`ActiveSessionTab` staat alleen in beeld op het adres van een sessie.

1. **Aankomst.** Het wist de sessie uit de gesloten verzameling. Staat ze niet in een volledig gelezen projectlijst
   (`chatsState` is `ready` en `nextCursor` is `null`), dan leest het die lijst één keer opnieuw met `runtime.reload()`.
   Alleen een lijst die bij de aankomst al volledig was en de sessie miste, wordt opnieuw gelezen (`arrival.current.checked`).
   Kwam de lijst pas daarna binnen, dan telt ze meteen.
2. **Openen.** Is de sessie bekend, of is de lijst nog niet volledig, dan opent het tabblad, behalve als de gebruiker het
   sinds de aankomst sloot. De titel komt uit, in deze volgorde: de store van het project, `useAllSessions`,
   `useRecentChats`, het bewaarde tabblad, "New session".
3. **Hernoemen.** Krijgt de sessie later een naam, dan verandert alleen de titel.
4. **Weg.** Stond de sessie eerst wel in de volledige lijst en nu niet, of ontbreekt ze overal in een lijst die telt (stap 1),
   dan verdwijnt het tabblad (`forgetSessionTab`). De pagina verandert niet: het sessiescherm zegt zelf wat er is.
   Zolang `nextCursor` gezet is, telt de lijst niet als volledig en blijft het tabblad staan. Het sessiescherm (`searching` in
   `chat/chat-view.tsx`) roept bij een ontbrekende sessie daarom `loadMore()` aan tot de lijst op is, met hoogstens
   `MAX_SEARCH_PAGES` (20) bladzijden van 60. Bij meer bladzijden, of als `loadMore()` mislukt, blijft het tabblad staan
   (afgeleid uit de code).
5. **Sluiten.** `closeSessionTab` zet de sessie bij de gesloten, haalt het tabblad weg en opent met `replace` de buur
   rechts, anders links, anders het project; alleen als het de open sessie was. Het sessiescherm (`chat-view.tsx`) en het
   verwijderen van een sessie (`chat-actions.tsx`) doen hetzelfde zelf, met `useTabs.getState().close`.

`useTabsHousekeeping` draait altijd: tabbladen van een verdwenen of gearchiveerd project vallen weg, en een sessie die
elders een naam kreeg, krijgt die ook in haar tabblad, voor zover ze in `useAllSessions` staat. Een sessie die elders verwijderd is
terwijl ze niet open was, haalt het niet weg (BG-17). Zolang de projecten niet gelezen zijn, valt er niets weg.

### 6.6 Een sneltoets

1. `useShortcuts` heeft één `keydown`-luisteraar op `window`. Een al afgehandelde gebeurtenis slaat hij over.
2. `matchShortcut` kijkt of precies de mod-toets van het platform is ingedrukt, zonder Alt, met de juiste shift. Hij
   vergelijkt de fysieke toets; zonder shift telt ook het teken.
3. Staat de focus in een dialoog, menu of lijst (`inOverlay`), dan stopt het, behalve bij het overzicht van sneltoetsen.
   De lade is ook een dialoog (`Sheet`), dus met de focus daarin sluit `mod+/` haar niet, hoewel de actie daarvoor geschreven is
   (BG-18, afgeleid uit de code).
4. Anders `preventDefault()` en de actie. "All caught up" gaat naar For you en stuurt direct `bonzaiwork:seen-all`; vanaf
   een andere pagina luistert For you dan nog niet (BG-04, afgeleid uit de code). "Park a thought" stuurt
   `bonzaiwork:park`.

### 6.7 Van pagina wisselen

Bij elke nieuwe route doet `AppShell` het volgende:

1. Het project van de route onthouden (`rememberProject`).
2. De lade en de projectwisselaar sluiten; ook als de grens van 920 px passeert. Het effect hangt aan `routeKey`, en de rijen van de
   zijbalk zijn gewone links zonder eigen klikactie. Een klik op het adres dat al open is, sluit de lade dus niet (afgeleid).
3. `clearFailure(2_000)`: een fout die nog geen 2 seconden staat, blijft.
4. Na 300 en na 700 ms kijken of er nog ergens focus is. "Nergens" is: geen element, het document zelf, een element dat weg
   is, of een element in iets wat sluit. Dan krijgt `[data-page-title]` de focus, zonder te scrollen. De eerste route
   slaat het over.

### 6.8 Een sessie beginnen vanuit het palet

1. Past er niets bij de tekst, dan verschijnt de regel "Start a session in …". Het project is het open project, anders het
   laatst gebruikte, anders het eerste vastgemaakte, anders het eerste (`startProject`).
2. Zonder key of model staat hij op slot.
3. Anders maakt `useStartSession` de sessie, opent haar en stuurt de tekst. Mislukt het maken, dan volgt `reportFailure`
   met `copy.chat.newChatFailedWith` en blijft het palet open (BG-11). Mislukt alleen het versturen, dan zet `sendFirstMessage` de
   tekst terug als concept van die sessie en meldt `copy.chat.sendFailedWith`, met "Resend".

### 6.9 De engine valt uit

`EngineBanner` en `UserMenu` luisteren naar `backend.engine`. `starting` geeft een rustige melding, `failed` een rode met
"Retry" (`engine.retry()`). De demo heeft geen `engine`; dan geldt `NO_ENGINE`, altijd `ready`. Hoe de standen ontstaan,
staat in [engine-en-toegang](../engine-en-toegang/spec.md).

## 7. Contracten

### 7.1 Serverroutes

De shell heeft er geen van zichzelf. Welke routes achter de methoden van §7.3 zitten, staat bij het onderwerp van elke
methode en in [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md). Drie routes bestaan niet en zijn
voorgesteld in `ontbrekende-server-routes.md` **[VOORSTEL]**:

| Route | Antwoord | Waarvoor |
|---|---|---|
| `GET /bonzaiwork/gateway/health` | `{ reachable: boolean, keyValid: boolean \| null, checkedAt }` | een echte stand in de pil (OV-08) |
| `GET /bonzaiwork/me` | `{ name, email }` | de naam in het gebruikersmenu (OV-09) |
| `GET` en `PUT /bonzaiwork/ui/tabs` | per tabblad project, sessie, titel en volgorde | tabbladen op een ander apparaat (OV-07) |

Zoeken in berichten vraagt `GET /bonzaiwork/projects/:id/chats/search?q=`, met `{ items: [{ chatId, title, snippet }] }`.
De app kan dat al lezen, maar de server heeft geen enkele route onder `/bonzaiwork/projects`. De proef daarop bij de start
(`probe` in `app/backend/live/http.ts`, hoogstens 5 seconden) zet `contentSearch` daarom uit.

### 7.2 Hulpmiddelen van de AI

Geen. In de pakketten van BonzaiWork is geen hulpmiddel gevonden dat een pagina of tabblad van de app opent.

### 7.3 Backend-interface

Uit `app/backend/types.ts`; alleen wat de shell zelf gebruikt.

| Methode | Geeft | Waarvoor |
|---|---|---|
| `status()` | `AppStatus`: `keyMode`, `user` (`hasKey`), `models`, `defaultModel`, `preferredModels`, `readOnly`, `litellmBaseUrl`, `keyStorePersistent` | de start, de pil, het slot in het palet, "New project" |
| `engine?.current()`, `.subscribe(listener)`, `.error()`, `.retry()` | `ready`, `starting` of `failed`; een opzegfunctie; een zin of `null` | de melding en het gebruikersmenu; de demo heeft dit deel niet |
| `projects.list()` | `Project[]` | zijbalk, palet, wisselaar, opruimen van tabbladen |
| `projects.summary(projectId)` | `chatCount`, `lastActivityAt`, `runningCount`, `waitingCount`, `failedCount`, `tokens`, `nextRoutineAt` | de stand en de volgorde van projecten |
| `chats.list(projectId, cursor)` | `{ items, nextCursor }` | sessies in de zijbalk, controle bij aankomst |
| `chats.pinned(projectId, except)` | `Chat[]` | vastgemaakte sessies buiten de eerste bladzijde |
| `chats.recent(limit)` | `Chat[]` | "Running" en "Recent" in het palet |
| `chats.search(projectId, query)` | `{ chatId, title, snippet }[]` | "In messages" **[DEMO]** |
| `chats.create`, `chats.send` | `Chat`; niets | een sessie beginnen vanuit het palet |
| `attention.list()` | `AttentionItem[]` | teller bij "For you", "Waiting for you", routines in het menu |
| `routines.list(null)`, `routines.run(id)` | `Routine[]`; een run met `status` en `chatId` | regels in het palet, starten. `runRoutine` kijkt niet naar `status` en meldt na elk antwoord "Started"; alleen een verzoek dat een fout gooit, gaat naar `reportFailure` (FR-091) |
| `today.view()` | de dag | tellers bij "For you" en "Tasks" |
| `recordings.list` | opnames | teller bij "Meetings" **[OP SLOT]** |
| `brains.list()`, `.shares()`, `.author()` | My agent en teamkennis, deelkaarten, auteur | de start, het statusteken, de naam in het menu |
| `settings.versions()` | `{ app, server, engine }`, de laatste twee eventueel `null` | de versieregel in het menu |

### 7.4 De router

`lib/router.ts` geeft:

| Naam | Wat het doet |
|---|---|
| `Route` | vereniging op `name`: `home`, `tasks`, `recordings`, `recording` (`recordingId`), `sessions`, `new-session` (`projectId` of `null`), `projects`, `onboarding`, `project` (`projectId`, `chatId` of `null`), `project-recordings`, `project-files`, `project-updates`, `project-routines` (`routineId` of `null`), `project-members`, `project-links`, `project-brain`, `project-settings` (`group?`, `section?`), `routines` (`routineId` of `null`), `brain`, `settings` (`group?`), `not-found` |
| `href(route)` | het adres van een route; de groep `project` staat er niet in, een oude `section` wordt een groep; `not-found` geeft `#/niet-gevonden`, dat zelf ook geen bekend adres is |
| `parse(hash)` | de route van een adres; alles na `?`, lege delen en extra delen achter een bekend adres tellen niet mee, een kapotte codering wordt gelezen zoals ze er staat |
| `settingsGroupOf(section)` | de groep van een oude instelling (FR-020). `parse` bewaart de oude `section` in de route, maar `ProjectSettingsPage` gebruikt haar alleen om de groep te kiezen; er wordt niet naar een onderdeel geschoven |
| `routeProjectId(route)`, `routeTab(route)`, `isSessionRoute(route)` | het open project (ook het gekozen project op `#/nieuw/<project>`), tab van het project, en of het een sessie is |
| `projectTabRoute(projectId, tab)` | de route van een tab |
| `useRoute()` | de route als React-waarde, op `hashchange` |
| `navigate(route, { replace? })` | zie §6.4 |
| `watchRouteHistory()`, `canGoBack()`, `canGoForward()`, `goBack()`, `goForward()` | de terugstapel |
| `resetRouteHistoryForTests()` | alleen voor tests |

De adressen zelf staan in FR-016.

### 7.5 Stores

**`useUi`** (`shell/ui-store.ts`)

| Veld | Type | Zetter en bijwerking |
|---|---|---|
| `drawerOpen` | boolean | `setDrawer` |
| `paletteOpen` | boolean | `setPalette`; sluit de lade niet |
| `newProjectOpen` | boolean | `setNewProject`; sluit de lade |
| `feedbackOpen`, `shortcutsOpen` | boolean | `setFeedback`, `setShortcuts`; sluiten lade en palet |
| `switcherOpen` | `"head"`, `"pill"` of `null` | `setSwitcher`; `openSwitcher(route)` kiest `head` als de pagina een wisselaar heeft (`switcherAnchored`), anders het palet |
| `sidebarCollapsed` | boolean | `toggleSidebar`; schrijft `bonzaiwork.sidebar` |
| `lastProjectId` | tekst of `null` | `rememberProject`; schrijft `bonzaiwork.lastProject` |
| – | – | `setNewChat(true, projectId)` sluit lade en palet en opent New session; `false` doet niets |

**`useTabs`** (`shell/tabs-store.ts`): `tabs`, `open(tab)`, `close(chatId)` (geeft de buur om te openen, of `null`),
`rename(chatId, title)`, `drop(predicate)`, `move(from, to)`, `wasClosed(chatId)`, `clearClosed(chatId)`.

**`useUnread`** (`shell/unread.ts`): `done`, `mark(chatId)`, `clear(chatId)`. `useTrackUnread(chats, openChatId)` zet
"Done" bij de overgang van `running` naar `idle` als de sessie niet open is. Alleen `Sidebar` roept het aan (BG-01).

### 7.6 Zuivere functies van de tabbladen

`shell/tabs-model.ts`. Elke functie geeft dezelfde lijst terug als er niets verandert; daarop vertrouwt de store om niet
onnodig te schrijven.

| Functie | Gedrag |
|---|---|
| `openTab(tabs, tab, max)` | achteraan erbij; bestaat het, dan alleen titel en project; te veel: het meest linkse andere weg |
| `neighbourOf(tabs, index)` | rechts, anders links, anders `null` |
| `closeTab(tabs, chatId)` | `{ tabs, next }` |
| `renameTab`, `dropTabs` | titel zetten; alles weghalen wat aan een voorwaarde voldoet |
| `stepTarget(tabs, chatId, delta)` | van en naar voor één stap, of `null` aan het eind |
| `moveTab(tabs, from, to)` | verplaatsen; het doel blijft binnen de rij, een onbekend begin doet niets |
| `parseStoredTabs(value, max)` | zie §5 |

### 7.7 Gebeurtenissen in het venster

| Gebeurtenis | Wie stuurt | Wie luistert |
|---|---|---|
| `bonzaiwork:focus-composer` (`FOCUS_COMPOSER_EVENT`) | `focusComposer(delay = 30)` | de pagina met een invoerveld |
| `bonzaiwork:seen-all` (`SEEN_ALL_EVENT`) | `useShortcuts` | `app/features/home/home-page.tsx` |
| `bonzaiwork:park` (`PARK_EVENT`) | `useShortcuts`, en het palet na 80 ms | `ParkDialog` in `app/features/today/park-dialog.tsx` |
| `hashchange` | de browser, en `navigate` met `replace` | `useRoute`, `watchRouteHistory` |
| `openwork:native-menu:open-settings`, `:toggle-sidebar`, `:check-updates`, `:zoom` | `desktop/preload.mjs` | niemand in onze app (BG-08) |

### 7.8 Wat de schil van Electron geeft

Alles hieronder komt van upstream en is hier alleen een aanname.

| Gegeven | Bestand | Gebruik |
|---|---|---|
| `data-openwork-shell="electron"` | `desktop/preload.mjs` | `inDesktopShell()`: tabtoetsen tonen |
| `data-window-fullscreen` | `desktop/preload.mjs` | geen ruimte voor de knoppen van macOS in volledig scherm |
| klassen `openwork-electron`, `openwork-platform-mac`, `-windows`, `-linux` | `desktop/preload.mjs` | slepen, ruimte, plek van de pil (`windowButtonsOnRight()`) |
| macOS: `titleBarStyle: "hiddenInset"`, `trafficLightPosition` x 20, y 18 | `desktop/main.mjs`, `createMainWindowInner` | de 84 px links |
| elders: `titleBarStyle: "hidden"`, `titleBarOverlay` van 40 px hoog | `desktop/main.mjs` | de 148 px rechts |
| `invokeDesktop("__applyBrandAppName", naam)` | `desktop/main.mjs` | de naam op macOS |
| venster van 1180 bij 820 bij de eerste start | `desktop/main.mjs` | breder dan 920, dus met zijbalk als kolom; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |

### 7.9 Functies voor andere onderdelen

| Functie | Bestand | Afspraak |
|---|---|---|
| `reportFailure(zin, { action?, blocked? })` | `ui/failure.tsx` | een fout zonder eigen plek; `blocked` geeft een slot en telt niet als recente fout |
| `clearFailure(olderThan = 0)` | `ui/failure.tsx` | wist altijd, of alleen als de fout minstens zo oud is |
| `recordError(tekst)`, `recentErrors()` | `lib/recent-errors.ts` | voor [feedback](../feedback/spec.md). `recordError` wordt aangeroepen door `reportFailure` (niet met `blocked`), `useFailure().fail`, het aanmelden bij een connectie (`settings/connections.tsx`, niet na afbreken) en `watchErrors`. Formulieren en dialogen die hun fout zelf tonen, roepen hem niet aan |
| `useFailure()` | `lib/errors.ts` | `failure`, `fail(fout)` en `clear()` voor een fout naast de knop; alleen gebruikt door de kaarten in `chat/interaction-cards.tsx` |
| `isEditable(target)` | `lib/shortcuts.ts` | waar als het doel een tekstveld is: `isContentEditable`, `input`, `textarea` of `select`. Losse toetsen op een kaart doen dan niets (`lib/card-keys.ts`), en een nieuwe kaart pakt de focus niet af van een tekstveld dat niet uitstaat (`useCardFocus` in `chat/interaction-cards.tsx`) |
| `inOverlay(target)` | `lib/shortcuts.ts` | waar als het doel in een element met `role` `dialog`, `alertdialog`, `menu` of `listbox` ligt. De toetscombinaties van het venster doen dan niets, behalve het overzicht van sneltoetsen (FR-102) |
| `useDocumentTitle`, `PageHeader`, `PageTitle`, `Crumbs`, `PAGE_COLUMN` | `app/components/top-bar.tsx` | elke pagina zet zo haar titel en balk; `PAGE_TITLE` is wat de shell zoekt voor de focus |
| `sessionGlyph(status, unreadDone)`, `SessionStatusIcon` | `app/components/session-status.tsx` | het ene statusteken |
| `useSidebarProjects()`, `projectChipStatus` | `app/features/projects/use-listed-projects.ts` | de ene lijst van projecten, en de stand uit de samenvatting voor zijbalk, wisselaar, New session en For you. "Projects" (`projectStatus` in `projects/projects-page.tsx`) telt ook de aandachtslijst mee, en het palet rekent zelf (FR-109) |
| `errorText(fout)` | `lib/errors.ts` | een zin voor de gebruiker; een netwerkfout wordt "The local server is not reachable. Check that Bonzai is still running." |

Vaste testnamen in deze onderdelen; de smoketest van de verpakte app klikt op `help-menu`: `gateway-pill`, `tab-overflow`, `tab-new-session`,
`sidebar-new-chat`, `help-menu`, `command-palette`, `palette-run-now`, `palette-start-chat`, `failure-notice`,
`page-bar`, `home-count`, `project-band`.

## 8. Achtergrondwerk en tijden

Er draait niets op de server voor de shell. In de app:

| Wat | Waarde | Waar |
|---|---|---|
| Deelkaarten verversen | 5 s, alleen met teamkennis **[VLAG UIT]** | `useShares`, `app/backend/queries.ts` |
| Wat wacht | 10 s, vers voor 5 s, met minstens één project | `useAttention` |
| My agent en teamkennis | 10 s, vers voor 5 s | `useBrains` en verwanten |
| De dag | 15 s, vers voor 5 s, met `capabilities.today` | `useToday` |
| Projectstanden | 20 s, vers voor 10 s | `useSummaries`, `use-listed-projects.ts` |
| Sessies per project | 30 s, vers voor 10 s | `useAllSessions` |
| Recente sessies | 30 s, vers voor 10 s, 24 stuks | `useRecentChats`, `RECENT_LIMIT` |
| Routines | 30 s | `useRoutines` |
| Opnames | 30 s, alleen met `capabilities.recordings`, dus nu niet | `useRecordings` |
| Status en projectlijst | geen vaste herhaling; vers voor 30 en 15 s | `useStatus`, `useProjects` |
| Versies | één keer | `shell/user-menu.tsx` |
| Venster komt naar voren | verouderde queries opnieuw | `refetchOnWindowFocus` in `main.tsx` |
| Herhaling na een fout | lezen 1, wijzigen 0 | `main.tsx` |
| Projectpagina vooruit laden | 10 s, daarna `requestIdleCallback` zonder uiterste tijd, anders meteen | `prefetchProjectPage` in `app.tsx` |
| Code van dialogen, menu's, tooltips en toasts vooruit laden | op een rustig moment, hoogstens 2 s wachten per taak; zonder `requestIdleCallback` na 16 ms; één taak per moment en nooit tussen indrukken en loslaten van de aanwijzer | `whenIdle` en `useIdleReady`, `lib/idle.ts` |
| Proef op een serverroute | hoogstens 5 s | `probe` in `app/backend/live/http.ts` |
| Fout reist mee | 2 s | `FAILURE_CARRIES_MS`, `shell/app-shell.tsx` |
| Focus controleren | na 300 en 700 ms | `AppShell` (getallen zonder naam) |
| Zoeken in berichten | 300 ms rust, vanaf 2 tekens, antwoord vers voor 30 s | `CONTENT_SEARCH_DELAY`, `useContentHits` |
| Focus op het invoerveld | 30 ms | `focusComposer` |
| "Park a thought" vanuit het palet | 80 ms na sluiten, zodat de focus van de dialoog niet terugspringt | `command-palette.tsx` |
| Toast | 3,5 s; 6 s met een actie | `ui/toast.tsx` |
| Tooltip | 400 ms | `ui/tooltip.tsx` |
| Draaiende boog | 950 ms per ronde | `bw-spin` in `app/styles.css` |

| Grens | Waarde | Constante |
|---|---|---|
| Tabbladen | 20 | `MAX_TABS`, `shell/tabs-model.ts` |
| Terugstapel | 100 | `MAX_STACK`, `lib/router.ts` |
| Recente sessies in de zijbalk | 8 | `MAX_RECENT_SESSIONS`, `shell/sidebar.tsx` |
| Regels per groep in het palet | 5/8, 5/8, 5/8, 0/8, 5/8, 3/8, 0/10, 6/20 (leeg/met tekst, in de volgorde van FR-088) | `LIMITS`, `shell/command-palette.tsx` |
| Recente fouten | 20, elk 500 tekens | `LIMIT` en `slice` in `lib/recent-errors.ts` |
| Projecttoetsen | 9 | `PROJECT_SLOTS`, `lib/shortcuts.ts` |

## 9. De app

### 9.1 Vensterdelen

| Deel | Leeg | Laden | Fout | Op slot |
|---|---|---|---|---|
| `ShellSkeleton` (`app.tsx`) en `index.html` | – | merk en "Bonzai" (alleen in de zijbalk, dus vanaf 1024 px), grijze vlakken, een balk van 56 px en een zijbalk van 256 px vanaf 1024 px (BG-05); "Connecting to Bonzai" is alleen voor schermlezers | – | – |
| `Unavailable` | – | – | "The local server is not responding", de zin van de fout, "Retry" | – |
| `NotFound` | – | – | "This page does not exist", "This link is no longer valid", "Go to For you" | – |
| `TabBar` | alleen "+" en de pil | tabbladen uit de opslag, teken in rust | – | – |
| `GatewayPill` | – | grijs, `aria-busy` | – | amber, "No Bonzai Key" |
| `Sidebar`, "Recent sessions" | "Your sessions appear here" | drie grijze regels | "Could not load sessions"; deels: "Not all sessions loaded" | – |
| `UserMenu` | "You" met een pictogram, ook als de bewaarde naam "You" of "Jij" is (`known` is dan leeg) | versieregel ontbreekt | "AI service stopped · Retry" en een waarschuwingsteken | – |
| `CommandPalette` | geen treffer: "Start a session in …" | "Starting session" | via `FailureNotice`, achter het palet (BG-11) | de startregel met "No Bonzai Key" |
| `EngineBanner` | – | "The AI service is starting. The first time takes a moment." | rode regel met "Retry" | – |
| `FailureNotice` | niets | – | rood, `role="alert"` | neutraal met een slot, `role="status"` |

### 9.2 Maten

| Wat | Waarde |
|---|---|
| Vensterbalk | 50 px (`--bw-window-bar-height`) |
| Zijbalk | 240 px (`--bw-sidebar-width`); als lade `min(88vw, var(--bw-sidebar-width))` |
| Kop van de zijbalk, balk van een pagina | 52 px (`--bw-header-height`) |
| Werkplek | hoeken 16 px, 12 px ruimte vanaf 640 px |
| Rij in de zijbalk | 34 px, 44 px bij een grove aanwijzer |
| Tabblad | 34 px hoog, 96 tot 210 px breed; kruisje 18 px, 32 px bij een grove aanwijzer |
| Rij van het gebruikersmenu | 38 px, afbeelding 26 px |
| Titel, kolom | 30 px met regelhoogte 38; hoogstens 1024 px (`PAGE_COLUMN`). De pagina van één opname: hoogstens 832 px (`52rem`, `Frame` in `recordings/recording-detail-page.tsx`); haar titel gebruikt `text-3xl` en `sm:text-4xl`, die in `styles.css` allebei 30 px zijn |
| Statusteken | 15 px |
| Palet | bovenaan op 10% van de hoogte, `max-w-2xl`, hoogstens `min(70vh, 40rem)`, zonder animatie |
| Breekpunten | 640 (`SMALL_UP`), 920 (`DESKTOP`), 1280 (`WIDE`, voor het zijpaneel) in `lib/use-media.ts` |

De linker groep in de vensterbalk is zo breed als de zijbalk min de ruimte aan het begin (`--titlebar-start`). Zo begint
het eerste tabblad waar de werkplek begint. Dat geldt alleen vanaf 920 px met de zijbalk in beeld.

Pictogrammen (`lucide-react`):

| Plek | Pictogrammen |
|---|---|
| Zijbalk | "Search" `Search`, "New session" `SquarePen`, "For you" `Sun`, "Tasks" `SquareCheck`, "Projects" en een vastgemaakt project `Folder`, "Meetings" `Mic`, "Settings" `Settings`, "Not all sessions loaded" `TriangleAlert` |
| Vensterbalk | "Open sidebar" `PanelLeft`, "New session" `Plus`, "All open tabs" `ChevronDown`, sluiten `X` |
| Gebruikersmenu | "My agent" `UserCog`, "Routines" `Repeat`, "Keyboard shortcuts" `Keyboard`, "Send feedback" `Megaphone`, "About Bonzai" `Info`, "AI service stopped · Retry" `RotateCcw`, onbekende naam `User`, gestopte engine `CircleAlert` |
| Palet, regels | zoekveld `Search`, sessie `MessageSquare` (onder "Running" en "Recent" bij een sessie van een routine `Repeat`), project het pictogram van het project (`ProjectIcon`), routine `Repeat`, instellingen van de app `Settings`, instellingen, bestanden en routines van een project `SlidersHorizontal`, knop "Run now" `Play`, startregel `Plus` |
| Palet, acties | nieuwe sessie `MessageSquarePlus`, tabblad naar links en "Back" `ArrowLeft`, tabblad naar rechts en "Forward" `ArrowRight`, tabblad sluiten `X`, nieuw project `FolderPlus`, For you en "Park a thought" `Inbox`, van project wisselen `ArrowLeftRight`, Tasks `Check`, Meetings `Mic`, alle sessies `MessageSquare`, alle projecten `LayoutGrid`, routines `CalendarClock`, My agent `UserCog`, instellingen `Settings`, zijbalk `PanelLeft`, sneltoetsen `Keyboard`, feedback `Megaphone`, thema `Moon` |
| Meldingen | engine start `LoaderCircle`, fout `CircleAlert`, op slot `Lock`, sluiten `X` |

De statustekens zijn eigen SVG's in `session-status.tsx`. Met `selected` is het rustteken blauw.

### 9.3 Hoe het palet zijn regels maakt

1. Alle bronnen worden regels van één vorm (`Entry`): groep, label, detail, trefwoorden, project, stand, tijd, sneltoets,
   tweede actie, `primary` en `run`.
2. Een sessie of routine die onder "Waiting for you" staat, komt niet nog eens onder "Running", "Recent" of "Routines".
   `listedChatIds` en `listedRoutineIds` worden gevuld vóór de grens uit `LIMITS` geldt, dus ook wat buiten die grens valt, valt
   uit de andere groepen.
3. Van `AttentionItem` tellen `permission`, `question`, `chat_failed`, `share` en `routine`. De andere soorten slaat
   het palet over.
4. `fold` haalt hoofdletters en accenten weg. Elk woord moet voorkomen in label, detail, projectnaam of trefwoorden.
5. Zonder tekst tonen "Actions" alleen regels met `primary`.
6. `mod+Enter` voert de tweede actie uit; hier tellen zowel ⌘ als Ctrl, op elk platform.
7. De startregel is geen optie van de lijst. Pijl omlaag zet er de focus op, pijl omhoog gaat terug.

Wat elke soort regel toont en waarop ze te vinden is:

| Regel | Titel | Tweede regel | Trefwoorden | Stand |
|---|---|---|---|---|
| Wacht: toestemming | naam van de sessie | wat de AI wil doen (`copy.permission.actions`, anders "Perform an action") | – | "Waiting for you" |
| Wacht: vraag | naam van de sessie | "Question" | – | "Waiting for you" |
| Wacht: mislukte sessie | naam van de sessie | "Failed: `<reden>`" (`copy.attention.chatFailed`) | – | "Failed" |
| Wacht: deelkaart **[VLAG UIT]** | titel van de kaart | "Share with team · `<titel>`" of "Not shared · `<titel>`" (`copy.share.need`) | – | "Waiting for you" als de kaart open is, anders "Failed" |
| Wacht: routine | naam | detail van het aandachtspunt | – | "Failed", "Missed" of "Needs attention" |
| Sessie die loopt | naam | geen | – | "Running" |
| Recente sessie | naam | voorbeeldtekst (`preview`) | – | "Waiting for you", "Failed", of alleen de tijd |
| Treffer in berichten **[DEMO]** | naam | stukje tekst | de zoektekst zelf | – |
| Project | naam | – | de omschrijving | "No Bonzai Key", "Waiting for you", "Failed" of "Running"; rust toont niets |
| Routine | naam | – | de opdracht (`prompt`) | "Needs attention" of "Paused" |
| Instelling van de app | "Settings › `<groep>`" | – | zie hieronder | – |
| Instelling van een project | "`<project>` › Settings › `<groep>`" | – | alleen bij "Access" en "Technical", dezelfde als bij de app | – |
| Bestanden van een project | "`<project>` › Files" | – | – | – |
| Routines van een project | "`<project>` › Updates › Routines" | – | routines | – |

Een regel met een project toont ook het pictogram en de naam daarvan. De tijd staat er alleen als er geen stand is, dus in de
praktijk bij recente sessies in rust.

Trefwoorden van de instellingen (`copy.palette.settingsKeywords`):

| Groep | Trefwoorden |
|---|---|
| "Access" | bonzai key, key, connections, access, run mode, folders |
| "Appearance" | theme, dark, light, font size, appearance |
| "For you and Tasks" | agent, personal agent, tasks, outlook, mail, day plan, rounds |
| "My agent" | team knowledge, knowledge, team (alleen met teamkennis aan **[VLAG UIT]**) |
| "All projects" | projects, archive |
| "Technical" | service, plugins, log, version, path |

Trefwoorden van de acties; de andere acties hebben er geen:

| Actie | Trefwoorden |
|---|---|
| "New session" | session, chat, new, gesprek, nieuw |
| "Move tab left", "Move tab right" | tab, move |
| "Go to Tasks" | tasks, to-do, todo |
| "Go to Meetings" | meetings, recordings, report, transcript |
| "All sessions" | sessions, chats, history |

`ui/command.tsx` is een dunne laag over de combobox van Base UI, altijd open in de dialoog.

### 9.4 Capabilities

| Capability | Gevolg in de shell |
|---|---|
| `brains` | `App` wacht op `brains.list()`; de groep `brein` van de projectinstellingen staat in het palet: zonder teamkennis als "`<project>` › Settings › Your history", met teamkennis als "`<project>` › Settings › Team knowledge" |
| `teamKnowledge` | deelkaarten in teken, tellers en palet; tab "Members"; naam in het menu |
| `remotePersonalStorage` | naam in het menu, ook zonder teamkennis |
| `today` | "Park a thought" in het palet; tellers |
| `recordings` | teller bij "Meetings"; staat echt en in de demo op `false` |
| `contentSearch` | "In messages"; echt `false`, in de demo `true` |
| `routines` | de routines zelf als regels in het palet. Het item "Routines" in het gebruikersmenu en de actie "Go to routines" staan er altijd; de teller in het menu komt uit `attention.list()` |

### 9.5 Querysleutels

`["status"]`, `["projects"]`, `["summary", id]`, `["sessions", projectId]`, `["recent-chats", 24]`, `["attention"]`,
`["routines", "all"]`, `["today"]`, `["recordings", …]`, `["brains"]`, `["brain-shares", …]`, `["brain-author", …]`,
`["versions"]` en `["palette-search", projectId, tekst]`. De laatste staat in `command-palette.tsx`, de rest in `keys` in
`app/backend/queries.ts`. `knowledgeKey` maakt een sleutel anders met de vlag aan of uit, zodat gegevens van teamkennis
niet uit de cache in beeld komen.

### 9.6 Wat de demo naspeelt

- De demo gebruikt dezelfde shell. Naast het merk staat "Demo".
- `?demo=leeg` begint zonder projecten en toont dus de eerste start. `?sleutel=gebruiker` geeft één key per gebruiker.
  `?voorkeur=geen` geeft een key zonder voorkeursmodellen.
- Teamkennis, eigen opslag online en persoonlijke connecties staan in de demo aan: de tab "Members" bestaat en deelkaarten tellen
  mee. `?teamKnowledge=0`, `?remotePersonalStorage=0` en `?personalConnections=0` zetten ze uit; met alle drie toont de demo de
  stand van de eerste release.
- De demo bewaart "Jij" als auteur, en dat telt als geen naam. Het gebruikersmenu toont dus ook met de vlaggen aan "You" (FR-114).
- Lezen duurt 30 tot 60 ms, schrijven 240 tot 480 ms (`latency` in `app/backend/demo/index.ts`).
- Er is geen `engine`, dus nooit een melding over de AI-service. Zoeken in berichten werkt wel. Opnames staan op slot,
  net als echt.
- Tabbladen, thema en zijbalkstand gebruiken dezelfde sleutels in `localStorage` als de echte app.

## 10. Schakelaars en koppelpunten

De shell heeft zelf geen releaseschakelaar. Deze raken haar:

| Schakelaar | Gevolg |
|---|---|
| `bonzaiworkTeamKnowledge` **[VLAG UIT]** | aan: deelkaarten tellen mee, de tab "Members" bestaat, de naam wordt gelezen |
| `bonzaiworkPersonalRemote` **[VLAG UIT]** | aan: de naam wordt gelezen |
| de agent voor vandaag (instelling van de gebruiker) | uit: geen teller bij "Tasks"; "Park a thought" meldt dat hij eerst aan moet |
| `OPENWORK_DISABLE_UPDATER` | de desktopstart (`apps/bonzaiwork/desktop-main/main.ts`) zet hem altijd op `1`; daardoor staat "Check for Updates..." niet in het systeemmenu van upstream |

Hoe de vlaggen werken, staat in [releaseschakelaars](../releaseschakelaars/spec.md). Uitzetten van de shell kan niet;
terugdraaien is een vorige versie uitbrengen.

Koppelpunten:

- Een nieuwe pagina: een geval in `Route`, `href` en `parse`, een geval in `Page` en `needsOnboarding` in `app.tsx`, en
  een kop met `[data-page-title]`.
- Een nieuwe sneltoets: één regel in `SHORTCUTS` en een geval in `useShortcuts`. Het overzicht volgt vanzelf; tooltip en
  palet vragen `chord` of `shownChord`.
- Een nieuwe actie in het palet: één regel in `actions`.
- Een nieuw soort dat aandacht vraagt: een geval in `waitingRow`, anders slaat het palet het over.

## 11. Ontwerpkeuzes en wat niet gekozen is

| # | Keuze | Waarom | Wat afviel en waarom | Bron |
|---|---|---|---|---|
| 1 | Het ontwerpsysteem vervangt de oude shell in één keer, zonder vlag | De eigenaar koos opnieuw voor één vervanging | Achter een vlag uitrollen; de kant-en-klare bundel uit de export laden, omdat die een andere React en eigen CSS meebrengt | V3-1, [besluit](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) |
| 2 | Tabbladen zijn sessies, alleen op dit apparaat | Zoals in een browser; een route per gebruiker bestaat niet | Doen alsof de tabbladen meegaan naar een ander apparaat: live doet niet alsof | V2-4, [besluit](../../kennisbank/knowledge/besluiten/functies/tabbladen-zijn-sessies.md) |
| 3 | Vier vaste plekken, met "Pinned" en "Recent sessions" | Sessies staan bovenin en projecten hebben een eigen pagina | De oude zijbalk met projecten en hun sessies eronder | V2-3, [besluit](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) |
| 4 | Elke pagina heeft een balk van 52 px en een titel van 30 px | Eén kop, zodat er niets verspringt | De zandkleurige band voor projecten: een kop die het ontwerp niet kent, en die springt tussen de tabs | [besluit](../../kennisbank/knowledge/besluiten/functies/kop-van-elke-pagina.md) |
| 5 | Een fout zonder eigen plek staat bovenaan de werkplek en blijft staan | Een fout die vanzelf verdwijnt, neemt haar oplossing mee | Een rode toast: verdwijnt nog steeds. Elke fout bij haar knop: een menu dat sluit heeft geen plek | [besluit](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| 6 | De naam op macOS via het commando van upstream, na `ready` | Het item in de sleutelhanger houdt zijn naam, dus bewaarde keys blijven leesbaar; geen wijziging in upstream | De naam eerder zetten: elke tester verliest zijn key. Een kleine wijziging in `main.mjs`: kan nog als de korte flits stoort | [besluit](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md) |
| 7 | Sessies van My agent buiten de lijsten, voorlopig | In dat project draaien ook automatische runs | Ze tonen zonder die runs: later opnieuw te bekijken (OV-01) | [besluit](../../kennisbank/knowledge/besluiten/functies/sessies-van-mijn-agent.md) |
| 8 | Grens van 920 px voor de zijbalk | Komt uit het ontwerpsysteem | De grens van 1024 px uit v2; reden om te veranderen niet verder vastgelegd | V3-11 |
| 9 | Adressen na `#`, met een eigen kleine router | Dezelfde build werkt op een webserver en vanaf `file://` | Of een bibliotheek is overwogen, is niet vastgelegd | opmerking in `lib/router.ts` |
| 10 | Een eigen terugstapel | Electron heeft geen browserknoppen, en vervangen pagina's mogen niet terugkomen | Knoppen in de vensterbalk vervielen met het nieuwe ontwerp | `main.tsx`; `ui-v3.md`, stap 3 |
| 11 | Eén tabel voor alle sneltoetsen, één luisteraar | Toets, palet, tooltip en overzicht zeggen zo altijd hetzelfde | Losse luisteraars per scherm; afgeleid uit `S6` | `DESIGN.md` S6; `lib/shortcuts.ts` |
| 12 | `mod+shift+W` sluit een tabblad | `mod+W` sluit in het systeemmenu het venster | `mod+W`; Ctrl+Tab om te wisselen, omdat een browser die pakt | opmerking in `lib/shortcuts.ts` |
| 13 | Losse toetsen horen bij de kaart met focus | Een Enter ergens anders mag geen toestemming geven | Eén luisteraar op het venster voor toestemmingen: gaf twee fouten in de vorige versie | `ui-ux-overhaul.md` §4 |
| 14 | Zoeken in het palet kiest de startregel nooit vooraf | Enter mag niet per ongeluk een opdracht versturen | Hem als gewone optie tonen; afgeleid uit de opmerking | `command-palette.tsx` |
| 15 | De lijst eerst opnieuw lezen voordat een tabblad verdwijnt | Een lijst van vóór de aankomst kan een net gemaakte sessie missen, zoals bij een routine | Meteen sluiten; afgeleid uit de opmerking | `tab-sync.tsx`, `tab-sync.test.tsx` |
| 16 | Twee projectwisselaars, elk met een eigen naam in de store (`head`, `pill`) | Een klik mag alleen het eigen menu openen | Eén gedeelde stand "open": dan gingen beide menu's open | opmerking in `ui-store.ts`; commit `d2bc297b` |
| 17 | De pil zegt alleen of er een key is | Er is geen route om de gateway te controleren | "Connected" tonen zonder controle: live doet niet alsof | `ontbrekende-server-routes.md` |
| 18 | Verplaatsen kan ook met het toetsenbord en het palet | Niet iedereen kan slepen | Alleen slepen | WCAG 2.5.7, opmerking in `session-tabs.ts` |

Geen reden gevonden voor: 20 tabbladen, 100 adressen, 300 en 700 ms, 2 seconden en de aantallen in het palet (OV-11).

## 12. Verschillen tussen documentatie en code

De tegenspraken tussen documenten staan in §13 van de specificatie (K1 tot en met K12). Hieronder staat wat daar in de
code of in het bouwen bij hoort.

| Wat er staat | Wat de code doet |
|---|---|
| `ui-app.md` en `zijbalk-voor-jou` noemen 1024 px; ook een opmerking in `app-shell.tsx` zegt "below 1024px" | `DESKTOP` is 920 px |
| Het skelet in `index.html` en `ShellSkeleton` | oude maten: 56 px, 256 px en 1024 px (BG-05) |
| Opmerkingen in `app/copy/shell.ts` noemen `#/new` en `#/sessions` | `#/nieuw` en `#/sessies` |
| `app/copy/shell.ts` heeft teksten `tabs.sidebarShow`, `sidebarHide`, `menu`, `back` en `forward` | nergens gebruikt: de knoppen zijn weg |
| De opmerking bij `useAttentionCounts` zegt dat "Vandaag" alles in For you telt | het veld `today` wordt nergens gebruikt; de zijbalk telt met `useForYouCount` |
| `forgetSessionTab` is volgens de opmerking voor het verwijderen van een sessie | `chat-actions.tsx` gebruikt `useTabs.getState().close`; `forgetSessionTab` hoort alleen bij `tab-sync.tsx` |
| `naam-pas-na-ready` en `zijbalk-voor-jou` noemen "BonzaiWork" en "Over BonzaiWork" | "Bonzai" en "About Bonzai" (V3-14) |
| `frontend-contract.md` beschrijft `GET /bonzaiwork/projects/:id/chats/search` | alleen de app kent hem; de server niet |
| `ontbrekende-server-routes.md` noemt de namen "Jij" en "Jouw menu" | "You" en "Your menu" |
| Het toetsenboek van `ui-ux-overhaul.md` heeft `mod+\` voor Details | die toets bestaat niet meer; een test bewaakt dat |

## 13. Tests en metingen

De tests zijn voor deze specificatie gelezen en **niet opnieuw gedraaid**. De app is niet gestart.

Draaien: `pnpm --dir apps/bonzaiwork exec vitest run src/<bestand>`. Alles: `pnpm --filter @bonzaiwork/app test`.

| Testbestand (onder `app/`) | Wat het bewijst |
|---|---|
| `lib/router.test.ts` | adressen heen en terug, tabs, oude instellingen, codering, onbekend adres |
| `lib/router-history.test.ts` | de vervangen plek komt niet terug; een gewone stap komt erbij. Een eerder bezoek aan hetzelfde adres is niet getest |
| `lib/shortcuts.test.ts` | elke toetscombinatie uniek; op een toetsenbord zonder ⌘ telt Ctrl en niet Meta of Alt; fysieke toets, met terugval op het teken; geen Details-toets meer; tabtoetsen alleen in de desktop-app getoond; opmaak met Ctrl. Apple is niet getest |
| `lib/native-app-name.test.ts` | alleen op macOS; geen fout zonder schil of bij een mislukt commando |
| `features/shell/tabs-model.test.ts` | alle regels van §7.6, de grens van 20, kapotte opslag, bewaren en sluiten zonder archiveren |
| `features/shell/tab-sync.test.tsx` | een nieuwe sessie krijgt een tabblad; een verouderde lijst wordt opnieuw gelezen; een onvindbare sessie valt weg; gesloten blijft gesloten |
| `components/ui/failure.test.tsx` | melding met oplossing, sluiten, vervangen, op slot, en de leeftijd bij een paginawissel |
| `components/ui/kbd.test.tsx` | toetsen verdwijnen op een aanraakscherm |
| `components/ui/primitives.test.tsx` | de gedeelde onderdelen; hoort bij [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| `features/onboarding/gate.test.ts` | de poort, ook als een lijst hapert |
| `features/chat/project-home.test.tsx` | de twee projectwisselaars openen nooit samen (drie gevallen) |
| `features/sessions/sessions-model.test.ts` | onder meer welk project een nieuwe sessie krijgt (`startProject`); hoort bij [sessies](../sessies/spec.md) |
| `features/chat/first-message.test.ts` | `startSession`: maakt, onthoudt het project en opent; mislukt het maken, dan opent er niets en blijft de tekst; hoort bij [chat](../chat/spec.md) |
| `features/tasks/model.test.ts` | `taskCount`, de telling bij "Tasks"; hoort bij [taken](../taken/spec.md) |
| `features/recordings/model.test.ts` | `countToReview`, de telling bij "Meetings"; hoort bij [opnames](../opnames/spec.md) |
| `features/brain/share-model.test.ts` | `chatStatusWithShare`, het teken bij een open deelkaart; hoort bij [teamkennis](../teamkennis/spec.md) |
| `features/home/storage-seen.test.tsx` | dat een gesloten melding over opslag wegblijft; gebruikt `useVisibleAttention`, maar toetst de telling van "For you" niet; hoort bij [voor-jou](../voor-jou/spec.md) |
| `backend/knowledge.test.ts` | met de vlaggen uit blijft een fout van de eigen geschiedenis zichtbaar en verdwijnt die van online opslag; deelkaarten zelf toetst hij niet; hoort bij [teamkennis](../teamkennis/spec.md) |
| `copy.test.ts` | geen "LiteLLM", "workspace" of "MCP" in teksten |
| `backend/demo/index.test.ts` | onder meer dat opnames in de demo uit staan |

`apps/bonzaiwork/scripts/smoke-packaged.mjs` opent de verpakte app, klikt op `help-menu` en kiest "Send feedback", en
roept `__applyBrandAppName` aan. Zo faalt hij als upstream dat commando weghaalt. Hoe je hem draait, staat in
[desktop-en-verpakking](../desktop-en-verpakking/spec.md).

**Niet getoetst**: de zijbalk zelf, de volgorde in "Recent sessions", de weergave van de tellers (de telling bij "Tasks" en
"Meetings" is wel getest, die van "For you" niet), het palet, het gebruikersmenu, de pil, het thema, de focus na een
paginawissel, `useTrackUnread`, het vooruit laden, de lade en smalle vensters, `App` met zijn volgorde van beelden, en de
sneltoetsen zelf (alleen het herkennen is getest).

**Niet gemeten**: de tijd tot het eerste beeld, de vensterbalk op Windows, de flits "OpenWork" op macOS, `mod+,` en
`mod+0` tegen het systeemmenu, en het gebruik met een schermlezer.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

Onder `apps/bonzaiwork/`:

| Bestand | Inhoud |
|---|---|
| `index.html` | thema vóór het eerste beeld, skelet, `noindex` |
| `public/favicon.svg` | pictogram van de pagina, genoemd in `index.html` |
| `vite.config.ts` | bouw, poort, tests |
| `src/main.tsx` | opstarten |
| `src/app.tsx` | keuze van het beeld, luie pagina's, vooruit laden, onbekend adres |
| `src/styles.css` | maten, slepen, ruimte voor vensterknoppen, minder beweging |
| `src/copy.ts`, `src/copy/shell.ts`, `src/copy.test.ts` | teksten |
| `src/copy/global.ts` | teksten van onder meer "Meetings" en een nieuw project; de shell gebruikt ze niet zelf |
| `src/backend/select.ts`, `src/backend/context.tsx` | keuze van de backend en de toegang ertoe |
| `src/backend/types.ts`, `src/backend/queries.ts` | interface, sleutels en verversing |
| `src/backend/live/http.ts`, `src/backend/live/index.ts`, `src/backend/demo/index.ts` | capabilities, `chats.search`, `engine` |
| `src/lib/router.ts`, `router.test.ts`, `router-history.test.ts` | adressen en terugstapel |
| `src/lib/shortcuts.ts`, `shortcuts.test.ts` | sneltoetsen |
| `src/lib/platform.ts` | platform, opmaak van toetsen, plek van de vensterknoppen |
| `src/lib/theme.ts`, `src/lib/storage.ts` | thema; veilige `localStorage` |
| `src/lib/use-media.ts`, `use-opened-once.ts`, `idle.ts`, `lazy-module.ts` | breekpunten; pas laden bij gebruik; rustig moment, voor de code van dialogen, menu's, tooltips en toasts |
| `src/lib/format.ts` | `fold` (zoeken zonder hoofdletters en accenten) en `relativeTime` (tijden in het palet) |
| `src/lib/native-app-name.ts`, `native-app-name.test.ts` | naam op macOS |
| `src/lib/recent-errors.ts`, `errors.ts`, `card-keys.ts` | recente fouten; zinnen; losse toetsen op een kaart |
| `src/features/shell/app-shell.tsx` | de shell, sneltoetsen, focus, melding over de engine |
| `src/features/shell/tab-bar.tsx` | vensterbalk, tabbladen, overloop, pil |
| `src/features/shell/sidebar.tsx`, `user-menu.tsx` | zijbalk en gebruikersmenu |
| `src/features/shell/command-palette.tsx`, `shortcuts-sheet.tsx` | palet; overzicht van sneltoetsen |
| `src/features/shell/tabs-model.ts`, `tabs-store.ts`, `session-tabs.ts`, `tab-sync.tsx` | tabbladen |
| `src/features/shell/tabs-model.test.ts`, `tab-sync.test.tsx` | tests daarvan |
| `src/features/shell/ui-store.ts`, `unread.ts` | stand van vensters; "Done" |
| `src/components/top-bar.tsx`, `session-status.tsx`, `brand.tsx` | balk en titel; statusteken; merk |
| `src/components/project-icon.tsx`, `src/components/ui/chip.tsx`, `avatar.tsx` | pictogram van een project; woorden van een stand; initialen |
| `src/components/ui/command.tsx`, `failure.tsx`, `failure.test.tsx`, `icon-button.tsx`, `overlay.tsx`, `menu.tsx`, `toast.tsx`, `tooltip.tsx`, `misc.tsx`, `kbd.test.tsx`, `primitives.test.tsx` | gedeelde onderdelen die de shell gebruikt |
| `scripts/smoke-packaged.mjs` | smoketest van de verpakte app |
| `desktop-main/main.ts` | desktopstart; zet onder meer `OPENWORK_DISABLE_UPDATER` ([desktop-en-verpakking](../desktop-en-verpakking/spec.md)) |

Van andere onderwerpen, maar nodig voor de shell:

| Bestand (onder `src/features/`, tenzij anders vermeld) | Onderwerp |
|---|---|
| `projects/use-listed-projects.ts`, `projects/new-project-dialog.tsx`, `project/project-switcher.tsx`, `project/frame.tsx`, `project/project-page.tsx`, `project/store.ts` | [projecten](../projecten/spec.md) |
| `sessions/sessions-model.ts`, `chat/first-message.ts`, `chat/first-message.test.ts`, `chat/chat-view.tsx`, `chat/chat-actions.tsx`, `chat/project-home.test.tsx` | [sessies](../sessies/spec.md) en [chat](../chat/spec.md) |
| `home/visible.ts`, `home/storage-seen.test.tsx`, `home/home-page.tsx`, `today/park-dialog.tsx` | [voor-jou](../voor-jou/spec.md) |
| `tasks/model.ts`, `tasks/model.test.ts` | [taken](../taken/spec.md) |
| `recordings/model.ts`, `recordings/model.test.ts`, `recordings/recording-detail-page.tsx` | [opnames](../opnames/spec.md) |
| `brain/share-model.ts`, `brain/share-model.test.ts`, en `src/backend/knowledge.ts`, `knowledge.test.ts` (een deelkaart telt als wachten; filters met de vlag uit) | [teamkennis](../teamkennis/spec.md) |
| `feedback/feedback-dialog.tsx` | [feedback](../feedback/spec.md) |
| `settings/app-settings.tsx` (de groepen, de keuze van het thema) | [instellingen](../instellingen/spec.md) |
| `onboarding/gate.ts`, `onboarding/gate.test.ts`, `onboarding/onboarding.tsx` | [onboarding](../onboarding/spec.md) |

Van upstream, alleen gelezen: `apps/desktop/electron/main.mjs`, `preload.mjs` en `app-menu.mjs`.

### 14.2 Van eis naar code en test

| Eis | Code | Test |
|---|---|---|
| FR-001 tot en met FR-003 | `index.html`, `ShellSkeleton` in `app.tsx`, `main.tsx`, `lib/theme.ts` | geen |
| FR-004 | `lib/native-app-name.ts`, `main.tsx` | `native-app-name.test.ts` |
| FR-005 tot en met FR-007, FR-127 | `app/backend/select.ts`, `App` en `Unavailable` in `app.tsx`, `useStatus` in `queries.ts`, `lib/errors.ts` | geen |
| FR-008 | `needsFirstStart` in `onboarding/gate.ts` | `gate.test.ts` |
| FR-009 | `main.tsx` | geen |
| FR-010 en FR-011 | `needsOnboarding` en `bounced` in `app.tsx`; `begin` in `onboarding/onboarding.tsx` | `gate.test.ts` voor de voorwaarde; de sprong zelf niet |
| FR-012 en FR-013 | luie delen en `prefetchProjectPage` in `app.tsx` | geen |
| FR-014 | `useDocumentTitle` in `top-bar.tsx`, `ProjectTabs` in `project/project-page.tsx` | geen |
| FR-015 tot en met FR-018 | `parse`, `href` in `lib/router.ts`; groepsnamen in `copy.settings.appGroups` (de pagina) en `copy.shell.appSettingsGroups` (het palet) | `router.test.ts` (adressen) |
| FR-019 | `projectTabAvailable` en `PERSONAL_HIDDEN_TABS` in `project/frame.tsx`, `ProjectTabs` | zie [projecten](../projecten/spec.md) |
| FR-020 tot en met FR-022 | `settingsGroupOf`, `parse`, `parseProject`; `ProjectSettingsPage` in `settings/project-settings.tsx`; `NotFound` in `app.tsx`; `AppSettingsPage` (groep `toegang`) | `router.test.ts` (adressen) |
| FR-023 | `project/project-page.tsx` | zie [projecten](../projecten/spec.md) |
| FR-024 en FR-025 | `parse` | `router.test.ts` (codering) |
| FR-026 tot en met FR-031 | `record`, `navigate`, `goBack`, `goForward`; regels in `command-palette.tsx` | `router-history.test.ts`; de grens van 100 en eerdere bezoeken aan een vervangen adres niet |
| FR-032 tot en met FR-034 | `app-shell.tsx`, `styles.css`, `DESKTOP` in `use-media.ts` | geen |
| FR-035 en FR-036 | `AppShell`, `useShortcuts`, `toggleSidebar`, de zetters in `ui-store.ts`, `Sheet` in `ui/overlay.tsx` | geen |
| FR-037 en FR-038 | regels bij `data-titlebar` in `styles.css` | geen |
| FR-039 | `AppShell`, `EngineBanner`, `FailureNotice` | `failure.test.tsx` voor de fout |
| FR-040 | `PageHeader`, `PageTitle`, `PAGE_COLUMN` in `top-bar.tsx`; `Frame` in `recordings/recording-detail-page.tsx` | geen |
| FR-041 tot en met FR-044 | `sidebar.tsx`, `setNewChat` in `ui-store.ts` | geen |
| FR-045 | `useForYouCount` in `home/visible.ts` | geen test voor de teller; `storage-seen.test.tsx` raakt alleen de meldingen over opslag |
| FR-046 en FR-047 | `useTaskCount`, `useRecordingsToReview` | `tasks/model.test.ts` (`taskCount`), `recordings/model.test.ts` (`countToReview`), `demo/index.test.ts` voor het slot op opnames |
| FR-048 tot en met FR-055 | `sidebar.tsx` (`SidebarRow`, `RISE`, `MAX_RECENT_SESSIONS`; `live` laat het archief weg voor beide lijsten) | geen |
| FR-056 tot en met FR-060 | `tab-sync.tsx`, `tabs-model.ts` | `tab-sync.test.tsx`, `tabs-model.test.ts` |
| FR-061 tot en met FR-063 | `SessionTabItem` in `tab-bar.tsx`, `closeSessionTab` | `tabs-model.test.ts` (de buur en niet archiveren) |
| FR-064 tot en met FR-066 | `closed` in `tabs-store.ts`, `ActiveSessionTab`; `chat-actions.tsx`; `searching` en `MAX_SEARCH_PAGES` in `chat/chat-view.tsx` | `tab-sync.test.tsx`; niet met oudere bladzijden |
| FR-067 | `useTabsHousekeeping` | alleen `dropTabs` in `tabs-model.test.ts` |
| FR-068 | `TABS_KEY`, `parseStoredTabs` | `tabs-model.test.ts` |
| FR-069 en FR-070 | `SessionTabItem` | geen |
| FR-071 | `moveSessionTab`, `stepTarget`, `moveTab` | `tabs-model.test.ts` (de functies) |
| FR-072 | `useStripEdges`, `AllTabsMenu` | geen |
| FR-073 | `stepSessionTab` | geen |
| FR-074 | `TabBar` | geen |
| FR-075 tot en met FR-080 | `GatewayPill`, `projectHasKey`, `windowButtonsOnRight` | geen |
| FR-081 en FR-082 | `session-status.tsx` | geen in dit onderwerp |
| FR-083 en FR-084 | `unread.ts`, `Sidebar` | geen |
| FR-085 | `useTabGlyphs`, `useShares`, `visibleAttentionItems` | `brain/share-model.test.ts` (`chatStatusWithShare`); het weglaten van deelkaarten met de vlag uit niet; zie [teamkennis](../teamkennis/spec.md) |
| FR-086 tot en met FR-096, FR-128 | `command-palette.tsx` (`runRoutine` voor FR-091, `intentLocked` voor FR-096), `ui/command.tsx`, `lib/format.ts`; `useStartSession` in `chat/first-message.ts` | geen voor het palet; `first-message.test.ts` voor FR-095 d |
| FR-097 tot en met FR-101 | `SHORTCUTS`, `chordShown`, `matchShortcut`; `mod+Enter` in `onInputKeyDown` in `command-palette.tsx` | `shortcuts.test.ts`, zonder Apple en zonder `mod+Enter` |
| FR-102 | `inOverlay`, `useShortcuts` | geen |
| FR-103 | `lib/card-keys.ts` | zie [voor-jou](../voor-jou/spec.md) |
| FR-104, FR-105 en FR-129 | `shortcuts-sheet.tsx`, `chordLabel`, `Kbd` en `KbdRow` in `ui/misc.tsx` | `shortcuts.test.ts` voor de opmaak met Ctrl, `kbd.test.tsx` voor FR-129 |
| FR-106 en FR-107 | `project-switcher.tsx`, `switcherOpen`; `ProjectHeader` in `project/frame.tsx`, `ProjectPills` in `chat/project-home.tsx` | `project-home.test.tsx` voor FR-107 |
| FR-108 en FR-109 | `useSidebarProjects`, `projectChipStatus`; `projectStatus` in `projects/projects-page.tsx` en in `command-palette.tsx` | geen in dit onderwerp |
| FR-110 | `rememberProject`, `startProject` | `sessions-model.test.ts` voor de keuze van het project; het onthouden niet |
| FR-111 tot en met FR-115 | `user-menu.tsx` | geen; de smoketest opent het menu |
| FR-116 en FR-117 | `EngineBanner` | geen in dit onderwerp |
| FR-118 tot en met FR-120 | `ui/failure.tsx`, `FAILURE_CARRIES_MS` | `failure.test.tsx` |
| FR-121 | `lib/recent-errors.ts`, `reportFailure` in `ui/failure.tsx`, `useFailure` in `lib/errors.ts`, het aanmelden in `settings/connections.tsx`, `watchErrors` | geen in dit onderwerp |
| FR-122 tot en met FR-124 | `lib/theme.ts`, `settings/app-settings.tsx`, regel `theme` in het palet | geen |
| FR-125 en FR-126 | `AppShell`, `PAGE_TITLE` | geen |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

**Eerst nodig**

- [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de backend-interface en een demo om tegen te bouwen.
- [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): tokens, onderdelen en teksten.
- [desktop-en-verpakking](../desktop-en-verpakking/spec.md): het venster en de klassen op het document. Voor de demo niet.
- Van [projecten](../projecten/spec.md), [sessies](../sessies/spec.md) en [onboarding](../onboarding/spec.md) het minste:
  de projectlijst, de sessielijst en de poort.

**Volgorde**

1. `lib/storage.ts`, `platform.ts`, `theme.ts`, `router.ts` met de terugstapel. Zuiver, met tests.
2. `index.html`, `main.tsx` en `app.tsx`: opstarten, skelet, foutscherm en onbekend adres.
3. `tabs-model.ts` en `tabs-store.ts`, met tests vóór er iets te zien is.
4. `AppShell` met een lege zijbalk en vensterbalk; de breekpunten; de lade; slepen in Electron.
5. De zijbalk: plekken, projecten, sessies; daarna de tellers.
6. `ActiveSessionTab` en `useTabsHousekeeping`, daarna `TabBar` met slepen, toetsen en overloop.
7. `shortcuts.ts` en `useShortcuts`, dan het overzicht.
8. Het palet, als laatste van de grote onderdelen: het leunt op alles hierboven.
9. Meldingen, focus na een paginawissel, statusteken met "Done", de pil en het gebruikersmenu.
10. Luie delen en vooruit laden.

**Valkuilen uit de eerste bouw**

- **Een oude lijst is geen bewijs dat een sessie weg is.** Lees eerst opnieuw, anders verliest een net gemaakte sessie
  haar tabblad (`tab-sync.tsx`).
- **Een gesloten tabblad komt terug** als elke verversing het opent. Onthoud wat de gebruiker sloot, en wis dat bij een
  nieuwe aankomst.
- **Vervangen stappen maken dubbele buren** in de terugstapel. Haal die weg, anders lijkt "Back" niets te doen.
- **`history.replaceState` geeft geen `hashchange`.** Stuur hem zelf.
- **Het effect van de poort kan op een oude route draaien.** Lees het adres opnieuw voordat je stuurt.
- **Twee wisselaars op één pagina** met één stand gaan samen open. Geef elk een naam.
- **Focus na een lade komt laat terug.** Eén controle is te vroeg; daarom 300 en 700 ms. Een dialoog die uit het palet
  opent, wacht om dezelfde reden 80 ms.
- **De mod-toets hangt van het platform af.** De test zet daarom zelf een vaste `navigator`, anders slaagt hij alleen op
  één systeem.
- **Links en knoppen in een sleepbare balk** zijn in Electron pas klikbaar als ze `no-drag` krijgen.
- **De lade is een dialoog.** De regel dat toetscombinaties in een dialoog niets doen, maakt dat `mod+/` haar niet sluit (BG-18). Maak daar een
  uitzondering voor als dezelfde toets moet openen en sluiten.
- **Een mislukte verversing is niet hetzelfde als een mislukte start.** `status.isError` is ook waar met oude gegevens in de cache
  (BG-19). Toets of er gegevens zijn als de shell dan moet blijven staan.
- **De terugstapel vervangt één plek.** Eerdere bezoeken aan een gesloten of verwijderde sessie blijven staan (BG-16).
- **`mod+W`** is van het venster.
- **Een venster kan openen voordat upstream de naam zet.** Zet de naam daarom twee keer.
- **Zet `replace` alleen als het om het open tabblad gaat.** Een ander tabblad sluiten mag de pagina niet veranderen.
- **Het skelet staat twee keer** (`index.html` en `ShellSkeleton`). Laat beide de maten uit §9.2 volgen; nu lopen ze
  achter (BG-05).

**Aanvaarding.** De tests uit §13 bewaken de adressen, de terugstapel, de regels van de tabbladen, de aankomst bij een
sessie, het herkennen van sneltoetsen, de meldingen en de poort. Voor de rest is er geen test: loop US-1 tot en met US-15
met de hand na, of schrijf eerst tests voor de tellers, het palet en smalle vensters.

**Niet overnemen**

- De ongebruikte teksten uit §12, en het veld `today` van `useAttentionCounts`.
- De naam `setNewChat(open)` met een `false` die niets doet; hij bleef voor oude aanroepers.
- `TopBar` als tweede soort balk: alleen de routines en de groep `brein` in een project gebruiken hem nog.
- De voorrang van projectstanden die het palet zelf uitrekent; gebruik `projectChipStatus` (BG-12).
- De oude adressen van instellingen, als niemand ze meer kan hebben. Dat is een keuze voor de eigenaar.

## 16. Open werk

| Punt | Nodig | Verwijzing |
|---|---|---|
| "Done" bijhouden zonder zijbalk in beeld | `useTrackUnread` naar `AppShell` verplaatsen; de eigenaar beslist | BG-01, OV-02 **[OPEN]** |
| Stand van sessies van My agent in hun tabblad | een besluit over de lijsten | BG-02, OV-01 **[OPEN]** |
| `mod+shift+U` vanaf elke pagina | het signaal pas geven als For you er is, of de stand buiten de pagina bijhouden | BG-04, OV-03 **[OPEN]** |
| Systeemmenu zonder werking | luisteren naar de gebeurtenissen van §7.7, of de regels weghalen; dat laatste raakt upstream | BG-08, OV-04 **[OPEN]** |
| `mod+,` en `mod+0` in de verpakte app | meten op macOS, Windows en Linux | BG-09 **[NIET GEMETEN]** |
| Foutscherm bij een mislukte verbinding | `main.tsx` hetzelfde scherm laten tonen als `Unavailable` | BG-06, OV-05 **[OPEN]** |
| Fout in het palet zelf | een plek onder het zoekveld | BG-11, OV-06 **[OPEN]** |
| Foutscherm bij een mislukte verversing van de status | in `App` ook kijken of er gegevens zijn | BG-19 |
| `mod+/` in de open lade | een uitzondering in `useShortcuts` | BG-18 |
| Tabblad van een elders verwijderde sessie, en eerdere bezoeken in de terugstapel | opruimen in `useTabsHousekeeping` en in `lib/router.ts` | BG-16, BG-17 |
| Maten van het skelet | gelijk trekken met §9.2 | BG-05 |
| Tabbladen op een ander apparaat, echte pil, naam van de gebruiker | de drie routes uit §7.1 | OV-07, OV-08, OV-09 **[VOORSTEL]** |
| Zoeken in berichten in de echte app | een route op de server | FR-092 |
| Weergave voor de telefoon | een eigen ontwerp | BG-15, OV-10 **[VOORSTEL]** |
| Tests | tellers, palet, gebruikersmenu, pil, focus, thema, "Done", smalle vensters | §13 |
