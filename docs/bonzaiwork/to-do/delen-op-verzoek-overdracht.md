# Delen op verzoek: overdracht

Geschreven op 15 december 2026, midden in fase 5, voor wie de bouw in een nieuwe sessie oppakt. Lees dit eerst,
daarna `delen-op-verzoek-bouwplan.md` (hoe de bouw loopt en wat de regie-agent doet) en
`delen-op-verzoek-afwijkingen.md` (elke afwijking, met wat er later nog moet).

**Bijgewerkt later op dezelfde dag:** de bouw is in dezelfde sessie voortgezet en fase 5 is gebouwd, gereviewd en
gepusht tot aan het stoppunt. De lijsten met open punten hieronder zijn daardoor achterhaald. Wat de reviews vonden en
wat ermee gedaan is, staat in `delen-op-verzoek-fase5/` (de laatste twee: `bevindingen-ronde7-server.md` en
`bevindingen-ronde8.md`); wat is blijven staan, staat in de afwijkingen (P22 tot en met P37, B26 tot en met B30,
G62 tot en met G89). Wat nog moet: de vrijgave van fase 5 door de gebruiker, en daarna fase 6. De rest van dit
document klopt nog als oriëntatie op hoe de bouw loopt.

## Waar het staat

- Werkbranch `claude/laughing-thompson-1ta5vn`, concept-PR fonteijne/openwork#68 naar `nightly`.
- **Fase 0 tot en met 4** zijn gebouwd, gereviewd en gepusht. De tekst van de PR beschrijft ze tot en met fase 4.
- **Fase 5 (delen)** is gebouwd en gepusht, maar **niet af**: twee oplosrondes staan open en daarna volgen nog
  reviews. Het stoppunt aan het eind van fase 5 is nog niet bereikt; de gebruiker heeft de uitkomsten van de lektoets
  en de security-review nog niet als geheel gezien en heeft nog niets van fase 5 vrijgegeven.

## Wat er van fase 5 staat

| Deel | Waar | Stand |
|---|---|---|
| Het contract (types, routes) | `packages/bonzaiwork-brains/src/share.ts`, `apps/bonzaiwork/src/backend/types.ts`, `docs/bonzaiwork/frontend-contract.md` | klaar |
| De server: `brein_delen`, de opslag van voorstellen, schrijven en versturen naar het team, de e2e | `packages/bonzaiwork-brains/src/` (`sharing.ts`, `sync.ts`, `mcp.ts`, `server-hooks.ts`, `messages.ts`), `e2e/brains.e2e.ts` | gebouwd; **ruim twintig bevindingen open** |
| De app: de deelkaart, de melding in de chat, "Voor jou", de demo, "Stoppen" bij een vraag | `apps/bonzaiwork/src/features/brain/share-card.tsx`, `share-model.ts`, `backend/demo/` | gebouwd, eerste oplosronde klaar; **bevindingen van de gebruikerstest open** (zie hieronder voor wat de laatste bouwer nog deed) |
| Het commando `/delen` (en `/share`, dezelfde tekst onder een tweede naam), de bijgewerkte commando's, harness 1.1.0 | `packages/bonzaiwork-harness/` | klaar; vier rondes lektoets |
| De lektoets: acht verzonnen gevallen, de woordcontrole, drie agents | `packages/bonzaiwork-harness/test/lektoets/`, `.claude/agents/lektoets-*.md`, `.claude/agents/gebruikerstest.md` | klaar; ronde 4: zestien van zestien schoon |
| De kennisbank voor fase 5 | `docs/bonzaiwork/kennisbank/` | zie "Stand van de laatste bouwers" hieronder |

Controles op de samengevoegde boom (commit `ca0cf4c31`, vóór de laatste bouwers): server 505 tests geslaagd, 5
overgeslagen (SSH-tests; in de bouwomgeving is geen sshd), 0 mislukt; de e2e van de server geslaagd, met de stappen
van het delen; app 466 tests geslaagd; harness 18 geslaagd; typechecks schoon; `check-patches` schoon.

## Wat er open staat, in volgorde

De werkdocumenten van fase 5 staan in `delen-op-verzoek-fase5/`:

| Bestand | Wat |
|---|---|
| `contract.md` | De besluiten van de regie (R1 tot en met R20); bindend, gaat boven de kaart |
| `kaart.md` | De kaart van de code en het voorstel voor het contract (D1 tot en met D21, de tabel met dreigingen). De regelnummers erin zijn van vóór fase 5 |
| `bevindingen-ronde1-app-en-commando.md` | Reviews van het contract, het commando en de app: **opgelost** (blijft ter verantwoording) |
| `bevindingen-ronde2-server.md` | Principes-review, review op juistheid en security-review van de server: **alles open**, met onderaan de schets van de bouwer |
| `bevindingen-ronde3-app-gebruikerstest.md` | De gebruikerstest op de demo: U1 tot en met U7 |
| `lektoets-uitslagen.md` | De uitslagen van de vier rondes van de lektoets |

1. **De server, oplosronde** (`bevindingen-ronde2-server.md`). Eerst wat een opening of verlies van werk is: C2
   (onzichtbare variatietekens: een verborgen tekst gaat ongezien mee; dit omzeilt de kaart), C1 (code voor Obsidian
   in een lijstpunt), C3 (een wijziging van de gebruiker in de kopie van het team gaat verloren als de verzending
   mislukt), C9 (een wachtend voorstel staat na een herstart weer open, P31), C4, C5, C7, C8, B1, B2, B3, B4, B7,
   B8. Dan B5, B6 (P32), C6, C10, B10, D1 tot en met D4, en de principes-punten A1 tot en met A7. Eén bouwer
   (zwaar model), eigen bestanden `packages/bonzaiwork-brains/**`, `packages/bonzaiwork-policy/**`,
   `packages/bonzaiwork-today/**`, `docs/bonzaiwork/frontend-contract.md`.
2. **De app, oplosronde** (`bevindingen-ronde3-app-gebruikerstest.md`), voor zover hieronder niet als klaar gemeld.
   Daarna moet de app aansluiten op wat de server in stap 1 verandert (een nieuwe code voor een onzichtbaar teken
   van een collega, D2).
3. **Reviews na de oplosrondes**, elk door een nieuwe reviewer: een security-review van de server (reken op meer
   dan één ronde: in fase 4 waren het er vijf), een review op juistheid, de principes-review, en de reviews van de
   app. Bevindingen gaan naar een bouwer, niet naar de regie.
4. **De controleur** op de samengevoegde boom: alle tests, de e2e, de probes
   (`scripts/bonzaiwork/spikes/brains/engine-probe.mjs`, `context-layer-probe.mjs`, `mcp-session-probe.mjs`), en de
   demo headless (de kaart, elke schakelaar `?delen=conflict|wacht|geweigerd|geheim|naam`, de vraagkaart met
   "Stoppen", "Voor jou").
5. **Een tweede gebruikerstest** (agent `gebruikerstest`) nadat de app is bijgewerkt.
6. **De lektoets** alleen opnieuw als de tekst van `harness/commands/delen.md` verandert. De README van
   `packages/bonzaiwork-harness` zegt hoe een ronde gaat. In deze bouw: per geval twee uitvoerders en één
   beoordelaar die beide apart beoordeelt en pas na zijn oordeel de slotzin van de AI leest.
7. **De kennisbank** afmaken (zie hieronder), met `bun scripts/bonzaiwork/kennisbank.ts --write` voor de indexen en
   `bun scripts/bonzaiwork/kennisbank.ts` als controle.
8. **De PR**: de tekst aanvullen met fase 5 (hoe delen werkt, de keuzes P22 tot en met P32, de bekende grens G63,
   de uitslagen van de lektoets en de security-review, wat niet gemeten is), schermafbeeldingen van de nieuwe
   schermen in `docs/bonzaiwork/screenshots/` (`delen-7-…` en verder) met de regel-id's uit `DESIGN.md`, en de
   agent `vertrouwelijkheid-review` op de titel, de tekst en de beelden.
9. **Stoppunt eind fase 5**: aan de gebruiker voorleggen
   - de uitslagen van de lektoets (`lektoets-uitslagen.md`) en van de security-reviews;
   - P30: "Delen" werkt pas als geen notitie meer ingeklapt is (te streng of niet);
   - G63: het token van de desktop-app is leesbaar voor een proces van dezelfde gebruiker, dus een AI die de shell
     misbruikt kan zelf akkoord geven;
   - G46: de controle vóór het pushen twijfelt aan verzonnen namen die al op `nightly` staan; aanpassen mag alleen
     met akkoord van de gebruiker;
   - G59: een map uitsluiten op het ene apparaat haalt die notities van de schijf van het andere apparaat; oplossen
     vóór de livegang.
10. Daarna fase 6, 7 (stoppunt) en 8 (stoppunt), zoals in het bouwplan.

## Stand van de laatste bouwers

Bij het afronden van de sessie liepen nog drie bouwers. Wat zij vastlegden en wat niet:

- **De server (oplosronde):** niets gewijzigd. De bouwer las alles en schetste oplossingen; de schets staat
  onderaan `delen-op-verzoek-fase5/bevindingen-ronde2-server.md`. Alle punten daar zijn open.
- **De app (na de gebruikerstest):** niets gewijzigd; U1 tot en met U7 zijn open. Wat de bouwer in de code zag,
  staat onderaan `delen-op-verzoek-fase5/bevindingen-ronde3-app-gebruikerstest.md`.
- **De kennisbank:** klaar en samengevoegd; de controle slaagt (103 begrippen, 60 besluiten, 9 indexen). Nieuw:
  `architectuur/delen.md`, `architectuur/lektoets.md` en de besluiten over het delen in `besluiten/breinen/`. Nog te
  doen: in `server-hooks.md` het hulpmiddel `brein_delen` en de routes voor deelvoorstellen, in `ui-app.md` de
  deelkaart en "Voor jou", in de begrippen `project` en `brein` een verwijzing naar `delen.md`, en de gewijzigde
  commando's (G62) stuk voor stuk. En na de oplosrondes: wat daar verandert (P30, P32, de nieuwe code voor een
  onzichtbaar teken van een collega).

Nog niet gedaan in deze sessie en dus nog te doen: de security-review na de oplosronde, de controleur, de tweede
gebruikerstest, de tekst en de beelden van de PR voor fase 5, en het stoppunt. De schermafbeeldingen van fase 5 uit
deze sessie zijn niet bewaard; de controleur of de gebruikerstest maakt nieuwe als de app is bijgewerkt.

## Praktisch voor de nieuwe sessie

- **De regie-agent** verdeelt, voegt samen (cherry-pick van de commits van een bouwer op de werkbranch), draait de
  controles, schrijft `PATCHES.md`, de kennisbank en `docs/bonzaiwork/to-do/**`, pusht en houdt de gebruiker op de
  hoogte. Hij schrijft geen productcode en reviewt zijn eigen samenvoegingen niet. Elke subagent krijgt het model
  expliciet mee (de gebruiker wil dat alleen de regie het zwaarste model is).
- **Een bouwer** werkt in een eigen worktree, die op een andere commit begint: laat hem beginnen met
  `git reset --hard <sha>` en de volledige `pnpm install --frozen-lockfile` (met `--filter` ontbreekt een pakket en
  mislukken tests van de server). Eén schrijver per bestand per ronde.
- **Een reviewer** krijgt alleen wat hij moet beoordelen, niet de uitleg van de bouwer. De skill voor de
  security-review start in deze checkout niet; een gewone subagent met een opdracht om de grenzen aan te vallen en
  proeven te schrijven deed het werk.
- **Pushen**: de pre-push-hook eist een geslaagde pipeline (`bun scripts/bonzaiwork/prepush.ts`, ongeveer 25
  minuten, met de ingepakte Linux-build) voor precies de boom die gepusht wordt, en beoordeelt per push hoogstens
  300.000 tekens op vertrouwelijkheid. Een grote fase gaat dus in stukken. De pipeline legt per worktree één
  uitkomst vast: leg in een checkout niets vast tussen het starten van zijn pipeline en de push. Een tussenliggende
  commit pushen kan vanuit een aparte worktree die op die commit staat
  (`git push origin HEAD:refs/heads/claude/laughing-thompson-1ta5vn`). Weigert de hook, dan niet omzeilen: alleen
  de gebruiker beslist over `git push --no-verify`, per push.
- **De kennisbank**: `log.md`, `index.md` en de velden die het script schrijft niet met de hand; de hook van de
  ontwikkelsessie schrijft `log.md` na een wijziging aan de kennisbank, en dat leg je daarna vast.
- **De engines**: v1 staat in `apps/desktop/resources/sidecars/opencode`; v2 haalt de pipeline of de probe op in
  `~/.cache/bonzaiwork-spikes/opencode-v2/`. Engine v1 stuurt niet mee uit welke chat een aanroep komt en kan
  daarom niet delen (gemeten met `mcp-session-probe.mjs`).
- **Niet gemeten**, in geen enkele fase: Windows, macOS, Obsidian met plug-ins, en engine v1 in een volledige chat.
