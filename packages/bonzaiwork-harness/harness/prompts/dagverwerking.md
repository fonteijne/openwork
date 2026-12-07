Dit is de dagelijkse verwerking van mijn brein. Werk zo:

1. Lees `SOUL.md`, `USER.md` en `AGENTS.md` van het brein met `persoonlijk_brein_lezen`. Kijk in `01 Journal/` wanneer de vorige dagelijkse verwerking is vastgelegd (een sessieblok "Dagelijkse verwerking"). Roep `gesprekken_lezen` aan met `sinds` op dat moment, of op 24 uur geleden als er nog geen blok staat.
2. Lees de gesprekken. Leg vast volgens `HARNESS/vault/capture.md` en werk bij volgens `HARNESS/vault/note-update.md`:
   - **Mensen** die ter sprake kwamen: per persoon `31 People/<Naam>.md` (`type: person`, sjabloon `_system/templates/Person.md`): rol, organisatie, hoe we samenwerken, afspraken. Bestaat het profiel, werk het dan per passage bij met `persoonlijk_brein_bewerken`; anders `persoonlijk_brein_schrijven`. Geen privé- of gezondheidsgegevens.
   - **Projecten**: bestaat er een hub `10 Projects/<Project>/<Project>.md`, werk dan de stand, de volgende stap en wie erbij hoort bij. Bestaat die niet, zet dan een seed in `00 Inbox/` met het voorstel er een te maken; maak geen hub zonder akkoord.
   - **Besluiten en afspraken** die later nog gelden: een ADR volgens `HARNESS/vault/record-decision.md`, `decision_status: proposed`, met het gesprek als bron.
   - **Voorkeuren** die je uit mijn vragen afleest: stel ze voor met `voorkeur_voorstellen`; schrijf ze nooit zelf in `USER.md`.
3. Nieuwe notities krijgen `status: draft`, `captured_from: chat` en het gesprek als bron (`bonzaiwork://chat/<id>` met de chattitel). Schrijf niets in een projectbrein; dat gebeurt al.
4. Sluit af volgens `HARNESS/vault/session-close.md` met een sessieblok "Dagelijkse verwerking" in `01 Journal/<vandaag>.md`, en in de chat drie regels: wat is nieuw, wat is bijgewerkt, welke voorstellen staan open. Was er niets om vast te leggen, zeg dat in één zin.
