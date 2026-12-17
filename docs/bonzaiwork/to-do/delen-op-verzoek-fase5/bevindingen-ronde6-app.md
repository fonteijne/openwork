# Fase 5: bevindingen van de reviews op de vierde ronde van de app (`650b151c0..9c364eb4c`)

De principes-review had geen punten die moeten. De review op juistheid vond geen weg waarlangs de gebruiker akkoord
geeft op iets wat hij niet zag: delen met een ingeklapte notitie kan niet, de knop onder een verborgen antwoord is
niet te bedienen, en het akkoord stuurt de versie van wat de kaart toonde. Wat overblijft gaat over scrollen, focus
en wat het scherm zegt.

Elke oplossing krijgt een test die de volgorde naspeelt en eerst faalt.

## Y. Review op juistheid

Y1. **De wachttijd verstrijkt terwijl de kaart niet te zien is** (`features/brain/share-card.tsx:217-221`, de timer
van `settling`; `features/chat/chat-view.tsx:765`, het antwoord blijft gemount met `hidden`; `:377-380`,
`showShareCard`). Een voorstel verschijnt, de gebruiker gaat binnen een seconde naar Bronnen, wacht en klikt
"Bekijken en beslissen": de kaart komt in beeld met "Delen" al actief. Hetzelfde met een gewijzigd voorstel dat
binnenkomt terwijl Bronnen open staat. De wachttijd begint (opnieuw) op het moment dat de kaart zichtbaar wordt.

Y2. **Na "Bekijken en beslissen" valt de focus op `<body>`** (`features/brain/cards.tsx`, `SharePendingLine`;
`chat-view.tsx:377-380`). De knop zit in de regel die verdwijnt. Zet bij het onthullen de focus op de kop van de
kaart (`tabIndex={-1}`, zonder scrollen), zodat Tab daarna door de kaart loopt en een schermlezer de kaart noemt.
Alleen op deze handeling van de gebruiker; de kaart steelt nergens anders focus.

Y3. **Terug naar een chat met een open voorstel opent bij de laatste vraag, niet bij de kaart**
(`chat-view.tsx:211-223`): de `useEffect` die alles terugzet draait na de `useLayoutEffect` van de kaart, die de
kaart al had aangewezen. Gemeten: chat A → chat B → chat A geeft de laatste vraag op 32 px en de kaart op 290 px; na
herladen gaat het goed omdat de berichten dan later laden.

Y4. **Terug naar Antwoord kan bovenaan de chat uitkomen** (`chat-view.tsx:298-311`): een voorstel verscheen terwijl
Bronnen open stond, daarna verdween de kaart (elders beslist, of een kaart van het brein gaat voor); de tak voor
onthullen scrollt dan niet en keert terug met `scrollTop` 0. Neem die tak alleen als de kaart er nog is.

Y5. **Een nieuwe vraag vanuit Bronnen wordt niet gevolgd** (`chat-view.tsx:388-389`): `send` zet de weergave op
Antwoord zonder de aanwijzing naar de kaart te wissen; de eerste plaatsing gaat naar de kaart en het lopende
antwoord wordt niet gevolgd.

Y6. **Twee vensters: "Niet gedeeld" en een actieve kaart voor hetzelfde voorstel** (`features/brain/share-model.ts:266-277`,
`shareLines`; `share-declined.ts`). Toon geen regel "Niet gedeeld" voor een voorstel dat nog in de lijst van de
server staat; de server is de waarheid.

Y8. **Spaties aan het eind: alleen spatie en tab** (`share-model.ts:109-113`). Een wijziging van alleen een harde
spatie of een andere witruimte aan het eind leest nog als twee keer dezelfde regel. Markeer elke witruimte aan het
eind van een gewijzigde regel.

Y9. **Een regel met een tijd vóór de eerste bekende beurt verdwijnt** (`share-model.ts:287-296`); er kan een klein
klokverschil zijn tussen server en engine. Is er geen verborgen beurt vóór, dan valt zo'n regel onder de eerste
beurt.

Y10. `share-declined.ts`: `readDeclined` schrijft tijdens het renderen; een verlopen regel verdwijnt pas bij een
nieuwe render; de reset van de demo waarschuwt de luisteraars niet.

Y11. `cards.tsx`, `SharePendingLine`: bij een voorstel dat bezig is, staat er "Bezig met delen…" met de knop
"Bekijken en beslissen" terwijl er niets te beslissen valt. Toon de regel alleen bij een open voorstel.

### Besluit van de regie, geen werk

Y7. De kaart blijft staan voor een voorstel uit een beurt die na terugdraaien verborgen is. Dat blijft zo: het
voorstel staat op de server en de kaart toont volledig wat er gaat; de gebruiker kan "Niet delen" kiezen.
Geen migratie van de oude sleutel in `localStorage` (nog niet uitgeleverd). Geen feature flag (plan: geen
schakelaar).

## A. Principes-review (kan; neem mee wat eenvoudig is)

A1. Zie Y11.
A2. `chat-view.tsx`: `toItems` draait twee keer (op `visible` en op alle `messages`) alleen voor de begintijden van
de verborgen beurten; `visible` is een begin van `messages`.
A3. Twee testbestanden zoeken elk op hun eigen manier dezelfde chat in de demo
(`backend/demo/delen.test.ts`: `seededChats`, `chatWithTwoQuestions`; `features/chat/chat-view.test.tsx`: de
`beforeAll`). Eén testhelper naast de demo.
A4. `chat-view.tsx`: `offerJump` staat tussen de uitleg van `place` en `place` zelf.
