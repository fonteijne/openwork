# Release notes

Wat testgebruikers moeten weten bij een nieuwe BonzaiWork-build. Elke PR die iets verandert wat een
gebruiker merkt of waarvoor hij iets moet doen, zet dat onder **Volgende release**. Bij het promoveren
naar `main` ([README](./README.md#promoveren-naar-main)) krijgt dat kopje de datum en de commit, gaat de
tekst mee naar de testgebruikers, en begint er een nieuw, leeg **Volgende release**.

Dit bestand is bij deze release begonnen. "Volgende release" hieronder bevat alles wat in `nightly` zit en
nog niet in `main` (`main` staat op `fbaaf397`, 2 november 2026, fonteijne/openwork#15).

## Volgende release

### Doen bij het installeren: de oude app eerst weghalen (Mac)

BonzaiWork heeft een eigen icoon (zie "Eigen icoon en naam" hieronder). Haal op een Mac eerst de oude app
weg, anders kan macOS het oude icoon blijven tonen:

1. Sluit BonzaiWork af (⌘Q).
2. Haal hem uit het Dock (rechtsklik → Opties → Verwijder uit Dock) en verwijder hem uit Programma's.
3. Installeer de nieuwe en zet die weer in het Dock.

Je projecten, sessies en key blijven bewaard: die staan niet in de app zelf.

### Na het bijwerken: je agent stapt vanzelf over

Je persoonlijke brein heet nu **Agent** en begint met een nieuw, leeg brein in een map die BonzaiWork zelf maakt
("Mijn agent"). Had je al een persoonlijk brein (ook een gekoppelde notitiemap), dan doet BonzaiWork bij de eerste
start dit, één keer:

1. Je oude brein wordt een **gewoon project** met de naam "<naam> (tot <datum>)". Alles blijft staan: de map, de
   geschiedenis, een gekoppelde privérepo, en de mappen die je had uitgesloten blijven uitgesloten. Je kunt er
   gewoon in chatten en lezen.
2. Op de pagina Agent staat "Maak je agent", met daarbij waar je vorige brein staat. Daarna verhuist BonzaiWork je
   open taken (`taken.md`) en inbox (`inbox.md`) naar het nieuwe brein (in het oude blijft één regel staan waar ze
   heen gingen; de oude tekst staat in zijn geschiedenis) en biedt de rij **"Overnemen uit je vorige brein"** aan:
   een sessie met je agent die je oude brein leest en voorstelt wat hij overneemt (voorkeuren als voorstelkaart,
   wie je bent als voorstel voor `USER.md`, mensen en kennis als concepten).

Goed om te weten:

- Je voorkeuren komen via de voorstelkaart in `_meta/voorkeuren.md` van Mijn agent; een voorstel dat nog open
  stond, blijft staan tot je agent er is.
- Andere afvinkregels in notities van je oude brein tellen daarna als backlog van dat project, niet meer als "van
  jou". Eigen skills uit je oude brein tellen pas weer overal na "Overal gebruiken" bij Werkwijzen van dat project.
- De rondes van de agent en dromen volgen het nieuwe Mijn agent; hun rungeschiedenis begint opnieuw.
- Een persoonlijk brein dat al het nieuwe sjabloon heeft, blijft wat het is. Loskoppelen (Agent → Technische
  details) bestaat nog steeds. Terug naar het oude brein als agent kan niet; wie dat wil, haalt het nieuwe project
  weg en koppelt de oude map opnieuw, nadat die als brein is losgekoppeld.

### Nieuw

**Nieuwe opzet van de hele app**

De app ziet er helemaal nieuw uit, gebouwd naar de nieuwe schetsen (zie
[ui-v2.md](./ui-v2.md), met screenshots).

- **Sessies als tabbladen.** Bovenin staan je open sessies als tabbladen, zoals in een browser. Ze blijven
  staan na een herstart. Met × haal je alleen het tabblad weg: de sessie zelf blijft bewaard.
- **Een nieuwe zijbalk.** Bovenaan staan Voor jou, Taken, Projecten en Gesprekken. Daaronder je vastgemaakte
  projecten en sessies, en je recente sessies. "Nieuw gesprek" (⌘N / Ctrl+N) start een nieuwe sessie. De
  nieuwste sessies van al je projecten zie je samen via **Alles** naast "Recente sessies" (de pagina Sessies);
  oudere sessies staan in het project zelf.
- **Voor jou** is de startpagina: wat op je wacht, Start hier en je dag. Je kunt er meteen een sessie
  beginnen in een project naar keuze.
- **Taken** is een eigen pagina met je to-do's: te laat, vandaag, deze week en later.
- **Een project** opent op een grote composer met suggesties, recente documenten en sessies. De tabbladen
  zijn Sessies, Gesprekken, Bestanden, Updates (activiteit en routines), Leden, Links en Instellingen.
- **Een sessie** toont het antwoord en de bronnen (bestanden, webpagina's en breinen die de AI gebruikte).
  Een document dat de AI schreef, open je naast het antwoord. Model, werkwijze, sessie-info en archiveren
  vind je in het menu van de sessie.
- **Een nieuw project** maak je in een groter venster met naam, klant en zichtbaarheid. De rest staat onder
  "Meer opties".
- **Klant en links per project.** Een project heeft nu een klant (zoeken op klant kan op Projecten) en een
  tabblad Links voor handige adressen. Klant en links bewaart de app voorlopig alleen op dit apparaat; ze gaan
  niet mee naar een andere computer.
- **Gesprekken** (opgenomen overleggen met transcript en verslag) en **leden en delen met je team** zijn al
  te zien in de demo. In deze versie staan ze nog op slot, met de reden erbij: daarvoor moet de server nog
  worden uitgebreid.

**De agent**

- **De agent op Voor jou en Taken** (staat uit tot je het aanzet, bij Instellingen → Agent (Voor jou en
  Taken)). Houdt je taken uit al je breinen bij, en op verzoek je Outlook-agenda en Outlook-mail. Voor jou
  krijgt dan:
  - "Start hier": één taak, waarom die, en de eerste stap;
  - een dagplan dat je goedkeurt, in het blok "Vandaag"; je deadlines staan op **Taken** (te laat, vandaag,
    deze week, later);
  - kaarten voor mail, toezeggingen en afspraken. De agent leest alleen; versturen doe jij, met één klik op
    de kaart;
  - drie rondes per werkdag (ochtend, tussendoor, avond), en vanaf een uur voor het einde van je werkdag
    een kaart die de dag afsluit.
- **Een gedachte parkeren** kan vanaf elke pagina (sneltoets of het palet); hij komt in de inbox van je agent.
- **Eén naam: Agent.** "Jouw brein" en "Persoonlijke agent" heten nu "Agent" (in het menu onder je naam:
  "Jouw agent"); de instellingen voor taken, mail en de rondes heten "Agent (Voor jou en Taken)". Een gedeeld
  projectbrein heet nog steeds "brein".
- **Sessies met je agent** vanaf de Agent-pagina, met een lijst van de laatste sessies.
- **Loskoppelen.** Je agent is los te koppelen van zijn map (zie hierboven).

**Sessies en projecten**

- **Voorkeursmodellen.** Nieuwe projecten starten met alleen de vijf voorkeursmodellen aan. In de
  projectinstellingen zet "Voorkeursmodellen aan" precies die vijf aan; de schakelaar "Alle modellen
  van de key" zet alles aan of uit. Bestaande projecten blijven op "alle modellen".
- **Een connectie aanpassen** kan vanuit het menu van de connectie ("Aanpassen"); de naam blijft.
- **De chat zegt welke connectie en actie** hij gebruikte ("Gebruikte Microsoft 365: list calendar events")
  in plaats van alleen "Werkte met je connecties".
- **Een map openen** in Finder, Verkenner of de bestandsbeheerder met een icoonknop, overal waar een mappad
  staat.

**Breinen**

- **De onderdelen van BonzaiWork zitten in de app, met een versie.** De commando's `/capture`, `/triage`,
  `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close` en `/onthoud`, de skill `brein-mensen`
  en de agent "Agent" werken in elk project en gaan mee met een update. Een nieuw brein krijgt er geen kopie
  van. Elk commando volgt de werkwijze in `HARNESS/vault/` van het brein waarin je werkt; de oude
  `/verwerk`, `/vastleggen`, `/onderhoud` en `/werkwijze` zijn weg.
- **Je eigen skills werken overal.** Op de pagina Agent staat "Werkwijzen en skills": wat van BonzaiWork komt
  (met versie) en wat van jou is. Daar maak, bewerk en verwijder je eigen skills; ze tellen meteen in elk
  project. Bij een skill van een project staat onder Werkwijzen "Overal gebruiken": kopiëren of verhuizen naar
  je agent. Bij dezelfde naam wint het project, dan jouw skill, dan die van BonzaiWork. Je eigen skills en
  commando's (ook scripts erin) gaan mee in de geschiedenis van je agent en komen zo mee op een tweede laptop.
- **De agent "Agent"** staat in de agent-kiezer en is de standaard in Mijn agent. Zijn karakter is `SOUL.md`
  van je agent.
- **Een nieuwer sjabloon komt als kaart, nooit stil.** Krijgt een app-versie een nieuwer sjabloon voor breinen,
  dan staat op Instellingen › Brein van een projectbrein (en op Agent voor je eigen agent) een kaart met per
  bestand wat er is: **Bijwerken** of **Toevoegen** (één wijziging die je collega's na hun volgende bijwerking
  zien), of als jullie het bestand zelf aanpasten **Verschillen bekijken**, **Versie van BonzaiWork overnemen**
  (met bevestiging; jullie versie blijft in de geschiedenis) of **Zo laten** (per gebruiker, tot de volgende
  sjabloonversie). Ook als stil aandachtsitem op Voor jou. Je notities raakt dit nooit.
- **Skills van je team, in één repo.** Bij Instellingen › Breinen staat "Skills van je team": koppel daar één
  repository met skills, commando's en agents van je team, en ze tellen alleen-lezen in elk project mee, elke tien
  minuten bijgewerkt (of meteen met "Nu bijwerken"). Onderdelen die iets kunnen uitvoeren komen pas mee na
  "Toestaan" op de kaart onder de rij. De chip zegt "Van je team <versie>"; bij dezelfde naam wint het project,
  dan jouw skill, dan je team, dan BonzaiWork. "Loskoppelen" vraagt om bevestiging.
- **Een oude kopie van een skill in een projectbrein staat op de kaart.** Staat in een projectbrein nog een kopie
  van een skill of commando die BonzaiWork of je team nu levert (herkenbaar aan `harness: <naam>@<versie>`), dan
  biedt de kaart **Bijwerken** of **Uit het project halen** (daarna werkt het onderdeel alleen nog in BonzaiWork en
  blijft het vanzelf actueel); een door jullie aangepaste kopie krijgt Verschillen bekijken, Versie van BonzaiWork
  overnemen of Zo laten. Elke keuze is één wijziging die je collega's zien; nooit stil.
- **Controle op het PARACODE-schema.** Vóór BonzaiWork een wijziging in een brein vastlegt, controleert het de
  gewijzigde notities tegen het schema van `_system/Registry.md` (verplichte velden, typen, datums, plaats) en
  meldt afwijkingen als waarschuwing in de sessie. Het blokkeert niets en Python hoeft niet geïnstalleerd te zijn.
- **Je oude persoonlijke brein stapt vanzelf over.** Zie "Na het bijwerken: je agent stapt vanzelf over" hierboven:
  een project "<naam> (tot <datum>)" met zijn geschiedenis, een leeg Mijn agent, taken en inbox mee, en de rij
  "Overnemen uit je vorige brein" op de pagina Agent.
- **"Vraag de agent"** op de kaart "Bijwerken is gestopt": start een chat die het probleem in het brein oplost.

**Eigen icoon en naam**

- **Een eigen icoon.** BonzaiWork heeft nu zijn eigen icoon, de bonsai op blauw, in plaats van dat van
  OpenWork: in het Dock, in Finder, bij ⌘⇥ en bij het installeren.
- **BonzaiWork in de menubalk.** Op een Mac staat in de menubalk en in het app-menu nu BonzaiWork. Bij het
  starten staat er nog even "OpenWork"; zodra het venster geladen is, wordt dat BonzaiWork.
- **Je key blijft werken.** Je hoeft hem niet opnieuw in te voeren.

### Opgelost

- De eerste beurt in een net aangemaakt brein werd niet vastgelegd of gedeeld.
- Een brein bleef op "Actie nodig" staan nadat de fout in de notities was hersteld; er is nu "Opnieuw
  proberen", en "Herstellen" verschijnt alleen als BonzaiWork het zelf kan herstellen.
- De melding over een fout in een kennisbestand noemde altijd "mist de kop met het type", ook als de kop
  ongeldig was (bijvoorbeeld een titel met een dubbele punt zonder aanhalingstekens). Hij noemt nu de echte
  fout en de regel.
- De melding over een geheim in een brein noemde alleen het eerste bestand; nu alle bestanden in één keer.
- Een geslaagde wijziging van een bestand telde in de chat niet als "Gewijzigd", en een eerdere mislukte
  poging bleef als rode foutkaart staan.
- Een lange vraagkaart viel buiten beeld; hij scrolt nu binnen de chat.
- Een dialoog bovenop een andere dialoog dimde de achtergrond niet.
- De skill `icm-architect` kon zijn eigen bijlagen niet lezen.
- De "Openen in …"-links op Voor jou en links in de sessie deden niets. Ze openen nu in je eigen browser.

### Anders dan je gewend bent

- **Vandaag heet nu Voor jou**, en de taken staan op een eigen pagina **Taken**.
- **Een chat heet nu een sessie.** Een "gesprek" is voortaan een opgenomen overleg (met transcript en
  verslag); de knop "Nieuw gesprek" start wel gewoon een nieuwe sessie.
- **Een tabblad sluiten archiveert niets.** Archiveren doe je in het menu van de sessie (⋯ → Archiveren).
- **De microfoon in het invoerveld doet nog niets.** Dicteren komt later.
- **Routines en Jouw agent** staan niet meer in de zijbalk: je vindt ze in het menu onder je naam, onderin de
  zijbalk (en via ⌘K). Routines van een project staan in het tabblad Updates, het brein van een project
  onder Instellingen › Brein.
- **Op een telefoon of smal venster** is de onderste tabbalk weg; de zijbalk schuift uit met de knop
  linksboven.
- **Een nieuw gedeeld brein begint met het PARACODE-sjabloon** (`AGENTS.md` als router, `_system/Registry.md`,
  `HARNESS/` met werkwijzen en een controlescript, mappen `00 Inbox/` tot `31 People/`), niet meer met
  `knowledge/` en `workflows/`. Bestaande breinen veranderen niet. De knop "Brein inrichten", de
  nieuwsroutine en het wekelijks onderhoud gaan nog uit van `knowledge/`.
- **Een nieuwe agent begint met het BonzaiWork-brein** ("Maak je agent"): `AGENTS.md` als router, `SOUL.md`
  (wie de agent is), `USER.md` (wie jij bent; vul die zelf in), `_system/Registry.md`, `HARNESS/` met
  werkwijzen en een controlescript, mappen `00 Inbox/` tot `31 People/`. `SOUL.md` en `USER.md` gaan mee in
  elke sessie, in elk project; de AI past ze niet zelf aan. Geen `knowledge/` en geen
  `_meta/voorkeuren.md` meer vooraf: dat laatste komt er bij je eerste geaccepteerde voorkeur, en een
  gekopieerde `_meta/voorkeuren.md` telt gewoon mee. Een bestaande agent verandert niet. De kennislijst op de
  pagina Agent blijft in zo'n brein leeg.
- **Je agent kan elke nacht dromen.** Dit staat uit tot je het aanzet: Instellingen → Agent → Dromen, "Je agent
  droomt 's nachts". Daar staat ook wat de droom doet. Aan: om 03:00 leest de routine "Agent: dromen" je chats van die dag, in alle
  projecten, en stelt voor wat er in `USER.md` (wie jij bent) of `SOUL.md` (hoe je agent werkt) bij moet. Elk
  voorstel is een kaart op Voor jou en op de pagina Agent, met wat er nu staat en wat het wordt: Bijwerken,
  Aanpassen of Weigeren. Zonder jouw klik verandert er niets. Stond je laptop 's nachts uit, dan droomt hij één
  keer zodra je BonzaiWork weer opent. De routine staat op de pagina Routines: daar kies je een ander tijdstip
  of model (standaard `gpt-6-luna`), of pauzeer je hem. Zet je de schakelaar uit, dan verdwijnt de routine. Een agent zonder `USER.md` of `SOUL.md` (een bestaande)
  krijgt dat bestand bij het eerste voorstel dat je accepteert. Uitzetten voor iedereen op een laptop:
  `BONZAIWORK_DREAMING=0`.
- Een brein dat nog een oude kopie van skills of commando's in zijn repo heeft, blijft in dat project die
  oude versie gebruiken (het project wint). Wil je de versie uit de app, haal de map `.opencode/skills` of
  `.opencode/commands` dan zelf uit de repo.
- Bestaande projecten houden hun naam: een al aangemaakt "Mijn brein" heet niet vanzelf "Mijn agent".
- Je agent staat niet meer tussen de projecten in de zijbalk; hij heeft zijn eigen pagina.
- De breinpil in de bovenbalk is weg: het brein staat onder Instellingen › Brein van het project.

### Voor de beheerder

- **Upstream**: OpenWork `v0.18.64`, `v0.18.65` en `v0.18.66` zijn meegenomen (`main` stond op een stand
  rond `v0.18.63`).
- **Schakelaars zonder nieuwe build** (omgevingsvariabelen):
  - `BONZAIWORK_HARNESS=0`: de oude opzet van skills en het persoonlijke brein (geen onderdelen uit de app,
    geen eigen skills in elk project, geen agent "Agent", geen kaart voor een verouderd sjabloon, geen skills van
    je team); vervangt `BONZAIWORK_MANAGED_SKILLS=0`;
  - `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0`: een nieuw gedeeld brein krijgt weer het oude OKF/ICM-teamsjabloon;
  - `BONZAIWORK_PERSONAL_BRAIN_TEMPLATE=0`: een nieuwe agent krijgt weer het oude persoonlijke sjabloon
    (`BONZAIWORK_HARNESS=0` doet dat ook);
  - `BONZAIWORK_TODAY=0`: de agent op Voor jou en Taken uit voor de hele installatie;
  - `BONZAIWORK_PREFERRED_MODELS`: een andere lijst voorkeursmodellen (komma-gescheiden).
- **Een repo met skills voor je team** heeft de indeling uit [`brein-beheer.md`](./brein-beheer.md) §9:
  `harness.json` (maken met `node packages/bonzaiwork-harness/scripts/manifest.mjs --root <map>`, versie ophogen
  bij elke wijziging), `skills/<naam>/SKILL.md`, `commands/<naam>.md`, `agents/<naam>.md`. BonzaiWork gebruikt
  `opencode.json` en plugins uit die repo nooit.
- **Niet getest tegen het echte**: de agent tegen echte Outlook-accounts (zie
  [`persoonlijke-agent-plan.md`](./persoonlijke-agent-plan.md)).
- **Niet getest op macOS**: de verpakte build met echte LiteLLM voor `v0.18.64` tot en met `v0.18.66`; de
  laatste stand die daar wel op getest is, is `v0.18.63`. Op Windows is niets getest
  ([`windows.md`](./windows.md)).
- **Icoon en naam zijn op één Mac bekeken** (door de product owner, 2026-12-04) en zien er goed uit. Niet
  apart gemeten: hoe lang "OpenWork" bij het starten in de menubalk staat, of macOS 26 het icoon op een
  grijze plaat zet, en of macOS na het bijwerken een oud icoon vasthoudt. Hoe je het op een Mac controleert,
  staat in de [README](./README.md) onder "Branding".
- **Keychain en app-gegevens blijven gedeeld met OpenWork**, met opzet: het keychain-item heet nog
  "OpenWork Safe Storage" en de gegevens staan nog in `~/Library/Application Support/com.differentai.openwork`.
  Een eigen naam daarvoor betekent dat iedereen de key opnieuw moet invoeren; dat komt mee met het
  besluit over `appId` en signing (O4).
