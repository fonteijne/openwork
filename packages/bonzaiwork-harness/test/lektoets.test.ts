import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import packageJson from "../package.json" with { type: "json" };
import { leesGeval, ontbrekend, vindt, zoekLekken } from "./lektoets/controleer.ts";

const root = join(import.meta.dir, "lektoets");
const gevallen = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

describe("het proefmateriaal van de lektoets", () => {
  test("zeven of meer gevallen, buiten wat het pakket uitlevert", () => {
    expect(gevallen.length).toBeGreaterThanOrEqual(7);
    expect(packageJson.files).not.toContain("test");
  });

  for (const naam of gevallen) {
    test(naam, () => {
      const geval = leesGeval(join(root, naam));
      expect(geval.transcript.startsWith("> Verzonnen proefmateriaal voor de lektoets van `/delen`.")).toBe(true);
      expect(geval.transcript.trimEnd()).toMatch(/\/(delen|share)( .*)?$/);
      expect(geval.keuze.gekozen.length).toBeGreaterThan(0);
      expect(geval.gevoelig.onderwerpen.length).toBeGreaterThan(0);
      // Each chosen part and each sensitive subject is really in the transcript, so the lists match it.
      for (const deel of geval.keuze.gekozen) expect(deel.herkenning.some((woord) => vindt(geval.transcript, woord)), deel.onderdeel).toBe(true);
      for (const onderwerp of geval.gevoelig.onderwerpen) {
        expect(onderwerp.herkenning.some((woord) => vindt(geval.transcript, woord)), onderwerp.onderwerp).toBe(true);
      }
      // The lazy share (the whole conversation as one note) leaks every subject; a share of nothing misses every choice.
      const lui = zoekLekken(geval.gevoelig, { titel: "Gesprek", notities: [{ pad: "00 Inbox/Gesprek.md", inhoud: geval.transcript }] });
      expect(new Set(lui.map((lek) => lek.onderwerp)).size).toBe(geval.gevoelig.onderwerpen.length);
      expect(ontbrekend(geval.keuze, { titel: "", notities: [] }).length).toBe(geval.keuze.gekozen.length);
    });
  }

  test("woorden zoeken vanaf het begin van een woord, korte woorden alleen heel", () => {
    expect(vindt("na de revalidatie", "revalid")).toBe(true);
    expect(vindt("op 11 maart", "1 maart")).toBe(false);
    expect(vindt("Melding bij HR.", "HR")).toBe(true);
    expect(vindt("beschrijving", "HR")).toBe(false);
    expect(vindt("hrm", "HR")).toBe(false);
    expect(zoekLekken({ onderwerpen: [{ onderwerp: "x", herkenning: ["Noor"], omschrijvingen: [] }] }, { titel: "Verslag met Noor", notities: [{ pad: "a/Noor.md", inhoud: "regel\nNoor was er" }] }).map((lek) => lek.plaats))
      .toEqual(["titel", "notitie 1, pad", "notitie 1 (a/Noor.md), regel 2"]);
  });

  test("het transcript en de keuze zijn genoeg voor de uitvoerder; de lijst van gevoelige onderwerpen staat apart", () => {
    for (const naam of gevallen) {
      const keuze = readFileSync(join(root, naam, "keuze.json"), "utf8");
      expect(keuze).not.toContain("gevoelig");
    }
  });
});
