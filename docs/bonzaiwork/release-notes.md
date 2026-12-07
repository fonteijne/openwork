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

Je persoonlijke brein heet nu **Agent** en begint met een nieuw, leeg brein in een map die BonzaiWork zelf
maakt ("Mijn agent"). Had je al een persoonlijk brein (ook een gekoppelde notitiemap), dan doet BonzaiWork
bij de eerste start dit, één keer:

1. Je oude brein wordt een **gewoon project** met de naam "<naam> (tot <datum>)". Alles blijft staan: de map,
   de geschiedenis, een gekoppelde privérepo. Je kunt er gewoon in chatten en lezen.
2. Op de Agent-pagina staat "Maak je agent". Daarna neemt BonzaiWork je open taken (`taken.md`) en inbox
   (`inbox.md`) over, en biedt de rij **"Overnemen uit je vorige brein"** aan: een sessie met je agent die je
   oude brein leest en voorstelt wat hij overneemt (voorkeuren als voorstelkaart, mensen en kennis als
   concepten).

Je voorkeuren staan voortaan in `USER.md` van Mijn agent, onder "Voorkeuren"; de AI schrijft daar alleen na
jouw akkoord op de kaart. Uitgesloten mappen van je oude brein blijven uitgesloten zolang het project
bestaat. Loskoppelen (Agent → Technische details) bestaat nog steeds.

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
  `/retrieve`, `/review`, `/record-decision`, `/express`, `/session-close` en `/onthoud`, de skill
  `brein-mensen` en de agent "Agent" werken in elk project en gaan mee met een update. Elk commando volgt de
  werkwijze in `HARNESS/vault/` van het brein waarin je werkt. Een brein krijgt er geen kopie van.
- **Je agent heeft een eigen brein met een eigen karakter.** Mijn agent begint met `SOUL.md` (wie de agent is)
  en `USER.md` (wie jij bent, met je voorkeuren), in dezelfde PARACODE-indeling als een projectbrein. De agent
  "Agent" staat in de agent-kiezer van elke sessie en is standaard in Mijn agent.
- **Eigen skills voor overal.** Agent → "Werkwijzen en skills" toont wat in elk project meetelt (Van BonzaiWork,
  Van je team, Van jou), met Nieuwe skill. In de werkwijzen van een project staat "Overal gebruiken": de skill
  verhuist naar Mijn agent en werkt in elk project, ook op een tweede laptop via je privérepo.
- **Een brein dat achterloopt op zijn sjabloon** (een nieuwe versie van een werkwijze in `HARNESS/vault/`, een
  nieuw bestand in het sjabloon, een oude kopie van een teamskill) toont een kaart op Instellingen › Brein,
  en voor Mijn agent op de Agent-pagina: per bestand **Bijwerken**, **Toevoegen**, en als jullie het zelf
  aanpasten **Verschillen bekijken**, **Versie van BonzaiWork overnemen** of **Zo laten**. Niets wordt stil
  overschreven; bijwerken is één wijziging die je team ook ziet.
- **Skills van je team.** Instellingen → Breinen: koppel één repo met skills, commando's en agents voor het
  hele team (alleen lezen, elke 10 minuten bijgewerkt). Onderdelen die iets kunnen uitvoeren vragen eerst
  "Toestaan".
- **Dagelijkse verwerking.** Op de Agent-pagina: één keer inplannen, daarna leest je agent elke werkdag om
  17:30 de sessies van die dag en legt vast wat ook buiten het project telt (mensen, besluiten, projecten);
  voorkeuren stelt hij voor. Alleen Mijn agent mag je sessies lezen; een projectbrein krijgt dat geweigerd.
- **BonzaiWork controleert een PARACODE-brein** vóór het deelt (verplichte velden, typen, datums, plaats van
  een notitie) en zegt het in de sessie als iets niet klopt; het blokkeert niet.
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
- **Een bestaande notitiemap kiezen kan niet meer** bij het maken van een agent.
- **De OKF-commando's zijn weg**: `/verwerk`, `/vastleggen`, `/onderhoud` en `/werkwijze` en de skills `okf-*`
  en `icm-architect` zijn vervangen door de PARACODE-commando's hierboven. Een oud brein met `knowledge/` werkt
  nog, maar de commando's gaan uit van `HARNESS/vault/`.
- Een brein dat nog een oude kopie van skills in zijn repo heeft, blijft in dat project die kopie gebruiken.
  Komt de kopie uit de skills van je team, dan toont de kaart "Bijwerken" of "Uit het project halen".
- Bestaande projecten houden hun naam: een al aangemaakt "Mijn brein" heet niet vanzelf "Mijn agent".
- Je agent staat niet meer tussen de projecten in de zijbalk; hij heeft zijn eigen pagina.
- De breinpil in de bovenbalk is weg: het brein staat onder Instellingen › Brein van het project.

### Voor de beheerder

- **Upstream**: OpenWork `v0.18.64`, `v0.18.65` en `v0.18.66` zijn meegenomen (`main` stond op een stand
  rond `v0.18.63`).
- **Schakelaars zonder nieuwe build** (omgevingsvariabelen):
  - `BONZAIWORK_HARNESS=0`: de BonzaiWork-onderdelen uit (geen commando's, skill of agent uit de app, geen
    verouderd-kaart, geen teamrepo); vervangt `BONZAIWORK_MANAGED_SKILLS=0`;
  - `BONZAIWORK_PROJECT_BRAIN_TEMPLATE=0`: een nieuw gedeeld brein krijgt weer het oude OKF/ICM-teamsjabloon
    en een nieuw Mijn agent het oude persoonlijke sjabloon; een bestaand persoonlijk brein stapt dan niet over;
  - `BONZAIWORK_TODAY=0`: de agent op Voor jou en Taken uit voor de hele installatie;
  - `BONZAIWORK_PREFERRED_MODELS`: een andere lijst voorkeursmodellen (komma-gescheiden).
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
