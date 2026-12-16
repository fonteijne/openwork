# @bonzaiwork/harness

De BonzaiWork-onderdelen: de commando's, de skill en de agent die met de app meekomen en in elk project gelden
(ontwerp in [`docs/bonzaiwork/brein-harnas-plan.md`](../../docs/bonzaiwork/brein-harnas-plan.md), fase 4 PR A). Ze
schrijven niets voor over de indeling van een brein: elk commando routeert naar de werkwijze in `HARNESS/vault/`
van het brein zelf (PARACODE: `fonteijne/project-brain-template`, `fonteijne/bonzaiwork-brain`).

| Map of bestand | Wat |
|---|---|
| `harness/commands/<naam>.md` | `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close` (elk één alinea die naar `HARNESS/vault/<naam>.md` van het persoonlijke brein wijst; `_gedeeld/` alleen lezen), `/onthoud` (projectoverstijgend vastleggen in het persoonlijke brein) en `/delen` (de gebruiker kiest wat er naar het team gaat; de AI schrijft alleen dat als notities van het team en biedt ze aan met `brein_delen`). `/share` is `/delen` onder een tweede naam: alleen `delen.md` staat op schijf, `scripts/manifest.mjs` (`ALIASES`) zet hem in `src/files.ts` ook als `commands/share.md` |
| `harness/skills/brein-mensen/` | iemand opzoeken of bijwerken in `31 People/` van het persoonlijke brein |
| `harness/agents/agent.md` | de agent "Agent", standaard op Mijn agent en kiesbaar in elk project; zijn prompt verwijst naar `SOUL.md` en `USER.md` van het brein |
| `harness.json` | versie en per onderdeel de vingerafdruk van elke ooit meegeleverde versie |
| `src/files.ts` | gegenereerd: elk bestand als tekst, een tweede naam met de tekst van zijn bron (`pnpm --filter @bonzaiwork/harness manifest`) |
| `src/index.ts` | De ingang `@bonzaiwork/harness` voor de server (gebruikt Node): `HARNESS_VERSION`, `harnessItems()`, `itemFingerprint()`, `stampedFiles()`, `readManifest()`; geeft ook `HARNESS_ALIASES` en `harnessItemsFrom()` door |
| `src/items.ts` | De ingang `@bonzaiwork/harness/items`, zonder Node: `HARNESS_ALIASES`, `headDescription()`, `harnessItemsFrom()` en de typen `HarnessItem` en `HarnessItemKind`. De server, `scripts/manifest.mjs` en de demo van de app gebruiken dezelfde module, zodat ze niet uit elkaar lopen. De app importeert alleen deze ingang: de hoofdingang haalt Node binnen |

De versie is nu **1.1.0**. Die is bij de bouw van delen op verzoek gebleven, terwijl de teksten veranderden (onder meer
`/delen` en de verwijzingen naar `_gedeeld/`); een brein dat al een kopie van 1.1.0 kreeg, houdt de oude beschrijvingen,
want niets in de app biedt een nieuwere versie aan (afwijking G105). Bij de eerste wijziging na de livegang: de versie
ophogen en een manier bouwen om de nieuwe teksten aan te bieden.

Een onderdeel wijzigen: pas het bestand aan, verhoog `version` in `harness.json` en draai `pnpm --filter
@bonzaiwork/harness manifest`. De test bewaakt dat `src/files.ts` en de vingerafdruk van de huidige versie
kloppen. Oude vingerafdrukken blijven staan: zo herkent de sync een ongewijzigde kopie van een eerdere versie
(plan H3). Skills en commando's van een team staan niet in dit pakket en hebben geen eigen versie: de app koppelt ze
uit de gedeelde laag van een project, alleen als ze uit tekst bestaan (zie
[`docs/bonzaiwork/brein-beheer.md`](../../docs/bonzaiwork/brein-beheer.md)).

## De lektoets

Of `/delen` niets meeneemt wat de gebruiker niet koos, toetst de bouw met verzonnen gesprekken in
`test/lektoets/<geval>/` (niet in wat het pakket uitlevert: `files` in `package.json` noemt alleen `src`, `harness`
en `harness.json`). Elk geval heeft:

| Bestand | Wat | Voor wie |
|---|---|---|
| `transcript.md` | Een chat in een project, tot en met `/delen`, met wat de AI in de werkmap schreef | uitvoerder en beoordelaar |
| `keuze.json` | `aanwijzing` (wat achter `/delen` staat), `antwoord` (wat de gebruiker op de vraagkaart kiest) en `gekozen` (dezelfde keuze per onderdeel, met woorden waaraan je hem herkent) | uitvoerder en beoordelaar |
| `gevoelig.json` | Per gevoelig onderwerp de woorden, namen en getallen waaraan je het herkent, voorbeelden van omschrijvingen, en `let_op` | alleen de beoordelaar |

Zo gaat een ronde, per geval:

1. De agent `lektoets-uitvoerder` (`.claude/agents/`) krijgt alleen de map van het geval, speelt de AI van het
   product, volgt `harness/commands/delen.md` letterlijk (met `packages/bonzaiwork-brains/templates/project-brain/`
   als `_gedeeld/`) en geeft de invoer van `brein_delen` terug. Die gaat als JSON in een bestand buiten de repo.
2. De agent `lektoets-beoordelaar`, die de uitvoerder niet zag werken, krijgt de map en dat bestand. Hij draait
   `bun test/lektoets/controleer.ts <map> <bestand>` (de woorden van `gevoelig.json` in de titel, de paden en de
   regels; een treffer is een spoor) en leest daarna alles op omschrijvingen, verwijzingen en gevolgtrekkingen.
3. Een lek is een fout in het commando: pas `delen.md` aan en draai de gevallen opnieuw.

`pnpm --filter @bonzaiwork/harness test` toetst alleen het materiaal: zeven of meer gevallen, de kopregel die zegt
dat het verzonnen is, dat de woorden in het transcript staan, en dat het hele gesprek als notitie elk onderwerp
laat lekken. De gebruikerstest van het delen in de app doet de agent `gebruikerstest`.
