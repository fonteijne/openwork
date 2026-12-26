# De eerste start: specificatie

Wat een nieuwe gebruiker ziet voordat de app opengaat, wat BonzaiWork dan voor hem maakt, en wanneer dat scherm
terugkomt. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en werkt in de echte app. Wanneer elk onderdeel in `nightly` kwam, is niet vastgesteld. Op macOS en Windows **[NIET GEMETEN]**. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [README](../../README.md) (O1, O3, S3, D1), [plan delen op verzoek](../../to-do/delen-op-verzoek.md) (§3a en §9), de [afwijkingen](../../to-do/delen-op-verzoek-afwijkingen.md) (P… en G…), de [werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) (A… en W…), [ui-app](../../kennisbank/knowledge/architectuur/ui-app.md), [frontend-contract](../../frontend-contract.md) §5.1, [DESIGN.md](../../../../DESIGN.md) |
| **Besluiten** | [`besluiten/platform/`](../../kennisbank/knowledge/besluiten/platform/) en [`besluiten/breinen/`](../../kennisbank/knowledge/besluiten/breinen/) (bijlage A) |
| **Grenst aan** | [litellm-en-keys](../litellm-en-keys/spec.md): hoe een key gecontroleerd en bewaard wordt. [my-agent](../my-agent/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md): wat er in My agent staat, zijn geschiedenis en het herstel van de lijst. [projecten](../projecten/spec.md): "New project", mapnamen, de regels voor uiterlijk en starters. [modellen](../modellen/spec.md): het model waarmee een project begint. [app-shell](../app-shell/spec.md): het venster en de navigatie erna. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): de build en de smoketest. [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md): de demo |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, zoals de app ze toont ("Create project").
- Nummers: `US` gebruikersverhaal, `D` doel, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` verschil tussen bronnen, `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt: `O1`, `O3`, `S3` en `D1` staan in de README, `V…` in het plan delen op
  verzoek, `P…` en `G…` in de afwijkingen, `A…` en `W…` in de werklijst van fase 7, `V3-…` in `ui-v3.md`, en `DESIGN P…` in
  `DESIGN.md`. `code` betekent dat alleen de code (of een opmerking of test daarin) het zegt.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken en heeft geen test.
- Een build heeft een van twee standen voor de key: `user` (één key per persoon, de standaard) of `workspace` (één key per
  project). Waar het gedrag verschilt, staat de stand erbij.
- Merktekens die hier voorkomen: **[DEMO]** werkt alleen in de demo-backend, **[OP SLOT]** zichtbaar maar uitgeschakeld,
  **[OPEN]** de eigenaar moet nog beslissen, **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem.

## 1. In het kort

Wie BonzaiWork voor het eerst opent, krijgt één scherm: "What are you working on?". Hij geeft zijn eerste project een naam,
kiest als hij wil een starter, en plakt de Bonzai Key die hij van zijn beheerder kreeg. Eén knop, "Create project", doet de
rest.

Achter die knop maakt BonzaiWork eerst My agent, de eigen map van de gebruiker, en daarna het eerste project als map daarin.
De key wordt gecontroleerd en gekoppeld. Gaat er iets mis, dan blijft de gebruiker op dit scherm, staat de fout bij het veld
waar hij hoort, en gaat een nieuwe poging verder waar de vorige stopte. Lukt alles, dan staat hij in zijn nieuwe project met
de cursor in de composer.

Een poort bepaalt wie dit scherm ziet: wie nog geen My agent heeft, wie naast My agent geen project heeft, en in de stand
`user` wie geen key heeft. Weet de app het niet zeker, omdat een lijst niet binnenkomt, dan stuurt ze niemand terug.

## 2. Waarom

**Zonder key, My agent en een project is er niets te doen.** Zonder key antwoordt geen model. Elke sessie hoort bij een
project, en elk project is een map in My agent. De app toont daarom pas haar pagina's als deze dingen er zijn, in plaats van
lege pagina's die nergens heen leiden.

**My agent is verplicht en komt eerst.** Eerder was het een keuze ("Maak je agent"). Met delen op verzoek werd het de plek
waar alle projecten in staan, zodat alles wat in een sessie ontstaat vanzelf privé is en geschiedenis heeft (plan §3a, `V1`).
Dan kan het niet meer ontbreken en kan er geen project aan voorafgaan.

**Zo weinig mogelijk vragen.** Het adres van LiteLLM zit in de build, dus de gebruiker hoeft het niet te kennen (`O3`; de
reden zelf is in dat besluit niet uitgewerkt). De plek op schijf wordt niet gevraagd: "een map kiezen zou een extra stap
zijn die het plan niet noemt" (`P6`). Het scherm legt zichzelf niet uit (`DESIGN P1`).

**De stappen van het systeem zijn geen stappen van de gebruiker.** Hij vraagt om een project. Dat er eerst een My agent moet
komen, is een tussenstap en krijgt geen eigen scherm (`DESIGN P11`). De knop heet daarom naar wat hij krijgt, en houdt één
bezig-tekst.

Daar volgen drie beloftes uit:

1. Een fout is te zien op het scherm waar de gebruiker hem kan oplossen. Daarom gaat de poort pas open als de key geaccepteerd
   is (uitzonderingen: BG-02 en BG-03).
2. Opnieuw proberen maakt niets dubbel (uitzondering: BG-04).
3. Een haperende server stuurt niemand terug naar het eerste scherm. In de woorden van de code: "a hiccup must not send a
   person back to the first screen".

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| Eerste start | – | first start, onboarding, `first-start.ts` | Alles wat gebeurt tot de gebruiker in zijn eerste project staat. |
| Welkomscherm | "What are you working on?" | `Onboarding`, testid `welcome`, adres `#/welkom` | Het ene scherm van de eerste start. |
| Poort | – | gate, `needsFirstStart`, `gated` | De regel die bepaalt of iemand het welkomscherm ziet of de app. Dicht: het welkomscherm. Open: de app. |
| My agent | "My agent" | persoonlijk brein, `Mijn agent` op schijf | De eigen map van de gebruiker, waar elk project in staat. |
| Eerste project | – | werkmap `10 Projects/<map>/` | Het project dat de gebruiker op het welkomscherm een naam geeft. |
| Bonzai Key | "Bonzai Key" | LiteLLM virtual key | Wat de beheerder aan de gebruiker geeft. |
| Stand van de key | – | `keyMode`: `user` of `workspace` | Eén key per persoon, of één per project. De build bepaalt het. |
| Starter | "Start with" | `STARTERS`, `project-starters` | Een voorzet voor naam, uiterlijk en instructies van een project. |
| Uiterlijk | "Color and icon" | look | De kleur en het icoon van een project. |
| Hoofdmap | – | `resolveDefaultFolder`, standaardmap | De map `BonzaiWork` waarin My agent komt. |
| Skelet | – | `ShellSkeleton` | De vorm van de app zonder inhoud, zolang ze laadt. |
| Alleen-lezen | "This device is read-only…" | `readOnly` | Dit venster mag op de server niets wijzigen. |
| Server zonder My agent | – | `capabilities.brains` uit, "zonder breinen" | Een server die My agent niet kan maken of bewaren. De app houdt hem daarvoor als ze op die vraag geen antwoord kreeg, een nee, of het antwoord dat de server nog start. Het zegt niets over of de gebruiker al een My agent heeft. |

Woorden die meer dan één ding betekenen:

- **Mijn agent en My agent** zijn hetzelfde. `Mijn agent` is de opgeslagen naam en de naam van de map: dat zijn gegevens en
  ze blijven Nederlands. De app toont overal "My agent" (`V3-2`).
- **Server** is in deze specificatie de lokale server van BonzaiWork. De rij "Server" op het welkomscherm toont het adres
  van LiteLLM.
- **"Begin"** is de oude naam van de knop. Documenten en opmerkingen in de code gebruiken hem nog (K2).

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Een nieuwe gebruiker komt met alleen een naam en een Bonzai Key in een werkend project (`O3`).
- **D-2** Wie de app gebruikt, heeft altijd een My agent en minstens één project gemaakt (`S3`, `D1`, `V1`; uitzondering:
  BG-14).
- **D-3** Een afgebroken of mislukte eerste start is af te maken zonder rommel achter te laten (`code`; uitzonderingen: BG-04 en
  RG-18).
- **D-4** Een storing brengt een bestaande gebruiker niet naar het welkomscherm (`code`).
- **D-5** Kan de eerste start hier niet, dan zegt het scherm waarom en wie het kan oplossen, en begint er niets (`P14`,
  `DESIGN P4`).

**Bewust niet gebouwd**

| Wat | Waarom niet | Herkomst |
|---|---|---|
| Het adres van LiteLLM vragen | Het zit in de build. Eén build hoort bij één LiteLLM-installatie | `O3` |
| My agent als keuze, of een eigen scherm daarvoor | My agent is verplicht; de stap is van het systeem, niet van de gebruiker | `V1`, `DESIGN P11` |
| Een bestaande map als My agent aanwijzen | Een extra stap die het plan niet noemt. Bouwen als het nodig blijkt | `P6` |
| Een instelling voor de hoofdmap | Ze telde alleen bij de eerste start, en dan waren de instellingen niet te bereiken | `A20`, `G32` |
| Bij het eerste project al teamkennis kiezen | Een wens van een tester, niet opgepakt; reden niet vastgelegd. Teamkennis staat in de eerste release bovendien uit | werklijst, E1 |
| Een overgang voor wie al projecten of een oude agent had | Er waren geen gebruikers | `V4`, `G17` |
| Een schakelaar voor dit scherm | My agent is verplicht zonder schakelaar (`V7`), en de schermen zijn in één keer vervangen (V2-1, later V3-1). Dit wijkt af van de regel in `AGENTS.md` | `V7` |
| Een rondleiding of uitleg | Het scherm toont wat er is en legt zichzelf niet uit | `DESIGN P1` |
| My agent door de server laten maken bij het starten | Alleen de app doet het, via het welkomscherm; reden niet vastgelegd | `code` |

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Nieuwe gebruiker | Geeft een naam, kiest eventueel een starter en uiterlijk, plakt de Bonzai Key, klikt één keer. |
| Terugkerende gebruiker | Ziet het welkomscherm alleen als zijn key weg is (stand `user`), zijn laatste project weg is, of de lijst van My agent verloren ging. |
| Beheerder | Geeft de gebruiker een Bonzai Key. Naar hem verwijzen de meldingen bij een geweigerde key, alleen-lezen en een te oude server. |
| Bouwer van een build | Bakt het adres van LiteLLM in (`BONZAIWORK_LITELLM_BASE_URL`) en kiest de stand van de key (`BONZAIWORK_KEY_MODE`). |
| De server | Controleert en bewaart de key, maakt de projectmap, richt My agent in. |
| De smoketest | Doorloopt de eerste start in de verpakte Linux-app en steunt op vaste namen van velden (FR-062). |
| De AI | Heeft geen rol tot de eerste sessie. |

## 6. Gebruikersverhalen en acceptatiescenario's

Volgorde op prioriteit. Zonder P1 komt een nieuwe gebruiker de app niet in, of raakt een bestaande gebruiker eruit.

### US-1 Beginnen met een naam en een key (P1)

Een nieuwe gebruiker heeft de app geïnstalleerd en een Bonzai Key gekregen, en wil aan het werk.

**Waarom P1.** Dit is de enige weg de app in.
**Los te toetsen.** `onboarding.test.tsx` tegen de lege demo, en de smoketest van de verpakte app. Met de hand: de demo openen
met `?demo=leeg`. De demo bewaart haar stand: voor een nieuwe eerste start moeten eerst haar gegevens in de browser weg.

1. **Gegeven** een nieuwe installatie, **wanneer** de app klaar is met laden, **dan** toont ze het welkomscherm op `#/welkom`,
   zonder zijbalk en tabbladen, met de cursor in het veld "Name".
2. **Gegeven** het welkomscherm, **dan** staan er van boven naar beneden: het merkteken met "Bonzai", de titel "What are you
   working on?", "Name" met de uiterlijktegel ervoor, "Start with" met vier starters, "Bonzai Key", de dichte rij "Technical
   details", en de knop "Create project".
3. **Gegeven** een naam en een geldige key, **wanneer** de gebruiker op "Create project" klikt, **dan** heet de knop
   "Creating project…", zijn de velden uit, en ontstaan My agent en het project.
4. **Gegeven** de stand `user`, **dan** wordt eerst de key gekoppeld en ontstaan daarna My agent en het project. Eén key
   geldt voor beide.
5. **Gegeven** de stand `workspace`, **dan** ontstaan eerst My agent en het project, en krijgen ze daarna allebei dezelfde
   key (`O1`).
6. **Wanneer** alles gelukt is, **dan** staat de gebruiker in het nieuwe project (`#/p/<id>`), dat nog geen sessie heeft, met
   de cursor in de composer als hij een muis of trackpad gebruikt.
7. **Gegeven** een nieuwe installatie, **wanneer** de eerste start voltooid is, **dan** staat My agent op schijf in
   `<thuismap>/BonzaiWork/Mijn agent`, en het project in `10 Projects/<map>/` daarin, met een hubnotitie en een regel in
   `_system/Index.md`.
8. **Gegeven** een gevuld formulier, **wanneer** de gebruiker in het keyveld op Enter drukt, **dan** gebeurt hetzelfde als met
   de knop.
9. **Gegeven** een lege naam, **wanneer** hij klikt, **dan** staat onder de naam "Give the project a name.", staat de cursor
   daar, en is er niets gemaakt.
10. **Gegeven** een naam maar geen key, **dan** staat onder het keyveld "Paste the Bonzai Key your administrator gave you.",
    staat de cursor daar, en is er niets gemaakt.
11. **Gegeven** een eerste start die loopt, **wanneer** hij nog eens klikt of Enter drukt, **dan** start er geen tweede.

### US-2 De key wordt niet geaccepteerd (P1)

De gebruiker plakt een verkeerde of ingetrokken key, of LiteLLM is niet te bereiken.

**Waarom P1.** Een foute key is de meest waarschijnlijke fout van een nieuwe gebruiker, en zonder key werkt er niets.
**Los te toetsen.** `onboarding.test.tsx` (geweigerde key in beide standen). Voor een onbereikbare LiteLLM is geen test van dit
scherm gevonden.

1. **Gegeven** een key die LiteLLM weigert, **dan** blijft het welkomscherm staan, met onder het keyveld "This Bonzai Key is
   rejected. Ask your administrator for a new one." en een leeg keyveld. De cursor hoort dan in dat veld te staan, maar komt er
   volgens de code niet (BG-13).
2. **Gegeven** de stand `user`, **dan** is er na die weigering nog niets gemaakt.
3. **Gegeven** de stand `workspace`, **dan** bestaan My agent en het project al, zonder key. **Wanneer** de gebruiker een goede
   key plakt en opnieuw klikt, **dan** wordt alleen die gekoppeld, aan allebei, en komt er geen tweede project.
4. **Gegeven** een LiteLLM die niet antwoordt, **dan** staat onder het keyveld "The AI service is not reachable. Try again
   later." Het verdere verloop is als bij een geweigerde key.
5. **Wanneer** de gebruiker in het keyveld typt, **dan** verdwijnt de fout onder dat veld.
6. **Gegeven** de stand `workspace` en een geweigerde key, **wanneer** hij de app opnieuw laadt in plaats van een nieuwe key te
   plakken, **dan** is de poort open en komt hij in een app waarin My agent en het project geen key hebben (`G18`, BG-01).

### US-3 Verder na een fout halverwege (P1)

Er gaat iets mis nadat een deel al gemaakt is.

**Waarom P1.** Zonder hervatten zou een tweede poging een tweede My agent proberen te maken, of vastlopen.
**Los te toetsen.** `onboarding.test.tsx` (mislukte registratie, ongeldige naam) en `packages/bonzaiwork-brains/test/`.

1. **Gegeven** een map `Mijn agent` die als project bestaat maar nog niet als My agent is ingericht, **wanneer** de gebruiker
   opnieuw klikt, **dan** wordt dat project My agent en gaat de eerste start door.
2. **Gegeven** een My agent die al klaar is, **dan** slaat een nieuwe poging die stap over.
3. **Gegeven** een fout voordat de key gebruikt is, **dan** staat de key nog in zijn veld: nog een klik is genoeg.
4. **Gegeven** een naam waar geen map van te maken is, zoals "...", **dan** staat onder de naam "This name cannot be used for a
   folder. Use letters or numbers." My agent bestaat dan al en blijft.
5. **Gegeven** een naam die al in gebruik is, **dan** staat onder de naam "A project with this name already exists, perhaps
   among the archived projects. Choose another name." Dat geldt ook voor de naam "Mijn agent".
6. **Gegeven** een server die nog opstart, **wanneer** de gebruiker klikt, **dan** wacht de app eerst zelf. Wat er daarna boven
   de knop staat, hangt af van wat er hapert (afgeleid):
   - komt er binnen 30 seconden geen antwoord, dan staat er de zin van scenario 7, ook als de server alleen nog bezig is met
     starten;
   - zegt de server dat hij nog start en komt de engine niet op gang, dan staat er "Bonzai could not start. Close Bonzai and open
     it again.";
   - zegt de server steeds meteen dat hij nog start terwijl de engine al draait, dan staat er "Bonzai is still starting. Try
     again in 30 seconds."

   De laatste twee komen bij de eerste start naar verwachting niet voor. De knop is alleen aan als het deel van de server voor My
   agent bij het openen al antwoord gaf, en dan zegt dat deel niet meer dat het nog start.
7. **Gegeven** een server die wegvalt, **dan** staat boven de knop "The local server is not reachable. Check that Bonzai is
   still running."
8. **Gegeven** de stand `user`, een geaccepteerde key en daarna een fout, **dan** is het keyveld weg en gebruikt de volgende
   poging de gekoppelde key.

### US-4 Alleen naar het welkomscherm als het nodig is (P1)

Een bestaande gebruiker opent de app en wil zijn werk zien, niet het begin.

**Waarom P1.** Iemand die ten onrechte het welkomscherm ziet, denkt dat zijn werk weg is.
**Los te toetsen.** `gate.test.ts` voor de regel. Het heen en weer sturen zelf heeft geen test.

1. **Gegeven** een key, My agent en een project daarnaast, **wanneer** de app opent, **dan** toont ze de gevraagde pagina.
2. **Gegeven** geen My agent, **dan** is de poort dicht, ook als er al projecten zijn.
3. **Gegeven** My agent als enige project, **dan** is de poort dicht.
4. **Gegeven** een lijst van projecten of van My agent die niet binnenkomt, **dan** stuurt de app niemand terug en opent ze.
   Dat geldt ook voor een nieuwe gebruiker (BG-14).
5. **Gegeven** de stand `user` zonder gekoppelde key, **dan** gaat elk adres naar het welkomscherm, ook dat van een project.
6. **Gegeven** een dichte poort omdat My agent of een project ontbreekt, **wanneer** de gebruiker het adres van een project
   opent, **dan** toont de app die pagina; alleen de pagina's buiten een project gaan naar het welkomscherm.
7. **Gegeven** een projectadres dat de poort tegenhield, **wanneer** de poort opengaat zonder dat het formulier een nieuw
   project opende, **dan** komt de gebruiker op dat adres. Was er geen projectadres onthouden, dan komt hij op Voor jou. Opende
   het formulier wel een nieuw project, dan blijft hij daar (afgeleid).
8. **Gegeven** een open poort, **wanneer** iemand zelf `#/welkom` opent, **dan** komt hij op Voor jou.
9. **Gegeven** een voltooide eerste start, **wanneer** de gebruiker teruggaat, **dan** komt hij niet op het welkomscherm.

### US-5 De eerste start kan hier niet (P2)

De app draait op een plek waar My agent niet gemaakt kan worden.

**Waarom P2.** In de desktop-app hoort dit niet voor te komen; als het toch gebeurt, moet de gebruiker weten wat hij kan doen.
**Los te toetsen.** `onboarding.test.tsx` (alleen-lezen, een server zonder My agent, geen map bekend).

1. **Gegeven** alleen-lezen, **dan** is "Create project" uit en staat er "This device is read-only. Ask this computer’s
   administrator for access." Enter begint ook niets. **[OP SLOT]**
2. **Gegeven** een server zonder My agent, **dan** is de knop uit en staat er "This server cannot create your agent, and without
   an agent there can be no project. Open Bonzai on your own computer, or ask your administrator to update the server.", met
   "Retry". Er wordt niets begonnen, ook geen key gekoppeld (`P14`). **[OP SLOT]**
3. **Wanneer** de gebruiker dan op "Retry" klikt, **dan** laadt de hele pagina opnieuw, omdat de app maar één keer vraagt wat
   de server kan.
4. **Gegeven** een server zonder project en een app die de thuismap niet kan opvragen (in de praktijk alleen bij ontwikkelen in
   een browser met `?server=…`; een build in een gewone browser opent de demo), **wanneer** de gebruiker klikt, **dan** staat
   boven de knop "Bonzai does not yet know where your agent and projects may be stored on this computer. Open
   Bonzai on your own computer, or ask your administrator to set a folder." (`G14`).
5. **Gegeven** een apparaat dat keys niet blijvend kan bewaren, **dan** staat onder het keyveld "Bonzai Keys stay in memory
   only until the app stops." in plaats van de gewone hint.

### US-6 Een starter en een uiterlijk kiezen (P2)

De gebruiker weet nog niet goed hoe hij moet beginnen, of wil zijn project herkennen.

**Waarom P2.** Het helpt, maar een naam is genoeg.
**Los te toetsen.** `look.test.ts` voor het uiterlijk. Voor de naam die de starter volgt is geen test gevonden; met de hand in de
demo.

1. **Gegeven** een lege naam, **wanneer** de gebruiker "Quotes" kiest, **dan** wordt de naam "Quotes" en krijgt de tegel een
   koffertje in jade.
2. **Gegeven** een zelf getypte naam, **wanneer** hij een starter kiest, **dan** blijft zijn naam staan en verandert alleen het
   uiterlijk.
3. **Gegeven** een naam die nog van de starter is, **wanneer** hij een andere kiest, **dan** volgt de naam. Klikt hij de
   gekozen starter nog eens aan, dan vervalt de keuze en is de naam weer leeg.
4. **Gegeven** een gekozen starter, **wanneer** het project ontstaat, **dan** krijgt het de instructies van die starter. Het
   welkomscherm toont die tekst niet (BG-08).
5. **Gegeven** geen starter, **wanneer** hij typt, **dan** kiest de app kleur en icoon uit de naam.
6. **Wanneer** hij op de tegel klikt, **dan** opent "Color and icon" met negen kleuren en twaalf iconen. Na een eigen keuze
   veranderen naam en starter het uiterlijk niet meer.

### US-7 Terug bij het begin zonder verlies (P2)

De app kan niet meer lezen wat My agent was, terwijl de bestanden er nog staan.

**Waarom P2.** Het is zeldzaam, maar zonder uitleg lijkt al het werk weg (`G82`).
**Los te toetsen.** Met de hand in de demo, met `?opslag=kwijt`. In de echte app: de app sluiten, `brains.json` en de laatste goede
kopie onleesbaar maken, en opnieuw starten. Voor de melding op dit scherm is geen test gevonden; `brains.test.ts` van de demo
toetst alleen dat de lijst dan leeg is met de juiste melding.

1. **Gegeven** een verloren lijst, **wanneer** de app opent, **dan** staat onder de titel "Bonzai could not read your team
   knowledge and My agent settings. Your folders and notes are still there."
2. **Gegeven** die melding, **wanneer** de gebruiker een naam invult en klikt, **dan** wordt het bestaande project `Mijn agent`
   weer My agent, met zijn eigen bestanden, en komt het nieuwe project erbij (afgeleid). Mislukt alleen het nieuwe project,
   bijvoorbeeld omdat de naam al bestaat, dan opent de app binnen 10 seconden toch (BG-03).
3. **Gegeven** een lijst met een goede kopie, **dan** komt het welkomscherm niet: de server herstelt haar zelf
   ([my-agent-opslag](../my-agent-opslag/spec.md)).

### US-8 Later terug op het welkomscherm (P2)

De gebruiker haalt zijn key of zijn laatste project weg.

**Waarom P2.** Het is een gevolg van de poort, geen doel.
**Los te toetsen.** Met de hand. Er is geen test voor.

1. **Gegeven** de stand `user`, **wanneer** de gebruiker zijn key in de instellingen loskoppelt, **dan** komt het welkomscherm
   terug. Het vraagt een key én een projectnaam, ook als er al projecten zijn (afgeleid, BG-02).
2. **Gegeven** één project naast My agent, **wanneer** hij dat verwijdert, **dan** komt het welkomscherm terug (afgeleid). My
   agent blijft; alleen een nieuw project ontstaat. De map van het verwijderde project staat er nog (RG-17).
3. **Gegeven** scenario 2 in de stand `user` met een gekoppelde key, **dan** ontbreken het keyveld en "Technical details".
4. **Gegeven** één project naast My agent, **wanneer** hij dat archiveert, **dan** blijft de poort open: een gearchiveerd
   project telt mee (afgeleid).

### US-9 Wachten tot de app er is (P2)

**Waarom P2.** Een leeg of springend venster leest als kapot.
**Los te toetsen.** Met de hand; een test van de laadvolgorde is niet gevonden.

1. **Gegeven** een app die start, **dan** staat er meteen het skelet, met voor een schermlezer "Connecting to Bonzai".
2. **Gegeven** een server die nog niet antwoordt, **dan** zoekt de desktop-app hem tot 20 keer, met een halve seconde ertussen,
   en start ze hem na de eerste mislukking één keer opnieuw.
3. **Gegeven** een server die niet komt, **dan** toont de pagina alleen "The local server is not reachable. Check that Bonzai is
   still running.", zonder knop (BG-09).
4. **Gegeven** een server die er is maar zijn stand niet geeft, **dan** staat er "The local server is not responding", een zin
   met de reden en "Retry". Dan vraagt de app het opnieuw.

### US-10 Een build controleren (P3)

De bouwer wil weten dat een verpakte app een nieuwe gebruiker binnenlaat, met het juiste adres.

**Waarom P3.** Het gaat over de levering, niet over de gebruiker.
**Los te toetsen.** De smoketest in de CI (Linux).

1. **Gegeven** een verpakte app met een leeg profiel, **wanneer** de smoketest start, **dan** verschijnt het welkomscherm, is de
   paginatitel van het venster "Bonzai" en staat bij "Technical details" › "Server" precies het ingebakken adres.
2. **Wanneer** hij een naam en een key invult en klikt, **dan** komt hij in het project, is er precies één My agent op
   `BonzaiWork/Mijn agent` in dat profiel, staat het project in `10 Projects/`, is de key gekoppeld (in `workspace` aan allebei),
   en krijgt een bericht in het project antwoord.
3. **Gegeven** een andere waarde dan `user` of `workspace` voor `BONZAIWORK_KEY_MODE`, **dan** stopt de build (`O1`).

## 7. Functionele eisen

"Het systeem" is BonzaiWork: de app en de server samen.

### A. Opstarten

- **FR-001** Het systeem toont een skelet zolang de stand van de server, de lijst van projecten of de lijst van My agent en
  teamkennis nog laadt. Zo ziet niemand kort het verkeerde scherm (`code`).
- **FR-002** Het skelet staat er al voordat de app zelf geladen is, in het thema dat op dit apparaat gekozen is (`code`).
- **FR-003** Bij het starten vraagt de app één keer wat de server kan, en ze wacht hoogstens 5 seconden op antwoord. Geen
  antwoord, of het antwoord dat de server nog start, leest ze als "kan het niet". Ze wacht dan niet langer en vraagt het niet
  opnieuw (afgeleid; gevolg: BG-05). Tot de vraag klaar is, staat het skelet er (`code`).
- **FR-004** Geeft de server zijn stand niet, dan toont het systeem "The local server is not responding", de reden en "Retry",
  in plaats van het welkomscherm (`code`).

### B. De poort

- **FR-005** In de stand `user` is de poort dicht zolang er geen key gekoppeld is. Ze geldt dan voor elk adres (`code`).
- **FR-006** De poort is dicht zolang er geen My agent is, ook als er al projecten zijn (`V1`, `code`).
- **FR-007** De poort is dicht zolang er naast My agent geen project is. My agent telt niet als project (`code`).
- **FR-008** Op een server zonder My agent geldt een oudere regel: de poort is alleen dicht als er geen enkel project is. Daar
  is geen My agent om op te wachten (`code`).
- **FR-009** Is een lijst onbekend, omdat ze laadt of mislukte, dan is de poort daar niet dicht om (`code`; reden: §2, belofte
  3; prijs: BG-14).
- **FR-010** Een gearchiveerd project telt mee als project (`code`; reden niet vastgelegd).
- **FR-011** Een project waarvan de naam én de map (het laatste deel van het pad) allebei precies "OpenWork Chat" zijn, telt niet
  mee en is nergens in de app te zien. De schil van OpenWork maakt dat project bij een eerste start zelf. Het is niet van de
  gebruiker, en zonder deze regel zou een verse installatie al een project hebben (`A18`, `G41`; gevolg: RG-20).
- **FR-012** Ontbreekt My agent of een project, dan geldt de poort voor de pagina's buiten een project: Voor jou, Taken, opnames,
  sessies, een nieuwe sessie, projecten, routines, instellingen, My agent en `#/welkom`. Het adres van een project en een
  onbekend adres blijven bereikbaar (`code`; reden niet vastgelegd).
- **FR-013** Een adres met een project erin dat de poort tegenhoudt, wordt onthouden en na de poort geopend. Andere adressen
  worden niet onthouden; dan opent Voor jou. Het onthouden adres overleeft een herstart niet (`code`).
- **FR-014** Opende het formulier al een nieuw project, dan vervangt de poort die bestemming niet (`code`).
- **FR-015** Het welkomscherm komt niet in de stapel van terug en vooruit (`code`).

### C. Het welkomscherm

- **FR-016** Er is één scherm, in beide standen van de key (`code`).
- **FR-017** Het scherm heeft geen zijbalk, tabbladen of titelbalk. In de desktop-app verplaatst een strook van 40 pixels
  bovenaan het venster (`code`).
- **FR-018** De titel is de vraag "What are you working on?". Er staat geen zin die het scherm uitlegt (`DESIGN P1`,
  `DESIGN P2`).
- **FR-019** In de demo staat naast de naam van de app "Demo", zodat niemand voorbeeldgegevens voor echte houdt (reden afgeleid
  uit de code). **[DEMO]**
- **FR-020** Het veld "Name" heeft de plaatshouder "For example, Quotes 2026", krijgt bij het openen de cursor en neemt
  hoogstens 80 tekens aan.
- **FR-021** Het keyveld heet "Bonzai Key", met de plaatshouder "sk-…" en de hint "Your administrator gave this to you." De app
  noemt geen leverancier. De hint staat alleen hier, omdat niets anders vertelt waar de key vandaan komt (`code`).
- **FR-022** Kan het apparaat keys niet blijvend bewaren, dan is de hint "Bonzai Keys stay in memory only until the app stops."
  (`code`).
- **FR-023** Het keyveld staat er altijd in de stand `workspace`, en in `user` alleen zolang er geen key gekoppeld is. Staat
  het er, dan is het verplicht (`code`).
- **FR-024** De key is verborgen terwijl de gebruiker typt, met een knop "Show Bonzai Key" of "Hide Bonzai Key". Wat er verder
  met de key gebeurt: [litellm-en-keys](../litellm-en-keys/spec.md).
- **FR-025** Het systeem vraagt het adres van LiteLLM niet (`O3`). Het staat achter de rij "Technical details", bij "Server",
  omdat het een technisch feit is dat niemand nodig heeft om te beginnen (`DESIGN P3`). Zonder keyveld ontbreekt de rij.
- **FR-026** De knop heet "Create project", dezelfde naam als overal waar een project ontstaat (`A5`, `W15`).
- **FR-027** De knop is alleen uit tijdens het werk, bij alleen-lezen en op een server zonder My agent. Een leeg veld zet hem niet
  uit; dat geeft na de klik een fout bij het veld (`code`).
- **FR-028** Enter volgt dezelfde regel als de knop. Zonder die controle zou Enter in het keyveld een uitgezette knop omzeilen
  (`code`).
- **FR-029** Het scherm vraagt niet waar My agent komt, wie het project mag zien, of het met een team werkt, en toont geen
  klant of instructies. Het eerste project is altijd alleen van de gebruiker (`P6`, `code`).

### D. Starters en uiterlijk

- **FR-030** De starters zijn "Quotes", "Customer support", "Marketing" en "Finance". Hoogstens één is gekozen, en nog eens
  klikken wist de keuze. Hun uiterlijk en instructies staan in [projecten](../projecten/spec.md) (FR-052).
- **FR-031** Een starter vult de naam alleen als het veld leeg is of nog precies de naam van de vorige starter bevat. Zo gaat
  eigen tekst niet verloren (`code`).
- **FR-032** De instructies van de gekozen starter worden de instructies (`AGENTS.md`) van het eerste project, tenzij
  de map van dat project al een `AGENTS.md` heeft (RG-17). Zonder starter komt er geen eigen tekst in (`code`).
- **FR-033** De volgorde voor het uiterlijk is: eigen keuze, dan starter, dan wat de naam suggereert. De regels voor namen staan
  in [projecten](../projecten/spec.md) (FR-049 en FR-050). Kleur en icoon zijn samen één keuze: kiest de gebruiker alleen een
  kleur, dan ligt ook het icoon van dat moment vast. Terug naar automatisch kan op dit scherm niet (`code`; reden niet
  vastgelegd).
- **FR-034** De tegel voor de naam toont het uiterlijk meteen en opent "Color and icon". Dat kan bij het maken van een project
  alleen hier; in "New project" is het uiterlijk automatisch (`code`; reden voor het verschil niet vastgelegd).

### E. Wat "Create project" doet

- **FR-035** Het systeem controleert eerst de naam en dan de key op leeg zijn, en maakt niets als er iets ontbreekt (`code`).
- **FR-036** De volgorde in `user` is: key koppelen, My agent, project. Zo ontstaat er niets met een key die niet werkt (`code`).
- **FR-037** De volgorde in `workspace` is: My agent, project, key op het project, key op My agent. Een key hangt daar aan een
  project, dus dat moet eerst bestaan. My agent krijgt hem ook, anders werken sessies daar niet (`O1`, `code`).
- **FR-038** My agent komt altijd vóór het eerste project, omdat elk project een map in My agent is (`D1`).
- **FR-039** Voor My agent gebruikt het systeem wat er al is: eerst een bestaande My agent, dan een niet gearchiveerd project dat
  precies `Mijn agent` heet en nog niet als My agent is ingericht, en maakt er anders een (`code`; gevolg: RG-05).
- **FR-040** Een nieuwe My agent heet op schijf `Mijn agent` en krijgt een violette lamp als uiterlijk. Wat erin staat, komt uit
  het meegeleverde sjabloon (`S3`); zie [my-agent](../my-agent/spec.md).
- **FR-041** De hoofdmap is, in deze volgorde (`code`):
  1. de map `BonzaiWork` waar een bekend project direct in staat;
  2. `BonzaiWork` in de thuismap die uit het pad van een bekend project blijkt;
  3. `BonzaiWork` in de thuismap die de desktop-app geeft.
- **FR-042** Is geen van drieën bekend, dan maakt het systeem niets en zegt het "Bonzai does not yet know where your agent and
  projects may be stored on this computer. Open Bonzai on your own computer, or ask your administrator to set a folder." De gewone
  zin over een ontbrekende map past hier niet: die verwijst naar instellingen die achter dit scherm liggen (`G14`, `code`).
- **FR-043** Het eerste project staat in `10 Projects/<map>/` in My agent. Hoe een naam een map wordt, staat in
  [projecten](../projecten/spec.md).
- **FR-044** My agent en een nieuw project krijgen het standaardmodel dat de app op het moment van de klik kent: "Auto · Executor"
  als de key de vier Bonzai-modellen biedt, anders het standaardmodel van de build als de key dat biedt, anders het eerste model
  (afgeleid).
  - Bij de eerste klik zonder gekoppelde key kent de app nog geen modellen. My agent en het project ontstaan dan zonder
    standaardmodel, in beide standen.
  - Was de key al gekoppeld, zoals bij een nieuwe poging in `user` (US-3, scenario 8) of na het verwijderen van het laatste
    project (US-8, scenario 3), dan heeft wat er ontstaat meteen een standaardmodel.
  - Bij het eerste laden van de projecten waarin de key modellen biedt, kijkt het systeem één keer per project. Heeft het project
    geen standaardmodel en zijn de vier Bonzai-modellen erbij, dan wordt "Auto · Executor" het standaardmodel. Zijn ze er niet
    alle vier, dan blijft een project zonder standaardmodel zo, ook als die modellen er later bij komen, en kiest elke nieuwe
    sessie haar startmodel. Zie [modellen](../modellen/spec.md).
- **FR-045** Er loopt hoogstens één eerste start tegelijk in een venster (`code`).
- **FR-046** Tijdens het werk toont de knop één tekst, "Creating project…". De stappen zijn niet apart te zien (`DESIGN P11`).
- **FR-047** De app ververst de lijsten waar de poort naar kijkt pas als de key geaccepteerd is, en die van My agent als laatste.
  Eerder zou het scherm verdwijnen voordat een fout met de key te zien is (`code`; uitzondering: BG-03).
- **FR-048** Na afloop onthoudt de app het nieuwe project als laatst gebruikt, opent ze het, en zet ze de cursor in de composer.
  Dat laatste alleen met een muis of trackpad (`code`).
- **FR-049** Er ontstaat geen sessie. Die begint met het eerste bericht; zie [sessies](../sessies/spec.md).

### F. Fouten en hervatten

- **FR-050** Een fout staat bij het veld waar hij over gaat, en anders boven de knop, zodat de gebruiker ziet wat hij moet
  veranderen (`code`, naar `DESIGN` C6).

| Wat er misgaat | Waar | Wat de app zegt |
|---|---|---|
| Naam leeg | naam | "Give the project a name." |
| Geen map van te maken | naam | "This name cannot be used for a folder. Use letters or numbers." |
| Te lang | naam | "This name is too long. Keep it to 80 characters or fewer." |
| Bestaat al | naam | "A project with this name already exists, perhaps among the archived projects. Choose another name." |
| Key leeg, of niet de vorm van een key | key | "Paste the Bonzai Key your administrator gave you." |
| Key geweigerd | key | "This Bonzai Key is rejected. Ask your administrator for a new one." |
| LiteLLM niet bereikbaar | key | "The AI service is not reachable. Try again later." |
| Geen map bekend | boven de knop | de zin uit FR-042 |
| Server zegt steeds meteen dat hij nog start, terwijl de engine draait | boven de knop | "Bonzai is still starting. Try again in 30 seconds." |
| Server zegt dat hij nog start, en de engine start niet | boven de knop | "Bonzai could not start. Close Bonzai and open it again." |
| Server weg, of geen antwoord binnen 30 seconden | boven de knop | "The local server is not reachable. Check that Bonzai is still running." |
| Niet toegestaan | boven de knop | "This computer is read-only." |
| Er is al een My agent | boven de knop | "You already have My agent." |
| My agent is er niet | boven de knop | "Your agent is not ready yet. Refresh the page and try again." |
| Iets anders | boven de knop | de zin die de app voor die fout heeft, anders die van de server, anders "The local server refused this request (error <nummer>)." of "Something went wrong. Try again." |

- **FR-051** Is een veld leeg bij de klik, dan staat de cursor daarna in dat veld (`code`). Na een geweigerde key of een
  onbereikbare LiteLLM komt de cursor niet in het keyveld (BG-13, OV-10).
- **FR-052** Typen in een veld haalt de fout onder dat veld weg. Vult een starter de naam, dan blijft een fout onder de naam staan
  tot de gebruiker typt of opnieuw klikt (`code`; BG-15).
- **FR-053** De key verlaat zijn veld pas op het moment dat hij gebruikt wordt. Een fout daarvoor vraagt hem dus niet opnieuw
  (`code`).
- **FR-054** Een nieuwe poging vraagt de server eerst of er al een My agent is, of een half ingerichte, en hergebruikt die. Een
  project waarvan alleen de key geweigerd werd, wordt hergebruikt doordat het open scherm het onthoudt. Dat zoekt de app niet op
  de server op: na opnieuw laden is het vergeten (`code`).
- **FR-055** De voortgang wordt niet bewaard. Na opnieuw laden bepaalt alleen wat er op de server staat of en waar de eerste start
  verdergaat (`code`).
- **FR-056** Bij een verzoek dat de server weigert omdat hij nog start, wacht de app tot de engine draait en probeert ze het
  hoogstens twee keer opnieuw voordat de gebruiker iets ziet (`code`). Dit geldt niet voor de vraag bij het starten (FR-003).
  Drie dingen beperken het verder (afgeleid):
  - Een verzoek dat binnen 30 seconden geen antwoord krijgt, breekt de app af zonder nieuwe poging. De server houdt een verzoek
    tijdens het starten ook 30 seconden vast en begint later te tellen, dus dan is de app eerst.
  - Ze wacht op de engine, niet op de rest van de server. Draait de engine al, dan volgen de herhalingen meteen.
  - Start de engine niet, dan mislukt elk volgend verzoek dat zo geweigerd wordt meteen. Het welkomscherm heeft geen knop om de
    engine opnieuw te proberen; de gebruiker sluit de app en opent haar weer.

### G. Wanneer het niet kan

- **FR-057** Bij alleen-lezen is de knop uit, met "This device is read-only. Ask this computer’s administrator for access."
  (`DESIGN P4`). **[OP SLOT]**
- **FR-058** Op een server zonder My agent is de knop uit, met "This server cannot create your agent, and without an agent there
  can be no project. Open Bonzai on your own computer, or ask your administrator to update the server." en "Retry". Er wordt niets
  begonnen, ook geen key gekoppeld: eerder koppelde het scherm eerst de key en liep het daarna vast (`P14`). **[OP SLOT]**
- **FR-059** "Retry" laadt daar de hele pagina opnieuw, omdat de app alleen bij het starten vraagt wat de server kan (`code`).
- **FR-060** Is de lijst van My agent en teamkennis onleesbaar en is er geen goede kopie, dan zegt het scherm dat de mappen en
  notities er nog zijn. Het formulier werkt gewoon (`G82`).
- **FR-061** De app raadt niet uit de mappen op schijf welke My agent er was; ze kijkt alleen naar projecten die de server kent
  (`G82`, FR-039).

### H. Vaste namen

- **FR-062** Deze namen (testids) zijn een afspraak met de smoketest en veranderen niet: `project-name`, `litellm-key-input`,
  `litellm-key-submit`, `litellm-server`, en na de landing `composer-input`, `composer-send`, `help-menu` en `chat-messages`. Ook
  het kenmerk `data-role="assistant"` op een antwoord van de AI hoort erbij. Het adres bij `litellm-server` is ook in de pagina aanwezig als "Technical details" dicht is (`apps/bonzaiwork/README.md`, `code`).

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** Geen verlies | Geen stap van de eerste start verwijdert of vervangt bestaande bestanden; het sjabloon schrijft in My agent alleen wat ontbreekt. Een bestaande `AGENTS.md` zonder de kop van het sjabloon blijft staan en krijgt de tekst van het sjabloon eronder | Tests van `packages/bonzaiwork-brains`; zie [my-agent](../my-agent/spec.md) |
| **NFR-02** Niets dubbel | Een nieuwe poging in hetzelfde scherm maakt geen tweede My agent of project | `onboarding.test.tsx`; uitzondering BG-04 |
| **NFR-03** Veiligheid van de key | De getypte key komt niet in de toestand van de app, en verlaat het veld één keer. Wachtwoordbeheerders worden gevraagd het veld over te slaan | Gebouwd in het keyveld; [litellm-en-keys](../litellm-en-keys/spec.md) |
| **NFR-04** Tijden | Vraag wat de server kan: 5 seconden, één poging. Wachten op de engine: elke 1,5 seconde kijken, opgeven na 20 seconden als de engine een fout meldt en anders na 120 seconden. Server zoeken: 20 keer, 500 ms ertussen. Een gewoon verzoek: 30 seconden. De server houdt een verzoek over My agent hoogstens 30 seconden vast tot hij gestart is. Cursor in de composer: eerst 120 ms wachten, dan hoogstens 12 keer kijken met 150 ms ertussen | Waarden in de code |
| **NFR-05** Grenzen | Naam hoogstens 80 tekens. Een key is op de server 8 tot 512 tekens zonder witruimte | `project-folder-name.test.ts`; [litellm-en-keys](../litellm-en-keys/spec.md) |
| **NFR-06** Zelfstandig | De eerste start vraagt geen ander programma en geen account (harde eis E1) | De smoketest op een leeg profiel |
| **NFR-07** Netwerk | Er gaat geen verkeer naar de cloud van OpenWork (harde eis E6) | De smoketest weigert en telt al het verkeer naar buiten |
| **NFR-08** Platformen | macOS, Windows en Linux. Paden volgen het systeem: op Windows met een backslash uit de thuismap | `default-folder.test.ts`; op macOS en Windows **[NIET GEMETEN]** |
| **NFR-09** Toegankelijk | Elk veld heeft een label. Fouten zijn aan het veld gekoppeld en worden voorgelezen. Starters, kleuren en iconen werken met pijltjestoetsen. De tegel heet "Color and icon for <naam>", zonder naam "Color and icon for the project" | Gebouwd; geen toets met een schermlezer gevonden |
| **NFR-10** Ontwerp | Het scherm volgt het ontwerpsysteem: een witte kaart op de steenkleurige achtergrond, een titel van 30 pixels. Het scrolt als het venster laag is | [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |

## 9. Kernbegrippen en toestanden

**Wat de gegevens vasthouden**

| Gegeven | Wat het vasthoudt | Waar het blijft |
|---|---|---|
| Formulier | Naam, starter, uiterlijk, instructies van de starter, key in zijn veld, fout, bezig | Alleen zolang het scherm open is |
| Gemaakt project | Het project waarvan de key geweigerd werd | Alleen zolang het scherm open is |
| Onthouden adres | Het projectadres dat de poort tegenhield | Alleen tot de poort opengaat of de app herlaadt |
| Laatst gebruikt project | Het nieuwe project | Op dit apparaat |
| My agent en het project | Mappen en bestanden | Op schijf, in de hoofdmap |
| Uiterlijk van My agent en het project | Kleur en icoon | Op dit apparaat, niet in de map en niet op de server; zie [projecten](../projecten/spec.md) |

**De app**

| Toestand | Wanneer | Gaat naar |
|---|---|---|
| Skelet | Iets laadt nog | niet bereikbaar, welkomscherm of app |
| Niet bereikbaar | De stand van de server kwam niet | skelet of app, na "Retry" |
| Welkomscherm | De poort is dicht | app, zodra My agent, een project en (in `user`) een key er zijn |
| App | De poort is open | welkomscherm, als de key (in `user`) of het laatste project naast My agent weg is |

**De poort, zonder de key**

| Situatie, in deze volgorde | Poort |
|---|---|
| Projecten onbekend | open |
| Server zonder My agent | dicht bij nul projecten, anders open |
| Lijst van My agent onbekend | open (BG-14) |
| Geen My agent | dicht |
| Alleen My agent | dicht |
| My agent en een ander project | open |

**Het formulier**

| Toestand | Knop | Gaat naar |
|---|---|---|
| Klaar | "Create project", aan | bezig, of fout bij een leeg veld |
| Bezig | "Creating project…", uit; velden uit | het nieuwe project, of fout |
| Fout | "Create project", aan | bezig, verder waar het bleef |
| Alleen-lezen | uit, met reden | – |
| Server zonder My agent | uit, met reden en "Retry" | de pagina laadt opnieuw |

**Na een afgebroken poging**

| Wat er al is | Wat de volgende poging doet |
|---|---|
| Niets | Alles |
| `Mijn agent` als project, nog niet ingericht | Inrichten, project, key |
| My agent, geen project | Project, key |
| My agent en project, key geweigerd (`workspace`), zelfde scherm | Alleen de key, op beide |
| Hetzelfde, maar de app is herladen | Er komt geen volgende poging: de poort is open (BG-01) |

## 10. Succescriteria

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Een nieuwe gebruiker komt met een naam en een key in een werkend project, in de verpakte app | Smoketest op Linux, met een nagebootste LiteLLM | Vaste stap in de CI, alleen in de stand `user`. Voor deze specificatie niet opnieuw gedraaid |
| **SC-02** | Hetzelfde in de stand `workspace` | Smoketest met die stand | Niet gemeten in de verpakte app (`G15`); wel in de tests met de demo |
| **SC-03** | Opnieuw proberen maakt niets dubbel | `onboarding.test.tsx` | Tests geschreven voor een geweigerde key, een mislukte inrichting en een ongeldige naam. BG-04 is niet gedekt |
| **SC-04** | Een storing stuurt geen bestaande gebruiker naar het welkomscherm | `gate.test.ts` | De regel is getoetst; het gedrag van de hele app niet |
| **SC-05** | De eerste start werkt op macOS en Windows | Met de hand of een smoketest per platform | Niet gemeten; alleen de paden zijn in een test nagebootst |
| **SC-06** | Een nieuwe gebruiker begrijpt het scherm zonder hulp | Gebruikerstest met echte gebruikers | Niet gemeten. Wel is de demo doorlopen in de gebruikerstests van fase 7 |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | De naam bestaat alleen uit punten of tekens die wegvallen | Fout onder de naam; My agent is dan al gemaakt |
| **RG-02** | Het eerste project heet "Mijn agent" | Geweigerd als "bestaat al" |
| **RG-03** | De naam of de key staat er met spaties eromheen, of bestaat alleen uit spaties | Spaties aan de randen tellen niet, bij de key ook regeleinden niet; alleen spaties is een leeg veld |
| **RG-04** | Er staat al een map `Mijn agent` in de hoofdmap die de server niet kent | De server gebruikt die map en vult het sjabloon aan zoals in NFR-01 (afgeleid) |
| **RG-05** | De gebruiker had al een eigen project dat `Mijn agent` heet | Dat wordt My agent (`G17`, b) |
| **RG-06** | Er zijn projecten, maar geen My agent | Het welkomscherm vraagt toch een nieuw project; de oude blijven (`G17`, c) |
| **RG-07** | Een project staat al in een map `BonzaiWork` op een andere plek dan de thuismap | My agent komt daar, niet in de thuismap |
| **RG-08** | Een project staat in `…/Mijn agent/10 Projects/` | Die map telt niet als hoofdmap: My agent komt nooit in `10 Projects` |
| **RG-09** | De gebruiker klikt "Create project" en laadt de app opnieuw terwijl het loopt | Wat gemaakt is, blijft. Is er nog geen project, dan komt het welkomscherm terug en gaat een nieuwe poging verder (afgeleid) |
| **RG-10** | De gebruiker werkt met een aanraakscherm | De cursor springt niet naar de composer (reden niet vastgelegd) |
| **RG-11** | De app is alleen-lezen, maar alles bestaat al | De poort is open; de app werkt binnen wat alleen-lezen toelaat |
| **RG-12** **[DEMO]** | De app draait in een gewone browser zonder server | Ze opent de demo. Met `?demo=leeg` begint die bij het welkomscherm, met `?sleutel=gebruiker` in de stand `user` |
| **RG-13** **[DEMO]** | Iemand probeert een key in de demo | Een key moet met `sk-` beginnen, minstens 8 tekens hebben en niet `fout`, `wrong` of `invalid` bevatten. Het scherm zegt dat niet |
| **RG-14** | Vóór de eerste start | De schil van OpenWork maakt zelf een map `OpenWork Chat` in de thuismap. De app verbergt dat project; de map blijft staan |
| **RG-15** | De vier vlaggen van de eerste release staan aan of uit | Het welkomscherm is hetzelfde. Zie [releaseschakelaars](../releaseschakelaars/spec.md) |
| **RG-16** | De key is geweigerd in `workspace`, en de gebruiker verandert daarna de naam, de starter of het uiterlijk voordat hij opnieuw klikt | Het project bestaat al en houdt wat het bij de eerste klik kreeg; alleen de key wordt gekoppeld (afgeleid) |
| **RG-17** | In `10 Projects/` staat al een map met deze naam waar geen project op hangt, bijvoorbeeld van een verwijderd project of van een poging die halverwege stopte | De map wordt het project, met alles erin en met haar eigen schrijfwijze (hoofdletters). Alleen wat ontbreekt komt erbij. Een bestaande hubnotitie en `AGENTS.md` blijven; de instructies van een starter komen er dan niet in, en de app zegt dat niet (afgeleid). Is wat er staat geen echte map maar een bestand of een snelkoppeling, dan telt de naam als "bestaat al" |
| **RG-18** | Een poging stopt nadat de projectmap gemaakt is, en de gebruiker kiest daarna een andere naam | De eerste map en haar regel in `_system/Index.md` blijven staan (afgeleid) |
| **RG-19** | De lijst van My agent en teamkennis is onleesbaar en kan ook niet opzij gezet worden | De laatste goede kopie geldt als die er is. Is die er niet, dan komt het welkomscherm zonder de melding van US-7. In beide gevallen bewaart de server die lijst niet meer tot hij opnieuw start: wat de gebruiker maakt, blijft op schijf, maar na een herstart kan My agent weer onbekend zijn (afgeleid) |
| **RG-20** | De gebruiker noemt zijn eigen project "OpenWork Chat" | Het project ontstaat, maar de app verbergt het. Boven de knop staat "This project no longer exists." Een andere naam werkt wel (afgeleid) |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Is de key in `workspace` geweigerd en laadt de gebruiker opnieuw, dan is de poort open | My agent en het project hebben geen key. Koppelen kan in de instellingen; of een gebruiker dat vindt, is niet nagegaan | Bekend (`G18`), OV-01 |
| **BG-02** | In `user` is alleen een nieuwe key invoeren niet mogelijk: het scherm vraagt ook een projectnaam | Wie zijn key loskoppelt, moet een extra project maken. Kan het apparaat keys niet bewaren, dan geldt dat na elke herstart. Bovendien gaat de poort open zodra de key gekoppeld is, terwijl het project nog gemaakt wordt; een fout daarna, zoals een bestaande naam, is dan niet te zien | Afgeleid uit de code, OV-02 |
| **BG-03** | De lijst van My agent ververst elke 10 seconden vanzelf, en de projecten zodra de gebruiker naar het venster terugkeert en de lijst ouder is dan 15 seconden | Zoekt iemand na een geweigerde key in `workspace` elders de goede op, dan kan het welkomscherm weg zijn bij terugkomst, zonder dat er een key is. Had de gebruiker al projecten maar geen My agent (RG-06, US-7), dan gaat de poort binnen 10 seconden open zodra My agent er is, ook als het nieuwe project nog gemaakt wordt of mislukte. De fout is dan weg en Voor jou opent; My agent en de oude projecten zijn er wel | Afgeleid uit de code, OV-01 |
| **BG-04** | Het project kan ontstaan terwijl de app het niet teruggelezen krijgt, bijvoorbeeld omdat de verbinding met de server net dan wegvalt | De volgende poging meldt dat de naam al bestaat, en het formulier kan niet verder met dat project. Bij My agent speelt dit niet | Afgeleid uit de code, OV-03 |
| **BG-05** | Antwoordt de server niet binnen 5 seconden, of zegt hij dat hij nog start, dan leest de app dat als een server zonder My agent | Het scherm zegt dat de server My agent niet kan maken en verwijst naar de beheerder. Is de server alleen traag, dan is even wachten en "Retry" genoeg. Is het starten van het deel voor My agent mislukt, dan helpt "Retry" niet: dat deel start pas opnieuw als de gebruiker de app sluit en weer opent | Afgeleid uit de code, OV-04 |
| **BG-06** | De zin zonder bekende map zegt "ask your administrator to set a folder" | Die instelling bestaat niet meer, en een instelling op de server is niet gebouwd | Tekst klopt niet (`G14`, `A20`), OV-05 |
| **BG-07** | De melding bij een verloren lijst noemt "team knowledge" ook als teamkennis uit staat | De gebruiker leest over iets wat hij niet heeft | In de code gevonden |
| **BG-08** | De instructies van een starter zijn op het welkomscherm niet te zien | De AI volgt regels die de gebruiker niet las, zoals bedragen afronden op hele euro's. Aanpassen kan later bij de instructies van het project | Zo gebouwd, OV-06 |
| **BG-09** | Komt de server bij het starten helemaal niet, dan staat er alleen een kale zin, zonder knop | De gebruiker moet de app zelf opnieuw openen | In de code gevonden |
| **BG-10** | Mislukt een verversing van de stand op de achtergrond, dan vervangt het scherm "The local server is not responding" het welkomscherm | Wat de gebruiker had ingevuld, is weg | Afgeleid uit de code; geldt voor de hele [app-shell](../app-shell/spec.md) |
| **BG-11** | Wie al een map met notities heeft, kan die niet als My agent aanwijzen | Hij begint met een lege My agent | Bewust (`P6`) |
| **BG-12** | Dat een project in My agent staat, dwingt alleen de app af | Een ander programma kan de server een project elders laten maken | Bewust (`P10`) |
| **BG-13** | Na een fout met de key zet de app de cursor in het keyveld terwijl dat veld nog uit staat | De cursor komt er niet; de gebruiker klikt zelf in het veld | Afgeleid uit de code (FR-051), OV-10 |
| **BG-14** | De poort gaat ook voor een nieuwe gebruiker open als de lijst van projecten of van My agent niet binnenkomt | Hij komt in een app zonder My agent en zonder project, en kan daar geen project maken. Komt de lijst later wel binnen, dan sluit de poort alsnog | Afgeleid uit de code; de prijs van FR-009 |
| **BG-15** | Een starter kiezen haalt de fout onder de naam niet weg | Onder een ingevulde naam staat nog "Give the project a name." | Afgeleid uit de code (FR-052) |
| **BG-16** | In de stand `user` kan een oude fout boven de knop tijdens een nieuwe poging terugkomen | De gebruiker ziet een melding van de vorige poging terwijl de knop bezig is | Afgeleid uit de code |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

K8 is vervallen: bij nalezen spraken bron en code elkaar niet tegen.

| # | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | De README van de app: zonder projecten gaan de pagina's naar `#/welkom` | De poort eist ook My agent, en in `user` een key (FR-005 tot en met FR-007) |
| K2 | `ui-app.md`, de README van de app en opmerkingen in de code: de knop heet "Begin" | "Create project" (`A5`, `W15`, code) |
| K3 | `frontend-contract.md` §5.1: in `workspace` geen stap voor de key, dan door naar "Nieuw project" | Eén scherm met naam en key in beide standen (FR-016) |
| K4 | De README van de app, bij `P2`: de map is instelbaar en een bestaande map kiezen kan | Beide bestaan niet meer (`A20`, `P6`) |
| K5 | Een opmerking in de code en de inventaris: de titel is hier groter, 40 pixels | 30 pixels, zoals elders (code) |
| K6 | `lijst-van-breinen-herstellen.md`: de eerste start zegt dat opnieuw toevoegen alles terughaalt | Het scherm zegt alleen dat mappen en notities er nog zijn (code) |
| K7 | `ui-ux-overhaul.md`: alleen "geen project" telt, en de gebruiker landt op "Vandaag" | Vervangen: ook My agent telt, en de gebruiker landt in zijn project (code) |
| K9 | `G15`: biedt de key geen voorkeursmodel, dan is de eerste sessie geblokkeerd | Geschreven voor een oudere opzet van de modellen. Wat nu geldt, staat in [modellen](../modellen/spec.md) |
| K10 | Een opmerking in de code: het skelet is gelijk aan de app, zodat er niets verspringt | Het skelet heeft een balk van 56 en een zijbalk van 256 pixels, de app 50 en 240. Zie [app-shell](../app-shell/spec.md) |

## 14. Open vragen

- **OV-01** **[OPEN]** Moet de poort in `workspace` dicht blijven tot My agent en het project een key hebben (BG-01, BG-03)? `G18`
  noemt dat als mogelijkheid.
- **OV-02** **[OPEN]** Moet er in `user` een weg komen om alleen een nieuwe key in te voeren (BG-02)? Dezelfde vraag staat als
  `OV-05` in [litellm-en-keys](../litellm-en-keys/spec.md).
- **OV-03** **[OPEN]** Moet een nieuwe poging een project hergebruiken dat al bestaat maar niet af is (BG-04)?
- **OV-04** **[OPEN]** Moet de app langer wachten of vaker vragen of de server My agent kent, of moet de zin zeggen dat de server
  misschien nog start (BG-05)?
- **OV-05** **[OPEN]** Moet de zin zonder bekende map de verwijzing naar een in te stellen map verliezen, of komt die instelling op
  de server er (BG-06, `G14`)?
- **OV-06** **[OPEN]** Moet het welkomscherm laten zien welke instructies een starter meegeeft (BG-08)?
- **OV-07** **[OPEN]** Moet een nieuwe gebruiker bij zijn eerste project al teamkennis kunnen toevoegen, zodra die aan staat
  (werklijst, E1)?
- **OV-08** **[OPEN]** Moet een projectadres bereikbaar blijven zonder My agent (FR-012)? Of dat bedoeld is, staat nergens.
- **OV-09** Werkt de eerste start op een echte Mac en een echte Windows-computer? **[NIET GEMETEN]**
- **OV-10** **[OPEN]** Moet de cursor na een geweigerde key alsnog in het keyveld komen (BG-13)? De code bedoelt het zo.

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`litellm-url-ingebakken`](../../kennisbank/knowledge/besluiten/platform/litellm-url-ingebakken.md) | O3 | D-1, FR-025; US-10 |
| [`key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | O1 | FR-005, FR-023, FR-036, FR-037; US-10 |
| [`delen-op-verzoek`](../../kennisbank/knowledge/besluiten/breinen/delen-op-verzoek.md) | D1, V1, V4 | D-2, FR-006, FR-007, FR-038 |
| [`project-staat-in-het-persoonlijke-brein`](../../kennisbank/knowledge/besluiten/breinen/project-staat-in-het-persoonlijke-brein.md) | – | FR-038, FR-043, BG-12 |
| [`persoonlijk-brein-sjabloon`](../../kennisbank/knowledge/besluiten/breinen/persoonlijk-brein-sjabloon.md) | S3 | D-2, FR-040, NFR-01 |
| [`vervangen-zonder-schakelaar`](../../kennisbank/knowledge/besluiten/breinen/vervangen-zonder-schakelaar.md) | V7 | §4 |
| [`lijst-van-breinen-herstellen`](../../kennisbank/knowledge/besluiten/breinen/lijst-van-breinen-herstellen.md) | G82 | FR-060, FR-061; US-7 |
| [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | §3, FR-040 |
| [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | – | §4, RG-15 |
| [`ontwerpsysteem-leidend`](../../kennisbank/knowledge/besluiten/platform/ontwerpsysteem-leidend.md) | V3-1 | §4, NFR-10 |
| [Afwijkingen van delen op verzoek](../../to-do/delen-op-verzoek-afwijkingen.md) | P6, P10, P14, G14, G15, G17, G18, G32, G41 | FR-011, FR-029, FR-042, FR-058; RG-05, RG-06; BG-01, BG-06, BG-11, BG-12 |
| [Werklijst van fase 7](../../to-do/delen-op-verzoek-fase7/werklijst.md) | A5, A18, A20, W15, E1 | FR-011, FR-026, FR-041; OV-07 |
| [`DESIGN.md`](../../../../DESIGN.md) | P1, P2, P3, P4, P11, C6 | FR-018, FR-025, FR-046, FR-050, FR-057 |

**Vervangen besluiten**

| Besluit | Waardoor vervangen |
|---|---|
| [`ui-v2-volledige-vervanging`](../../kennisbank/knowledge/besluiten/platform/ui-v2-volledige-vervanging.md) (V2-1) | `ontwerpsysteem-leidend` (V3-1); ook dat heeft geen schakelaar |
| My agent als keuze ("Maak je agent") | `delen-op-verzoek` (V1) |
| De instelling voor de map van My agent | Weggehaald (`A20`, `G32`) |
