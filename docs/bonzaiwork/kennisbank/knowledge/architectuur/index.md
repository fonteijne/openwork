# Process

* [De lektoets van /delen](lektoets.md) - Hoe de bouw toetst dat /delen niets meeneemt wat de gebruiker niet koos: verzonnen gesprekken, een uitvoerder die de lijst van gevoelige onderwerpen niet ziet en een onafhankelijke beoordelaar.
* [Releasestroom](release-stroom.md) - Upstream-release → upstream-sync/<tag> → nightly → main; werk → nightly → main. CI draait één keer per wijziging en slaat documentatie over.

# System

* [BonzaiWork in één schema](overzicht.md) - Eigen UI en Electron-entry boven een ongewijzigde OpenWork-server, met BonzaiWork-logica in server-hooks en LiteLLM als enige provider.
* [Breinen](breinen.md) - Git-repo's met de kennis en werkwijzen van een persoon (het persoonlijke brein) of een team (een gedeelde laag die alleen ontvangt), gestart met een sjabloon; BonzaiWork synchroniseert ze in code.
* [De BonzaiWork-app](ui-app.md) - React-app in apps/bonzaiwork, sinds v3 naar het ontwerpsysteem: vensterbalk met sessies, zijbalk, op elke pagina de balk van 52px; één Backend-interface met live en demo, en capabilities die ontbrekende server-routes op slot zetten.
* [Delen met het team](delen.md) - Met /delen kiest de gebruiker wat naar het team gaat, de AI stelt het voor met brein_delen, een kaart in de chat toont de volledige tekst, en pas na de klik schrijft en verstuurt de server precies dat. Drie acties in de app gaan zonder kaart, langs één ingang. Gebouwd in fase 5 en 6, met de teksten van fase 7.
* [Engine v2](engine-v2.md) - De UI praat alleen met OpenCode v2 via /workspace/:id/opencode2; v1 draait mee maar handhaaft LiteLLM-only niet. v2 krijgt een eigen geschiedenisdatabase.
* [Feedback](feedback.md) - Feedback sturen verzamelt een screenshot en opgeschoonde logs lokaal en opent een vooraf ingevuld GitHub-issueformulier; geen sleutel of relay.
* [Het projectmodel](projectmodel.md) - Een project is een werkmap in het persoonlijke brein, met een hubnotitie en AGENTS.md; het brein van het team komt erbij als gedeelde laag die alleen ontvangt. Gebouwd t/m fase 6: de contextlaag met alleen tekst, delen met /delen, en taken, geschiedenis en Updates op beide lagen.
* [LiteLLM-laag](litellm-laag.md) - LiteLLM is de enige provider: een loopback-proxy injecteert de key per workspace, en de gate en de engine-policies laten geen andere provider toe.
* [Persoonlijke agent](persoonlijke-agent.md) - Taken, mail, beloftes en afspraken op Voor jou en Taken, elk met de eerste stap al gedaan; de agent leest en stelt voor, de gebruiker verstuurt. Taken staan op twee lagen: eigen in het persoonlijke brein, van het team in de gedeelde laag.
* [Persoonlijke connecties](persoonlijke-connecties.md) - Connecties die je één keer in My agent beheert en die in elk project aan staan, tenzij het project ze uitzet; de server registreert ze per projectmap onder de naam my_<naam>. Voorstel, nog niet uitgebracht, achter een schakelaar die standaard uit staat.
* [Routines](routines.md) - Een prompt die op een schema in een project draait en een nieuwe sessie oplevert; de planner draait in het serverproces, dus alleen als de app open is.
* [Server-hooks](server-hooks.md) - Alle BonzaiWork-serverlogica draait als één hookbundel (OPENWORK_SERVER_HOOKS) in het OpenWork-serverproces; downstream-hooks.ts is de enige brug.
* [Upstream-laag](upstream-laag.md) - Hoe BonzaiWork op OpenWork staat: eigen paden, minimale hooks in upstream-bestanden, PATCHES.md en de Electron-entry die upstream ongewijzigd laadt.
