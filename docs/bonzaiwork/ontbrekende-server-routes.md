# Ontbrekende server-routes (nieuwe UI)

De nieuwe BonzaiWork-UI (zie [ui-v2.md](./ui-v2.md)) toont een aantal functies die de OpenWork-server nog niet
kan leveren. Dit document houdt bij welke dat zijn, wat de app er nu mee doet en welke route of welk contract
nodig is om ze echt te bouwen. Werk het bij zodra een route er komt of een nieuwe functie op een route wacht.

Spelregels die overal gelden:

- **Demo:** alles werkt met voorbeelddata (`apps/bonzaiwork/src/backend/demo/`, vooral `extras.ts`), zodat je de
  hele UI kunt bekijken.
- **Live:** de app doet nooit alsof iets werkt. Een functie zonder route staat zichtbaar op slot met de reden en wat
  je eraan kunt doen (DESIGN P4), gestuurd door de `capabilities`-vlaggen in `backend/types.ts`. Wat de app zelf kan
  afleiden uit bestaande routes, leidt hij af, en dan staat hieronder wat daaraan ontbreekt.
- Routes staan onder `/bonzaiwork/…`, net als de bestaande BonzaiWork-routes. De voorgestelde vormen zijn een
  startpunt, geen afgesproken contract.

## Overzicht

| Functie | Live nu | Capability | Nodig |
|---|---|---|---|
| [Gesprekken (opnames)](#gesprekken-opnames-met-transcript-en-verslag) | op slot | `recordings: false` | lijst, detail, bijwerken, opnemen/uploaden, verwerken |
| [Leden](#leden-van-een-project) | alleen jijzelf | `members: false` | leden lezen, uitnodigen, verwijderen |
| [Delen met team](#zichtbaarheid-en-delen-met-het-team) | op slot, altijd privé | `sharing: false` | `visibility` met echte toegang |
| [Links](#projectlinks) | in projectmeta, nu alleen op dit apparaat | `links: "server" \| "device"` | eigen links-routes |
| [Klant](#klant-van-een-project) | in projectmeta, nu alleen op dit apparaat | — | `client` bewaren, optioneel klantenlijst |
| [Alle sessies en Vastgemaakt](#alle-sessies-over-projecten-heen-en-vastgemaakt) | per project de eerste pagina | — | één sessieroute over alle projecten |
| [Sessie op id](#één-sessie-ophalen-op-id) | tot 20 pagina's doorzoeken | — | geen nieuwe route: de engine kan het al |
| [Bronnen](#bronnen-bij-een-antwoord) | afgeleid uit tool-stappen | — | bronnen per bericht, citaties |
| [Model, werkwijze, uitvoermodus per sessie](#model-werkwijze-en-uitvoermodus-per-sessie) | alleen op dit apparaat / per project | — | sessiemeta |
| [Auteur van een vraag](#auteur-van-een-vraag) | brein-auteur of "Jij" | — | auteur per bericht |
| [Updates-feed](#updates-feed-van-een-project) | samengesteld in de app | — | activiteitenroute |
| [Taken](#taken) | alleen taken met datum, ≤ 30 dagen | `today` | de bestaande lijst met alle to-do's gebruiken, to-do bijwerken |
| [Gateway-status](#bonzai-gateway-status) | alleen "key gekoppeld" | — | gezondheidsroute |
| [Profielnaam](#naam-van-de-gebruiker) | brein-auteur of "Jij" | — | `GET /bonzaiwork/me` |
| [Open tabs synchroniseren](#open-sessietabs-tussen-apparaten) | alleen op dit apparaat | — | per-gebruiker voorkeuren |
| [Documentstatus "Concept"](#documentstatus-concept) | "door deze sessie geschreven" | — | optioneel bestandsmeta |
| [`@`-bestanden](#bestanden-met--in-de-composer) | als tekst in het bericht | — | optioneel file-parts en zoeken |
| [Dicteren](#dicteren) | uitgeschakeld | — | geen (lokaal), of transcriptieroute |

## Gesprekken (opnames met transcript en verslag)

**Waar:** `#/gesprekken`, `#/gesprekken/:id`, de projecttab Gesprekken, de teller in de zijbalk.

**Live nu:** `capabilities.recordings = false`. `recordings.list` geeft `[]`; `get`, `setReviewed` en `assign`
geven de fout `unsupported` ("Gesprekken opnemen kan nog niet in deze versie van de app."). Alle plekken tonen
een slot met "Gesprekken opnemen kan nog niet in deze versie" en de uitleg dat het werkt zodra de server opnames
ondersteunt. De teller blijft leeg en er verschijnen nooit nep-gesprekken.

**Nodig:**

- `GET /bonzaiwork/recordings?projectId=<id|none>` → `{ items: Recording[] }`, nieuwste eerst. Zonder `projectId`
  komen alle gesprekken terug.
- `GET /bonzaiwork/recordings/:id` → `RecordingDetail`. Dat is `Recording` met
  `transcript: { at, speaker, text }[]`.
- `PATCH /bonzaiwork/recordings/:id` met `{ reviewed?: boolean, projectId?: string | null }` → `Recording`.
- Opnemen of uploaden:
  - `POST /bonzaiwork/recordings` met multipart audio en een titel, of een koppeling met een vergaderdienst.
  - De server verwerkt de opname naar transcript en verslag (markdown). De status gaat van `processing` naar
    `ready` of `failed`.
- `POST /bonzaiwork/recordings/:id/retry` voor een mislukte verwerking. Nu toont de app alleen
  "Verwerken mislukt".
- Push of een goedkope poll, zodat lijst en detail bijwerken. De detailpagina vraagt nu elke 15 s opnieuw op
  zolang een gesprek wordt verwerkt.
- Een probe, bijvoorbeeld een vlag in de status, zodat `capabilities.recordings` aan kan.

Vorm van `Recording` (zie `backend/types.ts`): `{ id, projectId, title, recordedAt, durationSeconds,
participants[], visibility, status, summary, reviewed }`.

Een gesprek kan nog geen bron van een sessie zijn; zie [Bronnen](#bronnen-bij-een-antwoord).

## Leden van een project

**Waar:** projecttab Leden.

**Live nu:** `capabilities.members = false`, en `members.list` geeft `[]`. De tab toont alleen jou: de naam en het
e-mailadres van de brein-auteur, met "(jij)" erachter, of "Jij" als er geen naam bekend is. De rij "Teamleden
toevoegen" staat er altijd, met een slot en de reden "Teamleden uitnodigen kan nog niet in deze versie van de
app."

**Nodig:**

- `GET /bonzaiwork/projects/:id/members` → `{ items: { id, name, email | null, role: "owner" | "member", you: boolean }[] }`
- `POST /bonzaiwork/projects/:id/members` met `{ email, role? }` → `Member` (uitnodigen)
- `PATCH /bonzaiwork/projects/:id/members/:memberId` met `{ role }`
- `DELETE /bonzaiwork/projects/:id/members/:memberId`

Hiervoor moet de server per persoon een identiteit kennen: een account of de brein-auteur.

## Zichtbaarheid en delen met het team

**Waar:**

- De keuze "Alleen jij / Delen met team" in het venster Nieuw project.
- Instellingen › Project › Zichtbaarheid.
- De Leden-tab.
- De zichtbaarheidschip in de sessiekop.
- "Alleen jij · …" in de sessierijen.

**Live nu:** `capabilities.sharing = false`, en elk project heeft `visibility: "private"`. Een `visibility` in
`projects.create` of `projects.update` wordt genegeerd, zodat er nooit nep-gedeeld wordt. "Delen met team" is
zichtbaar maar staat op slot met de reden. Een sessie heeft geen eigen zichtbaarheid: ze toont die van het project.

**Nodig:**

- `PATCH /bonzaiwork/projects/:id` met `{ visibility: "private" | "team" }`. Dat moet echt regelen wie mag lezen
  en schrijven (via de leden-routes hierboven, of via het delen van breinen over git), en niet alleen een label
  zetten.
- `visibility` in de projectlijst, en een probe (bijvoorbeeld `GET /bonzaiwork/sharing`) voor de capability.
- ~~Later, als sessies apart gedeeld moeten kunnen worden: `visibility` per sessie.~~ Besloten (V3-7 in
  [`ui-v3.md`](./ui-v3.md)): een sessie is altijd privé; alleen `/delen` zet iets in de teamkennis. Er komt geen
  `visibility` per sessie.

## Projectlinks

**Waar:** projecttab Links.

**Live nu:** links staan in de projectmeta (`links: { id, title, url, addedAt }[]`). Die meta gaat naar de server
zodra die `GET`/`PATCH /bonzaiwork/projects[/:id]` heeft (dan `capabilities.links = "server"`). Die route bestaat
nog niet, dus nu is het altijd `"device"`, en de tab zegt "Alleen op dit apparaat: deze links gaan niet mee naar
de server."

Twee dingen schieten nog tekort:

- De app stuurt bij elke wijziging de hele lijst, dus de laatste schrijver wint.
- "Ongedaan maken" na verwijderen voegt de link opnieuw toe, met een nieuw id en een nieuwe datum.

**Nodig:** eigen routes, zodat twee apparaten elkaar niet overschrijven en herstel eerlijk is. De server
controleert dat de URL http(s) is.

- `GET /bonzaiwork/projects/:id/links`
- `POST /bonzaiwork/projects/:id/links`
- `DELETE /bonzaiwork/projects/:id/links/:linkId`
- `POST /bonzaiwork/projects/:id/links/:linkId/restore` (of een `PUT` met het oude object)

## Klant van een project

**Waar:** het veld Klant in het venster Nieuw project, Instellingen › Project › Klant, en Projecten (in de
projectrij en bij zoeken op klant).

**Live nu:** `client` staat in de projectmeta, nu alleen op dit apparaat (zie Projectlinks: de
`/bonzaiwork/projects`-route bestaat nog niet). De suggesties
(`clients.list`) zijn de verschillende klantnamen uit alle projecten van deze persoon.

**Nodig:**

- De server bewaart `client: string | null` in `GET /bonzaiwork/projects[/:id]` en `PATCH /bonzaiwork/projects/:id`,
  en geeft het terug.
- Optioneel: `GET /bonzaiwork/clients` → `{ items: string[] }`, een gedeelde klantenlijst voor het team of de
  organisatie (later eventueel uit een CRM).

## Alle sessies over projecten heen en Vastgemaakt

**Waar:** `#/sessies`, "Recente sessies" en "Vastgemaakt" in de zijbalk, en "Recente sessies" op `#/nieuw`.

**Live nu:** `useAllSessions()` haalt per niet-gearchiveerd project (behalve je persoonlijke agent) de eerste
pagina van `chats.list` op (60 sessies), plus de run-status. Vastgemaakte sessies buiten de eerste pagina haalt
de app los op, één verzoek per vastgemaakte sessie. Dat zijn twee of meer verzoeken per project, elke 30 s.
Wat ontbreekt, zijn sessies die ouder zijn dan die eerste pagina.

Faalt een project, dan meldt de zijbalk "Niet alle sessies geladen".

**Nodig:** `GET /bonzaiwork/sessions?query=&archived=&pinned=&cursor=&limit=` →
`{ items: (Chat & { projectId })[], nextCursor }`, over alle projecten en gesorteerd op `updatedAt`. Elke rij bevat
de sessiemeta (vastgemaakt, gearchiveerd, notitie) en de run-status.

## Eén sessie ophalen op id

**Waar:** een sessie openen vanuit een oude tab, Sessies of Recente sessies.

**Live nu:** staat de sessie niet op de eerste pagina van `chats.list`, dan laadt de sessieweergave volgende
pagina's (maximaal 20) voordat ze "Deze sessie bestaat niet meer" zegt.

**Nodig:** geen nieuwe server-route. De engine kan één sessie al ophalen (`GET /api/session/:id`, zo laadt de app
nu al vastgemaakte sessies). De sessieweergave moet die gebruiken in plaats van tot 20 pagina's door te zoeken. Een
eigen `GET /bonzaiwork/projects/:id/chats/:chatId` met de run-status erbij is hooguit handig.

## Bronnen bij een antwoord

**Waar:** de tab "Bronnen N" in een sessie (schets 03).

**Live en demo nu:** er is geen bronnenmodel. De app leidt de bronnen af uit de afgeronde tool-stappen van de
hele sessie:

| Tool-stap | Bron |
|---|---|
| `read`, `write`, `edit`, `patch` op projectbestanden | Projectdocument |
| `webfetch` | Webpagina (titel uit de eerste kop, anders de host) |
| `websearch` | Zoekopdracht op het web |
| brein-reads | Brein |

De beschrijvende regel is de eerste alinea van het document. Wat nog niet kan:

- Een gesprek (opname) als bron.
- Citaties in de tekst.
- Bronnen per afzonderlijk antwoord.

**Nodig:**

- Per assistentbericht `sources: { kind: "file" | "web" | "recording" | "brain", ref, title, description | null, at }[]`.
  Dat kan als veld op het bericht of via `GET /bonzaiwork/projects/:id/chats/:chatId/sources`.
- Citatiemarkeringen in de tekst.

## Model, werkwijze en uitvoermodus per sessie

**Waar:** sessiemenu ⋯ › Model, Werkwijze, Uitvoermodus.

**Live nu:**

- **Model en werkwijze:** gaan met elk bericht mee en worden alleen op dit apparaat bewaard
  (`bonzaiwork.session-choice.v1.<chatId>`). Het menu zegt "Voor deze sessie, op dit apparaat". Op een ander
  apparaat valt de sessie terug op het model van het laatste bericht of op de projectstandaard.
- **Uitvoermodus:** bestaat alleen per project (`config.runMode`). Het sessiemenu past daarom de projectinstelling
  aan en meldt dat ("Uitvoermodus voor het hele project").

**Nodig:** `PATCH /bonzaiwork/projects/:id/chats/:chatId` met `{ model?, agent?, runMode? }`, of dezelfde velden in
de bestaande sessiemeta naast pinned, archived en notitie. Een `runMode` per sessie overschrijft de projectstandaard.

## Auteur van een vraag

**Waar:** de naam boven een vraag in de sessie ("Sanne · 14:12").

**Live nu:** de voornaam van de brein-auteur (`brains.author()`), anders "Jij". In een gedeeld project is niet te
zien welk teamlid een vraag stelde.

**Nodig:** `authorId` en `authorName` op elk gebruikersbericht, zodra sessies gedeeld kunnen worden (zie Leden).

## Updates-feed van een project

**Waar:** projecttab Updates.

**Live nu:** de app stelt de feed zelf samen uit wat er al is:

- De eerste pagina sessies: gestart, en de laatste status.
- `config.files`: "Bestand gewijzigd · in <sessie>" als een van de vijf nieuwste sessies het bestand aanpaste,
  anders "Bestand bijgewerkt".
- `brains.history` van de gedeelde laag (`layer=shared`): wat het team deelde, en van wie. De eigen werkmap staat er niet in.
- `config.audit`.
- `lastRun` per routine.

Wat nu ontbreekt in de feed:

- Oudere sessies.
- Eerdere routine-runs.
- Wijzigingen van collega's die niet in de gedeelde laag staan.

**Nodig:** `GET /bonzaiwork/projects/:id/activity?before=<cursor>&limit=50` →
`{ items: { id, at, kind, actor, title, chatId?, path?, routineId?, status? }[], nextCursor }`, nieuwste eerst.
`kind` is een van `session.started`, `session.finished`, `session.failed`, `file.changed`, `brain.commit`,
`config.changed` of `routine.run`.

## Taken

**Waar:** `#/taken` en "Start hier" op Voor jou.

**Live nu:** Taken toont wat in `today.view()` zit: eigen open to-do's mét een datum tot 30 dagen vooruit (`upcoming`),
en apart de open to-do's zonder datum of over meer dan 30 dagen (`unlisted`, "Zonder datum of over meer dan 30 dagen").
Een to-do kun je toevoegen (altijd in een eigen lijst), afvinken en weer openzetten; een eigen taak delen met het team
en een taak van het team afvinken gaan zonder kaart naar het team. Tekst, datum of brein wijzigen kan niet.

Zonder de `/today/*`-routes (een oude server, `capabilities.today = false`) staat Taken op slot. "Taak toevoegen"
blijft dan zichtbaar, uitgeschakeld met dezelfde reden. Daarvoor is geen nieuwe route nodig.

**Nodig:**

- `GET /bonzaiwork/today/todos` bestaat al en geeft alle to-do's uit de `taken.md`-bestanden terug
  (`{ items: Todo[] }`), nog zonder filters. De app gebruikt hem nog niet. Nodig: de app laat Taken op deze route
  draaien, en eventueel filters erbij (`?state=open|done&scope=mine|backlog&brainId=`). Dan worden Te laat,
  Vandaag, Deze week en Later volledig; de lijst "Zonder datum" bestaat al (`unlisted` in `today.view()`).
- `PATCH /bonzaiwork/today/todos/:id` met `{ text?, due?, brainId? }`. De server herschrijft dan de regel in
  `taken.md`.

## Bonzai Gateway-status

**Waar:** de pil rechts in de tabbalk.

**Live nu:** de pil toont alleen of er een key gekoppeld is (`status.user.hasKey`, of in key-per-project-modus de key
van het open project). De tooltip zegt "Key gekoppeld voor de Bonzai Gateway". Of de gateway bereikbaar is en de key
geldig, blijkt pas bij de eerste sessie (`key_rejected` of `litellm_unreachable`).

**Nodig:** `GET /bonzaiwork/gateway/health` → `{ reachable: boolean, keyValid: boolean | null, checkedAt }`. Dan kan
de pil "Verbonden", "Niet bereikbaar" of "Key ongeldig" zeggen.

## Naam van de gebruiker

**Waar:** het gebruikersmenu onder in de zijbalk.

**Live nu:** de auteursnaam van het brein, als breinen beschikbaar zijn. Anders staat er "Jij" met een
persoonsicoon (voor schermlezers heet de knop "Jouw menu").

**Nodig:** `GET /bonzaiwork/me` → `{ name, email }`.

## Open sessietabs tussen apparaten

**Waar:** de tabbalk bovenin.

**Live nu:** open tabs worden alleen op dit apparaat bewaard (`localStorage` `bonzaiwork.tabs.v1`, maximaal 20).
Een tab sluiten haalt alleen de tab weg en archiveert niets. Er is geen nep-synchronisatie.

**Nodig:** per gebruiker `GET` en `PUT /bonzaiwork/ui/tabs` (projectId, chatId, titel, volgorde), of een algemene
voorkeurenopslag per gebruiker.

## Documentstatus "Concept"

**Waar:** het label boven een document in het documentpaneel.

**Live nu:** "Concept" betekent "door deze sessie geschreven of aangepast", afgeleid uit de stappen. De server kent
geen status concept of definitief.

**Nodig (optioneel):** `status: "draft" | "final"` per bestand, in frontmatter of via
`GET /bonzaiwork/projects/:id/files/:path/meta`.

## Bestanden met `@` in de composer

**Live nu:** de lijst komt uit `config.files`. `@pad/naar/bestand.md` gaat als gewone tekst mee in het bericht, en de
agent leest het bestand zelf.

**Nodig (optioneel):**

- Het bestand als echte context meesturen (`parts: [{ type: "file", path }]` in `chats.send`).
- Een zoekroute voor grote projecten: `GET /bonzaiwork/projects/:id/files?query=`.

## Dicteren

**Live en demo nu:** de microfoon in de composer is zichtbaar maar uitgeschakeld. De tooltip zegt "Dicteren komt
later, eventueel met een lokaal model".

**Nodig:** geen server-route als dicteren lokaal gebeurt, met een optioneel spraakmodel in de desktop-shell.
Anders `POST /bonzaiwork/transcribe` (audio → tekst).
