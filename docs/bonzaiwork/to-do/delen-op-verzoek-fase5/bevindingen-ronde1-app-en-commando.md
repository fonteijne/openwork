# Fase 5: bevindingen van de reviews op `952fdc9e0..73a9f5dc0` (contract, commando, app)

## A. Principes-review (DRY, YAGNI, KISS)

### Moet

A1. **`share.md` is een handkopie van `delen.md`** (`packages/bonzaiwork-harness/harness/commands/`, `harness.json`,
`src/files.ts`). Elke wijziging moet twee keer, met twee vingerafdrukken. Het bouwplan vraagt "één tekst, twee
namen". Eenvoudiger: één bestand `delen.md`; `share` wordt afgeleid op de plek die de commando's registreert of
in de engine zet (de generator `scripts/manifest.mjs`/`files.ts`), `share.md` gaat weg. Kan dat op die plek niet
(bijvoorbeeld omdat de engine een commando per bestand leest en de harness bestanden kopieert), meld dan precies
waarom en houd de kopie met de test.

A2. **`failureText` in `apps/bonzaiwork/src/features/brain/share-card.tsx:133-142`** is een tweede vertaling van
foutcode naar zin, naast `SERVER_MESSAGES` in `backend/live/http.ts:106-110` en de meldingen van de demo
(`demo/brains.ts`, `decideShare`). Gevolg: twee verschillende zinnen voor dezelfde code (`read_only`,
`proposal_not_found`). Het veld `reload` wordt nergens gelezen. Eenvoudiger: `failureText` weg, overal
`errorText(failure)`; de zinnen voor deelvoorstellen in de vertaling van de backend.

### Kan (neem mee wat eenvoudig is; zeg per punt wat je deed)

A3. `share-card.tsx:120-125` (`useRefreshShares`): `ATTENTION_KEYS` bevat `keys.shares` al; gebruik
`useRefreshAttention()` plus één regel voor `keys.files(projectId)`.
A4. `features/brain/cards.tsx:324` en `share-card.tsx:243-247`: `BrainCards` zoekt het voorstel al op; daarna doet
`ChatShareCard` (één aanroeper) dezelfde query en zoekactie nog eens. Direct `<ShareCard key={share.id} …/>`.
A5. `share-card.tsx:257-263` (`ShareTurnLine`) en `share-model.ts` (`shareForChat`): twee lussen voor "het nieuwste
voorstel van deze chat dat aan een voorwaarde voldoet". Eén functie.
A6. `share-model.ts` (`problemText`): een `switch` van tien takken die het gelijknamige item uit
`copy.share.problem` teruggeeft. Eén opzoeking.
A7. `backend/demo/brains.ts:375` (`DAY_MS`) naast `backend/types.ts:328` (`SHARE_OUTCOME_VISIBLE_MS`): één bron.
A8. `NOT_SHARED_FOLDER = "Niet gedeeld"` staat in `backend/demo/brains.ts:120` en in
`packages/bonzaiwork-brains/src/share.ts:123`. Eén constante in `@bonzaiwork/policy`. (Raakt de server: alleen
doen in overleg met de regie; anders laten staan en melden.)
A9. `backend/demo/brains.ts:123-133` (`versionOf`): een eigen hashfunctie in de demo; een teller of het id volstaat.
A10. Twee componenten heten `ShareCard` (`features/home/attention-cards.tsx:598` en
`features/brain/share-card.tsx`): hernoem die in Voor jou.
A11. `backend/demo/replies.ts`: `title` en `description` van de vraag hebben dezelfde tekst.
A12. `backend/live/brains.test.ts:32-43`: `wire` en `share` zijn identiek.

### Besluit van de regie, geen werk

A13. De reviewer noemt (kan) dat een deelvoorstel een eigen lijstroute heeft (`/shares`) maar beslist wordt op de
route van de voorkeuren (`/proposals/:id` met `share_`). Dit blijft zoals het contract zegt: de beslisroute met het
token van de host is juist het deel waarop het delen voortbouwt, en de lijst is een andere vorm dan een voorkeur.

## B. Correctheidsreview (code-review medium, met de eis "wat op de kaart staat is wat er gaat")

### Voor de app (`apps/bonzaiwork/**`)

B3. **Een voorstel kan tussen tonen en klikken van inhoud wisselen** (`share-card.tsx:243-246`, `queries.ts:168`).
`useShares` ververst elke 5 seconden. Komt er een nieuw voorstel in dezelfde chat (nieuw id) of verandert de inhoud
onder hetzelfde id, dan staat er een andere kaart op dezelfde plek; een klik of Enter net daarna keurt het nieuwe
goed, met de nieuwe `version`. De versiecontrole van de server beschermt alleen tegen een wijziging die de client
nog niet ophaalde. Eis: de gebruiker kan nooit akkoord geven op iets wat hij niet zag. Houd vast wat getoond is
(`id` en `version`); verandert een van beide, dan vraagt de kaart zichtbaar opnieuw om aandacht ("Het voorstel is
veranderd") en is de knop pas weer actief na een bewuste handeling of een korte wachttijd; de klik stuurt altijd de
versie die bij de getoonde inhoud hoort. Met een test die de wissel naspeelt.

B8. **Regeleinden in het verschil** (`share-model.ts:19-24`, `:33-49`). Een wijziging van alleen regeleinden
(`"a\nb"` naar `"a\nb\n"`, CRLF naar LF) geeft alleen "ongewijzigde regels" terwijl de bytes veranderen; een losse
`\r` telt in het verschil als regelbreuk maar `WholeText` toont hem als spatie. Eis: de kaart en de bytes zeggen
hetzelfde. De server weigert of legt regeleinden vast (de serverbouwer meldt wat hij koos); de app toont in elk geval
een verschil dat alleen in het regeleinde aan het eind zit als wijziging.

B11. `cards.tsx:324`: de deelkaart verbergt de herstelkaart van het brein. Is de gedeelde laag in conflict of fout,
dan ziet de gebruiker alleen de deelkaart en faalt het akkoord zonder uitleg.
B12. `share-card.tsx:254-265` (`ShareTurnLine`): de regel van een vorige poging blijft staan naast een nieuw open
voorstel.
B13. `demo/brains.ts:608`: het geschiedenisitem krijgt `chatId: null` in plaats van `found.chatId`.

### Voor de server (doorgegeven aan de serverbouwer)

B4. Onzichtbare tekens en tekens die de leesrichting omkeren in inhoud en pad: weigeren bij voorstel en akkoord.
B5. De auteur zit niet in `version`: een gewijzigde auteur tussen tonen en klikken moet het akkoord weigeren.
B9. Twee notities met hetzelfde pad in één voorstel: weigeren.
B6. `appends`: wat van de gebruiker bijkomt is precies de getoonde toevoeging; controles op het samenvoegsel.
B10. `share_`-id zonder `version`: `400 version_missing`, niet `404`.

### Besluit van de regie, geen werk

B1. `/delen` staat in de harness terwijl `brein_delen` nog niet bestaat: dat is de tussenstand van de werkbranch;
het hulpmiddel komt met de server in dezelfde fase, vóór de fase klaar is.
B2. De tak "dit project is zelf een brein" (`HARNESS/MAP.md` in de projectmap) is uit de commando's: zo bedoeld
(R16). Sinds fase 3 is een project een werkmap in het persoonlijke brein; een project als eigen brein bestaat niet
meer.
B7. Een ingeklapte notitie (meer dan 15 regels) kan goedgekeurd worden zonder hem open te klappen. Alle tekst staat
in de pagina. Blijft voorlopig zo; de regie legt de keuze (knop pas actief na openklappen) aan de gebruiker voor
bij het stoppunt, en de gebruikerstest kijkt ernaar.
B14. Geen feature flag: het plan zegt "geen schakelaar en geen oud pad ernaast" (V7).
