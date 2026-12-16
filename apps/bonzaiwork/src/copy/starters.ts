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
  /**
   * The werkwijzen BonzaiWork ships, by their command or skill name (B1.11): a Dutch name and what it does, in the
   * words of the woordenlijst. The command itself stays as it is to type; whether it gets a Dutch name of its own
   * is the UX expert's call.
   */
  bundled: {
    capture: { name: "Vastleggen", description: "Iets vastleggen om later uit te werken" },
    triage: { name: "Ordenen", description: "Wat je vastlegde uitwerken en op de goede plek zetten" },
    retrieve: { name: "Opzoeken", description: "Een vraag beantwoorden uit je notities, met waar het staat" },
    review: { name: "Nalopen", description: "Je notities nalopen op wat verouderd is of nergens bij hoort" },
    "record-decision": { name: "Besluit vastleggen", description: "Een besluit vastleggen, met waarom en wie het nam" },
    express: { name: "Schrijven", description: "Een stuk schrijven uit wat je notities weten" },
    "session-close": { name: "Gesprek afsluiten", description: "Dit gesprek afsluiten: wat er gebeurde, de taken en wat nog open staat" },
    onthoud: { name: "Onthouden", description: "Vastleggen uit dit gesprek wat ook buiten dit project telt" },
    delen: { name: "Delen", description: "Iets uit dit gesprek delen met het team van dit project; jij kiest wat er gaat en ziet het voordat het gaat" },
  } satisfies Record<string, { name: string; description: string }>,
} as const;
