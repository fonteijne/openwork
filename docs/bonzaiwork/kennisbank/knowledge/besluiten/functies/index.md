# Decision

* [Alleen de gebruiker verstuurt](alleen-gebruiker-verstuurt.md) - De agent leest zonder klik voor zijn eigen rondes, maar heeft geen tool die iets verstuurt; de server verstuurt pas na een klik op de kaart.
* [De agenda telt in kwartieren](agenda-kwartier.md) - Elk kwartier op de klok krijgt precies één toewijzing; een kwartier zonder activiteit is Away from BonzaiWork en kan een meeting worden. Eigen invoer gaat voor.
* [De agent kiest één taak](agent-kiest-taak.md) - Start hier toont één taak die de agent kiest; Niet nu geeft hooguit drie keer een andere. Ideeën parkeer je in inbox.md zonder de taak te verlaten.
* [De app opent op Vandaag](vandaag-als-start.md) - Vervangen door UI v2 (V2-1, V2-3): de app opende op Vandaag; nu op Voor jou.
* [De microfoon in de composer is dicteren, en staat nog uit](microfoon-is-dicteren.md) - De microfoonknop in de composer is voor dicteren; hij is zichtbaar maar uitgeschakeld, in demo en live. Later eventueel een lokaal spraakmodel.
* [De tabbladen bovenin zijn sessies](tabbladen-zijn-sessies.md) - Open sessies staan als tabbladen in de tabbalk en blijven op dit apparaat bewaard na een herstart; het × haalt alleen het tabblad weg en archiveert niets.
* [De zijbalk begint bij Voor jou](zijbalk-voor-jou.md) - Bovenaan de zijbalk Voor jou, Taken, Projecten en Gesprekken; daaronder Vastgemaakt en Recente sessies. Sessies toont de nieuwste sessies van elk project, oudere staan in het project.
* [Eén begrip Agent](een-begrip-agent.md) - In de app heet het Agent (pagina, in het gebruikersmenu Jouw agent), Mijn agent (project) en Agent (Voor jou en Taken), was Agent op Vandaag; Brein blijft de naam voor een gedeeld projectbrein. Code en routes zijn niet hernoemd.
* [Een boekdocument in plaats van zelf boeken](agenda-boekdocument.md) - BonzaiWork boekt niets in Bridge; het maakt per dag of week een Markdown-boekdocument dat een gewone chat na jouw goedkeuring omzet. Geen model in de MVP.
* [Een sessie is een gesprek met de AI, een gesprek is een opgenomen overleg](sessie-en-gesprek.md) - In de UI heet een gesprek met de AI een sessie (was chat) en een opgenomen overleg met transcript en verslag een gesprek; de knop Nieuw gesprek start toch een sessie.
* [Feedback via een redirect naar GitHub](feedback-redirect.md) - Feedback sturen opent een vooraf ingevuld GitHub-issueformulier; de gebruiker logt zelf in. Geen sleutel in de app, geen relay.
* [Slack-to-do's als eigen lijst op Taken](slack-todos-op-vandaag.md) - Je eigen Slack-to-do's staan in een eigen lijst op Taken en worden daar in Slack zelf afgevinkt; ze worden geen taak in een brein en de agent komt er niet aan.
* [Taken als Markdown-checkbox in de breinen](taken-als-checkbox.md) - Taken staan als Markdown-checkbox in het persoonlijke brein en in project-breinen, met een eigenaar; zonder eigenaar is het team-backlog.
* [Voorkeursmodellen in de build](voorkeursmodellen.md) - Een lijst LiteLLM-model-id's zit in de build (PREFERRED_MODEL_IDS, te overschrijven met BONZAIWORK_PREFERRED_MODELS); nieuwe projecten starten met alleen die modellen.
