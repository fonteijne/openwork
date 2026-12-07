# Decision

* [Alleen SSH met de sleutels die er al zijn](alleen-ssh.md) - Clone, fetch en push gaan altijd via de SSH van het systeem met BatchMode; geen HTTPS, tokens of wachtwoorden, en de app leest geen sleutels.
* [De agent droomt elke nacht en stelt wijzigingen in USER.md en SOUL.md voor](dromen.md) - Staat uit tot de gebruiker het aanzet in Instellingen → Agent; dan leest een routine in Mijn agent elke nacht de chats van alle projecten sinds de vorige droom en maakt per wijziging in USER.md of SOUL.md een kaart; zonder klik verandert er niets.
* [Een nieuw persoonlijk brein begint met het bonzaiwork-brain-sjabloon](persoonlijk-brein-sjabloon.md) - Het brein van de hoofdagent (Mijn agent) krijgt bij het aanmaken het sjabloon uit fonteijne/bonzaiwork-brain, als kopie in de app; projectbreinen houden het PARACODE-sjabloon.
* [Een nieuw projectbrein begint met het PARACODE-sjabloon](projectbrein-sjabloon.md) - Een nieuw gedeeld projectbrein krijgt het sjabloon uit fonteijne/project-brain-template, als kopie in de app; het persoonlijke brein heeft sinds S3 een eigen sjabloon.
* [Git gaat mee in de app](git-meegeleverd.md) - dugite (de git van GitHub Desktop) gaat uitgedund mee in de build en draait altijd geïsoleerd van de git-omgeving van de gebruiker.
* [Kennis in OKF, acties in ICM](okf-en-icm.md) - Een brein gebruikt twee open standaarden: OKF v0.2 in knowledge/ voor wat het team weet, ICM in workflows/ voor hoe het team werkt.
* [Modi per brein](modi-per-brein.md) - Per brein kies je automatisch (standaard), handmatig of alleen lezen; via voorstel (branch plus merge request) volgt in fase 3.
* [Per beurt vastleggen en versturen](per-beurt-vastleggen.md) - Na elke beurt (alle chats stil plus 15 s) legt BonzaiWork vast en pusht; alleen Markdown gaat vanzelf mee, AI- en gebruikerswijzigingen in aparte commits.
* [Skills komen uit de app](skills-uit-de-app.md) - De OKF- en ICM-skills en de commando's levert de app via de config-map van de engine; een brein krijgt geen kopie en het persoonlijke brein begint schoon.
* [Synchronisatie is code, geen instructie](sync-is-code.md) - De AI doet geen git: BonzaiWork werkt een brein bij en legt het vast op vaste momenten, zoals hooks in Claude Code. De AI mag zelf geen git uitvoeren.
* [Vertrouwen per gebruiker](vertrouwen-per-gebruiker.md) - Wat een gedeeld brein kan uitvoeren (MCP's, plugins, agents, commando's met shell, scripts) laadt pas na akkoord van elke gebruiker zelf.
* [Voorkeuren alleen via een voorstelkaart](voorkeuren-via-kaart.md) - De AI kan AGENTS.md, _meta/voorkeuren.md, SOUL.md en USER.md van het persoonlijke brein niet zelf schrijven; voorkeur_voorstellen en identiteit_voorstellen tonen altijd een kaart.
