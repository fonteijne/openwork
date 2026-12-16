/**
 * The words of the starters the person reads and picks (B1.10): a project's starter (its name and the instructions
 * it seeds) and the starter routines (name and opdracht). Same rules as src/copy.ts. Reached as `copy.starters`.
 */
export const startersCopy = {
  projects: {
    offertes: {
      name: "Offertes",
      instructions: [
        "Dit project gaat over offertes en prijsvoorstellen voor klanten.",
        "Schrijf zakelijk en in de u-vorm. Noem bedragen exclusief btw en rond af op hele euro's.",
        "Bewaar elke offerte als een eigen Markdown-bestand met de klantnaam en de datum in de bestandsnaam.",
      ].join("\n"),
    },
    klantenservice: {
      name: "Klantenservice",
      instructions: [
        "Dit project gaat over antwoorden op klantvragen en klachten.",
        "Schrijf vriendelijk, kort en concreet. Benoem eerst wat de klant krijgt, dan wat we van de klant nodig hebben.",
        "Beloof nooit een korting of vergoeding zonder dat ik dat heb goedgekeurd.",
      ].join("\n"),
    },
    marketing: {
      name: "Marketing",
      instructions: [
        "Dit project gaat over nieuwsbrieven, social posts en campagnes.",
        "Schrijf in de je-vorm, actief en zonder jargon. Houd posts onder de 280 tekens, tenzij ik anders vraag.",
        "Geef bij elke tekst twee varianten: een korte en een langere.",
      ].join("\n"),
    },
    financien: {
      name: "Financiën",
      instructions: [
        "Dit project gaat over facturen, btw-aangiftes en de maandafsluiting.",
        "Werk met bedragen in euro's en noem altijd of een bedrag inclusief of exclusief btw is.",
        "Zet bij elke berekening de bron (bestand en regel) erbij, zodat ik het kan controleren.",
      ].join("\n"),
    },
  },
  routines: {
    week: {
      name: "Weekoverzicht",
      prompt: "Maak een overzicht van wat er deze week in dit project is gebeurd: afgeronde taken, nieuwe bestanden en open vragen. Sluit af met de drie dingen die komende week aandacht nodig hebben.",
    },
    files: {
      name: "Dagelijkse samenvatting van nieuwe bestanden",
      prompt: "Bekijk de bestanden die sinds gisteren zijn toegevoegd of gewijzigd en vat per bestand in één zin samen wat erin staat en wat ermee moet gebeuren.",
    },
    closing: {
      name: "Maandafsluiting voorbereiden",
      prompt: "Zet de openstaande posten van deze maand op een rij, markeer wat nog ontbreekt en maak een lijst van wat de boekhouder nodig heeft.",
    },
  },
} as const;
