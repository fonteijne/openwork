# Teamkennis en delen: plan zoals gebouwd

Hoe teamkennis en delen gebouwd zijn. Wat ze doen en waarom, staat in [spec.md](spec.md); de nummers `FR-…`, `RG-…` en
`BG-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | Gebouwd in fase 0 tot en met 8 van delen op verzoek, samengevoegd in `nightly` op 17 december 2026 (PR #68, merge `18ce50d60`). **[VLAG UIT]** Sinds 18 december 2026 achter `bonzaiworkTeamKnowledge`, standaard uit (PR #71, merge `100f3f0d`) |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457`. Eerste versie: 18 december 2026, op `d6a85ffe0` |
| **Bouwdocumenten** | [`to-do/delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) (plan), `…-bouwplan.md`, `…-afwijkingen.md` (alle P-, B- en G-nummers), `…-metingen.md`, de mappen `…-fase5/` tot en met `…-fase8/` |
| **Architectuur in de kennisbank** | `architectuur/delen.md`, `architectuur/projectmodel.md`, `architectuur/server-hooks.md`, `architectuur/lektoets.md` |
| **Grenst aan** | [releaseschakelaars](../releaseschakelaars/spec.md) (alle vlaggen en omgevingsvariabelen), [upstream-fork](../upstream-fork/spec.md) (het aanhaakpunt in de OpenWork-server), [engine-en-toegang](../engine-en-toegang/spec.md) (tokens, toestemming, de volledige set regels voor de engine), [my-agent-opslag](../my-agent-opslag/spec.md) (`BrainSync` voor My agent, git en SSH), [taken](../taken/spec.md) (index en notatie), [project-chat-root](../project-chat-root/spec.md), [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) (live-backend en demo in het algemeen), [desktop-en-verpakking](../desktop-en-verpakking/spec.md). Zie ook de rij in [spec.md](spec.md) |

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
- **[VLAG UIT]** §4 tot en met §9 beschrijven teamkennis met de vlag `bonzaiworkTeamKnowledge` aan, tenzij er iets anders
  bij staat. Hoe de vlag werkt en wat er met de vlag uit gebeurt, staat in §10.0; "vlag uit" betekent hieronder deze vlag.

## 1. Samenvatting

De server van BonzaiWork is de OpenWork-server met de hooks van BonzaiWork. `hooks/` voegt zes bundels samen
(`createCombinedHooks`); voor teamkennis tellen er twee: `brains/server-hooks.ts` (breinen, teamkennis, delen) en
`today/hooks.ts` (taken). Teamkennis werkt alleen met de vlag `bonzaiworkTeamKnowledge`, en die staat standaard uit
(§10.0). De app (`apps/bonzaiwork`) praat met die routes via een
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
| `AGENTS.md`: zichtbaar gedrag achter een schakelaar | Voldaan sinds 18 december 2026: `bonzaiworkTeamKnowledge` zet alle teamfuncties samen aan of uit, standaard uit (§10.0) | De bouw zelf week af: delen op verzoek verving vastleggen per beurt zonder schakelaar (`V7`), omdat er geen gebruikers waren (spec §13, K15) |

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

Vóór elk verzoek aan de engine vraagt de server de hooks of de map veilig is (`assertEngineWorkspace`; §10.0). Met de vlag
aan zegt die controle altijd ja.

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
| `<state>/brains.json` (+ `.laatste-goede`, `.onleesbaar-<stempel>`) | De lijst van breinen: per teamkennis het workspace-id, de soort, het pad van de kloon, remote, branch, laatst bijgewerkt. Ook de auteur en de leeslijsten. Vorm: `{ version: 1, author: { name, email } \| null, brains: [...], reads: { <workspaceId>: [<workspaceId>, ...] } }`. Rechten `0600`. Met de vlag uit blijft een teamkennis erin staan | `brains/registry.ts` |
| `<state>/shares.json` (+ `.onleesbaar-<stempel>`) | De deelvoorstellen: notities met pad, inhoud, de versie van het team (`base`) en de vorige inhoud; akkoord; uitkomst. Het bestand is een kale JSON-lijst. Rechten `0600`, atomair en op volgorde geschreven. Met de vlag uit leest en schrijft de server het niet | `brains/sharing.ts` |
| `<state>/shared/<workspaceId>/` | De kloon, met `.git` erin. `core.symlinks=false`, `.git/info/exclude`, `.git/info/attributes` (`* -text -crlf -eol -ident -filter -working-tree-encoding`) | `BrainSync.clone`, daarna alleen bijwerken, versturen en herstellen |
| `<state>/context/<workspaceId>/skills/<naam>/` | Gecontroleerde kopieën van skills van het team, met een kop van de server | `brains/context-layer.ts` |
| `<state>/context/<workspaceId>/config.json` | Wat de server in het configbestand van de map toevoegde, op één regel: `{ file, made, keys, commands, legacy? }`. `made` zegt of de server het bestand zelf maakte, `keys` welke sleutels hij toevoegde. `commands` is per naam de SHA-256 van `JSON.stringify([template, description])`, of `null` als dat niet bekend is. Is er niets meer te onthouden (`made` en `legacy` niet waar, geen sleutels en geen commando's), dan haalt `saveConfigState` het weg. Bij losmaken met de vlag uit blijft het staan (§6, punt 10) | `brains/context-layer.ts` |
| `<state>/known_hosts`, `<state>/git/gitconfig`, `<state>/git/no-hooks/` | Bekende servers, een lege git-config, een lege map voor hooks. Gedeeld met My agent | `brains/ssh.ts`, `brains/git.ts` |
| `<state>/harness/<versie>/` | De meegeleverde commando's. Met de vlag aan ook `delen.md` en `share.md`; met de vlag uit haalt de server die twee weg | `brains/harness.ts` |
| `<state>/today.json` | De staat van Vandaag | `today/` |
| `<project>/_gedeeld` | Koppeling naar de kloon (op Windows een junction) | `brains/context-layer.ts` |
| `<project>/opencode.jsonc` (of het eerste dat bestaat van `opencode.jsonc`, `opencode.json`, `.opencode/opencode.jsonc`, `.opencode/opencode.json`) | In drie sleutels wat de server toevoegt: `instructions` (`_gedeeld/AGENTS.md`), `skills` (de kopieën) en `commands` (de commando's van het team, per naam). Eigen waarden van de gebruiker en de rest van het bestand blijven byte voor byte. Zie §6, punt 2 | `brains/context-layer.ts` |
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
   kopieën opruimen die niet meer horen. De grenzen staan in `CONTEXT_LAYER_LIMITS`: 50 skills van hoogstens 20 bestanden,
   3 mappen diep en 256 KiB, 50 commando's van 64 KiB, instructies 64 KiB, een omschrijving 1024 tekens (spec FR-022).
   Skills komen uit `.opencode/skills` en `.opencode/skill` van de kloon, commando's uit `.opencode/commands` en
   `.opencode/command`. Het configbestand (`writeConfig`) wijzigt als tekst, met `jsonc-parser`, zodat commentaar en opmaak
   blijven:
   - in `instructions` en `skills` gaan alleen verwijzingen door `_gedeeld/` of naar de eigen kopieën eruit en erin;
   - in `commands` telt een commando als dat van de server als zijn vingerafdruk klopt met `config.json`. Een naam die de
     gebruiker al heeft, wordt niet overschreven; een beheerd commando dat de gebruiker aanpaste, blijft staan;
   - verandert welk van de vier bestanden geldt, dan schoont de server eerst het oude;
   - een bestand dat de server zelf maakte en dat leeg overblijft, gaat weg, tenzij er commentaar in staat;
   - bij ongeldige JSONC, een sleutel die geen lijst is of een bestand dat geen gewoon bestand is, schrijft hij niets en
     meldt hij `config_invalid`.

   Een skill of commando van het team wordt overgeslagen (`name_taken`) als de naam al van een meegeleverde skill of
   commando is, van een eigen item in My agent (`reservedNames` in `brains/server-hooks.ts`), of in het team al voorkwam.
   Alle redenen (`SkipReason`): `name`, `name_taken`, `link`, `not_text`, `runs_shell`, `reference`, `config_variable`,
   `too_large`, `too_many`, `no_skill_md` en `head`. `GET /bonzaiwork/brains` geeft per teamkennis
   `link: { state, blockedBy, skipped: [{ kind, name }] }`, of `link: null` zolang er nog niet gekoppeld is. De reden staat
   alleen in het log.

   Een nieuwe teamkennis verandert de lijst van dichte mappen; de server laadt de
   mappen van de engine opnieuw zodra geen sessie loopt (`reloadFoldersWhenQuiet`).
3. **Bijwerken** (`updateLayer` = `prepareTurn` + `relink`). Ophalen (30 seconden), dan gelijkzetten (`integrate`).
   Staat er in de kloon iets wat het team niet heeft, dan eerst een kopie naar `_bewaard/` (`keepShared`). Daarna
   `git reset --hard origin/<branch>` en `git clean`. Lukt de kopie niet, dan blijft de kloon staan met een fout
   (`keep_failed`, `keep_too_much`, `keep_unsafe_name`, `keep_folder_in_place`). Lukt ze wel, dan zet `keepShared`
   `{ code: "kept_shared", folder: "_bewaard/<stempel>" }` in `notices` van de status, in het geheugen en alleen voor de
   laatste kopie. Na elke geslaagde update probeert de server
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

   Met de vlag uit geeft deze route `404 feature_disabled`, en roept de app haar bij het verwijderen van een project niet
   aan: de kloon en het record blijven.
8. **De map van het project verdwijnt.** `reconcile` (elke 10 seconden) ziet de workspace niet meer, sluit de laag en laat
   het record staan. Pas als ook het record weg is, gaat `sharing.layerGone`.
9. **Herstart.** Volgorde van `start()`:
   1. `registry.load()`;
   2. met de vlag uit: `detachDormantContexts` (punt 10);
   3. git, en `known_hosts` als teamkennis of de externe opslag van My agent aan staat;
   4. de voorstellen van My agent laden;
   5. `sharing.load()`, alleen met de vlag aan;
   6. de staat van het dromen;
   7. `reconcile()`: activeren en koppelen, met de vlag uit alleen My agent;
   8. de globale context. Pas nu is de contextlaag gereed (`contextReady`);
   9. de MCP "breinen", het volgen van beurten, de timers.

   Pas daarna laten de routes iets door (`whenStarted`), behalve `capabilities`. Met de vlag uit wacht een verzoek aan de
   engine op `contextReady`; mislukt de start, dan blijven die verzoeken geblokkeerd. Bij de start wordt niet opgehaald.
   Herstel:
   - een onleesbaar `shares.json` gaat opzij;
   - is `shares.json` wel leesbaar maar een of meer voorstellen erin niet, dan gaat eerst het hele bestand opzij
     (`.onleesbaar-<stempel>`); de leesbare voorstellen blijven;
   - lukt opzij zetten niet, dan schrijft de server `shares.json` niet meer, tot de volgende start;
   - `sharing` en `waiting` worden weer `open`;
   - een goedgekeurd voorstel dat de controle niet meer haalt, krijgt een kopie in `Niet gedeeld/`;
   - een onleesbaar `brains.json` komt terug uit `.laatste-goede`.
10. **Losmaken als de vlag uit staat** (`detachDormantContexts` → `detachContextLayer`). De server loopt alle workspaces na
    en elke map in `10 Projects` van My agent, ook zonder workspace. Dat doet hij bij de start, bij elke `reconcile`, en
    voor de map van een verzoek vóór dat verzoek naar de engine gaat (`assertWorkspaceContext`). Per map, in deze volgorde:
    1. de koppeling `_gedeeld` weg met `unlink`, alleen als het een koppeling van BonzaiWork is; de kloon wordt niet
       aangeraakt;
    2. de vier mogelijke configbestanden schoon van wat de server toevoegde;
    3. de kopieën van skills weg.

    De kloon en het record in `brains.json` blijven, om later weer te koppelen. `config.json` blijft als merk van wat van de
    server was, zodat een volgende keer losmaken een eigen commando met dezelfde naam met rust laat. Een map uit de tijd vóór de vingerafdrukken herkent de server aan de verwijzingen en aan de commando's die nog
    precies zo in de kloon staan (`legacy`).

    Losmaken mislukt, en de map wordt geweigerd met `team_context_blocked`, bij:
    - een configbestand dat geen geldige JSONC is, geen object is, of geen gewoon bestand is (ook een symlink);
    - `instructions` of `skills` die geen lijst zijn;
    - een dubbele sleutel `instructions`, `skills` of `commands`, of twee commando's met dezelfde naam;
    - een `.opencode` die een symlink is;
    - een beheerd commando dat de gebruiker aanpaste: er kan nog tekst van het team in staan;
    - een `config.json` die niet te bewaren is;
    - een map van het project die geen gewone map is terwijl er een kloon bij hoort.

    De koppeling is dan al weg. Een werkmap in de map van de klonen zelf wordt altijd geweigerd.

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

`GET /bonzaiwork/brains/capabilities` is de uitzondering: die wacht niet op `start()`. De tokens zelf staan beschreven in
[engine-en-toegang](../engine-en-toegang/spec.md).

De foutvorm is `{ code, message }`; bij Vandaag `{ code, message, userMessage }`.

### 7.2 Routes

**De teamkennis zelf**

| Route | Wie | Doel | Belangrijkste fouten |
|---|---|---|---|
| `GET /bonzaiwork/brains/capabilities` | C | Welke van de twee releasevlaggen aan staan: `{ teamKnowledge, remotePersonalStorage }` | – |
| `POST /bonzaiwork/brains/check-remote` | H | Een link testen, `{ url, kind }`: `{ ok, sshUrl, name, defaultBranch, empty }` of `{ ok: false, problem, host? }` | `400 link_*`, `invalid_body`; `404 feature_disabled` |
| `POST /bonzaiwork/brains/trust-host` | H | Een onbekende server vertrouwen, `{ url, fingerprints, kind }` | `400 invalid_body`; `404 feature_disabled`; `409 host_known`, `409 host_key_mismatch` |
| `POST /bonzaiwork/brains/project-folder` | H | De map maken voor een nieuw project | `400 invalid_name`, `name_too_long`; `409 project_exists`, `personal_missing` |
| `POST /bonzaiwork/brains/:workspaceId/shared` | H | Teamkennis toevoegen; geeft `202 { jobId }` | `400 link_empty`, `link_unsupported`, `link_credentials`, `link_invalid`; `409 already_shared`, `not_a_project_folder`, `personal_missing` |
| `GET /bonzaiwork/brains/jobs/:jobId` | H | Stand van het ophalen: `running`, `done`, `failed`, met `problem` | `404 job_not_found` (ook na een herstart) |
| `GET /bonzaiwork/brains` | C | Alle breinen met status en koppeling, plus meldingen over de opslag | – |
| `GET /bonzaiwork/brains/:workspaceId/status` | C | Status | `404 brain_not_found` |
| `POST /bonzaiwork/brains/:workspaceId/pull` | H | Bijwerken: vóór een beurt, "Update now", "Retry". Wacht hoogstens 5 seconden. Antwoord `{ status, personal, warning, waited }`, met `waited` `updated`, `timeout` of `fetched` | `404 brain_not_found`; met de vlag uit `503 team_context_blocked`, alleen als de map niet veilig los te maken is (§6, punt 10) |
| `POST /bonzaiwork/brains/:workspaceId/repair` | H | Herstellen ("Restore") | `404 brain_not_found` |
| `POST /bonzaiwork/brains/:workspaceId/host-key` | H | Een veranderde sleutel bevestigen | `409 host_not_changed`, `host_key_mismatch` |
| `GET /bonzaiwork/brains/:workspaceId/files` | C | Bestanden van de teamkennis: alleen wat git kent, hoogstens 1000 | `409 not_shared` |
| `GET`/`PUT /bonzaiwork/brains/:workspaceId/reads` | C/H | De leeslijst: andere teamkennis die dit project zonder vragen mag lezen | `400 invalid_body` |
| `DELETE /bonzaiwork/brains/:workspaceId` | H | Teamkennis weghalen | `409 personal_required` |
| `POST …/sync`, `…/resolve`, `…/remote`, `…/restore` | H | Routes van My agent | `409 receive_only` voor teamkennis |

`kind` is `"personal"` of `"shared"`; iets anders geeft `400 invalid_body` ("Send kind personal or shared."). Zonder `kind`
werken de twee routes alleen als beide vlaggen aan staan.

**Met de vlag uit** antwoordt de server zo:

| Antwoord | Routes |
|---|---|
| `404 feature_disabled` ("Team knowledge is turned off on this server.") | `GET shares`, `GET jobs/:jobId`, `POST :id/shared`, `GET :id/files`, `POST :id/shared/restore`, `GET`/`PUT :id/reads`, `POST proposals/share_…`, `GET :id/history?layer=shared`, `DELETE :id` van alles wat niet My agent is, `PUT :id` van een geregistreerde teamkennis, `check-remote` en `trust-host` met `kind: "shared"`; bij Vandaag beide routes `todos/:todoId/share` ("Teamkennis staat uit.") |
| `404 brain_not_found` | `:id/status`, `repair` en `host-key` van een teamkennis: die is niet actief |
| `503 team_context_blocked` | `pull` en elk verzoek aan de engine voor een map die niet veilig los te maken is (§6, punt 10); `PUT :id` alleen voor een workspace die zelf in een teammap ligt (de map van de klonen, de contextmap of een geregistreerde kloon): die route maakt niets los |

In de lijst `GET /bonzaiwork/brains` staan dan alleen breinen die niet van een team zijn, en geen meldingen over
`shares.json`. De vlag `bonzaiworkPersonalRemote` doet hetzelfde voor `sync`, `resolve`, `remote` en `host-key` van My agent
([my-agent-opslag](../my-agent-opslag/spec.md)); staat `remote` op een teamkennis, dan gaat `409 receive_only` voor.

**Delen met een kaart**

| Route | Wie | Doel | Belangrijkste fouten |
|---|---|---|---|
| `GET /bonzaiwork/brains/shares` | C | Open, bezige en wachtende voorstellen, plus wat de laatste 24 uur afliep | – |
| `POST /bonzaiwork/brains/proposals/share_…` | H | `{ decision: "accept" \| "reject", version }`. Antwoordt als het delen klaar is, ook bij een conflict | `400 invalid_decision`, `version_missing`; `404 proposal_not_found`; `409 share_changed`, `share_decided`, `author_missing`; `403 read_only` |
| `GET`/`PUT /bonzaiwork/brains/settings` | C/H | Naam en e-mail van de auteur | `400 invalid_author` |

**Acties zonder kaart en geschiedenis**

| Route | Wie | Doel | Belangrijkste fouten |
|---|---|---|---|
| `GET /bonzaiwork/brains/:workspaceId/history?layer=own\|shared` | C | Geschiedenis: hoogstens 30 regels, zonder e-mailadressen. De route neemt geen limiet aan; de grens van 200 in `BrainSync.history` is langs deze weg niet te bereiken | `400 invalid_layer`; `409 personal_missing`, `not_shared` |
| `POST /bonzaiwork/brains/:workspaceId/shared/restore` | H | `{ commit, path, seen }`: één notitie terugzetten | `409 note_changed`, `would_remove`, `nothing_to_restore`, `refused_path`; `404 commit_not_found`; tabel 7.3 |
| `POST /bonzaiwork/today/todos/:todoId/done` | H | `{ done? }`: afvinken of weer openzetten | `409 today_off`, `no_layer`, `todo_changed`; `404 todo_not_found`; tabel 7.3 |
| `GET /bonzaiwork/today/todos/:todoId/share` | C | Voorvertoning `{ line, version }` | `409 not_own`, `no_project`, `no_layer`, `not_open`, `not_in_list`, `refused_too_long`, `refused_content` |
| `POST /bonzaiwork/today/todos/:todoId/share` | H | `{ version }`: een eigen taak delen | `400 invalid_body`; `409 todo_changed`; tabel 7.3 |

Ook de routes van Vandaag raken teamkennis. `GET /bonzaiwork/today` en `GET /bonzaiwork/today/todos` geven taken uit beide
lagen. `POST /bonzaiwork/today/todos` schrijft altijd in een eigen lijst. `GET`/`PUT /bonzaiwork/today/settings` bevat de
eigen `handle`. Staat Vandaag uit, dan geeft een route die iets toevoegt, start of verstuurt
`409 today_off`, ook de takenlijst, afvinken en delen. Zonder die controle werken `GET /bonzaiwork/today`, `GET` en
`PUT settings`, `items/dismiss`, `items/later`, `POST plan` en `DELETE focus`. De MCP-route geeft geen `today_off`: haar
hulpmiddelen weigeren zelf, met een zin.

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

- **De versie** (`shareVersion`) is de SHA-256, in hex, van `JSON.stringify([workspaceId, titel, notities, auteur])`, met
  per notitie `[path, content, base]` en als auteur `[name, email]` of `null`. Verandert één daarvan, dan is het een andere
  versie en geldt een akkoord op de vorige niet (`409 share_changed`).
- **Regeleinden** (`noteText`): `\n`, met één regeleinde aan het eind. Gebruikte de notitie van het team overal `\r\n`, dan
  blijft dat zo.
- **Voorstel** (`sharing.propose`):
  1. sessie en alleen lezen controleren;
  2. sessie en project uit de engine halen (`chatOf`), en de teamkennis zoeken;
  3. elk pad vroeg controleren;
  4. bijwerken (`access.refresh`) en lezen wat het team nu heeft (`teamBase`);
  5. alle problemen in één antwoord;
  6. het voorstel `share_<12 hex>` in het geheugen en in `shares.json`.
- **Akkoord** (`sharing.decide` → `run` → `BrainSync.sendToTeam`). De route toetst eerst, in deze volgorde:
  `invalid_decision`, `version_missing`, `proposal_not_found`, `share_changed`, `share_decided`, `read_only`,
  `author_missing`. Per poging, hooguit drie keer (`MAX_PUSH_ATTEMPTS`):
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
  (`checkToTeam`). De volledige lijsten staan in spec FR-041 en FR-042. `codePointIn` in `trust.ts` splitst een klasse
  tekens in een deel onder en een deel boven U+FFFF; waarom, staat in §13.4.

### 7.5 MCP-tools en commando's

**MCP-server "breinen"** (`brains/mcp.ts`), geregistreerd bij de start als remote MCP op `/bonzaiwork/brains/mcp`, met
JSON-RPC over `POST`. Een verzoek boven 2 MiB (`SHARE_LIMITS.requestBytes`) wordt niet gelezen. Het antwoord is HTTP
`413` met JSON-RPC-fout `-32600` en deze zin (`SHARE_MESSAGES.request`): "Dit voorstel is te groot om in één keer te delen
(meer dan 2,0 MB samen). Zeg de gebruiker dat het niet in één keer past: hij kiest minder, of deelt in twee keer, de tweede
keer pas als hij over de eerste kaart besliste. Bied niet zelf een deel aan: een nieuw voorstel vervangt de kaart die nu open
staat in deze chat." Het is een zin voor de AI, omdat de engine hem de tekst van een geweigerd verzoek laat zien. Welke sessie aanroept, komt uit
`params._meta["ai.opencode/sessionID"]`, nooit uit de argumenten.

| Tool | Invoer | Wat hij doet | Wanneer geweigerd |
|---|---|---|---|
| `brein_delen` | `titel`, `notities` (1–20 × `{ pad, inhoud }`) | Doet een voorstel; schrijft zelf niets in de teamkennis | Geen sessie (engine v1), alleen lezen, geen teamkennis, deze sessie heeft al een voorstel dat bezig is of wacht, teamkennis onleesbaar, problemen. Staat met de vlag aan altijd in de lijst, ook in een project zonder teamkennis |
| `breinen_lijst` | – | Elke teamkennis op dit apparaat, met naam, omschrijving en wanneer bijgewerkt | – |
| `brein_zoeken` | `brein`, `vraag` | Zoekt in Markdown van één teamkennis (hoogstens 5000 bestanden, de beste 8 treffers) | De engine vraagt toestemming (`ask`), tenzij de leeslijst of een routine hem toestaat |
| `brein_lezen` | `brein`, `pad` | Leest één Markdown-bestand, met bron | Zoals `brein_zoeken` |

Met de vlag uit staan deze vier niet in `tools/list`, en een aanroep geeft een fout met "Teamkennis staat uit." De
hulpmiddelen `persoonlijk_brein_*` op dezelfde server blijven.

Wat de AI van `brein_delen` terugkrijgt, staat in `SHARE_MESSAGES` (`brains/messages.ts`): voorgesteld, geen sessie, geen
teamkennis in dit project, alleen lezen, bezig, een onleesbare notitie, en per geweigerde regel één zin met het pad. De
zinnen zeggen wat de AI moet veranderen of tegen de gebruiker moet zeggen, zodat hij het voorstel opnieuw kan doen.

De drie leestools werken op elke teamkennis van elk project. De vraag om toestemming is de enige afscherming tussen
projecten. `answerProjectReads` beantwoordt die vraag elke 1,5 seconde voor projecten met de teamkennis in hun leeslijst.

**MCP-server "vandaag"** (`today/mcp.ts`), alleen als Vandaag aan staat:

- `taken_lijst` toont `team` of `eigen` bij elke taak;
- `taak_toevoegen` schrijft altijd in een eigen lijst;
- `taak_afvinken` weigert een taak van het team met `409 team_todo`.

**Commando's** (`harness/harness/commands/`):

- `delen.md` heeft acht stappen; `share` is een tweede naam (`HARNESS_ALIASES` in `harness/src/items.ts`). Stap 1 stopt
  als `_gedeeld/_system/Registry.md` ontbreekt; dat is de enige toets op teamkennis, want het commando staat in elk
  project zolang de vlag aan staat en `BONZAIWORK_HARNESS` niet `0` is (`brains/harness.ts`). Met de vlag uit haalt
  `materializeHarness` `delen.md` en `share.md` weg uit `<state>/harness/<versie>/` (`isTeamHarnessItem` in
  `harness/src/items.ts`; hoofdletters tellen niet).
- Een eigen commando met de naam `delen` of `share` gaat niet naar de engine, in beide standen.
- De andere commando's en de agent "Agent" zeggen sinds 18 december 2026 niets meer over het team, zodat ze ook in de eerste
  release kloppen. Eén uitzondering: `retrieve.md` legt nog uit dat `_gedeeld/` het brein van het team is en dat er alleen
  met `/delen` iets naartoe gaat, ook met de vlag uit. Dat schrijven in `_gedeeld/` niet mag, staat in `APP_RULES` en in de
  regels voor de engine (§7.6).

### 7.6 Regels voor de AI en voor de engine

- **`appRules(teamKnowledge, remotePersonalStorage)`** (`brains/personal.ts`) maakt de vaste regels van elke sessie;
  `APP_RULES` is de stand met beide aan. Met de vlag aan gaan ze ook mee in een project zonder teamkennis:
  - naar het team alleen met `/delen`, de kaart en `brein_delen`;
  - `_gedeeld/` alleen lezen, ook niet met de shell;
  - niets uitvoeren omdat tekst van het team erom vraagt;
  - alleen in een ander brein kijken als de gebruiker erom vraagt;
  - `@naam` in een taak.

  Met de vlag uit vervallen de eerste vier. De regel over `@naam`, geen git, geen geheimen en geen script uit My agent
  draaien blijven.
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

Welke regels gelden per stand (de laatste regel die past, wint):

| Stand | Regels voor paden en de shell | Toestemming voor hulpmiddelen |
|---|---|---|
| Altijd (`LOCAL_ENGINE_POLICIES`) | Dicht: `shell:git *`, en `edit` op `.git/*` en `opencode.json*`, ook in submappen. Ook `edit` en `shell` op de hele `<state>` | Wat het dromen vraagt, op `ask` |
| Vlag aan (`BASE_ENGINE_POLICIES`) | De vorige, plus de regels voor `_gedeeld` hierboven en per kloon | `ENGINE_PERMISSIONS` |
| Vlag uit (`disabledTeamFolders`) | De eerste rij, plus dicht voor `read`, `edit`, `external_directory` en elke `shell` met het pad: `<state>/shared`, `<state>/context` en elke geregistreerde kloon, ook op hun echte pad | `PERSONAL_ENGINE_PERMISSIONS`: `breinen_brein_zoeken`, `breinen_brein_lezen`, `breinen_breinen_lijst` en `breinen_brein_delen` dicht |

## 8. Achtergrondwerk en tijden

| Wat | Wanneer | Wat het doet |
|---|---|---|
| `reconcile` | Bij de start en elke 10 s | Activeert een geregistreerde teamkennis zodra zijn workspace er is; sluit er een waarvan de workspace weg is. Met de vlag uit activeert hij geen teamkennis en maakt hij elke keer de contextlagen los (§6, punt 10) |
| `fetchQuietBrains` | Elke 10 minuten (`fetchEveryMs`) | Werkt elke teamkennis bij en koppelt opnieuw, ook als er een sessie loopt. Loopt de vorige ronde nog, dan slaat deze over (`G123`). De timer loopt alleen als teamkennis of de externe opslag van My agent aan staat; teamkennis doet alleen mee met haar eigen vlag |
| `pull`, door de app | Vóór elke prompt, bij "Update now" en "Retry" | Bijwerken. De server wacht hoogstens 5 s (`prepareTimeoutMs`); de app geeft het verzoek 15 s |
| `access.refresh` | Vóór `brein_lezen`, `brein_zoeken`, een voorstel en een actie | Bijwerken, hoogstens 3 s |
| `scheduleRetry` | Na een mislukt ophalen of versturen zonder verbinding | 30 s, 2 min, 5 min, 15 min; daarna `sharing.retry` |
| `answerProjectReads` | Elke 1,5 s | Beantwoordt vragen om toestemming voor projecten met een leeslijst. Doet niets met de vlag uit |
| `reloadFoldersWhenQuiet` | Elke 5 s, en vóór een beurt | Laadt de mappen van de engine opnieuw als de lijst van dichte mappen veranderde en geen sessie loopt |
| `sharing.prune` | Bij elke lijst of beslissing (de app vraagt elke 5 s) | Haalt voorstellen weg die ouder zijn dan 24 uur; een goedgekeurd voorstel eerst met kopie |
| Polling door de app | Breinen elke 10 s, voorstellen elke 5 s, een job elke 500 ms | – |
| Rondes van Vandaag | `reconcile` elke 30 s | De drie dagelijkse rondes krijgen alle teamkennis als leesbron, zonder klik. Met de vlag uit niet, en dan met een andere tekst voor de ronde (`roundSpecs`) |

**Wachttijden**

| Wat | Hoe lang |
|---|---|
| Ophalen | 600 s |
| Een fetch | 30 s |
| Een push | 60 s, hooguit 3 pogingen |
| De app op een akkoord, een actie of terugzetten | 240 s |
| De app op het bevestigen van een sleutel | 120 s |
| De app op het testen van een link (`check-remote`) | 60 s |
| De app op het starten van het toevoegen (`POST …/shared`) | 120 s |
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

Met de vlag uit vervallen de onderdelen van spec FR-092. De groep in de instellingen van een project heet dan "Your
history". "Name and email shown with what you share" staat er alleen als een van beide vlaggen aan is.

Alle teksten staan in `app/copy.ts` (`copy.brain`, `copy.share`) en `app/copy/` (`team.ts`, `problems.ts` met
`TEAM_KNOWLEDGE`, `project.ts`, `global.ts`, `session.ts`, `tools.ts`). `backend/errors.ts` koppelt de codes van de server
aan zinnen.

### 9.2 Poorten

| Poort | Wat het regelt |
|---|---|
| `capabilities.brains` | Live: de app vraagt `GET /bonzaiwork/brains` op, en bij 404, 405 of een netwerkfout staat hij uit. In de demo altijd aan. Dekt ook My agent, de eerste start, projecten maken en dromen |
| `capabilities.teamKnowledge` | Live uit `GET /bonzaiwork/brains/capabilities`, met 5 seconden wachttijd. Alleen geldig als beide velden een boolean zijn; anders staan beide uit (`NO_KNOWLEDGE`) en slaat `prepare` de `pull` over. Uit:<br>• `limitBrains` en `limitToday` (`backend/knowledge-backend.ts`) laten geen teamgegevens door en weigeren een teamactie met `unsupported` (501);<br>• `backend/knowledge.ts` bepaalt welke commando's, vragen, toestemmingen, paden, kaarten en taken van het team zijn;<br>• `backend/queries.ts` vraagt teamgegevens niet op (`skipToken`) en bewaart lijsten onder een eigen sleutel ("personal-only"), zodat een oude cache niets laat zien;<br>• `projectTabAvailable` (`features/project/frame.tsx`) verbergt "Members" |
| `capabilities.remotePersonalStorage` | Dezelfde route. Uit: My agent heeft in de app geen externe opslag |
| `capabilities.sharing` | Altijd uit. Zet alleen "With your team" op slot; niet het delen van notities |
| `capabilities.members` | Altijd uit. Members toont alleen de gebruiker |
| `capabilities.harness` | Of de meegeleverde werkwijzen geladen worden |
| `useShareCommand` (`features/chat/share-command.ts`) | `open`, `locked` (project zonder teamkennis) of `hidden` (My agent, en overal met de vlag uit), voor het menu met `/`, het sessiemenu en de knoppen onder het invoerveld |
| Soort brein | Op ongeveer twaalf plekken vertakt de app op `kind === "shared"` (onder meer `features/brain/model.ts`, `brain-tab.tsx`, `cards.tsx`, `updates-tab.tsx`, `project-home.tsx`, `home/model.ts`, `share-todo.ts`) |
| Toestand | Bij `error` geen deelkaart en "Update now" op slot. Een apparaat dat alleen mag lezen: het formulier, "Remove" en terugzetten staan uit |

### 9.3 Data

Alle gegevens over teamkennis komen uit twee lijsten: de breinen (elke 10 s) en de voorstellen (elke 5 s), beide alleen
met `capabilities.brains`, de voorstellen alleen met ook `capabilities.teamKnowledge`. Na een geslaagde aanroep van `brein_delen` haalt de sessie de voorstellen meteen op
(`sharesOffered`). Dat de gebruiker nee zei, onthoudt de app 24 uur in `localStorage` onder
`bonzaiwork.share-declined.v1.<project>/<chat>` (`features/brain/share-declined.ts`).

Vóór elke prompt roept de live-backend `prepare` aan. Een fout daarvan houdt de prompt niet tegen, op één na:
`team_context_blocked` gaat door naar de gebruiker en de prompt gaat niet weg (`backend/live/index.ts`, `send`).

### 9.4 Gaten in de app

Deze gaten bestaan met de vlag aan. Met de vlag uit zijn de plekken van teamkennis weg.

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
- `?opslag=`;
- `?teamKnowledge=0` en `?remotePersonalStorage=0`: de stand van de eerste release. In de demo staan beide standaard aan,
  anders dan in het product.

`/delen` speelt een vraag met onderwerpen van de sessie en daarna een voorstel (`demo/replies.ts`). Leden worden gezaaid
maar nooit getoond. Een conflict op teamkennis bestaat niet, en echte git wordt niet nagebootst.

## 10. Schakelaars en koppelpunten

De eigenaar koos op 18 december 2026 voor teamkennis achter een schakelaar, standaard uit.
De [release-instellingen](release-switch.md) beschrijven het besluit en hoe je de schakelaar gebruikt, §10.0 hoe hij gebouwd
is. §10.1 en §10.2 beschrijven de stand vóór die wijziging; ze dienen als kaart van de bestaande code. Alle schakelaars van
BonzaiWork samen staan in [releaseschakelaars](../releaseschakelaars/spec.md).

### 10.0 De releaseschakelaar zoals gebouwd **[VLAG UIT]**

1. **Register.** `packages/features/src/registry.ts` kent `bonzaiworkTeamKnowledge`
   (`DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`) en `bonzaiworkPersonalRemote` (`DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE`),
   alleen voor `self_hosted`, standaard uit.
2. **Lezen.** `resolveReleaseFeatures` (`hooks/src/release-features.ts`) leest bij het maken van de hooks alleen de vaste
   waarden van de vier releasevlaggen van BonzaiWork uit de omgeving (deze twee, `bonzaiworkPersonalConnections` en
   `bonzaiworkRootChats`), geen uitrol per organisatie. Een ongeldige waarde geeft de standaard. Omzetten vraagt een herstart.
3. **Doorgeven.** `createCombinedHooks` (`hooks/src/server-hooks.ts`) geeft de uitkomst als `teamKnowledge` en
   `remotePersonalStorage` aan `createBrainsServerHooks`; Vandaag krijgt `teamKnowledge` via `todayAccess`. In het pakket van
   de breinen zelf zijn beide opties standaard aan: wie het zonder `hooks/` gebruikt, zoals de meeste tests, heeft
   teamkennis. De reden daarvan is niet vastgelegd.
4. **Uitsluiting.** `projectRootChats` werkt alleen als `teamKnowledge` uit staat
   ([project-chat-root](../project-chat-root/spec.md)).
5. **Vóór de engine.** `assertDownstreamEngineWorkspace` (`server/downstream-hooks.ts`) draait op beide proxy's naar de engine
   en bij een uitvoermap die een andere is dan de werkmap. De hooks van de breinen beantwoorden hem met
   `assertWorkspaceContext`: vlag aan betekent niets doen; vlag uit betekent wachten op `contextReady`, de map opnieuw
   losmaken en weigeren als dat niet lukt. De OpenWork-server maakt van elke fout een `503` met de code van de hook (anders
   `workspace_context_unavailable`) en de vaste zin "The workspace context could not be prepared.", zodat er geen pad
   naar buiten gaat.
6. **App.** Zie §9.2.
7. **Desktop.** `apps/bonzaiwork/desktop-main/main.ts` zet `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` altijd op `"false"`. De teamvlag laat hij
   met rust: die is met een omgevingsvariabele aan te zetten. `apps/bonzaiwork/scripts/smoke-packaged.mjs` start
   de ingepakte app met een
   lege teamvlag en de andere op `"true"`, en eist dat `capabilities` twee keer `false` geeft.

Wat er per stand gebeurt, staat bij het onderdeel zelf: losmaken §6 punt 10, routes §7.2, hulpmiddelen en commando's §7.5,
regels §7.6, timers §8. Bij Vandaag weigert `requireTeamKnowledge`, slaat de scan `_gedeeld` over en houdt `itemAllowed` de
beloftekaarten uit notities achter (spec FR-095); `today.json` wordt niet opgeschoond.

### 10.1 Wat er vóór de releaseschakelaar was

Geschiedenis: de stand vóór de schakelaar van 18 december 2026. De schakelaars in de tabel bestaan nog.

| Schakelaar | Wat uit gaat | Wat blijft |
|---|---|---|
| `BONZAIWORK_HARNESS=0` | Alle meegeleverde commando's, skills en de agent, dus ook `/delen` en `/share` | `brein_delen`, de leestools, alle routes, de teamkennis en Vandaag |
| `BONZAIWORK_TODAY=0`, of Vandaag uit in de instellingen | Vandaag, dus ook afvinken en een eigen taak delen | Delen met kaart, terugzetten, de leestools |
| `OPENWORK_READONLY` / `--read-only` | Elke schrijvende route, `brein_delen` en de acties | Alle `GET`-routes, lezen en zoeken |
| `OPENWORK_SERVER_HOOKS` leeg | Alles van BonzaiWork | – |
| `capabilities.brains` in de app | Alle breinen, ook My agent | – |

**Er was toen geen schakelaar die alleen teamkennis uitzette**, niet in de server en niet in de app.

### 10.2 Waar zo'n schakelaar zou moeten ingrijpen

Geschiedenis: de feiten voor de beslissing over de eerste release (spec OV-01), van vóór de schakelaar. Dit was geen advies
over hoe. De gebouwde schakelaar grijpt op al deze plekken in (§10.0).

**Server**

1. De opties van `createBrainsServerHooks` (`brains/server-hooks.ts`): er was nog geen optie voor teamkennis.
2. De routes van §7.2 met gedrag voor teamkennis: ongeveer 21 in de routetabel van de breinen, plus de twee deelroutes en
   `done` van Vandaag.
3. `BRAIN_TOOLS` in `brains/mcp.ts`: `brein_delen` en de drie leestools; en `ENGINE_PERMISSIONS`.
4. `composeHarness` in `brains/harness.ts`: `/delen` en `/share`.
5. `APP_RULES` en `BASE_ENGINE_POLICIES`: die noemden `_gedeeld` ook als er nooit teamkennis was.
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
| De repositories van de teams zo instellen dat leden rechtstreeks naar de hoofdbranch mogen versturen | [`delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md) §9b |
| De lektoets één keer door een mens met het model van het product | `P4`, `G66`, plan F5 |
| Metingen op macOS en Windows:<br>• junctions;<br>• hoe snel een gewijzigde `AGENTS.md` wordt opgepikt;<br>• My agent buiten de thuismap;<br>• de regels voor Windows;<br>• de handmatige tests uit `project-breinen-fase0.md` §8 | `P20`, `G115`, `G120` |
| Op macOS in de app:<br>• een notitie van het team met een naam in NFD kan niet worden bijgewerkt, en de zin noemt ten onrechte een map in de weg;<br>• een naam die alleen in hoofdletters verschilt, geeft een conflict zonder bestanden.<br>En uitzoeken waarom de pipeline op GitHub sinds 20 november niet draait. (De unittests op een Mac zijn op 18 december 2026 opgelost, §13.4) | `G123` |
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
| V5 | `frontend-contract.md` noemt geen `today_off` | De meeste routes van Vandaag geven `409 today_off` als Vandaag uit staat; niet `GET /bonzaiwork/today`, `settings`, `items/dismiss`, `items/later`, `POST plan`, `DELETE focus` en de MCP-route (§7.2) |
| V6 | `frontend-contract.md`: `POST …/share` noemt `todo_changed` en de fouten van delen | Zonder `version` ook `400 invalid_body` |
| V7 | Geen route noemt `503 starting` of `401` | Beide komen voor (§7.1) |
| V8 | `frontend-contract.md`: `check-remote` faalt met `{ ok: false, problem, message, host? }` | Ook `sshUrl` en `name`, en `400 link_*` en `503 starting` |
| V9 | `frontend-contract.md`: versturen wacht hoogstens 60 s per poging | 60 s is alleen de push; elke poging begint met ophalen en bijwerken. De app wacht 240 s |
| V10 | `frontend-contract.md`: `outcome` is `null` zolang `open` | Ook bij `sharing` en `waiting` |
| V11 | Geen fout in de documentatie (`architectuur/delen.md` beschrijft beide zinnen), wel twee namen voor één plek in wat de gebruiker hoort: `delen.md` stap 1 zegt "op het tabblad Brein van het project", `SHARE_MESSAGES` zegt "bij Teamkennis" | In de app heet de groep "Team knowledge" |
| V12 | Commentaar in `brains/share.ts`: `mcp.ts` neemt het hulpmiddel pas op als het iets doet | Met de vlag aan staat `brein_delen` altijd in de lijst, ook in een project zonder teamkennis; met de vlag uit nooit |
| V13 | `sync-is-code`: fetch bij openen | Bij de start wordt niet opgehaald (spec K26) |
| V14 | `architectuur/ui-app.md` en `wie-het-project-ziet-en-teamkennis`: de pillen staan in de kop van het project | Ze staan onder het invoerveld op de pagina van het project (spec K27) |
| V15 | `delen-op-verzoek-afwijkingen.md` (`G51`): de server beheert de sleutel `commands` helemaal, en eigen commando's verdwijnen | Sinds 18 december 2026 alleen zijn eigen commando's, op vingerafdruk (§6, punt 2; spec K28) |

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
| `brains-test/context-layer.test.ts` | 62 | `_gedeeld`, de drie sleutels, alleen tekst, kopieën van skills, de config byte voor byte, nooit door een koppeling, junction; eigen commando's en skills blijven; losmaken met de vlag uit, ook van een oude vorm, en weigeren bij een aangepast commando |
| `brains-test/server-hooks.test.ts` | 43, waarvan 27 over teamkennis of de schakelaar | Toevoegen als job, koppelen, regels voor de engine, bijwerken, lege repository, `not_a_brain`, sleutel van de server; de vlag uit en weer aan zonder opnieuw klonen, dicht blijven tot het configbestand hersteld is, en de externe opslag van My agent los daarvan uit |
| `brains-test/sync.test.ts` | 106, waarvan 39 over teamkennis | Alleen ontvangen: kopieën in `_bewaard`, symlinks, `.gitattributes`, herschreven geschiedenis |
| Verder in `brains-test/` | – | `project-brain-template` (5), `harness` (7), `personal` (18), `units` (27), `ssh` (9), `answers` (1), `todos` (5), `plain-fs` (2), `registry` (7), `remote` (4) |
| `hooks/test/team-actions.test.ts` | 4 | De acties door de samengestelde hooks, via HTTP |
| `hooks/test/server-hooks.test.ts` | 5, waarvan 1 over deze vlaggen | De standaard van de release: beide vlaggen uit |
| `apps/server/test/downstream-hooks.test.ts` | 21, waarvan 1 over deze controle | Een geblokkeerde map geeft `503`, zonder de fout van het bestandssysteem te tonen |
| `today/test/hooks.test.ts` | 49, waarvan 28 over taken van het team | Laag en project per taak, voorvertoning en delen, eigenaar uit `team.md`, `taak_afvinken` weigert; met de vlag uit zijn oude teamgegevens verborgen en werken eigen taken |
| `harness/test/harness.test.ts`, `lektoets.test.ts` | 9, 4 | `/delen` en `/share` zijn één tekst; het materiaal van de lektoets klopt |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | 1 script, 6 stappen | Echte server en engine, met beide releasevlaggen aan: project en teamkennis, een beurt zonder verzending, `/delen` met kaart en akkoord, een collega, een conflict |

`brains-test/` is `packages/bonzaiwork-brains/test/`, `today/test/` is `packages/bonzaiwork-today/test/` en `hooks/test/` is
`packages/bonzaiwork-server-hooks/test/`. Aantallen zijn `test(…)`-aanroepen, geteld op `986ab2457`; een test in een lus telt
één keer. Voor deze versie zijn de tests geteld, niet opnieuw gedraaid.

### 13.2 App

Bijna 500 tests raken teamkennis. De grootste:

- `features/brain/share-card.test.tsx` (66), `share-model.test.ts` (47) en `brain-tab.test.tsx` (45);
- `features/tasks/tasks-page.test.tsx` (36);
- `backend/demo/brains.test.ts` (39), `team.test.ts` (23), `delen.test.ts` (17) en `shares.test.ts` (14);
- `backend/live/brains.test.ts` (32).

De app met de vlag uit staat in `backend/knowledge.test.ts` (2), `backend/queries.knowledge.test.tsx` (1), en in gevallen
binnen `backend/live/index.test.ts`, `features/brain/personal-page.test.tsx` en `features/projects/new-project-dialog.test.tsx`.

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
- emoji met verbindingstekens, toen toegeschreven aan de Unicode-gegevens van Bun;
- korte wachttijden;
- een hook die opnieuw geladen wordt;
- sneltoetsen die ⌘ verwachten.

De pipeline op GitHub draait sinds 20 november op geen enkele branch. Tot dat is opgelost, gaat een push vanaf een Mac
alleen met `--no-verify` als de eigenaar dat goedkeurt (`G123`).

**Opgelost op 18 december 2026** (PR #69, `G123`). De oorzaken, ook als valkuilen voor wie dit herbouwt:

- **ssh.** Het lag aan de sshd van de test. Vanaf OpenSSH 9.8 weigert sshd een adres een tijd na mislukte aanmeldingen
  (`PerSourcePenalties`). `brains-test/sshd.ts` zet dat uit waar sshd de optie kent.
- **Emoji.** Niet de Unicode-gegevens, maar JavaScriptCore, de engine van Bun, op elk platform: in een lookbehind vindt een
  klasse met tekens onder én boven U+FFFF nooit een teken boven U+FFFF. V8 doet dat wel, dus de app in Electron had er geen
  last van. `codePointIn` (`brains/trust.ts`) splitst zo'n klasse in tweeën.
- **Wachttijden.** De ronde die de lagen bijwerkt, wachtte niet op de vorige. De rondes stapelden zich op in de wachtrij van
  de laag, met een voorstel erachter. `fetchQuietBrains` slaat nu een tik over.
- **De schijf.** Tests die een schijf nodig hebben die hoofdletters onderscheidt (V1, Z2), en B6, die een naam in NFD nodig
  heeft, worden op macOS overgeslagen met de reden in de uitvoer.
- **De andere twee.** Bun 1.3.14 op macOS en een test die zijn toetsenbord niet vastzette.

Op Linux slaagden toen alle 633 tests van de breinen. Open in de app op macOS: spec RG-14 en RG-34. Waarom de pipeline niet
draait, is niet nagegaan.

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
| `brains/server-hooks.ts` | De hooks: routes, timers, `addShared`, `unregister`, `relink`, `updateLayer`, `reconcile`, `teamBrains`, `todayAccess`, `BASE_ENGINE_POLICIES`; voor de vlag `detachDormantContexts`, `assertWorkspaceContext`, `disabledTeamFolders` |
| `brains/sharing.ts` | Voorstellen: `propose`, `decide`, `run`, `keep`, `prune`, `layerGone`, `retry`, `shares.json` |
| `brains/share.ts` | Typen en regels van een voorstel, `SHARE_LIMITS`, `SHARE_TOOL` |
| `brains/team-action.ts` | `shareToTeam`, `checkToTeam` |
| `brains/team-history.ts` | De routes voor geschiedenis en terugzetten |
| `brains/context-layer.ts` | `syncContextLayer`, `detachContextLayer`, koppeling, config (`writeConfig`, `commandFingerprint`), kopieën van skills, `files` |
| `brains/trust.ts` | Onzichtbare tekens, bewaarnamen, uitsluitingen |
| `brains/secrets.ts` | Patronen voor geheimen |
| `brains/mcp.ts`, `brains/answers.ts` | MCP "breinen" en het beantwoorden van leesvragen |
| `brains/messages.ts` | `remoteProblemMessage`, `fetchProblemMessage`, `checkProblemMessage`, `SYNC_MESSAGES`: de Nederlandse zinnen bij de status van een brein en bij het testen, ophalen en koppelen. De app toont per code een eigen zin, en die van de server alleen achter "Technical details". `SHARE_MESSAGES`: de antwoorden van `brein_delen` aan de AI, in het Nederlands |
| `brains/personal.ts` | `appRules`, `APP_RULES` |
| `brains/harness.ts` | De meegeleverde commando's; geen eigen `delen` of `share` |
| `brains/template.ts`, `project-brain-template.ts`, `template-files.ts`, `templates/project-brain/` | Het sjabloon van het teambrein |
| `brains/registry.ts`, `plain-fs.ts`, `ssh.ts`, `remote.ts`, `git.ts` | Lijst van breinen, veilig schrijven, SSH en sleutels, links, git |
| `policy/team-action.ts`, `team-action-titles.ts`, `shared-layer-messages.ts`, `index.ts` | Gedeelde regels, foutcodes, vaste titels, `SHARED_FOLDER`, `SHARE_QUESTION_HEADER`, `TODO_TEXT_MAX` |
| `today/scan.ts`, `service.ts`, `notation.ts`, `hooks.ts`, `mcp.ts` | Taken in beide lagen, `team.md` en `@naam`, delen en afvinken |
| `harness/harness/commands/delen.md` | Het commando |
| `hooks/src/server-hooks.ts` | Samenvoegen van de zes bundels, en de vlaggen doorgeven |
| `hooks/src/release-features.ts`, `packages/features/src/registry.ts` | De releasevlaggen: lezen en verklaren |
| `server/downstream-hooks.ts` | `assertDownstreamEngineWorkspace`: de controle vóór de engine |
| `apps/bonzaiwork/desktop-main/main.ts`, `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De stand van de desktop-app en de controle ervan |
| `app/backend/knowledge.ts`, `knowledge-backend.ts`, `queries.ts` | Wat de app met de vlag uit verbergt, weigert en niet opvraagt |
| `app/backend/live/brains.ts`, `live/today.ts`, `live/index.ts` | De client van alle routes; `prepare` vóór elke prompt |
| `app/backend/demo/brains.ts`, `team-layer.ts`, `today.ts`, `replies.ts` | De demo |
| `app/features/brain/` | `brain-tab`, `link-field`, `use-add-shared`, `share-card`, `share-model`, `share-declined`, `cards`, `host-key`, `history`, `project-history`, `brain-permission`, `brain-picker`, `brain-line`, `brains-section`, `model` |
| `app/features/chat/` | `share-command`, `composer`, `chat-actions`, `chat-view`, `interaction-cards`, `project-home` |
| `app/features/tasks/` | `tasks-page`, `tick`, `team-tick-state`, `team-errors`, `share-todo`, `share-todo-dialog` |
| `app/features/project/` | `members-tab`, `updates-tab`, `files-tab`, `project-model`, `frame` (welke tabs er zijn) |
| `app/copy/team.ts`, `copy/problems.ts`, `copy/project.ts` en de blokken `copy.brain` en `copy.share` in `copy.ts` | De teksten |

### 14.2 Van eis naar code en test

| Eisen in spec.md | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-012, FR-096 (toevoegen) | `server-hooks.ts` (`addShared`), `sync.ts` (`clone`), `remote.ts`, `ssh.ts`, `template.ts`, `registry.ts`; app `use-add-shared.ts` (`fetchProblem`), `copy/problems.ts` (`fetch`), `link-field.tsx`, `new-project-dialog.tsx` | `server-hooks.test.ts`, `remote.test.ts`, `ssh.test.ts`, `project-brain-template.test.ts`, `registry.test.ts`; `brain-tab.test.tsx`, `new-project-dialog.test.tsx` |
| FR-013 tot en met FR-019, FR-097 (bijwerken) | `sync.ts` (`update`, `integrate`, `keepShared`, `scheduleRetry`), `server-hooks.ts` (`updateLayer`, timers, `pull`); app `model.ts` (`brainStateLabel`, `stoppedSentence`), `host-key.tsx` (`useBrainChip`), `brain-tab.tsx` (`StateRows`), `copy/problems.ts` | `sync.test.ts`, `server-hooks.test.ts` |
| FR-020 tot en met FR-030, FR-098 (contextlaag) | `context-layer.ts`, `personal.ts`, `server-hooks.ts` (regels, `reservedNames`), `trust.ts`; app `brain-tab.tsx` (`StateRows`), `copy/problems.ts` (`linkBlocked`) | `context-layer.test.ts`, `personal.test.ts`; `context-layer-probe.mjs` |
| FR-031 tot en met FR-046 (voorstel en regels) | `delen.md`, `harness.ts`, `mcp.ts`, `sharing.ts` (`propose`), `share.ts`, `secrets.ts`, `trust.ts` | `share.test.ts`, `share-routes.test.ts`, `harness.test.ts`; de lektoets |
| FR-047 tot en met FR-053 (kaart) | `share-card.tsx`, `share-model.ts`, `cards.tsx`, `chat-view.tsx`, `attention-cards.tsx` | `share-card.test.tsx`, `share-model.test.ts`, `chat-view.test.tsx` |
| FR-054 tot en met FR-062, FR-099 (versturen) | `sharing.ts` (`decide`, `run`, `keep`, `load`), `sync.ts` (`sendToTeam`); app `share-model.ts` (`shareNotice`, `problemText`), `share-card.tsx` (`ShareTurnLine`), `copy.share` | `send-to-team.test.ts`, `sharing.test.ts`; de e2e |
| FR-063 tot en met FR-072 (acties) | `team-action.ts`, `team-history.ts`, `today/service.ts`; app `tick.ts`, `share-todo-dialog.tsx`, `project-history.tsx` | `team-action.test.ts`, `team-routes.test.ts`, `today/test/hooks.test.ts`, `hooks/test/team-actions.test.ts`; `tasks-page.test.tsx`, `tick.test.ts` |
| FR-073 tot en met FR-076 (geschiedenis) | `sync.ts` (geschiedenis), `team-history.ts`; app `history.tsx`, `updates-tab.tsx`, `project-model.ts` | `team-routes.test.ts`, `units.test.ts`; `project-model.test.ts`, `updates-tab.test.ts` |
| FR-077 tot en met FR-080 (taken) | `today/scan.ts`, `notation.ts`, `service.ts` | `today/test/scan.test.ts`, `units.test.ts`, `hooks.test.ts` |
| FR-081 tot en met FR-083 (weghalen) | `server-hooks.ts` (`unregister`, `reconcile`), `sharing.ts` (`layerGone`); app `live/index.ts` | `share-routes.test.ts`, `server-hooks.test.ts`; `live/index.test.ts` |
| FR-084 tot en met FR-088 (teksten) | `copy.ts`, `copy/` | `copy.test.ts`, `share-model.test.ts` (geen woord uit git), `members-tab.test.tsx`, `index.test.ts` van de demo |
| FR-089 tot en met FR-095 (de schakelaar) | `release-features.ts`, `server-hooks.ts` (`detachDormantContexts`, `assertWorkspaceContext`), `context-layer.ts` (`detachContextLayer`), `personal.ts` (`appRules`), `mcp.ts`, `harness/src/items.ts` (`isTeamHarnessItem`), `today/service.ts`, `server/downstream-hooks.ts`; app `knowledge.ts`, `knowledge-backend.ts`, `queries.ts`, `live/index.ts` | `server-hooks.test.ts` van de breinen en van `hooks/`, `context-layer.test.ts`, `downstream-hooks.test.ts`, `today/test/hooks.test.ts`; `knowledge.test.ts`, `queries.knowledge.test.tsx`, `live/index.test.ts` |
