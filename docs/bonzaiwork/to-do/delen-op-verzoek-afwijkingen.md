# Delen op verzoek: afwijkingen tijdens de bouw

Bij: [`delen-op-verzoek.md`](./delen-op-verzoek.md) (het plan) en
[`delen-op-verzoek-bouwplan.md`](./delen-op-verzoek-bouwplan.md) (het bouwplan). Bijgehouden door de
regie-agent, vanaf 14 december 2026.

Hier staat alles wat anders liep dan het plan of het bouwplan zegt: een andere keuze, een stap die
anders ging, iets wat niet kon. Elke rij zegt waar het van afwijkt, wat er in plaats daarvan gebeurde,
waarom, en wat er later nog mee moet. Een rij gaat niet weg als hij is opgepakt: hij krijgt dan in de
laatste kolom wat ermee gedaan is.

Wat het plan zelf al naar later schuift (plan §8, "Na de MVP") en wat een agent in de bouwomgeving niet
kan doen (bouwplan, fase 8, de lijst bij het laatste stoppunt) staat daar en niet hier.

## Afwijkingen van het plan

| | Fase | Wijkt af van | Wat er gebeurde | Waarom | Later oppakken |
|---|---|---|---|---|---|
| P1 | 0 | Plan §3a ("het samenvoegen van conflicten" gaat weg) en §9a O | Het samenvoegen van conflicten en het bijwerken blijven in de code, voor een persoonlijk brein met een privérepo. Besloten door de gebruiker (bouwplan §4, punt 3) | De code maakt geen onderscheid tussen een projectbrein en een persoonlijk brein, alleen of er een repository op afstand is. Weghalen zou het persoonlijke brein met een privérepo breken | De opruiming is kleiner dan de 3 tot 5 dagen uit het plan. Twee apparaten op één persoonlijke repository is niet getest, en er is geen scherm om een persoonlijk brein op een tweede apparaat op te halen. Beoordelen vóór de livegang |
| P2 | 0 | Plan §9, V9 ("een bestaande map kan als extra map gekoppeld worden") | Die functie bestaat niet en komt niet in de MVP. Het scherm "Nieuw project" zegt er niets over. Besloten door de gebruiker (bouwplan §4, punt 4) | Er is alleen een lijst "Mappen buiten dit project": een toestemming die voor alle projecten tegelijk geldt en met de v2-engine vergrendeld is | Bouwen (een opslag per project, werking met de v2-engine, de map als context aanbieden) of V9 aanpassen. Tot dan kan werk in een bestaande map buiten het persoonlijke brein niet aan een project hangen |
| P3 | 0 | Plan §1 ("de modus via voorstel" als iets waar we op bouwen) | De modus via voorstel gaat weg voor projectbreinen, met `auto` en `manual`. Besloten door de gebruiker (bouwplan §4, punt 2) | De MVP deelt rechtstreeks (V6). De voorstelkaarten voor voorkeuren en identiteit zijn een ander mechanisme en blijven | Goedkeuren in de app (plan §8) bouwt de modus niet terug maar gaat over SSH. Een repository met een beschermde hoofdbranch geeft tot dan de fout "geen recht om te versturen" (fase 5) |
| P4 | 0 | Plan §3, stap 3 (de AI vraagt met een vraagkaart wat er gedeeld wordt) | Gemeten: een commando stelt de vraagkaart niet zelf. De AI heeft in zo'n beurt het vraaghulpmiddel en gebruikt het als het commando dat opdraagt (metingen §6.1) | Zo werkt de engine. Het is geen andere flow, wel een afhankelijkheid: het model moet het commando opvolgen | De lektoets met het model van het product (fase 8, open punt 5) moet ook laten zien dat het model de vraag stelt |
| P5 | 0 | Metingen §1 (één regel `edit:opencode.json`) | Eén regel sluit alleen `opencode.json` af. De engine laadt nog drie namen; twee regels sluiten ze alle vier af (metingen §6.2). Het bouwplan (fase 4) is aangepast | Gemeten in fase 0 | Fase 4 kiest tussen een `opencode.json` met deze twee regels en junctions, waar dit niet speelt |

## Afwijkingen van het bouwplan

| | Fase | Wijkt af van | Wat er gebeurde | Waarom | Later oppakken |
|---|---|---|---|---|---|
| B1 | 0 | Bouwplan §4, punt 1 (advies: een hook van het type agent) | Gekozen is een pre-push-hook van git zelf, die dicht faalt. Besloten door de gebruiker | Gemeten: de agent-hook laat een push door bij een timeout en mist `git -C … push`, `sh -c` en scripts. De hook van git vangt elke vorm van push | Niets, tenzij de beoordeling in de praktijk te vaak niet antwoordt; dan geeft de gebruiker steeds zelf vrij |
| B2 | 0 | Bouwplan §1, "Pushen", stap 3 (de regie-agent zet de vrijgave nooit zelf) | Bij de eerste push van fase 0 zette de regie-agent de vrijgave, op uitdrukkelijk verzoek van de gebruiker. De reviewer had niets gevonden maar mocht de vrijgave van de permissielaag niet zetten | Dit is het geval uit open punt 1; de gebruiker gaf zelf vrij | Vervalt met ronde 3 van fase 0: de markering verdwijnt |
| B3 | 0 | Bouwplan §1, "Pushen" (één keer per fase) | Fase 0 is twee keer gepusht: na ronde 1, vóór het stoppunt, en na ronde 3 | De bouwomgeving is tijdelijk; werk dat niet gepusht is, kan verdwijnen terwijl de regie-agent op de gebruiker wacht | Niets. Vóór elk stoppunt wordt gepusht |
| B4 | 0 | Bouwplan §1 (één PR per fase) | Alle fasen komen als opeenvolgende reeksen commits op één branch en één draft-PR. Het bouwplan staat dit toe; de PR noemt per fase het bereik. Besloten door de gebruiker (bouwplan §4, punt 6) | De sessie kan maar op één branch werken | De PR wordt groot. Wie hem beoordeelt, doet dat per bereik. De pipeline op GitHub draait pas als de PR geen draft meer is |
| B5 | 0 | Bouwplan §6 (de pipeline lokaal) | Het vertrekpunt en de pipeline zijn lokaal gedraaid met node 22.23.5 en bun 1.4.4. De pipeline pint node 24.22.1 en bun 1.3.13 | Dat zijn de versies in de bouwomgeving | De pipeline op GitHub moet één keer groen zijn vóór het samenvoegen |
| B7 | 0 | De opdracht van ronde 3 (één beoordeling zonder hulpmiddelen) | De beoordelaar in de pre-push-hook heeft het leeshulpmiddel, beperkt tot een tijdelijke map met alleen de afbeeldingen die de push toevoegt | Latere fasen leggen screenshots vast als bewijs; zonder lezen zou elke push met een afbeelding op de gebruiker wachten. Gemeten dat lezen buiten die map geweigerd wordt | Niets, tenzij de afscherming van het hulpmiddel verandert: dan opnieuw meten |
| B8 | 0 | Bouwplan §1 (de hook houdt een push tegen) | De oude poort hield in een sessie ook een push met `--no-verify` van een agent tegen. De nieuwe hook is van git, en `--no-verify` slaat hem over; alleen de instructie houdt een agent daarvan af | `--no-verify` is de terugval waarmee de gebruiker zelf vrijgeeft, en git kent geen manier om die voor een agent dicht te zetten | Overwegen: een permissieregel die in een sessie om bevestiging vraagt bij `git push --no-verify`. Die vangt niet elke schrijfwijze |
| B9 | 0 | De aanwijzing van de gebruiker dat alleen de regie-agent op het zwaarste model draait | De eerste `/code-review` draaide als afsplitsing van de regie-agent zelf, op hetzelfde model | Zo voert de omgeving dat commando uit als de regie-agent het aanroept | Vanaf nu roept een subagent het commando aan, zodat de review op het model van die subagent draait |
| B10 | 0 | Bouwplan §6 (een fase is af als de review op juistheid geen open fout meer meldt, vóór de push) | Fase 0 is gepusht na twee reviewrondes op de push-poort. Een derde reviewer, die door een gebruikslimiet was onderbroken, vond daarna met proeven nog drie wegen waarlangs een push doorgaat zonder dat alles beoordeeld is: iets wat een latere commit weer weghaalt, een bestandsnaam met een tab, en een tag in een tag. De oplossing gaat mee met de push van fase 1 | De eerste twee rondes vonden geen open weg meer, en de bouwomgeving is tijdelijk | De push van fase 0 is beoordeeld op het netto verschil, niet per commit. De herstelde hook kijkt dat bereik per commit na; de uitkomst komt in de PR |
| B6 | 0 | Bouwplan §1 (elke bouwer in een eigen worktree) | Een worktree van een subagent begint op `main`, niet op de werkbranch. Elke bouwer zet zijn worktree eerst op de commit van de werkbranch | Zo maakt de omgeving worktrees aan | Niets; het staat in elke opdracht aan een bouwer |

## Gevonden, buiten het plan

Dingen die de bouw tegenkwam en die het plan niet noemt. Ze zijn niet opgelost, tenzij het erbij staat.

| | Fase | Wat | Waar | Later oppakken |
|---|---|---|---|---|
| G1 | 0 | Sluit de gebruiker een vraagkaart, dan stopt de beurt. De knop heet "Overslaan" en de app gaat ervan uit dat de AI dan zelf verder beslist | `apps/bonzaiwork/src/features/chat/interaction-cards.tsx`; metingen §6.1 (`m5.question.skip`) | Voor `/delen` is stoppen het goede gedrag. De tekst van de knop en de aanname in de app moeten in fase 5 kloppen, voor elke vraagkaart |
| G2 | 0 | Meer dan één branch of tag tegelijk pushen wordt geweigerd: het record van de pipeline onthoudt één commit | `scripts/bonzaiwork/prepush.ts` | Eén tegelijk pushen werkt. Alleen aanpassen als het in de praktijk hindert |
| G3 | 0 | De namen en adressen van wie een commit schreef en vastlegde worden gepubliceerd, maar niet beoordeeld op vertrouwelijkheid. Dat was ook zo bij de reviewer | `scripts/bonzaiwork/prepush.ts` | De beoordelaar weet niet wie bij het team hoort; toevoegen zou onterechte weigeringen geven. Oplossen kan met een lijst van eigen adressen |
| G4 | 0 | De pre-push-hook neemt in een clone de plaats in van andere hooks van git, ook die van `pnpm hooks:install` | `scripts/bonzaiwork/git-hooks/aanzetten.sh`; README, "Vóór het pushen" | Wie de hooks van upstream nodig heeft, moet ze aan elkaar rijgen; `pnpm hooks:install` weigert daarna, omdat er al een ander pad staat. Niet gebouwd. Twee reviewers noemden dit; de poort gaat voor |
| G5 | 0 | De sessie waarin ronde 3 gebouwd is, had de oude poort nog geladen. Die roept bij elk commando het script aan met een optie die niet meer bestaat; het script stopt dan meteen | `.claude/settings.json` | Vervalt bij een nieuwe sessie |
| G6 | 0 | Heeft de remote een commit die lokaal niet bekend is, of is de branch nieuw, dan vergelijkt de pre-push-hook met `origin/nightly`. Bij een verouderde `origin/nightly` kan het materiaal te groot worden en weigert hij | `scripts/bonzaiwork/prepush.ts` | Eerst `git fetch origin nightly`. Het valt dicht, er komt niets ongezien door |
| G7 | 0 | Een bevinding op een bestand met een aanhalingsteken of stuurteken in de naam komt in de melding zonder plaats. De push wordt wel geweigerd | `scripts/bonzaiwork/prepush.ts` | Alleen oplossen als het voorkomt |
