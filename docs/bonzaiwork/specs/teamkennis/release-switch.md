# Teamkennis in de eerste release

Besluit van 18 december 2026 ([OV-01](spec.md#voor-de-eerste-release)). Beheerder: `fonteijne`. De vlaggen gelden voor de lokale, zelfbeheerde BonzaiWork-server, niet voor OpenWork Cloud. BonzaiWork heeft hiervoor geen verbinding met Den nodig.

| Sleutel in het register | Standaard | Wat uit betekent |
|---|---|---|
| `bonzaiworkTeamKnowledge` | Uit | Geen gedeelde laag in projecten, geen delen met het team, geen teamtaken en geen automatische teamupdates. |
| `bonzaiworkPersonalRemote` | Uit | My agent bewaart notities en Git-geschiedenis op dit apparaat. De app verbindt niet met een externe opslag voor My agent. |

## Wat blijft werken

My agent, lokale projecten, werkwijzen en eigen taken blijven beschikbaar. Git legt de geschiedenis lokaal vast, ook als er al een externe opslag gekoppeld was. Een koppeling of opgeslagen adres wordt niet gewist. Teamkennis die al op schijf stond, blijft bewaard: de server maakt alleen de door de app aangebrachte contextlaag los. Lukt dat niet veilig, dan blokkeert de server nieuwe agentverzoeken voor de betreffende werkmap (`team_context_blocked`) in plaats van de oude context te laden. Eerdere berichten en notities worden niet herschreven. Een dagplan met verborgen taken blijft ongewijzigd zolang teamkennis uit staat; eigen taken blijven beschikbaar. Als lokaal vastleggen mislukt, blijft die fout zichtbaar bij My agent.

## De schakelaar proberen

- Start de app of lokale server zonder `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE`. Na de start geeft `GET /bonzaiwork/brains/capabilities` met een clienttoken `teamKnowledge: false` en verschijnt er geen teamkennis in de app. Maak een lokaal project en controleer of een eigen wijziging in de geschiedenis verschijnt.
- Start voor een interne test de lokale server opnieuw met `DEN_FEATURE_BONZAIWORK_TEAM_KNOWLEDGE=true`. De API meldt `teamKnowledge: true` en een bestaande laag kan weer worden gekoppeld zonder de kloon opnieuw te maken. Zet de waarde op `false` of verwijder hem en herstart om terug te gaan. Werk voor die test met een testprofiel, niet met een gedeeld team waarvan iemand anders uitgaat.
- De desktopstart zet `DEN_FEATURE_BONZAIWORK_PERSONAL_REMOTE` altijd op `false`, ook als de teamschakelaar aan staat. Alleen een losse testserver kan de oude externe opslag met die tweede vlag expliciet inschakelen. De app gebruikt de servercapabilities; een ontbrekend antwoord zet beide functies uit in de UI.

Er is geen updater of updatefeed in deze desktopbuild. Installeren en vervangen gaat met een handmatig verstrekte installer. De release met teamkennis en het updatekanaal zijn apart werk; voor teamkennis blijft de [lijst voor de livegang](plan.md#11-lijst-voor-de-livegang) gelden.
