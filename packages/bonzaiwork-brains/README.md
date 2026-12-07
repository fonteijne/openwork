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
| `src/template.ts`, `templates/`, `src/template-versions.json` | De twee sjablonen als kopie: `templates/project-brain/` (fonteijne/project-brain-template) en `templates/agent-brain/` (fonteijne/bonzaiwork-brain, met `SOUL.md`, `USER.md`, `taken.md`, `inbox.md`), opgehaald met `pnpm template:pull [--target agent-brain]`; per opgehaalde commit de vingerafdruk van elk bestuurd bestand, voor de verouderd-kaart. Achter `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0` nog het oude persoonlijke en OKF/ICM-teamsjabloon met `okf-*`, `icm-architect` (MIT) en `/verwerk`, `/vastleggen`, `/onderhoud`, `/werkwijze` (`src/template-files.ts`, `bun scripts/template-manifest.ts`) |
| `src/harness.ts`, `src/paracode.ts` | De BonzaiWork-onderdelen uit `@bonzaiwork/harness` (commando's, skill `brein-mensen`, agent "Agent"), de teamrepo en eigen skills samengesteld in de config-map van de engine; verouderde sjabloonbestanden en kopieën (`outdatedItems`); de PARACODE-controle vóór een commit. `BONZAIWORK_HARNESS=0` zet de onderdelen uit |
| `src/personal.ts`, `src/mcp.ts` | Het persoonlijke brein: cloudmappen, de globale instructies (app-regels + `SOUL.md` + `USER.md`; oud brein: `AGENTS.md` + `_meta/voorkeuren.md`; max. 32 KiB), veilige paden, en de lokale MCP-server `breinen` met `persoonlijk_brein_lezen/zoeken/schrijven/bewerken`, `voorkeur_voorstellen` en `gesprekken_lezen` (alleen in Mijn agent) |
| `src/registry.ts`, `src/server-hooks.ts` | `brains.json`, de routes `/bonzaiwork/brains/*`, de `Stop`-hook en de engine-policies |
| `src/sync.ts` | `BrainSync`: clone, bijwerken, vastleggen per beurt, delen met retry, offline, alleen-lezen, conflict met "Bewaar mijn versie apart", controles van plan §7.4 |

Tests (`bun test`, en `pnpm e2e` tegen de echte server en engine) draaien echte git tegen een bare repo als server, met twee gebruikers. De e2e-run (§6b: de onderdelen in de config-map, de agent "Agent" in `/api/agent`, `gesprekken_lezen` toegestaan in Mijn agent en geweigerd in een projectbrein) hoort op macOS met de echte engine; in de Linux-container is hij niet gedraaid. De SSH-tests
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

Met `-- --ref <branch|tag|commit>` haal je een andere stand op. Het script vervangt `templates/project-brain/`
door de bestanden van die commit, legt de commit vast en maakt `src/template-files.ts` opnieuw. Lees de diff
na voor je commit: deze repository is openbaar, en alles uit het sjabloon gaat mee in de app.

Bestaande bestanden blijven staan; een eigen `AGENTS.md` krijgt de router van het sjabloon eronder.
Het sjabloon heeft geen `knowledge/`: de OKF-controles en de OKF-onderdelen van de app (Klopt, de
nieuwsroutine, het wekelijks onderhoud, "Brein inrichten") doen in zo'n brein niets of passen er nog niet bij.

## Windows

Niets hiervan is op Windows getest. Wat daar anders loopt, de handmatige test en de regels voor code met
een `win32`-tak of paden staan in [`docs/bonzaiwork/windows.md`](../../docs/bonzaiwork/windows.md).
