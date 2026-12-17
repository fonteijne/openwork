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

### Je persoonlijke brein maakt de app zelf

Je persoonlijke brein heet **Agent** (het project "Mijn agent") en is verplicht: de app maakt het bij de eerste start,
in een map die BonzaiWork zelf maakt, en het kan niet meer losgekoppeld worden. Er is geen overstap van een eigen
notitiemap of van een oude agent: er waren geen breinen in gebruik, dus de app begint schoon. Een eigen,
private repository voor je agent kun je achteraf koppelen.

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

**Delen met je team: alleen als jij het vraagt**

- **Wat je in een project doet, blijft van jou.** Elk project is een map in je persoonlijke brein ("Mijn agent"). Niets
  gaat naar je team zonder dat jij het kiest; er wordt niet meer na elke beurt iets gedeeld.
- **Teamkennis** is wat je team van het project weet. Je krijgt het binnen en het wordt vanzelf bijgewerkt, maar je
  sessie schrijft er nooit in. Bij een nieuw project kies je "Leeg project" of "Van je team"; een bestaand project kan
  achteraf "Teamkennis toevoegen". Een pil bovenin het project laat zien of het project teamkennis heeft.
- **Delen doe je met `/delen`** (of `/share`), eventueel met een aanwijzing ("alleen de besluiten"). De agent legt je
  voor wat er te delen is: de hele notitie, losse onderwerpen of iets anders. Op een kaart zie je precies wat er naar
  het team gaat; pas na jouw klik op "Delen" gaat het erheen. Wat je niet koos, staat er niet in, ook niet als
  verwijzing. Heeft een collega dezelfde notitie net eerder gewijzigd, dan gaat de jouwe niet mee en blijft je versie in
  je project staan, bij "Niet gedeeld".
- **Taken**: een taak van het team afvinken en een eigen taak delen kan met één knop, zonder kaart (na een korte
  voorvertoning of bevestiging). Een nieuwe taak komt eerst in je eigen lijst.
- **Geschiedenis en Updates**: een project heeft een eigen geschiedenis en die van het team, apart. Een notitie van het team
  terugzetten naar een eerdere versie kan, na een bevestiging. Updates toont wat het team deelde, en van wie.
- Skills en commando's van het team werken in je projecten mee, maar alleen als ze uit tekst bestaan: wat iets kan
  uitvoeren laadt niet.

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
  "Jouw agent"); de instellingen voor taken, mail en de rondes heten "Agent (Voor jou en Taken)". Het brein van het
  team heet in de app "teamkennis".
- **Sessies met je agent** vanaf de Agent-pagina, met een lijst van de laatste sessies.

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
- **"Vraag de agent"** op de kaart "Bijwerken is gestopt": start een chat die het probleem in het brein oplost.

**Eigen icoon en naam**

- **Een eigen icoon.** BonzaiWork heeft nu zijn eigen icoon, de bonsai op blauw, in plaats van dat van
  OpenWork: in het Dock, in Finder, bij ⌘⇥ en bij het installeren.
- **BonzaiWork in de menubalk.** Op een Mac staat in de menubalk en in het app-menu nu BonzaiWork. Bij het
  starten staat er nog even "OpenWork"; zodra het venster geladen is, wordt dat BonzaiWork.
- **Je key blijft werken.** Je hoeft hem niet opnieuw in te voeren.

### Opgelost

- Een brein bleef op "Actie nodig" staan nadat de fout in de notities was hersteld; er is nu "Opnieuw
  proberen", en "Herstellen" verschijnt alleen als BonzaiWork het zelf kan herstellen.
- De melding over een geheim in een brein noemde alleen het eerste bestand; nu alle bestanden in één keer.
- Een geslaagde wijziging van een bestand telde in de chat niet als "Gewijzigd", en een eerdere mislukte
  poging bleef als rode foutkaart staan.
- Een lange vraagkaart viel buiten beeld; hij scrolt nu binnen de chat.
- Een dialoog bovenop een andere dialoog dimde de achtergrond niet.
- De "Openen in …"-links op Voor jou en links in de sessie deden niets. Ze openen nu in je eigen browser.

### Anders dan je gewend bent

- **Vandaag heet nu Voor jou**, en de taken staan op een eigen pagina **Taken**.
- **Een chat heet nu een sessie.** Een "gesprek" is voortaan een opgenomen overleg (met transcript en
  verslag); de knop "Nieuw gesprek" start wel gewoon een nieuwe sessie.
- **Een tabblad sluiten archiveert niets.** Archiveren doe je in het menu van de sessie (⋯ → Archiveren).
- **De microfoon in het invoerveld doet nog niets.** Dicteren komt later.
- **Routines en Jouw agent** staan niet meer in de zijbalk: je vindt ze in het menu onder je naam, onderin de
  zijbalk (en via ⌘K). Routines van een project staan in het tabblad Updates, de teamkennis van een project
  onder Instellingen › Teamkennis.
- **Weg uit de app:** de lijst met kennis op het tabblad Brein en op de pagina Agent, de knop "Klopt" en de
  regel over wie een notitie nakeek (naast een document), de routines "Wat is er nieuw in je breinen" en
  "Wekelijks onderhoud", de knop "Brein inrichten", en de werkwijzen in stappen met hun controlekaart boven
  het invoerveld. Ook weg: de keuze hoe een brein deelt (automatisch, met de knop, als voorstel), de kaart
  "Toestaan" en het delen na elke beurt. Delen gaat nu alleen met `/delen`.
- **Op een telefoon of smal venster** is de onderste tabbalk weg; de zijbalk schuift uit met de knop
  linksboven.
- **Een nieuw brein van het team begint met het PARACODE-sjabloon** (`AGENTS.md` als router, `_system/Registry.md`,
  `HARNESS/` met werkwijzen en een controlescript, mappen `00 Inbox/` tot `31 People/`), niet meer met
  `knowledge/` en `workflows/`.
- **Je persoonlijke brein begint met het BonzaiWork-brein**: `AGENTS.md` als router, `SOUL.md`
  (wie de agent is), `USER.md` (wie jij bent; vul die zelf in), `_system/Registry.md`, `HARNESS/` met
  werkwijzen en een controlescript, mappen `00 Inbox/` tot `31 People/`. `SOUL.md` en `USER.md` gaan mee in
  elke sessie, in elk project; de AI past ze niet zelf aan. Geen `knowledge/` en geen
  `_meta/voorkeuren.md` meer vooraf: dat laatste komt er bij je eerste geaccepteerde voorkeur, en een
  gekopieerde `_meta/voorkeuren.md` telt gewoon mee.
- **Je agent kan elke nacht dromen.** Dit staat uit tot je het aanzet: Instellingen → Agent → Dromen, "Je agent
  droomt 's nachts". Daar staat ook wat de droom doet. Aan: om 03:00 leest de routine "Agent: dromen" je chats van die dag, in alle
  projecten, en stelt voor wat er in `USER.md` (wie jij bent) of `SOUL.md` (hoe je agent werkt) bij moet. Elk
  voorstel is een kaart op Voor jou en op de pagina Agent, met wat er nu staat en wat het wordt: Bijwerken,
  Aanpassen of Weigeren. Zonder jouw klik verandert er niets. Stond je laptop 's nachts uit, dan droomt hij één
  keer zodra je BonzaiWork weer opent. De routine staat op de pagina Routines: daar kies je een ander tijdstip
  of model (standaard `gpt-6-luna`), of pauzeer je hem. Zet je de schakelaar uit, dan verdwijnt de routine. Ontbreekt `USER.md` of `SOUL.md`, dan krijg je dat bestand
  bij het eerste voorstel dat je accepteert. Uitzetten voor iedereen op een laptop:
  `BONZAIWORK_DREAMING=0`.
- Staat er in de repo van je team een skill of commando met de naam van een onderdeel van BonzaiWork of van een eigen
  skill van jou, dan wordt die van het team overgeslagen: de app en jijzelf gaan voor.
- Je agent staat niet meer tussen de projecten in de zijbalk; hij heeft zijn eigen pagina.
- De pil bovenin een project heet "Teamkennis" en laat zien of het project teamkennis heeft; de instellingen staan onder Instellingen › Teamkennis.

### Voor de beheerder

- **De repository van een team moet leden rechtstreeks naar de standaardbranch laten pushen.** Delen gaat zonder merge
  request. Zet geen verplichte pull request, goedkeuring, ondertekende commits of pipeline op die branch; blokkeer wel
  force pushes en verwijderen. Zie [`brein-beheer.md`](./brein-beheer.md) §3.

- **Upstream**: OpenWork `v0.18.64`, `v0.18.65` en `v0.18.66` zijn meegenomen (`main` stond op een stand
  rond `v0.18.63`).
- **Schakelaars zonder nieuwe build** (omgevingsvariabelen):
  - `BONZAIWORK_HARNESS=0`: de oude opzet van skills en het persoonlijke brein (geen onderdelen uit de app,
    geen eigen skills in elk project, geen agent "Agent"); vervangt `BONZAIWORK_MANAGED_SKILLS=0`;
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
