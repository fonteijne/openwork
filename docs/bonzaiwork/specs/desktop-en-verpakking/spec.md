# De desktop-app: starten, bouwen en verpakken: specificatie

Hoe BonzaiWork als desktop-app "Bonzai" start, waar een build zijn instellingen vandaan haalt en wat er in de verpakte app
zit, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Het verpakken bestaat sinds 1 november 2026 (PR #5), de eigen iconen en de naam in de menubalk sinds 4 december, de updater staat uit sinds 18 december en het bestand met bouwinstellingen bestaat sinds 19 december 2026. Linux wordt in de CI gebouwd en getest, macOS is met de hand bekeken, Windows is nooit gebouwd of gedraaid. Ondertekenen en een eigen updatekanaal zijn niet gebouwd. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [README](../../README.md) (besluiten O1, O3 en O4, "Bevindingen", "Bouwinstellingen"), [referentie](../../referentie.md) (de oorspronkelijke opdracht), [windows.md](../../windows.md), [release notes](../../release-notes.md), [project-breinen-plan](../../project-breinen-plan.md) §3.1 en [fase 0](../../project-breinen-fase0.md) (git), [ui-v3](../../ui-v3.md) (V3-14 en V3-15), [release-instellingen](../teamkennis/release-switch.md) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/platform/`](../../kennisbank/knowledge/besluiten/platform/), plus één in `breinen/` en één in `functies/` (bijlage A) |
| **Grenst aan** | [litellm-en-keys](../litellm-en-keys/spec.md): de opslag van keys, de keystand en de proxy. [engine-en-toegang](../engine-en-toegang/spec.md): het wachten op de engine, de keuze van de geschiedenis, Claude Code. [releaseschakelaars](../releaseschakelaars/spec.md): de vlaggen. [ontwikkelproces](../ontwikkelproces/spec.md): de CI, de controle vóór de push, promoveren en release notes. [upstream-fork](../upstream-fork/spec.md): het aanhaakpunt en `PATCHES.md`. [feedback](../feedback/spec.md): wat er in een feedbackmelding zit. [app-shell](../app-shell/spec.md): de vensterbalk en de sneltoetsen. [onboarding](../onboarding/spec.md): de eerste start die de smoketest doorloopt. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de backend-interface waar de brug achter zit, en de demo. [documentpaneel](../documentpaneel/spec.md): welke links in een antwoord openen en waar. [teamkennis](../teamkennis/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md): wat git doet en hoe het afgeschermd is |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Open in Finder"). Meldingen van de
  bouwscripts, commando's, bestanden en variabelen staan in codeopmaak.
- Nummers: `D` doel, `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `OV` open vraag, `K` tegenspraak tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt: een harde eis (`E1` tot en met `E7`), een besluit (`O3`,
  `naam-pas-na-ready`), een regel uit `ui-v3.md` (`V3-14`, `V3-15`), een besluit over git (`B1`, `B2`), een afwijking van de
  referentie (`readme/afwijking-6`), een regel uit `windows.md` (`W4`), of `code` als alleen de code of een opmerking daarin
  het zegt. Bijlage A zet de besluiten op een rij.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app of build bekeken.
- "De schil" is de desktop-schil van OpenWork: het hoofdproces, het venster en het menu. BonzaiWork gebruikt die en wijzigt er
  twee kleine dingen aan (de updater en het menu-item ervan).
- Merktekens: **[DEMO]** werkt alleen in de demo, **[OP SLOT]** zichtbaar maar uitgeschakeld, **[VLAG UIT]** achter een
  schakelaar die standaard uit staat, **[VOORSTEL]** niet gebouwd, **[OPEN]** de eigenaar moet nog beslissen,
  **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem. Zonder teken: gebouwd en werkt in de echte app.

## 1. In het kort

Bonzai is een desktop-app voor macOS, Windows en Linux. Hij bestaat uit de schil en de server van OpenWork, met de eigen
schermen en de eigen serveronderdelen van BonzaiWork. Bij de start loopt eerst een klein eigen begin. Dat leest wat bij het
bouwen is vastgelegd (vooral het adres van LiteLLM), zet de gehoste modellen en de updater van OpenWork uit, koppelt de
sleutelhanger van het systeem en geeft daarna het werk over aan de schil. De schil opent het venster en start de server in
hetzelfde proces.

Wie een build maakt, zet de instellingen één keer in een privébestand buiten de openbare repository:
`~/.config/bonzaiwork/build.env`. Eén opdracht maakt daarna de app: `node apps/bonzaiwork/scripts/package.mjs`. Die bouwt de
onderdelen, haalt een uitgedunde git op die in de app meegaat, en verpakt alles onder de naam en met de iconen van Bonzai. Een
foute instelling, een ontbrekend icoon of een icoon van OpenWork stopt de bouw.

De eerste release heeft geen updatekanaal. Een nieuwe versie installeer je met de hand over de oude. Projecten, sessies en
de Bonzai Key blijven dan staan, want die staan niet in de app zelf.

Een smoketest start de verpakte Linux-app met een leeg profiel, doorloopt de eerste start en één beurt, en controleert dat er
niets naar de cloud van OpenWork gaat.

## 2. Waarom

**De gebruiker installeert één ding.** BonzaiWork moet werken zonder andere programma's op het apparaat (`E1`). My agent
heeft git nodig, en teamkennis ook als die aan staat **[VLAG UIT]** (`bonzaiworkTeamKnowledge`). Een Mac zonder
ontwikkeltools toont bij de eerste git een venster van Xcode, en op Windows is er meestal geen git. Daarom zit git in de app
(`git-meegeleverd`).

**OpenWork blijft samen te voegen.** BonzaiWork volgt de releases van OpenWork (`E3`). Daarom wijzigt het de start van de
schil niet, maar zet het er een eigen begin voor dat alleen omgeving zet en onderdelen aanmeldt. Dezelfde gedachte bepaalt de
verpakking: de eigen configuratie leest die van OpenWork en vervangt alleen wat van BonzaiWork is. Wat OpenWork daar
verandert, komt dan vanzelf mee (`readme/afwijking-6`).

**Eén build hoort bij één LiteLLM.** De eigenaar besloot dat het adres in de build zit en dat de eerste start alleen de key
vraagt (`O3`). Een verdere reden is niet vastgelegd. Een andere installatie vraagt dus een andere build.

**De repository is openbaar, de instellingen niet.** Het adres van LiteLLM en de voorgestelde connecties zijn van het team
zelf. Op de opdrachtregel zijn ze niet te beheren en blijven ze in de geschiedenis van de shell staan. In een genegeerd
bestand in de repository heeft elke worktree een eigen kopie nodig, en `git add -f` publiceert het alsnog. Eén bestand
buiten de repository lost dat op (`bouwinstellingen-in-een-bestand`).

**De key mag niet kwijtraken door een naam.** De sleutelhanger bewaart de sleutel onder een naam die Electron afleidt van de naam
van de app aan het eind van het laden. Voor bestaande installaties is dat "OpenWork Safe Storage". Wie de app eerder
hernoemt, maakt alle bewaarde keys onleesbaar. Daarom heet de app tijdens het opstarten nog even OpenWork, en verandert de
zichtbare naam pas daarna (`naam-pas-na-ready`).

**Geen updates van een ander product.** De updater van OpenWork haalt zijn versies bij OpenWork. Zou hij draaien, dan kon hij
Bonzai vervangen door OpenWork. De eigenaar besloot op 18 december 2026 dat de eerste release geen updater heeft (`OV-01` van
teamkennis).

**Een fout hoort bij de bouw op te vallen, niet bij de gebruiker.** De bouw keurt instellingen met dezelfde regels als de app.
De controle op iconen is er omdat OpenWork iconen kan toevoegen of verplaatsen: dat moet bij de bouw misgaan en niet het beeld
van OpenWork meeleveren (`code`).

De beloftes waar de rest uit volgt:

1. De gebruiker hoeft niets anders te installeren.
2. Er gaat geen verkeer naar de cloud van OpenWork (`E6`).
3. Een nieuwe build kost de gebruiker zijn key, projecten of sessies niet.
4. Waarden van het team staan nooit in de repository, en de bouw toont ze niet bij het laden.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Bonzai | "Bonzai" | `productName`, `copy.appName` | De naam van de app. Mappen, pakketten, routes en variabelen heten `bonzaiwork`. |
| Het eigen begin | – | Electron-entry, `desktop-main/main.ts` | Het eerste dat draait als de app start. |
| De schil | – | upstream shell, `apps/desktop/electron/` | Het hoofdproces van OpenWork: venster, menu, server starten. |
| De engine | – | OpenCode v2 | Het onderdeel dat de AI draait. De oude engine (OpenCode v1) draait nog mee. |
| De brug | – | preload bridge, `window.__OPENWORK_ELECTRON__` | Waarmee de schermen de schil iets vragen: een map kiezen, een link openen. |
| Bouwinstellingen | – | `BONZAIWORK_*`, `build.env` | Waarden die de bouwer kiest en die in de build komen. |
| Ingebakken | – | baked, `build-config.json` | Bij het bouwen vastgelegd in de app. |
| Datamap | – | `BONZAIWORK_STATE_DIR`, state | De map waar BonzaiWork zijn eigen toestand bewaart: `bonzaiwork` in de gebruikersmap van de app. |
| Gebruikersmap van de app | – | `userData` | De map die Electron per gebruiker aanhoudt. Heet `com.differentai.openwork` en is gedeeld met OpenWork. |
| Sleutelhanger-item | – | "OpenWork Safe Storage" | Het item in de sleutelhanger van het systeem waarmee de keys versleuteld zijn. |
| Meegeleverde git | – | dugite-native, `<resources>/git` | De uitgedunde git in de app. |
| Doel | – | target, bijvoorbeeld `darwin-arm64` | Besturingssysteem en processor waarvoor gebouwd wordt. |
| Installer | – | `dmg`, `nsis`, `AppImage` | Het bestand waarmee je de app installeert. |
| Uitgepakte app | – | `--dir` | De app als map, zonder installer. |
| Smoketest | – | `smoke-packaged.mjs` | De test die de verpakte app start en gebruikt. |
| Host-token | – | `hostToken`, `X-OpenWork-Host-Token` | Bewijs dat een verzoek van het beheerde venster komt. |

Woorden met meer dan één betekenis:

- **Sleutel** is de Bonzai Key of iets in de sleutelhanger. Deze specificatie schrijft "key" voor de Bonzai Key.
- **Doel** is bij het verpakken het platform; bij de bouwer van OpenWork heet ook de soort installer zo.
- **Melding** is een foutmelding of een bericht van de bouw. Wat de gebruiker met "Send feedback" stuurt, heet hier
  feedbackmelding ([feedback](../feedback/spec.md)).
- **Leeg** werkt bij het bouwen anders dan bij het starten: zie FR-008 en FR-021.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Eén opdracht maakt van de repository een app die de gebruiker zonder andere programma's kan gebruiken (`E1`).
- **D-2** De start en de verpakking van OpenWork blijven zo veel mogelijk ongewijzigd (`E3`).
- **D-3** De app heet en oogt als Bonzai waar dat zonder extra wijziging in OpenWork kan (`O4`, `V3-14`).
- **D-4** Een nieuwe build behoudt keys, projecten en sessies.
- **D-5** De app haalt geen updates, modellen of catalogus bij OpenWork (`E6`).
- **D-6** Geen waarde van het team komt in de openbare repository.
- **D-7** De verpakte app wordt als geheel getest voordat een wijziging in `nightly` komt.

**Bewust niet gebouwd**

- **Een updatekanaal.** De eerste build installeer en vervang je met de hand (`OV-01` van teamkennis). Een instelling waarmee een
  build een eigen adres voor updates kon krijgen, is op 18 december 2026 weggehaald. Een eigen kanaal is **[VOORSTEL]**
  (OV-01).
- **Het adres van LiteLLM laten invullen door de gebruiker** (`O3`).
- **De naam vóór het opstarten veranderen.** Dan verliest elke gebruiker zijn bewaarde key. Twee andere wegen vielen ook af: een
  kleine wijziging in het hoofdproces van OpenWork (een extra regel in `PATCHES.md` en een test op Windows; kan alsnog als
  de korte flits stoort) en de naam in `desktop-bootstrap.json` (vraagt een adres van de cloud van OpenWork, slaat de eerste
  werkmap over en raakt het aanmelden daar) (`naam-pas-na-ready`).
- **Een configuratie voor het verpakken in YAML.** De bouwer voegt lijsten samen, dus de schermen en het publicatieadres van
  OpenWork zouden erin blijven (`readme/afwijking-6`).
- **Git via het npm-pakket `dugite`.** Dat downloadt bij het installeren van pakketten en komt in het archief van de app
  terecht (fase 0 §1). De app gebruikt alleen het losse bestand met git.
- **Git over HTTPS.** De onderdelen daarvoor zijn eruit gehaald, zodat het niet kan in plaats van dat het niet mag (`B2`).
- **De lijst van voorgestelde connecties bij de start ophalen.** Dat vraagt een dienst die er niet is, en de adressen horen bij
  een build (`bouwinstellingen-in-een-bestand`).
- **Eén `OPENCODE_DB` voor het hele proces** om de sessies apart te houden. Die bereikt ook de oude engine, die het bestand van
  de engine (OpenCode v2) niet kan openen; de verpakte app startte toen niet (`eigen-v2-geschiedenis`).
- **Iconen maken tijdens het verpakken.** Ze staan in de repository, zodat bouwen op een Mac geen browser nodig heeft (`code`).

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Installeert Bonzai met de hand, start hem, opent mappen en links vanuit de app. |
| Bouwer van een build | Beheert `build.env`, draait `package.mjs`, geeft de installer door. Kiest het adres van LiteLLM, de keystand, de modellen en de voorgestelde connecties. |
| Beheerder van een apparaat | Kan vóór de start variabelen zetten waarmee onderdelen uit gaan (US-12). |
| Ontwikkelaar | Draait de schermen los in de browser, maakt iconen, houdt de regels voor Windows aan. |
| De CI | Bouwt de Linux-app en draait de smoketest ([ontwikkelproces](../ontwikkelproces/spec.md)). |
| De schil van OpenWork | Opent het venster, start de server, levert de brug. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. P1 is de kern: zonder P1 is er geen app om te geven.

### US-1 De app starten (P1)

De gebruiker start Bonzai en komt in zijn eigen omgeving, zonder iets in te stellen behalve zijn key.

**Waarom P1.** Zonder werkende start is er geen product.
**Los te toetsen.** De smoketest van de verpakte Linux-app (US-9).

1. **Gegeven** een verpakte build en een leeg profiel, **wanneer** de gebruiker de app start, **dan** verschijnt het
   welkomscherm van Bonzai met het adres van LiteLLM uit de build. De gebruiker vult dat adres niet in.
2. **Gegeven** dezelfde start, **dan** heeft het eigen begin vóór het laden van de schil de instellingen van de build gezet, de
   gehoste en gratis modellen van OpenWork uitgezet, de updater uitgezet en de sleutelhanger gekoppeld.
3. **Gegeven** het venster is er eerder dan de server, **dan** toont het een skelet met het logo en "Bonzai" (voor een
   schermlezer heet het "Connecting to Bonzai"), probeert de app de server tot 20 keer te bereiken met 500 ms ertussen, en
   vraagt ze na de eerste mislukte poging één keer om een herstart van de server.
4. **Gegeven** de server blijft weg, **dan** staat er "The local server is not reachable. Check that Bonzai is still running."
   als kale tekst in het venster, zonder knop (BG-13).
5. **Gegeven** de server is gevonden maar zijn status is niet te lezen, **dan** staat er "The local server is not responding",
   de reden en de knop "Retry".
6. **Gegeven** de engine is nog niet klaar, **dan** is de app te zien met de balk "The AI service is starting. The first time
   takes a moment." Mislukt de engine, dan staat er een foutbalk "Bonzai could not start. Close Bonzai and open it again."
   met "Retry". De tijden en toestanden staan in [engine-en-toegang](../engine-en-toegang/spec.md).
7. **Gegeven** een build zonder leesbaar adres van LiteLLM, of zonder de schil, **dan** start de app niet, met de fout
   `build-config.json has no litellmBaseUrl.` of `The OpenWork desktop shell (electron/main.mjs) was not found.`

### US-2 De instellingen van een build één keer vastleggen (P1)

De bouwer zet de waarden van het team in één privébestand en hoeft ze daarna bij geen enkele build meer te typen.

**Waarom P1.** Zonder adres van LiteLLM is er geen build, en een waarde in de openbare repository is niet terug te halen.
**Los te toetsen.** `node --test apps/bonzaiwork/scripts/build-env.test.mjs`.

1. **Gegeven** `~/.config/bonzaiwork/build.env` met rechten 600, **wanneer** de bouwer een build maakt, **dan** gebruikt de bouw
   die waarden en meldt hij het pad en de namen: `[bonzaiwork] build settings from <pad>: <namen>`. Waarden staan niet in die
   melding.
2. **Gegeven** een variabele die al in de omgeving staat, **dan** wint die van het bestand, ook als ze leeg is.
3. **Gegeven** `BONZAIWORK_BUILD_ENV` met een pad, **dan** leest de bouw dat bestand. Bestaat het niet, dan stopt de bouw met
   `BONZAIWORK_BUILD_ENV names a file that does not exist: <pad>`. Is de variabele leeg, dan leest de bouw geen bestand.
4. **Gegeven** een bestand dat andere gebruikers van het apparaat kunnen gebruiken, **dan** stopt de bouw en noemt hij de
   oplossing: `<pad> can be read by other people on this computer; make it private with: chmod 600 "<pad>"`. Op Windows is
   deze controle er niet.
5. **Gegeven** een naam in het bestand die niet met `BONZAIWORK_` begint, **dan** stopt de bouw en noemt hij die namen:
   `<pad> may only set BONZAIWORK_ names; remove <namen>.`
6. **Gegeven** een van die fouten, **dan** is er niets uit het bestand toegepast.
7. **Gegeven** geen bestand op de gewone plek, **dan** gaat de bouw door met wat er in de omgeving staat.

### US-3 De app bouwen en verpakken (P1)

De bouwer maakt met één opdracht een app die hij kan testen of doorgeven.

**Waarom P1.** Dit is de enige weg van de code naar de gebruiker.
**Los te toetsen.** `node apps/bonzaiwork/scripts/package.mjs --dir --linux` in de CI. Foutpaden hebben geen eigen test.

1. **Gegeven** geldige instellingen, **wanneer** de bouwer `node apps/bonzaiwork/scripts/package.mjs --dir --mac` draait, **dan**
   staat er een uitgepakte app in `apps/desktop/dist-electron/bonzaiwork/`. Zonder `--dir` maakt de opdracht installers.
2. **Gegeven** geen adres van LiteLLM, **dan** stopt de opdracht meteen, vóór het bouwen, met een melding die de variabele en het
   voorbeeldbestand noemt.
3. **Gegeven** een adres dat niet https is (en niet op het eigen apparaat), of dat een wachtwoord, query of fragment heeft, een
   onbekende keystand, of een voorgestelde connectie die niet klopt, **dan** stopt de bouw met de reden. Bij een connectie
   noemt hij de plaats in de lijst, niet de inhoud. Deze controle komt pas na de lange bouw van de onderdelen van OpenWork
   (BG-14).
4. **Gegeven** een stap die mislukt, **dan** stopt de hele opdracht met de uitkomst van die stap.
5. **Gegeven** geen internet, maar een eerder opgehaalde git voor hetzelfde doel, **dan** gaat die mee, met
   `[bonzaiwork] WARNING: fetching git failed; shipping the git fetched earlier (<bron>).`
6. **Gegeven** geen internet en geen git voor dit doel, **dan** stopt de bouw: zonder git werkt My agent niet.

### US-4 Geen updates en geen verkeer van OpenWork (P1)

De gebruiker blijft Bonzai houden, en de app praat niet met de cloud van OpenWork.

**Waarom P1.** Een update van OpenWork zou Bonzai vervangen; verkeer naar de cloud schendt een harde eis (`E6`).
**Los te toetsen.** De smoketest: "the upstream updater is not registered" en "no traffic to *.openworklabs.com".

1. **Gegeven** een draaiende app, **dan** is er geen onderdeel dat naar updates zoekt en staat er geen "Check for Updates..." in
   het menu.
2. **Gegeven** een omgeving die de updater aan wil zetten, **wanneer** de app start, **dan** blijft hij uit.
3. **Gegeven** een omgeving die externe opslag voor My agent aan wil zetten, **wanneer** de app start, **dan** blijft die uit
   **[VLAG UIT]** (`bonzaiworkPersonalRemote`).
4. **Gegeven** het lege profiel van de smoketest, **wanneer** een gebruiker de eerste start, een beurt en een feedbackmelding
   doorloopt, **dan** gaat er geen verzoek naar `*.openworklabs.com`. Wat de engine zelf ophaalt, ziet de test niet (BG-04).

### US-5 De naam Bonzai, zonder de key te verliezen (P1)

De gebruiker ziet Bonzai en hoeft zijn key na een nieuwe build niet opnieuw in te voeren.

**Waarom P1.** Een verkeerde naam op het verkeerde moment kost elke gebruiker zijn key.
**Los te toetsen.** `native-app-name.test.ts`, de smoketest (het commando voor de naam bestaat nog) en op een Mac: na een
nieuwe build komt het welkomscherm niet terug.

1. **Gegeven** een Mac, **wanneer** de schermen laden, **dan** worden de naam in de menubalk, in "About", "Hide" en "Quit", en de
   titel van het venster "Bonzai". Bij het starten staat er even "OpenWork".
2. **Gegeven** een installatie met een bewaarde key, **wanneer** er een nieuwe build start, **dan** leest die dezelfde key.
3. **Gegeven** de schil weigert of kent het commando voor de naam niet, **dan** werkt de app gewoon door onder de oude naam.
4. **Gegeven** Windows of Linux, **dan** vraagt de app geen andere naam aan. De titel van het venster blijft daar "OpenWork".

### US-6 Git werkt zonder installatie (P1)

De geschiedenis van My agent werkt op een apparaat zonder git.

**Waarom P1.** Zonder git is er geen My agent met geschiedenis.
**Los te toetsen.** De CI draait de tests van `packages/bonzaiwork-brains` op de uitgedunde Linux-git; de smoketest start hem
uit de verpakte app.

1. **Gegeven** een verpakte app op een apparaat zonder git, **dan** gebruikt BonzaiWork de git uit de app.
2. **Gegeven** het ophalen bij de bouw, **dan** klopt de controlesom van het bestand met de vaste waarde voor dat doel, of de bouw
   gebruikt het niet.
3. **Gegeven** een beschadigd bestand in de tussenopslag, **dan** haalt de bouw het één keer opnieuw op.
4. **Gegeven** de meegeleverde git, **dan** kan hij niet over HTTPS werken en gebruikt hij voor SSH het programma van het
   systeem.

### US-7 Mappen en links buiten de app openen (P2)

De gebruiker opent een map in zijn bestandsbeheer of een link in zijn eigen browser.

**Waarom P2.** Handig en verwacht, maar de app werkt ook zonder.
**Los te toetsen.** Met de hand in de desktop-app. Alleen het openen van een inlogadres heeft een eigen test
(`connections.test.tsx`).

1. **Gegeven** een pad van een map in de app, **wanneer** de gebruiker op het mapicoon klikt ("Open in Finder", "Open in Explorer"
   of "Open in file manager"), **dan** opent die map. Lukt dat niet, dan zegt de app "This folder did not open. Check whether it
   still exists."
2. **Gegeven** een bestand, **wanneer** de gebruiker op "Show in folder" klikt, **dan** toont het bestandsbeheer het bestand.
   Bestaat het niet meer, dan opent de map erboven. Bestaat die ook niet, dan gebeurt er niets en zegt de app niets (BG-12).
3. **Gegeven** een weblink in een sessie of op een pagina, **wanneer** de gebruiker erop klikt, **dan** opent zijn eigen browser.
   Een link met `mailto` in een antwoord opent het mailprogramma. Voor andere links in een antwoord, zie BG-18.
   Lukt dat niet, dan zegt de app "The link did not open in your browser. Try again."
4. **Gegeven** een browser die er langer dan 4 seconden over doet, **dan** meldt de app geen fout. Dezelfde link opent intussen
   geen tweede keer.
5. **Gegeven** een scherm dat een map vraagt, **dan** toont de app de mapkiezer van het systeem, waarin de gebruiker ook een
   nieuwe map kan maken. Annuleren verandert niets. De enige plek die hem vraagt, extra mappen van een project, staat bij de engine
   (OpenCode v2) **[OP SLOT]** ([instellingen](../instellingen/spec.md)).
6. **Gegeven** de demo in een browser, **dan** ontbreken de knoppen voor mappen en opent een link in een nieuw tabblad **[DEMO]**.

### US-8 Het eigen icoon (P2)

De gebruiker herkent Bonzai aan zijn icoon, op elk platform.

**Waarom P2.** Herkenning; de app werkt ook met een ander icoon, maar het logo van OpenWork meeleveren mag niet zomaar (`O5`).
**Los te toetsen.** `node apps/bonzaiwork/scripts/make-icons.mjs --check` (zonder browser) en de smoketest.

1. **Gegeven** een verpakte app, **dan** heeft hij de witte bonsai op blauw als icoon, licht en donker gelijk.
2. **Gegeven** een ontwikkelaar die de favicon, de primaire kleur of de tekening wijzigt zonder de iconen opnieuw te maken,
   **dan** faalt de controle.
3. **Gegeven** een eigen icoon dat ontbreekt, of een icoon van OpenWork dat na een samenvoeging meekomt, **wanneer** de bouwer de
   app verpakt, **dan** stopt de bouw en noemt hij het bestand of de instelling.

### US-9 De verpakte app als geheel testen (P2)

Voordat een wijziging in `nightly` komt, is de echte, verpakte app gestart en gebruikt.

**Waarom P2.** Een bewaker, geen functie. Hij vond onder meer dat de app met één `OPENCODE_DB` voor het hele proces niet startte.
**Los te toetsen.** `xvfb-run -a node apps/bonzaiwork/scripts/smoke-packaged.mjs`, na een bouw met `--dir --linux`.

1. **Gegeven** een uitgepakte Linux-app met een adres van LiteLLM op het eigen apparaat, **wanneer** de test draait, **dan** start
   hij een nagespeelde LiteLLM op dat adres en een proxy die alles opschrijft en niets doorlaat, en doorloopt hij de app met een
   leeg profiel.
2. **Gegeven** dezelfde uitgepakte app, **wanneer** de test klaar is, **dan** heeft hij alles uit FR-053 gecontroleerd en eindigt
   hij met `smoke passed` of `smoke failed: <n> check(s)`.
3. **Gegeven** een controle die faalt, **wanneer** de test stopt, **dan** is de uitkomst een fout. In
   `apps/bonzaiwork/dist-electron/` staan alleen schermafdrukken van de stappen die bereikt zijn: een beurt zonder antwoord
   (`smoke-failure.png`), het gesprek (`smoke-chat.png`) en de feedbackdialoog (`smoke-feedback.png`). Loopt de test eerder
   vast, dan zijn er alleen de foutmelding en het eind van de log van de app.
4. **Gegeven** de omgeving zet externe opslag voor My agent aan, **dan** moet de app die toch uit melden. Zo test hij als
   aanvaller.

### US-10 Een nieuwe versie met de hand installeren (P2)

**Waarom P2.** Zonder updatekanaal is dit de enige weg naar een nieuwe versie, maar hij is zelden nodig.
**Los te toetsen.** Met de hand. Een volledige installer is niet aantoonbaar getest **[NIET GEMETEN]**.

1. **Gegeven** een nieuwere build, **wanneer** de gebruiker hem installeert, **dan** vervangt hij de oude, en blijven projecten,
   sessies en de key staan.
2. **Gegeven** een Mac met een build van vóór het eigen icoon, **dan** zeggen de release notes: sluit de app, haal hem uit het
   Dock en uit Programma's, en installeer daarna de nieuwe. Anders kan macOS het oude icoon blijven tonen.

### US-11 Alleen de eigen sessies zien (P2)

De gebruiker ziet in Bonzai geen sessies van een losse OpenCode, en die blijven ongemoeid.

**Waarom P2.** Raakt alleen wie OpenCode ook los gebruikt, maar dan gaat het om andermans gegevens.
**Los te toetsen.** De smoketest en `server-hooks.test.ts`.

1. **Gegeven** een nieuwe installatie, **wanneer** de gebruiker een sessie voert, **dan** staat die in de datamap van BonzaiWork,
   in `opencode/opencode.db`.
2. **Gegeven** een losse OpenCode met sessies op hetzelfde apparaat, **dan** toont Bonzai die niet en zet de engine die
   database niet om.
3. **Gegeven** een installatie die al sessies had in de eigen database van de server, **dan** blijven die in gebruik.

### US-12 Een onderdeel uitzetten zonder nieuwe build (P3)

**Waarom P3.** Een noodrem voor de beheerder.
**Los te toetsen.** De app starten met de variabele en het scherm bekijken.

1. **Gegeven** `BONZAIWORK_DREAMING=0`, `BONZAIWORK_TODAY=0` of `BONZAIWORK_HARNESS=0` in de omgeving, **wanneer** de app start,
   **dan** staat dat onderdeel uit ([dromen](../dromen/spec.md), [agent-rondes](../agent-rondes/spec.md),
   [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)).
2. **Gegeven** `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE=true`, **dan** staat teamkennis aan **[VLAG UIT]**
   ([releaseschakelaars](../releaseschakelaars/spec.md)).
3. **Gegeven** een van die drie `BONZAIWORK_`-namen in `build.env`, **dan** verandert de gebouwde app niet: alleen de vijf
   instellingen van FR-009 komen in de build (afgeleid).

### US-13 Een venster dat past bij het systeem (P3)

**Waarom P3.** Uiterlijk en gemak.
**Los te toetsen.** Met de hand per platform. Het onthouden van maat en plek heeft een test in de schil
(`window-state.test.mjs`).

1. **Gegeven** de desktop-app, **dan** kan de gebruiker het venster verslepen aan de bovenbalk. Knoppen, links en velden in de
   balk blijven gewoon werken.
2. **Gegeven** een Mac buiten volledig scherm, **dan** blijft links 84 px vrij voor de knoppen van het systeem. **Gegeven** Windows
   of Linux, **dan** blijft rechts 148 px vrij.
3. **Gegeven** de desktop-app op elk platform, **wanneer** het venster opent, **dan** komen de vensterknoppen van het systeem en
   tekent de app er zelf geen (`V3-15`).
4. **Gegeven** een venster dat de gebruiker verplaatste of vergrootte, **wanneer** hij Bonzai sluit en weer opent, **dan** staat het
   venster op dezelfde plek, met dezelfde maat, en gemaximaliseerd als het dat was (FR-071).
5. **Gegeven** een bewaarde plek op een beeldscherm dat er niet meer is, **wanneer** Bonzai opent, **dan** verschijnt het venster in de
   standaardmaat op een scherm dat er wel is (FR-071).
6. **Gegeven** een Mac, **wanneer** de gebruiker het venster sluit, **dan** draait Bonzai door en opent een klik op het Dock het venster
   weer. **Gegeven** Windows of Linux, **dan** stopt Bonzai als het laatste venster sluit (FR-072).

### US-14 Bonzai op Windows (P3) **[NIET GEMETEN]**

**Waarom P3.** Windows is een beoogd platform, maar er is geen Windows-machine en geen test.
**Los te toetsen.** De lijst in [windows.md](../../windows.md) §3, met de hand op Windows 11.

1. **Gegeven** een Windows-build, **dan** zou de app git uit de app starten, de key met de versleuteling van Windows bewaren en
   mappen in Verkenner openen. Niets daarvan is gedraaid.
2. **Gegeven** een Linux-machine, **dan** is git voor Windows wel opgehaald, gecontroleerd en uitgedund (52 MB), maar nooit
   gestart.
3. **Gegeven** een bouw op Windows zelf, **dan** loopt die vermoedelijk vast (BG-08).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app, de server en het eigen begin samen. "De bouw" is wat `package.mjs` doet.

### A. Waar een build zijn instellingen vandaan haalt

- **FR-001** De bouw leest instellingen uit de omgeving en uit één bestand buiten de repository
  (`bouwinstellingen-in-een-bestand`).
- **FR-002** Het bestand is `~/.config/bonzaiwork/build.env`. Is `XDG_CONFIG_HOME` gezet, dan ligt `bonzaiwork/build.env`
  daaronder. Zo gebruikt elke worktree hetzelfde bestand en neemt `git add -A` het niet mee
  (`bouwinstellingen-in-een-bestand`).
- **FR-003** `BONZAIWORK_BUILD_ENV` wijst een ander bestand aan; dat moet bestaan. Leeg betekent: geen bestand
  (`bouwinstellingen-in-een-bestand`).
- **FR-004** Het bestand heeft het `.env`-formaat van Node: regels `NAAM=waarde`, commentaar met `#`, aanhalingstekens, en een
  waarde tussen aanhalingstekens mag over meer regels lopen. Zo blijft een lijst van connecties leesbaar
  (`bouwinstellingen-in-een-bestand`).
- **FR-005** De bouw accepteert alleen namen die met `BONZAIWORK_` beginnen. Zo kan het bestand geen `NODE_OPTIONS` of tokens van
  andere programma's meegeven (`bouwinstellingen-in-een-bestand`).
- **FR-006** De bouw weigert een bestand waar een ander dan de eigenaar rechten op heeft, behalve op Windows, waar die rechten
  niets zeggen (`code`).
- **FR-007** Alle controles gaan vóór het toepassen. Bij een fout is niets gezet en stopt de bouw
  (`bouwinstellingen-in-een-bestand`).
- **FR-008** Een naam die al in de omgeving staat, wint van het bestand, ook als hij leeg is. Zo kan één build een waarde
  overschrijven en heeft de CI geen bestand nodig (`bouwinstellingen-in-een-bestand`).
- **FR-009** Vijf instellingen komen in de build:

  | Instelling | Verplicht | Regels | Niet gezet |
  |---|---|---|---|
  | `BONZAIWORK_LITELLM_BASE_URL` | ja | Zie FR-010 | De bouw stopt |
  | `BONZAIWORK_KEY_MODE` | nee | `user` (één key per persoon) of `workspace` (één per project); iets anders stopt de bouw (`O1`) | `user` |
  | `BONZAIWORK_DEFAULT_MODEL` | nee | Naam van een model | Het eerste model in de lijst |
  | `BONZAIWORK_PREFERRED_MODELS` | nee | Namen met komma's ertussen; dubbele en lege vallen weg | De ingebouwde lijst: `gpt-6-luna`, `glm-5`, `glm-4.7-flash`, `qwen3.8-27b`, `gemini-3.8-flash`. Leeg gezet: geen |
  | `BONZAIWORK_SUGGESTED_CONNECTIONS` | nee | Zie FR-011 | Geen voorstellen |

  Wat ze in de app doen, staat in [litellm-en-keys](../litellm-en-keys/spec.md), [modellen](../modellen/spec.md) en
  [personal-connections](../personal-connections/spec.md).
- **FR-010** Het adres van LiteLLM is https. Http mag alleen voor `localhost`, `127.0.0.1` en `[::1]`, voor een LiteLLM op het
  eigen apparaat. Een gebruikersnaam, wachtwoord, query of fragment is niet toegestaan. Slashes aan het eind en een laatste
  `/v1` vallen weg; een ander pad mag (`O3`, `code`).
- **FR-011** Voorgestelde connecties zijn een JSON-lijst van hoogstens 24 objecten met precies `name`, `label` en `url`:
  - `name`: kleine letters, cijfers en streepjes, beginnend met een letter of cijfer, hoogstens 63 tekens, niet dubbel en niet
    `capabilities` of `projects`;
  - `label`: 1 tot 40 tekens, geteld na het weghalen van spaties aan de randen, zonder stuurtekens;
  - `url`: begint letterlijk met `https://` (`http://` alleen op het eigen apparaat: `localhost`, `127.0.0.1` of `[::1]`),
    hoogstens 2048 tekens, zonder spaties of stuurtekens, ook niet aan de randen, en zonder gebruikersnaam of wachtwoord.

  Eén regel die niet klopt, of een lijst van meer dan 24, stopt de bouw. De melding noemt de plaats in de lijst, nooit de inhoud
  (`voorgestelde-connecties-komen-uit-de-build`).
- **FR-012** De bouw keurt de instellingen met dezelfde regels als de app bij het starten. Eén verschil: bij een voorgestelde
  connectie die niet klopt, of een lijst van meer dan 24, stopt de bouw. De app start dan wel, laat weg wat niet klopt en
  schrijft in de log alleen hoeveel problemen er waren, want de inhoud is een adres van het team (`code`; RG-19).
- **FR-013** Meldingen over het laden van het bestand noemen het pad en de namen, nooit waarden. Na het bouwen van het eigen begin
  meldt de bouw wel het adres van LiteLLM, de keystand en het aantal voorgestelde connecties
  (`bouwinstellingen-in-een-bestand`; de regel na het bouwen: `code`).
- **FR-014** De repository bevat alleen het voorbeeld `apps/bonzaiwork/build.env.example`, met uitleg per instelling en alleen
  verzonnen `example.test`-adressen. Een test bewaakt dat. Een `build.env` in `apps/bonzaiwork/` negeert git, als vangnet
  (`bouwinstellingen-in-een-bestand`).
- **FR-015** De build bevat geen key en geen ander geheim (`E5`, `code`).

### B. Starten

- **FR-016** Het eigen begin zet de omgeving, meldt de sleutelopslag en de bron voor feedbackmeldingen aan, en laadt daarna de schil van
  OpenWork. Aan de start van de schil zelf verandert het niets (`E3`).
- **FR-017** Het eigen begin zet als standaard:

  | Variabele | Waarde | Waarom |
  |---|---|---|
  | `OPENWORK_DISABLE_FREE_INFERENCE`, `OPENWORK_DISABLE_HOSTED_MODELS`, `VITE_DISABLE_OPENWORK_MODELS` | `1` | Geen modellen van OpenWork (`E4`) |
  | `OPENCODE_DISABLE_MODELS_FETCH` | `1` | Geen catalogus ophalen (`E6`) |
  | `OPENCODE_MODELS_URL` | `http://127.0.0.1:9/` | Een adres dat nergens heen gaat; de engine houdt zijn ingebouwde catalogus |
  | `OPENCODE_CLAUDE_PATH` | `/nonexistent/bonzaiwork/claude-code-disabled` | De engine start geen Claude Code. Leeg zou betekenen: zoeken op het apparaat |

- **FR-018** Het eigen begin geeft de vijf ingebakken instellingen door aan de server (`O3`, `code`).
- **FR-019** Het eigen begin wijst de server naar de meegeleverde serveronderdelen (`OPENWORK_SERVER_HOOKS`) en, als de app git
  bevat, naar die git (`BONZAIWORK_GIT_DIRECTORY`). Zonder die map gebruikt BonzaiWork de git van het systeem
  (`server-hooks-aanhaakpunt`, `B1`).
- **FR-020** Ontbreekt een instelling van na de eerste builds in de build (voorkeursmodellen, voorgestelde connecties), dan geldt
  de ingebouwde lijst en zijn er geen voorstellen. Een oudere build blijft zo starten (`code`).
- **FR-021** Een waarde die bij de start al in de omgeving staat en niet leeg is, wint van FR-017, FR-018 en FR-019, ook in een
  verpakte app. Leeg of alleen spaties telt als niet gezet. Bedoeld voor ontwikkeling (`code`; OV-04).
- **FR-022** Twee waarden liggen vast, wat de omgeving ook zegt: externe opslag voor My agent uit
  (`DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE=false`) en de updater uit (`OPENWORK_DISABLE_UPDATER=1`) (`OV-01` van teamkennis).
- **FR-023** De datamap is `bonzaiwork` in de gebruikersmap van de app, tenzij `BONZAIWORK_STATE_DIR` al gezet is. Het systeem kiest
  hem pas als Electron klaar is en vóórdat de server start, want de schil legt de gebruikersmap pas tijdens het laden vast
  (`code`).
- **FR-024** Zonder desktop-app is de datamap `BONZAIWORK_STATE_DIR`, en anders `~/.bonzaiwork`. Een lege waarde telt niet overal
  als niet gezet: My agent, teamkennis, connecties en de database van de engine vallen dan terug op `~/.bonzaiwork`, routines en
  Voor jou niet (`code`). Bij een herbouw: één regel, leeg is niet gezet.
- **FR-025** De gebruikersmap van de app (`com.differentai.openwork`) en het sleutelhanger-item "OpenWork Safe Storage" zijn
  dezelfde als die van OpenWork. Losmaken hoort bij het besluit over de definitieve identiteit (`O4`, OV-01).
- **FR-026** De keys staan versleuteld met de sleutelhanger van het systeem in `bonzaiwork` in de gebruikersmap van de app, ook als
  de datamap ergens anders ligt (RG-18). Biedt het systeem geen echte sleutelhanger, dan blijven ze in het geheugen tot de app
  stopt (`keys-keychain-proxy`, `E5`; [litellm-en-keys](../litellm-en-keys/spec.md)).
- **FR-027** Het eigen begin levert voor een feedbackmelding het beeld van het eigen venster, de plek van de serverlog en de
  startlog, en de map Downloads (`code`; [feedback](../feedback/spec.md)).
- **FR-028** De engine bewaart sessies in `opencode/opencode.db` in de datamap, in een map die alleen de eigenaar kan openen.
  Een expliciete `OPENCODE_DB` gaat voor. Heeft de server al sessies in zijn eigen database, dan houdt hij die aan. De oude
  engine blijft de gedeelde database gebruiken (`eigen-v2-geschiedenis`; [engine-en-toegang](../engine-en-toegang/spec.md)).
- **FR-029** De app zoekt de server op het eigen apparaat tot 20 keer met 500 ms ertussen, en vraagt na de eerste mislukte poging
  één keer om een herstart. De reden voor deze waarden is niet vastgelegd (`code`).
- **FR-073** De app start de engine die erin zit, ook als er een andere op het apparaat staat of `OPENWORK_OPENCODE2_BIN` al in de
  omgeving gezet is. Ontbreekt een van de twee meegeleverde engines in een verpakte app, dan start de server niet; de app zoekt of
  downloadt er dan geen (`E1`, `code`).

### C. Naam en venster

- **FR-030** De app heet "Bonzai": in de bundel, in de verpakte bestanden en op de schermen. Technische namen blijven `bonzaiwork`
  (`V3-14`).
- **FR-031** Vóór Electron klaar is, verandert niets aan de naam van de app (`naam-pas-na-ready`).
- **FR-032** Op macOS vraagt de app de schil om de naam "Bonzai", één keer zodra de schermen laden en nog eens als de verbinding met
  de server er is of mislukt. De tweede keer is er omdat het venster soms eerder opent dan de schil zijn eigen naam zet
  (`naam-pas-na-ready`, `code`).
- **FR-033** Op Windows en Linux vraagt de app dat niet: op Windows herschrijft hetzelfde commando snelkoppelingen, en dat is niet
  getest (`naam-pas-na-ready`).
- **FR-034** Mislukt het zetten van de naam, dan merkt de gebruiker alleen de oude naam; er komt geen fout
  (`naam-pas-na-ready`, `code`).
- **FR-035** De bovenbalk van het venster is het sleepgebied, met links 84 px vrij op macOS (niet in volledig scherm) en rechts
  148 px op Windows en Linux (`V3-15`).
- **FR-071** Het venster onthoudt maat, plek en of het gemaximaliseerd was, en opent zo weer. Zonder bewaarde stand is het 1180 bij
  820. Is de bovenrand van de bewaarde plek op geen enkel beeldscherm meer te pakken (bijvoorbeeld een losgekoppelde monitor), dan
  geldt de standaardmaat. Past het venster niet meer op het scherm, dan verkleint en verschuift de schil het tot het past. Een
  geminimaliseerd venster of volledig scherm wordt niet bewaard; de vorige stand blijft dan staan. Dit komt van de schil van
  OpenWork (`code`).
- **FR-072** Op macOS blijft Bonzai draaien als het venster sluit, met de server erin; een klik op het Dock opent het venster weer, en
  afsluiten (⌘Q) stopt de app. Op Windows en Linux stopt de app als het laatste venster sluit. Bij het afsluiten stopt de schil
  eerst de server en zijn andere diensten; een open venster toont dan "Stopping OpenWork services". Duurt dat langer dan 10 seconden, dan
  sluit de app toch. Dit komt van de schil van OpenWork (`code`).
- **FR-036** De verpakte app toont de schermen van BonzaiWork, niet die van OpenWork (`E2`).
- **FR-037** Het menu heeft geen actie voor updates (`OV-01` van teamkennis).

### D. De brug tussen de schermen en het systeem

- **FR-038** De app kan het systeem vragen een map te kiezen, een map te openen, een bestand in zijn map te tonen en een link te
  openen. Knoppen die een bestandssysteem nodig hebben, ontbreken als er geen desktop-app is (`code`; de reden is
  niet vastgelegd).
- **FR-039** Een knop voor een map noemt het bestandsbeheer van het systeem: "Open in Finder", "Open in Explorer" of "Open in file
  manager" (`code`).
- **FR-040** Een weblink opent in de eigen browser van de gebruiker. De schil vangt gewone weblinks af voor een browserpaneel dat
  BonzaiWork niet heeft; zonder eigen afhandeling doet een weblink niets. Tekst van de AI kan elk adres
  bevatten, dus beperkt de app wat ze zelf opent (`code`):
  - in een antwoord is het de bedoeling dat de app zelf alleen adressen met `http`, `https` of `mailto` aan het systeem geeft;
    ruwe HTML kan daar omheen (BG-18, en BG-15 van [documentpaneel](../documentpaneel/spec.md)). Een Markdown-bestand van het
    project opent ze in het zijpaneel. Een andere link houdt ze niet tegen: die opent de schil (BG-18);
  - op een kaart van Voor jou, bij een bron van een sessie en bij het inloggen van een connectie alleen `http` en `https`. Een
    los linkelement met een ander adres toont de app niet;
  - op het tabblad Links alleen `http` en `https`; dat toetst de app bij het toevoegen, niet nog eens bij het openen.
- **FR-041** Mislukt het openen van een map of een link, dan zegt de app dat met één zin. Is de browser na 4 seconden nog bezig,
  dan is dat geen fout (`code`).
- **FR-042** De app controleert de vorm van elk antwoord van de schil dat ze gebruikt. Een antwoord dat niet klopt, telt als geen
  antwoord. Het antwoord op "Show in folder" gebruikt ze niet (BG-12) (`code`).

### E. Bouwen en verpakken

- **FR-043** `node apps/bonzaiwork/scripts/package.mjs` doet alles, in deze volgorde: instellingen laden, het adres van LiteLLM
  vereisen, de onderdelen van OpenWork bouwen, de schermen bouwen, git ophalen, het eigen begin en de serveronderdelen bundelen,
  verpakken. Een fout stopt de rest; alleen voor git is er een uitweg (FR-060) (`code`).
- **FR-044** `--dir`, `--mac`, `--linux`, `--win` en andere argumenten gaan naar het verpakken. `--server-built` slaat het bouwen
  van de server over als dat in deze checkout al gedaan is (`code`).
- **FR-045** De uitvoer staat in `apps/desktop/dist-electron/bonzaiwork/`, met namen als
  `bonzaiwork-<systeem>-<processor>-<versie>`. De soorten installers komen van OpenWork: `dmg` en `zip` voor macOS, `AppImage` en
  `tar.gz` voor Linux, een `nsis`-installer voor Windows (`code`).
- **FR-046** De verpakking neemt de configuratie van OpenWork over en vervangt alleen: de schermen, het eigen begin, de identiteit,
  de iconen, git en het publicatieadres (`readme/afwijking-6`).
- **FR-047** De identiteit is `Bonzai`, met `nl.bonzaiwork.desktop` als voorlopig id van de app (`O4`). De verpakte app noemt geen
  eigen protocol en geen adres voor updates.
- **FR-048** De vragen van macOS om toestemming noemen Bonzai, bijvoorbeeld "Bonzai turns your speech into text on this Mac when you
  dictate a message." (`code`)
- **FR-049** De iconen van de app komen allemaal uit `apps/bonzaiwork/resources/icons/`. De bouw stopt als:
  - een eigen icoon ontbreekt;
  - er nog een pad naar de iconen van OpenWork in de configuratie staat;
  - een instelling voor een icoon naar een andere map wijst;
  - iets uit een andere map naar de map met iconen van de app gaat.

  Zo stopt een nieuwe versie van OpenWork die een icoon toevoegt of verplaatst de bouw, in plaats van dat het beeldmerk van
  OpenWork meegaat (`readme/afwijking-6`, `code`).
- **FR-070** De schermen werken vanuit een bestand, zonder webserver: alle paden naar scripts, stijlen en beelden zijn relatief, en
  het adres van een pagina staat achter de `#`. De schil opent `index.html` rechtstreeks van schijf. Met absolute paden laadt
  dan niets en blijft het skelet staan (`code`).

### F. Iconen maken

- **FR-050** Alle iconen komen uit één tekening: de witte bonsai uit `public/favicon.svg` op de primaire kleur van het lichte thema
  (`#0000d2`), in het raster van Apple. Elke maat wordt apart getekend en nooit verkleind uit een andere. De maten 16, 24 en
  32 px zijn aangepast, omdat de stam daar smaller is dan een pixel (`code`).
- **FR-051** `pnpm --filter @bonzaiwork/app icons` maakt de iconen opnieuw en heeft Chromium nodig. De uitvoer staat in de
  repository; verpakken maakt nooit iconen (`code`).
- **FR-052** Een controle zonder browser gaat na of alle bestanden en maten er zijn, of dezelfde maat overal gelijk is en of de
  tekening nog bij de bron past. De set: `icon.svg`, `icon.icns` (tien ingangen), `icon.ico` (16 tot 256 px), `icon.png`
  (512 px) en negen maten voor Linux (16, 24, 32, 48, 64, 96, 128, 256, 512) (`code`).

### G. De smoketest

- **FR-053** De smoketest van de verpakte Linux-app gaat na (`code`) dat:
  - git in de app zit en draait;
  - de negen Linux-iconen byte voor byte de eigen iconen zijn;
  - het welkomscherm "Bonzai" heet en het ingebakken adres toont;
  - de eerste start `Mijn agent` maakt in `~/BonzaiWork` en het eerste project in `10 Projects/`, met een hub en een regel in de
    Index;
  - de eerste start eindigt in de lege sessie van dat project, met een invoerveld (`#/p/…`);
  - de key voor beide werkt, en de engine de modellen van LiteLLM aanbiedt;
  - één beurt antwoord geeft, met de gekoppelde key;
  - de sessie in de eigen database staat, en de engine de gedeelde database van OpenCode met rust liet;
  - teamkennis en externe opslag voor My agent uit staan, en de updater er niet is;
  - een feedbackmelding een beeld van het venster en de serverlog heeft, het host-token vraagt, geen key bevat en in Downloads
    komt;
  - het commando voor de naam nog bestaat;
  - er geen verkeer is naar `*.openworklabs.com`.
- **FR-054** De smoketest gebruikt een leeg profiel en laat geen enkel verzoek naar buiten door (`code`).

### H. Git in de app

- **FR-055** De bouw haalt git 2.56.0 op (`dugite-native` `v2.56.0-2`, de git van GitHub Desktop) voor één doel per bouw:
  `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`, `win32-x64` of `win32-arm64`. Standaard is dat het systeem waarop
  gebouwd wordt; `BONZAIWORK_GIT_TARGET` kiest een ander (`B1`, `code`).
- **FR-056** Elk doel heeft een vaste sha256. Klopt die niet, dan gebruikt de bouw het bestand niet. Een beschadigd bestand uit de
  tussenopslag haalt hij één keer opnieuw op. Een afgebroken download telt nooit als tussenopslag (`code`).
- **FR-057** De bouw haalt weg wat BonzaiWork niet gebruikt: het beheer van wachtwoorden, LFS, hulpmiddelen voor HTTP en FTP,
  grafische programma's, vertalingen en documentatie. Op Windows ook de meegeleverde ssh, omdat die van het systeem de sleutels
  van de gebruiker kent. Uitgedund is git 11 MB (macOS), 14 MB (Linux) of 52 MB (Windows), tegen 107 tot 152 MB volledig
  (`B1`, `B2`, `code`).
- **FR-058** De meegeleverde git kan geen HTTPS. De bouw geeft `--keep-https` nooit door; alleen wie `fetch-git.mjs` los draait kan
  dat (`B2`). Mislukt daarna het ophalen bij een bouw, dan kan die losse git toch meegaan (BG-17).
- **FR-059** Is het doel het systeem waarop gebouwd wordt, dan start de bouw de uitgedunde git één keer om te zien of hij werkt
  (`code`).
- **FR-060** Lukt het ophalen niet, dan mag de bouw alleen een eerder opgehaalde git voor hetzelfde doel gebruiken, met een
  waarschuwing. Anders stopt hij, want zonder git werkt My agent niet. Hij vergelijkt alleen het doel (BG-17) (`code`).

### I. Installeren en vervangen

- **FR-061** Een nieuwe versie wordt met de hand geïnstalleerd. De app zoekt niet naar updates en meldt ze niet (`OV-01` van
  teamkennis).
- **FR-062** Gegevens van de gebruiker staan buiten de app: in de gebruikersmap en in `~/BonzaiWork`. Vervangen of verwijderen van de
  app raakt ze niet (`code`, afgeleid).
- **FR-063** Wat een gebruiker bij het installeren moet doen, staat in `release-notes.md` en gaat mee met de build
  (`release-notes.md`; [ontwikkelproces](../ontwikkelproces/spec.md)).

### J. Schakelen bij de start

- **FR-064** `BONZAIWORK_HARNESS=0`, `BONZAIWORK_TODAY=0` en `BONZAIWORK_DREAMING=0` in de omgeving zetten een onderdeel uit zonder
  nieuwe build (`release-notes.md`, `code`).
- **FR-065** Drie functies staan standaard uit en gaan aan met de waarde `true` in de omgeving **[VLAG UIT]**: teamkennis
  (`DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`), persoonlijke connecties (`DEN_FEATURE_BONZAIWORK_PERSONAL_CONNECTIONS`) en
  projectchats in de root van My agent (`DEN_FEATURE_BONZAIWORK_ROOT_CHATS`). Een andere waarde zet niets aan. Externe opslag is
  zo niet aan te zetten (FR-022) (`code`; [releaseschakelaars](../releaseschakelaars/spec.md)).
- **FR-066** `BONZAIWORK_TEST_QUIET_MS` en `BONZAIWORK_TEST_FILE_REMOTES` zijn alleen voor tests en horen niet in een build of op het
  apparaat van een gebruiker (`code`).

### K. Ontwikkelen

- **FR-067** De schermen draaien los in een browser op poort 5183, of de poort in `PORT`. Is de poort bezet, dan start de server niet
  op een andere: de lokale server laat alleen verzoeken van het afgesproken adres toe (`code`).
- **FR-068** Buiten de desktop-app kiest een ontwikkelbuild met `?server=` en `token=` in het adres de echte server; zonder
  `hostToken=` is de app dan alleen-lezen. Elke andere start in een browser geeft de demo (`code`;
  [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md)).
- **FR-069** Code die op Windows anders kan lopen, volgt de acht regels in `windows.md` §4, en elke afwijking krijgt daar een regel in
  de tabel (`windows-regels`).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Zelfstandig | De gebruiker installeert niets naast Bonzai (`E1`). Alleen voor teamkennis, die standaard uit staat **[VLAG UIT]** (`bonzaiworkTeamKnowledge`), gebruikt de app de SSH van het systeem | De smoketest start git uit de app. Een apparaat zonder git is niet apart getest |
| **NFR-02** Geen cloud | Geen verzoek naar `*.openworklabs.com` (`E6`) | De smoketest, voor Electron, de server en de oude engine; niet voor de engine zelf (BG-04). De links in het menu vallen erbuiten (BG-06) |
| **NFR-03** Vertrouwelijk | Geen adres of waarde van het team in de repository; het laden van instellingen toont nooit waarden | `build-env.test.mjs`, ook als aanvaller met een geheime waarde |
| **NFR-04** Keys overleven | Een nieuwe build leest de bestaande key | Opmerking bij de start; met de hand op een Mac. Geen automatische test |
| **NFR-05** Mergebaar | In de schil van OpenWork vraagt dit onderwerp twee gewijzigde bestanden: de updater en het menu. Het aanhaakpunt in de server hoort bij [upstream-fork](../upstream-fork/spec.md) | `PATCHES.md` en de controle daarop in de CI |
| **NFR-06** Herkomst van git | Alleen een bestand met de vaste sha256 gaat mee | De bouw stopt anders. Zie wel BG-03 en BG-17 |
| **NFR-07** Tijden | Server zoeken: 20 keer, 500 ms ertussen. Link openen: na 4 seconden "nog bezig"; zolang het openen loopt, opent dezelfde link niet nog eens, hoogstens 120 seconden. Afsluiten: hoogstens 10 seconden wachten op het stoppen van de diensten. Downloaden van git: geen tijdgrens | Waarden in de code ([plan.md](plan.md)); geen test op de tijden van BonzaiWork |
| **NFR-08** Platformen | macOS, Windows en Linux, elk x64 en arm64 | Alleen Linux x64 in de CI, als uitgepakte app. Een Mac is op 4 december 2026 bekeken. Windows **[NIET GEMETEN]** |
| **NFR-09** Bouwomgeving | Node 24 (vanaf 24.22.1), pnpm en bun. De CI gebruikt Node 24.22.1, pnpm 11.4.0 en bun 1.3.13 | De CI. Node 24 is nodig omdat de bouw de regels van de app rechtstreeks uit TypeScript leest |
| **NFR-10** Omvang | Git voegt 11 tot 52 MB toe, niet 107 tot 152 MB | De bouw meldt de omvang; er is geen grens die hem stopt |
| **NFR-11** Toegankelijk | Elke knop voor een map of bestand heeft een naam; de startbalk en de foutbalk worden voorgelezen | Code; niet apart gemeten |

## 9. Kernbegrippen en toestanden

| Gegeven | Wat het vasthoudt |
|---|---|
| Bouwinstellingen (`build.env`) | De namen uit FR-009. Van wie bouwt; de kopie hoort in een wachtwoordmanager, niet in een repository |
| Ingebakken instellingen (`build-config.json`) | Adres van LiteLLM, standaardmodel, keystand, voorkeursmodellen, voorgestelde connecties. Geen geheimen |
| Datamap | Keys (versleuteld), sessies, de toestand van My agent en teamkennis, routines en andere toestand van BonzaiWork |
| Gebruikersmap van de app | De datamap, logs, tokens en toestand van de schil, ook maat en plek van het venster. Gedeeld met OpenWork |
| Meegeleverde git | De programma's, plus herkomst, sha256, doel en of HTTPS erin zit |
| Iconen | Eén tekening en de bestanden per platform |

**De start**

| Toestand | Gebeurtenis | Volgende |
|---|---|---|
| Eigen begin | Geen adres in de build, of geen schil | De app start niet |
| Eigen begin | Omgeving gezet | De schil laadt (naam: OpenWork) |
| De schil laadt | Electron is klaar | Datamap gekozen, daarna start de server |
| Venster open | Server gevonden | Verbonden; op macOS heet de app nu Bonzai |
| Venster open | Server niet gevonden | Eén herstart, daarna opnieuw zoeken |
| Zoeken | 20 pogingen voorbij | Kale foutmelding; alleen opnieuw starten helpt |
| Verbonden | Engine nog niet klaar | App met de startbalk, daarna gewoon of de foutbalk "Bonzai could not start. Close Bonzai and open it again." met "Retry" |

**Git bij het verpakken**

| Toestand | Gevolg |
|---|---|
| Goed bestand in de tussenopslag | Uitpakken, geen internet nodig |
| Beschadigd bestand in de tussenopslag | Eén keer opnieuw ophalen |
| Ophalen mislukt, eerdere git voor hetzelfde doel | Die gaat mee, met een waarschuwing |
| Ophalen mislukt, geen git voor dit doel | De bouw stopt |

## 10. Succescriteria

De tests zijn voor deze specificatie niet opnieuw gedraaid, behalve de controle van de iconen en een deel van
`build-env.test.mjs`.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | De verpakte Linux-app doorloopt de eerste start en één beurt | Smoketest in de CI | Gebouwd als vaste stap in de CI; gehaald volgens de README |
| **SC-02** | Geen verkeer naar de cloud van OpenWork | Smoketest | Volgens de README nul verzoeken; alleen `redirector.gvt1.com` (Chromium). Niet bewezen voor de engine zelf |
| **SC-03** | Een foute of onveilige instelling komt niet in een build | `build-env.test.mjs` en de tests van de regels | 10 van de 11 tests van het bestand gedraaid en geslaagd; de elfde kon zonder geïnstalleerde pakketten niet laden |
| **SC-04** | De iconen zijn volledig en horen bij de bron | `make-icons.mjs --check` | Gehaald, gedraaid op de peildatum |
| **SC-05** | Op een Mac heet de app Bonzai en heeft hij het eigen icoon | De eigenaar bekeek een build op 4 december 2026 (toen nog onder de naam BonzaiWork) | Goed bevonden. Hoe lang "OpenWork" bij het starten staat en elk formaat van het icoon: niet gemeten |
| **SC-06** | De key blijft leesbaar na een nieuwe build | Met de hand op een Mac | Geen uitkomst van deze controle vastgelegd **[NIET GEMETEN]** |
| **SC-07** | Een gebruiker installeert een `dmg`, `AppImage` of Windows-installer | – | Niet vast te stellen of dat ooit gedaan is **[NIET GEMETEN]** |
| **SC-08** | De app start en werkt op Windows | De lijst in `windows.md` §3 | **[NIET GEMETEN]** |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | `BONZAIWORK_LITELLM_BASE_URL` staat leeg in de omgeving en goed in het bestand | De lege waarde wint en de bouw stopt (FR-008) |
| **RG-02** | Dezelfde variabele staat leeg in de omgeving bij het starten van de app | Telt als niet gezet; de waarde uit de build geldt (FR-021) |
| **RG-03** | Een instelling is fout | De vorige bundels in `apps/bonzaiwork/dist-electron/` blijven staan; de bouw wist ze pas na de controle |
| **RG-04** | De bouw vindt geen git in `resources/git` | Via `package.mjs` stopt hij eerder. Wie alleen het verpakken draait, krijgt een app die de git van het systeem gebruikt |
| **RG-05** | Eén bouw voor een Mac met arm64 én x64 | De bouw bereidt maar één engine en één git voor. Bij een schone checkout stopt het verpakken bij de processor waarvoor de engine ontbreekt (`Missing packaged sidecar for target: …`). Staat die engine er nog van een eerdere bouw, dan gaat hij door en krijgen beide apps dezelfde git. Bouw per processor apart (afgeleid) |
| **RG-06** | Bouwen voor Windows vanaf Linux met alleen `BONZAIWORK_GIT_TARGET=win32-x64` | Git is goed, maar de engine is die van Linux; het verpakken stopt dan (afgeleid, K6) |
| **RG-07** | Het venster gaat open door een klik op het Dock tijdens het starten | De naam kan in een zeldzaam geval "OpenWork" blijven tot herladen of opnieuw starten |
| **RG-08** | Bonzai start een tweede keer | Het bestaande venster komt naar voren |
| **RG-09** | OpenWork draait al als de gebruiker Bonzai start | Ze delen de gebruikersmap, dus vermoedelijk start Bonzai niet en komt OpenWork naar voren (afgeleid, **[NIET GEMETEN]**) |
| **RG-10** | Een organisatie heeft een eigen naam of icoon gezet in een OpenWork op hetzelfde apparaat | De schil past die ook op Bonzai toe. Op macOS zet de app de naam terug, het icoon niet |
| **RG-11** | Op Windows geeft het openen van een link een fout | De schil probeert een tweede manier, maar meldt toch een fout. De pagina kan dus open zijn terwijl de app zegt van niet (afgeleid) |
| **RG-12** | De gebruiker kiest in het menu "Settings...", "Toggle Sidebar" of een zoomopdracht | Er gebeurt niets: de schermen luisteren er niet naar |
| **RG-13** | De eerste start | De schil maakt zelf een map `~/OpenWork Chat`. De app verbergt dat project; de map blijft staan ([onboarding](../onboarding/spec.md)) |
| **RG-14** | Linux zonder dienst voor geheimen | De key blijft in het geheugen tot de app stopt |
| **RG-15** | De voorkeursmodellen staan leeg in `build.env` | De build heeft geen voorkeursmodellen; dat is iets anders dan niet gezet |
| **RG-16** | De ontwikkelaar start de schil zonder `OPENWORK_ELECTRON_START_URL` of `ELECTRON_START_URL` | De schermen van OpenWork laden, niet die van BonzaiWork |
| **RG-17** | De smoketest op een build met een echt adres van LiteLLM | Werkt niet: de test moet zelf op dat adres kunnen luisteren (afgeleid) |
| **RG-18** | `BONZAIWORK_STATE_DIR` wijst bij de start een andere datamap aan | Sessies, routines en de toestand van My agent en teamkennis verhuizen mee, de keys niet: die blijven in `bonzaiwork` in de gebruikersmap van de app. Een lege waarde telt in de desktop-app als niet gezet; zonder desktop-app niet overal (FR-024) |
| **RG-19** | De omgeving geeft bij de start een lijst met voorgestelde connecties die niet helemaal klopt | De app start, toont de voorstellen die kloppen en schrijft alleen het aantal problemen in de log (FR-012). Is de lijst geen geldige JSON-lijst, dan zijn er geen voorstellen |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | De schil opent ook in de verpakte app een poort voor ontwikkelaars: de eerste vrije van 9223 tot en met 9227, alleen op het eigen apparaat | Elk programma op het apparaat kan de app besturen en tokens lezen | **[OPEN]** (OV-02). `OPENWORK_ELECTRON_REMOTE_DEBUG_PORT` kiest alleen een andere poort; met `0` gaat hij niet dicht. Dichtzetten vraagt een wijziging in OpenWork. De smoketest gebruikt de poort zelf |
| **BG-02** | De app is niet ondertekend met een eigen identiteit en niet aangemeld bij Apple | Het systeem kan bij het installeren waarschuwen. Of de meegeleverde git ondertekenen doorstaat, is niet getest; op Windows ondertekent de bouw de programma's van git niet (`W5`) | **[OPEN]** (`O4`, OV-01) |
| **BG-03** | De bouw legt de herkomst van git vast vóórdat hij controleert of git er is en draait | Faalt die controle, dan ziet de bouw de zojuist afgekeurde git als "eerder opgehaald" en levert hij hem mee, met alleen een waarschuwing (afgeleid) | Fout in de code. Bij een herbouw: de herkomst als laatste schrijven |
| **BG-04** | De smoketest ziet het verkeer van de engine niet, want die krijgt geen proxy | `E6` is voor de engine niet door de test bewezen | Bekend in de README; gelaten |
| **BG-05** | De gebruikersmap, het sleutelhanger-item en `~/.config/openwork/desktop-bootstrap.json` zijn gedeeld met OpenWork | Wie beide gebruikt, deelt toestand. Losmaken kost elke gebruiker zijn key, en met een andere gebruikersmap ook de lokale stand | Bewust, tot de definitieve identiteit (`O4`) |
| **BG-06** | Op plekken staat nog OpenWork: foutvensters bij het starten ("OpenWork could not start"), het scherm bij het afsluiten ("Stopping OpenWork services"), de helper "OpenWork Computer Use.app" met eigen icoon, de dicteerhelper `openwork-dictation`, "Docs" in het menu Help (opent de site van OpenWork), de titel van het venster op Windows en Linux, op Windows een extra snelkoppeling en de app-identiteit `com.differentai.openwork` (AUMID), op Linux de vraag van de AppImage en de naam in het startmenu | Verwarrend voor de gebruiker; hoort bij de juridische controle op naam en logo (`O5`) | Bekend. Weghalen vraagt wijzigingen in OpenWork (OV-06) |
| **BG-07** | Een verpakte build meldt zich bij het systeem voor links met `openwork://` (niet als AppImage), hoewel hij er niets mee doet | Kan de koppeling van een geïnstalleerde OpenWork overnemen (afgeleid) | **[OPEN]** (OV-03) |
| **BG-08** | Bouwen op Windows loopt vermoedelijk vast: Node weigert daar een pad als `C:\…` als module, en een pad met een spatie breekt de opdrachten | Een Windows-build moet dan elders gemaakt worden | Afgeleid, niet geprobeerd. Staat niet in `windows.md` |
| **BG-09** | Windows is niet getest. Onder meer onzeker: git starten (`W1`), de map voor arm64 (`W2`), uitdunnen (`W3`), bouwen (`W4`), ondertekenen (`W5`), het bewaren van bestanden terwijl een virusscanner ze open heeft (`W16`) en het pad dat Claude Code tegenhoudt (`W24`) | Onbekend wat er misgaat | Lijst in `windows.md` §2; een Windows-stap in de CI is **[VOORSTEL]** |
| **BG-10** | De versie van de verpakte app is `0.0.0-dev`; de app toont zelf `0.1.0`. De bouw zet geen versie | Twee installers zijn aan hun naam niet te onderscheiden | **[OPEN]** (OV-05) |
| **BG-11** | De controle van de iconen vergelijkt de afbeeldingen met elkaar, niet met de tekening | Een met de hand aangepaste afbeelding die overal gelijk is, valt niet op | Bekend; de README van de app zegt: altijd opnieuw maken |
| **BG-12** | "Show in folder" meldt niet dat het mislukte | De gebruiker klikt en ziet niets | Gevonden in de code |
| **BG-13** | Is de server na 20 pogingen weg, dan heeft de melding geen knop | De gebruiker moet de app sluiten en opnieuw openen | Gevonden in de code |
| **BG-14** | Alleen of het adres er is, controleert de bouw vooraf. Of de instellingen kloppen, blijkt pas na de lange bouw | Verloren tijd bij een typefout | Gevonden in de code |
| **BG-15** | Een variabele op het apparaat van de gebruiker kan ook in een verpakte app het adres van LiteLLM, de modellen of de serveronderdelen vervangen | Ingebakken is een standaard, geen slot | **[OPEN]** (OV-04) |
| **BG-16** | De bouw maakt ook de schermen van OpenWork, die niet meegaan, en levert de documentatie van OpenWork mee | Langere bouw en een grotere app | Gelaten; reden niet vastgelegd |
| **BG-17** | Mislukt het ophalen van git, dan vergelijkt de bouw bij de git die er al staat alleen het doel, niet de versie en niet of HTTPS erin zit | Een git die iemand los met `--keep-https` ophaalde, of een oudere versie, kan in een build komen, met alleen een waarschuwing (afgeleid) | Gevonden in de code. Bij een herbouw: ook controlesom en `https` vergelijken |
| **BG-18** | Een link in een antwoord die geen webadres, geen `mailto` en geen Markdown-bestand van het project is, houdt de app niet tegen. De schil opent hem dan zelf: een bestandspad (ook uit een `file:`-adres) met het standaardprogramma van het systeem, en `tel`, `sms`, `callto`, `ftp`, `ftps`, `xmpp` en `matrix` met het programma dat het systeem daarvoor heeft. `javascript:` en onbekende schema's vallen al weg bij het schoonmaken van het antwoord. Daarnaast kan ruwe HTML in het antwoord zelf het kenmerk `data-external-href` meebrengen, waaraan de app een webadres herkent; die waarde geeft de app bij een klik ongetoetst aan het systeem | Tekst van de AI kan na één klik, zonder vraag, een lokaal bestand of programma openen, ook buiten het project. Mislukt het, dan ziet de gebruiker geen melding (afgeleid, niet geprobeerd) | **[OPEN]**: BG-01, BG-15, BG-16, OV-01 en OV-11 van [documentpaneel](../documentpaneel/spec.md). Bij een herbouw: elke klik op een link tegenhouden en alleen de toegestane soorten zelf openen, ook als het adres uit `data-external-href` komt |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| ID | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | README ("Bevindingen", "Volgende stappen") en `app-naam`: de updater van OpenWork is een risico en "Check for Updates…" doet niets | De updater staat uit en het menu-item is weg, sinds 18 december 2026 (FR-022, FR-037) |
| K2 | README: overweeg de poort voor ontwikkelaars dicht te zetten met `OPENWORK_ELECTRON_REMOTE_DEBUG_PORT` | Die variabele kan de poort niet sluiten (BG-01) |
| K3 | `naam-pas-na-ready`, `app-naam` en de release notes noemen "BonzaiWork" in de menubalk | De naam is "Bonzai" (`V3-14`) |
| K4 | `git-meegeleverd` en het plan voor de projectgeschiedenis (`project-breinen-plan`): 16, 19 en 57 MB | De maten van na de bouw: 11, 14 en 52 MB (macOS, Linux, Windows) |
| K5 | README ("Ontwikkelen") wijst de server naar de bundel van `packages/bonzaiwork-litellm` | De app gebruikt de bundel van `packages/bonzaiwork-server-hooks`; met de andere ontbreken onder meer My agent, routines en feedback |
| K6 | `windows.md` W4: vanaf Linux of macOS bouwen voor Windows werkt met `BONZAIWORK_GIT_TARGET` | Dat geldt voor git. Een hele app heeft ook de engine voor Windows nodig (RG-06) |
| K7 | Een opmerking bij de start: een verpakte build zet deze waarden zelf nooit | Klopt, maar een waarde van buiten wint wel (FR-021, BG-15) |
| K8 | Release notes: teamkennis en `/delen` zijn nieuw, vijf voorkeursmodellen per project | Teamkennis staat uit; voorkeursmodellen zijn sterren op het apparaat ([modellen](../modellen/spec.md)) |
| K9 | `package.mjs` zet `BONZAIWORK_ELECTRON_BUILD=1` | Niets leest die variabele. Niet overnemen bij een herbouw |
| K10 | De inventaris noemt een variabele `BONZAIWORK_FEEDBACK_REPO` bij de start | Die bestaat niet. Er is alleen `VITE_BONZAIWORK_FEEDBACK_REPO`, bij het bouwen; die mag niet in `build.env` staan (FR-005) |
| K11 | `windows.md` en `windows-regels`: nooit een externe opdracht via een shell | Geldt voor de app. De bouwscripts doen het op Windows wel |
| K12 | README van de app: een bestaande map kiezen voor een project | Dat bestaat niet meer; de mapkiezer dient alleen nog voor extra mappen, en die staan op slot (US-7) |
| K13 | `windows.md` slaat W23 over; W20 en W21 zijn vervallen | Er ontbreekt geen bekende afwijking; waarom W23 er niet is, is niet vastgelegd |

## 14. Open vragen

- **OV-01** **[OPEN]** De definitieve identiteit: het id van de app, de ondertekening en de plek voor updates (`O4`). Hoort bij één
  overgang, met in de release notes dat iedereen zijn key opnieuw invoert als de gebruikersmap of het sleutelhanger-item
  verandert. Gepland maar niet gebouwd: een releasecommando dat het updatetoken uit `build.env` leest **[VOORSTEL]**.
- **OV-02** **[OPEN]** Moet de poort voor ontwikkelaars in een verpakte build dicht (BG-01)? Dan heeft de smoketest een andere
  weg nodig.
- **OV-03** **[OPEN]** Moet Bonzai zich aanmelden voor `openwork://` (BG-07)? Uitzetten kan bij de start met
  `OPENWORK_ELECTRON_DISABLE_PROTOCOL_REGISTRATION=1`, zonder wijziging in OpenWork.
- **OV-04** **[OPEN]** Mag een variabele op het apparaat de ingebakken waarden van een verpakte app overschrijven (BG-15)?
- **OV-05** **[OPEN]** Wie bepaalt het versienummer van een release, en waar komt het in de bouw (BG-10)?
- **OV-06** **[OPEN]** De juridische controle op naam en logo (`O5`), ook van de meegeleverde helper (BG-06).
- **OV-07** **[OPEN]** Wanneer komt er een Windows-stap in de CI, en wie test met de hand op Windows (BG-09)?
- **OV-08** **[OPEN]** Mogen Bonzai en OpenWork tegelijk op één apparaat draaien (RG-09)?
- **OV-09** Niet vast te stellen uit de code of de documenten: of ooit een volledige installer is gemaakt en geïnstalleerd.

## Bijlage A. Herkomst: besluiten per eis

Bestanden in `docs/bonzaiwork/kennisbank/knowledge/besluiten/platform/`, tenzij er een andere map of een ander document staat.

| Besluit | Id | Stand | Eisen |
|---|---|---|---|
| [`bouwinstellingen-in-een-bestand`](../../kennisbank/knowledge/besluiten/platform/bouwinstellingen-in-een-bestand.md) | – | Voorlopig: de eigenaar stelde een bestand buiten de repository voor; plek, naam en regels zijn een ontwerpkeuze | FR-001 tot en met FR-008, FR-013, FR-014 |
| [`litellm-url-ingebakken`](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) | O3 | Genomen | FR-009, FR-010, FR-018 |
| [`key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | O1 | Genomen | FR-009 (keystand) |
| [`functies/voorgestelde-connecties-komen-uit-de-build`](../../kennisbank/knowledge/besluiten/functies/voorgestelde-connecties-komen-uit-de-build.md) | – | Voorlopig | FR-011 |
| [`server-hooks-aanhaakpunt`](../../kennisbank/knowledge/besluiten/platform/server-hooks-aanhaakpunt.md) | afwijking 3 | Genomen | FR-019 |
| [`geen-modelcatalogus`](../../kennisbank/knowledge/besluiten/platform/geen-modelcatalogus.md) | – | Genomen | FR-017, NFR-02 |
| [`claude-agent-niet-weigeren`](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md) | – | Genomen | FR-017 |
| [`keys-keychain-proxy`](../../kennisbank/knowledge/besluiten/platform/keys-keychain-proxy.md) | E5 | Genomen | FR-026 |
| [`eigen-v2-geschiedenis`](../../kennisbank/knowledge/besluiten/platform/eigen-v2-geschiedenis.md) | – | Genomen | FR-028, US-11 |
| [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | OV-01 van teamkennis | Genomen, 18 december 2026 | FR-022, FR-037, FR-061 |
| [`app-naam`](../../kennisbank/knowledge/besluiten/platform/app-naam.md) | O4 | Voorlopig; de naam zelf is vervangen door V3-14 | FR-025, FR-030, FR-047; K1, K3 |
| [`naam-pas-na-ready`](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md) | – | Voorlopig | FR-031 tot en met FR-034; K3 |
| [`builder-config-mjs`](../../kennisbank/knowledge/besluiten/platform/builder-config-mjs.md) | afwijking 6 | Genomen | FR-046, FR-049 |
| [`eigen-ui`](../../kennisbank/knowledge/besluiten/platform/eigen-ui.md) | afwijking 2 | Genomen | FR-036 |
| [`breinen/git-meegeleverd`](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md) | B1 | Genomen | FR-019, FR-055 tot en met FR-060; K4 |
| [`breinen/alleen-ssh`](../../kennisbank/knowledge/besluiten/breinen/alleen-ssh.md) | B2 | Genomen | FR-057, FR-058 |
| [`ui-v3.md`](../../ui-v3.md) | V3-14, V3-15 | Genomen | FR-030, FR-035 |
| [`eisen/harde-eisen`](../../kennisbank/knowledge/eisen/harde-eisen.md) | E1 tot en met E7 | Eis | NFR-01, NFR-02, NFR-05; FR-015, FR-016, FR-017, FR-036, FR-073 |
| [`eisen/windows-regels`](../../kennisbank/knowledge/eisen/windows-regels.md) | – | Regel | FR-069 |

Alleen in de code vastgelegd: de aangepaste kleine iconen (FR-050), de bewaking tegen iconen van OpenWork (FR-049), het moment
waarop de datamap gekozen wordt (FR-023), welke links de app zelf opent (FR-040), de relatieve paden van de schermen (FR-070), de
vaste controlesommen van git (FR-056), en het onthouden van het venster en het afsluiten door de schil (FR-071, FR-072).
