# Modellen kiezen: specificatie

Welke modellen een project heeft, hoe de gebruiker er een kiest (Auto, sterren en effort) en op welk model een sessie of
een achtergrondrun start, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`, zonder releaseschakelaar. Alle modellen van de key, sterren, Auto op Executor en de effort-knop kwamen erbij op 18 december 2026. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [README](../../README.md) (besluit M1), [ui-v3](../../ui-v3.md) (besluit V3-8), [plan voorkeursmodellen](../../plan-voorkeursmodellen.md) (vervangen), [frontend-contract](../../frontend-contract.md), [de LiteLLM-laag](../../kennisbank/knowledge/architectuur/litellm-laag.md), [ModelPicker in het ontwerpsysteem](../../design-system/components/ModelPicker/README.md) |
| **Besluiten** | [`kennisbank/knowledge/besluiten/functies/`](../../kennisbank/knowledge/besluiten/functies/), enkele in `platform/` (bijlage A) |
| **Grenst aan** | [litellm-en-keys](../litellm-en-keys/spec.md): LiteLLM als enige weg naar een model, de Bonzai Key, de foutmeldingen daarover. [chat](../chat/spec.md) en [sessies](../sessies/spec.md): de rest van het sessiescherm, de wachtrij, kopieën. [routines](../routines/spec.md), [dromen](../dromen/spec.md) en [agent-rondes](../agent-rondes/spec.md): wat er op de achtergrond draait. [instellingen](../instellingen/spec.md): de schermen om de modelrijen heen. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): het bestand met bouwinstellingen. [voor-jou](../voor-jou/spec.md): de kaart van een mislukte sessie. [teamkennis](../teamkennis/spec.md): het deelcommando. [projecten](../projecten/spec.md): een project maken, dat het startmodel als standaardmodel krijgt. [onboarding](../onboarding/spec.md): de eerste start, waarna de overgang naar Auto het standaardmodel zet. [opnames](../opnames/spec.md): een sessie over een opname, die op het startmodel begint, en transcriptie. |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en noemt ze het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Search models"). Namen van
  modellen in LiteLLM, variabelen, adressen en sleutels in de opslag staan in codeopmaak.
- Nummers: `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `OV` open vraag, `K` tegenspraak tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt: een besluit (`M1`, `V3-8`, `O1`, `T11`), een besluitbestand uit de
  kennisbank (`effort-standen-uit-litellm`), of `code` als alleen de code het zegt. Bij `code` is geen besluit gevonden.
  Nummers als M1 en O1 komen uit de README, V3-8 uit `ui-v3.md`, T11 uit `persoonlijke-agent-plan.md`.
- Merktekens: **[DEMO]** werkt alleen in de demo, **[OP SLOT]** zichtbaar maar uitgeschakeld, **[VLAG UIT]** gebouwd, maar
  achter een schakelaar die standaard uit staat, **[OPEN]** de eigenaar moet nog beslissen, **[NIET GEMETEN]** niet getest met het echte systeem of op dat platform. Zonder teken: gebouwd en werkt
  in de echte app. De eisen staan per groep bij elkaar; een nummer dat later is toegevoegd (vanaf FR-096) staat in zijn groep
  en dus niet op volgorde. "Afgeleid" betekent: uit de code gelezen, niet uitgevoerd en niet door een test bewezen.

## 1. In het kort

Alle modellen in BonzaiWork komen uit LiteLLM. Welke dat zijn, bepaalt de Bonzai Key: een project heeft alle modellen die
zijn key biedt, en kan die lijst niet zelf beperken.

De gebruiker kiest een model met een pil in het invoervak. Standaard staat daar "Auto · Executor". Auto is geen
automaat die per vraag een model kiest: het zijn vier modellen in LiteLLM, van snel naar slim, en een schuif waarmee de
gebruiker er een aanwijst: Executor, Analyst, Explorer of Architect. Achter één klik ("Models") staan de andere modellen
van de key, met een zoekveld en sterren om favorieten bovenaan te zetten. Kiest hij zo'n model, dan wordt dezelfde schuif
de effort-knop: hoe lang het model nadenkt, met precies de standen die LiteLLM voor dat model geeft.

Elk project heeft een standaardmodel. Nieuwe sessies starten erop, en routines op "Default model" ook. In een sessie geldt
een andere keuze vanaf het volgende bericht en blijft die voor die sessie bewaard. Dromen en de rondes van de agent
starten op een vast klein model, `gpt-6-luna`, dat de gebruiker kan veranderen.

Biedt de key de vier modellen van Auto niet allemaal, dan staat Auto grijs in de lijst met de reden, en start een sessie op
een gewoon model.

## 2. Waarom

**Kiezen zonder modellen te kennen.** De gebruikers zijn niet technisch. "Sneller" of "slimmer" zegt hun meer dan een
lijst modelnamen (afgeleid uit het ontwerp). Daarom is Auto de standaard, met vier plekken op een schuif en één zin per
plek, en staan de andere modellen achter één klik, nooit in de balk zelf (`V3-8`, regel van ModelPicker in het
ontwerpsysteem). De engine kiest zelf geen model; daarom zijn de vier plekken vier echte modellen in LiteLLM, die de
beheerder inricht (`modellen-auto`).

**De key bepaalt, het project niet.** Tot 18 december 2026 startte een nieuw project met alleen de vijf voorkeursmodellen
van de build en koos elk project zelf welke modellen van zijn key het mocht gebruiken. Daardoor zag een project de vier
Bonzai-modellen niet en kreeg het geen Auto. Nu heeft elk project alle modellen van zijn key; de oude lijsten zijn gewist,
omdat gegevens die niets doen weg horen (`M1`, `voorkeursmodellen`).

**Sterren in plaats van vinkjes.** Een ster zet een model bovenaan en haalt niets weg. De eigenaar wilde één lijst voor alle
projecten, niet een per project (`voorkeursmodellen`). De voorkeursmodellen van de build, die vroeger bepaalden waarmee een
nieuw project begon, zijn nu de eerste sterren.

**De standen komen van de bron.** Modellen verschillen in hoe ze nadenken, en dat verandert per versie. Een eigen tabel in
de app loopt achter op LiteLLM. Laat je de engine raden, dan verzint die standen, ook voor een model dat ze niet heeft.
LiteLLM geeft de standen per model en vertaalt ze per aanbieder, dus daar komen ze vandaan. Ontbreekt er een, dan vult de
beheerder hem in LiteLLM aan, niet in de code (`effort-standen-uit-litellm`).

**Achtergrondwerk volgt een duidelijke regel.** Een routine volgt het standaardmodel van haar project, ook als dat later
verandert. Dromen en de rondes van de agent starten op `gpt-6-luna` en volgen het project niet (`M1`, `T11`), tenzij de
gebruiker ze op Routines op "Default model" zet (FR-119). Waarom precies dat model, is niet vastgelegd.

Daaruit volgen vier beloftes:

1. Een model dat de app te kiezen geeft, biedt de key van dat project volgens de laatst gelezen lijst.
2. De effort-knop toont wat LiteLLM geeft, niet meer en niet minder.
3. Versturen in een sessie wisselt nooit stil van model als het model van de sessie weg is. De uitzondering is "Retry" op Voor
   jou: die gaat dan op het startmodel van het project, zonder te zeggen welk (FR-105).
4. Een nieuwe sessie heeft een passend model zonder dat de gebruiker iets instelt, zolang de key een bruikbaar model biedt.

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Model | "Model", "Models" | `Model`, model-id | Een model dat LiteLLM onder een vaste naam (id) aanbiedt. LiteLLM geeft geen aparte weergavenaam door, dus de app toont het id, behalve bij Auto. |
| Auto | "Auto" | `BONZAI_STEPS` | Vier modellen samen: `bonzai-executor`, `bonzai-analyst`, `bonzai-explorer`, `bonzai-architect`. Geen eigen model en geen automatische keuze. |
| Stand van Auto | "Executor", "Analyst", "Explorer", "Architect" | step | Een van de vier modellen, als plek op de schuif. |
| Effort | "Effort level" | `effort`, `variant`, `reasoning_effort`; oudere teksten: denkkracht | Hoe lang een model nadenkt voor het antwoordt. |
| Effort-stand | "Off" … "Max" | `ReasoningEffort`, level | Een van zeven bekende standen; een model kent er een deel van, of geen. |
| Effort-knop | "Effort level" | dial | De schuif met de standen van het gekozen model. |
| Beginstand | – | `startEffort` | De stand waarop een model begint als de gebruiker er geen koos. |
| Modelkeuze | – | `ModelChoice` | Een model met een effort-stand, of zonder. |
| Modelkiezer | "Models" | `ModelPicker` | De pil met het venster eronder. |
| Ster | "Starred" | `starred` | Markering waarmee een model bovenaan staat, op dit apparaat. |
| Voorkeursmodellen | – | `preferredModels`, `PREFERRED_MODEL_IDS` | De lijst van de build die als eerste sterren dient. |
| Standaardmodel van een project | "Default model" | `defaultModel` van een project, `workspaceDefaultModel` | De modelkeuze die bij een project bewaard is. |
| Startmodel | – | `startModel` | Het model waarop een nieuwe sessie werkelijk begint, volgens de volgorde in FR-048. |
| Standaardmodel van de build | – | `BONZAIWORK_DEFAULT_MODEL`, `defaultModel` in de status | De keus van de build als er geen projectkeuze en geen volledig Auto is. |
| Rondes | "Rounds" | – | De drie vaste runs van de agent op Voor jou ([agent-rondes](../agent-rondes/spec.md)). |

Drie woorden betekenen meer dan één ding:

- **Standaardmodel** is van een project of van de build. De app toont alleen dat van het project. "Default model" bij een
  routine is het standaardmodel van het project, geen vast model.
- **Stand** is een plek op de schuif van Auto (een ander model) of een effort-stand (hetzelfde model, langer nadenken).
- **Auto** doet denken aan automatisch kiezen. Dat gebeurt niet: de gebruiker kiest de plek.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een gebruiker die geen modellen kent, kan beginnen zonder te kiezen, en kan kiezen tussen sneller en slimmer
  (`V3-8`).
- **D-2** Elk project heeft alle modellen van zijn key, en niet meer dan dat (`M1`, `O1`).
- **D-3** De effort-knop toont precies de standen die LiteLLM voor een model geeft (`effort-standen-uit-litellm`).
- **D-4** Wat iemand vaak gebruikt, staat bovenaan, in elk project hetzelfde (`M1`).
- **D-5** Een sessie, een kopie en het standaardmodel van een project gebruiken dezelfde kiezer, dezelfde namen en dezelfde
  regels (`V3-8`).
- **D-6** Een routine op "Default model" volgt haar project (`M1`).

**Bewust niet gebouwd**

- **Een model dat vanzelf per vraag gekozen wordt.** De engine kiest niet; Auto is een schuif over vier modellen
  (`modellen-auto`).
- **Modellen beperken per project.** Bestond tot 18 december 2026; vervallen omdat een project daardoor geen Auto kreeg. De
  lijsten laten staan en negeren is ook niet gekozen (`voorkeursmodellen`).
- **Sterren per project.** De eigenaar wil één lijst voor alle projecten (`voorkeursmodellen`).
- **Een eigen tabel met effort-standen per model**, en standen die de engine afleidt (`effort-standen-uit-litellm`).
- **Een effort-stand bij de vier modellen van Auto.** Daar kiest de schuif het model (`effort-standen-uit-litellm`).
- **Modellen toevoegen of beheren in de app.** De beheerder doet dat in LiteLLM; de app maakt ook de vier van Auto niet aan
  (`modellen-auto`).
- **Een modelcatalogus van buiten.** Geen verkeer naar de cloud van OpenWork (`geen-modelcatalogus`; zie
  [litellm-en-keys](../litellm-en-keys/spec.md)).
- **Een model kiezen bij "New project".** Een nieuw project krijgt vanzelf het startmodel (`voorkeursmodellen`;
  FR-075, en FR-110 voor de eerste start).

Ook niet gebouwd, zonder dat er een besluit over gevonden is: periodiek verversen van de modellijst, een effort-stand bij een
routine, en sterren die met de gebruiker meegaan naar een ander apparaat.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Kiest een model en een stand, zet sterren, kiest het standaardmodel van een project en het model van routines, dromen en rondes |
| Beheerder van LiteLLM | Bepaalt welke modellen een key biedt, maakt de vier modellen van Auto aan, vult ontbrekende effort-standen aan. Doet dat buiten BonzaiWork |
| Bouwer van een build | Legt het standaardmodel en de voorkeursmodellen van de build vast |
| De server | Leest per key de modellen en standen uit LiteLLM, bewaart het standaardmodel van een project, kiest het model van een run |
| De engine | Voert de sessie uit op het model en de stand die de app of de server meegeeft, en bewaart die bij de sessie |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. Met P1 kan een gebruiker een sessie op een passend model starten en van model wisselen.

### US-1 Beginnen zonder een model te kiezen (P1)

Een gebruiker typt een vraag en verstuurt haar. Het model staat al goed.

**Waarom P1.** Zonder model gaat er geen bericht weg, en de meeste gebruikers willen niet kiezen.
**Los te toetsen.** `apps/bonzaiwork/src/backend/models.test.ts` (startvolgorde) en `first-message.test.ts` (sessie maken);
in de demo: open "New session" en kijk naar de pil.

1. **Gegeven** een key met alle vier de modellen van Auto en een project zonder eigen standaardmodel, **wanneer** de
   gebruiker "New session" opent, **dan** staat er "Auto · Executor" op de pil en start de sessie op `bonzai-executor`.
2. **Gegeven** een project met een standaardmodel dat de key biedt, **dan** start een nieuwe sessie daarop, met de bewaarde
   effort-stand.
3. **Gegeven** een standaardmodel dat de key niet meer biedt, **dan** start een nieuwe sessie op Auto · Executor. Het
   bewaarde standaardmodel verandert niet.
4. **Gegeven** een key die niet alle vier de modellen van Auto biedt en een project zonder bruikbaar standaardmodel, **dan**
   start een nieuwe sessie op het standaardmodel van de build, en anders op het eerste model van de lijst.
5. **Gegeven** Voor jou, "New session" of de pagina van een project, **wanneer** de gebruiker vóór het versturen een ander
   model kiest, **dan** start de sessie daarop. Kiest hij daarna een ander project, dan toont de pil het startmodel van dat
   project: de keuze hoort bij het project waarin hij haar maakte. Gaat hij terug zonder tussendoor iets te kiezen, dan geldt
   ze weer.
6. **Gegeven** een key zonder modellen, **dan** staat er geen pil en gaat versturen niet. De tekst blijft in het veld staan.
7. **Gegeven** dat het maken van de sessie mislukt, **dan** ziet de gebruiker een melding en blijft zijn tekst staan.
8. **Gegeven** dat de sessie gemaakt is maar het eerste bericht niet weggaat, **dan** opent de sessie, staat de tekst in het
   invoervak klaar en staat er "Your message was not sent. <reden>" met "Resend". Die knop stuurt dezelfde invoer opnieuw op
   hetzelfde model (zie [chat](../chat/spec.md)).

### US-2 Kiezen tussen sneller en slimmer met Auto (P1)

De gebruiker schuift naar een krachtiger model voor een moeilijke vraag, zonder modelnamen te kennen.

**Waarom P1.** Dit is de standaardmanier van kiezen.
**Los te toetsen.** `apps/bonzaiwork/src/features/chat/model-picker.test.tsx`, eerste en derde test.

1. **Gegeven** een sessie op Auto, **wanneer** de gebruiker op de pil klikt, **dan** opent een venster met "Auto", de naam
   van de stand, een zin daarover en een schuif met vier plekken tussen "Faster" en "Smarter".
2. **Wanneer** hij de schuif naar de derde plek zet, **dan** staat er "Auto · Explorer" op de pil, verandert de zin mee, en
   gaat het volgende bericht naar `bonzai-explorer`.
3. **Gegeven** dat hij een gewoon model koos, **wanneer** hij in de lijst weer "Auto" kiest, **dan** komt hij terug op de
   stand waarheen hij de schuif van Auto in deze kiezer het laatst verschoof. Verschoof hij niet, dan op de stand die Auto had
   toen de kiezer op het scherm kwam, en anders op Executor.
4. **Gegeven** een key zonder Analyst en Architect, **wanneer** hij de lijst opent, **dan** staat Auto grijs met "Auto needs
   all four of its models. Your Bonzai Key doesn't offer Auto · Analyst and Auto · Architect.", doet een klik erop niets, en
   staan ook Executor en Explorer niet los in de lijst.
5. **Gegeven** een key zonder een van de vier, **dan** staat Auto grijs met "Auto needs its four models, and your Bonzai Key
   doesn't offer them."

### US-3 Een ander model kiezen, met zijn effort (P1)

De gebruiker kiest een bepaald model en hoe lang het nadenkt.

**Waarom P1.** Zonder deze weg is alles buiten Auto onbereikbaar, en een key zonder Auto onbruikbaar.
**Los te toetsen.** `model-picker.test.tsx`, eerste en tweede test; `models.test.ts` (de effort-knop).

1. **Gegeven** het venster op het hoofdscherm, **wanneer** de gebruiker op de kop met "Models" klikt, **dan** opent de lijst
   met Auto bovenaan, daaronder de andere modellen van de key, en de cursor in het zoekveld "Search models".
2. **Wanneer** hij een model met de standen Off tot en met Max kiest, **dan** neemt dat model de kop over, wordt de schuif
   de effort-knop en staat die op "Medium". Het venster blijft open.
3. **Wanneer** hij de effort-knop naar "High" schuift, **dan** toont de pil de modelnaam met "· High" en gaat de stand mee
   met het volgende bericht.
4. **Gegeven** een model met minder dan twee standen, **dan** staat er in plaats van de knop "This model has no effort
   levels to choose from."
5. **Wanneer** hij zoekt op een deel van de naam of het id, **dan** blijven de passende modellen over, zonder Auto en zonder
   kopjes. Past er niets, dan staat er "No models found".
6. **Wanneer** hij het model kiest dat al gekozen was, **dan** blijft zijn effort-stand staan.
7. **Gegeven** een invoervak dat geblokkeerd is, of een sessie met een open toestemming of vraag, **dan** staat de pil uit.
   Werkt de AI nog, dan kan de gebruiker wel van model wisselen.

### US-4 Een sessie houdt haar model (P1)

De gebruiker komt terug in een sessie en werkt verder op het model dat hij daar koos.

**Waarom P1.** Een model dat stil verandert, geeft andere antwoorden en andere kosten.
**Los te toetsen.** `apps/bonzaiwork/src/features/chat/session-model.test.ts`; met de hand: kies een model, sluit de sessie en
open haar opnieuw.

1. **Gegeven** een sessie op Auto · Executor, **wanneer** de gebruiker een ander model kiest, **dan** geldt dat vanaf het
   volgende bericht, ook na een herstart van de app op dit apparaat.
2. **Gegeven** een sessie zonder eigen keuze op dit apparaat, **dan** toont de pil het model en de stand die de engine bij
   de sessie bewaart.
3. **Gegeven** een eigen keuze voor een model dat de key niet meer biedt, **dan** vervalt die keuze en geldt het model van
   de sessie.
4. **Gegeven** een model van de sessie dat de key niet meer biedt, **dan** toont de pil het kale id en verstuurt de app toch
   op dat model. Weigert LiteLLM of de engine het met een herkende fout (een tekst met "model" erin, samen met een 400 of 404
   of met "not found" of "invalid model"; FR-068), dan mislukt de beurt met "This model is not available for this Bonzai Key"
   en "Choose another model". Bij een 401 of 403 staat er de melding over een geweigerde key (FR-108). De app wisselt niet
   zelf van model.
5. **Gegeven** een bewaarde stand die het model niet meer heeft, **dan** geldt de beginstand van dat model.
6. **Gegeven** een bericht in de wachtrij, **wanneer** de gebruiker daarna van model wisselt, **dan** gaat dat bericht weg op
   het model van dat moment. De wachtrij onthoudt geen model.

### US-5 Het standaardmodel van een project instellen (P2)

De gebruiker wil dat een project altijd op een bepaald model begint.

**Waarom P2.** De app start ook zonder deze keuze goed; ze telt voor wie een vast model of routines gebruikt.
**Los te toetsen.** `apps/bonzaiwork/src/backend/live/models.test.ts`, derde test (bewaren met stand); met de hand in de
projectinstellingen, groep "Agent".

1. **Gegeven** de projectinstellingen, groep "Agent", **dan** staat onder "Model" de rij "Default model" met dezelfde kiezer
   als in een sessie, ook bij My agent.
2. **Gegeven** een project zonder bewaarde keuze, **dan** toont de rij waarop een nieuwe sessie nu zou starten.
3. **Wanneer** de gebruiker een model of stand kiest, **dan** is die meteen bewaard. Nieuwe sessies en routines op "Default
   model" starten erop; bestaande sessies veranderen niet.
4. **Gegeven** dat bewaren mislukt, **dan** staat er een foutmelding en springt de kiezer terug naar de bewaarde stand.
5. **Gegeven** een alleen-lezen apparaat, **dan** staat de kiezer uit. **[OP SLOT]**
6. **Gegeven** geen modellen, **dan** staat er tekst in plaats van de kiezer: de naam van het bewaarde standaardmodel als
   dat er is, anders "No Bonzai Key" zonder key, of "This Bonzai Key does not offer any models yet" met key.

### US-6 Favorieten bovenaan zetten (P2)

De gebruiker zet een ster bij de modellen die hij vaak gebruikt.

**Waarom P2.** Handig bij een lange lijst; zonder sterren werkt alles.
**Los te toetsen.** `model-picker.test.tsx`, vierde test; met de hand: zet een ster en open de kiezer in een ander project.

1. **Gegeven** een apparaat waar nog nooit een ster gezet of weggehaald is, **dan** staan de voorkeursmodellen van de build
   die de key biedt onder "Starred" en de rest onder "All models".
2. **Wanneer** de gebruiker bij een model op de ster klikt ("Star <name>"), **dan** gaat dat model naar "Starred", in elk
   project op dit apparaat.
3. **Wanneer** hij een ster weghaalt ("Remove the star from <name>"), **dan** staat het model weer tussen de overige modellen.
4. **Gegeven** dat hij alle sterren weghaalde, **dan** blijft de lijst zonder sterren; de voorkeursmodellen komen niet terug.
5. **Gegeven** een andere build met andere voorkeursmodellen, **wanneer** hij al eens een ster zette of weghaalde, **dan**
   verandert zijn lijst niet.

### US-7 Dezelfde vraag op een ander model (P2)

De gebruiker is niet tevreden met een antwoord en wil het van een ander model zien.

**Waarom P2.** Maakt vergelijken veilig, omdat het in een kopie gebeurt.
**Los te toetsen.** Met de hand: kies onder een antwoord "Try another model". Er is geen test voor gevonden.

1. **Gegeven** een beurt die niet meer loopt, ook een mislukte, **wanneer** de gebruiker "Try another model" opent, **dan** ziet hij "Run again with
   another model" met alle modellen behalve dat van de beurt, gesterde eerst, en de modellen van Auto als "Auto · …".
2. **Wanneer** hij er een kiest, **dan** maakt de app een kopie van de sessie tot aan de vraag, stuurt daar dezelfde tekst
   op het gekozen model en zijn beginstand, meldt "Started again in a copy" en opent de kopie. De oude sessie blijft zoals ze
   was.
3. **Gegeven** een vraag met bijlagen, een commando of skills, **dan** gaat alleen de tekst mee, zonder melding (`BG-10`).
4. **Gegeven** een beurt die nog loopt, of een project zonder model dat te kiezen is, **dan** staat de knop er niet.
5. **Gegeven** dat maken of versturen mislukt, **dan** staat er een foutmelding en blijft de gebruiker in de oude sessie.

### US-8 Modellen opnieuw nagaan (P2)

De beheerder heeft een key meer modellen gegeven, en de gebruiker wil ze zien.

**Waarom P2.** De lijst ververst niet vanzelf; dit voorkomt een herstart.
**Los te toetsen.** `packages/bonzaiwork-litellm/test/proxy.test.ts` (lijst per key); de knop zelf met de hand.

1. **Gegeven** een gekoppelde key, **dan** staat in de groep "Access" de rij "Models" met het aantal ("1 model",
   "12 models") of "This Bonzai Key does not offer any models yet".
2. **Wanneer** de gebruiker op "Check again" klikt, **dan** vraagt de server LiteLLM opnieuw om de modellen van alle keys en
   hun standen, verandert het aantal, en meldt de app "Models checked again".
3. **Gegeven** dat LiteLLM niet bereikbaar is, **dan** wordt de lijst leeg en meldt de app toch "Models checked again"
   (`BG-03`, afgeleid).
4. **Gegeven** dat de lokale server niet binnen 60 seconden antwoordt, **dan** staat er een foutmelding en blijft de oude
   lijst staan.

### US-9 Achtergrondwerk op het juiste model (P2)

Een routine, een droom of een ronde draait zonder dat er iemand een model kiest.

**Waarom P2.** Een run op een verkeerd model valt pas later op.
**Los te toetsen.** `packages/bonzaiwork-routines/test/routines.test.ts` ("een routine op het standaardmodel…"),
`packages/bonzaiwork-brains/test/dream.test.ts`, `packages/bonzaiwork-today/test/hooks.test.ts`.

1. **Gegeven** een routine op "Default model", **wanneer** ze draait, **dan** gebruikt de run het standaardmodel dat het
   project op dat moment heeft, met zijn effort-stand.
2. **Gegeven** een routine met een eigen model, **dan** gebruikt de run dat model, zonder effort-stand.
3. **Gegeven** een routine op "Default model" in een project zonder bewaard standaardmodel, **dan** geeft de server geen
   model mee en kiest de engine (`BG-06`).
4. **Gegeven** een routine met een model dat het project niet meer biedt, **wanneer** de gebruiker haar bewerkt, **dan**
   toont "Model" "No longer available" en kan hij een ander kiezen. Slaat hij op zonder te kiezen, dan blijft het verdwenen
   model bewaard, zonder melding.
5. **Wanneer** de gebruiker dromen aanzet, **dan** start de droom op `gpt-6-luna`; een ander model kiest hij op de pagina
   Routines. Dat blijft staan zolang de routine bestaat: zet hij dromen uit en weer aan, of verwijdert hij de routine terwijl
   dromen aan staat, dan begint ze weer op `gpt-6-luna`.
6. **Wanneer** hij "Model for rounds" wijzigt, **dan** geldt dat voor alle drie de rondes van de agent.
7. **Wanneer** hij op de pagina Routines bij een droom of een ronde "Default model" kiest, **dan** draait die op het
   standaardmodel van My agent, met zijn effort-stand (FR-119).

### US-10 Eén keer over naar Auto (P3)

Een project van vóór 18 december 2026 dat op de oude automatische keuze stond, begint voortaan op Auto · Executor. Dezelfde
overgang geeft de projecten van een eerste start hun standaardmodel.

**Waarom P3.** Loopt één keer per project, maar geeft ook elke nieuwe installatie haar standaardmodel (FR-110).
**Los te toetsen.** `apps/bonzaiwork/src/backend/live/models.test.ts`, tweede test.

1. **Gegeven** een project op het model dat de app vroeger zelf koos, of zonder standaardmodel, en een key met de vier van
   Auto, **wanneer** de app de projecten leest, **dan** wordt Auto · Executor het bewaarde standaardmodel.
2. **Gegeven** een project op een ander model, **dan** blijft dat staan.
3. **Gegeven** een project dat al over is, **wanneer** de gebruiker het oude model opnieuw kiest, **dan** blijft zijn keuze.
4. **Gegeven** een key die nog geen modellen biedt, **dan** wacht het project op een volgende keer.
5. **Gegeven** een gebruiker die hetzelfde model met de hand gekozen had, **dan** gaat zijn project ook over. De app kan het
   verschil niet zien en zegt er niets over.
6. **Gegeven** een eerste start, **dan** hebben My agent en het eerste project nog geen standaardmodel, en zet dezelfde
   overgang ze na het koppelen op Auto · Executor als de key de vier biedt (afgeleid).

### US-11 Een build met eigen modellen maken (P3)

De bouwer van een build kiest welke modellen als eerste een ster hebben en welk model de build als standaard noemt.

**Waarom P3.** Zonder instelling werkt een ingebouwde lijst.
**Los te toetsen.** `packages/bonzaiwork-policy/test/policy.test.ts`.

1. **Gegeven** `BONZAIWORK_PREFERRED_MODELS` met namen en komma's, **dan** zijn dat de eerste sterren. Spaties, lege plekken
   en dubbele namen vallen weg.
2. **Gegeven** dat de variabele niet gezet is, **dan** geldt de ingebouwde lijst van vijf. Is ze leeg gezet, dan heeft niets
   een ster.
3. **Gegeven** `BONZAIWORK_DEFAULT_MODEL` met een model dat LiteLLM biedt, **dan** is dat de derde keus van het startmodel.
   Biedt LiteLLM het niet, dan geldt het eerste model van de lijst, zonder fout.

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. De modellen van een project

- **FR-001** Alle modellen komen uit LiteLLM. De server vraagt per key welke modellen die key biedt (`GET /v1/models`) en
  welke effort-standen ze hebben (`GET /model_group/info`) (`litellm-enige-provider`, `effort-standen-uit-litellm`).
- **FR-002** Een project heeft alle modellen van zijn key. Bij één key per gebruiker zijn dat voor elk project dezelfde; bij
  één key per project heeft elk project de lijst van zijn eigen key (`M1`, `O1`). Het systeem filtert niet op soort model
  (code; `BG-17`).
- **FR-003** Een project kan zijn modellen niet beperken (`M1`).
- **FR-004** Lijsten waarmee projecten vroeger hun modellen beperkten, verwijdert de app de eerste keer dat ze de
  projectgegevens op het apparaat leest, omdat gegevens die niets doen weg horen (`voorkeursmodellen`).
- **FR-005** Voor een project dat nog niet bestaat, gelden de modellen van de gebruiker, of bij één key per project die van
  alle gekoppelde keys samen (code).
- **FR-006** De server leest de modellen bij de start, na koppelen, na ontkoppelen en als de gebruiker erom vraagt. Er is
  geen vaste tijd (code; `BG-02`).
- **FR-007** Een key die meer projecten delen, wordt per keer één keer gevraagd (`O1`).
- **FR-008** Lukt het lezen voor één key niet, dan heeft alleen die key geen modellen (code).
- **FR-009** Geeft LiteLLM de standen niet, dan werken de modellen zonder effort-knop en staat er een waarschuwing in het
  logboek, zonder key. Sommige versies van LiteLLM weigeren die vraag aan een key die alleen modellen mag aanroepen
  (`effort-standen-uit-litellm`).
- **FR-010** De lijst staat op volgorde van het id. Elke plek die modellen toont, gebruikt die volgorde, met eventueel de
  gesterde eerst (code).
- **FR-011** Een model heet in de app zoals zijn id in LiteLLM, behalve de vier van Auto (FR-015). LiteLLM geeft geen aparte
  naam door (code).
- **FR-012** De engine krijgt de modellen van alle keys samen, elk met precies zijn effort-standen. Een model zonder standen
  krijgt een uitdrukkelijk lege lijst, omdat de engine er anders zelf standen bij verzint (`effort-standen-uit-litellm`).

### B. Auto

- **FR-013** Auto bestaat uit vier modellen, in deze volgorde: `bonzai-executor`, `bonzai-analyst`, `bonzai-explorer`,
  `bonzai-architect`, van sneller naar slimmer (`V3-8`).
- **FR-014** Een model telt als een van de vier als zijn id gelijk is aan de naam, of eindigt op een schuine streep en de
  naam, zoals `litellm/bonzai-architect` (code).
- **FR-015** De vier heten overal waar de app een modelnaam toont "Auto · Executor", "Auto · Analyst", "Auto · Explorer" en
  "Auto · Architect" (`V3-8`).
- **FR-096** In de kiezer zelf staat "Auto" als naam, met de stand erachter (`V3-8`).
- **FR-097** De rij over dromen (FR-091) en het tekstveld "Model for rounds" (FR-092) zijn de uitzonderingen op FR-015: die tonen
  het id, ook van een model van Auto (code).
- **FR-016** Auto is er alleen als de key alle vier biedt. Ontbreekt er een, dan zijn ook de andere drie niet te kiezen, in
  de kiezer, onder "Try another model", bij een routine en als startmodel (`V3-8`; de reden om de overige drie weg te laten
  is niet vastgelegd).
- **FR-017** Auto begint op Executor, de snelste (`V3-8`).
- **FR-018** Auto kiest nooit zelf een model: de plek op de schuif is het model (`modellen-auto`).
- **FR-019** De vier modellen van Auto hebben geen effort-knop en krijgen geen effort-stand mee, ook als LiteLLM er standen
  voor geeft. Daar kiest de schuif het model (`effort-standen-uit-litellm`).
- **FR-020** Elke stand heeft één zin (`V3-8`, code):

  | Stand | Zin |
  |---|---|
  | Executor | "Fast and light, for quick questions, rewrites and simple tasks." |
  | Analyst | "Strong at analysis, structuring and comparing sources." |
  | Explorer | "Looks further: searches, reads and connects more before it answers." |
  | Architect | "Deep reasoning and planning ahead, for complex decisions." |

### C. Effort

- **FR-021** Het systeem kent zeven effort-standen, van snel naar diep: `none`, `minimal`, `low`, `medium`, `high`, `xhigh`,
  `max`. Een andere waarde van LiteLLM valt weg, een dubbele telt één keer, en de volgorde is altijd deze (code).
- **FR-022** De effort-knop toont precies de bekende standen die LiteLLM voor dat model geeft
  (`effort-standen-uit-litellm`).
- **FR-023** De knop is er bij minstens twee standen. Bij minder valt er niets te kiezen, en gaat er geen stand mee, ook niet
  als het model er precies één heeft (code).
- **FR-024** De beginstand is Medium. Heeft het model die niet, dan de middelste stand, en bij een even aantal de snelste van
  de twee middelste (`ui-v3`, "De effort-knop").
- **FR-025** Een bewaarde stand die het model niet meer heeft, of een model met een knop waarvoor geen stand bewaard is,
  krijgt de beginstand (`ui-v3`).
- **FR-026** Elke stand heeft voor elk model dezelfde naam en zin (`ui-v3`):

  | Stand | Naam | Zin |
  |---|---|---|
  | `none` | "Off" | "Answers right away, without thinking first." |
  | `minimal` | "Minimal" | "Thinks very briefly." |
  | `low` | "Low" | "Thinks briefly. Good for simple tasks." |
  | `medium` | "Medium" | "Balances speed and care." |
  | `high` | "High" | "Thinks longer for harder questions." |
  | `xhigh` | "Extra high" | "Thinks much longer for complex work." |
  | `max` | "Max" | "Thinks the most. The slowest and most thorough." |

- **FR-027** De gekozen stand komt bij LiteLLM aan als `reasoning_effort`. Zonder stand gaat dat veld niet mee
  (`effort-standen-uit-litellm`).

### D. De modelkiezer

- **FR-028** De kiezer is een pil met een blauwe stip, de naam van het model, de stand erachter ("· Executor", "· High") en
  een pijltje. Hij staat in het invoervak van een sessie, op Voor jou, bij "New session", op de pagina van een project en
  bij "Default model" in de projectinstellingen (`V3-8`).
- **FR-029** Zonder gekozen model staat er "Models" op de pil. Biedt de key het gekozen model niet, dan staat er het kale id
  (code).
- **FR-030** De pil is er alleen als het project modellen heeft (code).
- **FR-031** De pil staat uit zolang het invoervak geblokkeerd is of er een toestemming of vraag openstaat. Terwijl de AI
  werkt, blijft ze aan (code).
- **FR-032** Het venster opent onder de pil, en erboven als het daar niet past; nooit ernaast. Past het aan geen van beide
  kanten, dan blijft het binnen het venster van de app en scrolt de lijst. Reden: bij "New session" staat de pil hoog op de
  pagina (commit `a439427e`, `ui-v3`; wijkt af van het ontwerp, K5).
- **FR-033** Het venster opent op het hoofdscherm, en direct op de lijst als er nog geen model gekozen is (code).
- **FR-034** Het hoofdscherm toont naam en stand als knop met "Models" rechts, daaronder de zin over de stand, en daaronder
  de schuif (`V3-8`, code).
- **FR-035** Op Auto heeft de schuif vier plekken, met "Faster" links en "Smarter" rechts. Bij een ander model zijn de
  plekken zijn effort-standen, met de eerste en de laatste stand als uiteinden (`V3-8`).
- **FR-036** Een model met minder dan twee standen toont in plaats van de schuif "This model has no effort levels to choose
  from." (`V3-8`, code)
- **FR-037** Elke verschuiving geldt meteen; er is geen knop om te bevestigen (code).
- **FR-038** De lijst heeft een knop "Back", een zoekveld "Search models" dat meteen de cursor krijgt, Auto met "Bonzai
  models, from faster to smarter", en daaronder de andere modellen. Zonder gekozen model is er geen "Back" (`V3-8`, code).
- **FR-039** De vier modellen van Auto staan nooit los in de lijst: ze zijn alleen via Auto te kiezen (code).
- **FR-040** Biedt de key de vier niet allemaal, dan staat Auto grijs en is het niet te kiezen, met "Auto needs all four of
  its models. Your Bonzai Key doesn't offer <namen>." of, als alle vier ontbreken, "Auto needs its four models, and your
  Bonzai Key doesn't offer them." (`V3-8`).
- **FR-041** Zoeken gaat over naam en id, zonder verschil tussen hoofdletters en kleine letters. Tijdens zoeken zijn Auto en
  de kopjes weg. Spaties aan de randen van de zoektekst tellen niet. Zonder resultaat staat er "No models found" (code).
- **FR-042** Een ander model kiezen zet zijn beginstand; het al gekozen model kiezen houdt de stand. Daarna toont het venster
  het hoofdscherm, met de schuif, en blijft het open (code).
- **FR-043** Auto kiezen zet de stand waarheen de gebruiker de schuif van Auto in deze kiezer het laatst verschoof. Verschoof
  hij niet, dan de stand die Auto had toen de kiezer op het scherm kwam, en anders Executor. Een stand die van buiten komt, zoals
  na een ander project kiezen op Voor jou, telt niet. Ook een klik op "Auto" terwijl Auto al gekozen is, zet die onthouden stand.
  De kiezer onthoudt haar alleen zolang hij op het scherm staat (code).

### E. Sterren

- **FR-044** Sterren staan op het apparaat en gelden voor alle projecten (`M1`).
- **FR-045** Zolang de gebruiker op dit apparaat nooit een ster zette of weghaalde, hebben de voorkeursmodellen van de build
  een ster (`M1`).
- **FR-046** De eerste ster die hij zet of weghaalt, legt de hele lijst vast op dit apparaat. Daarna verandert een andere
  voorkeurslijst niets meer. In de app is er geen weg terug naar de voorkeurslijst (code).
- **FR-047** Gesterde modellen staan bovenaan in elke modelkiezer en onder "Try another model", elk deel op volgorde van de
  modellijst en niet van het zetten. In de kiezer heten de delen "Starred" en "All models"; zonder gesterd model in de lijst
  zijn er geen kopjes. De keuzelijst van een routine houdt geen rekening met sterren (`M1`; de routine: code).

### F. Het model van een nieuwe sessie

- **FR-048** Het startmodel van een project is het eerste dat er is van: het bewaarde standaardmodel als de key het biedt en
  het te kiezen is, met zijn stand; Auto · Executor als de key de vier biedt; het standaardmodel van de build als de key dat
  biedt; het eerste model van de lijst. De laatste twee krijgen hun beginstand (`M1`, code).
- **FR-049** Voor jou, "New session" en de pagina van een project tonen het startmodel op de pil tot de gebruiker iets
  kiest (code).
- **FR-050** Een keuze vóór het versturen geldt alleen voor het project waarin ze gemaakt is. Ze wordt niet bewaard en
  verandert het standaardmodel van het project niet. Het scherm onthoudt één keuze: gaat de gebruiker terug naar dat project
  zonder in een ander project gekozen te hebben, dan geldt ze weer (code).
- **FR-051** De sessie wordt gemaakt met het gekozen model en de gekozen stand, en het eerste bericht gaat op hetzelfde model
  weg (code).
- **FR-052** Andere plekken die een sessie starten, gebruiken het startmodel van het project: het zoekvenster, vaste
  opdrachten zoals bij My agent en bij een taak van het team, een opname, "Start" op Voor jou en Taken, en het opruimen van
  taken (code).
- **FR-053** Is er geen model, dan start er geen sessie (code).
- **FR-098** Het zoekvenster zet de regel om een sessie te starten dan uit, met een slot en "No Bonzai Key" **[OP SLOT]**.
  Die tekst staat er zonder key én met een key zonder model; in het tweede geval klopt ze niet (code).
- **FR-099** Een opname zet haar knop dan uit met de reden "This project has no model yet: choose one in the project settings
  under Agent" (code).
- **FR-100** "Start" en het opruimen van taken melden dan "This project has no Bonzai Key or model yet; connect one to
  start." (code).
- **FR-101** Een vaste opdracht doet dan niets en zegt niets (code; `BG-11`).

### G. Het model van een bestaande sessie

- **FR-054** Een keuze in een sessie geldt vanaf het volgende bericht en blijft voor die sessie bewaard op dit apparaat, ook
  als er nog niets verstuurd is (code).
- **FR-055** Welk model een sessie gebruikt, volgt deze volgorde: de eigen keuze op dit apparaat als de key dat model biedt;
  het model dat de engine bij de sessie bewaart; het startmodel van het project (code).
- **FR-056** Biedt de key het model van de sessie niet meer, dan blijft dat model staan en zegt het versturen wat er mis is.
  Het systeem kiest niet stil een ander model (code).
- **FR-057** Een eigen keuze waarvan het model weg is, telt niet mee maar wordt niet gewist. Komt het model terug, dan geldt
  de keuze weer (code, afgeleid).
- **FR-058** Een keuze uit de tijd vóór de effort-knop, met alleen een model, blijft geldig en krijgt de beginstand. Een
  onleesbare keuze telt als geen keuze (code).
- **FR-059** Een bericht in de wachtrij gaat weg op het model dat op het moment van versturen gekozen is (code).
- **FR-060** Is een model gekozen zonder stand, dan haalt het systeem een eerdere stand van de sessie weg, zodat het nieuwe
  model op zijn eigen instelling draait (code).
- **FR-061** "Session info" toont bij "Model" de naam met de stand, en "—" als er geen is (code).
- **FR-062** "Turn this into a routine" bij een bericht neemt het model van de sessie alleen over als dat een ander is dan het
  startmodel van het project; anders staat de nieuwe routine op "Default model", zodat ze het project volgt. Het gaat om het
  model dat de engine bij de sessie bewaart, dus waarmee het laatst verstuurd is, niet om een keuze op de pil waarmee nog niets
  verstuurd is. Alleen het model telt; de stand gaat niet mee (code).

### H. Een ander model proberen, en een model dat er niet is

- **FR-063** Onder elke beurt die niet meer loopt, ook een mislukte of gestopte, staat "Try another model", als het project een
  model heeft dat te kiezen is. Het menu heet "Run again with another model" en toont de modellen die te kiezen zijn zonder het
  model van de beurt. Is dat het enige model, dan staat het er toch in (code).
- **FR-064** Kiezen maakt een kopie van de sessie tot aan de vraag en stuurt daar dezelfde tekst op het gekozen model en zijn
  beginstand. De app meldt "Started again in a copy" en opent de kopie; de oude sessie verandert niet (code).
- **FR-065** Bij een vraag die een deelcommando was, doet kiezen niets zolang teamkennis uit staat (schakelaar
  `bonzaiworkTeamKnowledge`, de stand van de eerste release). Met de schakelaar aan gaat de tekst wel opnieuw weg
  **[VLAG UIT]** (code; zie [teamkennis](../teamkennis/spec.md)).
- **FR-102** "Retry" bij een mislukte beurt in een sessie stuurt de vraag opnieuw op het model en de stand die dan op de pil
  staan (code). Bij welke fouten die knop er is, staat in [litellm-en-keys](../litellm-en-keys/spec.md).
- **FR-066** Een beurt die mislukt omdat het model er niet is, zegt in de sessie "This model is not available for this Bonzai
  Key" met "Choose another model". Die knop zet de cursor in het invoervak, waar de pil staat; hij opent de kiezer niet
  (code).
- **FR-103** De vraag komt daarbij niet terug in het invoervak, en de beurt heeft hier geen "Retry". De gebruiker typt opnieuw,
  of kiest "Try another model" onder de mislukte beurt, dat dezelfde tekst in een kopie verstuurt (code).
- **FR-067** Op Voor jou staat bij zo'n sessie de reden "the model is not available for this Bonzai Key", met "Choose another
  model" naar de projectinstellingen, groep "Agent", en "Retry" (code; zie [voor-jou](../voor-jou/spec.md)).
- **FR-104** "Choose another model" is daar de hoofdknop en wat Enter doet; "Retry" staat ernaast. Reden: opnieuw proberen lost
  deze oorzaak niet op (code).
- **FR-105** Bij deze oorzaak gaat "Retry" op Voor jou op het startmodel van het project, omdat het verdwenen model geen tweede
  poging waard is. De melding is alleen "Started again"; ze noemt het model niet (code).
- **FR-106** Bij een andere oorzaak gaat "Retry" op Voor jou op het model van het laatste antwoord, op zijn beginstand, en op het
  startmodel als er geen antwoord met een model is (code; `BG-16`).
- **FR-107** Is er geen startmodel terwijl "Retry" het nodig heeft, dan verstuurt het niets en meldt de app "This Bonzai Key does
  not offer any models yet" (code).
- **FR-068** Het systeem herkent deze oorzaak aan de fouttekst: die bevat "model", samen met een 400 of 404 of met "not
  found" of "invalid model" (code; `BG-08`). Weigert het beleid van een organisatie in OpenWork het model, dan
  is de tekst "Your organization's policy does not allow this model."; BonzaiWork stelt zelf zo'n beleid niet in (code).
- **FR-108** Vier oorzaken gaan voor, in deze volgorde: de key ontbreekt; het budget is op (de tekst bevat "budget"); de key is
  geweigerd (401, 403 of een authenticatiefout); er waren te veel verzoeken (429). Weigert LiteLLM een model met 401 of 403, dan
  ziet de gebruiker dus de melding over een geweigerde key (code; zie [litellm-en-keys](../litellm-en-keys/spec.md), US-8 en
  `OV-13` daar). Met welke status een echte LiteLLM zo'n model weigert, is niet getest **[NIET GEMETEN]**.

### I. Het standaardmodel van een project

- **FR-069** Elk project, ook My agent, heeft in de projectinstellingen, groep "Agent", onder "Model" de rij "Default model"
  met de kiezer van een sessie (`V3-8`).
- **FR-070** Zonder bewaarde keuze, of met een bewaard model dat niet meer te kiezen is, toont de rij het startmodel
  (code).
- **FR-071** Elke keuze en elke verschuiving wordt meteen bewaard, model en stand samen. De schuif beweegt direct; mislukt
  bewaren, dan komt er een foutmelding en toont de kiezer weer wat bewaard is (code).
- **FR-072** Het standaardmodel staat op de lokale server en niet alleen in de app, zodat ook runs op de achtergrond het
  kennen (code).
- **FR-073** Op een alleen-lezen apparaat is het standaardmodel te zien en niet te wijzigen **[OP SLOT]** (code).
- **FR-074** Zonder modellen staat er tekst: de naam van het bewaarde model als dat er is, anders "No Bonzai Key" of "This
  Bonzai Key does not offer any models yet" (code).
- **FR-109** Het overzicht van de instellingen toont het startmodel met zijn stand als tekst, en zonder modellen dezelfde zinnen
  als FR-074 (code).
- **FR-075** "New project" vraagt geen model. Het project krijgt het startmodel van dat moment als standaardmodel, meestal
  Auto · Executor (`M1`).
- **FR-110** Bij de eerste start zijn de modellen van de key op dat moment nog niet bekend. My agent en het eerste project
  worden dan zonder standaardmodel gemaakt. Na het koppelen zet de overgang (FR-080) ze op Auto · Executor als de key de vier
  biedt. Biedt de key de vier niet, dan houden ze geen bewaard standaardmodel (`BG-13`) (code, afgeleid; zie
  [onboarding](../onboarding/spec.md), FR-044).
- **FR-076** Lukt dat bewaren niet bij het maken van een project, dan bestaat het project toch, zonder standaardmodel en
  zonder melding; het startmodel vangt het op (code).

### J. De modellen van een key nagaan

- **FR-077** Bij een gekoppelde key staat in de groep "Access" de rij "Models" met "1 model", "N models" of "This Bonzai Key
  does not offer any models yet", en de knop "Check again". Bij één key per gebruiker staat die in de instellingen van de
  app, bij één key per project in die van het project (`M1`).
- **FR-078** Het aantal telt alles wat de key biedt, ook de vier van Auto (code).
- **FR-079** "Check again" leest de modellen en standen van alle keys opnieuw en meldt "Models checked again" (code).
- **FR-111** De app wacht daarbij hoogstens 60 seconden, en de knop staat intussen uit (code).
- **FR-112** Op een alleen-lezen apparaat werkt de knop ook. Mag de server alleen lezen, dan krijgt de engine de nieuwe lijst
  niet (code).

### K. Eén keer over naar Auto

- **FR-080** Bij het lezen van de projecten zet de app een project één keer op Auto · Executor als de key de vier biedt en het
  project geen standaardmodel heeft of nog op de vroegere automatische keuze staat (`M1`).
- **FR-081** De vroegere automatische keuze is, binnen de voorkeursmodellen die LiteLLM biedt, of binnen alle modellen als de
  build geen voorkeursmodellen heeft: Auto · Explorer als de vier erbij zitten, anders het standaardmodel van de build, anders
  het eerste (code).
- **FR-082** Een project dat op een ander model staat of waarvan de key de vier niet biedt, telt als afgehandeld en gaat later
  niet alsnog over. Een key zonder modellen of een mislukte poging geeft een nieuwe kans bij de volgende keer lezen (code).
- **FR-083** Wat afgehandeld is, onthoudt het apparaat. De overgang geeft geen melding en heeft geen ongedaan maken (code).
- **FR-113** De overgang kijkt niet of het apparaat alleen-lezen is: ze kan het standaardmodel ook daar wijzigen, terwijl de
  gebruiker dat zelf niet kan (FR-073). Weigert de server de wijziging, dan probeert de app het opnieuw als ze de projecten weer
  leest (code, afgeleid).

### L. Achtergrondwerk

- **FR-084** Een routine heeft een eigen model of staat op "Default model". Op "Default model" draait een run op het
  standaardmodel dat het project dan heeft, met zijn stand (`M1`).
- **FR-085** Een routine met een eigen model draait daarop zonder effort-stand; een stand is voor een routine niet te kiezen.
  Reden niet vastgelegd (code).
- **FR-086** Heeft het project geen bewaard standaardmodel, of een van een andere aanbieder dan LiteLLM, dan geeft de server
  geen model mee en kiest de engine. De volgorde van FR-048 geldt hier niet (code; `BG-06`).
- **FR-087** De server controleert vóór een run niet of de key het model biedt, en kiest geen ander als het ontbreekt (code).
- **FR-088** De keuzelijst van een routine toont "Default model (<naam>)" met het startmodel van nu, en de modellen die in het
  project te kiezen zijn. Die naam kan anders zijn dan het model van de run (`BG-06`). Een bewaard model dat er niet bij zit,
  heet "No longer available", zonder het id (`C3` in `DESIGN.md`; zie [routines](../routines/spec.md)).
- **FR-114** Slaat de gebruiker een routine op zonder een ander model te kiezen, dan blijft het verdwenen model bewaard, zonder
  melding. Hetzelfde gebeurt als hij de routine naar een project verplaatst waarvan de key het model niet biedt (code).
- **FR-115** De keuzelijst staat onder "More options". Dat staat open als de routine een eigen model of teamkennis heeft, of als
  het model onbekend is (code).
- **FR-089** De keuzelijst "Choose another model" bij een routine die aandacht vraagt, en "Choose another model first" op de
  uitgeschakelde knop "Run now", zijn voor een verdwenen model gebouwd. De echte server zet een routine daar niet voor op
  aandacht; bij een verdwenen model zijn ze dus alleen in de demo te zien **[DEMO]** (code; `BG-05`). In de echte app verschijnt
  "Choose another model first" wel bij een routine waarvan het project verdwenen is (zie [routines](../routines/spec.md), FR-052,
  BG-05 en RG-33 daar).
- **FR-090** Dromen start op `gpt-6-luna`. De gebruiker kiest een ander model op de pagina Routines, en dat blijft staan als
  BonzaiWork de routine bijwerkt. Zet hij dromen uit, of verwijdert hij de routine terwijl dromen aan staat, dan is zijn keuze weg:
  de routine wordt later opnieuw gemaakt, op `gpt-6-luna` (`M1`, `S4`, code; zie [dromen](../dromen/spec.md)).
- **FR-091** Bij dromen toont Settings onder "Time and model" "Next <tijd> · <model>", met het kale id van het model. Zonder eigen
  model staat er alleen "Next <tijd>". Is de routine gepauzeerd of heeft ze geen volgende keer, dan staat er "Paused" (code; zie [dromen](../dromen/spec.md)).
- **FR-092** De drie rondes van de agent draaien op één model, standaard `gpt-6-luna`, te wijzigen bij "Model for rounds"
  (`T11`; zie [agent-rondes](../agent-rondes/spec.md)).
- **FR-116** "Model for rounds" is vrije tekst. De server vervangt regeleinden door spaties en kapt af na 120 tekens, zonder
  melding (code).
- **FR-117** Een leeg veld geeft "Enter a model name.". Komt er toch een lege waarde bij de server, dan geldt `gpt-6-luna`
  (code).
- **FR-118** Of de key het ingevulde model biedt, wordt niet gecontroleerd (code; `BG-07`).
- **FR-119** Dromen en de rondes zijn routines in My agent, dus de gebruiker kan ze op de pagina Routines ook op "Default model"
  zetten. Dan gelden FR-084 en FR-086: de run volgt het standaardmodel van My agent met zijn stand, en zonder bewaard
  standaardmodel kiest de engine. Een gekozen model draait zonder stand (FR-085). Voor een ronde geldt de keuze op Routines tot
  hij "Model for rounds" wijzigt, de ronde verwijdert of de agent uitzet (code; zie [dromen](../dromen/spec.md), FR-068, en
  [agent-rondes](../agent-rondes/spec.md), FR-016 tot en met FR-018).

### M. Instellingen van de build

- **FR-093** `BONZAIWORK_PREFERRED_MODELS` is een lijst model-id's met komma's. Niet gezet geldt de ingebouwde lijst:
  `gpt-6-luna`, `glm-5`, `glm-4.7-flash`, `qwen3.8-27b`, `gemini-3.8-flash`. Leeg betekent geen (`M1`). Het zijn id's en geen
  namen, omdat namen per LiteLLM verschillen (B1 en B2 in `plan-voorkeursmodellen.md`).
- **FR-094** `BONZAIWORK_DEFAULT_MODEL` is de derde keus van het startmodel (FR-048). Niet gezet, of een model dat LiteLLM niet
  biedt: het eerste model van de lijst (code).
- **FR-095** Een voorkeursmodel dat de key niet biedt, is nergens te zien en geeft geen fout (code).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Vertrouwelijkheid | De modellijst, de standen en de fouten daarover bevatten nooit een key, ook niet in het logboek | `proxy.test.ts` |
| **NFR-02** Geen verkeer buiten LiteLLM | Er komt geen modellijst of catalogus van internet; alleen LiteLLM wordt gevraagd | `policy.test.ts` ("the engines' model catalog stays on this machine"); zie [litellm-en-keys](../litellm-en-keys/spec.md) |
| **NFR-03** Tijd | "Check again" wacht hoogstens 60 seconden. Zolang de server start, wacht een vraag naar modellen hoogstens 30 seconden. De app beschouwt de gelezen status van de server (modellen en keys) 30 seconden en de projecten 15 seconden als vers | Waarden in de code. Op de verzoeken aan LiteLLM zelf staat geen eigen tijdgrens (`BG-04`) |
| **NFR-04** Grenzen | Model-id en stand bij een standaardmodel: elk 1 tot en met 200 tekens. "Model for rounds": afgekapt na 120 tekens. Geen grens op het aantal modellen of sterren | Code; geen test voor deze grenzen gevonden |
| **NFR-05** Bestand tegen kapotte gegevens | Onleesbare sterren, keuzes of een onleesbaar standaardmodel tellen als niet gezet; de app loopt niet vast | `session-model.test.ts` voor de keuze per sessie; de rest: code |
| **NFR-06** Toegankelijkheid | De pil heet voor schermlezers "Model: <naam> · <stand>". De schuif heet "From faster to smarter" of "Effort level" en noemt de naam van de plek. Elke ster heeft een eigen naam met het model erin. De ster is ook zichtbaar bij focus en op een aanraakscherm | `model-picker.test.tsx` voor de namen; met een schermlezer **[NIET GEMETEN]** |
| **NFR-07** Beweging | Het venster opent in 240 ms, en zonder beweging als het systeem om minder beweging vraagt | Code |
| **NFR-08** Smalle vensters | Is het werkvlak 440 px of smaller, dan verdwijnt de stand van de pil en blijft de naam staan. Een lange naam wordt afgekapt op 160 px | Code |
| **NFR-09** Maten | Pil 32 px hoog. Venster 304 px breed, hoeken van 16 px, 10 px onder de pil, minstens 8 px van de rand. Lijst hoogstens 296 px hoog. Greep van de schuif 32 px | Code, uit het ontwerpsysteem |
| **NFR-10** Platform | macOS, Windows en Linux gelijk; alleen engine v2 | Per platform **[NIET GEMETEN]** |
| **NFR-11** Schakelaar | Er is geen schakelaar voor Auto, sterren, effort of de overgang naar Auto | Geen gevonden in de code |

## 9. Kernbegrippen en toestanden

### Wat elk gegeven vasthoudt

| Gegeven | Wat het vasthoudt | Waar het leeft |
|---|---|---|
| Modellijst | Per key de id's; van alle keys samen elk model met zijn standen | Geheugen van de server; na een herstart opnieuw gelezen |
| Laatste fout bij het lezen | Eén zin zonder key | Geheugen van de server; de app toont hem niet (`BG-03`) |
| Modelkeuze | Model-id, en een stand of geen | Zie de volgende drie regels |
| Standaardmodel van een project | Een modelkeuze, of niets | Lokale server, per project |
| Keuze in een sessie | Een modelkeuze per sessie | Het apparaat, `bonzaiwork.session-choice.v1.<sessie>` |
| Model van een sessie | De modelkeuze waarmee het laatst verstuurd is | De engine |
| Keuze vóór een nieuwe sessie | Een modelkeuze en het project waarbij ze hoort | Alleen zolang het scherm open is |
| Onthouden stand van Auto (FR-043) | Plek op de schuif | Alleen zolang de kiezer op het scherm staat |
| Sterren | Lijst van model-id's | Het apparaat, `bonzaiwork.starred-models.v1` |
| Al overgezet naar Auto | Lijst van projecten | Het apparaat, `bonzaiwork.moved-to-auto.v1` |
| Model van een routine | Een model-id, of leeg voor "Default model" | Opslag van de routines op de server |
| Model van de rondes | Tekst | Instellingen van de agent op de server |

### Wat een project kan kiezen

| Toestand | Wat de gebruiker ziet | Hoe het verandert |
|---|---|---|
| Geen key | Geen pil; het invoervak vraagt om een key ([litellm-en-keys](../litellm-en-keys/spec.md)) | Key koppelen |
| Key zonder modellen | Geen pil, het invoervak is niet geblokkeerd, versturen kan niet; "This Bonzai Key does not offer any models yet" bij Access | De beheerder voegt modellen toe, daarna "Check again" |
| Modellen, Auto niet volledig | Gewone modellen; Auto grijs met de reden | De beheerder voegt de ontbrekende toe, daarna "Check again" |
| Modellen met volledig Auto | Auto en de gewone modellen | – |

De lijst verandert alleen door koppelen, ontkoppelen, "Check again" of een herstart.

### Wat er met een keuze gebeurt

| Gebeurtenis | Gevolg |
|---|---|
| De gebruiker kiest een ander model | Dat model, op zijn beginstand |
| De gebruiker kiest hetzelfde model | De stand blijft |
| De gebruiker kiest Auto | De onthouden stand van Auto in deze kiezer (FR-043), anders Executor |
| Het model verdwijnt bij de key: eigen keuze in een sessie | Telt niet mee; het model van de sessie geldt |
| Het model verdwijnt bij de key: model van de sessie | Blijft staan; versturen mislukt met een uitleg |
| Het model verdwijnt bij de key: standaardmodel van een project | Een nieuwe sessie volgt FR-048; het bewaarde model blijft staan. Een routine op "Default model" draait nog op het bewaarde model en mislukt (afgeleid; `RG-22`) |
| Het model verdwijnt bij de key: routine | De run gaat op dat model door en mislukt (afgeleid) |
| De stand verdwijnt bij het model | De beginstand |
| Een van de vier van Auto verdwijnt | Auto niet meer te kiezen; nieuwe sessies volgen FR-048; zie RG-03 voor bestaande sessies |

### Welk model waar

| Plek | Model |
|---|---|
| Nieuwe sessie | De keuze op de pil, anders het startmodel |
| Bestaande sessie | FR-055 |
| "Try another model" | Het gekozen model op zijn beginstand, in de kopie |
| "Retry" in een sessie | Het model en de stand die nu op de pil staan (FR-102) |
| "Retry" op Voor jou | FR-105 en FR-106 |
| Routine met eigen model | Dat model, zonder stand |
| Routine op "Default model" | Het bewaarde standaardmodel van het project met zijn stand; zonder dat kiest de engine |
| Dromen, rondes van de agent | `gpt-6-luna` tot de gebruiker iets anders kiest. Een gekozen model draait zonder stand. Staat de droom of ronde op "Default model", dan geldt de regel hierboven, met het standaardmodel van My agent en zijn stand (FR-119). Voor dromen geldt de keuze zolang de routine bestaat (FR-090) |
| De naam die de engine aan een sessie geeft | Een eigen verzoek van de engine, op de laagste stand van het model (`effort-standen-uit-litellm`) |

### Verschil tussen de echte app en de demo

| Onderdeel | Echte app | Demo |
|---|---|---|
| Modellen en standen | Uit LiteLLM | Vaste lijst van dertien modellen met verzonnen standen; elke key biedt ze alle |
| Namen van gewone modellen | Het id | Een leesbare naam, zoals "Claude Sonnet 5.5" **[DEMO]** |
| "Check again" | Vraagt LiteLLM opnieuw | Wacht 0,7 seconden en geeft dezelfde lijst **[DEMO]** |
| Key zonder volledig Auto | Hangt af van LiteLLM | Met `?auto=deels` in het adres ontbreken Analyst en Architect **[DEMO]** |
| Key zonder voorkeursmodellen | Hangt af van LiteLLM | Met `?voorkeur=geen` **[DEMO]** |
| Eén key per gebruiker of per project | Vastgelegd in de build | Per project; met `?sleutel=gebruiker` één key per gebruiker **[DEMO]** |
| Overgang naar Auto | Eén keer per project | Bestaat niet |
| Sterren wissen | Alleen door de opslag van het apparaat te wissen | De demo terugzetten wist ook de sterren **[DEMO]** |
| Verbruik per model | Op slot **[OP SLOT]** ([instellingen](../instellingen/spec.md)) | Verzonnen bedragen **[DEMO]** |
| Routine waarvan het model weg is | Komt niet op "Needs attention" | De run mislukt met "This model is not available for this project. Choose another model."; de stand van de routine verandert daardoor niet. Alleen een voorbeeldroutine die al aandacht vraagt, wordt weer actief als de gebruiker een ander model kiest **[DEMO]** |

## 10. Succescriteria

Voor deze specificatie zijn geen tests gedraaid; "gedekt" betekent dat er een test voor in de repository staat.

| ID | Criterium | Hoe gemeten | Stand op 25 december 2026 |
|---|---|---|---|
| **SC-01** | Een nieuwe sessie start volgens de volgorde van FR-048 | `models.test.ts` | Gedekt |
| **SC-02** | Een project ziet alleen de modellen van zijn eigen key, en een key wordt één keer gevraagd | `proxy.test.ts`, `models.test.ts` | Gedekt, tegen een nagemaakte LiteLLM |
| **SC-03** | De effort-knop toont precies de standen van LiteLLM, en de gekozen stand komt daar aan | `proxy.test.ts`; de e2e van `packages/bonzaiwork-litellm`, punt 7, met de echte engine en een nagemaakte LiteLLM | Gedekt. Met een echte LiteLLM en echte modellen **[NIET GEMETEN]** |
| **SC-04** | Auto, een ander model, zoeken en sterren werken in de kiezer | `model-picker.test.tsx` | Gedekt voor Auto, effort, sterren en Auto grijs. Zoeken en de plek van het venster: geen test gevonden |
| **SC-05** | Versturen in een sessie valt nooit stil terug op een ander model als het model van de sessie weg is | Met de hand | Geen test gevonden voor de hele weg; alleen het vervallen van de eigen keuze is gedekt |
| **SC-06** | Een routine op "Default model" volgt het project, met de stand | `routines.test.ts` | Gedekt, met een nagemaakte engine |
| **SC-07** | De overgang naar Auto loopt één keer en laat een andere keuze staan | `apps/bonzaiwork/src/backend/live/models.test.ts` | Gedekt |
| **SC-08** | "Try another model" en "Check again" doen wat ze zeggen | Met de hand | Geen test gevonden **[NIET GEMETEN]** |
| **SC-09** | Een niet-technische gebruiker begrijpt "Faster" en "Smarter" en kiest er iets passends mee | Gebruikerstest | **[NIET GEMETEN]** |
| **SC-10** | De vier modellen van Auto verschillen merkbaar in snelheid en kwaliteit, zoals hun zinnen beloven | Proef met de ingerichte modellen | **[NIET GEMETEN]**; de inrichting ligt bij de beheerder van LiteLLM |
| **SC-11** | Dromen en rondes leveren bruikbaar werk op `gpt-6-luna` | Proef met het echte model | **[NIET GEMETEN]** voor de rondes (`persoonlijke-agent-plan.md`); voor dromen niet gevonden |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | De key biedt alleen een deel van de vier modellen van Auto en verder niets | Er is een pil met "Models", en de lijst toont alleen Auto, grijs met de reden. Versturen kan niet (afgeleid) |
| **RG-02** | De key biedt het model van de sessie niet meer | De pil toont het kale id, zonder stand. Het venster zegt "This model has no effort levels to choose from.", wat hier niet de echte reden is (afgeleid; `BG-09`) |
| **RG-03** | Een sessie staat op een model van Auto en een ander van de vier valt weg | De sessie werkt door. De pil zegt nog "Auto · Executor", het venster heeft geen schuif maar de regel over effort-standen, en in de lijst is niets gekozen (afgeleid) |
| **RG-04** | Een model heeft precies één stand | Geen knop, en er gaat geen stand mee |
| **RG-05** | Een model heeft twee standen, zoals Off en High | De knop begint op de snelste, Off |
| **RG-06** | LiteLLM geeft een onbekende stand, zoals `default`, of met een hoofdletter | Die valt weg |
| **RG-07** | Twee keys bieden hetzelfde model met andere standen | De standen van de laatst gelezen key gelden voor alle projecten |
| **RG-08** | Een project vraagt een model dat alleen een andere key biedt | De engine kent het, LiteLLM weigert het ([litellm-en-keys](../litellm-en-keys/spec.md)) |
| **RG-09** | Bij één key per project is het standaardmodel van de build alleen bij een andere key te vinden | Dit project slaat het over en neemt het eerste model van zijn eigen lijst |
| **RG-10** | Een nieuw project krijgt bij één key per project een standaardmodel uit de modellen van alle keys, en daarna een key die het niet biedt | Het standaardmodel blijft bewaard maar telt niet; het startmodel volgt FR-048 |
| **RG-11** | Een project ontstaat vóór de app modellen van een key kent, zoals bij elke eerste start (FR-110) | Het heeft geen standaardmodel. Biedt de key later de vier van Auto, dan zet de overgang (FR-080) het alsnog op Auto · Executor |
| **RG-12** | De gebruiker kiest een model voor een nieuwe sessie en ververst daarna de lijst, waarin het ontbreekt | De keuze blijft op de pil staan als kaal id. Ze wordt niet opnieuw getoetst (afgeleid) |
| **RG-13** | Een gesterd model verdwijnt bij de key en komt later terug | Het is weg uit de lijst; de ster blijft bewaard en is er weer als het model terugkomt |
| **RG-14** | Twee vensters van de app naast elkaar | Een ster in het ene venster is ook in het andere te zien (code, geen test) |
| **RG-15** | De opslag van het apparaat is gewist | De sterren zijn weer die van de build, sessies volgen hun model in de engine, en de overgang naar Auto kan opnieuw lopen (`BG-01`) |
| **RG-16** | De sessie wordt op een ander apparaat geopend | Daar geldt het model van de engine, dus dat van het laatste bericht en niet een keuze die nog niet verstuurd was |
| **RG-17** | Een routine heeft een model van Auto en de key biedt de vier niet meer allemaal | De editor zegt "No longer available", ook als juist dat model er nog is. Het detail van de routine kijkt naar alle modellen van alle keys en kan het nog bij naam noemen (afgeleid) |
| **RG-18** | De gebruiker sleept de effort-knop bij "Default model" over meer standen | Elke stand onderweg wordt apart bewaard; de laatste hoort te blijven staan. Of twee snel opeenvolgende verzoeken altijd in die volgorde aankomen, is niet nagegaan |
| **RG-19** | De gebruiker wijzigt "Model for rounds" terwijl hij een ronde op Routines een ander model gaf | Het nieuwe model geldt voor alle drie |
| **RG-20** | "Try another model": de kopie lukt, het versturen niet | Foutmelding; de gebruiker blijft in de oude sessie en de kopie zonder antwoord blijft bestaan (afgeleid) |
| **RG-21** | De gebruiker gaat verder in een kopie van een sessie | De keuze die op dit apparaat bij de oude sessie bewaard is, gaat niet mee. De kopie toont het model dat de engine erbij bewaart (FR-055); een keuze waarmee nog niets verstuurd was, is er dus niet (afgeleid). Bij "Try another model" is dat het daar gekozen model |
| **RG-22** | Het bewaarde standaardmodel van een project is niet meer te kiezen, en een routine staat op "Default model" | De routine toont "Default model (<startmodel>)", maar de run gaat op het bewaarde model. Is dat weg bij de key, dan mislukt elke run; ontbreekt alleen een ander model van Auto, dan draait ze gewoon door (afgeleid; `BG-06`) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Sterren, de keuze per sessie en de overgang naar Auto staan op één apparaat | Ze gaan niet mee naar een ander apparaat en verdwijnen als die opslag gewist wordt | Bewust voor sterren (`M1`); voor de keuze per sessie omdat er geen serverroute voor is |
| **BG-02** | De modellijst ververst niet vanzelf | Een nieuw model verschijnt pas na "Check again", een andere key of een herstart. Een model dat ingetrokken is, blijft tot die tijd in de lijst en geeft een mislukte beurt | `OV-02` |
| **BG-03** | LiteLLM onbereikbaar en een key zonder modellen zien er hetzelfde uit | "Check again" meldt "Models checked again" terwijl het lezen mislukte, en de lijst is leeg. Ook de engine krijgt dan een lege lijst, zodat een korte storing op dat moment alle modellen weghaalt tot een geslaagde poging. De server kent de fout, de app toont hem niet | Fout in het gedrag, afgeleid; `OV-01` |
| **BG-04** | Verzoeken aan LiteLLM om modellen hebben geen eigen tijdgrens, en verversingen wachten op elkaar | Antwoordt LiteLLM niet, dan stopt de app na 60 seconden met wachten, maar wacht een volgende poging op de vorige (afgeleid) | Zie de open vraag in [litellm-en-keys](../litellm-en-keys/spec.md) |
| **BG-05** | Een verdwenen model zet een routine niet op "Needs attention" | De run mislukt elke keer opnieuw. De schermen om het te herstellen zijn er, maar komen in de echte app niet in beeld | Half gebouwd; de vraag staat bij [routines](../routines/spec.md) |
| **BG-06** | De server kent de volgorde van het startmodel niet en controleert het bewaarde standaardmodel niet | In een project zonder bewaard standaardmodel toont de routine "Default model (Auto · Executor)", maar kiest de engine het model van de run. Welk dat is, is niet vastgesteld. Meestal is er wel een bewaard model (FR-075, FR-080). Is dat niet meer te kiezen (weg bij de key, of een van Auto terwijl er een ontbreekt), dan toont de routine ook het startmodel, terwijl de run op het bewaarde model gaat (`RG-22`, afgeleid) | `OV-03` |
| **BG-07** | Dromen en rondes starten op `gpt-6-luna`, ook als de key dat niet biedt, en "Model for rounds" wordt niet gecontroleerd | Een tikfout of ontbrekend model blijkt pas als een run mislukt | `OV-04` |
| **BG-08** | De oorzaak "model niet beschikbaar" wordt aan Engelse woorden in de fout herkend | Verandert LiteLLM zijn tekst, dan ziet de gebruiker een algemene fout. Een andere fout met "model" erin en een 400 kan juist deze uitleg krijgen. Een weigering met 401 of 403 leest de app als een geweigerde key (FR-108) | Vangrail, afgeleid |
| **BG-09** | Het venster legt niet uit dat een gekozen model weg is | De gebruiker ziet een onbekend id en een regel over effort-standen; de uitleg komt pas na versturen | `OV-05` |
| **BG-10** | "Try another model" neemt bijlagen, commando en skills niet mee en zegt dat niet | Het andere antwoord kan daardoor anders zijn, niet door het model | Zie [sessies](../sessies/spec.md) |
| **BG-11** | Een vaste opdracht doet zonder model niets en zegt niets | De knop lijkt kapot | Fout in het gedrag, afgeleid; `OV-06` |
| **BG-12** | De overgang naar Auto ziet geen verschil tussen "geen standaardmodel" en "het lezen ervan mislukte" | Mislukt dat lezen net bij de eerste keer, dan vervangt Auto · Executor een zelfgekozen standaardmodel (afgeleid, niet gezien) | `OV-07` |
| **BG-13** | Een project waarvan de key bij de overgang de vier niet bood, gaat later niet meer over | Heeft het geen standaardmodel, dan vangt het startmodel dat voor sessies op, maar niet voor routines (`BG-06`) | `OV-07` |
| **BG-14** | Een routine met een eigen model draait zonder stand, een sessie op hetzelfde model op de beginstand | Hetzelfde model kan in een routine anders antwoorden | Reden niet vastgelegd; `OV-08` |
| **BG-15** | Modellen heten in de echte app naar hun id | Een niet-technische gebruiker ziet namen als `gemini-3.8-flash` | Volgt uit wat LiteLLM geeft; `OV-09` |
| **BG-16** | "Retry" op Voor jou gebruikt het model van het laatste antwoord op zijn beginstand | Een zelfgekozen effort-stand gaat bij die poging verloren (afgeleid) | – |
| **BG-17** | De modellijst filtert niet op soort model. Alles wat de key biedt, is te kiezen in de kiezer, bij "Try another model" en in een routine, ook een model dat geen sessie kan voeren, zoals een Whisper-model voor transcriptie of een embeddingmodel (afgeleid; zie [opnames](../opnames/spec.md), `BG-11` daar) | De gebruiker kan een model kiezen dat geen antwoord geeft. Zonder bruikbaar standaardmodel van het project, zonder de vier van Auto en zonder bruikbaar standaardmodel van de build neemt het systeem het eerste model van de lijst (FR-048), en dat kan zo'n model zijn | Reden niet vastgelegd; niet met een echte LiteLLM getest **[NIET GEMETEN]**; `OV-12` |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `plan-voorkeursmodellen.md` en `release-notes.md`: een nieuw project start met alleen de vijf voorkeursmodellen, met een schakelaar "Alle modellen van de key" | Alle modellen van de key, sterren in plaats van een keuze per project (`M1`, code). Van het plan leven alleen de lijst met id's, de overschrijving door de build en het doorgeven in de status voort (B1 tot en met B3) |
| K2 | `mobiele-app-plan.md` gaat uit van modellen per project | Vervallen; het oude veld wordt alleen nog opgeruimd (FR-004) |
| K3 | `build.env.example`: `BONZAIWORK_DEFAULT_MODEL` is "The model new chats start with" | Alleen als het project geen bruikbaar standaardmodel heeft en de key de vier van Auto niet biedt (FR-048) |
| K4 | Het ontwerpsysteem toont "Auto · Explorer" als voorbeeld; `modellen-auto` en de code beginnen op Executor | Executor (FR-017) |
| K5 | Het ontwerpsysteem opent de kiezer naar boven | Onder de pil, en erboven als het daar niet past (FR-032). Bewust anders sinds 18 december 2026 |
| K6 | `ui-v2.md`, `ontbrekende-server-routes.md` en een opmerking in de code: het model staat in het menu "···" van de sessie | De pil in het invoervak (FR-028) |
| K7 | `ontbrekende-server-routes.md`: op een ander apparaat valt een sessie terug op het model van het laatste bericht of op de projectstandaard | Op het model dat de engine bij de sessie bewaart (FR-055) |
| K8 | `frontend-contract.md` §5.6: een routine met "model weg" vraagt aandacht | Dat doet de server niet (`BG-05`) |
| K9 | `frontend-contract.md`: model-id's zijn nooit hoofdinformatie; `apps/bonzaiwork/README.md`: geen model-id in een rij | De kiezer en de rij over dromen tonen id's, omdat er geen andere naam is (FR-011, FR-091) |
| K10 | `voorkeursmodellen`: "Routines volgen het standaardmodel van hun project" | Alleen routines op "Default model" met een bewaard standaardmodel (FR-084 tot en met FR-086) |
| K11 | Een opmerking in de smoketest van de desktop-app: een project van de eerste start heeft alleen de voorkeursmodellen | Verouderd; alle modellen van de key (FR-002) |
| K12 | `persoonlijke-agent-plan.md` en de README noemen de pagina "Vandaag" en een rij "Tijd en model" | De app is Engels: Voor jou en "Time and model" (`V3-2`) |
| K13 | `architectuur/engine-v2.md` in de kennisbank: een sessie start standaard op het standaardmodel van de build, anders op het eerste model | Eerst het standaardmodel van het project, dan Auto · Executor, dan pas dat van de build (FR-048) |

## 14. Open vragen

- **OV-01 [OPEN]** Moet "Check again" zeggen dat LiteLLM niet bereikbaar was, en moet de vorige lijst dan blijven staan
  (`BG-03`)? De server kent de fout al.
- **OV-02 [OPEN]** Moet de modellijst op een vaste tijd of na een mislukte lezing vanzelf verversen (`BG-02`)?
- **OV-03 [OPEN]** Moet een routine op "Default model" zonder bewaard standaardmodel, of met een dat niet meer te kiezen
  is, ook op het startmodel starten, zoals de app nu al toont (`BG-06`)?
- **OV-04 [OPEN]** Wat gebeurt er met dromen en rondes als de key geen `gpt-6-luna` biedt (`BG-07`)? Terugvallen, waarschuwen
  bij het aanzetten, of een keuzelijst in plaats van vrije tekst? De laatste vraag staat ook bij
  [agent-rondes](../agent-rondes/spec.md).
- **OV-05 [OPEN]** Moet de kiezer zelf zeggen dat het model niet meer beschikbaar is, en moet "Choose another model" hem
  meteen openen in plaats van de cursor in het invoervak te zetten (FR-066, `BG-09`)?
- **OV-06 [OPEN]** Wat moet een vaste opdracht zeggen als er geen model is (`BG-11`)?
- **OV-07 [OPEN]** Moet een herbouw het standaardmodel bij de eerste start meteen na het koppelen bewaren, in plaats van via de
  overgang naar Auto? Zonder overgang en zonder zo'n stap hebben My agent en het eerste project er geen (FR-110). Zijn er bij een
  herbouw nog projecten van vóór 18 december 2026, dan blijft de overgang nodig en moeten `BG-12` en `BG-13` opgelost worden.
- **OV-08 [OPEN]** Moet een routine met een eigen model een effort-stand hebben (`BG-14`)?
- **OV-09 [OPEN]** Moeten modellen een leesbare naam krijgen, en waar komt die dan vandaan (`BG-15`)?
- **OV-10 [OPEN]** Moet er een weg terug zijn naar de voorkeursmodellen van de build nadat iemand sterren wijzigde (FR-046)?
- **OV-11 [OPEN]** Moeten de overige modellen van Auto los te kiezen zijn als er een ontbreekt (FR-016)? Nu zijn ze dan
  onbereikbaar, terwijl de key ze biedt.
- **OV-12 [OPEN]** Moet het systeem modellen die geen sessie kunnen voeren uit de lijst houden, en waaraan herkent het die
  (`BG-17`)? Nu leest de server van `GET /v1/models` alleen het id.

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`functies/modellen-auto`](../../kennisbank/knowledge/besluiten/functies/modellen-auto.md) | V3-8 | FR-013 tot en met FR-018, FR-020, FR-028, FR-034 tot en met FR-036, FR-038, FR-040, FR-069, FR-096 |
| [`functies/effort-standen-uit-litellm`](../../kennisbank/knowledge/besluiten/functies/effort-standen-uit-litellm.md) | – | FR-001, FR-009, FR-012, FR-019, FR-022, FR-027 |
| [`functies/voorkeursmodellen`](../../kennisbank/knowledge/besluiten/functies/voorkeursmodellen.md) | M1 | FR-002 tot en met FR-004, FR-044 tot en met FR-048, FR-075, FR-077, FR-080, FR-084, FR-090, FR-093 |
| [`platform/key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | O1 | FR-002, FR-005, FR-007, FR-077 |
| [`platform/litellm-enige-provider`](../../kennisbank/knowledge/besluiten/platform/litellm-enige-provider.md) | E4 | FR-001 |
| [`platform/geen-modelcatalogus`](../../kennisbank/knowledge/besluiten/platform/geen-modelcatalogus.md) | – (dient eis E6) | NFR-02 |
| [`breinen/dromen`](../../kennisbank/knowledge/besluiten/breinen/dromen.md) | S4 | FR-090 |
| [`ui-v3.md`](../../ui-v3.md), V3-8 en "De effort-knop" | V3-8 | FR-013 tot en met FR-017, FR-020, FR-024 tot en met FR-026, FR-032, FR-034 tot en met FR-036, FR-038, FR-040, FR-069, FR-096 |
| [`persoonlijke-agent-plan.md`](../../persoonlijke-agent-plan.md), T11 | T11 | FR-092 |
| [`DESIGN.md`](../../../../DESIGN.md), C3 | C3 | FR-088 |

Vervangen, alleen geschiedenis: [`plan-voorkeursmodellen.md`](../../plan-voorkeursmodellen.md), B1 tot en met B7. B1 tot en
met B3 leven voort in FR-093 en FR-045; B4 tot en met B7 (de lijst per project, het geblokkeerde scherm, geen overgang voor
bestaande projecten) vervielen met M1.
