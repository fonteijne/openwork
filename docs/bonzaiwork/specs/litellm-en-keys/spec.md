# LiteLLM als enige provider, en de Bonzai Key: specificatie

Hoe BonzaiWork al het modelverkeer via één LiteLLM laat lopen, en hoe een gebruiker zijn Bonzai Key koppelt, beheert en
kwijtraakt, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar. Verbruik en budget per project werken alleen in de demo. De eigen modellijst per key en de harde fout bij een onbekende keystand kwamen erbij op 18 december 2026. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [README](../../README.md), [referentie](../../referentie.md) (de oorspronkelijke opdracht), [frontend-contract](../../frontend-contract.md), [ontbrekende serverroutes](../../ontbrekende-server-routes.md), [ui-v3](../../ui-v3.md), [de LiteLLM-laag](../../kennisbank/knowledge/architectuur/litellm-laag.md), [windows](../../windows.md) (`W24`) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/platform/`](../../kennisbank/knowledge/besluiten/platform/), enkele in `functies/` (bijlage A) |
| **Grenst aan** | [modellen](../modellen/spec.md): welke modellen de gebruiker ziet en kiest, Auto, sterren, effort. [onboarding](../onboarding/spec.md): het hele eerste scherm. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): de Electron-entry, het bouwen, de naam van de app. [engine-en-toegang](../engine-en-toegang/spec.md): wat de AI verder mag. [opnames](../opnames/spec.md): transcriptie. [instellingen](../instellingen/spec.md): de rest van de groep "Access". [chat](../chat/spec.md): het sessiescherm, het invoervak en opnieuw proberen. [projecten](../projecten/spec.md): een project maken en de rest van het projectformulier. [project-chat-root](../project-chat-root/spec.md): sessies die in de map van My agent draaien. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): wachten en herhalen tussen app en server, en de demo. [upstream-fork](../upstream-fork/spec.md): het aanhaakpunt in de server. |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en noemt ze het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Connect Bonzai Key"). Namen van
  variabelen, bestanden, adressen en foutcodes staan in codeopmaak.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `OV` open vraag, `K` tegenspraak tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt: een harde eis (`E4`), een besluit (`O1`), een regel uit `DESIGN.md`
  (`P4`, `C3`, `T2`), of `code` als alleen de code het zegt. Bij `code` is geen besluit gevonden.
- Merktekens: **[DEMO]** werkt alleen in de demo, **[OP SLOT]** zichtbaar maar uitgeschakeld, **[VLAG UIT]** achter een
  schakelaar die standaard uit staat, **[OPEN]** de eigenaar moet nog beslissen, **[NIET GEMETEN]** niet getest met het
  echte systeem of op dat platform. Zonder teken: gebouwd en werkt in de echte app.

## 1. In het kort

BonzaiWork praat met taalmodellen via één dienst: een LiteLLM-installatie van de organisatie. Het adres daarvan zit in de
build. De gebruiker krijgt van zijn beheerder een Bonzai Key, een LiteLLM virtual key, en plakt die bij de eerste start in
de app. Daarna kan hij werken. Een andere provider toevoegen kan niet, ook niet via een configbestand in een project.

De engine kent de echte key nooit. Hij stuurt elk modelverzoek naar een route van de lokale server op hetzelfde apparaat,
met een token dat alleen daar geldt en bij elke start nieuw is. De server zoekt uit bij welk project de sessie hoort, zet
de juiste key op het verzoek en geeft het antwoord van LiteLLM direct door. De keys staan versleuteld op het apparaat,
met de sleutelhanger van het besturingssysteem.

Een build werkt in één van twee standen:

- **één key per persoon** (`user`, de standaard): één Bonzai Key voor alle projecten;
- **één key per project** (`workspace`): elk project, ook My agent, heeft zijn eigen key.

De app toont een key nooit, alleen de laatste vier tekens ("Connected …1234"). Zonder key is een project geblokkeerd, met
uitleg en een link naar de plek waar de key hoort. Gaat een beurt mis door de key, het budget of de dienst, dan staat de
fout bij die beurt, met een knop voor de volgende stap.

## 2. Waarom

**Eén provider, centraal beheerd.** Al het modelverkeer moet via LiteLLM lopen, zodat keys, kosten en modelkeuze op één
plek te beheren zijn (`E4`). Daarom is LiteLLM niet alleen de standaard maar de enige provider. Er is geen terugval- of
tweede provider, ook niet voor development: daarvoor gebruik je een lokale LiteLLM.

**Eén slot was niet genoeg.** De server hield eerst alleen bij welke providers hij aan de engine doorgaf. In een
handmatige proef las de engine zelf een provider uit de `opencode.json` van een project, en een sessie daarmee slaagde.
Daarom staat het verbod ook in de regels van de engine zelf, op een plek die een project niet kan overstemmen.

**Een key hoort niet in een bestand of een log.** Keys staan nooit in configbestanden, omgevingsvariabelen, logs of
foutmeldingen (`E5`). Daar volgt het ontwerp uit: de engine, die van alles op schijf schrijft en waarin de AI een shell
heeft, krijgt een plaatsvervangend token. Alleen de lokale server kent de echte key.

**Twee standen, omdat builds verschillend gebruikt worden.** De ene build werkt met één key per persoon voor alles, de
andere met een key per project. Beide blijven (`O1`, 18 december 2026). Eerder gaf een verkeerd geschreven stand zonder
melding `user`; sindsdien stopt de build dan.

**Alleen een key vragen.** De eigenaar besloot dat het adres van LiteLLM in de build zit en de eerste start alleen de key
vraagt (`O3`). Een verdere reden is niet vastgelegd.

**Geen verkeer buiten LiteLLM om.** Gratis en gehoste modellen van OpenWork, de online modelcatalogus en Claude Code op het
apparaat staan uit (`E4`, `E6`). Een geïnstalleerde Claude Code zou anders al bij het openen van een map door de engine
gestart worden voor een logincontrole, en dan buiten LiteLLM om praten.

Vier beloftes waar de rest uit volgt:

1. Elk modelverzoek uit BonzaiWork gaat naar de LiteLLM van de build, of het gaat niet.
2. Een sessie gebruikt de key van haar eigen project of persoon, nooit die van een ander.
3. Een key verlaat de lokale server alleen richting LiteLLM.
4. De app zegt niet meer dan ze weet: een gekoppelde key is geen werkende verbinding (`P4`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| LiteLLM | – ("the AI service", "the server") | `litellm` | De dienst die modellen van verschillende leveranciers achter één adres zet. Eén installatie per build. |
| Bonzai Key | "Bonzai Key" | LiteLLM virtual key, `key` | De sleutel waarmee LiteLLM weet wie vraagt, welke modellen mogen en welk budget geldt. Uitgegeven door de beheerder. |
| Hint | "Connected …1234" | `keyHint` | `…` plus de laatste vier tekens van de key. |
| Keystand | – | `keyMode`, `BONZAIWORK_KEY_MODE` | `user` (één key per persoon) of `workspace` (één key per project). Ligt vast in de build. |
| Lokaal token | – | `localToken`, begint met `bwk_local_` | Wat de engine in plaats van een key heeft. Geldt alleen bij de lokale route en tot de server stopt. |
| Lokale route | – | loopback-proxy, `/bonzaiwork/litellm/v1/*` | De route op het eigen apparaat tussen de engine en LiteLLM. |
| Thuis van een sessie | – | `opencode_v2_session_homes` | De werkmap van het project waar de sessie bij hoort. Bepaalt de key. |
| Provider | – | `provider`, id `litellm` | Een dienst die modellen aanbiedt, zoals de engine hem kent. |
| Bonzai Gateway | "Bonzai Gateway" | `gateway`, testid `gateway-pill` | De pil in de vensterbalk die zegt of er een key is. |
| Blijvende opslag | "Bonzai Keys stay in memory only until the app stops." (als die er niet is) | `keyStorePersistent` | Of keys een herstart overleven. |
| Host-token | – | `X-OpenWork-Host-Token` | Bewijs dat een verzoek van het beheerde venster komt. Nodig om keys te wijzigen. |
| Alleen-lezen | "This computer is read-only." | `readOnly`, `read_only` | De app kan kijken maar niets wijzigen. |

Woorden met meer dan één betekenis:

- **Sleutel** is hier niet de Bonzai Key maar de sleutelhanger van het systeem of het lokale token. Voor de Bonzai Key
  schrijft deze specificatie altijd "Bonzai Key" of "key".
- **Server** is in deze specificatie de lokale server in de desktop-app. In de app betekent "The server is not reachable"
  bij een beurt juist LiteLLM; het veld "Server" bij de technische details is het adres van LiteLLM.
- **"AI service"** is in de app twee dingen. In "The AI service is not reachable. Try again later." en "the AI service is not
  reachable" is het LiteLLM. In "The AI service is starting. The first time takes a moment.", "AI service ready" en de
  versieregels is het de engine ([engine-en-toegang](../engine-en-toegang/spec.md)).
- **Standaard** kan de standaardstand (`user`) of het standaardmodel zijn. Het tweede hoort bij
  [modellen](../modellen/spec.md).

Oudere documenten noemen de Bonzai Key "toegangscode" of "access code". Sinds 18 december 2026 heet hij overal
"Bonzai Key" (`V3-2`).

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** LiteLLM is de enige weg naar een model, ook als een project, een omgevingsvariabele of een programma op het
  apparaat iets anders probeert (`E4`).
- **D-2** Een key staat nooit leesbaar op schijf, in een log, in een foutmelding of in het scherm na het invoeren (`E5`).
- **D-3** Kosten komen bij het juiste project of de juiste persoon terecht: de key volgt de sessie.
- **D-4** De gebruiker hoeft één ding te weten: zijn Bonzai Key plakken. Geen adres, geen provider (`O3`, `C3`).
- **D-5** Als de key ontbreekt of niet werkt, ziet de gebruiker dat op de plek waar het misgaat, met de volgende stap
  (`T2`, `C6`).
- **D-6** Er gaat geen verkeer naar de cloud van OpenWork voor modellen of catalogus (`E6`).

**Bewust niet gebouwd**

- **Een tweede of terugvalprovider**, ook niet tijdelijk of voor development. Dan zijn keys, kosten en modelkeuze niet meer
  centraal te beheren (`E4`).
- **Een scherm om een provider toe te voegen**, om dezelfde reden.
- **Het adres van LiteLLM door de gebruiker laten invullen.** De eigenaar koos voor inbakken; één build hoort bij één
  LiteLLM (`O3`).
- **De keystand in de app kiezen.** De build kiest (`O1`).
- **Terugval van een project zonder key op een andere key.** In de stand `workspace` zouden kosten dan bij een ander
  project komen. Een project zonder key krijgt een weigering.
- **Een eigen weigerroute voor de Claude Code-koppeling van de engine.** Dat vraagt een extra wijziging in OpenWork en voegt
  weinig toe aan de twee maatregelen die er zijn. Opnieuw bekijken als OpenWork meer van die routes doorlaat of de regels
  van de engine anders gaan werken (`claude-agent-niet-weigeren`).
- **De naam van de app vóór het opstarten wijzigen.** Dan verandert ook de naam van het item in de sleutelhanger en zijn
  alle bewaarde keys onleesbaar (`naam-pas-na-ready`, voorlopig).
- **De key intrekken in LiteLLM bij ontkoppelen.** De app vergeet de key alleen; intrekken doet de beheerder. Reden niet
  vastgelegd.

**Nog niet gebouwd** (zie §14)

- Verbruik en budget per project in de echte app **[OP SLOT]**.
- Een controle of LiteLLM bereikbaar en de key nog geldig is, los van een beurt.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Krijgt een Bonzai Key, plakt hem, vervangt of ontkoppelt hem. Ziet daarna alleen de hint. |
| Beheerder van LiteLLM | Geeft keys uit, bepaalt modellen en budget per key, trekt keys in. Doet dat buiten BonzaiWork. |
| Bouwer van een build | Geeft bij het bouwen het adres van LiteLLM en de keystand op. |
| De app | Vraagt de key, stuurt hem één keer naar de lokale server en toont de stand. Bewaart hem niet. |
| De lokale server | Bewaart de keys, bepaalt welke key bij welk verzoek hoort, spreekt met LiteLLM en schoont fouten op. |
| De engine | Stuurt modelverzoeken met het lokale token. Kent geen echte key. |
| De AI | Merkt hier niets van. Kan via een shell wel het lokale token vinden (`BG-05`). |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. Zonder P1 is er geen antwoord van een model, of is het verkeer niet veilig.

### US-1 De Bonzai Key koppelen bij de eerste start (P1)

Een nieuwe gebruiker heeft een Bonzai Key van zijn beheerder en wil beginnen.

**Waarom P1.** Zonder key komt er geen antwoord van een model.
**Los te toetsen.** `onboarding.test.tsx` en de smoketest van de verpakte app (key koppelen, daarna één beurt).

1. **Gegeven** een nieuwe installatie, **wanneer** de app opent, **dan** vraagt het eerste scherm een projectnaam en een
   "Bonzai Key" (plaatshouder "sk-…", hint "Your administrator gave this to you."). Het adres van LiteLLM wordt niet
   gevraagd; het staat achter "Technical details" bij "Server".
2. **Gegeven** een geldige key in de stand `user`, **wanneer** de gebruiker op "Create project" klikt, **dan** wordt eerst
   de key gekoppeld en ontstaan daarna pas My agent en het eerste project.
3. **Gegeven** een geldige key in de stand `workspace`, **dan** ontstaan eerst My agent en het project, en krijgen ze
   daarna allebei dezelfde key (`O1`).
4. **Gegeven** een leeg keyveld, **wanneer** hij op "Create project" klikt, **dan** staat onder het veld "Paste the Bonzai
   Key your administrator gave you." en gebeurt er verder niets.
5. **Gegeven** een key die LiteLLM weigert, **dan** staat onder het veld "This Bonzai Key is rejected. Ask your
   administrator for a new one." en is het veld leeg. In `user` is er dan nog niets gemaakt. In `workspace` bestaat het
   project al; een volgende poging koppelt alleen nog en maakt geen tweede project.
6. **Gegeven** een LiteLLM die niet bereikbaar is, **dan** staat er "The AI service is not reachable. Try again later." en
   wordt de key niet bewaard.
7. **Gegeven** de stand `workspace` en een fout vóór het koppelen (de map, My agent), **dan** staat de getypte key nog in
   het veld.
8. **Gegeven** een app die alleen mag lezen, **dan** begint er niets, ook niet met Enter, en staat er "This device is
   read-only. Ask this computer’s administrator for access."

Het hele eerste scherm staat in [onboarding](../onboarding/spec.md).

### US-2 Modelverkeer gaat alleen via LiteLLM (P1)

De organisatie wil zeker weten dat werk niet bij een andere provider terechtkomt.

**Waarom P1.** Harde eis `E4`.
**Los te toetsen.** De e2e van de LiteLLM-laag tegen de echte engine (`pnpm --filter @bonzaiwork/litellm e2e`), met een
nagespeelde LiteLLM.

1. **Gegeven** een draaiende app, **dan** biedt de engine precies één provider: `litellm`.
2. **Gegeven** een project met een `opencode.json` die een eigen provider toevoegt en die zichzelf toestaat, **wanneer**
   een sessie een model van die provider vraagt, **dan** mislukt de beurt en bereikt de key uit dat bestand LiteLLM niet.
3. **Gegeven** een key van een andere provider in de omgeving of in een `auth.json` op het apparaat, **dan** verschijnt die
   provider niet.
4. **Gegeven** Claude Code op het apparaat, **dan** start de engine het niet en krijgt het nooit een opdracht. Wordt de
   koppeling toch gelegd, dan weigert de engine een beurt ermee.
5. **Wanneer** de app start, **dan** haalt de engine geen modelcatalogus van OpenWork op; de modellen komen uit LiteLLM.

### US-3 Elke sessie gebruikt de juiste key (P1)

Een gebruiker met een key per project wil dat het werk van een project op de key van dat project komt.

**Waarom P1.** Een verkeerde key betekent kosten en toegang op naam van een ander project.
**Los te toetsen.** `proxy.test.ts` (twee projecten tegelijk, een vervalst project in het verzoek) en de e2e met twee
projecten met elk een eigen key.

1. **Gegeven** de stand `workspace` en twee projecten met elk een eigen key, **wanneer** in beide tegelijk een sessie loopt,
   **dan** ziet LiteLLM bij elk verzoek de key van het eigen project.
2. **Gegeven** een verzoek dat in de tekst of in een header een ander project noemt, **dan** verandert dat de key niet.
3. **Gegeven** een project zonder key, **dan** krijgt de engine een weigering en gaat er niets naar LiteLLM.
4. **Gegeven** een sessie waarvan het project niet te achterhalen is, **dan** krijgt ze in `workspace` nooit de key van een
   ander, maar een weigering. In `user` geldt altijd de key van de persoon.
5. **Gegeven** een sessie die een subsessie start, **dan** gebruikt de subsessie de key van hetzelfde project als haar
   ouder.
6. **Gegeven** de vlag `bonzaiworkRootChats` aan **[VLAG UIT]**, **dan** draait een nieuwe projectsessie in de map van My
   agent maar houdt ze de key van haar project. Met de vlag uit draait ze in de map van het project, met dezelfde key. Zie
   [project-chat-root](../project-chat-root/spec.md).

### US-4 De key blijft geheim en blijft bewaard (P1)

De gebruiker plakt zijn key één keer en hoeft zich er daarna geen zorgen over te maken.

**Waarom P1.** Harde eis `E5`. Wie de key heeft, kan op kosten van de organisatie modellen gebruiken.
**Los te toetsen.** De lekscan aan het eind van de e2e, `proxy.test.ts` (keys uit fouten), en met de hand: de app
herstarten en kijken of "Connected …" er nog staat.

1. **Gegeven** een gekoppelde key op een systeem met een sleutelhanger, **wanneer** de app herstart, **dan** is de key er
   nog en is hij op schijf alleen versleuteld te vinden.
2. **Gegeven** een Linux-systeem zonder sleutelhanger, **dan** blijft de key alleen in het geheugen en zegt de app dat
   vooraf: "Bonzai Keys stay in memory only until the app stops." Na een herstart vraagt de app hem opnieuw.
3. **Gegeven** een gekoppelde key, **dan** toont de app nergens meer dan de laatste vier tekens.
4. **Gegeven** een fout van LiteLLM waarin de key staat, **dan** staat er op die plek `[redacted]` in wat de engine, het log
   en de gebruiker zien.
5. **Gegeven** een beurt die gelopen heeft, **dan** staat er geen key in logs, engineconfig, databases of projectmappen.
6. **Gegeven** een key die de gebruiker typt, **dan** kan hij hem tonen en verbergen ("Show Bonzai Key", "Hide Bonzai Key")
   en bieden wachtwoordmanagers niet aan hem op te slaan.

### US-5 Zien dat een project geen key heeft (P1)

**Waarom P1.** Zonder uitleg lijkt de app kapot.
**Los te toetsen.** Met de hand in de demo: die heeft in de stand `workspace` één project zonder key. Er is geen test voor.

1. **Gegeven** de stand `workspace` en een project zonder key, **wanneer** de gebruiker er een sessie opent, **dan** is het
   invoervak zichtbaar maar uit, met "This project has no Bonzai Key yet" en de link "Connect Bonzai Key" naar "Access" van
   dat project. De rest van de app werkt.
2. **Gegeven** een geblokkeerd invoervak, **dan** is de blokkade neutraal van kleur, niet rood: geblokkeerd is geen fout
   (`C5`).
3. **Gegeven** de stand `user` zonder key, **dan** gaat elk adres naar het eerste scherm. Bestaan My agent en een project al,
   dan verdwijnt dat scherm zodra de key gekoppeld is: de app gaat kort naar het project waar de gebruiker naartoe wilde
   (anders "For you"), en daarna naar het nieuwe project dat het formulier nog maakt (`OV-05`; uit de code afgeleid,
   **[NIET GEMETEN]**).
4. **Gegeven** een project zonder key, **dan** heet zijn status op Projects, in de projectwisselaar, in het zoekvenster, bij
   een nieuwe sessie en in de projectkeuze op "For you" "No Bonzai Key". Op Projects staat er ook de link "Connect Bonzai
   Key" bij, als het project niet gearchiveerd is en de tweede regel niet al iets anders meldt (een vraag, een mislukte
   sessie, een deelvoorstel, een routine of het brein). In het zoekvenster staat de rij om met de getypte woorden een sessie
   te starten op slot met "No Bonzai Key"; dat doet ze ook als er wel een key is maar geen model.
5. **Gegeven** een routine die aandacht vraagt in een project zonder key of modellen, **dan** staat er "Connect Bonzai Key"
   met een link naar "Access" van het project.
6. **Gegeven** een taak die de gebruiker wil starten in zo'n project, **dan** zegt de app "This project has no Bonzai Key or
   model yet; connect one to start."

### US-6 De key beheren in de instellingen (P2)

**Waarom P2.** Nodig zodra een key wisselt, niet om te beginnen.
**Los te toetsen.** Met de hand in de app of de demo (beide standen, `?sleutel=gebruiker`). Er is geen test voor deze
schermen; `proxy.test.ts` toetst de server.

1. **Gegeven** de stand `user`, **dan** staat de key onder Settings › "Access" als "Your Bonzai Key" · "Connected …1234".
   In een project staat dezelfde rij met "Open app settings"; beheren kan daar niet.
2. **Gegeven** de stand `workspace`, **dan** staat de key onder "Access" van het project. Settings › "Access" van de app toont
   "Bonzai Keys by project": elk project dat niet gearchiveerd is, met "Connected …1234" of "No Bonzai Key", als link.
3. **Wanneer** de gebruiker op "Replace" klikt, een nieuwe key plakt en "Connect Bonzai Key" kiest, **dan** controleert de
   server hem bij LiteLLM en vervangt hij de oude. De app zegt "Bonzai Key connected".
4. **Gegeven** een nieuwe key die geweigerd wordt, **dan** blijft de oude gelden, is het veld leeg en staat de reden eronder:
   "This Bonzai Key is not accepted. Check it and try again."
5. **Wanneer** hij in het menu "More about the Bonzai Key" op "Disconnect" klikt, **dan** vraagt de app "Disconnect Bonzai
   Key?" met "Sessions and routines in this project stop until you connect a new Bonzai Key." Na bevestigen is de key weg
   en zegt de app "Bonzai Key disconnected".
6. **Gegeven** de stand `user` en een ontkoppelde key, **dan** komt het eerste scherm terug. Dat vraagt weer een projectnaam
   én een key, ook als er al projecten zijn (`OV-05`).
7. **Wanneer** hij bij "Models" op "Check again" klikt, **dan** leest de server de modellen van alle keys opnieuw en zegt de
   app "Models checked again". Zo verschijnt een wijziging van de beheerder zonder herstart.
8. **Gegeven** de stand `workspace`, **wanneer** de gebruiker de key van een project vervangt of ontkoppelt, **dan**
   verandert alleen dat project. My agent houdt de key van de eerste start, tot hij daar ook wordt vervangen; en andersom.

### US-7 Een key bij een nieuw project (P2)

**Waarom P2.** Kan ook later, in de instellingen van het project.
**Los te toetsen.** Met de hand in de demo. `new-project-dialog.test.tsx` toetst over de key alleen Enter in het keyveld en
een alleen-lezen apparaat; de vier scenario's hieronder hebben geen test.

1. **Gegeven** de stand `workspace`, **wanneer** de gebruiker "New project" opent, **dan** staat er een veld "Bonzai Key
   (optional)" direct in beeld.
2. **Gegeven** een leeg veld, **dan** komt het project er zonder key en is het geblokkeerd (US-5).
3. **Gegeven** een geweigerde key, **dan** bestaat het project al en blijft het venster open met de fout onder het veld. Een
   nieuwe poging koppelt alleen. Sluit de gebruiker het venster, dan staat het project in de lijst, zonder key: "a locked
   row, never a hidden one" (`P4`).
4. **Gegeven** de stand `user` met een key, **dan** is er geen keyveld: die ene key geldt ook voor het nieuwe project.

### US-8 Begrijpen waarom een beurt mislukte (P2)

**Waarom P2.** De app werkt zonder, maar de gebruiker weet dan niet of hij, zijn beheerder of de verbinding aan zet is.
**Los te toetsen.** `engine.test.ts` van de app (het herkennen van fouten) en in de demo een bericht met "budget op".

1. **Gegeven** een beurt die LiteLLM weigert om de key, **dan** staat bij die beurt "The project’s Bonzai Key was rejected"
   met "Replace Bonzai Key".
2. **Gegeven** een budget dat op is, **dan** staat er "The Bonzai Key’s budget is used up" met "Increase budget". Die knop
   opent "Access" van het project; het budget zelf verhoogt de beheerder in LiteLLM (`BG-09`).
3. **Gegeven** een LiteLLM die niet bereikbaar is, **dan** staat er "The server is not reachable" met "Retry".
4. **Gegeven** een model dat de key niet biedt, **dan** staat er "This model is not available for this Bonzai Key" met
   "Choose another model". Dit geldt als LiteLLM met 400 of 404 weigert, of met een tekst waarin `model` samen met
   `not found` of `invalid model` staat. Weigert LiteLLM met 401 of 403, dan leest de app dat eerder als een geweigerde key
   en staat er de zin van scenario 1 (`OV-13`) **[NIET GEMETEN]**.
5. **Gegeven** een mislukte beurt, **dan** noemt de zin nooit LiteLLM. De ruwe tekst staat achter "Technical details" en kan
   die naam wel bevatten (`T2`, `C3`).
6. **Gegeven** een mislukte sessie, **dan** staat er ook een kaart "Failed: <reden>" op "For you". Helpt opnieuw proberen
   niet (key, budget, model), dan staat de oplossing vooraan en doet Enter de oplossing; anders staat "Retry" vooraan.

### US-9 Een build maken voor een LiteLLM (P2)

**Waarom P2.** Elke installatie hangt ervan af, maar alleen de bouwer ziet het.
**Los te toetsen.** `policy.test.ts` en een build met een fout adres of een foute stand.

1. **Gegeven** een geldig adres in `BONZAIWORK_LITELLM_BASE_URL`, **dan** werkt de app met precies die LiteLLM.
2. **Gegeven** geen adres, **dan** stopt de build met een melding die de variabele noemt. Bij het verpakken noemt ze ook het
   instellingenbestand.
3. **Gegeven** een adres met `http://` naar een ander apparaat, met een wachtwoord, een query of een fragment, **dan** stopt
   de build.
4. **Gegeven** `BONZAIWORK_KEY_MODE=project`, **dan** stopt de build met een melding die `user` en `workspace` noemt.
5. **Gegeven** geen keystand, **dan** wordt het `user`.

### US-10 In één oogopslag zien of er een key is (P3)

**Waarom P3.** Een hulp; dezelfde stand staat ook in de instellingen en bij het invoervak.
**Los te toetsen.** Met de hand. Er is geen test voor de pil.

1. **Gegeven** een gekoppelde key, **dan** heeft de pil "Bonzai Gateway" in de vensterbalk een groene stip en de tooltip
   "Bonzai Key connected".
2. **Gegeven** geen key, **dan** is de stip amber en staat er "No Bonzai Key" bij.
3. **Wanneer** de gebruiker erop klikt, **dan** opent "Access" van de app, of in `workspace` die van het open project.
4. **Gegeven** een gekoppelde key en een LiteLLM die niet bereikbaar is, of een key die is ingetrokken, **dan** blijft de
   pil groen. Dat het niet werkt, blijkt pas bij een beurt.

### US-11 Zien wat een project deze maand kost (P3)

**Waarom P3.** De echte app kan het nog niet.
**Los te toetsen.** In de demo, onder "Access" van een project.

1. **Gegeven** de echte app, **dan** staat onder "Usage" de rij "This month" op slot met "Per-project usage will be available
   once the app can retrieve it from the Bonzai Key" **[OP SLOT]**. De rij ontbreekt in het overzicht van de instellingen.
2. **Gegeven** de demo, **dan** toont een balk het bedrag en het budget ("<amount> from <budget>"), met daaronder een bedrag
   per model **[DEMO]**. De bedragen zijn verzonnen.

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de lokale server samen.

### A. Alleen LiteLLM

- **FR-001** De enige toegestane provider is `litellm`. Elke andere wordt geweigerd (`E4`).
- **FR-002** De server geeft alleen toegestane providers door aan de engine, ook als er geen beleid of aanmelding van
  OpenWork is. Deze lijst gaat vóór elk beleid van OpenWork: dat beleid verdwijnt zonder aanmelding, en BonzaiWork heeft er
  geen (`E4`, referentie).
- **FR-003** De engine krijgt daarnaast zelf de regel "geen enkele provider, behalve `litellm`", na de config van het project
  gelezen, zodat een project niets kan heropenen. Zonder deze regel werkte een provider uit een project toch (`E4`).
- **FR-004** Geen ander onderdeel van BonzaiWork kan een regel toevoegen die een provider toestaat (code).
- **FR-005** De providers `openwork`, `opencode` en `openwork-free` staan ook niet in de catalogus van de engine (code).
- **FR-006** Een provider uit een project-`opencode.json`, uit de eigen engineconfig van de gebruiker, uit een lokale
  `auth.json` of uit een omgevingsvariabele is niet bruikbaar (`E4`).
- **FR-007** Gratis en gehoste modellen van OpenWork staan uit (`E6`).
- **FR-008** De engine haalt geen modelcatalogus van internet. Het adres daarvoor wijst naar `http://127.0.0.1:9/`, dat het
  apparaat nooit verlaat; de engine houdt zijn meegeleverde catalogus (`E6`, `geen-modelcatalogus`).
- **FR-009** De engine start geen Claude Code. Het pad ernaartoe is `/nonexistent/bonzaiwork/claude-code-disabled` en nooit
  leeg, want leeg betekent "zoek op het apparaat" (`claude-agent-niet-weigeren`; op Windows `BG-21`).
- **FR-010** Een beurt met de ingebouwde provider `claude-agent` wordt geweigerd, ook nadat iemand die koppeling heeft
  gelegd. Het leggen zelf wordt niet geweigerd en bewaart hoogstens een nutteloze verwijzing (`claude-agent-niet-weigeren`).
- **FR-011** De app gebruikt alleen engine v2, omdat alleen daar bewezen is dat FR-003 werkt (`alleen-engine-v2`, `BG-01`).
- **FR-012** De app heeft geen scherm om een provider toe te voegen of te kiezen (`E4`).

### B. De weg van de engine naar LiteLLM

- **FR-013** De engine spreekt alleen de lokale route `http://127.0.0.1:<poort>/bonzaiwork/litellm/v1` aan, nooit LiteLLM
  zelf (`E5`).
- **FR-014** De engine meldt zich met een lokaal token: `bwk_local_` plus 32 willekeurige bytes, bij elke start van de server
  nieuw. Een oud token werkt na een herstart niet meer (code).
- **FR-015** Een verzoek zonder het juiste lokale token krijgt 401 `invalid_local_token` en gaat niet door. Bij gelijke
  lengte duurt de vergelijking altijd even lang, zodat het token niet te raden is aan de tijd (code).
- **FR-016** Alleen GET- en POST-verzoeken naar deze zeven eindpunten gaan door: `models`, `chat/completions`,
  `completions`, `responses`, `embeddings`, `audio/transcriptions` en `audio/translations`. Al het andere krijgt 404
  `unsupported_endpoint`, zodat de engine niet bij het beheer van LiteLLM kan, zoals keys maken (code).
- **FR-017** De twee audio-eindpunten gaan al door voor transcriptie (`O2`); niets in BonzaiWork gebruikt ze nog. Zie
  [opnames](../opnames/spec.md).
- **FR-018** De server vervangt het lokale token door de echte key en stuurt de inhoud van het verzoek ongewijzigd door,
  ook de gekozen effort-stand (`E5`).
- **FR-019** Van het verzoek gaan alleen deze headers mee naar LiteLLM: `content-type`, `accept`, `accept-encoding`,
  `openai-beta` en `x-stainless-retry-count`. De sessie waar het om gaat, krijgt LiteLLM dus niet te zien (code).
- **FR-020** Het antwoord komt stuk voor stuk binnen zoals LiteLLM het stuurt, zonder te wachten tot het compleet is
  (`E5`, code).
- **FR-021** Van het antwoord gaan alleen deze headers terug: `content-type`, `cache-control`, `retry-after`, `x-request-id`
  en `openai-processing-ms`. LiteLLM's eigen headers, zoals over kosten, vallen weg (code).
- **FR-022** Stopt de engine een verzoek, dan stopt ook het verzoek naar LiteLLM (code).
- **FR-023** Een doorverwijzing van LiteLLM wordt niet gevolgd en telt als onbereikbaar. Reden niet vastgelegd; het gevolg is
  dat de key nooit naar een ander adres gaat (code).
- **FR-024** Verkeer naar LiteLLM volgt in de desktop-app de proxy- en certificaatinstellingen van het systeem (code).

### C. Welke key bij welke sessie

- **FR-025** De key volgt het thuis van de sessie: het project waar ze bij hoort. De map waarin de engine draait, telt niet
  (`chat-draait-in-de-root-van-my-agent`, voorlopig; code).
- **FR-026** Wat een verzoek in zijn tekst of in andere headers over een project zegt, telt nooit (code; test als aanvaller).
- **FR-027** Een subsessie hoort bij het thuis van haar ouder. Een project in de map van een ander project is een eigen
  project: alleen precies gelijke mappen tellen (code).
- **FR-028** In de stand `user` gebruikt elk verzoek de key van de persoon, ook als het project onbekend is (`O1`).
- **FR-029** In de stand `workspace` gebruikt een verzoek alleen de key van zijn eigen project. Er is geen terugval op My
  agent, de persoon of een ander project (`O1`, code).
- **FR-030** Is er geen key, dan krijgt de engine 401 `litellm_key_missing` en gaat er niets naar LiteLLM
  (`O1`, code).
- **FR-031** Kan het thuis niet gelezen worden, dan probeert de server het nog twee keer, na 250 ms en na 1 seconde. Lukt het
  dan nog niet, dan telt het project als onbekend. Dat antwoord wordt niet onthouden, dus het volgende verzoek zoekt opnieuw
  (code).
- **FR-032** Het project van een sessie wordt één keer opgezocht en daarna onthouden, voor hoogstens 1000 sessies; de oudst
  toegevoegde valt weg. Een sessie wisselt nooit van project (code).

### D. Fouten zonder geheimen

- **FR-033** Een fout van LiteLLM komt bij de engine aan met dezelfde status, de tekst van de fout en een eventuele
  `retry-after`, in de vorm die de engine verwacht (code).
- **FR-034** Uit elke fouttekst en elke logregel haalt de server de gebruikte key en het lokale token, en alles wat op een key
  lijkt: `sk` of `bwk_local`, dan `-` of `_`, dan minstens zes tekens. Ervoor in de plaats komt `[redacted]` (`E5`).
- **FR-035** Van een foutantwoord leest de server hoogstens 64 KiB (code).
- **FR-036** Is LiteLLM niet bereikbaar, dan krijgt de engine 502 `litellm_unreachable` (code).
- **FR-037** De server logt een modelverzoek via de lokale route dat LiteLLM niet bereikt of dat LiteLLM weigert, met het
  eindpunt, het project en de status of de reden, nooit met een key of de inhoud (`E5`). Weigert de lokale route zelf (fout
  lokaal token, onbekend eindpunt, geen key), dan komt daar niets van in het log. Bij het koppelen wordt een geweigerde key
  (401 of 403) niet gelogd; een andere mislukte controle wel, met alleen de reden, zonder eindpunt of project (code).

### E. Een key koppelen, vervangen en ontkoppelen

- **FR-038** Een key is 8 tot 512 tekens zonder witruimte; spaties eromheen vallen weg. Dat hij met `sk-` begint, is geen
  eis: "sk-…" is alleen de plaatshouder. Een andere vorm geeft `invalid_key` (code).
- **FR-039** De server vraagt LiteLLM eerst met de nieuwe key om de modellen en bewaart hem pas als dat lukt. Een geweigerde
  key wordt dus nooit bewaard en vervangt de oude niet (code).
- **FR-040** Weigert LiteLLM de key (401 of 403), dan is de uitkomst `key_rejected`. Elke andere fout, ook 429 of 500, is
  `litellm_unreachable` (code; `BG-08`).
- **FR-041** Na koppelen of ontkoppelen leest de server de modellen opnieuw en geeft hij de nieuwe stand terug, zodat de app
  meteen klopt (code).
- **FR-042** Koppelen en ontkoppelen vragen het host-token. De stand lezen en modellen opnieuw ophalen kan met het gewone
  token van de app (code).
- **FR-043** Op een server of app die alleen mag lezen, wordt een wijziging geweigerd met `read_only` ("This computer is
  read-only."). Het venster is alleen-lezen als het geen host-token heeft; de server is alleen-lezen als hij zo gestart is
  (`RG-23`; code).
- **FR-044** Een key koppelen aan een project dat niet bestaat, geeft `workspace_not_found` ("This project no longer
  exists."). Ontkoppelen van zo'n project slaagt gewoon (code).
- **FR-045** Ontkoppelen haalt de key van het apparaat. Een verzoek dat al loopt, loopt door; het volgende krijgt
  `litellm_key_missing`. In LiteLLM verandert niets (code).
- **FR-046** Een geldige key zonder modellen wordt gewoon gekoppeld (code).

### F. Keys bewaren

- **FR-047** Keys staan versleuteld in `<userData>/bonzaiwork/litellm-keys.json`. De sleutel om ze te lezen blijft bij het
  besturingssysteem: Keychain op macOS, DPAPI op Windows, libsecret of KWallet op Linux (`E5`).
- **FR-048** De map is alleen toegankelijk voor de gebruiker (0700) en het bestand ook (0600). Schrijven gaat één voor één en
  via een tijdelijk bestand, zodat een onderbroken schrijfactie het oude bestand heel laat (code).
- **FR-049** Zonder echte sleutelhanger bewaart het systeem niets op schijf. Keys blijven in het geheugen tot de app stopt, de
  app zegt dat bij het veld en onder "Access", en het log krijgt een waarschuwing. Een key leesbaar opslaan is geen
  alternatief (`E5`).
- **FR-050** Een ontbrekend of kapot keybestand, of een key die niet meer te ontsleutelen is, telt als "geen key" (code;
  `BG-07`).
- **FR-051** Keys gaan niet via het berichtenkanaal tussen vensters van de desktop-app: de opslag zit in hetzelfde proces als
  de server (`E5`).
- **FR-052** De naam waaronder het systeem de sleutel bewaart, blijft "OpenWork Safe Storage". Een andere naam maakt alle
  bewaarde keys onleesbaar (`naam-pas-na-ready`; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).

### G. De stand en de modellen van een key

- **FR-053** De app kan van de server vragen: het adres van LiteLLM, de keystand, of keys blijvend zijn, per persoon en per
  project of er een key is met hint en modellen, alle modellen samen met hun effort-standen, het standaardmodel, de
  voorkeursmodellen en de laatste fout bij het ophalen. Nooit een key (`E5`,
  code).
- **FR-054** De hint is `…` plus de laatste vier tekens, zodat de gebruiker ziet welke key gekoppeld is zonder hem prijs te
  geven (code).
- **FR-055** Elke key heeft een eigen modellijst, omdat LiteLLM keys verschillende modellen kan geven. Een project ziet de
  modellen van zijn eigen key, in `user` die van de persoon (`O1`).
- **FR-056** Elke key wordt per keer één keer gevraagd, ook als projecten hem delen (`O1`).
- **FR-057** De engine krijgt de modellen van alle keys samen. Vraagt een project toch een model dat zijn key niet biedt, dan
  weigert LiteLLM het (`O1`).
- **FR-058** De modellen worden gelezen bij de start, na koppelen, na ontkoppelen en met "Check again". Niet op een vaste tijd
  en niet vanzelf opnieuw na een fout (code; `BG-03`).
- **FR-059** De effort-standen per model komen uit LiteLLM. Weigert LiteLLM die informatie, dan werken de modellen zonder
  standen (`effort-standen-uit-litellm`). Wat de gebruiker ervan ziet, staat in [modellen](../modellen/spec.md).
- **FR-060** Lukt het lezen voor één key niet, dan heeft alleen die key geen modellen; de andere keys werken door (code).

### H. Starten

- **FR-061** Zolang de server nog start, wachten verzoeken over keys, stand en modellen, hoogstens 30 seconden. Daarna is het
  antwoord 503 `starting`. Reden: een key die heel vroeg werd gekoppeld, kreeg eerder ten onrechte "project bestaat niet"
  (README, "Merge-test"; code).
- **FR-062** Antwoordt de server `starting`, dan probeert de app het zelf opnieuw. Blijft het zo, dan zegt ze "Bonzai is still
  starting. Try again in 30 seconds." Start de engine zelf niet, dan zegt ze "Bonzai could not start. Close Bonzai and open it
  again."; daarna mislukt elk verzoek dat `starting` als antwoord krijgt direct met die zin, tot de gebruiker "Retry" kiest
  (code). Zie [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md).
- **FR-063** Een fout van LiteLLM bij de start houdt de app niet tegen: ze opent, met gekoppelde keys maar zonder modellen
  (code).

### I. De build

- **FR-064** `BONZAIWORK_LITELLM_BASE_URL` is verplicht en zit in de build. Eén build hoort bij één LiteLLM (`O3`).
- **FR-065** Het adres gebruikt `https`. Alleen naar het eigen apparaat (`localhost`, `127.0.0.1`, `[::1]`) mag `http`, voor
  development. Een gebruikersnaam, wachtwoord, query of fragment is niet toegestaan (code).
- **FR-066** Schuine strepen aan het eind en een `/v1` aan het eind vallen weg. Een pad ervoor mag (code).
- **FR-067** `BONZAIWORK_KEY_MODE` is `user` of `workspace`; leeg is `user`. Elke andere waarde stopt de build, ook met een
  andere hoofdletter, met: `BONZAIWORK_KEY_MODE is "<waarde>"; use "user" (one key per person) or "workspace" (one key per
  project).` (`O1`)
- **FR-068** De app leest de keystand van de server. Kent ze de waarde niet, dan rekent ze met `user` (code).
- **FR-100** Kloppen het adres of de keystand bij het starten niet, of laadt het onderdeel voor LiteLLM niet, dan start de
  lokale server niet. Hij draait dus niet door als een gewone OpenWork-server zonder het slot van groep A (code). Alleen als
  niets de server naar het onderdeel verwijst, doet hij dat wel; de desktop-app verwijst er altijd naar.

De andere instellingen van de build staan in [desktop-en-verpakking](../desktop-en-verpakking/spec.md) en
[modellen](../modellen/spec.md).

### J. De key invoeren in de app

- **FR-069** Het keyveld geeft de key één keer af en is dan leeg. De app bewaart hem verder nergens, zodat hij niet lekt via
  ontwikkelgereedschap, hertekenen of foutrapporten (code).
- **FR-070** Het veld verbergt de tekens, met een knop "Show Bonzai Key" / "Hide Bonzai Key". Automatisch aanvullen,
  hoofdletters, spellingcontrole en het opslaan door wachtwoordmanagers staan uit (code).
- **FR-071** De app controleert zelf alleen of er iets staat. Of de vorm en de key kloppen, bepaalt de server (code).
- **FR-072** Het keyveld in een projectformulier (code):
  - in de stand `workspace` staat het er altijd, in `user` alleen zolang de persoon geen key heeft;
  - bij de eerste start is het verplicht, bij "New project" optioneel.
- **FR-073** Wat er onder het keyveld staat (code):
  - in een projectformulier staat "Your administrator gave this to you." alleen bij de eerste start, waar niets anders het
    uitlegt;
  - zonder blijvende opslag staat er in elk projectformulier "Bonzai Keys stay in memory only until the app stops.", bij de
    eerste start in plaats van de andere hint;
  - in Settings staat er "Your administrator gave you the Bonzai Key", tot er een fout staat.
- **FR-074** In `user` wordt een getypte key gekoppeld voordat er iets gemaakt wordt. In `workspace` komt eerst het project en
  dan de key, omdat de key aan het project hangt. My agent is daar ook een project met een eigen key; zonder die key werkt een
  sessie in My agent niet, dus krijgt hij bij de eerste start dezelfde key (`O1`, code).
- **FR-075** Na een geweigerde key onthoudt het formulier het project dat al gemaakt is; de volgende poging koppelt alleen
  (code).
- **FR-076** Bij een geweigerde key op het eerste scherm blijft dat scherm staan; de lijst van projecten ververst pas als de
  key geaccepteerd is. Anders verdwijnt het scherm voordat de gebruiker de fout ziet (code).
- **FR-077** In een projectformulier haalt typen in het keyveld de fout weg. In Settings blijft de fout staan tot de gebruiker
  opnieuw verstuurt (code).

### K. De key beheren in de app

- **FR-078** In `user` staat het beheer in Settings › "Access" van de app en verwijst elk project daarheen. In `workspace`
  staat het in "Access" van het project en toont de app een lijst van alle niet-gearchiveerde projecten, ook My agent
  (`O1`, code).
- **FR-079** "Disconnect" staat achter een menu en vraagt bevestiging, omdat het werk stopzet (`P8`).
- **FR-080** Bij een gekoppelde key staat "Models" met "1 model", "N models" of "This Bonzai Key does not offer any models
  yet", en de knop "Check again" (`M1`, code).
- **FR-081** Het overzicht van de projectinstellingen toont "Bonzai Key" met de hint of "No Bonzai Key". Zonder key krijgt de
  groep "Access" een amberkleurige stip, voor schermlezers "No Bonzai Key connected" (code).
- **FR-082** Een fout staat waar ze ontstond; een korte melding bevestigt alleen wat gelukt is (`fouten-op-hun-plek`, code):
  - in Settings staat elke fout bij koppelen onder het veld;
  - in een projectformulier staan `invalid_key`, `key_rejected` en `litellm_unreachable` onder het keyveld; elke andere fout
    bij het koppelen staat bij het formulier als geheel;
  - een fout bij ontkoppelen of "Check again" staat bovenaan het werkvlak.
- **FR-083** De naam van de leverancier (`C3`, `P3`):
  - teksten zeggen "Bonzai Key" en "AI service", nooit "LiteLLM";
  - alleen het adres van LiteLLM is te zien: bij "Technical details" op het eerste scherm en bij "Server" in de technische
    groep van Settings.
- **FR-084** Het zoekvenster vindt "Access" ook met de woorden "bonzai key" en "key" (code).

### L. Zonder key, en als het misgaat

- **FR-085** In `user` zonder key gaat elk adres naar het eerste scherm. In `workspace` houdt een ontbrekende key de app nooit
  tegen, alleen het project (code).
- **FR-086** Een ontbrekende key is de enige reden waarom het invoervak geblokkeerd is. Een key zonder modellen blokkeert het
  niet (code).
- **FR-087** Een geblokkeerd invoervak blijft zichtbaar. Typen, het plusmenu, de modelkeuze en versturen staan uit. Dit geldt
  in een sessie, op de projectpagina, bij een nieuwe sessie en op "For you" (`P4`, `C5`). De uitleg hangt af van de keystand
  (code):
  - `workspace`: "This project has no Bonzai Key yet", en "Connect Bonzai Key" gaat naar "Access" van het project;
  - `user`: "No Bonzai Key is connected yet", en de link gaat naar "Access" van de app. Meestal staat dan het eerste scherm er
    al (FR-085).
- **FR-088** Een beurt die mislukt, krijgt één van zeven oorzaken, met de zin en de knop uit §9. Een beurt die de gebruiker
  zelf stopte, is geen fout (code).
- **FR-089** Een budget dat op is, wordt herkend vóór de statuscode, omdat LiteLLM dat ook met een 400 kan melden (code).
- **FR-090** "Retry" stuurt de beurt opnieuw (code). Hoe dat gaat en met welk model, staat in [chat](../chat/spec.md) (bij de
  beurt) en [voor-jou](../voor-jou/spec.md) (op de kaart).
- **FR-091** Kan de app de status niet van de lokale server lezen, dan zegt ze op een eigen scherm "The local server is not
  responding", met de reden en "Retry". Dat geldt bij het openen, en ook als het later opnieuw lezen mislukt (dat laatste
  uit de code afgeleid). Mislukt alleen een handeling, dan staat bij die handeling "The local server is not reachable. Check that
  Bonzai is still running." (code)

### M. De pil "Bonzai Gateway"

- **FR-092** De pil toont alleen of er een key is, met de standen uit §9. Ze zegt niets over de verbinding, omdat de app dat
  niet weet (`P4`).
- **FR-093** In `workspace` gaat de pil over het open project. Zonder open project is hij groen als minstens één project een
  key heeft (code).
- **FR-094** De pil staat rechts in de vensterbalk, en links in de desktop-app op Windows en Linux, omdat het systeem daar
  rechts zijn vensterknoppen tekent (`V3-15`).
- **FR-095** Op een smal venster valt het woord weg; de stip en de naam voor schermlezers blijven (code).

### N. Verbruik en budget

- **FR-096** In de echte app is verbruik per project op slot, met de reden, omdat de server het nog niet kan leveren
  **[OP SLOT]** (`V2-6`).
- **FR-097** De demo toont het bedrag van deze maand als balk: rustig onder 80% van het budget, waarschuwend vanaf 80% en
  overschreden vanaf 100%. Zonder budget staat er alleen een bedrag **[DEMO]** (code).

### O. De demo

- **FR-098** De demo speelt beide standen na: `workspace`, of `user` met `?sleutel=gebruiker` (ook
  `?sleutel=user` of `?keyMode=user`). Met `?demo=leeg` begint ze zonder projecten, bij het eerste scherm **[DEMO]** (code).
- **FR-099** De demo vraagt niets aan LiteLLM. Ze accepteert een key die met `sk-` begint, minstens 8 tekens heeft en niet
  `fout`, `wrong` of `invalid` bevat **[DEMO]** (code). Een echte key hoort er niet in (`BG-13`).
- **FR-101** De demo heeft voorbeelden van wat misgaat: één project zonder key en één sessie die mislukte door een budget dat
  op is. "budget op" of "#budget" in een bericht geeft een budgetfout, "#fout" een onbereikbare dienst **[DEMO]** (code).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Geen lek | Geen key in configbestanden, omgevingsvariabelen, logs, databases, projectmappen of foutteksten. Het lokale token staat wel in de engineconfig (`BG-05`) | Lekscan aan het eind van de e2e (bestanden tot 50 MB); `proxy.test.ts` |
| **NFR-02** Dicht, ook tegen opzet | De tests zijn als aanvaller geschreven: een project dat zichzelf toestaat, een key in de omgeving, een nagespeelde Claude Code, een vervalst project in het verzoek | De e2e en `proxy.test.ts`, in CI |
| **NFR-03** Nooit de verkeerde key | Bij twijfel een weigering, geen gok | `proxy.test.ts`; de e2e met twee keys; de e2e van [project-chat-root](../project-chat-root/spec.md) |
| **NFR-04** Direct doorgeven | Een stuk antwoord bereikt de engine voordat het volgende er is | `proxy.test.ts`: het tweede stuk komt pas na 150 ms |
| **NFR-05** Tijden | Wachten op de start 30 seconden; thuis lezen 10 seconden per poging, drie pogingen; de app wacht 30 seconden op een wijziging en 60 seconden op "Check again". De app beschouwt de gelezen stand 30 seconden als vers. Verzoeken naar LiteLLM hebben geen tijdgrens (`BG-02`) | Waarden in de code; niet gemeten |
| **NFR-06** Grenzen | Key 8–512 tekens; verzoek om te koppelen hoogstens 4096 tekens; foutantwoord 64 KiB; 1000 onthouden sessies; per model zonder bekende grens 128 000 tokens context en 8 192 tokens uitvoer | Geen test |
| **NFR-07** Rechten op schijf | Map 0700, bestand 0600, schrijven via een tijdelijk bestand | Geen test |
| **NFR-08** Platform | macOS, Windows en Linux; op Linux zonder sleutelhanger alleen in het geheugen | Alleen de Linux-build in de smoketest; macOS en Windows **[NIET GEMETEN]** voor deze stand |
| **NFR-09** Netwerk | Geen modelverkeer en geen catalogus naar `*.openworklabs.com` | De smoketest; die ziet het verkeer van engine v2 zelf niet |
| **NFR-10** Toegankelijkheid | De pil, de oogknop en de projectlijst hebben een naam voor schermlezers; een fout hoort bij zijn veld; kleur is nooit het enige teken, behalve bij de pil op een smal venster | Geen eigen test |
| **NFR-11** Ontwerp | De schermen volgen `DESIGN.md`: `P3`, `P4`, `P8`, `C2`, `C3`, `C5`, `C6`, `T2` | Review; `copy.test.ts` controleert dat teksten geen "litellm" of "workspace" bevatten |
| **NFR-12** Schakelaar | Er is geen schakelaar om LiteLLM of keys uit te zetten: zonder dit onderdeel is er geen model | – |

## 9. Kernbegrippen en toestanden

| Gegeven | Wat het vasthoudt |
|---|---|
| Bewaarde key | Bij wie hij hoort (de persoon, of één project) en de versleutelde key |
| Key van een persoon of project | Of er een key is, de hint, en de modellen die hij biedt |
| Status van de app | Adres van LiteLLM, keystand, blijvend of niet, alleen-lezen of niet, alle modellen samen, standaardmodel, voorkeursmodellen |
| Sessie en project | Welk project bij welke sessie hoort |
| Fout van een beurt | De oorzaak (één van zeven) en de ruwe tekst |
| Verbruik **[DEMO]** | Maand, bedrag, munt, budget, wanneer het budget opnieuw begint, bedrag en tokens per model |

**Toestanden van een key**

| Van | Gebeurtenis | Naar | Wat de gebruiker ziet |
|---|---|---|---|
| Geen key | Key geaccepteerd | Gekoppeld | "Connected …1234" en "Bonzai Key connected" |
| Geen key | Geweigerd, verkeerde vorm of LiteLLM onbereikbaar | Geen key | De fout onder het veld; het veld is leeg |
| Gekoppeld | "Replace", nieuwe key geaccepteerd | Gekoppeld met de nieuwe | De nieuwe hint |
| Gekoppeld | "Replace", nieuwe key geweigerd | Gekoppeld met de oude | De fout onder het veld |
| Gekoppeld | "Disconnect" bevestigd | Geen key | `user`: het eerste scherm; `workspace`: het project geblokkeerd |
| Gekoppeld | App stopt, geen blijvende opslag | Geen key | De volgende start vraagt de key opnieuw |
| Gekoppeld | Beheerder trekt de key in | Gekoppeld | Niets, tot een beurt mislukt of "Check again" geen modellen geeft (`BG-04`) |
| Gekoppeld | LiteLLM onbereikbaar bij de start | Gekoppeld, zonder modellen | "This Bonzai Key does not offer any models yet", tot "Check again" of een herstart |

Er is geen toestand "ongeldig": de key wordt alleen bij het koppelen gecontroleerd.

**Fouten bij het koppelen**

| Code | Status | In een projectformulier | In Settings |
|---|---|---|---|
| `invalid_key` | 400 | "Paste the Bonzai Key your administrator gave you." | "Paste a Bonzai Key." |
| `key_rejected` | 400 | "This Bonzai Key is rejected. Ask your administrator for a new one." | "This Bonzai Key is not accepted. Check it and try again." |
| `litellm_unreachable` | 502 | "The AI service is not reachable. Try again later." | "The server for your agent is not reachable. Check your connection and try again." |
| `read_only` | 403 | "This computer is read-only." | idem |
| `workspace_not_found` | 404 | "This project no longer exists." | idem |
| `starting` | 503 | "Bonzai is still starting. Try again in 30 seconds." | idem |
| `engine_failed` | van de app zelf, na `starting` (FR-062) | "Bonzai could not start. Close Bonzai and open it again." | idem |
| `internal_error` | 500 (`RG-09`) | "The local server stopped unexpectedly. Try again." | idem |
| `network` | geen antwoord, ook na 30 seconden wachten (`RG-22`) | "The local server is not reachable. Check that Bonzai is still running." | idem |

De plaats van de fout staat in FR-082.

**Oorzaken van een mislukte beurt.** De app leest ze in deze volgorde uit de fout; de eerste die past, geldt.

| Oorzaak | Herkend aan | Zin bij de beurt | Knop |
|---|---|---|---|
| Key ontbreekt | `key_missing` of `no key` in de fout | "This project has no Bonzai Key yet" | "Connect Bonzai Key", naar "Access" van het project |
| Budget op | het woord `budget` | "The Bonzai Key’s budget is used up" | "Increase budget", idem |
| Key geweigerd | 401, 403, `key_rejected`, `invalid api key`, `authentication` | "The project’s Bonzai Key was rejected" | "Replace Bonzai Key", idem |
| Te veel verzoeken | 429 of `rate limit` | "The server is receiving too many requests for a moment" | "Retry" |
| Model niet beschikbaar | `model` samen met 400, 404, `not found` of `invalid model` | "This model is not available for this Bonzai Key" | "Choose another model", naar het invoervak |
| Onbereikbaar | 502, 503, 504, `litellm_unreachable`, `econnrefused`, `fetch failed` | "The server is not reachable" | "Retry" |
| Onbekend | de rest | "The response failed" | "Retry" |

**Dezelfde oorzaken op de kaart in "For you"** (titel "Failed: <reden>"). "Retry" staat er altijd bij. Hier
staan alleen de oorzaken die over de key en LiteLLM gaan; de hele kaart staat in [voor-jou](../voor-jou/spec.md).

| Oorzaak | Reden | Oplossing | Vooraan |
|---|---|---|---|
| Key ontbreekt | "this project has no Bonzai Key yet" | "Connect Bonzai Key" | de oplossing |
| Budget op | "the Bonzai Key’s budget is used up" | "View Bonzai Key" | de oplossing |
| Key geweigerd | "this project’s Bonzai Key was rejected" | "Replace Bonzai Key" | de oplossing |
| Model niet beschikbaar | "the model is not available for this Bonzai Key" | "Choose another model", naar de groep van de agent in de projectinstellingen | de oplossing |
| Onbereikbaar | "the AI service is not reachable" | – | "Retry" |

**Standen van de pil "Bonzai Gateway"**

| Stand | Stip | Woord erbij | Tooltip (de naam voor schermlezers is dezelfde zin met "Bonzai Gateway: " ervoor) | Klik |
|---|---|---|---|---|
| Laadt | grijs | – | Geen tooltip; naam "Bonzai Gateway: Checking the Bonzai Key" | "Access" van de app |
| Key aanwezig | groen | – | "Bonzai Key connected" | `user`, of geen open project: "Access" van de app; anders van het project |
| Geen key, `user` | amber | "No Bonzai Key" | "No Bonzai Key connected. Connect one in Settings › Access." | "Access" van de app |
| Geen key, `workspace` | amber | "No Bonzai Key" | "One Bonzai Key per project. This project does not have one yet." | "Access" van het open project, anders van de app |

## 10. Succescriteria

De e2e, de servertests, de tests van de app en de smoketest zijn voor deze specificatie niet opnieuw gedraaid. De tests van
het beleidspakket (32, waarvan 14 in `policy.test.ts`; de rest hoort bij andere onderwerpen) en van de lokale route (15, in
een losse kopie) zijn bij het onderzoek wel gedraaid en slaagden.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | De engine biedt en gebruikt alleen `litellm`, ook als een project iets anders probeert | E2e met de echte engine v2 en een nagespeelde LiteLLM | Afgedekt door de e2e in CI. Voor engine v1 niet bewezen (`BG-01`) |
| **SC-02** | Twee projecten met eigen keys gebruiken nooit elkaars key | `proxy.test.ts`, de e2e | Afgedekt; de tests van de lokale route zijn bij het onderzoek gedraaid |
| **SC-03** | Er staat geen key in logs, config, databases of projectmappen | Lekscan in de e2e | Afgedekt door de e2e in CI, met een opslag in het geheugen; het echte keybestand valt erbuiten |
| **SC-04** | Een nieuwe gebruiker krijgt met alleen een naam en een key een eerste antwoord | Smoketest van de verpakte Linux-app | Afgedekt door de smoketest |
| **SC-05** | De key overleeft een herstart op macOS, Windows en Linux | Met de hand per platform | **[NIET GEMETEN]**: de opslag heeft geen test |
| **SC-06** | Alles werkt met een echte LiteLLM | Gebruik op macOS met een echte LiteLLM | **[NIET GEMETEN]** voor de huidige OpenWork-release; volgens de README voor het laatst op `v0.18.63` |
| **SC-07** | Een mislukte beurt noemt de juiste oorzaak | Test van de app per oorzaak | Deels: geweigerd, budget, te veel en onbekend zijn getest. Ontbrekende key, onbereikbaar en model niet beschikbaar niet (`OV-01`, `OV-13`) |
| **SC-08** | Geen modelverkeer naar de cloud van OpenWork | Smoketest: 0 verzoeken | Bewezen voor de app, de server en engine v1. Wat engine v2 zelf ophaalt, ziet de smoketest niet |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Een key met spaties of een regeleinde eromheen | Die vallen weg. Witruimte ín de key geeft `invalid_key` |
| **RG-02** | Een geldige key zonder modellen | Wordt gekoppeld. "This Bonzai Key does not offer any models yet"; het invoervak is niet geblokkeerd |
| **RG-03** | Twee projecten met dezelfde key | LiteLLM wordt één keer gevraagd; beide tonen dezelfde modellen |
| **RG-04** | Twee keys bieden hetzelfde model met andere effort-standen | De standen van de laatst gelezen key gelden voor beide |
| **RG-05** | In `workspace` koppelt iets de key van de persoon | Dat lukt en wordt bewaard, maar niets gebruikt hem. De app biedt het niet aan |
| **RG-06** | LiteLLM antwoordt bij het koppelen met 429 of 500 | "not reachable", hoewel LiteLLM wel antwoordde (`BG-08`) |
| **RG-07** | In `workspace` lukt het koppelen aan het eerste project wel en aan My agent niet | De fout staat onder het veld; de volgende poging koppelt beide opnieuw |
| **RG-08** | In `user` slaagt de key maar mislukt daarna het maken van het project | De key blijft gekoppeld; het keyveld verdwijnt en de volgende poging maakt alleen het project. Dit geldt voor de allereerste start. Bestaan My agent en een project al, dan is het scherm op dat moment al weg en ziet de gebruiker de fout niet (uit de code afgeleid, **[NIET GEMETEN]**) |
| **RG-09** | De server kan na het bewaren de engineconfig niet schrijven | De app krijgt een algemene fout, terwijl de key al bewaard is |
| **RG-10** | De gebruiker ontkoppelt tijdens een beurt | Het lopende verzoek gaat door; het volgende wordt geweigerd |
| **RG-11** | Een sessie waarvan het thuis later toch te lezen is | Het volgende verzoek zoekt opnieuw en krijgt de juiste key |
| **RG-12** | Een kapot keybestand | Telt als geen keys, zonder melding. De eerste nieuwe key overschrijft het bestand |
| **RG-13** | Op Linux verdwijnt de sleutelhanger tussen twee starts | Het bewaarde bestand wordt niet gelezen; de app vraagt de key opnieuw en houdt hem in het geheugen |
| **RG-14** | Een project wordt verwijderd en later op hetzelfde pad opnieuw gemaakt | Het krijgt de oude key terug (`BG-06`). Is er intussen een leesronde of herstart geweest, dan heeft het geen modellen tot "Check again", een koppeling of een herstart (uit de code afgeleid) |
| **RG-15** | In `workspace` zonder open project en zonder enige key | De pil zegt "This project does not have one yet", hoewel er geen project open is |
| **RG-16** | Een wijziging bij alleen-lezen vanuit Settings | "Replace" en "Disconnect" staan niet uit; pas de handeling mislukt met "This computer is read-only." |
| **RG-17** | `BONZAIWORK_LITELLM_BASE_URL` is geen adres | De build stopt met de fout van de adreslezer, niet met een eigen zin |
| **RG-18** | Een mislukte beurt in `user` door een geweigerde key | De knop gaat naar "Access" van het project, en vandaar is het nog één klik naar de app-instellingen |
| **RG-19** | De status is nog niet geladen | Projectformulieren tonen geen keyveld; de pil is grijs |
| **RG-20** | De fout van een mislukte sessie wordt bewaard voor "For you" | De oorzaak en de ruwe tekst staan op dit apparaat, in de opslag van de app. De server haalde keys er toen al uit |
| **RG-21** | Een opname gebruiken in een sessie van een project zonder key | "This project cannot start sessions yet: enter a Bonzai Key in Settings → Access" |
| **RG-22** | De server is na 30 seconden nog niet klaar met starten terwijl de app op de stand of een key wacht | De app wacht zelf ook 30 seconden en begint eerder te tellen. Ze geeft dan meestal op vóór het antwoord `starting` komt, en zegt "The local server is not reachable. Check that Bonzai is still running." Alleen "Check again" wacht lang genoeg (60 seconden). Uit de code afgeleid, **[NIET GEMETEN]** |
| **RG-23** | De server zelf is alleen-lezen gestart | Hij schrijft ook de provider niet naar de engine. De engine heeft dan geen provider, of een met het lokale token van een vorige start, dus een beurt mislukt. De app meldt deze stand niet: ze ziet alleen of haar eigen venster een host-token heeft (uit de code afgeleid, **[NIET GEMETEN]**) |
| **RG-24** | LiteLLM breekt een antwoord halverwege af | De stroom naar de engine breekt ook af. De server vertaalt en logt dat niet, want de status is dan al verstuurd. Wat de gebruiker ziet, hangt af van de engine **[NIET GEMETEN]** |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Engine v1 draait nog mee. Of die een andere provider toelaat, is niet nagelopen | De app gebruikt v1 niet, maar een programma met het token van de eigenaar kan hem aanroepen | Gezien (`alleen-engine-v2`). **[OPEN]** (`OV-02`) |
| **BG-02** | Verzoeken van de server aan LiteLLM hebben geen tijdgrens | Een LiteLLM die verbindt maar niet antwoordt, houdt de start van de engine op; verzoeken over keys geven na 30 seconden `starting` | Uit de code afgeleid, niet gemeten. `OV-03` |
| **BG-03** | De modellijst herstelt niet vanzelf | Was LiteLLM bij de start onbereikbaar, dan heeft een project geen modellen tot "Check again", een nieuwe key of een herstart | `OV-03` |
| **BG-04** | Een ingetrokken key blijft "Connected" heten, en de pil blijft groen | De gebruiker merkt het pas bij een beurt | Bewust niet meer beweren dan bekend (`P4`). `OV-04` |
| **BG-05** | Het lokale token staat leesbaar in de config van de engine | Een programma van dezelfde gebruiker, ook de AI via de shell, kan via de lokale route modellen gebruiken op kosten van de key. De lokale route geeft de key zelf niet terug. Of zo'n programma hem uit de sleutelhanger kan halen, is **[NIET GEMETEN]**; zie ook `BG-12` | Volgt uit het ontwerp |
| **BG-06** | De key van een verwijderd project blijft versleuteld staan | Een project op hetzelfde pad krijgt hem terug; opruimen kan niet in de app | Gevonden bij het lezen van de code. `OV-06` |
| **BG-07** | Een key die niet meer te ontsleutelen is, geeft geen melding | De app vraagt gewoon weer om een key, zonder reden | Gevonden bij het lezen van de code |
| **BG-08** | Elke fout behalve 401 en 403 heet bij het koppelen "onbereikbaar" | De gebruiker zoekt bij zijn verbinding, terwijl LiteLLM het druk heeft of stuk is | Gevonden bij het lezen van de code |
| **BG-09** | "Increase budget" opent een plek waar het budget niet te verhogen is, en noemt niet wie het wel kan | Een klik zonder resultaat | Gevonden bij het lezen van de code |
| **BG-10** | De bevestiging bij ontkoppelen zegt "in this project", ook in `user` | De gebruiker onderschat dat alle projecten stoppen | Fout in de tekst |
| **BG-11** | Dezelfde foutcode heeft in een projectformulier en in Settings een andere zin | Twee woorden voor één zaak, tegen `C2` | Reden niet vastgelegd |
| **BG-12** | Een omgevingsvariabele kan het ingebakken adres en de keystand overschrijven, ook in de verpakte app | Wie de omgeving van de app beheerst, kan de bewaarde key naar een ander adres laten sturen | Bedoeld voor development. **[OPEN]** (`OV-07`) |
| **BG-13** | De demo bewaart een getypte key leesbaar in de opslag van de browser | Een echte key hoort niet in de demo | Bekend |
| **BG-14** | De eigen foutcode van LiteLLM gaat verloren; de app herkent een budgetfout aan het woord `budget` | Verandert LiteLLM zijn tekst, dan ziet de gebruiker een andere oorzaak | Gevonden bij het lezen van de code |
| **BG-15** | Het item in de sleutelhanger en de map met gegevens worden gedeeld met OpenWork | Losmaken betekent dat iedereen zijn key opnieuw invoert | Bewust (`naam-pas-na-ready`, voorlopig) |
| **BG-16** | Na een weigering is het keyveld leeg | De gebruiker plakt de key opnieuw, ook bij één verkeerd teken | Gevolg van FR-069. De app wil de cursor terugzetten terwijl het veld nog uitstaat; of dat lukt, is **[NIET GEMETEN]** |
| **BG-17** | De knop om tekens te tonen zegt ook "Show Bonzai Key" bij het veld voor omgevingsvariabelen | Verkeerde naam voor schermlezers | Fout in de tekst; het veld wordt gedeeld |
| **BG-18** | Een ontwikkelaar die zelf `OPENCODE_CLAUDE_PATH` zet, laat Claude Code weer starten | Alleen de regel van de engine houdt een beurt dan nog tegen | Gelaten (`claude-agent-niet-weigeren`) |
| **BG-19** | De tooltip bij een project zonder key op "New session" zegt ook in `workspace` "No Bonzai Key connected. Connect one in Settings › Access." | De gebruiker zoekt in de instellingen van de app, waar in die stand alleen de lijst van projecten staat; via die lijst komt hij alsnog bij het project | Fout in de tekst |
| **BG-20** | Het host-token staat in een bestand dat elk programma van dezelfde gebruiker kan lezen | Zo'n programma, ook de AI via de shell, kan een key koppelen, vervangen of ontkoppelen. FR-042 is een vangrail, geen slot | Bekend, niet opgelost ([`alleen-de-gebruiker-geeft-akkoord`](../../kennisbank/knowledge/besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md), G63) |
| **BG-21** | Het pad dat Claude Code tegenhoudt (FR-009) begint met `/`. Op Windows wordt dat `<schijf>:\nonexistent\…`, een map in de schijfroot die een gebruiker zonder beheerdersrechten kan aanmaken | De engine start dan het programma dat op dat pad staat, buiten LiteLLM om. Alleen de regel van de engine houdt een beurt met `claude-agent` nog tegen (FR-010) | Geen rechtenverhoging: het gebeurt met de eigen rechten van de gebruiker (`W24` in [windows](../../windows.md)). **[NIET GEMETEN]** |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | De referentie: de eerste start vraagt adres en key | Alleen de key (`O3`, code) |
| K2 | De referentie: keys via het berichtenkanaal van de desktop-app | Een opslag in hetzelfde proces als de server (FR-051) |
| K3 | De referentie: `enabled_providers` en `model` in de engineconfig | Een lijst in de server plus regels in de engine; geen model in de config |
| K4 | Referentie en README noemen de keystand (`O1`) nog als te beslissen | Genomen op 18 december 2026: beide standen blijven |
| K5 | Frontend-contract §5.1: in `workspace` heeft de eerste start geen keystap | Eén scherm met naam en key, in beide standen (US-1) |
| K6 | `ui-v3.md`: de pil is groen als de verbinding er is, met een stand voor een onbereikbare gateway | De pil kent alleen de key (FR-092) |
| K7 | `ontbrekende-server-routes.md`: een route `GET /bonzaiwork/gateway/health`, en een oudere tooltip | Niet gebouwd; de tooltip is "Bonzai Key connected" |
| K8 | Frontend-contract §7.3 beschrijft een route voor verbruik | Bestaat niet; de rij staat op slot (FR-096) |
| K9 | `ui-ux-overhaul.md`: de budgetknop opent de keyrij of noemt wie het budget kan verhogen | Ze opent de groep "Access" en noemt niemand (`BG-09`) |
| K10 | De README noemt de routes voor de key zonder die om modellen opnieuw te lezen | Die route bestaat; "Check again" gebruikt haar |
| K11 | De README laat ontwikkelaars een bundel laden met alleen dit onderdeel | De app laadt de gecombineerde bundel; met de instructie uit de README ontbreken andere onderdelen |
| K12 | `geen-modelcatalogus`: engine v2 leest alleen `OPENCODE_MODELS_URL` | Hij krijgt ook het pad van Claude Code mee (FR-009) |
| K13 | `O1`: een andere keystand stopt de build | Klopt voor de build. Staat er toch iets anders in `build-config.json` van een verpakte app, dan leest de desktop-app dat als `user`. Een foute waarde uit de omgeving, die wint (`BG-12`), wordt niet `user`: dan start de lokale server niet (FR-100; uit de code afgeleid) |
| K14 | README, "Verificatie": aantallen tests | Verouderd; de tests zelf zijn de bron |
| K15 | Oudere documenten en opmerkingen in de code zeggen "toegangscode", "Toegang", "Ontkoppelen" | De app is Engels: "Bonzai Key", "Access", "Disconnect" (`V3-2`) |

## 14. Open vragen

- **OV-01** Komt een ontbrekende key bij de gebruiker aan als "This project has no Bonzai Key yet"? De app zoekt naar
  `key_missing` of `no key`, en dat staat alleen in de code van de fout, niet in de tekst ("No LiteLLM key is linked to this
  workspace…"). Geeft de engine die code niet door, dan leest de app de status 401 als een geweigerde key. Ook een fout
  lokaal token zou zo gelezen worden. **[NIET GEMETEN]**
- **OV-02** Moet engine v1 uit, of moet bewezen worden dat hij geen andere provider toelaat (`BG-01`)?
- **OV-03** Komt er een tijdgrens op verzoeken naar LiteLLM en een automatische nieuwe poging voor de modellijst (`BG-02`,
  `BG-03`)?
- **OV-04** Komt er een controle van de verbinding en de key voor de pil (`BG-04`, K7)?
- **OV-05** Moet ontkoppelen in `user` alleen om een nieuwe key vragen? Nu vraagt het eerste scherm ook een nieuwe
  projectnaam en maakt het een extra project, en is een fout bij dat maken niet te zien (`RG-08`; uit de code afgeleid, niet
  getest).
- **OV-06** Moet het verwijderen van een project ook zijn key weghalen (`BG-06`)?
- **OV-07** Mag de omgeving in een verpakte app het adres van LiteLLM overschrijven (`BG-12`)?
- **OV-08** Mag een virtual key in LiteLLM zijn eigen verbruik lezen? Zonder dat kan "Usage" niet in de echte app (K8).
- **OV-09** Er is een tweede vorm van de lokale route, met het project in het adres
  (`/bonzaiwork/litellm/ws/<project>/v1/…`). Ze werkt en vraagt ook het lokale token, maar niets gebruikt haar. Weghalen?
- **OV-10** Als de app een eigen identiteit krijgt (`O4`), moet iedereen zijn key één keer opnieuw invoeren. Wanneer, en hoe
  vertelt de app dat (`BG-15`)?
- **OV-11** Wat moet de app zeggen als een bewaarde key niet meer te lezen is (`BG-07`)?
- **OV-12** Welke zin geldt per fout bij het koppelen, en moeten "this project" en "Increase budget" anders (`BG-09`, `BG-10`,
  `BG-11`)?
- **OV-13** Met welke status en tekst weigert de echte LiteLLM een model dat niet bij de key hoort, en ziet de gebruiker dan de
  juiste oorzaak? Bij 401 of 403 zegt de app nu dat de key geweigerd is (US-8, FR-057). **[NIET GEMETEN]**

## Bijlage A. Herkomst: besluiten per eis

Besluitbestanden in `docs/bonzaiwork/kennisbank/knowledge/besluiten/`.

| Besluit | Id | Eisen |
|---|---|---|
| [`platform/litellm-enige-provider`](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) | E4 | FR-001 tot en met FR-006, FR-012 |
| [`platform/keys-keychain-proxy`](../../kennisbank/knowledge/besluiten/platform/keys-keychain-proxy.md) | E5 | FR-013, FR-018, FR-034, FR-037, FR-047, FR-049, FR-051, FR-053, FR-054 |
| [`platform/key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | O1 | FR-028 tot en met FR-030, FR-055 tot en met FR-057, FR-067, FR-074, FR-078, US-1; K4, K13 |
| [`platform/litellm-url-ingebakken`](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) | O3 | FR-064, US-1, US-9; K1 |
| [`platform/geen-modelcatalogus`](../../kennisbank/knowledge/besluiten/platform/geen-modelcatalogus.md) | E6 | FR-007, FR-008; K12 |
| [`platform/claude-agent-niet-weigeren`](../../kennisbank/knowledge/besluiten/platform/claude-agent-niet-weigeren.md) | – | FR-009, FR-010, BG-18, BG-21 |
| [`platform/alleen-engine-v2`](../../kennisbank/knowledge/besluiten/platform/alleen-engine-v2.md) | – | FR-011, BG-01 |
| [`platform/naam-pas-na-ready`](../../kennisbank/knowledge/besluiten/platform/naam-pas-na-ready.md) (voorlopig) | – | FR-052, BG-15 |
| [`platform/transcriptie-via-litellm`](../../kennisbank/knowledge/besluiten/platform/transcriptie-via-litellm.md) | O2 | FR-017 |
| [`platform/live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | FR-096 |
| [`functies/effort-standen-uit-litellm`](../../kennisbank/knowledge/besluiten/functies/effort-standen-uit-litellm.md) | – | FR-059 |
| [`functies/voorkeursmodellen`](../../kennisbank/knowledge/besluiten/functies/voorkeursmodellen.md) | M1 | FR-055, FR-080, FR-086 |
| [`functies/fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-082 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-083; K15 |
| [`breinen/chat-draait-in-de-root-van-my-agent`](../../kennisbank/knowledge/besluiten/breinen/chat-draait-in-de-root-van-my-agent.md) (voorlopig) | – | FR-025, US-3 |
| [`breinen/alleen-de-gebruiker-geeft-akkoord`](../../kennisbank/knowledge/besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md) | G63 | BG-20 |
| [`ui-v3.md`](../../ui-v3.md) | V3-15 | FR-094 |

De overige eisen komen alleen uit de code, haar opmerkingen of haar tests.

**Vervangen, alleen als achtergrond:** [`functies/woorden-in-de-app`](../../kennisbank/knowledge/besluiten/functies/woorden-in-de-app.md)
(P47): "toegangscode" als woord voor de key.
