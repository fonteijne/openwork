# Overdracht: de breinen (eerste bouw, na fonteijne/openwork#5)

Voor een nieuwe sessie die aan de breinen werkt. Geschreven op 1 november 2026, na de merge van #5, en op 16 december 2026
bijgewerkt voor **delen op verzoek**: dat model vervangt wat hier eerst stond over delen per beurt, de modi per brein,
voorstellen met merge requests, de werkwijzen in stappen, OKF, "Klopt" en "Toestaan" (sparse-checkout). Wat bleef
staan is wat nog klopt. Het plan: [`to-do/delen-op-verzoek.md`](./to-do/delen-op-verzoek.md); wat anders liep:
[`to-do/delen-op-verzoek-afwijkingen.md`](./to-do/delen-op-verzoek-afwijkingen.md); de overdracht van die bouw:
[`to-do/delen-op-verzoek-overdracht.md`](./to-do/delen-op-verzoek-overdracht.md). Het oorspronkelijke ontwerp
([`project-breinen-plan.md`](./project-breinen-plan.md)) geldt nog voor git, ssh en de controles. Lees ook `AGENTS.md`
(in de root), [`README.md`](./README.md) (beslissing D1) en [`../../PATCHES.md`](../../PATCHES.md).

## 1. Wat er staat

- **Het persoonlijke brein** ("Mijn agent") is verplicht en ontstaat bij de eerste start. Elke beurt wordt erin
  vastgelegd, ook die in een project; met een eigen private repository deelt het dat met zijn andere apparaten, met
  conflicten, offline en de geheimencontrole.
- **Een project** is een werkmap in dat brein (`10 Projects/<map>/`) en een workspace. Het brein van het team is een
  aparte **gedeelde laag** ("teamkennis"): een kloon in de map van de app die alleen ontvangt en die de werkmap ziet als
  `_gedeeld`. Van de laag komen de instructies, de skills en de commando's die uit tekst bestaan in de werkmap.
- **Delen is op verzoek.** De gebruiker geeft `/delen`, kiest wat er gaat en bevestigt op een kaart (`brein_delen`); de
  server schrijft de notities, legt ze vast en verstuurt ze rechtstreeks naar de hoofdbranch. Een taak van het team
  afvinken, een eigen taak delen en een notitie terugzetten gaan zonder kaart, elk als één commit. Een conflict
  overschrijft niets: de eigen versie blijft in de werkmap onder `Niet gedeeld/`.
- Waar het zit:
  - `packages/bonzaiwork-brains`: alles van de breinen; zie de README van het pakket voor elk bestand.
    `sync.ts` (git, bijwerken, `sendToTeam`), `share.ts` en `sharing.ts` (delen), `team-action.ts` en
    `team-history.ts` (acties zonder kaart en de twee geschiedenissen), `context-layer.ts` (`_gedeeld` en de config
    van de werkmap), `project-folder.ts`, `trust.ts` (de regels voor wat binnenkomt en wat tekst mag zijn),
    `server-hooks.ts` (routes, de `Stop`-hook, de regels voor de engine), `mcp.ts` (de breinen-MCP),
    `answers.ts` (lezen zonder klik), `dream.ts`, `ssh.ts`, `git.ts`.
  - `packages/bonzaiwork-policy`: wat server en app delen (mapnamen, `_gedeeld`, vaste titels van acties).
  - `packages/bonzaiwork-harness`: de BonzaiWork-onderdelen, met `/delen`.
  - `packages/bonzaiwork-today`: Vandaag, met de taken op twee lagen.
  - `packages/bonzaiwork-routines`: de routineplanner in het serverproces. Runs gaan als chat via de proxy
    `/workspace/:id/opencode2`.
  - `packages/bonzaiwork-server-hooks`: combineert de hooks van litellm, brains, routines, today en feedback. Dit is
    wat de app bundelt.
  - `apps/server/src/downstream-hooks.ts`: het enige aanhaakpunt in upstream (nieuw bestand). Daar zitten
    sessie-activiteit (SSE), `followSessions`, `runningSessions`, `engineRequest`, `reloadEngineFolders` en de MCP-entry.
  - `apps/bonzaiwork/src/features/brain/`: de UI (teamkennis, deelkaart, geschiedenis, instellingen).
- Docs:
  - [`frontend-contract.md`](./frontend-contract.md) §7.5: routes en types, leidend voor de UI;
  - [`brein-beheer.md`](./brein-beheer.md): voor de beheerder van het brein van een team;
  - [`windows.md`](./windows.md): niet getest op Windows, met regels voor verder werk;
  - de kennisbank: [Het projectmodel](./kennisbank/knowledge/architectuur/projectmodel.md) en
    [Delen met het team](./kennisbank/knowledge/architectuur/delen.md).

## 2. Wat er nog moet gebeuren

De lijst staat bij het plan: de afwijkingen (kolom "Later oppakken") en het bouwplan, fase 8 (het laatste stoppunt).
Het gaat om wat alleen met echte apparaten of mensen kan:

- de metingen op macOS en Windows: junctions, hoe snel een gewijzigde `AGENTS.md` wordt opgepikt, een persoonlijk
  brein buiten de thuismap (metingen §5), en daarnaast de handmatige tests uit [`project-breinen-fase0.md`](./project-breinen-fase0.md)
  §8: signing van de meegeleverde git op macOS, de sleutelhanger, de Windows-ssh-agent, de file-watcher en cloudmappen;
- "Twee apps op één persoonlijk brein" met twee laptops; er is geen scherm om een persoonlijk brein op een tweede
  apparaat op te halen (afwijking P1);
- de lektoets met het model van het product;
- de repository's van de teams zo instellen dat leden rechtstreeks naar de hoofdbranch mogen versturen
  ([`brein-beheer.md`](./brein-beheer.md) §3);
- alles in [`windows.md`](./windows.md) (W1–W23). De eigenaar kan niet op Windows testen. Volg daar de regels voor
  nieuw werk.

Niet gebouwd en niet nodig voor delen op verzoek: werkwijzen in stappen, het importeren van een OKF-bundel, hybride
zoeken met embeddings voor grote breinen (`brein_zoeken` en `persoonlijk_brein_zoeken` vallen terug op tekstzoeken; een
nieuw model of een nieuwe provider gaat altijd via LiteLLM, de policy "alleen litellm") en werkwijzen met een script.

## 3. Wat je moet weten voordat je iets verandert

- **Elke route die iets verandert is `host-token`**, en geeft in `readOnly` `403 read_only` (`writable()`).
  Alleen de lees-routes zijn `client`. In de UI gaat `...host` mee op die calls.
- **Een fout heeft een Nederlandse zin.** Routes sturen `{ code, message }`, en `apps/bonzaiwork/src/backend/live/http.ts`
  vertaalt de code; sinds fase 7 kiest de app de zin zelf uit `copy/`, bij een code van de server. Een zin die al voor
  de gebruiker is, gaat als `userMessage` mee.
- **De AI doet geen git en bewaart geen tokens.** Alles wat vastlegt of verstuurt is servercode, over SSH.
- **Nooit git op de map terwijl een chat daar schrijft** (plan §4.2). Gebruik daarvoor `chatsWriteIn()`
  en de optie `busy` van `BrainSync`.
- **Niets gaat verloren.** Nooit `--autostash` en nooit `reset --hard` over een vuile map. Wat in een gedeelde laag
  buiten BonzaiWork om veranderde, gaat eerst als kopie naar `_bewaard/` in de werkmap (`keepShared`); wat een collega
  eerder deelde en een eigen versie verdringt, naar `Niet gedeeld/`. Bij een conflict of lokale wijzigingen hoort een
  melding met de bestandsnamen, nooit "synced".
- **Vertrouwen**: er is geen "Toestaan" meer. Wat code kan draaien (`opencode.json`, plugins, agents, commando's met
  shell, `_tools/`) laadt nooit uit de gedeelde laag; skills en commando's gaan er alleen in als ze uit tekst bestaan
  (`context-layer.ts`, `trust.ts`). Verder: symlinks komen nooit als link op schijf (`core.symlinks=false`), paden worden
  hoofdletterongevoelig vergeleken, en een naam met een regeleinde of witruimte aan het eind stopt het bijwerken.
- **Andere breinen zijn dicht** voor de gewone tools: `closedFolders()` zet absolute `read:`/`edit:`-denies,
  dus alleen de breinen-MCP komt erbij. Schrijven in `_gedeeld` is voor de AI dicht, en één globale regel sluit
  schrijven in de map van de app af.
  - Verandert die set, dan herbouwt `reloadEngineFolders()` de engine-mappen. Dat gooit de
    MCP-registraties per map weg; `syncWorkspaceMcp` zet ze terug.
  - De pull vóór een beurt wacht daarop.
- **Lezen in een ander brein vraagt eerst** (`ask` op `breinen_brein_lezen`/`breinen_brein_zoeken`). Er zijn
  drie uitzonderingen zonder kaart:
  - de gebruiker noemde het brein zelf (hele woorden, minstens 3 tekens);
  - het project heeft het brein aangevinkt (`reads`);
  - de routine heeft het brein aangevinkt.
- **Engine-events**: de Stop-hook leunt op `session.execution.*` van de gepinde OpenCode v2. De e2e
  bewijst dat. Controleer het opnieuw na een upgrade van de engine.
- **Upstream blijft ongemoeid**: alleen wat in `PATCHES.md` staat, en `node scripts/bonzaiwork/check-patches.mjs`
  moet groen blijven. Een nieuw upstream-bestand of een nieuwe patch komt in `PATCHES.md`.
- `AGENTS.md`:
  - alleen pnpm;
  - geen `any` of casts;
  - UI volgens `DESIGN.md` (regel-ids in de PR, screenshots via de demo-backend);
  - geen klant- of partnernamen in branches, commits of fixtures (de repo is publiek).

## 4. Controleren

```bash
pnpm install --frozen-lockfile && pnpm --filter @openwork/types build
```

```bash
for p in policy litellm brains harness routines today server-hooks feedback app; do pnpm --filter @bonzaiwork/$p typecheck && pnpm --filter @bonzaiwork/$p test; done
```

```bash
pnpm --filter openwork-server typecheck && (cd apps/server && bun test test/downstream-hooks.test.ts)
```

```bash
pnpm --filter @bonzaiwork/litellm e2e && pnpm --filter @bonzaiwork/brains e2e
```

```bash
node scripts/bonzaiwork/fetch-git.mjs && BONZAIWORK_GIT_DIRECTORY="$PWD/apps/bonzaiwork/resources/git" pnpm --filter @bonzaiwork/brains e2e
```

```bash
node scripts/bonzaiwork/check-patches.mjs
```

De hele reeks vóór een push draait `bun scripts/bonzaiwork/prepush.ts` (zie "Vóór het pushen" in de [README](./README.md)).

- De e2e start de echte engine en kost een paar minuten. Draai hem twee keer na wijzigingen aan de
  Stop-hook of de mappen.
- De smoketest van de verpakte app (`node apps/bonzaiwork/scripts/package.mjs --dir --linux` en daarna
  `xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs`) draait in CI.
- In unit-tests geeft de fake host `runningSessions` uit `host.running`. Houd die gelijk met de
  `running`/`idle`-events die je stuurt.

## 5. Beslissingen die vastliggen

- BonzaiWork bewaart geen token (B2): delen gaat over SSH, en er is geen merge request of pull request meer.
- Routines lezen zonder klik in de breinen die bij de routine zijn aangevinkt.
- Een project staat in `10 Projects/` van het persoonlijke brein; een bestaande map kiezen kan niet meer, en een
  bestaande map als extra map koppelen bestaat nog niet (V9, F4).
