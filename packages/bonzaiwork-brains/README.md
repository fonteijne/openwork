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
| `src/trust.ts` | Wat code kan draaien (plugins, agents, `opencode.json`, commando's met shell, `_tools/`) en de sparse-checkout-regels die het buiten de map houden |
| `src/okf.ts` | OKF v0.2 vóór elke commit: conformiteit, `generated` (AI en mens apart), `index.md` per map, `log.md`, `references/` onveranderlijk; "Klopt" (`verified`) en de vertrouwenstrede voor de UI |
| `src/icm.ts` | Structuurcontrole van stapcontracten in `workflows/`; waarschuwingen voor een lange `AGENTS.md` en kennis die naar werkwijzen linkt |
| `src/template.ts`, `templates/project-brain/` | Een nieuw gedeeld projectbrein: het PARACODE-sjabloon, bestand voor bestand (ook `.gitkeep`, `.gitignore`, `.gitlab-ci.yml` en het Python-controlescript, die de eerste commit expliciet meeneemt). `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0` geeft het oude teamsjabloon. Zie "Projectbrein-sjabloon" hieronder |
| `src/template.ts`, `templates/personal-brain/` | Een nieuw persoonlijk brein (de hoofdagent, "Mijn agent"): het sjabloon uit fonteijne/bonzaiwork-brain, bestand voor bestand. `BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0` (of `BONZAIWORK_MANAGED_SKILLS=0`) geeft het oude persoonlijke sjabloon. Zie "Persoonlijk-brein-sjabloon" hieronder |
| `src/template.ts`, `templates/` | De oude sjablonen (persoonlijk en team), skills `okf-ingest`, `okf-query`, `okf-lint` en het meegeleverde `icm-architect` (MIT), commando's `/verwerk`, `/vastleggen`, `/onderhoud`, `/werkwijze`. `src/template-files.ts` bundelt ze als tekst (`bun scripts/template-manifest.ts` maakt dat bestand opnieuw) |
| `src/managed.ts` | De skills (`okf-*`, `icm-architect`) en commando's die de app levert: bij elke start naar `<state>/managed/` geschreven en via de config-map van de engine in elk project. Een brein krijgt geen kopie meer; `BONZAIWORK_MANAGED_SKILLS=0` zet dat terug |
| `src/personal.ts`, `src/mcp.ts` | Het persoonlijke brein: cloudmappen, de globale instructies (app-regels + `AGENTS.md` + `_meta/voorkeuren.md`, max. 32 KiB), veilige paden, en de lokale MCP-server `breinen` met `persoonlijk_brein_lezen/zoeken/schrijven/bewerken` en `voorkeur_voorstellen` |
| `src/registry.ts`, `src/server-hooks.ts` | `brains.json`, de routes `/bonzaiwork/brains/*`, de `Stop`-hook en de engine-policies |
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
vervangt `templates/project-brain/` door de bestanden van die commit, legt de commit vast en maakt
`src/template-files.ts` opnieuw. Alleen rommel van een bestandsbeheerder (`.DS_Store`, `Thumbs.db`) blijft
weg. Lees de diff na voor je commit: deze repository is openbaar, en alles uit het sjabloon gaat mee in de app.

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
  aan (de brein-tools weigeren, de app-regels zeggen het); de gebruiker wel. Hoe `SOUL.md` en `USER.md`
  automatisch bijgewerkt worden, ligt nog open.
- Het sjabloon heeft geen `_meta/voorkeuren.md`; dat bestand komt er bij de eerste geaccepteerde voorkeur.
  De HARNESS-controle (`validate.py`) kijkt alleen in de inhoudsmappen van het Registry en stoort zich niet aan
  `_meta/` of `taken.md`.
- De geschiedenis van een persoonlijk brein bevat alleen Markdown: het controlescript en de `.gitkeep`-bestanden
  staan in de map, niet in de geschiedenis.
- Geen `knowledge/`: de OKF-onderdelen (Klopt, de kennislijst op de pagina Agent, die "Nog geen kennis
  vastgelegd" blijft zeggen) doen in zo'n brein niets.
- `BONZAIWORK_MANAGED_SKILLS=0` is de oude opzet als geheel en geeft dus ook het oude persoonlijke sjabloon.
- Bestaande persoonlijke breinen veranderen niet.

## Windows

Niets hiervan is op Windows getest. Wat daar anders loopt, de handmatige test en de regels voor code met
een `win32`-tak of paden staan in [`docs/bonzaiwork/windows.md`](../../docs/bonzaiwork/windows.md).
