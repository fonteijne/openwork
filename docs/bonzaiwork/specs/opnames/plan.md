# Opnames (Meetings): plan zoals gebouwd

Hoe de leeskant van opnames en haar slot gebouwd zijn, en waar het vervolg moet aansluiten. Wat opnames doen en waarom,
staat in [spec.md](spec.md); de nummers `FR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | De leeskant is gebouwd en staat op slot, in de echte app en in de demo. Er zijn geen serverroutes, geen opslag en geen recorder. De proxy naar LiteLLM laat transcriptieverzoeken door, maar niets stuurt ze |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`ui-v2.md`](../../ui-v2.md) (de schermen), [`ui-v3.md`](../../ui-v3.md) (Engels en het ontwerpsysteem), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md) (voorstel voor de routes), [`referentie.md`](../../referentie.md) §6.D (voorstel voor opnemen en uitschrijven), [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) (`A69`, het slot in de demo) |
| **Architectuur in de kennisbank** | [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md), [`architectuur/litellm-laag.md`](../../kennisbank/knowledge/architectuur/litellm-laag.md). Er is geen eigen concept voor opnames, wel [het begrip opname](../../kennisbank/knowledge/begrippen/opname.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie, constante of type, geen regelnummer: regels
  schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `app/` | `apps/bonzaiwork/src/` |
  | `rec/` | `apps/bonzaiwork/src/features/recordings/` |
  | `litellm/` | `packages/bonzaiwork-litellm/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |

- Zonder teken: gebouwd en te bereiken. **[OP SLOT]**: gebouwd, maar alleen tests komen er. **[VOORSTEL]**: niet
  gebouwd; het staat in een document. Een voorstel is hier geen contract, maar het startpunt voor een volgende
  specificatie.
- "Afgeleid" betekent: het volgt uit de code, maar geen test bewijst het en het is niet in een draaiende app bekeken.
- Er zijn voor dit onderwerp geen hulpmiddelen van de AI, dus ook geen namen in de engine.

## 1. Samenvatting

Alles hangt aan één boolean, `capabilities.recordings`, die in de live-backend en in de demo-backend vast op `false`
staat.

- **Het slot.** `RecordingList` (`rec/recording-list.tsx`) en `RecordingDetailPage` (`rec/recording-detail-page.tsx`)
  lezen die boolean en tonen `RecordingsLocked`. De twee queries staan dan uit, dus de backend krijgt geen vraag.
- **De ingangen** kijken er niet naar: de rij in de zijbalk, de actie in het palet, het tabblad in elk project en de
  drie adressen bestaan altijd.
- **De leeskant [OP SLOT]** is twee pagina's en een tabblad boven op vier methoden van de backend-interface: `list`,
  `get`, `setReviewed` en `assign`. De zuivere regels (toestand, tellen, filteren, groeperen, tijden) staan apart in
  `rec/model.ts`.
- **De live-backend** geeft een lege lijst en verder `unsupported`. **De demo-backend** voert alle vier de methoden uit
  op vijf voorbeelden in `localStorage`. Alleen tests zien ze, door de boolean zelf op `true` te zetten.
- **De serverkant** is één vermelding in een reguliere expressie: `audio/transcriptions` in `FORWARDED_PATH`
  (`litellm/src/proxy.ts`).

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De app draait in het venster van Electron, de demo in een gewone browser |
| App | React met Vite, TanStack Query (`^5.96.2`), Zustand (`^5.0.12`) voor het laatst gebruikte project, iconen van `lucide-react` |
| Opmaak van het verslag | `marked` (`^17.0.1`) en `dompurify` (`^3.4.17`), via `renderMarkdown` in `app/lib/markdown.ts` |
| Opslag | Echte app: geen. Demo: één sleutel in `localStorage` (§5) |
| Engine | Niet betrokken bij lezen. Een sessie over een opname is een gewone sessie met een bijlage |
| Server | Geen eigen routes. De proxy naar LiteLLM draait in de OpenWork-server als hook |
| Testen | Vitest met `happy-dom` voor de app, `bun test` voor de proxy |
| Platformen | Schermen: overal waar de app draait. Opnemen per platform is een voorstel (§7.7) |

## 3. Toets aan de harde eisen

| Eis | Hoe opnames eraan voldoen | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Nu niets te installeren | Recorder en hulpprogramma's horen later in de app-bundel **[VOORSTEL]** |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork` | – |
| **E3** Upstream blijft mergebaar | Geen upstream-bestand gewijzigd voor dit onderwerp | Een vlag in het featureregister zou een bestand van upstream raken (`K8`, `OV-03`) |
| **E4** Alleen LiteLLM | De proxy laat transcriptie door naar LiteLLM en nergens anders heen | Een lokaal model botst hier mogelijk mee (`K10`, `OV-06`) |
| **E5** Keys via virtual keys | De proxy zet de Bonzai Key in het verzoek en haalt hem uit foutmeldingen | Een opname zonder project heeft bij één key per project geen key (`BG-10`) |
| **E6** Geen verkeer naar de OpenWork-cloud | Op slot gaat er geen verzoek uit | – |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Eigen mappen en eigen pakketten | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | De functie staat uit, maar niet achter een vlag: `capabilities.recordings` is een vaste waarde in de code | Aanzetten zonder nieuwe build kan niet. Welke schakelaar het wordt, is open (`OV-03`) |

## 4. Architectuur

```
App (apps/bonzaiwork)
─────────────────────
#/opnames ───────► RecordingsPage ───────┐
#/p/<id>/opnames ► RecordingsTab ────────┴► RecordingList ─► useRecordings ─┐
#/opnames/<id> ──► RecordingDetailPage ───────────────────► useRecording ───┤
zijbalk ─────────► useRecordingsToReview ─► useRecordings(null) ────────────┤
                                                                            ▼
                       capabilities.recordings ── false ─► query uit, scherm toont RecordingsLocked
                                               └─ true ──► Backend.recordings
                                                             ├─ live: [] of unsupported (geen verzoek)
                                                             └─ demo: DemoExtras in localStorage

"Start a session about this meeting" ─► Backend.chats.create ─► sendFirstMessage ─► sessiepagina

Server (OpenWork + hooks)                                               Buiten
─────────────────────────                                               ──────
POST /bonzaiwork/litellm/…/audio/transcriptions ─► createLiteLLMProxy ─► LiteLLM /v1/audio/transcriptions
      ▲ geen aanroeper
```

**Wie wat aanroept**

- `app/app.tsx` laadt `RecordingsPage` en `RecordingDetailPage` als eigen stuk (`lazy`) bij het eerste bezoek, met
  `PageSkeleton` zolang dat duurt. `RecordingsTab` zit in de projectpagina (`app/features/project/project-page.tsx` ›
  `TabContent`).
- `RecordingList` is één onderdeel voor beide lijsten. `projectId: null` betekent alles; een id betekent één project.
- `rec/model.ts` kent geen React, behalve de hook `useRecordingsToReview` onderaan.
- Schermen praten nooit met een route, alleen met `Backend` uit de context (`useBackend`). Voor de leeskant vraagt een
  echte server dus de vier methoden in `app/backend/live/extras.ts` (`createLiveExtras` krijgt nu geen verbinding met de
  server mee en heeft die dan nodig) en een eerlijke capability in `app/backend/live/index.ts`. Opnemen, uploaden en
  opnieuw proberen vragen daarnaast nieuwe methoden en schermen (§7.4).

**Gegevensstroom na een wijziging [OP SLOT]**: de methode geeft een `Recording` zonder transcript terug. `applied` in
het detail voegt die samen met wat er stond (`{ ...old, ...next }`), zodat het transcript blijft, en maakt daarna alles
onder `["recordings"]` ongeldig: elke lijst en de teller. Ze wacht tot de zichtbare daarvan opnieuw gelezen zijn; pas
daarna komt de melding.

## 5. Opslag en schijfindeling

**Echte app: niets.** Geen bestand, map, tabel of sleutel. Gekozen filter en tabblad zijn schermtoestand (`useState`) en
verdwijnen bij het verlaten van de pagina.

**Demo**

| Sleutel in `localStorage` | Inhoud | Wie schrijft |
|---|---|---|
| `bonzaiwork.demo.extras.v1.vol`, of `….leeg` met `?demo=leeg` | `DemoExtras`: opnames, en ook velden, leden en links van projecten | `createDemoExtras` in `app/backend/demo/extras.ts`, na elke wijziging |

```ts
type DemoExtras = {
  version: 2;
  projects: Record<string, { client: string | null; visibility: "private" | "team" }>;
  members: Record<string, Member[]>;
  links: Record<string, ProjectLink[]>;
  recordings: RecordingDetail[];   // met transcript; types in §7.1
};
```

Voorbeeld van één opname daarin (ingekort):

```json
{
  "id": "rec-tegelhandel",
  "projectId": "p-offertes",
  "title": "Prijsoverleg met een tegelhandel",
  "recordedAt": 1798106400000,
  "durationSeconds": 2835,
  "participants": ["Jij", "De ontwikkelaar", "De klant"],
  "visibility": "private",
  "status": "ready",
  "summary": "## Samenvatting\n…",
  "reviewed": false,
  "transcript": [{ "at": 4, "speaker": "De klant", "text": "We hebben de offerte gelezen. …" }]
}
```

- De naam van de sleutel zegt `v1`, het veld `version` is 2. Alleen het veld telt.
- `isExtras` controleert bij het laden: `version` is 2, `projects`, `members` en `links` zijn objecten, `recordings` is
  een lijst. De opnames zelf worden niet gecontroleerd. Klopt het niet, dan komen de voorbeelden terug.
- De eigen sleutel is er zodat de hoofdtoestand van de demo (`bonzaiwork.demo.v8.…`) haar versie houdt.
- Lezen en schrijven gaat via `app/lib/storage.ts`, dat nooit een fout gooit: zonder opslag werkt de demo in het
  geheugen.

**Bijlage van een sessie [OP SLOT]**: een `File` in het geheugen, naam `report-<titel>.md`, type `text/markdown`, inhoud
`# <titel>\n\n<verslag>\n`. Wat er daarna mee gebeurt, staat in [chat](../chat/spec.md).

**[VOORSTEL]** Referentie §6.D3: `/meetings/<datum>-<titel>.md` in de werkmap, met frontmatter (datum, duur, deelnemers,
sprekerlabels) en stukken tekst per spreker met tijdcodes, plus eventueel het geluid. De namen van die velden liggen
nergens vast, en de plek is niet beslist (`K5`, `OV-02`).

## 6. Levensloop

1. **Start van de app.** De live-backend zet `recordings: false` in `capabilities`, zonder de server iets te vragen.
   Voor routines, breinen en Vandaag vraagt ze de server dat wel; voor opnames bestaat zo'n vraag niet. De demo neemt
   `CAPABILITIES` uit `app/backend/demo/index.ts`. De zijbalk roept `useRecordingsToReview` aan; de query staat uit, dus
   de teller is 0 en toont niets.
2. **Een ingang openen terwijl de functie uit staat.** De route wordt herkend, het stuk van de pagina laadt, en het
   scherm toont het slot. Volgorde in `RecordingDetail`: eerst de hooks (de query staat uit), dan de controle op de
   capability, pas daarna laden en fouten. Zo wint het slot altijd van "This meeting no longer exists" (RG-03).
3. **Eerste start.** `needsOnboarding` in `app/app.tsx` telt `recordings` en `recording` als pagina's van de app;
   `project-recordings` niet. Ze gaan naar `#/welkom` als `needsFirstStart` (`app/features/onboarding/gate.ts`) waar is:
   geen My agent, of geen project ernaast. Kent de server geen breinen, dan alleen als er geen project is. Zolang een
   lijst onbekend is, is het antwoord nee: een hapering mag niemand terugsturen. `needsUserKey` (één key per gebruiker,
   nog niet ingevuld) stuurt elk adres daarheen. Alleen een adres met een project wordt onthouden (`bounced`); een link
   naar een opname niet. Gaat de poort open zonder het welkomformulier, dan opent het onthouden adres, en anders Voor jou.
   Rondt de gebruiker het formulier af, dan opent `begin` in `app/features/onboarding/onboarding.tsx` het nieuwe project,
   ook als er een adres onthouden was. Zie [onboarding](../onboarding/spec.md).

De rest is **[OP SLOT]**.

4. **De lijst.** `useRecordings(projectId)` leest en ververst elke 30 seconden. Volgorde van de standen in
   `RecordingList`: slot, laden, fout, geen opnames, niets na te kijken, groepen, rijen. `filterRecordings` maakt altijd
   een kopie en sorteert zelf, dus de volgorde van de backend telt niet.
5. **Het detail.** `RecordingDetailPage` geeft `RecordingDetail` de id van de opname als `key`. Een andere opname is
   daardoor een nieuw scherm dat weer op "Report" begint. Volgorde van de standen: slot, laden, fout of geen gegevens,
   inhoud.
6. **Wachten op het verslag.** Is de toestand `processing`, dan start een `window.setInterval` die elke 15 seconden
   `refetch` aanroept. Hij stopt als de toestand verandert of het scherm weggaat. Mislukt een poging, dan houdt de query
   de oude gegevens en loopt de timer door; het scherm toont intussen de foutstand (RG-14, afgeleid).
7. **Nakijken** (`setReviewed(reviewed, withUndo)`):
   1. `busy` wordt `"review"`; alle acties gaan uit;
   2. `backend.recordings.setReviewed`, daarna `applied`: eerst het detail in de cache bijwerken (het scherm klopt
      meteen), dan wachten tot de zichtbare lijsten en de teller opnieuw gelezen zijn;
   3. pas dan de melding "Marked as reviewed" of "Marked for review". Met `withUndo` hangt "Undo" eraan, dat dezelfde
      functie omgekeerd aanroept met `withUndo: false`;
   4. bij een fout `reportFailure(errorText(…))`: de storing bovenin het werkvlak. Het scherm verandert niet, want er is
      vooraf niets aangepast;
   5. altijd: `busy` weer leeg.
8. **Koppelen** (`assign(value)`): `"__none"` wordt `null`. Is het de waarde die er al is, dan stopt de functie. Anders
   `backend.recordings.assign`, `applied`, en "Linked to <naam>" of "Unlinked from project". Fouten zoals bij 7.
9. **Een sessie starten** (`startSession`):
   1. stoppen als er geen project, model of verslag is;
   2. `backend.chats.create(project.id, { model, title })`, met `startModel(status, project)` en `sessionTitle`;
   3. het bestand maken (§5);
   4. `sendFirstMessage(backend, chat, { text, model, agent: null, attachments, command: null, skills: [] })`. Die zet
      de sessie en het bericht in het geheugen van het project vóór de pagina opent, en wacht niet op het versturen;
   5. `rememberProject(project.id)` en `navigate` naar de sessie.

   Mislukt stap 2, dan blijft de gebruiker op de opname met "Could not start the session. <reden>". Mislukt het
   versturen, dan zet `sendFirstMessage` alleen de tekst terug in de composer van die sessie, zonder de bijlage, en
   meldt "Your message was not sent. <reden>" met "Resend". Die knop verstuurt de oorspronkelijke invoer opnieuw, met de
   bijlage; lukt dat, dan gaat de teruggezette tekst weer weg (`app/features/chat/first-message.ts`).
10. **Een project verdwijnt** (demo). `projects.remove` roept `extras.forget(projectId)` aan: de opnames blijven, met
    `projectId: null` en `visibility: "private"`. Een project archiveren verandert de opname niet.

**Verwerken bestaat niet.** Geen code zet een opname op `processing`, `ready` of `failed`; ook de demo niet.

## 7. Contracten

### 7.1 Typen (`app/backend/types.ts`)

```ts
type RecordingStatus = "processing" | "ready" | "failed";

type TranscriptLine = {
  at: number;                       // seconden vanaf het begin
  speaker: string;
  text: string;
};

type Recording = {
  id: string;
  projectId: string | null;         // null: aan geen project gekoppeld
  title: string;
  recordedAt: number;               // tijdstip in milliseconden
  durationSeconds: number;
  participants: string[];
  visibility: "private" | "team";   // ProjectVisibility
  status: RecordingStatus;
  summary: string | null;           // het verslag in Markdown; null tijdens het verwerken
  reviewed: boolean;
};

type RecordingDetail = Recording & { transcript: TranscriptLine[] };
```

`Meeting` in hetzelfde bestand is iets anders: een afspraak uit de agenda.

### 7.2 De backend-interface (`Backend.recordings`)

| Methode | Uitvoer | Live (`app/backend/live/extras.ts`) | Demo (`app/backend/demo/extras.ts`) |
|---|---|---|---|
| `list(projectId: string \| null)` | `Recording[]`, nieuwste eerst, zonder transcript; `null` is alles, ook wat niet gekoppeld is | `[]` | Filtert op project |
| `get(recordingId: string)` | `RecordingDetail` | `unsupported`, 501 | `not_found`, 404, bij een onbekende id |
| `setReviewed(recordingId: string, reviewed: boolean)` | `Recording` | `unsupported`, 501 | `not_found`, 404. `not_ready`, 409, als `reviewed` waar is en de status niet `ready`. Terugzetten naar `false` mag altijd |
| `assign(recordingId: string, projectId: string \| null)` | `Recording` | `unsupported`, 501 | `not_found`, 404; `workspace_not_found`, 404, bij een onbekend project. Een gearchiveerd project wordt niet geweigerd. `visibility` wordt die van het project, of `private` bij `null` |

Regel van het contract (opmerking bij `Backend.recordings`): staat `capabilities.recordings` uit, dan is `list` leeg en
gooit `get` `unsupported`. De live-backend houdt zich daaraan, de demo-backend niet (§9.5).

Fouten zijn `BackendError(code, message, status)`. De zin die de gebruiker leest:

| Code | Zin | Waar |
|---|---|---|
| `unsupported` | de slotzin, `copy.ui2.global.recordings.locked` | `createLiveExtras` geeft hem zelf mee, in plaats van "This is not available in this version of Bonzai yet." |
| `not_found` | "This no longer exists. Refresh the list." | `app/copy/server.ts`. Bij het laden van het detail vervangt het scherm hem door een eigen melding |
| `workspace_not_found` | "This project no longer exists." | `app/copy/server.ts` |
| `not_ready` | "The report is not ready yet. Try again shortly." | `app/copy/server.ts` |

Verder gebruikt de leeskant `chats.create(projectId, { model, title? })` en `chats.send` (via `sendFirstMessage`);
zie [sessies](../sessies/spec.md) en [chat](../chat/spec.md).

### 7.3 Adressen (`app/lib/router.ts`)

| Adres | Route | Titel van het venster |
|---|---|---|
| `#/opnames` | `{ name: "recordings" }` | "Meetings" |
| `#/opnames/<id>` | `{ name: "recording", recordingId }`; de id is gecodeerd (`g 1` wordt `g%201`) | de titel van de opname; "Meetings" op slot |
| `#/p/<id>/opnames` | `{ name: "project-recordings", projectId }`, tabblad `recordings` | "Meetings · <project>" |

Achter elke titel komt ` · Bonzai`. `#/gesprekken` heeft geen regel in `parse` en geeft `not-found`.

### 7.4 Routes op de server

**Gebouwd: alleen de proxy naar LiteLLM.** Het hele gedrag staat in [litellm-en-keys](../litellm-en-keys/spec.md); hier
wat een onderdeel voor transcriptie ervan nodig heeft.

| | |
|---|---|
| Methode en pad | `POST /bonzaiwork/litellm/v1/audio/transcriptions`, of met project `POST /bonzaiwork/litellm/ws/<workspaceId>/v1/audio/transcriptions` (`LOCAL_ROUTE_PREFIX` in `policy/index.ts`). De route staat ook op `GET` |
| Wie | Alleen wie het lokale token `bwk_local_…` als bearer meestuurt. Dat token maakt de server bij elke start; de schermen hebben het niet |
| Invoer | De body gaat als stroom door (`duplex: "half"`), zonder grens in de proxy. Headers die meegaan: `content-type` (nodig voor multipart), `accept`, `accept-encoding`, `openai-beta`, `x-stainless-retry-count` |
| Naar | `<LiteLLM>/v1/audio/transcriptions` met dezelfde querystring, met de Bonzai Key als bearer en zonder doorverwijzingen te volgen |
| Uitvoer | Bij succes de status en de body van LiteLLM, ongewijzigd als stroom, met alleen de headers `content-type`, `cache-control`, `retry-after`, `x-request-id` en `openai-processing-ms` (`RESPONSE_HEADERS`). Bij een fout van LiteLLM haar status met `{ error: { message, type: "litellm_error", code: "<status>" } }`, `cache-control: no-store` en `retry-after` als LiteLLM die gaf (`sanitizedFailure`) |
| Key | `PerUserKeyResolver`: altijd de key van de gebruiker. `PerWorkspaceKeyResolver`: de key van het project uit het pad, anders van het project van de sessie in `x-opencode-session`, anders `default`, en die heeft er geen |
| Fouten | 401 `invalid_local_token`; 404 `unsupported_endpoint` voor een pad buiten `FORWARDED_PATH`; 401 `litellm_key_missing`; 502 `litellm_unreachable`; 503 `starting` als de hooks na 30 seconden nog niet gestart zijn; anders de status van LiteLLM, met in de tekst de key vervangen door `[redacted]` en hoogstens 64 KiB van de foutbody gelezen |

`audio/translations` staat in dezelfde lijst. Geen document noemt een gebruik ervoor.

**[VOORSTEL] Routes voor opnames** uit [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), dat ze een
startpunt noemt. Wie ze mag aanroepen en welke fouten ze geven, staat er niet in.

| Route | Invoer | Uitvoer |
|---|---|---|
| `GET /bonzaiwork/recordings?projectId=<id\|none>` | zonder `projectId` alles; `none` is zonder project | `{ items: Recording[] }`, nieuwste eerst |
| `GET /bonzaiwork/recordings/:id` | – | `RecordingDetail` |
| `PATCH /bonzaiwork/recordings/:id` | `{ reviewed?: boolean, projectId?: string \| null }` | `Recording` |
| `POST /bonzaiwork/recordings` | multipart met geluid en een titel, of een koppeling met een vergaderdienst | niet beschreven; de status gaat van `processing` naar `ready` of `failed` |
| `POST /bonzaiwork/recordings/:id/retry` | – | niet beschreven |
| Een teken in de status van de server | – | waarmee de app `capabilities.recordings` aanzet |

De eerste drie passen op de vier methoden van §7.2 (`setReviewed` en `assign` worden allebei `PATCH`; afgeleid). Voor
opnemen, uploaden en opnieuw proberen moeten nieuwe methoden in de backend-interface komen.

### 7.5 Hulpmiddelen van de AI

Geen gebouwd. **[VOORSTEL]** Referentie §6.D4: een lokale MCP-server die de app zelf start, met `meetings.list`,
`meetings.read` en `meetings.search`, en een skill voor samenvatting en actiepunten. Invoer en uitvoer zijn niet
beschreven.

### 7.6 Gebeurtenissen

Geen. De app vraagt steeds opnieuw (§8). Het voorstel voor de routes laat de keuze open tussen een bericht van de server
en een goedkope vraag. Voor bronnen bij een antwoord stelt hetzelfde document per bericht van de AI `sources` voor, met
`kind: "recording"` als één van de soorten (`OV-14`).

### 7.7 Opnemen en uitschrijven **[VOORSTEL]**

Referentie §6.D, niet gebouwd. Het pakket heet daar `packages/<app>-meetings` en bestaat niet.

- **Opnemen** in het hoofdproces van Electron, met microfoon en systeemgeluid als aparte sporen, en via IPC naar het
  pakket. Systeemgeluid: macOS via ScreenCaptureKit of Core Audio-taps, Windows via WASAPI-loopback, Linux via PipeWire,
  elk met een eigen hulpprogramma, toestemmingen en een scherm dat ze uitlegt.
- **Uitschrijven** achter een adapter:

  ```ts
  interface TranscriptionAdapter {
    transcribe(input: { tracks: AudioTrack[]; language?: "nl" | "en" | "auto" }): Promise<Transcript>;
  }
  type Transcript = { segments: { start: number; end: number; speaker: string; text: string }[] };
  ```

  `AudioTrack` is nergens uitgewerkt. Van `segments` naar `TranscriptLine` wordt `start` het veld `at` en vervalt `end`
  (afgeleid; `K7`).
- **Fasen**: (1) microfoon en een bestaand bestand uploaden; (2) systeemgeluid op macOS; (3) op Windows; (4) op Linux,
  en lokaal uitschrijven.
- Als voorbeeld voor bouwen, ondertekenen en starten van een hulpprogramma noemt de referentie
  `packages/computer-use/native` en `apps/desktop/electron/native-dictation.mjs`, zelf gemerkt als nog na te gaan.
- **Wat er al is**: de macOS-build erft van OpenWork `NSMicrophoneUsageDescription`
  (`apps/desktop/electron-builder.base.yml`): "OpenWork uses the microphone when you allow a page to access audio
  input." Die tekst noemt OpenWork en is niet voor het opnemen van vergaderingen geschreven.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Constante of plek |
|---|---|---|
| Lijst en teller verversen **[OP SLOT]** | elke 30 s, ook als er niets verwerkt wordt. Rust als de pagina verborgen is: de standaard van TanStack Query zonder `refetchIntervalInBackground` (niet gemeten). In de desktop-app staat `backgroundThrottling` uit (`apps/desktop/electron/main.mjs`), dus het verschil speelt vooral in een browser (afgeleid) | `refetchInterval: 30_000` in `useRecordings`, `app/backend/queries.ts` |
| Lijst en detail gelden als vers | 10 s | `staleTime: 10_000` in `useRecordings` en `useRecording` |
| Detail tijdens verwerken **[OP SLOT]** | elke 15 s. Een gewone `window.setInterval`, die ook doorloopt als de pagina verborgen is | `PROCESSING_POLL_MS = 15_000` in `rec/recording-detail-page.tsx` |
| Herhaling van een mislukte leesvraag | 1 keer, voor elke fout, ook `not_found`: "This meeting no longer exists" verschijnt dus pas na een tweede vraag | `retry: 1` in `queryClient`, `app/main.tsx` |
| Opnieuw lezen als het venster de aandacht krijgt | aan, alleen als de gegevens ouder zijn dan 10 s | `refetchOnWindowFocus: true`, idem |
| Herhaling van een mislukte actie | geen | De acties roepen de backend rechtstreeks aan |
| Melding met "Undo", en zonder | 6 s en 3,5 s | `timeout` in `toast`, `app/components/ui/toast.tsx` |
| "Nu" in de lijst | afgerond op hele minuten | `now` in `RecordingList` |
| Vertraging van de demo | lezen 30 ms, schrijven 240 ms, plus 0 tot 30 ms willekeurig | `delay` in `app/backend/demo/extras.ts` |
| Wachten van de proxy op de start van de hooks | hoogstens 30 s, daarna 503 | `whenStarted` in `litellm/src/server-hooks.ts` |
| Time-out op een transcriptie | geen in de proxy; het verzoek stopt als de aanroeper stopt (`signal`) | `createLiteLLMProxy` |

De lijst van de zijbalk en die van de pagina "Meetings" delen één querysleutel, dus één verzoek. Het tabblad van een
project leest er een tweede lijst naast.

## 9. De app

### 9.1 Ingangen (altijd zichtbaar)

| Onderdeel | Bestand | Wat het doet |
|---|---|---|
| Rij "Meetings" | `app/features/shell/sidebar.tsx` › `Sidebar` | Vierde rij, icoon `Mic`. Actief op de routes `recordings` en `recording`. Teller uit `useRecordingsToReview`; boven nul vervangt `recordingsBadge` ("Meetings, <n> to review") de naam voor schermlezers. Toont zelf geen slot |
| "Go to Meetings" | `app/features/shell/command-palette.tsx` › `go-recordings` | Zoekwoorden `meetings`, `recordings`, `report`, `transcript`. Niet op de lijst zelf. Het item heeft geen `primary`, dus het verschijnt pas als er iets getypt is |
| Tabblad "Meetings" | `app/features/project/recordings-tab.tsx` › `RecordingsTab`; volgorde in `PROJECT_TABS`, `app/lib/router.ts` | Tweede tabblad. `projectTabAvailable` (`app/features/project/frame.tsx`) verbergt bij My agent alleen `members` en `links`, dus My agent heeft het ook |

### 9.2 Schermen per toestand

**Slot** (`RecordingsLocked`, `data-testid="recordings-locked"`): één alinea in een zacht vlak met het icoon `Lock` in
gedempte inkt en de zin `recordings.locked`. Op de lijst onder de paginatitel, in het tabblad zonder titel, op het
detail onder de titel "Meetings" zonder kruimelpad.

**Lijst [OP SLOT]** (`RecordingList`, `data-testid="recording-list"`)

| Toestand | Wat er staat |
|---|---|
| Laden (`isLoading`) | Vier lege rijen (`LoadingRows`), `aria-busy`, naam "Loading". Geen filters |
| Fout (`isError`) | "Could not load meetings", "Check that Bonzai is still running and try again.", knop "Retry" (`refetch`). Waren er al gegevens, dan blijven de filters erboven staan (afgeleid) |
| Leeg, alle projecten | Icoon `Mic`, "No meetings yet", "Your meetings appear here with a report and transcript." |
| Leeg, in een project | "No meetings in this project yet", "Link a meeting to this project from Meetings." |
| Niets na te kijken | "Everything is reviewed", "New reports you still need to review appear here." |
| Groepen | Per project een `h2` met een link naar `#/p/<id>/opnames`; "No project" zonder link |
| Rijen | `RecordingRow`, `data-testid="recording-row"`, in een lijst met de naam "Meetings" |

- Filters: `Tabs` met `variant="stone"` en de naam "Filter meetings". Alleen als er minstens één opname is en er niet
  geladen wordt.
- Een rij is één link: icoon, titel op één regel, feiten (`recordingMeta`), toestand. De toestand staat twee keer in de
  opmaak, onder de feiten voor een telefoon en rechts voor breder; CSS toont er één.
- `recordingMeta` maakt een verschil tussen `undefined` (noem het project niet: in een project, in een groep, op het
  detail) en `null` ("No project").
- `MetaLine` zet een punt tussen de feiten en geeft schermlezers een komma.

**Toestand als teken** (`RecordingStatusChip`, tabel `CHIP`)

| `recordingState` | `StatusChip` | Tekst | Teken |
|---|---|---|---|
| `processing` | `running` | "Processing" | kloppende stip |
| `review` | `waiting` | "To review" | amberkleurige stip |
| `reviewed` | `idle` | "Reviewed" | geen; gedempt woord |
| `failed` | `failed` | "Processing failed" | rood waarschuwingsteken |

**Detail [OP SLOT]** (`RecordingDetail`, `data-testid="recording-detail"`)

| Toestand | Wat er staat |
|---|---|
| Laden | Lege vormen, `aria-busy`, naam "Loading" (`LoadingDetail`) |
| Fout met code `not_found` | Kruimel "Meetings", titel "This meeting no longer exists", "It may have been deleted. Go back to Meetings.", knop "Back to Meetings" |
| Andere fout | Kruimel, titel "Could not load the meeting", de zin van `errorText`, knop "Retry" |
| Geladen | Kruimel met titel, `h1`, feiten en toestand, acties, reden bij een uitgeschakelde startknop, tabbladen |

| Actie | Test-id | Wanneer |
|---|---|---|
| "Mark as reviewed" (hoofdknop) | `recording-review` | toestand `review` |
| "Review again" | `recording-unreview` | toestand `reviewed`, op dezelfde plek |
| Keuzelijst "Project:", naam "Link to project" | – | altijd. Waarde `"__none"` (`NO_PROJECT`) is "No project". Een gearchiveerd project staat erin als `<naam> (archived)`, uitgeschakeld |
| "Start a session about this meeting" | `recording-start-session` | altijd; uit met `startReason`, dat via `aria-describedby` (`recording-start-reason`) aan de knop hangt |

`busy` (`"review"`, `"assign"`, `"start"` of leeg) zet alle acties samen uit. De volgorde van `startReason` staat in
FR-037; de voorwaarden zijn `!data.summary`, `archived`, `!project`, `!projectHasKey(status, project)`, `!model`.

| Tabblad | Verwerken | Mislukt | Klaar |
|---|---|---|---|
| "Report" | `ReportNotice` met draaiend teken, "The report is being created" | "Processing this meeting failed", ook bij een klare opname zonder verslag | `ProseHtml` met `renderMarkdown(summary)`, zonder `onLink`: een bestandslink opent niet in het paneel ([documentpaneel](../documentpaneel/spec.md), FR-061 daar) |
| "Transcript" | Zonder regels dezelfde melding, anders de regels | De regels, of "There is no transcript for this meeting yet." | idem |

Een regel van het transcript staat in een genummerde lijst (`ol`, naam "Transcript"): `formatClock(at)`, spreker vet,
tekst eronder.

**Voor schermlezers**: de tabbladen heten samen "Meeting sections" (`tabsLabel`), het kruimelpad "Meetings" met
`aria-current="page"` op de titel. `ReportNotice` heeft `role="status"`. De `h1` heeft `data-page-title` en `tabIndex`
-1: daar gaat de focus na navigeren heen.

**Iconen**: `CircleCheck` bij "Mark as reviewed", `RotateCcw` bij "Review again", `Folder` bij "Project:",
`MessageSquarePlus` bij de startknop, `RotateCw` bij "Retry", `Mic` bij de foutstanden en `CircleAlert` in rood bij een
mislukte verwerking.

**Breedte**: lijst `max-w-5xl` (64rem), detail `max-w-[52rem]`, tabblad `PROJECT_COLUMN` (64rem).

### 9.3 Zuivere regels (`rec/model.ts`, `app/copy/global.ts`)

| Functie | Regel | Voorbeelden |
|---|---|---|
| `recordingState` | eerst `processing`, dan `failed`, dan nagekeken of niet | – |
| `filterRecordings` | "To review" houdt `needsReview`; altijd aflopend op `recordedAt`; de invoer blijft zoals ze was | – |
| `groupByProject` | sleutel is het project, of `null` als het project onbekend is; op naam met `localeCompare(…, "nl")`; `null` achteraan | – |
| `formatClock` | naar beneden afgerond, nooit negatief | 0 → `00:00`, 247 → `04:07`, 3723 → `1:02:03` |
| `formatRecordingLength` | `max(1, round(seconden / 60))` minuten, daarna `formatDuration` | 10 → `1m`, 2545 → `42m`, 3600 → `1h`, 3900 → `1h 5m` |
| `sessionTitle` | `/^(?:meeting\|recording\|opname)\b/i` op de titel zonder spaties eromheen: dan de titel zelf, anders `Meeting: <titel>` | "Opname van het weekoverleg" blijft zo |
| `reportFile` | kleine letters, `[^a-z0-9]+` wordt `-`, één `-` aan begin en eind weg, leeg wordt `meeting` | "Intake bakkerij" → `report-intake-bakkerij.md` |
| `sessionPrompt` | `The report from the meeting "<titel>" (<datum>) is attached. What are the most important next steps, and what should I pick up first?`, datum uit `formatDateTime` | "Tue 28 Oct 09:00" |

### 9.4 Capabilities en gegevens

| Wat | Waarde |
|---|---|
| Capability | `recordings: boolean` in `Capabilities` (`app/backend/types.ts`). Live `false` in `app/backend/live/index.ts`, demo `false` in `CAPABILITIES` van `app/backend/demo/index.ts` |
| Waar gelezen | `useRecordings`, `useRecording`, `RecordingList`, `RecordingDetail`. Nergens anders |
| `keys.recordings(projectId)` | `["recordings", <id>]` of `["recordings", "all"]` |
| `keys.allRecordings` | `["recordings"]`: het begin van alle lijsten, om ze samen ongeldig te maken |
| `keys.recording(id)` | `["recording", <id>]`; valt niet onder `allRecordings` |
| Op het apparaat | Niets. Alleen de demo schrijft naar `localStorage` |

### 9.5 De demo

De demo-backend heeft de vier methoden volledig, maar haar capability staat uit (`A69`), dus de app vraagt niets. Anders
dan de regel van §7.2 geven `list` en `get` in de demo ook dan de voorbeelden terug: het slot zit alleen in de app
(`enabled` op de queries en de controle in de schermen). Vijf voorbeelden uit `createExtrasSeed`, met tijden ten
opzichte van nu:

| id | Titel | Project | Wanneer | Deelnemers | Status | Nagekeken | Duur (s) | Regels |
|---|---|---|---|---|---|---|---|---|
| `rec-maandag` | "Teamoverleg maandag" | – | 40 min geleden | 3 | `processing`, geen verslag | nee | 1960 | 20 |
| `rec-tegelhandel` | "Prijsoverleg met een tegelhandel" | `p-offertes` | 1 dag en 2 uur | 3 | `ready` | nee | 2835 | 22 |
| `rec-schermen` | "Gesprek met de ontwerper over de eerste schermen" | `p-werkplek` | 4 dagen en 3 uur | 2 | `ready` | ja | 1730 | 21 |
| `rec-bakkerij` | "Intake bakkerij" | `p-offertes` | 6 dagen en 5 uur | 2 | `ready` | ja | 2465 | 24 |
| `rec-webinar` | "Brainstorm webinar november" | `p-marketing` | 9 dagen en 1 uur | 3 | `ready` | ja | 3330 | 20 |

- Alle vijf zijn `private`. Er is geen voorbeeld met `failed`. Sprekers zijn rollen; de gebruiker heet "Jij".
- `transcript()` rekent de tijdstippen uit: begin op seconde 4, elke regel duurt `max(6, round(woorden / 2.4)) + 2`
  seconden. Het transcript bevat alleen de eerste minuten; `recording()` houdt de duur minstens 20 seconden na de
  laatste regel.
- De verslagen zijn Nederlandse Markdown met koppen als "Samenvatting", "Afspraken" en "Actiepunten". Dat is
  voorbeeldtekst en geen vastgelegde vorm (`OV-07`).
- `reset()` wist de sleutel en zet de voorbeelden terug.

### 9.6 Gaten in de app

Alle gaten zitten achter het slot. De gevolgen voor de gebruiker staan in spec §11 en §12.

| Gat | Plek |
|---|---|
| Geen knop om een mislukte verwerking opnieuw te proberen; `startReason` zegt dan "Wait for the report to be ready" | `rec/recording-detail-page.tsx` (`BG-04`) |
| `startReason` kijkt naar het verslag en niet naar de toestand: met een verslag start een sessie ook tijdens verwerken of na mislukken, terwijl "Report" het verslag niet toont | idem (RG-17) |
| Een klare opname zonder verslag is "To review" in `recordingState` en mislukt in "Report" | `rec/model.ts` tegen het detail (`BG-06`) |
| `isError` wordt gelezen vóór de gegevens, dus een mislukte verversing vervangt de inhoud | lijst en detail (RG-14) |
| `RecordingList` kijkt niet of de projecten geladen zijn: `names` is dan leeg en elke opname heet "No project". Het kijkt ook niet naar `archivedAt` | `rec/recording-list.tsx` (RG-18, RG-19) |
| `formatWhen` en `formatDateTime` geven nooit een jaartal; `relativeTime` in hetzelfde bestand wel | `app/lib/format.ts` (`BG-13`) |
| My agent staat niet in `choices`, maar heeft het tabblad wel | detail en `projectTabAvailable` (`BG-05`) |
| De balk van 52px boven het detail is leeg: `PageHeader` vult hem alleen met `crumbs` of een titel die tekst is, en hier is de titel een element. Het kruimelpad staat als `eyebrow` boven de titel, in hoofdletters (afgeleid) | `rec/recording-detail-page.tsx`, `app/components/top-bar.tsx` |
| De `h1` van het detail is niet `PageTitle`: `RecordingTitle` gebruikt `text-3xl` en `sm:text-4xl`, die in `app/styles.css` allebei 30 px zijn (dezelfde maat), maar met gewicht 600 in plaats van 500 en regelhoogte 1,25 in plaats van 38 px | `RecordingTitle` |
| `visibility` wordt nergens getoond of gebruikt; van `participants` alleen het aantal | `rec/` (`OV-09`, `BG-08`) |

## 10. Schakelaars en koppelpunten

- **Eén schakelaar, alleen in de code**: `capabilities.recordings`. Geen omgevingsvariabele, geen instelling van de
  build, geen adresparameter van de demo en geen vlag in het featureregister. Opnames horen niet bij de vier
  releasevlaggen ([releaseschakelaars](../releaseschakelaars/spec.md)); die zetten hier niets aan of uit.
- `?demo=leeg` geeft een demo zonder voorbeelden; het slot blijft.
- **Hooks**: de proxy hangt via de hooks van LiteLLM aan de server (`createServerHooks` in
  `litellm/src/server-hooks.ts`). Voor opnames zijn er geen eigen hooks.
- **[VOORSTEL]** README ("Volgende stappen" 5) en referentie §6.D willen een eigen vlag in een eigen register. Die is er
  niet (`K8`, `OV-03`).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Wat afviel | Bron |
|---|---|---|---|
| Het scherm blijft zichtbaar, met een slot en één zin | Een functie die er niet is, blijft vindbaar, zegt waarom en wie het verandert | Verbergen, of een lege lijst die op "nog geen vergaderingen" lijkt | `V2-6`, DESIGN `P4`; opmerking bij `RecordingsLocked` |
| Eén regel in plaats van titel en uitleg | DESIGN `P2` | De twee zinnen van de eerste versie (`ontbrekende-server-routes.md`) | opmerking bij `recordings.locked` |
| Neutrale inkt, niet rood | Op slot is geen fout | – | DESIGN `C5` |
| De demo ook op slot | De demo toonde iets wat de echte app niet heeft | Opnames aan in de demo, zoals tot fase 7 | `A69` (werklijst van fase 7); `CAPABILITIES` in `app/backend/demo/index.ts` |
| De voorbeelden en de schermcode laten staan | Reden niet vastgelegd; de tests draaien erop | – | `code` |
| Een vaste `false` in de live-backend, zonder vraag aan de server | Er is nog geen route om naar te vragen | Een vraag zoals bij routines en Vandaag; die hoort bij het voorstel voor de routes | opmerking in `app/backend/live/index.ts` |
| De live-backend gooit de slotzin en niet de algemene zin | De slotzin zegt aan wie de gebruiker het vraagt | "This is not available in this version of Bonzai yet." | opmerking in `app/backend/live/extras.ts` |
| Slot vóór laden en fouten, query uit | Zonder functie weet de app niet of een opname bestaat | Vragen en de fout tonen | test "locks the detail too, without asking the backend" |
| Eén `RecordingList` voor de pagina en het tabblad | Afgeleid: zelfde standen en zelfde slot op beide plekken | Twee lijsten | `code` |
| Een `key` per opname | Van de ene naar de andere begint weer op "Report" | Het tabblad onthouden | opmerking in `RecordingDetailPage` |
| "Review again" op de plek van "Mark as reviewed" | Niets verschuift na de klik | De knop weghalen | opmerking in het detail; test |
| "Undo" in plaats van een bevestiging | DESIGN `P8` | Een venster dat om bevestiging vraagt | opmerking bij `RecordingDetailPage` |
| Een gearchiveerd project bij naam | Anders staat er ten onrechte "No project" | "No project" | opmerking en test |
| Het verslag als bestand en niet in het bericht | De sessie opent met een korte vraag en het verslag ernaast (`P11`) | Het verslag in de tekst van het bericht | opmerking in `startSession` |
| `sendFirstMessage` en niet `startSession` uit hetzelfde bestand | Afgeleid: de sessie krijgt een eigen titel, en `startSession` geeft er geen mee | – | `code` |
| Steeds opnieuw vragen, en geen berichten van de server | Er is geen server die berichten kan sturen; het voorstel laat beide open | – | `ontbrekende-server-routes.md` |
| Het verslag opschonen | Het komt van de server | – | opmerking in het detail |
| Transcriptie via LiteLLM | De eigenaar koos dat `E4` ook hier geldt | Een aparte transcriptiedienst met sprekerherkenning | `O2` |
| "Ik en de anderen" uit aparte sporen | Whisper herkent geen sprekers | Sprekerherkenning; vraagt een ander model of een aparte stap | `O2` |
| Eén woord "Meeting", adres `opnames`, code `recording` | Eén Engels woord per zaak in de app; code en adressen houden hun naam | "Gesprek", dat ook een sessie was | `V3-2`, `P47`, `P51` |

## 12. Verschillen tussen documentatie en code

| # | Documentatie zegt | Code doet |
|---|---|---|
| V1 | `ontbrekende-server-routes.md`: adressen `#/gesprekken` en Nederlandse slotzinnen met uitleg | `#/opnames` en één Engelse zin |
| V2 | `ui-v2.md`, `live-doet-niet-alsof`, `transcriptie-via-litellm`, het begrip opname, `apps/bonzaiwork/README.md`, `release-notes.md` en `ontbrekende-server-routes.md` ("Demo: alles werkt met voorbeelddata"): de demo heeft opnames of voorbeelden | De voorbeelden bestaan, maar de demo staat op slot |
| V3 | `apps/bonzaiwork/README.md`: "Een gesprek is een opgenomen overleg"; elders in hetzelfde bestand "Opnames" | "Meeting" in de app |
| V4 | `frontend-contract.md`: buiten scope, geen knop in de composer | De schermen zijn er; de composer heeft een uitgeschakelde microfoon voor dicteren |
| V5 | Referentie §6.D2: stukken tekst met `start` en `end` | `TranscriptLine` heeft alleen `at` |
| V6 | Referentie §6.D3: Markdown in `/meetings/` | Er is geen bestand; de schermen verwachten een backend die opnames geeft |
| V7 | Opmerking in `rec/recording-detail-page.tsx`: "on the list's rhythm" | 15 seconden tegen 30 |
| V8 | Opmerkingen in `rec/`, `recordings-tab.tsx` en `types.ts`: "Opnames", "Gesprekken", "Verslag", "Te controleren" | De teksten zijn Engels |
| V9 | Opmerking in `app/backend/demo/extras.ts`: "fictional people and companies" | De voorbeelden gebruiken rollen, geen namen |
| V10 | Opmerkingen verwijzen naar "spec §10.4" en "decision 7" | Die nummers horen niet bij deze specificatie (spec §10 zijn hier de succescriteria) |
| V11 | Opmerking bij `RecordingDetailPage`: een sessie met het verslag "as its first message" | Het eerste bericht is een vaste korte vraag; het verslag gaat mee als bestand (`startSession`, FR-041, FR-042) |

Hoe de bronnen elkaar tegenspreken en welke geldt, staat in spec §13.

## 13. Tests en metingen

De tests zijn voor deze specificatie gelezen en **niet opnieuw gedraaid**. De app is niet gestart.

| Bestand | Bewijst |
|---|---|
| `rec/model.test.ts` | De toestand (verwerken wint van nagekeken), tellen, sorteren zonder de invoer te wijzigen, "To review", groepen (Nederlandse volgorde, zonder project achteraan, verdwenen project onder "No project"), `formatClock`, `formatRecordingLength` |
| `rec/recordings.test.tsx` | Met de demo-backend en `recordings: true`: vijf rijen met link en toestand; in `p-offertes` twee rijen en geen "By project"; verslag, nakijkknop en startknop; "Review again" op zijn plek; bij een gearchiveerd project de juiste reden onder de startknop; bij de opname die verwerkt wordt (zonder verslag en zonder project) geen nakijkknop, de startknop uit en de verwerkingsmelding; geen dubbel woord in de titel. Met `recordings: false`: het slot in lijst en detail, waarbij `get` faalt als iemand hem aanroept |
| `app/backend/demo/extras.test.ts` | Volgorde, per project, geen transcript in de lijst; 20 tot 40 regels met oplopende tijden; nakijken blijft na herladen; `not_ready`; koppelen, loskoppelen en een onbekend project; `not_found`; `?demo=leeg`; een verwijderd project laat opnames los |
| `app/backend/live/extras.test.ts` | Lege lijst; `get`, `setReviewed` en `assign` geven `unsupported`; `get` met de slotzin |
| `app/backend/demo/index.test.ts` | "de demo volgt de echte app (A68, A69)": `recordings`, `members` en `sharing` staan uit |
| `app/lib/router.test.ts` | De drie adressen, heen en terug, met codering |
| `app/features/onboarding/gate.test.ts` | Wanneer `needsFirstStart` waar is (US-1 scenario 7): zonder My agent, zonder ander project, zonder breinen op de server, en niet zolang een lijst onbekend is |
| `litellm/test/proxy.test.ts` | Een fout 500 van `audio/transcriptions` komt door zonder key; een onbekend eindpunt en een verkeerd token worden geweigerd |

Draaien: `pnpm --filter @bonzaiwork/app test` voor de app (alleen de tests in `rec/`: `pnpm --filter @bonzaiwork/app
exec vitest run src/features/recordings`), en `bun test` in `packages/bonzaiwork-litellm`.

**Niet getoetst**

- in het scherm: de klik op nakijken, "Undo", koppelen, het werkelijk starten van een sessie met bijlage, "By project",
  de toestand `failed`, de foutstanden en het verversen na 15 en 30 seconden;
- de reden onder de startknop bij een opname met verslag maar zonder project, key of model. De test "cannot start a
  session from a recording without a project" gebruikt een opname zonder verslag, en dan wint de reden over het verslag;
- het label "<naam> (archived)" in de keuzelijst, en de code `workspace_not_found` (alleen dat er een `BackendError`
  komt);
- de rij en de teller in de zijbalk, de actie in het palet en het tabblad in de projectpagina;
- `reportFile` en `sessionPrompt`;
- dat `#/gesprekken` niet meer bestaat;
- een geslaagde transcriptie, een verzoek met multipart, en een echt Whisper-model. De test van de proxy stuurt de tekst
  `audio` als `application/json`;
- schermlezers, smalle schermen en leesbaarheid van het slot voor een gebruiker.

De schermafbeeldingen `docs/bonzaiwork/screenshots/ui-v2/09-gesprekken.png` en `10-gesprek-detail.png` tonen de oude
stand van v2.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

Alleen van dit onderwerp:

| Bestand | Wat |
|---|---|
| `rec/model.ts` | `recordingState`, `needsReview`, `countToReview`, `filterRecordings`, `groupByProject`, `formatClock`, `formatRecordingLength`, `useRecordingsToReview` |
| `rec/recording-list.tsx` | `RecordingList`, `RecordingRow`, `RecordingStatusChip`, `recordingMeta`, `RecordingsLocked` |
| `rec/recordings-page.tsx` | `RecordingsPage`, `#/opnames` |
| `rec/recording-detail-page.tsx` | `RecordingDetailPage` met acties, tabbladen en verversen |
| `rec/model.test.ts`, `rec/recordings.test.tsx` | Tests (§13) |
| `app/features/project/recordings-tab.tsx` | `RecordingsTab` |

Gedeeld met andere onderwerpen, met het deel over opnames:

| Bestand | Wat |
|---|---|
| `app/backend/types.ts` | `Recording`, `RecordingDetail`, `RecordingStatus`, `TranscriptLine`, `Capabilities.recordings`, `Backend.recordings` |
| `app/backend/queries.ts` | `useRecordings`, `useRecording`, `keys`, `projectHasKey` |
| `app/backend/errors.ts`, `backend/context.tsx` | `serverError(code, status)`: een `BackendError` met de zin uit `copy/server.ts`, voor de fouten van de demo-backend; `useBackend` |
| `app/backend/models.ts` | `startModel`; zie [modellen](../modellen/spec.md) |
| `app/backend/live/extras.ts`, `live/extras.test.ts`, `live/index.ts` | Leeg of `unsupported`; de capability uit |
| `app/backend/demo/extras.ts`, `demo/extras.test.ts`, `demo/index.ts`, `demo/index.test.ts` | Voorbeelden, opslag en gedrag van de demo; de capability uit; `forget` bij een verwijderd project |
| `app/lib/router.ts`, `lib/router.test.ts` | Adressen, `PROJECT_TABS` |
| `app/lib/format.ts`, `lib/markdown.ts`, `lib/errors.ts`, `lib/storage.ts` | Datums en duur, opschonen, foutzinnen, `localStorage` |
| `app/app.tsx`, `app/main.tsx` | Laden van de pagina's, `needsOnboarding`; standaarden van de queries |
| `app/features/onboarding/gate.ts`, `gate.test.ts` | `needsFirstStart`; zie [onboarding](../onboarding/spec.md) |
| `app/features/shell/sidebar.tsx`, `command-palette.tsx`, `ui-store.ts` | Rij met teller, actie, `rememberProject` |
| `app/features/project/project-page.tsx`, `frame.tsx` | Het tabblad in de projectpagina, `projectTabAvailable`, `PROJECT_COLUMN` |
| `app/features/chat/first-message.ts` | `sendFirstMessage` |
| `app/components/top-bar.tsx`, `components/prose-html.tsx`, `components/ui/` (`chip`, `misc`, `tabs`, `select`, `button`, `toast`, `failure`) | Bouwstenen; zie [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| `app/copy/global.ts` (`recordings`, `recording`), `copy/shell.ts`, `copy/project.ts`, `copy/server.ts`, `copy.ts` | De teksten |
| `litellm/src/proxy.ts`, `src/server-hooks.ts`, `src/keys.ts`, `test/proxy.test.ts` | `FORWARDED_PATH`, de routes van de proxy, de keuze van de key |
| `policy/index.ts` | `LOCAL_ROUTE_PREFIX` |

Er zijn geen scripts en geen sjablonen voor dit onderwerp. Het sjabloon `_system/templates/Meeting.md` en de werkwijze
`HARNESS/vault/capture.md` van My agent (beide onder `packages/bonzaiwork-brains/templates/personal-brain/`) maken een
notitie van een transcript, los van deze schermen ([my-agent](../my-agent/spec.md)). Hun regels: citeer het transcript
bij elke bewering, met spreker en tijdstip; `agent_verified_on` na de controle door de AI, `user_verified_on` alleen
door de gebruiker; en verwijder het transcript of de opname niet zolang dat laatste veld leeg is (`K13`).

### 14.2 Van eis naar code en test

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 (zijbalk) | `sidebar.tsx`, `copy/shell.ts` | geen |
| FR-002 (palet) | `command-palette.tsx` (`go-recordings`) | geen |
| FR-003, FR-004 (tabblad, adressen) | `router.ts`, `frame.tsx`, `project-page.tsx`, `recordings-tab.tsx` | `router.test.ts`; het tabblad en `#/gesprekken` zonder test |
| FR-005 tot en met FR-007 (slot) | `RecordingsLocked`, `RecordingList`, `RecordingDetail`, `useRecordings`, `useRecording`; `live/index.ts`, `demo/index.ts` | `recordings.test.tsx`, `demo/index.test.ts` |
| FR-008 (de echte backend) | `live/extras.ts` | `live/extras.test.ts` |
| FR-009 tot en met FR-012 (lijst en rij) | `RecordingList`, `RecordingRow`, `recordingMeta`, `filterRecordings`, `formatRecordingLength`, `format.ts` | `recordings.test.tsx`, `model.test.ts`; het moment (FR-012) geen |
| FR-013 tot en met FR-015 (filters en groepen) | `RecordingList`, `filterRecordings`, `groupByProject` | `model.test.ts`; "By project" ontbreekt in een project: `recordings.test.tsx` |
| FR-016 (standen) | `RecordingList`, `LoadingRows` | geen |
| FR-017, FR-018 (teller, verversen) | `countToReview`, `useRecordingsToReview`, `useRecordings` | tellen in `model.test.ts`; verversen geen |
| FR-019, FR-020 (toestand) | `recordingState`, `RecordingStatusChip` | `model.test.ts`, `recordings.test.tsx` |
| FR-021 tot en met FR-024 (kop en verslag) | `Breadcrumb`, `RecordingTitle`, `PageHeader`, `RecordingDetail`, `ReportNotice`, `renderMarkdown`, `ProseHtml` | `recordings.test.tsx` (verslag, verwerken); mislukt en links geen |
| FR-025 (transcript) | `Transcript`, `ReportNotice`, `formatClock` | `model.test.ts` (tijdstip); het tabblad geen |
| FR-026, FR-027 (verversen, fouten) | `PROCESSING_POLL_MS`, `RecordingDetail` | geen |
| FR-028 tot en met FR-030 (nakijken) | `setReviewed` en `applied` in `RecordingDetail` | `recordings.test.tsx` (plek van de knop); de klik geen |
| FR-031 (niet klaar) | `demo/extras.ts` (`setReviewed`) | `demo/extras.test.ts` |
| FR-032 tot en met FR-035 (koppelen) | `assign`, `choices`, `projectItems` in `RecordingDetail` | `demo/extras.test.ts`; bij een gearchiveerd project alleen de reden, in `recordings.test.tsx`; het label en de keuze in het scherm geen |
| FR-036, FR-037 (startknop) | `startReason`, `projectHasKey`, `startModel` | `recordings.test.tsx` (verwerken, gearchiveerd); alleen geen project, geen key en geen model geen |
| FR-038 tot en met FR-045 (sessie starten) | `startSession` in `RecordingDetail`, `sessionTitle`, `sessionPrompt`, `reportFile`, `first-message.ts` | `recordings.test.tsx` (titel, en dat de knop aan staat bij een niet nagekeken verslag); verder geen |
| FR-046 tot en met FR-050 (contract en demo) | `types.ts`, `demo/extras.ts`, `demo/index.ts` (`projects.remove`) | `demo/extras.test.ts` |
| FR-051, FR-052 (proxy) | `litellm/src/proxy.ts` (`FORWARDED_PATH`, `sanitizedFailure`) | `proxy.test.ts` (alleen de fout) |
| FR-053 tot en met FR-065 **[VOORSTEL]** | niet gebouwd; §7.4, §7.5 en §7.7 | geen |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

**Wat eerst moet bestaan**

- [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de backend-interface, capabilities, `BackendError`
  en de demo;
- [app-shell](../app-shell/spec.md) en [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): adressen,
  zijbalk, palet, paginakop, de storing bovenin en de teksten;
- [projecten](../projecten/spec.md): de projectpagina en archiveren;
- voor het starten van een sessie: [sessies](../sessies/spec.md), [chat](../chat/spec.md),
  [modellen](../modellen/spec.md) en [litellm-en-keys](../litellm-en-keys/spec.md).

**Volgorde voor dezelfde stand als nu**

1. De typen, de capability en de vier methoden; de live-backend met een lege lijst en `unsupported`.
2. De ingangen en het slot, met de tests die bewijzen dat de backend niets gevraagd wordt. Dit is alles wat een
   gebruiker van de eerste release ziet.
3. Alleen als de schermen achter het slot meegaan: `model.ts` met tests, de demo-backend met voorbeelden, de lijst, het
   detail, en als laatste het starten van een sessie.

De eigenaar kan bij een herbouw besluiten stap 3 uit te stellen tot er een server is: geen gebruiker merkt het verschil
(`BG-03`, `OV-01`, `OV-11`).

**Volgorde voor het vervolg [VOORSTEL]**

1. Eerst beslissen: opslag (`OV-02`), schakelaar (`OV-03`), model en key zonder project (`OV-04`), verslag (`OV-07`) en
   privacy (`OV-08`). Zonder die vijf ligt het contract niet vast.
2. De server: opslag en de routes van §7.4, met een teken waaraan de app ziet dat opnames er zijn.
3. De live-backend op die routes, en de capability uit dat teken. De gaten van §9.6 oplossen vóór het slot eraf gaat.
4. Uploaden en verwerken, met opnieuw proberen. Pas daarna opnemen, en als laatste systeemgeluid per platform.
5. De AI: hulpmiddelen en skill, als `OV-02` ze niet overbodig maakt.

**Valkuilen**

- **De demo die meer kan dan de echte app.** De eerste demo zette opnames, leden en delen met het team aan. Reviewers
  beoordeelden daardoor deels iets wat er niet was (bij delen met het team; werklijst van fase 7). Een nieuwe functie
  krijgt in de demo hetzelfde slot, tot de server haar kent (`A69`).
- **Eén woord voor twee dingen.** "Gesprek" was een sessie én een opname. In de code botst `Meeting` (agenda) nog met
  "Meeting" (de tekst voor een opname).
- **De slotzin en de fout van de live-backend** zijn dezelfde tekst uit dezelfde bron. Houd dat zo.
- **De hooks vóór het slot.** In het detail staan de hooks boven de controle op de capability, omdat React dat vraagt.
  De query moet daarom zelf uit staan (`enabled`); alleen het scherm op slot zetten is niet genoeg.
- **Het transcript kwijtraken.** `setReviewed` en `assign` geven een opname zonder transcript terug. Vervang het detail
  er niet mee, maar voeg samen.
- **De sleutel `["recording", id]`** valt niet onder `["recordings"]`. Wie alleen de lijsten ongeldig maakt, laat het
  detail oud.
- **Een titel met een woord ervoor.** `sessionTitle` zet geen "Meeting:" voor een titel die al met zo'n woord begint. De
  regel ontstond toen het voorvoegsel "Gesprek:" was, daarna "Opname:". Bij de overgang naar het Engels kwamen `meeting`
  en `recording` erbij en bleef `opname` staan (geschiedenis van `app/copy/global.ts`). Een titel die met "Gesprek"
  begint, krijgt nu dus wel "Meeting:" ervoor.
- **Een transcriptie zonder project** heeft bij één key per project geen key en krijgt 401 `litellm_key_missing`.
- **Een bewaartermijn of verwijderen.** De sjablonen van My agent verbieden ruw bewijs weg te gooien zolang de gebruiker
  de notitie niet controleerde. Wie opnames automatisch opruimt, moet daar eerst over beslissen (`K13`, `OV-08`).
- **De proxy is niet voor de schermen.** Ze hebben het lokale token niet. Het onderdeel dat uitschrijft, hoort in de
  server.

**Wat de tests als aanvaller bewaken**

- `get` mag op slot niet aangeroepen worden: de test laat hem falen ("locks the detail too, without asking the
  backend").
- De live-backend mag niet doen alsof ("has no recordings and no team, and says so instead of pretending").
- LiteLLM antwoordt met een fout waar de key in staat; die mag er niet uitkomen ("LiteLLM errors reach the engine
  without the key").
- Een opname die verwerkt wordt en toch `reviewed: true` heeft, telt niet als nagekeken.

**Wat je niet overneemt**

- de opmerkingen met Nederlandse labels, "spec §10.4" en "on the list's rhythm" (§12);
- `visibility` op een opname, zolang `OV-09` open is: niets gebruikt het;
- `v1` in de naam van de demo-sleutel naast `version: 2`;
- de tekst "Record the meeting again" zolang opnemen niet bestaat (`BG-04`);
- `audio/translations` in de proxy, als er geen gebruik voor komt.

## 16. Open werk

| Wat | Verwijzing |
|---|---|
| Beslissen of "Meetings" in de eerste release zichtbaar blijft | `OV-01`, `BG-01` |
| De slotzin: de beheerder kan de functie niet aanzetten en weet niet wanneer ze komt | `BG-02` |
| Opslag, schakelaar, model en key, vorm van het verslag, privacy | `OV-02`, `OV-03`, `OV-04`, `OV-07`, `OV-08` |
| Sprekers en bestanden met één spoor; lokaal uitschrijven | `OV-05`, `OV-06`, `K3`, `K6` |
| Een maat en een toets voor het uitschrijven van Nederlands | `OV-15`, FR-061 |
| Routes, methoden voor uploaden en opnieuw proberen, en het teken voor de capability bouwen | §7.4, FR-055 tot en met FR-065 |
| De gaten achter het slot oplossen | §9.6, `BG-04` tot en met `BG-13` |
| Ontbrekende tests van §13 schrijven, vóór het slot eraf gaat | `SC-02` |
| Transcriptie via de proxy meten met een echt model en een groot bestand | `SC-04`, `OV-12` |
| Verwijderen, hernoemen, het verslag verbeteren | `OV-13` |
| Opname als bron bij een antwoord | `OV-14` |
| De documenten uit §12 bijwerken; de opmerkingen in de code bij een volgende wijziging | V1 tot en met V6; V7 tot en met V11 |
