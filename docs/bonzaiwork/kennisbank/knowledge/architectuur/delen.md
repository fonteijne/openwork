---
type: System
title: "Delen met het team"
description: "Met /delen kiest de gebruiker wat naar het team gaat, de AI stelt het voor met brein_delen, een kaart in de chat toont de volledige tekst, en pas na de klik schrijft en verstuurt de server precies dat. Drie acties in de app gaan zonder kaart, langs één ingang. Gebouwd in fase 5 en 6, met de teksten van fase 7."
tags: [breinen, delen, beveiliging, kaart]
resource: ../../../../../packages/bonzaiwork-brains
sources:
  - id: plan
    resource: ../../../to-do/delen-op-verzoek.md
    title: "Delen op verzoek: van altijd synchroniseren naar /delen"
  - id: afwijkingen
    resource: ../../../to-do/delen-op-verzoek-afwijkingen.md
    title: "Delen op verzoek: afwijkingen tijdens de bouw"
  - id: fase5
    resource: ../../../to-do/delen-op-verzoek-fase5/contract.md
    title: "Fase 5: besluiten van de regie (het contract)"
  - id: contract
    resource: ../references/frontend-contract.md
    title: "Frontend-contract"
  - id: readme
    resource: ../../../../../packages/bonzaiwork-brains/README.md
    title: "README van @bonzaiwork/brains"
  - id: secrets
    resource: ../../../../../packages/bonzaiwork-brains/src/secrets.ts
    title: "De patronen voor geheimen"
  - id: messages
    resource: ../../../../../packages/bonzaiwork-brains/src/messages.ts
    title: "De zinnen voor de AI"
  - id: fase6
    resource: ../../../to-do/delen-op-verzoek-fase6/contract.md
    title: "Fase 6: besluiten van de regie (het contract)"
  - id: action
    resource: ../../../../../packages/bonzaiwork-brains/src/team-action.ts
    title: "De ene ingang naar het team zonder kaart"
  - id: fase7
    resource: ../../../to-do/delen-op-verzoek-fase7/besluiten.md
    title: "Fase 7: besluiten van de regie"
  - id: ssh
    resource: ../../../../../packages/bonzaiwork-brains/src/ssh.ts
    title: "ssh.ts, classifyGitError"
  - id: policy
    resource: ../../../../../packages/bonzaiwork-policy/src/index.ts
    title: "@bonzaiwork/policy"
generated: {by: claude-fable-5-2, at: 2026-12-16T20:14:47.535Z}
status: draft
---
# Delen met het team

Wat een project in een chat maakt, staat in het persoonlijke brein van de gebruiker en is dus privé. Naar het team
gaat alleen wat de gebruiker daarvoor kiest: met het commando `/delen` (of `/share`, een tweede naam voor dezelfde
tekst). De AI stelt voor, de gebruiker beslist op een kaart, en de **server** doet het werk. De AI doet geen
git en kan zelf geen akkoord geven.[^plan][^afwijkingen]

In de app heet de gedeelde laag van een project **teamkennis** ([Teamkennis](../begrippen/teamkennis.md)); in code,
plannen en deze pagina blijft het de gedeelde laag, net als de map `_gedeeld/`.[^fase7]

## Hoe het gaat

1. De gebruiker typt `/delen`, eventueel met een aanwijzing ("alleen de besluiten"). Het commando hoort bij de
   BonzaiWork-onderdelen en komt uit `packages/bonzaiwork-harness` ([Breinen](breinen.md#de-bonzaiwork-onderdelen-en-eigen-skills)).
2. Heeft het project geen gedeelde laag (`_gedeeld/_system/Registry.md` ontbreekt), dan zegt de AI dat de gebruiker
   teamkennis kan toevoegen in de instellingen van het project, bij Brein, en stopt. De zinnen die de AI zo aan de
   gebruiker doorgeeft (`SHARE_MESSAGES.noLayer` en `.unreadable`) spreken van teamkennis.
3. De AI zet op een rij wat het team uit deze chat kan gebruiken en stelt één **vraag** met een optie per notitie
   of onderwerp. Wat over één persoon gaat, bedragen en interne afspraken, en namen bij een fout krijgen een eigen optie.
   De gebruiker kiest; sluit hij de vraag of kiest hij niets, dan wordt er niets gedeeld. Het commando stelt de vraag met
   de kop "Naar het team van dit project", die in `@bonzaiwork/policy` staat (`SHARE_QUESTION_HEADER`), zodat de app
   die kaart van elke andere vraag herkent.[^policy]
4. De AI schrijft per gekozen onderdeel een volledige notitie volgens de werkwijze van het brein van het team
   (`HARNESS/vault/`). Wat niet gekozen is, bestaat voor die notities niet, en de AI leest ze daarna na als een
   collega ([Wat niet gekozen is, bestaat niet](../besluiten/breinen/niet-gekozen-bestaat-niet.md)). Een notitie noemt
   de chat nooit als bron, ook niet met alleen de dag ervan; een veld dat het team eist maar waarvoor geen notitie
   bestaat, blijft leeg ([Een gedeelde notitie noemt de chat niet](../besluiten/breinen/gedeelde-notitie-noemt-chat-niet.md)).
5. De AI biedt alles in één keer aan met het hulpmiddel **`brein_delen`**: een titel van één regel en per notitie het
   pad in de gedeelde laag en de volledige tekst. Hij schrijft niets zelf in `_gedeeld/`.
6. De server controleert het voorstel en **bevriest** het in zijn eigen opslag ([Het voorstel staat bij de server](../besluiten/breinen/voorstel-staat-bij-de-server.md)).
   Elk probleem krijgt een zin voor de AI, allemaal tegelijk; wat de AI kan oplossen, lost hij op en hij biedt opnieuw aan.
7. In de chat zelf, na de beurten, verschijnt **één kaart** met alles wat er gaat: per notitie één regel in gewone woorden
   die zegt wat het is en waar het bij het team komt, het pad klein eronder en de hele
   tekst (bij een bestaande notitie het verschil met de versie van het team), de titel, waar het heen gaat, en onder
   welke naam en welk e-mailadres het wordt gedeeld ([Wat op de kaart staat, is wat er gaat](../besluiten/breinen/kaart-toont-wat-er-gaat.md), [De naam en het e-mailadres](../besluiten/breinen/naam-en-email-op-de-kaart.md)).
   De tekst op de kaart is niet te bewerken en is het enige blok per notitie ([Op de deelkaart houdt de letterlijke tekst het enige blok](../besluiten/breinen/kaart-een-regel-boven-elke-notitie.md)).
   De kaart zegt vooraf dat wat gedeeld is niet terug te halen is, en wat wel kan ([Wat gedeeld is, haal je niet terug](../besluiten/breinen/gedeeld-haal-je-niet-terug.md)).
   De app haalt de voorstellen op zodra de aanroep van `brein_delen` klaar is,
   zodat de kaart er staat als de AI zegt dat hij klaarstaat. Hoe de kaart in de app staat: [De BonzaiWork-app](ui-app.md#delen-in-de-chat).
8. De gebruiker klikt **Delen** of **Niet delen**. "Delen" werkt pas als geen notitie meer ingeklapt is
   ([Delen pas als alles gezien is](../besluiten/breinen/delen-pas-na-alles-gezien.md)). De klik gaat met het token van
   de host naar de server ([Alleen de gebruiker geeft akkoord](../besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md)).
9. Pas dan schrijft de server precies die inhoud in de kopie van het team, legt die vast onder de titel van de kaart
   en verstuurt naar de hoofdbranch van het team. De AI meldt na het aanbieden in één zin dat de kaart klaarstaat; hij
   zegt nooit dat er iets gedeeld is.[^plan][^afwijkingen]

Een nieuw voorstel in dezelfde chat vervangt het open voorstel; het oude id bestaat dan niet meer. Wordt er uit de chat
al iets gedeeld of wacht er iets op verbinding, dan weigert `brein_delen` een nieuw voorstel tot dat klaar is.

## Wat de server doet bij het akkoord

De server leest niets meer van de AI of van schijf: hij werkt met wat bevroren is.

- Hij werkt de kopie van het team bij en gaat alleen verder als die schoon is.
- Hij controleert elke notitie opnieuw: de regel voor paden en inhoud, de grenzen en geheimen
  ([De regel voor paden en inhoud](../besluiten/breinen/regel-voor-paden-en-inhoud.md)).
- Heeft een collega een van de notities sinds het voorstel gewijzigd, dan gaat er niets heen
  ([Alles of niets bij een conflict](../besluiten/breinen/alles-of-niets-bij-conflict.md)). Staat een notitie al precies
  zo bij het team, dan is er voor die notitie niets te schrijven; is er voor geen enkele notitie iets te schrijven, dan
  is de uitkomst "gedeeld".
- Hij schrijft de notities en legt precies die paden vast; daarna controleert hij dat wat is vastgelegd gelijk is aan
  wat op de kaart stond. Is dat niet zo, dan stopt hij.
- Hij verstuurt naar de hoofdbranch van het team, nooit met geweld. Was een collega net eerder, dan werkt hij bij en
  probeert hij het opnieuw, hoogstens drie keer. Ook twee pushes tegelijk gelden als "iemand was eerst": komen ze
  op hetzelfde moment bij de server, dan kan die de branch voor de tweede niet meer verzetten en meldt git dat als "remote
  rejected" met "failed to update ref" of "cannot lock ref", ook als een server die reden tussen haakjes zet. Dat telt
  als `rejected`; de server leest dan opnieuw en past de actie opnieuw toe, en zonder die herkenning was de uitkomst meteen
  mislukt (`classifyGitError` in `ssh.ts`). Een andere weigering van de server blijft wat ze is.[^ssh]
- Mislukt het, dan staat de kopie van het team weer op de stand van het team en staat de eigen versie van de
  gebruiker in `Niet gedeeld/<stempel>/` in zijn werkmap ([Na een mislukte verzending](../besluiten/breinen/na-mislukt-delen-eigen-versie-bewaard.md)).
- Is de gedeelde laag wel geregistreerd maar even niet actief (de werkmap ontbreekt even in de lijst, of de laag start
  nog), dan **wacht** het voorstel, zoals zonder verbinding, en gaat het zodra de laag terug is en bijgewerkt. Alleen
  een laag die echt is losgekoppeld, geeft `layer_gone`.[^readme]

Wat naar het team gaat heet naar de titel op de kaart, met de zin "Gedeeld via BonzaiWork". Er komt geen kenmerk
van de chat in de geschiedenis van het team. Wel staan daar, zoals altijd bij git, de naam en het e-mailadres van wie
op "Delen" klikte en de tijdzone van zijn computer.[^afwijkingen]

## Paden die het team al heeft

Een **nieuw** pad volgt de strenge regel voor namen: elk deel moet op elk systeem kunnen (de regel voor mapnamen van
projecten), en het pad is hoogstens 200 bytes. Een pad dat **precies zo** in de stand van het team staat, mag bijgewerkt
worden zonder die regel en die lengte, bijvoorbeeld met een lange naam of een dubbele spatie: anders kan zo'n notitie
van het team nooit bijgewerkt worden. Zo'n pad wordt ook niet op geheimen gescand: de naam staat al in de
geschiedenis van het team. Wat een collega als instructie of werkwijze zou volgen, verborgen namen en onzichtbare
tekens blijven ook dan geweigerd.[^afwijkingen]

Twee gevallen weigert de server per notitie, met een zin waar de AI iets mee kan (een ander pad kiezen):

- **Een notitie van het team die geen geldige UTF-8 is**, kan niet aangevuld of vervangen worden (`not_text`). Als tekst
  gelezen zou ze andere bytes krijgen: de kaart zou met een andere tekst vergelijken, en wat gaat zou de bytes van het
  team vervangen. De server controleert dat de tekst precies het object van het team is.
- **Een pad onder een map die in de kopie van het team een snelkoppeling is** (daar buiten BonzaiWork om gemaakt), staat
  in de weg (`in_the_way`). De andere notities van het voorstel houden hun eigen uitslag.[^afwijkingen][^readme]

## Onzichtbare tekens

De kaart moet tonen wat er gaat. Daarom weigert de server in een pad, een titel en de tekst van een notitie elk teken
dat niets toont of de tekst anders toont dan hij is (`HIDDEN_CHARACTER` in `trust.ts`): stuurtekens en opmaaktekens
(ook die de leesrichting omdraaien), tekens zonder breedte, variatietekens en alles wat Unicode als "toont niets"
kent, en een paar tekens die leeg ogen, zoals het lege brailleteken. Mag wel: een variatieteken direct na een emoji of
in een cijfer-emoji, en in de tekst van een notitie de lijm tussen twee emoji. In een pad weigert de server ook een
combinerend teken dat niets zichtbaar toevoegt (aan het begin van een deel, na een spatie of dubbel).[^afwijkingen]

Staat zo'n teken in een regel die precies zo in de notitie van het team staat, dan is het probleem
**`hidden_characters`**: het teken is van het team, en de zin zegt welke regel het is en dat een collega het daar moet
weghalen. Bij het voorstel krijgt de AI die zin; komt het pas bij het akkoord aan het licht (een aanvulling op een
notitie die een collega intussen wijzigde), dan is het de uitkomst van het voorstel.[^afwijkingen]

De grenzen van deze regel:

- Hij weigert ook gewone tekst: variatietekens bij Chinese en Japanse tekens en het lege brailleteken. Een notitie
  met zo'n teken kan niet gedeeld worden, en een notitie van het team met zo'n teken niet aangevuld.
- Tekens die op een ander teken lijken (een Cyrillische А voor een Latijnse A) worden niet geweigerd. Een pad kan er
  zo uitzien als een bestaande map; de gebruiker ziet het verschil op de kaart niet.[^afwijkingen]

## Witruimte die de kaart niet toont

In de regels die een voorstel toevoegt of wijzigt, weigert de server witruimte die op de kaart niet van een gewone
spatie of van niets te onderscheiden is: een spatie of tab aan het eind van een regel, en elke spatie uit `\p{Zs}` die
geen gewone spatie is (een harde spatie, de smalle en brede spaties). Een regel die het team precies zo al heeft, telt
niet: daar gaat niets nieuws mee, en anders is een bestaande notitie met een harde spatie niet meer aan te vullen. De
titel krijgt dezelfde regel, en daarin ook geen twee spaties achter elkaar (de kaart toont ze als één). De AI krijgt
een zin die zegt wat hij moet weghalen, en biedt opnieuw aan.[^afwijkingen]

- **De prijs:** twee spaties aan het eind van een regel, in Markdown een harde regelovergang, en een regel met alleen
  witruimte kunnen niet gedeeld worden.
- **Wat een bekende grens blijft:** tabs en dubbele spaties midden in een regel (op de kaart staat een tab gelijk aan
  spaties tot de volgende tabstop), een regel van het team met bijzondere witruimte die elders in de notitie terugkomt,
  en de tekens die elk één bit dragen: een variatieteken na een emoji of de lijm tussen twee emoji die niets aan het
  beeld veranderen, en een combinerend teken na een letter dat een lettertype niet toont. Woordkeus kan altijd iets
  coderen.[^afwijkingen]

## Geheimen

De server scant de tekst van elke notitie, de titel en elk nieuw pad op wachtwoorden en sleutels, met dezelfde
patronen als het vastleggen van een brein (`secrets.ts`), ook op de tekst zonder wat niets toont. De zin voor de AI
noemt bij een sleutel in de tekst de regel; bij een sleutel in een pad noemt hij welke notitie het is ("de derde
notitie"), nooit het pad zelf, want dat zou de sleutel herhalen.[^readme][^messages]

- Een sleutel met een vast voorvoegsel dat geen woord heeft (GitHub, GitLab, Slack), wordt ook gezien met een letter
  ervoor of een `_` erachter.
- Een AWS-sleutel telt niet midden in een reeks hoofdletters en cijfers, en een Google-sleutel niet midden in base64
  (direct na een letter, cijfer of `+`); een `/` ervoor mag, want zo eindigt ook een map in een pad. Een Stripe-sleutel
  telt niet direct na een letter of cijfer.[^secrets]
- **Grens:** een sleutel die met `sk-` begint, wordt niet gezien als er een letter direct voor staat; zonder die
  woordgrens zouden gewone namen geweigerd worden (`task-…`). De sleutel staat dan wel zichtbaar op de kaart. Ook een
  token dat met `eyJ` begint, houdt de woordgrens.[^afwijkingen][^secrets]

## Grenzen

| Wat | Grens |
|---|---|
| Notities per voorstel | 20 |
| Grootte van één notitie | 256 KiB |
| Samen | 1 MiB |
| Titel | één regel, hoogstens 100 tekens |
| Een nieuw pad | 200 bytes |
| Eén verzoek aan het hulpmiddel | 2 MiB; daarboven leest de server het niet en krijgt de AI een zin |

Dat is strenger dan het gewone synchroniseren (10 MB): de gebruiker moet kunnen lezen wat er gaat. De grenzen staan
op één plek, `SHARE_LIMITS` in `share.ts`.[^afwijkingen][^fase5]

## Uitkomsten en bewaren

Een voorstel heeft de toestanden open, bezig, wachtend, gedeeld, conflict, mislukt en afgewezen.

- **Wachtend:** er was geen verbinding, of de gedeelde laag is er even niet (bijvoorbeeld omdat de werkmap ontbreekt).
  Het voorstel zegt waarop het wacht, in `waitingFor`: `connection` of `layer`, en de app kiest daar haar zin bij. Het
  gaat vanzelf mee zodra de gedeelde laag weer online bijgewerkt is, onder de naam van wie klikte. Tot dan kan de
  gebruiker het terugnemen ("Niet meer delen").
- **Conflict of mislukt:** niets is gedeeld; de regel in de chat zegt waarom en waar de eigen versie staat.
- **Afgewezen:** het voorstel en zijn inhoud gaan meteen weg. Elk ander voorstel gaat 24 uur na de uitkomst weg, op
  twee na: wat nog onderweg is, en wat niet gedeeld kon worden en ook niet in de werkmap bewaard kon worden (dan is de
  opslag van de server de enige kopie).
- **Goedgekeurd:** een voorstel onthoudt in `shares.json` dat de gebruiker op "Delen" klikte. Verlaat zo'n voorstel de
  lijst zonder dat het gedeeld is (het verloopt, een nieuw voorstel van de chat vervangt het, de laag gaat weg, of het
  haalt bij de start de controle niet meer), dan komt zijn versie eerst in `Niet gedeeld/` en eindigt het als mislukt,
  met een regel in de chat. Verliep het of verving een nieuw voorstel het nadat de gebruiker vóór een herstart had geklikt,
  dan is de uitkomst `restarted` in plaats van `unknown`, en zegt de app dat BonzaiWork werd herstart voordat het voorstel
  kon gaan. Zonder akkoord valt het weg zonder kopie
  ([Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie](../besluiten/breinen/goedgekeurd-nooit-zonder-kopie.md)).
- **Na een herstart van de server** staat alles wat onderweg was (bezig of wachtend) weer open, met een nieuwe
  tijd, en de kaart vraagt opnieuw om akkoord. De server verstuurt alleen op een klik die hij in dezelfde looptijd zag,
  en hij gaat bij de start niet na of een eerdere verzending aankwam. Klikt de gebruiker opnieuw en staat de inhoud al
  bij het team, dan is de uitkomst "gedeeld" ([Na een herstart staat alles weer open](../besluiten/breinen/na-herstart-weer-open.md)).
- "Voor jou" toont open voorstellen, en een conflict of fout die pas na het wachten kwam.

- **Een harde stop midden in het versturen** laat de commit van het voorstel in de kopie van het team staan. Bij de
  eerste keer bijwerken na de herstart gaat de kopie terug naar de stand van het team en komt die tekst in `_bewaard/`,
  alsof iemand buiten BonzaiWork om iets wijzigde; het voorstel staat weer open. Er gaat niets verloren, maar de
  gebruiker kan twee kopieën van dezelfde tekst krijgen.[^readme]

De opslag is `shares.json` in de map van de app. Wat daar bij de start in staat en nog kan gaan, gaat opnieuw door
dezelfde controles als bij het voorstel, en de tekst van het team die de kaart toont (`previous`) moet de inhoud zijn
van het object waarop het voortbouwt (`base`); anders toont de kaart een andere vergelijking dan wat er gebeurt. Een
onleesbaar `shares.json`, of een met een voorstel dat deze versie niet kan lezen, gaat opzij en wordt niet
overschreven ([Server-hooks](server-hooks.md#de-bestanden-van-de-server)). De routes en velden staan in [Server-hooks](server-hooks.md#delen-met-het-team)
en in het [frontend-contract](../references/frontend-contract.md). De server geeft voor een uitkomst geen zin: de app kiest
haar zin per code, uit `copy.ts` en `copy/`, en de definitieve zinnen zijn van de UX-expert.[^contract][^afwijkingen]

## Welke chat en welk project

De server weet uit welke chat een aanroep van `brein_delen` komt doordat de engine dat bij elke aanroep meestuurt;
de AI geeft het niet zelf op ([Server-hooks](server-hooks.md#delen-met-het-team)). Engine v2 doet dat; engine v1 niet,
dus daar kan niet gedeeld worden ([Delen kan niet op engine v1](../besluiten/breinen/delen-niet-op-engine-v1.md)). Het
doel is altijd de gedeelde laag van het project van die chat.[^afwijkingen]

## Kopieën in de werkmap

BonzaiWork bewaart op twee plekken in de werkmap van een project een kopie, en zet daar nooit iets overheen:

- `Niet gedeeld/<stempel>/<pad>`: de eigen versie van een voorstel dat niet gedeeld is (conflict of fout).
- `_bewaard/<stempel>/<pad>`: wat buiten BonzaiWork om in de kopie van het team gewijzigd was, vóór het bijwerken
  ([Het projectmodel](projectmodel.md#de-gedeelde-laag)).

Beide mappen krijgen dezelfde namen (`keptPaths` in `trust.ts`), allemaal bepaald voordat er iets geschreven wordt:

- Een kopie van `AGENTS.md`, `CLAUDE.md` of `CONTEXT.md` heet `X (bewaard).md`, bijvoorbeeld `AGENTS (bewaard).md`.
  Beide engines laden een `AGENTS.md` in `_bewaard/<stempel>/` als instructies zodra de AI daar leest; met een andere
  naam blijft het tekst.
- Is een naam in de kopie al bezet, door een bestand of een map, ook als alleen hoofdletters verschillen, dan krijgt
  hij een nummer: `AGENTS (bewaard 2).md`. Ook dat is nooit een naam die een engine laadt. Namen die blijven zoals ze
  zijn, gaan voor, zodat alleen een nieuwe naam een nummer krijgt.
- Een kopie wordt **heel geschreven of niet**: lukt één bestand niet, dan gaat de map met wat er al in stond weer weg.
- In `Niet gedeeld` blijft een notitie met een deel dat met een punt begint weg (een voorstel kan zo'n pad niet hebben;
  de server logt het).[^readme]

Vandaag slaat `_bewaard` en `Niet gedeeld` over (zonder op hoofdletters te letten), zodat de taken uit zo'n kopie
van `taken.md` niet dubbel verschijnen.[^afwijkingen]

## De lektoets

Of `/delen` niets meeneemt wat de gebruiker niet koos, toetst de bouw met een eigen proef: [De lektoets](lektoets.md).

## De bekende grens

Het token van de desktop-app staat in een bestand dat elk programma van dezelfde gebruiker kan lezen. Een AI die de
shell gebruikt, kan daarmee zelf akkoord geven op een voorstel, of buiten BonzaiWork om naar het team versturen.
De kaart beschermt tegen de hulpmiddelen van de AI en tegen tekst van het team die de AI iets laat aanbieden,
niet tegen een AI die de shell misbruikt. Dat is niet opgelost; de regels van de engine zijn hier een vangrail, geen
slot ([Server-hooks](server-hooks.md)). De hele map van de app is dicht voor de schrijfhulpmiddelen van de AI, zodat
het voorstel en de kopie van het team daar niet via die weg te wijzigen zijn.[^afwijkingen]

## Acties zonder kaart

Drie handelingen in de app gaan zonder deelkaart naar de gedeelde laag van een project:[^fase6][^action]

| Actie | Waar | Wat de server stuurt | Titel |
|---|---|---|---|
| Een taak van het team afvinken of weer openzetten | Taken, Voor jou | de tekst van het team met alleen dat vakje anders | "Taak afgevinkt", "Taak weer open" |
| Een eigen taak delen | Taken, Voor jou | `taken.md` van het team met de regel erbij | "Taak gedeeld" |
| Een notitie terugzetten | tabblad Brein, gedeelde geschiedenis | de versie van vóór de gekozen wijziging | "Notitie teruggezet" |

Hoe het afvinken en delen in de app gaat, staat in [Persoonlijke agent](persoonlijke-agent.md#taken-op-twee-lagen);
het terugzetten in [Het projectmodel](projectmodel.md#geschiedenis-en-updates).

**De ene ingang.** Alle drie lopen langs `shareToTeam` (`team-action.ts`). De aanroeper noemt alleen de soort actie,
het pad en `apply`: servercode die de nieuwe tekst maakt uit de tekst van het team, uit de eigen `taken.md` of uit de
geschiedenis van het team. Er gaat **nooit tekst uit het verzoek** naar het team; het verzoek noemt alleen een taak,
of een pad met een versie. De titel van de wijziging staat vast per soort actie (`TEAM_ACTION_TITLES` in
`@bonzaiwork/policy`, ook voor de demo), met de zin "Gedeeld via BonzaiWork"; nooit de tekst van de taak of de
notitie.[^fase6][^action]

**De volgorde.** Eerst alleen-lezen, dan de auteur: zonder ingestelde naam en e-mailadres gaat er niets
(`author_missing`); dan de laag, en bijwerken. Daarna hooguit drie keer: wat het team op het pad heeft, de padregel,
`apply` op de tekst van het team, de regels van het delen op wat geschreven zou worden, en versturen met precies die
ene notitie.[^action]

- **Een collega ertussen.** De actie stuurt het bestand als gewone wijziging en voegt nooit samen. Wijzigde het team het
  bestand intussen, dan leest de server opnieuw en past hij `apply` opnieuw toe; na drie keer is de uitkomst "veranderd".
  Geeft `apply` niets terug (de regel is weg, of staat al zo), dan ook. Zo komt een regel nooit dubbel in het bestand
  ([Een actie zonder kaart wacht niet](../besluiten/breinen/actie-zonder-kaart-wacht-niet.md)).[^action]
- **Geen verbinding.** De actie mislukt met een zin en de kloon staat weer op de stand van het team. Er komt niets in de
  lijst van deelvoorstellen en niets in `Niet gedeeld/`; de uitkomst is het antwoord van de route. Is de verzending
  toch aangekomen, dan ziet de gebruiker dat na het volgende bijwerken.[^action][^afwijkingen]
- **Welke regels gelden.** De padregel geldt zonder uitzondering: een vakje in `_system/…` (behalve de index), in
  `harness/…` of in een instructiebestand kan niet afgevinkt worden (`refused_path`). De regels voor de inhoud
  (onzichtbare tekens, witruimte, geheimen, code voor Obsidian) toetsen bij afvinken en delen **alleen wat de actie
  toevoegt of wijzigt**; een regel waarvan alleen het vakje verandert, is een regel van het team. Bij terugzetten
  gelden ze voor **de hele oude versie**, behalve witruimte aan het eind van een regel: die tekst had het team zelf
  zo (`CheckedNote.scope` in `share.ts`).[^action]

De routes antwoorden met dezelfde foutcodes, uit één tabel (`teamActionError` in `@bonzaiwork/policy`; `shareFailure` in de taken gebruikt hem): `409` met de code van
de route als de taak of notitie veranderd is, `503 offline`, `409 author_missing` en `no_layer`, `403 read_only` en
`no_access`, `409 refused_secret`, `refused_hidden_characters`, `refused_too_large`, `refused_path`, `refused_content`
of `refused`, en `502 share_failed`. Ze vragen dezelfde sleutel als het akkoord op een deelvoorstel: het token van de
host ([Server-hooks](server-hooks.md#acties-zonder-kaart)).[^action]

## Wat nog niet gebouwd is

- De definitieve tekst van het commando en van de zinnen op de kaart: fase 7 bouwde ze met werkbesluiten; de UX-expert bepaalt de
  definitieve woorden ([Eén woord per zaak in de app](../besluiten/functies/woorden-in-de-app.md)).

## Code

`packages/bonzaiwork-brains`: `share.ts` (het contract, de grenzen en de regels), `sharing.ts` (opslag en stappen van
een voorstel), `sync.ts` (`teamBase` en `sendToTeam`: lezen, schrijven en versturen), `trust.ts` (de onzichtbare tekens
en de namen van bewaarde kopieën, `keptPaths`), `plain-fs.ts` (een kopie heel of niet schrijven, de bestanden van de
server lezen), `secrets.ts` (de patronen voor geheimen), `mcp.ts` (het hulpmiddel), `server-hooks.ts` (de routes) en
`messages.ts` (de zinnen voor de AI), `team-action.ts` (de acties zonder kaart) en `team-history.ts` (de geschiedenissen
en het terugzetten). `packages/bonzaiwork-policy`: `team-action.ts` (de soorten, de uitkomsten en `teamActionError`) en `team-action-titles.ts`. `packages/bonzaiwork-harness`: `harness/commands/delen.md`; `/share` is een tweede naam in het manifest,
zonder eigen bestand. De app: `apps/bonzaiwork/src/features/brain/` (`share-card.tsx`, `share-model.ts`,
`share-declined.ts`, `cards.tsx`) en in `apps/bonzaiwork/src/features/chat/` het meteen ophalen na `brein_delen`
(`chat-view.tsx`, `sharesOffered` in `session-model.ts`).

## Besluiten

- [Het voorstel staat bij de server, niet in de werkmap](../besluiten/breinen/voorstel-staat-bij-de-server.md)
- [Wat op de kaart staat, is wat er gaat](../besluiten/breinen/kaart-toont-wat-er-gaat.md)
- [Delen pas als alles op de kaart gezien is](../besluiten/breinen/delen-pas-na-alles-gezien.md)
- [De deelkaart staat in de chat zelf, zonder sneltoetsen](../besluiten/breinen/deelkaart-in-de-chat.md)
- [De naam en het e-mailadres staan op de kaart](../besluiten/breinen/naam-en-email-op-de-kaart.md)
- [Alleen de gebruiker geeft akkoord, met het token van de host](../besluiten/breinen/alleen-de-gebruiker-geeft-akkoord.md)
- [Alles of niets bij een conflict](../besluiten/breinen/alles-of-niets-bij-conflict.md)
- [De regel voor paden en inhoud](../besluiten/breinen/regel-voor-paden-en-inhoud.md)
- [Een gedeelde notitie noemt de chat niet](../besluiten/breinen/gedeelde-notitie-noemt-chat-niet.md)
- [Wat niet gekozen is, bestaat niet](../besluiten/breinen/niet-gekozen-bestaat-niet.md)
- [Na een mislukte verzending staat de eigen versie in Niet gedeeld](../besluiten/breinen/na-mislukt-delen-eigen-versie-bewaard.md)
- [Na een herstart staat alles wat onderweg was weer open](../besluiten/breinen/na-herstart-weer-open.md)
- [Wat de gebruiker goedkeurde, verlaat de lijst nooit zonder kopie](../besluiten/breinen/goedgekeurd-nooit-zonder-kopie.md)
- [Delen kan niet op engine v1](../besluiten/breinen/delen-niet-op-engine-v1.md)
- [Een actie zonder kaart wacht niet op verbinding en voegt nooit samen](../besluiten/breinen/actie-zonder-kaart-wacht-niet.md)
- [De AI deelt niets zonder kaart](../besluiten/breinen/ai-deelt-niets-zonder-kaart.md)
- [Een eigen taak delen toont eerst de hele regel](../besluiten/breinen/eigen-taak-delen-met-voorvertoning.md)
- [De vijf seconden bij een taak van het team lopen in de app](../besluiten/breinen/vijf-seconden-in-de-app.md)
- [Terugzetten in de gedeelde laag gaat alleen per notitie](../besluiten/breinen/terugzetten-per-notitie.md)

Zie ook [Het projectmodel](projectmodel.md) en [Breinen](breinen.md).

[^plan]: Plan delen op verzoek, §2 en §3.
[^afwijkingen]: Afwijkingen, P22 tot en met P36, B26 tot en met B28, G62 tot en met G67, G70, G71, G74, G77 tot en met G79 en G81 (fase 5), P40 en G91 (fase 6).
[^fase7]: Fase 7, besluiten van de regie, C4.
[^policy]: `packages/bonzaiwork-policy/src/index.ts`, `SHARE_QUESTION_HEADER`.
[^ssh]: `packages/bonzaiwork-brains/src/ssh.ts`, `classifyGitError`, en de test `test/ssh.test.ts`.
[^readme]: README van `@bonzaiwork/brains`, de alinea "Delen" en zijn punten; afwijkingen G81.
[^secrets]: `secrets.ts`, `SECRET_CONTENT`.
[^messages]: `messages.ts`, `SHARE_MESSAGES.pathSecret`.
[^fase5]: Contract van fase 5, R3.
[^contract]: Frontend-contract, de routes voor deelvoorstellen.
[^fase6]: Contract van fase 6, de vaste eis, T2, T5, T6, T7, H3, A1 en A2.
[^action]: `team-action.ts`: `shareToTeam` en `teamActionError`; `CheckedNote.scope` in `share.ts`; `TEAM_ACTION_TITLES` in `packages/bonzaiwork-policy/src/team-action-titles.ts`; `TeamAction`, `TeamActionKind` en `teamActionError` in `packages/bonzaiwork-policy/src/team-action.ts`.
