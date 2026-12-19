# Fase 5: bevindingen van de reviews op de app na de gebruikerstest (`bd598dbfa..fc60e0351`)

In deze ronde verhuisde de deelkaart van de dock naar de chat zelf, werkt "Delen" pas als niets meer ingeklapt is,
en hangt de regel over een deelpoging aan zijn beurt. Twee reviews keken ernaar.

## A. Review op juistheid (met de eis: de gebruiker geeft nooit akkoord op iets wat hij niet zag)

Elke oplossing krijgt een test die de volgorde naspeelt en eerst faalt.

V1. **`scrollIntoView` schuift in een laag venster de hele app omhoog** (`features/chat/chat-view.tsx:778-783`,
`onShown`; hetzelfde in `features/brain/share-card.tsx:225`, `showFirstFolded`). `scrollIntoView` scrollt ook
voorouders met `overflow-hidden` mee: bij 1100×650 schoof het hoofdpaneel 141 px en `<html>` 56 px. Het kruimelpad
en de tabs staan dan buiten beeld en komen niet terug, ook niet als de kaart weg is; de dock schoof mee omhoog.
Zet alleen de `scrollTop` van de scroller van de chat, zoals `place()` doet; nergens `scrollIntoView`.

V2. **Een notitie die niet in beeld was, telt toch als gezien: Enter deelt alles** (`share-card.tsx:220`,
`canShare`; `:273-277`, de kaart met `tabIndex={0}` en Enter). Een klik op de naam van de eerste notitie geeft de
kaart focus; Enter deelde daarna beide notities terwijl de tweede en de knop "Delen" buiten beeld stonden.
**Besluit van de regie:** de deelkaart heeft geen sneltoetsen op de kaart zelf meer (geen Enter voor delen, geen
Esc voor niet delen). Akkoord kan alleen met de knop "Delen", die onderaan de kaart staat, na alle notities; met
het toetsenbord kom je er met Tab, en focus op de knop brengt hem in beeld. De kaart zelf is niet meer focusbaar.
De wachttijd van een seconde na verschijnen of wisselen blijft. Toets: Enter of Esc op of in de kaart doet niets
tenzij de focus op een knop staat.

V3. **In de weergave Bronnen staat een open voorstel nergens** (`chat-view.tsx:774`: de kaart staat alleen in de tak
Antwoord; `:865`: `BrainCards` toont het voorstel niet meer). Toon in de dock, in elke weergave waarin de kaart niet
in beeld is, één regel dat er een voorstel om te delen wacht, met een knop die naar de kaart brengt (naar Antwoord
en naar de bovenkant van de kaart). Geen tweede kaart.

V4. **Antwoord → Bronnen → Antwoord bouwt de kaart opnieuw op** (`cards.tsx:343-344`): wat uitgeklapt was, de
ingevulde naam en e-mail en de wachttijd gaan verloren, en `onShown` vuurt opnieuw. Houd de staat van de kaart vast
zolang hetzelfde voorstel (id en versie) getoond wordt, of houd de kaart gemount. Verwant: `onShown` loopt in een
passief effect terwijl `place()` uit layout-effects komt; opent een chat met een open voorstel, dan mag het niet van
de laadvolgorde afhangen waar de pagina eindigt: de bovenkant van de kaart.

V5. **Na terugdraaien schuiven regels van verborgen beurten onder een zichtbare beurt** (`share-model.ts:273-279`,
`turnOfShare`; `chat-view.tsx:225`): `turnStarts` komt alleen uit de zichtbare beurten; een tijd vóór de eerste
begintijd valt onder beurt 0, een tijd na de laatste onder de laatste zichtbare. Een regel waarvan de beurt niet
zichtbaar is, wordt niet getoond.

V6. **De opslag van afgewezen voorstellen is te grof** (`share-declined.ts:16`, `:66`): de sleutel is alleen het id
van de chat, zonder project; er wordt nooit opgeruimd; in de demo houden ingezaaide chats na een reset hun id, zodat
een oude regel in een verse chat verschijnt. En "Gedeeld"-regels verdwijnen na de bewaartermijn van de server
terwijl "Niet gedeeld"-regels voorgoed blijven. **Besluit van de regie:** een regel "Niet gedeeld" blijft even lang
als de server een uitkomst bewaart (`SHARE_OUTCOME_VISIBLE_MS`); ouder wordt bij het lezen opgeruimd. De sleutel
bevat het project en de chat. De reset van de demo wist ze.

V7. **De knop "Naar nieuwste bericht" ligt in een laag venster over de tekst van de kaart**
(`chat-view.tsx:804-819`) en vangt klikken op wat eronder ligt (bijvoorbeeld "Alles tonen"). Zolang de deelkaart in
beeld is, toont de chat die knop niet (of hij staat waar hij niets van de kaart bedekt).

V8. Demo (`backend/demo/replies.ts`, `chatSubjects`/`follow`): `answer.includes(subject.label)` kiest een label dat
deel is van een ander label ongevraagd mee; een leeg label wordt altijd meegekozen; twee chats met dezelfde titel op
dezelfde dag overschrijven elkaars notitie omdat de titel nu het pad is.

V9. (klein) Een regel die alleen in spaties of tabs aan het eind verschilt, toont als weg en erbij met zichtbaar
dezelfde tekst. Maak het verschil zichtbaar (bijvoorbeeld een teken voor een spatie aan het eind van een regel in
een gewijzigde regel), zonder de tekst van de notitie zelf te veranderen.

## B. Principes-review

### Moet

W1. `hidden_characters` staat in de app (`backend/types.ts:553`, `backend/live/brains.ts:125`, `copy.ts:1395`)
terwijl de server hem op die commit nog niet stuurt. **Besluit van de regie:** blijft staan; de serverkant komt in
dezelfde push (de oplosronde van de server, D2). Geen werk voor de app, behalve: controleer bij het samenvoegen dat
de naam en de velden (`path`, `line`) gelijk zijn aan wat de server stuurt.

W2. Een tweede `noteTitle` in `features/brain/share-model.ts:178` naast die in `features/brain/model.ts:87`, met een
andere uitkomst (hoofdletter, `-`/`_` naar spatie). Gebruik de bestaande; moet de deelregel letterlijk zijn, leg dat
dan op één plek vast en noem de functie anders.

W3. `DeclinedShare` (`features/brain/share-declined.ts:11`) bewaart `decidedAt` en `projectId` zonder lezer. Haal
weg wat na V6 nog geen lezer heeft.

### Kan

W4. `parseDeclined` (`share-declined.ts:29`) heeft een eigen `JSON.parse` in try/catch; `readLocalJson` in
`lib/storage.ts:25` doet dat al.
W5. Na "Niet delen" staat er de blijvende regel én een melding rechtsonder: twee meldingen voor één feit. De melding
rechtsonder weg; bij "Niet meer delen" hetzelfde.
W6. `turnOfShare` (`share-model.ts:273`) is een aparte geëxporteerde functie met één aanroeper.
W7. `KEEP = 20` in `share-declined.ts:14` vervalt met V6 (een termijn in plaats van een aantal).
W8. `hasSharedLayer` in `backend/demo/brains.ts:638` herhaalt een vergelijking die op drie andere plekken staat.
