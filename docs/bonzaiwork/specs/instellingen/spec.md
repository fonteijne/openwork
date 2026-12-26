# Instellingen van de app en van een project: specificatie

Hoe de instellingen van BonzaiWork zijn opgebouwd, wat de gebruiker er kan zien en wijzigen, en waarom sommige rijen op
slot staan, zoals het op 25 december 2026 gebouwd is. Hoe het gebouwd is, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Gebouwd en in `nightly`. Op slot in de echte app: verbruik, uitvoermodus, mappen buiten het project, taal, updates en plug-ins. |
| **Peildatum** | 25 december 2026. De code is gelezen op commit `986ab2457`. |
| **Bronnen** | [`ui-ux-overhaul.md`](../../ui-ux-overhaul.md) (§3, §6 en §14), [`ui-v2.md`](../../ui-v2.md), [`ui-v3.md`](../../ui-v3.md), [`frontend-contract.md`](../../frontend-contract.md) (§5.5, §5.7 en §7.3), [`ontbrekende-server-routes.md`](../../ontbrekende-server-routes.md), en de [besluiten](../../to-do/delen-op-verzoek-fase7/besluiten.md) en [werklijst](../../to-do/delen-op-verzoek-fase7/werklijst.md) van fase 7 |
| **Besluiten** | [`live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md), [`naam-en-email-op-de-kaart`](../../kennisbank/knowledge/besluiten/breinen/naam-en-email-op-de-kaart.md), [`fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md), [`app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) en [`eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) (bijlage A) |
| **Grenst aan** | De inhoud van een groep staat bij de functie: [litellm-en-keys](../litellm-en-keys/spec.md) (de Bonzai Key), [modellen](../modellen/spec.md) (het standaardmodel), [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md) (instructies en skills), [connecties](../connecties/spec.md) en [personal-connections](../personal-connections/spec.md) (connecties), [teamkennis](../teamkennis/spec.md) (de groep "Team knowledge", "Other projects", delen), [dromen](../dromen/spec.md), [agent-rondes](../agent-rondes/spec.md) (de agent op Voor jou), [routines](../routines/spec.md), [projecten](../projecten/spec.md) (naam, uiterlijk, klant, export, archiveren, weghalen), [my-agent](../my-agent/spec.md) en [my-agent-opslag](../my-agent-opslag/spec.md). Verder: [app-shell](../app-shell/spec.md) (zijbalk, palet, sneltoetsen), [engine-en-toegang](../engine-en-toegang/spec.md) (wat de AI mag), [desktop-en-verpakking](../desktop-en-verpakking/spec.md) (mapkiezer, updater), [releaseschakelaars](../releaseschakelaars/spec.md), [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) en [frontend-contract-en-demo](../frontend-contract-en-demo/spec.md) |
| **Beslist door** | de eigenaar van BonzaiWork |

## Hoe je dit leest

- `spec.md` zegt wat het product doet en waarom, `plan.md` hoe het gebouwd is. De specificatie beschrijft wat er is, niet
  wat er moet komen. Waar een document en de code verschillen, volgt ze de code en staat het verschil in §13.
- Teksten van de app staan in het Engels tussen aanhalingstekens, precies zoals de app ze toont, ook als er een taalfout
  in zit. Adressen en mapnamen staan in codeopmaak. In een adres is `<id>` het project.
- Nummers: `D-n` doel (§4), `US` gebruikersverhaal, `FR` functionele eis, `NFR` niet-functionele eis, `SC` succescriterium, `RG`
  randgeval, `BG` bekende grens, `K` een tegenspraak tussen bronnen (§13), `OV` open vraag.
- Tussen haakjes staat waar een eis vandaan komt. `UO§n` en `UO-S1` wijzen naar `ui-ux-overhaul.md`; `A`, `C`, `D` en `W`
  met een nummer zonder streepje (`A19`, `C5`, `D2`, `W29`) naar de werklijst en de besluiten van fase 7, dus `D2` is iets
  anders dan het doel `D-2`; `P27` naar de besluiten van delen op verzoek (bijlage A); `V3-n` naar `ui-v3.md`; `V2-6` naar
  `live-doet-niet-alsof`; `DESIGN P4` naar een regel in `DESIGN.md`; "assessment I-n" naar een beoordeling van het ontwerp
  die alleen in opmerkingen in de code genoemd wordt. `code` betekent dat alleen de code, of een opmerking daarin, het zegt.
- "Afgeleid" betekent: het volgt uit de code, maar is niet in een draaiende app bekeken.
- Merktekens: **[DEMO]** werkt alleen in de demo, **[OP SLOT]** zichtbaar maar uitgeschakeld, **[VLAG UIT]** gebouwd achter
  een schakelaar die standaard uit staat, **[VOORSTEL]** niet gebouwd, **[OPEN]** de eigenaar moet nog beslissen,
  **[NIET GEMETEN]** niet getest op dat platform of met het echte systeem.

## 1. In het kort

BonzaiWork heeft twee plekken met instellingen. **"Settings"** in de zijbalk gaat over de app en de gebruiker: zijn Bonzai
Key, het thema, de agent, en technische gegevens. Het tabblad **"Settings" van een project** gaat over dat ene project: zijn
naam, wat de AI er weet, waar ze bij mag, en het logboek van wijzigingen.

Beide zijn verdeeld in groepen: een strook met pillen bovenaan, elk met een eigen adres. De app heeft er zes, een project
vijf. Een project begint met een overzicht, "Overview": één rij per onderwerp met de huidige stand, en een klik brengt de
gebruiker naar de groep waar hij het wijzigt.

Een instelling is een rij: links hoe het heet, rechts wat er nu geldt en hooguit één handeling. Wat de gebruiker wijzigt,
geldt meteen; er is geen knop die een hele pagina opslaat. Wat de app nog niet kan, staat er wel, met een slotje en de
reden. In de echte app geldt dat voor zes dingen: het verbruik per project, hoeveel de AI zelf mag, extra mappen, de taal,
updates en plug-ins.

Veel groepen tonen onderdelen die bij een andere functie horen. Van dit onderwerp zelf zijn de opbouw, het overzicht, het
thema, de persoonlijke variabelen, de versies, het activiteitenlog en de rijen op slot.

## 2. Waarom

**Het probleem.** De eerste versie van de projectinstellingen had drie lagen navigatie: de zijbalk, tien secties en daarin
nog een rij die ergens anders heen ging. In de rijen stonden technische namen: de id van een model, een volledig pad, de
naam van de leverancier (UO§1). De gebruiker is niet technisch en komt meestal maar voor één ding: kijken hoe iets staat.

Daaruit volgen zes principes:

1. **Eerst de stand, dan de knoppen.** De meeste bezoeken eindigen bij het overzicht. De stand moet dus te lezen zijn zonder
   iets te openen (DESIGN P1, S2; `code`).
2. **Techniek apart.** Een pad, een versie of een serveradres is geen dagelijkse beslissing. Het staat in de laatste groep,
   "Technical", en het log is daar dichtgeklapt (DESIGN P3; UO§6).
3. **Op slot is beter dan weg.** Wat er nog niet is, blijft zichtbaar met de reden. Een gebruiker die iets niet vindt, denkt
   dat hij het over het hoofd ziet. En de echte app doet nooit alsof iets werkt (DESIGN P4; `V2-6`).
4. **Terugdraaien boven vragen.** Een wijziging die terug te draaien is, gebeurt meteen, met "Undo" in de melding waar dat
   gebouwd is. Alleen weghalen en ontkoppelen vragen eerst iets (DESIGN P8). Niet elke rij houdt zich daaraan (BG-08).
5. **Een fout verdwijnt niet vanzelf.** Een melding die na een paar seconden weggaat, bevestigt alleen. Een fout staat bij het
   veld, of bovenaan de werkplek (`fouten-op-hun-plek`).
6. **Noem het naar wat de gebruiker beheert.** De leverancier van de modellen is geen titel; de gebruiker beheert "Access"
   (DESIGN C3).

**Waarom twee plekken.** Wat bij de gebruiker of de computer hoort, staat één keer in de app. Wat per project verschilt, staat
bij het project. Waar de key bij hoort, hangt af van de build: aan de gebruiker of aan elk project
([litellm-en-keys](../litellm-en-keys/spec.md)). Daarom staat hij op beide plekken, en is hij maar op één plek te beheren.

**Waarom My agent minder heeft.** My agent is voor de app ook een project, maar hij hoort bij één persoon en niet bij een
klant of een team. Een klant, extra mappen of andere projecten hebben er geen betekenis: hij leest elk project al (`A19`).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| App-instellingen | "Settings" (zijbalk) | route `settings`, `#/instellingen` | De pagina over de app en de gebruiker. |
| Projectinstellingen | "Settings" (tabblad van een project), "Project settings" (menu) | route `project-settings`, `#/p/<id>/instellingen` | De pagina over één project. |
| Groep | een pil in de strook | `AppSettingsGroup`, `SettingsGroup`; "tab" in de docs | Een deel van de instellingen met een eigen adres. De sleutel in het adres is Nederlands. |
| Oude sectie | – | `SettingsSection` | Een adres uit de eerste versie, met een Engelse naam. Het werkt nog. |
| Overzicht | "Overview" | `Overview`, Overzicht | De rijen met de stand van de andere groepen van een project. |
| Rij | – | `Row` | Links de naam, rechts de stand en hooguit één handeling. |
| Slot | een slotje met een zin | `Locked` | Een functie die er hier niet is, met de reden. Geen fout, dus nooit rood. |
| Uitvoermodus | "What your agent may do" | run mode, `RunMode` | Hoeveel de AI in een project zelf mag, zonder toestemming te vragen. |
| Mappen buiten het project | "Folders outside this project" | authorized folders | Extra mappen waar de AI in mag lezen en schrijven. |
| Verbruik | "Usage" | `Usage` | Wat een project deze maand aan modellen kostte. |
| Persoonlijke variabelen | "Personal variables" | `env`, omgevingsvariabelen | Namen met een waarde, zoals een token, die de desktop-app en de lokale server meekrijgen. De engine krijgt ze niet (BG-03). |
| Activiteitenlog | "Activity log" | `audit` | Lijst van gewijzigde instellingen van een project. |
| Serveradres | "Server" | `litellmBaseUrl` | Het adres van de gateway waar de modellen vandaan komen. |
| Lokale server | "Local server" | OpenWork-server | Het programma op deze computer waar de app mee praat. |
| De engine | "AI service" | OpenCode v2 | Het programma dat de AI uitvoert. |
| Alleen-lezen | "This device is read-only" | `readOnly`, geen host-token | De app heeft op deze computer geen recht om te beheren. |

Vier woorden betekenen meer dan één ding:

- **"Settings"** is de pagina van de app én het tabblad van een project.
- **"Agent"** is in de projectinstellingen de groep met instructies, model en skills. "My agent" is de eigen agent van de
  gebruiker. De sleutel `agent` in het adres van de app-instellingen is weer iets anders: de groep "For you and Tasks".
- **"Server"** is de gateway; **"Local server"** draait op de eigen computer.
- **"Appearance"** is in de app het thema, in een project de kleur en het icoon.

De adressen en de namen in beeld lopen dus uiteen: `toegang` heet "Access", `breinen` heet "My agent", `brein` heet "Team
knowledge" en `alle` heet "For all projects". De adressen zijn niet hernoemd toen de app Engels werd (`V3-2`).

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** De gebruiker ziet hoe een project ervoor staat zonder iets te openen (DESIGN P1, S2).
- **D-2** Elke groep heeft een eigen adres, zodat een kaart, een fout of het palet de gebruiker precies daar brengt waar hij iets
  kan oplossen (UO§3).
- **D-3** Een oud adres blijft werken (`UO-S1`).
- **D-4** De gebruiker ziet van alles wat er niet is waarom het er niet is (DESIGN P4, `V2-6`).
- **D-5** Een geheim dat iemand invult, komt nooit meer in beeld (`code`).
- **D-6** De gebruiker krijgt geen onderdeel te zien dat bij zijn project geen betekenis heeft (`A19`).

**Bewust niet gebouwd**

- **Een tweede navigatie naast de pillen, of een rij naar de routines in de projectinstellingen.** De eerste versie had drie
  lagen; dat was een van de klachten (UO§1, UO§6).
- **Een instelling voor de map van My agent.** De map telt alleen bij de eerste start. Een rij in de instellingen zei daarna
  iets anders dan wat er gebeurde: de app meldde een gewijzigde map, terwijl alles op de oude plek bleef (`A20`, 15 december
  2026).
- **Een naam voor My agent.** Er is er maar één en hij heet overal hetzelfde (`C5`).
- **Eén pagina voor My agent.** Hij houdt er twee, zijn eigen pagina en zijn projectpagina, die naar elkaar verwijzen. Samenvoegen
  is groot werk (`C5`).
- **Een voorstel voor naam en e-mailadres.** Het team ziet die naam blijvend, en wat toevallig op de computer staat, is vaak niet
  de naam die iemand wil laten zien (`P27`, `C6`).
- **De uitvoermodus in het menu van een sessie.** Hij geldt voor het hele project en staat dus alleen daar (`ui-v3.md`, stap 4).
- **De reden van de server bij de uitvoermodus.** Die is Engels en technisch; de app zegt het in eigen woorden (`code`).
- **De engine en het log in het overzicht.** Dat zijn geen dingen waar iemand voor komt (UO§6, DESIGN P3).
- **Het budget van een key wijzigen.** Dat doet de beheerder in LiteLLM (`frontend-contract.md` §5.5).
- **Een updater.** De eerste release heeft er geen; een volgende installer vervangt de app met de hand
  (`eerste-release-persoonlijk`).

Er is ook geen hulpmiddel waarmee de AI deze instellingen leest of wijzigt. De app-instellingen zijn niet te exporteren. Van een
project bewaart "Export" wel de config, de skills en de commando's in één JSON-bestand ([projecten](../projecten/spec.md)); de
app kan zo'n bestand niet importeren. Daarover is geen besluit gevonden.

## 5. Wie ermee te maken heeft

| Rol | Wat hij doet |
|---|---|
| Gebruiker | Kijkt naar de stand, kiest een thema, bewaart variabelen, beheert zijn projecten. |
| Beheerder | Geeft de Bonzai Key uit en heeft het budget in LiteLLM. Kan de agent op Voor jou en het dromen voor een installatie uitzetten. Leest in "Technical" de versies af. |
| Bouwer van een build | Bepaalt het serveradres, of er één key per gebruiker of per project is, en welke vlaggen aan staan. |
| De server | Bewaart variabelen, uitvoermodus, mappen en het log, en zegt wat hij niet ondersteunt. |
| De desktop-app | Opent mappen, toont de mapkiezer en geeft de persoonlijke variabelen mee aan de lokale server. |
| De AI | Merkt de gevolgen (instructies, model, connecties), maar leest of wijzigt deze pagina's niet. |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 Zien hoe een project ervoor staat (P1)

De gebruiker opent de instellingen van een project en ziet in één oogopslag wat er geldt.

**Waarom P1.** De meeste bezoeken eindigen hier.
**Los te toetsen.** Met de hand in de demo, in een project onder "Settings". Er is geen test van het overzicht.

1. **Gegeven** een project, **wanneer** de gebruiker het tabblad "Settings" opent, **dan** staat de groep "Project" open, met
   daarboven "Overview" uitgeklapt en per onderwerp een rij met de stand.
2. **Wanneer** hij op een rij klikt, zoals "Connections", **dan** opent de groep waar hij dat wijzigt. "Overview" is daar
   ingeklapt en de rijen van die groep staan er niet meer in: ze staan er vlak onder.
3. **Gegeven** een project zonder bruikbare Bonzai Key, **dan** staat er een amberkleurige stip bij de rij "Bonzai Key", met "No
   Bonzai Key", en ook bij de pil "Access".
4. **Gegeven** een connectie die om inloggen vraagt of mislukt is, **dan** staat er een amberkleurige stip bij "Connections", met
   bijvoorbeeld "2 connected · 1 needs attention".
5. **Gegeven** een stand die nog gelezen wordt, zoals "Connections", **dan** staat er "…" op die plek. Lukt het lezen niet, dan
   blijft dat staan; alleen "Skills" zegt dan "None" (FR-065, BG-05).

### US-2 De juiste plek vinden (P1)

De gebruiker komt vanaf een kaart, een foutmelding, het palet of een oude link meteen op de goede groep.

**Waarom P1.** Elke melding die zegt "los dit op in de instellingen" hangt hiervan af.
**Los te toetsen.** `apps/bonzaiwork/src/lib/router.test.ts` voor de adressen; het palet en de sneltoets met de hand.

1. **Gegeven** een willekeurige pagina, **wanneer** de gebruiker ⌘ of Ctrl met een komma indrukt of "Settings" in de zijbalk kiest,
   **dan** openen de app-instellingen bij "Access".
2. **Wanneer** hij in het palet "theme" typt, **dan** staat "Settings › Appearance" ertussen. Typt hij in een
   project bijvoorbeeld "access", dan staat ook "<project> › Settings › Access" ertussen.
3. **Gegeven** een oud adres zoals `#/p/<id>/instellingen/connections`, **dan** opent de groep "Access".
4. **Gegeven** een groep die niet bestaat, **dan** opent "Access" in de app en "Project" in een project, zonder foutmelding.
5. **Gegeven** nog geen eigen project, of (met één key per gebruiker) geen key, **dan** gaat `#/instellingen` naar het eerste
   scherm ([onboarding](../onboarding/spec.md)).

### US-3 Het uiterlijk van de app kiezen (P2)

De gebruiker kiest een licht of donker thema, of laat het systeem beslissen.

**Waarom P2.** Prettig, maar niets hangt ervan af.
**Los te toetsen.** Met de hand. `personal-parts.test.tsx` bewijst alleen dat de rij "Theme" er staat.

1. **Gegeven** een nieuwe installatie, **dan** staat "Theme" op "System" en volgt de app het thema van het besturingssysteem, ook als
   dat verandert terwijl de app open is.
2. **Wanneer** de gebruiker "Dark" kiest, **dan** is de app meteen donker. Er komt geen melding: hij ziet het.
3. **Gegeven** die keuze, **wanneer** hij de app opnieuw opent, **dan** is ze vanaf het eerste beeld donker, zonder lichte flits.
4. **Wanneer** hij in het palet "Switch theme" kiest, **dan** wisselt de app tussen licht en donker en staat de keuze daarna vast. "System"
   is dan vervallen, tot hij het in "Appearance" weer kiest.
5. **Gegeven** "Language", **dan** staat daar "Dutch" met een slot: "More languages will follow later" **[OP SLOT]**. De app zelf
   is Engels (K8).

### US-4 Een variabele bewaren (P2)

De gebruiker bewaart een token op zijn computer, zonder het in een project te zetten. Het scherm noemt connecties als voorbeeld, maar
een connectie krijgt de variabele met OpenCode v2 niet (BG-03).

**Waarom P2.** Bedoeld voor connecties die een geheim uit de omgeving lezen; dat doel haalt de huidige engine niet.
**Los te toetsen.** Met de hand onder "Settings" › "Technical". Het scherm heeft geen test. `windows-env-names.test.ts` (server) en
`runtime-env.test.mjs` (desktop) toetsen de namen op Windows en het meegeven aan programma's.

1. **Gegeven** geen variabelen, **dan** staat er "No variables yet" met "For example, tokens for connections. Values stay on this computer
   and are not shown here."
2. **Wanneer** de gebruiker op "Add" klikt, een naam en een waarde invult en "Save" kiest, **dan** zegt de app "Stored" en staat de
   naam in de lijst met "••••••". De app haalt de waarde nooit terug.
3. **Gegeven** een naam die met een cijfer begint of een streepje bevat, of een lege waarde, **dan** staat er "Use uppercase letters,
   numbers and _, and enter a value." en blijft de dialoog open. De waarde is dan leeg en moet opnieuw (BG-10).
4. **Gegeven** een naam die al bestaat, **dan** vervangt de nieuwe waarde de oude, zonder waarschuwing.
5. **Wanneer** hij op de prullenbak klikt, **dan** is de variabele meteen weg en zegt de app "Variable deleted". Er is geen vraag en geen
   "Undo" (BG-08).
6. **Gegeven** een naam die met `OPENWORK_` of `OPENCODE_` begint en niet een van de vier uitzonderingen is (FR-039), **dan** weigert de
   server hem. De app zegt "The local server refused this request (error 400)." en niet waarom (BG-11). Een uitzondering wordt wel
   bewaard, maar de desktop-app geeft haar niet mee (NFR-04).
7. **Gegeven** een alleen-lezen computer, **dan** toont de lijst "No variables yet" en mislukt bewaren met "This computer is read-only."

### US-5 Zeggen hoeveel de AI zelf mag (P2) **[OP SLOT]**

De gebruiker kiest per project of de AI toestemming vraagt, en welke mappen buiten het project ze mag gebruiken.

**Waarom P2.** Het bepaalt vertrouwen en risico, maar de engine van nu ondersteunt het niet.
**Los te toetsen.** In de demo: gewoon voor de keuze, met `?engine=v2` voor het slot. Er is geen test van deze schermen.

1. **Gegeven** de echte app met OpenCode v2, de standaard, **dan** staan "What your agent may do" en "Folders outside this project" op slot,
   elk met de reden.
2. **Gegeven** een engine die het ondersteunt **[DEMO]**, **dan** kiest de gebruiker "Ask about sensitive", "Always ask" of "Run
   everything". Eronder staat alleen het gevolg van de gekozen stand. De keuze geldt meteen: "Saved".
3. **[DEMO]** **Wanneer** hij "Run everything" kiest, **dan** staat er "Your agent asks nothing. Useful for routines, with more risk." Er komt geen
   extra vraag (BG-09).
4. **[DEMO]** **Gegeven** dezelfde stand, **wanneer** hij op "Add folder" klikt, **dan** opent in de desktop-app de mapkiezer van het systeem. In de
   demo typt hij een pad.
5. **[DEMO]** **Wanneer** hij op het kruis bij een map klikt, **dan** is die map direct niet meer toegestaan.
6. **Gegeven** My agent, **dan** is er geen "Folders outside this project".

### US-6 Zien wat een project kost (P3) **[DEMO]**

De gebruiker ziet per project wat er deze maand verbruikt is.

**Waarom P3.** De beheerder ziet het verbruik al in LiteLLM.
**Los te toetsen.** In de demo, onder "Access" van een project. Er is geen test.

1. **Gegeven** de echte app, **dan** staat bij "This month" een slot: "Per-project usage will be available once the app can retrieve it from
   the Bonzai Key" **[OP SLOT]**. In het overzicht staat dan geen rij "Usage".
2. **Gegeven** de demo en een project met een budget, **dan** staat er een balk met bijvoorbeeld "€18 from €50" en daaronder een rij per
   model.
3. **Gegeven** een budget dat voor 80% of meer op is, **dan** is de balk amber; bij 100% of meer is hij rood.
4. **Gegeven** een project zonder budget, **dan** staat er alleen het bedrag, met een pulserend stuk balk dat geen verhouding aangeeft.

### US-7 De technische gegevens opzoeken (P2)

De gebruiker of de beheerder zoekt een versie, een pad of een serveradres op, of kijkt wat er aan een project gewijzigd is.

**Waarom P2.** Nodig als er iets misgaat en iemand anders meekijkt.
**Los te toetsen.** Met de hand onder "Technical", in de app en in een project.

1. **Gegeven** de app-instellingen, groep "Technical", **dan** staan er het adres van de gateway en de versies van de app, de lokale server
   en de engine ("AI service"). Een versie die niet te lezen is, is "—".
2. **Gegeven** "Updates", **dan** staat er een slot: "Automatic updates will come with the first signed release" **[OP SLOT]**.
3. **Gegeven** een project, groep "Technical", **dan** staat er het volledige pad van de map, met in de desktop-app een knop die hem
   opent.
4. **Wanneer** hij "Activity log" uitklapt, **dan** ziet hij per wijziging wat er gebeurde, wie het deed en wanneer, de nieuwste eerst.
5. **Gegeven** de map bestaat niet meer, **wanneer** hij hem opent, **dan** zegt de app "This folder did not open. Check whether it still
   exists."

### US-8 Een rij wijzigen en terugdraaien (P1)

De gebruiker wijzigt een naam of beschrijving op de plek zelf en kan een vergissing herstellen.

**Waarom P1.** Dit is hoe elke tekstinstelling werkt, ook die van andere onderwerpen.
**Los te toetsen.** Met de hand bij "Name" in een project. Er is geen test van het bewerken zelf.

1. **Wanneer** de gebruiker op "Edit" klikt, **dan** wordt de rij een veld met de huidige waarde en staat de cursor erin.
2. **Wanneer** hij Enter drukt (bij een veld van meer regels ⌘ of Ctrl met Enter) of op "Save" klikt, **dan** is de waarde bewaard en komt er
   een melding met "Undo".
3. **Wanneer** hij Escape drukt of "Cancel" kiest, **dan** blijft de oude waarde staan.
4. **Gegeven** een lege projectnaam, **dan** staat er "Give the project a name." onder het veld en blijft het open.
5. **Gegeven** een server die weigert, **dan** staat de fout onder het veld en is de getypte tekst er nog.
6. **Wanneer** hij "Undo" kiest, **dan** komt de vorige waarde terug, met bijvoorbeeld "Name restored".

### US-9 De instellingen van My agent (P2)

De gebruiker opent de instellingen van zijn eigen agent en ziet alleen wat daar iets betekent.

**Waarom P2.** Een klant of een team bij de eigen agent maakt onduidelijk wat privé is.
**Los te toetsen.** `personal-parts.test.tsx` en `group-project.test.tsx`.

1. **Gegeven** de projectinstellingen van My agent, **dan** ontbreken in de groepen: "Name", "Client", "Who can see this project", "Folders
   outside this project", "Other projects", de skills, archiveren en weghalen. De groep "Team knowledge" of "Your history" is er niet. Het
   overzicht toont een paar van die rijen nog wel (BG-17).
2. **Gegeven** het adres `#/p/<id>/brein` van My agent, **dan** opent de groep "Project".
3. **Gegeven** de app-instellingen, groep "My agent", **dan** staat er een rij "My agent" met "Open", naar zijn eigen pagina.
4. **Gegeven** `bonzaiworkTeamKnowledge` of `bonzaiworkPersonalRemote` aan **[VLAG UIT]**, **dan** staan daaronder "Name" en "E-mail", onder de kop "Name and email shown
   with what you share". Ze zijn leeg tot de gebruiker ze zelf invult.
5. **Gegeven** beide uit, de stand van de eerste release, **dan** is dat formulier er niet.

## 7. Functionele eisen

### A. Adressen en de weg erheen

- **FR-001** De app-instellingen staan op `#/instellingen`, met een groep erachter: `toegang`, `weergave`, `agent`, `breinen`, `alle` of
  `technisch`. Zonder groep, of met een onbekende, toont de pagina `toegang` (`code`).
- **FR-002** De projectinstellingen staan op `#/p/<id>/instellingen`, met een groep erachter: `project`, `agent`, `toegang`, `brein` of
  `technisch`. Zonder groep, of met een onbekende, toont de pagina `project`. Het adres dat de app zelf maakt voor `project` heeft
  geen groep erachter (`code`).
- **FR-003** De adressen staan achter een `#`, omdat dezelfde app op een webserver en vanaf een bestand draait. Andere adressen zouden
  bij herladen breken (`code`).
- **FR-004** Oude adressen van secties blijven werken en openen de groep waar de inhoud nu staat, zodat bestaande links niet breken
  (`UO-S1`, `code`; K14):

| Oud adres, na `#/p/<id>/instellingen/` | Opent |
|---|---|
| `general` | "Project" |
| `instructions`, `skills`, `commands` | "Agent" |
| `key`, `connections`, `permissions` | "Access" |
| `brain` | de groep van de teamkennis, zoals `#/p/<id>/brein` |
| `activity` | "Technical" |
| `files` | het tabblad "Files" van het project |

- **FR-005** Een oud adres opent de groep bovenaan; de app schuift niet door naar het onderdeel (`code`).
- **FR-006** Wegen naar de app-instellingen: "Settings" in de zijbalk, ⌘ of Ctrl met komma, en "Go to settings" in het palet. Het item
  "About Bonzai" in het gebruikersmenu opent "Technical"; de versie staat er als tekst onder en is niet te klikken. De pil "Bonzai Gateway"
  in de tabbalk opent "Access": van de app, of bij één key per project van het open project (`code`; [app-shell](../app-shell/spec.md)).
- **FR-007** De sneltoets doet niets als de focus in een dialoog of een ander zwevend vlak staat (`code`).
- **FR-008** Zodra de gebruiker in het palet iets typt, zoekt het ook in de instellingen: de zes groepen van de app als "Settings › <groep>", en
  in een project de groepen van dat project als "<project> › Settings › <groep>", met "<project> › Files" en "<project> › Updates › Routines".
  Bij een lege zoekvraag staan ze er niet. Er staan hoogstens 10 van deze rijen, terwijl er in een project 13 kunnen zijn; een zoekwoord dat
  op alles past, laat dus een deel weg (`code`; [app-shell](../app-shell/spec.md)).
- **FR-009** Groepen zijn in het palet ook te vinden op andere woorden (`code`):

| Groep | Woorden |
|---|---|
| Access | "bonzai key", "key", "connections", "access", "run mode", "folders" |
| Appearance | "theme", "dark", "light", "font size", "appearance" |
| For you and Tasks | "agent", "personal agent", "tasks", "outlook", "mail", "day plan", "rounds" |
| My agent | "team knowledge", "knowledge", "team"; alleen met teamkennis aan **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) |
| For all projects | "projects", "archive" |
| Technical | "service", "plugins", "log", "version", "path" |

  In een project gelden alleen de woorden van "Access" en "Technical".
- **FR-010** Andere schermen verwijzen naar de groep waar iets op te lossen is: een ontbrekende key naar "Access", een ontbrekend model naar
  "Agent", een ontbrekende naam bij delen naar "My agent" in de app, de uitgezette agent op "Tasks" naar "For you and Tasks", en waar teamkennis nodig is
  naar "Team knowledge" van het project. Bij één key per gebruiker gaat "Connect Bonzai Key" bij een sessie naar "Access" van de app; een fout
  over een key of budget gaat ook dan naar "Access" van het project (`code`; BG-21).
- **FR-011** Zolang de eerste start niet af is, leidt `#/instellingen` naar `#/welkom`. Met één key per gebruiker en geen key geldt dat voor elk
  adres, ook voor de instellingen van een project. Zo'n onderbroken projectadres onthoudt de app. Ze opent het
  alleen als de eerste start klaar is zonder dat het welkomformulier een nieuw project opent. Rondt de gebruiker het formulier af, dan komt hij
  in het nieuwe project (`code`; [onboarding](../onboarding/spec.md), FR-013 en FR-014).

### B. De pagina van de app

- **FR-012** De pagina heet "Settings" en toont de groepen als pillen, in deze volgorde: "Access", "Appearance", "For you and Tasks", "My agent",
  "For all projects", "Technical" (UO§3, `W29`).
- **FR-013** De pillen zijn links. Pijltjes verplaatsen alleen de focus; Enter opent de groep. Focus alleen mag niet navigeren (`code`).
- **FR-014** Passen de pillen niet naast elkaar, dan schuift de strook en komt de actieve pil in beeld. Op een scherm smaller dan 640 pixels
  vervaagt de rechterrand, zodat te zien is dat er meer staat (`code`).
- **FR-015** "Access" toont de Bonzai Key van de gebruiker, of bij één key per project de lijst "Bonzai Keys by project". Elke rij opent
  "Access" van dat project; beheren kan hier dan niet. Gearchiveerde projecten staan er niet bij
  ([litellm-en-keys](../litellm-en-keys/spec.md)). Onder een gekoppelde key van de gebruiker staat een rij "Models" met het aantal modellen en
  "Check again" ([modellen](../modellen/spec.md)).
- **FR-016** Kan de computer de key niet veilig bewaren, dan staat er een slot: "Bonzai Keys stay in memory only until the app stops."
  (`frontend-contract.md` §5.7).
- **FR-017** "For you and Tasks" toont onder elkaar: de agent op Voor jou ([agent-rondes](../agent-rondes/spec.md)), het dromen
  ([dromen](../dromen/spec.md)) en één rij "Open routines" met "Tasks your agent runs at set times, for all your projects". Routines hebben
  een eigen pagina; deze rij is de weg erheen (`code`).
- **FR-018** Heeft de beheerder de agent of het dromen voor de installatie uitgezet, dan staat de schakelaar op slot: "Turned off by your
  administrator; only they can turn it on." Kent de server de functie niet, dan staat er "Not in this version yet · update Bonzai"
  (DESIGN P4).
- **FR-019** "My agent" toont een rij "My agent" met "Open", naar de pagina van de eigen agent, en in de desktop-app een knop die de map
  opent. Het pad staat er niet bij: de knop brengt je er al (`code`). Kent de server My agent niet, dan staat er één rij "My agent" met een
  slot: "These features require a newer version of the app." Zolang de lijst laadt, of als hij niet te lezen is, ontbreekt de rij zonder uitleg
  (`code`).
- **FR-020** "For all projects" toont de skills die in elk project gelden ([werkwijzen-en-skills](../werkwijzen-en-skills/spec.md)). Zonder een
  project dat niet gearchiveerd is, staat er een slot: "Skills for all projects appear once there is a project" (`code`, DESIGN P4).

### C. Naam en e-mailadres **[VLAG UIT]**

Alles in deze groep geldt alleen met `bonzaiworkTeamKnowledge` of `bonzaiworkPersonalRemote` aan.
De velden horen bij wat het team te zien krijgt; wat er met de naam gebeurt, staat in [teamkennis](../teamkennis/spec.md) en
[my-agent-opslag](../my-agent-opslag/spec.md).

- **FR-021** **[VLAG UIT]** De velden "Name" en "E-mail" staan in "My agent", onder "Name and email shown with what you share", als
  `bonzaiworkTeamKnowledge` of `bonzaiworkPersonalRemote` aan staat. Staan beide uit, dan gaat er niets naar buiten en zijn de velden er
  niet. In de desktop-app zet de start van de app `bonzaiworkPersonalRemote` altijd uit; daar komen de velden dus alleen met
  `bonzaiworkTeamKnowledge` (`code`).
- **FR-022** De app vult niets vooraf in en stelt niets voor. De velden tonen alleen wat de gebruiker eerder bewaarde (`P27`, `C6`).
- **FR-023** Een leeg veld zegt wat er nodig is: "Enter your name" en "Enter an email address containing @". Bij een ingevuld maar ongeldig adres
  staat dezelfde zin er als fout (`A46`).
- **FR-024** Een adres is geldig als er iets vóór en iets na precies één `@` staat, zonder spaties. De server gebruikt dezelfde regel, zodat het
  formulier niets goedkeurt wat de server weigert (`C6`, `code`).
- **FR-025** "Save" werkt alleen als er iets veranderd is en beide velden geldig zijn. Tot dan staat er "Not saved yet. Your team sees this name with
  what you share." zodra de invoer geldig maar niet bewaard is (`A47`).
- **FR-026** Bewaren haalt spaties aan de randen weg en geeft "Saved" (`code`).

### D. Uiterlijk en taal

- **FR-027** "Theme" biedt "System", "Light" en "Dark". Standaard is "System" (`V3-10`).
- **FR-028** Een keuze geldt meteen in het hele venster, zonder melding (`code`).
- **FR-029** Met "System" volgt de app het besturingssysteem, ook als dat tijdens het gebruik wisselt. Met "Light" of "Dark" niet (`code`).
- **FR-030** De keuze geldt vóór het eerste beeld, zodat de app niet in het verkeerde thema opflitst. Lukt dat lezen niet, dan is het
  eerste beeld licht (`code`).
- **FR-031** De keuze blijft op het apparaat staan. Een onbekende bewaarde waarde telt als "System" (`code`).
- **FR-032** "Switch theme" in het palet kiest het tegendeel van wat nu te zien is, en legt "Light" of "Dark" vast (`code`).
- **FR-033** **[OP SLOT]** "Language" toont "Dutch" met "More languages will follow later". Er is niets te kiezen (`code`; OV-05).
- **FR-034** Er is geen rij voor de map van My agent (`A20`).

### E. Persoonlijke variabelen

- **FR-035** "Personal variables" staat in "Technical" van de app. De variabelen gelden voor de gebruiker op deze computer, niet per project
  (`frontend-contract.md` §5.7).
- **FR-036** De lijst toont per variabele de naam en altijd "••••••". De app vraagt de server alleen om de namen, nooit om de waarden (`code`).
- **FR-037** "Add" opent een dialoog met "Name" en "Value". De naam wordt tijdens het typen in hoofdletters gezet. De waarde is verborgen; een
  knop in het veld toont wat er getypt is. Enter in "Value" bewaart; Enter in "Name" doet niets (`code`).
- **FR-038** In de app bestaat een naam uit hoofdletters, cijfers en `_`, en begint hij niet met een cijfer. De waarde mag niet leeg zijn.
  Spaties aan de randen van de naam vervallen. Klopt er iets niet, dan zegt de app "Use uppercase letters, numbers and _, and enter a value." (`code`).
- **FR-039** De server weigert namen die met `OPENWORK_` of `OPENCODE_` beginnen, zodat een variabele geen interne instelling of toegang
  kan overschrijven. Vier namen zijn uitgezonderd: `OPENWORK_API_KEY`, `OPENWORK_MODELS_API_KEY`, `OPENWORK_INFERENCE_BASE_URL` en
  `OPENWORK_MODELS_BASE_URL`. Verder weigert de server alleen een naam die niet uit letters, cijfers en `_` bestaat of met een cijfer begint.
  Namen met `BONZAIWORK_` of `DEN_FEATURE_` zijn dus toegestaan (`code`; BG-04).
- **FR-040** Een bestaande naam wordt overschreven, zonder waarschuwing. Een rij bewerken kan niet; opnieuw toevoegen is de weg (`code`).
- **FR-041** Na bewaren zegt de app "Stored" en sluit de dialoog. Een fout van de server staat in de dialoog, onder "Value" (`code`).
- **FR-042** De prullenbak verwijdert meteen: "Variable deleted". Er is geen vraag en geen "Undo" (`code`, reden niet vastgelegd; OV-07).
- **FR-043** De desktop-app zet de variabelen in haar eigen omgeving als ze de lokale server start. De server krijgt ze zo mee, met de programma's die
  hij zelf start. De engine krijgt ze niet: OpenCode v2 erft alleen een vaste lijst namen, en wat hij start, zoals een lokale connectie of de shell,
  dus ook niet (`code`; BG-03; [engine-en-toegang](../engine-en-toegang/spec.md) FR-005).
- **FR-044** Een variabele die al in de omgeving van de app bestond, gaat vóór een variabele met dezelfde naam uit deze lijst (`code`).
- **FR-045** Lezen, bewaren en verwijderen vragen het recht om deze computer te beheren. Zonder dat recht zegt de app "This computer is
  read-only." (`code`).

### F. Technische gegevens van de app

- **FR-046** "Versions" toont vijf rijen: "Server" (het adres van de gateway), "App", "Local server", "AI service" en "Updates" (`code`).
- **FR-047** Het adres van de gateway staat hier omdat het technisch is, en nergens als titel of met de naam van de leverancier (DESIGN C3, P3).
- **FR-048** Een versie die niet te lezen is, is "—". In de demo staat er "Demo" bij de lokale server en de engine (`code`).
- **FR-049** **[OP SLOT]** "Updates" toont "Automatic updates will come with the first signed release". De desktop-app zet de updater bij elke start
  uit (`eerste-release-persoonlijk`; [desktop-en-verpakking](../desktop-en-verpakking/spec.md)).
- **FR-050** **[DEMO]** "Restart demo" zet de voorbeeldgegevens van de open demo terug, en wist de sterren bij modellen. Het thema blijft staan. De app
  vraagt eerst "Restart demo?" met "All sample projects, sessions and routines return to
  their starting state.", en opent daarna de startpagina opnieuw. De bevestigingsknop heeft geen gevaarkleur (`code`).

### G. De pagina van een project

- **FR-051** De groepen staan als pillen in deze volgorde: "Project", "Agent", "Access", "Team knowledge", "Technical". Daaronder staan de melding bij
  alleen-lezen, het overzicht en de gekozen groep (UO§6, `ui-v2.md`). De strook schuift zoals in FR-014, maar zonder de vervagende rand op een
  smal scherm (`code`).
- **FR-052** De vierde groep hangt af van teamkennis (`code`):

| Situatie | Naam van de pil | Inhoud |
|---|---|---|
| `bonzaiworkTeamKnowledge` uit, de eerste release | "Your history" | Alleen de geschiedenis op deze computer |
| `bonzaiworkTeamKnowledge` aan **[VLAG UIT]** | "Team knowledge" | Teamkennis toevoegen, de stand en de geschiedenis ([teamkennis](../teamkennis/spec.md)) |
| My agent, of een server zonder My agent | geen pil | Het adres toont de groep "Project" |

- **FR-053** Toont de app "Project" omdat `brein` er niet is, dan verandert het adres niet (`code`).
- **FR-054** Heeft het project geen bruikbare key, dan staat er een amberkleurige stip bij "Access", met voor een schermlezer "No Bonzai Key connected"
  (`code`).
- **FR-055** Op een alleen-lezen computer staat er "This device is read-only. Ask this computer’s administrator for access." De app-instellingen
  hebben die melding niet (`code`; BG-06).
- **FR-056** Een project dat niet bestaat, toont "This project no longer exists" met "All projects" ([projecten](../projecten/spec.md)).

### H. Het overzicht

- **FR-057** "Overview" is een uitklapper. Hij is open in "Project" en dicht in elke andere groep: in "Project" is de stand het antwoord, in een
  andere groep zijn de knoppen van die groep de reden van het bezoek (DESIGN S3, P7).
- **FR-058** Bij elke wissel van groep begint de uitklapper weer in die stand. Wat de gebruiker zelf open- of dichtklapte, wordt niet onthouden
  (`code`).
- **FR-059** De rijen van de open groep staan er niet in, want die staan er vlak onder (`code`).
- **FR-060** Een hele rij is een link naar de groep. Een schermlezer hoort de naam van de rij en van de groep, zoals "Bonzai Key: Access open" (DESIGN
  S2).
- **FR-061** De rijen zijn (`code`):

| Rij | Groep | Stand |
|---|---|---|
| "Bonzai Key" | Access | "Connected <laatste tekens>" of "No Bonzai Key" |
| "Usage" **[DEMO]** | Access | "<bedrag> from <budget>", of alleen het bedrag |
| "What your agent may do" | Access | "Ask about sensitive actions", "Always ask first" of "Run everything yourself"; niet ondersteund: een slot met "Ask about sensitive actions" |
| "Connections" | Access | "1 connected", "<n> connected", "1 needs attention", "<n> need attention", met " · " ertussen; anders "Off" of "None" |
| "Default model" | Agent | De naam van het model, met het niveau erachter als dat gekozen is ("<naam> · <niveau>"). Een bewaarde keuze blijft ook zonder key in beeld. Alleen als er geen model te noemen is: "This Bonzai Key does not offer any models yet" (met key) of "No Bonzai Key" (zonder key) |
| "Instructions" | Agent | "1 line", "<n> lines" of "None"; lege regels tellen niet mee |
| "Skills" | Agent | "1 skill", "<n> skills" of "None"; skills en commando's samen |
| "Client" | Project | De naam of "No client" |
| "Who can see this project" **[VLAG UIT]** (`bonzaiworkTeamKnowledge`) | Project | "Only you" of "With your team"; de echte app geeft nu altijd "Only you" |
| "Folder" | Project | De naam van de map; het hele pad als tooltip |

- **FR-062** "Connections" is "Off" als er connecties zijn, maar geen enkele verbonden is of aandacht vraagt (`code`).
- **FR-063** Alleen "Bonzai Key" (zonder key) en "Connections" (inloggen nodig of mislukt) krijgen een amberkleurige stip (`code`).
- **FR-064** **[VLAG UIT]** Met `bonzaiworkPersonalConnections` aan tellen de connecties van My agent mee, zodat een project met alleen die niet leeg
  lijkt (`personal-connections` OV-6).
- **FR-065** "Usage", de uitvoermodus, "Connections" en "Instructions" tonen "…" tot ze gelezen zijn, en "Skills" zolang het laadt. Lukt het lezen
  niet, dan blijft "…" staan, behalve bij "Skills", dat dan "None" kan tonen. De andere rijen staan er meteen, want de app opent pas als de
  stand van de key en de projecten gelezen zijn (`code`; BG-05).

### I. De groepen "Project" en "Agent"

- **FR-066** "Project" toont de naam, het uiterlijk, de beschrijving, de klant, de map en onder "More" de zeldzame handelingen: "Export",
  archiveren en "Remove from Bonzai". De zichtbaarheid staat er alleen met `bonzaiworkTeamKnowledge` aan **[VLAG UIT]**. Bij My agent ontbreken de
  naam, de klant, de zichtbaarheid, archiveren en "Remove from Bonzai"; het uiterlijk, de beschrijving, de map en "Export" blijven (`A19`, `C5`). De regels
  staan in [projecten](../projecten/spec.md), deel N. "More" is dichtgeklapt omdat het zelden nodig is (DESIGN P3).
- **FR-067** "Agent" toont "Instructions", "Model" en "Skills". Bij My agent ontbreken de skills: die gelden in elk project en staan op zijn eigen pagina
  (`A19`; [werkwijzen-en-skills](../werkwijzen-en-skills/spec.md), [modellen](../modellen/spec.md)).
- **FR-068** Instructies bewaren zichzelf, 800 milliseconden na de laatste toets. Het zijn de enige velden in de instellingen die dat doen (UO§6).

### J. De groep "Access" van een project

- **FR-069** De volgorde is: "Bonzai Key", "Usage", "What your agent may do", "Folders outside this project", "Connections", "From My agent" en "Other
  projects". Onder een gekoppelde key van het project zelf staat de rij "Models" met het aantal modellen en "Check again"
  (`code`; [modellen](../modellen/spec.md)).
- **FR-070** "From My agent" staat er alleen met `bonzaiworkPersonalConnections` aan **[VLAG UIT]**
  ([personal-connections](../personal-connections/spec.md)). "Other projects" staat er alleen met `bonzaiworkTeamKnowledge` aan **[VLAG UIT]** en nooit
  bij My agent ([teamkennis](../teamkennis/spec.md)).
- **FR-071** Bij één key per gebruiker toont een project "Your Bonzai Key" met de stand en "Open app settings". Beheren kan alleen in de app
  ([litellm-en-keys](../litellm-en-keys/spec.md)). Kan de computer de key niet veilig bewaren, dan staat hier in beide gevallen hetzelfde slot als
  in FR-016 (`code`).

### K. Verbruik

- **FR-072** **[OP SLOT]** In de echte app staat bij "This month": "Per-project usage will be available once the app can retrieve it from the Bonzai
  Key". De server heeft er geen route voor (`frontend-contract.md` §7.3, `V2-6`).
- **FR-073** **[DEMO]** Met een budget toont een balk "<bedrag> from <budget>". De balk loopt niet voorbij het einde (`code`).
- **FR-074** **[DEMO]** De balk is neutraal, amber vanaf 80% van het budget en rood vanaf 100%. Kleur is er alleen voor wat aandacht vraagt
  (`code`).
- **FR-075** **[DEMO]** Zonder budget staat er alleen het bedrag. De balk is dan een pulserend stuk van een derde van de breedte: hij geeft geen verhouding aan en
  lijkt op laden (`code`).
- **FR-076** **[DEMO]** Daaronder staat per model de naam en het bedrag. Aantallen tokens en de datum waarop het budget opnieuw begint, toont de app
  niet (`code`, reden niet vastgelegd).
- **FR-077** Bedragen onder 10 hebben twee decimalen, vanaf 10 geen (`code`).

### L. Uitvoermodus **[OP SLOT]**

Met OpenCode v2 zijn FR-080 tot en met FR-084 niet te bereiken. Ze gelden in de demo en bij een engine die de modus ondersteunt.

- **FR-078** De uitvoermodus geldt per project en staat alleen in deze groep (`ui-v3.md`, stap 4).
- **FR-079** **[OP SLOT]** Loopt het verkeer van sessies via OpenCode v2, de standaard, dan staat er: "With the current service, your agent asks for
  permission for each action. A fixed skill by project is not available yet." (`code`; de zin klopt taalkundig niet, BG-13).
- **FR-080** Ondersteunt de server de modus wel, dan kiest de gebruiker onder "How much may your agent do?" een van drie standen (`code`):

| Keuze | Gevolg dat eronder staat |
|---|---|
| "Ask about sensitive" (standaard) | "Changes outside the project folder and instructions on your computer require permission first." |
| "Always ask" | "Every change and instruction waits for your confirmation." |
| "Run everything" | "Your agent asks nothing. Useful for routines, with more risk." |

- **FR-081** Alleen het gevolg van de gekozen stand staat in beeld (`code`, assessment I-7).
- **FR-082** Een keuze wordt meteen bewaard: "Saved" (`code`).
- **FR-083** De server weigert een wijziging zolang er een sessie van het project bezig is of op de gebruiker wacht, of als hij dat niet kan nagaan. De app toont dan "The local server refused
  this request (error 409)." (`code`; BG-11).
- **FR-084** Is een toestand in het configbestand van het project niet in deze drie standen te vangen, zoals een algemeen verbod, dan meldt de server de modus
  als niet ondersteund en staat hetzelfde slot er. Dat geldt ook als een toestemmingsregel in dat bestand ongeldig is, of als de engine in een andere map
  werkt dan de map van het project (`code`).

### M. Mappen buiten het project **[OP SLOT]**

Met OpenCode v2 zijn FR-086 tot en met FR-090 niet te bereiken, behalve zolang de app de uitvoermodus nog leest of dat lezen mislukt is (RG-09, RG-23). Ze gelden in de demo en bij een engine die de modus ondersteunt.

- **FR-085** **[OP SLOT]** Ondersteunt de server de uitvoermodus niet, dan staan ook de mappen op slot: "With the current service, your agent can also read
  and write outside the project folder. A list or allowed folders is not available yet." Een engine die de modus niet overneemt, neemt ook de lijst
  niet over (`code`).
- **FR-086** Anders toont de groep per map de naam, het hele pad, in de desktop-app een knop die hem opent, en een kruis. Zonder mappen staat er "Project
  folder only" (`code`).
- **FR-087** "Add folder" opent in de desktop-app de mapkiezer van het systeem, met de titel "Folder for this project". Elders opent een dialoog "Add
  folder" met het veld "Folder", het voorbeeld "/Users/you/Documents" en de knop "Add". Het kruis bij een map heet voor een schermlezer "Stop
  allowing <pad>" (`code`; BG-13).
- **FR-088** Toevoegen en weghalen gelden meteen: "Saved" (`code`).
- **FR-089** De server haalt een schuine streep of `/*` aan het eind weg, haalt bij lange Windows-paden het voorvoegsel `\\?\` weg (van `\\?\UNC\` maakt
  hij een gewoon netwerkpad), en maakt van `\` een `/`. Lege regels, dubbele mappen en de map van het project zelf vallen stil weg. Hij vergelijkt
  letterlijk, dus een andere schrijfwijze met hoofdletters is een andere map. Of de map bestaat, controleert hij niet (`code`).
- **FR-090** Regels over andere mappen die de app niet kan tonen, blijven bij het bewaren staan (`code`).
- **FR-091** My agent heeft dit onderdeel niet: hij leest elk project al (`A19`).

### N. Technische gegevens van een project

- **FR-092** "Technical" toont "Folder" met het hele pad, "AI service" en "Local server" met de versie, en "Plugins" (UO§6).
- **FR-093** **[OP SLOT]** "Plugins" toont "Plugins are coming in a future version" (`code`; OV-06).
- **FR-094** "Activity log" is dichtgeklapt en toont rechts het aantal: "1 change" of "<n> changes" (UO§6, DESIGN S3).
- **FR-095** Een regel zegt links wat er gebeurde en rechts wie en wanneer, in de vorm "<wie> · Tue 27 Oct 09:00": altijd datum en tijd, zonder
  jaar. De nieuwste staat bovenaan, met hoogstens 50 regels (`code`).
- **FR-096** Als dader staat er "Jij" of "App". Dat hangt af van de soort route, niet van wat de app meestuurt: een wijziging via een route voor
  beheer, zoals de naam, staat als "Jij"; een wijziging via een gewone route, zoals de uitvoermodus, de mappen, de instructies of een connectie, als
  "App", ook al stuurt de app het beheerrecht altijd mee. "Agent" kan het scherm ook tonen, maar de server schrijft die dader nu niet (`code`; het
  Nederlandse "Jij" is een fout, BG-13).
- **FR-097** In het log staan de wijzigingen die de server van OpenWork zelf schrijft: het aanmaken en hernoemen van het project, een bestand dat de app
  schrijft (de instructies als "Wrote AGENTS.md", en ook een upload), een connectie, een skill of commando, de uitvoermodus en de mappen. Er staat
  niets in over wat BonzaiWork toevoegt, zoals een key koppelen, over wat alleen op het apparaat staat (beschrijving, uiterlijk, klant,
  archiveren), en over wat niet bij een project hoort, zoals een variabele (`code`).
- **FR-098** Zonder wijzigingen staat er "No configuration changes yet" (`code`).

### O. Rijen, meldingen en fouten

- **FR-099** Een rij heeft links een naam, rechts de stand en hooguit één hoofdhandeling. Extra handelingen staan in een menu (DESIGN S2).
- **FR-100** Een slot heeft altijd een reden erbij en is nooit rood: op slot is geen fout (DESIGN P4, C5).
- **FR-101** Een geslaagde wijziging geeft meestal een korte melding in de woorden van de handeling. Ze blijft 3,5 seconden staan, met "Undo" 6 seconden,
  en er staan er hoogstens drie tegelijk. Geen melding geven het thema, het standaardmodel, de schakelaar van een
  connectie, "Other projects", en de schakelaars en tekstvelden van de agent en het dromen; de instructies zeggen het bij het veld. Een melding is nooit een fout (`fouten-op-hun-plek`, `code`).
- **FR-102** Een fout zonder eigen veld staat bovenaan de werkplek tot de gebruiker hem sluit, er een nieuwere komt of hij naar een andere pagina of
  groep gaat. Een fout van minder dan 2 seconden oud blijft bij die stap staan (`fouten-op-hun-plek`, `code`).
- **FR-103** "Edit" maakt van een tekstrij een veld met de huidige waarde. Enter bewaart; bij meer regels ⌘ of Ctrl met Enter. Escape en "Cancel" zetten de oude
  waarde terug (`code`).
- **FR-104** Bij bewaren vervallen spaties aan de randen. Is er niets veranderd, dan sluit het veld zonder iets te versturen (`code`).
- **FR-105** Mislukt bewaren, dan blijft het veld open met de tekst en staat de fout eronder (`code`).
- **FR-106** Na sluiten gaat de focus terug naar "Edit" (DESIGN S7).
- **FR-107** De knop om een map te openen heet naar het systeem: "Open in Finder", "Open in Explorer" of "Open in file manager". Hij is er alleen in de
  desktop-app (`code`).

## 8. Niet-functionele eisen

| Eis | Hoe het bewaakt wordt |
|---|---|
| **NFR-01** De waarde van een variabele komt na bewaren niet meer in de app. Hij gaat één keer van het veld naar de server | `code`; geen test gevonden |
| **NFR-02** Variabelen staan in één bestand op de computer, `env.json`, dat alleen de eigen gebruiker mag lezen (rechten 0600; op Windows geldt dat niet). Ze gaan niet naar een cloud. Ze zijn niet versleuteld (BG-02) | `code` |
| **NFR-03** Het bestand met variabelen wordt in zijn geheel vervangen, zodat een onderbreking geen half bestand achterlaat | `code` |
| **NFR-04** Een variabele kan geen naam met `OPENWORK_` of `OPENCODE_` overschrijven, ook niet als iemand het bestand met de hand wijzigt: bij het meegeven vallen die weg, ook de vier uitzonderingen. Op Windows telt een andere schrijfwijze met kleine letters ook | `windows-env-names.test.ts`, `runtime-env.test.mjs` |
| **NFR-05** Geen enkele rij toont voorbeeldgegevens in de echte app (`V2-6`) | Afspraak; de rij hangt aan wat de server zegt te kunnen |
| **NFR-06** Teksten zijn Engels en noemen geen leverancier, "workspace" of "MCP" (`V3-2`, DESIGN C3) | `copy.test.ts` toetst de teksten van de app, niet de zinnen van de server in het log (BG-13) |
| **NFR-07** Wachttijden per aanvraag: 5 seconden voor de versies van de lokale server en de engine, 60 seconden voor een export, voor "Check again" bij de modellen en voor "Run now" bij een ronde, 90 seconden voor "Test connections", 30 seconden voor de overige aanvragen van deze pagina's. De groep "Team knowledge" heeft eigen, langere tijden ([teamkennis](../teamkennis/spec.md)) | `code` |
| **NFR-08** Hoe lang de app een stand als vers ziet: versies 5 minuten, verbruik 60 seconden, status 30 seconden, projecten 15 seconden. Bij terugkeer naar het venster leest ze wat niet vers is opnieuw. Een mislukte vraag probeert ze één keer opnieuw | `code` |
| **NFR-09** De groepen werken met het toetsenbord en zijn links; een schermlezer hoort "App settings" of "Settings for this project" als naam van de strook | `code`; geen test gevonden |
| **NFR-10** Een stip heeft altijd een tekst ernaast of een verborgen tekst; kleur is voor wie ziet nooit het enige teken. In het overzicht hoort een schermlezer alleen de naam van de rij en van de groep, niet de stand of de stip (BG-22) | `code` |
| **NFR-11** Een instelling werkt op macOS, Windows en Linux gelijk. Op Windows is dat **[NIET GEMETEN]** | [`windows.md`](../../windows.md) |
| **NFR-12** Rijen zijn compact, met één haarlijn ertussen en geen kaders in kaders (DESIGN S1, S2) | Ontwerpregel; bekeken bij de beoordeling van het ontwerp |

## 9. Kernbegrippen en toestanden

**Wat waar bewaard wordt**

| Gegeven | Geldt voor | Waar |
|---|---|---|
| Thema | deze app of browser op dit apparaat | in de app zelf (`bonzaiwork.theme`); ontbreekt bij "System" |
| Persoonlijke variabelen | de gebruiker op deze computer | `env.json` in `~/.config/openwork` (of `$XDG_CONFIG_HOME/openwork`), op Windows `%APPDATA%\openwork`; te verplaatsen met `OPENWORK_ENV_STORE` |
| Uitvoermodus | één project | de config van OpenCode in de map van het project |
| Mappen buiten het project | **alle** projecten (BG-01) | in de runtime-config van de lokale server, op de rij die voor alle projecten geldt; ze blijven dus na een herstart. De server zet ze in de config van de engine |
| Activiteitenlog | één project | `audit/<id>.jsonl` in de map van de lokale server, standaard `~/.openwork/openwork-server` |
| Naam en e-mailadres | de gebruiker | bij de server ([my-agent-opslag](../my-agent-opslag/spec.md)) |
| Uiterlijk, beschrijving en klant | een project, op dit apparaat | in de app zelf ([projecten](../projecten/spec.md)) |
| Open of dicht van "Overview", "More" en het log | – | wordt niet bewaard |

**Uitvoermodus en mappen**

| Toestand | "What your agent may do" | "Folders outside this project" |
|---|---|---|
| Laadt | grijze balk | lijst met "Add folder" |
| Ondersteund | keuze uit drie | lijst met "Add folder" |
| Niet ondersteund (OpenCode v2) | slot | slot |
| Lezen mislukt | slot | lijst met "Add folder" (RG-09) |

**Verbruik**

| Toestand | Wat er staat |
|---|---|
| De server kan het niet (de echte app) | slot |
| Laadt, of lezen mislukt | grijze balk, blijvend na een fout (BG-05) |
| Met budget | balk: neutraal onder 80%, amber van 80% tot 100%, rood vanaf 100% |
| Zonder budget | bedrag, met een pulserend stuk balk van een derde van de breedte, dat geen verhouding aangeeft |

**Een variabele toevoegen**

| Van | Gebeurtenis | Naar |
|---|---|---|
| dialoog open | "Save" met een ongeldige naam of lege waarde | dialoog open, fout, waarde leeg |
| dialoog open | "Save", server weigert | dialoog open, fout van de server, waarde leeg |
| dialoog open | "Save", gelukt | dialoog dicht, naam in de lijst, "Stored" |
| dialoog open | "Cancel" | dialoog dicht; de getypte naam staat er de volgende keer nog |
| in de lijst | prullenbak | weg, "Variable deleted" |

**Een tekstrij**: stand → "Edit" → veld → bewaren → stand, met een melding; bij een fout terug naar het veld. Escape en "Cancel" gaan
rechtstreeks terug naar de stand.

**Thema**: "System" ↔ "Light" ↔ "Dark". Alleen "System" volgt het besturingssysteem.

## 10. Succescriteria

Voor deze specificatie zijn de tests hieronder niet gedraaid en is de app niet gestart.

| Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|
| **SC-01** Elk adres, ook een oud of onbekend, komt op de goede groep | `router.test.ts` | Test aanwezig |
| **SC-02** My agent toont geen onderdelen van een project | `personal-parts.test.tsx`, `group-project.test.tsx` | Test aanwezig, voor de onderdelen die daar genoemd zijn |
| **SC-03** Er is geen rij voor de map van My agent | `personal-parts.test.tsx` | De test zoekt naar Nederlandse woorden die de app niet meer gebruikt; hij zou een Engelse rij niet vinden |
| **SC-04** De stand in het overzicht klopt met de groep | – | Niet gemeten, geen test |
| **SC-05** Wat de echte app niet kan, staat op slot | Met de hand; `?engine=v2` in de demo voor twee van de zes | Geen test **[NIET GEMETEN]** |
| **SC-06** Een bewaarde variabele komt aan bij een connectie | – | Niet gehaald volgens de code (BG-03); niet nagespeeld in een draaiende app **[NIET GEMETEN]** |
| **SC-07** Het thema flitst niet bij het openen | – | Niet gemeten |
| **SC-08** Een niet-technische gebruiker vindt de juiste groep | – | Niet gemeten; er is geen onderzoek met gebruikers gevonden |

Zonder eigen test zijn verder: de taalrij, het scherm van de variabelen, de versies, de uitvoermodus, de mappen, het verbruik, het activiteitenlog, het
bewerken van een tekstrij, de naam "Your history" en de pagina op een alleen-lezen computer (alleen de persoonlijke connecties zijn zo getoetst).

## 11. Randgevallen

| Situatie | Wat er gebeurt |
|---|---|
| **RG-01** Een onbekende groep in het adres | De standaardgroep opent; het adres blijft staan zoals het is |
| **RG-02** `brein` bij My agent, bijvoorbeeld uit het palet, dat de groep daar wel aanbiedt | De groep "Project" opent, zonder uitleg |
| **RG-03** De gebruiker ontkoppelt zijn key bij één key per gebruiker | De hele app gaat naar het eerste scherm; "Access" met "No Bonzai Key" is dan niet meer te zien ([litellm-en-keys](../litellm-en-keys/spec.md)) |
| **RG-04** Alle projecten zijn gearchiveerd | "For all projects" gebruikt My agent als er zo een is. Alleen zonder enig open project staat het slot er |
| **RG-05** De lijst met variabelen is niet te lezen, of de computer is alleen-lezen | "No variables yet", alsof er geen zijn |
| **RG-06** Het bestand met variabelen is beschadigd | Lezen lijkt leeg; bewaren geeft "The local server refused this request (error 409)." Bij het starten telt het als leeg |
| **RG-07** Een variabele die intussen al weg is, verwijderen | "This setting no longer exists." bovenaan de werkplek |
| **RG-08** Op Windows staat er buiten de app om een `Path` in de lijst, en de gebruiker bewaart `PATH` | Het is dezelfde variabele; de nieuwe vervangt de oude. Vanuit de app zijn namen altijd in hoofdletters |
| **RG-09** Lezen van de uitvoermodus mislukt | De modus staat op slot, maar "Add folder" werkt nog. Een map toevoegen kan dan zonder gevolg zijn |
| **RG-10** Een map toevoegen mislukt in de dialoog | De dialoog sluit toch, het getypte pad is weg en de fout staat bovenaan de werkplek |
| **RG-11** De gebruiker annuleert de mapkiezer | Er verandert niets |
| **RG-12** Een map toevoegen die er al is, of de map van het project zelf | De app zegt "Saved", maar de lijst verandert niet |
| **RG-13** Geen enkel project, of de engine draait niet | "AI service" is "—" |
| **RG-14** De versies laden nog | In de app staat er al "—"; in een project een grijze balk |
| **RG-15** Het activiteitenlog is niet te lezen | "No configuration changes yet" |
| **RG-16** Een kapotte regel in het log | De regel valt weg, de rest blijft. Hij telt wel mee in de laatste 50, dus er staan er dan minder |
| **RG-17** Een wijziging terwijl "Technical" open staat | Het log ververst niet door de wijziging zelf, wel bij opnieuw openen |
| **RG-18** Twee vensters van de app, in één een ander thema kiezen | Het andere venster volgt pas na herladen (afgeleid) |
| **RG-19** De app kan niets op het apparaat bewaren | Het thema geldt tot het venster sluit (afgeleid) |
| **RG-20** Het budget van een project is 0 | Er staat "<bedrag> from €0.00", met een neutraal pulserend stuk balk: 0 telt voor de balk als geen budget |
| **RG-21** Een model dat de app niet kent, in het verbruik | De id van het model staat er |
| **RG-22** De gebruiker verlaat een tekstrij zonder te bewaren, door naar een andere groep te gaan | De getypte tekst is weg, zonder vraag (afgeleid) |
| **RG-23** De lijst met mappen laadt nog of was niet te lezen, en de gebruiker voegt een map toe | De app stuurt alleen de nieuwe map. Alle eerder toegestane mappen vervallen, in elk project (BG-01), zonder waarschuwing. Met OpenCode v2 kan dit alleen als ook het lezen van de uitvoermodus nog loopt of mislukt is (RG-09): dan staat "Add folder" er, en de server weigert de lijst niet (afgeleid) |
| **RG-24** De server zelf is alleen-lezen gestart, terwijl de app haar recht om te beheren wel heeft | De melding "This device is read-only…" staat er niet en de knoppen staan aan. Een wijziging op de server mislukt met "This computer is read-only." Wat alleen op het apparaat staat, zoals het thema en de beschrijving, werkt wel (afgeleid) |

## 12. Bekende grenzen

| Grens | Gevolg | Stand |
|---|---|---|
| **BG-01** De lijst met mappen geldt op de server voor alle projecten, terwijl het scherm "Folders outside this project" heet | Een map die in één project is toegestaan, is dat overal | Nu op slot door OpenCode v2; op te lossen vóór het slot eraf gaat (OV-03) |
| **BG-02** De waarden van variabelen staan leesbaar in een bestand. Het scherm zegt alleen dat ze op deze computer blijven | Wie bij de bestanden van de gebruiker kan, ook een AI met de shell, kan ze lezen | Overgenomen van OpenWork |
| **BG-03** Een variabele bereikt de engine niet, en dus ook een lokale connectie of de shell van de AI niet. Uitzondering zijn de weinige namen die de engine wel erft, zoals `NODE_EXTRA_CA_CERTS`. De lokale server krijgt een nieuwe waarde pas als ze opnieuw start. Het scherm noemt juist "tokens for connections" als voorbeeld | De gebruiker bewaart een token voor een connectie en denkt dat het token niet werkt | Afgeleid uit de code **[NIET GEMETEN]** (OV-02) |
| **BG-04** Alleen `OPENWORK_` en `OPENCODE_` zijn verboden. Een variabele kan dus de naam hebben van een schakelaar van BonzaiWork, zoals `BONZAIWORK_TODAY` of een releasevlag die met `DEN_FEATURE_` begint. Wat al in de omgeving stond of wat de build zet, gaat voor. Alleen `BONZAIWORK_STATE_DIR`, de map met de gegevens van BonzaiWork, wordt wel overschreven als die niet al in de omgeving stond: de app zet hem pas later in de start | Een gebruiker kan zo waarschijnlijk een functie aan- of uitzetten, ook een die in de release uit hoort te staan. Met `BONZAIWORK_STATE_DIR` kijkt BonzaiWork in een andere map. Het gevolg voor de vlaggen en noodremmen staat in [releaseschakelaars](../releaseschakelaars/spec.md), FR-014 en RG-21 | Afgeleid **[NIET GEMETEN]** (OV-08; OV-01 van releaseschakelaars) |
| **BG-05** Mislukt lezen is vaak niet te zien: variabelen en het log lijken leeg, het overzicht houdt "…", het verbruik een grijze balk, de uitvoermodus een slot. "Skills" kan dan "None" tonen, de mappen tonen "Project folder only" (RG-23), en naam en e-mailadres lijken niet ingevuld **[VLAG UIT]** | De gebruiker trekt de verkeerde conclusie | Fout in de code |
| **BG-06** Op een alleen-lezen computer staat maar een deel van de knoppen uit: de naam, het uiterlijk, de klant, de zichtbaarheid **[VLAG UIT]**, "Remove from Bonzai", de modelkiezer, "Other projects" **[VLAG UIT]**, "From My agent" **[VLAG UIT]**, en in de groep "Team knowledge" of "Your history" het toevoegen, weghalen en terugzetten. Aan blijven onder meer "Description", de instructies, archiveren, de key, de connecties van het project, de skills, de instellingen van de agent en het dromen, de variabelen, de uitvoermodus en de mappen | Weigert de server de wijziging, zoals bij de key en de variabelen, dan merkt de gebruiker dat pas na de handeling. Wat alleen op het apparaat staat, zoals de beschrijving en archiveren, lukt gewoon | In de code gevonden |
| **BG-07** Het log is geen volledige geschiedenis: geen key, thema of variabelen, hoogstens 50 regels, en geen knop voor meer. Bij 50 regels zegt de teller "50 changes", ook als er meer zijn. Elke automatische opslag van de instructies is een eigen regel, dus wie een tijdje typt, duwt andere wijzigingen uit de 50 regels | Niet te gebruiken als bewijs van wie wat deed | Bekend |
| **BG-08** Een variabele verwijderen, een project archiveren en het uiterlijk van een project wijzigen hebben hier geen "Undo". De waarde van een variabele is na verwijderen weg | Een misklik kost de gebruiker zijn token | Reden niet vastgelegd (OV-07) |
| **BG-09** "Run everything" wordt met één klik gekozen, zonder vraag. Alleen de regel eronder noemt het risico | Een misklik haalt elke toestemmingsvraag weg | Nu op slot; reden niet vastgelegd |
| **BG-10** Na een fout in de dialoog is de waarde van de variabele leeg. De fout staat altijd onder "Value", ook als de naam verkeerd is | De gebruiker moet zijn token opnieuw plakken en zoekt de fout op de verkeerde plek | Fout in de code |
| **BG-11** Sommige weigeringen hebben geen eigen zin: een gereserveerde naam, een beschadigd bestand, een lopende sessie bij de uitvoermodus, een export met iets wat op een geheim lijkt ([projecten](../projecten/spec.md), BG-25) | De gebruiker ziet alleen een nummer | Fout in de teksten |
| **BG-12** Opgeslagen maar nog niet toegepast: kan de engine na een nieuwe uitvoermodus niet herladen, dan meldt de server dat, maar toont de app het niet. Ze zegt "Saved" | De oude modus geldt nog even | Nu niet te bereiken met OpenCode v2 |
| **BG-13** Teksten die niet kloppen: "A fixed skill by project" (bedoeld is waarschijnlijk een vaste uitvoermodus), "A list or allowed folders" ("of allowed folders"), de volgorde in "Access open", "<naam> delete" en "<project> remove from Bonzai?", het voorbeeld "BIJV_API_TOKEN", de titel "Folder for this project" bij het kiezen van een map buiten het project, en "Jij" in het log. De zinnen in het log zijn van de server en gebruiken woorden als "workspace" | De gebruiker begrijpt de reden van een slot niet | Fout in de teksten |
| **BG-14** De vraag bij ontkoppelen spreekt van "this project", ook als de key voor alle projecten geldt. De vraag bij het verwijderen van een skill voor alle projecten doet hetzelfde | De gebruiker onderschat het gevolg | Fout in de teksten |
| **BG-15** Het oogje bij de waarde van een variabele heet voor een schermlezer "Show Bonzai Key" | Verkeerde naam | Fout in de teksten |
| **BG-16** Het palet vindt "Appearance" op "font size", maar er is geen instelling voor de lettergrootte | De gebruiker zoekt iets wat er niet is | Overblijfsel |
| **BG-17** In het overzicht van My agent staan rijen voor onderdelen die hij niet heeft: "Client" met "No client", "Skills" en, met `bonzaiworkTeamKnowledge` aan **[VLAG UIT]**, "Who can see this project". De links gaan naar een groep zonder dat onderdeel | Verwarrend | Fout in de code |
| **BG-18** De gegevens van de demo zijn ruimer dan de echte app: verbruik, uitvoermodus, mappen, teamkennis en persoonlijke connecties staan er aan | Een schermafbeelding uit de demo is geen bewijs van de release | Bewust (`V2-6`) |
| **BG-19** De uitvoermodus en de mappen zijn een vangrail bij de engine, geen slot op de computer | Zie [engine-en-toegang](../engine-en-toegang/spec.md) | Bekend |
| **BG-20** `env.json` staat in dezelfde map als die van een gewone OpenWork | Wie beide apps op één computer gebruikt, deelt de variabelen | Afgeleid **[NIET GEMETEN]** |
| **BG-21** Bij één key per gebruiker verwijst een fout over de key of het budget naar "Access" van het project, waar de key niet te beheren is | De gebruiker heeft een extra stap nodig: "Open app settings" | Uit de code; reden niet vastgelegd |
| **BG-22** Een schermlezer hoort in het overzicht alleen de naam van de rij en de groep, zoals "Bonzai Key: Access open", niet de stand en niet dat er iets aandacht vraagt | Wie niet ziet, moet elke groep openen om de stand te kennen | Fout in de code |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| | Wat de bronnen zeggen | Deze specificatie houdt aan |
|---|---|---|
| K1 | `frontend-contract.md` §5.5: uitvoermodus en mappen zijn klaar | De schermen zijn klaar, maar met OpenCode v2, de standaard, staan ze op slot |
| K2 | `frontend-contract.md` §5.7: de versies komen van `/runtime/versions` | Ze komen van de lokale server, de engine en de build zelf (plan) |
| K3 | `frontend-contract.md` §5.7: thema en standaardmap moeten nog gebouwd worden | Het thema werkt. De standaardmap is vervallen (`A20`) |
| K4 | De README van BonzaiWork, bij P2: een standaardmap die instelbaar is, en een bestaande map kiezen voor een project | Die instelling is er niet (`A20`), en een map kiezen kan niet ([projecten](../projecten/spec.md)) |
| K5 | `ui-ux-overhaul.md` §6: vier groepen in een project; §3: vijf in de app. Een opmerking bij de teksten in de code zegt ook nog vier | Vijf in een project, zes in de app. `ui-v2.md` voegde ze toe |
| K6 | `ui-ux-overhaul.md` §6: "Technisch" is ingeklapt | Alleen het activiteitenlog is dicht; de feiten staan open |
| K7 | `ui-v2.md`: de groep heet "Agent (Voor jou en Taken)", en een project heeft "Teamkennis". De werklijst van fase 7: tabblad "Mijn agent" | De app is Engels: "For you and Tasks", "Team knowledge" of "Your history", "My agent" (`V3-2`) |
| K8 | De app is Engels en de AI spreekt Nederlands (`V3-2`), maar "Language" zegt "Dutch" | De rij staat er zo; hij klopt niet met de taal van de app (OV-05) |
| K9 | `live-doet-niet-alsof` en `ontbrekende-server-routes.md`: de demo zet opnames, leden en delen aan; het sessiemenu past de uitvoermodus aan | De demo houdt die drie op slot (`A69`), en de uitvoermodus staat alleen in de instellingen (`ui-v3.md`) |
| K10 | Een opmerking in de code: een mislukte wijziging geeft een foutmelding als toast | De fout staat bovenaan de werkplek (`fouten-op-hun-plek`) |
| K11 | De groep heet op de pagina "For all projects", in het palet "All projects" | Beide staan er; het is dezelfde groep |
| K12 | `frontend-contract.md` §5.5: plug-ins zijn klaar, maar te verbergen voor de gebruiker, want technisch | De rij staat zichtbaar op slot: "Plugins are coming in a future version" (OV-06) |
| K13 | DESIGN P8: terugdraaien boven vragen | Niet elke rij heeft "Undo" (BG-08) |
| K14 | `ui-ux-overhaul.md` §3: het oude adres `key` gaat naar de groep "Agent" | Het opent "Access", waar de key nu staat |

## 14. Open vragen

- **OV-01** **[OPEN]** Komt de uitvoermodus terug voor OpenCode v2, en in welke vorm? Zo niet, dan zegt het slot "not available yet" iets wat niet
  gaat gebeuren.
- **OV-02** **[OPEN]** Moeten persoonlijke variabelen de connecties bereiken? Dan is er een weg langs de vaste lijst van OpenCode v2 nodig, die geen andere
  geheimen doorlaat. Zo niet, dan moet het scherm geen tokens voor connecties meer als voorbeeld noemen, of kan het onderdeel weg.
- **OV-03** **[OPEN]** Worden de extra mappen echt per project, of moet het scherm zeggen dat ze overal gelden?
- **OV-04** **[NIET GEMETEN]** Kan de server de uitvoermodus als ondersteund melden terwijl BonzaiWork v2 gebruikt, bijvoorbeeld met een oud profiel waarin het verkeer nog niet via v2
  loopt? Dan is de keuze te maken en doet ze misschien niets.
- **OV-05** **[OPEN]** Wat hoort er bij "Language": "English", de taal van de AI, of geen rij?
- **OV-06** **[OPEN]** Komen er plug-ins? Zo niet, dan kan de rij weg.
- **OV-07** **[OPEN]** Hoort verwijderen van een variabele een vraag of "Undo" te krijgen? "Undo" kan de app niet zelf, want ze kent de waarde niet.
- **OV-08** **[OPEN]** Mag een persoonlijke variabele een schakelaar van BonzaiWork zetten (BG-04)? Als de vlaggen de release moeten begrenzen, horen
  `BONZAIWORK_` en `DEN_FEATURE_` ook bij de verboden namen. Dezelfde vraag staat in [releaseschakelaars](../releaseschakelaars/spec.md), OV-01.
- **OV-09** **[OPEN]** Komt er een route voor verbruik per project? `frontend-contract.md` §7.3 laat open of een key zijn eigen verbruik bij LiteLLM mag lezen
  **[VOORSTEL]**.
- **OV-10** **[OPEN]** Moet het activiteitenlog ook tonen wat BonzaiWork zelf wijzigt, in de woorden van de app?
- **OV-11** **[OPEN]** Moeten de app-instellingen ook zeggen dat een computer alleen-lezen is, en de knoppen daar uitzetten (BG-06)?
- **OV-12** **[OPEN]** De werklijst van fase 7 zette de technische instellingen buiten dat plan (`D2`), met klachten over het volledige pad en woorden als "release" en
  "signed". Wanneer komen die aan de beurt?

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [`platform/live-doet-niet-alsof`](../../kennisbank/knowledge/besluiten/platform/live-doet-niet-alsof.md) | V2-6 | FR-072, FR-100, NFR-05; D-4, BG-18, K9 |
| [`breinen/naam-en-email-op-de-kaart`](../../kennisbank/knowledge/besluiten/breinen/naam-en-email-op-de-kaart.md) | P27, C6 | FR-021 tot en met FR-026 |
| [`functies/fouten-op-hun-plek`](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | kennisbank/fouten-op-hun-plek | FR-101, FR-102; K10 |
| [`functies/app-in-het-engels`](../../kennisbank/knowledge/besluiten/functies/app-in-het-engels.md) | V3-2 | FR-012, FR-033, NFR-06; K7, K8, BG-13 |
| [`platform/eerste-release-persoonlijk`](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | teamkennis/OV-01 | FR-021, FR-049, FR-052, FR-070 |
| [`platform/key-per-gebruiker-of-project`](../../kennisbank/knowledge/besluiten/platform/key-per-gebruiker-of-project.md) | zie [litellm-en-keys](../litellm-en-keys/spec.md) | FR-015, FR-071 |
| `ui-v3.md` | V3-10 | FR-027 tot en met FR-032 |
| `ui-v3.md`, stap 4 | – | FR-078 |
| `ui-ux-overhaul.md` §14 | S1 (hier `UO-S1`) | FR-004; D-3, K14 |
| `ui-ux-overhaul.md` §3 en §6 | – | FR-001, FR-002, FR-012, FR-051, FR-057 tot en met FR-061, FR-066, FR-068, FR-092, FR-094 |
| `ui-v2.md` | – | FR-051, FR-052 (de vijfde groep) |
| Fase 7, werklijst en besluiten | A19, C5 | FR-052, FR-066, FR-067, FR-070, FR-091; US-9 |
| Fase 7, werklijst | A20 | FR-034; K3, K4 |
| Fase 7, werklijst | A46, A47 | FR-023, FR-025 |
| Fase 7, werklijst | W29 | FR-012 |
| [personal-connections](../personal-connections/spec.md) | OV-6 | FR-064 |
| `frontend-contract.md` §5.5, §5.7 en §7.3 | – | FR-016, FR-035, FR-072 |
| `DESIGN.md` | P1, P3, P4, P7, P8, S1, S2, S3, S7, C3, C5 | FR-018, FR-020, FR-047, FR-057, FR-060, FR-066, FR-099, FR-100, FR-106, NFR-12 |
| Alleen de code | – | de overige eisen |

**Vervangen.** Een instelbare standaardmap voor My agent (P2 in de README) is vervallen met `A20`. De vier groepen van `ui-ux-overhaul.md` §6 en het eigen
tabblad voor het brein zijn vervangen door de vijf groepen van `ui-v2.md`. De Nederlandse namen van de groepen zijn vervangen met `V3-2`.
