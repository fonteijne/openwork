# Fase 7: werklijst uit vijf rapporten en de opgespaarde punten

Stand van de code: `96b6d14bb`. De rapporten zijn gemaakt op `93d153702`; de regels die ik nakeek, staan op
beide gelijk. Paden zijn relatief aan de root van de repo; `app/` staat voor `apps/bonzaiwork/src/`.

**Herkomst.** `ra:31` is regel 31 van `review-a.md`, `rb:`, `rc:` en `rd:` hetzelfde voor de andere drie
rapporten, `gt:21` is regel 21 van `gebruikerstest.md`. `P16`, `G57` enzovoort zijn rijen uit
`docs/bonzaiwork/to-do/delen-op-verzoek-afwijkingen.md`. Een nummer tussen haakjes zonder letters, zoals (143),
is een beeld uit `fase7-schermen/`.

**Demoprojecten.** `p-service` (met gedeelde laag), `p-offertes` (met laag), `p-werkplek` (zonder laag),
`p-mijn-brein` (Mijn agent). Namen van personen en bedrijven uit de demo noem ik niet.

**Wat vastligt** en dus nergens hieronder wordt teruggedraaid: de deelkaart en de bevestiging bij het
delen van een eigen taak tonen de tekst letterlijk en volledig (P30, P33, P39); "Delen" pas als alles is
uitgeklapt; geen sneltoetsen op de kaart; niets naar het team zonder handeling; de AI doet geen git; geen
schakelaar; de definitieve teksten zijn van de UX-expert (plan §9a P). `/delen` en `/share` zijn één
commando met twee namen (plan §3, P37).

---

## A. Fouten en tegenspraken (moet, deze fase, door de bouwer)

Werk: K = klein (uren), M = middel (een dag), G = groot (meer dagen).

### A-1. Eerste start, Nieuw project, teamkennis toevoegen

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A1 | Na een mislukt ophalen is het project al gemaakt, maar het venster heet nog "Maak een project aan", de knop nog "Project maken en brein ophalen", de keuze Leeg/Van je team ligt vast, en "Annuleren" sluit zonder te zeggen dat het project blijft staan (25–28). De zin "Het project is al gemaakt. Hier wijzig je alleen de link nog…" legt het formulier uit; de andere velden staan grijs | Na de eerste poging: titel "Teamkennis ophalen voor <naam>" (woord uit C4), hoofdknop "Opnieuw ophalen", "Annuleren" wordt "Sluiten", één regel met de stand: "<naam> staat klaar, zonder teamkennis. Je kunt hem later toevoegen." De vaste velden als gewone tekst, de uitlegzin weg | `app/features/projects/new-project-dialog.tsx`; `app/copy.ts:460`, `:466`, `:1184` | ra:44, ra:45, ra:49, G45 (3) | M |
| A2 | Boven de rode foutregel blijft het groene "Verbinding werkt" staan (25–28, 74, 77, 81, 85) | Zodra het ophalen mislukt: de verbindingsregel weg, of "Verbinding werkte om <tijd>" | `app/features/brain/link-field.tsx` | ra:48 | K |
| A3 | "Op deze plek staat geen teambrein" eindigt met "Probeer het opnieuw"; met dezelfde link kan dat niet (25, 74) | Bij deze oorzaak geen "Probeer het opnieuw", maar "Kies een andere link" (zin per code, zie B1.4) | `app/copy.ts:1184`, `:1186` | ra:47 | K |
| A4 | Bij een lege plek (er valt niets op te halen) heet de knop "Project maken en brein ophalen" / "Gedeelde laag toevoegen", tijdens het werk "Ophalen", daarna "Gedeelde laag toegevoegd" (29, 69–71) | Bij een lege plek: knop "… inrichten", bezig "Inrichten…", melding "… ingericht". De link-test weet al dat de plek leeg is | `app/copy.ts:466`, `:1173`, `:1182`; `link-field.tsx` | ra:50 | K |
| A5 | Eén actie, veel namen. Project maken: "Begin" (eerste start), "Nieuw project", "Maak een project aan", "Project aanmaken", "Project maken en brein ophalen". Teamkennis toevoegen: "Gedeelde laag toevoegen" → bezig "Ophalen" → "Gedeelde laag toegevoegd"; op Leden "Haal brein van je team op" en "Delen als brein" (elk met titel én beschrijving) (01, 11, 15, 18, 19, 44, 55, 60, 66–90) | Per stroom één werkwoord dat in knop, bezig-tekst en melding terugkomt (C2): "Project maken" / "Project maken…" / "Project gemaakt"; "<teamkennis> toevoegen" / "Toevoegen…" / "<teamkennis> toegevoegd", op Leden dezelfde knop, zonder beschrijving (P2). Woorden uit B2 (W1, W15) | `app/copy.ts:390`, `:466`, `:1173`, `:1180–1182`; `app/copy/global.ts:77`, `:95–96`; `app/copy/project.ts:133–137` | ra:15, ra:28, ra:32, ra:52, ra:53, rb:33, rb:37 | M |
| A6 | De keuze "Leeg project / Van je team" staat onder "Meer opties", onder het optionele veld voor de sleutel (13) | Zichtbaar in het venster, boven de link (beslist 15 december, G31) | `new-project-dialog.tsx` | G31, ra:30 | K |
| A7 | "Gedeelde laag toevoegen" staat grijs zonder reden: tijdens de verbindingstest, en zolang een slechte link nog niet getest is (de foutzin komt pas na Enter) (gt: 84, 85; beelden 87–90) | Naast de uitgezette knop de reden in woorden ("Test eerst de link", "Bezig met testen…", of de foutzin), of de knop aan laten en bij een klik testen | `link-field.tsx`; de groep op Instellingen › Brein | gt:11, gt:28, ra:54 | K |
| A8 | Direct na ophalen of inrichten staat "Bijgewerkt 2 minuten geleden" (19, 30, 68); de demo zet de laatste bijwerking vast op nu − 2 min. Na een eigen deling verandert "Bijgewerkt … geleden" niet (gt:18) | De demo zet `lastSyncAt` op het moment van ophalen en van delen | `app/backend/demo/brains.ts:157` | ra:33, gt:18 | K |
| A9 | In een net gemaakt project staat "Eigen wijzigingen · Jij · zojuist · zelf aangepast" (19, 26–30). Die rij maakt de server bij het aanmaken van de werkmap (de hub); "zelf aangepast" zet de app erbij omdat er geen chat bij hoort | De vastlegging bij het maken krijgt een eigen soort ("Project gemaakt"), en "zelf aangepast" alleen bij een echte handmatige wijziging (zie ook B1.5) | `packages/bonzaiwork-brains/src/project-folder.ts` (titel van de vastlegging); `app/backend/demo/brains.ts:243`, `:711`; `app/features/brain/history.tsx:60`; `app/copy.ts:1271` | ra:34 | K |
| A10 | Systeembestanden staan als notities in de geschiedenis: "Registry en AGENTS" (30, 71), "AGENTS en USER" (113, 122). Het commentaar in `history.tsx` zegt dat gemaakte bestanden worden weggelaten; `entryNotes` filtert alleen op `.md` | `entryNotes` laat `_system/`, `AGENTS.md`, `USER.md`, `SOUL.md`, `HARNESS/` en `_meta/` weg; een rij zonder notities toont geen lijst | `app/features/brain/model.ts:93–95`; `history.tsx` | ra:51, rb:64, rc:15 | K |
| A11 | Geen toegang en een vergrendelde sleutel staan in rood met een rode rand om het veld (21, 22, 87, 88). Het zijn blokkades, geen fouten | Neutrale inkt met slot en wie het oplost ("je beheerder"); rood alleen voor een fout (C5). Zin per code: B1.3 | `link-field.tsx:70`; `app/components/ui/field.tsx` | ra:39, ra:40 | K |
| A12 | Een onbekende server: "Eerste keer bij …", "Vraag je beheerder of deze vingerafdruk klopt.", de ruwe code en de knop "Vingerafdruk klopt" (23, 90). Er staat niet wat de knop doet of wat het risico is | Eén regel: "BonzaiWork kent de server <host> nog niet. Vertrouw hem alleen als je beheerder zegt dat het de goede is." Knop "Server vertrouwen". De code onder "Technische details" (P9, P3) | `app/copy.ts:1170–1172`; `link-field.tsx:138–154` | ra:42 | K |
| A13 | Sluit de gebruiker "Nieuw project" tijdens het ophalen, dan verschijnt de laag pas na hooguit tien seconden op het tabblad | Na afloop van de job de lijst van breinen meteen opnieuw ophalen | `app/features/brain/use-add-shared.ts` | G34 | K |
| A14 | Een lege repository die het versturen weigert, geeft bij het inrichten een zin over "je wijzigingen" | Eigen zin: "De plek van je team laat BonzaiWork niet schrijven; vraag je beheerder om schrijfrechten." | `packages/bonzaiwork-brains/src/messages.ts`; app per code (B1.3) | G45 (4) | K |

### A-2. Projectpagina, bestanden, instellingen van een project

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A15 | Onder bestanden staan mapnamen en interne bestanden: "Index · _system · Markdown", "30 Resources", "faq", "Concepten"/"concepten" (40, 42, 51, 53). Het paneel van een bestand van het team zegt "Bron: _gedeeld/…", ook in het @-menu en het adres; het zegt niet dat het van het team is en alleen te lezen. De eigen groep heeft geen kop; een bestand met dezelfde naam staat in beide groepen zonder onderscheid | `_system/`, `AGENTS.md` en `HARNESS/` niet tonen; geen mapnaam en geen "Markdown" in de regel; bij een bestand van het team "Van je team · alleen lezen" in plaats van `_gedeeld/…`; een kop boven de eigen groep; bij een dubbele naam de herkomst erbij | `app/features/project/files-tab.tsx`; `app/features/chat/document-panel.tsx`; het @-menu in `composer.tsx`; `app/copy.ts:300`; `app/copy/project.ts:43` | rb:11, rb:17, rb:38, G57 | M |
| A16 | Een geopende notitie van het team toont de kop met velden ("type: meeting date: …") als gewone grote regel (gt: 30) | De kop met velden niet als tekst tonen in de leesweergave (wel in de ruwe weergave, als die er is) | `document-panel.tsx` | gt:18 | K |
| A17 | De bestandenlijst van Mijn agent en van een project houdt op bij 1000 bestanden; de server meldt dat er meer is, de app vraagt niet verder | Verder ophalen (doorbladeren), of zeggen dat de lijst is afgekapt | `app/backend/live/` (bestandenlijst) | G40 | M |
| A18 | In het profiel van de rooktest staat een derde workspace van upstream | Nagaan of die in de app zichtbaar is; zo ja, verbergen | `apps/bonzaiwork/scripts/smoke-packaged.mjs` | G41 | K |
| A19 | Het persoonlijke project toont projectonderdelen: "Klant", het tabblad "Leden" en "Links", "Andere breinen" en "Mappen buiten dit project", "Nog geen werkwijzen in dit project", de knop "Nieuw project", documenten van andere projecten (220) | Die onderdelen weg op de pagina van Mijn agent (de vraag of het één pagina wordt, staat in C5) | `app/features/settings/`, `app/features/project/project-page.tsx` | G21, rb:61 | M |
| A20 | "Map voor je agent" telt alleen bij de eerste start, maar meldt "Standaardmap gewijzigd"; daarna zegt Instellingen › Breinen nog het oude pad (101, 106, 107, 108) | De instelling weghalen (beslist 15 december) | `app/features/settings/app-settings.tsx`; `app/copy.ts:918`; `app/backend/live/default-folder.ts` | G32, rb:44, rb:45, rb:46 | K |
| A21 | Onder "Technische details" staan "Branch main" en de git@-link (63, 209); een geplakte https-link wordt zonder melding omgezet in een git@-adres (gt: 28); bij Mijn agent staat het git@-adres zelfs buiten Technische details (115, 212, 226) | De rij "Branch" weg; de link tonen zoals de gebruiker hem plakte (de server of de app onthoudt de geplakte vorm); het git@-adres alleen achter Technische details | `app/features/brain/` (groep van Instellingen › Brein, `personal-page.tsx`); `app/backend/live/brains.ts` | rb:39, rb:67, gt:11, G33 (deel) | M |
| A22 | Bevestiging "Gedeelde laag weghalen" zegt "Je project en alles wat je erin maakte blijven staan", maar niet dat de kennis van het team (de notities en de gedeelde geschiedenis) uit het project verdwijnt, en niet of het team iets merkt (209, 210) | "De kennis van je team verdwijnt uit dit project; je eigen werk blijft. Je team merkt niets. Terugzetten kan met de link van je team." (P9) | `app/copy.ts:1194` en de bevestiging | rb:80 | K |
| A23 | Offline: "Geen verbinding · van …" zonder laatste bijwerking en zonder volgende stap (200) | "Geen verbinding. Laatst bijgewerkt <tijd>. Bijwerken gaat vanzelf verder als je weer online bent." | `app/features/brain/brain-tab.tsx:90`; `app/copy.ts:1131` | rb:74 | K |
| A24 | De server meldt zich anders dan eerst: de tekst zegt "vraag je beheerder", de hoofdknop "Opnieuw proberen" slaat dat over, en in de demo is na één klik alles "Bijgewerkt zojuist" (201, 202). De demo zegt "Bijwerken is gestopt", de server "Synchroniseren is gestopt" | Nagaan wat de echte server bij opnieuw proberen doet. Lost opnieuw proberen niets op, dan geen "Opnieuw proberen" bij deze toestand maar de bevestiging van de vingerafdruk zoals in A12; de demo doet hetzelfde als de server. Bij "Instellingen buiten BonzaiWork veranderd" zegt de tekst wat "Herstellen" terugzet en dat de notities blijven (203, 204) | `app/features/brain/cards.tsx:103–113`; `app/backend/demo/brains.ts:111–112`; `packages/bonzaiwork-brains/src/messages.ts:38`, `:81` | rb:76, rb:77 | M |
| A25 | "Bezig met bijwerken" terwijl "Nu bijwerken" aan staat (208); na "Nu bijwerken" geen terugmelding (gt: 42) | "Nu bijwerken" uit tijdens het werk; daarna "Bijgewerkt zojuist" in de statusregel | `brain-tab.tsx` | rb:79, gt:29 | K |
| A26 | Bij de werkwijzen staan "Delen /delen" en "Share /share" als twee rijen met dezelfde beschrijving (104, 113) | Eén rij "Delen" met beide opdrachten erin ("/delen of /share"). Het commando blijft twee namen hebben (P37) | `app/features/brain/skills-section.tsx`; de lijst in Instellingen › Voor alle projecten | rb:54 | K |
| A27 | Wat het filter van het team overslaat (een skill met een script, een commando met een shell-aanroep), staat alleen in het log | Eén regel bij de teamkennis van het project: "2 werkwijzen van je team laadt BonzaiWork niet, omdat ze iets uitvoeren", met de namen achter Technische details | `packages/bonzaiwork-brains/src/context-layer.ts` (doorgeven); Instellingen › Brein | P16 | M |
| A28 | Wat buiten BonzaiWork om in de kopie van het team gewijzigd was, wordt bewaard in `_bewaard/<tijd>/` zonder melding en zonder opruimen | Een melding bij de teamkennis ("Wat je in de map van het team wijzigde, staat bewaard bij je eigen bestanden") met een knop om te openen, en een manier om oude kopieën weg te halen | `packages/bonzaiwork-brains/src/sync.ts` (`keepShared`); app: Instellingen › Brein | P18, G52 | M |
| A29 | Staat er een eigen map `_gedeeld` in de weg, dan koppelt de server de laag niet en zegt de status "bijgewerkt" zonder waarschuwing | Een waarschuwing bij de teamkennis met wat de gebruiker moet doen (de map hernoemen) | `packages/bonzaiwork-brains/src/context-layer.ts`; Instellingen › Brein | G49, G57 (laatste deel) | K |
| A30 | Een eigen skill of commando dat het filter weigert, toont alleen de bestandsnaam; een kop met `---yaml` of een BOM wordt stil geweigerd | Een zin met de reden ("Deze werkwijze gaat niet mee naar je andere apparaten, want …") | `packages/bonzaiwork-brains/src/trust.ts`; `app/backend/live/brains.ts` | G58 (3), (8) | K |

### A-3. Mijn agent

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A31 | In de eigen agent zegt het conflict "Jij en <collega> wijzigden hetzelfde `Klantmails.md`" (115), en na "Bewaar mijn versie apart" staat er "de map volgt weer het team" (212). Een conflict bestaat alleen nog bij het persoonlijke brein met een eigen opslag (B17): de ander is de gebruiker zelf op een ander apparaat | De demo noemt geen collega; de zinnen spreken van "een ander apparaat" en zeggen waar de eigen versie staat: "Je versie staat apart als '<notitie> (jouw versie)'. Je agent gebruikt weer de andere versie." | `app/backend/demo/brains.ts:111`; `app/copy.ts:1156`; de kaart in `cards.tsx` | rb:66, rb:82 | K |
| A32 | Het paneel om een eigen opslag te koppelen heet "Link naar het brein" (hetzelfde label als bij het team), zegt niet wat er naar buiten gaat en wie het ziet, en "Koppelen" staat twee keer in beeld (215, 216). Na koppelen geen melding "Gekoppeld" en geen manier om te ontkoppelen (226) | Eén regel: "Je notities (behalve de uitgesloten mappen) gaan naar deze plek; wie toegang heeft tot die plek, ziet ze." Eigen label (W25). De knop in de rij weg zolang het paneel open is. Melding "Gekoppeld" en "Ontkoppelen" in het menu van de rij | `app/features/brain/personal-page.tsx`; `app/copy.ts:1204` | rb:85, rb:86 | M |

### A-4. Terugzetten

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A33 | "Draai deze beurt terug" geeft de melding "Teruggezet" (123) | Een eigen melding die bij de actie hoort ("Ongedaan gemaakt", W13) | `app/features/brain/history.tsx:90`; `app/copy.ts:1209–1210` | rc:17 | K |
| A34 | Eén actie, twee vormen in de geschiedenis: eigen "Teruggezet: 10 Projects/…/antwoorden-oktober.md" (121, 125, titel van de server), team "Notitie teruggezet" zonder naam (127, 137) | Overal "<notitienaam> teruggezet". De app maakt de titel zelf uit de soort van de vastlegging en de naam (B1.5) | `packages/bonzaiwork-brains/src/sync.ts:1660`; `team-history.ts`; `history.tsx` | rc:13, rc:19 | M |
| A35 | "Iemand wijzigde deze notitie intussen … bekijk eerst de nieuwste versie": de geschiedenis eronder ververst niet en de melding heeft geen knop (129) | Na deze fout de gedeelde geschiedenis opnieuw ophalen; de melding noemt de notitie en heeft "Bekijk de nieuwste versie" | `app/features/brain/project-history.tsx:62`; `app/copy/team.ts:34` | rc:20 | K |
| A36 | Terugzetten naar vóór het ontstaan van een notitie: het menu en de bevestiging bieden het aan, pas daarna komt een rode melding "… en dat kan niet" zonder volgende stap (132, 133). In de demo lukt het terugzetten van een net gedeelde notitie gewoon ("Teruggezet voor het team"), terwijl de server dat met `would_remove` weigert; de notitie blijft daarna in Bestanden staan (gt: 44–49) | De app weet uit de geschiedenis of de wijziging de notitie maakte: dan het menu-item zichtbaar maar uit, met slot en reden (P4), geen bevestiging, neutrale inkt. De demo weigert net als de server (`restoreRefusal` controleert ook `would_remove`). Wat de gebruiker dan wél kan, hangt af van C2 | `history.tsx`; `app/backend/demo/team-layer.ts:76–83`; `app/copy/team.ts:51` | rc:22, rc:23, gt:21, G92 (deel) | M |
| A37 | Zonder naam en e-mail: bij terugzetten, afvinken van een teamtaak en een eigen taak delen komt pas ná de klik (of na 6,5 s) een rode melding "Vul eerst je naam en e-mailadres in bij Instellingen › Breinen …", zonder knop (135, 192–194). De app kent de naam vooraf (`useBrainAuthor`). De server noemt "Instellingen", de app "Instellingen › Breinen" | Vooraf en neutraal: in het venster de velden voor naam en e-mail, zoals op de deelkaart (163), of in plaats van de hoofdknop "Naam invullen". Bij afvinken: vóór de vijf seconden beginnen. Eén zin voor app en server | `app/copy/team.ts:37`; `project-history.tsx`; `app/features/tasks/team-tick.ts`, `share-todo-dialog.tsx` | rc:24, rd:49, G95 (laatste zin) | M |
| A38 | De takenlijst van het team heet "notitie" ("Zet deze notitie terug: Taken", "Notitie teruggezet"), en het venster zegt niet welke taken terugkomen of verdwijnen (136, 137). Na terugzetten staat een gedeelde eigen taak niet weer in de eigen lijst (gt: 76) | Eigen teksten voor de takenlijst ("Takenlijst van het team terugzetten?") en de taken die verschijnen of verdwijnen bij naam. Wat er met de eigen lijst gebeurt: C2 | `app/copy/team.ts:64–69`; `history.tsx:86` | rc:25, gt:25 (deel) | K |

### A-5. Delen in een chat

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A39 | Zolang de vraagkaart wacht, staan "Wacht op jou" in de kop en "Wacht" in de zijbalk; zodra de deelkaart op de beslissing wacht, verdwijnen beide (143, 145) | Een wachtende deelkaart telt als "Wacht op jou", net als een vraag | de status van de chat in `app/features/chat/chat-view.tsx` en de zijbalk; `app/copy.ts:583–584` | rc:34 | M |
| A40 | In een project zonder laag biedt het slash-menu `/delen` gewoon aan; pas het antwoord zegt dat het niet kan. Dat antwoord, de zin van de server aan de AI en de zin bij een taak noemen een "tabblad Brein" dat niet bestaat (het is Instellingen › Brein) en "gedeelde laag" (166) | `/delen` zichtbaar maar uit in het slash-menu, met slot, reden ("Dit project deelt nog niets met een team") en een actie naar de plek om teamkennis toe te voegen. Alle zinnen naar de echte plek | `app/backend/demo/replies.ts:300`; `packages/bonzaiwork-brains/src/messages.ts:140`, `:143`; `packages/bonzaiwork-harness/harness/commands/delen.md`; `app/copy/team.ts:38`; het slash-menu in `composer.tsx` | rc:50, rc:51, gt:26, G73 (deel) | M |
| A41 | "Niet gedeeld: je mag niet rechtstreeks naar het team … versturen" staat in rood met foutsymbool, ná de klik (155) | Neutrale inkt met slot (C5). Vooraf kan de app het niet weten (pas bij versturen), dus alleen de vorm | de uitkomstregel van de deelkaart in `app/features/brain/share-card.tsx` / `chat-view.tsx` | rc:45 | K |
| A42 | De demo toont een conflict op de inhoudsopgave van het team, waar de server twee aanvullingen altijd samenvoegt; de demo schrijft `Niet gedeeld/2026-12-16 03.36`, de server een tijdstempel in UTC (152, 162) | De demo toont het conflict op de notitie zelf; de mapnaam in het formaat van de server, getoond in de tijd van de gebruiker | `app/backend/demo/brains.ts`; `packages/bonzaiwork-brains/src/sync.ts` | G83, rc:43 (deel) | K |
| A43 | "Stoppen" bij de eerste vraag: de vraag verdwijnt, er komt alleen "Gewerkt 9 s, 1 stap", niets zegt dat er niets gedeeld is (gt: 36) | Een regel "Niet gedeeld. Er is niets naar het team gegaan." zoals bij "Niet delen" op de kaart; de knop op de vraagkaart heet bij `/delen` "Niet delen" | `app/features/chat/interaction-cards.tsx`; `app/copy.ts:327`, `:47` | gt:19, G73 (deel), rc:27 | K |
| A44 | De demo-agent zegt "De kaart staat klaar; daar beslis jij wat er gaat."; dat blijft staan na het delen en verschijnt als kop bij "Terwijl je weg was" op Voor jou, ook na "Niet delen" (143, gt: 43, 44) | De demo-agent zegt niets na het aanbieden (zoals `SHARE_MESSAGES.proposed` de AI opdraagt), en de samenvatting op Voor jou neemt de uitkomst van de kaart | `app/backend/demo/replies.ts:379`; samenvatting in `app/features/home/` | gt:17, rc:36 | K |
| A45 | Bij Bronnen staan "Note create" en "Registry" als "Projectdocument" (145, 148); de stappen tonen "Las Registry.md", "Las note-create.md", "Gebruikte Breinen: brein delen" (en bij een weigering "… · mislukt" met Technische details) | Bestanden onder `_gedeeld/_system/` en `_gedeeld/HARNESS/` niet als bron en niet als stap tonen; `brein_delen` als "Maakte een deelvoorstel" / "Deelvoorstel niet gelukt" | `app/lib/tools.ts:149`, `:244–253`; `app/features/chat/sources-view.tsx` | rc:35, rc:38, G68 (deel) | M |
| A46 | Op de deelkaart staat "Delen" uit zonder naam of met een ongeldig e-mailadres, zonder te zeggen waarom; in Instellingen › Breinen gaat "Opslaan" uit zonder melding (108, 112) | Onder het veld: "Vul je naam in" / "Vul een e-mailadres met @ in", en naast de uitgezette knop de reden | `share-card.tsx`; Instellingen › Breinen | G84 (deel), rb:59 | K |
| A47 | Een voorgestelde naam die nog niet bewaard is ("Jij", e-mailadres) is alleen te herkennen aan een "Opslaan" dat aan staat (111) | Een regel: "Nog niet opgeslagen. Je team ziet deze naam bij wat je deelt." (Of er een voorstel komt: C6) | Instellingen › Breinen | rb:60 | K |
| A48 | Een voorstel dat wacht omdat de laag even niet actief is, zegt "Wacht op verbinding … zodra je weer online bent", ook als de gebruiker online is | Eigen tekst voor dit wachten | `app/copy.ts:1390`; `packages/bonzaiwork-brains/src/sharing.ts` | G88 | K |
| A49 | Een goedgekeurd voorstel dat na een herstart niet verstuurd is, krijgt de algemene zin voor een mislukte deling | Eigen zin: "Niet verstuurd: BonzaiWork werd herstart. Je versie staat in <eigen kopie>." | `app/copy.ts` (uitkomsten deelkaart, rond `:1392–1405`) | P35 | K |
| A50 | De demo biedt bij `/delen` één onderwerp aan: de titel van de chat met de eerste vraag ("Uit je vraag: …", afgekapt), en de notitie bevat alleen "Uit het gesprek: <vraag>". Wat de chat maakte (de offerte, de mail) zit er niet in. Een titel van zeven woorden eindigt op "en", wat "… en en Index" geeft (gt: 20, 22, 24) | De demo biedt onderwerpen uit het antwoord aan en schrijft die inhoud in de notitie, zoals het commando de AI voorschrijft; geen verwijzing naar de chat in de notitie (P28); titels niet midden in een zin afkappen. De tester en de UX-expert werken met de demo | `app/backend/demo/replies.ts:54–67`, `:323–362` | gt:14, gt:16 (1), gt:17 | M |
| A51 | Na het kiezen van `/delen` staat er een blokje in het invoerveld en moet de gebruiker nog een keer op Enter drukken; Escape sluit de vraagkaart niet; de optie "een eigen keuze" bij een vraag over een collega begreep de tester niet | Eén Enter verstuurt; Escape sluit de vraagkaart (= "Niet delen"); de vrije keuze heet "Iets anders" met een korte placeholder | `app/features/chat/composer.tsx`, `interaction-cards.tsx` | G68, gt:13 | M |
| A52 | Kleine punten aan de deelkaart: de wachttijd van één seconde loopt door als de kaart uit beeld is; een kaart aan het eind van een korte chat verliest haar plaats bij het uitklappen; scrollen genegeerd in een lege chat; focus in één randgeval op de pagina; de tekst "bijzondere spatie"; een trage reguliere expressie op lange witruimte; `PAGE_TITLE_FOCUS` hergebruiken; tekst van rechts naar links keert pad en titel om; Updates noemt een gedeelde notitie "Bestand bijgewerkt" zonder wie | Elk punt zoals G73 zegt; voor de leesrichting elk deel van het pad en de titel in een eigen `<bdi>`; Updates: "<naam> deelde <notitie>" | `share-card.tsx`, `chat-view.tsx`, `app/features/project/updates-tab.tsx` | G73 | M |
| A53 | Het sjabloon `_system/Index.md` van een nieuw teambrein bevat Engelse onderhoudsregels die als aanwijzing voor een AI lezen; bij een aanvulling op de inhoudsopgave gaan ze mee naar het team | De regels in het sjabloon vervangen door een Nederlandse, neutrale kop (of weghalen) | `packages/bonzaiwork-brains/templates/project-brain/_system/Index.md` | G69 | K |
| A54 | Een gedeelde notitie draagt naam, e-mail en tijdzone van wie op "Delen" klikte; de kaart toont naam en e-mail, maar zegt niet dat ze blijvend in de geschiedenis van het team staan | Op de kaart bij de naam: "Je team ziet deze naam en dit adres, ook later in de geschiedenis." | `share-card.tsx`; `app/copy.ts` (deelkaart) | G77 | K |

### A-6. Taken en Voor jou

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A55 | Naast "Start hier" staat 8, terwijl er één kaart staat en geen "Nog 7"; het getal is het aantal open eigen taken (170, 171, 174, 175) | Het getal weg bij "Start hier", of rechts als link met woorden ("8 open taken") | `app/features/today/today-sections.tsx:343` | rd:14 | K |
| A56 | De knop "Klaar" op een taak van het team stuurt na vijf seconden iets naar het team; dat blijkt pas na de klik ("Afgevinkt · gaat zo naar het team"). Dezelfde handeling heet op Taken "Afvinken" (171, 176) | Bij een teamtaak de groep in de regel ("taak van het team") en de knop "Afvinken" (W9); bij een eigen taak ook "Afvinken" | `today-sections.tsx:290–296`; `app/copy.ts:78–79`; `app/copy/team.ts:13` | rd:24, rd:25 | K |
| A57 | "1 taak zonder datum of verder weg staat in je breinen. Agent openen": de link opent alleen Mijn agent, ook als de taak in een project staat (176). Een nieuwe taak zonder datum verdwijnt uit beeld terwijl de melding "Toegevoegd" zegt (gt: 60–63) | Zin zonder "breinen" ("… staat niet in deze lijst") en een link die die taken toont (een filter of uitklap op Taken). Na "Toegevoegd" zonder datum de melding met "Bekijken" | `app/features/tasks/tasks-page.tsx:326–333`; `app/copy/home.ts:52–53` | rd:32, gt:23 | M |
| A58 | Een fout bij afvinken van een teamtaak staat alleen in een melding die verdwijnt; de rij staat na 6,5 s weer open zonder teken, en "Deze taak" noemt de taak niet (186, 188, 189, 192, 195, 197) | De fout in de rij zelf, op de plek van "gaat zo naar het team", tot de gebruiker hem wegklikt (T2); de melding noemt de taak | `app/features/tasks/team-tick.ts:118–124`; `app/copy/team.ts:29`, `:33` | rd:46, rd:47 | M |
| A59 | Na afvinken: "Niet gestuurd: in de tekst staat iets wat op een wachtwoord of sleutel lijkt. Haal het weg …". De gebruiker schreef niets en kan de tekst van een teamtaak hier niet aanpassen (195) | Per handeling een eigen zin: "Niet afgevinkt: in deze taak staat iets wat op een wachtwoord of sleutel lijkt. Vraag je agent de taak aan te passen." met een knop die een chat start | `app/copy/team.ts:41`; `team-tick.ts` | rd:50 | K |
| A60 | Een eigen taak delen die geweigerd wordt: het venster vraagt nog "Delen met het team van …?", toont meteen "Niet gestuurd …", niet welk stuk, en alleen "Sluiten" (196). De voorvertoning weigert niet alles wat het delen weigert (een geheim, een onzichtbaar teken, code voor een notitie-app komt pas na de klik); contract en demo zeggen van wel | Titel en tekst die bij de toestand passen ("Deze taak kan zo niet gedeeld worden"), met de reden en een knop "Taak aanpassen". Contract en demo gelijk met de server (fase 8: de voorvertoning dezelfde regels) | `app/features/tasks/share-todo-dialog.tsx:40–70`; `packages/bonzaiwork-today/src/service.ts`; `app/backend/demo/` | rd:51, G94 | M |
| A61 | "Dit project heeft geen gedeelde laag. Voeg er een toe op het tabblad Brein van het project." terwijl het venster net "Delen met het team van <project>?" vroeg; er is ook een tweede zin voor hetzelfde ("… geen gedeelde laag meer") (197–199) | Eén zin voor beide plekken die het project noemt en zegt dat de verbinding met het team weg is, met een actie naar het project | `app/copy/team.ts:38`; `app/copy.ts:1401` | rd:52 | K |
| A62 | Offline na afvinken, delen of terugzetten: "Er is niets gestuurd"; de handeling heette anders, en er is geen "Opnieuw proberen" (131, 189, 191) | Per handeling: "Niet afgevinkt / Niet gedeeld / Niet teruggezet: geen verbinding met het team …", met "Opnieuw proberen" in de melding | `app/copy/team.ts:36` | rd:48, rc:21 | K |
| A63 | Het pictogram met twee personen naast een eigen taak leest als "al gedeeld", maar is de knop "Delen met het team" (alleen te zien bij aanwijzen) (gt: 66, 67) | Een tooltip die ook bij focus komt en een vorm die als knop leest (bijvoorbeeld het woord "Delen" naast het pictogram) | `tasks-page.tsx` | gt:24, rd:36 (deel) | K |
| A64 | Na het doorlopen van de vijf seconden zegt de melding alleen "Afgevinkt"; dat het team het nu weet, staat er niet (181) | Bij een teamtaak "Afgevinkt voor het team" | `team-tick.ts:118` | rd:41, gt:22 | K |
| A65 | De chat die bij een taak van het team start, noemt het pad ten opzichte van de kopie van het team, niet ten opzichte van de werkmap | Het pad via `_gedeeld/…` (of de naam van de taak) | `packages/bonzaiwork-today` | G91 (deel; de rest is fase 8) | K |

### A-7. Demo gelijk met de echte app

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A66 | De demo bewaart geen oude versies (terugzetten laat alleen een regel achter) en heeft een eigen kopie van de grens op de lengte van een gedeelde taak en van de controle op de inhoud; een regel met twee namen of twee datums laat ze door | Oude versies bewaren; dezelfde grenzen en controles als de server, uit één bron | `app/backend/demo/` | G92 | M |
| A67 | De demo kan de kaart "Vraag de agent" (geheim of onveilige naam in de notities) niet meer tonen | Een demoschakelaar voor die toestand | `app/backend/demo/brains.ts`; `cards.tsx` | G10 | K |
| A68 | `?demo=leeg` toont na de eerste start toch voorbeeldtaken ("Start hier 9 · 2 afgerond vandaag", "Voor jou 3") en een ingevulde naam (223, 222) | Een lege start zonder taken en zonder naam | `app/backend/demo/seed.ts`, `today.ts` | rb:94, gt:9 (deel) | K |
| A69 | De demo zet opnames, leden en "Delen met team" (zichtbaarheid) aan; de echte app heeft ze uit (`sharing: false`, elk project privé) (gt: 11) | De demo volgt de echte app: dezelfde drie op uit, met hetzelfde slot. Wat er met de zichtbaarheid moet: C3 | `app/backend/demo/index.ts:63`; `app/backend/live/index.ts:243–246`, `:721` | eigen controle, gt:10 | K |

### A-8. Overige "moet" van de reviewers op schermen van dit plan (DESIGN.md)

| # | Wat er nu is | Wat het moet worden | Waar | Herkomst | Werk |
|---|---|---|---|---|---|
| A70 | Het venster Nieuw project heeft een kruimelpad, een titel én een beschrijving; het vak Zichtbaarheid heeft een titel en een beschrijving per stand (11–14) | Alleen de titel; één regel met de stand (P2, P1). De inhoud van die regel volgt C3 | `app/copy/global.ts:76–78`, `:86–91`; `app/components/ui/overlay.tsx` | ra:26, ra:27 | K |

---

## B. Teksten

### B1. Tekst die niet in de tekstbestanden staat

| # | Plek | Wat er nu gebeurt | Wat er moet gebeuren | Herkomst | Werk |
|---|---|---|---|---|---|
| B1.1 | `app/backend/live/http.ts:20–117` (`SERVER_MESSAGES`) | Ongeveer zestig zinnen per foutcode staan in de client, niet in `copy.ts`; een deel met git-woorden ("Kopieer de SSH-link uit …", "Dit is geen link naar een repository") en "AI-engine". Daarnaast los: "De lokale server weigerde dit verzoek (fout N)." (`:177`) en "De lokale server is niet bereikbaar." (`:162`) | De tabel naar `copy.errors.server` (sleutel = code); `http.ts` leest daar. De git-woorden volgens B2 | eigen controle | M |
| B1.2 | `http.ts:177` | `userMessage` van de server gaat vóór de zin van de app. Zo komen zinnen van Vandaag letterlijk in beeld ("Dit brein is alleen-lezen.", "Deze taak hoort bij geen project …", "De agent op Vandaag staat uit.", "Deze kaart is er niet meer." enz., `packages/bonzaiwork-today/src/service.ts:213–378`, `hooks.ts:219–295`); het commentaar in `app/lib/errors.ts:6` zegt dat de client codes vertaalt | Eerst de zin van de app per code; de zin van de server alleen als terugval en achter "Technische details". Voor elke code van Vandaag zonder zin in `copy/team.ts` een zin in de tekstbestanden (`todo_not_found`, `invalid_todo`, `project_not_found`, `no_personal_brain`, `not_own`, `no_project`, `today_off`, `item_not_found`, `no_reply`, `empty_reply`, `round_not_found`) | rb:89 (deel), eigen controle | M |
| B1.3 | `app/features/brain/cards.tsx:131` (`status.error`), `app/features/brain/link-field.tsx:70` (`check.message`) | De zin van de server staat ongewijzigd in beeld: `remoteProblemMessage` en `SYNC_MESSAGES` (`packages/bonzaiwork-brains/src/messages.ts:32–117`), met "SSH-sleutel", "ssh-add", "sleutelhanger", "privérepo", "_bewaard", "_gedeeld", "Synchroniseren", "logboek", paden. De demo heeft eigen kopieën die afwijken ("Bijwerken is gestopt" tegen "Synchroniseren is gestopt"; `app/backend/demo/brains.ts:111–112`, `:435–436`). Twee zinnen passen niet bij waar ze verschijnen ("je wijzigingen worden gedeeld zodra je weer online bent" bij het testen van een link; "Synchroniseren lukte niet" bij ophalen), en de zin voor een onbereikbare server staat in twee vormen | De server stuurt naast de zin de code van het probleem (en de gegevens: pad, aantal, grens) mee; de app kiest per code een hele zin uit `copy.ts`, met plekken voor de gegevens. De zin van de server alleen achter "Technische details". De demo gebruikt dezelfde codes | ra:39, ra:41, rb:75, rb:77, G42, G45 (5) | G |
| B1.4 | `app/copy.ts:1184`, `:1186` | "Het project staat klaar, maar de gedeelde laag is niet opgehaald: ${reason} Probeer het opnieuw …": de reden is de zin van de server (hoofdletter na de dubbele punt) | Per oorzaak één hele zin in `copy.ts`, gekozen op de code (onderdeel van B1.3) | ra:46 | K |
| B1.5 | Titels in de geschiedenis van de server: `sync.ts:1660` ("Teruggezet: <pad>"), `sync.ts:1936` ("Brein ingericht"), `team-history.ts` ("Notitie teruggezet"), de vaste titels per soort teamactie (P40: "Taak gedeeld", "Taak afgevinkt"), "Eigen wijzigingen", "Begin geschiedenis"; in de demo `app/backend/demo/brains.ts:189`, `:196`, `:346`, `:484`, `:711` | De app toont ze letterlijk; ze zijn niet aan te passen zonder de server te raken | De server geeft per vastlegging een soort mee (of de app herkent de vaste titels); de app maakt de regel uit `copy.ts` met de naam van de notitie. Titels van chats en van wat de gebruiker deelde blijven letterlijk | rc:13, rc:19, ra:34 | M |
| B1.6 | Zinnen die een component uit stukken plakt | `history.tsx:58–64` (meta: wie · tijd · zelf aangepast · notities), `history.tsx:86` ("Zet deze notitie terug: <naam>"), `brain-tab.tsx:90` met `copy.ts:1131` + `shared.from` ("Bijgewerkt … · van …"), `today-sections.tsx:293–294` (Start hier), `today-sections.tsx:406` (Dag afsluiten), `app/features/home/sections.tsx:221` (aria-label van de takenregel), `tasks-page.tsx:88` ("<dag> · te laat"), `tasks-page.tsx:335` ("Klaar vandaag · N"), `chat-view.tsx:447` en `attention-cards.tsx:367` (`${sendFailed} ${errorText}`), `cards.tsx:192`, `attention-cards.tsx:571–572`, `user-menu.tsx:97` | Elk als één functie in `copy.ts` / `copy/home.ts` met de gegevens als plekken (bijv. `history.meta(wie, wanneer, soort, notities)`, `brain.restoreNote(naam)`, `tasks.lateDate(dag)`, `tasks.doneToday(n)`, `today.close.state(klaar, door)`, `home.tasksLineLabel(…)`). Een meta-regel met losse gegevens mag punten houden (C7), maar de volgorde en woorden staan dan in de copy | ra:33, ra:35, rb:31, rc:12, rd:19, rd:20, rd:30, rd:34, rb:89 | M |
| B1.7 | `app/lib/tools.ts:27–253` | Alle zinnen voor de stappen van een beurt ("Las", "Zocht in bestanden naar", "Gebruikte de skill", "in je persoonlijke brein", "Werkte met je connecties" …) staan in de code | Naar `copy.tools` (verleden en tegenwoordige tijd per hulpmiddel), met de woorden uit B2 | eigen controle | M |
| B1.8 | `app/features/routines/routine-editor.tsx:142`, `app/lib/schedule.ts:201` | "Elk uur", "${n} uur", "Elke ${n} uur" | `copy.routines.everyHours(n)` | ra:56 | K |
| B1.9 | `app/features/settings/app-settings.tsx:250` | `placeholder="BIJV_API_TOKEN"` | Naar `copy.settings` | rb:57 | K |
| B1.10 | `app/features/projects/starters.ts`, `app/features/routines/starters.ts` | Startinstructies en routineopdrachten die de gebruiker leest en kiest, in de code | Naar een tekstbestand in `copy/` (bijv. `copy/starters.ts`) | eigen controle | K |
| B1.11 | Namen en beschrijvingen van werkwijzen: `packages/bonzaiwork-harness/harness/commands/*.md` (`capture`, `triage`, `express`, `retrieve`, `review`, `record-decision`, `session-close`, `delen`/`share`); in de demo `app/backend/demo/brains.ts:91–92` | Engelse namen en vakwoorden ("Capture", "Record decision" … "als ADR", "inbox van het brein") komen uit de bestanden zelf; de chips onder het invoerveld tonen het commando | Een tabel in `copy.ts` met een Nederlandse weergavenaam en beschrijving per meegeleverde werkwijze (op naam); de chips tonen die naam, het commando blijft te typen. Of de commando's zelf een Nederlandse naam krijgen, beslist de UX-expert | ra:19, rb:13 | M |
| B1.12 | Zinnen die de server de AI geeft en die de AI aan de gebruiker doorgeeft: `messages.ts:137–197` (`SHARE_MESSAGES`, o.a. `noLayer`, `unreadable`, `refused`), en het commando `delen.md` | Ze staan bewust niet in de app, maar bevatten woorden die de gebruiker leest ("tabblad Brein", "gedeelde laag") | Niet naar `copy.ts` (de AI leest ze); wel dezelfde woorden als B2, en ze op de lijst voor de UX-expert zetten als aparte groep | A40, G73 | K |
| B1.13 | Zinnen van de demo-agent: `app/backend/demo/replies.ts:300`, `:341` ("Uit je vraag:"), `:362` ("Uit het gesprek:"), `:379` | Het zijn antwoorden van de AI, geen teksten van de app | Mogen in de demo blijven, maar met de woorden van B2 en het gedrag van A44/A50 | rc:36, rc:51 | K |

### B2. Woordenlijst

Eén voorstel per zaak, in gewone woorden. "Nu" noemt de plek (beeld of bestand).

| # | Zaak | Nu in beeld | Voorstel | Twijfel |
|---|---|---|---|---|
| W1 | De kennis van het team die een project ontvangt en waarin gedeeld wordt | "gedeelde laag" (`copy.ts:1163`, `:1180–1182`, `:1194`; 19, 60, 66–90, 166, 197, 209), "brein" ("Link naar het brein" `copy.ts:1164`, "Samenwerken via een brein", "Open Brein", tabblad "Brein" `copy.ts:278`, "Brein · <project>" op Voor jou 170), "teambrein" (25, 29), "gedeelde map" (`copy/project.ts:133`, 55), "plek" ("Deze plek is nog leeg"), "repo" (20, 89), "Van je team" (42), "Gedeelde geschiedenis" (49) | **teamkennis**, met "van je team" als herkomst bij een bestand; tabblad "Teamkennis" | Tegenover **teambrein**: sluit aan bij "brein" in de rest van het product en bij de link die de beheerder geeft, maar vraagt overal een regel uitleg. Besluit: C4 |
| W2 | Een ander project als bron voor de agent | "brein" ("het brein <project>" 224, "Andere breinen" `copy.ts:893`, `:949`, `:1225`; "in je breinen" `copy/home.ts:52`; veld "Brein" bij Taak toevoegen, gt:23) | **project** ("Andere projecten", "in je projecten") | – |
| W3 | Je persoonlijke agent | "Agent" (paginatitel 113, link in kaarten 116, 117), "Mijn agent" (219, 220), "Je agent" (103), "persoonlijke agent" (177), "je persoonlijke brein" (`lib/tools.ts:181`), "persoonlijk brein" (`http.ts`, "Je hebt al een persoonlijk brein") | **Mijn agent** als naam, "je agent" in een zin | – |
| W4 | De helper die het werk doet | "agent" (48, 102, 113), "de AI" (48, 115 "Laat de AI het samenvoegen", 224), "BonzaiWork" (224 "Mag BonzaiWork …"), "Bonzai" (afzender in de chat 143, 217–227; Bronnen 145), "AI-engine" (`http.ts`) | **de agent**; als afzender "Agent" | Afzender "Bonzai" kan als merknaam blijven; dan alleen daar. "AI-engine" in foutzinnen wordt "BonzaiWork" |
| W5 | Een chat met de agent | "gesprek" ("Nieuw gesprek" `copy/shell.ts:8`, `copy.ts:240`; "Deel iets uit dit gesprek" 140), "sessie" ("Recente sessies" `copy/shell.ts:14`, tabblad Sessies, "Sessie openen" `copy.ts:315`), "chat" (117 "Zei je in de chat", 102), "beurt" ("Draai deze beurt terug" `copy.ts:1209`). "Gesprekken" (zijbalk, microfoon) zijn opnames | **gesprek** voor een chat, **opname** voor de microfoon (zijbalk en tabblad "Opnames") | Tegenover **sessie**: rb en ra kiezen het ook, het staat al op meer plekken (tabblad, lijst), en "gesprek" botst dan niet met opnames. "Gesprek" is het gewonere woord (rd, ra). Eén van de twee, overal; "beurt" verdwijnt |
| W6 | Een tekstbestand in een project | "document" ("Recente documenten" `copy/project.ts:43`; "Projectdocument", "Open document" 145), "bestand" (tabblad, 143 "in een bestand van het team"), "notitie" (geschiedenis, deelkaart), "Index" (147), "regel" (taak) | **notitie** voor wat de agent schrijft en wat gedeeld wordt, **bestand** voor de rest; "document" weg | – |
| W7 | De takenlijst (`taken.md`) | "Taken" als notitie ("Zet deze notitie terug: Taken", 136) | **takenlijst** ("takenlijst van het team") | – |
| W8 | Een taak | "taak", "regel" (`copy/team.ts:27–28`, 183), "checkbox" (`copy/home.ts:50`, 178), "gewone tekst" (`copy.ts:139`, 170) | **taak** | – |
| W9 | Een taak als gedaan markeren | "Klaar" (knop Start hier, 171), "Afgevinkt" (`copy.ts:79`), "afgerond" ("2 afgerond vandaag" `copy.ts:106`, "2 taken afgerond"), "Klaar vandaag" (`copy/home.ts:54`), "Niets afgevinkt" | **afvinken / afgevinkt** ("Afgevinkt vandaag · 2") | – |
| W10 | Iets naar het team brengen | "Delen" / "Gedeeld" (143–165, 183), "versturen" (155), "sturen" / "gestuurd" / "Niet gestuurd" (`copy/team.ts:15`, `:36`, `:41–47`, 131, 189), "Delen met team" (zichtbaarheid, `copy/project.ts:27`), "Delen als brein" (55), "Share" (104) | **delen** voor alles wat naar het team gaat; "Niet gedeeld", "Niet afgevinkt", "Niet teruggezet" naar de handeling. De zichtbaarheid krijgt een ander woord (C3) | – |
| W11 | Afzien van delen | "Stoppen" (141, `copy.ts:47`), "Niet delen" (143), "Niet meer delen" (`copy.ts:1369`, 161), "Annuleren" (126) | **Niet delen** op kaarten; "Annuleren" in vensters | – |
| W12 | Wat een collega deelde (Updates) | "<titel> vastgelegd / Een collega deelde dit met het team", "Taak gedeeld / Jij deelde dit" (43, 49), "Bestand bijgewerkt" (G73) | "<notitie> gedeeld", "<taak> gedeeld", met wie | – |
| W13 | Iets terugdraaien | "Zet … terug" / "Teruggezet" (120–137), "Draai deze beurt terug" / "Teruggedraaid" (122, 123), "Herstellen" (203, instellingen van de laag), "Ongedaan maken" (afvinken) | **terugzetten** voor één notitie, **ongedaan maken** voor een hele beurt en voor afvinken; "Herstellen" alleen voor de instellingen van de laag | – |
| W14 | De teamkennis van de server halen | "ophalen" (knop en bezig), "toevoegen" ("Gedeelde laag toevoegen"), "inrichten" ("Brein ingericht", lege plek), "bijwerken" ("Nu bijwerken", "Bijgewerkt"), "synchroniseren" (zinnen van de server) | **ophalen** de eerste keer, **inrichten** bij een lege plek, **bijwerken** daarna; "synchroniseren" weg | – |
| W15 | Een project maken | "Begin", "Nieuw project", "Maak een project aan", "Project aanmaken", "Project maken en brein ophalen" | **Project maken** (knop "Nieuw project" mag als ingang blijven) | – |
| W16 | De mensen met wie je werkt | "team", "Projectteam" (`copy/project.ts:23–26`, 10, 224), "teamleden" ("Teamleden toevoegen" `copy/project.ts:127` tegenover "uitnodigen" in de reden), "collega" | **team**; "Teamleden uitnodigen" | – |
| W17 | De code die toegang tot de AI geeft | "Key" (`copy.ts:474`, `:717`, `:830`; 01–05, 46, 48), "sk-…", "Geen key", "Keys per project", "Bonzai Gateway" (`copy/shell.ts:50–52`), "budget van de key" (`copy.ts:338`, `:1460`) | **toegangscode**; rechtsboven "AI-toegang" met de stand | Tegenover **sleutel**: korter, maar "sleutel" staat al voor "iets wat op een wachtwoord of sleutel lijkt" (geheimen in tekst) en voor SSH. Met "toegangscode" heeft elk woord één betekenis |
| W18 | Het model | "Standaardmodel", "Eerste beschikbare model" (`copy.ts:679`, `:780`), "Er staat geen model aan in dit project", "Modellen kiezen", "Opnieuw controleren" | "AI voor dit project", "Automatisch kiezen" | "Model" is een vakwoord dat gebruikers van AI-hulp vaak kennen; de UX-expert kan het houden |
| W19 | Werkwijzen | "Werkwijzen" / "Nieuwe werkwijze" (46, 47, 104), "Werkwijzen en skills" / "Nieuwe skill" (`copy.ts:1286`, `:1291`, `:809`; 113), "Skills en commando's" (slash-menu, `copy.ts:594`), "Commando" | **werkwijze**; in het slash-menu "Werkwijzen" | – |
| W20 | Gekoppelde diensten (mail, agenda, opslag) | "Connecties" (`copy.ts:720`, `:863`; 46–48), "Bronnen" / "Koppelingen testen" (`copy.ts:188`; 102), "connecties" (`lib/tools.ts`). "Bronnen" is in de chat ook de herkomst van een antwoord | **koppelingen**; "Bronnen" alleen in de chat | – |
| W21 | Wat er gebeurde | "Geschiedenis" (113), "Eigen geschiedenis" / "Gedeelde geschiedenis" (49), "Activiteitenlog" (`copy.ts:904`; 50), "Updates" (43) | "Updates" voor het project, "Geschiedenis" voor de notities ("Jouw geschiedenis" / "Geschiedenis van het team"); "Activiteitenlog" weg | – |
| W22 | Een wijziging | "Eigen wijzigingen", "zelf aangepast" (`copy.ts:1271`), "vastgelegd" ("Nog niets vastgelegd" `copy.ts:1148`), "bijgewerkt" | **wijziging**; lege toestand "Nog geen wijzigingen in dit project." | – |
| W23 | Wat de agent zelf mag | "Mag: Vragen bij gevoelige acties" (46), "Uitvoermodus" / "Hoeveel mag de agent zelf doen?" / "Vragen bij gevoelig" (`copy.ts:850`; 48) | "Wat de agent zelf mag" | – |
| W24 | Opnieuw proberen | "Opnieuw proberen" (201), "Opnieuw" (`copy.ts:62`, `:333`, `:344`; 218) | **Opnieuw proberen** | – |
| W25 | De eigen opslag van Mijn agent op een server | "Privérepo" (`copy.ts:1204`; 113–118), "Link naar het brein" (215), "Bewaard in je eigen opslag" (`copy/team.ts:76`) | **eigen opslag** (sluit aan bij de regel onder een beurt) | Tegenover **online reservekopie** (rb:63): zegt beter waarom je het wilt, maar het is meer dan een kopie (het synchroniseert tussen apparaten) |
| W26 | De eigen versie die niet gedeeld is | "Niet gedeeld/<tijd>" (152, 158), "_bewaard/" (P18), "Je versie staat apart" (212) | **je eigen kopie**, met de plek als "bij Niet gedeeld in je project" | – |
| W27 | De inhoudsopgave van het team | "Index", "_system/Index.md", "een bestand van het team", "Aanvulling" (`copy.ts:1336`, `:1341`; 143, 147) | **inhoudsopgave van het team**; "Aanvulling" wordt "komt erbij" | De weergave zelf: C1 |
| W28 | Wie een project ziet | "Alleen jij" / "Projectteam" / "Delen met team" / "zichtbaar voor je team" (`copy/project.ts:22–32`, `copy/global.ts:86–91`) | Hangt af van C3 | – |
| W29 | De plek in de instellingen voor naam en agent | Tabblad "Breinen" (103), "Instellingen › Breinen" in foutzinnen (`copy/team.ts:37`), op de server "Instellingen" | Tabblad "Mijn agent" (of "Jij en je agent"); de foutzin noemt die plek, app en server gelijk | – |

Herkomst van de woordenlijst: W1 ra:31, ra:52, rb:18, rb:21, rd:17; W2 rb:28; W3 rb:61; W4 rb:28, rb:90;
W5 ra:18, rb:12, rc:16, rd:15; W9 rd:29, rd:33; W10 rc:46; W11 rc:48; W12 rb:19; W16 ra:25, rb:22; W17 ra:16, rb:26;
W18 ra:22, ra:29; W19 rb:62, rc:26; W20 rb:49; W22 ra:55, rb:34; W25 rb:63; de lijsten "Woorden voor hetzelfde" van alle
vier de reviewers; gt:11, gt:23. Bouwwoorden: ra:13, ra:20, ra:38, rc:43, rc:47, G33.

**Woorden uit git en de bouw die in beeld staan**

| Woord | Waar | Voorstel |
|---|---|---|
| "repo", "repository", "git@-adres", "SSH-link" | `copy.ts:1166` (20, 89); `http.ts` (`link_invalid`, `link_unsupported`, `link_credentials`, `unrelatedRemote` in `messages.ts:89`) | "link"; "Plak de link die je van je beheerder kreeg; hij begint met https://" |
| "SSH-sleutel", "sleutelhanger", "ssh-add", "OpenSSH", "Services" | `messages.ts:40–56` (21, 22, 87, 88) | "je toegang tot de server"; per code een zin zonder commando (B1.3) |
| "vingerafdruk", "SHA256 … (ED25519)" | `copy.ts:1170–1172`, `link-field.tsx:138–154` (23, 90) | "server vertrouwen"; de code achter Technische details (A12) |
| "Branch main", git@-adres onder Technische details | 63, 209, 115, 212, 226 | weg; de link zoals geplakt (A21) |
| "Privérepo" | `copy.ts:1204` | W25 |
| "Synchroniseren", "vastgelegd", "logboek" | `messages.ts:38`, `:59`, `:81–84`; `copy.ts:1148` | "bijwerken", "wijziging" (W14, W22) |
| "_system", "_gedeeld", "_bewaard", "HARNESS", "10 Projects", "30 Resources", "Niet gedeeld/<stempel>" | bestanden (40, 42), paneel en @-menu (G57), deelkaart (143), uitkomsten (152, 158; `copy.ts:1378`, `:1392–1405`), `messages.ts:110–117` | geen mapnamen; "van je team", "bij je eigen bestanden", "je eigen kopie" (W26) |
| `AGENTS.md`, `USER.md`, `SOUL.md`, `Registry.md`, `Index.md`, `note-create.md`, `Klantmails.md`, ".md" | geschiedenis (30, 113, 122), Instellingen › Agent (`copy.ts:1118`, 102), droomkaarten (117), Bronnen (145), uitkomsten (152, 158), menu terugzetten (120), toestemming (224) | geen bestandsnamen; systeembestanden niet tonen (A10, A45); notities bij hun naam zonder ".md" en zonder datumvoorvoegsel |
| "regel 3" en paden in de uitkomst van een geheim | 158 (`copy.ts:1392–1405`) | "in de inhoudsopgave staat iets wat op een wachtwoord lijkt"; pad en regel achter Technische details |
| "Markdown" | "Projectmap · Markdown" (06), "Concept · Markdown" (143) | weglaten |
| URL van de AI-server ("Server https://…" met de naam van het onderdeel) | eerste start, `copy.ts:482`, `onboarding.tsx:74–78` (01–05) | weg uit het standaardbeeld, eventueel achter Technische details |
| "Engine", "Lokale server", "AI-engine", pad `/Users/…`, `~/BonzaiWork` | 50, 61, 101, 103, 105; `http.ts` | in een project alleen "Map: <naam> · Openen"; de rest achter Technische details (D2) |
| "skill(s)", "commando's" | 113, 140 | W19 |
| "Gebruikte Breinen: brein delen" (toolnaam) | stappen van de beurt (`lib/tools.ts`) | A45 |
| "type: meeting", `---`, `#`, `|---|`, "+", "3 regels ongewijzigd" | deelkaart (143, 144) | blijft letterlijk (vast); wat eromheen kan: C1 |
| "@ik", "📅 2026-12-19", "- [ ]" | bevestiging eigen taak delen (183) | blijft letterlijk (P39); wat eromheen kan: C1 |
| "release", "ondertekend" | Instellingen › Technisch (`copy.ts:703`, 105) | D2 |
| npx-opdracht voor de mailkoppeling | 102 | D3 |

---

## C. Besluiten voor de eigenaar van het product

**C1. Hoe toont de deelkaart (en de bevestiging bij een taak) het pad en de inhoudsopgave naast de letterlijke tekst?**
De reviewers en de tester willen opgemaakte tekst, geen paden, geen `_system/Index.md` als tweede notitie en geen "@ik"
(rc:29, rc:30, rc:31, rc:41, rd:43, gt:16; G73 "Aanvulling"). Vast staat dat de letterlijke tekst volledig en uitgeklapt
op de kaart staat (P30, P33, P39), en dat de knoppen dus onderaan staan.
- (a) De letterlijke tekst blijft het enige blok. Per notitie erboven één regel in gewone woorden: naam en plek ("Nieuwe
  notitie 'Antwoorden op veelgestelde vragen', bij Vergaderingen van het team"), het pad klein eronder; bij de
  inhoudsopgave "Komt erbij in de inhoudsopgave van het team: één regel"; bij een taak "Je team ziet '@ik' als <naam>".
  Kost: klein (teksten en een regel per notitie).
- (b) Een opgemaakte leesweergave als standaard, de letterlijke tekst eronder; "Delen" pas als beide gezien zijn.
  Kost: middel, en raakt de regel waar de security-reviews op rusten (twee weergaven kunnen verschillen).
- (c) De inhoudsopgave niet als notitie op de kaart, maar door de server laten bijwerken. Kost: middel; strijdig met
  "wat op de kaart staat is wat er gaat".

Advies: (a). Het lost het onbegrip op zonder de eis te raken.

**C2. Wat kan de gebruiker na delen terugdraaien?**
Een gedeelde eigen taak is niet terug te halen naar de eigen lijst, en een nieuw gedeelde notitie is niet weg te halen
bij het team (P42: geen bestand weghalen). De tester liep hier vast (gt:21, gt:25), en rc:32 en rd:44 willen op de kaart
zeggen of het terug kan; het voorstel "Je kunt het later terugzetten" (rc:32) klopt niet voor een nieuwe notitie.
- (a) Zo laten en het vooraf eerlijk zeggen, op de kaart en in de bevestiging: "Terughalen kan niet; je kunt de notitie
  later wel aanpassen." Plus A36 en A38. Kost: klein.
- (b) Een actie "Terug naar mijn lijst" voor een taak (haalt de regel bij het team weg en zet hem in de eigen lijst), als
  deelactie met bevestiging. Kost: middel (server, app, demo, tests, security-review).
- (c) "Weghalen bij het team" voor een notitie die de gebruiker zelf deelde, als deelactie met bevestiging. Kost: middel
  tot groot (raakt werk van collega's die erop voortbouwden).

Advies: (a) in deze fase; (b) na de MVP als gebruikers erom vragen.

**C3. Hoe verhouden "Alleen jij" (wie het project en zijn gesprekken ziet) en de teamkennis (waar gedeelde notities heen gaan) zich?**
In een project met teamkennis staat "Alleen jij" en "Alleen jij ziet dit project, de sessies en de bestanden", terwijl
`/delen` naar het team gaat en notities van collega's binnenkomen (rb:20, gt:27, 44, 46). In de echte app is elk project
privé en is "Delen met team" vergrendeld met "Je project blijft privé"; alleen de demo laat het aanzetten, met een team
waarvan je het enige lid bent (gt:10; A69).
- (a) Beide houden, met eigen namen en één regel elk: "Je gesprekken en bestanden: alleen jij" en "Teamkennis: ontvangt
  van en deelt met het team van <project>". De pil in de kop toont beide. Kost: klein.
- (b) De keuze voor zichtbaarheid weghalen tot uitnodigen bestaat; de pil zegt "Alleen jij" zonder teamkennis en "Deelt met
  het team" met teamkennis. Kost: klein tot middel (een zichtbare verandering, zonder schakelaar volgens het plan).
- (c) Eén begrip: een project met teamkennis is een teamproject. Kost: groot (wat gesprekken van een ander zien betekent,
  bestaat nog niet).

Advies: (b). Gesprekken zijn in het nieuwe model altijd privé; de keuze die nu in beeld staat doet live niets.

**C4. Welke naam krijgt de kennis van het team?**
Nu "gedeelde laag", "brein", "teambrein", "gedeelde map" en "plek" (W1). Opties: "teamkennis" (zegt wat het is, geen
uitleg nodig), "teambrein" (sluit aan bij "brein" in de rest van het product en bij wat de beheerder aanmaakt), of
"kennis van je team" (lang, maar het gewoonst). Kost: elk even groot (teksten). Advies: **teamkennis**; de UX-expert kan
het later nog wijzigen, maar de bouwer heeft nu één woord nodig om alle zinnen gelijk te trekken.

**C5. Wordt Mijn agent één pagina?**
Nu zijn er twee: `#/brein` ("Agent": voorkeuren, werkwijzen, geschiedenis) en `#/p/p-mijn-brein` ("Mijn agent" als project
met sessies en tabbladen) (rb:61, 113, 220). (a) Twee pagina's houden, met één naam, verwijzingen over en weer en zonder
de projectonderdelen (A19). Kost: klein. (b) Eén pagina met tabbladen. Kost: groot. Advies: (a).

**C6. Vult de app naam en e-mail voor het team vooraf in?**
De deelkaart vult ze uit de instellingen van git op de computer als ze in BonzaiWork ontbreken (G84), wat het contract
(R9, P27) niet wilde; in de demo staat "Jij" (rc:49, 163, 111). (a) Leeg laten en één keer vragen. Kost: klein.
(b) Voorstellen uit de computer, zichtbaar als "voorstel, nog niet bewaard" (A47). Kost: klein. (c) De naam van het
account voorstellen. Kost: middel (er is geen account in de app). Advies: (a); het team ziet deze naam blijvend.

**C7. Een knop "Laat de agent samenvoegen" bij een conflict na delen?**
rc:44 vraagt een knop bij "Niet gedeeld: … Vraag de agent beide samen te voegen en deel opnieuw." Het plan zet hulp bij een
conflict na de MVP (§8, §9a O). (a) Geen knop; de zin blijft. Kost: geen. (b) Een knop die een gesprek met die opdracht
start (zoals "Vraag de agent" bij een geheim, `cards.tsx`). Kost: klein. Advies: (b) mag als het plan dit niet als "hulp
bij samenvoegen" telt; dat beslist de eigenaar.

---

## D. Buiten dit plan

Schermen en onderdelen die fase 1 tot en met 6 niet bouwden of veranderden. Eén rij per onderdeel.

| # | Onderdeel | Bevindingen | Herkomst |
|---|---|---|---|
| D1 | AI-toegang, toegangscode, verbruik en budget | "Bonzai Gateway" en "Geen key" rechtsboven en in de lijst (06, 10, 100), slot bij "Geen key" zonder volgende stap; amberen stip zonder tekst bij het tabblad Toegang; sectie "Key" met één rij "Key"; een pulserende balk bij "€ 0,00" zonder budget (`components/ui/progress.tsx:43`); "Budget verhogen" leidt naar een plek zonder die actie en zegt niet wie het kan (`message-view.tsx:250`); "Key bekijken" | ra:21, ra:24, ra:36, rb:29, rb:30, rb:41, rb:87, rd:28 |
| D2 | Technische instellingen (app en project) | "Engine", "Lokale server", volledig pad open in beeld; "Activiteitenlog"; "Automatisch bijwerken komt met de eerste ondertekende release"; label gelijk aan knop "Demo opnieuw beginnen" | rb:35, rb:36, rb:56, rb:58 |
| D3 | Koppeling met mail en agenda | De opdracht voor de koppeling open in beeld (C3); de regel "De agent leest alleen …" | rb:47, rb:52 |
| D4 | Routines | "Routines openen: Taken die je agent …" ("Taken" botst met de takenlijst); technische modelnaam; routinenamen van de server ("Agent: ochtend") niet vertaald | rb:50, rb:51 |
| D5 | Dromen en voorkeuren | "Pas na jouw klik staat het in USER.md of SOUL.md" en drie regels uitleg; bestandsnamen als chip op droomkaarten; link "Agent" op de pagina Agent zelf; twee zinnen voor "telt daarna mee"; geen regel dat dromen uitgezet is | rb:48, rb:70, rb:71, rb:72, rb:73 |
| D6 | Chat buiten het delen | "Opnieuw" bij een onbereikbare server; toestemming om een ander project te lezen zegt niet dat het team van dit project het ziet, heeft geen sneltoetsen en toont "retouren.md"; Bronnen heeft titel én beschrijving | rb:88, rb:91, rb:92, rb:93, rc:39 |
| D7 | Projectkop en instellingen van een project van vóór dit plan | Blauwe hoofdknop "Nieuw project" in de kop van elk project (P7); "→ Verder met:"; lege toestand Gesprekken zonder knop; "Uitvoermodus" met drie namen; "Overzicht" op elk subtabblad met wisselende inhoud; beschrijving onder Zichtbaarheid; een kop met "#" in Instructies; "Opnieuw controleren" | ra:17, rb:14, rb:15, rb:16, rb:23, rb:24, rb:25, rb:27 |
| D8 | Voor jou en Taken: de agent van Vandaag | "6 taken … staan nog als gewone tekst" met "Opruimen"; pad met map en extensie in samenvattingen; kaart van agent die uit staat (uitleg, "breinen", menupad naast knop); "Taak toevoegen" weg zonder reden; lege Taken met "checkbox in een brein"; "Dag afsluiten" zonder ongedaan maken; "Dagplan · 3 blokken"; "Voeg context toe met @"; "Stoppen" op de vraagkaart; nieuwe voorkeurs- en droomkaart onder "Nog 6"; bestandsnaam met pad op een kaart | rd:16, rd:18, rd:21, rd:22, rd:23, rd:27, rd:31, rd:37, rd:38, rd:39, rb:83, rb:84 |
| D9 | Ontwerpsysteem, app-breed | Koppen van 30–36px (V1: hoogstens 20px) op eerste start, vensters en paginatitels (`overlay.tsx:83`, `onboarding.tsx:69`); amberen tellers bij "Voor jou" en "Taken" ook als er niets dringends is (V2) | ra:14, ra:23 |

---

## E. Kan

Rijen "kan" die niet in A, B, C of D zijn opgegaan.

| # | Scherm | Wat | Herkomst |
|---|---|---|---|
| E1 | Eerste start | Hier al kiezen of het project met het team werkt (wens van de tester) | gt:9 |
| E2 | Nieuw project, Van je team | Na het ophalen in het nieuwe project uitkomen (met "Bekijken" in de melding) in plaats van op Instellingen › Brein; het link-veld even hoog als de andere velden | ra:37, ra:43 |
| E3 | Instellingen › Brein (project) | "Nu bijwerken" op de statusregel in plaats van rechts in de balk; lege geschiedenis die uitnodigt; "Weghalen" als eigen rij buiten Technische details; nieuwe wijzigingen van het team markeren; "Ongedaan maken" of de vorige link na weghalen | rb:32, rb:34 (deel), rb:40, rb:78, rb:81 |
| E4 | Instellingen (app) | Sectiekop gelijk aan tabblad weglaten; "Agent (Voor jou en Taken)" wordt "Voor jou en Taken"; rij "Mijn agent · Openen" zonder pad; chip "Van BonzaiWork 1.0.0" naar het menu | rb:42, rb:43, rb:53, rb:55 |
| E5 | Mijn agent | Uitleg "Wat in elk project meetelt …" weg; "1 notitie · er is niets verloren · …" als zin; "Actie nodig" in één vaste kleur per betekenis | rb:65, rb:68, rb:69 |
| E6 | Terugzetten | "Ongedaan maken" in de melding na terugzetten; in de bevestiging voor het team noemen welke wijziging en dat het weer terug kan | rc:14, rc:18 |
| E7 | Chat, delen | `/delen` als gewone zin in het gesprek in plaats van als grote kop; de uitzondering op T4 met regel-id in het commentaar van de kaart; label "Nieuw" plus zin "Nieuw: …" één keer; "Als Jij" wordt "Gedeeld als …"; na delen een weg naar de gedeelde notitie | rc:28, rc:33, rc:37, rc:42 |
| E8 | Taken | Aftellen bij "gaat zo naar het team"; onder "Te laat" alleen de datum; tijd bij uitgeklapte afgevinkte taken ("afgevinkt 03:40") en het projectpictogram; het bevestigingsvenster voor een eigen taak zonder titel én beschrijving | rd:26, rd:40, rd:35, rd:42, rd:45 |

---

## Telling

| Deel | Punten |
|---|---|
| A | 70 (A1–A70) |
| B1 | 13 plekken |
| B2 | 29 zaken in de woordenlijst, 19 rijen met woorden uit git en de bouw |
| C | 7 besluiten |
| D | 9 onderdelen |
| E | 8 bundels (26 rijen) |

Alle 124 rijen "moet" en 82 rijen "kan", de 21 rijen van de gebruikerstest (drie daarvan zonder bevinding) en de 27 opgespaarde punten
(P16, P18, P35, G10, G21, G31, G32, G33, G34, G40, G41, G42, G45, G49, G52, G57, G58, G68, G69, G73, G77, G83, G84, G88,
G91, G92, G94) staan hierboven, de meeste samengevoegd. Van G91 valt alleen het deel over de app in deze fase; de rest
zegt zelf fase 8. P28, P30, P33, P36 en P39 zijn gebruikt als vaste grens (C1, C2, A50).

**Werk voor A en B samen.** A: 47 klein, 23 middel, 0 groot. B1: 6 klein, 6 middel, 1 groot (B1.3: de server moet bij elke
toestand een code meegeven, de app per code een zin, en de demo dezelfde codes). B2 zelf is geen bouwwerk; het toepassen
van de woorden zit in A5 en B1 en is samen ongeveer een middel per groot tekstbestand (`copy.ts`, `copy/*.ts`,
`messages.ts`). Ruwe optelling: 53 klein (een paar uur elk) en 29 middel (een dag elk), plus één groot. Dat is ruim meer
dan de 3 tot 4 dagen die het bouwplan voor fase 7 noemt. Werk dat het meeste oplevert per dag: A5 met B2, B1.3, A15, A36/A37, A39/A40.

## Wat niet klopt met de code of met elkaar

1. **Terugzetten "lukt" alleen in de demo** (gt:21, "blokkeert"). De demo bewaart geen oude versies (G92) en controleert
   niet of terugzetten een notitie zou weghalen (`app/backend/demo/team-layer.ts:76–83`); de server weigert dat met
   `would_remove`. Wat de tester zag, is een fout van de demo, geen fout van de server (A36). Het onderliggende ontwerp
   (niets terug te halen) staat in C2.
2. **"Delen met team" bestaat alleen in de demo.** Demo: `sharing`, `members` en `recordings` aan (`app/backend/demo/index.ts:63`);
   echt: uit, elk project privé (`app/backend/live/index.ts:243–246`, `:721`). Bevindingen rb:20, gt:10 en gt:27 gaan dus deels
   over iets wat de echte app niet heeft (A69, C3).
3. **Conflict op de inhoudsopgave** (rc:43, 152, 162) komt alleen in de demo voor; de server voegt aanvullingen op de Index
   altijd samen (G83).
4. **"Opnieuw proberen" na een gewijzigde server** lukt in de demo na één klik (202); of de echte server dat ook doet, heb
   ik niet kunnen nagaan (A24).
5. **"Bijgewerkt 2 minuten geleden"** na ophalen (ra:33) is een vaste waarde in de demo (`brains.ts:157`), geen fout in de
   app.
6. **Commentaar en code verschillen.** `history.tsx` zegt dat gemaakte bestanden uit de rij gaan; `entryNotes`
   (`model.ts:93–95`) filtert alleen op `.md` (A10). `app/lib/errors.ts:6` zegt dat de client de codes van de server
   vertaalt; `http.ts:177` geeft voorrang aan de zin van de server (`userMessage`) (B1.2).
7. **Een melding in de test tegenover het beeld.** gt:28 zegt dat bij "dit is geen link" geen woord staat; beelden 20 en 89
   tonen wel een zin. Die verschijnt pas na Enter (de test van de link); tijdens het typen staat de knop grijs zonder
   reden (A7).
8. **Voorstellen die tegen het plan ingaan.** rb:54 wil "Share /share" verbergen; het plan houdt beide namen (P37); dat wordt
   één rij met beide (A26). rc:32 stelt "Je kunt het later terugzetten" voor; voor een nieuwe notitie klopt dat niet (P42).
   rc:44 vraagt een knop om samen te voegen; het plan zet hulp bij een conflict na de MVP (C7). rc:29–31, rc:41, rd:43 en
   gt:16 vragen opmaak, weglaten of inkorten op de kaart; dat kan niet (C1).
9. **Bevindingen die elkaar tegenspreken in hun voorstel.** Voor een chat kiezen ra en rb "sessie", rd "gesprek", rc laat het
   open (W5). Voor de code van de AI-toegang kiest ra "toegangscode", rb en rd "sleutel" (W17). Voor de teamkennis noemt ra
   "teambrein", rb "teamkennis" (W1, C4).
10. **Kleine verschillen in regelnummers of oorzaak.** rd:24 noemt de aria van "Afvinken" in `copy.ts`; de knop "Klaar" op
    Start hier is `copy.ts:78–79`. De Engelse chips (ra:19) komen uit de meegeleverde commando's van de harness
    (`packages/bonzaiwork-harness/harness/commands/`) en in de demo uit `brains.ts:91–92`, niet uit de app. De tekst
    "en en Index" (gt:17) komt van een demotitel die na zeven woorden op "en" eindigt (`replies.ts:54`), niet van
    `listNames`.
11. **Uitkomsten zonder beeld.** De zinnen voor `unsafe_path`, `too_large`, `not_clean`, `no_access`, `layer_gone`,
    `hidden_characters` en `unknown` bij delen, en `read_only`, `no_access`, `refused_hidden_characters`, `refused_too_long`,
    `refused_content`, `not_in_list` en `share_failed` bij taken heeft niemand in beeld gezien (rc, rd "Niet bekeken"). Ze
    staan in de tekstbestanden; ze gaan mee in de lijst voor de UX-expert, maar zijn niet beoordeeld.
