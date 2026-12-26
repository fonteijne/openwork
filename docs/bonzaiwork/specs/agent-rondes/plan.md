# De agent op Voor jou: plan zoals gebouwd

Hoe de rondes, de hulpmiddelen en de koppeling met Microsoft 365 gebouwd zijn. Wat ze doen en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `RG-…`, `BG-…`, `K…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Staat uit tot de gebruiker hem aanzet; niet achter een releaseschakelaar. Lezen van teamkennis en beloftes uit notities staan achter `bonzaiworkTeamKnowledge` (standaard uit). De koppeling is alleen tegen een nagemaakte server getest |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md) (hieronder "het plan"); [`ui-v2.md`](../../ui-v2.md); [`ui-v3.md`](../../ui-v3.md); [`frontend-contract.md`](../../frontend-contract.md) §7.5 |
| **Architectuur in de kennisbank** | [`architectuur/persoonlijke-agent.md`](../../kennisbank/knowledge/architectuur/persoonlijke-agent.md) (concept), [`architectuur/server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`architectuur/routines.md`](../../kennisbank/knowledge/architectuur/routines.md) |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `today/` | `packages/bonzaiwork-today/src/` |
  | `today-test/` | `packages/bonzaiwork-today/test/` |
  | `routines/` | `packages/bonzaiwork-routines/src/` |
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/src/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream met één aanhaakpunt) |
  | `app/` | `apps/bonzaiwork/src/` |
  | `<state>` | de map met de toestand van BonzaiWork (§5) |

- In de engine heet een hulpmiddel met de naam van zijn MCP-server ervoor: `mail_lezen` is `vandaag_mail_lezen`.
- In de code heet de functie "Vandaag" (`today`). In de app heet ze "For you" en, in de instellingen, "For you and Tasks".
- "Brein" is in de code de map met notities van My agent (`personal`) of de teamkennis van een project (`shared`).
- "Afgeleid" betekent: de code laat het zien, maar geen test of document zegt het, en het is niet nagebootst.
- "Reden niet vastgelegd" betekent: de keuze staat in de code, maar geen document of opmerking legt haar uit.

## 1. Samenvatting

- **Eén pakket op de server**, `@bonzaiwork/today`. `createTodayHooks` in `today/hooks.ts` geeft de routes, de MCP-server
  `vandaag`, drie toestemmingsregels en een start en stop terug. Hetzelfde pakket bevat de taken
  ([taken](../taken/spec.md)) en wat de startpagina toont ([voor-jou](../voor-jou/spec.md)).
- **Een ronde is een routine** met een vaste sleutel (`agent.ochtend`, `agent.tussendoor`, `agent.avond`) in het project
  van My agent. De planner van [routines](../routines/spec.md) voert haar uit. `reconcile` maakt en verwijdert ze.
- **De AI praat met de server via dertien hulpmiddelen** (`today/mcp.ts`). Ze lezen, of ze leggen een voorstel neer in
  `today.json`. Geen ervan verstuurt.
- **Versturen zit op één plek**, `send` in `today/service.ts`, en die is alleen via een route met het token van de host te
  bereiken.
- **Microsoft 365** is een kleine eigen MCP-client (`today/connectors.ts`), die een programma start of met een adres
  verbindt. De AI krijgt de hulpmiddelen van die server niet rechtstreeks.
- **De app** heeft voor dit onderwerp één scherm, `AgentAppSection`. De kaarten staan op de startpagina.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript 5. De server draait in het hoofdproces van Electron; de tests van het pakket draaien met Bun |
| App | React met Vite en TanStack Query, in Electron |
| Afhankelijkheden | `@bonzaiwork/today` hangt alleen af van `@bonzaiwork/policy` (regels voor delen en de grens van een taak). De MCP-server en beide MCP-clients zijn zelf geschreven; er is geen SDK |
| Ingangen | `.` (`today/index.ts`) voor de server en `./model` (`today/model.ts`) voor de app en de demo. `model.ts` gebruikt geen enkele module van Node; een test bewaakt dat |
| Opslag | Eén JSON-bestand; `version: 1` wordt geschreven maar niet gelezen, dus er zijn geen migraties |
| Engine | OpenCode v2 (2.2.6 volgens `constants.json` › `opencodeV2Version`), bereikt via de eigen proxy van de server |
| Protocollen | MCP als JSON-RPC over HTTP (de server `vandaag`), en MCP `2025-06-18` over stdio of Streamable HTTP (naar Microsoft 365) |
| Bundel | `packages/bonzaiwork-server-hooks` wordt één bestand en gaat mee in de app; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| Extern | De standaardopdracht haalt met `npx` het pakket `@softeria/ms-365-mcp-server` op, zonder vaste versie. Dat zit niet in de app |
| Platformen | macOS, Windows, Linux. Op Windows niet getest (SC-07) |

## 3. Toets aan de harde eisen

De eisen staan in [`eisen/harde-eisen.md`](../../kennisbank/knowledge/eisen/harde-eisen.md) en
[`eisen/gouden-regel.md`](../../kennisbank/knowledge/eisen/gouden-regel.md).

| Eis | Hoe dit onderwerp eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | De agent, de rondes en de hulpmiddelen zitten in de app en werken zonder koppeling | **Afgeweken voor mail en agenda:** de standaardopdracht heeft Node en internet nodig (BG-07, K8) |
| **E2** Eigen UI | Het scherm staat in `apps/bonzaiwork`; niets komt uit `apps/app` | – |
| **E3** Upstream blijft mergebaar | De logica staat in een eigen pakket en komt binnen via het aanhaakpunt `server/downstream-hooks.ts` | – |
| **E4** LiteLLM is de enige provider | Een ronde start met provider `litellm` en het model uit de instellingen of dat van de pagina Routines. Op "Default model" gaat alleen een standaardmodel van `litellm` mee (FR-092) | Of het model bestaat, controleert niemand vooraf (`OV-04`) |
| **E5** Keys per project | Een ronde gebruikt de key van My agent, zoals elke sessie daar. De agent bewaart zelf geen key | – |
| **E6** Geen verkeer naar de OpenWork-cloud | Mail en agenda lopen via een lokale server | Het programma praat zelf met Microsoft |
| **E7** Geen code uit `/ee` | Alleen eigen pakketten | – |
| Gouden regel: importeren, niet aanpassen | Dit onderwerp voegt geen wijziging aan bestanden van upstream toe; het gebruikt de host van het aanhaakpunt | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | De agent heeft een eigen schakelaar in de app, standaard uit, en een voor de installatie (`BONZAIWORK_TODAY=0`) | Niet in het register van [releaseschakelaars](../releaseschakelaars/spec.md); reden niet vastgelegd |

## 4. Architectuur

```
app (venster)                          server (hoofdproces van Electron)
-------------                          ---------------------------------
AgentAppSection   Voor jou, Taken      server/downstream-hooks.ts (aanhaakpunt)
        \            /                      | host: updateEngineMcp, engineRequest, readOnly, port, log
   backend/queries.ts (TanStack)            v
            |                          hooks/server-hooks.ts > createCombinedHooks
            v                               |-- brains   --> todayAccess ----.
   Backend.today                            |-- routines --> systeemroutines-+
     live: HTTP -- /bonzaiwork/today -----> |-- today  <---------------------'
     demo: localStorage                     |     hooks.ts     routes, reconcile, answerOwnReads
                                            |     service.ts   alle regels
                                            |     store.ts     <state>/today.json
                                            |     mcp.ts       MCP-server "vandaag"  <--.
                                            |     connectors.ts ----.                   |
                                            v                       v                   |
                                  routines > start         server voor Microsoft 365    |
                                            |              (programma of adres)         |
                                            v                                           |
                                  OpenCode v2, sessie in My agent --- vandaag_* --------'
```

| Onderdeel | Roept aan | Waarvoor |
|---|---|---|
| `hooks/server-hooks.ts` › `createCombinedHooks` | `createTodayHooks({ brains: brains.todayAccess, routines })` | Het pakket bouwen met wat het van de breinen en de planner nodig heeft |
| `today/hooks.ts` › `reconcile` | `host.updateEngineMcp`; `routines.ensureSystem`, `removeSystem`, `systemRoutines` | Hulpmiddelen en rondes gelijk maken aan de instelling |
| `today/hooks.ts` › `answerOwnReads` | `routines.liveSystemRuns`, `host.engineRequest` | Leesvragen in een eigen ronde beantwoorden |
| `today/hooks.ts` › route `settings` | `service.setSettings`, `routines.setSystemModel` | Instellingen bewaren en het model doorzetten |
| `today/mcp.ts` › `callTodayTool` | `TodayService` | Elk hulpmiddel; de regels staan in de dienst, niet in het hulpmiddel |
| `today/service.ts` | `TodayStore`, `Ms365`, `scan.ts`, `rank.ts`, `brains.changed` | Kaarten, dagplan, mail, agenda en taken |
| `brains/server-hooks.ts` › `todayAccess` | – | Breinen, projecten, het project van een sessie, de naam van de gebruiker, vastleggen en delen |
| `app/backend/live/today.ts` › `createTodayClient` | de routes van §7.1 | De app voeden |

`today` importeert `brains`, `routines` en `apps/server` niet. Het beschrijft wat het nodig heeft als eigen typen
(`TodayHost`, `TodayBrains`, `TodayRoutines`); de bundel geeft de echte stukken mee. Zo is het pakket los te testen.

## 5. Opslag en schijfindeling

`<state>` is `BONZAIWORK_STATE_DIR`, anders `~/.bonzaiwork`.

| Plek | Inhoud | Wie schrijft |
|---|---|---|
| `<state>/today.json` | Alles hieronder. Rechten `0600` | `today/store.ts` › `TodayStore.save` |
| `<state>/routines.json` | De drie rondes en hun uitvoeringen; zie [routines](../routines/plan.md) §5 | `routines/routines.ts` |
| `inbox.md` in My agent | Geparkeerde gedachten, één regel per gedachte | `today/scan.ts` › `parkThought`, `removeInboxEntry` |
| `taken.md` in My agent of een projectmap | Taken; zie [taken](../taken/spec.md) | `today/scan.ts` |
| Config van de engine | De MCP-server `vandaag`, met het token van deze start | `host.updateEngineMcp` |
| Alleen in het geheugen | Geladen afspraken, de stand van beide koppelingen, het token, het kenmerk van de rondes | – |

### `today.json`

| Veld | Type | Betekenis |
|---|---|---|
| `version` | `1` | Wordt geschreven, niet gelezen |
| `settings` | `TodaySettings` | Zie hieronder |
| `items` | `DayItem[]` | De kaarten |
| `dismissed` | `{ [sleutel]: ms }` | Beantwoord of weggeklikt, met het moment |
| `later` | `{ [sleutel]: ms }` | Verborgen tot dit moment |
| `seen` | `{ "mail:<id>": ms }` | Mail die de AI al kreeg |
| `done` | `{ todoId, text, brainName, at, layer }[]` | Afgevinkte taken |
| `sent` | `{ key, via: "mail", title, to, at }[]` | Verstuurde antwoorden |
| `closed` | `string` | Datum van de laatste afgesloten dag |
| `pinned` | `{ todoId, after }` of `null` | De taak voor morgen |
| `skips` | `{ date, ids }` | Overgeslagen vandaag |
| `steps` | `{ [todoId]: { step, why, at } }` | Eerste stappen |
| `plan` | `{ date, top, blocks: { start, end, label, todoId }[], approved }` of `null` | Het dagplan |
| `focus` | `{ todoId, title, brainId, chatId, startedAt }` of `null` | Waar de gebruiker mee bezig is |

`TodaySettings` met de standaard uit `today/types.ts` › `DEFAULT_SETTINGS`, en wat `today/read.ts` › `readSettings`
toelaat:

| Veld | Type | Standaard | Regel |
|---|---|---|---|
| `enabled`, `calendar`, `mail` | `boolean` | `false` | Iets anders dan een boolean: de oude waarde blijft |
| `model` | `string` | `gpt-6-luna` | Een regeleinde wordt een spatie, witruimte aan de randen valt weg, daarna hooguit 120 tekens; leeg wordt de standaard |
| `handle` | `string` of `null` | `null` | Witruimte aan de randen valt weg, dan een `@` ervoor, daarna hooguit 60 tekens; leeg of geen tekst wordt `null` |
| `ms365Command` | `string` | `npx -y @softeria/ms-365-mcp-server` | Een regeleinde wordt een spatie, witruimte aan de randen valt weg, daarna hooguit 500 tekens; mag leeg zijn |
| `workStartHour` | geheel getal | `8` | 0 tot en met 22 |
| `workEndHour` | geheel getal | `18` | 1 tot en met 24, minstens het begin plus 1 |

De drie soorten kaart (`DayItem`):

| Soort | Velden | Sleutel |
|---|---|---|
| `message` | `source: "mail"`, `title`, `from`, `why`, `draft` of `null`, `link` of `null`, `reply: { via: "mail", messageId }` of `null`, `at` | `mail:<id van de mail>` |
| `meeting` | `meeting: { id, title, start, end, allDay, location, organizer, link }`, `prep` of `null`, `at` | `meeting:<id van de afspraak>` |
| `commitment` | `source: "mail"` of `"notes"`, `text`, `who: "mine"` of `"theirs"`, `person`, `due`, `brainId`, `link`, `at` | `belofte:<source>:<bron-id>:<eerste 60 tekens van de tekst in kleine letters>` |

Tijden zijn milliseconden sinds 1970; datums zijn `JJJJ-MM-DD`. Een voorbeeld:

```json
{
  "version": 1,
  "settings": {
    "enabled": true, "calendar": false, "mail": true, "model": "gpt-6-luna", "handle": null,
    "ms365Command": "npx -y @softeria/ms-365-mcp-server", "workStartHour": 8, "workEndHour": 18
  },
  "items": [
    {
      "kind": "message", "key": "mail:abc123", "source": "mail", "title": "Offerte akkoord?", "from": "De projectleider",
      "why": "Wacht op je akkoord", "draft": "Akkoord, ik stuur hem vandaag.", "link": null,
      "reply": { "via": "mail", "messageId": "abc123" }, "at": 1798185600000
    }
  ],
  "dismissed": {}, "later": {}, "seen": { "mail:abc123": 1798185590000 },
  "done": [], "sent": [], "closed": "2026-12-24", "pinned": null,
  "skips": { "date": "2026-12-25", "ids": [] }, "steps": {}, "plan": null, "focus": null
}
```

**Lezen** (`parseState`): een ontbrekend of onleesbaar bestand geeft de lege stand, zonder melding (BG-12). Elk veld wordt
apart gelezen. Een kaart met een onbekende vorm of een andere bron, een verstuurd antwoord met een andere `via`, en een
gedane taak zonder geldig id vallen weg. Een gedane taak zonder `layer` telt als `own`.

**Schrijven** (`save`): het hele bestand gaat naar `today.json.tmp-<8 hexadecimale tekens>` en wordt dan hernoemd.
Opslagen lopen na elkaar. Een fout staat alleen in het logboek ("Vandaag could not be saved"); de aanroeper merkt er
niets van.

**Opruimen** (`prune`): in het geheugen, bij elke keer dat de pagina wordt opgehaald. Op schijf komt het bij de volgende
opslag. Weg gaan:

- `dismissed` ouder dan 45 dagen, en `later` waarvan het moment voorbij is;
- `done` en `sent` ouder dan 14 dagen, en van de rest alles behalve de laatste 200;
- `seen` ouder dan 14 dagen, en van de rest alles behalve de laatste 1.000;
- een afspraakkaart een uur na het einde van de afspraak;
- `skips` en `plan` van een andere dag dan vandaag.

`steps` wordt niet opgeruimd (BG-16).

### `inbox.md`

Een nieuw bestand begint met `# Inbox`, een lege regel en "Geparkeerde gedachten. De avondronde deelt ze in.". Elke
gedachte is `- <gedachte> _(geparkeerd JJJJ-MM-DD UU:MM)_`. Haar id is de eerste 10 tekens van de SHA-256 van de regel
en wordt nergens bewaard: wie de regel wijzigt, geeft haar een ander id.

## 6. Levensloop

### 6.1 Starten

1. `createCombinedHooks` bouwt alle pakketten. `createTodayHooks` maakt een token (`bwt_` en 32 willekeurige bytes) en
   leest `BONZAIWORK_TODAY` één keer voor de dienst.
2. Alle pakketten starten naast elkaar. Een fout hier wordt gelogd ("Vandaag failed to start") en houdt de rest niet
   tegen.
3. `start(host)` laadt `today.json` en roept `reconcile` aan. Een fout daarin staat in het logboek ("Vandaag not
   reconciled"); de start gaat door.
4. Daarna lopen drie klokken: `reconcile` elke 30 seconden, `reconcile` één keer na 5 seconden omdat de breinen ernaast
   starten, en `answerOwnReads` elke 1,5 seconde. Geen ervan houdt het proces in leven (`unref`).

`reconcile` wacht niet tot de planner zijn bestand geladen heeft (`routines.started()`). [Dromen](../dromen/spec.md)
doet dat wel (BG-09).

### 6.2 Afstemmen (`reconcile`)

1. Is de MCP-server nog niet in de stand die de instelling vraagt, dan zet `updateEngineMcp` haar erin of haalt haar weg
   (`null`). De ingang:

   ```json
   { "type": "remote", "url": "http://127.0.0.1:<poort>/bonzaiwork/today/mcp",
     "headers": { "authorization": "Bearer <token>" }, "codemode": false }
   ```

2. Geen planner, of een apparaat dat alleen leest: klaar. De MCP-server is dan al wel aangemeld (BG-19).
3. Agent uit, of vast uit met `BONZAIWORK_TODAY=0`: `removeSystem("agent.")`, één keer per keer dat hij uitgaat. Dat haalt
   ook de uitvoeringen, eigen tijden en modellen weg (FR-006, BG-13). Klaar.
4. Geen My agent: klaar. De volgende beurt kijkt opnieuw.
5. `roundSpecs` maakt de drie opdrachten en schema's. Het kenmerk is het id van My agent, de gesorteerde ids van gedeelde
   breinen (alleen met teamkennis aan) en de drie opdrachten.
6. Is het kenmerk gelijk en zijn er drie rondes: klaar. Anders `ensureSystem` voor alle drie. Daardoor komt een
   verwijderde ronde terug.

`ensureSystem` werkt bij een bestaande ronde alleen opdracht, naam, project en breinen bij. Schema en model tellen
alleen bij een nieuwe, dus ook een ronde op "Default model" (`model: null`) blijft zo (FR-092). Wie de
opdracht of naam via de routes van routines wijzigt, houdt dat tot het kenmerk verandert,
een instelling wordt bewaard (§6.3 stap 4) of de app opnieuw start (afgeleid).

`updateEngineMcp` zegt alleen `true` als de config echt veranderde. Staat de ingang er al goed, dan probeert `reconcile`
het elke 30 seconden opnieuw, zonder gevolg (afgeleid).

### 6.3 Instellingen wijzigen

1. De app stuurt alleen de gewijzigde velden. `readSettings` neemt de geldige over.
2. Is `ms365Command` anders, dan sluit de verbinding, gaan beide standen op leeg en telt de agenda als niet gelezen.
3. Is het model anders, dan krijgt elke bestaande ronde het (`setSystemModel`), ook een met een eigen model of op
   "Default model". Is het gelijk, dan gebeurt dat niet (RG-25); de app stuurt een ongewijzigd veld niet eens
   (`InlineTextRow`).
4. Het kenmerk wordt gewist en `reconcile` loopt meteen, vóór het antwoord aan de app.

Bewaren (stap 1) gaat vóór stap 3 en 4. Een fout daarin geeft 500 `today_failed`, terwijl de nieuwe instelling al in
`today.json` staat; de app werkt haar scherm dan niet bij (US-1, scenario 5; afgeleid).

### 6.4 Een ronde

1. De planner start de ronde op haar tijd of op "Run now". Meer dan 10 minuten te laat wordt ze overgeslagen.
2. De planner maakt een sessie in My agent: `POST /api/session` met `model: { providerID: "litellm", id }`, `title` (de
   naam van de ronde) en `location: { directory }` (de map van My agent). `runModel` in `routines/routines.ts` kiest het
   model: dat van de ronde, zonder `variant`. Staat ze op "Default model" (`model: null`), dan vraagt het
   `host.workspaceDefaultModel(<id van My agent>)` en geeft het `variant` mee als die bewaard is. Is er niets bewaard,
   mislukt het lezen of is de aanbieder niet `litellm`, dan ontbreekt `model` en kiest de engine (FR-092).
3. Heeft de ronde gedeelde breinen, dan wacht hij daarna tot 20 seconden op de MCP-server `breinen`. Zonder gedeelde
   breinen, dus altijd met teamkennis uit, wacht hij niet, ook al gebruikt de avondronde van die server
   `persoonlijk_brein_schrijven` en `persoonlijk_brein_bewerken`. Op `vandaag` wacht niemand (RG-11). Dan stuurt hij de
   opdracht: `POST /api/session/<id>/prompt` met `{ text, delivery: "steer" }`.
4. De AI roept hulpmiddelen aan. Bij `agenda_lezen`, `mail_ongelezen` of `mail_lezen` stelt de engine een vraag.
   `answerOwnReads` ziet haar binnen 1,5 seconde en antwoordt "één keer".
5. Met teamkennis aan beantwoordt de planner daarnaast zelf, ook elke 1,5 seconde, de leesvragen voor de breinen die de
   ronde noemt (`routines/routines.ts` › `answerBrainQuestions`; zie [routines](../routines/spec.md)). Elke andere vraag
   blijft staan voor de gebruiker (BG-14). Lukt het antwoorden niet, dan staat "Round question not
   answered" in het logboek en volgt de volgende poging vanzelf.
6. Het einde komt van de engine. De planner legt het vast; `rounds()` leest het voor de app.

### 6.5 Van melding naar kaart

1. `bericht_melden`, `voorbereiding_melden` of `belofte_voorstellen` controleert de invoer en roept `store.report` aan.
2. Staat de sleutel in `dismissed`, dan gebeurt er niets. Bestaat de kaart, dan komt de nieuwe inhoud erin en blijft
   `at` staan. Anders komt ze achteraan; bij meer dan 60 valt de voorste weg. `reportPrep` kijkt niet naar die uitkomst
   en geeft altijd hetzelfde antwoord (RG-23). Een afspraakkaart bewaart een kopie van de afspraak, die niet meegaat als
   de agenda verandert (RG-24).
3. De app ziet haar bij de volgende keer verversen, hooguit 15 seconden later.
4. "Later" zet de sleutel in `later` tot morgen, begin van de werktijd. Wegklikken, versturen en aannemen zetten haar in
   `dismissed`.

### 6.6 Versturen

1. De gebruiker klikt "Send", of drukt op Enter met de focus op de geopende kaart (`cardKeys` in
   `app/lib/card-keys.ts`; in het tekstveld doet Enter dit niet). De app stuurt de sleutel en de tekst.
2. `send` controleert, in deze volgorde: bestaat de kaart, is er een antwoord mogelijk, is er tekst, staat mail aan en
   is ze ingesteld.
3. `ms365.reply` roept één keer `reply-mail-message` aan.
4. **Gelukt:** een regel in `sent`, de kaart weg, opslaan, en in het logboek "Reply sent from Vandaag" met alleen `via`.
   De stand van mail verandert niet, ook niet als die op `error` stond.
5. **Mislukt:** de stand van mail wordt `error`, het antwoord is 502 `send_failed` en de kaart blijft. Er is geen
   herhaling. Bij een time-out kan het antwoord toch weg zijn (RG-17).

### 6.7 De agenda op de achtergrond

`view` roept `refreshMeetings` aan zonder te wachten. Die haalt de agenda op van een uur geleden tot 8 dagen na dat
moment, hooguit elke 5 minuten en nooit twee keer tegelijk. Een fout zet de stand op `error` en houdt de oude afspraken.
Staat de agenda uit, dan gaan de afspraken uit het geheugen.

`checkConnectors` zet na een test de uitkomst in `detail` en roept dan `refreshMeetings(true)` aan zonder te wachten.
Lukt die, dan is `detail` van de agenda weer `null`; `unreadMail` doet hetzelfde voor mail (BG-20). De app gebruikt het
antwoord van de route niet, maar haalt `TodayView` opnieuw op.

### 6.8 De verbinding met Microsoft 365

**Programma** (`McpStdioClient`):

1. De eerste aanroep start het programma: `spawn` met de woorden van `splitCommand`, zonder venster, met de hele
   omgeving van de server, en alleen op Windows via een shell. Wat het op `stderr` schrijft, wordt genegeerd.
2. Dan `initialize` en `notifications/initialized`, en daarna de aanroep zelf. Berichten zijn JSON, één per regel.
   Regels op `stdout` die niet met `{` beginnen, geen geldige JSON zijn of geen id hebben dat nog openstaat, worden
   overgeslagen.
3. Het programma blijft draaien. Een andere opdracht of een gestopt programma geeft een nieuwe start bij het volgende
   gebruik.
4. Start het niet of stopt het, dan krijgen alle wachtende aanroepen die fout. Sluit de server het zelf (`dispose`), dan
   krijgen ze hem pas bij hun eigen time-out (afgeleid).

**Adres** (`McpHttpClient`):

1. Elk bericht is een `POST` met `accept: application/json, text/event-stream`. Het antwoord is JSON of een stroom; de
   client leest tot het antwoord met zijn id er is. Elk verzoek behalve `initialize` heeft de kop
   `mcp-protocol-version: 2025-06-18`, ook de `DELETE`.
2. Een `mcp-session-id` uit een antwoord gaat mee met elk volgend verzoek.
3. Een 404 met een sessie: opnieuw beginnen en de aanroep nog één keer doen.
4. Sluiten stuurt `DELETE`; een fout daarbij telt niet.

In beide gevallen stuurt `initialize`
`{ protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "bonzaiwork", version: "0.1.0" } }`.

`McpClient` kiest per aanroep met `isMcpUrl` en sluit de andere verbinding.

### 6.9 Stoppen

Bij het sluiten van de app stoppen de klokken met het proces. `stop()` bestaat en sluit ook de verbinding, maar de bundel
geeft geen `stop` door en de server roept hem niet aan. Een draaiend programma voor Microsoft 365 wordt dus niet door
BonzaiWork beëindigd; of het zelf stopt als zijn invoer sluit, is niet nagegaan (afgeleid; BG-22).

### 6.10 Uitzetten

De route bewaart `enabled: false`, `reconcile` haalt de MCP-server weg en verwijdert de rondes met hun uitvoeringen. Elk
hulpmiddel dat een lopende sessie nog aanroept, weigert. Kaarten en instellingen blijven in `today.json`; `view` geeft een
leeg antwoord met `enabled: false`.

## 7. Contracten

### 7.1 Routes

Bron: `today/hooks.ts` › `routes`. Alles staat onder `/bonzaiwork/today`.

- **Wie mag.** `GET` vraagt het token van de client; elke wijziging dat van de host. De MCP-route heeft `auth: "none"` en
  controleert een eigen token (§7.3).
- **Antwoord.** JSON met `cache-control: no-store`. Een fout is `{ code, message, userMessage }`; de laatste twee zijn
  dezelfde Nederlandse zin.
- **Altijd mogelijk.** 403 `read_only` "Dit apparaat is alleen-lezen." bij een wijziging op zo'n apparaat (de MCP-route
  controleert dit niet, BG-19), en 500 `today_failed` "Dat lukte niet. Probeer het opnieuw." bij een onverwachte fout.
- **Aan nodig.** Staat de agent uit, dan 409 `today_off` "De agent op Vandaag staat uit.".
- **Invoer.** Een body boven 64 KiB, of een die geen JSON-object is, telt als `{}`.

| Route | Aan nodig | Invoer | Antwoord | Eigen fouten |
|---|---|---|---|---|
| `GET /bonzaiwork/today` | nee | – | `TodayView` (§7.2) | – |
| `GET …/settings` | nee | – | `{ settings, killed }` | – |
| `PUT …/settings` | nee | Een deel van `TodaySettings`; ongeldige velden worden genegeerd | `{ settings, killed }` | – |
| `POST …/connectors/check` | ja | – | `{ connectors: { calendar, mail } }`. Een mislukte test is geen HTTP-fout | – |
| `POST …/rounds/run` | ja | `{ system }` | `{ ok: true }` | 404 `round_not_found` |
| `POST …/items/send` | ja | `{ key, text? }` | `{ ok: true }` | 400 `invalid_body`, 404 `item_not_found`, 409 `no_reply`, 400 `empty_reply`, 409 `connector_off`, 409 `connector_not_configured`, 502 `send_failed` |
| `POST …/items/dismiss` | nee | `{ key }` | `{ ok: true }`, ook bij een onbekende sleutel | 400 `invalid_body`, 404 `item_not_found` (alleen een verborgen kaart uit notities) |
| `POST …/items/later` | nee | `{ key }` | `{ ok: true }` | 400 `invalid_body`, 404 `item_not_found` |
| `POST …/items/accept` | ja | `{ key }` | `{ todo }` | 400 `invalid_body`, 404 `item_not_found`, 409 `not_a_commitment`, en de fouten van een taak toevoegen |
| `POST …/plan` | nee | `{ decision: "drop" }`; al het andere keurt goed | `{ ok: true }` | 404 `feature_disabled` (het plan wijst naar een verborgen taak) |
| `POST`, `GET`, `DELETE …/mcp` | per hulpmiddel | JSON-RPC | §7.3 | 401 |

Met `BONZAIWORK_TODAY=0` bewaart `PUT …/settings` de wijziging gewoon. In het antwoord van `GET` en `PUT` is
`settings.enabled` dan `false` en `killed` `true`, ook als de bewaarde keuze `true` is; in `today.json` blijft de keuze
van de gebruiker staan (`service.ts` › `settings`, `setSettings`).

De zinnen die de server bij de eigen fouten meestuurt (`service.ts`, `hooks.ts`):

| Code | Zin van de server |
|---|---|
| `invalid_body` | "Stuur de sleutel van de kaart mee." |
| `item_not_found` | "Deze kaart is er niet meer." |
| `no_reply` | "Op deze kaart is geen antwoord te versturen." |
| `empty_reply` | "Schrijf eerst een antwoord." |
| `connector_off` | "De koppeling met mail staat uit. De gebruiker zet haar aan bij Instellingen → Agent op Vandaag." |
| `connector_not_configured` | "De koppeling met mail is nog niet ingesteld." |
| `send_failed` | "Versturen lukte niet: `<fout>`" |
| `not_a_commitment` | "Deze kaart is geen belofte." |
| `round_not_found` | "Deze ronde bestaat niet." |
| `feature_disabled` | "Teamkennis staat uit." |

De app toont bij deze codes haar eigen Engelse zin (§7.8). De fouten van een taak toevoegen, met hun zinnen, staan in het
[plan van taken](../taken/plan.md) §7.6.

De andere routes van hetzelfde pakket horen bij andere specificaties: `…/todos` en alles daaronder, en `…/cleanup`, bij
[taken](../taken/spec.md); `…/todos/:todoId/skip`, `…/park`, `…/focus` en `…/close` bij [voor-jou](../voor-jou/spec.md).

### 7.2 Vormen

`TodayView` (`today/types.ts`), voor zover van dit onderwerp:

| Veld | Vorm |
|---|---|
| `enabled` | `boolean`. Bij `false` is al het andere leeg |
| `handles` | `string[]`: de namen die als de gebruiker tellen |
| `items` | `DayItem[]` (§5), zonder wat tot later verborgen is, met afspraken die binnen 30 minuten beginnen of bezig zijn |
| `plan` | `{ date, top: string[], blocks: { start, end, label, todoId }[], approved }` of `null` |
| `sent` | Wat vandaag verstuurd is, nieuwste eerst |
| `connectors` | `{ calendar, mail }`, elk `{ state, detail, checkedAt }` met `state` `off`, `ok`, `not_configured` of `error` |
| `rounds` | `{ system, name, state, nextRunAt, lastRunAt, lastStatus, model }[]` met `state` `active`, `inactive`, `needs_attention` of `archived`. `model` is `null` bij "Default model"; de instellingen tonen het veld niet (RG-25) |

De overige velden (`start`, `upcoming`, `unlisted`, `focus`, `cleanup`, `counts`, `done`, `close`) staan bij
[voor-jou](../voor-jou/spec.md) en [taken](../taken/spec.md). Is er nog geen My agent, dan is `enabled` waar en zijn
alleen `handles` gevuld.

### 7.3 De MCP-server `vandaag`

`today/mcp.ts` › `handleTodayMcp`, op `http://127.0.0.1:<poort>/bonzaiwork/today/mcp`.

| Verzoek | Antwoord |
|---|---|
| Zonder of met een verkeerd token (`Authorization: Bearer <token>`, vergeleken met `timingSafeEqual`) | 401 |
| `GET` | 405 met `allow: POST` |
| `DELETE` | 204 |
| `POST` met ongeldige JSON | 400 met JSON-RPC-fout `-32700` |
| Een bericht zonder `id` | Overgeslagen; is er niets te beantwoorden, dan 202 |
| Een reeks berichten | Een reeks antwoorden |
| `initialize` | De gevraagde protocolversie, anders `2025-06-18`; `capabilities: { tools: { listChanged: false } }`; `serverInfo: { name: "vandaag", version: "0.1.0" }` |
| `ping` | `{}` |
| `tools/list` | De dertien hulpmiddelen, ook als de agent uit staat |
| `tools/call` | `{ content: [{ type: "text", text }], isError? }` |
| Een andere methode | JSON-RPC-fout `-32601` |

Een weigering is een gewoon antwoord met `isError: true` en een zin: die van de `TodayError`, anders "Dat lukte niet:
…". De code van de fout gaat niet mee. Welke sessie aanroept, staat in `_meta["ai.opencode/sessionID"]`; dat vult de
engine in, niet de AI.

#### De lijst, letterlijk

`today/mcp.ts` › `TODAY_TOOLS`. `str`, `int` en `bool` zijn `{ type: "string" }`, `{ type: "integer" }` en
`{ type: "boolean" }`.

```ts
export const TODAY_TOOLS = [
  {
    name: "taken_lijst",
    description: "De open taken van de gebruiker uit alle breinen, in volgorde van urgentie, met id, brein, eigenaar en datum. Met alles=true ook de taken van het team zonder eigenaar.",
    inputSchema: { type: "object", properties: { alles: bool } },
  },
  {
    name: "taak_toevoegen",
    description: "Zet een taak in de eigen lijst van de gebruiker (taken.md). In een chat in een project komt hij in de eigen lijst van dat project; met project: in dat project; anders in het persoonlijke brein. Je zet nooit zelf een taak in de gedeelde lijst van het team: een taak delen doet de gebruiker in de app, en iets nieuws voor het team gaat via /delen. eigenaar is de @naam van wie het doet; datum als JJJJ-MM-DD; wacht_op=true als de gebruiker op iemand anders wacht.",
    inputSchema: { type: "object", properties: { tekst: str, project: { ...str, description: "Naam van het project; leeg voor het project van deze chat, of het persoonlijke brein" }, eigenaar: str, datum: str, wacht_op: bool }, required: ["tekst"] },
  },
  {
    name: "taak_afvinken",
    description: "Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt afgerond. Een taak van het team vink je niet af: dat doet de gebruiker in de app.",
    inputSchema: { type: "object", properties: { id: str }, required: ["id"] },
  },
  {
    name: "eerste_stap",
    description: "Schrijf bij een taak de eerste stap van ongeveer vijf minuten en één zin waarom deze taak nu. De gebruiker ziet dit bij 'Start hier'.",
    inputSchema: { type: "object", properties: { id: str, stap: str, waarom: str }, required: ["id", "stap"] },
  },
  {
    name: "dagplan_voorstellen",
    description: "Stel het dagplan voor: hooguit drie taak-id's als top, en blokken met van/tot (UU:MM), wat er gebeurt en optioneel de taak-id. De gebruiker keurt het goed met één klik.",
    inputSchema: {
      type: "object",
      properties: { top: { type: "array", items: str }, blokken: { type: "array", items: { type: "object", properties: { van: str, tot: str, wat: str, taak: str }, required: ["van", "tot", "wat"] } } },
      required: ["top"],
    },
  },
  {
    name: "agenda_lezen",
    description: "De afspraken uit de Outlook-agenda van de gebruiker voor de komende dagen (standaard 2, hooguit 7), met id, tijd, plaats en organisator. Alleen lezen.",
    inputSchema: { type: "object", properties: { dagen: int } },
  },
  {
    name: "mail_ongelezen",
    description: "De ongelezen mail uit de inbox van de gebruiker die je nog niet eerder kreeg (standaard 10, hooguit 20), met id, afzender, onderwerp en de tekst zonder geciteerde geschiedenis. Met opnieuw=true ook wat je al eerder zag. Alleen lezen.",
    inputSchema: { type: "object", properties: { max: int, opnieuw: bool } },
  },
  {
    name: "mail_lezen",
    description: "Eén mail in zijn geheel, met de id uit mail_ongelezen. Alleen lezen.",
    inputSchema: { type: "object", properties: { id: str }, required: ["id"] },
  },
  {
    name: "bericht_melden",
    description: "Meld een mail die de gebruiker zelf nodig heeft. De gebruiker ziet een kaart met jouw 'waarom' en het concept, en verstuurt zelf. id is de mail-id uit mail_ongelezen. van is de naam van de afzender zoals de gebruiker die kent. link is het webadres van de mail als je dat hebt.",
    inputSchema: { type: "object", properties: { id: str, titel: str, van: str, waarom: str, concept: str, link: str }, required: ["id", "titel", "van", "waarom"] },
  },
  {
    name: "voorbereiding_melden",
    description: "Zet de voorbereiding voor een afspraak klaar (Markdown, hooguit tien regels), met de id uit agenda_lezen. De kaart verschijnt een halfuur voor de afspraak.",
    inputSchema: { type: "object", properties: { afspraak_id: str, voorbereiding: str }, required: ["afspraak_id", "voorbereiding"] },
  },
  {
    name: "belofte_voorstellen",
    description: "Stel een belofte met een datum voor die je in een bericht of notitie vond. wie is 'ik' (de gebruiker beloofde het) of 'ander' (iemand beloofde het aan de gebruiker). De gebruiker beslist op een kaart; zet de belofte nooit zelf als taak.",
    inputSchema: { type: "object", properties: { tekst: str, wie: { ...str, enum: ["ik", "ander"] }, persoon: str, datum: str, bron: { ...str, enum: ["mail", "notities"] }, bron_id: str, brein: str, link: str }, required: ["tekst", "wie", "bron", "bron_id"] },
  },
  {
    name: "inbox_lezen",
    description: "De geparkeerde gedachten van de gebruiker (inbox.md in het persoonlijke brein), elk met een id.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "inbox_afhandelen",
    description: "Haal één geparkeerde gedachte uit de inbox, nadat je haar als taak of notitie op de juiste plek hebt gezet.",
    inputSchema: { type: "object", properties: { id: str }, required: ["id"] },
  },
];
```

Met `bonzaiworkTeamKnowledge` uit geeft `tools/list` voor vier hulpmiddelen een andere beschrijving. Het schema blijft
gelijk:

- `taken_lijst`: "De open taken van de gebruiker in de eigen lijsten, in volgorde van urgentie, met id, brein, eigenaar
  en datum."
- `taak_toevoegen`: "Zet een taak in de eigen lijst van de gebruiker (taken.md), in het genoemde of huidige project,
  anders in het persoonlijke brein."
- `taak_afvinken`: "Vink een eigen taak af. Alleen als de gebruiker dat vraagt of als je de taak aantoonbaar zelf hebt
  afgerond."
- `belofte_voorstellen`: "Stel een belofte met een datum voor die je in een mail vond. De gebruiker beslist op een
  kaart; zet de belofte nooit zelf als taak."

#### Wat ze teruggeven

"Vraagt" is de toestemming in een gewone sessie.

| Hulpmiddel | Standaard en grens | Antwoord | Weigert met | Vraagt |
|---|---|---|---|---|
| `taken_lijst` | 80 eigen; met `alles` ook 40 van het team zonder eigenaar | "Vandaag is `<datum>`. Open taken van de gebruiker (N):" en regels `- id · tekst · datum <d>` (of `wacht op, tot <d>`) `· brein · @eigenaar · pad · team` (of `eigen`). Met `alles` volgt, als er zulke taken zijn, een lege regel en een tweede kop "Van het team, zonder eigenaar (N):" met dezelfde soort regels. Allebei leeg: "Er staan geen open taken." | – | nee |
| `taak_toevoegen` | Plek: `project`, anders het project van de sessie, anders My agent. Tekst 500 tekens (`TODO_TEXT_MAX`), de rest wordt afgekapt | "Taak `<id>` staat in de eigen lijst van `<project of Mijn agent>` (`<pad>`). Alleen de gebruiker ziet hem", met teamkennis aan gevolgd door "; delen met het team doet de gebruiker in de app" | "Dat project ken ik niet. Noem het project zoals het in de app heet, of laat project leeg."; "Een taak heeft tekst nodig."; "Gebruik een datum als 2026-11-20."; "Je agent is er nog niet, dus er is nog geen plek voor deze taak."; "Dit project heeft geen eigen takenlijst in Mijn agent."; "Dit brein is alleen-lezen."; "De taak kon niet worden opgeslagen." | nee |
| `taak_afvinken` | – | "Afgevinkt: `<tekst>`" | Bij een taak van het team de zin hieronder; "Deze taak staat niet meer in het brein."; "Dit brein is alleen-lezen."; "Deze taak is intussen veranderd; kijk opnieuw." | nee |
| `eerste_stap` | Stap 300, reden 200 tekens | "De eerste stap staat bij de taak." | "Deze taak staat niet meer in het brein." | nee |
| `dagplan_voorstellen` | 3 taken, 12 blokken, 120 tekens per blok. Tijden volgens `/^\d{1,2}:\d{2}$/`; verder geen controle (FR-064) | "Het dagplan staat bij de gebruiker ter goedkeuring." | "Teamkennis staat uit." (het huidige plan is verborgen) | nee |
| `agenda_lezen` | 2 dagen; 1 tot 7, elk 24 uur vanaf nu; ook wat tot een uur geleden eindigde | Regels `- id · datum tijd–tijd` (of `datum hele dag`) `· titel · plaats · van organisator`. Leeg: "Geen afspraken in deze periode." | Uit of niet ingesteld; anders de uitleg van de storing | **ja** |
| `mail_ongelezen` | 10; 1 tot 20; 1.500 tekens per mail | Per mail `## onderwerp`, `id:`, `van:`, `ontvangen:`, `link:` en de tekst, gescheiden door `---`. Leeg: "Geen nieuwe ongelezen mail sinds de vorige ronde.", met `opnieuw` "Geen ongelezen mail." | Als bij `agenda_lezen` | **ja** |
| `mail_lezen` | 8.000 tekens | `## onderwerp`, `van:` en de tekst | "Die mail is niet gevonden. Gebruik de id uit mail_ongelezen."; een fout van de server als "Dat lukte niet: …". De stand van mail verandert niet | **ja** |
| `bericht_melden` | Titel 200, van 120, waarom 300, concept 6.000 tekens | "De kaart staat bij de gebruiker.", "De kaart is bijgewerkt." of "De gebruiker heeft dit bericht al afgehandeld; er komt geen nieuwe kaart." | "Geef de id van het bericht en waarom het de gebruiker nodig heeft."; "Geef de afzender van de mail in van."; mail uit of niet ingesteld | nee |
| `voorbereiding_melden` | 6.000 tekens | "De voorbereiding staat klaar; de kaart verschijnt een halfuur voor de afspraak." Ook als de kaart al is weggeklikt of de afspraak een hele dag duurt, en er dus geen kaart komt (RG-23) | "Die afspraak staat niet in de agenda van de komende week. Gebruik de id uit agenda_lezen."; agenda uit of niet ingesteld | nee |
| `belofte_voorstellen` | Tekst 300, persoon 80 tekens. Alles behalve `ander` telt als "ik"; alles behalve `mail` als notities. Een onbekend `brein` geeft zonder fout geen project | "Het voorstel staat bij de gebruiker; zet de belofte niet zelf als taak." of "De gebruiker besliste hier al over." | "Geef de belofte in één zin en de id van het bericht waar ze staat."; een verkeerde datum; "Teamkennis staat uit." (bron notities) | nee |
| `inbox_lezen` | – | Regels `- id · tekst`. Leeg: "De inbox is leeg." | – | nee |
| `inbox_afhandelen` | – | "Uit de inbox gehaald." | "Die gedachte staat niet (meer) in de inbox." | nee |

Een project (`project`, `brein`) zoekt `projectNamed` in deze volgorde: leeg, of een naam die begint met "persoonlijk",
"mijn" of "eigen", is My agent; dan het id; dan de hele naam; dan een deel van de naam. Hoofdletters tellen bij de naam
niet, en er moet er precies één passen (FR-036).

Vaste zinnen:

- Agent uit, bij elk hulpmiddel: "De agent op Vandaag staat uit. De gebruiker zet hem aan bij Instellingen → Agent op
  Vandaag."
- Koppeling uit: "De koppeling met de agenda staat uit. De gebruiker zet haar aan bij Instellingen → Agent op Vandaag.",
  of met "mail" in plaats van "de agenda". Niet ingesteld: "De koppeling met de agenda is nog niet ingesteld."
- Een taak van het team afvinken (`TEAM_TODO_REFUSAL`): "Deze taak staat in de gedeelde lijst van het team. Afvinken
  doet de gebruiker zelf in de app (Taken of Vandaag); zeg de gebruiker dat de taak klaar lijkt. Iets nieuws voor het
  team gaat via /delen."
- Onbekende naam: "Onbekend hulpmiddel `<naam>`."

### 7.4 Toestemming

`enginePermissions()` geeft altijd drie regels, ook als de agent uit staat: `vandaag_agenda_lezen`,
`vandaag_mail_ongelezen` en `vandaag_mail_lezen`, elk met `resource: "*"` en `effect: "ask"`. De bundel zet ze achter
die van de breinen. Hoe de engine regels weegt, staat in [engine-en-toegang](../engine-en-toegang/spec.md).

`answerOwnReads` gebruikt twee routes van de engine:

- `GET /api/session/<id>/permission`. Het antwoord is een lijst, of een object met de lijst in `data`. Per vraag telt
  `id` en `action` (of `permission`).
- `POST /api/session/<id>/permission/<vraag>/reply` met `{ "decision": "once", "reply": "once" }`.

### 7.5 Systeemroutines

`TodayRoutines` in `today/hooks.ts`, geleverd door `routines/routines.ts`:

| Methode | Wat |
|---|---|
| `ensureSystem(spec)` | Maakt de routine, of werkt opdracht, naam, project en breinen bij |
| `removeSystem(prefix)` | Verwijdert routines en hun uitvoeringen waarvan de sleutel zo begint |
| `setSystemModel(prefix, model)` | Zet het model van al die routines |
| `runSystem(system)` | Start nu, ook een gepauzeerde; `null` als ze niet bestaat |
| `systemRoutines(prefix)` | De routines met hun stand en laatste uitvoering |
| `liveSystemRuns()` | De lopende uitvoeringen met hun sessie, project en sleutel |

De schema's (`today/agent.ts` › `roundSpecs`), met `B` en `E` voor begin en einde van de werktijd, op maandag tot en met
vrijdag:

| Sleutel | Naam | Schema | Bij 8 tot 18 |
|---|---|---|---|
| `agent.ochtend` | "Agent: ochtend" | `weekly`, uur `B`, minuut 0 | 08:00 |
| `agent.tussendoor` | "Agent: tussendoor" | `interval`, `everyHours: 2`, `startHour: min(B + 2, 22)`, `endHour: max(startHour + 1, E)` | 10:00, 12:00, 14:00, 16:00 |
| `agent.avond` | "Agent: avond" | `weekly`, uur `max(0, min(E − 1, 23))`, minuut 30 | 17:30 |

### 7.6 De opdrachten, letterlijk

Uit `today/agent.ts`. De voorwaarden staan er als code in: `settings.mail` en `settings.calendar` zijn de schakelaars,
`teamKnowledge` de vlag, `start` en `end` de werktijd. In de laatste vaste regel staat in de code een verzonnen naam; hier
staat daarvoor "[voorbeeldnaam]" (BG-18).

De vaste regels, `RULES`:

```text
Regels voor elke ronde:
- Je werkt op de achtergrond. Stel geen vragen en wacht nergens op; rond af met één korte zin over wat je meldde.
- Je verstuurt nooit zelf iets. Een antwoord schrijf je als concept in `bericht_melden`; de gebruiker verstuurt het met één klik.
- Meld alleen wat de gebruiker zelf moet doen of weten. Nieuwsbrieven, meldingen van systemen, cc's zonder vraag en draadjes die al beantwoord zijn sla je over. Bij twijfel: niet melden.
- Hooguit vijf berichten per ronde, de belangrijkste eerst. Elk bericht krijgt één regel "waarom" in gewone woorden.
- Een concept is kort, in de toon van de gebruiker, in de taal van het bericht, zonder aanhef-clichés. Weet je het antwoord niet, schrijf dan geen concept.
- Een belofte met een datum ("ik stuur het vrijdag", "je krijgt het donderdag") meld je met `belofte_voorstellen`; zet haar nooit zelf als taak.
- Gebruik de id's precies zoals de tools ze geven.
- In `van` en `persoon` staat een naam die de gebruiker kent (zoals "[voorbeeldnaam]"), nooit een id.
```

De bronnen:

```ts
function sources(settings: TodaySettings): string {
  const parts: string[] = [];
  if (settings.mail) parts.push("- Mail: `mail_ongelezen` (hooguit 15), en `mail_lezen` alleen voor een bericht dat je wilt melden.");
  if (settings.calendar) parts.push("- Agenda: `agenda_lezen` voor vandaag en morgen.");
  return parts.length ? parts.join("\n") : "- Er zijn geen koppelingen aan: werk alleen met de taken.";
}
```

De ochtend, de tussenronde en de avond:

```ts
  const start = settings.workStartHour;
  const end = settings.workEndHour;
  const morning = `Je bent de persoonlijke agent van de gebruiker en doet de ochtendronde. Het doel: de gebruiker hoeft niet te kiezen waar hij begint.

Bronnen:
- Taken: \`taken_lijst\` geeft de open taken van de gebruiker${teamKnowledge ? " over alle breinen" : ""}, al in de volgorde van urgentie.
${sources(settings)}

Doe dit, in deze volgorde:
1. Lees de taken. Kies de drie die vandaag het meest tellen (te laat, vandaag, iemand wacht, een afspraak vandaag hangt ervan af).
2. Schrijf voor elk van die drie met \`eerste_stap\` één eerste stap van ongeveer vijf minuten (concreet: "open de offerte en vul de drie bedragen in", niet "werk aan de offerte") en één zin waarom deze taak nu.
3. Stel met \`dagplan_voorstellen\` een dagplan voor: de drie taken als top, en blokken in de gaten van de agenda tussen ${start}:00 en ${end}:00. Plan hooguit de helft van de vrije tijd vol.
${settings.calendar ? "4. Schrijf voor elke afspraak van vandaag met andere deelnemers een voorbereiding met `voorbereiding_melden`: doel, wat de gebruiker moet weten of beslissen, open punten uit de breinen. Hooguit tien regels.\n" : ""}${settings.mail ? `${settings.calendar ? "5" : "4"}. Loop de ongelezen berichten na en meld wat de gebruiker nodig heeft met \`bericht_melden\`, met een concept waar dat kan.\n` : ""}
${RULES}`;

  const between = `Je bent de persoonlijke agent van de gebruiker en doet een tussenronde. Kort en goedkoop: alleen wat nieuw is sinds de vorige ronde.

Bronnen:
${sources(settings)}
- Taken: \`taken_lijst\` alleen als je een belofte of een verlopen afspraak wilt nagaan.

Doe dit:
1. Loop de ongelezen berichten na en meld wat de gebruiker nodig heeft met \`bericht_melden\`, met een concept waar dat kan. Wat je al eerder meldde, meld je niet opnieuw: dezelfde id geeft geen tweede kaart.
2. Meld beloftes met een datum die je in die berichten vindt met \`belofte_voorstellen\`.
3. Staat er in \`taken_lijst\` een taak "wacht op" waarvan de datum voorbij is, en weet je via welk gesprek dat liep, meld dat gesprek dan met een kort concept voor een herinnering.
Is er niets nieuws, meld dan niets.

${RULES}`;

  const evening = `Je bent de persoonlijke agent van de gebruiker en doet de avondronde: opruimen, zodat morgen leeg begint.

Doe dit:
1. Lees de geparkeerde gedachten met \`inbox_lezen\`. Deel elke gedachte in:
   - een taak: \`taak_toevoegen\` in ${teamKnowledge ? "het brein waar hij hoort (`breinen_lijst` geeft de breinen; twijfel je, dan het persoonlijke brein)" : "de eigen lijst van het bijbehorende project, of anders in het persoonlijke brein"}, met een datum als die genoemd is;
   - een idee of notitie: schrijf het in het persoonlijke brein met \`persoonlijk_brein_schrijven\` of \`persoonlijk_brein_bewerken\`, bij voorkeur in \`ideeen.md\`;
   - daarna \`inbox_afhandelen\` met de id van de gedachte. Begrijp je een gedachte niet, laat haar dan staan.
2. Op vrijdag: loop met \`taken_lijst\` de taken na die geen datum hebben en al lang open staan, en zet de vijf oudste in één notitie \`nog-relevant.md\` in het persoonlijke brein, als lijst met de vraag of ze nog gelden. Vink zelf niets af.

${RULES}`;
```

Met teamkennis uit noemt de avondopdracht `breinen_lijst` niet; dat hulpmiddel is dan geweigerd
(`brains/server-hooks.ts` › `PERSONAL_ENGINE_PERMISSIONS`). `persoonlijk_brein_schrijven` en `persoonlijk_brein_bewerken`
komen van de MCP-server `breinen` (`brains/mcp.ts`); er is geen regel die ze laat vragen of weigert. Zie
[my-agent](../my-agent/spec.md).

Twee andere opdrachten staan in hetzelfde bestand en horen elders: `startPrompt`, waarmee een sessie bij een taak
begint, bij [voor-jou](../voor-jou/plan.md), en `cleanupPrompt`, om losse zinnen op te ruimen, bij
[taken](../taken/spec.md).

### 7.7 De server voor Microsoft 365

`today/connectors.ts` › `createMs365`. De namen en velden zijn die van `@softeria/ms-365-mcp-server`, gelezen in de
broncode daarvan en niet tegen een echt account geprobeerd (het plan §9).

| Methode | Hulpmiddel | Invoer |
|---|---|---|
| `events(van, tot)` | `get-calendar-view` | `startDateTime`, `endDateTime` (ISO), `top: 50`, `select: "id,subject,start,end,isAllDay,location,organizer,webLink,isCancelled"`, `orderby: "start/dateTime"` |
| `unread(n)` | `read-mail-text` | `folderId: "inbox"`, `top` (1 tot 20), `filter: "isRead eq false"`, `maxChars: 1500` |
| `unread(n)`, na een weigering | `list-mail-messages` | `filter: "isRead eq false"`, `top`, `orderby: "receivedDateTime desc"`, `select: "id,subject,from,receivedDateTime,bodyPreview,webLink"` |
| `message(id)` | `read-mail-text` | `messageIds: [id]`, `maxChars: 8000` |
| `message(id)`, na een weigering | `get-mail-message` | `message-id` |
| `reply(id, tekst)` | `reply-mail-message` | `message-id`, `body: { comment: tekst }` |
| `check()` | `get-calendar-view` | Als `events`, voor de komende 24 uur |

**Antwoorden lezen.** De tekst van het antwoord is JSON: een lijst, of een object met de lijst in `value`, `messages` of
`data`. Iets anders geeft een lege lijst, geen fout; een test noemt de koppeling dan "Working" met 0 (RG-22).

- `parseEvents`: zonder id, begin of einde valt een afspraak weg, net als een geannuleerde. Een lege titel wordt
  "Afspraak". Gesorteerd op begin. Een tijd zonder zone, of met UTC, is UTC; met een andere genoemde zone is het de tijd
  van deze computer (RG-16).
- `parseMails`: de tekst komt uit `text`, anders `bodyPreview`, anders `body.content`. Een lege afzender wordt
  "onbekend", een leeg onderwerp "(geen onderwerp)".

**Fouten** (`ConnectorError`):

| Code | Wanneer | Zin |
|---|---|---|
| `not_configured` | Lege opdracht | "Er is geen opdracht ingesteld voor de MS365-koppeling." |
| `failed` | Programma start niet | "De MS365-koppeling start niet: `<fout>`" |
| `failed` | Programma stopte | "De MS365-koppeling is gestopt (code `<code>`)." |
| `failed` | Fout in het protocol | De zin van de server, anders "De MS365-koppeling gaf een fout." |
| `failed` | Andere HTTP-status | "De MS365-server op `<adres>` gaf `<status>`." |
| `failed` | Niet bereikbaar | "De MS365-server op `<adres>` is niet bereikbaar (`<reden>`)." |
| `failed` | Geen JSON; geen antwoord; sessie weg | "De MS365-server gaf een antwoord dat geen JSON is."; "De MS365-server gaf geen antwoord."; "De MS365-server kent de sessie niet meer." |
| `timeout` | Geen antwoord binnen 45 seconden | "De MS365-koppeling antwoordde niet op tijd." |
| `refused` | 401 of 403 | "De MS365-server op `<adres>` vraagt om inloggen (`<status>`). BonzaiWork stuurt geen token mee; laat de server zelf ingelogd zijn." |
| `refused` | Het hulpmiddel weigert (`isError`) | De woorden van de server, hooguit 600 tekens, anders "`<naam>` mislukte." |

Alleen `refused` leidt bij mail tot de tweede poging. Een 401 of 403 telt daar ook als `refused`, dus dan volgt één
vergeefse extra aanroep (afgeleid).

### 7.8 De interface van de app

`app/backend/types.ts` › `TodayBackend`. De live-versie is `app/backend/live/today.ts` › `createTodayClient`.

| Methode | Route | Time-out |
|---|---|---|
| `view()` | `GET /bonzaiwork/today` | 30 s |
| `settings()` geeft `TodaySettingsView` (`{ settings, killed }`) | `GET …/settings` | 30 s |
| `setSettings(patch)` | `PUT …/settings` | 30 s |
| `checkConnectors()` | `POST …/connectors/check` | 90 s |
| `runRound(system)` | `POST …/rounds/run` | 60 s |
| `send(key, text of null)` | `POST …/items/send`; `null` stuurt geen `text` mee | 90 s |
| `dismiss(key)`, `later(key)`, `accept(key)` | `POST …/items/…` | 30 s |
| `decidePlan("approve" of "drop")` | `POST …/plan` | 30 s |
| `addTodo`, `setDone`, `shareTodoPreview`, `shareTodo`, `cleanup` | zie [taken](../taken/spec.md) | 30 s; `setDone` en `shareTodo` 240 s |
| `skip`, `park`, `focus`, `stopFocus`, `closeDay` | zie [voor-jou](../voor-jou/spec.md) | 30 s |

- Kent de server de functie niet, dan geeft elke methode `today_unavailable` (404) zonder verzoek.
- De app leest antwoorden met de lezers van `@bonzaiwork/today/model`, zodat beide kanten dezelfde vorm kennen. Een
  antwoord zonder de verwachte taak, sessie of focus geeft `invalid_response`.
- Een 503 omdat de server of engine nog start, wacht en probeert het opnieuw (`app/backend/live/http.ts`).

De zin bij een foutcode komt eerst uit `app/copy/server.ts` (`sentenceFor`), en alleen voor een onbekende code van de
server:

| Code | Zin in de app |
|---|---|
| `today_off` | "Your agent is off. Turn it on in Settings › For you and Tasks." |
| `connector_off` | "This connection is off. Turn it on in Settings › For you and Tasks." |
| `connector_not_configured` | "This connection is not set up yet. Set it up in Settings › For you and Tasks." |
| `send_failed` | "Could not send it. Try again." |
| `mail_failed` | "Your mail cannot be read right now. Try again shortly." |
| `calendar_failed` | "Your calendar cannot be read right now. Try again shortly." |
| `invalid_body` | "This information is not valid. Check what you entered." |
| `item_not_found` | "This card is no longer there." |
| `no_reply` | "There is no reply to send on this card." |
| `empty_reply` | "Write a reply first." |
| `round_not_found` | "This round of your agent no longer exists." |
| `not_a_commitment` | "This card is not a commitment you made." |
| `feature_disabled` | "This is not available in this version of Bonzai yet." |
| `today_unavailable` | "This version of the local server does not have For you and Tasks yet. Update Bonzai." |
| `read_only` | "This computer is read-only." |

`today_failed` en `unsafe_note` hebben geen eigen zin; daar toont de app het Nederlands van de server.
`meeting_not_found`, `invalid_item` en `team_todo` komen alleen bij de AI.

### 7.9 Gebeurtenissen

Dit onderwerp stuurt geen gebeurtenissen naar de app; de app vraagt elke 15 seconden de dag op. In het logboek van de
server staan: "Vandaag failed to start", "Vandaag not reconciled", "Vandaag route failed", "Vandaag could not be saved",
"Calendar not read", "Round question not answered" en "Reply sent from Vandaag". De laatste noemt alleen `via`.

## 8. Achtergrondwerk en tijden

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Afstemmen | bij de start, na 5 s (vast), elke 30 s | `reconcileEveryMs` | `today/hooks.ts` |
| Eigen leesvragen beantwoorden | elke 1,5 s | `permissionPollMs` | `today/hooks.ts` |
| Grootte van een verzoek | 64 KiB | `BODY_LIMIT` | `today/hooks.ts` |
| Agenda op de achtergrond | hooguit elke 5 minuten | `MEETINGS_EVERY_MS` | `today/service.ts` |
| Hoe ver de agenda leest | 8 dagen, vanaf een uur geleden | `MEETING_HORIZON_MS` | `today/service.ts` |
| Kaart van een afspraak | vanaf 30 minuten vooraf | `MEETING_LEAD_MS` | `today/rank.ts` |
| Antwoord van Microsoft 365 | 45 s **per bericht**, geen herhaling | `timeoutMs` | `today/connectors.ts` |
| Afspraken per keer | 50 | `top` in `events` | `today/connectors.ts` |
| Tekst per mail | 1.500 in de lijst, 8.000 bij één mail | `maxChars` | `today/connectors.ts` |
| Sessie van een adres vergeten | één keer opnieuw | `retry` in `request` | `today/connectors.ts` |
| Kaarten | 60 | `MAX_ITEMS` | `today/store.ts` |
| Afgehandelde sleutels | 45 dagen | `KEEP_DISMISSED_MS` | `today/store.ts` |
| Gelezen mail | 14 dagen, 1.000 stuks | `KEEP_SEEN_MS`, `MAX_SEEN` | `today/store.ts` |
| Gedane taken en verstuurde antwoorden | 14 dagen, laatste 200 | `KEEP_SEEN_MS`, `slice(-200)` in `prune` | `today/store.ts` |
| Afspraak in de opslag | tot een uur na het einde | `prune` | `today/store.ts` |
| Ronde te laat | na 10 minuten overgeslagen | `MISSED_AFTER_MS` | `routines/routines.ts` |
| Klok van de planner | elke 30 s | `tickMs` | `routines/routines.ts` |
| Wachten op de breinen | 20 s | `mcpWaitMs` | `routines/routines.ts` |
| Uitvoeringen bewaard | 50 per routine | `RUNS_KEPT` | `routines/routines.ts` |
| Dag verversen in de app | elke 15 s en bij terugkeer naar het venster; 5 s vers | `useToday` | `app/backend/queries.ts` |
| Instellingen in de app | 30 s vers, geen klok | `useTodaySettings` | `app/backend/queries.ts` |
| Bestaat de functie | 5 s | `probe` | `app/backend/live/http.ts` |
| Time-outs van de app | 30, 60, 90 en 240 s | §7.8 | `app/backend/live/today.ts` |

De 45 seconden gelden per bericht. De eerste aanroep wacht eerst op `initialize` en daarna op het hulpmiddel zelf, en
bij mail kan er een tweede poging volgen. Een eerste aanroep kan dus langer dan 45 seconden duren en in theorie langer
dan de 90 seconden van de app (afgeleid).

Kosten zijn geschat en niet gemeten (het plan §5): per ronde vast ongeveer 1.700 tokens voor deze hulpmiddelen, 800 voor
die van de breinen en 500 tot 700 voor de opdracht; 15 mails zijn ongeveer 6.500 tokens.

## 9. De app

### 9.1 Het scherm

`app/features/today/agent-settings.tsx` › `AgentAppSection`, in Settings, groep "For you and Tasks"
(`#/instellingen/agent`). `app/features/settings/app-settings.tsx` zet eronder `DreamingSection`
([dromen](../dromen/spec.md)) en `RoutinesLinkSection`. De pagina My agent heeft een rij "Tasks, mail and daily rounds"
die ernaartoe gaat (`app/features/brain/personal-page.tsx`).

| Deel | Wat er staat |
|---|---|
| Kop "For you and Tasks" | Schakelaar "Your agent works on For you and Tasks"; daaronder, met de agent aan, "Model for rounds" en "You @name in tasks" |
| "Connections" | "Outlook calendar" en "Outlook mail", elk met stand en schakelaar; knop "Test connections"; "Instruction or address for Microsoft 365"; de zin "Your agent only reads. You send it with one click on the card." |
| "Rounds" | Per ronde de naam, "Next `<wanneer>`" of "Paused" of de chip "Needs attention", en "Run now" |

De teksten staan in `app/copy.ts` › `copy.today.settings`. Een tekstveld is `InlineTextRow` uit
`app/features/settings/shared.tsx`: "Edit", dan Enter of "Save" om te bewaren en Esc of "Cancel" om te stoppen; daarna
gaat de focus terug naar "Edit".

| Stand | Wat de gebruiker ziet |
|---|---|
| Leeg | Agent uit: alleen de schakelaar. Agent aan zonder My agent: een lege lijst onder "Rounds" (afgeleid) |
| Laden | Een grijs vlak op de plek van de schakelaar |
| Bezig | Schakelaars en "Test connections" reageren niet tot het antwoord er is |
| Fout bij een schakelaar | De zin onder de eerste rij, met `role="alert"`, ook als de schakelaar onder "Connections" stond |
| Fout in een tekstveld | Bij het veld zelf, en ook onder de eerste rij, want beide gebruiken `change` |
| Fout bij "Test connections" of "Run now" | Via `reportFailure`: een balk bovenaan de werkplek (`FailureNotice`, `role="alert"`), tot de gebruiker haar sluit of er een nieuwere komt (FR-091). Een koppeling die niet werkt is geen fout van de test: dan staat er "Tested" en op de rij "Not working" |
| Instellingen niet te lezen | Geen eigen melding; het grijze vlak blijft staan (afgeleid) |
| Op slot: server kent de functie niet | "Not in this version yet · update Bonzai" |
| Op slot: vast uit | "Turned off by your administrator; only they can turn it on." |
| Alleen lezen | De schakelaar is gewoon te gebruiken; de weigering volgt na de klik |

De uitleg bij een koppeling (`detail`) staat bij "Working" achter een punt en bij "Not working" alleen in de tooltip.

De kaarten voor mail, afspraken en beloftes (`app/features/today/world-cards.tsx`), het dagplan en "Start here" horen
bij [voor-jou](../voor-jou/spec.md). In een sessie heeft de app geen eigen woorden voor de dertien hulpmiddelen: een
stap valt onder de algemene regel voor koppelingen in `app/lib/tools.ts` › `describeTool`, met de naam van de MCP-server
en die van het hulpmiddel. De vraag om toestemming is de gewone kaart van [chat](../chat/spec.md).

### 9.2 Gegevens

| Onderdeel | Waarde |
|---|---|
| Capability | `today`. Waar als `GET /bonzaiwork/today/settings` binnen 5 seconden iets anders geeft dan 404, 405 of een fout zonder status (`app/backend/live/index.ts`, `probe`) |
| Query's | `keys.today` = `["today"]` (`useToday`); `keys.todaySettings` = `["today", "settings"]` (`useTodaySettings`). Beide staan uit zonder de capability |
| Na een wijziging | Het antwoord gaat in `keys.todaySettings`; daarna worden `keys.today` (dus ook de instellingen) en `keys.allRoutines` ververst |
| Teamkennis uit | `app/backend/knowledge-backend.ts` › `limitToday` en `app/backend/knowledge.ts` › `personalToday` filteren nog eens: geen beloftes uit notities, geen plan met een verborgen taak, geen delen |
| Op het apparaat | Niets in de live-versie. De demo gebruikt localStorage |

### 9.3 De demo

**[DEMO]** `app/backend/demo/today.ts` › `createDemoToday`.

- Bewaart onder `<opslagsleutel>.today.<stand>` in localStorage, met `version: 3`, en begint elke dag opnieuw.
- `?agent=uit`, `?agent=leeg` en `?agent=avond` kiezen een stand; zonder keuze staan agent, agenda en mail aan.
- Toont vaste kaarten en drie vaste rondes (volgende over 20, 1 en 7 uur).
- Een test geeft "1 afspraak in de komende 24 uur" en "2 ongelezen (van de nieuwste 5)". "Run now" doet niets.
- `killed` is altijd `false`, instellingen worden niet gecontroleerd, en "Later" duurt 20 uur in plaats van tot
  morgenochtend.
- Er is geen MCP-server, geen planner en geen verbinding. De demo bewijst dus alleen het scherm.

## 10. Schakelaars en koppelpunten

| Schakelaar | Standaard | Gevolg |
|---|---|---|
| `settings.enabled` | uit | Hulpmiddelen en rondes |
| `settings.calendar`, `settings.mail` | uit | De koppeling in de opdrachten. Uit: haar hulpmiddelen blijven zichtbaar voor de AI maar weigeren, en versturen wordt geweigerd. Bestaande kaarten voor mail en beloftes en opgeslagen voorbereidingen blijven staan (RG-08). Agenda uit: de afspraken gaan bij de volgende keer ophalen uit het geheugen, dus kaarten zonder voorbereiding verdwijnen |
| `BONZAIWORK_TODAY=0` | niet gezet | Vast uit, `killed: true`. Alleen de waarde `0` telt |
| `bonzaiworkTeamKnowledge` | uit | **[VLAG UIT]** Aan: gedeelde breinen voor de rondes, "over alle breinen" in de ochtendopdracht, een andere zin in de avondopdracht, beloftes uit notities, taken van het team in `taken_lijst` |
| `BONZAIWORK_STATE_DIR` | `~/.bonzaiwork` | Waar `today.json` staat |

| Koppelpunt | Wat | Eigenaar |
|---|---|---|
| Host van de server | `port`, `readOnly`, `workspaces()`, `updateEngineMcp()`, `engineRequest()`, `log()` | [upstream-fork](../upstream-fork/spec.md) |
| Systeemroutines | §7.5 | [routines](../routines/spec.md) |
| Breinen en projecten | `todayAccess`: `brains()`, `projects()`, `projectOfSession()`, `author()`, `changed()`, `share()`, `check()` en `teamKnowledge`; de vorm staat in het [plan van taken](../taken/plan.md) §4.3 | [my-agent](../my-agent/spec.md), [projecten](../projecten/spec.md), [teamkennis](../teamkennis/spec.md) |
| Vastleggen | `changed(brainId)` na een wijziging in `inbox.md` of een takenlijst | [my-agent-opslag](../my-agent-opslag/spec.md) |
| Toestemmingsregels | §7.4 | [engine-en-toegang](../engine-en-toegang/spec.md) |
| Model | Provider `litellm` met een vrij ingevulde naam | [litellm-en-keys](../litellm-en-keys/spec.md), [modellen](../modellen/spec.md) |
| Kaarten en dagplan | `TodayView` | [voor-jou](../voor-jou/spec.md) |
| Taken | `add`, `setDone`, `scan` in de dienst | [taken](../taken/spec.md) |

## 11. Ontwerpkeuzes en wat niet gekozen is

`T…` verwijst naar het plan §1. "Niet gekozen" noemt alleen wat een bron noemt.

| Keuze | Waarom | Niet gekozen, en waarom niet | Bron |
|---|---|---|---|
| De AI heeft geen hulpmiddel dat verstuurt; de server verstuurt na een klik | Dan is het een eigenschap van de bouw. Misleidende tekst in een mail levert hooguit een voorstel op | De AI laten versturen: een vergissing gaat dan meteen naar buiten | `T7`, [`alleen-gebruiker-verstuurt`](../../kennisbank/knowledge/besluiten/functies/alleen-gebruiker-verstuurt.md) |
| De AI krijgt een kleine, eigen set hulpmiddelen; de server van Microsoft 365 blijft daarachter | Anders kreeg de AI ook de hulpmiddelen die versturen of wijzigen | De server van Microsoft 365 rechtstreeks in de engine zetten | het plan §3, opmerking in `today/connectors.ts` |
| Rondes lezen mail en agenda zonder klik; een gewone sessie vraagt | Een ronde loopt op de achtergrond; er is niemand om te klikken. In een sessie kan een andere tekst de AI sturen | Overal vragen, of nergens | `T7` |
| Een ronde herkennen aan de planner | De AI kan dat niet nabootsen | Reden en alternatief niet vastgelegd | code: `answerOwnReads` |
| Een ronde is een gewone routine en een gewone sessie | De gebruiker ziet haar op de pagina Routines, kan tijd en model kiezen, en haar verbruik staat bij My agent | Een eigen planner voor de agent: niet vastgelegd waarom niet | het plan §5 |
| Opdracht van het systeem, tijd, model en pauze van de gebruiker | De opdracht moet met de app mee kunnen veranderen zonder de keuzes van de gebruiker te wissen | – | het plan §5 |
| Een belofte is een voorstel | Een verkeerde taak kost meer vertrouwen dan een klik | Meteen een taak maken | `T6` |
| De AI zet taken alleen in een eigen lijst en vinkt geen taak van het team af | Anders gaat er iets naar het team zonder handeling van de gebruiker | Een taak rechtstreeks bij het team zetten | `fase 6/T8`, [`ai-deelt-niets-zonder-kaart`](../../kennisbank/knowledge/besluiten/breinen/ai-deelt-niets-zonder-kaart.md) |
| Microsoft 365 loopt via een lokale server | Geen verkeer door de cloud van OpenWork (E6) | De koppeling in die cloud | `T8` in het plan |
| Eén instelling voor een opdracht of een adres | Wie de server al draait, bijvoorbeeld in een container, hoeft hem niet dubbel te starten | De HTTP-stand van het standaardpakket: die vraagt per verzoek een token | het plan §3 |
| Alles uit tot de gebruiker het aanzet, ook per koppeling | De bron geeft geen uitgebreide reden | – | `T10` |
| `gpt-6-luna` voor de rondes | Reden niet vastgelegd. Bij de voorkeursmodellen bewust zo gelaten: een ronde volgt het standaardmodel niet, tenzij de gebruiker haar op de pagina Routines op "Default model" zet (FR-092) | Het standaardmodel van het project | `T11`, [`voorkeursmodellen`](../../kennisbank/knowledge/besluiten/functies/voorkeursmodellen.md) |
| Een mail maar één keer aanbieden | Een volle inbox kost zijn tokens dan één keer | Elke ronde alles opnieuw | het plan §5, opmerking bij `unreadMail` |
| De server leest agenda en taken zelf voor de pagina | Zonder model, dus zonder kosten | Dat door een ronde laten doen | het plan §5 |
| Een verwijderde ronde komt terug | De agent uitzetten is de manier om te stoppen | Verwijderen respecteren | opmerking in `reconcile` |
| Op Windows start het programma via een shell | `npx` en andere `.cmd`-bestanden starten daar anders niet | Zonder shell, zoals [`windows-regels`](../../kennisbank/knowledge/eisen/windows-regels.md) vraagt | opmerking in `McpStdioClient` |
| Slack en de urenagenda zijn uit de code gehaald | De eerste versie moet klein zijn: alleen wat blijft | Ze achter een vlag laten staan | [`mvp-zonder-slack-en-bridge`](../../kennisbank/knowledge/besluiten/functies/mvp-zonder-slack-en-bridge.md) |
| 45 dagen, 14 dagen, 60 kaarten, 30 minuten, 45 seconden | Reden niet vastgelegd | – | code |

## 12. Verschillen tussen documentatie en code

De tabel in spec.md §13 (K1 tot en met K13) heeft de verschillen in gedrag. Dit zijn die in de bouw:

| Document of opmerking | Code | Wat dit plan aanhoudt |
|---|---|---|
| Opmerking bij `splitCommand`: "No shell ever reads it" | Op Windows start `spawn` met `shell: true` | De code (K7) |
| Opmerking bij `dismissed` in `today/store.ts`: "they never come back" | Na 45 dagen vervalt de sleutel | De code (K3) |
| Opmerking bij `prune`: "Housekeeping once a day" | Bij elke keer ophalen | De code (K12) |
| Opmerking bij `ms365Command` in `today/types.ts`: "How the local MS365 MCP server starts (stdio)" | Het kan ook een adres zijn | De code |
| Het plan §5: een gemiste ronde wordt een kaart "Nu uitvoeren" | De kaart hoort bij de routines, in het Engels | [routines](../routines/spec.md) |
| De avondopdracht met teamkennis aan: "het brein waar hij hoort" | `taak_toevoegen` schrijft altijd in een eigen lijst | De code (K4). Bij een herbouw de zin van de andere tak gebruiken |
| De tussenopdracht vraagt altijd om de ongelezen berichten | Met mail uit weigert het hulpmiddel | De code (RG-09) |
| `mvp-zonder-slack-en-bridge`: oude gegevens blijven op schijf | `save` schrijft `today.json` zonder de oude velden | De code (K6) |

## 13. Tests en metingen

**De tests zijn voor deze specificatie niet opnieuw gedraaid.** Bij het vooronderzoek op 25 december 2026 slaagden de 27
tests in `units.test.ts` en `connectors.test.ts`. `hooks.test.ts` en `scan.test.ts` konden toen niet laden, omdat
`@bonzaiwork/policy` in die omgeving niet geïnstalleerd was. De e2e is niet gedraaid.

| Bestand | Bewijst | Zo draai je het |
|---|---|---|
| `today-test/units.test.ts` | Alles staat standaard uit; een kapot bestand geeft een lege stand; kaarten uit een andere bron vallen weg; een opdracht splitsen; agenda en mail vertalen; de drie schema's; een opdracht noemt alleen wat aan staat; alleen webadressen als link; `model.ts` zonder Node | `pnpm --filter @bonzaiwork/today test` |
| `today-test/connectors.test.ts` | Een adres tegenover een opdracht; een stroom en gewone JSON; één sessie; een vergeten sessie één keer opnieuw; 401; niet bereikbaar; `DELETE` bij sluiten | idem |
| `today-test/hooks.test.ts` | Aan en uit; het model voor alle rondes; `BONZAIWORK_TODAY=0`; geen My agent; alleen lezen; taken, agenda en ongelezen mail lezen; een koppeling die uit staat; één kaart per mail; versturen pas op de klik, met de bewerkte tekst; een mislukte verzending; "Later"; een afspraakkaart; een belofte; het dagplan; testen; alleen eigen rondes krijgen vanzelf antwoord; teamkennis uit | idem |
| `today-test/scan.test.ts` | De taken; zie [taken](../taken/spec.md) | idem |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts`, deel 9 | Met de echte server en engine en een nagemaakte LiteLLM en Microsoft 365: standaard uit, drie rondes, een gewone sessie vraagt, een ronde leest zonder klik en alleen wat nieuw is | `pnpm --filter @bonzaiwork/brains e2e` |
| `packages/bonzaiwork-server-hooks/test/team-actions.test.ts` | Via de hele bundel: een taak die de AI in een sessie van een project toevoegt, komt in de eigen lijst van dat project en niet bij het team | `pnpm --filter @bonzaiwork/server-hooks test` |
| `app/backend/live/index.test.ts` | De capability `today` | `pnpm --filter @bonzaiwork/app test` |
| `app/backend/live/http.test.ts` | De eigen zin van de app bij `today_off` en `read_only` | idem |
| `app/backend/knowledge.test.ts` | `limitToday` met teamkennis uit | idem |
| `app/backend/demo/index.test.ts` | De lege demo | idem |

Hulpmiddelen bij de tests: `today-test/fixtures/fake-ms365.mjs` (een nagemaakte server over stdio; `FAKE_MS365_LOG`
schrijft elke aanroep op en `FAKE_NOW` zet de tijd) en `today-test/setup.ts` (zet de tijdzone op `Europe/Amsterdam`).
`.github/workflows/bonzaiwork.yml` draait de typecheck, de tests en de e2e.

**Niet getest of gemeten:**

- Microsoft 365 met een echt account, en de standaardopdracht met `npx`.
- De opdrachten met een echt model: niet of ze goed kiezen en niet wat ze kosten.
- Windows, en dus de start via een shell.
- `agent-settings.tsx`: geen test gevonden voor het scherm.
- Een ronde op "Default model" (FR-092). `routines.test.ts` toetst de regel wel voor een gewone routine.
- `mail_lezen`, en de tweede poging voor mail bij een oudere server: geen test gevonden.
- De eerste start van een programma dat traag is, een time-out bij versturen en een programma dat halverwege stopt: geen
  test gevonden.
- De volgorde bij de start (BG-09).
- De hulpmiddelen op een apparaat dat alleen leest (BG-19). De test voor alleen lezen roept alleen routes van de app aan.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Rol |
|---|---|
| `today/hooks.ts` | Routes, token, `reconcile`, `answerOwnReads`, toestemmingsregels, start en stop |
| `today/agent.ts` | `RULES`, `sources`, `roundSpecs`, `startPrompt`, `cleanupPrompt` |
| `today/mcp.ts` | `TODAY_TOOLS`, `ASKING_TOOLS`, `callTodayTool`, `handleTodayMcp` |
| `today/service.ts` | Alle regels: koppelingen, kaarten, versturen, dagplan, mail, agenda, inbox en taken |
| `today/connectors.ts` | `splitCommand`, `McpStdioClient`, `McpHttpClient`, `McpClient`, `parseEvents`, `parseMails`, `createMs365` |
| `today/store.ts` | `TodayStore`, `parseState`, bewaren en opruimen |
| `today/read.ts` | Lezers voor instellingen, kaarten, plan en het hele antwoord |
| `today/types.ts` | Typen en standaardwaarden |
| `today/link.ts` | `openableLink`: alleen `http` en `https` |
| `today/rank.ts` | `meetingIsNear`, `visibleItems`; de volgorde van taken hoort bij [taken](../taken/spec.md) |
| `today/scan.ts`, `today/notation.ts` | `inbox.md`; de rest hoort bij [taken](../taken/spec.md) |
| `today/index.ts`, `today/model.ts` | De twee ingangen van het pakket |
| `packages/bonzaiwork-today/` | `package.json`, `tsconfig.json`, `bunfig.toml`, `README.md` |
| `today-test/` | `units.test.ts`, `connectors.test.ts`, `hooks.test.ts`, `scan.test.ts`, `setup.ts`, `fixtures/fake-ms365.mjs` |
| `routines/routines.ts` | Systeemroutines en uitvoeringen |
| `hooks/server-hooks.ts`, `hooks/release-features.ts` | De bundel en de vlag voor teamkennis |
| `brains/server-hooks.ts` | `todayAccess` |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Deel 9 |
| `server/downstream-hooks.ts` | De host: `updateEngineMcp`, `engineRequest` |
| `app/features/today/agent-settings.tsx` | Het scherm |
| `app/features/settings/app-settings.tsx`, `app/features/settings/shared.tsx` | De groep, en `InlineTextRow` |
| `app/features/brain/personal-page.tsx` | De rij naar de instellingen |
| `app/features/today/world-cards.tsx`, `world-cards.test.tsx` | De kaarten; zie [voor-jou](../voor-jou/spec.md) |
| `app/backend/live/today.ts`, `app/backend/live/index.ts`, `app/backend/live/http.ts` | De verbinding met de server, de capability en de fouten |
| `app/backend/demo/today.ts` | De demo |
| `app/backend/types.ts`, `app/backend/queries.ts` | `TodayBackend`; `useToday`, `useTodaySettings`, `useRefreshToday` |
| `app/backend/knowledge.ts`, `app/backend/knowledge-backend.ts` | `personalToday`, `limitToday` |
| `app/copy.ts`, `app/copy/home.ts`, `app/copy/server.ts` | Teksten en zinnen bij fouten |
| `app/components/ui/failure.tsx` | `reportFailure`, `FailureNotice` |
| `app/lib/tools.ts` | `describeTool`: hoe een stap met een hulpmiddel in een sessie heet |
| `app/backend/live/index.test.ts`, `app/backend/live/http.test.ts`, `app/backend/knowledge.test.ts`, `app/backend/demo/index.test.ts` | Tests van de app (§13) |
| `packages/bonzaiwork-server-hooks/test/team-actions.test.ts` | Een taak van de AI via de hele bundel; zie [taken](../taken/spec.md) |
| `.github/workflows/bonzaiwork.yml` | Typecheck, tests en e2e |

Er is geen script en geen sjabloon van dit onderwerp zelf.

### 14.2 Van eis naar code en test

"geen" betekent: geen test gevonden die deze eis bewaakt. `hooks` is `today-test/hooks.test.ts`, `units` is
`today-test/units.test.ts`, `connectors` is `today-test/connectors.test.ts` en `e2e` is deel 9 van `brains.e2e.ts`.

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 | `DEFAULT_SETTINGS`, `readSettings` | `units`, `hooks`, `e2e` |
| FR-002 | `reconcile` | `hooks`, `e2e` |
| FR-003 | `start`, `reconcile`, `reconcileEveryMs` | `hooks` voor het afstemmen zelf; de tijden: geen |
| FR-004 | `reconcile` (geen `personal`) | `hooks` |
| FR-005 | `removeSystem`; `reconcile` | `hooks` voor het verwijderen; bewaarde kaarten: geen |
| FR-006 | `createTodayHooks` (`killed`), `settings()` in `service.ts` | `hooks` |
| FR-007 | `routes` (`read_only`), `reconcile` | `hooks` voor de routes van de app; de MCP-route: geen |
| FR-008 | `needsOn` per route | `hooks` voor parkeren met de agent uit; de rest geen |
| FR-009 | `createCombinedHooks` › `start` | geen |
| FR-010 tot en met FR-013 | `roundSpecs`, `WEEKDAYS`, `timezone` | `units` |
| FR-014 | `start` in `routines/routines.ts` | `hooks` (titel en model van de sessie), `e2e` |
| FR-015 | `reconcile` (model uit de instellingen), `DEFAULT_MODEL` | `hooks` |
| FR-016 | `ensureSystem` | geen voor het behoud van tijd en pauze |
| FR-017 | route `PUT …/settings`, `setSystemModel` | `hooks` |
| FR-018 | `reconcile` (aantal rondes in de vergelijking) | geen |
| FR-092 | `runModel`, `ensureSystem`, `setSystemModel` in `routines/routines.ts`; `input` daar voor de keuze op de pagina Routines | `packages/bonzaiwork-routines/test/routines.test.ts` voor een gewone routine; voor een ronde: geen |
| FR-019 | route `…/rounds/run`, `runSystem` | `hooks`, `e2e`; een gepauzeerde ronde starten: geen |
| FR-020 | `reconcile` (`shared`), `roundSpecs` (`teamKnowledge`); `answerBrainQuestions` in `routines/routines.ts` | `hooks` (breinen van de rondes met de vlag aan en uit); lezen zonder klik: zie [routines](../routines/plan.md) §14.2 |
| FR-021 tot en met FR-026 | `RULES` | `units` alleen voor "Je verstuurt nooit zelf iets" |
| FR-027 | `sources` | `units` |
| FR-028 tot en met FR-030 | `roundSpecs` | geen voor de inhoud |
| FR-031 | `TODAY_TOOLS`, `ASKING_TOOLS` | `hooks` |
| FR-032 | `isDate` in `add` en `proposeCommitment` | `hooks` voor toevoegen via de route; de weigering bij een belofte: geen |
| FR-033 | `refuse`, `callTodayTool`, `handleTodayMcp` | `hooks` voor een koppeling die uit staat |
| FR-034 | `mcpToken`, `tokenMatches` | geen gevonden voor de weigering |
| FR-035 | `callTodayTool` › `taken_lijst` | `hooks`; de grenzen van 80 en 40: geen |
| FR-036, FR-037 | `callTodayTool` › `taak_toevoegen`, `taak_afvinken`; `projectNamed`, `setDone` | `hooks`; `team-actions.test.ts` voor de plek van een taak |
| FR-038 | `handleTodayMcp` (`descriptions`) | `hooks` voor de beschrijvingen met teamkennis aan; met de vlag uit: geen |
| FR-039 | `enginePermissions` | `hooks`, `e2e` |
| FR-040, FR-041 | `answerOwnReads`, `OWN_READS`, `liveSystemRuns` | `hooks`, `e2e` |
| FR-042 | `createMs365` › `unread`, `parseMails` | `units`, `connectors`; de grens van 20: geen |
| FR-043 | `unreadMail`, `seen`, `prune` | `hooks`, `e2e` voor alleen nieuwe mail; 14 dagen en 1.000: geen |
| FR-044 | `mail`, `createMs365` › `message` | geen gevonden |
| FR-045 | `createMs365` roept niets aan dat markeert | geen |
| FR-046 | `reportMessage`, `requireConnector` | `hooks` voor een koppeling die uit staat en een kaart zonder afzender |
| FR-047 | `TodayStore.report` | `hooks` |
| FR-048 | `reportMessage` | geen voor de lengtes |
| FR-049 | `openableLink` | `units` |
| FR-050 tot en met FR-053 | `send`; route `…/items/send` met `host-token`; `createMs365` › `reply` | `hooks`, `connectors` |
| FR-054 | `send` (de tak met de fout) | `hooks` |
| FR-055 | `meetingsFor` | `hooks`; de grenzen: geen |
| FR-056 | `refreshMeetings` | geen voor de tijden |
| FR-057 | `parseEvents` | `units` |
| FR-058, FR-059 | `reportPrep`, `meetingIsNear`, `items` in `service.ts` | `hooks` |
| FR-060, FR-061 | `proposeCommitment`, `acceptCommitment` | `hooks` |
| FR-062 | `requireTeamKnowledge`, `itemAllowed` | `hooks` |
| FR-063 | `setStep`; `view` | `hooks` |
| FR-064, FR-065 | `proposePlan`, `approvePlan`, `dropPlan`, `prune` | `hooks` voor voorstel, goedkeuring, een onbekende taak in de top en een blok met een verkeerde tijd; de grenzen en het vervangen: geen |
| FR-066 | `planVisible`, `requireVisiblePlan` | `hooks` |
| FR-067 | `fileInbox`, `removeInboxEntry` | `hooks` (parkeren en inbox) |
| FR-068 | `isMcpUrl`, `readSettings`, `DEFAULT_MS365_COMMAND` | `connectors`, `units` |
| FR-069 | `splitCommand`, `McpStdioClient` | `units` voor het splitsen; `hooks` via de nagemaakte server; opnieuw starten en Windows: geen |
| FR-070, FR-071 | `McpHttpClient` | `connectors` |
| FR-072 | `unread` en `message` in `createMs365` | geen gevonden voor de tweede poging |
| FR-073 | `createMs365` | `hooks`, `connectors` |
| FR-074 | `setSettings`; `McpClient`, `start` in beide clients | `connectors` voor een andere instelling; het wissen van de stand: geen |
| FR-075 | `connector`, `fail`; `SourceState` | `hooks` voor de standen; het scherm: geen |
| FR-076 | `checkConnectors` | `hooks` |
| FR-077 | `ConnectorError` en zijn zinnen | `connectors` voor inloggen en onbereikbaar; `hooks` voor de woorden van de server |
| FR-078 tot en met FR-082 | `AgentAppSection`, `InlineTextRow`, `app-settings.tsx` | geen |
| FR-091 | `test` en `run` in `AgentAppSection`; `reportFailure` | geen |
| FR-083 | `readSettings` | `units` |
| FR-084 | `probe`, `createLiveBackend`; `AgentAppSection` | `app/backend/live/index.test.ts` |
| FR-085 | `attemptRequest`, `sentenceFor` | `app/backend/live/http.test.ts` |
| FR-086 | `TodayStore` | geen voor de rechten |
| FR-087 | `MAX_ITEMS`, `KEEP_DISMISSED_MS`, `KEEP_SEEN_MS`, `prune` | geen |
| FR-088 | `reportMessage`, `reportPrep`; `meetings` in het geheugen | geen |
| FR-089 | `parseState`, `load` | `units` |
| FR-090 | `readItem`, `parseState` | `units` |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### Wat er eerst moet zijn

1. [upstream-fork](../upstream-fork/spec.md): het aanhaakpunt met `updateEngineMcp`, `engineRequest` en de poort.
2. [engine-en-toegang](../engine-en-toegang/spec.md): toestemmingsregels en het beantwoorden van een vraag.
3. [litellm-en-keys](../litellm-en-keys/spec.md): een ronde heeft een model en een key nodig.
4. [my-agent](../my-agent/spec.md): de map waar de rondes in draaien en waar `inbox.md` staat, en de MCP-server `breinen`,
   waarmee de avondronde notities schrijft.
5. [routines](../routines/spec.md): de planner met systeemroutines.
6. [taken](../taken/spec.md): bijna elke opdracht begint met de open taken.
7. [voor-jou](../voor-jou/spec.md): de kaarten. Kan tegelijk gebouwd worden; `TodayView` is de afspraak.

### Volgorde

1. Typen, lezers en opslag, met tests voor een kapot bestand en oude vormen.
2. De dienst met kaarten, dagplan en beloftes, met een nagemaakte `Ms365`.
3. De MCP-server met token en de dertien hulpmiddelen, en de regels voor toestemming. Leg eerst de test vast dat melden
   niets verstuurt.
4. De routes, met "aan nodig" en alleen lezen.
5. `reconcile` en de drie rondes; daarna `answerOwnReads`.
6. De verbinding met Microsoft 365: eerst het programma, dan het adres.
7. Het scherm en de demo.
8. De e2e met de echte engine. Pas daarna een proef met een echt account en een echt model (`OV-10`).

### Valkuilen uit de eerste bouw

- **`updateEngineMcp` geeft `false` als er niets veranderde.** Gebruik het antwoord niet als "gelukt".
- **De planner kan nog niet geladen zijn.** Wacht op `routines.started()` vóór `ensureSystem` en `removeSystem` (BG-09).
- **Alles start naast elkaar.** De breinen zijn er bij de eerste `reconcile` vaak nog niet; kijk daarna opnieuw.
- **Een schema wordt na het maken niet meer bijgewerkt.** Komt er een scherm voor de werktijd, beslis dan eerst wat er met
  bestaande rondes gebeurt (`OV-01`).
- **Een time-out per bericht is geen time-out per aanroep** (§8). De app moet langer wachten dan de server, en bij
  versturen zegt een time-out niet dat er niets weg is.
- **Mail telt als gelezen zodra de AI haar krijgt**, niet als de ronde lukt (RG-02, `OV-08`).
- **Een stroom kan open blijven na het antwoord.** Stop met lezen zodra het antwoord er is.
- **`isError` en een protocolfout zijn twee verschillende dingen.** Alleen de eerste leidt nu tot de tweede poging voor
  mail (BG-17).
- **Een antwoord dat geen lijst is, is niet hetzelfde als een lege lijst.** Nu heet de koppeling dan "Working" (RG-22);
  meld het bij een herbouw als storing.
- **Tijden van de agenda komen vaak zonder zone.** Lees ze als UTC en reken een andere genoemde zone echt om (RG-16).
- **De AI vult soms een naam, id of link in die niet bestaat.** Controleer wat de gebruiker op de kaart vertrouwt
  (`OV-03`).

### Wat de tests als aanvaller bewaken

- Een melding met een concept verstuurt niets; er is geen hulpmiddel dat het kan.
- In een eigen ronde krijgt alleen het lezen van mail en agenda vanzelf antwoord. Een vraag voor de shell blijft staan,
  en een gewone sessie krijgt nooit vanzelf antwoord.
- De AI kan een taak van het team niet afvinken en geen taak in de lijst van het team zetten.
- Met teamkennis uit zijn oude kaarten, taken en plannen van het team niet te zien en niet te bedienen met een oud id.
- Een link die geen webadres is, valt weg.
- Een apparaat dat alleen leest, weigert elke wijziging via de routes van de app. De MCP-route controleert dat niet
  (BG-19).

Nog niet bewaakt: een verkeerd token op de MCP-route, de hulpmiddelen op een apparaat dat alleen leest, en een ronde die
de grenzen uit haar opdracht negeert (BG-03).

### Niet overnemen

- `copy.today.settings.hours`, `hoursValue` en `states.off`: teksten zonder scherm.
- De tekstfout in de plaatshouder: "or the address or a server".
- De verzonnen naam in `RULES` (BG-18).
- De zin over "het brein waar hij hoort" in de avondopdracht (K4), en `notities` in het schema als teamkennis uit staat
  (K5).
- De namen "Vandaag" en "Agent op Vandaag" in zinnen aan de AI en de gebruiker (BG-10).
- De onjuiste opmerkingen uit §12.
- Code voor Slack en de urenagenda: die staat alleen nog in de geschiedenis van git.

## 16. Open werk

Alles hieronder is **[OPEN]**; de vragen staan in spec.md §14.

| Wat | Nodig | Verwijst naar |
|---|---|---|
| Proef met een echt account en een echt model | Eerst zonder koppeling, dan de agenda, dan mail; verbruik meten | `OV-10`, SC-04 tot en met SC-06 |
| Proef op Windows | De start via een shell, en `npx` | SC-07, BG-08 |
| Microsoft 365 voor wie geen Node heeft | Meeleveren of een vaste versie; hulp bij inloggen | `OV-02`, BG-07 |
| Afzender en id van een kaart controleren | De mail zelf raadplegen in plaats van de AI geloven | `OV-03`, BG-04 |
| Werktijd in de app | Een scherm, en een besluit over bestaande rondes | `OV-01`, BG-01, BG-02 |
| Wachten op de planner bij de start | `started()` gebruiken | BG-09 |
| Onduidelijke uitkomst bij versturen | Een eigen stand voor "misschien verstuurd" | `OV-09`, RG-17 |
| Een onleesbaar `today.json` | Bewaren en melden | `OV-06`, BG-12 |
| De verbinding sluiten bij het afsluiten van de app | `stop()` doorgeven in de bundel | §6.9, BG-22 |
| Test van het scherm | De standen uit §9.1 | SC-08 |
| Alleen lezen ook voor de hulpmiddelen | Een controle op de MCP-route of in de dienst | BG-19; `OV-11` van [voor-jou](../voor-jou/spec.md) |
| Engelse namen voor de rondes en andere zinnen van de server | Besluit over de taal | `OV-11`, BG-10 |
