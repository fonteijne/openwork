# Voor jou: plan zoals gebouwd

Hoe de pagina Voor jou ("For you") en de dienst erachter gebouwd zijn. Wat ze doen en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. De onderdelen van de agent staan uit tot de gebruiker ze aanzet; alles van het team staat achter `bonzaiworkTeamKnowledge` (standaard uit) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) (T1 tot en met T11), [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) en [de stand ervan](../../ui-ux-overhaul-stand.md) (ouder), [`frontend-contract.md`](../../frontend-contract.md) |
| **Architectuur in de kennisbank** | [`architectuur/persoonlijke-agent.md`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md) (concept), [`architectuur/server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`architectuur/ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `today/` | `packages/bonzaiwork-today/src/` |
  | `today-test/` | `packages/bonzaiwork-today/test/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `brains/` | `packages/bonzaiwork-brains/` |
  | `app/` | `apps/bonzaiwork/src/` |
  | `<state>` | de map met de toestand van BonzaiWork (§5) |

- In de code en in de teksten van de server heet de pagina nog "Vandaag", de sectie "Waiting for you" nog "Voor jou" of
  "Wacht op jou", en My agent nog "Mijn agent" of "het persoonlijke brein". De map van de code heet daarom `home` (de
  pagina) en `today` (de onderdelen van de agent).
- In de engine heet een hulpmiddel met de naam van zijn MCP-server ervoor: `bericht_melden` is `vandaag_bericht_melden`.
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst. "Op een
  kopie nagebootst" betekent: uitgevoerd op een kopie buiten de repository, zonder dat er een test van is.
- "Reden niet vastgelegd" betekent: de keuze staat in de code, maar geen document of opmerking legt haar uit.

## 1. Samenvatting

- **De pagina** voegt twee bronnen samen: wat op de gebruiker wacht (`attention.list`, een verzameling die de client zelf
  uit de engine, de routines en de breinen samenstelt) en de dag van de agent (`GET /bonzaiwork/today`).
- **De dag van de agent** komt van het pakket `@bonzaiwork/today`. Bij elke aanvraag leest het alle taken opnieuw uit de
  Markdown-bestanden, kiest het met een vaste rangorde één taak, en voegt het toe wat in `today.json` staat.
- **De AI vult, de gebruiker beslist.** De rondes schrijven kaarten, een dagplan en een eerste stap via hulpmiddelen.
  Alleen een route die de app na een klik aanroept, verstuurt een mail of maakt van een belofte een taak.
- **Eén bron voor de regels.** Rangorde, groepen en leesfuncties staan in `@bonzaiwork/today/model`, zonder Node. Server,
  app en demo gebruiken dezelfde functies.
- **Eén focaal element.** `HomePage` rekent uit welk onderdeel de gevulde knop krijgt. Toetsen horen bij de kaart met
  focus, nooit bij het venster.
- **De rondes, de MCP-server en Microsoft 365** zitten in hetzelfde pakket, maar staan in
  [agent-rondes](../agent-rondes/spec.md). De index en de notatie van taken staan in [taken](../taken/spec.md).

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De dienst draait in het proces van de lokale server; tests van het pakket draaien met Bun |
| App | React met Vite, TanStack Query 5, Zustand en Base UI, in Electron. Pictogrammen uit `lucide-react` |
| Afhankelijkheden van de dienst | Alleen `@bonzaiwork/policy` (grens van een taak en controles van het delen). Breinen en routines worden aangereikt, niet geïmporteerd |
| Opslag | Eén JSON-bestand voor de toestand, Markdown in My agent voor taken en gedachten, `localStorage` voor wat per apparaat geldt |
| Engine | OpenCode v2. De pagina leest er toestemmingen, vragen, sessies en standen; de dienst zelf vraagt de engine alleen iets voor de rondes |
| Tijd | "Vandaag" is de lokale datum van de computer waarop de server draait (`localDate`, `today/rank.ts`) |
| Bundel | `hooks/` wordt met `bun build` één bestand, `dist/server-hooks.js`, dat de app meeneemt |
| Testen | `bun test` in het pakket, Vitest in de app, een stap in het e2e-script van de breinen |
| Platformen | macOS, Windows, Linux. Windows, een echt Microsoft 365-account en een echt model zijn niet gemeten (`persoonlijke-agent-plan.md` §9) |

## 3. Toets aan de harde eisen

Uit [`harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md) en
[`gouden-regel.md`](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Voldoet | Hoe, of welke afwijking |
|---|---|---|
| `E1` zelfstandige app | deels | De pagina heeft niets extra's nodig. Mail en agenda wel: de standaardopdracht is `npx -y @softeria/ms-365-mcp-server`. Die vraagt een Node-installatie op de computer en haalt een pakket op. Reden niet vastgelegd |
| `E2` eigen UI | ja | Alles staat in `apps/bonzaiwork`; geen import uit `apps/app` |
| `E3` upstream mergebaar | ja | Het pakket raakt geen upstream-bestand. Het haakt aan via het ene bestand dat de server laadt, zie [upstream-fork](../upstream-fork/spec.md) |
| `E4` LiteLLM als enige provider | ja | De dienst roept zelf geen model aan. Sessies die de pagina start, lopen via het gewone model van het project |
| `E5` keys in de keychain | ja | De dienst kent geen key. `today.json` bevat er geen |
| `E6` geen OpenWork-cloud | ja | Mail en agenda lopen via een koppeling die de gebruiker instelt, standaard een lokaal gestarte server (`T8`). `isMcpUrl` laat elk `http(s)`-adres toe en controleert niet of het lokaal is (NFR-01) |
| `E7` geen code uit `/ee` | ja | Geen import gevonden |
| Gouden regel: importeren, niet aanpassen | ja | Alles staat in `apps/bonzaiwork` en `packages/bonzaiwork-*`. Dit onderwerp wijzigt geen upstream-bestand en voegt geen aanhaakpunt toe (§10.3) |
| `AGENTS.md`: zichtbaar gedrag achter een vlag uit het register | nee | De agent heeft een eigen instelling en `BONZAIWORK_TODAY` (K17). Reden niet vastgelegd |

## 4. Architectuur

```
 Rondes van de agent (AI)            De gebruiker
        │ hulpmiddelen                    │ klik of toets
        ▼                                 ▼
 MCP-server "vandaag"            app/features/home, app/features/today
 today/mcp.ts                             │
        │                        app/backend/queries.ts  (ophalen, bewaren in het geheugen)
        │                          │                         │
        │                 attention.list                 backend.today
        │                 app/backend/live/index.ts      app/backend/live/today.ts
        │                   │      │       │                 │
        │                engine  routines  breinen           ▼
        │                                         routes /bonzaiwork/today (today/hooks.ts)
        │                                                    │
        └──────────────────────►  dienst today/service.ts  ◄─┘
                                   │        │        │
                       today/store.ts   today/scan.ts   today/connectors.ts
                       <state>/today.json   Markdown in      Microsoft 365
                                            My agent en
                                            gedeelde lagen
```

| Onderdeel | Verantwoordelijk voor | Bestand |
|---|---|---|
| `createCombinedHooks` | maakt de dienst, geeft breinen en routines door, start alle pakketten naast elkaar | `hooks/src/server-hooks.ts` |
| `createTodayHooks` | routes, toegang, foutvorm, start en stop, bijhouden van MCP-server en rondes | `today/hooks.ts` |
| `createTodayService` | alles wat de dag samenstelt en verandert | `today/service.ts` |
| `TodayStore` | `today.json`: lezen, schrijven, samenvoegen en opruimen van kaarten | `today/store.ts` |
| `rankTodos`, `pickStart`, `upcomingRows`, `visibleItems` | de zuivere keuzes | `today/rank.ts` |
| `readView`, `readTodo`, `readSettings` … | JSON teruglezen in server en app; wat niet past valt weg | `today/read.ts` |
| `todayAccess` | wat de breinen aan de dienst geven | `brains/src/server-hooks.ts` |
| `attentionOf`, `attentionList` | wat er wacht, per project en samen | `app/backend/live/index.ts` |
| `useForYouItems`, `useVisibleAttention` | de lijst die pagina, sectiekop en zijbalk delen | `app/features/home/visible.ts` |
| `HomePage` | volgorde, focaal element, kolommen, foutregel | `app/features/home/home-page.tsx` |
| `cardKeys`, `focusCard` | toetsen op kaarten | `app/lib/card-keys.ts` |

**Wie roept wie aan.** De app praat alleen met de lokale server. De dienst roept de breinen aan voor de lijst van breinen en
projecten, voor de naam van de gebruiker, en na elke wijziging in My agent (`changed`), zodat die in de geschiedenis komt.
De breinen roepen de dienst nooit aan. De wachtlijst (`attention.list`) is géén route: de client stelt haar samen.

```mermaid
sequenceDiagram
  participant R as Ronde (AI)
  participant D as Dienst
  participant A as App
  participant G as Gebruiker
  participant M as Microsoft 365
  R->>D: bericht_melden (id, titel, van, waarom, concept)
  D->>D: kaart "mail:<id>" in today.json
  A->>D: GET /bonzaiwork/today (elke 15 s)
  D-->>A: items met de kaart
  A-->>G: mailkaart, dicht
  G->>A: "Review reply", tekst aanpassen, "Send"
  A->>D: POST /items/send (key, text)
  D->>M: reply-mail-message
  M-->>D: gelukt
  D->>D: kaart weg, sleutel onthouden, regel in sent
  D-->>A: ok
  A-->>G: "Sent"
```

## 5. Opslag en schijfindeling

`<state>` is `BONZAIWORK_STATE_DIR`, anders `~/.bonzaiwork`. De desktop-app zet hem op `<userData>/bonzaiwork`.

```
<state>/today.json                       toestand van de agent (instellingen, kaarten, focus, plan …)
<My agent>/inbox.md                      geparkeerde gedachten
<My agent>/taken.md                      eigen taken zonder project
<My agent>/10 Projects/<map>/taken.md    eigen taken van een project
```

### 5.1 `today.json`

Eigenaar: `TodayStore` (`today/store.ts`). Tijden zijn milliseconden sinds 1970, datums zijn `JJJJ-MM-DD` in lokale tijd.

| Veld | Type | Betekenis |
|---|---|---|
| `version` | `1` | wordt geschreven, nooit gelezen |
| `settings` | `TodaySettings` | §10.1 |
| `items` | `DayItem[]` | kaarten die de AI meldde |
| `dismissed` | `{ [sleutel]: tijd }` | afgehandeld of weggehaald |
| `later` | `{ [sleutel]: tijd tot }` | uitgesteld |
| `seen` | `{ "mail:<id>": tijd }` | mail die een ronde al kreeg (agent-rondes) |
| `done` | `{ todoId, text, brainName, at, layer }[]` | afgevinkt via BonzaiWork; zonder `layer` telt een regel als `own` |
| `sent` | `{ key, via: "mail", title, to, at }[]` | verstuurd, zonder de tekst |
| `closed` | datum of `""` | de dag die het laatst is afgesloten |
| `pinned` | `{ todoId, after }` of `null` | taak om mee te beginnen vanaf de dag na `after` |
| `skips` | `{ date, ids }` | "Not now" op die dag |
| `steps` | `{ [todoId]: { step, why, at } }` | eerste stap en reden van de AI |
| `plan` | `{ date, approved, top, blocks: { start, end, label, todoId }[] }` of `null` | dagplan |
| `focus` | `{ todoId, title, brainId, chatId, startedAt }` of `null` | waar de gebruiker mee bezig is |

`DayItem` heeft drie vormen:

| `kind` | Velden | Sleutel |
|---|---|---|
| `message` | `key, source: "mail", title, from, why, draft?, link?, reply?: { via: "mail", messageId }, at` | `mail:<mail-id>` |
| `meeting` | `key, meeting: { id, title, start, end, allDay, location, organizer, link }, prep?, at` | `meeting:<afspraak-id>` |
| `commitment` | `key, source: "mail" of "notes", text, who: "mine" of "theirs", person?, due?, brainId?, link?, at` | `belofte:<bron>:<bron-id>:<eerste 60 tekens van de tekst, klein>` |

Een `?` betekent hier: `null` als het er niet is.

```json
{
  "version": 1,
  "settings": {
    "enabled": true, "calendar": false, "mail": true, "model": "gpt-6-luna", "handle": null,
    "ms365Command": "npx -y @softeria/ms-365-mcp-server", "workStartHour": 8, "workEndHour": 18
  },
  "items": [
    {
      "kind": "message", "key": "mail:m-1", "source": "mail", "title": "Akkoord op de planning?",
      "from": "De projectleider", "why": "Wacht sinds gisteren op je akkoord", "draft": "Akkoord, ga maar door.",
      "link": null, "reply": { "via": "mail", "messageId": "m-1" }, "at": 1798189200000
    }
  ],
  "dismissed": {}, "later": {}, "seen": { "mail:m-1": 1798189200000 }, "done": [], "sent": [], "closed": "",
  "pinned": null, "skips": { "date": "2026-12-25", "ids": [] }, "steps": {}, "plan": null, "focus": null
}
```

- **Schrijven**: map maken, `today.json.tmp-<8 hextekens>` schrijven met rechten `0600`, dan hernoemen. Schrijfacties lopen
  in één rij (`saving`). Mislukt er een, dan staat er "Vandaag could not be saved" in het logbestand; de aanvraag slaagt
  toch, want de toestand in het geheugen is al veranderd (BG-09).
- **Lezen**: alleen bij het starten. Ontbreekt het bestand of is het geen JSON, dan geldt de lege toestand, dus de agent
  uit (BG-08). Een veld of kaart die niet past, valt los weg (`parseState`, `readItem`). Zo verdwijnen ook kaarten uit
  bronnen die niet meer bestaan.
- **Opruimen** (`prune`) gebeurt bij elke `view` met de agent aan, in het geheugen. Op schijf komt het bij de volgende
  schrijfactie. Met de agent uit keert `view` eerder terug en wordt er niets opgeruimd.
- **`steps` heeft geen opruimregel.** Een eerste stap gaat weg als de taak wordt afgevinkt of teruggezet (`setDone`).
  Verandert de tekst van een taak of verdwijnt ze, dan hoort het oude id bij niets meer en blijft de oude stap in het
  bestand staan.
- **Leesbaar**: onderwerp, afzender, reden en concept van een gemelde mail staan er als gewone tekst in.
- Een lege `BONZAIWORK_STATE_DIR` valt hier niet terug op `~/.bonzaiwork` (`??` in `createTodayHooks`), maar geeft een pad
  in de werkmap van het proces. Op een kopie nagebootst. De desktop-app vult de waarde altijd.

### 5.2 In My agent

- **`inbox.md`** (`parkThought`, `today/scan.ts`): onderaan komt `- <gedachte> _(geparkeerd JJJJ-MM-DD UU:MM)_`. Een nieuw
  bestand begint met `# Inbox`, een lege regel en `Geparkeerde gedachten. De avondronde deelt ze in.` Elke lijstregel telt
  als gedachte; haar id is de eerste 10 hextekens van de sha256 van de regel.
- **`taken.md`** (`addTodo`): een aangenomen belofte of nieuwe taak. De notatie staat in [taken](../taken/spec.md).
- Beide gaan met een gewone `writeFile`, dus niet via een tijdelijk bestand. `readSmall` leest een bestand boven 512 KB als
  "niet aanwezig", waarna schrijven het vervangt (BG-03).
- **Id van een taak** (`todoId`): de eerste 12 hextekens van de sha256 van brein, pad en tekst in kleine letters, met `-2`,
  `-3` … bij dezelfde tekst in één bestand. Eigenaar, datum en regelnummer tellen niet mee. Alles in `today.json` dat
  naar een taak wijst, hangt aan dit id (RG-10).

### 5.3 Op het apparaat

| Sleutel in `localStorage` | Inhoud | Waar |
|---|---|---|
| `bonzaiwork.lastSeenAt` | tijd in milliseconden, als tekst | `LAST_SEEN_KEY`, `app/features/home/model.ts` |
| `bonzaiwork.storage-seen.v1` | lijst van sleutels `storage:<bestand>:<code>` | `SEEN_KEY`, `app/features/home/storage-seen.ts` |
| `bonzaiwork.lastProject` | id van het laatst gebruikte project | `app/features/shell/ui-store.ts` |
| `bonzaiwork.draft.<projectId>.nieuw` | concept van de composer | `draftKey`, `app/features/chat/first-message.ts` |
| `bonzaiwork.failedChats.<host>` | `{ [sessie]: { projectId, at, error: { kind, detail } of null } }` | `failedChatStore`, `app/backend/live/index.ts` |
| `<demo-sleutel>.today.<stand>` **[DEMO]** | hele stand van de agent, `version: 3` | `app/backend/demo/today.ts` |

Alleen in het geheugen: net beantwoorde kaarten (`useHidden`), het gekozen project op de pagina, het moment waarop dit
venster een toestemming of vraag voor het eerst zag (`firstSeen`), en de gelezen afspraken (in de dienst).

## 6. Levensloop

### 6.1 De dienst start en stopt

1. `createCombinedHooks` maakt de breinen, de routines en dan `createTodayHooks({ brains: brains.todayAccess, routines })`.
   Een dubbele route (methode en pad) geeft hier al een fout: `Route <key> is registered twice.`
2. `start(host)`: `today.json` lezen; `reconcile()` (fout: waarschuwing "Vandaag not reconciled"); interval `reconcile`
   elke 30 seconden; één extra keer na 5 seconden, omdat de breinen tegelijk opstarten; interval `answerOwnReads` elke 1,5
   seconde. Alle timers zijn `unref`, zodat ze het proces niet openhouden.
3. Mislukt het starten, dan logt `createCombinedHooks` "Vandaag failed to start" en draait de rest door (NFR-04).
4. `reconcile` zet met de agent aan de MCP-server in de engine en de drie rondes in My agent, en haalt ze met de agent uit
   weg. Zie [agent-rondes](../agent-rondes/spec.md).
5. `stop()` wist de twee intervallen en sluit de koppeling met Microsoft 365. De losse timer van 5 seconden blijft staan.

### 6.2 De dag ophalen (`view`)

1. **Agent uit** (instelling uit of `BONZAIWORK_TODAY=0`): status 200, `enabled: false` en alles leeg. Er wordt niets
   gelezen.
2. `prune`: verlopen gegevens weg, "Not now" en plan van een andere dag weg.
3. `scan`: breinen en projecten tegelijk opvragen, van elk brein alle Markdown lezen, taken en proza tellen, `inbox.md`
   lezen. Met teamkennis uit alleen My agent, en `_gedeeld` wordt overgeslagen.
4. **Geen My agent** (vóór de eerste start of terwijl de breinen opstarten): `enabled: true` en verder leeg.
5. `refreshMeetings()` start op de achtergrond; de aanvraag wacht er niet op (NFR-03, RG-06).
6. Overgeslagen taken en plan van vandaag bepalen. Met teamkennis uit telt een plan met een onbekende taak niet mee.
7. De taak voor "Start here": eerst de vastgezette taak (`today > pinned.after`, open, van de gebruiker, niet
   overgeslagen), anders `pickStart`.
8. "Close the day": als `closed` niet vandaag is én het uur minstens `workEndHour - 1` is.
9. Antwoord samenstellen: groepen (`upcomingRows`, `unlistedTodos`), kaarten (§6.6), afgevinkt en verstuurd van vandaag
   (nieuwste eerst), tellers, stand van de koppelingen en de rondes.

### 6.3 De keuze voor "Start here"

`rankTodos` geeft elke open taak van de gebruiker een getal; laag gaat voor. `index` is de plaats in de lezing gedeeld door
100.000, zodat gelijke taken de volgorde van de notities houden.

| Rang | Wanneer | `reason` |
|---|---|---|
| vooraf, in `view` | vastgezet bij een eerdere afsluiting | `chosen` |
| `0 + (dagen + 10000) / 100000` | datum voorbij, niet "wacht op"; langst te laat eerst | `overdue` |
| `1 + index` | datum vandaag, niet "wacht op" | `today` |
| `2 + index` | "wacht op" met een datum van vandaag of eerder | `waiting_due` |
| `3 + plaats / 1000` | in de top van het dagplan van vandaag | `plan` |
| `4 + dagen / 10 + index` | datum over 1 tot en met 7 dagen | `soon` |
| `5 + index` | de rest | `oldest` |
| `6 + index` | "wacht op" met een latere datum | `oldest` |

`pickStart` geeft de eerste die vandaag niet is overgeslagen. Is alles overgeslagen, dan de eerste van de hele rangorde.
`why` en `firstStep` komen uit `steps`; ze blijven tot de taak wordt afgevinkt, heropend of opnieuw beschreven.

### 6.4 "Start": van taak naar sessie

1. De app roept `POST /focus` aan met het id van de taak. De dienst zet de focus en geeft terug wat de sessie nodig heeft:
   `{ projectId, title, prompt, model: null }`. `projectId` is het project van de taak, anders My agent; `title` zijn de
   eerste 80 tekens.
2. `useStartChat` zoekt project, startmodel en key. Ontbreekt er een, dan volgt "This project has no Bonzai Key or model
   yet; connect one to start." en stopt de handeling. De focus staat dan al (RG-08).
3. `chats.create`, dan `sendFirstMessage` met de opdracht. Mislukt `chats.create`, dan blijft de focus ook staan (afgeleid).
4. Opnieuw `POST /focus`, nu met het id van de sessie. Dezelfde taak houdt haar begintijd.
5. Melding "Started" en de sessie openen.

De opdracht (`startPrompt`, `today/agent.ts`) is Nederlands en bestaat uit alinea's met een lege regel ertussen:

```text
Ik wil nu beginnen aan deze taak: "<tekst>" (uit <pad> in <naam van het brein>, datum <JJJJ-MM-DD>).

De eerste stap die klaarstond: <stap>

Help me starten. Doe de eerste stap van ongeveer vijf minuten zelf waar dat kan (opzoeken, een opzet of een concept
maken) en laat me het resultaat zien. Zeg daarna in één zin wat mijn volgende handeling is.

Stel hooguit één vraag, en alleen als je zonder het antwoord niet kunt beginnen. Vink de taak niet af; dat doe ik zelf.
```

Datum en eerste stap vallen weg als ze er niet zijn. Het pad staat ten opzichte van de map waarin de sessie draait: een
eigen taak van een project zonder de projectmap ervoor, een taak van het team als `_gedeeld/<pad>`.

### 6.5 Overslaan, focus en afsluiten

- **Overslaan** (`skip`): zolang er vandaag minder dan 3 zijn, komt het id in `skips.ids`. Daarna antwoordt de route nog
  steeds `ok`, maar verandert er niets. Was de taak vastgezet, dan vervalt dat. Met teamkennis aan wordt het id niet
  gecontroleerd: een onbekend id kost een beurt (op een kopie nagebootst).
- **Focus** eindigt met `DELETE /focus`, met afvinken van die taak, of met afsluiten. Er is geen verlooptijd.
- **Afsluiten** (`closeDay`): een onbekende taak geeft `404 todo_not_found` en verandert niets. Anders: `closed` op vandaag,
  focus weg, `pinned` op de keuze of `null`. De route kijkt niet of het al tijd is.
- `close.open` zijn hooguit 5 taken met reden `overdue`, `today` of `waiting_due`; `close.candidates` de eerste 3 van de
  rangorde. Een taak kan in beide staan.

### 6.6 Een kaart van melding tot besluit

1. Een hulpmiddel van de AI roept `store.report` aan. Staat de sleutel in `dismissed`, dan komt er geen kaart.
   `bericht_melden` en `belofte_voorstellen` zeggen dat tegen de AI ("De gebruiker heeft dit bericht al afgehandeld; er komt
   geen nieuwe kaart." en "De gebruiker besliste hier al over."); `voorbereiding_melden` meldt ook dan dat de voorbereiding
   klaarstaat. Bestaat de kaart al, dan wordt de inhoud vervangen en blijft `at`. Anders komt ze achteraan, en boven 60
   valt de voorste weg.
2. `items(now)` geeft de zichtbare kaarten: niet uitgesteld, een afspraak alleen van 30 minuten vóór de start tot het
   einde. Daarna komen de afspraken uit de agenda zelf die net zo dichtbij zijn en nog geen kaart hebben, met `prep: null`.
3. De gebruiker beslist:

| Handeling | In de dienst | Als het misgaat |
|---|---|---|
| Versturen (`send`) | kaart zoeken; tekst is de meegegeven tekst, anders het concept, zonder spaties eromheen; koppeling controleren; `ms365.reply`; regel in `sent`; kaart weg | §6.7 |
| Weghalen (`dismiss`) | kaart weg, sleutel in `dismissed` | een onbekende sleutel is geen fout en wordt onthouden: dat is nodig voor afspraken die alleen in de agenda staan |
| Uitstellen (`later`) | `later[sleutel]` is de volgende kalenderdag om `workStartHour:00` | `404 item_not_found` |
| Aannemen (`accept`) | taak in de eigen lijst; van een ander: `<persoon>: <tekst>` of `Wacht op: <tekst>` met ⏳, van de gebruiker met 📅; daarna kaart weg | mislukt het toevoegen, dan blijft de kaart staan |

### 6.7 Versturen: elke uitkomst

| Geval | Antwoord | Kaart |
|---|---|---|
| Gelukt | `ok: true`; app: "Sent" | weg, 45 dagen onthouden |
| Kaart weg | `404 item_not_found` | – |
| Geen bericht, of zonder antwoordadres | `409 no_reply` | blijft |
| Tekst leeg na het weghalen van spaties | `400 empty_reply`; geen terugval op het concept | blijft |
| Mail uit of niet ingesteld | `409 connector_off` of `409 connector_not_configured` | blijft |
| Microsoft 365 weigert of antwoordt niet binnen 45 s | `502 send_failed`; de koppeling krijgt stand `error` | blijft |
| De koppeling stond al op `error` | versturen wordt gewoon geprobeerd | – |

Er is geen herhaling en geen slot tegen twee gelijktijdige verzoeken (BG-14).

### 6.8 De wachtlijst verzamelen (`attentionList`)

1. Alle niet-gearchiveerde projecten met hun metagegevens ophalen.
2. Per project tegelijk (`attentionOf`): open toestemmingen en vragen van lopende sessies uit de engine. Een gearchiveerde
   sessie telt niet. Bij de eerste keer legt `firstSeen` de tijd vast, zodat de volgorde tussen twee rondes gelijk blijft.
3. Per project de mislukte sessies:
   - Eerst zet `syncStates` de stand uit de engine over in `liveStatus` (in het geheugen). Een sessie die daar nog als
     lopend of wachtend stond maar bij de engine niet meer loopt, wordt één keer gelezen. Staat er een fout op het laatste
     bericht van de AI, dan komt ze met die fout in `failedChatStore`. Mislukt dat lezen, dan wordt er niets onthouden
     (afgeleid). Dit gebeurt bij elke ronde van de wachtlijst, van de recente sessies en van de samenvattingen van projecten.
   - De andere weg naar `failedChatStore` is een gebeurtenis `chat.status` met `failed`; die komt zonder oorzaak binnen.
     Er is geen derde weg: een sessie die mislukte terwijl de app dicht was, staat in geen van beide (BG-23).
   - Daarna worden de onthouden sessies van het project kaarten. Een gearchiveerde wordt overgeslagen. Loopt de sessie weer
     of bestaat ze niet meer, dan wordt ze vergeten. Alleen als de oorzaak nog onbekend is, wordt de geschiedenis gelezen:
     is het laatste bericht geen fout van de AI, dan wordt ze vergeten, anders wordt de oorzaak bewaard.
   - Verder vergeet de app een sessie bij een `chat.status` anders dan `failed` of `idle`, bij verwijderen, en als er weer
     een bericht in verstuurd is (`chats.send`).
4. Daarnaast tegelijk: routines, breinen met opslagmeldingen, voorstellen en (teamkennis aan) deelvoorstellen.
5. Routines worden een kaart bij `needs_attention`, bij een mislukte laatste run, en bij een overgeslagen run met reden
   `app_closed`. Breinen bij `conflict` of `error`; `conflict` komt alleen van My agent, want teamkennis ontvangt alleen
   (`receives` in `brains/src/sync.ts`), en valt in §6.9 dus weg. Opslagmeldingen behalve `lost`.
6. `sortAttention` zet alles op volgorde: toestemming en vraag; opslag; delen; wereld (afspraak, bericht, belofte);
   mislukte sessie; routine (`needs_attention`, `failed`, `missed`); breinkaart; voorstel. Binnen een groep de nieuwste eerst, op
   het veld `at`:

   | Kaart | `at` |
   |---|---|
   | Toestemming, vraag | de eerste keer dat dit venster haar zag (`firstSeen`) |
   | Mislukte sessie | de laatste van twee: de onthouden tijd en `updatedAt` van de sessie |
   | Routine | aandacht nodig: `updatedAt`; mislukt: `finishedAt` van de run, anders `scheduledAt`; gemist: `scheduledAt` |
   | Breinkaart | `lastSyncAt`, anders nu |
   | Opslag | nu |
   | Delen | open: de tijd van het voorstel; anders de tijd van de uitkomst |
   | Kaart van de agent | de eerste melding; een afspraak die alleen in de agenda staat: haar begintijd |
   | Voorstel | de tijd van het voorstel |

Een deel dat faalt, geeft een lege lijst (`.catch(() => [])`), zonder melding (BG-02).

### 6.9 Van lijst naar scherm

1. `withWorld` voegt de kaarten van de agent toe en sorteert opnieuw. Dat gebeurt pas als `attention.list` een antwoord
   gaf. Faalt die vraag zonder oude lijst, dan ontbreken ook de kaarten van de agent (afgeleid, RG-23).
2. `useVisibleAttention` haalt weg: kaarten van een project buiten de zijbalk (`useSidebarProjects`, dus ook My agent),
   gesloten opslagmeldingen, en net beantwoorde kaarten.
3. Na een geslaagd antwoord roept de kaart `onHide` aan. Haar sleutel blijft 20 seconden verborgen, of tot de lijst haar
   niet meer noemt.
4. `AttentionSection` geeft met `focusCard` de kaart op dezelfde plaats focus, anders de laatste. Zonder kaart gebeurt er
   niets.
5. De sleutels in `ATTENTION_KEYS` worden opnieuw opgehaald.

### 6.10 "Retry" op een mislukte sessie

1. Berichten van de sessie ophalen; `lastUserText` zoekt het laatste bericht van de gebruiker.
2. `chats.revert` tot dat bericht. De engine draait daarmee ook bestandswijzigingen van daarna terug.
3. `chats.send` met alleen die tekst: `agent: null`, geen bijlagen, geen commando, geen skills. Het model is dat van de
   sessie, of het startmodel als het model niet beschikbaar was.
4. De kaart gaat weg met "Started again" en "Open session". Een fout bij het versturen komt daarna los als melding bovenaan.
   De tekst gaat dan niet terug naar een composer, anders dan bij een eerste bericht (afgeleid, BG-05).

### 6.11 Een gedachte parkeren

1. ⌘⇧G of het palet stuurt de gebeurtenis `bonzaiwork:park` naar het venster. Het palet wacht 80 milliseconden, zodat het
   zelf dicht is. `ParkDialog` staat in `AppShell`, dus op elke pagina.
2. Heeft de app nog geen dag van de agent, of staat hij uit, dan toont ze "Turn on your agent first (Settings › For you and
   Tasks) to park thoughts." en opent ze het venster niet (RG-20).
3. `POST /park`. De dienst maakt van witruimte één spatie, kapt af op 2000 tekens, schrijft de regel en roept `changed` aan
   voor My agent. Loopt er een sessie die in My agent kan schrijven, dan legt de opslag de wijziging pas vast als het stil
   is.
4. Melding "Parked". Mislukt het, dan staat de fout bij het veld en blijft de tekst staan.

### 6.12 Agent uitzetten en aanzetten

`PUT /settings` bewaart, geeft de rondes zo nodig een ander model, en roept meteen `reconcile` aan. Uit: hulpmiddelen en
rondes weg, `today.json` blijft. Weer aan: alles komt terug, behalve wat intussen verlopen is (§8).

### 6.13 "Clean up": taken uit gewone zinnen

1. De app roept `POST /cleanup` aan met het brein uit de regel. `cleanupStart` geeft `{ projectId, title: "Taken opruimen",
   model: null, prompt }` terug. `projectId` is dat brein, in de app altijd My agent. De server schrijft zelf niets.
2. `useStartChat` maakt de sessie op het startmodel en stuurt de opdracht, zoals in §6.4 stap 2 en 3. Zonder key of model
   volgt dezelfde melding. Daarna opent de sessie; er is geen korte melding.

De opdracht (`cleanupPrompt`, `today/agent.ts`) voor My agent:

```text
Ruim de taken in dit brein (<naam>) op. Veel taken staan nu als gewone zinnen ("TODO: …", "actie: …", "nog doen: …") verspreid door de notities.

Doe het in twee stappen:
1. Zoek alle taakachtige zinnen in de Markdown-bestanden. Laat me in één overzicht zien wat je vond: per bestand de oude zin en de nieuwe regel. Verander nog niets en vraag of het zo goed is.
2. Pas na mijn ja: vervang elke zin op zijn eigen plek door een taakregel in deze notatie, en laat de rest van het bestand zoals het is.

De notatie:
- `- [ ] Wat er moet gebeuren @<eigen naam> 📅 2026-11-20`
- `@naam` is wie het doet; in dit persoonlijke brein mag de naam weg.
- `📅 datum` voor een deadline of een belofte van de eigenaar, `⏳ datum` als de eigenaar op iemand anders wacht. Alleen een datum die er echt staat; verzin er geen.
- Een taak die al gedaan is wordt `- [x]`.
```

`@<eigen naam>` is de eerste uit `handles`; is er geen, dan staat er `@naam`. De datum is een vast voorbeeld. Dat de AI eerst
vraagt en pas na ja schrijft, regelt alleen deze tekst: een vangrail, geen slot. De tak voor een gedeeld brein is een
overblijfsel (§15.5). Welke zinnen als taakachtig tellen, staat in [taken](../taken/spec.md).

## 7. Contracten

### 7.1 Routes

Basis: `/bonzaiwork/today`. "client" is het token waarmee een app leest, "host" het token voor wijzigen (kop
`x-openwork-host-token`). Elk antwoord is JSON met `cache-control: no-store`. Een fout is `{ code, message, userMessage }`;
de twee zinnen zijn gelijk en Nederlands.

| Methode en pad | Wie | Invoer | Uitvoer | Eigen fouten |
|---|---|---|---|---|
| `GET /` | client | – | `TodayView` | – |
| `GET /settings` | client | – | `{ settings, killed }` | – |
| `PUT /settings` | host | deel van `TodaySettings` | `{ settings, killed }` | – |
| `POST /connectors/check` | host | – | `{ connectors: { calendar, mail } }` | `today_off` |
| `GET /todos` | client | – | `{ items: Todo[] }`; geen gebruiker in de app | `today_off` |
| `POST /todos` | host | `{ text, projectId?, owner?, due?, waiting? }` | `201 { todo }` | zie [taken](../taken/spec.md) |
| `POST /todos/:todoId/done` | host | `{ done? }`; alles behalve `false` vinkt af | `{ todo }` | zie [taken](../taken/spec.md) |
| `GET` en `POST /todos/:todoId/share` | client / host | – / `{ version }` | `{ line, version }` / `{ todo }` | zie [teamkennis](../teamkennis/spec.md) |
| `POST /todos/:todoId/skip` | host | – | `{ ok: true }` | `today_off`; teamkennis uit ook `todo_not_found` |
| `POST /park` | host | `{ text }` | `201 { entry: { id, text, line } }` | `today_off`, `empty_thought`, `no_personal_brain`, `unsafe_note` |
| `POST /focus` | host | `{ todoId, chatId? }` | `{ focus, chat }` | `today_off`, `todo_not_found` |
| `DELETE /focus` | host | – | `{ ok: true }` | – |
| `POST /items/send` | host | `{ key, text? }` | `{ ok: true }` | `today_off`, `invalid_body`, en §6.7 |
| `POST /items/dismiss` | host | `{ key }` | `{ ok: true }` | `invalid_body`; `item_not_found` alleen voor een door teamkennis uit verborgen belofte |
| `POST /items/later` | host | `{ key }` | `{ ok: true }` | `invalid_body`, `item_not_found` |
| `POST /items/accept` | host | `{ key }` | `{ todo }` | `today_off`, `invalid_body`, `item_not_found`, `not_a_commitment`, en die van toevoegen |
| `POST /plan` | host | `{ decision }` | `{ ok: true }` | teamkennis uit: `feature_disabled` |
| `POST /close` | host | `{ todoId? }` | `{ ok: true }` | `today_off`, `todo_not_found` |
| `POST /cleanup` | host | `{ brainId }` | `ChatStart` | `today_off`, `brain_not_found` |
| `POST /rounds/run` | host | `{ system }` | `{ ok: true }` | `today_off`, `round_not_found` |
| `POST`, `GET`, `DELETE /mcp` | eigen token `bwt_…` | JSON-RPC | – | zie [agent-rondes](../agent-rondes/spec.md) |

Voor alle routes geldt:

- Op een alleen-lezen apparaat geeft elke route die geen `GET` is `403 read_only`, vóór alle andere controles. De
  MCP-route valt daarbuiten (BG-15).
- Een body die leeg, geen JSON of langer dan 65.536 tekens is, telt als `{}`.
- `POST /plan` kent alleen `"drop"`; elke andere waarde, ook een lege body, keurt goed. Zonder plan van vandaag verandert
  goedkeuren niets en is het antwoord toch `ok`.
- `dismiss`, `later`, `plan`, `DELETE /focus` en de instellingen werken ook met de agent uit (FR-084). Reden niet
  vastgelegd; afgeleid: ze voegen niets toe.
- Een onverwachte fout wordt gelogd als "Vandaag route failed" en geeft `500 today_failed`.

### 7.2 Vormen

- **`TodayView`**: `enabled`, `handles: string[]`, `start: StartHere | null`, `upcoming: UpcomingRow[]`, `unlisted: Todo[]`,
  `items: DayItem[]`, `plan: DayPlan | null`, `focus: Focus | null`, `cleanup: { brainId, brainName, brainKind, lines }[]`,
  `counts: { mine, backlog, inbox }`, `done: DoneEntry[]`, `sent: SentEntry[]`, `close: { open, candidates } | null`,
  `connectors: { calendar, mail }` met elk `{ state, detail, checkedAt }`, `rounds: AgentRound[]`.
- **`StartHere`**: `todo`, `reason`, `why`, `firstStep`, `skipsLeft`.
- **`Todo`**: `id`, `brainId`, `brainName`, `brainKind`, `path`, `line`, `text`, `done`, `owner`, `due`, `dueKind`
  (`deadline`, `waiting` of `null`), `mine`, `layer` (`own` of `shared`), `projectId`.
- **`UpcomingRow`**: `kind` (`todo` of `meeting`), `key`, `bucket` (`late`, `today`, `week`, `later`), `date`, en de taak of
  de afspraak.
- **`ChatStart`**: `projectId`, `title`, `prompt`, `model` (`null` is het model van het project).
- **`AgentRound`**: `system`, `name`, `state` (`active`, `inactive`, `needs_attention` of `archived`; een onbekende waarde
  wordt `inactive`), `nextRunAt`, `lastRunAt`, `lastStatus`, `model`. De laatste vier mogen `null` zijn. Zonder `system`
  valt de ronde weg.
- **Stand van een koppeling**: `off`, `not_configured`, `ok`, `error`. Nog nooit gelezen is `ok` met `checkedAt: null`
  (BG-18).
- De app leest antwoorden met `readView`, `readTodo`, `readFocus`, `readChatStart`, `readSettings` en `readConnectors`. Wat
  niet past, valt weg of krijgt de standaard. `readView`, `readSettings` en `readConnectors` falen nooit. Alleen een
  onleesbare taak, focus, sessie-opdracht of voorvertoning van het delen geeft `invalid_response`. Antwoorden met alleen
  `ok` worden niet gelezen.

### 7.3 Foutcodes en zinnen

De app toont haar eigen zin bij de code (`app/copy/server.ts`). Kent ze de code niet, dan de zin van de server.

| Code | Status | Zin in de app |
|---|---|---|
| `today_off` | 409 | "Your agent is off. Turn it on in Settings › For you and Tasks." |
| `today_unavailable` | 404, door de client zelf | "This version of the local server does not have For you and Tasks yet. Update Bonzai." |
| `read_only` | 403 | "This computer is read-only." |
| `invalid_body` | 400 | "This information is not valid. Check what you entered." |
| `invalid_response` | door de client zelf | "The local server sent an unexpected answer. Try again." |
| `todo_not_found` | 404 | "This task is no longer there. The list has been updated." |
| `item_not_found` | 404 | "This card is no longer there." |
| `no_reply` | 409 | "There is no reply to send on this card." |
| `empty_reply` | 400 | "Write a reply first." |
| `send_failed` | 502 | "Could not send it. Try again." |
| `connector_off` | 409 | "This connection is off. Turn it on in Settings › For you and Tasks." |
| `connector_not_configured` | 409 | "This connection is not set up yet. Set it up in Settings › For you and Tasks." |
| `not_a_commitment` | 409 | "This card is not a commitment you made." |
| `empty_thought` | 400 | "Write what you want to park first." |
| `no_personal_brain` | 409 | "Your agent is not ready yet, so there is no place for this task." |
| `project_not_found` | 404 | "This project has no task list of its own in My agent." |
| `brain_not_found` | 404 | "This project has no team knowledge." (zin van een andere route) |
| `round_not_found` | 404 | "This round of your agent no longer exists." |
| `feature_disabled` | 404 | "This is not available in this version of Bonzai yet." |
| `unsafe_note` | 409 | geen eigen zin; van de server: "Deze notitie staat niet in de eigen lijst." |
| `today_failed` | 500 | geen eigen zin; van de server: "Dat lukte niet. Probeer het opnieuw." |

### 7.4 Hulpmiddelen van de AI die deze pagina vullen

MCP-server `vandaag` (`today/mcp.ts`). Alle dertien hulpmiddelen, de toestemming en het token staan in
[agent-rondes](../agent-rondes/spec.md). Hier staat het deel dat deze pagina verandert. Een veld met `?` mag weg.

| Hulpmiddel | Invoer | Wat het doet | Grenzen |
|---|---|---|---|
| `taak_toevoegen` | `tekst, project?, eigenaar?, datum?, wacht_op?` | zet een taak in een eigen lijst; ze telt mee voor "Start here", "Today" en de tellers | 500 tekens; nooit in de lijst van het team; onbekend project of onmogelijke datum: geweigerd |
| `taak_afvinken` | `id` | vinkt een eigen taak af; ze telt bij "Checked off today" en beëindigt de focus, het vastzetten en de eerste stap van die taak | een taak van het team: `team_todo`; onbekend id: `todo_not_found` |
| `eerste_stap` | `id, stap, waarom?` | schrijft `steps[id]` | stap 300, waarom 200 tekens; onbekende taak: `todo_not_found` |
| `dagplan_voorstellen` | `top[], blokken?[{ van, tot, wat, taak? }]` | vervangt het plan van vandaag, `approved: false` | top 3 bestaande taken; 12 blokken; tijd als `U:MM` of `UU:MM`; wat 120 tekens |
| `bericht_melden` | `id, titel, van, waarom, concept?, link?` | kaart `message` | 200, 120, 300 en 6000 tekens; mail moet aan staan; zonder id, reden of afzender `invalid_item` |
| `voorbereiding_melden` | `afspraak_id, voorbereiding` | kaart `meeting` | agenda moet aan staan; 6000 tekens; de afspraak moet in de gelezen agenda staan, anders `meeting_not_found` |
| `belofte_voorstellen` | `tekst, wie: ik of ander, persoon?, datum?, bron: mail of notities, bron_id, brein?, link?` | kaart `commitment` | 300 en 80 tekens; notities alleen met teamkennis aan |
| `inbox_lezen` | – | geeft de gedachten met hun id | – |
| `inbox_afhandelen` | `id` | haalt één regel uit `inbox.md` | – |

- De uitvoer is tekst voor het model, in het Nederlands. `bericht_melden` antwoordt bijvoorbeeld "De kaart staat bij de
  gebruiker.", "De kaart is bijgewerkt." of "De gebruiker heeft dit bericht al afgehandeld; er komt geen nieuwe kaart."
- **Geen enkel hulpmiddel verstuurt iets** (FR-075). De beschrijving van `bericht_melden` zegt dat de gebruiker zelf
  verstuurt.
- Een link wordt alleen bewaard als hij met `http` of `https` begint (`openableLink`, `today/link.ts`).

### 7.5 Interface in de app: `today`

`TodayBackend` in `app/backend/types.ts`; echt in `app/backend/live/today.ts`, nagedaan in `app/backend/demo/today.ts`.

| Methode | Route | Invoer | Uitvoer | Wachttijd |
|---|---|---|---|---|
| `view` | `GET /` | – | `TodayView` | 30 s |
| `settings`, `setSettings` | `GET`, `PUT /settings` | – / deel | `{ settings, killed }` | 30 s |
| `checkConnectors` | `POST /connectors/check` | – | stand van beide | 90 s |
| `addTodo` | `POST /todos` | `{ text, projectId, due }` | `Todo` | 30 s |
| `setDone` | `POST /todos/:id/done` | `todoId, done` | – | 240 s |
| `shareTodoPreview` | `GET /todos/:id/share` | `todoId` | `{ line, version }` | 30 s |
| `shareTodo` | `POST /todos/:id/share` | `todoId, version` | `Todo` | 240 s |
| `skip` | `POST /todos/:id/skip` | `todoId` | – | 30 s |
| `park` | `POST /park` | `text` | – | 30 s |
| `focus` | `POST /focus` | `todoId, chatId of null` | `{ focus, chat }` | 30 s |
| `stopFocus` | `DELETE /focus` | – | – | 30 s |
| `send` | `POST /items/send` | `key, text of null` | – | 90 s |
| `dismiss`, `later` | `POST /items/dismiss`, `/items/later` | `key` | – | 30 s |
| `accept` | `POST /items/accept` | `key` | `Todo` | 30 s |
| `decidePlan` | `POST /plan` | `approve` of `drop` | – | 30 s |
| `closeDay` | `POST /close` | `todoId of null` | – | 30 s |
| `cleanup` | `POST /cleanup` | `brainId` | `ChatStart` | 30 s |
| `runRound` | `POST /rounds/run` | `system` | – | 60 s |

De pagina geeft bij `send` altijd de tekst uit het veld mee, nooit `null`.

**Grens zonder teamkennis** (`limitToday`, `app/backend/knowledge-backend.ts`), om beide uitvoeringen heen: een handeling op
een verborgen taak geeft `todo_not_found`; delen, beslissen over een verborgen plan en opruimen van een niet getoond brein
geven `unsupported` (501). Dit is een tweede controle naast die van de dienst, voor een oudere server.

### 7.6 Interface in de app: `attention` en `chats`

| Methode | Wat | Bijzonder |
|---|---|---|
| `attention.list()` | `AttentionItem[]`, gesorteerd (§6.8) | geen eigen route |
| `chats.recent(24)` | de nieuwste sessies over alle niet-gearchiveerde projecten, zonder deelsessies en gearchiveerde | per project de eerste bladzijde plus de stand uit de engine; een project dat faalt valt weg |
| `chats.create`, `chats.send`, `chats.revert`, `chats.messages`, `chats.abort` | starten, "Retry" en "Stop" | zie [chat](../chat/spec.md) en [sessies](../sessies/spec.md) |

`AttentionItem` heeft negen soorten: `permission`, `question`, `chat_failed`, `routine`, `brain`, `storage`, `proposal`,
`share` en `world`. Elke soort heeft `at`; de eerste vijf hebben ook `projectId`.

Sleutel per kaart (`attentionKey`): `permission:<id>`, `question:<id>`, `failed:<sessie>`, `routine:<id>:<reden>`,
`brain:<project>:<stand>`, `proposal:<id>`, `share:<id>:<stand>`, `world:<sleutel>`, `storage:<bestand>:<code>`. De stand zit
in de sleutel van delen, zodat een voorstel dat na wachten eindigt een nieuwe kaart is en niet de al beantwoorde.

### 7.7 Wat de dienst van anderen krijgt

| Van | Methoden |
|---|---|
| Breinen (`TodayBrains`) | `teamKnowledge`, `brains()`, `projects()`, `projectOfSession(sessie)`, `author()`, `changed(brein)`, `share(project, actie)`, `check(project, actie)` |
| Routines (`TodayRoutines`) | `ensureSystem`, `removeSystem`, `setSystemModel`, `runSystem`, `systemRoutines`, `liveSystemRuns` |
| Server (`TodayHost`) | `port`, `readOnly`, `workspaces()`, `updateEngineMcp()`, `engineRequest?()`, `log()` |

Geeft niemand `teamKnowledge` mee, dan gaat de dienst uit van aan (`?? true`). `createCombinedHooks` geeft de vlag altijd
door.

### 7.8 Gebeurtenissen in het venster

| Gebeurtenis | Wie stuurt | Wie luistert |
|---|---|---|
| `bonzaiwork:focus-composer` | na een nieuw project, My agent, startpagina van een project | `HomeComposer`, de composer van een project en de pagina voor een nieuwe sessie (`app/features/sessions/new-session-page.tsx`) |
| `bonzaiwork:seen-all` | ⌘⇧U in `AppShell`, na het openen van de pagina | `HomePage` |
| `bonzaiwork:park` | ⌘⇧G in `AppShell`, palet | `ParkDialog` |

## 8. Achtergrondwerk en tijden

### 8.1 Op de server

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Rondes en hulpmiddelen bijhouden | elke 30 s, extra na 5 s | `reconcileEveryMs` | `today/hooks.ts` |
| Vragen van eigen rondes beantwoorden | elke 1,5 s | `permissionPollMs` | `today/hooks.ts` |
| Agenda lezen | hooguit elke 5 minuten, ook na een fout; één tegelijk | `MEETINGS_EVERY_MS` | `today/service.ts` |
| Venster van de agenda | van een uur geleden, 8 dagen lang; 50 afspraken | `MEETING_HORIZON_MS` | `today/service.ts`, `today/connectors.ts` |
| Antwoord van Microsoft 365 | 45 s | `timeoutMs` | `today/connectors.ts` |
| Afspraakkaart vóór de start | 30 minuten | `MEETING_LEAD_MS` | `today/rank.ts` |
| "Not now" per dag | 3 | `MAX_SKIPS` | `today/types.ts` |
| Kaarten bewaard | 60 | `MAX_ITEMS` | `today/store.ts` |
| Afgehandelde sleutel onthouden | 45 dagen | `KEEP_DISMISSED_MS` | `today/store.ts` |
| Gelezen mail onthouden | 14 dagen, 1000 stuks | `KEEP_SEEN_MS`, `MAX_SEEN` | `today/store.ts` |
| Afgevinkt en verstuurd bewaren | 14 dagen, elk 200 | `prune` | `today/store.ts` |
| Voorbije afspraak opruimen | 1 uur na het einde | `prune` | `today/store.ts` |
| "Close the day" | vanaf `workEndHour - 1` | `view` | `today/service.ts` |
| Open taken en kandidaten bij afsluiten | 5 en 3 | `view` | `today/service.ts` |
| Groepen | 1 tot en met 7 dagen, 8 tot en met 30 dagen | `bucketOf` | `today/rank.ts` |
| Gedachte | 2000 tekens | `park` | `today/service.ts` |
| Tekst van een taak bij toevoegen | 500 tekens, de rest valt weg | `TODO_TEXT_MAX` | `packages/bonzaiwork-policy/src/index.ts` |
| Titel van de sessie bij "Start" | 80 tekens | `startFocus` | `today/service.ts` |
| Body van een verzoek | 65.536 tekens | `BODY_LIMIT` | `today/hooks.ts` |
| Markdown lezen | 512 KB per bestand, 5000 per brein | `MAX_FILE_BYTES`, `MAX_FILES` | `today/scan.ts` |

### 8.2 In de app

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Wachtlijst | elke 10 s, vers 5 s | `useAttention` | `app/backend/queries.ts` |
| Dag van de agent | elke 15 s, vers 5 s | `useToday` | `app/backend/queries.ts` |
| Recente sessies | elke 30 s, vers 10 s, 24 stuks | `useRecentChats`, `RECENT_LIMIT` | `app/backend/queries.ts` |
| Geschiedenis van teamkennis | vers 60 s, geen vaste ronde | `useBrainHistories` | `app/features/home/home-page.tsx` |
| Beantwoorde kaart verborgen | 20 s | `HIDE_MS` | `app/features/home/visible.ts` |
| Kaarten zichtbaar | 3 met de agent, 5 zonder | `maxCards`, `MAX_CARDS` | `home-page.tsx`, `model.ts` in `app/features/home/` |
| Regels bij "While you were away" | 8; de eerste keer 24 uur terug | `MAX_AWAY_ROWS`, `DAY` | `app/features/home/model.ts` |
| Uitkomst van delen zichtbaar | 24 uur | `SHARE_OUTCOME_VISIBLE_MS` | `app/backend/types.ts` |
| ⏎ telt niet na focus door de app | 300 ms | `SCRIPT_FOCUS_GRACE_MS` | `app/lib/card-keys.ts` |
| Focusblok | 25 minuten; teller elke 20 s | `FOCUS_BLOCK_MINUTES`, `FocusLine` | `app/features/today/` |
| Afvinken bij het team | 5 s bedenktijd | `TEAM_TICK_MS` | `app/features/tasks/tick.ts` |
| Venster van parkeren na het palet | 80 ms | `command-palette.tsx` | `app/features/shell/` |
| Gewone aanvraag | 30 s | `timeoutMs` | `app/backend/live/http.ts` |

De wachtlijst, de dag en de recente sessies verversen ook als het venster focus krijgt. Voor 45 dagen, 60 kaarten, 5 open
taken, 30 minuten, 2000 tekens en het uur vóór het einde is geen reden vastgelegd.

## 9. De app

### 9.1 Schermen en toestanden

| Deel | Laden | Leeg | Fout | Uit of op slot |
|---|---|---|---|---|
| Composer | grijs blok | "A session belongs to a project. Create a project first." met "New project" | mislukte sessie: melding, tekst blijft | zonder key de weg naar het koppelen van een key; "New project" uit op een alleen-lezen apparaat |
| Foutregel | – | niet getoond | "Could not load your agent: Start here, your tasks and your day are missing." of "Could not load your recent sessions." met "Retry" | – |
| "Waiting for you" | twee grijze kaarten, `aria-busy` | "Nothing is waiting for you", zo nodig met " · next routine …" | "Could not load what is waiting for you right now." met "Retry" | – |
| Focusregel, "Start here", "Close the day" | niets | "Start here": "No open tasks for you"; de andere twee staan er niet | de foutregel | agent uit: niets |
| "Running", "While you were away", "Today" | niets | niet getoond | de foutregel (sessies) of niets | teamkennis uit: geen wijzigingen van collega's en geen teamtaken |
| Venster van parkeren | knop uit | "Write what you want to park first." | bij het veld | agent uit: alleen een korte melding |

De foutregel en de fout in "Waiting for you" verschijnen alleen als er ook geen oude gegevens zijn. Een mislukte ronde laat
het laatste antwoord staan (TanStack Query; FR-010). Falen de agent en de sessies samen, dan staat alleen de zin over de
agent er; "Retry" haalt beide op.

### 9.2 Onderdelen

| Onderdeel | Bestand | Wat |
|---|---|---|
| `HomePage`, `Title`, `useSeenAll` | `app/features/home/home-page.tsx` | bouwt de pagina op |
| `HomeComposer`, `ProjectPill` | `app/features/home/home-composer.tsx` | composer met keuze van het project |
| `AttentionSection`, `SectionHeading` | `app/features/home/attention-section.tsx` | de lijst, focus na een antwoord |
| `AttentionCard` en een kaart per soort | `app/features/home/attention-cards.tsx` | tekst, knoppen en toetsen |
| `BusySection`, `WhileAwaySection`, `DaySection` | `app/features/home/sections.tsx` | de drie onderste secties |
| `FocusLine`, `StartSection`, `StartCard`, `AddTodoDialog`, `PlanSection`, `CleanupRow`, `DayCloseCard`, `SentToday` | `app/features/today/today-sections.tsx` | onderdelen van de agent |
| `WorldCard` met `MessageCard`, `MeetingCard`, `CommitmentCard` | `app/features/today/world-cards.tsx` | kaarten van de agent. `MeetingCard` zet `item.prep` met `renderMarkdown` (`app/lib/markdown.ts`) om en toont het met `ProseHtml` (`app/components/prose-html.tsx`), zonder `onLink`, in een `Disclosure` met het label `copy.today.meeting.prep` |
| `ParkDialog` | `app/features/today/park-dialog.tsx` | gedachte parkeren |
| `useTodayAction` | `app/features/today/today-action.ts` | één handeling tegelijk, melding, verversen, fout bovenaan |
| `ProjectAttention` | `app/features/chat/project-home.tsx` | dezelfde kaarten op de startpagina van een project, hooguit 5 |

**Focaal element** (`focal` in `HomePage`), de eerste die klopt: een zichtbare toestemming of vraag → "Waiting for you";
`dayCloseShown` → "Close the day"; een taak → "Start here"; anders "Waiting for you". In de lijst is alleen de eerste kaart
focaal. De andere krijgen `FOCUS_PRIMARY`: een gewone knop die vult zolang de focus in de kaart zit (`primaryProps`,
`app/features/chat/interaction-cards.tsx`). "Start here" en "Close the day" hebben dat niet.

**Kolommen**: met de agent aan en minstens 1280 px (`WIDE`) een raster `minmax(0,1fr)` en `20rem`. De rechterkolom is
`sticky` op 76 px, met een eigen schuifbalk en hoogte `100dvh - 10rem`.

**Toetsen** (`cardKeys`): de functie krijgt `enter`, `escape`, `digit` en `escapeSafe`. Volgorde van controleren:

1. ⌘, Ctrl of Alt ingedrukt, of een tekstveld: niets.
2. Focus op een knop, link, keuzelijst of menu in de kaart: niets; die heeft zijn eigen ⏎. Een keuzerondje laat de toets
   door.
3. Ingehouden toets (`event.repeat`): niets.
4. ⏎ binnen 300 ms nadat `focusCard` de focus gaf: niets.
5. Esc terwijl de focus nog van `focusCard` komt: niets, behalve met `escapeSafe`.

`StartCard` geeft `enter` (starten) en `escape` (overslaan, alleen als `skipsLeft` boven 0 is en er geen vinkje wacht) mee,
`DayCloseCard` alleen `enter`. Beide zijn met Tab te bereiken, net als de kaarten in de lijst (FR-037).

`focusCard` onthoudt het element in een `WeakMap` tot het focus verliest; een klik op de kaart (`ownCardFocus`) wist dat ook.
De cijfers 1 tot en met 9 kennen de 300 ms niet (afgeleid).

### 9.3 Capabilities

| Capability | Waar hij vandaan komt | Effect hier |
|---|---|---|
| `today` | proef op `GET /settings`: elk antwoord behalve 404 en 405 is ja; demo altijd ja | dag ophalen; "Park a thought" in het palet |
| `teamKnowledge` | `GET /bonzaiwork/brains/capabilities`; ontbreekt dat, dan uit | delen, teamtaken, wijzigingen van collega's, beloftes uit notities |
| `remotePersonalStorage` | dezelfde route | kaart over de opslag op afstand van My agent |
| `brains` | proef op `/bonzaiwork/brains` | voorstellen, opslagmeldingen, geschiedenis |

### 9.4 Sleutels en verversen

| Sleutel | Vraag | Ook ververst na |
|---|---|---|
| `["attention"]` | `attention.list` | elk antwoord op een kaart, "Stop" |
| `["today"]` | `today.view` | elke handeling van de agent, afvinken, parkeren |
| `["today", "settings"]` | `today.settings` | instellingen (vers 30 s) |
| `["recent-chats", 24]` | `chats.recent` | elk antwoord op een kaart, "Stop" |
| `["summary", …]` | `projects.summary` | elk antwoord op een kaart |

- `ATTENTION_KEYS` bevat aandacht, recente sessies, samenvattingen, routines, breinen, voorstellen en delen.
  `useRefreshToday` ververst de dag en de breinen; `useWorldAction` ververst dat allemaal.
- `useAttention` staat uit tot er een project is; `useToday` tot de server de dienst kent.
- Met teamkennis uit filteren `visibleAttentionItems` en `personalToday` (`app/backend/knowledge.ts`) bij het lezen, dus ook
  een antwoord dat al in het geheugen stond. `visibleAttentionItems` laat weg: `share`; een vraag om te delen
  (`isShareQuestion`); een toestemming voor een hulpmiddel of pad van het team (`isTeamPermission`); de opslagmelding over
  `shares.json`; een belofte uit notities; en elk brein dat gedeeld is. Een kaart over My agent blijft alleen als het
  vastleggen op dit apparaat mislukt of eigen opslag aan staat, maar die valt op deze pagina toch weg (BG-01).

### 9.5 Wat de demo nadoet

`createDemoToday` gebruikt `pickStart`, `rankTodos`, `upcomingRows`, `unlistedTodos`, `visibleItems` en `MAX_SKIPS` uit
`@bonzaiwork/today/model`. Adresopties: `?agent=uit`, `?agent=leeg`, `?agent=avond`. De stand wordt elke dag opnieuw gevuld,
want een voorbeeld van gisteren zou een oude afspraak tonen. Wat anders is dan echt **[DEMO]**:

- `send` negeert de aangepaste tekst, mislukt nooit en controleert geen koppeling.
- `later` is 20 uur, niet morgen om het begin van de werktijd.
- `dismiss` van een onbekende sleutel geeft `item_not_found`; de server vindt dat goed.
- `accept` van iets dat geen belofte is geeft `item_not_found` in plaats van `not_a_commitment`.
- `skip` en `setDone` laten een vastgezette taak staan; `setDone` laat ook de eerste stap staan.
- `cleanup` noemt altijd het eerste project als gedeeld, met 6 regels; de server noemt alleen My agent.
- `runRound` doet niets. Agenda en mail zijn altijd goed.

### 9.6 Gaten en eigenaardigheden

- `MessageCard` geeft zonder `item.reply` geen `enter` aan `cardKeys`, maar zet wel `keyShortcuts="Enter Escape"`. Een
  schermlezer hoort dan een toets die niets doet (afgeleid). Hetzelfde geldt voor een open kaart zonder tekst.
- `oneLine` (`app/features/home/attention-cards.tsx`) laat bij een voorstel voor `USER.md` of `SOUL.md` lege regels en
  regels die met `#` beginnen weg, haalt `- ` en `* ` vooraan weg en voegt de rest samen met spaties. Blijft er niets over,
  dan staat de hele tekst er.
- De lijst met projecten komt uit de zijbalk, dus My agent valt weg uit wachtlijst en "Running" (BG-01).
- `FocusLine` zoekt het project op met `focus.brainId`. Voor een eigen taak van een project is dat My agent (BG-06).
- Een plan zonder blokken wordt niet getoond (`PlanSection`), maar zijn top stuurt wel de keuze (RG-22).
- `useBusyAnnouncement` krijgt alle recente sessies, ook van projecten buiten de zijbalk. Een schermlezer kan dus het einde
  melden van een sessie die niet onder "Running" stond (afgeleid, RG-26).
- `MessageCard` neemt het concept over als de kaart verschijnt. Meldt een ronde dezelfde mail opnieuw met een ander concept,
  dan blijft op een open pagina het oude staan (afgeleid, RG-25).
- De aangepaste tekst van een mail staat alleen in het geheugen van de kaart. "Later" of een andere pagina openen gooit de
  aanpassing weg, zonder vraag (RG-24, afgeleid).
- ⌘⇧U op een andere pagina stuurt de gebeurtenis meteen na het openen van Voor jou, mogelijk voordat de pagina luistert
  (RG-14).

## 10. Schakelaars en koppelpunten

### 10.1 Instellingen van de agent

`TodaySettings`, standaard in `DEFAULT_SETTINGS` (`today/types.ts`), grenzen in `readSettings` (`today/read.ts`). Een
waarde die niet past, houdt stil de oude waarde.

| Veld | Standaard | Grens | In de app in te stellen |
|---|---|---|---|
| `enabled` | `false` | ja of nee | ja |
| `calendar`, `mail` | `false` | ja of nee | ja |
| `model` | `gpt-6-luna` (`DEFAULT_MODEL`) | 120 tekens; leeg wordt de standaard | ja |
| `handle` | `null` | zonder `@`, 60 tekens; leeg wordt `null` | ja |
| `ms365Command` | `npx -y @softeria/ms-365-mcp-server` | 500 tekens | ja |
| `workStartHour` | 8 | 0 tot en met 22 | nee (BG-11) |
| `workEndHour` | 18 | 1 tot en met 24, minstens het begin plus 1 | nee (BG-11) |

### 10.2 Vlaggen en omgeving

| Schakelaar | Standaard | Effect | Onbekend of leeg |
|---|---|---|---|
| `BONZAIWORK_TODAY` | niet gezet | alleen precies `0` zet de agent uit voor de hele installatie; `killed` is dan `true` | elke andere waarde telt niet |
| `bonzaiworkTeamKnowledge` | uit | alles van het team; zie [releaseschakelaars](../releaseschakelaars/spec.md) | uit |
| `bonzaiworkPersonalRemote` | uit | kaart over opslag op afstand | uit |
| `BONZAIWORK_STATE_DIR` | `~/.bonzaiwork` | plaats van `today.json` | leeg: zie §5.1 |

Met teamkennis uit gaat er niets weg: kaarten, plan en focus blijven in `today.json` en komen terug als de vlag weer aan
gaat.

### 10.3 Aanhaakpunten in upstream

Dit onderwerp voegt er geen toe. De server laadt één module (`OPENWORK_SERVER_HOOKS`); `hooks/src/server-hooks.ts` hangt de
routes en de toestemmingsregels van dit pakket daaraan. Zie [upstream-fork](../upstream-fork/spec.md).

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom niet | Bron |
|---|---|---|---|
| De agent kiest één taak met een vaste rangorde; "Not now" hooguit 3 keer | Een overzicht alleen helpt niet wie moeite heeft met kiezen en beginnen: "dat is een tweede inbox". Een vaste volgorde kost geen model | Een lijst om uit te kiezen; een model laten kiezen | `T4`, [`agent-kiest-taak`](../../kennisbank/knowledge/besluiten/functies/agent-kiest-taak.md); opmerking in `today/rank.ts` |
| Elke kaart komt binnen met de eerste stap al gedaan (concept, voorbereiding) | "Uitvoeren omzetten in beoordelen" | – | `persoonlijke-agent-plan.md` §0 |
| Alleen een route na een klik verstuurt; de AI heeft er geen hulpmiddel voor | Een fout bericht is niet terug te draaien. Een kwaadaardige mail levert hooguit een voorstel op | Een afspraak in de opdracht aan de AI: het moet "een eigenschap van de bouw" zijn | `T7`, [`alleen-gebruiker-verstuurt`](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md); plan §3 |
| Een belofte is een kaart, geen taak | "Een fout item in de lijst kost meer vertrouwen dan de klik" | Stil toevoegen | `T6` |
| Parkeren in een venster dat overal opent | Een gedachte komt meestal midden in iets anders op | Alleen vanaf de startpagina | `T5`; opmerking in `ParkDialog` |
| Alles uit tot de gebruiker het aanzet | Reden niet vastgelegd | – | `T10` |
| Taken uit de Markdown lezen bij elke aanvraag, niet in `today.json` | "They live in the brains"; geen model en geen eigen databank nodig | Een index of databank | [`taken-als-checkbox`](../../kennisbank/knowledge/besluiten/functies/taken-als-checkbox.md); opmerking in `today/store.ts` |
| De zuivere regels in `today/model.ts`, zonder Node | De app draait in een browseromgeving, en de demo moet hetzelfde kiezen als de server | Dezelfde regels twee keer schrijven | opmerking in `today/model.ts`; test in `units.test.ts` |
| Breinen en routines aangereikt, niet geïmporteerd | De gecombineerde hooks geven ze door; de typecontrole van `hooks/` houdt de vormen gelijk | Pakketten die elkaar importeren | opmerking bij `TodayHost`; README van het pakket |
| Eén vraag voor de hele wachtlijst | Eén klok in plaats van losse klokken voor samenvattingen, routines, breinen en voorstellen | Per soort een eigen ronde | opmerking bij `useAttention`; `ui-ux-overhaul.md` §9 |
| Tijd van een vraag vastleggen bij de eerste keer zien | Anders springt de volgorde van de kaarten tussen twee rondes | De tijd van de ronde zelf | `ui-ux-overhaul-stand.md`, review |
| Mislukte sessies op het apparaat onthouden | De sessielijst van de engine zegt niets over fouten | De lijst van de engine vertrouwen | opmerking bij `failedChatStore` |
| De volgorde van kaarten op één plek (`sortAttention`) | Echt en demo mogen niet uit elkaar lopen; schermen sorteren niet zelf | Sorteren per scherm | opmerking in `app/backend/types.ts` |
| Eén gevulde knop op de pagina, met een wachtende beslissing voorop | Een stilstaande agent gaat voor, op plek en in gewicht (`P7`) | Elke kaart een gevulde knop | opmerking in `HomePage`; [`DESIGN.md`](../../../../DESIGN.md) |
| Binnenkomen verplaatst de focus niet; esc telt pas na eigen focus; 300 ms wachten | Niemand mag per ongeluk een beslissing nemen die hij niet bekeek; weigeren is niet terug te draaien (`P8`) | "Undo" op een weigering: de engine kan dat niet | `ui-ux-overhaul-stand.md`, review; `app/lib/card-keys.ts` |
| Volledige mailtekst en "Send" verschijnen samen | Niets gaat ongezien weg (`P9`) | "Send" op de dichte kaart | opmerking in `MessageCard` |
| Bij een blijvende oorzaak eerst de oplossing, dan "Retry" | Opnieuw proberen lost een lege key niet op | "Retry" altijd eerst | `ui-ux-overhaul-stand.md`, review |
| 3 kaarten en een tweede kolom als de agent aan staat | "De pagina blijft kort"; de dag blijft naast het werk staan | 5 kaarten en alles onder elkaar | `persoonlijke-agent-plan.md` §4; opmerking in `HomePage` |
| Agenda op de achtergrond lezen | Een trage agenda mag de pagina niet ophouden | Wachten op het antwoord | opmerking bij `refreshMeetings` |
| Een plan met een verborgen taak helemaal verbergen | Nooit een deel van een plan laten goedkeuren | Alleen de verborgen blokken weglaten | opmerking bij `requireVisiblePlan` |
| Slack en een tweede agenda uit de code halen | De eerste versie klein houden | Achter een vlag bewaren: dan blijft de code bestaan | [`mvp-zonder-slack-en-bridge`](../../kennisbank/knowledge/besluiten/functies/mvp-zonder-slack-en-bridge.md) |
| Een fout zonder eigen plek bovenaan de werkplek; een korte melding bevestigt alleen | Een fout mag niet vanzelf verdwijnen | Een rode melding onderin | [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| De pagina is het startpunt, projecten hebben een eigen pagina | Besluit over de zijbalk | De projectenlijst op deze pagina | `V2-3`, [`zijbalk-voor-jou`](../../kennisbank/knowledge/besluiten/functies/zijbalk-voor-jou.md) |

De besluiten in de kennisbank zijn genomen, maar de pagina's hebben daar nog de stand `draft`: geen mens keek ze na.

## 12. Verschillen tussen documentatie en code

De tegenspraken die het product raken staan in [spec.md](spec.md) §13 (K1 tot en met K17). Voor wie bouwt komen daar bij:

| Document of opmerking | Zegt | De code |
|---|---|---|
| Opmerking bij `prune` | "once a day" | bij elke `view` met de agent aan |
| Opmerking bij `dismissed` | "they never come back" | 45 dagen |
| Opmerking in `attention-section.tsx` | focus gaat naar de composer als er geen kaart meer is | er gebeurt niets. Op de startpagina van een project gaat de focus wel naar de composer |
| Opmerking bij `sortAttention` | noemt opslag, delen en kaarten van de agent niet | `ATTENTION_ORDER` geldt |
| `today-action.ts` | een fout is een korte melding | `reportFailure`: bovenaan de werkplek |
| README van `@bonzaiwork/today` | Nederlandse titels van de lijsten | de app is Engels |
| `frontend-contract.md` | alleen de routes voor de dag en de taken | §7.1 |
| Plan §2.4 | opruimen raakt de gedeelde laag niet | de route controleert het niet, en `cleanupPrompt` heeft er nog tekst voor |

## 13. Tests en metingen

Voor deze specificatie zijn alleen `units`, `scan` en `connectors` gedraaid, op een kopie buiten de repository: 33 tests,
alle geslaagd. `hooks.test.ts` en de tests van de app zijn gelezen, niet gedraaid, omdat daar een installatie voor nodig is.

### 13.1 Draaien

```bash
pnpm --filter @bonzaiwork/today test
pnpm --filter @bonzaiwork/today typecheck
pnpm --filter @bonzaiwork/server-hooks test
pnpm --filter @bonzaiwork/app test
pnpm --filter @bonzaiwork/brains e2e
```

Alle vijf draaien ook in `.github/workflows/bonzaiwork.yml`. `today-test/setup.ts` zet de tijdzone op Europe/Amsterdam.

### 13.2 Wat elk testbestand bewijst

| Bestand | Bewijst |
|---|---|
| `today-test/hooks.test.ts` (49) | routes en hulpmiddelen samen op echte mappen: uit en aan, alleen-lezen, keuze en drie keer overslaan, parkeren, "Start" met opdracht, afgevinkt, dag afsluiten, opruimen, melden zonder versturen, versturen met eigen tekst en met het concept, fout bij versturen, uitstellen, afspraak, belofte, dagplan, en dat de app het antwoord precies terugleest |
| `today-test/units.test.ts` (20) | rangorde, `pickStart`, groepen, standaardinstellingen, kapot bestand, oude bronnen vallen weg, `openableLink`, en dat `model.ts` geen Node binnenhaalt |
| `today-test/scan.test.ts` (6) | welke mappen niet tellen, en dat een handeling precies de goede regel vindt |
| `today-test/connectors.test.ts` (7) | Microsoft 365 over HTTP tegen een nagebouwde server |
| `hooks/test/team-actions.test.ts` | de dienst op de echte breinen |
| `brains/e2e/brains.e2e.ts`, stap 9 | met een echte engine: uit tot aangezet, een taak via een sessie, "Start here" biedt haar aan, mail lezen vraagt eerst, een eigen ronde niet |
| `app/features/home/model.test.ts` | sleutels, afwezigheidslijst, volgende routine, laatste tekst |
| `app/features/home/storage-seen.test.tsx` | gesloten melding blijft weg, komt terug na een latere start |
| `app/features/today/model.test.ts` | plaats van de kaarten van de agent, focusminuten, datums, projecten voor een nieuwe taak |
| `app/features/today/world-cards.test.tsx` | de mailkaart: "Handled" pas na openen, verstuurt niets, esc is uitstellen |
| `app/backend/knowledge.test.ts`, `queries.knowledge.test.tsx` | wat zonder teamkennis verdwijnt, ook uit het geheugen |
| `app/backend/demo/index.test.ts` | volgorde van de aandacht, kaart weg na antwoord, recente sessies |
| `app/backend/live/index.test.ts` | een taak delen zonder teamkennis geeft `unsupported` en stuurt niets; de wachtlijst zelf wordt niet getest |
| `app/backend/live/http.test.ts` | een foutcode van de dienst wordt de zin van de app; onbekende codes houden de zin van de server |
| `app/features/brain/share-model.test.ts`, `share-card.test.tsx` | welke deelvoorstellen in de wachtlijst komen, en de kaart die naar de sessie wijst |
| `app/features/tasks/model.test.ts` | afspraken van vandaag en tellers |
| `app/features/tasks/tasks-page.test.tsx` | afvinken op "Start here" en de focusregel met 5 s |
| `app/features/chat/first-message.test.ts` | sessie starten, tekst blijft bij een fout |
| `app/features/chat/question-card.test.tsx` | overslaan, en esc bij een deelvraag |
| `app/features/sessions/sessions-model.test.ts` | welk project de composer kiest |
| `app/lib/shortcuts.test.ts`, `router.test.ts` | één toets per actie; adressen van de pagina |

### 13.3 Niet getest

- `HomePage`: volgorde, focaal element en kolommen. `AttentionSection`: focus na een antwoord. `useVisibleAttention`: 20 s.
- `attentionOf`, `attentionList` en `failedChatStore` in de echte client; `probe` voor deze dienst.
- `card-keys.ts` rechtstreeks: 300 ms, ingehouden toets, esc na focus door de app.
- `ParkDialog`, `BusySection`, `WhileAwaySection`, `DaySection`, `DayCloseCard`, `PlanSection`; de kaart van een mislukte
  sessie, een routine, een afspraak en een belofte.
- `POST /plan` zonder plan of met een andere waarde; overslaan van een onbekend id; de grens van 60 kaarten; vergeten na 45
  dagen; `inbox.md` boven 512 KB; schrijven via de MCP-server op een alleen-lezen apparaat; dubbel versturen.

### 13.4 Niet gemeten

- **[NIET GEMETEN]** Een echt Microsoft 365-account, een echt model voor de rondes, Windows, een schermlezer.
- **[NIET GEMETEN]** Hoe lang het lezen van alle Markdown duurt bij een grote map. De app vraagt dat elke 15 seconden.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `today/index.ts`, `today/model.ts` | de twee ingangen: voor de server en voor app en demo |
| `today/types.ts` | vormen, `DEFAULT_SETTINGS`, `MAX_SKIPS` |
| `today/service.ts` | de dag samenstellen en veranderen |
| `today/hooks.ts` | routes, toegang, start en stop |
| `today/store.ts` | `today.json` |
| `today/rank.ts` | rangorde, groepen, nabije afspraken |
| `today/read.ts`, `today/link.ts` | teruglezen; veilige webadressen |
| `today/agent.ts` | `startPrompt`, `cleanupPrompt`; opdrachten van de rondes (agent-rondes) |
| `today/scan.ts`, `today/notation.ts` | taken lezen en schrijven (taken); `inbox.md` |
| `today/mcp.ts`, `today/connectors.ts` | hulpmiddelen en Microsoft 365 (agent-rondes) |
| `today-test/hooks.test.ts`, `units.test.ts`, `scan.test.ts`, `connectors.test.ts`, `setup.ts`, `fixtures/fake-ms365.mjs` | tests en de nagebouwde server |
| `packages/bonzaiwork-today/package.json`, `README.md`, `tsconfig.json`, `bunfig.toml` | het pakket |
| `hooks/src/server-hooks.ts` | voegt het pakket samen met de andere |
| `brains/src/server-hooks.ts`, `todayAccess` | wat de breinen aanreiken |
| `app/features/home/home-page.tsx`, `home-composer.tsx`, `attention-section.tsx`, `attention-cards.tsx`, `sections.tsx` | de pagina |
| `app/features/home/visible.ts`, `model.ts`, `storage-seen.ts` | zichtbare kaarten, zuivere functies, gesloten meldingen |
| `app/features/today/today-sections.tsx`, `world-cards.tsx`, `park-dialog.tsx`, `today-action.ts`, `model.ts` | onderdelen van de agent |
| `app/features/today/agent-settings.tsx` | het blok in de instellingen ([instellingen](../instellingen/spec.md)) |
| `app/features/home/model.test.ts`, `storage-seen.test.tsx`, `app/features/today/model.test.ts`, `world-cards.test.tsx` | tests van de pagina |
| `app/lib/card-keys.ts`, `shortcuts.ts`, `router.ts`, `use-media.ts` | toetsen, sneltoetsen, adressen, breedtes |
| `app/lib/markdown.ts`, `app/components/prose-html.tsx`, `app/components/ui/disclosure.tsx` | de voorbereiding op de afspraakkaart; gedeeld met [chat](../chat/spec.md) en [documentpaneel](../documentpaneel/spec.md) |
| `app/backend/types.ts` | `AttentionItem`, volgorde, `TodayBackend` |
| `app/backend/queries.ts` | ophalen, sleutels, verversen |
| `app/backend/live/today.ts`, `app/backend/live/index.ts` | de echte uitvoering; wachtlijst en mislukte sessies |
| `app/backend/demo/today.ts`, `app/backend/demo/index.ts` | de demo |
| `app/backend/knowledge.ts`, `knowledge-backend.ts` | begrenzing zonder teamkennis |
| `app/copy.ts` (`home`, `today`, `attention`), `app/copy/home.ts`, `copy/problems.ts`, `copy/server.ts` | teksten |
| `app/features/chat/project-home.tsx`, `interaction-cards.tsx`, `first-message.ts`, `composer.tsx`, `blocked.tsx` | gedeeld met [chat](../chat/spec.md) en [projecten](../projecten/spec.md) |
| `app/features/shell/app-shell.tsx`, `sidebar.tsx`, `command-palette.tsx`, `ui-store.ts` | sneltoetsen, teller, palet, laatste project ([app-shell](../app-shell/spec.md)) |
| `app/features/projects/use-listed-projects.ts`, `app/features/sessions/sessions-model.ts` | projecten in de zijbalk, keuze van het startproject |
| `app/features/tasks/tick.ts`, `team-tick-state.tsx`, `model.ts` | afvinken, afspraken en tellers van vandaag ([taken](../taken/spec.md)) |
| `app/features/tasks/tasks-page.tsx` | hergebruikt `FocusLine`, `StartSection`, `DayCloseCard` en `AddTodoDialog` op Tasks ([taken](../taken/spec.md)) |
| `app/features/brain/share-model.ts`, `share-card.tsx`, `model.ts`, `brain-permission.tsx` | uitkomst van delen, regels over teamkennis en het herkennen van een leesverzoek ([teamkennis](../teamkennis/spec.md), [engine-en-toegang](../engine-en-toegang/spec.md)) |
| `app/app.tsx` (`needsOnboarding`) | eerste start in plaats van de pagina ([onboarding](../onboarding/spec.md)) |

Dit onderwerp heeft geen eigen scripts en geen sjablonen.

### 14.2 Van eis naar code en test

"–" bij test betekent: niet gevonden.

| Eis | Code | Test |
|---|---|---|
| FR-001 | `app/lib/router.ts` | `router.test.ts` |
| FR-002 | `app/lib/shortcuts.ts`, `AppShell`, `command-palette.tsx` | `shortcuts.test.ts` |
| FR-003 | `needsOnboarding` in `app/app.tsx` | zie [onboarding](../onboarding/spec.md) |
| FR-004 tot en met FR-006 | `HomePage`, `dayCloseShown` | – |
| FR-007 | `primaryProps`, `FOCUS_PRIMARY` | – |
| FR-008 | `HomePage`, `WIDE` | – |
| FR-009, FR-010 | `HomePage` (`todayFailed`, `recentFailed`) | – |
| FR-011 tot en met FR-015 | `HomeComposer`, `ProjectPill`, `startProject`, `useSidebarProjects` (volgorde) | `sessions-model.test.ts` (FR-012) |
| FR-016, FR-017 | `composer.tsx`, `startSession`, `sendFirstMessage` | `first-message.test.ts` |
| FR-018 | `HomeComposer` | – |
| FR-019 | `attentionList`, `attentionOf`, `shareAttention` | `share-model.test.ts` (alleen delen) |
| FR-020 | `sortAttention`, `withWorld` | `demo/index.test.ts`, `features/today/model.test.ts` |
| FR-021, FR-022 | `HomePage`, `useAttention`, `useToday` | – |
| FR-023 tot en met FR-025 | `useVisibleAttention`, `useForYouCount` | – |
| FR-026 tot en met FR-030 | `AttentionSection`, `nextRoutine`, `AttentionCard` | `features/home/model.test.ts` (routine) |
| FR-031 tot en met FR-037 | `cardKeys`, `focusCard`, de kaarten, `StartCard`, `DayCloseCard` | `world-cards.test.tsx`, `question-card.test.tsx` (deels) |
| FR-038 tot en met FR-040 | `interaction-cards.tsx`, `AttentionCard`, `PermissionAttention` met `isBrainRead` | `question-card.test.tsx` |
| FR-041 tot en met FR-044 | `FailedChatCard`, `fixHref`, `lastUserText` | `features/home/model.test.ts` (laatste tekst) |
| FR-045, FR-046 | `failedChatStore`, `syncStates`, `attentionOf` | – |
| FR-047, FR-048 | `RoutineCard` (`setModel`, `runNow`, `routineHref`) | – |
| FR-049 | `BrainCard` | – |
| FR-050, FR-051 | `StorageCard`, `storage-seen.ts`, `storageAttention` | `storage-seen.test.tsx` |
| FR-052 | `ProposalCard`, `oneLine` | – |
| FR-053 | `ShareAttentionCard`, `shareAttention`, `shareNotice` | `share-model.test.ts`, `share-card.test.tsx` |
| FR-054 | `attentionProjectId`, `ProjectAttention` | – |
| FR-055 tot en met FR-057 | `view`, `rankTodos`, `pickStart` | `units.test.ts`, `hooks.test.ts` |
| FR-058, FR-059 | `StartCard`, `copy.today.reasons` | – |
| FR-060 | `setStep`, `StartCard` | `hooks.test.ts` |
| FR-061 | `startFocus`, `startPrompt`, `useStartChat` | `hooks.test.ts` |
| FR-062 | `skip`, `MAX_SKIPS` | `hooks.test.ts`, `units.test.ts` |
| FR-063 | `useDone`, `useTick` | `tasks-page.test.tsx` |
| FR-064 | `StartSection`, `AddTodoDialog`, `addTargets` | `features/today/model.test.ts` |
| FR-065, FR-066 | `FocusLine`, `focusMinutes` | `features/today/model.test.ts` |
| FR-067, FR-068 | `startFocus`, `stopFocus`, `setDone`, `closeDay` | `hooks.test.ts` |
| FR-069 | `FocusLine` | `tasks-page.test.tsx` (afvinken) |
| FR-070, FR-071 | `store.report`, `store.dismiss`, `prune` | `hooks.test.ts` (niet de 45 dagen) |
| FR-072 | `later` | `hooks.test.ts` |
| FR-073, FR-074 | `MessageCard`, `send` | `world-cards.test.tsx`, `hooks.test.ts` |
| FR-075 | `today/mcp.ts` | `hooks.test.ts` |
| FR-076, FR-077 | `send` | `hooks.test.ts` (fout bij versturen) |
| FR-078 | `meetingIsNear`, `items`, `MeetingCard` | `hooks.test.ts` |
| FR-114 | `MeetingCard`, `renderMarkdown`, `ProseHtml`, `externalLinkHref` | `markdown.test.ts` (welke links openen), `prose-html.test.tsx` (kopieerknop); het opschonen niet |
| FR-079 | `acceptCommitment`, `CommitmentCard` | `hooks.test.ts` |
| FR-080 | `openableLink` | `units.test.ts` |
| FR-081, FR-082 | `DEFAULT_SETTINGS`, `settings()`, `killed` | `hooks.test.ts`, `units.test.ts` |
| FR-083 | `HomePage`, `view` | `hooks.test.ts` |
| FR-084 | `needsOn` | `hooks.test.ts` (uit) |
| FR-085 | `setSettings`, `TodayStore` | – |
| FR-086 | `probe`, `createTodayClient` | – |
| FR-087, FR-088 | `itemAllowed`, `planVisible`, `limitToday`, `personalToday`, `visibleAttentionItems` | `hooks.test.ts`, `knowledge.test.ts`, `queries.knowledge.test.tsx` |
| FR-089 | `routes` in `today/hooks.ts` | `hooks.test.ts` |
| FR-090, FR-091 | `ParkDialog`, `AppShell` | `shortcuts.test.ts` (toets) |
| FR-092 | `park`, `parkThought` | `hooks.test.ts` |
| FR-093 tot en met FR-095 | `ParkDialog`, `StartSection` | – |
| FR-096 tot en met FR-100 | `view`, `closeDay`, `DayCloseCard` | `hooks.test.ts` |
| FR-101 | `BusySection`, `BusyRow` | – |
| FR-102 tot en met FR-104 | `awayRows`, `WhileAwaySection`, `AwayRowView`, `AwayChatTitle`, `entryTitle`, `routineOfChat`, `useSeenAll` | `features/home/model.test.ts` |
| FR-105 | `DaySection`, `meetingsToday`, `taskCounts` | `tasks/model.test.ts` |
| FR-106, FR-107 | `PlanSection`, `approvePlan`, `dropPlan`, `view` | `hooks.test.ts` |
| FR-108 | `SentToday`, `view` | `hooks.test.ts` |
| FR-109 | `CleanupRow`, `cleanupStart`, `cleanupPrompt` | `hooks.test.ts` |
| FR-110, FR-111 | `TodayStore`, `send` | `units.test.ts`, `hooks.test.ts` |
| FR-112 | §5.3 | `storage-seen.test.tsx` (deels) |
| FR-113 | `MAX_ITEMS`, `prune` | – |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

- Verplicht voor de pagina zonder agent: [engine-en-toegang](../engine-en-toegang/spec.md),
  [litellm-en-keys](../litellm-en-keys/spec.md), [projecten](../projecten/spec.md), [sessies](../sessies/spec.md),
  [chat](../chat/spec.md) (composer, toestemmings- en vraagkaart, eerste bericht),
  [app-shell](../app-shell/spec.md) en [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md).
- Verplicht voor de agent: [my-agent](../my-agent/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md) (plaats van de
  notities, `changed`) en [taken](../taken/spec.md) (index en notatie).
- Vult de pagina, mag later: [routines](../routines/spec.md), [agent-rondes](../agent-rondes/spec.md),
  [teamkennis](../teamkennis/spec.md), [dromen](../dromen/spec.md).

### 15.2 Bouwvolgorde

| Stap | Wat | Al te proberen |
|---|---|---|
| 1 | `types.ts`, `rank.ts`, `read.ts`, `link.ts`, `model.ts`, met `units.test.ts` | de rangorde, zonder server |
| 2 | `store.ts` en `service.view` op de index van taken | `GET /` geeft een dag |
| 3 | Routes, toegang en foutvorm; `todayAccess`; aanhaken in `createCombinedHooks` | aanzetten, overslaan, parkeren, afsluiten met een los verzoek |
| 4 | Interface `today`, echte client en demo | de demo toont de stand |
| 5 | Pagina zonder agent: composer, wachtlijst, "Running", "While you were away" | een sessie starten en een toestemming geven |
| 6 | `cardKeys` en focus na een antwoord | alles met het toetsenbord |
| 7 | "Start here", focusregel, "Close the day", "Today", parkeren | een dag van begin tot eind, met zelf ingevoerde taken |
| 8 | Kaarten van de agent en versturen, met de nagebouwde Microsoft 365-server | een mail beantwoorden |
| 9 | De rondes, volgens [agent-rondes](../agent-rondes/spec.md) | de pagina vult zich |

### 15.3 Valkuilen uit de eerste bouw

- **De eerste kaart kreeg bij binnenkomst de focus.** Eén esc of ⏎ nam dan een beslissing die niemand bekeek. Verplaats de
  focus alleen na een antwoord van de gebruiker.
- **Eén ingehouden toets beantwoordde twee kaarten.** Daarom `event.repeat`, 300 ms en de regel voor esc.
- **De kaarten sprongen van plaats** zolang de tijd van een vraag uit elke ronde opnieuw kwam. Leg hem vast.
- **Een sessie die stopte terwijl niemand luisterde** bleef "bezig". Lees bij elke ronde de stand uit de engine, en
  vertrouw niet op de stroom van gebeurtenissen.
- **Een gesloten opslagmelding mocht niet terugkomen na één mislukte vraag.** Vergeet alleen na een geslaagd antwoord.
- **Een beantwoorde kaart komt terug in de volgende ronde** als de lijst nog oud is. Verberg haar kort, maar niet voor
  altijd.
- **Vóór de eerste start is er geen My agent.** Geef dan een lege dag, geen fout, en maak nog geen rondes.
- **De breinen starten tegelijk.** Kijk na 5 seconden nog eens, anders duurt het 30 seconden tot de rondes er zijn.
- **Een taak heeft geen eigen id in het bestand.** Alles wat aan het id hangt, gaat los bij een andere tekst.
- **`mine` hangt af van een naam.** Zonder `team.md` geldt de voornaam van de gebruiker.
- **Gebruik voor de sessie van "Start" het project van de taak, niet het brein.** De focusregel doet dat nu fout (BG-06).

### 15.4 Wat tests als aanvaller moeten bewaken

- De AI meldt een mail: er gaat niets weg. Er bestaat geen hulpmiddel dat verstuurt.
- Een mail die al is afgehandeld en opnieuw gemeld wordt, geeft geen tweede kaart.
- ⏎ op een dichte mailkaart, op "Handled" en binnen 300 ms verstuurt niets.
- Een lege tekst verstuurt het concept niet.
- Een link met `javascript:` of een app-adres opent niet.
- Met teamkennis uit geven oude id's, een oud plan en een symbolische koppeling geen toegang tot iets van het team.
- `BONZAIWORK_TODAY=0` wint van een aangezette instelling.
- Een alleen-lezen apparaat weigert elke wijziging.
- Nieuw te schrijven: twee gelijktijdige verzoeken om te versturen, een te grote `inbox.md`, schrijven via de MCP-server op
  een alleen-lezen apparaat.

### 15.5 Wat je niet hoeft over te nemen

- `onPark` en de knop "Park" in `composer.tsx`: niets geeft ze mee (`OV-05`).
- `brainKind` naast `layer`; `via` en `source` met alleen `mail`; `Focus.todoId: null`; `version` in `today.json`.
- `GET /todos`: alleen tests gebruiken hem.
- De tekst "Working hours", zolang er geen scherm voor de werktijden is.
- De losse tekst `today.focusBreak`: niets gebruikt haar. De focusregel haalt dezelfde woorden uit `today.focusOver`.
- "all day" op de afspraakkaart: die kaart komt nooit voor een hele dag.
- De tak voor een gedeeld brein in `cleanupPrompt`.
- De titel "Nieuwe chat" voor een sessie zonder naam, en de Nederlandse foutzinnen zonder Engelse tegenhanger (BG-13).

## 16. Open werk

De open vragen staan in [spec.md](spec.md) §14. Technisch blijft staan:

1. **Gegevensverlies voorkomen**: laat `parkThought` en `addTodo` weigeren als een bestand bestaat maar te groot is om te
   lezen (BG-03, `OV-03`).
2. **Versturen beschermen**: een sleutel die al bezig is, een tweede keer weigeren (BG-14, `OV-12`).
3. **"Open session" op de focusregel** laten wijzen naar het project van de sessie (BG-06). `Focus` heeft daar geen veld
   voor.
4. **My agent in de wachtlijst**, als `OV-01` ja wordt: `useForYouItems` en `HomePage` moeten dan alle niet-gearchiveerde
   projecten gebruiken.
5. **De MCP-server op een alleen-lezen apparaat** laten weigeren (BG-15, `OV-11`).
6. **Een kapot `today.json`** opzij zetten en melden (BG-08, `OV-07`).
7. **Focus pas zetten als de sessie er is**, of haar weghalen als het maken mislukt (RG-08).
8. **⌘⇧U vanaf een andere pagina** betrouwbaar maken (RG-14).
9. **Tests** voor de pagina, `card-keys.ts` en `ParkDialog` (§13.3).
10. **Meten**: een echt Microsoft 365-account, een echt model, Windows, en de leestijd bij veel notities.
