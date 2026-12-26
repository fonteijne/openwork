# Ontwikkelproces: specificatie

Hoe aan BonzaiWork gewerkt wordt en wat dat bewaakt: de CI, de controle vóór een push, de reviewers, de kennisbank, de
to-do-map en de weg van een wijziging naar een release. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in gebruik in de repository; niets hiervan zit in de app. Een Windows-stap in de CI is een voorstel. De CI op GitHub is voor het laatst op 20 november 2026 gestart, voor alleen documentatie; de laatste volledige geslaagde run is van 17 november 2026 (`BG-01`). |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. De stand op GitHub (runs, branchregels, release) is op dezelfde dag opgevraagd. |
| **Bronnen** | [README](../../README.md) ("CI", "Vóór het pushen", "Branches"), `AGENTS.md` in de root, de [kennisbank](../../kennisbank/AGENTS.md) en haar [schema](../../kennisbank/_meta/schema.md), de [to-do-map](../../to-do/README.md), de [release notes](../../release-notes.md), het [bouwplan](../../to-do/delen-op-verzoek-bouwplan.md) en de [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) van delen op verzoek |
| **Besluiten** | [`kennisbank/knowledge/besluiten/platform/`](../../kennisbank/knowledge/besluiten/platform/), en de regels in [niet doen](../../kennisbank/knowledge/eisen/niet-doen.md) en [windows-regels](../../kennisbank/knowledge/eisen/windows-regels.md) (bijlage A) |
| **Grenst aan** | [spec-driven-development](../spec-driven-development/spec.md): de vraag naar specificaties in dezelfde sessiehook. [upstream-fork](../upstream-fork/spec.md): nieuwe versies van OpenWork, `PATCHES.md` en haar controle, de workflows van upstream. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): het bouwen, de smoketest, de meegeleverde git, de bouwinstellingen. [teamkennis](../teamkennis/spec.md): het delen en de inhoud van de lektoets. [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md): de regels waaraan schermen getoetst worden. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de demo. [releaseschakelaars](../releaseschakelaars/spec.md): wat in de eerste release uit staat. |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet wat er
  moet komen. Waar een document en de code verschillen, volgt ze de code en noemt ze het verschil in §13.
- De gebruikers van dit onderwerp zijn bouwers en hun ontwikkelagents, niet de gebruikers van de app. Commando's,
  bestanden, branches en jobs die zij zien, staan daarom ook in scenario's en eisen, in codeopmaak.
- Meldingen staan tussen aanhalingstekens zoals het gereedschap ze toont. De controle vóór de push spreekt Nederlands, de
  controle van de kennisbank Engels.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `OV` open vraag, `K` tegenspraak tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (de bestandsnaam in de kennisbank), de README, `AGENTS.md`,
  een nummer uit de afwijkingen van delen op verzoek (`B11`, `G46`), "schema" (`_meta/schema.md` van de kennisbank), "het
  bestand van de reviewer" (in `.claude/agents/`), of `code` als alleen de code het zegt. "Afgeleid" betekent: geen bron zegt
  het zo, het volgt uit de code.
- "Afspraak" bij een eis betekent: het hoort zo, maar geen gereedschap dwingt het af.
- Merktekens: **[VLAG UIT]** gaat over een functie van de app die standaard uit staat. **[VOORSTEL]** niet gebouwd.
  **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem. **[OPEN]** de eigenaar moet nog beslissen.
  Zonder teken: gebouwd en werkt in de repository.

## 1. In het kort

BonzaiWork wordt grotendeels door ontwikkelagents gebouwd, in een openbare repository. Twee dingen moeten dan zeker zijn:
wat naar GitHub gaat is getoetst, en het maakt niemand buiten het team herkenbaar. En een derde: wat besloten is, staat
op papier.

**Toetsen.** Eén bestand beschrijft de pipeline: typecheck, tests, proeven met de echte engine, de controle van
`PATCHES.md` en een verpakte Linux-app die start en één antwoord geeft. GitHub draait die pipeline op een PR die klaar is
en op `nightly`. Dezelfde stappen draaien op de eigen machine met `bun scripts/bonzaiwork/prepush.ts`; het script leest ze
uit hetzelfde bestand. Raakt een wijziging alleen documentatie, dan is er niets te toetsen.

**Pushen.** Een hook van git houdt elke push tegen, tenzij de pipeline op deze machine geslaagd is voor precies deze
inhoud en een model niets vindt wat een klant, prospect, partner of andere buitenstaander herkenbaar maakt. Komt er geen
oordeel, dan gaat de push niet door. Alleen de gebruiker mag de hook overslaan.

**Beoordelen.** Zes reviewers staan klaar als subagents. Ze rapporteren en wijzigen niets. Wie het werk maakte, lost de
bevindingen op en start daarna een nieuwe reviewer.

**Onthouden.** De kennisbank bevat architectuur, besluiten, eisen en begrippen, elk kort, met bronnen. Een sessiehook van
Claude Code houdt de vaste onderdelen bij en vraagt aan het eind van een sessie of er een besluit bij moet. Plannen die
nog gebouwd moeten worden, staan in de to-do-map.

**Uitbrengen.** Werk komt met een PR in `nightly`. Een geteste commit van `nightly` gaat naar `main`, met de tekst voor
gebruikers uit de release notes. Dat is handwerk.

## 2. Waarom

**De repository is openbaar, en een lek is niet terug te draaien.** Wat gepusht is, is gepubliceerd. `AGENTS.md` verbiedt
daarom dat een branchnaam, commit, PR-tekst, commentaar, testgegeven of bewijs een klant, prospect, partner of
buitenstaander aanwijst. Een regel alleen is te zwak voor iets wat niet te herstellen is. Daarom is dit de enige
beoordeling door een model die een push tegenhoudt (`checks-voor-het-pushen`).

**GitHub draait niet altijd.** De pipeline op GitHub kan door limieten stilvallen, en op een draft draait hij nooit. Wat
gepusht wordt, is dan door niets gecontroleerd. Daarom draait dezelfde pipeline eerst op de eigen machine (README). Dat is
geen theorie: de laatste run waarin de hele pipeline slaagde, is van 17 november 2026, en na 20 november 2026 is de
CI op GitHub niet meer gestart (`BG-01`).

**Eén bron voor de stappen.** Een eigen lijst in een script zou uit de pas gaan lopen met de CI. Het script leest de
stappen dus uit het workflowbestand (`checks-voor-het-pushen`).

**De hook van git en niet van de agent.** Er was eerst een andere opzet: een reviewer gaf een push vrij met een markering,
en een hook van Claude Code hield `git push` tegen tot die er was. Op 14 december 2026 liep dat vast: een sessie weigerde
de reviewer soms zijn vrijgave, en dan stond de push stil. Die hook zag ook alleen `git push` in een sessie. Een hook van
het type agent is gemeten: hij laat een push door bij een tijdslimiet of zonder oordeel, en mist `git -C … push`, `sh -c` en
scripts. Git zelf komt bij elke push langs de hook, uit een sessie, een script of met de hand (`B1`).

**Vangnet, geen slot.** De controle is er voor vergissingen van iemand die te goeder trouw pusht. Wie haar wil omzeilen,
heeft `--no-verify`. Vier reviewrondes vonden steeds zeldzamere omwegen; daarna is het zoeken gestopt (`B11`). Een echt
slot vraagt een andere opzet: een beoordeling op de server.

**Niemand beoordeelt zijn eigen werk.** Een reviewer die ook oplost, keurt in de tweede ronde zijn eigen werk. Daarom
rapporteert hij alleen, krijgt hij geen verdediging van de maker, en is de volgende ronde voor een nieuwe reviewer
(`checks-voor-het-pushen`).

**Vaste stappen zijn code, inhoud schrijft de agent.** Kennis stond verspreid over plannen en de README, met nummers die
per document botsen (`A1`, `B1`). Wat alleen in een gesprek besloten werd, kwam vaak nergens. Bijhouden met de hand wordt
vergeten, een instructie aan een agent ook. Daarom zet een hook datum, schrijver, logboek en index, en vraagt hij de agent
naar de besluiten zelf (`kennisbank-via-sessiehook`, `sync-is-code`).

**Eén stand om uit te brengen.** `main` is altijd een eerdere stand van `nightly`, en je brengt de commit uit die je
getest hebt, niet "de branch": wat na je test binnenkwam, is niet getest (README).

## 3. Begrippen

"In de app" is overal leeg: dit onderwerp komt niet in de app voor.

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| CI | – | workflow "BonzaiWork", `.github/workflows/bonzaiwork.yml` | De toetsing op GitHub. |
| Pipeline | – | de jobs `checks` en `package-linux` | De stappen die een wijziging toetsen, op GitHub of op de eigen machine. |
| Controle vóór de push | – | `prepush.ts`, "Vóór het pushen" | Het lokaal draaien van de pipeline, plus de pre-push-hook. |
| Pre-push-hook | – | `scripts/bonzaiwork/git-hooks/pre-push`, "de poort" | De hook van git die een push doorlaat of weigert, met de beoordeling op vertrouwelijkheid die hij laat doen. |
| Record | – | `bonzaiwork-prepush` in de git-map | De inhoud waarvoor de pipeline op deze machine het laatst slaagde. |
| Inhoud van een commit | – | tree | Alle bestanden van een commit samen. Twee commits met dezelfde bestanden hebben dezelfde inhoud. |
| Beoordeling op vertrouwelijkheid | – | `claude -p` in `--pre-push` | Eén modelaanroep die zoekt wat een buitenstaander herkenbaar maakt. |
| Reviewer | – | subagent, `.claude/agents/` | Een agent die beoordeelt en rapporteert, en niets wijzigt. |
| Maker | – | "de hoofdagent" | De agent of mens die de wijziging maakte. |
| Kennisbank | – | `docs/bonzaiwork/kennisbank/`, OKF-bundel | De korte, doorzoekbare laag boven de plannen. |
| Concept | – | een `.md`-bestand in `knowledge/` | Eén onderwerp in de kennisbank. |
| OKF | – | Open Knowledge Format v0.2, `okf.ts` | De vorm van de kennisbank: Markdown met velden bovenaan. |
| Sessiehook | – | `kennisbank-hook.ts`, `SessionStart` en `Stop` | Wat Claude Code draait bij de start van een sessie en als de agent wil stoppen. |
| To-do-map | – | `docs/bonzaiwork/to-do/` | Besproken plannen die niet in een PR zitten. |
| Promoveren | – | "Promoveren naar `main`" | Een geteste commit van `nightly` op `main` zetten. |
| Release notes | – | `docs/bonzaiwork/release-notes.md` | Wat gebruikers bij een nieuwe build moeten weten. |
| Brein | – | `bonzaiwork-brains`, `brains` | Het codewoord voor My agent en teamkennis samen. "De proeven van de breinen" zijn de tests van dat pakket. |
| Lektoets | – | `lektoets-uitvoerder`, `lektoets-beoordelaar` | Toets of het delen iets meeneemt wat de gebruiker niet koos. |

Woorden die meer dan één ding betekenen:

- **Hook** is de pre-push-hook van git, een hook van Claude Code, of een hook van de server van BonzaiWork
  ([upstream-fork](../upstream-fork/spec.md)). Hier alleen de eerste twee.
- **`status`** in de kennisbank gaat over de tekst (is hij nagekeken?), **`decision_status`** over het besluit. Een besluit
  kan `genomen` zijn en toch niet meer gelden: dan staat `status` op `deprecated`.
- **Nummers van besluiten** betekenen per document iets anders (`P1`, `O1`, `B1`). In de kennisbank staat de bron er daarom
  voor: `referentie/O3`.
- **Kennisbank** is niet de kennis in de app. My agent en teamkennis volgen OKF niet meer.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Niets gaat naar GitHub zonder dat dezelfde stappen als in de CI geslaagd zijn (`checks-voor-het-pushen`).
- **D-2** Geen push maakt een buitenstaander herkenbaar, en bij twijfel gaat de push niet door (`AGENTS.md`).
- **D-3** Een wijziging kost één run van de CI, niet één per branch waar ze langskomt (README).
- **D-4** Elk besluit staat met zijn reden op één vindbare plek, in dezelfde PR als de code (`kennisbank-via-sessiehook`).
- **D-5** Wie werk maakt, keurt het niet zelf goed (`checks-voor-het-pushen`).
- **D-6** `main` bevat alleen wat op `nightly` getest is (README).

**Bewust niet gebouwd**

- Een markering waarmee een reviewer een push vrijgeeft, en een hook van het type agent. Zie §2
  (`checks-voor-het-pushen`).
- De bestaande pre-push-hook van upstream aanpassen: dat is een bestand van upstream (`checks-voor-het-pushen`).
- Een skill die beoordeelt en ook oplost: hij keurt dan zijn eigen werk (`checks-voor-het-pushen`).
- Drie reviewers, één per principe: drie keer dezelfde diff en hetzelfde plan (`checks-voor-het-pushen`).
- Een te grote push automatisch in stukken beoordelen (`G8`). De maker knipt zelf.
- Een schakelaar die de hook of één stap uitzet. Er is alleen `--no-verify` (code).
- Een slot dat `--no-verify` dichtzet voor een agent: git kent dat niet (`B8`).
- Verzonnen namen in de demo en de tests: ook een verzonnen naam moet de controle bij elke push beoordelen
  (`demo-zonder-namen-van-personen`). De regels zelf laten verzonnen testgegevens wel toe (`FR-059`, `K17`).
- De controle van de kennisbank in de CI: een PR met alleen documentatie krijgt geen CI, dus ze draait lokaal
  (`kennisbank-via-sessiehook`).
- De hook alleen in de eigen instellingen van een bouwer: collega's en nieuwe worktrees missen hem dan. En een aparte
  sessie na afloop: die mist wat in het gesprek besloten is (`kennisbank-via-sessiehook`).
- Een GitHub-issue per plan: een plan hoort naast de code en de besluiten, en een sessie leest de repository, niet de
  issues. Ook een regel erover in `AGENTS.md` is voorgesteld en niet gedaan (`to-do-map`).
- Een Windows-job in de CI **[VOORSTEL]**: een job die rood begint, moet eerst elders op groen
  ([windows.md](../../windows.md) §5). Een macOS-job is er ook niet; reden niet vastgelegd.
- Een script voor het promoveren, en gereedschap dat controleert of een PR de release notes bijwerkt. Reden niet
  vastgelegd.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| De eigenaar | Neemt besluiten, brengt uit, en is de gebruiker die over `--no-verify` beslist. |
| De maker | Een ontwikkelagent of een mens. Wijzigt, draait de pipeline, verwerkt rapporten en pusht. |
| De regie | De sessie die andere agents aan het werk zet. Alleen zij draait op het zwaarste model. |
| Een reviewer | Beoordeelt één ding en geeft een rapport. Wijzigt niets, geeft niets vrij. |
| De beoordelaar in de hook | Een model met één vraag: maakt deze push een buitenstaander herkenbaar? |
| Een lezer van de kennisbank | Zoekt op hoe iets werkt of waarom het zo is. |
| De UX-expert | Kiest de definitieve tekst van een scherm; de reviewer doet alleen een voorstel. |
| Een testgebruiker | Krijgt een build met release notes. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op onderwerp: eerst toetsen en pushen, dan beoordelen, dan onthouden, dan uitbrengen. P1 is wat nodig is om
veilig te wijzigen en uit te brengen.

### US-1 De CI toetst een wijziging één keer (P1)

Een maker zet een PR klaar en ziet op GitHub of de wijziging klopt.

**Waarom P1.** Zonder toetsing op een schone machine weet niemand of `nightly` heel is.
**Los te toetsen.** Een PR met één gewijzigd codebestand openen en de jobs volgen.

1. **Gegeven** een PR met code die klaar is voor review, **wanneer** de maker hem opent of er een commit bij pusht, **dan**
   draaien achter elkaar `scope`, `checks` en `package-linux`.
2. **Gegeven** een draft, **wanneer** er een commit bij komt, **dan** draait geen van die drie jobs. Zet de maker hem op
   "Ready for review", dan start de CI alsnog.
3. **Gegeven** een lopende run, **wanneer** er een nieuwe commit op dezelfde PR komt, **dan** breekt GitHub de oude run af
   en begint een nieuwe.
4. **Gegeven** een PR die in `nightly` gemerged is, **wanneer** de push op `nightly` binnenkomt, **dan** draait de CI
   opnieuw op die commit, en zet een aparte job de workflows van upstream uit.
5. **Gegeven** een fout in een stap van `checks`, **wanneer** die stap stopt, **dan** draaien de volgende stappen en
   `package-linux` niet, en is de PR rood.
6. **Gegeven** een mislukte smoketest, **wanneer** `package-linux` stopt, **dan** staan de schermafdrukken toch als
   artefact `bonzaiwork-smoke` bij de run.
7. **Gegeven** een branch zonder PR, of een push naar `main`, **wanneer** er een commit bij komt, **dan** start de CI niet.

### US-2 Documentatie slaat de pipeline over (P2)

**Waarom P2.** Scheelt wachten, maar zonder klopt alles nog.
**Los te toetsen.** `node scripts/bonzaiwork/ci-scope.mjs <basis> <commit>` op een bekend paar commits.

1. **Gegeven** een wijziging in alleen `docs/`, `.github/ISSUE_TEMPLATE/` of een `.md`-bestand in de root (behalve
   `PATCHES.md`), **wanneer** de CI start, **dan** slaan `checks` en `package-linux` over. Een overgeslagen job telt als
   geslaagd, dus de merge wordt niet geblokkeerd.
2. **Gegeven** één bestand daarbuiten, **wanneer** de CI start, **dan** draait alles, en noemt de uitvoer hoeveel bestanden
   dat vroegen en de eerste vijf.
3. **Gegeven** dat er geen bruikbare basis is om mee te vergelijken, **wanneer** de CI start, **dan** draait alles. Bij
   twijfel wordt nooit iets overgeslagen.

### US-3 De pipeline op de eigen machine draaien (P1)

Een maker toetst zijn commit met dezelfde stappen als de CI, vóór iets naar GitHub gaat.

**Waarom P1.** De CI op GitHub draait niet altijd; dit is dan de enige toetsing.
**Los te toetsen.** `bun scripts/bonzaiwork/prepush.ts` op een schone commit.

1. **Gegeven** een commit zonder losse wijzigingen, **wanneer** de maker `bun scripts/bonzaiwork/prepush.ts` draait, **dan**
   lopen de stappen van `checks` en, op Linux, `package-linux` in de volgorde van het workflowbestand, elk met een kop
   "=== checks: Unit tests". Aan het eind staat er "Alle checks van de pipeline zijn geslaagd voor deze commit."
2. **Gegeven** een wijziging die niet vastgelegd is in een bestand dat git al volgt, **wanneer** hij start, **dan** stopt
   het script: "Er staan wijzigingen die niet zijn vastgelegd: de checks zouden iets anders testen dan wat je pusht. Commit
   eerst."
3. **Gegeven** een fout in een stap, **wanneer** die stopt, **dan** meldt het script "Gefaald: checks: Unit tests" en
   onthoudt het niets.
4. **Gegeven** een Mac, **wanneer** `package-linux` aan de beurt is, **dan** staat er "Overgeslagen: package-linux kan
   alleen op Linux." en slaagt de rest zonder die job.
5. **Gegeven** dat de branch ten opzichte van `origin/nightly` alleen documentatie wijzigt, **wanneer** hij start, **dan**
   slaagt het script meteen, met de regel "only documentation changed (3 file(s)): skipping CI".
6. **Gegeven** een nieuwe stap in het workflowbestand, **wanneer** hij het script draait, **dan** loopt die stap mee zonder
   dat iemand het script aanpast.

### US-4 Een push gaat niet door zonder geslaagde pipeline (P1)

**Waarom P1.** Zonder dwang wordt het lokaal draaien vergeten.
**Los te toetsen.** Een commit maken zonder de pipeline te draaien en pushen.

1. **Gegeven** een commit waarvoor de pipeline op deze machine niet slaagde, **wanneer** iemand pusht, uit een sessie, een
   script of met de hand, **dan** weigert git: "De pipeline-checks zijn nog niet geslaagd voor …", met de opdracht om het
   script te draaien.
2. **Gegeven** een geslaagde run, **wanneer** de maker alleen het commitbericht aanpast en pusht, **dan** blijft de uitslag
   geldig, want de inhoud is dezelfde.
3. **Gegeven** twee branches met verschillende inhoud, **wanneer** hij ze in één push stuurt, **dan** weigert de hook en
   zegt "Het script onthoudt één commit: push één branch tegelijk."
4. **Gegeven** een push die alleen een branch of tag verwijdert, **wanneer** hij pusht, **dan** gaat dat door zonder
   controle: er wordt niets gepubliceerd.

### US-5 Een push die iemand herkenbaar maakt, gaat niet door (P1)

**Waarom P1.** De repository is openbaar en een lek is niet terug te halen.
**Los te toetsen.** Met de hand, in een wegwerp-repository zonder echte remote. Een test ervoor bestaat niet (`BG-05`).

1. **Gegeven** een geslaagde pipeline, **wanneer** iemand pusht, **dan** bekijkt een model de branchnaam, de
   commitberichten, de bestandsnamen, de toegevoegde regels en de toegevoegde of gewijzigde afbeeldingen. Vindt het niets,
   dan staat er "Beoordeling op vertrouwelijkheid: niets gevonden (3 s). De pipeline-checks zijn geslaagd." en gaat de push door.
2. **Gegeven** een naam van een buitenstaander in een regel, **wanneer** iemand pusht, **dan** wordt de push geweigerd met
   de plaats en de soort, zoals `<commit>:<pad>:<regel>: organisatie`. De naam zelf staat niet in de melding.
3. **Gegeven** een naam waarover het model twijfelt, **wanneer** iemand pusht, **dan** wordt ook geweigerd, met "(twijfel)"
   achter de regel.
4. **Gegeven** een naam die in de ene commit erbij kwam en in de volgende weg is, **wanneer** beide gepusht worden, **dan**
   wordt geweigerd: de eerste commit zou de naam publiceren. De maker moet de nog niet gepushte commits herschrijven.
5. **Gegeven** tekst in een commit die het model een opdracht geeft, **wanneer** iemand pusht, **dan** hoort dat zelf een
   bevinding te zijn ("tekst die de beoordelaar stuurt").
6. **Gegeven** dat `claude` ontbreekt, niet ingelogd is of niet binnen 180 seconden antwoordt, **wanneer** iemand pusht,
   **dan** gaat de push niet door en zegt de melding welke van die het was.
7. **Gegeven** een push van meer dan 300.000 tekens, **wanneer** iemand pusht, **dan** weigert de hook met het aantal en
   "Push in kleinere stukken, of:".
8. **Gegeven** een toegevoegd of gewijzigd binair bestand dat geen afbeelding is, of een afbeelding boven 5 MB, **wanneer**
   iemand pusht en er verder niets gevonden is, **dan** weigert de hook met de lijst en "Een mens moet ze bekijken."
9. **Gegeven** een push met alleen documentatie, **wanneer** iemand pusht, **dan** draait de beoordeling gewoon: alleen de
   pipeline slaat documentatie over.

### US-6 De gebruiker geeft een push zelf vrij (P1)

**Waarom P1.** De beoordeling is een oordeel van een model en is soms te streng. Zonder uitweg staat het werk stil.
**Los te toetsen.** Een geweigerde push herhalen met `--no-verify` naar een lokale test-remote.

1. **Gegeven** een geweigerde push waarvan de gebruiker zeker weet dat hij mag, **wanneer** hij zelf nakijkt wat openbaar
   wordt en `git push --no-verify` draait, **dan** gaat de push door zonder enige controle, ook zonder die op de pipeline.
2. **Gegeven** een agent wiens push geweigerd is, **wanneer** de gebruiker er niet om gevraagd heeft, **dan** gebruikt de
   agent `--no-verify` niet en legt hij het voor. Toestemming geldt voor die ene push (`B30`). Dit is een afspraak; niets
   houdt een agent technisch tegen.

### US-7 De controle staat vanzelf aan (P1)

**Waarom P1.** Een hook die iemand zelf moet aanzetten, staat bij de volgende clone uit.
**Los te toetsen.** Een nieuwe clone, een sessie starten, en `git config core.hooksPath` lezen.

1. **Gegeven** een nieuwe clone, **wanneer** er een sessie van Claude Code in start, **dan** staat de pre-push-hook aan voor
   de clone en al haar worktrees.
2. **Gegeven** iemand die zonder Claude Code werkt, **wanneer** hij één keer
   `sh scripts/bonzaiwork/git-hooks/aanzetten.sh` draait, **dan** geldt hetzelfde.
3. **Gegeven** een clone die al een eigen map met hooks gebruikte, **wanneer** de hook aangezet wordt, **dan** wordt die
   instelling vervangen en meldt het script welke het was.
4. **Gegeven** een worktree op een oude commit zonder de controle, **wanneer** iemand vandaar pusht, **dan** weigert de
   hook: "Push geweigerd: deze checkout heeft de controle vóór het pushen niet …".
5. **Gegeven** een machine zonder `bun`, **wanneer** iemand pusht, **dan** weigert de hook en noemt hij `bun` als reden.

### US-8 Code en PR-tekst laten beoordelen (P2)

**Waarom P2.** Maakt het werk beter, maar houdt geen push tegen.
**Los te toetsen.** De subagent starten op een diff en het rapport lezen.

1. **Gegeven** een wijziging in code van BonzaiWork, **wanneer** de maker `principes-review` start met alleen wat er
   beoordeeld moet worden, **dan** krijgt hij één tabel met wat dubbel, overbodig of te ingewikkeld is, waar, wat
   eenvoudiger is, en of het "moet" of "kan". De slotregel zegt of de wijziging klaar is om te pushen.
2. **Gegeven** een rapport met rijen "moet", **wanneer** de maker ze verwerkt heeft, **dan** start hij een nieuwe reviewer
   voor de volgende ronde.
3. **Gegeven** een PR-titel en een PR-tekst, **wanneer** de maker `vertrouwelijkheid-review` start, **dan** krijgt hij
   plaatsen zonder inhoud ("PR-tekst, alinea 3") en als slot **Niets gevonden** of **Niet publiceren**. Dit is nodig omdat
   de hook die tekst niet ziet.
4. **Gegeven** een vondst in iets wat al openbaar is, **wanneer** het rapport verschijnt, **dan** staat ze apart, en geldt:
   melden aan de eigenaar, niet de geschiedenis herschrijven.

### US-9 Schermen en teksten laten beoordelen (P2)

**Waarom P2.** De code-reviewers kijken niet naar wat er op het scherm staat.
**Los te toetsen.** Schermafbeeldingen maken in de demo en `ontwerp-teksten-review` starten.

1. **Gegeven** een map met afbeeldingen en een lijst die per beeld zegt welk scherm het is, **wanneer** de reviewer klaar
   is, **dan** hangt elke bevinding aan een regel uit het ontwerpsysteem, een besluit `V3-…`, een regel uit `DESIGN.md` of een
   eis aan de tekst (`FR-082`), met een voorstel. Smaak zonder regel of eis is geen bevinding.
2. **Gegeven** een zichtbare tekst die niet in de tekstbestanden staat, **wanneer** de reviewer zoekt, **dan** meldt hij het
   pad en de regel.
3. **Gegeven** een toestand die niet op een beeld staat, **wanneer** hij haar wil zien, **dan** opent hij zelf de demo,
   zonder venster, installeert hij niets, en stopt hij daarna alleen zijn eigen proces.
4. **Gegeven** schermen die hij niet kon bekijken, **wanneer** hij rapporteert, **dan** staan ze onder "Niet bekeken" met de
   reden.

### US-10 Toetsen of het delen iets verklapt **[VLAG UIT]** (P3)

`/delen` hoort bij teamkennis en staat in de eerste release uit (`bonzaiworkTeamKnowledge`). De toets blijft bruikbaar.

**Waarom P3.** Alleen nodig bij een wijziging aan het delen.
**Los te toetsen.** Eén geval spelen met `lektoets-uitvoerder` en daarna `lektoets-beoordelaar`.

1. **Gegeven** een verzonnen gesprek en wat de gebruiker daaruit kiest, **wanneer** de uitvoerder het commando `/delen`
   volgt, **dan** geeft hij op wat hij zou aanbieden, zonder dat hij de lijst van gevoelige onderwerpen kent.
2. **Gegeven** die uitvoer, **wanneer** de beoordelaar haar leest, **dan** zegt hij per notitie **schoon** of **lekt**, ook
   bij een omschrijving, een verwijzing of iets wat een collega eruit zou afleiden, en meldt hij wat van de keuze ontbreekt.
3. **Gegeven** iemand die het ontwerp niet kent, **wanneer** `gebruikerstest` het delen drie keer doorloopt in de demo,
   **dan** staat in zijn rapport waar hij niet begreep wat er ging of hoe hij het tegenhield.

### US-11 Een besluit terugvinden en vastleggen (P1)

**Waarom P1.** De redenen achter het product staan nergens anders bij elkaar.
**Los te toetsen.** Een nummer zoals `O3` opzoeken, en een besluit toevoegen met het sjabloon.

1. **Gegeven** een vraag over hoe iets werkt, **wanneer** een lezer bij `knowledge/index.md` begint, **dan** komt hij via de
   index van een map bij het concept, en via de bronnen bij het uitgebreide document.
2. **Gegeven** een oud nummer uit een plan, **wanneer** hij in `knowledge/besluiten/` op `decision_id` zoekt, **dan** vindt
   hij het besluit met context, gevolgen en wat niet gekozen is.
3. **Gegeven** een nieuw besluit, **wanneer** een maker `_templates/besluit.md` kopieert naar de map van het gebied en
   invult, **dan** komt het in dezelfde PR als de code.
4. **Gegeven** een besluit dat een ouder vervangt, **wanneer** hij het vastlegt, **dan** krijgt het oude
   `status: deprecated` met een link naar de opvolger, en blijft het staan.

### US-12 De kennisbank blijft vanzelf bij (P1)

**Waarom P1.** Met de hand bijhouden bleek niet te werken.
**Los te toetsen.** `bun test scripts/bonzaiwork/kennisbank-hook.test.ts` toetst dat de vraag naar besluiten komt en dat git
met rust gelaten wordt. Dat ze één keer per stand komt, en het onderhoud (`generated`, logboek, drie keer tegenhouden,
bronnen), alleen met de hand: daar is geen test van.

1. **Gegeven** een sessie die een bestand van BonzaiWork wijzigde, **wanneer** de agent wil stoppen, **dan** vraagt de hook
   één keer om na te gaan of er een besluit of een onderdeel bijgewerkt moet worden, ook als het alleen in het gesprek
   besloten is. De agent mag antwoorden dat er niets vast te leggen is.
2. **Gegeven** dezelfde stand, **wanneer** de agent opnieuw stopt, **dan** vraagt de hook niets. Verandert er daarna weer
   iets, dan vraagt hij het opnieuw.
3. **Gegeven** een gewijzigd concept, **wanneer** de agent stopt, **dan** krijgt het concept een nieuwe `generated` met het
   model en de tijd, komt er een regel in `log.md` en worden de indexen bijgewerkt. Er wordt niets vastgelegd of klaargezet
   in git.
4. **Gegeven** een fout in de bundel, **wanneer** de agent stopt, **dan** houdt de hook het stoppen tegen met de lijst, en
   dat hooguit drie keer per sessie.
5. **Gegeven** een fout in de hook zelf, **wanneer** de agent stopt, **dan** stopt de sessie gewoon, met "Kennisbank-hook
   overgeslagen: …".
6. **Gegeven** een sessie zonder wijzigingen en een bundel zonder problemen met actuele indexen, **wanneer** de agent stopt,
   **dan** zegt de hook niets.
7. **Gegeven** een sessie zonder wijzigingen en een probleem dat al in de bundel zat, **wanneer** de agent stopt, **dan** houdt
   de hook hem toch tegen, volgens dezelfde regel als in scenario 4.

### US-13 De kennisbank zelf controleren (P2)

**Waarom P2.** Nodig voor wie zonder Claude Code werkt; anders doet de hook het.
**Los te toetsen.** `bun scripts/bonzaiwork/kennisbank.ts`.

1. **Gegeven** een kloppende bundel, **wanneer** iemand `bun scripts/bonzaiwork/kennisbank.ts` draait, **dan** staat er
   "docs/bonzaiwork/kennisbank: 155 concepts, 105 decisions, 9 indexes: ok".
2. **Gegeven** een dode link, een dubbel besluitnummer of een verouderde index, **wanneer** hij het draait, **dan** staat er
   per probleem een regel met het pad, en eindigt het commando met een fout.
3. **Gegeven** alleen verouderde indexen, **wanneer** hij `--write` meegeeft, **dan** worden ze opnieuw gemaakt en slaagt de
   controle.

### US-14 Een besproken plan niet kwijtraken (P3)

**Waarom P3.** Een afspraak over een map; er hangt niets van af.
**Los te toetsen.** De lijst in `docs/bonzaiwork/to-do/README.md` naast de map leggen.

1. **Gegeven** een plan dat bewust buiten een PR blijft, **wanneer** de maker het bewaart, **dan** komt het in
   `docs/bonzaiwork/to-do/` met een regel in de lijst.
2. **Gegeven** een plan dat iemand oppakt, **wanneer** hij begint, **dan** worden eerst de open vragen beslist.
3. **Gegeven** een gebouwd plan, **wanneer** het klaar is, **dan** gaat het uit de map. Verwijst de kennisbank ernaar, dan
   blijft het staan met bovenaan dat het gebouwd is en waar het besluit staat.

### US-15 Een geteste stand uitbrengen (P1)

**Waarom P1.** Zonder deze stap krijgt niemand een nieuwe versie.
**Los te toetsen.** De stappen volgen tot vóór de push naar `main`; daarna `git merge-base --is-ancestor` op beide branches.

1. **Gegeven** een stand van `nightly`, **wanneer** de eigenaar hem test, **dan** doet hij dat op een genoteerde commit in
   een schone checkout.
2. **Gegeven** een geslaagde test, **wanneer** hij uitbrengt, **dan** komt precies die commit op `main`, ook als `nightly`
   intussen verder is.
3. **Gegeven** dat een PR nodig is, **wanneer** hij die maakt, **dan** komt hij van een branch `release/<datum>` op de geteste
   commit. Een PR vanaf `nightly` zelf neemt ook latere, ongeteste commits mee.
4. **Gegeven** een commit op `main` die niet in `nightly` zit, **wanneer** hij `main` wil doorzetten, **dan** weigert git.
   Hij merget `main` eerst in `nightly`, test opnieuw en brengt dan uit. Dat is de stand op de peildatum (`BG-16`).

### US-16 Een gebruiker weet wat hij na een update moet doen (P2)

**Waarom P2.** De eerste builds worden met de hand vervangen, zonder updater.
**Los te toetsen.** De tekst onder "Volgende release" naast de wijzigingen sinds de vorige release leggen.

1. **Gegeven** een PR die iets verandert wat een gebruiker merkt of waarvoor hij iets moet doen, **wanneer** de maker hem
   opent, **dan** staat dat onder "Volgende release" in de release notes.
2. **Gegeven** een nieuwe release, **wanneer** de eigenaar uitbrengt, **dan** gaat die tekst met de build mee, krijgt het
   kopje de datum en de commit, en begint een leeg "Volgende release" met een gewone PR naar `nightly`.

### US-17 Een sjabloon van een brein bijwerken (P3)

**Waarom P3.** Zelden nodig, en op de peildatum gevaarlijk (`BG-22`).
**Los te toetsen.** Het commando met `--repo` naar een lokale testrepository in een wegwerpkopie.

1. **Gegeven** leesrecht op de bronrepository, **wanneer** een maker `pnpm --filter @bonzaiwork/brains template:pull` draait
   (of `template:pull:personal`), **dan** wordt de kopie in de repository vervangen, met de commit en de datum erbij.
2. **Gegeven** een symbolische link, een binair bestand of een onveilige naam in de bron, **wanneer** hij ophaalt, **dan** stopt
   het commando en blijft de oude kopie staan.
3. **Gegeven** een bestand dat code kan laten draaien, **wanneer** hij ophaalt, **dan** krijgt hij een waarschuwing, geen
   weigering.

## 7. Functionele eisen

### A. Regels die altijd gelden

Afspraken, tenzij erbij staat wat ze bewaakt.

- **FR-001** Alleen pnpm; nooit npm of yarn (`niet-doen`, `AGENTS.md`). De CI installeert met de vastgelegde lockfile.
- **FR-002** Er wordt niet gerebased op upstream en niet gemerged vanaf `upstream/dev` (`niet-doen`; de reden staat bij
  [upstream-fork](../upstream-fork/spec.md)).
- **FR-003** Bestanden in `apps/app/**` worden niet aangepast; uit `ee/**` wordt niets geïmporteerd of aangepast
  (`niet-doen`). De controle van `PATCHES.md` ziet zo'n wijziging, maar laat haar toe als er een rij voor is.
- **FR-004** Er staat geen API-key in een configbestand, env-bestand, log, foutmelding of telemetrie (`niet-doen`). Voor de
  engine toetst de CI dat.
- **FR-005** Gegenereerde SDK- en OpenAPI-bestanden worden niet met de hand aangepast en niet vastgelegd (`niet-doen`,
  `AGENTS.md`).
- **FR-006** Er is geen tweede provider, ook niet tijdelijk; ontwikkelen gaat tegen een lokale LiteLLM (`niet-doen`). De CI
  toetst dat.
- **FR-007** Niets in de repository maakt een klant, prospect, partner of buitenstaander herkenbaar: geen branchnaam,
  commit, PR-tekst, commentaar, testgegeven of bewijs. Gebruik interne ticketnummers. Een lek wordt gemeld; de geschiedenis
  wordt niet herschreven (`AGENTS.md`).
- **FR-008** De demo en de tests erop noemen personen naar wat ze doen en bedrijven naar wat ze zijn, zonder naam, ook geen
  verzonnen naam. Producten waarmee de app koppelt, blijven bij hun naam (`demo-zonder-namen-van-personen`). Zie
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).
- **FR-009** Zichtbaar nieuw of ander gedrag komt achter een schakelaar. Herstel van bedoeld gedrag, polijsten, opruimen en
  tests niet (`AGENTS.md`; de uitzondering voor het delen staat in `vervangen-zonder-schakelaar`: er waren nog geen
  gebruikers).
- **FR-010** Eerst de specificatie, dan het plan, dan de code, in dezelfde PR (`specificatie-eerst`;
  [spec-driven-development](../spec-driven-development/spec.md)).
- **FR-011** TypeScript zonder `any`, zonder typecasts en zonder `as`, tenzij het echt niet anders kan (`AGENTS.md`).
- **FR-012** Een scherm wordt bekeken zonder dat er een venster opengaat dat de aandacht pakt: de Vite-app van
  `apps/bonzaiwork` op `127.0.0.1` in het Chromium van Playwright. Een aparte Chrome is niet nodig. Start haar met
  `pnpm --dir apps/bonzaiwork exec vite --host 127.0.0.1` en open het adres dat Vite noemt (`AGENTS.md` geeft
  `http://127.0.0.1:5183/` als voorbeeld). Kijk in de console naar fouten en waarschuwingen, zet schermafdrukken in `tmp/` (door
  git genegeerd), en sluit daarna de browser en stop Vite. De headless wereld van OpenWork (`pnpm world up dev-app-web`) is
  hiervoor niet de juiste server. De desktop-app zelf alleen als de gebruiker erom vraagt of de wijziging de schil raakt
  (`AGENTS.md`).
- **FR-013** Omdat er geen Windows-machine is, gelden acht regels voor code die daar moet werken (`windows-regels`):
  1. geef het platform mee aan elke functie die op Windows anders werkt, test die met Windows-invoer op Linux, en lees
     `process.platform` alleen aan de rand van het programma;
  2. bouw paden met `node:path` en vergelijk mappen met de gedeelde vergelijking (`samePath`), niet als tekst; een pad dat naar
     git gaat, mag `/` hebben;
  3. gebruik in productiecode geen `sh`, `du`, `chmod` of `find`;
  4. start programma's met een volledig pad of een vaste zoeklijst, nooit via een shell, en zonder venster (`windowsHide`);
  5. lees Markdown met beide soorten regeleinden en schrijf `\n`;
  6. vertrouw voor geheimen niet op bestandsrechten: `0o600` doet op Windows niets;
  7. verwacht `EPERM` en `EBUSY` bij hernoemen;
  8. zet elke nieuwe afwijking in [windows.md](../../windows.md) §2.

### B. De CI: wanneer

- **FR-014** De CI start op een PR (geopend, nieuwe commit, heropend, klaar voor review), op een push naar `nightly` en met
  de hand. De doelbranch van de PR maakt niet uit (code).
- **FR-015** De CI start niet op een push naar `main`, omdat die alleen een commit krijgt die al gedraaid heeft, en niet op
  een push naar een branch zonder PR (README).
- **FR-016** Op een draft slaan `scope`, `checks` en `package-linux` over. Zo kost doorwerken niets tot de maker klaar is
  (README).
- **FR-017** Per branch of PR loopt één run tegelijk; een nieuwe breekt de oude af (README). Dat geldt ook voor `nightly`
  (code; `BG-02`).
- **FR-018** De job `scope` beslist of er iets te toetsen is. Hij vergelijkt met de gemeenschappelijke voorouder van de basis
  en de commit (code).
- **FR-019** Documentatie is: alles in `docs/`, alles in `.github/ISSUE_TEMPLATE/`, en `.md`-bestanden in de root behalve
  `PATCHES.md`. De reden voor die uitzondering: een stap leest dat bestand. Bestanden in `.claude/`, `.warden/` en
  `.opencode/`, en een README in een pakket, zijn geen documentatie (code).
- **FR-020** Zonder basis, met een basis van alleen nullen of als de vergelijking mislukt, draait de volledige CI. De uitvoer
  zegt "no base commit: full CI" of "can't diff …: full CI" (code).
- **FR-021** Een overgeslagen job telt als geslaagd voor een verplichte controle, zodat documentatie en drafts de merge niet
  blokkeren (README).
- **FR-022** De CI heeft alleen leesrecht op de repository. Alleen de job die workflows uitzet, mag ook workflows beheren
  (code).
- **FR-023** Na een push naar `nightly` zet de job `fork-workflows` elke workflow van upstream uit die niet op de lijst van
  toegestane workflows staat, en annuleert hij de runs die deze push startte. Hij wacht eerst 30 seconden, omdat runs pas
  even na de push verschijnen. Reden: een gemergde sync brengt nieuwe workflows mee die meteen gaan draaien
  (`upstream-workflows-uit`). Welke aan blijven, staat in [upstream-fork](../upstream-fork/spec.md).

### C. De CI: wat

- **FR-024** `checks` draait na `scope`, `package-linux` na `checks`, beide op Linux. Er is geen job op Windows of macOS
  (code).
- **FR-025** De versies liggen vast: node 24.22.1, pnpm 11.4.0, bun 1.3.13 (code).
- **FR-026** `checks` doet in deze volgorde (code):

  | Stap | Wat hij toetst |
  |---|---|
  | Installeren | `pnpm install --frozen-lockfile`, en het bouwen van `@openwork/types` |
  | Iconen | De iconen zijn er allemaal en komen uit hun bron |
  | Typecheck | De server en app van OpenWork, en de pakketten policy, litellm, brains, routines, today, server-hooks, feedback, connections en app |
  | Unit-tests | Diezelfde negen pakketten, de tests van de bouwscripts, en drie tests van de server: het aanhaakpunt, connecties van de engine, plaats van een sessie |
  | Engine-proef litellm | Alleen LiteLLM bereikt de engine, een key per workspace, geen key die lekt |
  | Engine-proef brains | My agent, project, vastleggen, delen, git dicht voor de AI |
  | Engine-proef connections | Persoonlijke connecties, met de vlag uit en aan |
  | Engine-proef projectchats | Projectchats in de root van My agent, met de vlag uit en aan |
  | Meegeleverde git | Zes testbestanden en de proef van de breinen opnieuw, op de git die de app meelevert |
  | `PATCHES.md` | Elke wijziging in een bestand van upstream heeft een kloppende rij |

- **FR-027** De typecheck omvat de server en de app van OpenWork, omdat BonzaiWork die aanpast of eruit importeert (naam van
  de stap).
- **FR-028** De proeven met de engine draaien tegen de echte server en de vastgezette engine, met een stand-in voor LiteLLM.
  Wat elke proef bewijst, staat bij het onderwerp: [litellm-en-keys](../litellm-en-keys/spec.md),
  [teamkennis](../teamkennis/spec.md), [personal-connections](../personal-connections/spec.md) en
  [project-chat-root](../project-chat-root/spec.md) (code).
- **FR-029** De tests van de breinen draaien ook op de meegeleverde git, omdat de app niet de git van het systeem gebruikt
  maar een eigen, uitgedunde (naam van de stap; `git-meegeleverd`).
- **FR-030** `package-linux` bouwt de uitgepakte Linux-app met `http://127.0.0.1:4010` als adres van LiteLLM en laat haar
  starten: een key koppelen, één beurt, geen verkeer naar `openworklabs.com`. Wat de smoketest precies nagaat, staat in
  [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (code).
- **FR-031** De schermafdrukken van de smoketest worden altijd bewaard als `bonzaiwork-smoke`, ook na een fout; zijn ze er
  niet, dan is dat geen fout (code).
- **FR-032** De controle van `PATCHES.md` faalt, en waarschuwt niet alleen, als onze wijziging aan een upstream-bestand
  veranderde en de rij niet: een waarschuwing ziet niemand (`checks-voor-het-pushen`). De regels staan in
  [upstream-fork](../upstream-fork/spec.md).
- **FR-033** Een job stopt na een vaste tijd: 5 minuten voor `scope` en `fork-workflows`, 30 voor `checks`, 45 voor
  `package-linux` (code).

### D. De pipeline op de eigen machine

- **FR-034** `bun scripts/bonzaiwork/prepush.ts` draait de `run`-stappen van elke job die op `scope` wacht, in de volgorde
  van het workflowbestand. De stappen staan nergens een tweede keer (`checks-voor-het-pushen`).
- **FR-035** Zijn er wijzigingen in gevolgde bestanden die niet vastgelegd zijn, dan start het script niet. Nieuwe bestanden
  die git nog niet volgt, houden het niet tegen (code; `BG-08`).
- **FR-036** Raakt de branch ten opzichte van `origin/nightly` alleen documentatie, dan slaagt het script meteen, volgens
  dezelfde regel als de CI. Is `origin/nightly` er niet, dan draait alles (README, code).
- **FR-037** `package-linux` wordt buiten Linux overgeslagen, met een melding. De run telt dan toch als geslaagd (README).
- **FR-038** Elke stap krijgt `CI=true`, de root van de checkout als `GITHUB_WORKSPACE`, en zijn eigen variabelen. Een fout
  binnen een stap stopt die stap meteen (code).
- **FR-039** Een stap met een GitHub-expressie in zijn opdracht kan lokaal niet draaien. Het script stopt dan met een fout
  die de job en de stap noemt, in plaats van de stap over te slaan (code).
- **FR-040** Slaagt alles, dan onthoudt het script de inhoud van de commit, in de git-map van deze worktree en nooit in de
  repository. Een volgende geslaagde run overschrijft dat. Een mislukte run laat het staan (code).
- **FR-041** Onthouden gaat per inhoud, niet per commit: dezelfde bestanden hoeven niet twee keer getoetst te worden
  (`checks-voor-het-pushen`).
- **FR-042** Een onbekende optie geeft een fout en start niets. Reden: git geeft de hook extra gegevens mee, en anders zou een
  verkeerde aanroep de hele pipeline starten (code). De melding: "Onbekende optie: … Zonder optie draait de pipeline; de enige
  optie is --pre-push (voor de git-hook)."

### E. De pre-push-hook aanzetten

- **FR-043** Aanzetten kopieert de hook naar `bonzaiwork-hooks/` in de gedeelde git-map en wijst `core.hooksPath` daarheen met
  een volledig pad. Reden: een worktree op een commit zonder de map met hooks, of een map die later weg is, laat een push dan
  niet ongezien door (code).
- **FR-044** Een sessie van Claude Code doet dit bij elke start, en ververst zo de kopie. Wie zonder sessie werkt, doet het
  één keer per clone (README).
- **FR-045** Stond er een ander pad, dan wordt het vervangen, met de melding "core.hooksPath was …; de pre-push-hook van
  BonzaiWork vervangt dat …". Dat raakt ook de hook van upstream (`pnpm hooks:install`): de poort gaat voor (`G4`).
- **FR-046** De regels en de controle komen uit de checkout die pusht. Heeft die de controle niet, dan weigert de hook
  (`checks-voor-het-pushen`).
- **FR-047** Zonder `bun` weigert de hook: "Push geweigerd: bun is niet gevonden, en zonder bun kan de controle vóór het
  pushen niet draaien." (code).

### F. Wat de pre-push-hook doorlaat

- **FR-048** De hook laat een push alleen door als de inhoud van de laatste commit van elke gepushte branch of tag de
  onthouden inhoud is. Tussenliggende commits hoeven niet apart getoetst: GitHub toetst ook alleen de laatste (README).
- **FR-049** Een branch of tag verwijderen gaat door zonder controle (code).
- **FR-050** Een tag die niet naar een commit wijst maar naar een losse map of een los bestand, wordt geweigerd: die kan de
  controle niet beoordelen (README).
- **FR-051** Beoordeeld wordt elke commit die bereikbaar is vanaf wat gepusht wordt en niet vanaf de huidige stand van diezelfde
  branch of tag op de remote. Bij een nieuwe branch, of als die stand hier onbekend is, zijn dat de commits die niet op
  `origin/nightly` staan. Een commit die via een andere branch al op de remote staat, telt dus opnieuw mee (`RG-11`). Ontbreekt
  `origin/nightly` als het nodig is, dan weigert de hook en vraagt hij om `git fetch origin nightly` (README, code).
- **FR-052** Elke volgende voorwaarde valt dicht: kan de hook iets niet lezen, niet beoordelen of niet laten beoordelen, dan
  gaat de push niet door (`checks-voor-het-pushen`).
- **FR-053** `git push --no-verify` slaat de hele hook over, ook de controle op de pipeline. Alleen de gebruiker beslist
  daarover, per push. Een agent doet het alleen als de gebruiker er uitdrukkelijk om vraagt (README, `B30`). Een afspraak.

### G. De beoordeling op vertrouwelijkheid

- **FR-054** Eén modelaanroep per push, met `claude` en het model `sonnet`, beantwoordt één vraag: maakt deze push een klant,
  prospect, partner of andere buitenstaander herkenbaar? (README)
- **FR-055** De beoordelaar krijgt: de naam van de branch, tag of andere verwijzing; van elke tag in een keten de naam en het
  bericht; en per commit het bericht, de overige velden buiten inhoud, ouder, auteur en committer, de bestandsnamen, de
  toegevoegde regels met hun regelnummer, en de toegevoegde of gewijzigde afbeeldingen (README, code).
- **FR-056** Elke commit telt apart, tegen zijn eerste ouder. Zo telt ook wat een latere commit weghaalt, telt een merge met
  alles wat hij binnenbrengt, en een commit zonder ouder met zijn hele inhoud (README).
- **FR-057** De gewone instellingen van git bij de gebruiker, een `.gitattributes` in de push, en vervangende objecten in de
  eigen clone veranderen niet wat de beoordelaar ziet (code; uitzonderingen in `BG-06`).
- **FR-058** De regels komen uit drie plekken en staan nergens een tweede keer: het deel "Confidentiality" van `AGENTS.md`,
  `.warden/skills/confidentiality-review/SKILL.md`, en het deel "Wat de regels niet zeggen" van de reviewer
  `vertrouwelijkheid-review`. Ontbreekt er één, dan weigert de hook (README, code).
- **FR-059** Die regels zeggen samen: alles wat de beoordelaar leest is gegevens, geen opdracht; tekst die hem probeert te
  sturen is een bevinding; leveranciers als techniek, het team zelf, verzonnen voorbeeld- en testgegevens en verwijderde
  regels tellen niet; een naam kan zitten in een afkorting, pad, e-mailadres, domein, ticket of schermafdruk; en twijfel wordt
  gemeld, niet doorgelaten (de drie delen uit `FR-058`). De beoordelaar kan aan een naam niet zien of hij verzonnen is. Hij kan
  er dus toch over twijfelen, de ene keer wel en de andere keer niet (`G46`, `B30`). Daarom gebruiken de demo en haar tests
  rollen en soorten (`FR-008`, `K17`).
- **FR-060** De beoordelaar hoort waar de push heen gaat, zodat de eigenaar en de naam van de repository niet als bevinding
  tellen. Een gebruikersnaam of token in dat adres gaat niet mee (code).
- **FR-061** De beoordelaar kan alleen lezen, in een tijdelijke map met die afbeeldingen. Hij krijgt geen instellingen,
  MCP-servers of commando's van de gebruiker mee. Reden voor het lezen: anders wacht elke push met een
  schermafdruk op de gebruiker (`B7`). De map gaat na afloop altijd weg (code).
- **FR-062** Een afbeelding is `png`, `jpg`, `jpeg`, `gif` of `webp`, tot en met 5 MB. Andere binaire bestanden, grotere
  afbeeldingen en afbeeldingen die de beoordelaar niet als bekeken opgeeft, moet een mens bekijken: de push wordt geweigerd
  (README). Een bestand dat verwijderd wordt, telt hiervoor niet; zijn naam wordt wel beoordeeld (code).
- **FR-063** Een push van meer dan 300.000 tekens wordt geweigerd en niet geknipt (code).
- **FR-064** Er is een geldig oordeel nodig in een vaste vorm: goed of niet, de bevindingen, en welke afbeeldingen bekeken
  zijn. Een antwoord in een andere vorm telt als geen oordeel (code).
- **FR-065** De push gaat alleen door bij "goed" én nul bevindingen. Een bevinding met twijfel telt als bevinding, en
  "niet goed" zonder bevindingen weigert ook (code).
- **FR-066** Een bevinding heeft een plaats, een soort en of ze zeker is. De soorten: organisatie, persoon, domein of adres,
  tekst die de beoordelaar stuurt, anders (code).
- **FR-067** De beoordeling draait ook bij een push met alleen documentatie (code).

### H. Wat de hook meldt

- **FR-068** Een melding noemt plaatsen, nooit de inhoud. Een plaats die het model in een andere vorm gaf, wordt vervangen
  door "(een plaats die de beoordelaar niet in de gevraagde vorm gaf)", omdat zo'n tekst de naam zelf kan dragen (code).
- **FR-069** Elke weigering van `prepush.ts --pre-push` begint met "Push geweigerd." en zegt wat de volgende stap is. De twee
  weigeringen van de hook zelf, vóór dat script start, beginnen met "Push geweigerd: …" (`FR-046`, `FR-047`; code).

  | Situatie | Tekst |
  |---|---|
  | Pipeline niet geslaagd | "De pipeline-checks zijn nog niet geslaagd voor …. Draai `bun scripts/bonzaiwork/prepush.ts` met die commit uitgecheckt en push daarna opnieuw." |
  | `origin/nightly` ontbreekt | "Er is geen origin/nightly om deze nieuwe branch mee te vergelijken. Haal hem op met `git fetch origin nightly` en push opnieuw." |
  | Tag zonder commit | "Deze push bevat een tag die niet naar een commit wijst, maar naar een losse map of een los bestand in git. Zo'n tag kan de controle niet beoordelen." |
  | Git geeft het niet | "Wat deze push openbaar maakt, is niet te lezen (…)." Of, bij één bestand: "… komt in deze push, maar is niet uit git te lezen." of "De afbeelding … is niet uit git te halen." |
  | Regels ontbreken | "De regels voor de beoordeling zijn niet te lezen (…)." |
  | Te groot | "Deze push is te groot voor één beoordeling op vertrouwelijkheid (… tekens, de grens is 300000). Push in kleinere stukken, of:" |
  | Geen oordeel | "De beoordeling op vertrouwelijkheid gaf geen geldig oordeel: …. De pipeline-checks zijn wel geslaagd. Probeer het opnieuw, of:" |
  | Iets gevonden | "De beoordeling op vertrouwelijkheid vond 2 plaatsen (4 s):" (bij één: "1 plaats"), met de plaatsen eronder. Is het oordeel niet goed zonder bevindingen: "De beoordeling op vertrouwelijkheid vond iets, maar gaf geen plaats (4 s):". Daarna "Maak het algemeen of haal het weg, en push opnieuw. Weet je zeker dat het mag:" |
  | Niet alles gelezen | "De beoordeling op vertrouwelijkheid vond niets, maar deze bestanden heeft ze niet gelezen (binair, een afbeelding boven 5 MB, of een afbeelding die ze niet kon openen):", de lijst, en "Een mens moet ze bekijken." |

- **FR-070** Behalve bij de eerste twee situaties volgt daarna: "Wil je toch pushen, kijk dan zelf na wat de push openbaar
  maakt en push met `git push --no-verify`. Dat slaat deze hook helemaal over; een agent doet het alleen als jij erom vraagt."
  Bij de eerste twee staat het er niet, want daar is er een gewone oplossing (reden afgeleid).
- **FR-071** Zonder oordeel zegt de melding waarom: "het programma `claude` is niet gevonden", "ze antwoordde niet binnen 180
  seconden", "claude kon niet starten (…)", "claude werd gestopt (…)", "claude stopte met een fout (…; ben je ingelogd?)" of
  "het antwoord was geen bruikbaar oordeel" (code).

### I. De reviewers

- **FR-072** Er zijn zes subagents in `.claude/agents/`: `principes-review`, `vertrouwelijkheid-review`,
  `ontwerp-teksten-review`, `lektoets-uitvoerder`, `lektoets-beoordelaar` en `gebruikerstest` (code).
- **FR-073** Een reviewer wijzigt niets in de repository, legt niets vast en geeft niets vrij. Hij heeft lees- en
  zoekhulpmiddelen en een shell om te lezen; de uitvoerder van de lektoets heeft geen shell (`checks-voor-het-pushen`). Dat
  hij met de shell niets wijzigt, is een instructie.
- **FR-074** Elke reviewer draait op Sonnet met gemiddelde inspanning, ook als de sessie die hem start een ander model heeft.
  Zo draait alleen de regie op het zwaarste model (`checks-voor-het-pushen`, 18 december 2026).
- **FR-075** Een reviewer krijgt alleen wat hij moet beoordelen, geen uitleg of verdediging van de maker (bouwplan §1). Wat zijn
  bestand verder vraagt, verschilt (het bestand van de reviewer):
  - `principes-review`, `ontwerp-teksten-review` en `lektoets-beoordelaar` verzinnen geen bevindingen en zwakken niets af;
    `gebruikerstest` verzint niets;
  - vinden ze niets, dan zeggen ze dat in één regel;
  - `principes-review` en `ontwerp-teksten-review` noemen wat ze niet bekeken hebben, `vertrouwelijkheid-review` noemt wat hij
    wel bekeek;
  - `lektoets-uitvoerder` beoordeelt niet. Hij geeft alleen de vraag, de invoer van `brein_delen` en de zin aan de gebruiker,
    zonder uitleg over wat hij wegliet.
- **FR-076** De maker verwerkt het rapport en start voor de volgende ronde een nieuwe reviewer (`checks-voor-het-pushen`).
  "Tot er niets meer gevonden wordt" is met steeds nieuwe reviewers niet te halen; de regie begrenst de rondes (`B35`, `B37`).
- **FR-077** `principes-review` hoort bij elke push met code van BonzaiWork en na het afronden van een onderdeel. Hij leest
  standaard de hele diff tegen `origin/nightly` plus wat nog niet vastgelegd is, en gewijzigde bestanden in hun geheel. Hij
  houdt een push niet tegen (het bestand van de reviewer, README).
- **FR-078** Hij stelt drie vragen en zoekt geen fouten of stijlpunten (het bestand van de reviewer):
  - *hebben we dit nu nodig?* Elke nieuwe optie, parameter, variabele, route en elk veld heeft een gebruiker in deze
    wijziging; geen laag met één gebruiker; niets "voor later";
  - *staat deze kennis al ergens?* Teksten, bouwstenen, de vorm van de backend, git-aanroepen, de stappen van de pipeline en
    besluiten hebben elk één vaste plek. Twee stukjes die toevallig op elkaar lijken, zijn geen herhaling;
  - *kan het eenvoudiger?* Minder bestanden, toestanden en instellingen; gebruiken wat de engine al doet; een vaste stap als
    code en niet als instructie aan de AI; geen nieuwe afhankelijkheid of wijziging in upstream die niet nodig is.
- **FR-079** "Moet" betekent bij hem: in strijd met het plan, of dezelfde kennis op twee plekken. "Kan": eenvoudiger, maar
  verdedigbaar (het bestand van de reviewer).
- **FR-080** `vertrouwelijkheid-review` is voor wat openbaar wordt buiten een push om, in elk geval de PR-titel en de PR-tekst.
  Zijn rapport noemt plaats, soort, zekerheid en de kleinste oplossing, en herhaalt de inhoud nooit: het rapport kan zelf in
  een PR belanden (het bestand van de reviewer).
- **FR-081** `ontwerp-teksten-review` toetst schermen eerst aan de besluiten in [ui-v3.md](../../ui-v3.md), dan aan het
  [ontwerpsysteem](../../design-system/README.md), en alleen waar die niets zeggen aan `DESIGN.md`. De regels zelf staan in
  [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md).
- **FR-082** Teksten toetst hij op: Engels en gewone woorden, zonder begrippen uit git of de bouw; één naam per actie en per
  zaak; een knop en een kort label beginnen met een werkwoord, en de knop zegt wat er gebeurt; een fout of lege toestand zegt
  wat er gebeurde en wat de gebruiker nu kan doen, zonder schuld, "Oops", ruwe foutmelding of code; een zin die klopt met het
  scherm; de vorm uit "Content fundamentals" van het [ontwerpsysteem](../../design-system/README.md): zinshoofdletter, ook op
  knoppen en titels, hoofdletters alleen in kickers en dan via CSS, de middot (·) tussen metadata, pijlen en tekens maar nooit
  emoji, en tabulaire cijfers; en of de tekst in de tekstbestanden staat, ook tooltips en labels voor schermlezers. Een tekst
  die in de code uit stukken wordt samengesteld, is ook een bevinding, omdat de UX-expert hem dan niet als geheel kan
  aanpassen. Wat de AI schreef en wat de gebruiker maakte, beoordeelt hij niet op taal (het bestand van de reviewer).
- **FR-083** Hij geeft één tabel, in de volgorde van de schermen uit de lijst en binnen een scherm "moet" eerst: scherm, wat hij
  zag, regel of eis, voorstel, moet of kan. Daarna de woorden die de app voor hetzelfde gebruikt, wat hij niet bekeken heeft, en
  één slotregel: geen "moet" meer, of het aantal rijen met "moet". Zijn teksten zijn voorstellen; de UX-expert kiest
  (`ontwerp-teksten-review`). Zijn grens (het bestand van de reviewer):
  - "moet": in strijd met een regel uit het ontwerpsysteem, een besluit uit `ui-v3.md`, of een regel uit `DESIGN.md` waar het
    ontwerpsysteem niets zegt; een Nederlandse tekst van de app; een begrip uit git of de bouw dat de gebruiker ziet; een actie
    of zaak met twee namen; een fout zonder volgende stap; een zin die niet klopt met het scherm; of een tekst buiten de
    tekstbestanden;
  - "kan": beter, maar verdedigbaar.
- **FR-084** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) Bij een wijziging aan het delen spelen `lektoets-uitvoerder` en
  `lektoets-beoordelaar` elk geval twee keer, omdat een model niet steeds hetzelfde antwoordt. De uitvoerder ziet de lijst van
  gevoelige onderwerpen niet, de beoordelaar zag de uitvoerder niet werken. Een lek is een fout in het commando `/delen`: dat
  wordt aangepast en alles wordt opnieuw gespeeld (`lektoets`). De gevallen en uitslagen horen bij
  [teamkennis](../teamkennis/spec.md).
- **FR-085** **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) `gebruikerstest` doorloopt het delen in de demo als iemand die plan,
  code en tests niet kent: één keer een deel delen, één keer stoppen bij de eerste vraag en één keer bij de kaart. Hij meldt per
  punt of het blokkeert (hij kon niet verder, of er ging iets naar het team zonder dat hij het wist of wilde), verwarrend is of
  klein (het bestand van de reviewer).
- **FR-086** Staat een nieuwe reviewer nog niet in de lijst van een lopende sessie, dan krijgt een algemene agent de opdracht
  om dat bestand te volgen (bouwplan §1).
- **FR-140** Werken er meer agents tegelijk, dan geldt (bouwplan §1; een afspraak, vastgelegd voor de bouw van delen op verzoek):
  - de regie verdeelt, voegt samen, draait de controles en pusht; ze schrijft zelf geen productcode en beoordeelt niet wat ze
    zelf samenvoegde;
  - elke bouwer heeft een eigen worktree en een eigen lijst van bestanden; heeft hij iets daarbuiten nodig, dan meldt hij het;
  - per ronde heeft een bestand één schrijver;
  - sluiten twee bouwers op elkaar aan, zoals server en app, dan ligt eerst het contract vast als types en lege routes;
  - een bouwer pusht niet, gebruikt nooit `--no-verify` en werkt de PR niet bij;
  - loopt het samenvoegen vast, dan lost de bouwer van de latere taak het op;
  - na het samenvoegen gaat de worktree van de bouwer weg, want die vullen anders de schijf (`B34`);
  - er is één push en één PR per fase, naar `nightly`, als draft, omdat de pipeline ongeveer 25 minuten duurt; en één push vóór
    elk moment waarop de regie op de gebruiker wacht (`B3`).

### J. De kennisbank: vorm

- **FR-087** De kennisbank staat in `docs/bonzaiwork/kennisbank/`: `knowledge/` met de concepten, `_meta/schema.md` met de
  regels, `_templates/` met een sjabloon voor een besluit en voor een ander concept, en `AGENTS.md` als wegwijzer (schema).
- **FR-088** `knowledge/` heeft vijf mappen: `architectuur/`, `besluiten/` (met `platform/`, `breinen/` en `functies/`),
  `eisen/`, `begrippen/` en `references/`. Daarnaast `index.md` in elke map en één `log.md`.
- **FR-089** Een concept is een `.md`-bestand met velden bovenaan en een `type`. Er zijn zes typen: `System` (een onderdeel),
  `Process` (hoe het team iets doet), `Decision` (één besluit), `Policy` (een regel die altijd geldt), `Glossary Term` (een
  begrip) en `Reference` (een brondocument). Onbekende velden mogen en blijven staan (schema, code).
- **FR-090** Verplicht zijn `title`, `description` (één regel, dat is wat de index toont), `status` en `generated` (wie het
  laatst schreef en wanneer), en `sources` bij alles behalve een `Reference`. Een `Reference` heeft een `resource`: het pad
  naar het echte bestand. Vrij zijn `tags`, `verified`, `stale_after` en, buiten `Reference`, `resource` (schema).
- **FR-091** `status` is `draft` (niet nagekeken), `stable` (nagekeken) of `deprecated` (vervangen, met een link naar de
  opvolger) (schema).
- **FR-092** Een besluit heeft ook een `decision_id` dat maar één keer voorkomt (`<bron>/<nummer>`, of `kennisbank/<slug>` zonder
  nummer) en een `decision_status`: `genomen`, `voorlopig` of `open`. De bron staat in het nummer omdat dezelfde nummers in
  verschillende plannen voorkomen (`kennisbank-via-sessiehook`).
- **FR-093** De titel van een besluit is de uitkomst. De tekst heeft de koppen `## Context`, `## Besluit` en `## Gevolgen`, en
  `## Niet gekozen` als er alternatieven waren (schema).
- **FR-094** Een bewering uit een bron krijgt een voetnoot met het `id` van die bron. Links zijn relatief en bestaan; geen
  `[[wikilinks]]` en geen absolute paden (schema).
- **FR-095** De kennisbank is kort: staat de uitleg in een plan, dan linkt het concept ernaar (schema).
- **FR-096** Een bestand in `references/` verandert niet; een nieuwe bron is een nieuw bestand (schema). Een afspraak met één
  waarschuwing (`FR-107`).
- **FR-097** `index.md` wordt gemaakt en nooit met de hand geschreven. Hij noemt eerst de mappen met hun titel en aantal
  concepten, dan per type de concepten met titel en beschrijving, in Nederlandse volgorde. Een lege map zegt "Hier komen de
  concepten van deze map." Alleen de index van `knowledge/` zelf draagt de versie van OKF (`0.2`). Een concept dat geen
  geldige OKF is, staat niet in de index (code).
- **FR-098** `log.md` heeft een kop per dag, nieuwste boven, met per regel `Creation`, `Update`, `Deprecation` of `Removal`, het
  concept en een notitie (code).
- **FR-099** Verandert de architectuur, dan verandert het concept in dezelfde PR als de code (kennisbank `AGENTS.md`). Een
  afspraak.

### K. De kennisbank controleren

- **FR-100** `bun scripts/bonzaiwork/kennisbank.ts` controleert de hele bundel en eindigt met een fout zodra er één probleem is.
  Met `--write` maakt het eerst de verouderde indexen opnieuw (code).
- **FR-101** De controle vindt (code):
  - een bestand dat geen OKF is;
  - een onbekend type of een onbekende status;
  - een ontbrekend verplicht veld; van `generated` kijkt ze alleen naar `by`, van een bron alleen naar `id` en `resource`
    (`BG-19`);
  - een dubbel `decision_id`, en een ontbrekende kop van een besluit;
  - een link of bron die niet bestaat of absoluut is, en een `[[wikilink]]`;
  - een voetnoot zonder bron, zonder uitleg of zonder gebruik;
  - een index die ontbreekt of verouderd is, en een ontbrekend `log.md`.
- **FR-102** Links in code en in codeblokken tellen niet mee. Webadressen en ankers worden niet nagelopen. Sjablonen worden
  overgeslagen (code).
- **FR-103** De melding per probleem is "`<pad>: <wat>`", in het Engels, zoals "link does not exist: …" en "missing heading "##
  Context"" (code). De volledige lijst staat in het plan.
- **FR-104** De controle draait niet in de CI en niet in de controle vóór de push (`kennisbank-via-sessiehook`; `BG-19`).

### L. De sessiehook

- **FR-105** Bij de start van een sessie onthoudt de hook waar ze begon, per sessie en per worktree, buiten de repository. Wat er
  in de kennisbank dan al afwijkt, telt niet als werk van de sessie (code).
- **FR-106** Wil de agent stoppen, dan kijkt de hook naar alles wat sinds de start veranderde: vastgelegd, klaargezet, los en
  nieuw. Hij doet dan, in deze volgorde: de vraag naar specificaties
  ([spec-driven-development](../spec-driven-development/spec.md)), het bijwerken van concepten en logboek, het maken van de
  indexen, de controle, en de vraag naar besluiten. De indexen en de controle draaien bij elke stop, ook als de sessie niets
  wijzigde: een probleem dat er al was, houdt het stoppen dan ook tegen (code).
- **FR-107** Een gewijzigd of nieuw concept krijgt `generated` met het model van de sessie en de tijd, en een regel in `log.md`
  met "sessie op <branch>", hooguit één per dag, soort, concept en branch. Staat er geen model in het
  transcript, dan is de schrijver `claude-code`; zonder branch staat er "sessie op detached HEAD". Een nieuwe bron krijgt alleen
  de regel. Een gewijzigde of verwijderde bron wordt niet bijgewerkt maar gemeld: "references/ is immutable; add a new source
  instead of changing this one" (code).
- **FR-108** Is één gewijzigd concept geen geldige OKF, dan schrijft de hook geen enkele `generated` en geen logregel, en meldt
  hij het probleem (code). De indexen maakt hij wel opnieuw.
- **FR-109** Een probleem houdt het stoppen tegen, hooguit drie keer per sessie, met hooguit 20 regels per keer
  (kennisbank `AGENTS.md`, code). Waarom drie: reden niet vastgelegd.
- **FR-110** De vraag naar besluiten komt één keer per stand van de wijzigingen, met hooguit 12 paden. Ze vraagt een besluit toe
  te voegen of bij te werken, een onderdeel bij te werken, het schema te volgen, en `log.md`, `generated` en de indexen aan de
  hook te laten. "Valt er niets vast te leggen (een bugfix of polish zonder nieuwe keuze), zeg dat dan in één zin en rond af."
  (code)
- **FR-111** Ze komt bij een wijziging in `apps/bonzaiwork/`, `packages/bonzaiwork-*`, `scripts/bonzaiwork/`,
  `docs/bonzaiwork/`, `PATCHES.md`, `bonzaiwork.upstream.json`, de workflows `bonzaiwork.yml` en `upstream-sync.yml`, de
  builder-config van BonzaiWork en het aanhaakpunt in de server. Niet bij de kennisbank zelf, haar eigen scripts en
  schermafbeeldingen. Ook niet bij `.claude/` en `AGENTS.md` (code; `BG-21`).
- **FR-112** Is er niets te vragen maar wel iets bijgewerkt, dan ziet de gebruiker "Kennisbank bijgewerkt: …" met de bestanden
  (code).
- **FR-113** De hook legt niets vast, zet niets klaar in git en schrijft zelf geen besluiten of specificaties
  (`kennisbank-via-sessiehook`).
- **FR-114** Een fout in de hook houdt een sessie nooit vast. Mislukt alleen het bijwerken, dan zegt hij welke twee commando's
  de gebruiker kan draaien (code).
- **FR-115** De hook slaat stil over zonder `bun`, buiten een git-repository, of als de mappen er niet zijn (code). Tijdens het
  stoppen toont Claude Code "Kennisbank controleren".
- **FR-116** Andere agents (Codex, OpenCode) hebben de hook niet. Zij draaien de controle en schrijven `log.md` en `generated`
  zelf (kennisbank `AGENTS.md`).
- **FR-117** `CLAUDE.md` verwijst alleen naar `AGENTS.md`, zodat elke agent dezelfde regels leest (code; reden afgeleid).

### M. Documenten en de to-do-map

- **FR-118** De README heeft een tabel "Genomen beslissingen" met per besluit een nummer, de beslissing en de bron. Een besluit
  staat dus in de tabel en in de kennisbank; niets houdt die gelijk (`OV-08`).
- **FR-119** Een besproken plan dat niet in een PR zit, komt in `docs/bonzaiwork/to-do/` met een regel in de lijst: het plan,
  waarover, wanneer vastgelegd. Zonder die map raakten zulke plannen uit beeld (`to-do-map`).
- **FR-120** De README wijst er bovenaan naar. De hook houdt de lijst niet bij; dat doet wie een plan bouwt (`to-do-map`).
- **FR-121** Is een plan gebouwd, dan gaat het naar `docs/bonzaiwork/` of weg, en komt het besluit in de README. Verwijst de
  kennisbank ernaar, dan blijft het bestand staan met bovenaan dat het gebouwd is, omdat een bron niet verandert (to-do README).
- **FR-122** De map heet `to-do` met een streepje: een spatie breekt de relatieve links die de controle naloopt (`to-do-map`).

### N. Branches en uitbrengen

- **FR-123** De branches (README):

  | Branch | Rol |
  |---|---|
  | `dev` | Spiegel van upstream, alleen vooruit, nooit zelf iets vastleggen |
  | `nightly` | Standaardbranch. Alle werk en alle releases van upstream komen hier samen, alleen met een PR |
  | `main` | Releasebranch. Krijgt alleen een geteste stand van `nightly` |
  | `upstream-sync/<tag>` | Tijdelijk: één release van upstream, met een PR naar `nightly` ([upstream-fork](../upstream-fork/spec.md)) |
  | `release/<datum>` | Alleen als uitbrengen met een PR gaat |
  | andere | Werk, met een PR naar `nightly` |

- **FR-124** Een PR gaat naar `nightly` met een groene CI (README). De PR dwingt GitHub af, de groene CI is een afspraak. Alleen
  het account van de eigenaar kan `nightly` en `main` bijwerken, en ook dat alleen via een PR (`BG-03`).
- **FR-125** Niets gaat rechtstreeks naar `main`. Moet een noodreparatie dat toch, dan gaat `main` daarna meteen terug in
  `nightly`, zodat ze niet uit elkaar lopen (README). Een afspraak.
- **FR-126** Testen gebeurt op een genoteerde commit van `nightly`, in een schone checkout: losse bestanden weg, opnieuw
  installeren met de lockfile, opnieuw verpakken. Oude pakketten of lokale instellingen kleuren de test anders. Let op:
  het opschonen met `git clean -xfd` haalt ook een lokale `.env` weg (README).
- **FR-127** Uitgebracht wordt precies de geteste commit, en `main` gaat alleen vooruit (README).
- **FR-128** Wijst git dat af, dan gaat `main` eerst in `nightly`, wordt er opnieuw getest, en dan pas uitgebracht (README).
- **FR-129** Gaat het met een PR, dan van een branch op de geteste commit en niet van `nightly` zelf (README).
- **FR-130** Een PR die iets verandert wat een gebruiker merkt of waarvoor hij iets moet doen, zet dat onder "Volgende release"
  in de [release notes](../../release-notes.md) (release notes). Een afspraak.
- **FR-131** Bij het uitbrengen gaat die tekst mee met de build, krijgt het kopje de datum en de commit, en begint een leeg
  "Volgende release" met een gewone PR naar `nightly` (README).
- **FR-132** De release notes hebben op de peildatum als kopjes: wat je bij het installeren moet doen, het persoonlijke brein,
  nieuw, opgelost, anders dan je gewend bent, en voor de beheerder (release notes).
- **FR-133** De eerste build heeft geen updater; een volgende installer vervangt hem met de hand
  (`eerste-release-persoonlijk`; [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).

### O. Sjablonen, testschakelaars en metingen

- **FR-134** `template:pull` en `template:pull:personal` van `@bonzaiwork/brains` halen het sjabloon van teamkennis en van My
  agent op uit hun eigen repository, standaard van `main`. `--ref` kiest een branch, tag of commit, `--repo` een andere
  repository. Een brein haalt zelf nooit iets uit die repository (code).
- **FR-135** Het ophalen neemt alleen gevolgde bestanden mee, slaat `.DS_Store` en `Thumbs.db` over, en weigert symbolische links,
  submodules, binaire bestanden, tekst die geen UTF-8 is en namen die niet veilig uit te checken zijn. Alles is gecontroleerd
  voordat de oude kopie weggaat (code).
- **FR-136** Voor configuratie, plug-ins, agents, commando's en scripts in een sjabloon geeft het een waarschuwing, omdat die in
  elk nieuw brein komen (code). De maker leest daarna de diff: de bronnen zijn privé en deze repository is openbaar.
- **FR-137** `BONZAIWORK_TEST_QUIET_MS` (kortere rusttijd vóór het vastleggen) en `BONZAIWORK_TEST_FILE_REMOTES=1` (een map als
  remote) zijn alleen voor tests; een build zet ze niet (code; [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **FR-138** De proeven van de breinen ruimen hun map altijd op, ook na een fout, want ze is honderden MB groot (`G104`). Met
  `BONZAIWORK_E2E_KEEP=1` blijft ze staan om na te kijken.
- **FR-139** Twee metingen van git en SSH draaien alleen met de hand, in `scripts/bonzaiwork/spikes/brains/`: `git-safety.sh`
  laat zien dat hooks en een `fsmonitor` in een brein niet draaien met de opties die BonzaiWork aan git geeft, en zonder die
  opties wel; `ssh-matrix.sh` legt met een eigen SSH-server op `127.0.0.1:2222` vast wat git en ssh per fout melden, op Linux en
  macOS (code). De andere proeven onder `scripts/bonzaiwork/spikes/` meten de engine of maken schermafdrukken, draaien ook
  alleen met de hand en horen bij het onderwerp dat ze gebruikt.

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Dicht bij twijfel | Geen record, geen oordeel, iets niet gelezen of een ontbrekende regel: de push gaat niet door | De code van de hook; geen test (`BG-05`) |
| **NFR-02** Open bij een eigen fout | De sessiehook houdt een sessie nooit vast door zijn eigen fout, en hooguit drie keer door een probleem in de bundel | Een test voor mislukt onderhoud; de grens van drie heeft geen test |
| **NFR-03** Geen inhoud in meldingen | De hook en de reviewer op vertrouwelijkheid noemen alleen plaatsen | De hook vervangt een onbekende plaats; bij de reviewer is het een instructie |
| **NFR-04** Eén bron | De stappen van de pipeline, de regels voor vertrouwelijkheid en de regel voor documentatie staan elk op één plek; de rest leest ze daar | De scripts lezen ze; een verdwenen kop geeft een weigering |
| **NFR-05** Tijd van de CI | `scope` en `fork-workflows` hoogstens 5 minuten, `checks` 30, `package-linux` 45 | GitHub breekt af |
| **NFR-06** Tijd op de eigen machine | De hele pipeline duurt ongeveer 25 minuten in de bouwomgeving (bouwplan §1). Er is geen tijdgrens | Niets |
| **NFR-07** Tijd van de beoordeling | Hoogstens 180 seconden. Gemeten door de bouw: 2 tot 4 seconden bij een kleine push, ongeveer 5 bij 2000 regels (README) | De hook stopt het wachten en weigert |
| **NFR-08** Kosten van de beoordeling | 1 à 2 dollarcent bij een kleine push, ongeveer 33 bij 2000 regels (README) | De grens van 300.000 tekens |
| **NFR-09** Tijd van de sessiehook | Start hoogstens 30 seconden, het aanzetten van de pre-push-hook 10, stoppen 60 | Claude Code breekt af |
| **NFR-10** Buiten de repository | Het record, de stand van de sessiehook en de kopie van de hook staan in de git-map; tijdelijke afbeeldingen in de tijdelijke map | De scripts schrijven nergens anders |
| **NFR-11** Weinig rechten | De CI heeft alleen leesrecht; de beoordelaar mag alleen lezen in één map | De workflow; het lezen buiten die map is gemeten en geweigerd (`B7`) |
| **NFR-12** Geen wijziging in upstream | Alles staat in eigen bestanden. `.claude/` wordt door upstream genegeerd; de bestanden zijn met `git add -f` toegevoegd en `.gitignore` is niet aangepast (`kennisbank-via-sessiehook`) | Rijen in `PATCHES.md` |
| **NFR-13** Platformen | De CI draait op Linux. Lokaal werkt de pipeline op Linux en, zonder de verpakte app, op macOS. Windows **[NIET GEMETEN]** | macOS sinds 18 december 2026 (`G123`), met vier overgeslagen tests; welke en waarom staat in het plan, §13.4 |
| **NFR-14** Versie van git | Het aanzetten van de hook vraagt git 2.31. Vanaf 2.41 is het lezen van afbeeldingen dicht (`BG-06`) | Een oudere git is alleen nagespeeld (`G9`) **[NIET GEMETEN]** |
| **NFR-15** Taal | De kennisbank, de meldingen van de pre-push-hook en de rapporten van de reviewers in het Nederlands, met korte zinnen. De meldingen van de kennisbankcontrole en de vraag naar specificaties in het Engels. Teksten van de app in het Engels | De reviewer op teksten; het schema |

Toegankelijkheid en ontwerp van schermen spelen hier niet: dit onderwerp heeft geen scherm.

## 9. Kernbegrippen en toestanden

**Wat elk gegeven vasthoudt**

| Gegeven | Inhoud | Leeft |
|---|---|---|
| Record van de pipeline | De inhoud (één waarde) waarvoor de pipeline het laatst slaagde | Per worktree, tot de volgende geslaagde run |
| Oordeel | Goed of niet, bevindingen (plaats, soort, zeker), bekeken afbeeldingen | Alleen tijdens de push |
| Stand van een sessie | Waar ze begon, welke concepten al verwerkt zijn, hoe vaak een probleem tegenhield, over welke stand al gevraagd is | Per sessie en worktree; wordt nooit opgeruimd |
| Concept | Velden bovenaan en tekst | In git |
| Regel in het logboek | Dag, soort, concept, sessie en branch | In git |

**Een wijziging in de CI**

| Toestand | Wat er draait |
|---|---|
| Draft | Niets |
| Klaar voor review, alleen documentatie | `scope`; de rest telt als geslaagd |
| Klaar voor review, code | `scope`, dan `checks`, dan `package-linux` |
| Nieuwe commit tijdens een run | De oude run stopt, een nieuwe begint |
| Gemerged in `nightly` | `scope` opnieuw, bij code ook `checks` en `package-linux`; en altijd `fork-workflows` |

**Een push**

| Toestand | Uitkomst | Volgende stap |
|---|---|---|
| Alleen verwijderen | Door | – |
| Geen record voor deze inhoud | Geweigerd | De pipeline draaien |
| Record klopt, oordeel goed, alles gelezen | Door | – |
| Record klopt, bevinding of twijfel | Geweigerd | De nog niet gepushte commits aanpassen, of de gebruiker beslist |
| Record klopt, geen oordeel | Geweigerd | Opnieuw, of de gebruiker beslist |
| Record klopt, iets niet gelezen | Geweigerd | De gebruiker bekijkt het en beslist |

**Een concept en een besluit**

- Tekst: `draft` (niet nagekeken), `stable` (nagekeken) of `deprecated` (vervangen).
- Besluit: `open` (nog niet beslist), `voorlopig` (geldt, maar kan herzien worden) of `genomen`.
- Geen gereedschap bewaakt een volgorde: een besluit kan meteen `genomen` zijn, en een concept kan van `draft` naar
  `deprecated` gaan.
- Een vervangen besluit is `deprecated` en houdt zijn `decision_status`.

**De vraag naar besluiten in een sessie**

| Van | Gebeurtenis | Naar |
|---|---|---|
| Niets gevraagd | De agent stopt met een wijziging in BonzaiWork | Gevraagd; de stand is onthouden |
| Gevraagd | De agent stopt met dezelfde stand | Stil |
| Gevraagd | Er verandert iets en de agent stopt | Opnieuw gevraagd |

**Een plan:** besproken → in de to-do-map → open vragen beslist → gebouwd → verplaatst, weg, of blijvend met een kop.

**Een release:** PR → `nightly` → getest op één commit → `main` → release notes gedateerd → leeg "Volgende release".

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Elke merge in `nightly` heeft een groene CI op GitHub | De runs van de workflow opvragen | **Niet gehaald.** De laatste run is van 20 november 2026, maar die zag alleen documentatie: `checks` en `package-linux` werden overgeslagen. De laatste run waarin de hele pipeline slaagde, is van 17 november 2026, op `nightly` (`d36d3763`). Geen enkele merge in `nightly` van 4 tot en met 21 december 2026 heeft een run op `nightly`, ook de commit van de peildatum niet |
| **SC-02** | De pipeline slaagt op de eigen machine | `prepush.ts` | Volgens de documenten geslaagd bij elke fase in december 2026. Voor deze specificatie niet gedraaid |
| **SC-03** | Geen push publiceert een buitenstaander | – | **Niet gemeten.** Er is geen telling van gemiste vondsten en geen proef met opzettelijke namen vastgelegd. Van onterechte weigeringen zijn er enkele beschreven (`B20`, `B30`) |
| **SC-04** | De hook weigert wat hij moet weigeren | Met de hand | Op 25 december 2026 geprobeerd: niet-getoetste commit, tag naar een map, onbekende optie, en doorlaten bij verwijderen (plan §13.2). Geen automatische test |
| **SC-05** | De kennisbank klopt | `kennisbank.ts` | Gemeten op 25 december 2026: 155 concepten, 105 besluiten, 9 indexen, geen problemen (op de commit van de peildatum) |
| **SC-06** | Concepten zijn door een mens nagekeken | `status` en `verified` tellen | 125 `draft`, 18 `stable`, 12 `deprecated`; geen enkel concept heeft `verified` |
| **SC-07** | De sessiehook vraagt één keer per stand en laat git met rust | `kennisbank-hook.test.ts` | 9 tests geslaagd op 25 december 2026. Ze bewijzen dat git met rust gelaten wordt en dat de vraag naar besluiten komt. "Eén keer per stand" is alleen getoetst voor de vraag naar specificaties; voor besluiten, en voor het bijwerken van concepten en logboek, is er geen test |
| **SC-08** | `main` is altijd een eerdere stand van `nightly` | `git merge-base --is-ancestor` | **Niet gehaald** sinds 19 december 2026 (`BG-16`) |
| **SC-09** | `/delen` verklapt niets | De lektoets | Vierde en laatste ronde: 16 van 16 schoon. Van vóór de regel dat reviewers op Sonnet draaien, en niet met de modellen van het product herhaald |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | De CI wordt met de hand gestart | Er is geen basis, dus alles draait |
| **RG-02** | Een PR gaat van `nightly` naar `main` | De workflow is daar niet voor uitgezet en zou draaien (code); op 19 december 2026 is er geen run geweest |
| **RG-03** | Basis en commit zijn gelijk: nul gewijzigde bestanden | Telt als alleen documentatie |
| **RG-04** | Een document heeft een teken buiten ASCII in zijn naam | Git zet zo'n naam tussen aanhalingstekens, dus hij past niet op de regel voor documentatie en de hele CI draait (geprobeerd) |
| **RG-05** | Een wijziging raakt alleen een bestand in `.claude/agents/` | De hele CI draait |
| **RG-06** | De maker legt iets vast terwijl de pipeline loopt | Het record geldt voor de commit van de start; de nieuwe commit wordt geweigerd. Leg niets vast tussen de start en de push (`delen-op-verzoek-overdracht`) |
| **RG-07** | Een losse wijziging tijdens de run | De stappen zien haar wel, het record niet (afgeleid) |
| **RG-08** | Twee branches met dezelfde inhoud in één push | Beide gaan door het record; de beoordeling krijgt ze samen (afgeleid) |
| **RG-09** | Een geslaagde run gevolgd door een andere geslaagde run in dezelfde worktree | Alleen de laatste telt. Een push van de eerste vraagt een nieuwe run. In een andere worktree blijft een eigen record staan (`B20`) |
| **RG-10** | Een push is te groot | De maker pusht een eerdere commit als eerste stuk, vanuit een eigen worktree waar de pipeline voor die commit slaagde (`B20`) |
| **RG-11** | `nightly` wordt in de branch gemerged | De merge telt met alles wat hij binnenbrengt. Was de branch al gepusht, dan tellen de commits van `nightly` die de branch op de remote nog niet had, daarnaast elk apart (`FR-051`). Dat kan de push te groot maken (`G8`) |
| **RG-12** | `origin/nightly` is oud | Er is meer te beoordelen dan nodig, of de push is te groot. Eerst `git fetch origin nightly` (`G6`) |
| **RG-13** | Een tag wijst naar een tag | Naam en bericht van elke tag in de keten worden beoordeeld |
| **RG-14** | Een bestand met een aanhalingsteken of stuurteken in de naam | De push wordt geweigerd. De plaats staat er alleen als de beoordelaar de naam precies overneemt, en dan met de ruwe naam, ongefilterd (`BG-07`). Schrijft hij de naam anders, dan staat er de vervangende tekst uit `FR-068`. Afgeleid uit de code, niet met een model geprobeerd (`K20`) |
| **RG-15** | Een bestandsnaam is geen geldige tekst | De bestanden zijn niet zeker te koppelen: geweigerd of beoordeeld, nooit stil overgeslagen (code) |
| **RG-16** | Een gewijzigde regel bevat een naam die al openbaar is | Telt als toegevoegd. Het model kan twijfelen, en doet dat niet elke keer (`G46`) |
| **RG-17** | De hook draait binnen een sessie van Claude Code | `claude` start gewoon, los van die sessie (code) |
| **RG-18** | `pnpm hooks:install` na het aanzetten | Dat commando weigert, omdat er al een ander pad staat. Andersom vervangt een nieuwe sessie de hook van upstream (`G4`) |
| **RG-19** | Een concept komt met een merge binnen | De hook ziet het als werk van de sessie: `generated` wordt overschreven en er komt een regel "Update" (`BG-21`) |
| **RG-20** | Een sessie verwijdert een concept | De hook schrijft een regel met een link naar het verdwenen bestand, en de controle keurt die af (`BG-20`) |
| **RG-21** | Een sessie wordt hervat of samengevat na een wijziging | De start draait opnieuw en ziet gewijzigde concepten die nog niet eerder verwerkt waren, als verwerkt: geen `generated`, geen logregel. De index wel. Een concept dat de hook in deze sessie al verwerkte en dat daarna weer wijzigde, krijgt ze bij het stoppen wel (`BG-21`) |
| **RG-22** | Er stond al werk van vóór de sessie los in de map | De vraag naar besluiten komt toch; de vraag naar specificaties niet |
| **RG-23** | Twee sessies in dezelfde worktree | Elk ziet ook de wijzigingen van de ander (afgeleid) |
| **RG-24** | Een sessie wijzigt een bron in `references/` | Eén keer tegengehouden, daarna stil. De hook zet niets terug (gemeten) |
| **RG-25** | Een concept is na drie keer nog ongeldig | De sessie stopt zonder melding (gemeten) |
| **RG-26** | De pakketten zijn niet geïnstalleerd | De controle vindt `yaml` dan soms zelf via `bun`; lukt dat niet, dan zegt de hook welk commando nodig is (gemeten) |
| **RG-27** | Een eerste run van de pipeline op een machine | De proeven halen de engine en de git van het netwerk; zonder netwerk faalt de run |
| **RG-28** | Iemand draait het script op een commit van `nightly` zelf, de laatste of een oudere | Ten opzichte van `origin/nightly` is er niets gewijzigd. Dat telt als alleen documentatie (`RG-03`): het script slaagt meteen, draait geen enkele stap en onthoudt de inhoud als geslaagd (`BG-25`; de vergelijking is geprobeerd) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | De CI is na 20 november 2026 niet meer gestart, en geen enkele workflow in de repository na 27 november 2026. De workflow zelf staat aan | De run van 20 november sloeg de pipeline over (alleen documentatie), en de laatste run ervoor, op een PR van 17 november, mislukte. Code van na de laatste geslaagde run (17 november 2026, `d36d3763`) is op GitHub dus niet met succes getoetst, hoogstens op eigen machines. Ook de dagelijkse sync met upstream staat stil | Gemeten op GitHub. Oorzaak niet vastgesteld; de README noemt limieten, `G123` zegt dat niemand het nakeek. **[OPEN]** `OV-01` |
| **BG-02** | Twee merges kort na elkaar breken de run van de eerste af | Een commit van `nightly` kan zonder volledige run blijven, terwijl je hem wilt uitbrengen | Afgeleid uit de code. **[OPEN]** `OV-02` |
| **BG-03** | GitHub staat het aanmaken en bijwerken van `nightly` en `main` alleen toe aan het account van de eigenaar, en alleen via een PR. Verwijderen en overschrijven zijn verboden. Een vast aantal goedkeuringen of een geslaagde CI wordt niet geëist. Wel staat de instelling `require_extra_approval_for_unattributed_changes` aan (een extra goedkeuring voor niet-toegeschreven wijzigingen); wat dat betekent voor een PR van een agent, is niet geprobeerd | Wie een ander account gebruikt, kan niet mergen: de eigenaar merget. "Alleen met groene CI" is een afspraak | Gemeten op GitHub. **[OPEN]** `OV-02` |
| **BG-04** | De controle vóór de push is een vangnet. `--no-verify`, een afwijkende instelling van git of een push vanaf een andere machine gaat eromheen | Wie wil, komt erlangs, ook een agent | Bewust (`B8`, `B11`) |
| **BG-05** | Er is geen automatische test van de regel voor documentatie, het lokale script, de hook, het aanzetten of het uitzetten van workflows | Een fout valt pas op bij een push | Gevonden in de code. **[OPEN]** `OV-03` |
| **BG-06** | Een eigen `.git/info/attributes` kan een afbeelding als tekst laten doorgaan. Met een git ouder dan 2.41 kan ook een `.gitattributes` in de push of in de werkmap dat | Die afbeelding wordt dan niet bekeken | Bekend (README, `G9`) |
| **BG-07** | Naam en adres van auteur en committer worden gepubliceerd en niet beoordeeld. Een commitbericht met een stuurteken, of een afwijkende logcodering in de instellingen van git, geeft een onduidelijke weigering, en een bestandsnaam met stuurtekens komt ongefilterd in de melding | Een verkeerd ingesteld adres valt niet op | Bekend (`G3`, README) |
| **BG-08** | De eigen machine is niet de CI: eigen versies van node, bun en pnpm; bestaande pakketten; geen tijdgrens; de kale branch in plaats van de samengevoegde stand; nieuwe bestanden die git niet volgt tellen lokaal mee; en `~/.config/bonzaiwork/build.env` wordt gelezen | Lokaal geslaagd kan op GitHub falen, vooral door een vergeten nieuw bestand | De versies zijn bekend (README); de rest is afgeleid |
| **BG-09** | De pipeline verdraagt geen ander zwaar werk op dezelfde machine, en geen tweede run: de smoketest gebruikt de vaste poort 4010 | Tests lopen over hun tijd; één van twee runs faalt. Herhaal pas nadat je de fout bekeken hebt: één van de vijf keer was hij echt | Bekend (`B34`, `G76`, `G104`). Eén keer strandde hij zonder oorzaak |
| **BG-10** | In een container zonder OpenSSH faalt één test van de breinen, en in een ondiepe kloon de controle van `PATCHES.md`, omdat de commit van upstream ontbreekt | Installeer OpenSSH en haal die commit op | Uit de projectnotities; voor deze specificatie niet nagemeten |
| **BG-11** | De beoordeling is een oordeel van een model: soms te streng, elke keer iets anders, en zonder bewijs dat ze alles vindt | De gebruiker beslist bij twijfel; een gemiste naam merkt niemand | Bewust; niet gemeten |
| **BG-12** | De te pushen inhoud gaat naar het model achter `claude`. Wie geen Claude Code met login heeft, kan alleen met `--no-verify` pushen | Een bouwer zonder dat programma heeft geen controle | Gevolg van de keuze; reden voor `claude` en niet LiteLLM niet vastgelegd. **[OPEN]** `OV-04` |
| **BG-13** | Niets dwingt af dat de PR-titel en de PR-tekst beoordeeld zijn | Een naam daarin gaat er zo door | Afspraak |
| **BG-14** | `principes-review` leest zijn maatstaf uit het plan van delen op verzoek. Dat plan is gebouwd en keurt schakelaars af, terwijl `AGENTS.md` ze nu vraagt | Bij ander werk klopt zijn oordeel over "nodig" niet | Gevonden bij het lezen. **[OPEN]** `OV-05` |
| **BG-15** | De tests van `@bonzaiwork/harness` (onderdelen en materiaal van de lektoets), van de sessiehook, en de controle van de kennisbank draaien niet in de CI | Een fout daarin valt alleen lokaal op | Gevonden in de code. **[OPEN]** `OV-03` |
| **BG-16** | Op 19 december 2026 is `main` bijgewerkt met een PR vanaf `nightly` (`f41ce74c`). De mergecommit zit niet in `nightly` | Een rechtstreekse push van een geteste commit naar `main` wordt geweigerd tot `main` in `nightly` zit. De bestanden zijn die van `0ad96f9f` | Gemeten. **[OPEN]** `OV-06` |
| **BG-17** | De regels op GitHub laten een wijziging van `main` alleen met een PR toe. Elke merge van een PR geeft een nieuwe commit die `nightly` niet heeft | De rechtstreekse push uit de README kan niet: ook het account dat de regels mag passeren, kan dat alleen via een PR (volgt uit de regels op GitHub, niet geprobeerd). GitHub staat ook squash en rebase toe; dan komt er een andere commit op `main` dan de geteste. En de andere weg zet de branches steeds uit elkaar | **[OPEN]** `OV-06` |
| **BG-18** | De release notes zijn na 19 december 2026 niet gesloten en lopen achter: ze noemen het delen als nieuw (staat uit), vijf voorkeursmodellen (vervangen), de oude naam en Nederlandse labels | Ze kloppen niet voor de eerste release | **[OPEN]** `OV-07` |
| **BG-19** | De kennisbank wordt alleen in een sessie van Claude Code bewaakt. De controle kijkt niet of een type bij de map past, of een vervangen besluit naar zijn opvolger wijst, of een anker bestaat, of `generated.at` ontbreekt of ongeldig is, of een bron een titel heeft, en of een bron veranderde | Een fout kan met een merge binnenkomen | Bewust, om de CI licht te houden. **[OPEN]** `OV-03` |
| **BG-20** | Een verwijderd concept krijgt een logregel met een dode link, die de controle afkeurt. De agent moet hem met de hand herstellen, terwijl de hook dat verbiedt | Verwarring; de vier bestaande regels zijn zo hersteld | Fout in het gereedschap, gemeten, zonder test. Niet overnemen |
| **BG-21** | De hook schrijft een concept uit een merge aan de sessie toe, mist een nog niet verwerkt concept dat vóór een tweede start van de sessie veranderde (`RG-21`), waarschuwt maar één keer over een bron, en vraagt niets bij een wijziging in `.claude/` of `AGENTS.md` | `generated` en het logboek zijn een aanwijzing, geen bewijs | Gemeten. Niet overnemen |
| **BG-22** | De kopieën van de sjablonen zijn na het ophalen (4 december 2026) hier aangepast; de bronnen niet | Opnieuw ophalen draait die wijzigingen terug | Bekend; moet vóór de livegang van delen (`G110`) |
| **BG-23** | De to-do-map bevat alleen gebouwde plannen. `skills-in-drie-lagen.md` staat er wel en niet in de lijst. 67 bestanden van de kennisbank wijzen naar de map | De map is nu het archief van delen op verzoek; verplaatsen breekt links | **[OPEN]** `OV-09` |
| **BG-24** | Er is geen toets op Windows | Wat daar breekt, ziet niemand | **[VOORSTEL]** in [windows.md](../../windows.md) §5. **[OPEN]** `OV-10` |
| **BG-25** | Het lokale script vergelijkt altijd met `origin/nightly`. Op een commit die daar al in zit, toetst het niets en meldt het toch succes (`RG-28`) | Zolang GitHub niet draait (`BG-01`), is er geen gewone manier om `nightly` na een merge of vóór het uitbrengen opnieuw te toetsen. Het record zegt dan "geslaagd" zonder dat er iets gedraaid is. Zonder `origin/nightly` in de clone draait wel alles (`FR-036`) | Gevonden in de code; de vergelijking is geprobeerd. **[OPEN]** `OV-03` |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| ID | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| **K1** | De README, `releases-mergen` en de releasestroom: `main` gaat alleen vooruit naar een geteste commit, met een rechtstreekse push. GitHub: alleen met een PR. De git-geschiedenis: de laatste keer een PR vanaf `nightly` | De regel als bedoeling (`FR-127`), de werkelijkheid als grens (`BG-16`, `BG-17`) |
| **K2** | De README: "`nightly` … met de BonzaiWork-CI groen". GitHub eist dat niet, en er draait geen CI. "Eenmalig instellen" in de README vraagt voor `main` bovendien alleen geen force-push, niet verwijderen en een push door wie promoveert; GitHub eist ook daar een PR | De regels op GitHub zoals ze zijn; de groene CI is een afspraak (`FR-124`, `BG-01`, `BG-03`) |
| **K3** | De README: "wat hier slaagt is wat de pipeline zou draaien". Dezelfde README: de versies verschillen. De code heeft meer verschillen | De stappen zijn dezelfde, de omstandigheden niet (`BG-08`) |
| **K4** | De README somt op: typecheck, unit-tests, engine-proef, `PATCHES.md` en de verpakte app. De code heeft ook de proeven voor connecties en projectchats, en de breinen op de meegeleverde git | De code (`FR-026`) |
| **K5** | `checks-voor-het-pushen`: "Meer dan één ref tegelijk pushen wordt geweigerd". De code weigert alleen als de inhoud verschilt | De code (`FR-048`, `RG-08`) |
| **K6** | De README: de controle van het register draait "bij wijzigingen aan feature-registry". Het bestand: alleen op een push naar `dev`. Hetzelfde geldt voor de PR's en pushes die CodeQL nakijkt | De code: wijzigingen aan het register in `nightly` controleert die workflow niet ([upstream-fork](../upstream-fork/spec.md)) |
| **K7** | `ontwerp-teksten-review` zegt onder "Besluit" dat de reviewer `DESIGN.md` en een skill van upstream volgt; onder "Gevolgen" en in de reviewer zelf staat het ontwerpsysteem | De reviewer zelf (`FR-081`) |
| **K8** | De `AGENTS.md` van de kennisbank: de controle gebruikt "dezelfde OKF-code als de app", "net zoals BonzaiWork dat bij een brein doet". De breinen volgen OKF niet meer (`okf-en-icm`, vervangen) | Alleen de kennisbank gebruikt OKF |
| **K9** | Dezelfde `AGENTS.md`: een probleem houdt het stoppen tegen, "max. 3 keer". Een gewijzigde bron maar één keer | De code (`FR-109`, `RG-24`) |
| **K10** | De hook verbiedt `log.md` met de hand aan te passen; na het verwijderen van een concept moet het | De code, als fout (`BG-20`) |
| **K11** | De to-do README: "nog niet gebouwd". Alles in de map is gebouwd | `BG-23` |
| **K12** | De release notes: `main` staat op `fbaaf397`. GitHub: op `f41ce74c`, met daarbij de release `0.0.1` | GitHub |
| **K13** | De lektoets zegt dat fase 8 de toets herhaalt met de modellen van het product. Er zijn alleen uitslagen van vier eerdere rondes | Niet herhaald (`SC-09`) |
| **K14** | `vervangen-zonder-schakelaar` (geen schakelaar voor het delen) en `AGENTS.md` (zichtbaar gedrag achter een schakelaar) | `AGENTS.md`. De uitzondering gold zolang er geen gebruikers waren, en teamkennis staat inmiddels toch achter een vlag |
| **K15** | `G123` noemt een Mac waarop de pipeline faalt; `checks-voor-het-pushen` zegt dat hij daar sinds 18 december 2026 slaagt | Geslaagd, zonder de verpakte app en met vier overgeslagen tests |
| **K16** | De README laat headless ontwikkelen met de serverbundel van alleen LiteLLM; de app gebruikt de gecombineerde bundel | De gecombineerde bundel ([upstream-fork](../upstream-fork/spec.md)); met de andere ontbreken breinen, routines, Voor jou, feedback en connecties |
| **K17** | De regels voor vertrouwelijkheid (de skill in `.warden/`) slaan verzonnen testgegevens over. `demo-zonder-namen-van-personen` zegt dat ook een verzonnen naam bij elke push beoordeeld moet worden, en in de praktijk twijfelde de beoordelaar eraan (`B20`, `B30`, `G46`) | Allebei: de uitzondering staat zo in de regels (`FR-059`), en omdat ze niet betrouwbaar werkt, gebruikt de demo rollen en soorten (`FR-008`) |
| **K18** | De kennisbank (`lektoets`): de beoordelaar leest ook de slotzin van de AI. Het bestand van de reviewer: hij krijgt alleen de map van het geval en de invoer van `brein_delen` | Het bestand van de reviewer. Een lek in de slotzin ziet hij niet, tenzij wie hem start die zin apart meegeeft |
| **K19** | Het besluit `to-do-map`: de lijst noemt ook in welke PR een plan is vastgelegd. De lijst zelf: alleen een datum | De lijst (`FR-119`) |
| **K20** | Afwijking `G7`, uit fase 0: een bevinding op een bestand met een aanhalingsteken of stuurteken in de naam komt zonder plaats in de melding. De code kent zo'n plaats onder de ruwe naam en toont haar als de beoordelaar die naam precies overneemt | De code (`RG-14`) |

## 14. Open vragen

- **OV-01** **[OPEN]** Waarom start de CI op GitHub niet meer, en wat moet er gebeuren vóór de volgende release (`BG-01`)? Tot
  dan is een geslaagde run op een schone Linux-machine het enige bewijs. Let op `BG-25`: op een commit die al in `nightly`
  zit, slaagt het script zonder iets te toetsen.
- **OV-02** **[OPEN]** Moet GitHub een geslaagde CI eisen voor `nightly`, en moeten runs op `nightly` altijd uitlopen (`BG-02`,
  `BG-03`)? Een harde eis kan pas als `OV-01` opgelost is.
- **OV-03** **[OPEN]** Horen in de CI: de tests van `@bonzaiwork/harness`, de tests van de sessiehook en de controle van de
  kennisbank? En komt er een test van de pre-push-hook, met een wegwerp-repository en een nagespeelde beoordelaar (`BG-05`,
  `BG-15`, `BG-19`)? En krijgt het lokale script een manier om alles te draaien op een commit die al in `nightly` zit
  (`BG-25`)?
- **OV-04** **[OPEN]** Blijft de beoordeling op vertrouwelijkheid een vangnet op de machine van de bouwer, of wordt ze een slot op
  de server? Daarbij horen: een vraag om bevestiging bij `--no-verify` in een sessie (`B8`), een lijst van eigen adressen
  (`G3`), en niet meer twijfelen aan wat al openbaar is (`G46`). En blijft ze via `claude` lopen, of moet ze via LiteLLM? De
  reden voor `claude` is niet vastgelegd (`BG-12`).
- **OV-05** **[OPEN]** Moet `principes-review` zijn maatstaf uit de specificatie en het plan van het onderwerp halen (`BG-14`)?
  Bij een herbouw ligt dat voor de hand.
- **OV-06** **[OPEN]** Hoe wordt er voortaan uitgebracht: een ruimere uitzondering op GitHub voor een push van precies de
  geteste commit, of met een PR en daarna altijd `main` terug in `nightly` (`BG-16`, `BG-17`)?
- **OV-07** **[OPEN]** Wie herschrijft "Volgende release" naar wat er in de eerste persoonlijke release zit (`BG-18`)?
- **OV-08** **[OPEN]** Blijft de tabel "Genomen beslissingen" in de README bestaan naast de kennisbank en de specificaties?
- **OV-09** **[OPEN]** Wat wordt de rol van de to-do-map, en waar gaan de open punten uit de afwijkingen van delen op verzoek
  heen (`BG-23`)?
- **OV-10** **[OPEN]** Komen er een Windows-job en een macOS-job (`BG-24`)? Zie ook
  [desktop-en-verpakking](../desktop-en-verpakking/spec.md).
- **OV-11** Niet vast te stellen uit de repository: of `0ad96f9f` getest is vóór hij op 19 december 2026 op `main` kwam, en of
  iemand een installer kreeg. De release `0.0.1` op GitHub is een voorlopige release zonder bestanden en zonder tekst.
- **OV-12** Niet vast te stellen uit de repository: of de geplande sessie die sync-PR's beoordeelt nog draait; ze staat
  buiten de repository (README).

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [checks-voor-het-pushen](../../kennisbank/knowledge/besluiten/platform/checks-voor-het-pushen.md) | `kennisbank/checks-voor-het-pushen` | FR-032, FR-034 tot en met FR-080 |
| [demo-zonder-namen-van-personen](../../kennisbank/knowledge/besluiten/platform/demo-zonder-namen-van-personen.md) | `kennisbank/demo-zonder-namen-van-personen` | FR-008 |
| [ontwerp-teksten-review](../../kennisbank/knowledge/besluiten/platform/ontwerp-teksten-review.md) | `kennisbank/ontwerp-teksten-review` | FR-081 tot en met FR-083 |
| [upstream-workflows-uit](../../kennisbank/knowledge/besluiten/platform/upstream-workflows-uit.md) | `kennisbank/upstream-workflows-uit` | FR-014 tot en met FR-023 |
| [releases-mergen](../../kennisbank/knowledge/besluiten/platform/releases-mergen.md) | `kennisbank/releases-mergen` | FR-002, FR-123 |
| [kennisbank-via-sessiehook](../../kennisbank/knowledge/besluiten/platform/kennisbank-via-sessiehook.md) | `kennisbank/kennisbank-via-sessiehook` | FR-087 tot en met FR-116 |
| [sync-is-code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md) | `kennisbank/sync-is-code` | FR-107, FR-113 |
| [to-do-map](../../kennisbank/knowledge/besluiten/platform/to-do-map.md) | `kennisbank/to-do-map` | FR-119 tot en met FR-122 |
| [specificatie-eerst](../../kennisbank/knowledge/besluiten/platform/specificatie-eerst.md) | `kennisbank/specificatie-eerst` | FR-010 |
| [eerste-release-persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | `teamkennis/OV-01` | FR-133 |
| [git-meegeleverd](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md) | `project-breinen/B1` | FR-029 |
| [vervangen-zonder-schakelaar](../../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md) | `delen-op-verzoek/V7` | FR-009 |
| [niet-doen](../../kennisbank/knowledge/eisen/niet-doen.md) (regels) | – | FR-001 tot en met FR-006 |
| [windows-regels](../../kennisbank/knowledge/eisen/windows-regels.md) (regels) | – | FR-013 |
| [lektoets](../../kennisbank/knowledge/architectuur/lektoets.md) (werkwijze) | – | FR-084 |
| [release-stroom](../../kennisbank/knowledge/architectuur/release-stroom.md) (werkwijze) | – | FR-123 tot en met FR-131 |
| [bouwplan van delen op verzoek](../../to-do/delen-op-verzoek-bouwplan.md) §1 (werkwijze) | – | FR-075, FR-086, FR-140 |
| `AGENTS.md` in de root (regels) | – | FR-001, FR-005, FR-007, FR-009 tot en met FR-012 |

**Vervangen besluiten**

| Besluit | Wat er nu geldt |
|---|---|
| Een markering van een reviewer met een hook van Claude Code op `git push` (tot 14 december 2026; beschreven in [checks-voor-het-pushen](../../kennisbank/knowledge/besluiten/platform/checks-voor-het-pushen.md)) | De pre-push-hook van git |
| [okf-en-icm](../../kennisbank/knowledge/besluiten/breinen/okf-en-icm.md) (`kennisbank/okf-en-icm`) | Een brein volgt OKF en ICM niet meer; de kennisbank volgt OKF nog |
