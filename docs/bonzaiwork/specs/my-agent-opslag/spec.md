# My agent: geschiedenis, vastleggen en eigen opslag: specificatie

Dit document zegt **wat** BonzaiWork doet om de notities van My agent te bewaren en terug te halen, en **waarom**.
Hoe het gebouwd is, met bestanden, routes en tijden in de code, staat in [plan.md](plan.md).

| | |
|---|---|
| **Status** | Geschiedenis, terugzetten en herstel zijn gebouwd en werken in de echte app. Eigen opslag online is gebouwd, maar staat achter een vlag die uit staat |
| **Peildatum** | 25 december 2026, code gelezen op commit `986ab2457` van de branch `nightly`. De app is niet gestart en de tests zijn niet gedraaid; enkele fouten zijn met een klein script nagespeeld (§12) |
| **Bronnen** | De code van `packages/bonzaiwork-brains` en `apps/bonzaiwork`, [de releaseschakelaar van teamkennis](../teamkennis/release-switch.md), `docs/bonzaiwork/frontend-contract.md` §7.5, `docs/bonzaiwork/project-breinen-plan.md` (deels achterhaald), `docs/bonzaiwork/to-do/delen-op-verzoek-afwijkingen.md` (de G-nummers) |
| **Besluiten** | [Per beurt vastleggen](../../kennisbank/knowledge/besluiten/breinen/per-beurt-vastleggen.md), [sync is code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md), [git meegeleverd](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md), [alleen SSH](../../kennisbank/knowledge/besluiten/breinen/alleen-ssh.md), [uitgesloten mappen weg](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-weggehaald.md), [terugzetten per notitie](../../kennisbank/knowledge/besluiten/breinen/terugzetten-per-notitie.md), [lijst van breinen herstellen](../../kennisbank/knowledge/besluiten/breinen/lijst-van-breinen-herstellen.md), [sleutel van de server bevestigen](../../kennisbank/knowledge/besluiten/breinen/sleutel-van-de-server-bevestigen.md), [eerste release persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) |
| **Grenst aan** | [my-agent](../my-agent/spec.md): wat My agent is en bevat, het sjabloon, voorkeuren en voorstellen. [teamkennis](../teamkennis/spec.md): alles wat van of naar een team gaat; die specificatie is daar leidend. [engine-en-toegang](../engine-en-toegang/spec.md): wat de AI mag. [releaseschakelaars](../releaseschakelaars/spec.md): de vlaggen zelf. [voor-jou](../voor-jou/spec.md): volgorde en aantal kaarten. [projecten](../projecten/spec.md): projecten als mappen in My agent. [taken](../taken/spec.md): de takenlijsten en het afvinken. [onboarding](../onboarding/spec.md): de eerste start, ook na een kwijtgeraakte lijst. [desktop-en-verpakking](../desktop-en-verpakking/spec.md): de map van de app en de meegeleverde git |
| **Beslist door** | De eigenaar van BonzaiWork |

## Hoe je dit leest

- Dit document beschrijft wat er **is**, ook als dat niet is wat je zou willen. Fouten staan in §12, vragen in §14.
- De app spreekt Engels. Teksten uit de app staan tussen aanhalingstekens, letterlijk. De server schrijft Nederlandse
  titels in de geschiedenis; de app vertaalt die waar ze de soort kent.
- US is een gebruikersverhaal, FR een functionele eis, NFR een niet-functionele eis, SC een succescriterium, RG een
  randgeval, BG een bekende grens, OV een open vraag, K een verschil tussen bronnen.
- Tussen haakjes staat waar een eis vandaan komt. "code" betekent: alleen de code of het commentaar daarin zegt het. "Afgeleid uit
  de code" betekent: de code doet het, maar er is geen document of test gevonden die het zegt. "Reden niet vastgelegd" betekent
  dat er geen reden gevonden is.
- Merktekens: **[VLAG UIT]** gebouwd, maar achter `bonzaiworkPersonalRemote`, die standaard uit staat; bij naam en e-mail (US-17,
  FR-155) volstaat ook `bonzaiworkTeamKnowledge`, die ook uit staat. **[OP SLOT]** zichtbaar, maar niet te gebruiken. **[DEMO]**
  alleen in de demo. **[OPEN]** nog te beslissen. **[NIET GEMETEN]** niet in een draaiende app of op dat systeem nagegaan. Zonder
  merkteken is het gebouwd en doet het mee in de echte app.

## 1. In het kort

- My agent is een gewone map met notities op de computer. BonzaiWork houdt er vanzelf een geschiedenis van bij, buiten
  die map.
- Als alle sessies in My agent 15 seconden stil zijn, legt BonzaiWork alles vast onder de titel van de laatste sessie.
  Wat de gebruiker zelf wijzigde, staat gewoonlijk apart (uitzonderingen: BG-32 en BG-33).
- Alleen Markdown tot 10 MB komt in de geschiedenis. Skills, instellingen, presentaties en spreadsheets niet.
- Eén notitie met iets dat op een wachtwoord of sleutel lijkt, houdt elke vastlegging tegen tot het weg is.
- De gebruiker ziet de laatste 30 wijzigingen, zet een notitie terug of maakt een hele beurt ongedaan, zonder
  bevestiging. Dat is altijd een nieuwe wijziging; de geschiedenis zelf verandert nooit.
- Een project toont zijn eigen stuk van dezelfde geschiedenis.
- Verandert iets buiten BonzaiWork om de instellingen van de geschiedenis, dan stopt het vastleggen en zegt een kaart
  waarom.
- De lijst die zegt welke map My agent is, heeft een laatste goede kopie en wordt vanzelf hersteld.
- In de eerste release blijft alles op dit apparaat. Een eigen privé-plek online is gebouwd **[VLAG UIT]**, en in de
  desktop-app met geen enkele instelling aan te zetten.

## 2. Waarom

**Het probleem.** De AI schrijft in de notities van de gebruiker. Zonder geschiedenis is een verkeerde wijziging niet
terug te halen, en is niet te zien wat de AI deed en wat de gebruiker zelf schreef. De gebruikers zijn geen
ontwikkelaars: ze kennen geen git en hoeven dat ook niet te leren.

**Waarom BonzaiWork vastlegt en niet de AI.** Een model vergeet stappen, of "lost" een botsing op door bestanden weg te
gooien. Een vaste stap in code is te testen ([sync is code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md)).

**Waarom na elke beurt.** Zo blijft de geschiedenis actueel en blijven botsingen klein. Eigen wijzigingen staan apart,
zodat een beurt van de AI ongedaan te maken is zonder eigen werk te raken
([per beurt vastleggen](../../kennisbank/knowledge/besluiten/breinen/per-beurt-vastleggen.md)). Dit besluit is deels
vervangen: het geldt alleen nog voor My agent, want naar een team gaat niets meer vanzelf.

**Waarom de geschiedenis buiten de map staat.** Dan is zij buiten bereik van de gewone bewerkhulpmiddelen van de AI
(`project-breinen-plan.md` §7.4).

**Waarom git meegeleverd is.** De gebruiker hoeft niets te installeren, en de instellingen van een eigen git op de
computer kunnen niets veranderen ([git meegeleverd](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md)).

**Waarom eigen opslag in de eerste release uit staat.** De eigenaar heeft gekozen voor een eerste release die alleen
persoonlijk is, en beoordeelt delen en externe opslag daarna opnieuw
([eerste release persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md)).

## 3. Begrippen

| Begrip | In de app | In code en docs | Betekenis |
|---|---|---|---|
| My agent | "My agent" | persoonlijk brein, `kind: "personal"`, "Mijn agent" | De map met de eigen notities, standaard met de projecten onder `10 Projects/` |
| Geschiedenis | "History" | `<app-map>/history/<id>.git` | Alle vastgelegde wijzigingen van My agent |
| Vastleggen | – | commit | Eén wijziging met titel, tijd en notities in de geschiedenis zetten |
| Beurt | – | turn | Een vraag aan de AI en alles wat zij daarna doet, tot het stil is |
| Eigen wijziging | "Edited by hand" | `own`, "Eigen wijzigingen" | Wat niet bij een beurt hoort |
| Terugzetten | "Restore note … to before this change" | restore met een pad | Eén notitie terug naar vóór een wijziging |
| Ongedaan maken | "Undo this change" | restore zonder pad, revert | Een hele beurt terugdraaien |
| Eigen opslag | "Own storage" | remote, privérepo | Een eigen, lege privé-repository online **[VLAG UIT]** |
| De app-map | – | `<state>`, `BONZAIWORK_STATE_DIR` | Waar BonzaiWork zijn eigen bestanden bewaart, buiten My agent |
| Lijst van breinen | – | `brains.json` | Welke map My agent is, welke projecten teamkennis hebben, en de naam in de geschiedenis |
| Herstellen | "Restore" op een kaart | repair | De instellingen van de geschiedenis terugzetten; de notities blijven zoals ze zijn |
| Code van de server | "Server code" | host key, vingerafdruk | Waaraan de computer een server herkent |

**Woorden met meer betekenissen.** "Restore" is in de app zowel een notitie terugzetten als de instellingen herstellen.
"Share" in de code en in "Share changes" betekent hier versturen naar de eigen opslag, niet delen met een team. "Brein"
is in documenten zowel My agent als teamkennis. "Delen" in meldingen van de server is bij My agent: vastleggen of
versturen naar de eigen opslag.

## 4. Doelen en wat er bewust niet is

**Doelen**

- **D-1** Elke wijziging in een notitie van My agent is terug te halen, zonder dat de gebruiker er iets voor doet.
- **D-2** De gebruiker ziet wat de AI deed en wat hij zelf deed, in woorden die geen git vragen. Nu niet gehaald als er al een
  andere sessie loopt of als er een botsing openstaat (BG-32, BG-33).
- **D-3** Een wachtwoord of sleutel komt niet in de geschiedenis. Nu niet gehaald bij een hernoemde notitie (BG-30) en bij tekst
  boven 1 MiB (FR-048).
- **D-4** Er gaat nooit stil werk verloren, ook niet bij een botsing, een kapot bestand of een herstart. Bekende gaten: BG-22 en
  BG-38.
- **D-5** In de eerste release gaat er voor My agent niets over het netwerk.
- **D-6** Wat stopt, zegt waarom, en wat de gebruiker kan doen.

**Bewust niet gebouwd**

| Wat | Waarom niet |
|---|---|
| Een map uitsluiten van de geschiedenis, of een vaste privémap | Weggehaald (P52): er waren nog geen breinen in gebruik en de eigenaar koos ervoor, tegen het advies in. Wie iets buiten de geschiedenis wil houden, zet het buiten My agent |
| Git-opdrachten door de AI | Een model slaat stappen over of gooit bestanden weg; zie §2 |
| HTTPS met tokens, of inloggen via de browser, voor de eigen opslag | De app hoeft dan geen geheimen te beheren; iedereen die een repository heeft, heeft al een sleutel (project-breinen/B2) |
| Raden welke map My agent was als de lijst kwijt is | Een gok kan een map aanwijzen die de gebruiker juist had weggehaald (G82) |
| Skills, opdrachten en instellingen van de engine in de geschiedenis | Tussen apparaten gaan alleen notities, dus tekst; iets dat kan uitvoeren blijft waar het gemaakt is |
| Een hele beurt ongedaan maken vanaf een project | Een beurt kan ook iets buiten dat project gewijzigd hebben (A4) |
| Een bevestiging vóór terugzetten | De eigen geschiedenis is privé en de stap is zelf weer terug te draaien ([terugzetten per notitie](../../kennisbank/knowledge/besluiten/breinen/terugzetten-per-notitie.md)) |
| Overschrijven van wat online staat (force push) | Dan zou werk van een ander apparaat verdwijnen |
| My agent loskoppelen | Elke sessie werkt ermee |
| Eigen opslag loskoppelen of wisselen | Niet gebouwd; reden niet vastgelegd. De knop staat op slot (OV-02) |

## 5. Wie ermee te maken heeft

| Rol | Wat die doet |
|---|---|
| Gebruiker | Werkt in My agent en in projecten, leest de geschiedenis, zet terug, lost meldingen op |
| De AI | Wijzigt notities. Voert zelf nooit git uit en krijgt dat ook gezegd. Kan in een nieuwe sessie een geheim weghalen of versies samenvoegen |
| De server | Legt vast, bewaakt, zoekt geheimen, herstelt de lijst, en (met de vlag) haalt op en verstuurt |
| Beheerder | Lost toegang tot een server op, en zegt of een nieuwe code van een server klopt **[VLAG UIT]** |
| Wie een losse server draait | De enige die eigen opslag kan aanzetten; in de desktop-app kan het niet |
| Een team | Heeft hier geen rol: My agent deelt met niemand. Zie [teamkennis](../teamkennis/spec.md) |

## 6. Gebruikersverhalen en acceptatiescenario's

### US-1 Wat de AI wijzigt, wordt vanzelf bewaard (P1)

Als gebruiker wil ik dat elke beurt van de AI in My agent vanzelf in de geschiedenis komt, zodat ik altijd terug kan.

**Waarom P1.** Zonder vastleggen is er geen geschiedenis en geen weg terug.
**Los te toetsen.** Laat de AI in een sessie van My agent één notitie wijzigen, wacht 15 seconden, en kijk bij "History".

1. **Gegeven** een sessie in My agent waarin de AI een notitie wijzigt, **wanneer** de beurt klaar is en het 15 seconden
   stil blijft, **dan** staat er één nieuwe wijziging met de titel van die sessie en de naam van de notitie.
2. **Gegeven** een project onder `10 Projects/`, **wanneer** de AI daar een notitie wijzigt, **dan** komt dat in dezelfde
   geschiedenis van My agent.
3. **Gegeven** twee sessies in My agent die tegelijk lopen, **wanneer** de ene stopt en de andere nog werkt, **dan** wordt
   er nog niets vastgelegd. **Wanneer** ook de tweede 15 seconden stil is, **dan** staat het werk van beide in één
   wijziging onder de titel van de laatste.
4. **Gegeven** een beurt met een subtaak, **wanneer** die is afgerond, **dan** staat het werk onder de titel van de
   hoofdsessie, niet onder die van de subtaak.
5. **Gegeven** een sessie buiten My agent, **wanneer** die via de hulpmiddelen van My agent een notitie schrijft, **dan**
   komt dat in de geschiedenis onder de titel van díe sessie.
6. **Gegeven** een gemist signaal dat een sessie klaar is, **wanneer** de engine zegt dat er niets meer loopt, **dan** wordt
   de beurt alsnog vastgelegd.
7. **Gegeven** een gesloten venster of een routine, **wanneer** een beurt eindigt terwijl de server draait, **dan** wordt
   zij net zo goed vastgelegd.
8. **Gegeven** een beurt die geen notitie wijzigde, **wanneer** het stil is, **dan** komt er geen lege wijziging bij.

### US-2 Mijn eigen werk staat apart (P1)

Als gebruiker wil ik dat wat ik zelf typ apart staat van wat de AI doet, zodat ik een beurt ongedaan kan maken zonder
mijn eigen werk te verliezen.

**Waarom P1.** Zonder deze scheiding raakt ongedaan maken ook eigen tekst.
**Los te toetsen.** Wijzig een notitie in een eigen editor, stuur daarna een bericht in My agent, en kijk naar twee
wijzigingen in "History".

1. **Gegeven** een notitie die ik buiten de app wijzigde, en er loopt geen andere sessie in My agent of in een project in zijn map,
   **wanneer** ik daarna een bericht stuur in My agent, **dan** staat mijn wijziging als "Edited by hand" in de geschiedenis, vóór
   die van de beurt. Loopt er wel een andere sessie, of staat er een botsing open, dan komt zij onder de titel van de sessie (BG-32).
2. **Gegeven** dat er geen sessie loopt, **wanneer** ik in de app een taak afvink, **dan** wordt dat meteen vastgelegd als
   "Edited by hand".
3. **Gegeven** dat er alleen een sessie buiten My agent loopt die er niets in schrijft, **wanneer** ik een taak afvink, **dan**
   wacht de vastlegging tot alles stil is, en staat zij als "Edited by hand". **Gegeven** een sessie in My agent of in een project
   in zijn map, **dan** staat het vinkje onder de titel van die sessie (BG-32).
4. **Gegeven** dat ik een project maak terwijl niets loopt, **wanneer** het klaar is, **dan** staat er "Project created".
5. **Gegeven** een wijziging in een ander programma waarna ik niets doe in de app, **wanneer** er tijd verstrijkt, **dan**
   staat zij nog niet in de geschiedenis; dat gebeurt bij de volgende beurt of eigen wijziging in de app.

### US-3 Ik weet wat wel en niet bewaard wordt (P1)

Als gebruiker wil ik weten welke bestanden een geschiedenis hebben.

**Waarom P1.** Wie denkt dat alles terug te halen is, verliest een presentatie.
**Los te toetsen.** Zet een notitie, een presentatie en een notitie van 11 MB in My agent en laat een beurt lopen.

1. **Gegeven** een notitie op `.md` in een gewone map, **wanneer** er vastgelegd wordt, **dan** gaat zij mee.
2. **Gegeven** een presentatie, spreadsheet, afbeelding of script, **wanneer** er vastgelegd wordt, **dan** gaat het bestand
   niet mee, blijft het op schijf staan, en zegt de app daar niets over (BG-01).
3. **Gegeven** een notitie boven 10 MB, **wanneer** er vastgelegd wordt, **dan** gaat zij niet mee. De app noemt haar alleen
   als eigen opslag aan staat (`bonzaiworkPersonalRemote`) **[VLAG UIT]**: "1 file does not share" met "{name} (larger than 10 MB)".
4. **Gegeven** een eigen skill in `.opencode/`, **wanneer** er vastgelegd wordt, **dan** gaat zij niet mee.
5. **Gegeven** een `.gitignore` in My agent die notities uitsluit, **wanneer** er vastgelegd wordt, **dan** gaan die notities
   toch mee.
6. **Gegeven** een map die ik `Privé` noem, **wanneer** er vastgelegd wordt, **dan** gaat zij gewoon mee; er is geen map die
   uitgezonderd is om haar naam.

### US-4 Een wachtwoord komt niet in de geschiedenis (P1)

Als gebruiker wil ik dat BonzaiWork stopt als er een wachtwoord of sleutel in een notitie staat, en dat het mij helpt het
weg te halen.

**Waarom P1.** Wat eenmaal in een geschiedenis staat, is er moeilijk uit te krijgen.
**Los te toetsen.** Zet een tekst in de vorm van een API-sleutel in een notitie en laat een beurt lopen.

1. **Gegeven** een notitie met iets dat op een sleutel lijkt, **wanneer** er vastgelegd wordt, **dan** wordt er niets
   vastgelegd, ook niet van de andere notities, en verschijnt de kaart "Updating stopped" met "Not saved in your own files:
   {note} contains something that looks like a password or key. Ask your agent to remove it."
2. **Gegeven** meer notities met een treffer, **wanneer** de kaart verschijnt, **dan** noemt zij het aantal: "Not saved in
   your own files: {n} notes contain something that looks like a password or key. Ask your agent to remove it."
3. **Gegeven** die kaart, **wanneer** ik op "Ask your agent" klik, **dan** opent een nieuwe sessie "Restore notes" met een
   vaste opdracht die de notitie bij haar pad noemt.
4. **Gegeven** dat het geheim weg is, **wanneer** de volgende beurt of eigen wijziging wordt vastgelegd, **dan** gaat alles
   alsnog mee en verdwijnt de kaart.
5. **Gegeven** een treffer, **wanneer** de app of het log iets meldt, **dan** staat de gevonden tekst er nooit in, alleen het
   bestand, de soort en de regel.
6. **Gegeven** dat er geen model is, **wanneer** ik op "Ask your agent" klik, **dan** gebeurt er niets en krijg ik geen
   melding (BG-11).
7. **Gegeven** een notitie die ik hernoem of verplaats en waar ook een sleutel bij komt, **wanneer** er vastgelegd wordt, **dan**
   zou dat tegengehouden moeten worden. Nu gebeurt dat niet: de sleutel komt zonder melding in de geschiedenis (BG-30).

### US-5 Ik zie wat er veranderde (P1)

Als gebruiker wil ik op de pagina My agent zien wie wat wanneer wijzigde.

**Waarom P1.** Terugzetten begint met de juiste wijziging vinden.
**Los te toetsen.** Open "My agent" en lees "History".

1. **Gegeven** meer dan zes wijzigingen, **wanneer** ik "History" bekijk, **dan** staan de zes nieuwste open en de rest achter
   "Older changes ({n})".
2. **Gegeven** een wijziging, **wanneer** ik de regel lees, **dan** zie ik een titel, wie het was, wanneer, en hoogstens drie
   namen van notities.
3. **Gegeven** geen wijzigingen, **wanneer** ik "History" bekijk, **dan** staat er "No changes yet."
4. **Gegeven** een wijziging van een sessie op deze computer die op mijn naam staat, **wanneer** ik het menu open, **dan** kan
   ik "Open the session" kiezen.
5. **Gegeven** de eerste release, waarin ik geen naam kan instellen, **wanneer** ik de geschiedenis lees, **dan** staat er
   "BonzaiWork" waar "You" zou staan, en ontbreekt "Open the session" **[NIET GEMETEN]** (BG-09).
6. **Gegeven** dat de geschiedenis niet op te halen is, **wanneer** ik de pagina open, **dan** staat er "No changes yet.",
   alsof zij leeg is (BG-12).
7. **Gegeven** een wijziging in een bestand van de agent zelf, zoals `AGENTS.md`, **wanneer** ik de regel lees, **dan** staat de
   regel er wel, maar zonder die naam.

### US-6 Ik haal iets terug (P1)

Als gebruiker wil ik één notitie terugzetten of een hele beurt ongedaan maken.

**Waarom P1.** Dit is waar de geschiedenis voor bestaat.
**Los te toetsen.** Laat de AI een notitie wijzigen, kies "Restore note {note} to before this change", en lees de notitie.

1. **Gegeven** een wijziging, **wanneer** ik een notitie terugzet, **dan** heeft zij weer de tekst van vóór die wijziging,
   verschijnt "Restored", en staat er een nieuwe regel "{note} restored".
2. **Gegeven** een beurt van een sessie, **wanneer** ik "Undo this change" kies, **dan** zijn alle notities van die beurt
   terug, verschijnt "Undone", en staat er een regel "Undone: {titel}".
3. **Gegeven** eigen wijzigingen die nog niet vastlagen, **wanneer** ik iets terugzet, **dan** worden die eerst vastgelegd.
   Staat er ergens in My agent een geheim, dan lukt dat vastleggen niet en gaat het terugzetten toch door (RG-06, BG-38).
4. **Gegeven** een notitie die in die wijziging ontstond, **wanneer** ik haar terugzet naar ervoor, **dan** verdwijnt zij,
   zonder waarschuwing (BG-04). Zij blijft in de geschiedenis staan.
5. **Gegeven** een notitie die daarna weer gewijzigd is, **wanneer** ik de beurt ongedaan maak, **dan** verandert er niets en
   staat bovenaan: "This change cannot simply be undone: the same notes were changed again afterwards. Put the notes back
   one at a time."
6. **Gegeven** een beurt die ook iets raakte dat geen gewone notitie is, **wanneer** ik haar ongedaan maak, **dan** verandert er
   niets en staat er: "Bonzai did not undo this change: it also affected something that is not a regular note. Put the
   notes back one at a time."
7. **Gegeven** een wijziging met de hand, **wanneer** ik het menu open, **dan** ontbreekt "Undo this change"; terugzetten per
   notitie kan wel.
8. **Gegeven** een apparaat dat alleen mag lezen, **wanneer** ik het menu open, **dan** ontbreken terugzetten en ongedaan maken.
9. **Gegeven** een beurt die al ongedaan gemaakt is, **wanneer** ik haar nog eens ongedaan maak, **dan** verandert er niets, en krijg
   ik een algemene fout in plaats van uitleg (BG-39).

### US-7 De geschiedenis van één project (P2)

Als gebruiker wil ik in een project alleen de wijzigingen van dat project zien.

**Waarom P2.** Handig bij veel projecten; het kan ook vanaf de pagina My agent.
**Los te toetsen.** Open de instellingen van een project en kies "Your history".

1. **Gegeven** teamkennis uit, **wanneer** ik de instellingen van een project open, **dan** is er een groep "Your history" met de
   wijzigingen die zijn map raakten, met alleen de notities daaruit.
2. **Gegeven** een project zonder wijzigingen, **wanneer** ik die groep open, **dan** staat er "No changes in this project’s notes yet."
3. **Gegeven** een wijziging, **wanneer** ik het menu open, **dan** kan ik losse notities terugzetten, maar geen hele beurt
   ongedaan maken.
4. **Gegeven** teamkennis aan, **wanneer** ik de groep open, **dan** heet zij "Team knowledge" en staat de geschiedenis van het
   team eronder. Zie [teamkennis](../teamkennis/spec.md).
5. **Gegeven** My agent zelf, **wanneer** ik zijn projectinstellingen open, **dan** is deze groep er niet.

### US-8 My agent zegt dat het bewaren gestopt is (P1)

Als gebruiker wil ik weten dat mijn wijzigingen niet meer bewaard worden, en wat ik kan doen.

**Waarom P1.** Stil niet bewaren is het ergste wat dit onderdeel kan doen.
**Los te toetsen.** Zet een geheim in een notitie, laat een beurt lopen, en kijk op de pagina My agent en in een sessie
van My agent. Kijk ook op Voor jou: daar staat nu niets.

1. **Gegeven** dat vastleggen stopte, **wanneer** ik "My agent" open, **dan** staat daar de kaart "Updating stopped" met de reden.
2. **Gegeven** hetzelfde, **wanneer** ik Voor jou open, **dan** staat daar niets over My agent, en telt het aantal in de zijbalk het
   niet mee: de app laat kaarten weg van projecten die niet in de zijbalk staan (BG-31).
3. **Gegeven** hetzelfde, **wanneer** ik een sessie in My agent open, **dan** staat de kaart boven het invoerveld, tenzij een
   vraag of toestemming wacht.
4. **Gegeven** de link "Open My agent" op die kaart, **wanneer** ik erop klik, **dan** kom ik nu in de projectinstellingen van My
   agent, waar de kaart met knoppen niet staat (BG-05).
5. **Gegeven** dat een ander programma de instellingen van de geschiedenis wijzigde, **wanneer** er vastgelegd wordt, **dan**
   gebeurt dat niet, en zegt de kaart: "The settings were changed outside Bonzai. Restore them to put them back; your
   notes will stay."
6. **Gegeven** die kaart en de vlag uit, **wanneer** ik haar lees, **dan** is er geen knop "Restore" en kan ik in de app niet verder
   (BG-06).
7. **Gegeven** die kaart en de vlag aan **[VLAG UIT]**, **wanneer** ik op "Restore" klik, **dan** staan de instellingen terug,
   verschijnt "Restored" en gaat vastleggen verder.
8. **Gegeven** dat git zelf faalt, bijvoorbeeld door een volle schijf, **wanneer** er vastgelegd wordt, **dan** ziet de gebruiker
   niets; alleen het log meldt het (BG-07).

### US-9 De lijst van breinen komt terug (P1)

Als gebruiker wil ik dat My agent blijft werken als een bestand van BonzaiWork kapotgaat.

**Waarom P1.** Bij een onleesbaar bestand verdwenen eerder alle breinen uit de app (G82).
**Los te toetsen.** Sluit de app, maak `brains.json` onleesbaar, en start opnieuw.

1. **Gegeven** een onleesbare `brains.json` en een laatste goede kopie, **wanneer** de app start, **dan** werkt alles door met die
   kopie en staat op Voor jou "My agent and your team knowledge were restored".
2. **Gegeven** die kaart, **wanneer** ik op "Seen" klik, **dan** blijft zij weg, ook na een nieuw venster.
3. **Gegeven** dat ik de kaart sloot en hetzelfde na een latere start weer gebeurt, **wanneer** de server haar tussendoor niet
   meer noemde, **dan** verschijnt zij opnieuw.
4. **Gegeven** geen goede kopie, **wanneer** de app start, **dan** begint de eerste start opnieuw met: "Bonzai could not read your
   team knowledge and My agent settings. Your folders and notes are still there."
5. **Gegeven** een bestand dat niet te lezen en ook niet opzij te zetten is, **wanneer** de app start, **dan** staat er "Changes are
   not saved", in rood en zonder sluitknop, en schrijft BonzaiWork er tot de volgende start niet overheen.
6. **Gegeven** een kapot bestand met open voorstellen, **wanneer** de app start, **dan** wordt dat bestand opzij gezet en zegt Voor
   jou welke voorstellen weg zijn.
7. **Gegeven** dat `brains.json` helemaal weg is, **wanneer** de app start, **dan** begint BonzaiWork met een lege lijst, zonder
   melding, ook als de laatste goede kopie er nog staat (BG-37).

### US-10 De map is weg, en ik begin opnieuw (P2)

Als gebruiker wil ik dat de app blijft werken als ik de map van My agent buiten de app hernoemde of weggooide.

**Waarom P2.** Zeldzaam, maar zonder dit werkt geen enkele sessie.
**Los te toetsen.** Hernoem de map met de app dicht en start de app.

1. **Gegeven** een map die weg of leeg is, **wanneer** de app start, **dan** staat er een verse My agent met het sjabloon.
2. **Gegeven** een map met alleen `10 Projects` en verborgen bestanden, **wanneer** de app start, **dan** komt het sjabloon
   erbij en blijven de projecten staan.
3. **Gegeven** een map waarin nog iets anders staat, **wanneer** de app start, **dan** verandert er niets; een weggegooid
   sjabloonbestand komt niet terug.
4. **Gegeven** een nieuwe start, **wanneer** er vastgelegd wordt, **dan** loopt de oude geschiedenis door en staan de verdwenen
   notities erin.
5. **Gegeven** de hernoemde map, **wanneer** de app start, **dan** blijft die onaangeroerd.

### US-11 Alles blijft op deze computer (P1)

Als gebruiker van de eerste release wil ik zeker weten dat mijn notities voor bewaren nergens heen gaan.

**Waarom P1.** Dit is de stand die iedereen krijgt.
**Los te toetsen.** Open "My agent" in de desktop-app en kijk bij "Private".

1. **Gegeven** de desktop-app, **wanneer** ik "My agent" open, **dan** staat er "Only on this computer" en bij "Own storage" "None;
   everything stays on this computer", zonder knop.
2. **Gegeven** een omgeving die de vlag aanzet, **wanneer** de desktop-app start, **dan** staat eigen opslag toch uit.
3. **Gegeven** een eigen opslag die eerder gekoppeld was, **wanneer** de vlag uit staat, **dan** wordt er niets opgehaald of
   verstuurd, toont de app de koppeling niet, en blijft zij bewaard voor als de vlag weer aan gaat.
4. **Gegeven** de vlag uit, **wanneer** iets toch om versturen, koppelen of samenvoegen vraagt, **dan** weigeren zowel de app als
   de server.

### US-12 Mijn notities ook op een eigen plek online (P2) [VLAG UIT]

Als gebruiker wil ik My agent aan een eigen privé-repository koppelen, zodat er een kopie buiten mijn computer is.

**Waarom P2.** Nuttig, maar bewust geen deel van de eerste release.
**Los te toetsen.** Zet op een losse server de vlag aan, maak een lege repository, en koppel haar met "Connect".

1. **Gegeven** geen koppeling, **wanneer** ik bij "Own storage" op "Connect" klik, **dan** opent een paneel dat vooraf zegt:
   "All My agent notes go to this place; anyone with access to it can see them. Disconnecting is not available in this
   version yet."
2. **Gegeven** een link die ik plak, **wanneer** dat gebeurt, **dan** test de app haar meteen, en gaat "Connect" pas aan als zij
   werkt.
3. **Gegeven** een lege repository, **wanneer** ik koppel, **dan** gaat de hele geschiedenis erheen, verschijnt "Connected", en
   toont de rij de link; een adres van de vorm `git@server:pad` staat er in `https://`-vorm (FR-122).
4. **Gegeven** een repository met een andere geschiedenis, **wanneer** ik koppel, **dan** weigert BonzaiWork, komt er niets in My
   agent en wordt er niets verstuurd. Bovenaan de werkplek staat dan de Nederlandse zin van de server: "Deze repository is niet
   leeg en hoort niet bij dit brein. Kies een lege, private repository." (BG-36)
5. **Gegeven** een map in iCloud, OneDrive, Dropbox of Google Drive, **wanneer** ik de rij bekijk, **dan** staat er een slot met
   "This folder already syncs through a cloud service".
6. **Gegeven** een gekoppelde opslag, **wanneer** ik het menu open, **dan** staat "Disconnect" er **[OP SLOT]**, met "Not
   available in this version yet. Ask your administrator when it will be available."
7. **Gegeven** een koppeling die mislukt, **wanneer** de fout komt, **dan** staat zij bovenaan de werkplek, sluit het paneel, en
   moet ik de link opnieuw plakken (BG-16).
8. **Gegeven** een tweede computer met een eigen, nieuwe My agent, **wanneer** ik die aan dezelfde gevulde repository wil
   koppelen, **dan** wordt dat geweigerd (BG-13).

### US-13 Een server die ik niet ken, of die veranderd is (P2) [VLAG UIT]

Als gebruiker wil ik zelf bevestigen dat een server de juiste is, zodat mijn notities niet bij een ander terechtkomen.

**Waarom P2.** Nodig voor eigen opslag op een andere server dan GitHub.com of GitLab.com.
**Los te toetsen.** Test een link naar een eigen server; vervang daarna zijn sleutel en werk opnieuw bij.

1. **Gegeven** een server die deze computer niet kent, **wanneer** ik de link test, **dan** staat er "Bonzai does not know the
   server {host} yet. Trust it only if your administrator says it is the right one.", met de knop "Trust server" en de
   codes achter "Technical details".
2. **Gegeven** een server die een andere code geeft dan eerst, **wanneer** er bijgewerkt wordt, **dan** stopt alles en toont de
   kaart "Trust server"; het venster toont de nieuwe en de oude code naast elkaar.
3. **Gegeven** dat venster, **wanneer** de server intussen weer een andere code geeft, **dan** wordt er niets vertrouwd en staat er:
   "The server now gives a different code from the one you just saw. Nothing has been trusted; compare the new code again."
4. **Gegeven** een server die geen code geeft, **wanneer** ik de kaart lees, **dan** is er geen knop en verwijst zij naar de
   beheerder, met een van de zinnen van FR-129.
5. **Gegeven** dat ik bevestig, **wanneer** dat lukt, **dan** verschijnt "Server trusted" en gaat bijwerken verder.

### US-14 Bijwerken en versturen zonder erbij na te denken (P2) [VLAG UIT]

Als gebruiker wil ik dat de eigen opslag vanzelf meeloopt, ook als ik even geen verbinding heb.

**Waarom P2.** Zonder dit is de eigen opslag een kopie die je zelf moet bijhouden.
**Los te toetsen.** Koppel, trek de netwerkkabel eruit, laat een beurt lopen en sluit weer aan.

1. **Gegeven** een gekoppelde opslag, **wanneer** ik een bericht stuur, **dan** haalt BonzaiWork eerst op wat er nieuw is, en wacht
   daar hoogstens 5 seconden op.
2. **Gegeven** een beurt die klaar is, **wanneer** zij vastligt, **dan** wordt zij verstuurd, en staat onder de beurt "Saving" en
   daarna "Saved in your own files".
3. **Gegeven** geen verbinding, **wanneer** een beurt klaar is, **dan** ligt zij lokaal vast, staat er "Will be saved when you are
   online again", en probeert BonzaiWork het opnieuw na 30 seconden, 2, 5 en 15 minuten, en dan elke 15 minuten.
4. **Gegeven** een opslag die ik alleen mag lezen, **wanneer** er verstuurd wordt, **dan** blijft alles lokaal en staat er
   "Read-only".
5. **Gegeven** een geschiedenis die online herschreven is, **wanneer** er bijgewerkt wordt, **dan** stopt alles en wordt er niets
   verstuurd.
6. **Gegeven** een andere sessie die in My agent loopt, **wanneer** ik een bericht stuur in My agent of een project in zijn map,
   **dan** wordt er alleen opgehaald en verandert er geen bestand onder die sessie. Stuur ik het bericht in een project buiten die
   map, dan werkt BonzaiWork My agent wél bij (BG-33).
7. **Gegeven** een kaart met "Retry", **wanneer** ik erop klik en het lukt, **dan** staat er "Kept in your own storage".

### US-15 Dezelfde notitie op twee apparaten gewijzigd (P2) [VLAG UIT]

Als gebruiker wil ik bij een botsing kiezen, zonder dat er iets verloren gaat.

**Waarom P2.** Het kan alleen met eigen opslag en twee apparaten.
**Los te toetsen.** Wijzig dezelfde zin op twee gekoppelde apparaten en werk op het tweede bij.

1. **Gegeven** een botsing, **wanneer** er bijgewerkt wordt, **dan** verandert er niets in mijn notities en verschijnt de kaart "The
   same note was changed on another device".
2. **Gegeven** die kaart, **wanneer** ik "Ask your agent to combine them" kies, **dan** staan beide versies in de notities en
   opent een sessie "Combine versions" die ze samenvoegt.
3. **Gegeven** dat die sessie klaar is, **wanneer** er nog een markering in een notitie staat, **dan** blijft de kaart staan als "Both
   versions are in the notes", met de regel "Both versions are in the notes · waiting to be combined" en de knoppen "Try again with
   your agent" en "Keep my version separate". De kaart zegt niet hoeveel notities nog niet klaar zijn.
4. **Gegeven** die kaart, **wanneer** ik "Keep my version separate" kies, **dan** staat mijn versie op een eigen plek in de opslag en
   gaat My agent verder met de versie van het andere apparaat. De melding daarna klopt niet (BG-35).
5. **Gegeven** dat mijn versie niet te versturen is en er nog niet werd samengevoegd, **wanneer** ik haar apart wil bewaren, **dan**
   blijven mijn notities zoals ze zijn en blijft de kaart staan. Werd er al samengevoegd, dan is dat werk weg (BG-27).
6. **Gegeven** een botsing die openstaat en nog niet wordt samengevoegd, **wanneer** ik blijf werken, **dan** blijft lokaal vastleggen
   doorgaan; alleen overnemen en versturen wachten. **Gegeven** dat het samenvoegen begonnen is, **dan** legt een beurt niets vast
   tot er geen markering en geen geheim meer in de samengevoegde notities staat.
7. **Gegeven** een herstart tijdens het samenvoegen, **wanneer** de app weer start, **dan** gaat het samenvoegen verder waar het was.
8. **Gegeven** dat het samenvoegen begonnen is, **wanneer** ik in de app een taak afvink, **dan** komen de notities met markeringen
   mee in de geschiedenis, en na een herstart ook in de eigen opslag. Dat is een fout (BG-34).

### US-16 Niets binnenhalen dat iets kan uitvoeren (P2) [VLAG UIT]

Als gebruiker wil ik dat mijn eigen opslag niet gebruikt kan worden om iets op mijn computer te laten draaien.

**Waarom P2.** Hoort bij eigen opslag; zonder deze regel is zij niet veilig aan te zetten.
**Los te toetsen.** Zet in de repository een bestand `.opencode/plugin/x.js` en werk bij.

1. **Gegeven** een binnenkomend bestand dat geen gewone notitie is, **wanneer** er bijgewerkt wordt, **dan** wordt er niets
   overgenomen, ook de rest niet, en zegt de kaart om welk bestand het gaat.
2. **Gegeven** dat het bestand in een latere wijziging weer weg is, **wanneer** er bijgewerkt wordt, **dan** blijft het geweigerd,
   want het staat nog in de geschiedenis; de opslag moet terug naar een stand van ervoor.
3. **Gegeven** een binnenkomende notitie boven 10 MB, **wanneer** er bijgewerkt wordt, **dan** gebeurt hetzelfde.
4. **Gegeven** een notitie die landt op iets lokaals dat niet meegaat, **wanneer** er bijgewerkt wordt, **dan** wordt er niets
   overschreven en zegt de kaart wat er weg moet.

### US-17 Mijn naam in de geschiedenis (P3) [VLAG UIT]

Als gebruiker wil ik dat mijn wijzigingen op mijn naam staan.

**Waarom P3.** Voor My agent alleen is het een detail; voor een team telt het echt, zie [teamkennis](../teamkennis/spec.md).
**Los te toetsen.** Zet een van beide vlaggen aan, vul naam en e-mail in, laat een beurt lopen en lees "History".

1. **Gegeven** een vlag aan, **wanneer** ik de instellingen van de app open, groep "My agent", **dan** staan er lege velden "Name" en
   "E-mail" onder "Name and email shown with what you share".
2. **Gegeven** een ingevulde naam, **wanneer** er vastgelegd wordt, **dan** staat er "You" in de geschiedenis.
3. **Gegeven** een git op mijn computer met een naam erin, **wanneer** er vastgelegd wordt, **dan** wordt die naam niet gebruikt.
4. **Gegeven** een e-mailadres zonder `@`, **wanneer** ik het opsla, **dan** staat er "Enter an email address containing @".
5. **Gegeven** beide vlaggen uit, **wanneer** ik de instellingen open, **dan** ontbreken deze velden.

## 7. Functionele eisen

### A. Registreren en opnieuw beginnen

- **FR-001** Er is precies één My agent per installatie; een tweede wordt geweigerd met `personal_exists`. (contract)
- **FR-002** Dezelfde map nog eens registreren verandert niets en geeft de huidige toestand. (contract)
- **FR-003** De geschiedenis staat in `history/<id>.git` in de app-map; in de map van My agent komt nooit een map `.git`.
  (een `.git` die door een clouddienst gaat, raakt beschadigd, en buiten de map ligt zij buiten bereik van de
  bewerkhulpmiddelen; `project-breinen-plan.md` §5.1.1 en §7.4)
- **FR-004** Bestaat er al een geschiedenis voor deze My agent, dan loopt die door. (afgeleid uit de code)
- **FR-005** Bij het registreren komt van het sjabloon alleen wat ontbreekt; bestaande bestanden blijven.
  Inhoud: zie [my-agent](../my-agent/spec.md).
- **FR-006** Loopt er bij het registreren geen sessie, dan volgt meteen een eerste vastlegging als eigen wijziging. (code)
- **FR-007** My agent is niet los te koppelen: `personal_required`, "Je agent kun je niet loskoppelen: elke chat in BonzaiWork
  werkt ermee." (elke sessie werkt ermee)
- **FR-008** Bevat de map bij een start alleen `10 Projects` en namen die met een punt beginnen, dan schrijft BonzaiWork het
  sjabloon opnieuw. (anders werkt geen enkele sessie)
- **FR-009** Staat er iets anders in de map, dan komt er niets terug, ook geen weggegooid sjabloonbestand. (het weggooien kan een
  keuze zijn; afgeleid uit de code en de tests)
- **FR-010** Opnieuw beginnen gebeurt niet op een apparaat dat alleen mag lezen. (code)
- **FR-011** De geschiedenis blijft bij opnieuw beginnen bestaan. De eigen startnotitie van elk project komt niet vanzelf terug.
  (code)

### B. Wanneer er vastgelegd wordt

- **FR-012** BonzaiWork legt vast als elke sessie in My agent en in de projecten in zijn map 15 seconden stil is.
  (project-breinen/B3)
- **FR-013** Een sessie hoort bij My agent als haar map die van My agent is of erin ligt. Links worden eerst gevolgd; op Windows
  tellen hoofdletters en de soort schuine streep niet. (code)
- **FR-014** Vóór het vastleggen vraagt BonzaiWork de engine of er echt niets loopt. Zegt die van wel, dan kijkt het na 1 minuut
  opnieuw. (code)
- **FR-015** Een gemist einde van een beurt wordt binnen ongeveer 10 seconden opgemerkt, en telt daarna als stil. (de engine
  speelt gebeurtenissen niet opnieuw af)
- **FR-016** Een beurt die net aangekondigd is, krijgt 10 seconden om in de engine zichtbaar te worden voor zij als klaar telt.
  (code)
- **FR-017** Begint er een sessie tijdens de stilte, dan wacht het vastleggen op haar. (code)
- **FR-018** Alles wat sinds de vorige stilte veranderde, staat in één wijziging onder de titel van de laatste sessie.
  (project-breinen/B3)
- **FR-019** Een subtaak telt onder de sessie die haar startte. (code)
- **FR-020** Een sessie zonder titel heet in de geschiedenis "Chat". (code)
- **FR-021** Schrijft een sessie buiten My agent via de hulpmiddelen van My agent, dan komt dat onder haar eigen titel. (code)
- **FR-022** Het vastleggen gebeurt op de server, dus ook voor routines, subtaken en met een gesloten venster.
  (`project-breinen-plan.md` §3.3)
- **FR-023** Is er niets veranderd, dan komt er geen wijziging bij. (code)
- **FR-024** De AI voert zelf nooit git uit; haar instructie zegt: "Voer zelf nooit git uit en schrijf niets in een map `.git`."
  (kennisbank/sync-is-code; de regels zelf: [engine-en-toegang](../engine-en-toegang/spec.md))

### C. Eigen wijzigingen

- **FR-025** Wat al veranderd was vóór een beurt, wordt eerst apart vastgelegd als "Eigen wijzigingen"; de app toont "Edited by
  hand". Dat gebeurt niet als er al een andere sessie in My agent of in een project in zijn map loopt, en niet zolang er een botsing
  openstaat **[VLAG UIT]**. Het gebeurt ook niet als de engine bij een bericht uit My agent of uit een project in zijn map niet
  binnen 5 seconden zegt wat er loopt, ook met de vlag uit: de beurt is dan al begonnen. In al deze gevallen komt het eigen werk
  onder de titel van de sessie (BG-32). (project-breinen/B3; de uitzonderingen: code)
- **FR-026** Een eigen wijziging in de app, zoals een taak, een goedgekeurd voorstel (een voorkeur, of een wijziging van `USER.md` of
  `SOUL.md`) of een eigen skill, wordt meteen vastgelegd als er geen sessie loopt. Een skill staat zelf niet in de geschiedenis
  (FR-034); de vastlegging neemt dan alleen mee wat er verder veranderd was. (code)
- **FR-027** Loopt er wel een sessie, waar dan ook, dan wacht die vastlegging tot alles stil is. Liep er een sessie in My agent of in
  een project in zijn map, of schreef een sessie erbuiten in My agent, dan wordt eerst die beurt vastgelegd en staat de eigen
  wijziging onder de titel van die sessie. Anders staat zij apart als eigen wijziging. Een goedgekeurd voorstel is een uitzondering:
  loopt er een sessie, dan wordt er niets ingepland en komt het mee met de eerstvolgende vastlegging, welke dat ook is. Dat kan ook
  een latere beurt zijn. (code)
- **FR-028** Een nieuw project staat als "Project gemaakt", in de app "Project created"; moest het wachten, dan volgens FR-027. (code)
- **FR-029** Een wijziging in een ander programma wordt pas vastgelegd bij de volgende beurt of eigen wijziging in de app. (geen
  aparte timer; reden niet vastgelegd)
- **FR-030** Een wijziging staat op de ingestelde naam en het e-mailadres; zonder instelling op `BonzaiWork
  <bonzaiwork@localhost>`, en nooit op die uit een git op de computer. (fase 7, C6)

### D. Wat in de geschiedenis komt

- **FR-031** Alleen bestanden die op `.md` eindigen, komen in de geschiedenis. (alleen tekst; geen instelling of script) Een
  nieuwe notitie met een uitgang in hoofdletters (`NOTITIE.MD`) wordt op een schijf die hoofdletters onderscheidt niet gevonden en
  gaat daar niet mee. (code)
- **FR-032** Een notitie boven 10 MiB gaat niet mee. (code)
- **FR-033** Een snelkoppeling gaat niet mee, en een map die naar een andere repository verwijst ook niet. (code)
- **FR-034** Alles in of met de naam `.opencode`, `.claude` of `.agents` gaat niet mee, op elke diepte. (skills en instellingen
  blijven op het apparaat waar ze gemaakt zijn)
- **FR-035** `.obsidian`, `.trash`, `.logseq` en `.git` gaan niet mee, op elke diepte. (code; bevestigd in delen-op-verzoek/P52)
- **FR-036** `_bewaard/` in de wortel, en `_gedeeld/` en `_bewaard/` direct in een projectmap, gaan niet mee. (kopieën en
  teamkennis horen niet in de eigen geschiedenis)
- **FR-037** `_tools/` in de wortel gaat niet mee. (daar staan hulpmiddelen die iets uitvoeren)
- **FR-038** Hoofdletters, onzichtbare tekens, brede letters, en punten of spaties aan het eind van een naam maken voor deze regels
  geen verschil, en een korte Windows-naam voor een map van de engine (`OPENCO~1`) ook niet. (een schijf kan zo'n naam als
  dezelfde map lezen)
- **FR-039** Een gewone naam met een tilde, zoals `Git~1`, gaat gewoon mee. (code)
- **FR-040** Een `.gitignore`, van wie ook, verandert niets aan deze regels. (zij zou anders een geweigerde map kunnen
  terughalen of notities tegenhouden)
- **FR-041** Er is geen instelling om een map uit te sluiten en geen privémap. (P52)
- **FR-042** Wat niet meegaat, blijft op schijf zoals het is. Stond het van vroeger in de geschiedenis, dan gaat het eruit bij de
  volgende vastlegging en blijft het bestand staan. (code)
- **FR-043** De inhoud van een notitie wordt nooit omgezet, ook regeleinden niet. (op schijf komt precies wat gecontroleerd is)

### E. Wachtwoorden en sleutels

- **FR-044** Vóór elke gewone vastlegging zoekt BonzaiWork naar wachtwoorden en sleutels in elke notitie die git als nieuw of
  gewijzigd ziet. Een notitie die git als hernoemd ziet, wordt nu niet doorzocht, niet op inhoud en niet op naam, ook niet als er
  tekst bij kwam (BG-30). Dat is een fout: bij herbouw hoort zij wel doorzocht te worden. (code)
- **FR-045** Eén treffer houdt de hele vastlegging tegen, in heel My agent, ook zonder eigen opslag. (reden niet vastgelegd
  waarom ook de andere notities wachten)
- **FR-046** Op naam worden herkend: `.env` en `.env.*` (behalve `.example`, `.sample`, `.template`), `id_rsa`, `id_dsa`, `id_ecdsa`,
  `id_ed25519` (ook met `_sk`), de uitgangen `.pem`, `.key`, `.p12`, `.pfx`, `.keystore`, `.jks`, en `.netrc`, `.pgpass`, `.npmrc`,
  `.pypirc`, `credentials`, `credentials.json`. Hoofdletters tellen daarbij niet. In My agent telt dit alleen voor een naam
  die ook op `.md` eindigt, zoals `.env.md`; al het andere gaat door FR-031 toch niet mee. (dat laatste is afgeleid uit de code)
- **FR-047** In de tekst worden herkend: een blok met een privésleutel, API-sleutels die met `sk-` beginnen, sleutels van GitHub,
  GitLab, AWS, Google, Slack en Stripe, en een token in de vorm van een JWT. (code)
- **FR-048** De tekst van een notitie boven 1 MiB wordt niet doorzocht, alleen haar naam. (reden niet vastgelegd)
- **FR-049** Een melding noemt bestand, soort en regel, en nooit de gevonden tekst. (anders staat de sleutel in de melding, de
  sessie en het log)
- **FR-050** Alle treffers worden in één keer genoemd. (dan lost één sessie ze samen op)
- **FR-051** De volgende schone vastlegging haalt de fout weg, ook als er niets vast te leggen was. (code)
- **FR-052** Terugzetten en ongedaan maken gaan niet door deze controle; hun tekst stond al in de geschiedenis. (afgeleid uit
  de code)

### F. Geschiedenis lezen

- **FR-053** De app toont de laatste 30 wijzigingen; er is geen volgende pagina. (code)
- **FR-054** De 6 nieuwste staan open, de rest achter "Older changes ({n})". (details achter een klik)
- **FR-055** Een regel toont titel, wie, wanneer en hoogstens 3 notities. "You" staat er als het e-mailadres van de wijziging dat van
  de gebruiker is. (code)
- **FR-056** Het e-mailadres gaat niet naar de app. (code)
- **FR-057** Een beurt houdt de titel van haar sessie. Andere soorten krijgen een Engelse titel van de app: "Edited by hand",
  "Project created", "{note} restored" (zonder notitie "Note restored") en "Undone: {titel}" (zonder titel "Change undone").
  (fase 7, A34: zo is de tekst te wijzigen zonder de server)
- **FR-058** Een notitie heet naar haar bestand: zonder `.md`, met spaties voor `-` en `_`, en met een hoofdletter vooraan. (code)
- **FR-059** Bestanden van de agent zelf worden niet genoemd: alles in `_system`, `HARNESS` en `_meta`, en `AGENTS.md`, `USER.md` en
  `SOUL.md`. De regel blijft wel staan. (A10)
- **FR-060** Zonder wijzigingen staat er "No changes yet." (code)
- **FR-061** De geschiedenis ververst na een actie in de app, als het venster weer aandacht krijgt en als de pagina opnieuw opent;
  niet uit zichzelf. (code)
- **FR-062** Elke regel heeft een menu "Actions for this change". Het ontbreekt als er niets te kiezen is. (code)
- **FR-063** "Open the session" staat er alleen bij een beurt op naam van de gebruiker. (een sessie bestaat alleen op de computer
  van wie haar had)

### G. Terugzetten en ongedaan maken

- **FR-064** "Restore note {note} to before this change" zet één notitie terug naar haar tekst van vóór die wijziging. Hoogstens 6
  notities per regel hebben deze keuze. (delen-op-verzoek/P42)
- **FR-065** "Undo this change" draait een hele beurt terug, en staat er alleen bij een beurt van een sessie. (een wijziging met de
  hand heeft geen beurt)
- **FR-066** Beide vragen geen bevestiging. (delen-op-verzoek/P42: de eigen geschiedenis is privé)
- **FR-067** Beide leggen eerst vast wat nog niet vastlag, en gaan door als dat door een geheim niet lukt (RG-06, BG-38). Ze
  worden zelf een nieuwe wijziging. De geschiedenis wordt nooit herschreven. (delen-op-verzoek/P42)
- **FR-068** Gelukt terugzetten geeft "Restored", gelukt ongedaan maken "Undone". (W13: twee handelingen, twee woorden)
- **FR-069** Bestond de notitie vóór die wijziging niet, dan haalt terugzetten haar weg. (reden niet vastgelegd; BG-04)
- **FR-070** Iets dat volgens groep D niet meegaat, wordt nooit teruggezet: "Bonzai did not restore this file: it is not a regular
  note, or it belongs to your agent itself. It stays as it is." (een oude vastlegging mag geen skill of instelling terughalen)
- **FR-071** Raakte de beurt iets dat niet meegaat, dan wordt er niets van teruggedraaid en zegt de app dat (US-6.6).
- **FR-072** Zijn dezelfde notities daarna weer gewijzigd, dan wordt er niets teruggedraaid en zegt de app dat (US-6.5).
- **FR-073** Een onbekende wijziging, of een pad dat niet in gewone vorm staat, verandert niets. (de app stuurt dat niet)
- **FR-074** Terugzetten en ongedaan maken werken ook met de vlag uit. (code)

### H. De geschiedenis van een project

- **FR-075** Een project toont de wijzigingen in My agent die `10 Projects/<map>/` raakten, met alleen de notities daaronder. (H1)
- **FR-076** Met teamkennis uit heet deze groep "Your history" en is zij de hele groep. Ook het
  zoekpalet met commando's noemt haar zo. (code)
- **FR-077** Vanaf een project gaan alleen losse notities terug, nooit een hele beurt. (A4: een beurt kan iets buiten het project
  geraakt hebben)
- **FR-078** Terugzetten vanaf een project gebeurt in de geschiedenis van My agent; daarna verversen beide lijsten. (H2)
- **FR-079** Zonder wijzigingen staat er "No changes in this project’s notes yet." (code)
- **FR-080** My agent zelf heeft deze groep niet; zijn geschiedenis staat op de pagina My agent. (code)

### I. Bewaking en herstellen

- **FR-081** Vóór elke handeling op de geschiedenis controleert BonzaiWork of haar instellingen, haar branch en (met eigen opslag)
  haar adres nog zijn zoals het die achterliet. (code)
- **FR-082** Klopt dat niet, dan stopt alles, ook lokaal vastleggen, tot het hersteld is. (een gewijzigde instelling zou git iets
  kunnen laten uitvoeren of ergens anders heen sturen)
- **FR-083** Herstellen zet die instellingen terug en laat de notities zoals ze zijn. (code)
- **FR-084** Met de vlag uit zet herstellen een gewijzigd instellingenbestand niet terug. (met de opslag uit mag er niets aan de
  koppeling veranderen; BG-06)
- **FR-085** Een map die door een oudere versie gemaakt is, krijgt ontbrekende bewakingsregels bij het openen. (code)

### J. De kaart als het stopt

- **FR-086** Stopt My agent, dan staat de kaart "Updating stopped" op de pagina My agent en boven het invoerveld van een sessie in My
  agent; daar pas nadat een vraag of toestemming beantwoord is. (code)
- **FR-087** Voor jou toont de foutkaart en de conflictkaart van My agent niet, en het aantal in de zijbalk telt ze niet mee: kaarten
  van een project buiten de zijbalk vallen weg, en My agent staat daar nooit (BG-31). De server en de app maken de kaart wel. Zonder
  dit filter zou zij niet te sluiten zijn, weggaan met de oorzaak en alleen de link "Open My agent" hebben. Bij een stop zou zij
  "Updating stopped" heten, met dezelfde zin als de kaart op de pagina. Bij een botsing **[VLAG UIT]** zou zij "The same note was
  changed on another device" heten, met alleen "1 note" of "{n} notes". Meldingen over opslagbestanden (FR-102, FR-103) staan er
  wel. (code)
- **FR-088** Op de kaart kiest de app per code haar eigen zin; de zin van de server staat alleen achter "Technical details". Mislukt het
  koppelen van een eigen opslag, dan geldt dit niet (BG-36). (B1.3: de app beheert haar teksten)
- **FR-089** Een onbekende code geeft "Could not update it. Try again." (code)
- **FR-090** Staat de oorzaak in een notitie, dan is "Ask your agent" de hoofdknop. Hij opent een sessie "Restore notes" met een vaste
  opdracht die het pad noemt. Enter op de kaart doet hetzelfde. De opdracht staat letterlijk in [plan.md](plan.md) §9.2. (code)
- **FR-091** Met de vlag uit toont de app bij My agent geen "Restore" en geen "Retry". (code)
- **FR-092** Met de vlag aan **[VLAG UIT]** staat er "Restore" als de server het herstelbaar noemt, en anders "Retry", behalve bij een
  onbekende of veranderde server. Bij een geheim staat "Retry" naast "Ask your agent". Staat er geen "Ask your agent", dan
  kiest Enter op de kaart "Restore" of "Retry". Lukt "Retry" en is er een eigen opslag, dan staat er "Kept in your own storage".
  (opnieuw proberen lost bij een server niets op; A24)
- **FR-093** Een fout in de lokale geschiedenis blijft zichtbaar als de vlag uit staat; alles over de opslag op afstand niet.
  ([release-switch](../teamkennis/release-switch.md))
- **FR-094** Een mislukte actie staat bovenaan de werkplek tot zij gesloten of opgelost is; alleen een gelukte actie geeft een korte
  melding. ([fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md))
- **FR-095** Per onderdeel (een regel in de geschiedenis, een kaart, het paneel voor eigen opslag) loopt er één actie tegelijk; daar
  doet een tweede klik niets. Twee verschillende regels kunnen tegelijk; de server verwerkt ze na elkaar (NFR-06). (code)

### K. De lijst van breinen

- **FR-096** `brains.json` bewaart welke map My agent is, welke projecten teamkennis hebben, en naam en e-mailadres.
  (delen-op-verzoek/G82)
- **FR-097** Na elke geslaagde wijziging staat dezelfde inhoud in `brains.json.laatste-goede`. (delen-op-verzoek/G82)
- **FR-098** Een onleesbare lijst wordt opzij gezet als `brains.json.onleesbaar-<JJJJMMDD-UUMMSS>` en nooit overschreven.
  (delen-op-verzoek/G82)
- **FR-099** Daarna gaat BonzaiWork verder met de laatste goede kopie (`restored`), of zonder kopie met een lege lijst (`lost`).
  Dit geldt voor een onleesbaar bestand, niet voor een bestand dat helemaal weg is (BG-37). (G82)
- **FR-100** Kan het bestand niet gelezen of niet opzij gezet worden, dan schrijft BonzaiWork er tot de volgende start niet in
  (`not_saved`); de laatste goede kopie wordt dan wel gebruikt. (delen-op-verzoek/G82)
- **FR-101** BonzaiWork leidt nooit uit mappen af wat er in de lijst stond. (G82: een gok kan een weggehaalde map aanwijzen)
- **FR-102** Voor jou toont `restored` en, voor de bestanden met voorstellen, `kept_aside`, met de knop "Seen".
  (delen-op-verzoek/G82)
- **FR-103** Voor jou toont `not_saved` in rood, zonder knop om te sluiten. (delen-op-verzoek/G82)
- **FR-104** Bij `lost` komt er geen kaart, maar zegt de eerste start het (US-9.4).
- **FR-105** Een gesloten melding blijft op dit apparaat weg tot de server haar in een geslaagd antwoord niet meer noemt; daarna mag
  zij terugkomen. Een mislukt antwoord vergeet niets. (dezelfde storing later moet weer gezegd worden)

De teksten:

| Bestand en code | Titel | Tekst |
|---|---|---|
| `brains.json`, `restored` | "My agent and your team knowledge were restored" | "Bonzai could not read which team knowledge each project uses or how My agent is set up, and is using the last good version now. Nothing was lost." |
| `shares.json`, `kept_aside` | "Open sharing proposals are gone" | "They could not be read anymore. If you still want to share something, ask your agent again." |
| `proposals.json`, `kept_aside` | "Open preference proposals are gone" | "They could not be read anymore. Your preferences are still there." |
| `brains.json`, `not_saved` | "Changes are not saved" | "Bonzai cannot save which team knowledge each project uses or how My agent is set up right now. Anything you change in your team knowledge or My agent now will be lost. Restart the app. If this message stays, ask your administrator for help." |
| `shares.json`, `not_saved` | "Changes are not saved" | "Bonzai cannot save sharing proposals right now. Anything you decide now will be lost. Restart the app. If this message stays, ask your administrator for help." |
| `proposals.json`, `not_saved` | "Changes are not saved" | "Bonzai cannot save preference proposals right now. Anything you decide now will be lost. Restart the app. If this message stays, ask your administrator for help." |

### L. Alles op dit apparaat: de vlag

- **FR-106** Eigen opslag staat standaard uit (`bonzaiworkPersonalRemote`, omgevingsvariabele
  `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE`). (teamkennis/OV-01)
- **FR-107** De desktop-app zet haar altijd uit, ook als de omgeving haar aanzet; alleen een losse server kan haar aanzetten.
  (teamkennis/OV-01)
- **FR-108** Met de vlag uit doet de geschiedenis van My agent niets over het netwerk, en weigert de server koppelen, versturen,
  samenvoegen, en het testen of vertrouwen van een server voor My agent met `feature_disabled`. (teamkennis/OV-01)
- **FR-109** Met de vlag uit blijven vastleggen, geschiedenis, terugzetten, ongedaan maken en de toestand werken.
  (teamkennis/OV-01)
- **FR-110** Met de vlag uit staat er "Only on this computer" en bij "Own storage" "None; everything stays on this computer", zonder knop.
  (teamkennis/OV-01)
- **FR-111** Uitzetten wist niets: een eerdere koppeling en alles wat vastligt, blijven bewaard. (teamkennis/OV-01)
- **FR-112** Geeft de server geen geldig antwoord over de vlag, dan geldt zij als uit. (een oudere server zou anders iets kunnen
  ophalen of versturen)

### M. Eigen opslag koppelen [VLAG UIT]

- **FR-113** Vóór het koppelen zegt de app wat erheen gaat, wie het ziet, en dat loskoppelen niet kan. (A32)
- **FR-114** De app test een link meteen bij plakken, bij het verlaten van het veld en bij Enter; typen wist de uitkomst. (code)
- **FR-115** Een link uit de browser, `git@server:pad` en `ssh://` zijn alle goed; alles wordt SSH. (project-breinen/B2)
- **FR-116** Een browserlink met een gebruikersnaam of wachtwoord erin (`https://naam@…`) wordt geweigerd, en elke andere link met een
  wachtwoord ook. Een gebruikersnaam in `git@server:pad` of `ssh://naam@…` mag. (een token in een link mag nooit bewaard worden)
- **FR-117** BonzaiWork gebruikt alleen de SSH van het systeem met de sleutels die er al zijn. Het vraagt nooit om een wachtwoord en
  leest, kopieert of bewaart geen sleutel. (project-breinen/B2)
- **FR-118** Koppelen kan alleen aan een lege repository of een met dezelfde geschiedenis. (een verkeerde link naar een team mag nooit
  privénotities krijgen, en mag niets binnenbrengen)
- **FR-119** Een My agent in een map van iCloud, OneDrive, Dropbox of Google Drive kan niet koppelen: `cloud_folder`. (twee
  diensten die dezelfde map bijhouden)
- **FR-120** Is alles goed, dan legt BonzaiWork eerst eigen wijzigingen vast en verstuurt het daarna de hele geschiedenis. Staat er een
  geheim in een notitie, of mislukt het ophalen of versturen na de controle, dan is de koppeling toch gemaakt. Bij een geheim gaat er
  niets online, tot het weg is en er weer vastgelegd wordt; dan gaat alles mee. In de andere gevallen gaat het mee bij een volgende
  vastlegging of "Retry". (code)
- **FR-121** "Disconnect" staat zichtbaar op slot, met de reden. **[OP SLOT]** (code)
- **FR-122** Een adres van de vorm `git@server:pad` toont de app als `https://server/pad`. Elk ander SSH-adres, zoals `ssh://` met een
  eigen poort of met een andere gebruikersnaam dan `git`, toont zij zoals het is. Het opgeslagen adres staat ook achter "Technical
  details". (A21)

De uitkomst van een test:

| Uitkomst | Tekst |
|---|---|
| Werkt | "Connection works", bij een lege plek "Connection works. There is nothing at this link yet." |
| Geen link | "Paste the link you received from your administrator; it starts with https://" |
| `no_access` (slot) | "You do not have access to what is at this link. Your administrator can grant you access." |
| `key_locked` (slot) | "Your access to your team's server is locked on this computer. Ask your administrator to unlock your access." |
| `read_only` (slot) | "You can read what is at this link, but not change it. Your administrator can grant write access." |
| `host_changed` (slot) | "The server at this link identifies itself with a different code than this computer knows. Ask your administrator to check the server; then test the link again." |
| `not_found` | "There is nothing at this link. Check the link, or ask your administrator for the right one." |
| `unreachable` | "The server at this link is not reachable. Try again later." |
| `offline` | "There is no connection. Check that you are online and test the link again." |
| `ssh_missing` | "This computer is missing a component Bonzai needs to reach your team's server. Ask your administrator for help." |
| Iets anders | "Could not test the link. Try again." |

Een slot is geen rode fout: het zijn blokkades die een ander oplost (A11).

### N. De code van een server [VLAG UIT]

- **FR-123** GitHub.com en GitLab.com zijn vooraf bekend. Elke andere server moet de gebruiker één keer vertrouwen, tenzij zijn eigen
  SSH hem al kent. (delen-op-verzoek/G96)
- **FR-124** Vertrouwen gebeurt nooit vanzelf: de app toont eerst de codes. (G96)
- **FR-125** Verandert de code van een bekende server, dan stoppen ophalen en versturen tot de gebruiker de nieuwe bevestigt.
  (delen-op-verzoek/G96)
- **FR-126** Het venster "Trust server {host}?" toont "Code the server gives now" en, als die bekend is, "Code Bonzai knew". Erboven
  staat: "Trust this server only if your administrator gave you the same code. Bonzai will then use this server again; the code
  Bonzai knew will expire." (delen-op-verzoek/G96)
- **FR-127** Bij het bevestigen vraagt BonzaiWork de code opnieuw op, en slaat alleen op wat precies gelijk is aan wat de gebruiker
  zag. (delen-op-verzoek/G96)
- **FR-128** Het SSH-bestand van de gebruiker (`~/.ssh/known_hosts`) wordt nooit gewijzigd; BonzaiWork heeft een eigen lijst. (G96)
- **FR-129** Bij een veranderde code (`host_changed`) kent de kaart vier zinnen (code):

  | Wanneer | Zin | Knop |
  |---|---|---|
  | Er zijn codes om te vergelijken | "The server {host} reports a different code from the one Bonzai knew. Trust it only if your administrator says the new code is correct." | "Trust server" |
  | De codes worden opgevraagd | "The server reports a different code from the one Bonzai knew. Bonzai is requesting the code now; nothing will update until then." | geen |
  | De server geeft geen code | "The server {host} reports itself differently from before and gives no code now. Ask your administrator to check the server; nothing will update until then." | geen |
  | Na 60 seconden nog geen antwoord, en in de fout van een mislukte actie | "The server identifies itself with a different code than Bonzai knows. Ask your administrator to check the server; nothing will be updated until then." | geen |

  Zonder codes is de kaart niet rood maar neutraal. (hier kan niemand iets doen; C5)

### O. Ophalen en versturen [VLAG UIT]

- **FR-130** Vóór een beurt haalt BonzaiWork op en voegt het samen; dat houdt het bericht hoogstens 5 seconden op en loopt daarna door
  op de achtergrond. (code)
- **FR-131** Komt het bericht uit My agent of uit een project in zijn map, en loopt daar al een andere sessie, dan wordt er alleen
  opgehaald. Hetzelfde geldt als de engine niet binnen de 5 seconden zegt wat er loopt. Voor een bericht uit een project buiten die
  map controleert BonzaiWork dit niet (BG-33). (bestanden mogen niet veranderen onder een lopende beurt)
- **FR-132** Na elke vastlegging wordt er verstuurd. Was een ander apparaat eerder, dan haalt BonzaiWork eerst op en probeert het
  opnieuw, hoogstens 3 keer. (code)
- **FR-133** BonzaiWork overschrijft nooit wat online staat. (code)
- **FR-134** Elke 10 minuten wordt er opgehaald als er geen sessie loopt; daarbij verandert geen notitie. (code)
- **FR-135** Zonder verbinding blijft alles lokaal, en probeert BonzaiWork het na 30 seconden, 2, 5 en 15 minuten en daarna elke
  15 minuten opnieuw, niet terwijl een sessie loopt. (code)
- **FR-136** Zonder schrijfrecht blijft alles lokaal, en staat er "Read-only". (code)
- **FR-137** Is de geschiedenis online herschreven, dan stopt alles en wordt er niets verstuurd. (code)
- **FR-138** Staan er wijzigingen die niet vast te leggen zijn in de weg, dan wacht het bijwerken en zegt de kaart om welke notitie het
  gaat. (nooit opzij en weer terug zetten: dat kan een half samengevoegde map achterlaten)
- **FR-139** Bestanden buiten de geschiedenis blijven bij het bijwerken precies zoals ze waren, ook als het mislukt. (code)
- **FR-140** Onder de laatste beurt van een sessie in My agent staat "Saving", "Will be saved when you are online again" of "Saved in
  your own files"; die laatste alleen als de sessie in de laatste 15 minuten is vastgelegd. In een project staat deze regel nooit.
  (contract van fase 6)
- **FR-141** Die regel gebruikt nooit een woord voor delen. (C1: My agent deelt met niemand)

### P. Botsingen [VLAG UIT]

- **FR-142** Wijzigden twee apparaten dezelfde tekst, dan blijft de eigen versie staan en vraagt een kaart wat er moet gebeuren.
  (code)
- **FR-143** De kaart noemt de eerste notitie en hoeveel er meer zijn, en zegt "1 note. Nothing is lost and your
  sessions continue normally.", bij meer "{n} notes. …". Zolang beide versies al in de notities staan, heet zij "Both versions are in
  the notes", met de regel "Both versions are in the notes · waiting to be combined". (code)
- **FR-144** "Ask your agent to combine them" zet beide versies met markeringen in de notities en start een sessie "Combine versions"
  met een vaste opdracht om niets te verliezen. Enter op de kaart kiest dit ook, en de melding is "Merging started". Staan beide
  versies al in de notities, dan heet de knop "Try again with your agent". (code)
- **FR-145** Samenvoegen is pas klaar als er geen markering en geen geheim meer in de notities staat; dan legt BonzaiWork vast en
  verstuurt het. De controle gebeurt aan het einde van een beurt. Een eigen wijziging in de app, terugzetten en ongedaan maken
  controleren niet op markeringen (BG-34). (code)
- **FR-146** "Keep my version separate" bewaart de eigen versie online op `bonzaiwork/<wie>/<JJJJMMDD-UUMM>`, en gaat daarna verder met de
  andere versie. De tijd is in UTC. Daarna zegt de app bij één notitie "Your own copy is kept separately as '{note} (your version)'.
  Your agent continues with the version from your other device.", en bij meer "Your own copy is kept separately, with '(your
  version)' after the name. Your agent continues with the version from your other device." Dat klopt niet (BG-35). (code)
- **FR-147** Lukt dat bewaren niet, dan neemt BonzaiWork niets van de andere versie over en blijft de botsing openstaan. Eigen
  wijzigingen zijn dan wel al vastgelegd, en een samenvoeging die al liep is afgebroken (BG-27). (code)
- **FR-148** Eigen wijzigingen die niet vast te leggen waren, komen als kopie in `_bewaard/<JJJJMMDD-UUMM>/` (tijd in UTC) in
  My agent. De pagina My agent toont dan "Anything that could not be shared is saved in your own files, only on this computer.", met
  een knop om die map te openen. (code)
- **FR-149** Tijdens een botsing gaan sessies door en wordt er lokaal vastgelegd. Is het samenvoegen begonnen, dan legt een beurt niets
  vast tot er geen markering en geen geheim meer in de samengevoegde notities staat. (code)

### Q. Controle op wat binnenkomt [VLAG UIT]

- **FR-150** Elke binnenkomende wijziging, ook een tussenversie, moet voldoen aan de regels van groep D, met dezelfde grens van
  10 MiB. (een binnenkomend bestand kan iets uitvoeren op deze computer)
- **FR-151** Klopt er één niet, dan wordt er niets overgenomen. (code)
- **FR-152** Niets komt binnen op een plek waar iets lokaals staat dat niet meegaat. (code)
- **FR-153** De controle geldt voor elke weg: bijwerken, koppelen, samenvoegen en apart bewaren. (code)
- **FR-154** Er is geen knop om een geweigerd bestand toch toe te laten. De opslag moet terug naar een stand van vóór dat bestand.
  (code)

### R. Naam en e-mail

- **FR-155** Naam en e-mail zijn alleen in te stellen als teamkennis of eigen opslag aan staat. **[VLAG UIT]** (code)
- **FR-156** De velden zijn nooit vooraf ingevuld. (C6: een team ziet de naam blijvend, dus kiest de gebruiker zelf)
- **FR-157** Zonder naam staat er "Enter your name"; zonder geldig adres "Enter an email address containing @". App en server gebruiken
  dezelfde regel. (code)

### S. Zinnen op de kaart

- **FR-158** Per code toont de kaart deze zin. Wat alleen voor teamkennis geldt, staat in [teamkennis](../teamkennis/spec.md).

| Code | Zin | Met de vlag uit te zien |
|---|---|---|
| `secret` | zie US-4 | ja |
| `config_changed` | "The settings were changed outside Bonzai. Restore them to put them back; your notes will stay." | ja |
| `branch_changed` | "This folder is on a different version than your team. Restore it to put it back; your notes will stay." | ja |
| `remote_changed` | "This folder points to a different place than where it came from. Restore it to put the place back; your notes will stay." | nee |
| `history_rewritten` | "Your team's history was changed outside Bonzai. Nothing was sent; ask your administrator what happened." | nee |
| `host_unknown` | "Bonzai no longer recognizes your team's server on this computer. Ask your administrator if it is the right one; nothing will be updated until then." | nee |
| `host_changed` | "The server {host} reports a different code from the one Bonzai knew. Trust it only if your administrator says the new code is correct."; de drie andere zinnen staan bij FR-129 | nee |
| `no_access` | "You no longer have access through this link. Ask your administrator to grant you access." | nee |
| `key_locked` | "Your access to your team's server is locked on this computer. Ask your administrator to unlock your access." | nee |
| `not_found` | "There is nothing at this link anymore. Ask your administrator where it went." | nee |
| `read_only` | "You can read through this link but not change anything. Ask your administrator for write access." | nee |
| `rejected` | "The change was just refused, usually because someone else changed something at the same time. Try again; if it keeps failing, ask your administrator for help." | nee |
| `unreachable` | "The server is not reachable. Updating will continue automatically when it is back." | nee |
| `offline` | "There is no connection. Updating will continue automatically when you are online again." | nee |
| `ssh_missing` | "This computer is missing a component Bonzai needs to reach your team's server. Ask your administrator for help." | nee |
| `merge_unfinished` | "There are still two versions in 1 note. Ask your agent to try again, or combine them yourself.", bij meer "… in {n} notes. …". Niet op de conflictkaart (FR-143); alleen bovenaan de werkplek, als een andere actie zoals terugzetten deze toestand teruggeeft | nee |
| `local_changes` | "Update waiting: {note} was changed here, but cannot be included. Undo the change or save the file somewhere else." | nee |
| `not_a_file` | "Update waiting: {note} is no longer a regular note. Make it a regular note again and try again." | nee |
| `incoming_refused` | "Update stopped: {note} came from another device, and Bonzai will not take it over. Nothing was lost. Restore your own files to the earlier state and try again." | nee |
| `incoming_too_large` | "Update stopped: {note} came from another device and is too large. Nothing was lost. Restore your own files to the earlier state and try again." | nee |
| `incoming_over_local` | "Update waiting: {note} is arriving where something else already exists here. Nothing was overwritten. Move what is here and try again." | nee |

## 8. Niet-functionele eisen

| ID | Eis | Hoe het bewaakt wordt |
|---|---|---|
| **NFR-01** | Git draait los van de computer: geen instellingen, naam, haakjes, ondertekening, filters of wachtwoordhulp van de gebruiker | Tests met een vijandige instelling; metingen in `scripts/bonzaiwork/spikes/brains/git-safety.sh` |
| **NFR-02** | Een installatie heeft geen eigen git nodig; de app brengt git 2.56.0 mee | Bouwscript met vaste controlesommen; zie [desktop-en-verpakking](../desktop-en-verpakking/spec.md) |
| **NFR-03** | Met de vlag uit kan de geschiedenis van My agent geen verbinding maken, ook niet per ongeluk | Elk transport staat dan dicht; test met een bevroren koppeling |
| **NFR-04** | Een opdracht aan git stopt na een vaste tijd: gewoonlijk 60 seconden, ophalen 30 | Vaste grens in de code |
| **NFR-05** | Versturen van een bericht wacht hoogstens 5 seconden op het bijwerken, plus een halve seconde als de instructies veranderden | Test op de tijdslimiet. Een herbouw van mappen voor de engine komt erbovenop ([engine-en-toegang](../engine-en-toegang/spec.md)) |
| **NFR-06** | Alle handelingen op de geschiedenis gaan één voor één; de toestand lezen wacht daar niet op | Afgeleid uit de code; geen aparte test gevonden |
| **NFR-07** | Vragen of het stil is kost één verzoek aan de engine, hoeveel projecten er ook zijn | Test met tien projecten |
| **NFR-08** | De lijst van breinen is nooit half geschreven, ook niet bij een crash | Test: eerst een tijdelijk bestand, dan hernoemen |
| **NFR-09** | De lijst van breinen is alleen leesbaar voor de gebruiker (map 0700, bestand 0600) | Afgeleid uit de code; op Windows **[NIET GEMETEN]** |
| **NFR-10** | De tekst van git en SSH komt niet in de app, alleen in het log | Codes met eigen zinnen; tests per code |
| **NFR-11** | Een route die iets wijzigt, vraagt het token van de host en wordt geweigerd op een apparaat dat alleen leest | Test tegen de echte server |
| **NFR-12** | Het gedrag is gelijk op macOS, Windows en Linux | Linux in de pipeline; macOS deels, Windows nooit gedraaid **[NIET GEMETEN]** |
| **NFR-13** | Een toestand is nooit alleen een kleur: altijd een teken en een woord | Ontwerpregel; zie [ontwerpsysteem-en-teksten](../ontwerpsysteem-en-teksten/spec.md) |
| **NFR-14** | De controle op wat binnenkomt blijft binnen een beurt, ook bij 1000 wijzigingen **[VLAG UIT]** | Test met 1000 wijzigingen |

## 9. Kernbegrippen en toestanden

**Een wijziging in de geschiedenis** heeft een titel, een tijd, een naam, de notities die veranderden, welke daarvan nieuw waren,
soms de sessie waar zij uit komt, en een soort.

| Soort | Titel van de server | Titel in de app |
|---|---|---|
| beurt van een sessie | de titel van de sessie | dezelfde |
| `own` | "Eigen wijzigingen" | "Edited by hand" |
| `project_made` | "Project gemaakt" | "Project created" |
| `note_restored` | "{notitie} teruggezet" | "{note} restored" |
| `turn_reverted` | de titel van de beurt | "Undone: {titel}" |
| samenvoeging **[VLAG UIT]** | "Samengevoegd met de versie van het team" | dezelfde, Nederlandse titel (BG-20) |

**De toestand van My agent.** De app rekent niets uit; zij vraagt elke 10 seconden wat de server zegt.

| Toestand | In de app | Betekenis | Eruit door |
|---|---|---|---|
| `local_only` | "Only on this computer" | Alles ligt alleen hier vast. De gewone stand met de vlag uit | koppelen |
| `error` | "Action needed" | Gestopt; de kaart zegt waarom | de oorzaak oplossen |
| `synced` **[VLAG UIT]** | "Updated {when}" | Gelijk met de eigen opslag | – |
| `syncing` **[VLAG UIT]** | "Sharing" | Er wordt gewerkt aan de geschiedenis | klaar |
| `ahead` **[VLAG UIT]** | "{n} changes not shared yet" | Vastgelegd, nog niet verstuurd | versturen |
| `behind` **[VLAG UIT]** | "{n} new changes from the team" | Opgehaald, nog niet overgenomen | de volgende beurt |
| `offline` **[VLAG UIT]** | "No connection" of het aantal dat wacht | Geen verbinding | verbinding |
| `read_only` **[VLAG UIT]** | "Read-only" | Versturen geweigerd | schrijfrecht |
| `conflict` **[VLAG UIT]** | "Action needed" | Botsing, of samenvoegen is bezig | samenvoegen of apart bewaren |

Bij één wijziging staat er "1 change not shared yet" of "1 new change from the team". Is de code van de server veranderd, dan staat er
"Being checked" of "Waiting for your administrator".

**Wat stilvalt per toestand**

| Toestand | Lokaal vastleggen | Ophalen en versturen |
|---|---|---|
| geheim gevonden | nee | nee |
| instellingen gewijzigd | nee | nee |
| botsing, nog niet samengevoegd | ja | nee |
| samenvoegen niet af | nee, behalve bij een eigen wijziging in de app (BG-34) | nee |
| geen verbinding, geen schrijfrecht | ja | wacht of probeert opnieuw |

**Een melding over een bestand van de server**: zichtbaar, gesloten op dit apparaat, vergeten zodra de server haar niet meer noemt.

**Waar alles staat**

| Plek | Wat |
|---|---|
| de app-map | `BONZAIWORK_STATE_DIR`; in de desktop-app de map `bonzaiwork` in de gegevensmap van de app, anders `~/.bonzaiwork` |
| `history/<id>.git` in de app-map | de geschiedenis |
| `brains.json`, `brains.json.laatste-goede`, `brains.json.onleesbaar-<stempel>` in de app-map | de lijst, haar kopie, en wat opzij gezet is |
| `known_hosts` in de app-map | vertrouwde servers |
| `_bewaard/<JJJJMMDD-UUMM>/` in My agent | kopieën bij apart bewaren, met de tijd in UTC **[VLAG UIT]** |

## 10. Succescriteria

De bestaande tests zijn voor deze specificatie niet gedraaid. "Test aanwezig" betekent: de test is gelezen, niet uitgevoerd. Wat in
§11 en §12 "nagespeeld" heet, is bij het nakijken met een klein eigen script op Linux uitgevoerd, met de code van de peildatum.

| ID | Criterium | Hoe gemeten | Stand op de peildatum |
|---|---|---|---|
| **SC-01** | Elke beurt die een notitie wijzigt, staat binnen 30 seconden na haar einde in de geschiedenis, als er geen andere sessie loopt | Tegen de echte server en engine | Test aanwezig voor het vastleggen; de tijd in de echte app **[NIET GEMETEN]** |
| **SC-02** | Eigen werk van vóór een beurt staat apart van het werk van de AI, als bij het sturen geen andere sessie in My agent loopt en er geen botsing openstaat | Server- en end-to-end-test | Test aanwezig, zonder andere sessie. Buiten die voorwaarden niet gehaald (BG-32, BG-33) |
| **SC-03** | Geen van de herkende soorten sleutels komt via een gewone vastlegging in de geschiedenis | Unittest per soort | Niet gehaald bij een hernoemde notitie (BG-30) en bij tekst boven 1 MiB (FR-048). De tests dekken alleen de herkenning per soort |
| **SC-04** | In de map van My agent staat nooit een `.git` | End-to-end-test | Test aanwezig |
| **SC-05** | Met de vlag uit gaat er voor de geschiedenis van My agent geen verkeer naar buiten | Test met een bevroren koppeling; meting op het netwerk | Test aanwezig; meting op het netwerk **[NIET GEMETEN]** |
| **SC-06** | Een kapotte `brains.json` kost geen enkele koppeling zolang er een goede kopie is | Servertest per code | Test aanwezig |
| **SC-07** | Terugzetten geeft precies de tekst van vóór de wijziging | Synctest | Test aanwezig |
| **SC-08** | Een gebruiker zonder kennis van git vindt en herstelt een notitie zonder hulp | Gebruikerstest | **[NIET GEMETEN]** |
| **SC-09** | Van 28 gevaarlijke paden komt er geen binnen **[VLAG UIT]** | Test geschreven als aanvaller | Test aanwezig |
| **SC-10** | Koppelen en bijwerken werkt met een echte GitHub- en GitLab-server **[VLAG UIT]** | Met de hand | **[NIET GEMETEN]** |
| **SC-11** | Alles werkt op Windows | Testronde op Windows | **[NIET GEMETEN]**, nooit gedraaid |

## 11. Randgevallen

| ID | Situatie | Wat er gebeurt |
|---|---|---|
| **RG-01** | Een beurt duurt een uur | BonzaiWork kijkt elke minuut opnieuw en legt pas daarna vast |
| **RG-02** | De app sluit binnen de 15 seconden | De wijziging blijft op schijf en komt bij de volgende beurt of eigen wijziging in de geschiedenis, als eigen wijziging (afgeleid uit de code) |
| **RG-03** | Een sessie buiten My agent schrijft terwijl er meer sessies lopen | De hulpmiddelen zeggen niet welke sessie ze aanriep; alle sessies die op dat moment liepen tellen, en het werk staat onder een van hun titels |
| **RG-04** | De server is binnen 30 seconden niet klaar, of er is geen bruikbare git | Elke vraag krijgt `starting`: "Bonzai is still starting. Try again in 30 seconds." |
| **RG-05** | De lijst van breinen is niet op te halen | De pagina My agent blijft een skelet, zonder melding (BG-12) |
| **RG-06** | De notitie met een geheim wordt teruggezet terwijl vastleggen stilstaat | Het terugzetten gebeurt wel; de app toont toch de zin over het geheim. Eigen wijzigingen liggen dan niet eerst vast (BG-38). Bij een open botsing meldt de app na een gelukte actie ook een fout: "Could not update it. Try again." (afgeleid uit de code) |
| **RG-07** | Een notitie is hernoemd in de wijziging die je terugzet | De notitie onder de nieuwe naam verdwijnt; de oude naam komt niet terug (G60) |
| **RG-08** | Ongedaan maken van een samengevoegde wijziging | Lukt nooit; de melding zegt ten onrechte dat de notities daarna gewijzigd zijn (G60) |
| **RG-09** | Een notitie wordt vervangen door een snelkoppeling | De geschiedenis houdt haar laatste gewone versie |
| **RG-10** | Een map `_gedeeld` op een andere plek dan direct in een project | Een gewone map; zij gaat mee |
| **RG-11** | Een notitie zit in de geschiedenis en groeit boven 10 MB | De nieuwe versie gaat niet mee; de oude blijft terug te halen |
| **RG-12** | De map van My agent staat achter een snelkoppeling | De echte map telt |
| **RG-13** | Schrijven van `brains.json` mislukt één keer | De app werkt door met wat zij weet; de volgende schrijfactie zet alles alsnog neer |
| **RG-14** | Beide bestanden met voorstellen zijn kapot | Twee kaarten; die over delen verschijnt alleen met teamkennis aan |
| **RG-15** | Een notitie heet `taken.md` in de wortel | In de geschiedenis heet zij "Team task list", ook in My agent (BG-10) |
| **RG-16** | Een wijziging raakte alleen bestanden van de agent zelf | De regel staat er zonder namen; terugzetten per notitie kan niet, ongedaan maken van een beurt wel |
| **RG-17** | Een vergrendelde sleutel **[VLAG UIT]** | BonzaiWork kijkt een tweede keer om dat van "geen toegang" te onderscheiden, en zegt welke van de twee het is |
| **RG-18** | Een ander venster vertrouwde de server al **[VLAG UIT]** | De app test gewoon opnieuw, zonder fout |
| **RG-19** | Samenvoegen blijkt niet nodig **[VLAG UIT]** | BonzaiWork rondt af en verstuurt; er komt geen sessie |
| **RG-20** | Een herstart met een open geheim of een open botsing | De kaart is weg tot de volgende vastlegging of het volgende bijwerken; een lopend samenvoegen wordt wel meteen herkend (afgeleid uit de code) |
| **RG-21** | "Keep my version separate" met een geheim erin **[VLAG UIT]** | Het stopt; er wordt niets verstuurd |
| **RG-22** | My agent stond al in een map van een clouddienst **[VLAG UIT]** | Lokaal vastleggen werkt; alleen koppelen kan niet |
| **RG-23** | Twee keer in dezelfde minuut apart bewaren **[VLAG UIT]** | De naam online is dan dezelfde en bestaat al. De opslag weigert de tweede versie, er wordt niets overgenomen en de botsing blijft openstaan; een minuut later lukt het wel (nagespeeld). Er is geen volgnummer; dat bestaat alleen bij teamkennis. Zou het versturen toch lukken, dan komen de kopieën in dezelfde map en overschrijven zij daar bestanden met dezelfde naam (afgeleid uit de code) |
| **RG-24** | Het apparaat mag alleen lezen | Geschiedenis en toestand zijn te lezen; elke wijziging wordt geweigerd |
| **RG-25** | De server kent de breinen niet (een oudere versie) | De pagina My agent en de groep "My agent" in de instellingen staan op slot met "These features require a newer version of the app." |
| **RG-26** | Twee apparaten vinken dezelfde taakregel af **[VLAG UIT]** | Gelijke wijzigingen geven geen botsing; er blijft één vinkje staan. Is de regel op één van de twee herschreven, dan is er wel een botsing |

## 12. Bekende grenzen

| ID | Grens | Gevolg | Stand |
|---|---|---|---|
| **BG-01** | Alleen Markdown heeft een geschiedenis, en de app zegt dat nergens (G25; dezelfde grens als BG-17 van [teamkennis](../teamkennis/spec.md)) | Een gewijzigde presentatie, spreadsheet of script is niet terug te halen | **[OPEN]** (OV-03) |
| **BG-02** | De app zegt niet dat alles in My agent in de geschiedenis komt (P52) | Wie iets buiten de geschiedenis wil houden, weet niet dat het buiten My agent moet | **[OPEN]** (OV-04) |
| **BG-03** | Eén geheim houdt alles tegen, ook andere notities | Tot het weg is, komt er niets bij in de geschiedenis | Zo bedoeld; reden niet vastgelegd |
| **BG-04** | Terugzetten naar vóór het ontstaan van een notitie haalt haar weg, zonder waarschuwing | De gebruiker kan schrikken; de tekst staat nog in de geschiedenis | **[OPEN]** (OV-05) |
| **BG-05** | "Open My agent" op de kaart boven het invoerveld opent de projectinstellingen (`#/p/<id>/brein`) in plaats van de pagina My agent (`#/brein`) | De kaart met knoppen is daar niet; de gebruiker moet zelf naar "My agent" | Fout in de app (OV-06) |
| **BG-06** | Met de vlag uit is een gewijzigde instelling van de geschiedenis niet te herstellen: de zin noemt "Restore", maar er is geen knop, de app weigert de actie, en de server zou een gewijzigd instellingenbestand toch niet terugzetten | My agent legt niets meer vast en de gebruiker kan in de app niet verder | Fout (OV-01) |
| **BG-07** | Een fout van git zelf bij het vastleggen, zoals een volle schijf, komt alleen in het log | De gebruiker denkt dat alles bewaard is. De volgende vastlegging neemt het alsnog mee | **[OPEN]** (OV-07); afgeleid uit de code |
| **BG-08** | Met `bonzaiworkPersonalRemote` uit meldt de app ook een te grote notitie niet | De gebruiker weet niet dat zij geen geschiedenis heeft | **[OPEN]** (OV-03) |
| **BG-09** | In de eerste release is er geen plek voor een naam | Er staat "BonzaiWork" in plaats van "You" en "Open the session" ontbreekt altijd, ook bij eigen sessies | Fout; **[NIET GEMETEN]** in de app (OV-08) |
| **BG-10** | De takenlijst van My agent heet "Team task list" | Verwarrend: het is geen lijst van een team | Fout in de tekst |
| **BG-11** | Zonder model doen "Ask your agent" en samenvoegen niets, zonder melding; bij samenvoegen staat er toch "Merging started". Die melding komt ook als de server niet aan het samenvoegen kon beginnen, bijvoorbeeld door een geheim (afgeleid uit de code) | De knop lijkt kapot | Fout in de app |
| **BG-12** | Een mislukte geschiedenis lijkt leeg, en een mislukte lijst geeft een blijvend skelet | De gebruiker weet niet dat er iets mis is | Fout in de app; zie ook RG-31 van [teamkennis](../teamkennis/spec.md) |
| **BG-13** | Een tweede apparaat met een eigen My agent kan niet bij een al gevulde opslag **[VLAG UIT]** | Eigen opslag is nu een kopie, geen weg tussen apparaten | Half gebouwd (OV-09) |
| **BG-14** | Eigen opslag is niet los te koppelen of te wisselen **[VLAG UIT]** | Een verkeerde keuze is in de app niet terug te draaien | Niet gebouwd (OV-02) |
| **BG-15** | Een vaste opdracht zegt "Bonzai no longer stores my notes in my own storage", ook zonder eigen opslag | De AI en de gebruiker lezen iets dat niet klopt | Fout in de tekst |
| **BG-16** | Het paneel om te koppelen sluit ook na een fout **[VLAG UIT]** | De link moet opnieuw | Fout in de app |
| **BG-17** | "Update now", "Share changes" en "Last shared" voor My agent staan in een scherm dat niet te openen is **[VLAG UIT]** | Wachtende wijzigingen zijn niet met de hand te versturen, behalve via "Retry" op een kaart | Fout in de app |
| **BG-18** | Een fout als geen toegang blijft staan tot er iets nieuws verstuurd wordt **[VLAG UIT]** | "Retry" helpt niet na het herstellen van de toegang, als er niets te versturen is | Afgeleid uit de code |
| **BG-19** | "Updated {when}" is het moment van het laatste versturen, niet van het laatste ophalen **[VLAG UIT]** | Het lijkt alsof er lang niet is bijgewerkt | Afgeleid uit de code |
| **BG-20** | Teksten voor My agent spreken van een team of een collega: "from the team", "Sharing", "your team's server", de opdracht om samen te voegen en de titel daarna; "Anything that could not be shared" bij veiliggestelde kopieën; de kaarten over de lijst noemen teamkennis ook als die uit staat | My agent deelt met niemand; de gebruiker kan denken van wel | **[OPEN]** (OV-10) |
| **BG-21** | Het herkennen van een map van een clouddienst in de app kent alleen schuine strepen naar rechts **[VLAG UIT]** | Op Windows verschijnt het slot niet; de server weigert daarna wel | Fout in de app; **[NIET GEMETEN]** |
| **BG-22** | Veiliggestelde bestanden buiten de geschiedenis staan tijdens het bijwerken alleen in het geheugen **[VLAG UIT]** | Valt de app precies dan weg, dan zijn die weg (G60) | Bekend, niet opgelost |
| **BG-23** | Geweigerde inhoud blijft als gegevens in de app-map staan **[VLAG UIT]** | Zij kan groeien als iemand blijft versturen (G60) | Bekend |
| **BG-24** | De bescherming is een vangrail, geen slot: een AI met de shell kan het token van de app lezen en zelf een server vertrouwen (G63, G113) | Een kwaadwillende opdracht kan eromheen | Bekend; na de eerste versie |
| **BG-25** | Fouten van git en SSH worden herkend aan hun Engelse tekst | Een nieuwe versie kan een andere zin geven en dan wordt de melding algemeen. Op een Mac gaf een test `host_unknown` waar `host_changed` hoorde (G123); in de app niet nagegaan | Bekend |
| **BG-26** | Op een schijf zonder verschil tussen hoofd- en kleine letters kan "Keep my version separate" ten onrechte weigeren **[VLAG UIT]** (G61) | Alleen samenvoegen blijft over | **[NIET GEMETEN]** |
| **BG-27** | Mislukt "Keep my version separate", door een geweigerd bestand, een geheim of omdat het versturen niet lukt, dan is een lopende samenvoeging al afgebroken **[VLAG UIT]** (G61) | Het samengevoegde resultaat is weg, de eigen beurten niet | Bekend |
| **BG-28** | Meer dan 30 wijzigingen terug is in de app niet te zien | Ouder werk staat er wel, maar is niet te bereiken | Niet gebouwd |
| **BG-29** | Heeft een notitie met een geheim al eerder vastgelegen, dan blijft het geheim in die oude wijziging | Weghalen uit de notitie haalt het niet uit de geschiedenis | Afgeleid uit de code; er is geen functie om de geschiedenis op te schonen |
| **BG-30** | Een hernoemde of verplaatste notitie wordt niet op geheimen doorzocht, ook niet als er tekst bij kwam. Hetzelfde geldt voor een nieuwe notitie die sterk lijkt op een die in dezelfde wijziging verdween | De sleutel komt zonder melding in de geschiedenis, en met eigen opslag online | Fout in de server, nagespeeld. Te repareren vóór een livegang |
| **BG-31** | Voor jou laat de foutkaart en de conflictkaart van My agent weg, omdat My agent niet in de zijbalk staat (zie ook BG-18 en K3 van [my-agent](../my-agent/spec.md) en BG-01 van [voor-jou](../voor-jou/spec.md)) | Wie de pagina My agent of een sessie daarin niet opent, ziet niet dat het vastleggen stopte | Afgeleid uit de code; niet vastgelegd of het bedoeld is (OV-01 van [voor-jou](../voor-jou/spec.md)) |
| **BG-32** | Eigen werk staat niet altijd apart. Loopt er bij het sturen al een andere sessie in My agent, staat er een botsing open, of zegt de engine niet binnen 5 seconden wat er loopt, dan wordt er niets vooraf vastgelegd. Een eigen wijziging in de app tijdens een sessie in My agent komt ook onder die sessie | Het eigen werk gaat mee bij "Undo this change" van die beurt | Bij een botsing nagespeeld, de andere gevallen afgeleid uit de code; niet vastgelegd of het bedoeld is |
| **BG-33** | Een bericht in een project buiten de map van My agent legt My agent altijd vast en werkt hem bij, ook als daar een sessie loopt | Onaf werk van de AI staat als "Edited by hand" in de geschiedenis. Met eigen opslag aan kunnen bestanden onder die sessie veranderen | Fout in de server, afgeleid uit de code. Projecten staan gewoonlijk in My agent, dus het raakt vooral oudere projecten |
| **BG-34** | Tijdens het samenvoegen legt een eigen wijziging in de app alles vast, ook notities met markeringen. Voor git is de samenvoeging dan klaar **[VLAG UIT]** | Tot een herstart blijft de botsing staan. Daarna is zij vergeten en gaan de markeringen naar de eigen opslag. Terugzetten en ongedaan maken gebruiken dezelfde weg (afgeleid uit de code) | Fout in de server, nagespeeld. Op te lossen vóór de vlag aan gaat |
| **BG-35** | De melding na "Keep my version separate" noemt een kopie met "(your version)" achter de naam. Zo'n bestand bestaat niet: de eigen versie staat alleen op een aparte branch in de opslag **[VLAG UIT]** | De gebruiker zoekt een bestand dat er niet is, en kan zijn versie in de app niet openen | Fout in de tekst |
| **BG-36** | Mislukt het koppelen, dan heeft de app voor de meeste codes geen eigen zin **[VLAG UIT]** | De Engelse app toont de Nederlandse zin van de server. Bij `not_found` staat er "This no longer exists. Refresh the list." en bij `read_only` "This computer is read-only.", zinnen die over iets anders gaan | Fout in de tekst; afgeleid uit de code |
| **BG-37** | Is `brains.json` helemaal weg, dan begint BonzaiWork leeg, zonder melding, ook als de laatste goede kopie er nog is | De koppelingen zijn weg, en de volgende schrijfactie overschrijft ook de kopie | Afgeleid uit de code |
| **BG-38** | Terugzetten van een notitie gaat door als eigen wijzigingen door een geheim, ook in een andere notitie, niet vast te leggen zijn | De nog niet vastgelegde tekst in de teruggezette notitie is overschreven en staat nergens meer. Ongedaan maken doet dit niet: dat weigert dan met de zin van US-6.5 | Fout in de server, nagespeeld |
| **BG-39** | Een beurt die al ongedaan gemaakt is, nog eens ongedaan maken geeft een fout van git | De gebruiker ziet een algemene fout; aan de notities verandert niets | Fout in de server, nagespeeld; de zin in de app is niet nagegaan |

## 13. Waar de bronnen elkaar tegenspreken, en wat deze specificatie aanhoudt

| | Bronnen | Deze specificatie houdt aan |
|---|---|---|
| K1 | De README, de release-notes en commentaar in de code zeggen dat eigen skills in de geschiedenis van My agent meegaan. De regels in de code houden `.opencode` tegen, en het contract zegt hetzelfde | De code: skills gaan niet mee (FR-034) |
| K2 | Het contract zegt dat bestanden die geen Markdown zijn gemeld worden. Voor My agent gebeurt dat nooit | De code (BG-01) |
| K3 | `architectuur/breinen.md`, `project-breinen-plan.md` en `brein-beheer.md` noemen ophalen elke 5 minuten | De code: elke 10 minuten (FR-134) |
| K4 | `brein-beheer.md` zegt dat een nieuwe code van een server niet in de app te bevestigen is | De code en besluit G96: dat kan (groep N) |
| K5 | Het contract zegt dat herstellen gewijzigde instellingen terugzet | De code: met de vlag uit niet (FR-084, BG-06) |
| K6 | `release-switch.md` zegt dat mislukt lokaal vastleggen zichtbaar blijft | De code: wel voor een geheim en gewijzigde instellingen, niet voor een fout van git zelf (BG-07) |
| K7 | `project-breinen-plan.md` beschrijft een knop om toch te delen, standen per brein, het vanzelf samenvoegen van `index.md` en `log.md`, en een `.gitignore` die telt | De code: dat bestaat niet meer |
| K8 | `architectuur/projectmodel.md` noemt dat een gebruiker `10 Projects` kan uitsluiten (G26) | Besluit P52: uitsluiten bestaat niet meer |
| K9 | De README van het pakket noemt de soorten `personal` en `project` | De code: `personal` en `shared` |
| K10 | Het commentaar bij de kaart in de app zegt dat dezelfde kaart op Voor jou staat | De code: Voor jou heeft een eigen kaart, en laat haar voor My agent weg (FR-087, BG-31) |
| K12 | Het contract kent twee redenen waarom een bestand niet meegaat; de app kent er vier, met zinnen voor skills die niet meegaan | De app kan alle vier tonen; de server geeft er voor My agent maar één: te groot |
| K13 | Het kennisbankconcept over [de sleutel van de server](../../kennisbank/knowledge/besluiten/breinen/sleutel-van-de-server-bevestigen.md) zegt dat Voor jou naar het tabblad Teamkennis verwijst | De code: voor My agent verschijnt er op Voor jou niets (BG-31); de kaart die weggelaten wordt, zou "Open My agent" hebben |
| K14 | De demo zet eigen opslag aan, en terugzetten verandert daar de notitie niet **[DEMO]** | De echte app; schermafbeeldingen van de demo tonen niet de release |
| K15 | `per-beurt-vastleggen.md` is genomen, maar deels vervangen | Het geldt alleen nog voor My agent; zie [teamkennis](../teamkennis/spec.md) |

De nummers K11 en K16 zijn vervallen.

## 14. Open vragen

- **OV-01** Hoe herstelt een gebruiker in de eerste release gewijzigde instellingen van de geschiedenis (BG-06)? Moet "Restore" ook met
  de vlag uit werken?
- **OV-02** Komt er een manier om eigen opslag los te koppelen of te wisselen, en wanneer (BG-14)? De tekst verwijst nu naar de
  beheerder, maar er is geen plan gevonden.
- **OV-03** Moeten bestanden die geen Markdown zijn een geschiedenis krijgen, of zegt de app wat erbuiten valt (BG-01, BG-08)? Dit is
  dezelfde vraag als OV-20 van [teamkennis](../teamkennis/spec.md).
- **OV-04** Moet de app zeggen dat alles in My agent in de geschiedenis komt, en waar je iets privé bewaart (BG-02)?
- **OV-05** Moet terugzetten waarschuwen als de notitie daardoor verdwijnt (BG-04)? Bij teamkennis is het geweigerd; voor My agent is
  geen besluit gevonden.
- **OV-06** Hoort "Open My agent" naar de pagina My agent te gaan (BG-05)? En hoort Voor jou te tonen dat My agent stopte of een botsing
  heeft (BG-31)? Dat laatste is ook OV-01 van [voor-jou](../voor-jou/spec.md).
- **OV-07** Moet een fout van git zelf bij het vastleggen zichtbaar worden in de app (BG-07)?
- **OV-08** Moet "You" en "Open the session" werken zonder ingestelde naam (BG-09)? Met alleen My agent op één computer is elke wijziging
  van de gebruiker of zijn agent.
- **OV-09** Hoe sluit een tweede apparaat aan op een gevulde eigen opslag (BG-13)?
- **OV-10** Krijgen de teksten voor My agent eigen woorden, zonder team en delen (BG-20)?

## Bijlage A. Herkomst: besluiten per eis

| Besluit | Id | Eisen |
|---|---|---|
| [Sync is code](../../kennisbank/knowledge/besluiten/breinen/sync-is-code.md) | kennisbank/sync-is-code | FR-012, FR-022, FR-024 |
| [Git meegeleverd](../../kennisbank/knowledge/besluiten/breinen/git-meegeleverd.md) | project-breinen/B1 | NFR-01, NFR-02 |
| [Alleen SSH](../../kennisbank/knowledge/besluiten/breinen/alleen-ssh.md) | project-breinen/B2 | FR-115 tot en met FR-117 |
| [Uitgesloten mappen weggehaald](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-weggehaald.md) | delen-op-verzoek/Q, P52 | FR-041. FR-034 tot en met FR-037 bestonden al; het besluit bevestigt dat ze blijven |
| [Lijst van breinen herstellen](../../kennisbank/knowledge/besluiten/breinen/lijst-van-breinen-herstellen.md) | delen-op-verzoek/G82 | FR-096 tot en met FR-105 |
| [Sleutel van de server bevestigen](../../kennisbank/knowledge/besluiten/breinen/sleutel-van-de-server-bevestigen.md) | delen-op-verzoek/G96 | FR-123 tot en met FR-129 |
| [Terugzetten per notitie](../../kennisbank/knowledge/besluiten/breinen/terugzetten-per-notitie.md) | delen-op-verzoek/P42 | FR-064 tot en met FR-067, FR-077 |
| [Fouten op hun plek](../../kennisbank/knowledge/besluiten/functies/fouten-op-hun-plek.md) | – | FR-094 |
| [Eerste release persoonlijk](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md) | teamkennis/OV-01 | FR-093, FR-106 tot en met FR-112 |
| `docs/bonzaiwork/to-do/delen-op-verzoek-fase6/contract.md` | H1, H2, A4, C1 | FR-075, FR-077, FR-078, FR-140, FR-141 |
| `docs/bonzaiwork/to-do/delen-op-verzoek-fase7/werklijst.md` | A10, A11, A21, A24, A32, A34, B1.3, W13 | FR-057, FR-059, FR-068, FR-088, FR-092, FR-113, FR-122 |
| `docs/bonzaiwork/to-do/delen-op-verzoek-fase7/besluiten.md` | C6 | FR-030, FR-156 |
| **Deels vervangen**: [per beurt vastleggen](../../kennisbank/knowledge/besluiten/breinen/per-beurt-vastleggen.md), geldt alleen nog voor My agent | project-breinen/B3 | FR-012, FR-018, FR-025 |
| **Vervangen**: [een vaste privémap](../../kennisbank/knowledge/besluiten/breinen/uitgesloten-mappen-een-vaste-privemap.md), advies dat niet gevolgd is | delen-op-verzoek/Q-advies | geen |

Eisen zonder besluit komen uit de code, het contract of het commentaar in de code; dat staat bij de eis.
