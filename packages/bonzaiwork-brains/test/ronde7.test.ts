import { expect, test } from "bun:test";

import { noteText, notesProblems, secretIn, sharedPathRefusal } from "../src/share.ts";

// --- ronde 7 van de server (bevindingen-ronde7-server.md) -------------------------------------------

test("Z1: een emoji met variatieteken in een pad is gewoon, ook als het team dat pad al heeft; zonder emoji ervoor blijft het geweigerd", () => {
  for (const path of ["⭐️ Favorieten/a.md", "notities/❤️.md", "notities/☺︎ blij.md", "notities/1️⃣ eerst.md"]) {
    expect([path, sharedPathRefusal(path)]).toEqual([path, null]);
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, null]);
  }
  for (const path of ["notities/x️.md", "notities/1️.md", "notities/❤️️.md", "notities/️a.md"]) {
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, "hidden_characters"]);
  }
});

test("Z7: een pad dat het team precies zo al heeft, wordt niet op geheimen in de naam beoordeeld; een nieuw pad wel, met een melding om een andere naam te kiezen", async () => {
  const { SHARE_MESSAGES } = await import("../src/messages.ts");
  const ordinary = "notities/sk-learning-plan-for-q3.md";
  expect(sharedPathRefusal(ordinary)).toBe("secret");
  expect(sharedPathRefusal(ordinary, true)).toBeNull();
  expect(notesProblems([{ path: ordinary, content: "# Plan\n", team: "# Plan\n\noud\n", merged: false }])).toEqual([]);
  expect(SHARE_MESSAGES.path.secret(ordinary)).toContain("Kies een andere naam");
  // Wat in de tekst staat, wordt altijd beoordeeld.
  const token = ["gh", "p_", "B".repeat(36)].join("");
  expect(notesProblems([{ path: ordinary, content: `# Plan\n${token}\n`, team: "# Plan\n", merged: false }])).toMatchObject([{ problem: "secret", line: 2 }]);
});

test("S5: een sleutel met een vast voorvoegsel wordt ook gezien met een letter ervoor of een _ erachter, in pad en inhoud", () => {
  const gh = ["gh", "p_"].join("") + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8";
  const aws = ["AK", "IA"].join("") + "ABCDEFGHIJKLMNOP";
  const google = ["AI", "za"].join("") + "B".repeat(35);
  const pat = ["github", "_pat_"].join("") + "C".repeat(60);
  const gl = ["gl", "pat-"].join("") + "D".repeat(20);
  const stripe = ["sk", "_live_"].join("") + "E".repeat(24);
  for (const text of [`${gh}_`, `x${gh}`, `key${aws}`, `${aws}_`, `_${google}`, `${google}x`, `x${pat}`, `x${gl}`, `key_${stripe}`, `${stripe}_`]) {
    expect([text, secretIn("", `zie ${text} hier`)?.reason ?? null]).not.toEqual([text, null]);
    expect([text, sharedPathRefusal(`notities/${text}.md`)]).toEqual([text, "secret"]);
  }
});

test("S5: gewone namen en woorden blijven gewoon (de patronen zonder woordgrens raken ze niet)", () => {
  for (const text of [
    "notities/sk-teams.md", "notities/task_live_updates_dashboard.md", "notities/network_live_overview_for_2026.md", "notities/Highs_en_lows.md",
    "notities/ASIA PACIFIC 2026 Q3.md", "notities/Overleg AKIA.md", "notities/AIza.md", "notities/glpat.md", "notities/ghp_kort.md",
  ]) {
    expect([text, sharedPathRefusal(text)]).toEqual([text, null]);
    expect([text, secretIn("", text)]).toEqual([text, null]);
  }
});

test("Z8: bij een notitie van het team met CRLF is een onzichtbaar teken in een regel van het team van het team, niet van de AI", () => {
  // Niet helemaal CRLF: de tekst die gaat heeft dan LF (`noteText`), de regels van het team houden hun \r.
  const team = "# Taken\r\n- [ ] collega \u202everborgen\r\n- [ ] nog een\n";
  const content = noteText("# Taken\n- [ ] collega \u202everborgen\n- [ ] van mij\n", team);
  expect(content).not.toContain("\r");
  expect(notesProblems([{ path: "taken.md", content, team, merged: false }])).toEqual([{ problem: "hidden_characters", path: "taken.md", line: 2, team: true }]);
});

test("R1: een brains.json of proposals.json die niet te lezen is, wordt bij het starten opzij gezet en niet overschreven", async () => {
  const { mkdir, mkdtemp, readdir, readFile, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { createBrainsServerHooks } = await import("../src/server-hooks.ts");
  const root = await mkdtemp(join(tmpdir(), "bonzaiwork-r1-"));
  const state = join(root, "state");
  await mkdir(state, { recursive: true });
  const brains = '{"version":1,"author":{"name":"Anna Verzonnen","email":"anna@example.invalid"},"brains":[{"id":"ws_mijn"';
  const proposals = '[{"id":"pref_1","preference":"Samenvattingen in drie pun';
  await writeFile(join(state, "brains.json"), brains);
  await writeFile(join(state, "proposals.json"), proposals);
  const logged: string[] = [];
  const hooks = createBrainsServerHooks({ stateDirectory: state, environment: { PATH: process.env.PATH ?? "", HOME: root } });
  try {
    await hooks.start({
      port: 4242, readOnly: false, workspaces: () => [], reloadEngineProviders: async () => {}, onSessionActivity: () => () => {},
      runningSessions: async () => [], sessionInfo: async () => null, updateEngineMcp: async () => true, setEngineGlobalContext: async () => {},
      log: (_level, message) => { logged.push(message); },
    });
    const names = await readdir(state);
    const aside = async (name: string) => {
      const found = names.find((candidate) => candidate.startsWith(`${name}.onleesbaar-`));
      return found ? readFile(join(state, found), "utf8") : null;
    };
    expect(await aside("brains.json")).toBe(brains);
    expect(await aside("proposals.json")).toBe(proposals);
    expect(logged).toEqual(expect.arrayContaining(["brains.json could not be read; it is kept aside", "proposals.json could not be read; it is kept aside"]));
  } finally {
    hooks.stop();
    await rm(root, { recursive: true, force: true });
  }
});
