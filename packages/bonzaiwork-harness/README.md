# @bonzaiwork/harness

De BonzaiWork-onderdelen: de commando's, de skill en de agent die met de app meekomen en in elk project gelden
(ontwerp in [`docs/bonzaiwork/brein-harnas-plan.md`](../../docs/bonzaiwork/brein-harnas-plan.md), fase 4 PR A). Ze
schrijven niets voor over de indeling van een brein: elk commando routeert naar de werkwijze in `HARNESS/vault/`
van het brein zelf (PARACODE: `fonteijne/project-brain-template`, `fonteijne/bonzaiwork-brain`).

| Map of bestand | Wat |
|---|---|
| `harness/commands/<naam>.md` | `/capture`, `/triage`, `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close` (elk één alinea die naar `HARNESS/vault/<naam>.md` van het persoonlijke brein wijst; `_gedeeld/` alleen lezen), `/onthoud` (projectoverstijgend vastleggen in het persoonlijke brein) en `/delen` (de gebruiker kiest wat er naar het team gaat; de AI schrijft alleen dat als notities van het team en biedt ze aan met `brein_delen`). `share.md` is dezelfde tekst als `delen.md`, byte voor byte (de test bewaakt het) |
| `harness/skills/brein-mensen/` | iemand opzoeken of bijwerken in `31 People/` van het persoonlijke brein |
| `harness/agents/agent.md` | de agent "Agent", standaard op Mijn agent en kiesbaar in elk project; zijn prompt verwijst naar `SOUL.md` en `USER.md` van het brein |
| `harness.json` | versie en per onderdeel de vingerafdruk van elke ooit meegeleverde versie |
| `src/files.ts` | gegenereerd: elk bestand als tekst (`pnpm --filter @bonzaiwork/harness manifest`) |
| `src/index.ts` | `HARNESS_VERSION`, `harnessItems()`, `itemFingerprint()`, `stampedFiles()`, `readManifest()` |

Een onderdeel wijzigen: pas het bestand aan, verhoog `version` in `harness.json` en draai `pnpm --filter
@bonzaiwork/harness manifest`. De test bewaakt dat `src/files.ts` en de vingerafdruk van de huidige versie
kloppen. Oude vingerafdrukken blijven staan: zo herkent de sync een ongewijzigde kopie van een eerdere versie
(plan H3). Een teamrepo met eigen skills, commando's en agents gebruikt dezelfde indeling en
`node scripts/manifest.mjs --root <map>` voor zijn `harness.json` (`docs/bonzaiwork/brein-beheer.md`).
