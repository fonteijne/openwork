# @bonzaiwork/brains

Project-breinen: git-repo's die BonzaiWork vóór een beurt bijwerkt en erna deelt. Ontwerp in
[`docs/bonzaiwork/project-breinen-plan.md`](../../docs/bonzaiwork/project-breinen-plan.md), metingen in
[`project-breinen-fase0.md`](../../docs/bonzaiwork/project-breinen-fase0.md).

| Bestand | Wat |
|---|---|
| `src/git.ts` | Elke git-aanroep: opgebouwde omgeving, geen config van de gebruiker, `-c`-opties vóór de repo-config (geen hooks, fsmonitor, signing, LFS), alleen SSH (`file://` alleen in tests). Gebruikt de meegeleverde dugite-native-git als `gitDirectory` is gezet, anders git van het `PATH` |
| `src/remote.ts` | Browserlinks en `git@`/`ssh://` naar de SSH-vorm |
| `src/ssh.ts` | Systeem-ssh met `BatchMode`, meegeleverde host-sleutels van GitHub en GitLab, vingerafdruk van een onbekende host, foutherkenning, "Verbinding testen" (herkent een vergrendelde sleutel) |
| `src/messages.ts` | Nederlandse meldingen voor `BrainStatus.error` |
| `src/secrets.ts` | Geheimenscan vóór elke commit |
| `src/trust.ts` | Wat code kan draaien (plugins, agents, `opencode.json`, commando's met shell, `_tools/`) en de sparse-checkout-regels die het buiten de map houden; `TrustLayout` `"harness"` voor een teamrepo, waar `agents/` en `commands/` in de root staan |
| `src/okf.ts` | OKF v0.2 vóór elke commit: conformiteit, `generated` (AI en mens apart), `index.md` per map, `log.md`, `references/` onveranderlijk; "Klopt" (`verified`) en de vertrouwenstrede voor de UI |
| `src/icm.ts` | Structuurcontrole van stapcontracten in `workflows/`; waarschuwingen voor een lange `AGENTS.md` en kennis die naar werkwijzen linkt |
| `src/template.ts`, `templates/project-brain/` | Een nieuw gedeeld projectbrein: het PARACODE-sjabloon, bestand voor bestand (ook `.gitkeep`, `.gitignore`, `.gitlab-ci.yml` en het Python-controlescript, die de eerste commit expliciet meeneemt). `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0` geeft het oude teamsjabloon. Zie "Projectbrein-sjabloon" hieronder |
| `src/template.ts`, `templates/personal-brain/` | Een nieuw persoonlijk brein (de hoofdagent, "Mijn agent"): het sjabloon uit fonteijne/bonzaiwork-brain, bestand voor bestand. `BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0` (of `BONZAIWORK_HARNESS=0`) geeft het oude persoonlijke sjabloon. Zie "Persoonlijk-brein-sjabloon" hieronder |
| `src/template.ts`, `templates/` | De oude sjablonen (persoonlijk en team), zonder skills of commando's: die komen sinds P1 uit `@bonzaiwork/harness`. `src/template-files.ts` wordt gegenereerd met `bun scripts/template-manifest.ts` |
| `src/harness.ts` | De BonzaiWork-onderdelen (`@bonzaiwork/harness`: PARACODE-commando's, skill `brein-mensen`, agent "Agent") en de eigen skills en commando's van Mijn agent samengesteld voor de config-map van de engine (eigen wint van meegeleverd), bij elke start naar `<state>/harness/<versie>/` geschreven; `withSoul` geeft de agent `SOUL.md` als prompt. Tussen meegeleverd en eigen zit de teamrepo (`TeamHarness`, `readTeamHarness` leest `harness.json`, `repoItems` wat is uitgecheckt); kopieën in een projectbrein (`outdatedCopies`, `updateItems`, `removeItems`, `itemVersions`, `providedBy`) worden herkend aan de stempel `harness: <naam>@<versie>` of een vingerafdruk uit de bundel of de teamrepo. Daarnaast de verouderd-kaart: `outdatedTemplateFiles`/`outdatedItems` vergelijken de bestuurde sjabloonbestanden van een brein met `template-versions.json` (per bestand: gelijk aan een oudere versie, door het team veranderd sinds de inrichtversie, of nieuw), `updateTemplateFiles` schrijft de versie uit de app, `unifiedDiff` maakt "Verschillen bekijken". `BONZAIWORK_HARNESS=0` zet het uit (en daarmee ook het oude persoonlijke sjabloon) |
| `src/template-items.ts`, `src/template-versions.json` | Welke sjabloonbestanden BonzaiWork bestuurt (`isTemplateItem`: `AGENTS.md`, `ARCHITECTURE.md`, `CLAUDE.md`, `HARNESS/**`, `_system/Registry.md`, `_system/templates/*`; nooit `SOUL.md`/`USER.md`) en per sjabloon elke opgehaalde commit met pull-datum en vingerafdruk per bestand. `template:pull` schrijft het bij; `-- --record` fingerprint de kopie opnieuw zonder op te halen |
| `src/paracode.ts` | TypeScript-port van de kern van `HARNESS/harness/validate.py`: het schema uit `_system/Registry.md` (verplichte velden, typen, enums, datums, mappen per type), per gewijzigde notitie vóór een commit; waarschuwingen in `BrainStatus.warnings`, nooit een blokkade. Python is niet nodig |
| `src/personal.ts`, `src/mcp.ts` | Het persoonlijke brein: cloudmappen, de globale instructies (app-regels + `AGENTS.md` + `_meta/voorkeuren.md` + `SOUL.md` + `USER.md`, max. 32 KiB), veilige paden, en de lokale MCP-server `breinen` met `persoonlijk_brein_lezen/zoeken/schrijven/bewerken`, `voorkeur_voorstellen`, `identiteit_voorstellen` en `dromen_chats_lezen` |
| `src/dream.ts` | De nachtelijke droom: de routine "Agent: dromen", de chats sinds de vorige droom lezen, en hoe ver hij las (`dreams.json`). Zie "Dromen" hieronder |
| `src/registry.ts`, `src/server-hooks.ts` | `brains.json` (met `harness.repo`: de teamrepo; `harness.migratedAt`, `previousPersonal` en `carriedAt`: de overstap van het oude persoonlijke brein naar een project en de verhuizing van taken en inbox, PR D; en `dismissed` per brein), de routes `/bonzaiwork/brains/*` en `/bonzaiwork/harness*` (de teamrepo: koppelen, loskoppelen, toestaan, bijwerken; elke 10 minuten ook zelf), de `Stop`-hook en de engine-policies |
| `src/sync.ts` | `BrainSync`: clone, bijwerken, vastleggen per beurt, delen met retry, offline, alleen-lezen, conflict met "Bewaar mijn versie apart", controles van plan §7.4 |

Tests (`bun test`, en `pnpm e2e` tegen de echte server en engine) draaien echte git tegen een bare repo als server, met twee gebruikers. De SSH-tests
tegen een echte `sshd` worden overgeslagen als `sshd` hier niet kan starten.

## Projectbrein-sjabloon

Een nieuw gedeeld projectbrein ("Inrichten" in een lege repository, of "Deel als nieuw brein") begint met
het PARACODE-sjabloon uit [fonteijne/project-brain-template](https://github.com/fonteijne/project-brain-template).
Die repository is privé en wordt hier alleen gelezen: de app haalt hem niet op, en een brein werkt nooit bij
vanuit het sjabloon. Een kopie staat in `templates/project-brain/` en gaat als tekst mee in de build;
`src/project-brain-template.ts` zegt van welke commit. De eerste commit van een brein noemt die commit
(`Sjabloon: project-brain-template@<commit>`).

Het sjabloon bijwerken, op een machine waarvan git de privérepository kan lezen:

```bash
pnpm --filter @bonzaiwork/brains template:pull
```

Met `-- --ref <branch|tag|commit>` haal je een andere stand op. Het script (`scripts/pull-brain-template.ts`)
vervangt `templates/project-brain/` door de bestanden van die commit, legt de commit vast, maakt
`src/template-files.ts` opnieuw en zet de commit met een vingerafdruk per bestuurd bestand in
`src/template-versions.json` (dat is wat de verouderd-kaart in een bestaand brein vergelijkt; met
`-- --record` alleen die stap, zonder ophalen). Alleen rommel van een bestandsbeheerder (`.DS_Store`,
`Thumbs.db`) blijft weg. Lees de diff na voor je commit: deze repository is openbaar, en alles uit het sjabloon
gaat mee in de app. Hetzelfde geldt voor `template:pull:personal` hieronder.

Bestaande bestanden blijven staan; een eigen `AGENTS.md` krijgt de router van het sjabloon eronder.
Het sjabloon heeft geen `knowledge/`: de OKF-controles en de OKF-onderdelen van de app (Klopt, de
nieuwsroutine, het wekelijks onderhoud, "Brein inrichten") doen in zo'n brein niets of passen er nog niet bij.

## Persoonlijk-brein-sjabloon

Een nieuw persoonlijk brein, het brein van de hoofdagent ("Maak je agent" op de pagina Agent), begint met het
sjabloon uit
[fonteijne/bonzaiwork-brain](https://github.com/fonteijne/bonzaiwork-brain): `AGENTS.md` als router,
`SOUL.md` (wie de agent is), `USER.md` (wie de gebruiker is), `_system/Registry.md`, `HARNESS/` en de mappen
`00 Inbox/` tot `31 People/`. Projectbreinen gebruiken dit sjabloon niet. Net als bij het projectbrein-sjabloon is
de repository privé en wordt hij hier alleen gelezen: een kopie staat in `templates/personal-brain/`,
`src/personal-brain-template.ts` zegt van welke commit, en de app haalt niets op en werkt een brein nooit bij
vanuit het sjabloon. Bijwerken:

```bash
pnpm --filter @bonzaiwork/brains template:pull:personal
```

Wat de app ermee doet:

- In elke chat, in elk project (ook in een projectbrein), gaan `AGENTS.md`, `_meta/voorkeuren.md`, `SOUL.md` en
  `USER.md` van het persoonlijke brein mee, in die volgorde en samen hooguit 32 KiB; wat groeit staat achteraan en
  wordt als eerste ingekort. Erboven staat dat paden daarin paden in het persoonlijke brein zijn (buiten
  "Mijn agent" via de `persoonlijk_brein_*`-tools). Alle vier zijn instructiebestanden: de AI past ze niet zelf
  aan (de brein-tools weigeren, de app-regels zeggen het); de gebruiker wel. Wijzigingen in `SOUL.md` en
  `USER.md` stelt de AI voor met `identiteit_voorstellen`, elke nacht via de droom (zie "Dromen").
- Het sjabloon heeft geen `_meta/voorkeuren.md`; dat bestand komt er bij de eerste geaccepteerde voorkeur.
  De HARNESS-controle (`validate.py`) kijkt alleen in de inhoudsmappen van het Registry en stoort zich niet aan
  `_meta/` of `taken.md`.
- De geschiedenis van een persoonlijk brein bevat alleen Markdown: het controlescript en de `.gitkeep`-bestanden
  staan in de map, niet in de geschiedenis.
- Geen `knowledge/`: de OKF-onderdelen (Klopt, de kennislijst op de pagina Agent, die "Nog geen kennis
  vastgelegd" blijft zeggen) doen in zo'n brein niets.
- `BONZAIWORK_HARNESS=0` is de oude opzet als geheel en geeft dus ook het oude persoonlijke sjabloon.
- Eigen skills en commando's in `.opencode/skills/` en `.opencode/commands/` tellen in elk project mee en gaan als
  tekstbestanden (ook scripts) mee in de geschiedenis; de rest van de geschiedenis blijft Markdown.
- Bestaande persoonlijke breinen veranderen niet.

## Dromen

Elke nacht kijkt de agent terug op de chats van de dag en stelt voor wat er in `USER.md` (wie de gebruiker is)
en `SOUL.md` (wie de agent is) bij moet (besluit S4). `src/dream.ts`:

- **Uit tot de gebruiker het aanzet** (T10). De schakelaar "Je agent droomt 's nachts" staat in Instellingen →
  Agent → Dromen (`apps/bonzaiwork/src/features/brain/dreaming-settings.tsx`), met wat de droom doet. De server
  bewaart hem in `dreams.json` (`enabled`, standaard `false`), dus hij overleeft een herstart en heeft geen
  release nodig. `GET /bonzaiwork/brains/dreaming` (client) geeft `{ enabled, killed, available, personal,
  coveredUntil, routine }`; `PUT` met `{ enabled }` (host-token, niet op een alleen-lezen apparaat) bewaart de
  schakelaar en brengt de routine meteen in orde. Uit: geen routine, het hulpmiddel weigert en geen vraag wordt
  beantwoord, net als bij `BONZAIWORK_DREAMING=0`.

- **Een routine die BonzaiWork zelf bijhoudt**, `brein.dromen` ("Agent: dromen"), in het project van het
  persoonlijke brein, zolang dromen aan staat: elke dag om 03:00 in de tijdzone van de laptop, met `gpt-6-luna`.
  Tijd, model en pauzeren zijn van de gebruiker (pagina Routines); een routine die de gebruiker verwijdert, komt
  terug zolang de schakelaar aan staat. Zonder
  persoonlijk brein is er geen routine. De brains-hooks krijgen de routines van de gecombineerde hooks
  (`@bonzaiwork/server-hooks`) en maken de routine pas als de routines van schijf geladen zijn (`started()`):
  anders zou de eerste opslag de eigen routines van de gebruiker overschrijven.
- **Een gemiste nacht wordt ingehaald.** Gewone routines halen niets in (R1). Een droom dekt "sinds de vorige",
  dus een late droom mist niets en een overgeslagen droom zou op een laptop die 's nachts dicht is nooit komen:
  staat de laatste run op "overgeslagen, app dicht", dan draait hij één keer, twee minuten na de start.
- **`dromen_chats_lezen`** geeft de woorden van elke chat sinds de vorige droom, in alle projecten op deze
  laptop, oudste eerst en hooguit 48 KB: wat de gebruiker typte (zonder de verborgen bijlagecontext) en wat de
  AI antwoordde (geen redenering, geen hulpmiddelen). Subtaken en de chats van BonzaiWork's eigen rondes (de
  namen van de systeemroutines) blijven weg. Past niet alles, dan leest de volgende droom verder waar deze
  ophield. De eerste droom kijkt één dag terug.
- **Alleen in de droom.** Het hulpmiddel weigert als er geen droom loopt. De engine vraagt in elke chat eerst
  toestemming (`ask` op `breinen_dromen_chats_lezen`); alleen de vraag in de chat van de lopende droom
  beantwoordt de server zelf.
- **Wat gelezen is, telt pas als de droom goed afloopt.** De server onthoudt tot waar de droom las en zet dat
  in `dreams.json` zodra zijn chat met succes eindigt. Mislukt hij, dan leest de volgende dezelfde chats.
- **`identiteit_voorstellen`** maakt een kaart, net als `voorkeur_voorstellen`: een passage vervangen (`oud`,
  die precies één keer in het bestand moet staan) of tekst onderaan toevoegen. Hetzelfde voorstel twee keer is
  één kaart. Geaccepteerd (eventueel aangepast) schrijft de server het bestand, legt het vast in de
  geschiedenis en zet de instructies opnieuw; staat de passage er dan niet meer precies zo, dan vervalt de
  kaart (409 `proposal_stale`) en blijft het bestand zoals de gebruiker het liet. Bestaat het bestand nog niet
  (een agent van vóór S3), dan begint het met het voorstel.
- `BONZAIWORK_DREAMING=0` haalt de routine weg en laat het hulpmiddel weigeren, wat de schakelaar ook zegt; de
  schakelaar toont dan een slot en `PUT` met `enabled: true` geeft 409 `dreaming_killed`.

## Windows

Niets hiervan is op Windows getest. Wat daar anders loopt, de handmatige test en de regels voor code met
een `win32`-tak of paden staan in [`docs/bonzaiwork/windows.md`](../../docs/bonzaiwork/windows.md).
