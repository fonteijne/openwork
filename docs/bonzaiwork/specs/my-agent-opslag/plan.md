# My agent: geschiedenis, vastleggen en eigen opslag: plan zoals gebouwd

Hoe de geschiedenis van My agent, het vastleggen en de eigen opslag gebouwd zijn. Wat ze doen en waarom, staat in
[spec.md](spec.md); de nummers `FR-…`, `NFR-…`, `RG-…`, `BG-…` en `OV-…` verwijzen daarheen.

| | |
|---|---|
| **Status** | De lokale geschiedenis is gebouwd en live. De eigen opslag is gebouwd, maar staat uit **[VLAG UIT]**; in de desktop-app is zij niet aan te zetten |
| **Peildatum** | 25 december 2026, code gelezen op `986ab2457` |
| **Bouwdocumenten** | [`project-breinen-plan.md`](../../project-breinen-plan.md) (geldt nog voor git, SSH en de controles), [`to-do/delen-op-verzoek.md`](../../to-do/delen-op-verzoek.md), [`to-do/delen-op-verzoek-afwijkingen.md`](../../to-do/delen-op-verzoek-afwijkingen.md) (de G- en P-nummers), [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md), [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md), [`release-switch.md`](../teamkennis/release-switch.md) |
| **Architectuur in de kennisbank** | [`breinen.md`](../../kennisbank/knowledge/architectuur/breinen.md), [`projectmodel.md`](../../kennisbank/knowledge/architectuur/projectmodel.md), [`server-hooks.md`](../../kennisbank/knowledge/architectuur/server-hooks.md), [`ui-app.md`](../../kennisbank/knowledge/architectuur/ui-app.md) |

## Hoe je dit leest

- Code staat hier als bestand met de naam van een functie of constante, zonder regelnummer: regels schuiven.
- Afkortingen voor paden:

  | Afkorting | Pad |
  |---|---|
  | `brains/` | `packages/bonzaiwork-brains/src/` |
  | `brains-test/` | `packages/bonzaiwork-brains/test/` |
  | `hooks/` | `packages/bonzaiwork-server-hooks/` |
  | `policy/` | `packages/bonzaiwork-policy/src/` |
  | `app/` | `apps/bonzaiwork/src/` |
  | `desktop/` | `apps/bonzaiwork/desktop-main/` |
  | `<state>` | de map van de app: `BONZAIWORK_STATE_DIR` |

- De AI kent een hulpmiddel met de naam van zijn MCP-server ervoor: `persoonlijk_brein_lezen` is in de engine
  `breinen_persoonlijk_brein_lezen`.
- In de code heet My agent een brein met `kind: "personal"`. Dezelfde klasse bedient teamkennis (`kind: "shared"`); wat daar
  bij hoort, staat in [het plan van teamkennis](../teamkennis/plan.md) en hier alleen als het koppelvlak telt.
- "Afgeleid uit de code" betekent: de code laat het zien, maar er is geen test of document gevonden dat het zegt.
- Codes als W1, T1, R1, F2 en Z2 zijn bevindingen uit reviewrondes. Ze staan in commentaar en in namen van tests.

## 1. Samenvatting

My agent is een gewone map met Markdown. De server houdt er een git-geschiedenis van bij die buiten die map staat, in
`<state>/history/<id>.git`. Eén klasse, `BrainSync` in `brains/sync.ts`, doet al het gitwerk. Alles daarin loopt via één
wachtrij, zodat twee handelingen elkaar nooit kruisen.

- **Vastleggen** begint bij de engine. `brains/brain-activity.ts` volgt welke sessies lopen. Zijn ze allemaal 15 seconden stil,
  dan roept `finish` in `brains/server-hooks.ts` `BrainSync.finishTurn` aan. Eigen wijzigingen gaan vooraf in een aparte
  vastlegging.
- **Eén regel bepaalt wat meegaat**: `personalRefuses` in `brains/trust.ts`. Zij geldt bij vastleggen, bij terugzetten en bij
  alles wat van buiten komt.
- **Eigen opslag** gebruikt dezelfde klasse met een `origin` erbij: ophalen vóór een beurt, versturen erna, nooit met force. De
  vlag `bonzaiworkPersonalRemote` komt binnen als `remotePersonalStorage`. Staat zij uit, dan staat elk transport van git dicht.
- **De lijst van breinen** is één JSON-bestand met een laatste goede kopie (`brains/registry.ts`).
- **De app** vraagt de toestand elke 10 seconden op, toont haar eigen zin per code, en begrenst acties op afstand zelf nog een
  keer in `app/backend/knowledge-backend.ts`.

## 2. Technische context

| Onderwerp | Hoe |
|---|---|
| Taal en runtime | TypeScript. De server draait in het hoofdproces van Electron; de tests draaien met Bun 1.3.13 |
| App | React met Vite en TanStack Query, in Electron |
| Git | `dugite-native` v2.56.0-2 (git 2.56.0), uitgedund meegeleverd voor zes doelen met een vaste sha256. Zonder `BONZAIWORK_GIT_DIRECTORY` git uit `PATH` |
| SSH | De SSH van het systeem: `ssh`, `ssh-keyscan` en `ssh-keygen` |
| Extra pakketten | Voor dit onderwerp geen: alleen onderdelen van Node. `jsonc-parser` en `yaml` in hetzelfde pakket horen bij andere onderwerpen |
| Opslag | Bestanden in `<state>`; in de desktop-app `<userData>/bonzaiwork`, anders `~/.bonzaiwork` |
| Engine | OpenCode v2. De server vraagt alleen welke sessies lopen en leest titel en ouder van een sessie |
| Testen | Bun-tests met echte git tegen een kale repository, tests tegen een echte `sshd`, een end-to-end-script tegen de echte server en engine, en twee meetscripts |
| Platformen | macOS, Windows, Linux. De pipeline draait op Linux; macOS is één keer gedraaid (G123); Windows nooit **[NIET GEMETEN]** |

## 3. Toets aan de harde eisen

De eisen staan in [harde-eisen.md](../../kennisbank/knowledge/eisen/harde-eisen.md).

| Eis | Hoe dit onderwerp eraan voldoet |
|---|---|
| E1, een zelfstandige app | Git gaat mee in de app. De geschiedenis werkt zonder installatie, account of verbinding. Alleen eigen opslag heeft de SSH-client van het systeem nodig |
| E2, eigen interface | Alle schermen staan in `apps/bonzaiwork`; niets in de app van OpenWork |
| E3, upstream blijft samen te voegen | De code staat in eigen pakketten. De server van OpenWork kent alleen het aanhaakpunt voor hooks; zie [upstream-fork](../upstream-fork/spec.md). De vlag staat in het gedeelde register `packages/features/src/registry.ts` |
| E4, alleen LiteLLM als provider | Dit onderwerp praat niet met een model. Samenvoegen en herstellen lopen via een gewone sessie |
| E5, keys buiten bereik | Er worden geen SSH-sleutels, tokens of wachtwoorden gelezen, gekopieerd of bewaard. De scan houdt sleutels uit nieuwe vastleggingen |
| E6, geen verkeer naar de cloud van OpenWork | Met de vlag uit is er voor de geschiedenis geen verkeer. Met de vlag aan alleen naar de server die de gebruiker koos |
| E7, geen code uit `/ee` | Er is geen import uit `/ee` in de bestanden van §14.1 |
| Gouden regel: importeren, niet aanpassen | `BrainSync` en de routes zijn nieuw. Aangepast in code van OpenWork zijn het register van vlaggen en, voor alle BonzaiWork-hooks samen, vier bestanden van de server: `server.ts`, `organization-provider-gate.ts`, `managed-opencode-v2.ts` en `engine-v2-preview.ts` in `apps/server/src/`; de redenen staan in `PATCHES.md`. Zie [upstream-fork](../upstream-fork/spec.md) |
| AGENTS.md: zichtbaar gedrag achter een vlag | Eigen opslag staat achter `bonzaiworkPersonalRemote`. De lokale geschiedenis heeft geen vlag: zij hoort bij de basis van My agent. Reden niet vastgelegd |

## 4. Architectuur

```text
App (app/)                                 Server (brains/server-hooks.ts)
  pagina My agent, project, sessie   HTTP    routes /bonzaiwork/brains/…
  useBrainAction, useBrainList   --------->    |        |            |
  limitBrains (grens in de app)                |        |            +--> BrainRegistry --> brains.json
                                               |        +--> ssh.ts, remote.ts (link, serversleutel)
Engine (OpenCode v2)                           v
  sessie begint of is klaar  --> brain-activity --> finish --> BrainSync (sync.ts)
                                                              |  wachtrij, bewaking, één probleem
                                                              +--> trust.ts    wat mag mee
                                                              +--> secrets.ts  wachtwoorden en sleutels
                                                              +--> git.ts      afgeschermde git
                                                                      |
                                 <state>/history/<id>.git  <----------+----> eigen repository [VLAG UIT]
```

| Onderdeel | Wat het doet | Wordt aangeroepen door |
|---|---|---|
| `createBrainsServerHooks` in `brains/server-hooks.ts` | Start alles, houdt één `BrainSync` per brein, heeft de routes en de timers | Het aanhaakpunt van de server, via `hooks/src/server-hooks.ts` |
| `createBrainActivity` in `brains/brain-activity.ts` | Bepaalt bij welk brein een sessie hoort en wanneer alles stil is | `server-hooks.ts` |
| `BrainSync` in `brains/sync.ts` | Vastleggen, geschiedenis, terugzetten, bijwerken, versturen, botsingen, bewaking | `server-hooks.ts` |
| `BrainRegistry` in `brains/registry.ts` | De lijst van breinen, de auteur, en het herstel van het bestand | `server-hooks.ts`; `BrainSync` via de optie `save` |
| `personalRefuses` in `brains/trust.ts` | De ene regel voor wat mee mag | `BrainSync`, heen en terug |
| `scanForSecrets` in `brains/secrets.ts` | Zoekt wachtwoorden en sleutels | `BrainSync.stage` |
| `createGit` in `brains/git.ts` | Voert git uit met een vaste omgeving en vaste opties | `BrainSync`, `checkConnection` |
| `brains/ssh.ts` | De ssh-opdracht, sleutels van servers, fouten herkennen, een link testen | `server-hooks.ts`, `BrainSync` |
| `parseRemote` in `brains/remote.ts` | Maakt van een geplakte link een SSH-adres | `server-hooks.ts` |
| `brainHistory` in `brains/team-history.ts` | Kiest de geschiedenis van My agent of van een project, en zet `mine` | De route voor de geschiedenis |
| `createBrainsClient` in `app/backend/live/brains.ts` | Roept de routes aan en leest elk veld na | De live-backend |
| `limitBrains` in `app/backend/knowledge-backend.ts` | Weigert acties die bij een uitgezette vlag horen | Live en demo |

**De gegevensstroom bij een beurt.** De app vraagt eerst `POST …/pull`. De server legt eigen wijzigingen vast, tenzij er al een
andere sessie loopt of een botsing openstaat (§6.5), en haalt met de vlag aan op. Daarna gaat het bericht naar de engine. De
engine meldt begin en einde van de beurt aan `brain-activity.ts`. Na de stilte legt `BrainSync` vast. De app ziet het bij haar
volgende vraag.

**Drie afspraken in `BrainSync`**
1. Elke handeling die schrijft, loopt via `lock`: een rij van beloftes, één tegelijk. `status` en `history` wachten daar niet op.
2. Een handeling gooit geen fout voor iets dat verwacht is. Zij zet `problem` en geeft de toestand terug. Alleen `attachRemote`
   gooit `BrainCloneError` als de gebruiker een andere link moet kiezen.
3. Er is één `problem` tegelijk: `error`, `conflict`, `offline` of `read_only`. Het staat in het geheugen. Na een herstart is het
   weg, behalve een lopende samenvoeging, die `open` op schijf herkent (RG-20).

## 5. Opslag en schijfindeling

### 5.1 Wat waar staat

| Plek | Wat | Wie schrijft |
|---|---|---|
| `<state>/brains.json` | De lijst van breinen, de auteur en `reads`. Map 0700, bestand 0600 | `BrainRegistry.flush` |
| `<state>/brains.json.laatste-goede` | Dezelfde inhoud, na elke geslaagde schrijfactie | `BrainRegistry.flush` |
| `<state>/brains.json.onleesbaar-<JJJJMMDD-UUMMSS>` | Een opzij gezet kapot bestand; wordt nooit opgeruimd | `putAside` in `brains/plain-fs.ts` |
| `<state>/history/<id>.git` | De geschiedenis van My agent; `<id>` is het id van de workspace | `BrainSync.initLocal` en daarna git |
| `<state>/git/gitconfig` en `<state>/git/no-hooks/` | Een lege eigen git-config en een lege map voor hooks | `createGit` |
| `<state>/known_hosts` | Sleutels van servers. Bij de start gemaakt als teamkennis of eigen opslag aan staat | `ensureKnownHosts`, `trustHostKeys` |
| `<My agent>/_bewaard/<JJJJMMDD-UUMM>/` | Kopieën bij "Keep my version separate" **[VLAG UIT]**. De tijd is in UTC. Er is geen volgnummer: dat bestaat alleen bij `keepShared` van teamkennis | `BrainSync.keepCopies`, vanuit `keepMineApart` |
| branch `bonzaiwork/<wie>/<JJJJMMDD-UUMM>` in de eigen repository | De apart bewaarde versie **[VLAG UIT]** | `BrainSync.keepMineApart` |
| `localStorage` `bonzaiwork.storage-seen.v1` | Gesloten meldingen over opslag, per apparaat | `app/features/home/storage-seen.ts` |

De bestanden `shares.json` ([teamkennis](../teamkennis/plan.md)) en `proposals.json` ([my-agent](../my-agent/spec.md)) gebruiken hetzelfde
lezen en opzij zetten. Hun codes komen in dezelfde lijst `storage` (§7.1).

### 5.2 `brains.json`

```json
{
  "version": 1,
  "author": { "name": "Voorbeeld", "email": "voorbeeld@example.invalid" },
  "brains": [
    {
      "id": "ws_voorbeeld",
      "kind": "personal",
      "path": "/pad/naar/My agent",
      "gitDir": "/pad/naar/state/history/ws_voorbeeld.git",
      "remote": null,
      "branch": "main",
      "lastSyncedRemote": null,
      "lastSyncAt": null,
      "gitConfig": "[core]\n\trepositoryformatversion = 0\n"
    }
  ],
  "reads": {}
}
```

| Veld | Type | Betekenis |
|---|---|---|
| `version` | `1` | Vaste waarde |
| `author` | `{ name, email }` of `null` | Alleen geldig als beide gevuld zijn |
| `brains[].id` | tekst | Het id van de workspace; ook het `projectId` in de app |
| `brains[].kind` | `personal` of `shared` | My agent of de teamkennis van een project |
| `brains[].path` | tekst | De map met notities; wordt nooit gewijzigd |
| `brains[].gitDir` | tekst of `null` | De map met de geschiedenis; `null` bij teamkennis |
| `brains[].remote` | tekst of `null` | Het SSH-adres van de eigen opslag. Blijft staan als de vlag uit gaat |
| `brains[].branch` | tekst | Voor My agent altijd `main` |
| `brains[].lastSyncedRemote` | commit of `null` | De stand van de opslag bij de laatste geslaagde keer |
| `brains[].lastSyncAt` | milliseconden of `null` | Moment van het laatste geslaagde versturen (BG-19) |
| `brains[].gitConfig` | tekst of `null` | De letterlijke inhoud van `config` die de bewaking verwacht |
| `reads` | lijst per project | Alleen teamkennis |

Een record zonder geldig `id`, `kind`, `path` of `branch` valt bij het lezen weg (`readRecord`). Het oude veld `trusted` ook.

### 5.3 De map van de geschiedenis

Een gewone git-map, met drie dingen die BonzaiWork beheert:

- `config`: zoals git haar maakt, plus `origin` na koppelen. De tekst wordt na elke eigen wijziging onthouden (`rememberConfig`).
- `info/attributes`: precies één regel, `NO_CONVERSIONS`: `* -text -crlf -eol -ident -filter -working-tree-encoding`.
- `info/exclude`: een beheerd blok tussen `# >>> BonzaiWork (beheerd, niet gedeeld)` en `# <<< BonzaiWork` (`withLocalExcludes`). Regels
  daarbuiten blijven staan. Het blok bevat `PERSONAL_LOCAL_EXCLUDES`:

  ```text
  *
  !*/
  !*.md
  **/.opencode/
  **/.claude/
  **/.agents/
  /.obsidian/
  /.trash/
  /.logseq/
  /.git/
  /10 Projects/*/_gedeeld
  /10 Projects/*/_bewaard/
  ```

  en daarna `LOCAL_EXCLUDES`:

  ```text
  **/.opencode/openwork/inbox/
  .DS_Store
  Thumbs.db
  /_bewaard/
  **/.opencode/plugin/
  **/.opencode/plugins/
  **/.opencode/agent/
  **/.opencode/agents/
  /_tools/
  /opencode.json
  /opencode.jsonc
  /.opencode/opencode.json
  /.opencode/opencode.jsonc
  ```

  Dit blok is een eerste filter dat zoeken goedkoop maakt; de regel zelf is `personalRefuses` (§6.4). Eén verschil: `!*.md` onderscheidt
  hoofdletters en `personalRefuses` niet. Een nieuwe `NOTITIE.MD` wordt daardoor niet gevonden waar de schijf hoofdletters
  onderscheidt, en komt niet in de geschiedenis.

### 5.4 De vorm van een vastlegging

| Soort | Bericht |
|---|---|
| Een beurt | `<titel van de sessie>`, lege regel, `Via BonzaiWork`, lege regel, `BonzaiWork-Chat: <id>` |
| Eigen wijziging, project, terugzetten, ongedaan maken | `<titel>`, lege regel, `Via BonzaiWork`, lege regel, `BonzaiWork-Kind: <soort>` |
| Samenvoegen | `Samengevoegd met de versie van het team`, lege regel, `Via BonzaiWork`, en met een sessie ook `BonzaiWork-Chat: <id>` |

De titels zijn vast: "Eigen wijzigingen" (`own`), "Project gemaakt" (`project_made`), "<notitie> teruggezet" (`note_restored`) en
"Teruggedraaid: <titel>" (`turn_reverted`). De server leest de soort uit de regel `BonzaiWork-Kind` (`historyKind`), voor My agent
nooit uit de titel, en geeft hem als `kind` aan de app. Een vastlegging gaat met `git commit -q --no-verify -F -`, een samenvoeging
met `-m`; naam en e-mail gaan als losse opties mee.

## 6. Levensloop

### 6.1 De start van de server

`start` in `brains/server-hooks.ts`, in deze volgorde:

1. `registry.load()` leest `brains.json` (§6.10).
2. `createGit` maakt de lege git-config en de lege map voor hooks, en kiest de meegeleverde git of die uit `PATH`. Zij controleert niet
   of git werkt; dat blijkt pas bij de eerste opdracht (BG-07). Mislukt het schrijven van die bestanden, dan stopt het starten.
3. Met een van de twee vlaggen aan: `ensureKnownHosts`.
4. `proposals.json` en de staat van dromen worden geladen; `shares.json` alleen met `bonzaiworkTeamKnowledge` aan.
5. `reconcile(false)` start elk brein waarvan de workspace bestaat (`activate`). Voor My agent eerst `beginAgainWhenGone` (§6.3), dan
   `BrainSync.open`: het beheerde blok in `info/exclude` bijwerken, een ontbrekende `info/attributes` schrijven, een lopende
   samenvoeging herkennen, en de bewaking draaien.
6. De instructies en de MCP-server `breinen` gaan naar de engine, en de server volgt de gebeurtenissen van sessies.
7. De timers starten (§8). Die voor ophalen alleen als een van de twee vlaggen aan is.

Elke route behalve `capabilities` wacht hoogstens 30 seconden op dit alles (`whenStarted`). Is de start dan niet klaar, of mislukte hij
vóór git er was, dan volgt `503 starting`.

### 6.2 My agent registreren

`register`, op `PUT /bonzaiwork/brains/:workspaceId`:

1. Weigeren: alleen-lezen apparaat, een ander `kind`, een onbekende workspace, of een map die nog aan teamkennis hangt.
2. Is dit id al My agent, dan volgt meteen de toestand. Is er een andere, dan `409 personal_exists`.
3. `BrainSync.initLocal` maakt de map van de geschiedenis en doet `git init -q -b main`. Bestaat die map al, dan wordt zij hergebruikt.
   Daarna `info/exclude`, `info/attributes` en `rememberConfig`.
4. `applyTemplate(path, "personal")` schrijft wat van het sjabloon ontbreekt; zie [my-agent](../my-agent/spec.md).
5. Het record gaat naar `brains.json`; `activate` start het brein.
6. Loopt er geen sessie, dan `share()`: de eerste vastlegging "Eigen wijzigingen".
7. De regels en de instructies van de engine worden vernieuwd. Antwoord: `{ workspaceId, status }` met `local_only`.

### 6.3 Opnieuw beginnen

`beginAgainWhenGone` kijkt bij elke `activate` naar de namen in de map. Staat er iets anders dan `10 Projects` of een naam die met een
punt begint, dan gebeurt er niets. Anders schrijft `applyTemplate` het sjabloon. Op een alleen-lezen apparaat gebeurt het niet. De
geschiedenis blijft; de volgende vastlegging legt ook vast dat de oude notities weg zijn. De map zelf is dan al leeg teruggemaakt door
de server van OpenWork, vóór de breinen starten.

### 6.4 Van een beurt naar een vastlegging

**Wanneer.** `createBrainActivity` houdt per brein bij welke sessies lopen.
1. `containingBrain` kiest het brein: de workspace zelf, anders het dichtstbijzijnde brein erboven, op echte paden.
2. Is de laatste sessie klaar, dan start een timer van `quietMs`. Begint er een nieuwe, dan vervalt die timer.
3. Na de timer vraagt `finish(scope)` de engine welke sessies lopen. Loopt er nog een, dan opnieuw kijken na vier keer `quietMs`.
4. Is het stil, dan volgt `finish` in `server-hooks.ts` met de laatste sessie en alle sessies die liepen.
5. `prune` vergelijkt elke 10 seconden met de engine en haalt gemiste eindes weg. Een aangekondigde beurt houdt eerst
   `announcedGraceMs`.

**Wat.** `finish` doet:
1. `rootChat`: van een subtaak omhoog naar de sessie die haar startte. Zonder titel "Chat".
2. Hoort de beurt bij My agent, dan `finishTurn({ title, chatId })`.
3. Liep de sessie elders, maar schreef zij via `persoonlijk_brein_*`, dan ook `finishTurn` op My agent, onder haar titel. Dat staat in
   `personalWriters`; meldde het hulpmiddel geen lopende sessie, dan in `personalUnheard`.
4. Wacht er een eigen wijziging (`personalOwnPending`) en is alles stil, dan `recordOwn()`.
5. Regels en instructies van de engine vernieuwen.

Een fout van git zelf in deze stappen komt alleen in het log, als "Brain could not record a turn" (BG-07).

**Hoe.** `finishTurn` in `brains/sync.ts`:
1. `guard()` (§6.9). Niet goed: stoppen.
2. Loopt er een samenvoeging, dan eerst `finishMerge` (§6.8).
3. `stage()`:
   - gewijzigde en verwijderde bestanden uit `ls-files --modified --deleted`;
   - nieuwe bestanden uit `ls-files --others --exclude-from=info/exclude`. Bewust niet `--exclude-standard`: dan zou een `.gitignore`
     tellen (W2);
   - bestanden boven `SIZE_LIMIT` eruit, met `too_large` in `unshared`;
   - `git add -A -f --pathspec-from-file=-`: paden als lijst, nooit als patroon;
   - `keepRefusedOut`: wat `personalRefuses` weigert, gaat uit de index en blijft op schijf;
   - `scanForSecrets` over wat `git diff --cached --name-only -z --diff-filter=AM` noemt. Een treffer maakt de index leeg
     (`reset -q`). Git herkent hernoemen vanzelf: een hernoemd bestand heeft dan status `R` en valt buiten de lijst, ook als er tekst
     bij kwam (BG-30). Geef bij herbouw `--no-renames` mee; dan is het een toevoeging en telt het wel mee.
4. Is er iets, dan vastleggen. Een schone ronde haalt een oude fout `secret` weg, ook als er niets vast te leggen was.
5. Zonder probleem `push()`; zonder opslag doet dat niets.

**De regel `personalRefuses(path, mode)`** geeft de eerste reden die klopt, of `null`:

| Volgorde | Reden | Wat |
|---|---|---|
| 1 | `nested` | Een verwijzing naar een andere repository (modus 160000) |
| 2 | `link` | Alles wat geen gewoon bestand is (niet 100644 of 100755) |
| 3 | `engine` | Een deel van het pad heet `.opencode`, `.claude` of `.agents`, of is er een korte Windows-naam van |
| 4 | `kept_here` | `.obsidian`, `.trash`, `.logseq` of `.git` op elke diepte; `_bewaard` in de wortel; `_gedeeld` of `_bewaard` direct in `10 Projects/<map>` |
| 5 | `tools` | `_tools` in de wortel |
| 6 | `not_markdown` | De naam eindigt niet op `.md` |

Namen worden vergeleken via `pathKeys`. Die gebruikt `nameKey`: Unicode-vorm NFKC, onzichtbare tekens weg, punten en spaties aan het
eind weg, kleine letters. Daarna maakt `folderNameOf` van een korte Windows-naam de lange, alleen voor `.opencode`, `.claude` en
`.agents`: tot zes tekens van de naam, of twee tekens en vier hexcijfers, dan `~` en een getal, zonder extensie. `OPENCO~1` telt dus als
`.opencode`; `Git~1` is een gewone naam.

**De patronen van `scanForSecrets`** (`brains/secrets.ts`). Eerst de naam van het bestand. Bij de naam tellen hoofdletters
niet (elk patroon heeft de vlag `i`: `.ENV.md` is ook een treffer); bij de tekst tellen ze wel.

| Naam | Soort in de melding |
|---|---|
| `.env` en `.env.<iets>`, behalve `.env.example`, `.env.sample` en `.env.template` | omgevingsbestand |
| `id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`, ook met `_sk` | SSH-sleutel |
| eindigt op `.pem`, `.key`, `.p12`, `.pfx`, `.keystore`, `.jks` | sleutelbestand |
| `.netrc`, `.pgpass`, `.npmrc`, `.pypirc`, `credentials`, `credentials.json` | inloggegevens |

Voor My agent doet de naam er weinig toe, want alleen `.md` gaat mee. Dan de tekst:

| Wat | Patroon | Soort in de melding |
|---|---|---|
| Privésleutel | `-----BEGIN … PRIVATE KEY-----`, met niets, `RSA`, `DSA`, `EC`, `OPENSSH`, `ENCRYPTED` of `PGP` op de puntjes, en eventueel ` BLOCK` achter `KEY` | privésleutel |
| LiteLLM, OpenAI, Anthropic | `sk-`, eventueel `ant-`, `proj-` of `svcacct-`, dan minstens 20 letters, cijfers, `_` of `-`. Met een woordgrens ervoor | API-sleutel |
| GitHub | `ghp_`, `gho_`, `ghu_`, `ghs_` of `ghr_` en minstens 36 letters of cijfers; of `github_pat_` en minstens 60 letters, cijfers of `_` | GitHub-token |
| GitLab | `glpat-` en minstens 20 letters, cijfers, `_` of `-` | GitLab-token |
| AWS | `AKIA` of `ASIA` en precies 16 hoofdletters of cijfers, niet binnen een langere reeks daarvan | AWS-sleutel |
| Google | `AIza` en 35 letters, cijfers, `_` of `-`; niet na een letter, cijfer of `+` | Google-sleutel |
| Slack | `xox`, een van `a b p o s r`, `-`, en minstens 10 letters, cijfers of `-` | Slack-token |
| Stripe | `sk_live_` of `rk_live_` en minstens 20 letters of cijfers; niet na een letter of cijfer | Stripe-sleutel |
| JWT | Drie delen met punten ertussen: twee keer `eyJ` en minstens 10 tekens, dan minstens 10 tekens. Met een woordgrens ervoor | token |

Per bestand telt één treffer: de naam, en anders de vroegste in de tekst, met het regelnummer. De gevonden tekst zelf komt nergens
terug. De woordgrens bij `sk-` is nodig: zonder haar worden gewone namen als `risk-ant-analyse` geweigerd.

### 6.5 Een eigen wijziging

- **Vóór een beurt**: `prepareTurn` roept `update()` aan, en die eerst `commitOwn()`. Ook met de vlag uit. Het gebeurt niet als `guard`
  faalt, bij een openstaande botsing, en als `pull` voor `fetchOnly()` kiest omdat er een andere sessie loopt of de engine te laat
  antwoordt. Het eigen werk komt dan onder de titel van de beurt (BG-32).
- **Vanuit de app** (taak, skill, nieuw project): `ownChange` en `todayAccess.changed` vragen of er een sessie loopt (`chatsWriteIn`).
  Zo niet, dan meteen vastleggen. Zo wel, dan `personalOwnPending`; `finish` doet het als alles stil is. `finish` doet eerst
  `finishTurn`: hoorde die beurt bij My agent of schreef zij erin, dan zit de eigen wijziging daar al in en vindt `recordOwn` niets meer
  (BG-32). Een nieuw project dat wachtte, staat anders als "Eigen wijzigingen".
- **Een goedgekeurd voorstel**: `decide` gaat niet via `ownChange`. Loopt er geen sessie, dan `share()`. Loopt er wel een, dan gebeurt er
  niets en wordt `personalOwnPending` niet gezet. De wijziging komt mee met de eerstvolgende vastlegging. Het commentaar in de code
  belooft dat de volgende stilte haar vastlegt; dat klopt alleen als die stilte My agent ook echt vastlegt.
- **In een ander programma**: er is geen timer. De wijziging komt mee bij de volgende beurt of eigen wijziging.

### 6.6 Geschiedenis, terugzetten en ongedaan maken

**Lezen**: `BrainSync.history(limit = 30, under)` leest `git log`, met minstens 1 en hoogstens 200 regels. Voor een project gaat
`10 Projects/<map>/` mee en komen alleen die bestanden terug. `withMine` vergelijkt het e-mailadres zonder hoofdletters met dat van de
gebruiker en laat het adres weg.

**Een notitie terugzetten**, `restoreFile(commit, path)`:
1. Pad niet in gewone vorm (`normalPath`) of bewaking faalt: niets.
2. `commitOwn()`; meldingen leeg. De uitkomst wordt niet gelezen: houdt een geheim de vastlegging tegen, dan overschrijft stap 5 ook
   tekst in deze notitie die nog nergens vastlag (BG-38).
3. Zit de commit niet in de eigen geschiedenis (`ownTurn`): niets.
4. De notitie opzoeken in de ouder van de commit. Weigert de regel pad of modus: melding `not_restored`.
5. Gevonden: haar versie terugzetten. Niet gevonden: de notitie weghalen (BG-04).
6. Is er verschil, dan een vastlegging `note_restored` en `push()`.

**Een beurt ongedaan maken**, `revertCommit(commit)`:
1. Dezelfde stappen 1 tot en met 3.
2. Alle bestanden van de commit nalopen vóór er iets verandert. Weigert de regel er één: melding `not_reverted`.
3. `git revert --no-commit`. Mislukt het: `revert --abort` en melding `revert_conflict`. Dat gebeurt ook als een van de notities
   wijzigingen heeft die door een geheim niet vast te leggen waren; de tekst blijft dan staan.
4. Gelukt: een vastlegging `turn_reverted` en `push()`. Was de beurt al ongedaan gemaakt, dan is er niets vast te leggen en gooit
   `git commit` een fout, die als algemene fout in de app komt (BG-39).

Beide gaan niet door de scan op geheimen (FR-052). Daarna vernieuwt de route de instructies van de engine, want een teruggezette voorkeur
telt meteen. De meldingen verdwijnen bij de volgende vastlegging.

### 6.7 Eigen opslag [VLAG UIT]

**Een link testen**, `checkConnection` in `brains/ssh.ts`: `git ls-remote --symref <adres> HEAD`. Zegt de server "geen toegang", dan één
keer `ssh -v -T`: accepteert de server een sleutel en weigert zij toch, dan is de sleutel vergrendeld (`key_locked`).

**Een link omzetten**, `parseRemote` in `brains/remote.ts`:
- Zonder schema telt de link als `https://`. `http`, `https`, `ssh`, `git+ssh` en `git@server:pad` mogen. Een weblink wordt
  `git@server:pad`.
- Het pad heeft minstens twee delen, elk van letters, cijfers, punt, `_` en `-`, en geen `.` of `..`. `.git` aan het eind valt weg. Ook
  weg valt alles vanaf een pagina van GitHub of GitLab, eventueel met `/-/` ervoor: `tree`, `blob`, `commit`, `commits`, `issues`,
  `pull`, `pulls`, `merge_requests`, `wiki`, `wikis`, `releases`, `tags`, `branches`, `actions`, `pipelines`, `settings`.
- De poort van een weblink vervalt. Bij `ssh://` blijft zij, behalve 22. De server wordt in kleine letters gezet. Zonder gebruiker is het
  `git`. Server en gebruiker mogen niet met `-` beginnen: ssh zou dat als optie lezen.
- Fouten: `empty`, `unsupported`, `credentials` en `invalid`. `check-remote` zet er `link_` voor; `POST /:id/remote` geeft altijd
  `link_invalid`.

**Een map van een clouddienst**, `isCloudFolder` in `brains/personal.ts`: de map ligt in `~/Library/Mobile Documents` of
`~/Library/CloudStorage`, of een deel van het pad heet `OneDrive`, `Dropbox`, `Google Drive`, `iCloud Drive` of `iCloudDrive`,
eventueel met een spatie en meer tekst erachter. Hoofdletters tellen niet. De app heeft in `PrivateRepoRow` een eigen, smallere regel:
alleen met `/` als scheiding, dus niet op Windows, zonder iCloud Drive als mapnaam, en niet als My agent zelf de map van de clouddienst
is. Daar toont de app de knop en weigert de server met `cloud_folder`.

**Koppelen**, `attachRemote(remote)`:
1. Is er al een koppeling, dan gebeurt er niets.
2. `ls-remote --heads`. Een fout: `BrainCloneError` met de code van het probleem.
3. Niet leeg: `main` ophalen naar een tijdelijke verwijzing `refs/bonzaiwork/attach` en zoeken naar een gedeelde voorouder. Geen,
   of heeft de opslag geen branch `main`: `unrelated_history`. De verwijzing gaat weer weg.
4. `commitOwn()`, `remote add origin`, het record bijwerken, de config onthouden. De uitkomst van `commitOwn()` wordt niet gelezen: ook
   met een geheim is de koppeling gemaakt.
5. Ophalen, samenvoegen als er iets staat, en versturen als er geen `problem` is. Mislukt dit, dan blijft de koppeling staan. Een
   geheim houdt het versturen tegen tot het weg is.

**Vóór een beurt**, `pull` in `server-hooks.ts`:
1. Controleren of de context van het project veilig is, en wachten op een lopende herbouw van enginemappen.
2. De beurt aankondigen, zodat de activiteit haar kent.
3. Voor een workspace in My agent de engine vragen of er een andere sessie loopt. Zo ja, of komt het antwoord te laat: `fetchOnly()`.
   Anders `prepareTurn()`. Voor een workspace buiten de map van My agent wordt de engine niet gevraagd en volgt altijd
   `prepareTurn()` op My agent, ook als daar een sessie loopt (BG-33). Bij herbouw hoort die vraag er ook te zijn.
4. Hoogstens `prepareTimeoutMs` wachten; het werk loopt door.
5. Zijn de instructies veranderd, dan nog 500 ms.

**Bijwerken**, `update` met `fetch` en `integrate`:
1. Bij een botsing niets doen. Eigen wijzigingen vastleggen.
2. `git fetch` met `+refs/heads/main:refs/remotes/origin/main`. Bestaat de branch nog niet, dan is dat goed.
3. Is `lastSyncedRemote` geen voorouder meer van de opslag: `history_rewritten`, alles stopt.
4. Alles al binnen: klaar.
5. `incomingAllowed` (hieronder). Weigert die: `incoming_refused`, `incoming_too_large` of `incoming_over_local`; niets verandert.
6. Geen eigen vastleggingen: vooruitspoelen (`merge --ff-only`).
7. Staan er wijzigingen die niet vast te leggen zijn: wachten met `local_changes` of `not_a_file`.
8. Anders: bestanden buiten de geschiedenis veiligstellen in het geheugen (`keepOutside`), de eigen vastleggingen opnieuw afspelen
   (`rebase`), en alles terugzetten (`putBackOutside`). Botst het, dan afbreken en `conflict`.

**De controle op wat binnenkomt**, `incomingAllowed`: elke nieuwe commit, vergeleken met elk van zijn ouders, moet door
`personalRefuses` en onder `SIZE_LIMIT` blijven. Zonder gedeelde geschiedenis, ook de hele
boom. Verder mag niets landen op een lokaal bestand dat niet meegaat (`landsOnUnshared`). Bij apart bewaren (`whole`) telt daarvoor
alles wat verschilt tussen `HEAD` en de opgehaalde stand. Zij draait vóór elke weg naar binnen: bijwerken, koppelen, samenvoegen
en apart bewaren.

**Versturen**, `push`:
1. `lastSyncedRemote` moet in de eigen geschiedenis zitten.
2. `git push --porcelain origin HEAD:refs/heads/main`, zonder force.
3. Geweigerd omdat een ander eerder was: ophalen, samenvoegen, opnieuw; hoogstens `MAX_PUSH_ATTEMPTS`. Daarna `rejected`.
4. Geen verbinding: `offline`, en `scheduleRetry`. Een nieuwe poging wacht als er een sessie loopt.
5. Geen schrijfrecht: `read_only`. De volgende beurt of "Retry" probeert het weer.
6. Gelukt: `lastSyncedRemote` en `lastSyncAt` bijwerken, de fout wissen, de rij pogingen op nul.

### 6.8 Een botsing oplossen [VLAG UIT]

**Samenvoegen door de AI**, `startAiMerge`:
1. Alleen bij een botsing. Wat intussen getypt is, wordt eerst vastgelegd; dan `incomingAllowed`.
2. `git merge --no-ff --no-commit`: beide versies staan met markeringen in de notities. De toestand krijgt `merging`.
3. Botst er niets meer, dan afronden en versturen; `prompt` is `null`.
4. Anders maakt `mergePrompt` de vaste opdracht. De app start daarmee een sessie.
5. Na de beurt `finishMerge`: nog een markering geeft `merge_unfinished` met het aantal; een geheim geeft een botsing met code `secret`.
   In beide gevallen legt de beurt niets vast. Anders vastleggen en versturen.
6. `commitOwn` kent deze controle niet. `recordOwn`, `restoreFile` en `revertCommit` leggen tijdens een samenvoeging dus ook notities
   met markeringen vast, en sluiten haar voor git af. Na een herstart is de botsing vergeten en gaan de markeringen online (BG-34).

De opdracht, letterlijk (`<ander>` is de auteur van de andere versie, of "een collega"):

> In dit brein wijzigden jij en <ander> tegelijk dezelfde notities. In deze bestanden staan nu beide versies:
> - `<pad>`
>
> Jouw versie staat tussen `<<<<<<<` en `=======`, die van <ander> tussen `=======` en `>>>>>>>`.
> Voeg per bestand de twee versies samen tot één goede tekst. Verlies geen informatie: neem alles over wat in een van beide staat.
> Spreken ze elkaar echt tegen, zet dan beide erin met een korte opmerking.
> Haal alle markeringen weg en verander verder niets. Zeg aan het eind in één zin wat je samenvoegde.

**Apart bewaren**, `keepMineApart`:
1. Een lopende samenvoeging afbreken; wat er al samengevoegd was, is weg, ook als een latere stap mislukt (BG-27).
2. Eigen wijzigingen vastleggen. Een geheim: stoppen.
3. `incomingAllowed` over de hele andere versie.
4. Versturen naar `bonzaiwork/<wie>/<stempel>` in UTC. `<wie>` is het deel van het e-mailadres vóór de `@`, anders de naam:
   kleine letters, NFKD, elke reeks andere tekens dan `a-z` en `0-9` wordt `-`, en één `-` aan begin en eind valt weg. Blijft er niets
   over, dan "gebruiker". Mislukt het, dan is `branch` `null`, blijft de botsing staan en gebeurt de rest niet. Een tweede keer binnen
   dezelfde minuut mislukt zo ook: de branch bestaat al met een andere geschiedenis (RG-23).
5. Kopieën van wat niet vast te leggen was naar `_bewaard/<stempel>/`.
6. De map op de andere versie zetten, en melding `kept_copies` met `folder`.

### 6.9 Bewaking en herstellen

`guard` draait vóór elk gitwerk en stopt bij de eerste die niet klopt:
1. Er is al een herstelbare fout: niets doen tot herstellen.
2. `config` is letterlijk `gitConfig`, en `info/attributes` is precies `NO_CONVERSIONS`: anders `config_changed`.
3. Met opslag aan: het adres van `origin` is dat uit het record: anders `remote_changed`.
4. `HEAD` staat op `main`: anders `branch_changed`.

`repairable` is waar bij de oorzaken in `GUARDED`: `config`, `remote`, `branch`, `history`.

`repair` schrijft `config`, `info/attributes`, het adres en de branch terug, onthoudt de config en wist de fout. Met de vlag uit
en een gewijzigde `config` doet hij niets en blijft de fout. Een gewijzigde branch of `info/attributes` zou hij met de vlag uit
wel herstellen, maar de app laat die aanroep niet door (BG-06). Een herschreven geschiedenis komt na het herstellen terug bij de
volgende keer ophalen, tot de opslag de oude geschiedenis weer bevat.

### 6.10 De lijst van breinen lezen en schrijven

**Schrijven** (`flush`): eerst het geheugen, dan achter elkaar naar schijf: een tijdelijk bestand `<naam>.tmp-<12 tekens>`, dan hernoemen;
eerst `brains.json`, dan `brains.json.laatste-goede`. Mislukt het, dan blijft het geheugen gelden en schrijft de volgende keer alles.

**Lezen** (`load`, via `readKeptJson`):

| Wat de start vindt | Wat er gebeurt | Code |
|---|---|---|
| Geen bestand | Lege lijst | geen |
| Geen bestand, maar wel een goede kopie | Ook een lege lijst: de kopie wordt niet gelezen, en de volgende schrijfactie overschrijft haar (BG-37) | geen |
| Kapot, goede kopie aanwezig | Opzij gezet, verder met de kopie, meteen teruggeschreven | `restored` |
| Kapot, geen goede kopie | Opzij gezet, lege lijst | `lost` |
| Niet te lezen, of niet opzij te zetten | Niets schrijven tot de volgende start; de goede kopie telt wel | `not_saved` |

### 6.11 De sleutel van een server [VLAG UIT]

- **Onbekend**: `check-remote` geeft `host_unknown` met de vingerafdrukken. `trust-host` slaat ze op, maar alleen als ssh nog geen sleutel
  kent (`hostKnown`): de eigen lijst, de meegeleverde en `~/.ssh/known_hosts`, ook met gehashte namen.
- **Veranderd**: `fail` zet `host_changed`. De toestand geeft eerst `errorData: null` en start op de achtergrond een scan
  (`hostKeysNow`); het antwoord blijft `HOST_SCAN_KEPT_MS` staan. `host-key` bevestigt.
- **Beide** gaan door `confirmHost`: opnieuw scannen, en alleen opslaan als de vingerafdrukken precies gelijk zijn. `trustHostKeys` vervangt
  de regels van die server in `<state>/known_hosts`. Na `host-key` volgt ophalen, en versturen als er geen sessie loopt.

**De ssh-opdracht** (`sshArguments`): `-o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="<state>/known_hosts"
~/.ssh/known_hosts -o ConnectTimeout=15`. Het programma is op Windows `%WINDIR%\System32\OpenSSH\ssh.exe`, nooit de ssh die met git
meekomt; op macOS `/usr/bin/ssh`; op Linux `ssh` uit `PATH`. Vingerafdrukken komen van
`ssh-keyscan -T 10 [-p <poort>] -t ed25519,ecdsa,rsa`.

**Fouten herkennen** (`classifyGitError`). De eerste die klopt, telt:

| Code | Tekst van git of ssh |
|---|---|
| `host_changed` | "REMOTE HOST IDENTIFICATION HAS CHANGED" |
| `host_unknown` | "host key is known for", "Host key verification failed" |
| `ssh_missing` | "cannot run …ssh", "ssh: not found" of "ssh: command not found", "spawn …ssh… ENOENT" |
| `no_access` | "Permission denied (publickey" |
| `read_only` | "You are not allowed to push" of "force push", "protected branch", "GH006", "pre-receive hook declined", "Permission to … denied", "access denied", "denied to " |
| `not_found` | "does not appear to be a git repository", "Repository not found", "could not be found", "project you were looking for" |
| `rejected` | "[rejected]", "non-fast-forward", "fetch first", "Updates were rejected", en "[remote rejected]" met "(failed to update ref)", "(failed to lock)" of "(cannot lock ref …": twee apparaten tegelijk |
| `offline` | "Could not resolve hostname", "Name or service not known", "nodename nor servname", "Temporary failure in name resolution", "Network is unreachable" |
| `unreachable` | De tijd is om, "Connection refused", "Connection timed out", "Operation timed out", "No route to host", "Connection reset", "Connection closed by" |
| `unknown` | Al het andere |

`offline` en `unreachable` geven allebei de toestand `offline` (`fail` in `brains/sync.ts`). `key_locked` staat hier niet bij: alleen
`checkConnection` herkent dat, als `ssh -v -T` zowel "Server accepts key" als "Permission denied" geeft.

### 6.12 De afgeschermde git

`createGit` in `brains/git.ts` voert elke opdracht uit met een eigen omgeving en vaste opties. Zo telt niets mee van de git-instellingen
van de gebruiker, van het systeem of van een repository.

- **Overgenomen uit de omgeving**, ongeacht hoofdletters: `PATH`, `HOME`, `USER`, `LOGNAME`, `TMPDIR`, `TMP`, `TEMP`, `LANG`, `LC_ALL`,
  `LC_CTYPE`, `TZ`, `SSH_AUTH_SOCK`, `SystemRoot`, `WINDIR`, `COMSPEC`, `PATHEXT`, `USERPROFILE`, `HOMEDRIVE`, `HOMEPATH`, `APPDATA`,
  `LOCALAPPDATA`, `ProgramData`. De rest valt weg.
- **Gezet**: `GIT_TERMINAL_PROMPT=0`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_GLOBAL=<state>/git/gitconfig`, `GIT_OPTIONAL_LOCKS=0`,
  `LC_ALL=C` (de teksten van §6.11 zijn Engels) en `GIT_SSH_COMMAND`. Per opdracht `GIT_DIR` en `GIT_WORK_TREE`. Zonder netwerk
  `GIT_ALLOW_PROTOCOL=""` en `GIT_NO_LAZY_FETCH=1`.
- **Vaste opties met `-c`**, die winnen van de config van de repository: `core.hooksPath=<state>/git/no-hooks`, `core.fsmonitor=false`,
  `core.autocrlf=false`, `core.quotePath=false`, `commit.gpgsign=false`, `tag.gpgsign=false`, `filter.lfs.required=false`, lege
  `filter.lfs.clean`, `filter.lfs.smudge` en `filter.lfs.process`, een lege `credential.helper`, `advice.updateSparsePath=false`,
  `protocol.allow=never` en `protocol.ssh.allow=always`. Alleen in tests ook `protocol.file.allow=always`.
- **De meegeleverde git** in `BONZAIWORK_GIT_DIRECTORY`: op Windows `cmd\git.exe`, met `<sub>\bin` en `<sub>\usr\bin` vooraan in `PATH` en
  `GIT_EXEC_PATH=<sub>\libexec\git-core`; `<sub>` is `clangarm64` op arm64, `ucrt64` op x64, anders `mingw32`. Elders `bin/git`, met
  `GIT_EXEC_PATH=libexec/git-core` en `GIT_TEMPLATE_DIR=share/git-core/templates`, en op Linux ook `PREFIX` met de map zelf.

## 7. Contracten

### 7.1 Routes

Alles onder `/bonzaiwork/brains`. "Client" is het gewone token van de app, "host" het token van de desktop-app. Een fout is
`{ code, message }`, soms met `userMessage`. Voor elke route behalve `capabilities` geldt `503 starting` zolang de server niet klaar is.
Voor elke route die geen `GET` is, geldt `403 read_only` op een apparaat dat alleen leest. Een verzoek is hoogstens
65.536 tekens (`BODY_LIMIT`). Een groter verzoek telt als onleesbaar en geeft de fout die bij een verkeerde invoer hoort, meestal
`400 invalid_body`.

| Route | Wie | Invoer | Uitvoer | Fouten |
|---|---|---|---|---|
| `GET /capabilities` | client | – | `{ teamKnowledge, remotePersonalStorage }` | – |
| `GET /` | client | – | `{ brains: [{ workspaceId, path, status, link }], storage: [{ file, code }] }`; `link` is `null` voor My agent | – |
| `PUT /:id` | host | `{ kind: "personal" }` | `{ workspaceId, status }` | 400 `invalid_body`; 404 `workspace_not_found`, `feature_disabled`; 409 `personal_exists`; 503 `team_context_blocked` |
| `DELETE /:id` | host | – | voor My agent nooit | 409 `personal_required` met `userMessage` |
| `GET /:id/status` | client | – | `BrainStatus` | 404 `brain_not_found` |
| `POST /:id/pull` | host | `{ sessionId? }` | `{ status, personal, warning, waited }`; `waited` is `updated`, `fetched` of `timeout` | 404 `brain_not_found`; 503 `team_context_blocked` |
| `GET /:id/history?layer=own` | client | `layer` is `own`, `shared` of weg; voor My agent telt hij niet | `{ entries: [BrainHistoryEntry] }` | 400 `invalid_layer`; 404 `brain_not_found`, `feature_disabled` (`shared` met teamkennis uit); 409 `personal_missing`, `not_shared` |
| `POST /:id/restore` | host | `{ commit, path? }`; zonder `path` de hele beurt | `BrainStatus`; niet gelukt staat in `notices` | 404 `brain_not_found`; 409 `receive_only` |
| `POST /:id/repair` | host | – | `BrainStatus`. De server eist hier de vlag niet | 404 `brain_not_found` |
| `POST /:id/sync` **[VLAG UIT]** | host | – | `BrainStatus` | 404 `feature_disabled`, `brain_not_found`; 409 `receive_only` |
| `POST /:id/remote` **[VLAG UIT]** | host | `{ url }` | `BrainStatus` | In deze volgorde: 404 `brain_not_found`; 409 `receive_only`; 404 `feature_disabled`; 409 `cloud_folder`; 400 `link_invalid`; 409 met de code van het probleem of `unrelated_history`, met `userMessage` |
| `POST /:id/resolve` **[VLAG UIT]** | host | `{ strategy: "ai" }` of `{ strategy: "keep-mine-apart" }` | `{ files, by, prompt, status }` of `{ branch, status }` | 404 `feature_disabled`, `brain_not_found`; 400 `unsupported_strategy`; 409 `receive_only` |
| `POST /:id/host-key` **[VLAG UIT]** | host | `{ fingerprints }`: precies `offered` | `{ status }` | 404 `brain_not_found`, `feature_disabled`; 409 `host_not_changed`; 400 `invalid_body`; 409 `host_key_mismatch` met `offered` |
| `POST /check-remote` **[VLAG UIT]** | host | `{ url, kind }` | `{ ok: true, sshUrl, name, defaultBranch, empty }` of `{ ok: false, sshUrl, name, problem, message, host? }` met `host: { name, port, fingerprints }` | 400 `link_empty`, `link_unsupported`, `link_credentials`, `link_invalid`, `invalid_body`; 404 `feature_disabled` |
| `POST /trust-host` **[VLAG UIT]** | host | `{ url, fingerprints, kind }` | `{ ok: true }` | 400 `invalid_body`; 404 `feature_disabled`; 409 `host_known`, `host_key_mismatch` met `offered` |
| `GET /settings` | client | – | `{ author }` of `{ author: null }` | – |
| `PUT /settings` | host | `{ name, email }` | `{ author }` | 400 `invalid_author` |

`kind` bij `check-remote` en `trust-host` is `personal` of `shared`, elk achter de eigen vlag. Zonder `kind` werkt het alleen als beide
vlaggen aan staan. Met teamkennis aan is `host-key` voor teamkennis te gebruiken; dat hoort bij [teamkennis](../teamkennis/plan.md).

### 7.2 Vormen

**`BrainStatus`** (`brains/sync.ts`; dezelfde velden zonder `conflictBy` in `app/backend/types.ts`):

| Veld | Type | Betekenis |
|---|---|---|
| `kind` | `personal`, `shared` | Soort brein |
| `state` | zie hieronder | De toestand |
| `remote` | tekst of `null` | Het adres; `null` met de vlag uit, ook als er een koppeling is |
| `branch` | tekst | `main` |
| `ahead`, `behind` | getal | Wachtende eigen en opgehaalde wijzigingen |
| `lastSyncAt` | getal of `null` | Laatste keer versturen |
| `conflictFiles` | lijst | Notities in een botsing |
| `conflictBy` | tekst of `null` | Auteur van de andere versie; de app leest dit niet |
| `merging` | waar/onwaar | Beide versies staan in de notities |
| `error`, `errorCode`, `errorData` | tekst, code, gegevens; of `null` | De zin van de server, en waar de app haar eigen zin op kiest |
| `repairable` | waar/onwaar | Herstellen helpt |
| `fixInNotes` | waar/onwaar | De oorzaak staat in een notitie |
| `unshared` | `[{ path, reason }]` | Voor My agent in de praktijk alleen `too_large` |
| `notices` | lijst | `kept_copies` met `folder`, `not_restored`, `not_reverted`, `revert_conflict` |

`state` wordt in deze volgorde bepaald (`statusNow`): `syncing` (er loopt gitwerk en er is geen probleem), `offline`, `conflict`, `error`,
`read_only`, `local_only` (geen adres), `ahead`, `behind`, `synced`.

**`errorData`** heeft per code alleen wat de zin nodig heeft: `secrets` (`secret`), `paths` (`local_changes`, `not_a_file`), `path`
(`incoming_*`), `refusal` (`incoming_refused`), `count` (`merge_unfinished`), `hostKeys: { host, offered, known }` (`host_changed`).

**`BrainHistoryEntry`**: `commit`, `author`, `at` (milliseconden), `title`, `chatId` of `null`, `files`, `created` (nieuw in deze
wijziging), `kind` (`own`, `project_made`, `note_restored`, `turn_reverted`, of `null` bij een beurt) en `mine`.

**`StorageNotice`**: `restored` en `lost` alleen voor `brains.json`; `kept_aside` alleen voor `shares.json` en `proposals.json`;
`not_saved` voor alle drie.

### 7.3 Zinnen van de server

`brains/messages.ts`. De app kiest haar eigen zin op de code (FR-158); deze Nederlandse zin staat alleen achter "Technical details" en in
opdrachten aan de AI. De tekst van git en ssh staat alleen in het log.

| Code | Zin |
|---|---|
| `host_unknown` | "De server van dit brein is nog onbekend. Controleer de vingerafdruk en bevestig hem." |
| `host_changed` | "De server van dit brein meldt zich met een andere sleutel dan eerst. Bijwerken is gestopt tot je de nieuwe vingerafdruk controleert en bevestigt; vraag je beheerder of hij klopt." |
| `no_access` | "Je account heeft geen toegang tot dit brein. Vraag de beheerder je toe te voegen, of controleer of je SSH-sleutel bij je account staat." |
| `key_locked` | "Je SSH-sleutel is vergrendeld. Ontgrendel hem in je sleutelhanger of voeg hem toe met ssh-add." Op Windows noemt de tweede zin de dienst "OpenSSH Authentication Agent" |
| `not_found` | "Dit brein bestaat niet (meer) op deze plek. Controleer de link." |
| `read_only` | "Je kunt dit brein lezen maar niet wijzigen. Je wijzigingen blijven op deze laptop; vraag de beheerder om schrijfrechten." |
| `rejected` | "Iemand anders deelde net een wijziging. Probeer het zo opnieuw." |
| `unreachable` | "De server van dit brein is niet bereikbaar. Je wijzigingen worden gedeeld zodra hij terug is." |
| `offline` | "Geen verbinding. Je wijzigingen worden gedeeld zodra je weer online bent." |
| `ssh_missing` | "SSH ontbreekt op deze computer. Installeer de OpenSSH-client." Op Windows: "SSH ontbreekt op deze computer. Zet 'OpenSSH-client' aan via Instellingen > Optionele onderdelen." |
| `unknown` | "Bijwerken lukte niet. Probeer het opnieuw; blijft het misgaan, vraag dan je beheerder." |
| `secret` | "Niet gedeeld: <pad> (<soort>, regel <n>) lijkt een wachtwoord of sleutel te bevatten. Haal het weg en probeer opnieuw." Bij meer bestanden een lijst |
| `config_changed` | "De instellingen van dit brein zijn buiten BonzaiWork om veranderd. Bijwerken is gestopt; kies Herstellen." |
| `remote_changed` | "Dit brein wijst naar een andere plek dan waar je het vandaan haalde. Bijwerken is gestopt; kies Herstellen." |
| `branch_changed` | "Dit brein staat op een andere versie dan de gedeelde. Bijwerken is gestopt; kies Herstellen." |
| `history_rewritten` | "De gedeelde geschiedenis van dit brein is buiten BonzaiWork om herschreven. Er is niets verstuurd; vraag de beheerder wat er gebeurde." |
| `conflict` | "Jij en een ander wijzigden hetzelfde. Er is niets verloren; kies hoe je verder wilt." |
| `merging` | "Beide versies staan in de notities; een chat voegt ze samen. Daarna deelt BonzaiWork weer." |
| `merge_unfinished` | "In één notitie staan nog twee versies. Laat de AI het opnieuw doen, of voeg ze zelf samen." Bij meer: "In <n> notities …" |
| `unrelated_history` | "Deze repository is niet leeg en hoort niet bij dit brein. Kies een lege, private repository." |
| `local_changes`, `not_a_file`, `incoming_refused`, `incoming_too_large`, `incoming_over_local` | Zinnen met het pad en de reden erin; opgebouwd in `messages.ts` |

### 7.4 Methoden van de app-backend

`Backend["brains"]` in `app/backend/types.ts`; live in `app/backend/live/brains.ts`, demo in `app/backend/demo/brains.ts`.
Standaard wacht een verzoek 30 seconden.

| Methode | Route | Uitvoer in de app | Wacht hoogstens | Eist |
|---|---|---|---|---|
| `list()` | `GET /` | `{ brains, storage }` | 30 s | – |
| `register(projectId)` | `PUT /:id` | `BrainStatus` | 30 s | – |
| `prepare(projectId, chatId)` | `POST /:id/pull` | `{ waited, status }` | 15 s | met een sessie niets; anders de vlag van dat brein |
| `history(projectId, layer?)` | `GET /:id/history` | `BrainHistoryEntry[]` | 30 s | `shared` zonder teamkennis geeft een lege lijst |
| `restore(projectId, commit, path)` | `POST /:id/restore` | `BrainStatus` | 30 s | – (een pad in `_gedeeld` zonder teamkennis wordt geweigerd) |
| `repair(projectId)` | `POST /:id/repair` | `BrainStatus` | 30 s | de vlag van dat brein |
| `share(projectId)` | `POST /:id/sync` | `BrainStatus` | 120 s | `remotePersonalStorage` |
| `attachRemote(projectId, url)` | `POST /:id/remote` | `BrainStatus` | 120 s | `remotePersonalStorage` |
| `mergeWithAi(projectId)` | `POST /:id/resolve` | `{ prompt, status }` | 120 s | `remotePersonalStorage` |
| `keepMineApart(projectId)` | `POST /:id/resolve` | `BrainStatus` | 120 s | `remotePersonalStorage` |
| `checkRemote(url, kind)` | `POST /check-remote` | `RemoteCheck` | 60 s | de vlag van `kind` |
| `trustHost(url, fingerprints, kind)` | `POST /trust-host` | niets | 30 s | de vlag van `kind` |
| `confirmHostKey(projectId, fingerprints)` | `POST /:id/host-key` | `confirmed` met toestand, `mismatch` met `offered`, of `not_changed` | 120 s | de vlag van dat brein |
| `author()`, `setAuthor(author)` | `GET`, `PUT /settings` | `{ author }`, niets | 30 s | –; het scherm vraagt om een van beide vlaggen |

Een geweigerde methode gooit `unsupported` (501): "This is not available in this version of Bonzai yet." Een `link_*` bij
`checkRemote` wordt `problem: "link"`. Een onbekende `state` laat het brein weg uit de lijst; een onbekende soort in de
geschiedenis wordt `null`; een onbekend `problem` wordt `unknown`. Is een toestand niet te lezen, dan `invalid_response`.

### 7.5 Hulpmiddelen van de AI

Dit onderwerp heeft geen eigen hulpmiddelen. De AI legt niets vast en leest de geschiedenis niet. `persoonlijk_brein_schrijven` en
`persoonlijk_brein_bewerken` ([my-agent](../my-agent/spec.md)) melden alleen dat er geschreven is (§6.4). De instructie in elke sessie
(`appRules` in `brains/personal.ts`) volgt de vlag:

- Uit: "BonzaiWork legt je wijzigingen na je beurt vast in de lokale geschiedenis van het persoonlijke brein."
- Aan: "BonzaiWork haalt vóór je beurt de nieuwste versie van het persoonlijke brein op en legt je wijzigingen erna vast."
- Altijd: "Voer zelf nooit git uit en schrijf niets in een map `.git`."

De regel die `git` in de shell weigert, en die `.git` en `<state>` sluit, hoort bij [engine-en-toegang](../engine-en-toegang/spec.md).

### 7.6 Gebeurtenissen en interne koppelingen

| Koppeling | Richting | Wat |
|---|---|---|
| `onSessionActivity` | server van OpenWork naar breinen | Begin en einde van een beurt, één keer per beurt, voor de workspace van de sessie |
| `runningSessions(workspaceId)` | breinen naar engine | Welke sessies nu lopen |
| `followSessions(workspaceId)` | breinen naar engine | Zorgt dat de stroom open is vóór het bericht gaat. De engine speelt niets opnieuw af |
| `sessionInfo(sessionId)` | breinen naar engine | Titel en ouder van een sessie |
| `todayAccess.changed(id)` | taken naar breinen | Legt een eigen wijziging vast, nu of bij de stilte |
| `ownChange` | binnen breinen | Hetzelfde voor eigen skills, nieuwe projecten en delen uit My agent. Niet voor voorstellen: `decide` roept zelf `share()` aan (§6.5) |

Er zijn geen gebeurtenissen naar de app: die vraagt opnieuw.

## 8. Achtergrondwerk en tijden

### 8.1 Op de server

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Stilte vóór vastleggen | 15 s | `quietMs` | `brains/server-hooks.ts` |
| Opnieuw kijken als de engine bezig is | 4 × de stilte, dus 1 min | `BUSY_RECHECK_QUIET_PERIODS` | `brains/brain-activity.ts` |
| Vergelijken met de engine, breinen starten en stoppen | elke 10 s | `reconcileEveryMs` | `brains/server-hooks.ts` |
| Respijt voor een aangekondigde beurt | 10 s | `announcedGraceMs` | `brains/server-hooks.ts` |
| Wachten vóór een beurt | 5 s | `prepareTimeoutMs` | `brains/server-hooks.ts` |
| Extra na gewijzigde instructies | 500 ms | vaste waarde in `pull` | `brains/server-hooks.ts` |
| Ophalen op de achtergrond **[VLAG UIT]** | elke 10 min; slaat over als de vorige ronde loopt of een sessie loopt | `fetchEveryMs`, `fetchQuietBrains` | `brains/server-hooks.ts` |
| Wachten op de start | 30 s | `whenStarted` | `brains/server-hooks.ts` |
| Grootste verzoek | 65.536 tekens | `BODY_LIMIT` | `brains/server-hooks.ts` |
| Opnieuw na geen verbinding **[VLAG UIT]** | 30 s, 2, 5, 15 min; daarna steeds 15 min | `DEFAULT_RETRY_DELAYS` | `brains/sync.ts` |
| Pogingen om te versturen **[VLAG UIT]** | 3 | `MAX_PUSH_ATTEMPTS` | `brains/sync.ts` |
| Vingerafdrukken blijven staan **[VLAG UIT]** | 60 s | `HOST_SCAN_KEPT_MS` | `brains/sync.ts` |
| Grootste notitie | 10 MiB | `SIZE_LIMIT` | `brains/sync.ts` |
| Tekst doorzocht op geheimen tot | 1 MiB | `SECRET_SCAN_LIMIT` | `brains/sync.ts` |
| Regels geschiedenis | 30, hoogstens 200 | `history` | `brains/sync.ts` |
| Een opdracht aan git | 60 s, dan `SIGKILL` | `timeoutMs` in `createGit` | `brains/git.ts` |
| Ophalen | 30 s | `fetch` | `brains/sync.ts` |
| Versturen, kijken bij koppelen, apart bewaren | elk 60 s | `push`, `attachRemote`, `keepMineApart` | `brains/sync.ts` |
| Een link testen | 30 s, met zo nodig 25 s voor `ssh -v` | `checkConnection` | `brains/ssh.ts` |
| Vingerafdruk opvragen | `ssh-keyscan -T 10`, hoogstens 20 s; `ssh-keygen` 10 s | `scanHostKeys`, `fingerprintsOf` | `brains/ssh.ts` |
| Een SSH-verbinding opzetten | 15 s | `ConnectTimeout` in `sshArguments` | `brains/ssh.ts` |

Alle timers staan op `unref`: ze houden het proces niet in leven.

### 8.2 In de app

| Wat | Waarde | Naam | Bestand |
|---|---|---|---|
| Lijst van breinen | elke 10 s, 5 s vers | `useBrainList` | `app/backend/queries.ts` |
| Geschiedenis | 10 s vers, geen poll; opnieuw bij aandacht voor het venster | `useBrainHistory` | `app/backend/queries.ts` |
| Aandacht op Voor jou | elke 10 s | `useAttention` | `app/backend/queries.ts` |
| Capabilities | 5 s | vaste waarde | `app/backend/live/index.ts` |
| Beantwoorde kaart verborgen | hoogstens 20 s | `HIDE_MS` | `app/features/home/visible.ts` |
| Wachten op codes van een server | 60 s | `HOST_CHECK_WAIT_MS` | `app/features/brain/host-key.tsx` |
| "Saved in your own files" zichtbaar | 15 min | `RECENT` | `app/features/brain/turn-line.tsx` |
| Open regels in de geschiedenis | 6 | `RECENT` | `app/features/brain/history.tsx` |

## 9. De app

### 9.1 Schermen en onderdelen

| Plaats | Onderdeel | Toont en doet |
|---|---|---|
| `#/brein`, de pagina My agent | `PersonalBrain` in `app/features/brain/personal-page.tsx` | De toestand als chip, de kaart die stopt, de toestandsrijen, de geschiedenis, "Private" met "Own storage", en "Technical details" met "Folder" en (met een koppeling) "Address". De rest van de pagina hoort bij [my-agent](../my-agent/spec.md) |
| Dezelfde pagina | `HistorySection` en `HistoryRow` in `app/features/brain/history.tsx` | De lijst, "Older changes ({n})" en het menu per regel |
| Dezelfde pagina | `PrivateRepoRow` in `personal-page.tsx` | "Own storage": vaste tekst, slot, paneel om te koppelen, of de link met "Disconnect" op slot |
| Dezelfde pagina | `StateRows` in `app/features/brain/brain-tab.tsx` | Bestanden die niet meegaan en meldingen (`notices`). Zonder inhoud geen blok |
| Projectinstellingen, `#/p/<id>/brein` | `OwnHistory` in `app/features/brain/project-history.tsx` | "Your history": alleen losse notities terug |
| Boven het invoerveld van een sessie in My agent | `BrainCards` en `BrainAttentionCard` in `app/features/brain/cards.tsx` | De foutkaart of de conflictkaart, met "Open My agent" |
| Onder de laatste beurt | `BrainTurnLine` in `app/features/brain/turn-line.tsx` | "Saving", "Will be saved when you are online again", "Saved in your own files" **[VLAG UIT]** |
| Voor jou | `BrainCard` en `StorageCard` in `app/features/home/attention-cards.tsx` | De meldingen over opslag. `BrainCard` heeft een titel ("Updating stopped" of de titel van een botsing), een zin en een link, maar `visible.ts` laat kaarten weg van projecten buiten de zijbalk. Voor My agent is zij dus nooit te zien (BG-31), en `useForYouCount` telt haar niet |
| Eerste start | `app/features/onboarding/onboarding.tsx` | De melding bij een kwijtgeraakte lijst (`welcome-lost`) |
| App-instellingen, "My agent" | `BrainsAppSection` in `app/features/brain/brains-section.tsx` | De map openen; naam en e-mail alleen met een vlag aan |
| Paneel om te koppelen, ook bij teamkennis | `BrainLinkField` in `app/features/brain/link-field.tsx` | Het linkveld met test en "Trust server" |
| Kaart bij `host_changed`, ook bij teamkennis | `HostKeyConfirm` in `app/features/brain/host-key.tsx` | Het venster "Trust server {host}?" |

Alle acties gaan door `useBrainAction` in `app/features/brain/actions.ts`: één tegelijk per onderdeel. Een antwoord met toestand
`error`, `offline`, `conflict` of `read_only` telt als mislukt en komt bovenaan de werkplek. Daarna worden `brains`, de
geschiedenis van dat project en de aandacht opnieuw gevraagd. De zin per code komt uit `stoppedSentence` in
`app/features/brain/model.ts` met `app/copy/problems.ts`.

### 9.2 Toestanden per onderdeel

| Onderdeel | Laden | Leeg | Fout | Op slot |
|---|---|---|---|---|
| Pagina My agent | Skelet | Bestaat niet: My agent ontstaat bij de eerste start | Blijft een skelet, zonder melding (BG-12) | Zonder capability `brains`: "These features require a newer version of the app." |
| Geschiedenis | Twee skeletbalken | "No changes yet."; bij een project "No changes in this project’s notes yet." | Lijkt leeg (BG-12) | Alleen-lezen: geen terugzetten, wel "Open the session" |
| "Own storage" | – | "None; everything stays on this computer" | Bovenaan de werkplek; het paneel sluit (BG-16). `sentenceFor` heeft voor de meeste codes geen zin, en dan komt de Nederlandse zin van de server in beeld (BG-36) | "This folder already syncs through a cloud service"; "Disconnect" met de reden |
| Linkveld | Draaiend teken met "Test" | "Paste the link you received from your administrator; …" | Rode zin onder het veld, "Test again" | Neutraal blok met slot bij `no_access`, `key_locked`, `read_only`, `host_changed` |
| Foutkaart | – | Er is geen kaart | De kaart zelf: "Updating stopped" | Bij `host_changed` zonder codes een neutrale vorm of een slot |
| Conflictkaart | – | Er is geen kaart | "The same note was changed on another device", of "Both versions are in the notes" als `merging` waar is | – |
| Kaart op Voor jou | – | Er is geen kaart | Voor My agent wordt `BrainCard` weggelaten (BG-31) | – |
| Melding over opslag | – | Er is geen kaart | `not_saved` rood, niet te sluiten | – |

De chip van My agent: "Updated {when}", "Sharing", "{n} changes not shared yet", "{n} new changes from the team", "No connection",
"Action needed", "Read-only" of "Only on this computer" (`brainStateLabel`). Met de vlag uit alleen de laatste, of "Action needed"
bij een lokale fout. Bij `host_changed` bepaalt `useBrainChip` in `app/features/brain/host-key.tsx` de chip: "Being checked"
zolang de codes worden opgevraagd, en "Waiting for your administrator" als alleen de beheerder verder kan.

De knoppen op de foutkaart (`brainRecovery` en `BrainAttentionCard`):

| Situatie | Knop | Actie | Melding |
|---|---|---|---|
| De oorzaak staat in een notitie | "Ask your agent", Enter | Een sessie "Restore notes" met een vaste opdracht (`askAgentPrompt`) | geen |
| Een geheim, vlag aan | Ook "Retry", als tweede knop | `share` | "Kept in your own storage" |
| `repairable`, vlag aan | "Restore"; ook Enter als er geen "Ask your agent" staat | `repair` | "Restored" |
| Andere fout, vlag aan, behalve `host_unknown` en `host_changed` | "Retry"; ook Enter als er geen "Ask your agent" staat | `share` | "Kept in your own storage", alleen met een koppeling |
| `host_changed` met codes | "Trust server" | Het venster, dan `confirmHostKey` | "Server trusted" |

Enter werkt alleen als de kaart zelf de focus heeft, niet een knop erin, en zonder Cmd, Ctrl of Alt (`cardKeys` in
`app/features/brain/cards.tsx`). "Trust server" heeft geen toets.

De knoppen op de conflictkaart **[VLAG UIT]**:

| Knop | Actie | Melding |
|---|---|---|
| "Ask your agent to combine them", of "Try again with your agent" als `merging` waar is; ook Enter | `mergeWithAi`. Is `prompt` gevuld, dan start `useStartChat` een sessie "Combine versions" | "Merging started" |
| "Keep my version separate" | `keepMineApart` | `keptApart` of `keptApartAll`; die tekst klopt niet (BG-35) |

De kaart noemt de eerste notitie, met ` +n` voor de rest.

**De opdracht van "Ask your agent"** voor My agent, letterlijk (`askAgentPrompt` in `app/copy.ts`). Bij een geheim:

> In '`<pad>`' there is something that looks like a password or key. Bonzai no longer stores my notes in my own storage.
>
> Remove it. Change only what is needed and remove nothing else. Then briefly say what you changed. Bonzai checks the notes again when
> you are done and stores them in my own storage if everything is correct.

Bij meer notities staan de paden als opsomming: "'a.md', 'b.md' and 'c.md'". Bij een andere oorzaak in de notities:

> Bonzai no longer stores my notes in my own storage. Bonzai reports: "`<zin van de server>`"
>
> Restore this in the named notes. Change only what is needed and remove nothing else. Then briefly say what you changed. Bonzai checks
> the notes again when you are done and stores them in my own storage if everything is correct.

De tekst noemt ook zonder eigen opslag "my own storage" (BG-15).

Een sessie met een vaste opdracht start via `useStartChat` in `app/features/brain/start-chat.ts`: sessie maken, erheen gaan,
bericht versturen. Zonder model stopt die stil (BG-11).

### 9.3 Capabilities en de grens

De app vraagt `GET /bonzaiwork/brains/capabilities`. Ontbreekt een van de twee velden, dan gelden beide als uit, en slaat
`limitBrains` ook `pull` over (`verified = false`): een oudere server zou iets kunnen ophalen.

De grens zit op twee plaatsen, zodat ook gegevens in de cache niet blijven staan:
- `limitBrains` in `app/backend/knowledge-backend.ts` weigert de acties (§7.4), voor live en demo.
- `visibleBrainStatus` en `visibleBrainList` in `app/backend/knowledge.ts` maken van een toestand met de vlag uit `local_only`,
  zonder adres, aantallen, botsing, `unshared` en `repairable`. Een lokale fout blijft staan: `remote` is `null` en `state` is
  `error` of `read_only`.

### 9.4 Gegevens in de app

| Sleutel | Wat | Verversen |
|---|---|---|
| `["brains"]` | Lijst en `storage` | Elke 10 s, en na een actie |
| `["brains", <id>, "history"]` en `["brains", <id>, "history", <laag>]` | De geschiedenis | Na een actie, bij aandacht, bij openen; in `BrainTurnLine` als `lastSyncAt` verandert |
| `["brain-author"]` | Naam en e-mail | Alleen met een vlag aan |
| aandacht (`keys.attention`) | De kaarten op Voor jou | Elke 10 s |

Op het apparaat bewaart de app alleen `bonzaiwork.storage-seen.v1`: een lijst met `storage:<bestand>:<code>`. `forgetStorageSeen`
haalt weg wat een geslaagd antwoord niet meer noemt.

### 9.5 Wat de demo naspeelt [DEMO]

`app/backend/demo/brains.ts` zet alles aan. `?remotePersonalStorage=0` en `?teamKnowledge=0` tonen de release.

| Schakelaar | Waarden voor dit onderwerp |
|---|---|
| `?brein=` | `conflict`, `geheim`, `sleutel-eigen` voor My agent; de overige waarden horen bij teamkennis en andere onderwerpen |
| `?opslag=` | `hersteld`, `kwijt`, `delen-opzij`, `voorkeuren-opzij`, `niet-bewaard` |
| Woorden in een geteste link | `geen-toegang`, `veranderd`, `vergrendeld`, `leeg` of `nieuw`; een server die geen GitHub of GitLab is, is onbekend |

De demo doet minder dan de server: terugzetten voegt een regel toe maar wijzigt de notitie niet, samenvoegen is meteen klaar, en
`not_restored`, `not_reverted` en `revert_conflict` komen niet voor.

### 9.6 Gaten in de app

Zie `spec.md` §12. De belangrijkste: "Open My agent" komt verkeerd uit (BG-05), een lokale instellingenfout heeft geen uitweg
(BG-06), zonder naam staat er "BonzaiWork" in plaats van "You" (BG-09), en "Share changes" is gebouwd maar niet te bereiken
(BG-17). Voor jou toont niets over My agent (BG-31), de melding na apart bewaren noemt een bestand dat niet bestaat (BG-35), en
een mislukte koppeling geeft Nederlandse of verkeerde zinnen (BG-36).

## 10. Schakelaars en koppelpunten

| Schakelaar | Standaard | Wat |
|---|---|---|
| `bonzaiworkPersonalRemote`, als `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | uit | De eigen opslag. Uit: geen netwerk voor My agent, en `sync`, `resolve`, `remote`, `host-key`, `check-remote` en `trust-host` weigeren met `feature_disabled` |
| `bonzaiworkTeamKnowledge` | uit | Alleen van belang voor `known_hosts`, de ophaaltimer en de routes die beide soorten bedienen |
| `BONZAIWORK_STATE_DIR` | `~/.bonzaiwork` | De map van de app. `desktop/main.ts` zet haar na `ready` op `<userData>/bonzaiwork` |
| `BONZAIWORK_GIT_DIRECTORY` | leeg | De meegeleverde git; `desktop/main.ts` zet haar op `<resources>/git` als die map bestaat |
| `BONZAIWORK_TEST_QUIET_MS`, `BONZAIWORK_TEST_FILE_REMOTES=1` | leeg | Alleen tests: een kortere stilte, en een repository als bestand |

**De weg van de vlag**: `packages/features/src/registry.ts` (standaard uit, alleen `self_hosted`), dan `resolveReleaseFeatures` in
`hooks/src/release-features.ts`, dan de optie `remotePersonalStorage` van `createBrainsServerHooks`, dan `BrainSyncOptions`.
`desktop/main.ts` zet de variabele altijd op `"false"`. Let op: het pakket zelf heeft `true` als standaard voor beide opties;
alleen de gecombineerde hooks geven de waarde van de release door.

**Hoe de vlag het netwerk dichtzet**: `remoteEnabled` in `BrainSync` is dan onwaar. Elke aanroep van git krijgt `network: false`,
en `createGit` zet `GIT_ALLOW_PROTOCOL=""` en `GIT_NO_LAZY_FETCH=1`. Het adres in het record blijft staan, maar de getter `remote`
geeft `null`.

**Gebruikte hooks van het aanhaakpunt** (`BrainsHost`): `readOnly`, `workspaces`, `onSessionActivity`, `runningSessions`,
`followSessions`, `sessionInfo`, `updateEngineMcp`, `setEngineGlobalContext`, `log`. Komt er een brein bij of gaat er een weg, dan
schrijft `reloadEngineProviders` de regels opnieuw en herbouwt `reloadEngineFolders` de open mappen als er niets loopt. De overige
velden (`port`, `engineConfigDirectory`, `engineRequest`) horen bij andere onderwerpen. Zie
[upstream-fork](../upstream-fork/spec.md).

**Koppelvlak met andere onderwerpen**

| Onderwerp | Koppelvlak |
|---|---|
| [my-agent](../my-agent/spec.md) | `applyTemplate`, `proposals.json`, de hulpmiddelen die melden dat er geschreven is |
| [teamkennis](../teamkennis/plan.md) | Dezelfde klasse, dezelfde lijst, hetzelfde linkveld en venster voor een server |
| [projecten](../projecten/spec.md) | "Project gemaakt", en `10 Projects/<map>/` als filter |
| [taken](../taken/spec.md) | `todayAccess.changed` |
| [dromen](../dromen/spec.md), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) | `ownChange` na een eigen skill, `decide` met `share()` na een voorstel. De skill zelf gaat niet mee |
| [sessies](../sessies/spec.md) | Titel en ouder van een sessie; "Open the session" |
| [onboarding](../onboarding/spec.md) | Registreert My agent en toont `lost` |
| [releaseschakelaars](../releaseschakelaars/spec.md) | Het register en de vaste waarde in de desktop-app |
| [desktop-en-verpakking](../desktop-en-verpakking/plan.md) | `fetch-git.mjs`, meeleveren en ondertekenen van git |

## 11. Ontwerpkeuzes en wat niet gekozen is

| Keuze | Waarom | Niet gekozen, en waarom | Bron |
|---|---|---|---|
| BonzaiWork doet git op vaste momenten; de AI nooit | Een model vergeet stappen of lost een botsing op door bestanden weg te gooien. Een vaste stap is te testen | Hooks die een brein zelf meebrengt: dat is code uit een repository | [sync-is-code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md) |
| Per beurt, na stilte plus 15 s | De stand actueel en botsingen klein houden | Niet vastgelegd | [per-beurt-vastleggen](../../kennisbank/knowledge/besluiten/breinen/per-beurt-vastleggen.md), deels vervangen |
| De server volgt de sessies, niet de app | Zo tellen ook routines, subtaken en een gesloten venster | Een eigen plugin in de engine: die vraagt een wijziging in code van OpenWork | [`project-breinen-plan.md`](../../project-breinen-plan.md) §3.3 |
| De geschiedenis altijd buiten de map | Een `.git` die door een clouddienst gaat, raakt beschadigd; en buiten de map ligt zij buiten bereik van de gewone bewerkhulpmiddelen. Prijs: zij verhuist niet mee met de map | Een `.git` in de map. Alleen bij een clouddienst erbuiten: zulke mappen herkennen op hun pad is te broos | `project-breinen-plan.md` §5.1.1 en §7.4 |
| Uitgedunde git meeleveren, afgeschermd | Geen extra installatie en geen venster van de ontwikkeltools op macOS. De eigen systeeminstelling van die git op Windows zet regeleinden om | Het volledige pakket: 107 tot 152 MB, met delen die BonzaiWork niet gebruikt | [git-meegeleverd](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md), [`project-breinen-fase0.md`](../../project-breinen-fase0.md) |
| Alleen SSH, met wat er al is | De app hoeft geen geheimen te beheren | HTTPS met tokens, of inloggen in de browser | [alleen-ssh](../../kennisbank/knowledge/besluiten/breinen/alleen-ssh.md) |
| Eén regel heen en terug (`personalRefuses`) | Wat niet weg mag, mag ook niet binnenkomen; een binnenkomend bestand kan iets uitvoeren | Niet vastgelegd | Commentaar in `brains/trust.ts` en `brains/messages.ts` |
| `.gitignore` telt niet | Zij weegt zwaarder dan `info/exclude` en kan een geweigerde map terughalen of notities tegenhouden | `--exclude-standard` | Commentaar in `brains/sync.ts` (W2) |
| Geen omzettingen (`NO_CONVERSIONS`) | Op schijf komt precies wat gecontroleerd is | De standaard van git | Commentaar in `brains/sync.ts` (T1) |
| Geen uitgesloten mappen en geen privémap | Er waren nog geen breinen in gebruik. De eigenaar koos dit tegen het advies in | Eén vaste privémap; het houden | [uitgesloten-mappen-weggehaald](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-weggehaald.md) |
| Bijwerken wacht als er iets staat dat niet vast te leggen is | Er mag nooit een half samengevoegde map ontstaan | Wijzigingen opzij zetten en terugzetten: dat kan zo'n map achterlaten | Commentaar in `integrate` |
| Een beschadigde lijst komt uit de laatste goede kopie | Alle breinen verdwenen bij één kapot bestand | Raden uit mappen: dat kan een weggehaalde map aanwijzen | [lijst-van-breinen-herstellen](../../kennisbank/knowledge/besluiten/breinen/lijst-van-breinen-herstellen.md) |
| De gebruiker bevestigt een nieuwe serversleutel zelf | Anders kan hij niet verder | Alleen de beheerder; `~/.ssh/known_hosts` wijzigen | [sleutel-van-de-server-bevestigen](../../kennisbank/knowledge/besluiten/breinen/sleutel-van-de-server-bevestigen.md) |
| Terugzetten zonder bevestiging, per notitie | De eigen geschiedenis is privé | Niet vastgelegd voor My agent. Bij het team is er wel een bevestiging, en is het terugdraaien van een hele wijziging niet gekozen | [terugzetten-per-notitie](../../kennisbank/knowledge/besluiten/breinen/terugzetten-per-notitie.md) |
| In een project alleen losse notities terug | Een beurt kan iets buiten het project geraakt hebben | Een hele beurt vanaf het project | [contract van fase 6](../../to-do/delen-op-verzoek-fase6/contract.md) (A4) |
| Codes, met zinnen in de app | De app beheert haar teksten | De zin van de server tonen | [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) (B1.3) |
| Fouten blijven staan, een korte melding bevestigt alleen | Een korte melding verdwijnt met de oplossing | Een rode korte melding; elke fout bij haar knop | [fouten-op-hun-plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) |
| Naam en e-mail nooit uit git op de computer | Een team ziet de naam blijvend | Een voorstel uit git of een account | [besluiten van fase 7](../../to-do/delen-op-verzoek-fase7/besluiten.md) (C6) |
| Eigen opslag uit in de eerste release | De eigenaar wil eerst een persoonlijke app en delen later opnieuw beoordelen | Niet vastgelegd | [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |

Waarom één geheim ook de andere notities tegenhoudt en waarom grote notities niet doorzocht worden, is niet vastgelegd.

## 12. Verschillen tussen documentatie en code

Waar de bronnen elkaar tegenspreken, staat in `spec.md` §13. Wat een bouwer verder moet weten:

| Bron | Zegt | Code |
|---|---|---|
| `kennisbank/knowledge/architectuur/breinen.md`, `project-breinen-plan.md` §2, `brein-beheer.md` | Ophalen elke 5 minuten | `fetchEveryMs` is 10 minuten |
| `packages/bonzaiwork-brains/README.md` | De soorten `personal` en `project` | `personal` en `shared` |
| README van BonzaiWork, en commentaar bij `personalSkill` in `brains/server-hooks.ts` | Eigen skills staan in de geschiedenis | Nee: `.opencode` wordt geweigerd |
| `frontend-contract.md` §7.5 | `check-remote` en `trust-host` krijgen `{ url }` | De app stuurt ook `kind`; zonder `kind` weigert de server als één vlag uit staat |
| `frontend-contract.md` §7.5 | `unshared` kent twee redenen | De app kent er vier; `BrainSync` geeft er twee, en voor My agent alleen `too_large` |
| `project-breinen-plan.md` §4.3 en §4.5 | "Toch delen", standen per brein, vanzelf samenvoegen, `.gitignore` telt | Bestaat niet meer |
| `brein-beheer.md` | Een nieuwe serversleutel is niet in de app te bevestigen | Route `host-key` en het venster bestaan |
| `release-switch.md` | Mislukt lokaal vastleggen blijft zichtbaar | Niet bij een fout van git zelf |
| Commentaar bij `personalChanged` in `brains/server-hooks.ts` | Een eigen skill staat in de geschiedenis | Nee: alleen wat er verder veranderd was, wordt vastgelegd |
| Commentaar bij `decide` in `brains/server-hooks.ts` | De volgende stilte legt een voorstel vast | Er wordt niets ingepland (§6.5) |
| `mergePrompt` en de titel van een samenvoeging | Een collega of het team | Bij My agent is de ander een eigen apparaat |

## 13. Tests en metingen

**De tests zijn voor deze specificatie niet opnieuw gedraaid.** Wat hier staat, komt uit het lezen van de tests. Enkele fouten zijn wel
met een klein eigen script nagespeeld; zie "Niet getoetst".

Draaien: `pnpm --filter @bonzaiwork/brains test`, `pnpm --filter @bonzaiwork/server-hooks test` en `pnpm --filter @bonzaiwork/app
test`. Eén bestand: `bun test test/sync.test.ts` in `packages/bonzaiwork-brains`, of `pnpm --filter @bonzaiwork/app exec vitest
run <bestand>`. De pipeline draait `sync.test.ts`, `personal.test.ts` en de end-to-end-test ook met `BONZAIWORK_GIT_DIRECTORY` op
de meegeleverde git.

| Bestand | Wat het bewijst voor dit onderwerp |
|---|---|
| `brains-test/sync.test.ts` | Het grootste deel, met echte git tegen een kale repository. Twee apparaten; eigen wijzigingen en die van de AI apart; botsing, apart bewaren en samenvoegen, ook na een herstart; zonder verbinding en opnieuw; geen schrijfrecht; wat meegaat; geheimen; herschreven geschiedenis; hooks draaien niet; terugzetten met een pad in gewone vorm |
| `brains-test/brain-activity.test.ts` | Bij welk brein een sessie hoort, gemiste eindes, lange sessies, een nieuwe sessie tijdens de vraag aan de engine, één verzoek bij tien projecten |
| `brains-test/registry.test.ts` | Schrijven in volgorde, mislukt schrijven, het oude veld `trusted`, `restored`, een tweede start na herstel, `not_saved` |
| `brains-test/plain-fs.test.ts` | Kapot gaat opzij; een leesfout laat het bestand staan |
| `brains-test/todos.test.ts` | Een taak afvinken komt als eigen wijziging in de geschiedenis. Vinkjes op verschillende regels op twee apparaten blijven allebei staan. Dezelfde regel op twee apparaten afgevinkt geeft geen botsing en één vinkje (RG-26); een regel die op één apparaat herschreven is, geeft een botsing |
| `brains-test/remote.test.ts` | Links omzetten en weigeren |
| `brains-test/ssh.test.ts` | Meegeleverde sleutels, de ssh-opdracht per platform, fouten herkennen, en tegen een echte `sshd`: onbekende server, vergrendelde sleutel, andere sleutel |
| `brains-test/units.test.ts` | De scan op geheimen, `personalRefuses` per reden, de afgeschermde git, paden op Windows, de zinnen, de soorten in de geschiedenis |
| `brains-test/personal.test.ts` | Mappen van clouddiensten, een voorkeur terugzetten, een tweede apparaat, loskoppelen geweigerd |
| `brains-test/server-hooks.test.ts` | De routes: vlag uit bevriest een koppeling; naam nooit uit git; een eigen wijziging tijdens een sessie; gemiste gebeurtenissen; de tijdslimiet vóór een beurt; opnieuw beginnen; de codes in `storage`; `trust-host` en `host-key` van begin tot eind |
| `brains-test/team-routes.test.ts` | De geschiedenis van een project met `layer=own` en `layer=shared`, en `mine` zonder e-mailadres |
| `hooks/test/server-hooks.test.ts` | De omgevingsvariabelen van de vlaggen en hun standaard |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | Tegen de echte server en engine: registreren geeft `local_only`, wijzigen vraagt het token van de host, een beurt onder de titel van haar sessie, geen `.git` in de map, git van de AI geweigerd, "Eigen wijzigingen". Draaien: `pnpm --filter @bonzaiwork/brains e2e` |
| `app/features/brain/personal-page.test.tsx` | Het paneel om te koppelen, de link en het adres, de vlag uit met lokale geschiedenis, de foutkaart met "Ask your agent", de melding na "Retry" |
| `app/features/brain/model.test.ts` | Knoppen per toestand, chips, namen van notities, verborgen bestanden, titel per soort, zin per code, de vaste opdracht |
| `app/features/brain/brain-tab.test.tsx` | Het linkveld, "Trust server", een sleutel bevestigen, de eigen geschiedenis alleen per notitie, "Undone", de conflictkaart |
| `app/features/brain/turn-line.test.tsx` | De regel onder de beurt: waar wel, waar niet, nooit een woord voor delen |
| `app/features/brain/host-key.test.ts` | Welk deel van een code in beeld komt |
| `app/features/brain/brains-section.test.tsx` | Lege naam en geen pad in de instellingen |
| `app/components/ui/failure.test.tsx` | Een fout bovenaan de werkplek: met een knop om te herstellen, te sluiten, vervangen door een nieuwere, en blijvend als de pagina wisselt |
| `app/features/home/storage-seen.test.tsx` | Een gesloten melding blijft weg, komt later terug, en een mislukt antwoord vergeet niets |
| `app/backend/live/brains.test.ts` | Elk veld, elke code en `storage` lezen; bevestigen |
| `app/backend/live/index.test.ts` | Zonder geldig antwoord beide capabilities uit; in de persoonlijke stand geen route voor team of eigen opslag |
| `app/backend/knowledge.test.ts`, `app/backend/queries.knowledge.test.tsx` | Een lokale fout blijft zichtbaar; oude gegevens uit de cache niet |
| `app/backend/demo/brains.test.ts`, `app/backend/demo/brains-stored.test.ts` | De schakelaars van de demo |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De verpakte app zet de vlag uit, ook als de omgeving haar aanzet |

**Metingen**

| Script | Wat het meet | Draaien |
|---|---|---|
| `scripts/bonzaiwork/spikes/brains/git-safety.sh` | Hooks en een fsmonitor in de git-map draaien niet met de vaste opties, en wel zonder | `bash scripts/bonzaiwork/spikes/brains/git-safety.sh` |
| `scripts/bonzaiwork/spikes/brains/ssh-matrix.sh` | Wat git en ssh per soort fout zeggen | `bash scripts/bonzaiwork/spikes/brains/ssh-matrix.sh` (Linux en macOS) |

**Niet getoetst**
- Windows, op geen enkel punt. Van macOS is één ronde bekend (G123), met onder meer `host_unknown` waar `host_changed` hoorde.
- Een echte GitHub- of GitLab-server.
- Een hernoemde notitie met een geheim (BG-30), een eigen wijziging tijdens het samenvoegen (BG-34), terugzetten met een geheim elders
  (BG-38) en twee keer ongedaan maken (BG-39). Bij het nakijken zijn deze vier met een klein eigen script nagespeeld; er is geen test
  aan de repository toegevoegd.
- Een bericht uit een project buiten de map van My agent terwijl daar een sessie loopt (BG-33).
- Een fout van git zelf bij het vastleggen (BG-07), en ongedaan maken van een samengevoegde wijziging (RG-08).
- In de app: een mislukte geschiedenis, het paneel na een mislukte koppeling, `config_changed` met de vlag uit, en waar "Open My
  agent" uitkomt.
- Bestaat er geen werkende `sshd` op de computer, dan slaan de tests die hem nodig hebben zichzelf over. Enkele tests slaan
  zichzelf over op een schijf die hoofdletters niet onderscheidt.

## 14. Code-kaart en herleidbaarheid

### 14.1 Waar wat staat

**Server**

| Bestand | Wat |
|---|---|
| `brains/sync.ts` | `BrainSync`: vastleggen, geschiedenis, terugzetten, bijwerken, versturen, botsingen, bewaking |
| `brains/brain-activity.ts` | Bij welk brein een sessie hoort en wanneer het stil is |
| `brains/server-hooks.ts` | Routes, timers, starten en stoppen van breinen, een beurt afronden |
| `brains/registry.ts` | `brains.json`, de auteur en het herstel |
| `brains/plain-fs.ts` | Veilig lezen en schrijven zonder snelkoppelingen te volgen; opzij zetten |
| `brains/git.ts` | De afgeschermde git |
| `brains/ssh.ts` | SSH van het systeem, sleutels van servers, fouten herkennen, een link testen |
| `brains/remote.ts` | Een link omzetten naar SSH |
| `brains/secrets.ts` | De scan op wachtwoorden en sleutels |
| `brains/trust.ts` | `personalRefuses`, de uitsluitingen, `normalPath` |
| `brains/team-history.ts` | De geschiedenis van My agent of van een project, en `mine` |
| `brains/messages.ts` | De zinnen van de server |
| `brains/personal.ts` | `isCloudFolder` en de instructie over git (`appRules`) |
| `brains/template.ts`, `brains/template-files.ts`, `brains/personal-brain-template.ts` | Het sjabloon schrijven waar het ontbreekt |
| `packages/bonzaiwork-brains/templates/personal-brain/` | Het sjabloon zelf; inhoud bij [my-agent](../my-agent/spec.md) |
| `brains/mcp.ts` | De hulpmiddelen; hier alleen `wrote`, dat meldt dat er geschreven is |
| `brains/index.ts` | Wat het pakket naar buiten geeft |
| `policy/index.ts` | `isAuthorEmail`, `PROJECTS_FOLDER`, `SHARED_FOLDER` |
| `policy/shared-layer-messages.ts` | De gedeelde zin voor `host_changed` |
| `hooks/src/release-features.ts` | Van vlag naar optie |
| `hooks/src/server-hooks.ts` | Voegt de hooks samen en geeft de opties door |
| `packages/features/src/registry.ts` | Het register van vlaggen |
| `packaging/helm/openwork-ee/values.schema.json`, `packaging/helm/openwork-ee/values.yaml` | De waarde `bonzaiworkPersonalRemote` voor een eigen installatie van de server: `""` (de standaard, uit), `true` of `false`; wordt `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` |
| `desktop/main.ts` | Zet de vlag uit, en zet de map van de app en de meegeleverde git |

**App**

| Bestand | Wat |
|---|---|
| `app/features/brain/personal-page.tsx` | De pagina My agent; `PrivateRepoRow` |
| `app/features/brain/history.tsx` | De lijst met wijzigingen en het menu |
| `app/features/brain/project-history.tsx` | `OwnHistory`: de eigen geschiedenis van een project |
| `app/features/brain/brain-tab.tsx` | `StateRows`; `BrainTab` hoort bij teamkennis |
| `app/features/brain/link-field.tsx` | Het linkveld |
| `app/features/brain/host-key.tsx` | Een andere sleutel van de server |
| `app/features/brain/cards.tsx` | De foutkaart en de conflictkaart |
| `app/features/brain/problem-line.tsx` | De zin van de server achter "Technical details" |
| `app/features/brain/turn-line.tsx` | De regel onder de laatste beurt |
| `app/features/brain/brain-line.tsx` | De stand van teamkennis op andere tabbladen; niet voor My agent |
| `app/features/brain/brains-section.tsx` | App-instellingen: de map, naam en e-mail |
| `app/features/brain/section.tsx` | De vorm van een blok |
| `app/features/brain/model.ts` | Woorden per toestand, zin per code, namen van notities |
| `app/features/brain/actions.ts` | `useBrainAction` |
| `app/features/brain/start-chat.ts` | Een sessie met een vaste opdracht |
| `app/features/home/attention-cards.tsx`, `app/features/home/storage-seen.ts`, `app/features/home/visible.ts`, `app/features/home/model.ts` | Kaarten op Voor jou, gesloten meldingen, volgorde |
| `app/features/onboarding/onboarding.tsx` | De melding bij `lost` |
| `app/features/settings/project-settings.tsx`, `app/features/settings/app-settings.tsx` | Waar de groepen staan |
| `app/features/chat/chat-view.tsx`, `app/features/chat/project-home.tsx` | Waar de kaarten in een project en een sessie staan |
| `app/components/open-folder-button.tsx`, `app/components/ui/failure.tsx` | De map openen; een fout bovenaan de werkplek |
| `app/backend/types.ts` | De vormen en methoden |
| `app/backend/live/brains.ts`, `app/backend/live/index.ts` | De routes aanroepen; capabilities, aandacht, en `prepare` vóór een bericht |
| `app/backend/knowledge.ts`, `app/backend/knowledge-backend.ts` | De grens bij een uitgezette vlag |
| `app/backend/queries.ts` | Sleutels en verversen |
| `app/backend/demo/brains.ts`, `app/backend/demo/team-layer.ts`, `app/backend/demo/index.ts` | De demo; de eigen geschiedenis; de schakelaars |
| `app/copy.ts`, `app/copy/problems.ts`, `app/copy/server.ts`, `app/copy/team.ts` | De teksten |
| `app/lib/router.ts`, `app/lib/tools.ts`, `app/lib/storage.ts` | Routes, bestanden van de agent zelf, opslag op het apparaat |

**Tests, scripts en documenten**

| Bestand | Wat |
|---|---|
| `brains-test/sync.test.ts`, `brain-activity.test.ts`, `registry.test.ts`, `plain-fs.test.ts`, `remote.test.ts`, `ssh.test.ts`, `units.test.ts`, `personal.test.ts`, `server-hooks.test.ts`, `team-routes.test.ts`, `todos.test.ts` | Zie §13 |
| `brains-test/world.ts`, `brains-test/sshd.ts` | Hulp: twee apparaten met een kale repository; een echte `sshd` |
| `packages/bonzaiwork-brains/e2e/brains.e2e.ts` | De end-to-end-test |
| `hooks/test/server-hooks.test.ts` | De vlaggen |
| De testbestanden van de app uit §13 | Naast de code in `app/` |
| `scripts/bonzaiwork/fetch-git.mjs` | Git ophalen, controleren en uitdunnen, naar `apps/bonzaiwork/resources/git` |
| `apps/bonzaiwork/scripts/package.mjs` | Roept bij het verpakken `fetch-git.mjs` aan, voor deze computer of voor `BONZAIWORK_GIT_TARGET`. Mislukt dat, dan gaat een eerder opgehaalde git voor hetzelfde doel mee, met een waarschuwing; is die er niet, dan stopt de bouw |
| `apps/desktop/electron-builder.bonzaiwork.mjs` | `extraResources` zet `apps/bonzaiwork/resources/git` in de app als `<resources>/git`. Ontbreekt de map, dan slaat het die stap zonder fout over, en gebruikt de app de git uit `PATH` |
| `.github/workflows/bonzaiwork.yml` | De stap "Brains on the git the app ships" haalt git op en draait daarop een deel van de tests van `brains` en de end-to-end-test |
| `scripts/bonzaiwork/spikes/brains/git-safety.sh`, `scripts/bonzaiwork/spikes/brains/ssh-matrix.sh` | De metingen |
| `apps/bonzaiwork/scripts/smoke-packaged.mjs` | De rooktest van de verpakte app |
| `packages/bonzaiwork-brains/package.json`, `packages/bonzaiwork-brains/README.md` | Opdrachten en uitleg per regel |
| `docs/bonzaiwork/brein-beheer.md` | Handleiding voor een beheerder; de uitleg over SSH geldt ook hier |

### 14.2 Van eis naar code en test

Een "–" betekent: geen test gevonden.

| Eisen in `spec.md` | Code | Tests |
|---|---|---|
| FR-001 tot en met FR-007 | `register`, `unregister` in `brains/server-hooks.ts`; `initLocal` in `brains/sync.ts`; `applyTemplate` | `server-hooks.test.ts`, `personal.test.ts`, `brains.e2e.ts`; FR-004 – |
| FR-008 tot en met FR-011 | `beginAgainWhenGone` | `server-hooks.test.ts`; FR-010 – |
| FR-012 tot en met FR-018 | `createBrainActivity`, `finish`, `reconcile` | `brain-activity.test.ts`, `server-hooks.test.ts` |
| FR-019 tot en met FR-023 | `rootChat`, `finish`, `finishTurn`, `commit` | `server-hooks.test.ts`, `personal.test.ts`, `brains.e2e.ts`; FR-019 en FR-020 – |
| FR-024 | `appRules`; `LOCAL_ENGINE_POLICIES` | `personal.test.ts`, `brains.e2e.ts` |
| FR-025 tot en met FR-029 | `prepareTurn`, `commitOwn`, `recordOwn`, `ownChange`, `decide`, `todayAccess.changed` | `sync.test.ts`, `server-hooks.test.ts`, `todos.test.ts`, `brains.e2e.ts`; FR-029, en eigen werk naast een lopende sessie of bij een engine die te laat antwoordt – |
| FR-030 | `author` in `brains/server-hooks.ts`; `BrainRegistry.setAuthor` | `server-hooks.test.ts` |
| FR-031 tot en met FR-040 | `personalRefuses`, `PERSONAL_LOCAL_EXCLUDES`, `stage`, `keepRefusedOut`, `untrackedFiles` | `units.test.ts`, `sync.test.ts` |
| FR-041 | Er is geen code: de functie is weg | – |
| FR-042, FR-043 | `keepRefusedOut`, `NO_CONVERSIONS`, `writeAttributes` | `sync.test.ts` |
| FR-044 tot en met FR-051 | `scanForSecrets`, `stage`, `commit` | `units.test.ts`, `sync.test.ts`; FR-048, en FR-044 bij hernoemen – |
| FR-052 | `restoreFile`, `revertCommit` | – |
| FR-053 tot en met FR-056 | `history`, `withMine`, `brainHistory`; `HistorySection` | `team-routes.test.ts`, `server-hooks.test.ts`, `brain-tab.test.tsx`; aantallen in beeld – |
| FR-057 tot en met FR-059 | `historyKind`; `entryTitle`, `noteTitle`, `entryNoteFiles` | `units.test.ts`, `model.test.ts` |
| FR-060 tot en met FR-063 | `HistorySection`, `HistoryRow`, `useBrainHistory` | `brain-tab.test.tsx`; FR-060 en FR-061 – |
| FR-064 tot en met FR-074 | `restoreFile`, `revertCommit`; `HistoryRow`, `useBrainAction` | `sync.test.ts`, `personal.test.ts`, `brain-tab.test.tsx`; FR-069 – |
| FR-075 tot en met FR-080 | `brainHistory`, `history(30, "10 Projects/<map>/")`; `OwnHistory`, `project-settings.tsx` | `team-routes.test.ts`, `brain-tab.test.tsx`; FR-076 en FR-080 – |
| FR-081 tot en met FR-085 | `guard`, `repair`, `open` | `sync.test.ts`; FR-084 – |
| FR-086 tot en met FR-092 | `BrainAttentionCard`, `BrainCards`, `BrainCard`, `visible.ts`, `stoppedSentence`, `brainRecovery`, `askAgentPrompt` | `model.test.ts`, `personal-page.test.tsx`, `brain-tab.test.tsx`; FR-087, en Enter op de foutkaart (FR-090, FR-092) – |
| FR-093 | `visibleBrainStatus`, `visibleAttentionItems` | `knowledge.test.ts`, `personal-page.test.tsx` |
| FR-094, FR-095 | `useBrainAction`, `app/components/ui/failure.tsx` | `personal-page.test.tsx`, `failure.test.tsx`; FR-095 – |
| FR-096 tot en met FR-101 | `BrainRegistry`, `readKeptJson`, `putAside` | `registry.test.ts`, `plain-fs.test.ts`, `server-hooks.test.ts` |
| FR-102 tot en met FR-105 | `StorageCard`, `storage-seen.ts`, `onboarding.tsx` | `storage-seen.test.tsx`, `live/brains.test.ts`, `demo/brains.test.ts`; FR-104 – |
| FR-106 tot en met FR-112 | `resolveReleaseFeatures`, `desktop/main.ts`, `remoteEnabled`, `createGit`, `limitBrains`, `PrivateRepoRow` | `hooks/test/server-hooks.test.ts`, `server-hooks.test.ts`, `smoke-packaged.mjs`, `live/index.test.ts`, `personal-page.test.tsx` |
| FR-113 tot en met FR-117 | `PrivateRepoRow`, `BrainLinkField`, `parseRemote`, `sshArguments`, `checkConnection` | `personal-page.test.tsx`, `brain-tab.test.tsx`, `remote.test.ts`, `ssh.test.ts` |
| FR-118 tot en met FR-120 | `attachRemote`, `isCloudFolder`, `parseRemote` | `sync.test.ts`, `personal.test.ts` |
| FR-121, FR-122 | `PrivateRepoRow`, `linkOf` | `personal-page.test.tsx`, `model.test.ts`; FR-121 – |
| FR-123 tot en met FR-129 | `ensureKnownHosts`, `trustHost`, `confirmChangedHost`, `confirmHost`, `hostKeysNow`; `HostKeyConfirm`, `useHostChange` | `ssh.test.ts`, `server-hooks.test.ts`, `sync.test.ts`, `brain-tab.test.tsx`, `host-key.test.ts` |
| FR-130 tot en met FR-139 | `pull`, `prepareTurn`, `fetchOnly`, `integrate`, `push`, `scheduleRetry`, `fetchQuietBrains`, `keepOutside` | `sync.test.ts`, `server-hooks.test.ts` |
| FR-140, FR-141 | `BrainTurnLine` | `turn-line.test.tsx` |
| FR-142 tot en met FR-149 | `integrate`, `startAiMerge`, `finishMerge`, `keepMineApart`, `keepCopies`; `BrainAttentionCard`, `useMergeWithAi` | `sync.test.ts`, `brain-tab.test.tsx` |
| FR-150 tot en met FR-154 | `incomingAllowed`, `refusedIncoming`, `tooLargeIncoming`, `landsOnUnshared` | `sync.test.ts` |
| FR-155 tot en met FR-157 | `BrainsAppSection`, `authorProblems`, `isAuthorEmail`; `settings` | `brains-section.test.tsx`, `model.test.ts`, `server-hooks.test.ts` |
| FR-158 | `stoppedSentence`, `app/copy/problems.ts` | `model.test.ts` |

## 15. Herbouwen: volgorde, afhankelijkheden en valkuilen

### 15.1 Wat er eerst moet zijn

1. [upstream-fork](../upstream-fork/spec.md): het aanhaakpunt met routes, sessies en log.
2. [engine-en-toegang](../engine-en-toegang/spec.md): de engine meldt begin en einde van een beurt, en weigert git en `.git` voor de AI.
3. [releaseschakelaars](../releaseschakelaars/spec.md): het register, voordat er iets over de eigen opslag gebouwd wordt.
4. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): de map van de app en de meegeleverde git. Ontwikkelen kan met de git
   van de computer.
5. [my-agent](../my-agent/spec.md): de map, het sjabloon en de pagina.

### 15.2 Bouwvolgorde

1. `git.ts`, met de meting `git-safety.sh` als eerste toets. Alles daarna leunt hierop.
2. `trust.ts` (`personalRefuses`, `normalPath`) en `secrets.ts`, met hun unittests.
3. `plain-fs.ts` en `registry.ts`.
4. `BrainSync` lokaal: `initLocal`, `guard`, `stage`, `commit`, `history`, `repair`.
5. `brain-activity.ts` en `finish`. Pas daarna `register`, `status` en `history` als route.
6. `restoreFile` en `revertCommit`.
7. De app: lijst, geschiedenis, kaart, meldingen over opslag. Hiermee is de eerste release compleet.
8. Achter de vlag: `remote.ts`, `ssh.ts`, `check-remote` en `trust-host`.
9. `incomingAllowed`, vóór er iets samengevoegd wordt. Dan `fetch`, `integrate` en `push`, dan `attachRemote`.
10. Botsingen, `host-key`, en de schermen erbij.

### 15.3 Valkuilen uit de eerste bouw

- **De engine speelt gebeurtenissen niet opnieuw af.** Open de stroom vóór het bericht, en vergelijk elke 10 seconden. Zonder dat
  raakt een beurt in een net gemaakt project kwijt.
- **Een gemiste gebeurtenis mag het brein niet voor altijd bezig houden.** Vraag de engine altijd na de stilte.
- **`.gitignore` weegt zwaarder dan `info/exclude`.** Zoek nieuwe bestanden met alleen het eigen bestand.
- **Paden zijn geen patronen.** Een naam die met `:` begint, betekent voor git iets anders. Geef paden als lijst en met
  `--literal-pathspecs`.
- **Een mapnaam heeft veel schrijfwijzen**: hoofdletters, volle breedte, onzichtbare tekens, een punt aan het eind, `OPENCO~1`.
  Vergelijk via één functie.
- **De eindstand controleren is niet genoeg.** Iemand kan een bestand toevoegen en in de volgende commit weghalen. Loop elke
  commit na, tegen elke ouder.
- **Opzij zetten en terugzetten (`stash` en `pop`) laat een half samengevoegde map achter** die toch bijgewerkt heet. Wacht liever.
- **Een rebase raakt ook bestanden die inmiddels buiten de geschiedenis staan.** Stel ze veilig, en zet ze ook terug als het mislukt.
- **Een `.gitattributes` van buiten kan inhoud omzetten na de controle.** Zet omzettingen uit, en bewaak die regel.
- **Een vergrendelde sleutel ziet eruit als geen toegang.** Alleen `ssh -v` laat het verschil zien.
- **Windows brengt met git een eigen `ssh.exe` mee** die de sleutels van de gebruiker niet kent. Haal hem uit het pakket.
- **Eén kapot JSON-bestand liet alle breinen verdwijnen.** Schrijf eerst een tijdelijk bestand, houd een goede kopie, en
  overschrijf een onleesbaar bestand nooit.
- **Git maakt van een nieuw en een verdwenen bestand één hernoeming.** Wie alleen toegevoegd en gewijzigd nakijkt, mist die (BG-30). Zet
  het herkennen van hernoemen uit bij elke controle.
- **Leg tijdens een samenvoeging niets vast buiten `finishMerge` om.** Elke andere vastlegging sluit de samenvoeging af met de markeringen
  erin (BG-34).
- **Lees altijd of eigen werk echt vastlag** voordat je iets terugzet; anders verdwijnt tekst (BG-38).
- **Patronen voor sleutels weigeren al snel gewone namen.** Houd de grenzen uit §6.4 aan, en test ook met namen als `task-proj-planning`.
- **Rondes voor ophalen stapelden zich op** (G123). Sla een ronde over zolang de vorige loopt.
- **Een mislukte verzending is geen fout maar een toestand.** Controleer in de app het antwoord voordat er "gelukt" staat.

### 15.4 Wat de tests als aanvaller bewaken

In `brains-test/sync.test.ts` speelt een tweede apparaat de aanvaller. Neem deze gevallen over, ook als de code anders wordt:

| Geval | Wat het probeert |
|---|---|
| M1 | 28 paden die niet mogen binnenkomen: instellingen, plugins, agents, skills en scripts in vele schrijfwijzen, en mappen die op het apparaat blijven. Daarnaast een snelkoppeling en een verwijzing naar een andere repository |
| W1 | Toevoegen en weghalen in elke volgorde, wisselen van soort, hernoemen, een zijtak, een herschreven geschiedenis, en één fout bestand tussen duizend commits |
| Z1 | Een samenvoeging met meer dan twee ouders, en een tweede begin van de geschiedenis |
| R1, R2 | "Keep my version separate" als weg naar binnen; iets dat in de volgende vastlegging weer weg is |
| T1 | Een `.gitattributes` op elke diepte en in elke schrijfwijze |
| W2 | Een `.gitignore` die kopieën terughaalt of alle notities negeert |
| F2 tot en met F5, Z2 | Lokale bestanden buiten de geschiedenis overschrijven, een te grote tussenversie, een pad dat niet in gewone vorm staat |

`brains-test/units.test.ts` bewaakt dat de omgeving en de git-instellingen van de gebruiker niet meetellen.

### 15.5 Wat je niet moet overnemen

- `attention` in `app/features/brain/actions.ts`: wordt nergens gebruikt.
- De tak voor My agent in `BrainOverview` (`app/features/brain/brain-tab.tsx`) met "Update now", "Share changes" en "Last shared":
  niet te openen (BG-17).
- De link `#/p/<id>/brein` voor My agent: laat "Open My agent" naar `#/brein` gaan (BG-05, OV-06).
- Woorden over een team of collega in de zinnen en de opdracht voor My agent (BG-20, OV-10).
- `true` als standaard voor `remotePersonalStorage` in het pakket: een standaard die uit staat, is veiliger als iemand de optie
  vergeet. Dit is een advies van deze specificatie **[VOORSTEL]**.
- Het veld `conflictBy` en `defaultBranch` als de app ze niet leest.
- Het deel van `keepCopies` voor te grote eigen bestanden is volgens G61 niet meer bereikbaar; dat is hier niet nagegaan.

## 16. Open werk

**Vóór de eerste release te beslissen**

| Werk | Vraag in `spec.md` |
|---|---|
| Een uitweg bij gewijzigde instellingen van de geschiedenis | OV-01, BG-06 |
| "Open My agent" naar de goede pagina | OV-06, BG-05 |
| "You" en "Open the session" zonder ingestelde naam | OV-08, BG-09 |
| Een fout van git zelf zichtbaar maken | OV-07, BG-07 |
| Zeggen wat wel en niet in de geschiedenis komt | OV-03, OV-04; BG-01, BG-02, BG-08 |
| Waarschuwen als terugzetten een notitie weghaalt | OV-05, BG-04 |
| Een hernoemde notitie doorzoeken op geheimen | Fout, geen vraag: BG-30 |
| Niets terugzetten als eigen werk niet vast te leggen is | Fout, geen vraag: BG-38 |
| My agent niet vastleggen onder een lopende sessie vandaan | Fout, geen vraag: BG-33 |
| Een gestopte My agent op Voor jou tonen, of niet | OV-06, BG-31 |
| Eigen werk apart houden naast een lopende sessie | BG-32 |

**Voordat de vlag aan kan**

| Werk | Vraag in `spec.md` |
|---|---|
| Een tweede apparaat laten aansluiten | OV-09, BG-13 |
| Loskoppelen of wisselen | OV-02, BG-14 |
| Eigen woorden voor My agent | OV-10, BG-20 |
| Handmatig versturen bereikbaar maken, en de fouten in het paneel en bij "Retry" | BG-16, BG-17, BG-18, BG-19 |
| Geen markeringen vastleggen tijdens een samenvoeging | Fout, geen vraag: BG-34 |
| De melding na apart bewaren, en eigen zinnen bij een mislukte koppeling | BG-35, BG-36 |
| Meten met echte servers, op macOS en op Windows | SC-10, SC-11, BG-25, BG-26 |

**Kleiner**: de foutstaten van lijst en geschiedenis (BG-12), knoppen zonder model (BG-11), de naam van de takenlijst (BG-10), de
vaste opdracht zonder eigen opslag (BG-15), een weggeraakte `brains.json` (BG-37), twee keer ongedaan maken (BG-39), en de
documenten uit §12 bijwerken.
