# Teamkennis in de eerste release

Besluit van 18 december 2026 ([OV-01](spec.md#voor-de-eerste-release)), vastgelegd in [het besluit over de eerste release](../../kennisbank/knowledge/besluiten/platform/eerste-release-persoonlijk.md). Beheerder: de eigenaar van BonzaiWork. De code is gelezen op `986ab2457`, 25 december 2026; de eerste versie van dit document is van 18 december 2026. De vlaggen gelden voor de lokale, zelfbeheerde BonzaiWork-server, niet voor OpenWork Cloud. BonzaiWork heeft hiervoor geen verbinding met Den nodig.

| Sleutel in het register | Omgevingsvariabele | Standaard | Wat uit betekent |
|---|---|---|---|
| `bonzaiworkTeamKnowledge` | `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE` | Uit | Geen gedeelde laag in projecten, geen delen met het team, geen teamtaken en geen automatische teamupdates. |
| `bonzaiworkPersonalRemote` | `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` | Uit | My agent bewaart notities en Git-geschiedenis op dit apparaat. De app verbindt niet met een externe opslag voor My agent. |

- De server leest de variabelen alleen bij de start. Een ongeldige waarde geeft de standaard: uit.
- Een route die uit staat, antwoordt `404 feature_disabled`. De app stuurt bij het testen van een link en het vertrouwen van een server `kind: "shared"` of `kind: "personal"` mee, zodat de server per soort kan weigeren ([plan.md §7.2](plan.md#72-routes)).
- Staat teamkennis aan, dan werkt `bonzaiworkRootChats` niet ([project-chat-root](../project-chat-root/spec.md)).
- De andere releasevlaggen staan in [releaseschakelaars](../releaseschakelaars/spec.md). Hoe de schakelaar gebouwd is, staat in [plan.md §10](plan.md#10-schakelaars-en-koppelpunten).

## Wat blijft werken

My agent, lokale projecten, werkwijzen en eigen taken blijven beschikbaar. Git legt de geschiedenis lokaal vast, ook als er al een externe opslag gekoppeld was. Een koppeling of opgeslagen adres wordt niet gewist. Teamkennis die al op schijf stond, blijft bewaard: de server maakt alleen de door de app aangebrachte contextlaag los. Lukt dat niet veilig, dan blokkeert de server nieuwe agentverzoeken voor de betreffende werkmap (`team_context_blocked`) in plaats van de oude context te laden. Eerdere berichten en notities worden niet herschreven. Een dagplan met verborgen taken blijft ongewijzigd zolang teamkennis uit staat; eigen taken blijven beschikbaar. Als lokaal vastleggen mislukt, blijft die fout zichtbaar bij My agent.

Kaarten met een belofte uit een notitie zijn verborgen en worden niet nieuw voorgesteld, ook als het een eigen notitie was: de opslag onthoudt niet uit welke notitie de tekst kwam. Ze blijven op schijf. Beloftes uit mail blijven werken.

Verwijdert de gebruiker een project terwijl teamkennis uit staat, dan blijft de opgehaalde kopie van het team met haar regel in de lijst van breinen op schijf.

## Wat weg is in de app

Met teamkennis uit zijn deze onderdelen weg, niet op slot: de tab "Members", "Start from" en de zichtbaarheid bij een nieuw project, de pillen voor zichtbaarheid en teamkennis, de rij "Who can see this project" in de instellingen van een project (ook in het overzicht), "Visibility" in het menu van een sessie, `/share` en `/delen`, deelkaarten, de vraag van `/delen` en toestemmingen om een ander brein te lezen, "Other projects" bij Access, de keuze van breinen in een routine, "Team knowledge" in Updates, "From your team" bij Files en "Team tasks". De groep "Team knowledge" in de instellingen van een project heet dan "Your history". De volledige eis is [spec.md](spec.md) FR-092.

## Als een project niet opengaat

De server weigert een map (`503 team_context_blocked`) als hij de oude contextlaag niet veilig kan weghalen. Dat gebeurt bij een ongeldig configbestand van de engine in de projectmap, een dubbele sleutel daarin, een configbestand of `.opencode`-map die een koppeling is, of een commando van het team dat de gebruiker aanpaste. De app toont "Bonzai couldn't prepare this project safely. Reopen the project and try again."

Herstel het bestand of haal het aangepaste commando weg. De server probeert het bij het volgende verzoek opnieuw, zonder herstart (spec FR-094, RG-35).

## De schakelaar proberen

- Start de app of lokale server zonder `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`. Na de start geeft `GET /bonzaiwork/brains/capabilities` met een clienttoken `teamKnowledge: false` en verschijnt er geen teamkennis in de app. Maak een lokaal project en controleer of een eigen wijziging in de geschiedenis verschijnt.
- Start voor een interne test de lokale server opnieuw met `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE=true`. De API meldt `teamKnowledge: true` en een bestaande laag kan weer worden gekoppeld zonder de kloon opnieuw te maken. Zet de waarde op `false` of verwijder hem en herstart om terug te gaan. Werk voor die test met een testprofiel, niet met een gedeeld team waarvan iemand anders uitgaat.
- De desktopstart zet `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` altijd op `false`, ook als de teamschakelaar aan staat. Alleen een losse testserver kan de oude externe opslag met die tweede vlag expliciet inschakelen. De app gebruikt de servercapabilities; een ontbrekend antwoord zet beide functies uit in de UI.
- In de demo staan beide functies aan. `?teamKnowledge=0` en `?remotePersonalStorage=0` zetten ze daar uit.
- `apps/bonzaiwork/scripts/smoke-packaged.mjs` controleert de ingepakte app: zonder teamvlag, en met de andere vlag op `true`, moet `capabilities` voor beide `false` geven.

Deze desktopbuild heeft geen updater of updatefeed. Hoe de app wordt geïnstalleerd en bijgewerkt, staat in [desktop-en-verpakking](../desktop-en-verpakking/spec.md). De release met teamkennis en het updatekanaal zijn apart werk; voor teamkennis blijft de [lijst voor de livegang](plan.md#11-lijst-voor-de-livegang) gelden.
