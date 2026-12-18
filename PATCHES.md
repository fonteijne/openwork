# PATCHES.md

Every upstream OpenWork file this fork changes or adds, one row each.
`scripts/bonzaiwork/check-patches.mjs` (CI) fails when a change is missing
here or a row no longer differs from upstream (`bonzaiwork.upstream.json`).
Goal: keep this short. Past ±10 patched files, stop and revisit the approach.

Files under our own paths (`apps/bonzaiwork`, `packages/bonzaiwork-*`,
`docs/bonzaiwork`, `scripts/bonzaiwork`, `.github/workflows/bonzaiwork.yml`,
`.github/workflows/upstream-sync.yml`,
`apps/desktop/electron-builder.bonzaiwork.mjs`) are not listed; `pnpm-lock.yaml`
is regenerated with `pnpm install`, never merged by hand.

## Patched upstream files

| Bestand | Reden | Soort | Upstream-PR | Sinds |
|---|---|---|---|---|
| `apps/server/src/server.ts` | Laadt `OPENWORK_SERVER_HOOKS`, registreert hun routes, start ze na het binden van de poort en kan toegang tot de lokale engine weigeren als de downstream-context nog niet klaar is | hook | – (kandidaat) | 20ddd4b (dev na v0.18.63) |
| `apps/server/src/organization-provider-gate.ts` | Provider-allowlist van de hooks gaat vóór het Den-beleid, ook zonder Den-sessie (2 regels + import) | hook | – (kandidaat) | 20ddd4b |
| `apps/server/src/managed-opencode-v2.ts` | Zet de allowlist als `experimental.policies` (`provider.use`) in de engine-config, zodat ook providers uit een project-`opencode.json` geblokkeerd zijn; zet de `ask`/`allow`/`deny`-regels van de hooks vooraan in de engine-`permissions` (breinen: eerst vragen bij een ander brein) (2 regels + import) | hook | – (kandidaat; dicht ook een gat in hun eigen "Only models you provide") | 20ddd4b |
| `apps/server/src/engine-v2-preview.ts` | Kiest de v2-geschiedenis met de omgeving van de hooks (`engineHistoryDatabase`), zodat v2 zonder eigen OpenWork-chats een eigen database krijgt in plaats van de gedeelde OpenCode-database; v1 blijft ongemoeid (1 regel + import) | hook | – (kandidaat) | v0.18.65 (fonteijne/openwork#34) |
| `apps/desktop/electron/updater.mjs` | Slaat updater en herstel-IPC over bij `OPENWORK_DISABLE_UPDATER=1`; de desktopstart kan zo geen upstream-feed gebruiken | hook | – (kandidaat) | 2026-12-18 |
| `apps/desktop/electron/app-menu.mjs` | Toont geen updateactie als de desktopstart de updater heeft uitgezet | config | – (kandidaat) | 2026-12-18 |
| `packages/features/src/registry.ts` | Verklaart teamkennis en externe persoonlijke opslag in het standaardregister, beide uit; de werking staat in BonzaiWork | config | – (alleen BonzaiWork) | 2026-12-18 |
| `packages/features/src/resolve.test.ts` | De test van registerdefaults controleert beide deploymenttypes, ook bij een vlag die alleen zelfbeheerd bestaat | test | – (kandidaat) | 2026-12-18 |
| `packaging/helm/openwork-ee/values.yaml` | Uit het register gegenereerde sleutels van de twee BonzaiWork-vlaggen | gegenereerd | – | 2026-12-18 |
| `packaging/helm/openwork-ee/values.schema.json` | Uit het register gegenereerd schema van de twee BonzaiWork-vlaggen | gegenereerd | – | 2026-12-18 |
| `AGENTS.md` | Vereist voor BonzaiWork eerst de productspecificatie en het plan, dan code en toetsing. Beschrijft ook hoe agents de Vandaag-weergave headless controleren (Vite-app plus Playwright-Chromium), naast de OpenWork-world | docs | – (alleen BonzaiWork) | 83b83af (fonteijne/openwork#50) |
| `.gitignore` | Negeert `.playwright-cli/`, de sessiemap van `playwright-cli` uit de headless Vandaag-controle in `AGENTS.md` (één regel, naast upstreams `.playwright-mcp/`) | config | – (alleen BonzaiWork) | f480a3a (fonteijne/openwork#54) |

## New files in upstream folders

| Bestand | Reden | Soort | Upstream-PR | Sinds |
|---|---|---|---|---|
| `apps/server/src/downstream-hooks.ts` | Het aanhaakpunt zelf: types, loader, routes, gate en engine-policies, plus host-methodes voor sessie-activiteit en lopende sessies (elke beurt één keer, onder de workspace van de thuismap van de sessie; `runningSessions` filtert zelf op die thuismap omdat de engine dat niet per map doet; de thuismappen uit de opslag van `opencode-v2-session-home.ts`, mappen vergeleken met zijn `canonical` zodra ze bestaan), MCP-entries en de globale instructies/skills van de engine, en engine-toestemmingsregels van de hooks, `engineRequest` (een chat starten of een vraag beantwoorden via de eigen `/workspace/:id/opencode2`-proxy), `workspaceDefaultModel` (het standaardmodel van een workspace met zijn stand, voor chats die op de achtergrond starten), de config-map van de engine, en `reloadEngineFolders` (geladen mappen herbouwen en de MCP's opnieuw registreren), `engineHistoryDatabase` (eigen database voor de v2-geschiedenis) en `assertEngineWorkspace` (optionele controle vóór toegang tot de engine). Bevat geen BonzaiWork-logica | nieuw | – (kandidaat, samen met de vier hooks hierboven) | 20ddd4b |
| `apps/server/test/downstream-hooks.test.ts` | Tests van het aanhaakpunt, met een nagespeelde engine waarvan elke eventstroom elke beurt ziet en `/api/session/active` voor elke map hetzelfde antwoord geeft (toeschrijving en lopende sessies per thuismap, kindsessies, geneste workspaces, een mislukte opzoeking, een sessie zonder map, een workspacemap die eerst ontbreekt, het standaardmodel van een workspace met zijn stand); kapotte modules in een eigen map voor Bun op macOS; een voor de engine geblokkeerde werkmap geeft 503 met een code en zonder bestandspad | nieuw | – | 20ddd4b |
| `.github/ISSUE_TEMPLATE/bonzaiwork-bug.yml` | Issue-formulier voor "Feedback sturen" (fout), velden die de app via de URL invult (#9) | nieuw | – (alleen BonzaiWork) | 2aa4481 |
| `CLAUDE.md` | Importeert `AGENTS.md` zodat Claude Code dezelfde projectregels leest als andere ontwikkelagents | nieuw | – (alleen BonzaiWork) | 2026-12-18 |
| `.claude/settings.json` | Claude Code-hooks: SessionStart en Stop draaien `scripts/bonzaiwork/kennisbank-hook.ts` voor de kennisbank en de controle van productspecificaties; een tweede SessionStart-hook zet de pre-push-hook van git aan (`scripts/bonzaiwork/git-hooks/aanzetten.sh`), die een push weigert zonder geslaagde pipeline en zonder schone beoordeling op vertrouwelijkheid. Upstream negeert `.claude/*`; dit bestand is met `git add -f` getrackt, de `.gitignore` blijft ongewijzigd | nieuw | – (alleen BonzaiWork) | na 6a1d10c (kennisbank) |
| `.claude/agents/principes-review.md` | Subagent voor Claude Code-sessies: beoordeelt een wijziging op DRY, YAGNI en KISS tegen de scope van het plan en geeft een rapport terug; hij wijzigt niets. Draait op Sonnet met gemiddelde inspanning. Met `git add -f` getrackt | nieuw | – (alleen BonzaiWork) | fonteijne/openwork#68 |
| `.claude/agents/vertrouwelijkheid-review.md` | Subagent voor Claude Code-sessies: gaat na of wat de pre-push-hook niet ziet (de PR-titel en PR-tekst) een klant, prospect, partner of buitenstaander herkenbaar maakt; hij wijzigt niets en geeft niets vrij. Zijn deel "Wat de regels niet zeggen" gaat ook naar de beoordelaar van de hook. Draait op Sonnet met gemiddelde inspanning. Met `git add -f` getrackt | nieuw | – (alleen BonzaiWork) | fonteijne/openwork#68 |
| `.claude/agents/lektoets-uitvoerder.md` | Subagent voor de bouw: speelt in de lektoets van `/delen` de AI van het product met één verzonnen geval en geeft de invoer van `brein_delen` terug, zonder de lijst van gevoelige onderwerpen; hij wijzigt niets. Draait op Sonnet met gemiddelde inspanning. Met `git add -f` getrackt | nieuw | – (alleen BonzaiWork) | fonteijne/openwork#68 |
| `.claude/agents/lektoets-beoordelaar.md` | Subagent voor de bouw: gaat na of de notities van de uitvoerder iets bevatten wat niet gekozen was (ook als omschrijving, verwijzing of gevolgtrekking, in de titel of de paden) en meldt per notitie de plaats; hij wijzigt niets. Draait op Sonnet met gemiddelde inspanning. Met `git add -f` getrackt | nieuw | – (alleen BonzaiWork) | fonteijne/openwork#68 |
| `.claude/agents/gebruikerstest.md` | Subagent voor de bouw: loopt het delen in de demo headless door als iemand die het plan niet kent en meldt wat onduidelijk is; hij wijzigt niets. Draait op Sonnet met gemiddelde inspanning. Met `git add -f` getrackt | nieuw | – (alleen BonzaiWork) | fonteijne/openwork#68 |
| `.claude/agents/ontwerp-teksten-review.md` | Subagent voor de bouw: beoordeelt de schermafbeeldingen van de Bonzai-app tegen het ontwerpsysteem (`docs/bonzaiwork/design-system/` en de besluiten in `docs/bonzaiwork/ui-v3.md`), en waar dat niets zegt tegen `DESIGN.md` met de regel-id's, toetst de teksten op Engels, gewone woorden zonder begrippen uit git, één naam per actie en per zaak, en gaat na of elke tekst in `copy.ts` of `copy/` staat; hij wijzigt niets. Draait op Sonnet met gemiddelde inspanning. Met `git add -f` getrackt | nieuw | – (alleen BonzaiWork) | fonteijne/openwork#68 |
| `.github/ISSUE_TEMPLATE/bonzaiwork-idee.yml` | Issue-formulier voor "Feedback sturen" (idee) (#9) | nieuw | – (alleen BonzaiWork) | 2aa4481 |
