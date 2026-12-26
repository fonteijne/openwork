# Het documentpaneel en bestandslinks: plan zoals gebouwd

Hoe het paneel naast het werk en de links in tekst gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de
nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder eigen schakelaar. "Reload" kwam op 1 november 2026 (`871eec9f`), de tabbladen en de greep op 18 december 2026 (stap 4e van v3, `1075b82f`), het tabblad voor webpagina's dezelfde dag (stap 6, `4397a982`). De bestanden van het team staan achter `bonzaiworkTeamKnowledge`, die standaard uit staat |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`ui-v3.md`](../../ui-v3.md) (besluiten `V3-1`, `V3-9`, `V3-12`; stap 4e, 4f en 6), [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) §6 (het bestand in het adres), de [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) (`A15`, `A16`, `A35`, `B2`), het [ontwerpsysteem](../../design-system/README.md) |
| **Architectuur in de kennisbank** | [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) (deels nog met namen van v2) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `chat/` | `apps/bonzaiwork/src/features/chat/` |
  | `project/` | `apps/bonzaiwork/src/features/project/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `server/` | `apps/server/src/` (de server van OpenWork; upstream) |
  | `schil/` | `apps/desktop/electron/` (de desktop-app van OpenWork; upstream) |

- "Afgeleid" betekent: het volgt uit de code, maar geen test bewijst het en het is niet in een draaiende app gezien.
- Er zijn voor dit onderwerp geen hulpmiddelen van de AI. Wel leest de app de stappen `write`, `edit`, `multiedit`, `patch` en
  `apply_patch` van de engine, om te weten welke bestanden een beurt opleverde.

## 1. Samenvatting

Alles staat in de app. Er is geen eigen route, geen eigen bestand op schijf en geen eigen pakket.

- **Het adres is de bron.** `chat/file-link.tsx` leest en schrijft het open bestand in de hash: `?bestand=<pad>`, of `?team=<pad>`
  voor een bestand van het team. Elke plek die een bestand opent, roept `openProjectFile` aan; het scherm met het paneel leest het
  adres met `useOpenedFile`.
- **Het paneel** is `DocumentPanel` in `chat/document-panel.tsx`. Het sessiescherm (`ChatView`) en de projectpagina (`ProjectTabs`)
  zetten hetzelfde onderdeel ernaast of in een sheet. `chat/side-panel.tsx` heeft de rij tabbladen, de breedte en de greep.
- **De inhoud** komt uit één query, `useFileContent` in `chat/sidecar.tsx`, over de methode `config.readFile` van de backend. In
  de echte app is dat een route van OpenWork.
- **Links.** `app/lib/file-links.ts` maakt van een link of pad een pad in het project, of `null`. `app/lib/markdown.ts` maakt
  veilige HTML. `app/components/prose-html.tsx` vangt de klik en kiest: systeembrowser, paneel, mailprogramma, of het gewone gedrag
  van de browser.
- **Naar buiten** gaat het via `app/backend/live/desktop.ts`, dat de brug van de schil gebruikt.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De app draait in het venster van Electron; in de verpakte app geladen als `file://` (`loadFile` in `schil/main.mjs`), met relatieve paden (`base: "./"` in `apps/bonzaiwork/vite.config.ts`) |
| App | React (19.2.8 in de catalogus van `pnpm-workspace.yaml`), Vite `^6.4.4`, TanStack Query `^5.96.2`, Zustand `^5.0.12`, Base UI `^1.4.1` (de sheet), iconen van `lucide-react` |
| Markdown | `marked` `^17.0.1` met `gfm: true`, `breaks: false`; daarna `dompurify` `^3.4.17`. Samen in een eigen brok van de build (`markdown` in `manualChunks`) |
| Opslag | Eén getal in `localStorage`. De rest in het geheugen of in het adres |
| Server | De bestandsroutes van OpenWork, `server/routes/files.ts` |
| Engine | Alleen indirect: de stappen van een beurt, die de app al heeft |
| Testen | Vitest `^5.0.5` met `happy-dom` 21.0.4 |
| Platformen | macOS, Windows en Linux. Paden van Windows zijn getest op tekst, los van het filter; een kaal pad met een schijfletter komt daar niet doorheen (BG-17). Openen buiten de app is op geen platform gemeten |

## 3. Toets aan de harde eisen

| Eis | Hoe het paneel eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Markdown, tekst en HTML toont de app zelf | Afbeeldingen, pdf en Office niet: daarvoor is een programma van de gebruiker nodig (`BG-03`) |
| **E2** Eigen UI | Alles staat in `apps/bonzaiwork` en importeert niets uit `apps/app` | – |
| **E3** Upstream blijft mergebaar | Geen upstream-bestand gewijzigd. De routes en de brug van de schil worden gebruikt zoals ze zijn | Om de klikafvanger van de schil heen gebouwd in plaats van hem aan te passen (§11, keuze 5) |
| **E4** Alleen LiteLLM | Niet van toepassing: er komt geen model aan te pas | – |
| **E5** Keys nooit in configbestanden | Niet van toepassing | – |
| **E6** Geen verkeer naar de OpenWork-cloud | De app leest alleen bij de lokale server | Een webpagina in het paneel kan zelf het internet op (`BG-14`), en `video` en `audio` in opgemaakte tekst kunnen van buiten laden (`BG-18`; `OV-02`). Niet gemeten. `apps/bonzaiwork/index.html` heeft geen Content-Security-Policy |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Eigen code in de eigen app | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** Het paneel heeft geen schakelaar: `V3-1` zegt dat v3 in zijn geheel zonder schakelaar komt | Alleen het deel over het team hangt aan een vlag |

## 4. Architectuur

```
Waar iets opent                       Het adres                          Waar het te zien is
───────────────                       ─────────                          ───────────────────
documentkaart  ┐                      window.location.hash               ChatView (sessie)
"Show file"    │  useOpenProjectFile    ?bestand= / ?team=                 ├─ PanelResizer + <aside>  (ruimte ≥ 850 px)
bron, "View"   ├─► openProjectFile ─►  setFileParam (replaceState) ─►      └─ Sheet                   (minder ruimte)
rij in Files   │                       sticky (geheugen)      useOpenedFile
recent bestand │                              ▲                           ProjectTabs (projectpagina, My agent)
link in tekst  ┘                              │ hashchange                  ├─ <aside>                (venster ≥ 920 px)
   ▲                                          │                             └─ Sheet                  (smaller)
   │                                                                               │
ProseHtml ─ onLink ─► markdownLinkTarget                                    DocumentPanel
   │                                                                          ├─ tabbladen: usePanelTabs (geheugen)
   ├─ weblink, mail ─► backend.desktop.openUrl ─► schil ─► systeembrowser     ├─ inhoud: useFileContent
   └─ de rest ─► gewone link met target=_blank ─► schil (§6.6)                │     └─► backend.config.readFile
                                                                              │            └─► GET /workspace/:id/files/content
                                                                              └─ ProseHtml | BrowserPane (iframe) | <pre>
```

**Wie wat aanroept**

| Onderdeel | Roept aan | Voor |
|---|---|---|
| `ProjectPage` (`project/project-page.tsx`) | `ProjectFileLinks` | De linkopener voor alle berichten eronder, via context. In een sessie met `chatId`, op de projectpagina met `null` |
| `ChatView` (`chat/chat-view.tsx`) | `useOpenedFile`, `useOpenProjectFile`, `usePanelWidth`, `latestDocument`, `deliveredDocuments` | Het paneel, de greep, de knop in de kop, `draft` |
| `ProjectTabs` (`project/project-page.tsx`) | `useOpenedFile`, `usePanelWidth`, `closeProjectFile` | Het paneel zonder greep; sluiten bij een ander tabblad |
| `DocumentPanel` | `useFileContent`, `useMarkdownLinkOpener`, `usePanelTabs`, `renderMarkdown` | Inhoud, links vanaf de map van het document, tabbladen |
| `MessageView`-onderdelen (`chat/message-view.tsx`) | `DocumentCard`, `useOpenLink`, `actions.onOpenFile` | Kaarten, links, bronnen, "View" |
| `FileList` (`project/files-tab.tsx`), `RecentDocuments` (`chat/project-home.tsx`) | `useOpenProjectFile(project, null)` | Rijen en recente bestanden |
| `SharedHistory` (`app/features/brain/project-history.tsx`) | `navigate`, dan `openProjectFile` | "View newest version" **[VLAG UIT]** |

De richting is steeds dezelfde: openen schrijft het adres, het adres bepaalt wat het paneel toont. Geen onderdeel houdt daarnaast een
eigen "open bestand" bij, behalve `sticky` (§6.1).

## 5. Opslag en schijfindeling

Het paneel schrijft nooit in een bestand van het project. Op schijf staat alleen de breedte.

| Plek | Vorm | Wie schrijft |
|---|---|---|
| `localStorage`, sleutel `bonzaiwork.panel-width.v1` (`WIDTH_KEY`) | Een getal in JSON, in px, zoals `512`. `null` na het terugzetten van de standaard. Bij lezen telt alles wat geen getal is of kleiner is dan 380 als "geen" | `usePanelWidth` in `chat/side-panel.tsx`, bij elke beweging van de greep |
| De hash van het adres | `#/p/<projectId>/c/<chatId>?bestand=Notes/Plan%20B.md`, of `#/p/<projectId>?team=30%20Resources/Werkwijze.md` | `setFileParam` in `chat/file-link.tsx` |
| Geheugen: `sticky` | `{ projectId: string; path: string } \| null` | `setFileParam`, `remember` in `chat/file-link.tsx` |
| Geheugen: `usePanelStore` (Zustand) | `byKey: Record<string, readonly string[]>`: per sleutel de paden in volgorde van openen. De sleutel is de `chatId`, of `project:<projectId>` op de projectpagina | `usePanelTabs` in `chat/side-panel.tsx` |
| Geheugen: cache van TanStack Query | sleutel `["file", projectId, chatId, path]`, waarde `FileContent` | `useFileContent` in `chat/sidecar.tsx` |
| Geheugen: cache van opgemaakte tekst | `Map<string, string>` van bron naar HTML, hooguit 200 stuks | `renderMarkdown` in `app/lib/markdown.ts` |

Paden zijn altijd relatief aan de map van het project, met `/` als scheiding, ook op Windows. Een bestand van het team heeft
intern het pad `_gedeeld/<pad>` (`SHARED_FOLDER` in `policy/index.ts`); in het adres staat dat deel niet.

`FileContent` (in `app/backend/types.ts`):

```json
{ "path": "Notes/Plan.md", "content": "# Plan voor januari\n…", "bytes": 1260, "updatedAt": 1798200000000 }
```

`content` is `null` als het bestand geen leesbare tekst is of te groot is. `updatedAt` is in milliseconden, of `null`.

## 6. Levensloop

### 6.1 Start en het adres

1. `apps/bonzaiwork/src/main.tsx` roept `watchRouteHistory()` aan: de stapel voor Terug en Vooruit legt het beginadres vast, met
   een eventueel `?bestand=` erin (RG-09).
2. De code van de projectpagina laadt apart (`loadProjectPage` in `app/app.tsx`). Daarbij laadt `chat/file-link.tsx`. Die leest meteen
   het adres (`remember`) en zet `sticky`. Zo staat het bestand er weer na herladen (FR-033).
3. Dezelfde module luistert naar `hashchange`:
   - staat er een bestand in het nieuwe adres, dan wordt dat `sticky`;
   - staat er geen bestand in en is het project hetzelfde als in `sticky`, dan zet `writeHash` het bestand terug in het adres (FR-032).
     Het project komt uit `routeProjectId(parse(hash))`; ook `#/nieuw/<projectId>` telt (RG-10);
   - anders wordt `sticky` `null` en is het paneel dicht.
4. `useOpenedFile(projectId)` geeft het bestand alleen als het project uit het adres klopt. Het gebruikt `useSyncExternalStore`, met als
   bronnen `hashchange` en de eigen lijst `listeners`.

**De volgorde van twee luisteraars telt (afgeleid).** `watchRouteHistory` luistert als eerste, omdat `file-link.tsx` later laadt. De
stapel ziet daardoor het schone adres, vóórdat het bestand er weer in staat. Zou `file-link.tsx` eerder laden, dan legt de stapel
adressen mét bestand vast. Terug naar een adres zonder bestand wordt dan meteen een ander adres, en `record` ziet dat als een nieuwe
stap. Niets in de code bewaakt dit (§15).

### 6.2 Een bestand openen

1. Een kaart, bron, rij, link of knop roept `useOpenProjectFile(project, chatId)(path)` aan. Staat teamkennis uit en is het een pad
   van het team (`isTeamPath`), dan gebeurt er niets.
2. `openProjectFile` → `setFileParam(path, projectId)`:
   1. `sticky` krijgt project en pad;
   2. `withFileParam` haalt `bestand` en `team` uit de hash, laat andere parameters staan, en zet de juiste erbij;
   3. is het adres anders, dan `history.replaceState` met de bestaande `history.state`. Er komt geen stap bij (FR-031);
   4. `notify()` waarschuwt de eigen `listeners`, want `replaceState` geeft geen `hashchange`.
3. Het scherm ziet het nieuwe pad via `useOpenedFile` en zet `DocumentPanel` neer.
4. `usePanelTabs(key, path)` zet het pad achteraan in de rij, als het er nog niet in staat. Tot dat effect gelopen heeft, voegt de
   hook het zelf toe aan wat hij teruggeeft, zodat het tabblad er meteen is.
5. `useFileContent` haalt de inhoud op. De titel volgt zodra de inhoud er is; tot dan staat er de bestandsnaam.
6. Een ander pad zet de schuifstand van het document op 0 (FR-016).

### 6.3 Lezen, fouten en "Reload"

1. De live-backend vraagt `GET /workspace/:id/files/content?path=…&session=…` (§7.1).
2. Antwoord 400 of 413 wordt geen fout maar `{ content: null, bytes: 0, updatedAt: null }`. Daardoor staat er "No preview is available
   for this file (0 B)." (BG-04).
3. Elke andere fout gaat door. TanStack Query probeert het nog één keer (`retry: 1` in `main.tsx`), met zijn eigen wachttijd. Tot die
   tweede poging klaar is, staan de grijze balken er.
4. Daarna staat `errorText(error)` in het paneel, met "Retry" (`file.refetch()`).
5. **"Reload"** roept `queryClient.refetchQueries({ queryKey, exact: true })` aan. `useIsFetching` op dezelfde sleutel laat het pictogram
   draaien en zet `aria-busy`. Een klik tijdens het ophalen wordt overgeslagen.
6. Mislukt "Reload", dan heeft de query een fout én nog de oude inhoud. De controle op een fout komt vóór de inhoud, dus de tekst maakt
   plaats voor de fout. De controle op een webpagina kijkt alleen of er inhoud is, dus die blijft staan zonder melding (RG-04, afgeleid).
7. Is de inhoud ouder dan 10 seconden (`staleTime: 10_000`), dan leest de app opnieuw bij het opnieuw openen. Niets in de
   code maakt `["file", …]` ongeldig, ook niet het einde van een beurt (BG-06). Wel zet `AssistantTurn` na de beurt een nieuwe
   `DocumentCard` neer voor elk gewijzigd bestand (§6.5, stap 4). Die gebruikt via `useDocumentHeading` dezelfde sleutel als
   `DocumentPanel` en is dus een tweede waarnemer. Is de inhoud dan ouder dan 10 seconden, dan leest TanStack Query opnieuw
   (`refetchOnMount` staat nergens uitgezet en is standaard aan), en het open paneel toont de nieuwe tekst (FR-019). Mislukt die lezing,
   bijvoorbeeld omdat de beurt het bestand verwijderde, dan geldt stap 6. Dit volgt uit de code en de standaarden van TanStack Query
   5, en is niet uitgevoerd. Een kaart die er al stond van een eerdere beurt, leest niet opnieuw.
8. `refetchOnWindowFocus: true` in `main.tsx` doet minder dan de naam zegt. TanStack Query 5.96.2 luistert naar `visibilitychange`, niet naar
   `focus` (`FocusManager` in `@tanstack/query-core`). Het venster van de schil heeft `backgroundThrottling: false`, wat volgens de typen van
   Electron ook de zichtbaarheid van de pagina raakt. In de desktop-app geeft terugkeren naar het venster dus waarschijnlijk geen nieuwe
   lezing (afgeleid, **[NIET GEMETEN]**).

### 6.4 Een tabblad of het paneel sluiten

1. Het kruisje roept `close(tab)` van `usePanelTabs` aan. Die haalt het pad uit de rij en geeft terug wat er in beeld hoort:
   - was het niet het open tabblad: het open tabblad;
   - anders het tabblad rechts ervan, anders dat links, anders `null`.
2. `null` sluit het paneel (`onClose` = `closeProjectFile`). Een ander pad gaat door `openProjectFile`.
3. "Close" in de balk, "Hide file" in de kop en het wegklikken van de sheet roepen alleen `closeProjectFile()` aan: het bestand gaat uit
   het adres, `sticky` wordt `null`, de rij blijft staan (FR-026).
4. Op de projectpagina sluit een ander tabblad het bestand (`useLayoutEffect` op `tab` in `ProjectTabs`). `previousTab` begint op het
   huidige tabblad, dus herladen sluit niets (FR-044).

### 6.5 Een opgeleverd document

1. Na de beurt neemt `deliveredDocuments(messages, projectPath)` de stappen met status `completed` en hulpmiddel `write`, `edit`,
   `multiedit`, `patch` of `apply_patch` (`CHANGE_TOOLS` in `app/lib/tools.ts`).
2. Het pad komt uit `filePath`, `file_path`, `path` of `filename`. Ontbreekt dat, dan uit de regels `*** Add File:`,
   `*** Update File:`, `*** Delete File:` en `*** Move to:` van de patch (`patchFiles`). Ook een verwijderd bestand telt dus mee (RG-01).
3. `touchedFiles` maakt elk pad uniek en sorteert op bestandsnaam. `projectRelativePath` maakt het relatief en laat weg wat buiten het
   project ligt. Bij een relatief pad kijkt het alleen naar de tekst (FR-003, RG-13).
4. `chat/message-view.tsx` zet per pad een `DocumentCard`, alleen als de beurt niet meer loopt (`props.live`).
5. De kop van de sessie gebruikt `latestDocument`: van achter naar voren de eerste afgeronde beurt met een document, en daarvan het eerste.
6. `ChatView` noemt een beurt lopend (`liveTurn`) zolang de sessie `running` of `waiting` is, dus ook bij een vraag of toestemming. Na
   stoppen of een fout vervalt dat; elke stap met `completed` telt dan mee. Na Undo komen de beurten uit de berichten vóór
   `revertMessageId`.

Wat `bash` of een hulpmiddel van een connectie op schijf verandert, ziet deze weg niet (BG-20). De berichten van een subagent staan in
diens eigen sessie en gaan hier niet mee (afgeleid).

Met teamkennis uit filtert `ChatView` de stappen met een pad van het team al uit de berichten, vóór stap 1.

### 6.6 Een klik in opgemaakte tekst

`ProseHtml` vangt `click` en `auxclick`, alleen voor de linker- en de middelste knop. In deze volgorde:

1. Heeft de link `data-external-href`, dan `backend.desktop.openUrl(waarde)`. Bedoeld is dat alleen `renderMarkdown` dat kenmerk zet, bij
   een webadres. Ruwe HTML in de bron kan het ook zelf meebrengen, en de waarde wordt hier niet opnieuw getoetst (BG-15).
2. Anders krijgt `onLink(href)` de keuze. In een antwoord is dat de opener uit `ProjectFileLinks`, in een document die van het paneel met
   de map van dat document. Geeft `markdownLinkTarget` een pad, dan opent het paneel. Op de plekken zonder
   opener (FR-061) valt deze stap weg.
3. Anders, bij `mailto:`, `backend.desktop.openUrl(adres)`.
4. Anders doet de app niets en geldt het gewone gedrag van `<a target="_blank">`.

Mislukt stap 1 of 3, dan `reportFailure(errorText(…))`: de melding bovenaan de werkplek.

**Wat de schil met stap 4 doet (afgeleid uit `schil/main.mjs`, niet uitgevoerd).** De pagina staat op `file://`, dus een kaal pad wordt een
`file://`-adres. `setWindowOpenHandler` geeft zo'n adres aan `shell.openPath`, zonder te vragen en zonder te kijken waar het ligt:

| Link in de tekst | Wat er opent |
|---|---|
| Volledig pad, of een relatief pad met genoeg `../`, naar iets anders dan Markdown of naar Markdown buiten het project | Dat bestand, in het standaardprogramma van het systeem (BG-01) |
| Relatief pad zonder `../` naar iets anders dan Markdown | Een pad in de map van de app zelf; dat bestaat niet, zonder melding (BG-02) |
| `#kop` | Het `index.html` van de app zelf, in het standaardprogramma voor webpagina's (RG-11) |
| `//server/map/bestand` | Op Windows een netwerkpad (BG-01) |
| `tel:`, `sms:`, `callto:`, `ftp:`, `ftps:`, `xmpp:`, `matrix:` | Het programma dat het systeem daarvoor heeft, via `openExternalUrl`. Een fout is niet te zien (BG-16) |

Andere schema's in `href` (`javascript:`, `data:`, eigen schema's) haalt het filter al weg. Dat geldt ook voor een kaal `C:\…`: die link
heeft geen `href` meer, `ProseHtml` zoekt `a[href]` en doet niets (BG-17).

### 6.7 De breedte

1. `usePanelWidth` leest de bewaarde breedte bij het maken van het scherm, anders `round(min(560, max(380, innerWidth × 0,36)))`.
2. `ChatView` meet de breedte van het hele gebied van de sessie met een `ResizeObserver` (`areaWidth`). Is die minstens
   `CHAT_MIN_PX + PANEL_MIN_PX + PANEL_CHROME_PX` (850), dan staat het paneel ernaast.
3. Getoond wordt `min(panelWidth, panelMax)`, met `panelMax = max(380, areaWidth − 448 − 22)`. De bewaarde breedte verandert daar niet door.
4. De greep legt bij `pointerdown` de muis vast en onthoudt het beginpunt en de getoonde breedte. Elke `pointermove` rekent vanaf dat punt,
   houdt de grenzen aan, en bewaart meteen. Naar links is breder.
5. Dubbelklikken berekent de standaard opnieuw en bewaart `null`.
6. Een `ResizeObserver` in `ChatView` op het schuifgebied (`scroller`) en de inhoud (`content`) van de sessie roept `place.current()` aan,
   zodat het gesprek zijn plek houdt als het paneel opent, sluit of verandert (FR-062). De regels voor die plek staan in
   [chat](../chat/spec.md).

### 6.8 Teamkennis staat uit

`useOpenedFile` ziet dat het pad van het team is, geeft `null` en haalt het in een effect uit het adres. `useFileContent` geeft de query
`skipToken` en een leeg pad als sleutel, zodat ook inhoud die nog in de cache staat niet in beeld komt. De live- en de demo-backend
weigeren het lezen zelf ook, zonder verzoek (code `unsupported`). Vier lagen dus: niet openen, niet tonen, niet lezen, weigeren.

## 7. Contracten

### 7.1 Routes

BonzaiWork heeft hiervoor geen eigen route. Het gebruikt deze routes van OpenWork (`server/routes/files.ts`). "Client" is
`Authorization: Bearer <clienttoken>`.

**`GET /workspace/:id/files/content`** (client): de inhoud van één tekstbestand.

| Onderdeel | Waarde |
|---|---|
| Invoer | `path` (verplicht, relatief aan het project), `session` (de `chatId`; alleen als het bestand vanuit een sessie openstaat). `fileScope` bestaat ook; BonzaiWork stuurt hem niet |
| Uitvoer | `{ path, content, bytes, updatedAt }`; `content` als UTF-8, `updatedAt` in milliseconden |
| Waar gezocht | Eerst in de map van het project. Bestaat het daar niet, dan in de map waarin de sessie werkt (`resolveScopedWorkspaceFilePath`). `resolveSafeChildPath` vergelijkt alleen de tekst van het pad (`resolve` en `startsWith`, geen `realpath`); `stat` en `readFile` volgen koppelingen op schijf, ook naar buiten (afgeleid) |
| `400 invalid_path` | Geen pad; een nulteken; `.` of `..` als deel; een dubbele punt; een deel dat op een punt of spatie eindigt; een gereserveerde naam van Windows (`WINDOWS_RESERVED_PATH_COMPONENT`); een deel boven 255 bytes (`MAX_PATH_COMPONENT_BYTES`); een extensie die niet als tekst telt |
| `404 file_not_found` | Bestaat niet, of is geen gewoon bestand. De toets op de extensie komt eerst: een verdwenen `.pdf` geeft 400 en geen 404 (RG-01) |
| `413 file_too_large` | Boven 5.000.000 bytes (`FILE_SESSION_MAX_FILE_BYTES`), met `{ maxBytes, size }` |

`normalizeWorkspaceRelativePath` maakt van `\` een `/` en haalt vooraan `/`, `./`, `workspace/`, `workspace/<id>/` en `workspaces/<naam>/` weg.
Een map van het project die zelf `workspace` of `workspaces` heet, wordt daardoor verkeerd gelezen (RG-18, afgeleid).

De extensies die als tekst tellen, staan in `isSupportedWorkspaceTextFilePath` en volledig in spec NFR-06.

**De lijst van bestanden** (voor Files en "Recent files"; gedrag in [projecten](../projecten/spec.md)):

| Route | Wie | Wat |
|---|---|---|
| `POST /workspace/:id/files/sessions` met `{ write: false, ttlSeconds: 60 }` | client | Een leessessie; `{ session: { id, … } }` |
| `GET /files/sessions/:id/catalog/snapshot?includeDirs=false&excludeHeavyDirectories=true&limit=1000[&after=<pad>]` | client | `items` met `path`, `kind`, `size`, `mtimeMs`; `truncated` en `nextAfter` als er meer is. Hooguit 20 keer |
| `DELETE /files/sessions/:id` | client | De leessessie sluiten, ook na een fout |
| `GET /bonzaiwork/brains/:id/files` | client | De bestanden van het team ([teamkennis](../teamkennis/plan.md) §7.2). Een fout geeft geen bestanden van het team **[VLAG UIT]** |

De app laat uit de eigen lijst weg: mappen, elk pad met een deel dat met een punt begint, en alles onder `_gedeeld/`.

`GET /workspace/:id/files/raw` en `…/files/stat` bestaan ook. BonzaiWork gebruikt ze hier niet; ze zijn wel de voor de hand liggende weg
voor een afbeeldingenviewer (BG-03) en voor de echte grootte (BG-04).

### 7.2 Methoden van de backend-interface

In `app/backend/types.ts`:

| Methode | Uitvoer | Live | Demo |
|---|---|---|---|
| `config.readFile(projectId, path, chatId)` | `FileContent` | §7.1; 400 en 413 worden `content: null` met `bytes: 0`; een pad van het team met de vlag uit geeft code `unsupported` | Voorbeeldtekst (`demoFileContent`); `pdf`, `xlsx`, `png`, `jpg`, `jpeg` en `zip` geven `content: null` met de echte grootte |
| `config.files(projectId)` | `ProjectFile[]` = `{ path, bytes, updatedAt, layer: "own" \| "shared" }` | §7.1 | Voorbeeldbestanden, en de hubs van de projecten in My agent |
| `desktop.revealPath(path)` | `void` | `__revealItemInDir`; wat de schil teruggeeft, wordt genegeerd (BG-08) | Doet niets; de knop is er niet |
| `desktop.openFolder(path)` | `void`, of een fout | `__openPath`; een niet-lege tekst terug is een fout | Doet niets; de knop is er niet |
| `desktop.openUrl(url)` | `void`, of `open_failed` | `shell.openExternal` van de brug. `{ ok: false }` zonder `pending: true` is een fout. Zonder brug `window.open(url, "_blank", "noopener,noreferrer")` | `window.open` |
| `capabilities.revealPath` | `boolean` | `hasDesktopBridge()` | `false` |
| `capabilities.teamKnowledge` | `boolean` | van de server (§10) | `true`, met `?teamKnowledge=0` `false` |

### 7.3 De brug van de schil

`window.__OPENWORK_ELECTRON__` (`schil/preload.mjs`), met:

| Aanroep | Wat de schil doet |
|---|---|
| `invokeDesktop("__revealItemInDir", pad)` | Bestaat het bestand, dan `shell.showItemInFolder`. Anders opent hij de map erboven. Bestaat die ook niet, dan geeft hij een Engelse zin terug |
| `invokeDesktop("__openPath", pad)` | `shell.openPath`; `""` bij succes, anders de reden |
| `shell.openExternal(url)` | `openExternalUrl` in `schil/open-external.mjs`: `{ ok: true }`, `{ ok: false, pending: true, error }` als het na 4 seconden nog loopt of al bezig was, of `{ ok: false, error }`. Mislukt het op Windows, dan probeert hij `rundll32 url.dll,FileProtocolHandler` |
| `invokeDesktop("__openWorkspaceFile", map, pad)` | Niet gebruikt door BonzaiWork. Volgt koppelingen op schijf en opent alleen een echt bestand binnen de map, ook een programma. Een bestaand bestand buiten de map toont hij in de map. Bij een ontbrekend bestand of een map gebeurt er niets (`unavailable`). Dit is een deel van een oplossing voor OV-01 |

### 7.4 Functies met een vast contract

| Functie | Bestand | Contract |
|---|---|---|
| `fileParamOf(hash)` | `chat/file-link.tsx` | Het pad in het project, of `null`. `team` gaat voor `bestand`; leeg of alleen spaties is `null` |
| `withFileParam(hash, path)` | `chat/file-link.tsx` | De hash met dat bestand, of zonder bij `null`. `/` blijft leesbaar, de rest gaat door `encodeURIComponent` |
| `markdownLinkTarget(href, projectPath, baseDir = "")` | `app/lib/file-links.ts` | Pad van een Markdown-bestand in het project, of `null`. Regels hieronder |
| `projectRelativePath(path, projectPath, baseDir = "")` | `app/lib/file-links.ts` | Hetzelfde voor elk soort bestand |
| `folderOf(path)` | `app/lib/file-links.ts` | De map van een pad, `""` voor de hoofdmap |
| `absoluteFilePath(project, path)` | `chat/sidecar.tsx` | Het volledige pad, met `\` als de map van het project `\` bevat |
| `renderMarkdown(source)` | `app/lib/markdown.ts` | Veilige HTML |
| `externalLinkHref(href)`, `webLinkHref(href)` | `app/lib/markdown.ts` | Het adres, of `null`. De eerste laat `http`, `https` en `mailto` door, de tweede alleen `http` en `https` |
| `documentTitle(path, content)` | `chat/session-model.ts` | De titel uit FR-011 |
| `withoutFrontmatter(content)` | `chat/session-model.ts` | De tekst zonder het blok tussen `---` helemaal bovenaan. Een `---` verderop blijft staan |
| `isTeamPath(path)` | `app/backend/knowledge.ts` | Waar als een deel van het pad `_gedeeld` is, zonder op hoofdletters te letten, met `/` of `\` |

**`markdownLinkTarget`, stap voor stap**

1. Leeg, `#…` of `//…`: `null`.
2. Begint de link met een schema: alleen `file:` mag, en `C:\` of `C:/` telt als schijf, niet als schema. De rest `null`. Via een link in
   opgemaakte tekst komt een kale schijfletter hier nooit aan: `renderMarkdown` heeft het adres dan al weggehaald (BG-17).
3. `file:` met de naam van de computer eraf. Alles vanaf `?` of `#` eraf. Daarna `%20` en andere codes vertalen; lukt dat niet, dan blijft
   de tekst zoals hij is.
4. Eindigt het pad niet op `.md`, `.markdown` of `.mdx` (hoofdletters maken niet uit): `null`.
5. De rest doet `projectRelativePath`:
   - `\` wordt `/`, `/C:/x` wordt `C:/x`;
   - **relatief**: `baseDir` ervoor, `.` en `..` oplossen, `null` als het boven de hoofdmap uitkomt. Zonder `baseDir` valt een begin
     `10 Projects/<map van dit project>/` weg, als dit project in `10 Projects` ligt (`pathInRoot`);
   - **volledig**: alleen als het pad binnen de map ligt, vergeleken met een `/` erachter, zodat `Brainstorm` niet bij `Brain` hoort. Is de
     map een pad met een schijfletter, dan zonder op hoofdletters te letten.

**`renderMarkdown`, stap voor stap**

1. `marked` met de opmaak van GitHub, zonder harde regeleinden. Ruwe HTML gaat ongewijzigd door. Een adres met een spatie is alleen een
   link met `%20` of tussen `<` en `>`; een kaal pad wordt nooit een link. Een kaal adres met `http://`, `https://`, `ftp://` of `www.`, een
   mailadres en `<schema:…>` worden dat wel (FR-060; afgeleid uit de regels van `marked` en CommonMark, niet uitgevoerd).
2. DOMPurify met het HTML-profiel. Verboden: `style`, `form`, `input`, `button`, `iframe`, `img`, en het attribuut `style`. De rest van het
   profiel mag, dus ook `textarea`, `select`, `video`, `audio`, `source` en `picture`, met `src`, `poster` en `autoplay` (BG-18).
   `ALLOW_DATA_ATTR` staat op de standaard (`true`), dus een `data-…`-attribuut uit de bron blijft staan (BG-15). Als adres in `href` mogen
   standaard `http(s)`, `ftp(s)`, `mailto`, `tel`, `callto`, `sms`, `cid`, `xmpp`, `matrix` en alles zonder schema. Dit volgt uit de
   standaardwaarden van DOMPurify 3.4.17 en is niet uitgevoerd.
3. Vóór het schonen van attributen: een `file:`-adres in een link wordt het kale pad, omdat DOMPurify `file:` weggooit. Een kaal pad laadt
   zelf niets.
4. Na het schonen krijgt elke link `rel="noopener noreferrer"`. Een webadres krijgt `data-external-href` met het adres, `href="#"`, geen
   `target` en het adres als tooltip als er nog geen was (BG-19). Elke andere link krijgt `target="_blank"`; een `data-external-href` dat hij
   zelf al had, blijft staan (BG-15).

`FORBID_ATTR` bevat alleen `style`. `class` en `id` mogen in het HTML-profiel en blijven dus staan. Een element uit de bron kan zo de
klassen gebruiken die in de gebouwde CSS van de app zitten, zoals `fixed inset-0 z-50` van `BACKDROP` in
`app/components/ui/overlay.tsx` (BG-21; afgeleid, niet uitgevoerd). Hoe ver zo'n vlak reikt, hangt af van de elementen eromheen
**[NIET GEMETEN]**.

### 7.5 Gebeurtenissen

Er zijn geen gebeurtenissen van de server. In het venster: `hashchange`, de eigen `listeners` van `chat/file-link.tsx`, en `visibilitychange`
via TanStack Query (§6.3, stap 8).

## 8. Achtergrondwerk en tijden

Er loopt geen timer op de achtergrond.

| Waarde | Constante of plek | Bestand | Waarvoor |
|---|---|---|---|
| 10.000 ms | `staleTime` | `chat/sidecar.tsx` › `useFileContent` | Zo lang geldt inhoud als vers |
| 1 herhaling | `retry: 1` | `main.tsx` | Een mislukte lezing |
| 15.000 ms | `staleTime` | `app/backend/queries.ts` › `useProjectFiles` | De lijst van bestanden |
| 1.500 ms | – | `app/components/prose-html.tsx` | "Copied" na kopiëren |
| 4.000 ms | `DEFAULT_TIMEOUT_MS` | `schil/open-external.mjs` | Wachten op de systeembrowser; daarna "nog bezig", geen fout |
| 120.000 ms | `PENDING_OPEN_FORGET_MS` | `schil/open-external.mjs` | Zo lang opent hetzelfde adres geen tweede keer (RG-15) |
| 60 s | `ttlSeconds` | `app/backend/live/index.ts` › `files` | Levensduur van de leessessie |
| 1000 en 20 | `FILE_PAGE`, `FILE_PAGES` | `app/backend/live/index.ts` | Bestanden per verzoek, verzoeken per lijst |
| 40 | `PAGE` | `project/files-tab.tsx` | Rijen per keer; elke getoonde Markdown-rij leest haar bestand voor de titel |
| 5.000.000 bytes | `FILE_SESSION_MAX_FILE_BYTES` | `server/routes/files.ts` | Grootste leesbare bestand |
| 200 stuks, bron onder 20.000 tekens | `CACHE_LIMIT` | `app/lib/markdown.ts` | Bewaarde opmaak; de oudste gaat eruit |
| 100 | `MAX_STACK` | `app/lib/router.ts` | Stappen in Terug en Vooruit |
| 5.000 ms | `timeoutMs` | `app/backend/live/index.ts` | Vragen of teamkennis aan staat; geen antwoord is uit |

**Maten**

| Waarde | Constante of plek | Bestand |
|---|---|---|
| 380 px, 448 px | `PANEL_MIN_PX`, `CHAT_MIN_PX` | `chat/side-panel.tsx` |
| 22 px (12 rand, 10 greep) | `PANEL_CHROME_PX` | `chat/chat-view.tsx` |
| 36%, hooguit 560 px | `usePanelWidth` | `chat/side-panel.tsx` |
| 16 px per pijltje | `PanelResizer` | `chat/side-panel.tsx` |
| 920 px venster | `DESKTOP` | `app/lib/use-media.ts` |
| hooguit 50% op de projectpagina | `max-w-[50%]` | `project/project-page.tsx` |
| sheet `min(100vw, 36rem)` | – | `chat/chat-view.tsx`, `project/project-page.tsx` |
| balk 52 px, tekst 680 px, rand 34 px (20 px op een smal scherm), 28 px boven, 56 px onder, vervaging onderaan 28 px | – | `chat/document-panel.tsx` |
| tabblad 30 px hoog, 96 tot 220 px breed | `PanelTab` | `chat/side-panel.tsx` |
| streep van de greep 36 px, 52 px bij aanwijzen of focus, 76 px bij slepen | `PanelResizer` | `chat/side-panel.tsx` |
| Markdown 14 px, regelhoogte 1,68; koppen 19, 14,5 en 13,5 px | `.bw-prose-panel` | `app/styles.css` |
| platte tekst 12,5 px | – | `chat/document-panel.tsx` |

## 9. De app

### 9.1 Onderdelen

| Onderdeel | Bestand | Wat het toont en doet |
|---|---|---|
| `DocumentPanel` | `chat/document-panel.tsx` | Een `section` "Opened file": de balk met tabbladen, "Show in folder", "Reload" en "Close", en daaronder de inhoud. Geen toetsafhandeling; Escape werkt alleen in de `Sheet` (Base UI `Dialog`, die de focus vasthoudt en teruggeeft) |
| `DocumentTab`, `PanelTab` | `chat/document-panel.tsx`, `chat/side-panel.tsx` | Eén tabblad: `FileText` of `Globe`, titel, kruisje. `role="tab"` met `aria-selected` |
| `BrowserPane` | `chat/document-panel.tsx` | De adresbalk met wereldbol en pad, en het `iframe` met `sandbox="allow-scripts"`, `referrerPolicy="no-referrer"` en de inhoud in `srcDoc`, op wit |
| `DocumentCard` | `chat/document-panel.tsx` | De kaart onder een antwoord. Label met de extensie voor `docx`, `xlsx`, `pptx`, `pdf` (`BADGED`). De knop heeft `aria-pressed`, en `aria-label` "<titel> open beside the reply" (`document.openLabel`) zolang het bestand niet open is. Het pad als `title`, ook bij een bestand van het team (BG-10) |
| `PanelResizer` | `chat/side-panel.tsx` | De greep: `role="separator"`, `aria-valuenow`, `-valuemin`, `-valuemax`, met Tab te bereiken |
| `ProseHtml` | `app/components/prose-html.tsx` | Opgemaakte tekst; vangt links; zet na het tekenen een kopieerknop bij elk codeblok (`useCodeCopyButtons`), omdat de geschoonde HTML geen knoppen mag bevatten. `copyCode={false}` terwijl een antwoord geschreven wordt. Zonder `onLink` in `RecordingDetailPage`, de kaart van een afspraak op Voor jou en `FilePreview` (FR-061) |
| `FilePreview` | `chat/sidecar.tsx` | Een los venster met één bestand, alleen voor `_meta/voorkeuren.md` op de pagina My agent. Het pad is de titel. Toont het blok met velden wél, en heeft geen "Retry" en geen opener voor bestandslinks (FR-045) |
| `OpenFolderButton` | `app/components/open-folder-button.tsx` | De mapknop naast een pad. In `app/features/settings/group-project.tsx`, `group-technisch.tsx`, `group-toegang.tsx`, en in `app/features/brain/personal-page.tsx`, `brain-tab.tsx`, `brains-section.tsx` |
| `ExternalLink` | `app/components/external-link.tsx` | Een knop die eruitziet als een link, voor een webadres buiten opgemaakte tekst |

`FilesTab` (`project/files-tab.tsx`) heeft bovenaan "Show folder" (`revealPath(project.path)`), en `DocumentRow` (`project/details.tsx`) per
eigen bestand "Show in folder"; bij een bestand van het team is `revealPath` daar `null` (FR-063). `DocumentRow` zet `aria-current` bij het
open bestand; `SourceChip` en de knop "Show file" hebben een ingedrukte stand.

Namen voor tests (`data-testid`): `document-panel`, `document-close`, `document-source`, `sidecar-file`, `browser-pane`, `document-card`,
`turn-delivered`, `session-document-toggle`, `open-folder`, `files-reveal`.

### 9.2 Toestanden van het paneel

De controles staan in deze volgorde in `DocumentPanel`:

| Toestand | Voorwaarde | Wat er staat |
|---|---|---|
| Webpagina | `.html` of `.htm`, en er is inhoud | `BrowserPane`; geen regel boven de titel |
| Laden | `file.isLoading` | Vier grijze balken, `aria-busy` |
| Fout | `file.isError` | De zin en "Retry" |
| Geen weergave | inhoud is `null` | "No preview is available for this file (<grootte>)." |
| Markdown | `.md`, `.markdown`, `.mdx` | `ProseHtml` met `bw-prose-panel`, zonder het blok met velden |
| Andere tekst | de rest | `<pre>`, opzij te schuiven |
| Leeg | – | Bestaat niet: zonder bestand is er geen paneel. Een leeg bestand geeft een leeg vlak onder de regel met het pad (afgeleid) |
| Op slot | – | Bestaat niet: wat niet kan, is er niet (spec §2, punt 5) |

**De regel boven het document** (`document-source`): bij een bestand van het team "From your team · read-only". Anders het pad, gevolgd door
`documentMetaParts(path, draft).slice(1)`. Dat `slice(1)` haalt het eerste deel weg, bedoeld als de map of "Draft". Ligt een bestand in de
hoofdmap en is het geen document van deze sessie, dan is er geen map en valt het type weg (BG-09).

**Het type** komt uit `TYPE_LABELS` in `chat/session-model.ts`: `txt`, `text` → "Text"; `csv`; `json`; `pdf`; `doc`, `docx` → "Word"; `xls`,
`xlsx` → "Excel"; `ppt`, `pptx` → "PowerPoint"; `htm`, `html` → "Web page". Al het andere is de extensie in hoofdletters
(`documentTypeLabel`).

**De titel**: `LEADING_H1` slaat lege regels vooraan over en laat `#` aan het eind weg; `pageTitle` voegt witruimte in `<title>` samen en geeft
`null` bij een lege titel, waarna de bestandsnaam geldt. `useFileTitle` (Files en "Recent files") leest alleen Markdown, dus een HTML-bestand
houdt daar zijn bestandsnaam. `sourceText` in `chat/worked-trace.tsx` gebruikt voor een bron altijd de bestandsnaam
met extensie: de `baseName` in dat bestand laat de extensie staan, die in `chat/session-model.ts` haalt haar weg.

**Zinnen bij een fout** (`app/copy/server.ts`, `app/copy.ts`)

| Geval | Zin |
|---|---|
| `file_not_found` | "This file no longer exists." |
| Server niet bereikbaar | "The local server is not reachable. Check that Bonzai is still running." |
| `unsupported` | "This is not available in this version of Bonzai yet." |
| Onbekend | "Something went wrong. Try again." |
| `open_failed` (een link) | "The link did not open in your browser. Try again." |
| Een map die niet opent | "This folder did not open. Check whether it still exists." |

De overige teksten staan in `app/copy/session.ts` onder `document`, `showDocument` en `hideDocument`; "From your team · read-only" in
`app/copy/project.ts` (`files.fromTeamReadOnly`); "No preview…" in `app/copy.ts` (`project.reader.noPreview`).

### 9.3 Poorten en data

| Poort | Wat hij bepaalt |
|---|---|
| `capabilities.revealPath` | "Show in folder" in het paneel en in Files, "Show folder" boven Files ([projecten](../projecten/spec.md)), de mapknop bij feedback ([feedback](../feedback/spec.md)) en elke `OpenFolderButton` |
| `capabilities.teamKnowledge` | Of een bestand van het team opent, leest en in lijsten staat |

| Query | Sleutel | Vers |
|---|---|---|
| Inhoud | `["file", projectId, chatId, path]` (`fileQueryKey`) | 10 s |
| Lijst | `["config", projectId, "files"]` (`keys.files`) | 15 s; met de vlag uit door `ownFilesOnly` |

`chatId` zit in de sleutel, omdat de server ook in de map van de sessie zoekt. Hetzelfde bestand in een sessie en op de projectpagina wordt
dus twee keer gelezen. Elk tabblad en elke documentkaart gebruikt dezelfde query voor de titel (BG-12). Ook een kaart van een Word-bestand doet
een verzoek; dat geeft 400 en dus de bestandsnaam als titel. De rijen in Files en "Recent files" lezen alleen Markdown.

Op het apparaat staat alleen `bonzaiwork.panel-width.v1` (§5).

### 9.4 De demo

- Paneel, tabbladen, breedte, adres, links, Markdown, tekst en HTML werken zoals in de echte app.
- Er is een voorbeeld van een webpagina, `webinar/uitnodiging-klanten.html`, met dezelfde tekst als `.md` ernaast
  (`app/backend/demo/extras.ts`, `seed.ts`).
- Teamkennis staat aan. `?teamKnowledge=0` zet haar uit.
- Er is geen "Show in folder" en geen mapknop. Een weblink opent een nieuw tabblad van de browser.
- Alleen `pdf`, `xlsx`, `png`, `jpg`, `jpeg` en `zip` geven "No preview", met de echte grootte. `docx` en `pptx` krijgen voorbeeldtekst, en er is
  geen grens van 5.000.000 bytes **[DEMO]**.
- Een link die de app niet kent (een relatief pad naar iets anders dan Markdown, `#kop`) opent een nieuw tabblad van de browser op het
  adres van de demo zelf (afgeleid). De gevallen van §6.6 zijn in de demo dus niet te zien.
- De demo kent geen verdwenen bestand (afgeleid): `readFile` geeft altijd voorbeeldtekst. De fout met "Retry" is er dus niet te zien.

### 9.5 Gaten in de app

De zwakke plekken staan in spec §12 en §11. In het kort waar ze in de code zitten:

| Grens | Plek |
|---|---|
| BG-01, BG-02, RG-11 | `ProseHtml` laat een onbekende link aan de browser over; `renderMarkdown` geeft hem `target="_blank"` |
| BG-15 | `ProseHtml` geeft de waarde van `data-external-href` ongetoetst aan `openUrl`; `renderMarkdown` laat het kenmerk uit de bron staan. `openExternalUrl` in de schil controleert geen schema |
| BG-16 | Als BG-01: `ProseHtml` laat de link lopen, `setWindowOpenHandler` geeft hem aan `openExternalUrl` |
| BG-17 | De haak `uponSanitizeAttribute` in `renderMarkdown` redt alleen `file:`, geen schijfletter |
| BG-18 | `FORBID_TAGS` in `renderMarkdown` |
| BG-21 | `FORBID_ATTR` in `renderMarkdown` noemt alleen `style` |
| BG-19 | De haak `afterSanitizeAttributes` zet de tooltip alleen als er nog geen `title` is |
| BG-20 | `CHANGE_TOOLS` in `app/lib/tools.ts` |
| BG-06 | Niets maakt `["file", …]` ongeldig na een beurt; alleen een nieuwe `DocumentCard` leest opnieuw (§6.3, stap 7) |
| BG-04 | `readFile` in `app/backend/live/index.ts` vult `bytes: 0` bij 400 en 413 |
| BG-07 | `SharedHistory` opent het bestand vóórdat `ProjectTabs` het wisselen van tabblad verwerkt; diens `useLayoutEffect` sluit het |
| BG-08 | `revealItem` in `app/backend/live/desktop.ts` gooit het antwoord van de schil weg |
| BG-09 | `slice(1)` in `DocumentPanel` |
| BG-10 | `BrowserPane` krijgt het pad en niet of het van het team is |
| RG-12 | "View" in `chat/message-view.tsx` valt terug op het volledige pad (`?? change.path`) |

## 10. Schakelaars en koppelpunten

| Schakelaar | Waar | Effect hier |
|---|---|---|
| `bonzaiworkTeamKnowledge` **[VLAG UIT]** | Featureregister (`packages/features/src/registry.ts`), standaard uit. De app hoort de stand van `GET /bonzaiwork/brains/capabilities`; zonder geldig antwoord is het uit | Alles over bestanden van het team ([releaseschakelaars](../releaseschakelaars/spec.md)) |
| `hasDesktopBridge()` | `app/backend/live/desktop.ts` | Bepaalt `revealPath` |
| `?teamKnowledge=0` **[DEMO]** | `app/backend/demo/index.ts` | Teamkennis uit in de demo |

Er is geen omgevingsvariabele, geen instelling van de build en geen hook van het aanhaakpunt voor het paneel zelf.

## 11. Ontwerpkeuzes en wat niet gekozen is

| # | Wat | Waarom | Wat niet gekozen is | Bron |
|---|---|---|---|---|
| 1 | Het open bestand staat in het adres, niet in een store | Het overleeft herladen en een andere sessie, en een link opent het meteen | Alleen in het geheugen: weg na herladen | `ui-ux-overhaul.md` §6; `ui-v3.md` stap 4e |
| 2 | `replaceState` met eigen luisteraars | Openen is geen stap in Terug. Zelf een `hashchange` sturen zou er wel een maken | `location.hash = …`, of een nagemaakte `hashchange` | opmerking bij `listeners` in `chat/file-link.tsx` |
| 3 | `?team=` naast `?bestand=` | Het adres noemt nooit de map waarin het project de kopie bewaart | `?bestand=_gedeeld/…`, zoals het was | `A15`; opmerking bij `TEAM_PARAM` |
| 4 | HTML in een `iframe` met `srcDoc` en alleen `allow-scripts` | Het werk van de AI is niet vertrouwd. Zonder `allow-same-origin` krijgt de pagina een eigen oorsprong; haar scripts werken, maar bereiken de app niet | Een browservenster in de schil, dat ook websites kan tonen: dat is er niet, en is nog open | `V3-9`; opmerking bij `BrowserPane`; `ui-v3.md` "Nog open na stap 6" |
| 5 | Een weblink krijgt `href="#"` en zijn adres in `data-external-href` | De schil vangt elke klik op `<a href="https://…">` vóór React en stuurt hem naar een browserpaneel dat BonzaiWork niet heeft. De klik deed niets | De schil aanpassen: dat is een wijziging in upstream (E3). Dat dit is afgewogen, is niet vastgelegd | opmerkingen in `app/lib/markdown.ts`, `app/components/external-link.tsx` |
| 6 | Opmaken en dan schonen met DOMPurify, met een lijst van wat niet mag | De tekst van het model en van bestanden is niet vertrouwd. Waarom een verbodslijst, is niet vastgelegd | Een lijst van wat wel mag; die zou BG-15, BG-18 en BG-21 voorkomen (§15.3) | opmerking boven in `app/lib/markdown.ts` |
| 7 | Alleen Markdown als bestandslink in het paneel | Reden niet vastgelegd | Elk bestand van het project, zoals een kaart en een bron dat doen (OV-03) | `app/lib/file-links.ts` |
| 8 | Een tabblad blijft tot je het sluit | Zo staat het in het ontwerp | Eén document tegelijk | `ui-v3.md` stap 4e; ontwerp PanelTab |
| 9 | De ruimte van de sessie bepaalt of het paneel ernaast past, niet het venster | De sessie mag niet geplet worden, ook niet als de zijbalk ruimte neemt | Een vaste grens op het venster. De projectpagina heeft die nog wel | opmerking bij `areaWidth` in `chat/chat-view.tsx` |
| 10 | Eén regel voor de standaardbreedte | Reden niet vastgelegd | De drie trappen van het prototype (K9) | `chat/side-panel.tsx` |
| 11 | "Reload", en geen eigen regel om na een beurt te verversen. Verversen gebeurt dan alleen als bijwerking van een nieuwe documentkaart (§6.3, stap 7) | De AI kan een open bestand wijzigen; de tekst blijft staan tot de nieuwe er is. Waarom er geen eigen regel is, en of de bijwerking bedoeld is, is niet vastgelegd | `["file", …]` ongeldig maken na een beurt | commit `871eec9f` |
| 12 | Een ander tabblad van het project sluit het document | Het hoort bij het tabblad waar het geopend is en zou de andere smaller maken | Open laten, zoals tussen sessies | opmerking in `ProjectTabs` |
| 13 | 400 en 413 zijn geen fout | "Geen tekst" en "te groot" lossen niet op met "Retry" (afgeleid) | Een foutmelding | `app/backend/live/index.ts` |
| 14 | De kopieerknop komt er na het tekenen bij | De geschoonde HTML mag geen knoppen bevatten | Knoppen toestaan in het filter | opmerking bij `useCodeCopyButtons` |
| 15 | Alleen de bewerkhulpmiddelen van de engine tellen voor een documentkaart | Reden niet vastgelegd | De map in de gaten houden of de lijst van bestanden vóór en na een beurt vergelijken (BG-20) | `CHANGE_TOOLS` in `app/lib/tools.ts` |
| 16 | Geen knop "Show in folder" zonder desktop-app | De app draait altijd in het bureaubladvenster, waar de knop er is | Een uitgeschakelde knop | `ui-v3.md`, "Na de reviews van stap 4" |

## 12. Verschillen tussen documentatie en code

Wat de gebruiker ervan merkt, staat in spec §13. Voor wie de code leest:

| Waar | Wat er staat | Wat de code doet |
|---|---|---|
| Opmerking bij `draft` in `DocumentPanel` | De regel zegt "Draft" | `slice(1)` haalt dat weg (K1) |
| Opmerking boven in `chat/file-link.tsx` | De stapel van Terug bewaart hele adressen en herstelt zo het bestand | De stapel ziet het openen niet; `sticky` brengt het bestand terug (K2, §6.1) |
| Opmerking bij `deliveredDocuments` | In de volgorde van de engine | `touchedFiles` sorteert op naam (K3) |
| Opmerking bij `documentMetaParts` | "Concept", "Van je team · alleen lezen" | De app is Engels; de opmerking staat ook boven de verkeerde functie |
| `WIDE` in `app/lib/use-media.ts` | Ruimte voor de sidecar naast de chat | Het paneel gebruikt hem niet |
| Ontwerp PanelTab | Twee soorten tabbladen | Ook platte tekst en "No preview" (K6) |
| `ui-v3.md` stap 4e | De chat houdt altijd 448 px | Alleen als het paneel ernaast staat (K11) |
| `refetchOnWindowFocus: true` in `main.tsx` | Verversen als het venster de focus krijgt | Alleen als de pagina van verborgen weer zichtbaar wordt (§6.3, stap 8) |
| Opmerking bij `externalLinkHref` | Alleen `http(s)` en `mailto` verlaten de app | Dat geldt voor deze functie, niet voor `data-external-href` uit de bron en niet voor wat de schil doet (BG-01, BG-15, BG-16) |

**Dode code en resten**

- `document.pill` ("File") en `document.source` ("Source: …") in `app/copy/session.ts` worden nergens gebruikt.
- `SidecarFile.chatId` gaat naar `openProjectFile` maar komt niet in het adres en doet niets.
- `document.types.md` ("Markdown") is alleen bereikbaar via `documentTypeLabel`; elke aanroep slaat Markdown over.

## 13. Tests en metingen

**De tests zijn voor deze specificatie niet opnieuw gedraaid.** In de omgeving waar dit geschreven is, waren de afhankelijkheden van de
app niet geïnstalleerd. Hieronder staat wat er in de testbestanden staat.

Zo draai je één bestand: `pnpm --filter @bonzaiwork/app test src/features/chat/document-panel.test.tsx`. Zonder pad draaien ze allemaal.

| Bestand (onder `apps/bonzaiwork/src/`) | Wat het bewijst |
|---|---|
| `features/chat/document-panel.test.tsx` | Een oud adres met `?team=` sluit met de vlag uit, zonder te lezen en zonder inhoud uit de cache te tonen. Een HTML-bestand staat in een `iframe` met precies `allow-scripts`, met de inhoud in `srcdoc`, de titel uit `<title>` en het pad in de balk. Een Markdown-bestand krijgt geen `iframe` |
| `features/chat/file-link.test.ts` | Het adres lezen en schrijven: leesbare schuine strepen, spaties gecodeerd, een lege waarde is geen bestand, andere parameters blijven. `?team=` noemt nooit `_gedeeld` en komt terug als bestand van het team |
| `lib/file-links.test.ts` | Relatief, volledig, `file:`, Windows en `baseDir`. Een website, mail, `#…`, een ander type, een map met een gelijkend begin en `../` geven `null`. Paden vanaf `10 Projects/<map>`; een ander project en een map met een langere naam blijven zoals ze zijn |
| `lib/markdown.test.ts` | Welke adressen naar buiten mogen; `javascript:` en `file:` niet. Ook het sluiten van open opmaak tijdens het schrijven ([chat](../chat/spec.md)) |
| `components/prose-html.test.tsx` | Eén kopieerknop per codeblok; geen knop tijdens het schrijven |
| `features/chat/session-model.test.ts` | Titels, het blok met velden, typen, opgeleverde bestanden (niet buiten het project, niet uit alleen lezen), het nieuwste document, bronnen |
| `features/project/files-tab.test.tsx` | Twee groepen, geen mapnamen, geen knop bij een bestand van het team, dubbele namen, en geen bestand van het team met de vlag uit, ook niet uit de cache |
| `features/brain/brain-tab.test.tsx` | Na een botsing bij terugzetten heet de knop "View newest version". Wat de knop doet, niet (BG-07) |
| `backend/live/index.test.ts` | 2500 bestanden in drie verzoeken; bestanden van het team erbij als `_gedeeld/…`; met de vlag uit weigert `readFile` zo'n pad zonder verzoek |
| `backend/demo/brains.test.ts` | De demo geeft bestanden van het team en hun inhoud |
| `lib/router.test.ts` | De route negeert `?bestand=` |
| `lib/router-history.test.ts` | De stapel van Terug en Vooruit, zonder open bestand |

Upstream, alleen het koppelvlak: `apps/desktop/test/open-external.test.mjs` (een trage browser is geen fout en krijgt geen tweede poging),
`apps/desktop/electron/workspace-file-access.test.mjs` (de weg uit OV-01) en `apps/server/test/artifact-resolve-search.test.ts` (eerst het
project, dan de map van de sessie).

**Niet getoetst**

- Het filter in `renderMarkdown` zelf (NFR-02): geen enkele test roept `renderMarkdown` aan om de uitkomst te toetsen.
- De keten van Markdown via `renderMarkdown` naar `markdownLinkTarget`: `C:\…`, `file:`, een pad met een spatie, `tel:`, en ruwe HTML met een
  eigen `data-external-href`, titel, `class` of `id`. `file-links.test.ts` en `markdown.test.ts` toetsen de stappen los, en juist hiertussen zitten BG-15
  tot en met BG-17.
- Het klikken in `ProseHtml`: de volgorde van §6.6, en een link die niet opent.
- `sticky` bij `hashchange`, en het samenspel met de stapel van Terug (§6.1).
- Tabbladen sluiten, de greep, de breedte, ernaast of als sheet.
- Het verversen van het open paneel door een nieuwe documentkaart (§6.3, stap 7), en dat het na een wijziging via de shell uitblijft.
- "Reload", "Retry", `DocumentCard`, "Show file", de regel boven het document, en de grootte bij een bestand zonder weergave.
- Sluiten bij een ander tabblad van het project.
- 400 en 413 in `readFile` van de live-backend.
- Alles in een echte Electron-app: §6.6 (BG-01, BG-02), "Show in folder", de mapknoppen, het netwerk van een webpagina (BG-14).

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Van dit onderwerp**

| Bestand | Wat |
|---|---|
| `apps/bonzaiwork/src/features/chat/document-panel.tsx` | `DocumentPanel`, `BrowserPane`, `DocumentTab`, `DocumentCard`, `documentMetaParts`, `documentTypeLabel`, `useDocumentHeading` |
| `apps/bonzaiwork/src/features/chat/side-panel.tsx` | `usePanelTabs`, `PanelTab`, `usePanelWidth`, `PanelResizer`, `PANEL_MIN_PX`, `CHAT_MIN_PX` |
| `apps/bonzaiwork/src/features/chat/file-link.tsx` | Het adres, `sticky`, openen en sluiten, `ProjectFileLinks`, `useMarkdownLinkOpener` |
| `apps/bonzaiwork/src/features/chat/sidecar.tsx` | `useFileContent`, `fileQueryKey`, `absoluteFilePath`, `FilePreview` |
| `apps/bonzaiwork/src/lib/file-links.ts` | Van link of pad naar een pad in het project |
| `apps/bonzaiwork/src/lib/markdown.ts` | Veilige HTML, adressen die naar buiten mogen |
| `apps/bonzaiwork/src/components/prose-html.tsx` | De klik op een link, kopieerknoppen |
| `apps/bonzaiwork/src/components/external-link.tsx` | Een weblink als knop |
| `apps/bonzaiwork/src/components/open-folder-button.tsx` | De mapknop |
| `document-panel.test.tsx`, `file-link.test.ts` (in `features/chat/`), `file-links.test.ts`, `markdown.test.ts` (in `lib/`), `prose-html.test.tsx` (in `components/`) | De tests (§13) |

**Gedeeld met andere onderwerpen**

| Bestand | Wat hier telt |
|---|---|
| `chat/session-model.ts`, `session-model.test.ts` | Titels, typen, `withoutFrontmatter`, `deliveredDocuments`, `latestDocument`, `sessionSources` |
| `chat/chat-view.tsx` | Paneel, greep en sheet in de sessie; de knop in de kop; het filter op stappen van het team |
| `chat/message-view.tsx` | `Prose`, de documentkaarten, bronnen en "View" |
| `chat/worked-trace.tsx`, `chat/tool-cards.tsx` | `SourceChip`; `DiffCard` met "View" |
| `chat/project-home.tsx` | "Recent files" |
| `project/project-page.tsx` | Paneel en sheet op de projectpagina; sluiten bij een ander tabblad |
| `project/files-tab.tsx`, `files-tab.test.tsx`, `project/details.tsx` | De rijen (`DocumentRow`) en hun titel |
| `app/features/brain/project-history.tsx`, `brain-tab.test.tsx` | "View newest version" |
| `app/features/brain/personal-page.tsx` | `FilePreview` voor de voorkeuren |
| `app/features/recordings/recording-detail-page.tsx`, `app/features/today/world-cards.tsx` | `ProseHtml` zonder opener voor bestandslinks (FR-061) |
| `app/features/settings/group-project.tsx`, `group-technisch.tsx`, `group-toegang.tsx`, `app/features/brain/brain-tab.tsx`, `brains-section.tsx` | De mapknop (`OpenFolderButton`) |
| `app/features/feedback/feedback-dialog.tsx` | Een eigen mapknop achter `capabilities.revealPath` |
| `app/lib/tools.ts` | `CHANGE_TOOLS`, `touchedFiles`, `stepFiles`, `patchFiles` |
| `app/lib/router.ts`, `router.test.ts`, `router-history.test.ts` | `parse`, `routeProjectId`, de stapel van Terug |
| `app/lib/use-media.ts`, `storage.ts`, `platform.ts`, `format.ts`, `errors.ts` | `DESKTOP`; `localStorage` dat nooit een fout geeft; Finder, Explorer of bestandsbeheer; grootte; de zin bij een fout |
| `app/main.tsx`, `app/app.tsx` | Standaarden van de query's; `watchRouteHistory`; het apart laden van de projectpagina |
| `app/components/ui/overlay.tsx` | `Sheet`, `Dialog` |
| `app/components/ui/failure.tsx` | `reportFailure`, de melding bovenaan de werkplek |
| `app/components/ui/misc.tsx`, `tooltip.tsx`, `icon-button.tsx` | De grijze balken (`Skeleton`), de regel met delen (`MetaLine`), tooltips en knoppen |
| `app/backend/errors.ts`, `app/backend/live/read.ts` | De zin bij een foutcode (`serverError`); het lezen van een antwoord van de server |
| `app/backend/types.ts`, `knowledge.ts`, `queries.ts` | `FileContent`, `ProjectFile`; `isTeamPath`, `ownFilesOnly`; `keys.files` |
| `app/backend/live/index.ts`, `live/desktop.ts`, `live/index.test.ts` | `readFile`, `files`; de brug van de schil |
| `app/backend/demo/index.ts`, `demo/extras.ts`, `demo/seed.ts`, `demo/brains.test.ts` | De demo |
| `app/copy.ts`, `copy/session.ts`, `copy/project.ts`, `copy/team.ts`, `copy/server.ts` | De teksten |
| `app/styles.css` | `.bw-prose`, `.bw-prose-panel`, `.bw-code`, `--text-panel-body` |
| `policy/index.ts` | `SHARED_FOLDER`, `PROJECTS_FOLDER` |
| `docs/bonzaiwork/design-system/components/` | `PanelTab`, `PanelMarkdown`, `ArtifactCard`, `FileOutputCard`, `SourceChip`, `FileChip`, `CodeCard` |

**Van OpenWork, ongewijzigd gebruikt**: `server/routes/files.ts`; `schil/main.mjs`, `preload.mjs`, `open-external.mjs`.
`schil/workspace-file-access.mjs` wordt niet gebruikt (OV-01).

Er zijn geen scripts en geen sjablonen voor dit onderwerp.

### 14.2 Van eis naar code en test

"–" betekent: geen test.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 (niets opent vanzelf) | `file-link.tsx` (`openProjectFile`, `remember`) | – |
| FR-002 tot en met FR-006 (documentkaart) | `tools.ts` (`CHANGE_TOOLS`, `touchedFiles`), `message-view.tsx`, `document-panel.tsx` (`DocumentCard`, `documentMetaParts`), `session-model.ts` (`deliveredDocuments`) | `session-model.test.ts` voor welke bestanden; de kaart, en een gestopte of teruggedraaide beurt – |
| FR-007 ("Show file") | `chat-view.tsx`, `session-model.ts` (`latestDocument`) | `session-model.test.ts`; de knop – |
| FR-008, FR-009 (Markdown, filter) | `document-panel.tsx`, `session-model.ts` (`withoutFrontmatter`), `markdown.ts` (`renderMarkdown`), `styles.css` | `session-model.test.ts`, `document-panel.test.tsx`; het filter – |
| FR-010 (andere tekst) | `document-panel.tsx` | – |
| FR-011, FR-012 (titel en type) | `session-model.ts` (`documentTitle`, `documentTypeKey`), `document-panel.tsx` (`documentTypeLabel`), `worked-trace.tsx` (`sourceText`) | `session-model.test.ts`; de naam van een bron – |
| FR-013 (regel boven het document) | `document-panel.tsx` (`document-source`) | – |
| FR-014, FR-015 (geen weergave, laden, fout) | `document-panel.tsx`, `live/index.ts` (`readFile`), `server/routes/files.ts` | – |
| FR-016 (begint bovenaan) | `document-panel.tsx` | – |
| FR-017 (kopieerknop) | `prose-html.tsx` (`useCodeCopyButtons`) | `prose-html.test.tsx` |
| FR-018 (alleen lezen) | het paneel roept geen schrijvende methode aan | – |
| FR-019, FR-064 (opnieuw lezen) | `sidecar.tsx` (`useFileContent`), `document-panel.tsx` ("Reload"; `DocumentCard` via `useDocumentHeading`), `message-view.tsx` (de kaart pas na de beurt), `main.tsx` | – |
| FR-020 tot en met FR-022 (webpagina) | `document-panel.tsx` (`BrowserPane`) | `document-panel.test.tsx`, behalve het verwijzende adres |
| FR-023 tot en met FR-028 (tabbladen) | `side-panel.tsx` (`usePanelTabs`, `PanelTab`), `document-panel.tsx` (`closeTab`) | – |
| FR-029, FR-030, FR-033 (het adres) | `file-link.tsx` (`fileParamOf`, `withFileParam`, `remember`) | `file-link.test.ts`, `router.test.ts` |
| FR-031, FR-032 (geen stap; meegaan) | `file-link.tsx` (`writeHash`, `sticky`), `router.ts` | – |
| FR-034 tot en met FR-039, FR-065 (plaats en breedte in de sessie) | `chat-view.tsx`, `side-panel.tsx` (`usePanelWidth`, `PanelResizer`) | – |
| FR-040 (projectpagina) | `project-page.tsx` (`ProjectTabs`) | – |
| FR-062 (de sessie houdt haar plek) | `chat-view.tsx` (`place`, `ResizeObserver`) | `chat-view.test.tsx` voor de plek ([chat](../chat/plan.md)); bij het openen van het paneel – |
| FR-041 tot en met FR-043 (vanaf waar) | `message-view.tsx`, `worked-trace.tsx`, `files-tab.tsx`, `project-home.tsx`, `project-history.tsx` | `files-tab.test.tsx` voor de lijst; `brain-tab.test.tsx` voor de naam van de knop |
| FR-044 (ander tabblad sluit) | `project-page.tsx` | – |
| FR-045 (voorkeuren in een venster) | `sidecar.tsx` (`FilePreview`), `personal-page.tsx` | – |
| FR-046 tot en met FR-049 (bestandslinks) | `file-links.ts`, `file-link.tsx` (`useMarkdownLinkOpener`), `markdown.ts` (de haak voor `file:`) | `file-links.test.ts`; samen met het filter – |
| FR-060 (wat klikbaar is) | `markdown.ts` (`marked` met `gfm`) | – |
| FR-061 (plekken zonder paneel) | `recording-detail-page.tsx`, `world-cards.tsx`, `sidecar.tsx` (`FilePreview`) | – |
| FR-066 (paden in stappen) | `session-model.ts` (`deliveredDocuments`, `sourceOf`), `message-view.tsx` ("View"), `files-tab.tsx` (`useChangedIn`), alle via `projectRelativePath` | `session-model.test.ts`, `file-links.test.ts` |
| FR-050 (wat naar buiten mag) | `markdown.ts` (`externalLinkHref`, `webLinkHref`), `prose-html.tsx` | `markdown.test.ts` voor de keuze; de klik en BG-15 – |
| FR-051 tot en met FR-053 (tooltip, fout, muisknoppen) | `markdown.ts`, `prose-html.tsx`, `live/desktop.ts` (`openExternal`) | – (de wachttijd: `open-external.test.mjs` van upstream) |
| FR-054 (bestand van het team, vlag aan) | `document-panel.tsx` (`isTeamFile`) | `files-tab.test.tsx` voor de lijst; het paneel – |
| FR-055 (vlag uit) | `file-link.tsx` (`useOpenedFile`, `useOpenProjectFile`), `sidecar.tsx`, `knowledge.ts`, `chat-view.tsx`, `live/index.ts` | `document-panel.test.tsx`, `files-tab.test.tsx`, `live/index.test.ts` |
| FR-056 tot en met FR-059, FR-063 (Finder, Explorer) | `document-panel.tsx`, `files-tab.tsx`, `details.tsx`, `open-folder-button.tsx`, `live/desktop.ts` | – |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

| Onderwerp | Wat het paneel ervan nodig heeft |
|---|---|
| [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) | Kleuren, knoppen, sheet, melding bovenaan, `copy` |
| [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) | De backend-interface en de keuze tussen live en demo |
| [desktop-en-verpakking](../desktop-en-verpakking/spec.md) | De brug van de schil, en wat zij met links doet |
| [app-shell](../app-shell/spec.md) | De routes in de hash en de stapel van Terug en Vooruit |
| [projecten](../projecten/spec.md) | Een project met een map, de projectpagina met tabbladen |
| [releaseschakelaars](../releaseschakelaars/spec.md) | De stand van teamkennis |

Daarna sluiten [chat](../chat/spec.md) (kaarten, bronnen, "View") en [teamkennis](../teamkennis/spec.md) erop aan.

### 15.2 Volgorde

1. `file-links.ts` met tests: pure tekst, zonder scherm. Hier zitten de meeste gevallen.
2. `markdown.ts` met tests op de uitkomst van `renderMarkdown`, ook voor het filter op tags, en samen met `markdownLinkTarget`; die ontbreken
   nu.
3. `config.readFile` in de demo en live, met een test voor 400 en 413.
4. Het adres (`fileParamOf`, `withFileParam`) met tests, daarna `sticky` en de luisteraars.
5. `DocumentPanel` met één document: laden, fout, geen weergave, Markdown, tekst. Daarna de webpagina.
6. `ProseHtml` en de opener. Beslis eerst OV-01, OV-03 en OV-11: die bepalen wat er met een onbekende link gebeurt.
7. Het paneel in de sessie: meten, ernaast of sheet, de greep. Daarna de projectpagina.
8. Tabbladen.
9. De plekken die openen, één voor één (FR-041).
10. Openen buiten de app, in een echte desktop-app op elk platform.

### 15.3 Valkuilen

- **Een gewone weblink doet niets in de desktop-app.** De schil vangt de klik vóór React en stuurt hem naar een paneel dat er niet is. In een
  browser zie je dat niet. Gebruik `data-external-href` of een knop.
- **Een onbekende link is niet onschuldig.** Niets doen in `ProseHtml` betekent dat de schil hem krijgt, en die opent elk `file://`-adres
  (BG-01). Vang bij een herbouw elke link af en beslis zelf.
- **DOMPurify gooit `file:` weg.** Zonder de haak vóór het schonen verdwijnt een link naar een bestand van het project.
- **DOMPurify gooit ook `C:\…` weg**, omdat het op een onbekend schema lijkt (BG-17). Maak er in dezelfde haak `/C:/…` van, zoals `file:` nu
  een kaal pad wordt, en toets `renderMarkdown` en `markdownLinkTarget` samen.
- **Vertrouw `data-external-href` niet uit de bron** (BG-15). Haal het attribuut in de haak weg voordat je het zelf zet (of verbied het in de
  invoer), en haal het adres in `ProseHtml` bij de klik nog eens door `webLinkHref`. Hiervoor is geen test.
- **Een verbodslijst van tags mist altijd iets** (BG-18). Gebruik een lijst van toegestane elementen, attributen en schema's.
- **Laat `class` en `id` uit de bron niet staan** (BG-21), behalve wat de Markdown-bibliotheek zelf zet, zoals `language-…` op een codeblok.
  De klassen van de app zijn anders bruikbaar vanuit tekst van de AI. Hiervoor is geen test.
- **Het open paneel ververst na een beurt via de documentkaart** (§6.3, stap 7). Dat gaat stil verloren als de kaart haar titel anders
  krijgt, een andere sleutel gebruikt of al tijdens de beurt verschijnt. Bouw het bewust na, met een test: inhoud ouder dan 10 seconden,
  beurt klaar, nieuwe tekst in het paneel.
- **Een titel uit de tekst verbergt het echte adres** (BG-19). Zet de tooltip van een weblink altijd zelf.
- **Een pad met een spatie is in Markdown geen link**, tenzij de spatie als `%20` geschreven is of het adres tussen `<` en `>` staat. Dat
  raakt elk pad onder `10 Projects/`. Test dus met `10%20Projects/…`, en laat de AI paden zo schrijven.
- **`C:\` lijkt op een schema**, ook voor de vertaler van paden. Controleer de schijfletter vóór het schema, en maak van `/C:/x` weer `C:/x`.
- **Vergelijk mappen met een `/` erachter.** Anders hoort `/…/Brainstorm` bij `/…/Brain`.
- **`replaceState` geeft geen `hashchange`.** Zonder eigen luisteraars merkt het scherm niets. Zelf een `hashchange` sturen maakt van openen een
  stap in Terug.
- **De volgorde van de luisteraars op `hashchange` telt** (§6.1). De stapel van Terug moet het schone adres zien. Nu klopt dat doordat
  `file-link.tsx` later laadt; laadt iets het ooit bij de start, dan kan Terug tussen twee adressen blijven hangen (afgeleid). Leg de
  volgorde bij een herbouw vast, met een test.
- **Eerst van tabblad wisselen en dan openen werkt niet zomaar.** Het sluiten bij een ander tabblad loopt in een effect, ná het openen (BG-07).
- **Meet de ruimte van de sessie, niet het venster.** De zijbalk en het paneel nemen er ook van.
- **Twee regels voor "van het team".** `isTeamPath` kijkt naar elk deel van het pad en negeert hoofdletters, `isTeamFile` in het paneel kijkt of
  het pad met `_gedeeld/` begint. Een bestand als `10 Projects/<map>/_gedeeld/x.md`, geopend in My agent, valt onder de eerste en niet onder
  de tweede (afgeleid). Maak er één regel van.
- **`refetchOnWindowFocus` ververst niet bij focus** (§6.3, stap 8). Wil je dat wel, geef TanStack Query dan zelf een `focus`-gebeurtenis.
- **Een zandbak zonder netwerkregel houdt geen verzoeken tegen.** `allow-scripts` schermt de app af, niet het internet (BG-14).

### 15.4 Wat de tests als aanvaller bewaken

| Poging | Wat er moet gebeuren | Test |
|---|---|---|
| Een pagina van de AI wil bij de app | Precies `allow-scripts`, geen `allow-same-origin` | `document-panel.test.tsx` |
| Een oud adres naar een bestand van het team, met de inhoud nog in de cache | Niets in beeld, geen verzoek, adres opgeschoond | `document-panel.test.tsx` |
| Een lijst met bestanden van het team uit de cache, met de vlag uit | Alleen eigen bestanden | `files-tab.test.tsx` |
| `readFile` op `_gedeeld/…` met de vlag uit | Geweigerd zonder verzoek | `live/index.test.ts` |
| Een link met `../` of naar een map met een gelijkend begin | `null` | `file-links.test.ts` |
| Een link met `javascript:` of `file:` aan `externalLinkHref` | `null`. Dit toetst alleen die functie, niet wat de klik of de schil met de link doet | `markdown.test.ts` |

Twee pogingen hebben geen test. Schrijf die als eerste:

1. Een volledig pad, of een pad met `../`, naar een lokaal bestand in tekst (BG-01).
2. Ruwe HTML met een eigen `data-external-href` (BG-15).

### 15.5 Wat je niet overneemt

- De dode teksten en velden uit §12.
- `slice(1)` voor de regel boven het document: bouw die regel uit pad en type.
- `bytes: 0` bij een bestand zonder weergave: stuur de grootte mee, of toon haar niet (OV-04).
- De namen "sidecar" en "Details column" in code en opmerkingen; het heet documentpaneel.
- Het weggooien van het antwoord bij "Show in folder" (OV-07).

## 16. Open werk

| Wat | Wanneer | Verwijzing |
|---|---|---|
| Nagaan in een verpakte app of een link uit tekst een lokaal bestand of programma opent, en dat dichtmaken | Vóór een release | BG-01, OV-01 |
| Het kenmerk voor een webadres uit de bron weren en het adres bij de klik opnieuw toetsen; beslissen welke schema's een programma mogen openen | Vóór een release | BG-15, BG-16, OV-11 |
| `class` en `id` uit de bron weren | Vóór een release | BG-21 |
| Beslissen en meten of een webpagina, en media in opgemaakte tekst, het internet op mogen | Vóór een release | BG-14, BG-18, OV-02 |
| Een link met een kaal Windows-pad laten werken | Vóór een release op Windows | BG-17 |
| Een test voor het filter, voor de keten met `markdownLinkTarget` en voor de klik in `ProseHtml` | Vóór een release | NFR-02 |
| Links naar andere bestanden dan Markdown | Volgende ronde | BG-02, OV-03 |
| De tooltip van een weblink met een eigen titel; bestanden die met een script ontstaan | Volgende ronde | BG-19, BG-20 |
| De grootte bij een bestand zonder weergave, het type in de hoofdmap, een melding bij "Show in folder" | Volgende ronde | BG-04, BG-09, BG-08; OV-04, OV-07 |
| "View newest version" en de balk van een webpagina van het team | Voordat `bonzaiworkTeamKnowledge` aan gaat | BG-07, BG-10; OV-05, OV-09 |
| "View" bij een wijziging buiten het project | Volgende ronde | RG-12, OV-06 |
| Een greep op de projectpagina; "Draft" in het paneel | De eigenaar beslist | OV-08, OV-10 |
| Een afbeeldingenviewer en de bestandsnaam boven een codeblok | **[VOORSTEL]** (`V3-12`, stap 4f) | BG-03 |
| "Show in folder" en de mapknoppen meten op macOS, Windows en Linux | Vóór een release | SC-08 |
