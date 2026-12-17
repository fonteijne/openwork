# Poort: uitgesloten mappen (fase 8, ronde 1)

> **Besloten op 17 december 2026:** de eigenaar koos **weghalen**, niet het advies hieronder (vereenvoudigen). De
> functie is daarna uit de server en de app gehaald; zie afwijking P52 in `../delen-op-verzoek-afwijkingen.md`. Dit
> rapport beschrijft de stand van vóór dat besluit.

Nagegaan op commit `d192e8163`, uit de code. Ik heb niets gemeten op de engine; waar ik op metingen leun, staat dat
erbij. De vindplaatsen staan in de bijlage (B1 tot en met B9).

## 1. Wat de functie nu doet

1. In de instellingen van Mijn agent ("Privacy") typt de gebruiker mapnamen, gescheiden door komma's, bijvoorbeeld
   "Dagboek, Gezondheid". Er staat geen uitleg bij. Het geldt alleen voor het persoonlijke brein, niet voor de
   teamkennis. (B1, B2)
2. Wat in zo'n map staat, komt vanaf dat moment niet meer in de geschiedenis van Mijn agent en gaat niet meer naar
   de eigen opslag. Wat al eerder verstuurd was, blijft daar in de oude geschiedenis staan. (B3)
3. De AI kan zo'n map niet openen met de gewone hulpmiddelen om te lezen en te bewerken, en ook niet met de
   hulpmiddelen van het persoonlijke brein (lezen, zoeken, schrijven, bewerken). Zoeken met grep en de shell komen
   er in Mijn agent wel bij; dat is eerder gemeten. (B4, B5)
4. Wat een ander apparaat in zo'n map zet, komt hier niet binnen: het bijwerken stopt met een melding. Notities die
   hier op schijf in die map staan, worden niet overschreven. (B3, B6)
5. De lijst geldt alleen voor dit apparaat. Sluit je een map uit die al gedeeld was, dan verdwijnen de notities in
   die map van de schijf van je andere apparaat (G59). (B6)

## 2. De drie vragen

**1. Is hij nog nodig nu een gesprek in een project alleen via de hulpmiddelen van het persoonlijke brein bij de
rest van dat brein komt?**
Voor gesprekken in een project doet hij nog maar één ding. Het persoonlijke brein is voor een gesprek in een
project al helemaal dicht voor lezen en schrijven met de gewone hulpmiddelen, ook `../../Dagboek` (regel op het
volledige pad, gemeten als `m2.policy.up`). De regel van de uitgesloten mappen voegt daar niets aan toe. Wat hij in
een project nog wel doet: de hulpmiddelen van het persoonlijke brein (`persoonlijk_brein_lezen`, `_zoeken`,
`_schrijven`, `_bewerken`) slaan de map over. Die hulpmiddelen vragen geen toestemming, dus zonder uitsluiting
leest de AI in elk project vrij in "Dagboek". Voor gesprekken in een project is hij dus niet overbodig, maar zijn
werk is klein geworden: hij houdt één deur dicht, en dat had ook met een vaste map gekund.

**2. Wat beschermt hij nog dat de nieuwe opzet niet al beschermt?**
- **Een gesprek in Mijn agent zelf.** Daar is het hele brein open. Alleen deze functie houdt de AI er met de
  lees- en bewerkhulpmiddelen buiten. Zoeken met grep of glob in die map en de shell komen er wel bij (gemeten in
  fase 0; de huidige app zegt dat nergens).
- **De eigen opslag en de geschiedenis.** Dit kan niets anders in de nieuwe opzet: de notities gaan niet naar de
  eigen repository op afstand en komen niet in de geschiedenis in de map van de app. Voor wie een eigen opslag
  koppelt, is dit het grootste nut. De tekst bij het koppelen belooft het ook ("behalve de uitgesloten mappen").
- **Indirect: delen met het team.** De AI schrijft wat gedeeld wordt. Wat hij niet kan lezen, kan hij niet in
  een gedeelde notitie zetten. Grep en de shell blijven daarbij een omweg.
- **Een tweede apparaat.** Wat een ander apparaat in die map zet, komt hier niet binnen.

**3. Wat kost houden tegen wat kost weghalen?**
- *Houden* kost code op veel plekken: een veld in het register, de route, `setExcluded` met een eigen vastlegging
  "Mappen uitgesloten", een weigering met een eigen melding bij het bijwerken, een relatieve regel voor de engine
  die in *alle* gesprekken geldt (een map `Dagboek/` in een project gaat dan ook dicht), twee controles in de
  hulpmiddelen van het brein, een rij in de app, de demo en ongeveer twintig tests. Vóór de livegang moet minstens
  G59 nog worden opgelost (middel). Ook bekend en nog open: G60 punt 1 (de lijst geldt per apparaat en stopt het
  bijwerken) en punt 4 (de korte naam die Windows aan een uitgesloten map geeft, herkent de code niet). De
  instelling heeft geen uitleg, terwijl het oude plan een eerlijke zin beloofde ("De AI opent deze mappen niet,
  maar kan er wel in zoeken"). Gevonden en niet getest: niets houdt de gebruiker tegen om `10 Projects` of een
  werkmap uit te sluiten. Al het projectwerk verliest dan zijn geschiedenis en "Herstellen".
- *Weghalen* is vooral schrappen (middel, door de vele bestanden en tests). Veel van de zware code rond het
  bijwerken blijft toch nodig voor de mappen van de engine en voor bijlagen, dus zo veel wordt het niet
  eenvoudiger. Het risico: wat al in een uitgesloten map staat, komt na het weghalen bij de volgende beurt in de
  geschiedenis en gaat naar de eigen opslag, als die gekoppeld is. Er zijn geen gebruikers (V4), dus dat raakt
  alleen testmachines.

## 3. Drie mogelijkheden

| | **Houden** | **Vereenvoudigen** | **Weghalen** |
|---|---|---|---|
| Wat het wordt | Zoals nu, plus wat er vóór de livegang nog moet | Eén vaste privémap op elke diepte, voor iedereen gelijk en zonder instelling (zie hieronder) | Geen privéplek meer in Mijn agent |
| Wat er vóór de livegang moet | G59: op het andere apparaat de notities op schijf laten staan als een map uit de geschiedenis gaat (`sync.ts`, het bijwerken; tests in `sync.test.ts`). Een zin onder de instelling die eerlijk zegt wat hij doet en wat niet: grep en shell, en eerder verstuurde versies (`copy.ts`, `personal-page.tsx`). Weigeren om `10 Projects` of een werkmap uit te sluiten (`sync.ts` `setExcluded`). Liefst ook G60 punt 4 (`trust.ts`) | Een vaste naam in `trust.ts` (naast `ALWAYS_EXCLUDED_FOLDERS`). De vaste regel voor de engine in `server-hooks.ts`. De vaste naam in `mcp.ts` en `personal.ts`. Eruit: `setExcluded`, de route, het veld in `sync.ts` en `registry.ts`, de weigering "excluded" en haar melding (`messages.ts`, `copy/problems.ts`, `features/brain/model.ts`), de rij en teksten in de app, `types.ts`, `live/brains.ts`, de demo. Tests: de vaste map erin, de varianten per apparaat eruit. Eventueel de map in het sjabloon van het persoonlijke brein, met een regel in `AGENTS.md` | Alles uit de kolom Vereenvoudigen eruit, plus de regel voor de engine, de controles in `mcp.ts` en `personal.ts`, de woorden "behalve de uitgesloten mappen" in `copy.ts`, het contract (`frontend-contract.md`) en de demo |
| Bouwkosten | Middel (vooral G59) | Klein tot middel: vooral schrappen, weinig nieuw | Middel: schrappen in ongeveer twintig bestanden, met de tests |
| Risico | G59 raakt het lastigste deel van de code (bijwerken met twee apparaten), en twee apparaten op één opslag is nog niet getest. De lijst per apparaat blijft verwarrend (G60.1). Grep en shell blijven een omweg | De naam moet goed gekozen zijn. Een naam met een accent (`Privé`) kan op macOS anders op schijf staan dan in de regel van de engine; die regel vergelijkt niet zoals `trust.ts` dat doet. Kies een naam zonder accent, of meet het eerst. Een map met die naam in een project is ook privé (dat is dan juist de bedoeling) | Notities die nu uitgesloten zijn, gaan bij de volgende beurt mee naar de eigen opslag. Wie iets privé wil houden, moet het buiten Mijn agent zetten |
| Wat de gebruiker merkt | Niets nieuws, behalve een uitlegzin. Kiest zelf de namen | Geen instelling meer. Er is één map, bijvoorbeeld `Prive`, die de AI niet opent en die nooit naar de opslag gaat, op elk apparaat. Een eigen map als "Dagboek" moet hij daarin zetten | Geen manier meer om in Mijn agent iets voor de AI en de eigen opslag af te schermen |

**Waarom vereenvoudigen G59 en G60 punt 1 en 4 laat verdwijnen.** Een vaste map is op elk apparaat gelijk en komt
nooit in de geschiedenis. Er gaat dus nooit een map uit de geschiedenis (G59). Er komt van een ander apparaat nooit
iets binnen dat hier anders behandeld wordt (G60.1). En een vaste naam is te vergelijken zoals `trust.ts` dat al doet
voor `.opencode` (G60.4: de korte naam die Windows aan die map kan geven). De zwakke plek blijft: grep en de shell
in Mijn agent.

## 4. Advies

**Vereenvoudigen tot één vaste privémap**, op elke diepte, zonder instelling. Kies een naam zonder accent. De echte
waarde van de functie is in de nieuwe opzet klein en eenvoudig: iets in Mijn agent dat niet naar de eigen opslag
gaat en dat de hulpmiddelen van het brein niet openen. Dat kan met een vaste naam, zonder lijst per apparaat. De
lijst per apparaat veroorzaakt juist de bekende problemen (G59, G60.1, G60.4) en de zwaarste uitzonderingen bij het
bijwerken. Houden kost minstens G59 in het riskantste deel van de code, nog vóór de livegang. Weghalen laat
gebruikers zonder een plek voor privénotities. Daar bespaart het weinig mee, want de zware code rond het bijwerken
blijft toch nodig. Er zijn geen gebruikers, dus er is geen overgang nodig. Leg in de app eerlijk uit dat zoeken met
grep en de shell in Mijn agent er wel bij kunnen.

## 5. Wat ik niet kon nagaan

- Niets gemeten op de engine. Dat grep en glob in Mijn agent en de shell langs de regel gaan, komt uit eerdere
  metingen (fase 0 §6.4, metingen §7). Niet gemeten: of een gesprek in een project met grep of de shell, na
  toestemming voor een map buiten het gesprek, in het persoonlijke brein kan zoeken. De regel van de uitgesloten
  mappen houdt dat in elk geval niet tegen, want die is relatief.
- Of de regel van de engine `read:Privé/*` op macOS ook een pad in een andere Unicode-vorm (NFD) tegenhoudt. Dat
  geldt ook voor de huidige uitsluiting.
- Of dromen, Vandaag of andere routines zonder de hulpmiddelen van het brein notities uit een uitgesloten map
  lezen. Ik heb alleen gezien dat `dream.ts` geen eigen controle op uitgesloten mappen heeft.
- Wat er precies gebeurt bij het uitsluiten van `10 Projects` of een werkmap. Uit de code blijkt alleen dat het
  wordt aangenomen; ik heb het niet laten draaien.
- Twee apparaten op één eigen opslag zijn nog niet getest (kennisbank). G59 en G60.1 ken ik alleen uit de tests en
  de lijst met afwijkingen.
- In de kennisbank staat geen besluit over uitgesloten mappen. Er staat alleen dat "een privémap in het project"
  niet gekozen is als *vervanging van de werkmap*. Dat was een andere vraag dan deze vaste privémap. Het plan zegt
  bij Q: "Blijft zoals het is", met deze poort.

---

## Bijlage: vindplaatsen (commit `d192e8163`)

**B1. De app**
- Instelling: `apps/bonzaiwork/src/features/brain/personal-page.tsx:76-94` (`ExcludedRow`), getoond op `:267-268`
  onder "Privacy". Geen uitlegtekst.
- Teksten: `apps/bonzaiwork/src/copy.ts:1335-1336` (label, voorbeeld "Dagboek, Gezondheid"), `:1343` en `:1345`
  ("Je notities (behalve de uitgesloten mappen) gaan naar deze plek"), `:1490` ("Opslaan");
  `apps/bonzaiwork/src/copy/problems.ts:106` (`incoming_excluded`); `apps/bonzaiwork/src/features/brain/model.ts:178`.
- Contract: `apps/bonzaiwork/src/backend/types.ts:512`, `:889`, `:909`; `apps/bonzaiwork/src/backend/live/brains.ts:69`,
  `:324` (`PUT …/excluded`).
- Demo: `apps/bonzaiwork/src/backend/demo/brains.ts:161`, `:178` (`excluded: ["Dagboek"]`), `:519`, `:603`.
- De eerste start geeft geen uitgesloten mappen mee: `apps/bonzaiwork/src/features/onboarding/first-start.ts:38`.

**B2. De route en het register**
- `packages/bonzaiwork-brains/src/server-hooks.ts:1368-1374` (`PUT /bonzaiwork/brains/:workspaceId/excluded`), via
  `personalOnly` `:1231-1234` (een gedeelde laag: `409 receive_only`). Daarna `refreshPolicies` (`:1226`).
- Bij het aanmaken: `server-hooks.ts:936-959` (`excluded` in de body).
- In de lijst van breinen: `server-hooks.ts:1446`. Register: `packages/bonzaiwork-brains/src/registry.ts:37`.

**B3. Geschiedenis en versturen (`sync.ts`, `trust.ts`)**
- `packages/bonzaiwork-brains/src/sync.ts:584-600` `setExcluded`: alleen gewone mapnamen (`normalPath`, geen
  `*?[]:\`). Schrijft `info/exclude`, haalt de map uit de index (niet van schijf), `keepRefusedOut`, en legt vast
  als "Mappen uitgesloten". Geen controle tegen `10 Projects` of een werkmap. Geen herschrijven van de oude
  geschiedenis.
- `sync.ts:513-516` (`refuses`), `:531-535` (`writeLocalExcludes` met `personalExcludes`), `:52`, `:93`, `:1974`,
  `:2004-2012` (veld en `initLocal`).
- `packages/bonzaiwork-brains/src/trust.ts:227` (`Refusal` met `"excluded"`), `:271-279` (`inExcluded`, met
  `pathKeys`: hoofdletters, NFKC, korte namen alleen voor de mappen van de engine), `:285-301` (`personalRefuses`,
  punt 5), `:399` (`ALWAYS_EXCLUDED_FOLDERS`), `:402-417` (`personalExcludes`).
- Alleen voor het persoonlijke brein: `sync.ts:533` (`kind === "personal"`), `:586` (`this.receives`).

**B4. De regels voor de engine**
- `packages/bonzaiwork-brains/src/server-hooks.ts:412-435` (`enginePolicies`): per map `read:<map>/*` en
  `edit:<map>/*` deny, **relatief**, dus in elk gesprek. Het persoonlijke brein zelf staat dicht op het volledige
  pad via `closedFolders` (`:388-391`, `:422-425`). In Mijn agent maakt de engine een pad binnen de map relatief,
  dus daar is het brein open op de uitgesloten mappen na.
- Gemeten (niet door mij): `docs/bonzaiwork/to-do/delen-op-verzoek-metingen.md:74-75` (een werkmap leest zijn eigen
  bestanden, `../../SOUL.md` is dicht), `:135`, `:263` (grep en glob toetsen het patroon, niet het pad);
  `docs/bonzaiwork/project-breinen-fase0.md:358-364` (`grep GEHEIM .` vindt de inhoud in `Dagboek/`; de regel geldt
  in elk project).

**B5. De hulpmiddelen van het persoonlijke brein**
- `packages/bonzaiwork-brains/src/mcp.ts:25` (`excluded()`), `:134-137` (zoeken slaat de mappen over, op kleine
  letters, zonder NFKC), `:229`, `:251` (`brainPath` met de lijst). Wordt gevuld via `server-hooks.ts:609`.
- `packages/bonzaiwork-brains/src/personal.ts:108-125` (`brainPath`: "Deze map is uitgesloten …").
- Deze hulpmiddelen vragen geen toestemming: alleen `brein_zoeken`, `brein_lezen` en dromen staan op `ask`
  (`server-hooks.ts:45-50`).

**B6. Bijwerken vanaf een ander apparaat**
- `sync.ts:864-947` (`incomingAllowed`, `landing`, `refusedIncoming`; de uitzondering voor een uitgesloten map op
  `:941-943`), `:964-990` (`landsOnUnshared`), `:770-785` (`keepOutside` / `putBackOutside`). Dat laatste geldt
  ook voor de mappen van de engine en bijlagen, dus het blijft ook zonder deze functie nodig.
- Melding: `packages/bonzaiwork-brains/src/messages.ts:109-113`.
- G59 vastgelegd als bekend gedrag: `packages/bonzaiwork-brains/test/sync.test.ts:1754-1757`.
- G59 en G60: `docs/bonzaiwork/to-do/delen-op-verzoek-afwijkingen.md:175-176`.

**B7. Tests**
- `packages/bonzaiwork-brains/test/sync.test.ts`: describe-blokken op `:1528`, `:1594`, `:1717`, `:1955`, `:2181`
  (deels).
- `packages/bonzaiwork-brains/test/personal.test.ts:43-59`, `:156`, `:277-311`, `:453-474`;
  `test/units.test.ts:218`; `test/server-hooks.test.ts:288`; `e2e/brains.e2e.ts:212` (alleen aangemaakt met
  `Dagboek`, niet gecontroleerd).
- App: `excluded: []` in de fixtures van `turn-line.test.tsx`, `home/model.test.ts`, `onboarding/gate.test.ts`,
  `brain/model.test.ts`, `backend/demo/brains.test.ts`, `backend/live/brains.test.ts`.

**B8. Documentatie**
- Plan: `docs/bonzaiwork/to-do/delen-op-verzoek.md:60`, `:265` (Q), `:274-283` (§9b).
- Bouwplan: `docs/bonzaiwork/to-do/delen-op-verzoek-bouwplan.md:100`, `:390`, `:415`, `:428`.
- Contract: `docs/bonzaiwork/frontend-contract.md:492` ("mappen die de AI niet opent").
- Oud plan met de beloofde eerlijke zin: `docs/bonzaiwork/project-breinen-plan.md:333-341`.
- `docs/bonzaiwork/release-notes.md:39` (oude overgang; "Uitgesloten mappen gaan open").

**B9. Kennisbank**
- Geen besluit over uitgesloten mappen. Alleen
  `docs/bonzaiwork/kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md:138` ("Een privémap in het project"
  niet gekozen, als vervanging van de werkmap). Twee apparaten op één persoonlijke repository: "niet getest;
  beoordelen vóór de livegang" (`:112`).
