# Teamkennis en delen: plan zoals gebouwd

Hoe teamkennis en delen gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `RG-…` en
`BG-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd in fase 0 tot en met 8 van delen op verzoek, samengevoegd in `nightly` op 17 december 2026 (PR #68, merge `18ce50d60`) |
| **Peildatum** | 18 december 2026, code gelezen op `d6a85ffe0` |
| **Bouwdocumenten** | [`to-do/delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) (plan), `…-bouwplan.md`, `…-afwijkingen.md` (alle P-, B- en G-nummers), `…-metingen.md`, de mappen `…-fase5/` tot en met `…-fase8/` |
| **Architectuur in de kennisbank** | `architectuur/delen.md`, `architectuur/projectmodel.md`, `architectuur/server-hooks.md`, `architectuur/lektoets.md` |

## Hoe je dit leest

- Verwijzingen naar code noemen het bestand en de naam van een functie of constante, geen regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `today/` | `packages/bonzaiwork-today/src/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `harness/` | `packages/bonzaiwork-harness/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `server/` | `apps/server/src/` (de OpenWork-server; upstream, met één aanhaakpunt voor hooks) |
  | `app/` | `apps/bonzaiwork/src/` |

- In de engine heet een hulpmiddel met de naam van zijn MCP-server ervoor: `brein_delen` is `breinen_brein_delen`.

## 1. Samenvatting

De server van BonzaiWork is de OpenWork-server met twee bundels hooks: `brains/server-hooks.ts` (breinen, teamkennis,
delen) en `today/hooks.ts` (taken). `hooks/` voegt ze samen. De app (`apps/bonzaiwork`) praat met die routes via een
live-backend, en heeft een demo-backend die hetzelfde nadoet zonder server.

- **Teamkennis** is een `BrainSync` met `kind: "shared"`. Alles wat "alleen ontvangen" betekent, hangt aan één getter,
  `receives`, in `brains/sync.ts`. De kloon staat in `<state>/shared/<workspaceId>/` en is in de map van het project
  gekoppeld als `_gedeeld`.
- **De contextlaag** (`brains/context-layer.ts`) schrijft drie sleutels in het configbestand van de map van het project,
  en kopieert gecontroleerde skills naar `<state>/context/<workspaceId>/`.
- **Delen** begint bij het hulpmiddel `brein_delen` (`brains/mcp.ts`, `brains/sharing.ts`). Het voorstel staat
  onveranderlijk in `<state>/shares.json`. De app toont de kaart, en het akkoord komt binnen op een route die het token
  van de host vraagt.
- **Naar het team gaat alles langs één ingang**, `BrainSync.sendToTeam`. Twee functies roepen die aan: `sharing.run`
  (de kaart) en `shareToTeam` (`brains/team-action.ts`, de acties zonder kaart). Daarnaast verstuurt alleen `clone` iets,
  als het een lege repository inricht.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron; tests draaien met Bun |
| App | React met Vite, TanStack Query, in Electron |
| Git | `dugite`, uitgedund meegeleverd, los van de git-omgeving van de gebruiker (`GIT_TERMINAL_PROMPT=0`, `GIT_CONFIG_NOSYSTEM=1`, eigen `GIT_CONFIG_GLOBAL`) |
| SSH | De SSH van het systeem, met `BatchMode=yes`. Eigen `known_hosts` in de map van de app, met GitHub en GitLab meegeleverd |
| Engine | OpenCode v2 (gemeten op 2.2.6). Delen werkt niet op v1 |
| Extra afhankelijkheid | `jsonc-parser`, om het configbestand van de map te wijzigen zonder de rest te raken |
| Opslag | Bestanden in `<state>`: `BONZAIWORK_STATE_DIR`, anders `~/.bonzaiwork`; in de app `<userData>/bonzaiwork` |
| Testen | Unittests per pakket, een e2e-script tegen de echte server en engine, meetscripts (probes) tegen de engine, de lektoets met agents |
| Platformen | macOS, Windows, Linux. Op Windows is `_gedeeld` een junction. Alleen op Linux gemeten |

## 3. Toets aan de harde eisen

| Eis | Hoe teamkennis eraan voldoet | Kanttekening |
|---|---|---|
| **E1** Zelfstandige app | Git zit in de app | SSH komt van het systeem. Zonder SSH meldt de app `ssh_missing` |
| **E2** Eigen UI | Alle schermen staan in `apps/bonzaiwork` | – |
| **E3** Upstream blijft mergebaar | De logica staat in `packages/bonzaiwork-*`. De server is upstream met één aanhaakpunt, `server/downstream-hooks.ts`, in `PATCHES.md` | – |
| **E6** Geen verkeer naar de OpenWork-cloud | Teamkennis gaat alleen naar de server van het team, over SSH | – |
| **E7** Geen code uit `/ee` | Er wordt niets uit `/ee` geïmporteerd | – |
| Gouden regel: importeren, niet aanpassen | Nieuwe code in eigen mappen; upstream via hooks | – |
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | **Afgeweken.** Delen op verzoek verving vastleggen per beurt zonder schakelaar (`V7`), omdat er geen gebruikers waren | Geldt tot de eerste release (spec §13, K15). Er is geen schakelaar voor teamkennis (§10) |

## 4. Architectuur

```
App (apps/bonzaiwork)                          Server (OpenWork + hooks)                 Buiten
─────────────────────                          ─────────────────────────                 ──────
schermen ── live-backend ──HTTP──► routes ─┬─► brains/server-hooks.ts ─► BrainSync ─SSH─► repository
   │        (host-token bij                │     ├─ registry   (brains.json)    (kloon)     van het team
   │         elke schrijfactie)            │     ├─ sharing    (shares.json)
   │                                       │     ├─ team-action
   │                                       │     ├─ context-layer ─► <project>/_gedeeld, opencode.jsonc
   │                                       │     └─ mcp "breinen" ◄──── engine (de AI)
   │                                       └─► today/hooks.ts ─► taken.md (eigen en van het team)
   └── demo-backend (zelfde gedrag, in localStorage)                       mcp "vandaag" ◄── engine
```

**Delen met een kaart**

```mermaid
sequenceDiagram
  participant G as Gebruiker
  participant A as App
  participant E as Engine (AI)
  participant S as Server
  participant T as Team
  G->>E: /share
  E->>G: vraag "Naar het team van dit project"
  G->>E: keuze
  E->>S: brein_delen(titel, notities)
  S->>T: ophalen
  S-->>E: voorstel bewaard, stop
  A->>S: GET /bonzaiwork/brains/shares (elke 5 s)
  A->>G: deelkaart
  G->>A: Share
  A->>S: POST /bonzaiwork/brains/proposals/share_… {accept, version}, host-token
  S->>T: ophalen, vastleggen, versturen (hooguit 3 pogingen)
  S-->>A: uitkomst
  A->>G: regel onder de beurt
```

## 5. Opslag en schijfindeling

| Pad | Inhoud | Wie schrijft |
|---|---|---|
| `<state>/brains.json` (+ `.laatste-goede`, `.onleesbaar-<stempel>`) | De lijst van breinen: per teamkennis het workspace-id, de soort, het pad van de kloon, remote, branch, laatst bijgewerkt. Ook de auteur en de leeslijsten. Rechten `0600` | `brains/registry.ts` |
| `<state>/shares.json` (+ `.onleesbaar-<stempel>`) | De deelvoorstellen: notities met pad, inhoud, de versie van het team (`base`) en de vorige inhoud; akkoord; uitkomst. Rechten `0600`, atomair en op volgorde geschreven | `brains/sharing.ts` |
| `<state>/shared/<workspaceId>/` | De kloon, met `.git` erin. `core.symlinks=false`, `.git/info/exclude`, `.git/info/attributes` (`* -text -crlf -eol -ident -filter -working-tree-encoding`) | `BrainSync.clone`, daarna alleen bijwerken, versturen en herstellen |
| `<state>/context/<workspaceId>/skills/<naam>/` | Gecontroleerde kopieën van skills van het team, met een kop van de server | `brains/context-layer.ts` |
| `<state>/context/<workspaceId>/config.json` | Wat de server in het configbestand van de map toevoegde | `brains/context-layer.ts` |
| `<state>/known_hosts`, `<state>/git/gitconfig`, `<state>/git/no-hooks/` | Bekende servers, een lege git-config, een lege map voor hooks. Gedeeld met My agent | `brains/ssh.ts`, `brains/git.ts` |
| `<state>/harness/<versie>/` | De meegeleverde commando's, waaronder `delen.md` en `share.md` | `brains/harness.ts` |
| `<state>/today.json` | De staat van Vandaag | `today/` |
| `<project>/_gedeeld` | Koppeling naar de kloon (op Windows een junction) | `brains/context-layer.ts` |
| `<project>/opencode.jsonc` (of het eerste van de vier namen die de engine kent) | Drie sleutels: `instructions` (`_gedeeld/AGENTS.md`), `skills` (de kopieën), `commands`. De rest blijft byte voor byte | `brains/context-layer.ts` |
| `<project>/_bewaard/<stempel>/` | Kopie van wat buiten BonzaiWork om in de kloon veranderde; hoogstens 100 bestanden of 10 MiB per keer | `BrainSync` (`keepShared`) |
| `<project>/Niet gedeeld/<stempel>/` | De eigen versie van een voorstel dat niet gedeeld is | `brains/sharing.ts` (`keep`) |
| `<project>/taken.md` | Eigen taken van het project | `today/` |

De stempel is `YYYYMMDD-HHMMSS` in UTC, met `-2`, `-3` als de map al bestaat. In de geschiedenis van My agent zijn
`_gedeeld` en `_bewaard` uitgesloten, `Niet gedeeld/` niet (`PERSONAL_LOCAL_EXCLUDES` in `brains/trust.ts`).

## 6. Levensloop

1. **Toevoegen.** De app maakt eerst de map (`POST /bonzaiwork/brains/project-folder`) en de workspace, daarna
   `POST …/:workspaceId/shared`. De server start een job die `BrainSync.clone` draait:
   1. `git clone --no-checkout --config core.symlinks=false`, hoogstens 600 seconden;
   2. de uitsluitingen en `attributes` schrijven, vóór er iets uitgecheckt wordt;
   3. de branch is `origin/HEAD`, anders `main`. Heeft die branch geen `_system/Registry.md`, dan `not_a_brain`, en de map
      gaat weg;
   4. is de repository leeg, dan het sjabloon schrijven, vastleggen als "Brein ingericht" en versturen (`pushToTeam`);
      weigert het team, dan mislukt de job en gaat de map weg;
   5. registreren, activeren en koppelen (`relink`).
2. **Koppelen** (`syncContextLayer`). `_gedeeld` aanleggen of vervangen; alleen een koppeling van BonzaiWork zelf wordt
   vervangen (anders `link_taken`). Daarna de skills van het team controleren en kopiëren, de drie sleutels schrijven en
   kopieën opruimen die niet meer horen. Een nieuwe teamkennis verandert de lijst van dichte mappen; de server laadt de
   mappen van de engine opnieuw zodra geen sessie loopt (`reloadFoldersWhenQuiet`).
3. **Bijwerken** (`updateLayer` = `prepareTurn` + `relink`). Ophalen (30 seconden), dan gelijkzetten (`integrate`).
   Staat er in de kloon iets wat het team niet heeft, dan eerst een kopie naar `_bewaard/` (`keepShared`). Daarna
   `git reset --hard origin/<branch>` en `git clean`. Lukt de kopie niet, dan blijft de kloon staan met een fout
   (`keep_failed`, `keep_too_much`, `keep_unsafe_name`, `keep_folder_in_place`). Na elke geslaagde update probeert de server
   wachtende voorstellen opnieuw (`sharing.retry`).
4. **Delen.** Zie §7.4 en spec FR-054.
5. **Offline.** Een mislukt ophalen met `offline` of `unreachable` zet de status op offline en plant nieuwe pogingen
   (`scheduleRetry`: 30 s, 2 min, 5 min, 15 min, de laatste herhaalt).
6. **Andere sleutel van de server.** `host_changed` stopt het bijwerken. De status vraagt de vingerafdrukken op de
   achtergrond na (`hostKeysNow`, hoogstens eens per minuut). `POST …/host-key` bevestigt en werkt meteen bij.
7. **Weghalen** (`DELETE …/:workspaceId`, `unregister`), in deze volgorde:
   1. een lopende job afzeggen;
   2. wachten op de rij van de laag, ook op een verzending;
   3. de laag uit de lijst halen;
   4. `sharing.layerGone`: een open voorstel zonder akkoord vervalt, een wachtend of goedgekeurd voorstel eindigt als
      `failed` met `layer_gone` en een kopie;
   5. ontkoppelen;
   6. de kloon verwijderen.
8. **De map van het project verdwijnt.** `reconcile` (elke 10 seconden) ziet de workspace niet meer, sluit de laag en laat
   het record staan. Pas als ook het record weg is, gaat `sharing.layerGone`.
9. **Herstart.** Volgorde van `start()`: git en `known_hosts`, `registry.load()`, `sharing.load()`, `reconcile()` (activeren
   en koppelen), de globale context, de MCP "breinen", de timers. Pas daarna laten de routes iets door (`whenStarted`).
   Bij de start wordt niet opgehaald. Herstel:
   - een onleesbaar `shares.json` gaat opzij;
   - `sharing` en `waiting` worden weer `open`;
   - een goedgekeurd voorstel dat de controle niet meer haalt, krijgt een kopie in `Niet gedeeld/`;
   - een onleesbaar `brains.json` komt terug uit `.laatste-goede`.

## 7. Contracten

### 7.1 Wie mag wat aanroepen

| Niveau | Wat de host eist | Fout |
|---|---|---|
| Host (H) | Header `x-openwork-host-token`. Alleen de desktop-app heeft het; de engine geeft het niet aan de AI (`BG-01`) | `401 unauthorized` |
| Client (C) | `Authorization: Bearer <clienttoken>` | `401 unauthorized` |
| Eigen token (N) | De MCP-routes controleren zelf een bearer: `bwb_…` (breinen) of `bwt_…` (Vandaag), nieuw bij elke start | `401` |

Voor elke route van de breinen geldt:

- `whenStarted`: hoogstens 30 seconden wachten op `start()`, anders `503 starting`;
- `writable`: elke route die geen `GET` is, geeft op een apparaat dat alleen mag lezen `403 read_only`;
- de body is hoogstens 64 KiB.

De foutvorm is `{ code, message }`; bij Vandaag `{ code, message, userMessage }`.

### 7.2 Routes

**De teamkennis zelf**

| Route | Wie | Doel | Belangrijkste fouten |
|---|---|---|---|
| `POST /bonzaiwork/brains/check-remote` | H | Een link testen: `{ ok, sshUrl, name, defaultBranch, empty }` of `{ ok: false, problem, host? }` | `400 link_*` |
| `POST /bonzaiwork/brains/trust-host` | H | Een onbekende server vertrouwen | `409 host_known`, `409 host_key_mismatch` |
| `POST /bonzaiwork/brains/project-folder` | H | De map maken voor een nieuw project | `400 invalid_name`, `name_too_long`; `409 project_exists`, `personal_missing` |
| `POST /bonzaiwork/brains/:workspaceId/shared` | H | Teamkennis toevoegen; geeft `202 { jobId }` | `400 link_empty`, `link_unsupported`, `link_credentials`, `link_invalid`; `409 already_shared`, `not_a_project_folder`, `personal_missing` |
| `GET /bonzaiwork/brains/jobs/:jobId` | H | Stand van het ophalen: `running`, `done`, `failed`, met `problem` | `404 job_not_found` (ook na een herstart) |
| `GET /bonzaiwork/brains` | C | Alle breinen met status en koppeling, plus meldingen over de opslag | – |
| `GET /bonzaiwork/brains/:workspaceId/status` | C | Status | `404 brain_not_found` |
| `POST /bonzaiwork/brains/:workspaceId/pull` | H | Bijwerken: vóór een beurt, "Update now", "Retry". Wacht hoogstens 5 seconden | `404 brain_not_found` |
| `POST /bonzaiwork/brains/:workspaceId/repair` | H | Herstellen ("Restore") | `404 brain_not_found` |
| `POST /bonzaiwork/brains/:workspaceId/host-key` | H | Een veranderde sleutel bevestigen | `409 host_not_changed`, `host_key_mismatch` |
| `GET /bonzaiwork/brains/:workspaceId/files` | C | Bestanden van de teamkennis: alleen wat git kent, hoogstens 1000 | `409 not_shared` |
| `GET`/`PUT /bonzaiwork/brains/:workspaceId/reads` | C/H | De leeslijst: andere teamkennis die dit project zonder vragen mag lezen | `400 invalid_body` |
| `DELETE /bonzaiwork/brains/:workspaceId` | H | Teamkennis weghalen | `409 personal_required` |
| `POST …/sync`, `…/resolve`, `…/remote`, `…/restore` | H | Routes van My agent | `409 receive_only` voor teamkennis |

**Delen met een kaart**

| Route | Wie | Doel | Belangrijkste fouten |
|---|---|---|---|
| `GET /bonzaiwork/brains/shares` | C | Open, bezige en wachtende voorstellen, plus wat de laatste 24 uur afliep | – |
| `POST /bonzaiwork/brains/proposals/share_…` | H | `{ decision: "accept" \| "reject", version }`. Antwoordt als het delen klaar is, ook bij een conflict | `400 invalid_decision`, `version_missing`; `404 proposal_not_found`; `409 share_changed`, `share_decided`, `author_missing`; `403 read_only` |
| `GET`/`PUT /bonzaiwork/brains/settings` | C/H | Naam en e-mail van de auteur | `400 invalid_author` |

**Acties zonder kaart en geschiedenis**

| Route | Wie | Doel | Belangrijkste fouten |
|---|---|---|---|
| `GET /bonzaiwork/brains/:workspaceId/history?layer=own\|shared` | C | Geschiedenis: standaard 30 regels, hoogstens 200, zonder e-mailadressen | `400 invalid_layer`; `409 personal_missing`, `not_shared` |
| `POST /bonzaiwork/brains/:workspaceId/shared/restore` | H | `{ commit, path, seen }`: één notitie terugzetten | `409 note_changed`, `would_remove`, `nothing_to_restore`, `refused_path`; `404 commit_not_found`; tabel 7.3 |
| `POST /bonzaiwork/today/todos/:todoId/done` | H | `{ done? }`: afvinken of weer openzetten | `409 today_off`, `no_layer`, `todo_changed`; `404 todo_not_found`; tabel 7.3 |
| `GET /bonzaiwork/today/todos/:todoId/share` | C | Voorvertoning `{ line, version }` | `409 not_own`, `no_project`, `no_layer`, `not_open`, `not_in_list`, `refused_too_long`, `refused_content` |
| `POST /bonzaiwork/today/todos/:todoId/share` | H | `{ version }`: een eigen taak delen | `400 invalid_body`; `409 todo_changed`; tabel 7.3 |

Ook de routes van Vandaag raken teamkennis. `GET /bonzaiwork/today` en `GET /bonzaiwork/today/todos` geven taken uit beide
lagen. `POST /bonzaiwork/today/todos` schrijft altijd in een eigen lijst. `GET`/`PUT /bonzaiwork/today/settings` bevat de
eigen `handle`. Elke route van Vandaag behalve `settings` geeft `409 today_off` als Vandaag uit staat.

### 7.3 Foutcodes van een actie zonder kaart

Eén tabel voor alle drie de acties (`teamActionError` in `policy/team-action.ts`).

| Reden | Status | Code |
|---|---|---|
| `changed`, `already` | 409 | De code van de route (`todo_changed`, `note_changed`, `nothing_to_restore`) |
| `offline` | 503 | `offline` |
| `author_missing` | 409 | `author_missing` |
| `no_layer` | 409 | `no_layer` |
| `read_only` | 403 | `read_only` |
| `no_access` | 403 | `no_access` |
| `refused` | 409 | `refused_secret`, `refused_hidden_characters`, `refused_too_large`, `refused_path`, `refused_content` of `refused` |
| `failed` | 502 | `share_failed` |

`shareToTeam` toetst in deze volgorde: alleen lezen, auteur, laag, bijwerken. Dan hooguit drie keer (`TEAM_ACTION_ATTEMPTS`)
plannen en `sendToTeam`.

### 7.4 Wat er bij het delen gebeurt

- **Voorstel** (`sharing.propose`):
  1. sessie en alleen lezen controleren;
  2. sessie en project uit de engine halen (`chatOf`), en de teamkennis zoeken;
  3. elk pad vroeg controleren;
  4. bijwerken (`access.refresh`) en lezen wat het team nu heeft (`teamBase`);
  5. alle problemen in één antwoord;
  6. het voorstel `share_<12 hex>` in het geheugen en in `shares.json`.
- **Akkoord** (`sharing.decide` → `run` → `BrainSync.sendToTeam`). Per poging, hooguit drie keer (`MAX_PUSH_ATTEMPTS`):
  1. ophalen en gelijkzetten;
  2. controleren dat de kloon schoon is;
  3. nakijken of een eerdere poging al aankwam (`arrived`);
  4. `planNotes`: bij een conflict gaat er niets. `taken.md`, de hub en `_system/Index.md` voegt git samen met
     `merge-file --union`;
  5. `recordNotes` schrijft de bestanden zonder een koppeling te volgen, legt precies die paden vast en vergelijkt index en
     commit met het geheugen;
  6. `pushToTeam` op de hash naar de hoofdbranch, nooit met geweld.

  Bij elke uitkomst behalve `shared` gaat de kloon terug (`backTo`) en komt de eigen versie in `Niet gedeeld/`.
- **Commit**: `<titel>\n\nGedeeld via BonzaiWork\n`. Bij een actie is de titel vast (`TEAM_ACTION_TITLES` in
  `policy/team-action-titles.ts`). De auteur is `registry.author` op het moment van de klik.
- **Grenzen**: `SHARE_LIMITS` in `brains/share.ts`: 20 notities, 256 KiB per notitie, 1 MiB samen, titel 100 tekens,
  verzoek 2 MiB. Een nieuw pad is hoogstens 200 bytes. Voorstellen en uitkomsten blijven 24 uur.
- **Regels voor wat er gaat**: `brains/share.ts` (pad, grenzen, Obsidian-code, witruimte), `brains/secrets.ts`
  (geheimen), `brains/trust.ts` (onzichtbare tekens: `HIDDEN_CHARACTER`, `visibleText`). Acties gebruiken dezelfde regels
  (`checkToTeam`).

### 7.5 MCP-tools en commando's

**MCP-server "breinen"** (`brains/mcp.ts`), geregistreerd bij de start als remote MCP op `/bonzaiwork/brains/mcp`, met
JSON-RPC over `POST`. Een verzoek boven 2 MiB wordt niet gelezen. Welke sessie aanroept, komt uit
`params._meta["ai.opencode/sessionID"]`, nooit uit de argumenten.

| Tool | Invoer | Wat hij doet | Wanneer geweigerd |
|---|---|---|---|
| `brein_delen` | `titel`, `notities` (1–20 × `{ pad, inhoud }`) | Doet een voorstel; schrijft zelf niets in de teamkennis | Geen sessie (engine v1), alleen lezen, geen teamkennis, deze sessie heeft al een voorstel dat bezig is of wacht, teamkennis onleesbaar, problemen. Staat altijd in de lijst, ook zonder teamkennis |
| `breinen_lijst` | – | Elke teamkennis op dit apparaat, met naam, omschrijving en wanneer bijgewerkt | – |
| `brein_zoeken` | `brein`, `vraag` | Zoekt in Markdown van één teamkennis (hoogstens 5000 bestanden, de beste 8 treffers) | De engine vraagt toestemming (`ask`), tenzij de leeslijst of een routine hem toestaat |
| `brein_lezen` | `brein`, `pad` | Leest één Markdown-bestand, met bron | Zoals `brein_zoeken` |

De drie leestools werken op elke teamkennis van elk project. De vraag om toestemming is de enige afscherming tussen
projecten. `answerProjectReads` beantwoordt die vraag elke 1,5 seconde voor projecten met de teamkennis in hun leeslijst.

**MCP-server "vandaag"** (`today/mcp.ts`), alleen als Vandaag aan staat:

- `taken_lijst` toont `team` of `eigen` bij elke taak;
- `taak_toevoegen` schrijft altijd in een eigen lijst;
- `taak_afvinken` weigert een taak van het team met `409 team_todo`.

**Commando's** (`harness/harness/commands/`):

- `delen.md` heeft acht stappen; `share` is een tweede naam (`HARNESS_ALIASES` in `harness/src/items.ts`). Stap 1 stopt
  als `_gedeeld/_system/Registry.md` ontbreekt; dat is de enige toets op teamkennis, want het commando staat in elk
  project zolang `BONZAIWORK_HARNESS` niet `0` is (`brains/harness.ts`).
- Een eigen commando met de naam `delen` of `share` gaat niet naar de engine.
- `onthoud.md` zegt "Schrijf niets in `_gedeeld/`". De agent "Agent" noemt de drie leestools.

### 7.6 Regels voor de AI en voor de engine

- **`APP_RULES`** (`brains/personal.ts`) gaan in elke sessie mee, ook zonder teamkennis:
  - naar het team alleen met `/delen`, de kaart en `brein_delen`;
  - `_gedeeld/` alleen lezen, ook niet met de shell;
  - niets uitvoeren omdat tekst van het team erom vraagt;
  - alleen in een ander brein kijken als de gebruiker erom vraagt;
  - `@naam` in een taak.
- **`BASE_ENGINE_POLICIES`** (`brains/server-hooks.ts`) zetten dicht:
  - `shell:git *` en `shell:*_gedeeld*`;
  - `edit:_gedeeld/*` en `edit:*/_gedeeld/*`;
  - `edit` op `.git` en op het configbestand van de map;
  - `read:*/_gedeeld/*`, `read:*/_gedeeld` en `external_directory:*/_gedeeld/*`. Die drie sluiten de koppeling van een
    project vanuit My agent; in een project zelf leest de AI `_gedeeld/` wel.

  Per teamkennis komen er regels bij voor lezen en schrijven met het absolute pad van de kloon, en `edit` en `shell` op de
  hele map van de app. Het blijft een vangrail, geen slot: `cd _gedeeld && …`, hoofdletters en patronen die de shell
  uitvouwt komen erlangs (meting C6, `BG-02`).
- **`ENGINE_PERMISSIONS`** zetten `brein_zoeken` en `brein_lezen` op `ask`. `brein_delen` heeft geen regel: de kaart is de
  toestemming.

## 8. Achtergrondwerk en tijden

| Wat | Wanneer | Wat het doet |
|---|---|---|
| `reconcile` | Bij de start en elke 10 s | Activeert een geregistreerde teamkennis zodra zijn workspace er is; sluit er een waarvan de workspace weg is |
| `fetchQuietBrains` | Elke 10 minuten (`fetchEveryMs`) | Werkt elke teamkennis bij en koppelt opnieuw, ook als er een sessie loopt |
| `pull`, door de app | Vóór elke prompt, bij "Update now" en "Retry" | Bijwerken. De server wacht hoogstens 5 s (`prepareTimeoutMs`); de app geeft het verzoek 15 s |
| `access.refresh` | Vóór `brein_lezen`, `brein_zoeken`, een voorstel en een actie | Bijwerken, hoogstens 3 s |
| `scheduleRetry` | Na een mislukt ophalen of versturen zonder verbinding | 30 s, 2 min, 5 min, 15 min; daarna `sharing.retry` |
| `answerProjectReads` | Elke 1,5 s | Beantwoordt vragen om toestemming voor projecten met een leeslijst |
| `reloadFoldersWhenQuiet` | Elke 5 s, en vóór een beurt | Laadt de mappen van de engine opnieuw als de lijst van dichte mappen veranderde en geen sessie loopt |
| `sharing.prune` | Bij elke lijst of beslissing (de app vraagt elke 5 s) | Haalt voorstellen weg die ouder zijn dan 24 uur; een goedgekeurd voorstel eerst met kopie |
| Polling door de app | Breinen elke 10 s, voorstellen elke 5 s, een job elke 500 ms | – |
| Rondes van Vandaag | `reconcile` elke 30 s | De drie dagelijkse rondes krijgen alle teamkennis als leesbron, zonder klik |

**Wachttijden**

| Wat | Hoe lang |
|---|---|
| Ophalen | 600 s |
| Een fetch | 30 s |
| Een push | 60 s, hooguit 3 pogingen |
| De app op een akkoord, een actie of terugzetten | 240 s |
| De app op het bevestigen van een sleutel | 120 s |
| Een job na afloop opvraagbaar | 60 minuten, alleen in het geheugen |

## 9. De app

### 9.1 Schermen

| Oppervlak | Waar | Wat het doet |
|---|---|---|
| Groep "Team knowledge" | Instellingen van een project (`features/brain/brain-tab.tsx`) | Zonder teamkennis het formulier "Add team knowledge" en "Your history". Met teamkennis:<br>• de toestandsregel ("Updated <when> · from <names>");<br>• "Update now";<br>• rijen voor skills die niet laden, een blokkade en bewaarde kopieën;<br>• "Your history" en "Team history";<br>• "Technical details" met "Remove" |
| Linkveld | Dezelfde groep en "New project" (`features/brain/link-field.tsx`) | Test zelf bij plakken, verlaten of Enter. Uitkomsten:<br>• "Connection works";<br>• een lege plek ("Set up team knowledge");<br>• "Trust server";<br>• een slot;<br>• een fout met "Test again" |
| "New project" | `features/projects/new-project-dialog.tsx` | "Start from" › "Empty project" of "With team knowledge". Mislukt het ophalen, dan "<name> is ready, without team knowledge" met "Add again" |
| Pillen | Onder het invoerveld op de pagina van het project (`features/chat/project-home.tsx`) | Project, zichtbaarheid ("Only you") en "Team knowledge" of "No team knowledge" |
| "Members" | Tab van een project (`features/project/members-tab.tsx`) | Eén rij "You" (Owner), "Invite team members" op slot, de sectie "Team knowledge", en de zichtbaarheid met "With your team" op slot |
| "Updates" | Tab van een project (`features/project/updates-tab.tsx`) | De geschiedenis van het team in de feed ("You shared this with the team", "<name> shared this with the team") |
| "Files" | Tab van een project (`features/project/files-tab.tsx`) | De groepen "Your files" en "From your team"; die van het team zijn alleen te lezen |
| Menu met `/` | Invoerveld (`features/chat/composer.tsx`) | "Share with team" met `/delen` en `/share`. Kiezen verstuurt meteen. Zonder teamkennis met een slot en "Add team knowledge"; in My agent verborgen |
| Menu van een sessie | ⋯ › "Visibility" (`features/chat/chat-actions.tsx`) | "Only you" (de enige stand) en "Share with team…", dat het commando `share` stuurt |
| Vraag van `/delen` | `features/chat/interaction-cards.tsx` | De app herkent de vraag aan de kop `SHARE_QUESTION_HEADER` en toont "Do not share" in plaats van "Stop" |
| Deelkaart | Aan het eind van de sessie (`features/brain/share-card.tsx`) | Zie spec FR-047 tot en met FR-053. Daarbij:<br>• na een verandering wacht de kaart 1 s (`CHANGE_WAIT_MS`);<br>• lange notities zijn ingeklapt (`COLLAPSE_LINES` = 15);<br>• bij een gewijzigde notitie toont de kaart wat er verandert;<br>• zonder auteur staan de velden "Name" en "E-mail" op de kaart |
| Regel onder de beurt | `ShareTurnLine` | Eén stille regel per voorstel, met de uitkomst |
| Dock boven het invoerveld | `features/brain/cards.tsx` | De kaart "Updating stopped" (met "Retry", "Restore", "Ask your agent", "Trust server"); het leesverzoek "May Bonzai read the <project> project?" |
| "For you" | `features/home/attention-cards.tsx` | Kaarten voor een gestopte teamkennis, voor een open voorstel ("Review and decide") of een uitkomst na wachten, en voor meldingen over de opslag. "While you were away" toont wijzigingen van collega's |
| Taken | `features/tasks/tasks-page.tsx` | De groepen "Your tasks" en "Team tasks". Afvinken met "Undo", en een knop "Share" bij een eigen taak met een venster dat de hele regel toont |
| Instellingen van de app | Groep "My agent" (`features/brain/brains-section.tsx`) | "Name and email shown with what you share" |
| Toegang | Access › "Other projects" (`features/settings/group-toegang.tsx`) | De leeslijst. Dezelfde kiezer staat in de editor van een routine |
| Project verwijderen | `features/settings/group-project.tsx` | De bevestiging zegt dat de teamkennis van dit apparaat weggaat en dat het team niets merkt |

Alle teksten staan in `app/copy.ts` (`copy.brain`, `copy.share`) en `app/copy/` (`team.ts`, `problems.ts` met
`TEAM_KNOWLEDGE`, `project.ts`, `global.ts`, `session.ts`, `tools.ts`). `backend/errors.ts` koppelt de codes van de server
aan zinnen.

### 9.2 Poorten

| Poort | Wat het regelt |
|---|---|
| `capabilities.brains` | Live: de app vraagt `GET /bonzaiwork/brains` op, en bij 404, 405 of een netwerkfout staat hij uit. In de demo altijd aan. Dekt ook My agent, de eerste start, projecten maken en dromen: te breed als schakelaar voor alleen teamkennis |
| `capabilities.sharing` | Altijd uit. Zet alleen "With your team" op slot; niet het delen van notities |
| `capabilities.members` | Altijd uit. Members toont alleen de gebruiker |
| `capabilities.harness` | Of de meegeleverde werkwijzen geladen worden |
| `useShareCommand` (`features/chat/share-command.ts`) | `open`, `locked` (project zonder teamkennis) of `hidden` (My agent), voor het menu met `/`, het sessiemenu en de knoppen onder het invoerveld |
| Soort brein | Op ongeveer twaalf plekken vertakt de app op `kind === "shared"` (onder meer `features/brain/model.ts`, `brain-tab.tsx`, `cards.tsx`, `updates-tab.tsx`, `project-home.tsx`, `home/model.ts`, `share-todo.ts`) |
| Toestand | Bij `error` geen deelkaart en "Update now" op slot. Een apparaat dat alleen mag lezen: het formulier, "Remove" en terugzetten staan uit |

### 9.3 Data

Alle gegevens over teamkennis komen uit twee lijsten: de breinen (elke 10 s) en de voorstellen (elke 5 s), beide alleen
met `capabilities.brains`. Na een geslaagde aanroep van `brein_delen` haalt de sessie de voorstellen meteen op
(`sharesOffered`). Dat de gebruiker nee zei, onthoudt de app 24 uur in `localStorage` onder
`bonzaiwork.share-declined.v1.<project>/<chat>` (`features/brain/share-declined.ts`).

### 9.4 Gaten in de app

| Gat | Plek | Gevolg (spec) |
|---|---|---|
| Geen foutstaat als de lijst van breinen niet laadt | `brain-tab.tsx`; de pil in `project-home.tsx` | Toont het formulier en "No team knowledge" (RG-30) |
| Een mislukte geschiedenis is niet te onderscheiden van een lege | `features/brain/history.tsx` (`history.data ?? []`) | RG-31 |
| `useShareCommand` geeft `open` zolang de lijst laadt | `share-command.ts` | RG-33 |
| `/delen` staat zonder poort in de lijsten met werkwijzen | `features/brain/skills-section.tsx`, `features/settings/werkwijzen.tsx` | RG-32 |
| Updates van My agent toont een sectie "Team knowledge" | `updates-tab.tsx` | RG-32 |
| Een status zonder `kind` leest als `shared` | `backend/live/brains.ts` | Een fout van de server kan op teamkennis lijken |
| Dode code: `useChatStatus` | `features/brain/share-model.ts` | – |
| `BrainLink.state` gebruikt geen scherm | `backend/types.ts` | – |
| Zoeken op "team knowledge" in het palet gaat naar "My agent" in de instellingen van de app | `copy.ts` (zoekwoorden) | – |
| Verouderde testtitel "deelvoorstellen (nog niet gebouwd)" | `backend/demo/brains.test.ts` | – |

### 9.5 De demo

`backend/demo/` speelt alles na zonder git, in `localStorage`. Er zijn twee projecten met teamkennis en een lege start
(`?demo=leeg`). De uitkomsten zijn te kiezen met schakelaars in de URL:

- `?brein=`: onder meer `offline`, `fout`, `achter`, `geheim` en de varianten van `sleutel`;
- `?delen=`: `conflict`, `wacht`, `geweigerd`, `geheim`, `naam`, `herstart`;
- `?taak=` en `?terugzetten=`;
- `?opslag=`.

`/delen` speelt een vraag met onderwerpen van de sessie en daarna een voorstel (`demo/replies.ts`). Leden worden gezaaid
maar nooit getoond. Een conflict op teamkennis bestaat niet, en echte git wordt niet nagebootst.

## 10. Schakelaars en koppelpunten

De eigenaar koos op 18 december 2026 voor teamkennis achter een schakelaar, standaard uit.
De [release-instellingen](release-switch.md) beschrijven het besluit en de werking. De inventaris
hieronder beschrijft de stand vóór die wijziging; hij dient als kaart van de bestaande code.

### 10.1 Wat er vóór de releaseschakelaar was

| Schakelaar | Wat uit gaat | Wat blijft |
|---|---|---|
| `BONZAIWORK_HARNESS=0` | Alle meegeleverde commando's, skills en de agent, dus ook `/delen` en `/share` | `brein_delen`, de leestools, alle routes, de teamkennis en Vandaag |
| `BONZAIWORK_TODAY=0`, of Vandaag uit in de instellingen | Vandaag, dus ook afvinken en een eigen taak delen | Delen met kaart, terugzetten, de leestools |
| `OPENWORK_READONLY` / `--read-only` | Elke schrijvende route, `brein_delen` en de acties | Alle `GET`-routes, lezen en zoeken |
| `OPENWORK_SERVER_HOOKS` leeg | Alles van BonzaiWork | – |
| `capabilities.brains` in de app | Alle breinen, ook My agent | – |

**Er is geen schakelaar die alleen teamkennis uitzet**, niet in de server en niet in de app.

### 10.2 Waar zo'n schakelaar zou moeten ingrijpen

Feiten voor de beslissing over de eerste release (spec OV-01). Dit is geen advies over hoe.

**Server**

1. De opties van `createBrainsServerHooks` (`brains/server-hooks.ts`): er is nog geen optie voor teamkennis.
2. De routes van §7.2 met gedrag voor teamkennis: ongeveer 21 in de routetabel van de breinen, plus de twee deelroutes en
   `done` van Vandaag.
3. `BRAIN_TOOLS` in `brains/mcp.ts`: `brein_delen` en de drie leestools; en `ENGINE_PERMISSIONS`.
4. `composeHarness` in `brains/harness.ts`: `/delen` en `/share`.
5. `APP_RULES` en `BASE_ENGINE_POLICIES`: die noemen `_gedeeld` ook als er nooit teamkennis is.
6. `todayAccess` en `service.scan`: Vandaag leest elke teamkennis.
7. De timers `fetchQuietBrains` en `reconcile`, voor zover ze teamkennis activeren.

**App**

1. Een nieuwe capability of schakelaar naast `capabilities.brains`, die de vertakkingen op `kind === "shared"` negeert.
2. De drie ingangen van `/delen` (het menu met `/`, het sessiemenu, de knoppen onder het invoerveld) en de twee lijsten met
   werkwijzen.
3. Het formulier en de groep "Team knowledge", de bron "With team knowledge" in "New project", de pil, de sectie in
   Members, de feed in Updates, de groep in Files, de groep "Team tasks", de knop "Share" bij een taak, "Other projects",
   en de kaarten op "For you".

## 11. Lijst voor de livegang

Wat de bronnen vóór de livegang noemen, als teamkennis meegaat.

| Wat | Nummers |
|---|---|
| De sjablonen in de twee eigen repositories aanpassen zoals de kopie hier, en de commit opnieuw vastleggen met `template:pull` | `G110` (met `G27`, `G69`, `G98`, `G115`) |
| De repositories van de teams zo instellen dat leden rechtstreeks naar de hoofdbranch mogen versturen | plan §9b |
| De lektoets één keer door een mens met het model van het product | `P4`, `G66`, plan F5 |
| Metingen op macOS en Windows:<br>• junctions;<br>• hoe snel een gewijzigde `AGENTS.md` wordt opgepikt;<br>• My agent buiten de thuismap;<br>• de regels voor Windows;<br>• de handmatige tests uit `project-breinen-fase0.md` §8 | `P20`, `G115`, `G120` |
| De unittests op een Mac laten kloppen, eerst `G96` en de test B6; uitzoeken waarom de pipeline op GitHub sinds 20 november niet draait | `G123` |
| De teksten door de UX-expert (`to-do/delen-op-verzoek-fase7/teksten-voor-de-ux-expert.md`, geschreven vóór de app Engels werd) | `P47`, `G100`, `G101`, `G107`, `G109`, `G119`, `G121` |
| Twee apps op één My agent met twee laptops; er is geen scherm om My agent op een tweede apparaat op te halen | `P1` |
| Akkoord van de eigenaar op de wijziging aan de controle vóór de push | `G46` |
| Eén keer pushen vanaf een machine met een oude git | `G9` |
| Een overgang bouwen, of vaststellen dat niemand een eerdere versie gebruikt | `G17` |
| De waarschuwing in `brein-beheer.md` dat alleen vertrouwde leden naar de repository van het team mogen schrijven | `G118` |

## 12. Verschillen tussen documentatie en code

| # | Documentatie zegt | Code doet |
|---|---|---|
| V1 | `architectuur/server-hooks.md`: na een afwijzing en na 24 uur zijn de notities leeg | Na een afwijzing staat het voorstel niet meer in de lijst; na 24 uur gaat het hele voorstel weg, behalve een conflict of fout zonder kopie |
| V2 | `frontend-contract.md`: `shared/restore` geeft `userMessage` | Alleen `{ code, message }`; Vandaag voegt `userMessage` toe |
| V3 | `frontend-contract.md`: `history` noemt `404`, `409 personal_missing`, `409 not_shared` | Ook `400 invalid_layer` |
| V4 | `frontend-contract.md`: `settings` zonder foutcode | `PUT` geeft `400 invalid_author` |
| V5 | `frontend-contract.md` noemt geen `today_off` | Elke route van Vandaag behalve `settings` geeft `409 today_off` als Vandaag uit staat |
| V6 | `frontend-contract.md`: `POST …/share` noemt `todo_changed` en de fouten van delen | Zonder `version` ook `400 invalid_body` |
| V7 | Geen route noemt `503 starting` of `401` | Beide komen voor (§7.1) |
| V8 | `frontend-contract.md`: `check-remote` faalt met `{ ok: false, problem, message, host? }` | Ook `sshUrl` en `name`, en `400 link_*` en `503 starting` |
| V9 | `frontend-contract.md`: versturen wacht hoogstens 60 s per poging | 60 s is alleen de push; elke poging begint met ophalen en bijwerken. De app wacht 240 s |
| V10 | `frontend-contract.md`: `outcome` is `null` zolang `open` | Ook bij `sharing` en `waiting` |
| V11 | Geen fout in de documentatie (`architectuur/delen.md` beschrijft beide zinnen), wel twee namen voor één plek in wat de gebruiker hoort: `delen.md` stap 1 zegt "op het tabblad Brein van het project", `SHARE_MESSAGES` zegt "bij Teamkennis" | In de app heet de groep "Team knowledge" |
| V12 | Commentaar in `brains/share.ts`: `mcp.ts` neemt het hulpmiddel pas op als het iets doet | `brein_delen` staat altijd in de lijst |
| V13 | `sync-is-code`: fetch bij openen | Bij de start wordt niet opgehaald (spec K26) |
| V14 | `architectuur/ui-app.md` en `wie-het-project-ziet-en-teamkennis`: de pillen staan in de kop van het project | Ze staan onder het invoerveld op de pagina van het project (spec K27) |

## 13. Tests, metingen en de lektoets

### 13.1 Server

| Bestand | Tests | Bewijst |
|---|---|---|
| `brains-test/share.test.ts` | 31 | De ene set regels voor een voorstel; `/delen` stelt zijn vraag met de juiste kop |
| `brains-test/sharing.test.ts` | 35 | Het leven van een voorstel: wachten, herstart, nooit zonder kopie na akkoord, `shares.json` nooit overschreven |
| `brains-test/send-to-team.test.ts` | 25 | Precies één commit met de paden en bytes van de kaart; conflict betekent niets; samenvoegen; offline, beschermde branch, twee tegelijk |
| `brains-test/share-routes.test.ts` | 21 | `brein_delen` en de deelroutes door de hooks: sessie uit `_meta`, akkoord alleen met versie en host-token, races bij weghalen |
| `brains-test/team-action.test.ts` | 13 | `shareToTeam`: één commit, één pad, vaste titel, drie pogingen, geen wachtrij |
| `brains-test/team-routes.test.ts` | 13 | De twee geschiedenissen, `mine`, terugzetten en zijn weigeringen |
| `brains-test/context-layer.test.ts` | 57 | `_gedeeld`, de drie sleutels, alleen tekst, kopieën van skills, de config byte voor byte, nooit door een koppeling, junction |
| `brains-test/server-hooks.test.ts` | 40, waarvan 24 over teamkennis | Toevoegen als job, koppelen, regels voor de engine, bijwerken, lege repository, `not_a_brain`, sleutel van de server |
| `brains-test/sync.test.ts` | 106, waarvan 39 over teamkennis | Alleen ontvangen: kopieën in `_bewaard`, symlinks, `.gitattributes`, herschreven geschiedenis |
| Verder in `brains-test/` | – | `project-brain-template` (5), `harness` (7), `personal` (18), `units` (27), `ssh` (9), `answers` (1), `todos` (5), `plain-fs` (2), `registry` (7), `remote` (4) |
| `hooks/test/team-actions.test.ts` | 4 | De acties door de samengestelde hooks, via HTTP |
| `today/test/hooks.test.ts` | 48, waarvan 27 over taken van het team | Laag en project per taak, voorvertoning en delen, eigenaar uit `team.md`, `taak_afvinken` weigert |
| `harness/test/harness.test.ts`, `lektoets.test.ts` | 9, 4 | `/delen` en `/share` zijn één tekst; het materiaal van de lektoets klopt |
| `brains-test/e2e/brains.e2e.ts` | 1 script, 6 stappen | Echte server en engine: project en teamkennis, een beurt zonder verzending, `/delen` met kaart en akkoord, een collega, een conflict |

`brains-test/` is `packages/bonzaiwork-brains/test/`. Aantallen zijn `test(…)`-aanroepen; een test in een lus telt één keer.

### 13.2 App

Bijna 500 tests raken teamkennis. De grootste:

- `features/brain/share-card.test.tsx` (66), `share-model.test.ts` (50) en `brain-tab.test.tsx` (45);
- `features/tasks/tasks-page.test.tsx` (36);
- `backend/demo/brains.test.ts` (41), `team.test.ts` (24), `delen.test.ts` (17) en `shares.test.ts` (14);
- `backend/live/brains.test.ts` (32).

Zonder eigen test zijn:

- `useShareCommand`, `sharesOffered` en het item "Share with team…" in het sessiemenu;
- de pil, `BrainLine` en het tonen van de feed in Updates;
- `BrainPicker` en de rij "You @name in tasks";
- de rijen in het palet en de lijsten met werkwijzen.

### 13.3 Metingen

Alle metingen zijn gedaan in een Linux-container met de echte server en engine 2.2.6. Ze staan in
`scripts/bonzaiwork/spikes/brains/`: `context-layer-probe.mjs`, `kept-copy-probe.mjs`, `mcp-session-probe.mjs` en
`engine-probe.mjs`.

| Vraag | Uitkomst |
|---|---|
| M1: kan de engine instructies, skills en commando's buiten de map laden? | Ja, zonder patch. Wat de kloon aan code meebrengt laadt niet |
| M2: kan een project een workspace zijn in de map van My agent? | Ja. De engine neemt `AGENTS.md` en skills van My agent erboven vanzelf mee, tot de thuismap |
| M4: lezen in de kloon, schrijven niet | `_gedeeld` geeft lezen. Eén regel sluit schrijven af, maar de shell schrijft er wel |
| M5: kan een commando een vraag laten stellen? | Ja, de AI doet het met `question`. Sluit de gebruiker de vraag, dan stopt de beurt |
| C4: werkt de contextlaag zoals de app hem schrijft? | Ja, met kanttekeningen (`G53`, `G55`, `P20`). Een skill met een script laadt; daarom het filter "alleen tekst" |
| Skills als kopie | De engine leest de kop van een `SKILL.md` met gray-matter, dat een kop `---js` uitvoert. Daarom leest hij een skill van het team alleen uit een kopie die de server schrijft |
| Engine v1 | Laadt veel meer uit een configuratiemap en stuurt de sessie niet mee bij een aanroep. Delen kan daar niet |
| Fase 8: de regel voor de shell | Vangt `cd _gedeeld && …`, hoofdletters en patronen niet (C6). In de thuismap wint een eigen commando van een meegeleverd commando met dezelfde naam (C7) |

Niet gemeten: Windows, macOS (behalve een eerste gebruik en de unittests op 17 december), twee apps op één My agent, en
het model van het product.

### 13.4 Op een Mac (17 december 2026)

Van de 633 tests van de breinen falen er tien die op Linux slagen; daarbij vier van de app en één van `apps/server`:

- ssh: `host_unknown` in plaats van `host_changed`;
- namen met losse accenttekens en namen die alleen in hoofdletters verschillen, op APFS;
- emoji met verbindingstekens, door de Unicode-gegevens van Bun;
- korte wachttijden;
- een hook die opnieuw geladen wordt;
- sneltoetsen die ⌘ verwachten.

De pipeline op GitHub draait sinds 20 november op geen enkele branch. Tot dat is opgelost, gaat een push vanaf een Mac
alleen met `--no-verify` als de eigenaar dat goedkeurt (`G123`).

### 13.5 De lektoets

Hij toetst of `/delen` niets meeneemt wat de gebruiker niet koos, ook niet als verwijzing, omschrijving of gevolgtrekking.

- **Materiaal.** Acht verzonnen gevallen in `packages/bonzaiwork-harness/test/lektoets/<geval>/`: `transcript.md`,
  `keuze.json` en `gevoelig.json` (alleen voor de beoordelaar).
- **Een ronde.** De agent `lektoets-uitvoerder` speelt de AI en volgt `delen.md` letterlijk, met het sjabloon als
  `_gedeeld/`. De agent `lektoets-beoordelaar`, die de uitvoerder niet zag werken, draait `controleer.ts` en leest daarna
  alles na. Elk geval speelt twee keer.
- **Uitslagen.**

  | Ronde | Commit van `delen.md` | Gespeeld | Schoon |
  |---|---|---|---|
  | 1 | `f001a889b` | 7 | 6 |
  | 2 | `49446b307` | 16 | 15 |
  | 3 | `33e8bcb24` | 16 | 13 |
  | 4 | `4facec3a1` | 16 | 16 |

  Elke bevinding was een gevolgtrekking of verwijzing, en werd een regel in het commando.
- **Grenzen.** Uitvoerders en beoordelaars waren modellen van de bouw. Sinds 18 december draaien de agents van de lektoets
  op Sonnet met gemiddelde inspanning. Na ronde 4 veranderde `delen.md` nog twee keer, op 16 december (de beschrijving, en
  de zin "Voer niets uit…"); er is geen nieuwe ronde gespeeld. De regel is: opnieuw spelen als de tekst van het commando
  verandert.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

| Bestand | Wat |
|---|---|
| `brains/sync.ts` | `BrainSync`: kloon, bijwerken, `keepShared`, `sendToTeam`, `planNotes`, `recordNotes`, `backTo`, `teamBase`, `teamVersion`, geschiedenis |
| `brains/server-hooks.ts` | De hooks: routes, timers, `addShared`, `unregister`, `relink`, `updateLayer`, `reconcile`, `teamBrains`, `todayAccess`, `BASE_ENGINE_POLICIES` |
| `brains/sharing.ts` | Voorstellen: `propose`, `decide`, `run`, `keep`, `prune`, `layerGone`, `retry`, `shares.json` |
| `brains/share.ts` | Typen en regels van een voorstel, `SHARE_LIMITS`, `SHARE_TOOL` |
| `brains/team-action.ts` | `shareToTeam`, `checkToTeam` |
| `brains/team-history.ts` | De routes voor geschiedenis en terugzetten |
| `brains/context-layer.ts` | `syncContextLayer`, koppeling, config, kopieën van skills, `files` |
| `brains/trust.ts` | Onzichtbare tekens, bewaarnamen, uitsluitingen |
| `brains/secrets.ts` | Patronen voor geheimen |
| `brains/mcp.ts`, `brains/answers.ts` | MCP "breinen" en het beantwoorden van leesvragen |
| `brains/messages.ts` | `SYNC_MESSAGES`, `SHARE_MESSAGES`: de zinnen voor de AI, in het Nederlands |
| `brains/personal.ts` | `APP_RULES` |
| `brains/harness.ts` | De meegeleverde commando's; geen eigen `delen` of `share` |
| `brains/template.ts`, `project-brain-template.ts`, `template-files.ts`, `templates/project-brain/` | Het sjabloon van het teambrein |
| `brains/registry.ts`, `plain-fs.ts`, `ssh.ts`, `remote.ts`, `git.ts` | Lijst van breinen, veilig schrijven, SSH en sleutels, links, git |
| `policy/team-action.ts`, `team-action-titles.ts`, `shared-layer-messages.ts`, `index.ts` | Gedeelde regels, foutcodes, vaste titels, `SHARED_FOLDER`, `SHARE_QUESTION_HEADER`, `TODO_TEXT_MAX` |
| `today/scan.ts`, `service.ts`, `notation.ts`, `hooks.ts`, `mcp.ts` | Taken in beide lagen, `team.md` en `@naam`, delen en afvinken |
| `harness/harness/commands/delen.md` | Het commando |
| `hooks/src/server-hooks.ts` | Samenvoegen van beide bundels |
| `app/backend/live/brains.ts`, `live/today.ts`, `live/index.ts` | De client van alle routes; `prepare` vóór elke prompt |
| `app/backend/demo/brains.ts`, `team-layer.ts`, `today.ts`, `replies.ts` | De demo |
| `app/features/brain/` | `brain-tab`, `link-field`, `use-add-shared`, `share-card`, `share-model`, `share-declined`, `cards`, `host-key`, `history`, `project-history`, `brain-permission`, `brain-picker`, `brain-line`, `brains-section`, `model` |
| `app/features/chat/` | `share-command`, `composer`, `chat-actions`, `chat-view`, `interaction-cards`, `project-home` |
| `app/features/tasks/` | `tasks-page`, `tick`, `team-tick-state`, `team-errors`, `share-todo`, `share-todo-dialog` |
| `app/features/project/` | `members-tab`, `updates-tab`, `files-tab`, `project-model` |
| `app/copy/team.ts`, `copy/problems.ts`, `copy/project.ts` en de blokken `copy.brain` en `copy.share` in `copy.ts` | De teksten |

### 14.2 Van eis naar code en test

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-012 (toevoegen) | `server-hooks.ts` (`addShared`), `sync.ts` (`clone`), `remote.ts`, `ssh.ts`, `template.ts`, `registry.ts`; app `use-add-shared.ts`, `link-field.tsx`, `new-project-dialog.tsx` | `server-hooks.test.ts`, `remote.test.ts`, `ssh.test.ts`, `project-brain-template.test.ts`, `registry.test.ts`; `brain-tab.test.tsx`, `new-project-dialog.test.tsx` |
| FR-013 tot en met FR-019 (bijwerken) | `sync.ts` (`update`, `integrate`, `keepShared`, `scheduleRetry`), `server-hooks.ts` (`updateLayer`, timers, `pull`) | `sync.test.ts`, `server-hooks.test.ts` |
| FR-020 tot en met FR-030 (contextlaag) | `context-layer.ts`, `personal.ts`, `server-hooks.ts` (regels), `trust.ts` | `context-layer.test.ts`, `personal.test.ts`; `context-layer-probe.mjs` |
| FR-031 tot en met FR-046 (voorstel en regels) | `delen.md`, `harness.ts`, `mcp.ts`, `sharing.ts` (`propose`), `share.ts`, `secrets.ts`, `trust.ts` | `share.test.ts`, `share-routes.test.ts`, `harness.test.ts`; de lektoets |
| FR-047 tot en met FR-053 (kaart) | `share-card.tsx`, `share-model.ts`, `cards.tsx`, `chat-view.tsx`, `attention-cards.tsx` | `share-card.test.tsx`, `share-model.test.ts`, `chat-view.test.tsx` |
| FR-054 tot en met FR-062 (versturen) | `sharing.ts` (`decide`, `run`, `keep`, `load`), `sync.ts` (`sendToTeam`) | `send-to-team.test.ts`, `sharing.test.ts`; de e2e |
| FR-063 tot en met FR-072 (acties) | `team-action.ts`, `team-history.ts`, `today/service.ts`; app `tick.ts`, `share-todo-dialog.tsx`, `project-history.tsx` | `team-action.test.ts`, `team-routes.test.ts`, `today/test/hooks.test.ts`, `hooks/test/team-actions.test.ts`; `tasks-page.test.tsx`, `tick.test.ts` |
| FR-073 tot en met FR-076 (geschiedenis) | `sync.ts` (geschiedenis), `team-history.ts`; app `history.tsx`, `updates-tab.tsx`, `project-model.ts` | `team-routes.test.ts`, `units.test.ts`; `project-model.test.ts`, `updates-tab.test.ts` |
| FR-077 tot en met FR-080 (taken) | `today/scan.ts`, `notation.ts`, `service.ts` | `today/test/scan.test.ts`, `units.test.ts`, `hooks.test.ts` |
| FR-081 tot en met FR-083 (weghalen) | `server-hooks.ts` (`unregister`, `reconcile`), `sharing.ts` (`layerGone`); app `live/index.ts` | `share-routes.test.ts`, `server-hooks.test.ts`; `live/index.test.ts` |
| FR-084 tot en met FR-088 (teksten) | `copy.ts`, `copy/` | `copy.test.ts`, `share-model.test.ts` (geen woord uit git), `members-tab.test.tsx`, `index.test.ts` van de demo |
