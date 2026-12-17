# Teksten van BonzaiWork: wat de UX-expert en de eigenaar nu moeten weten

Nagekeken op commit `a4b9898ca`. De laatste ronde aan de app is verwerkt.

Wie de teksten naloopt, doet dat zonder code te lezen. De eigenaar vindt in deel 3 de besluiten die nog bij hem liggen.

## 1. Waar de teksten staan

Alle teksten die de gebruiker leest, staan in `apps/bonzaiwork/src/copy.ts` en in de map `apps/bonzaiwork/src/copy/`.
De aantallen zijn een schatting: ik telde grofweg de stukken tekst tussen aanhalingstekens.

| Bestand | Wat het dekt | Ongeveer |
|---|---|---|
| `copy.ts` | De rest van de app: opstarten, navigatie, Voor jou en Taken (met de agent van Vandaag), de zijbalk en de pagina van een project, de kaarten die aandacht vragen, eerste start, projectenlijst, het gesprek met invoerveld en het `/`-menu, toestemming en vragen, Instellingen, routines, feedback, zoeken, Teamkennis en Mijn agent (status, geschiedenis, terugzetten, werkwijzen), de deelkaart en wat erna in het gesprek staat, algemene woorden en foutmeldingen | 1.300 |
| `copy/global.ts` | Opnames (lijst en pagina van één opname), het venster Nieuw project, een deel van de instellingen | 90 |
| `copy/home.ts` | De pagina Voor jou en de pagina Taken | 55 |
| `copy/problems.ts` | Eén zin per oorzaak als iets met teamkennis misgaat: een link testen, toevoegen, bijwerken, een wijziging die wacht. Hier staat ook het woord "teamkennis" zelf | 80 |
| `copy/project.ts` | De pagina van een project: kop, wie het project ziet, de blokken Teamkennis, Gesprekken, Bestanden, Updates, Leden, Links, Opnames en de instellingen van het project | 135 |
| `copy/server.ts` | Eén zin per foutcode van de lokale server (wat er misging en wat je nu doet) | 80 |
| `copy/session.ts` | Een gesprek: tabbladen, menu, informatie, het documentpaneel, Bronnen en de balk met het invoerveld | 95 |
| `copy/shell.ts` | De zijbalk, de tabbalk, de gebruikersmenu's, "Nieuw gesprek", de lijst met gesprekken, sneltoetsen en de AI-toegang rechtsboven | 105 |
| `copy/starters.ts` | De startopdrachten bij een nieuw project en bij een routine | 20 |
| `copy/team.ts` | Werken met het team zonder deelkaart: een taak afvinken of delen, de teamgeschiedenis, een notitie terugzetten, de weigeringen van de server | 105 |
| `copy/tools.ts` | De stappen van een beurt van de agent ("Las", "Zocht in bestanden naar ..."), in de verleden en de tegenwoordige tijd | 85 |

Een tekst met een ingevulde waarde is een functie die een zin teruggeeft, bijvoorbeeld

`removeTitle: (project: string) => \`${TEAM_KNOWLEDGE_TITLE} weghalen uit ${project}?\``

De UX-expert past alleen de tekst tussen de aanhalingstekens aan. De delen met `${...}` zijn de plekken waar de app
zelf iets invult (een naam, een aantal, een tijd); die blijven staan, ook als ze naar een andere plek in de zin
verhuizen. Bij een aantal staan vaak twee zinnen naast elkaar (een of meer dan een); pas dan beide aan. Staat er
`TEAM_KNOWLEDGE` in een zin, dan is dat het woord "teamkennis" (zie deel 2).

## 2. De woorden van de app

Dit zijn de woorden die in de tekstbestanden nu overal gelijk zijn. De derde kolom noemt wat het woord verving. De
laatste kolom zegt waar het op één plek vastligt, of waar nog een afwijking staat.

| Woord | Wat het betekent | Verving | Waar het vastligt, en wat er nog afwijkt |
|---|---|---|---|
| teamkennis | Wat een project van zijn team ontvangt en waarin gedeeld wordt | gedeelde laag, brein, teambrein, gedeelde map, plek | De constante `TEAM_KNOWLEDGE` (en `TEAM_KNOWLEDGE_TITLE` aan het begin van een zin) in `copy/problems.ts`; wijzig je die, dan volgt elke zin. De zinnen over toegang zeggen nu "via deze link" en "op deze link" in plaats van "deze plek" (`copy/problems.ts`), en de opdracht die de app aan de agent geeft zegt "het team" en geen "brein" meer (`attention.brain.askAgentPrompt` in `copy.ts`). Nog afwijkend: de instellingen van een project heten in de zinnen van de server "bij Brein" (zie deel 4), en bij Eigen opslag staat "deze plek" nog voor de opslag zelf (`copy.ts`) |
| Mijn agent | De persoonlijke agent en zijn pagina | persoonlijk brein, persoonlijke agent | Geen constante. In een zin "je agent". Het gebruikersmenu zegt nu "Mijn agent" (`copy/shell.ts`). Nog afwijkend: "Je agent" als kop van de rij op Mijn agent (`personal.label` in `copy.ts`) |
| de agent | De helper die het werk doet | de AI, Bonzai, AI-engine | Geen constante. Nog afwijkend: de afzender in het gesprek heet nog "Bonzai" (`copy/session.ts`) |
| gesprek | Een chat met de agent | sessie, chat, beurt | Geen constante; "Nieuw gesprek", tabblad Gesprekken, "Open gesprekken". In beeld komt "sessie" niet meer voor |
| opname | Een opgenomen vergadering | gesprek (in de zijbalk) | Geen constante; "Opnames", ook in het adres |
| notitie, bestand | Notitie is wat de agent schrijft en wat gedeeld wordt; bestand is de rest | document | Geen constante. De kop van een gesprek zegt nu "Toon bestand" en "Verberg bestand", en het paneel heet "Geopend bestand" (`copy/session.ts`). In de tekstbestanden staat "document" alleen nog in opmerkingen |
| takenlijst | De lijst met taken van het team | "Taken" als notitie | `share.noteRef.todos` en `brain.history.todoList` in `copy.ts` |
| afvinken, afgevinkt | Een taak als gedaan markeren | klaar, afgerond | `today.done` en `today.doneToast` in `copy.ts` |
| delen | Alles wat naar het team gaat | sturen, versturen, Share | `share` in `copy.ts` en `team.share` in `copy/team.ts`. Wie een project ziet heet bewust niet "delen" |
| Niet delen | Afzien van delen | Stoppen, Niet meer delen | `share.reject`, `share.withdraw` en `permission.skipShare` in `copy.ts` |
| terugzetten, ongedaan maken | Terugzetten is één notitie naar een eerdere versie; ongedaan maken is een hele wijziging | zet terug, draai terug, beurt | `restoreNoteNamed` en `revertTurn` in `copy.ts` en `restore` in `copy/team.ts`. Nog afwijkend: "Terugzetten" is ook de knop voor een gearchiveerd project of gesprek (`copy.ts`, `copy/session.ts`) |
| toegangscode | De code die toegang tot de AI geeft | key, sleutel | Geen constante. "Bonzai Gateway" rechtsboven staat nog (`copy/shell.ts`); dat valt buiten dit plan (deel 6) |
| werkwijze | Een vaste manier van werken van de agent | skill, commando | Geen constante. Nederlandse namen per meegeleverde werkwijze in `settings.methods.names` in `copy.ts`; "Onthoud" heeft daar nog geen naam |
| koppelingen | Mail, agenda, opslag | connecties | Geen constante. "connecties" staat alleen nog als zoekwoord (`copy.ts`); "Bronnen" alleen in een gesprek |
| Updates, Geschiedenis | Updates is wat er in het project gebeurde; Geschiedenis is die van de notities ("Jouw geschiedenis", "Geschiedenis van het team") | Activiteitenlog | `history` (onder `brain`) in `copy.ts`. "Activiteitenlog" staat nog bij de technische instellingen (valt buiten dit plan) |
| wijziging | Een verandering in notities | vastgelegd, bijgewerkt | `history.kinds` (onder `brain`) in `copy.ts`: "Zelf aangepast", "Project gemaakt", "<notitie> teruggezet", "Taak gedeeld" |
| eigen opslag | De plek op een server waar Mijn agent zijn notities bewaart | privérepo | `personal` (onder `brain`) en `attention.brain` in `copy.ts` |
| je eigen kopie | Wat iemand niet kon delen en apart bewaard staat | de map `_bewaard` | `share.keptIn` en `keptApart` in `copy.ts`; de plek heet "Niet gedeeld" |
| inhoudsopgave van het team | Het overzicht dat bij elke nieuwe notitie een regel erbij krijgt | Index, aanvulling | `share.noteWhat.index` en `share.noteRef.index` in `copy.ts` |
| Alleen jij, Met je team | Wie een project, de gesprekken en de bestanden ziet | Projectteam, Delen met team | `visibility` in `copy/project.ts`; "Met je team" staat overal op slot met één zin (`visibility.locked`) |
| toevoegen, inrichten, bijwerken | Teamkennis toevoegen; bij een lege plek inrichten; daarna bijwerken | ophalen, synchroniseren | `brain.shared` in `copy.ts` en `fetch` en `status` in `copy/problems.ts` |
| Project maken | Een project beginnen | Begin, Maak een project aan, Project aanmaken | `newProject.create`, `creating`, `created` in `copy/global.ts` ("Nieuw project" blijft de ingang) |
| Opnieuw proberen | Dezelfde actie nog eens | Opnieuw | Op ongeveer twintig plekken, steeds die twee woorden. "Opnieuw testen", "Opnieuw toevoegen" en "Opnieuw inrichten" zijn andere handelingen |
| de link die je van je beheerder kreeg | Wie de link naar teamkennis geeft | de link van je team | Overal gelijk. Ook de tekst bij Teamkennis weghalen zegt het nu zo (`brain.shared.removeBody` in `copy.ts`); "de link van je team" staat nergens meer |
| Zonder datum of over meer dan 30 dagen | De groep open taken zonder datum, of met een datum verder weg dan 30 dagen | Zonder datum of later | `unlisted` in `copy/home.ts`; "Later" heeft zo één betekenis |
| Alles tonen, Hele notitie tonen | Alles tonen klapt een ingeklapte notitie op de deelkaart open; Hele notitie tonen laat bij één notitie ook de regels zien die niet veranderden | (niets) | `share.showAll` en `share.showWhole` in `copy.ts`. Nog afwijkend: twee namen voor "toon meer", elk met een eigen tegenhanger ("Minder tonen", "Alleen wijzigingen tonen"). De ronde veranderde ze niet; de UX-expert beslist |
| AI voor dit project | Welk model een project gebruikt | Standaardmodel, Eerste beschikbare model | `newProject.model` in `copy.ts`. Het woord "model" staat nog op de plekken waar je modellen aan- of uitzet; de UX-expert kan het houden of vervangen |
| server vertrouwen | Een nieuwe server van het team accepteren | vingerafdruk klopt | `brain.hostConfirm` en `brain.host` in `copy.ts`; de code zelf staat achter "Technische details" |

## 3. Besluiten voor de eigenaar

De zeven werkbesluiten uit `besluiten.md`. De app is op elk punt gebouwd zoals de linkerkolom zegt; elk besluit kan nog
worden omgedraaid. De eigenaar bevestigt of wijzigt ze bij het stoppunt van fase 7.

| Besluit | Wat er nu gebouwd is | Het alternatief | Wat de reviewers en de tester ervan vonden |
|---|---|---|---|
| C1 De deelkaart | De letterlijke tekst blijft het enige blok. Boven elke notitie staat één regel in gewone woorden ("Nieuwe notitie '...', bij de vergaderingen van het team"), het pad klein eronder; de aanvulling op de inhoudsopgave heet zo. Bij een taak zegt de bevestiging hoe het team de eigenaar ziet | Een opgemaakte leesweergave als standaard, de letterlijke tekst eronder; of de inhoudsopgave door de server laten bijwerken | De tester wilde opgemaakte tekst. De reviewers bleven het pad en de inhoudsopgave onder de notitie noemen (zie hieronder). Over de regel in gewone woorden geen klachten meer in de laatste twee rondes |
| C2 Wat gedeeld is, haal je niet terug | De deelkaart en de bevestiging bij een taak zeggen vooraf dat terughalen niet kan, en wat wel kan: later aanpassen, een notitie terugzetten naar een eerdere versie | Een actie "Terug naar mijn lijst" voor een taak, of "Weghalen bij het team" voor een notitie. Beide horen na de MVP | De tester liep hierop vast, voordat de zin er stond. In de drie laatste rondes geen rij meer over |
| C3 Wie het project ziet en waar gedeelde notities heen gaan | Twee dingen met elk een eigen naam en één regel: "Alleen jij" / "Met je team" (staat op slot) en "Teamkennis". De kop toont beide. De demo laat de keuze niet meer aanzetten, en heeft geen project of opname met het team meer | Het advies van de werklijst: de keuze weghalen tot uitnodigen bestaat. De regie koos bewust voor houden met slot, omdat weghalen een zichtbare verandering is | In de laatste ronden kwam er geen rij meer over de twee namen en het slot ("Alleen jij" heeft een persoon als pictogram). Open bleef de reden: die staat alleen in een tooltip, en de zin "Je gesprekken en bestanden ziet alleen jij" zegt niet dat wat je deelt naar het team gaat |
| C4 Het woord "teamkennis" | Overal "teamkennis", uit één constante. "Met teamkennis" noemt waar een nieuw project vandaan komt | "teambrein" (sluit aan bij "brein" elders), of "kennis van je team" (lang, maar gewoon) | In de laatste rondes hielden de reviewers het woord aan in hun lijst "woorden voor hetzelfde". In de eerste ronde had één reviewer "teambrein" gesuggereerd |
| C5 Mijn agent houdt twee pagina's | Eén naam, verwijzingen over en weer ("Voorkeuren en werkwijzen", "Gesprekken en bestanden"), zonder projectonderdelen. De groep "Agent (Voor jou en Taken)" heet nu "Voor jou en Taken" | Eén pagina met tabbladen (groot werk) | De reviewers vonden dat "agent" op één pagina drie dingen betekende; dat is verholpen. Open: de afzender in het gesprek heet nog "Bonzai", en in de lijst met werkwijzen op Mijn agent staat nog "Delen" terwijl Mijn agent met niemand deelt (in een gesprek en onder het invoerveld is het weg) |
| C6 Naam en e-mail niet vooraf invullen | De app vraagt ze één keer; er komt geen voorstel meer uit de instellingen van git op de computer. De deelkaart vraagt ze op de kaart zelf | Een voorstel tonen als "nog niet bewaard", of de naam van een account (dat er niet is) | Een leeg naamveld zegt nu wat er nodig is; de reviewers hadden daar geen rij meer over. Bij het terugzetten en bij een taak stuurt "Naam invullen" naar Instellingen, en terug moet de gebruiker zelf (deel 5) |
| C7 Geen knop "Laat de agent samenvoegen" na delen | De zin blijft: "Vraag de agent beide samen te voegen en deel opnieuw." Let op: bij een conflict tussen twee apparaten van Mijn agent bestaat wel een knop "Laat de agent het samenvoegen"; die hoort bij iets anders | Een knop die een gesprek met die opdracht start | Een reviewer vroeg om de knop; daarna geen rij meer. Bij een wachtwoord in een notitie bestaat de knop "Vraag de agent" wel, maar op de deelkaart nog niet (deel 5) |

Wat de reviewers tot het eind "moet" bleven noemen, en wat de regie bewust liet staan:

- **Het pad en de inhoudsopgave onder elke notitie op de deelkaart.** Reviewers vonden mapnamen als `_system` en een
  pad met een datum in de bestandsnaam geen gewone woorden. Het bleef omdat besluit C1 het pad klein onder de regel in
  gewone woorden houdt: wat de gebruiker ziet is wat er gaat, en dat is de regel waar de controles op de beveiliging
  op rusten. De plek in gewone woorden staat al in de regel erboven; de eigenaar kan beslissen het pad achter
  "Technische details" te zetten.
- **De Engelse commando's als chip naast de werkwijzen** (zoals "/capture" en "/triage"). Het bleef omdat het is wat
  de gebruiker typt. De werkwijzen zelf hebben Nederlandse namen. Of de commando's zelf een Nederlandse naam krijgen,
  beslist de UX-expert; dan wijzigen de bestanden van de werkwijzen (deel 4), niet alleen de tekstbestanden.
- **De opdracht die de app of de server namens de gebruiker in het gesprek zet, met een pad erin.** Bij "Start" bij
  een taak, "Taak aanpassen" en "Vraag de agent" bij iets als een wachtwoord verschijnt de opdracht als bericht van
  de gebruiker, soms met een pad en soms met de zin van de server. Het bleef omdat de agent die tekst nodig heeft om
  het goed te doen. Bij een wachtwoord staat in de opdracht nu geen zin van de server en geen woord "brein" meer; de
  opdracht noemt de notities met hun pad, en dat blijft. Bij een ander probleem in de notities staat de zin van de
  server er nog wel in (`attention.brain.askAgentPrompt` in `copy.ts`). De oplossing
  is een korte regel voor de gebruiker met de opdracht voor de agent eronder; die bouw is niet gedaan.

## 4. Teksten die niet in de tekstbestanden van de app staan

| Plek | Wat de gebruiker ervan ziet | Wie het kan aanpassen |
|---|---|---|
| `packages/bonzaiwork-brains/src/messages.ts` (de zinnen bij elke toestand van de teamkennis) en de zinnen in `packages/bonzaiwork-today/src/hooks.ts` en `packages/bonzaiwork-brains/src/server-hooks.ts` (veld `userMessage`) | De app kiest eerst zijn eigen zin op de foutcode (`copy/problems.ts` en `copy/server.ts`). De zin van de server staat alleen als terugval, voor een code die de app niet kent, en achter "Technische details" bij een fout in een gesprek. Die zinnen bevatten nog woorden als "SSH-sleutel", "ssh-add", "sleutelhanger", "brein", "Synchroniseren" en paden | Alleen wie code aanpast. Wil de UX-expert dat die woorden veranderen, dan kan dat in dat bestand, zonder de app te raken |
| De zinnen die de server de agent geeft (`SHARE_MESSAGES` in `messages.ts`) en de opdracht `delen` | De agent geeft ze in zijn eigen woorden door aan de gebruiker, bijvoorbeeld "bij Brein" in de instellingen van het project. Dat tabblad heet in de app "Teamkennis". Ze staan bewust niet in de tekstbestanden: de agent leest ze | Wie code aanpast; de UX-expert levert de woorden. Aanpassen van "bij Brein" naar "bij Teamkennis" is een kleine wijziging |
| De beschrijvingen van de meegeleverde werkwijzen: de kop (`description:`) van elk bestand in `packages/bonzaiwork-harness/harness/commands/`, `harness/agents/agent.md` en `harness/skills/brein-mensen/SKILL.md` | Op Mijn agent en bij Instellingen staat de beschrijving letterlijk onder de naam van de werkwijze. De demo leest ze uit dezelfde bestanden. Bekend: de beschrijving van de agent zelf begint met een halve zin ("Je agent. Weet wat ...") | Wie het bestand aanpast; één regel per werkwijze. De namen ("Vastleggen", "Ordenen") staan wel in de tekstbestanden, bij `settings.methods.names` in `copy.ts` |
| De opdrachten aan de agent die als bericht van de gebruiker in beeld komen: `startPrompt` en `cleanupPrompt` in `packages/bonzaiwork-today/src/agent.ts`, en de opdrachten `askAgentPrompt` en `changeTodoPrompt` in de tekstbestanden | "Start" bij een taak en "Opruimen" op Voor jou zetten een lang bericht in het gesprek, met de taak, het pad en uitleg voor de agent. De opdrachten van "Vraag de agent" staan wel in de tekstbestanden; bij een wachtwoord bevatten ze de zin van de server niet meer, bij een ander probleem in de notities nog wel | De opdrachten in `agent.ts`: wie code aanpast. De andere: de UX-expert, maar de agent heeft de inhoud nodig (zie deel 3) |
| De namen en opdrachten van de dagelijkse rondes van de agent (`agent.ts`): "Agent: ochtend", "Agent: tussendoor", "Agent: avond" | Ze staan in de lijst met routines; de namen worden niet vertaald. Valt onder routines (deel 6) | Wie code aanpast |
| De vaste titels van wijzigingen die de server maakt, in `packages/bonzaiwork-policy/src/team-action-titles.ts` en `packages/bonzaiwork-brains/src/sync.ts` ("Taak gedeeld", "Notitie teruggezet", "Eigen wijzigingen") | De app toont de titel van de wijziging letterlijk, behalve waar ze de soort herkent en zelf een regel maakt (`brain.history.kinds`). Titels van gesprekken en van wat de gebruiker deelde blijven letterlijk | De regels in `copy.ts` door de UX-expert; de vaste titels wie code aanpast |
| De zin van een planning, `apps/bonzaiwork/src/lib/schedule.ts` ("Elke werkdag om 09:00", "Eenmalig op ... om ...", "tussen ... en ...", "op werkdagen") | Op de pagina Routines en in het venster van een routine. Alleen "Elke ... uur" staat in de tekstbestanden (`routines.everyHours`); de rest wordt in de code uit stukken gezet. Het blijft zo, tot de routines aan de beurt komen | Wie code aanpast |
| De woorden voor tijd en duur ("zojuist", "vandaag", "morgen", "gisteren", "om", "8 s", "1 min 19 s", "2 u 5 min"). Ze staan nu in `time` in `copy.ts`; `lib/format.ts` en `features/routines/grouping.ts` halen ze daar | Overal waar een tijd staat. "5 minuten geleden" en een datum als "12 okt" maakt de browser zelf in het Nederlands; die staan niet in de tekstbestanden | De UX-expert, voor de woorden in `time`. De rest alleen wie code aanpast |
| De antwoorden van de agent in de demo (`apps/bonzaiwork/src/backend/demo/replies.ts`, onder meer "Uit je vraag:", "Uit het gesprek:") | Alleen in de demo, als antwoord van de AI. In de echte app schrijft de AI zelf | Niemand: geen tekst van de app |

## 5. Voorstellen van de reviewers die niet gedaan zijn

Dit zijn de rijen "kan" uit de drie laatste rondes die vragen om een nieuw scherm, een nieuwe actie of een andere
indeling, of waarvan ik niet kon nagaan of ze zijn gedaan. Wat de opdrachten van de regie wel laten doen (woorden en
zinnen) staat hier niet. De laatste ronde bouwde van deze lijst niets helemaal; één punt is voor een deel gedaan
(zie "Mijn agent"). Rijen met "(nagaan)" heb ik in de tekstbestanden of de code
niet kunnen terugvinden als gedaan, maar ook niet kunnen aanwijzen als bewust overgeslagen.

**Eerste start en Nieuw project**
- Toon de reden van het slot bij "Met je team" als gewone regel onder de keuze, niet alleen in een tooltip.
- Toon de knop "Opnieuw testen" pas als de tekst met https:// begint; tot dan alleen de foutregel.
- Zet bij "Teamkennis toevoegen" in Instellingen de hoofdknop uit zolang dezelfde link nog geen teamkennis bevat, met "Test eerst een andere link" ernaast, zoals in het venster Nieuw project.
- Toon in een nieuw project het bestand dat BonzaiWork zelf aanlegt niet onder "Recente bestanden" (nagaan).
- Laat in het venster na het testen van een link één melding staan in plaats van "Testen" naast het veld en "Bezig met testen..." onderaan (nagaan).

**De pagina van een project en Teamkennis**
- Maak één regel van de kop, de beschrijving en de stand van Teamkennis op Leden ("Teamkennis: ontvangt van en deelt met het team ... · Bijgewerkt ... · Teamkennis openen").
- Toon na het inrichten van een lege plek "Ingericht zojuist" in plaats van "Bijgewerkt zojuist · van je team".
- Laat op Leden de zin bij "Alleen jij" zeggen dat wat je deelt naar het team gaat, zolang het project teamkennis heeft.
- Maak van de lege toestand van Links één regel met de knop "Link toevoegen".
- Zet de uitleg onder "Andere projecten" (de projecten die dit project zonder vragen mag lezen) achter een tooltip en toon de rij als stand.
- Toon in het paneel van een bestand van het team "Van je team · alleen lezen" één keer, en voeg een weg toe om het toch te veranderen, bijvoorbeeld een knop "Wijziging voorstellen" die een gesprek met `/delen` start.
- Geef de twee uitklaprijen die allebei "Technische details" heten (in de kaart en onderaan de pagina) een eigen naam (nagaan).
- Laat de statusregel bij een fout "Actie nodig" zonder "van ..." tonen (nagaan).

**Instellingen en Mijn agent**
- Toon op de rijen van de werkwijzen geen versienummer ("Van BonzaiWork 1.1.0"); alleen "Van jou" als iets afwijkt. Zet de beschrijving in een tooltip of uitklaprij, zodat een rij uit naam en start bestaat.
- Laat in de lijst met werkwijzen op Mijn agent "Delen" weg, of zeg erbij dat ze alleen werkt in een project met
  teamkennis. Gedaan is alleen: in een gesprek op Mijn agent staat `/delen` niet meer in het `/`-menu en niet onder
  het invoerveld (`share-command.ts`). In de lijst op Mijn agent staat de werkwijze nog.
- Geef "Onthoud" een Nederlandse naam zoals de andere werkwijzen ("Onthouden voor alle projecten") en een beschrijving die niet "vastleggen" zegt.
- Toon bij "Eigen opslag" na het koppelen alleen de naam en de plek; de uitleg wie de notities ziet hoort bij het moment van koppelen.
- Zeg naast de uitgezette knop "Koppelen" waarom hij uit staat ("Plak eerst de link naar je eigen opslag").
- Noem de kaart bij een wachtwoord in een notitie van Mijn agent "Niet bewaard in je eigen opslag" in plaats van "Bijwerken is gestopt".
- Laat de afzender in het gesprek "Agent" heten in plaats van "Bonzai".
- Vervang het pictogram voor samenvoegen bij een conflict door een neutraal pictogram, en maak van "1 notitie · er is niets verloren · gesprekken werken gewoon door" een zin (nagaan).
- Laat "Vraag de agent" op de kaart weg zolang de agent al bezig is met herstellen (nagaan).

**Terugzetten**
- Laat het venster "terugzetten voor het team" uit één regel bestaan met de naam van de notitie en de wijziging, in plaats van een titel met drie zinnen eronder.
- Vraag naam en e-mail in het venster zelf als ze ontbreken, zodat de gebruiker niet naar Instellingen wordt gestuurd en daarna zelf terug moet.
- Noem in het menu bij een wijziging van één notitie het verschil tussen "Alleen <notitie> terugzetten" en "Hele wijziging ongedaan maken", of toon alleen de eerste.
- Zeg in de bevestiging bij de takenlijst welke taken terugkomen of verdwijnen (de app krijgt de oude versie nu niet van de server).
- Zet bij de melding "Teruggezet" een knop "Ongedaan maken" (nagaan).
- Laat de uitgezette keuze "terugzetten zou de notitie weghalen" in leesbare inkt staan, met erbij wat wel kan (nagaan).
- Laat de demo bij "iemand wijzigde intussen" de nieuwere wijziging in de lijst tonen, en laat "Bekijk de nieuwste versie" de notitie zelf openen (nagaan).

**Delen in een gesprek**
- Zet bij een wachtwoord in een notitie op de deelkaart de knop "Vraag de agent", zoals bij Taken en bij Mijn agent.
- Zet achter "Je eigen kopie staat in je project, bij Niet gedeeld" een knop "Openen", en zeg "in de map 'Niet gedeeld'".
- Zet na het delen een knop "Bekijken" naar de notitie bij het team.
- Zeg onder de velden voor naam en e-mail op de deelkaart dat ze ook bij Instellingen › Mijn agent bewaard worden.
- Laat "Bekijken en beslissen" bij een wachtend voorstel in Bronnen een duidelijke knop zijn, en geef "Bestand" en "Open notitie" één woord (nagaan).
- Laat in de hele weergave van de inhoudsopgave de nieuwe regel gemarkeerd (nagaan).
- Noem de knop "Beantwoorden" op de vraagkaart na `/delen` "Dit voorstellen" (nagaan).
- Zet de cursor in het veld voor de link als iemand `/delen` kiest in een project zonder teamkennis (nagaan).

**Taken en Voor jou**
- Toon "Afgevinkt vandaag · 2" één keer, onderaan als uitklaprij, niet ook rechts naast "Start hier".
- Maak "Taak toevoegen" een stille knop; de kaart "Start hier" hoort te winnen.
- Laat het datumveld bij een nieuwe taak Nederlands tonen ("dd-mm-jjjj").
- Kies of afvinken, delen en terugzetten zonder verbinding wachten (zoals delen in een gesprek) of mislukken, en zeg het in alle vier de zinnen gelijk.
- Laat bij een taak die niet gedeeld kan worden omdat er iets als een wachtwoord in staat, de regel van de taak letterlijk onder de titel staan.
- Laat het venster bij "geen teamkennis meer" alleen de titel hebben, met de knoppen "Sluiten" en "Teamkennis toevoegen" (nagaan).
- Zet bij een taak van een project zonder teamkennis in de rij zelf de knop "Teamkennis toevoegen", in neutrale inkt met een slot, zonder menupad (nagaan).
- Laat het teken ⏎ alleen op de kaart met focus staan, niet op twee kaarten tegelijk (nagaan).

## 6. Buiten dit plan

De schermen en onderdelen die fase 1 tot en met 6 niet bouwden of veranderden (AI-toegang en budget, technische
instellingen, de koppeling met mail en agenda, routines, dromen en voorkeuren, de chat buiten het delen, de projectkop,
de agent van Vandaag en twee punten over het ontwerpsysteem) staan in deel D van `werklijst.md`, D1 tot en met D9.
De rijen "kan" die niet in de besluiten of de woordenlijst zijn opgegaan staan in deel E, E1 tot en met E8; die zijn
voor een eigen ronde.

## 7. Wat de laatste gebruikerstest liet zien

Na de laatste ronde liep een tester die het plan niet kent de demo door, van de eerste start tot een teruggezette
notitie. Er ging niets naar het team zonder dat hij op "Delen" drukte, en "Niet delen" was op elke plek duidelijk
("Niet gedeeld. Er is niets naar het team gegaan."). De console bleef leeg. Dit is niet meer verwerkt:

- **De eerste vraag van `/delen`.** De tester wilde een deel van het gesprek delen en kreeg één keuze: het hele
  gesprek. Wat hij in "Zeg het in je eigen woorden" typte, werd in de demo zelf de notitie. In de echte app schrijft
  de agent de notitie; of de vraag daar wel een deel laat kiezen, is met een echte agent niet getest.
- **Een eigen taak delen vond hij niet.** De knop "Delen" staat alleen in de rij van een taak in een project met
  teamkennis. Het venster "Taak toevoegen" zegt dat niet, en kiest standaard Mijn agent, waar delen niet kan.
- **Een klik op de titel van een taak vinkt haar af.** De hele rij is het vakje. "Weer open" herstelt het.
- **Teamkennis toevoegen.** De knop blijft grijs tot de link getest is, en testen gaat met Enter. De zin zegt dat,
  maar een knop "Testen" naast het veld ontbreekt. Welke link het moet zijn, staat er alleen als voorbeeld.
- **Woorden die hij niet kende:** "werkwijzen" (de kop van het menu achter `/`), "inhoudsopgave van het team",
  "ongewijzigd" en "nog 1 ingeklapt" op de deelkaart.
- **"Alleen jij" in de kop van een gesprek blijft staan nadat er iets met het team gedeeld is.** Dat zijn twee dingen
  (besluit C3), maar het leest als een tegenspraak.
- **"Niet gedeeld" staat daarna onder "Terwijl je weg was" op Voor jou,** alsof het nieuws is.
- **Na het terugzetten van een notitie** toont het geopende bestand in de demo dezelfde tekst, en vooraf is niet te
  zien wat de oude versie zegt. De demo bewaart geen oude versies; de echte app zet wel terug.
- **Alleen in de demo:** de eerste start vraagt een toegangscode zonder te zeggen welke de demo aanneemt; een leeg
  begonnen demo heeft geen taken van het team; het datumveld volgt de taal van de browser.

## 8. Wat fase 8 erbij zette en liet liggen

Fase 8 (afronden) voegde drie plekken met tekst toe. Ze staan in `apps/bonzaiwork/src/copy/problems.ts`:

- **Een server die zich met een andere code meldt.** De kaart "Bijwerken is gestopt" op het tabblad Teamkennis en
  op de pagina van Mijn agent, en de bevestiging "Server … vertrouwen?" met twee codes: de code die de server nu
  geeft en de code die BonzaiWork kende. De gebruiker vergelijkt de eerste met wat zijn beheerder hem gaf.
- **Een melding op Voor jou als de app zijn eigen lijsten niet kon lezen** (welke teamkennis bij welk project
  hoort, de voorstellen om te delen, de voorgestelde voorkeuren): hersteld, kwijt, opzij gezet of niet bewaard.
- **Een eigen taak die niet gedeeld kan worden** zegt dat nu vóór de klik, met de reden en "Vraag de agent".

Twee rondes reviewers keken naar deze schermen. Dit stelden ze voor en is niet gedaan (afwijking G119):

- De tooltip van "Nu bijwerken" op slot zegt dat bijwerken gestopt is en verwijst naar de melding eronder; hij
  noemt de reden niet zelf.
- Een regel "Laatst bijgewerkt …" in de toestandsregel boven de kaart.
- Eén woord voor het wegleggen van een kaart op Voor jou: nu staat er "Gezien" op deze melding en een ander woord
  op de kaarten voor een afspraak en een mail.
- Een voorbeeldtekst in het veld van de toegangscode.
- De zin die na een herstart zegt dat een voorstel om te delen opnieuw openstaat, en de knop "Gesprek openen"
  daarbij.
- Bij het toevoegen van een server staat de reden twee keer: in de zin met het slot en naast de knop.
- Is de lijst van breinen verloren, dan zegt het scherm van de eerste start in twee zinnen wat er aan de hand is,
  maar niet meer dat de teamkennis bij bestaande projecten opnieuw moet worden toegevoegd.

Na het laatste stoppunt is de instelling "Uitgesloten mappen" van Mijn agent weggehaald (besluit van de eigenaar,
afwijking P52). Twee dingen in de teksten vragen daardoor aandacht (afwijking G121):

- Bij het koppelen van de eigen opslag staat nu "Alle notities van Mijn agent gaan naar deze plek; wie toegang heeft
  tot die plek, ziet ze." Dat belooft iets te veel: een paar dingen gaan nooit mee, zoals bewaarde kopieën, te
  grote notities en notities met iets wat op een wachtwoord lijkt.
- Nergens staat dat wie iets privé wil houden, het buiten Mijn agent zet.

Buiten de schermen: de AI zegt in een gesprek dat BonzaiWork niets uitvoert wat het team vraagt uit te voeren
(een script, een installatie, een download). Die zin staat in de regels voor de AI
(`packages/bonzaiwork-brains/src/personal.ts`), niet in de tekstbestanden van de app; hoe de AI het verwoordt,
ligt niet vast.
