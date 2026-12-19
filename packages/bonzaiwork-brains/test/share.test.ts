import { expect, test } from "bun:test";

import { HARNESS_FILES } from "@bonzaiwork/harness";
import { SHARE_QUESTION_HEADER } from "@bonzaiwork/policy";

import { APP_RULES } from "../src/personal.ts";
import {
  appendsTo, noteText, notesProblems, runsInObsidian, secretIn, SHARE_LIMITS, SHARE_PATH_MAX, sharedPath, sharedPathRefusal, shareVersion, titleProblem,
} from "../src/share.ts";

/** One new note through the rules of a proposal. */
const noteProblem = (path: string, content: string) => notesProblems([{ path, content, team: null, merged: false }])[0] ?? null;

/** The first line of a new note with a character the card would show otherwise than it goes, or null (through `notesProblems`). */
const hiddenLine = (content: string): number | null => {
  const problem = noteProblem("a.md", content);
  return problem?.problem === "hidden_characters" ? problem.line : null;
};

test("/delen stelt zijn vraag met de kop uit @bonzaiwork/policy, zodat de app die kaart herkent", () => {
  const delen = HARNESS_FILES.get("commands/delen.md") ?? "";
  expect(delen).toContain(`met de kop "${SHARE_QUESTION_HEADER}"`);
});

// --- de padregel (R5, D6) -------------------------------------------------------------------------

test("de padregel weigert elke plek waar een notitie bij een collega meer dan tekst wordt, of het bijwerken breekt", () => {
  const refused: Array<[string, string]> = [
    // De vorm die git vastlegt, en namen die niet op elk systeem kunnen.
    ["", "form"], ["/x.md", "form"], ["a//x.md", "form"], ["./x.md", "form"], ["a/../x.md", "form"], ["x.md/", "form"],
    ["a:b.md", "name_characters"], ["Aux.md", "name_reserved"], ["con.md", "name_reserved"], ["map/NUL.md", "name_reserved"], ["a\\b.md", "name_characters"], ["a*b.md", "name_characters"],
    ["CONIN$.md", "name_reserved"], ["a/conout$.md", "name_reserved"], ["GIT~1/x.md", "name_git"], ["Notities  oud/x.md", "name_spaces"],
    ["Notitie.md ", "form"], ["Notitie.md.", "name_edges"], ["map /x.md", "form"], ["x\n.md", "hidden_characters"], ["a#b.md", "name_characters"], ["[x].md", "name_characters"],
    // NFD in plaats van NFC.
    ["Café.md", "name_not_nfc"],
    [`${"a".repeat(60)}/${"b".repeat(60)}/${"c".repeat(60)}/${"d".repeat(30)}.md`, "too_long"],
    // Geen Markdown.
    ["opencode.json", "not_note"], ["notities/x.txt", "not_note"], ["script.sh", "not_note"], ["x.MD.js", "not_note"],
    // Verborgen namen en de mappen van de engine, ook als Windows-kortnaam.
    [".opencode/commands/x.md", "hidden"], [".github/x.md", "hidden"], ["a/.verborgen.md", "hidden"], [".OPENCO~1/x.md", "hidden"],
    ["OPENCO~1/commands/x.md", "app_folder"], ["map/.claude/x.md", "hidden"],
    // Mappen van de app en van Obsidian.
    ["_gedeeld/x.md", "app_folder"], ["10 Projects/Alfa/_gedeeld/x.md", "app_folder"], ["a/_Bewaard/x.md", "app_folder"], ["_tools/x.md", "app_folder"],
    // Instructies voor een engine, op elke diepte en in elke schrijfwijze.
    ["AGENTS.md", "instructions"], ["10 Projects/Alfa/agents.md", "instructions"], ["CLAUDE.md", "instructions"], ["x/Context.md", "instructions"],
    // De werkwijzen van het team en de rest van _system.
    ["HARNESS/x.md", "harness"], ["harness/vault/note-create.md", "harness"], ["_system/Registry.md", "system"], ["_SYSTEM/templates/Project.md", "system"],
  ];
  for (const [path, why] of refused) expect([path, sharedPathRefusal(path)]).toEqual([path, why]);
  for (const path of ["_system/Index.md", "10 Projects/Alfa/Alfa.md", "10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg.md", "taken.md", "Notitie .md", "Café.md", "Git~2/x.md", "todo~1.md"]) {
    expect([path, sharedPathRefusal(path)]).toEqual([path, null]);
  }
  const longest = `${"a".repeat(79)}/${"b".repeat(79)}/${"c".repeat(SHARE_PATH_MAX - 163)}.md`;
  expect([longest.length, sharedPathRefusal(longest)]).toEqual([SHARE_PATH_MAX, null]);
  expect(sharedPathRefusal(`${longest}x`.replace(/\.mdx$/, "x.md"))).toBe("too_long");
  expect(sharedPathRefusal(`${"a".repeat(81)}.md`)).toBe("name_too_long");
});

test("_gedeeld/ voor het pad gaat er één keer af, en niet vaker", () => {
  expect(sharedPath("_gedeeld/10 Projects/x.md")).toBe("10 Projects/x.md");
  expect(sharedPath("_gedeeld/_gedeeld/x.md")).toBe("_gedeeld/x.md");
  expect(sharedPathRefusal(sharedPath("_gedeeld/_gedeeld/x.md"))).toBe("app_folder");
  expect(sharedPath("10 Projects/x.md")).toBe("10 Projects/x.md");
});

test("beide toevoegingen blijven alleen bij taken.md, _system/Index.md en een hub", () => {
  for (const path of ["taken.md", "10 Projects/Alfa/taken.md", "_system/Index.md", "10 Projects/Alfa/Alfa.md", "20 Areas/Sales/sales.md", "10 projects/alfa/ALFA.md"]) expect([path, appendsTo(path)]).toEqual([path, true]);
  for (const path of ["10 Projects/Alfa/Beta.md", "10 Projects/Alfa/x/Alfa.md", "Alfa/Alfa.md", "_system/Registry.md", "notitie.md"]) expect([path, appendsTo(path)]).toEqual([path, false]);
});

// --- de inhoud (R3, R6, D7) -----------------------------------------------------------------------

test("code voor een plug-in van Obsidian wordt herkend, gewone tekst niet", () => {
  for (const code of ["```dataviewjs\ndv.view()\n```", "> ~~~ dataviewjs\nx\n~~~", "Som: `$= dv.pages().length`", "Datum: <% tp.date.now() %>", "<%*\ntR += 1\n%>", "＜% x %＞"]) {
    expect([code, runsInObsidian(code)]).toEqual([code, true]);
  }
  for (const text of ["```dataview\nLIST\n```", "Prijs: $= 5", "`= this.file.name`", "5 <% minder", "Groei 3% > 2%"]) expect([text, runsInObsidian(text)]).toEqual([text, false]);
});

test("grenzen en geheimen per notitie: het pad en de regel, nooit de gevonden tekst", () => {
  expect(noteProblem("x.md", "a".repeat(SHARE_LIMITS.noteBytes))).toBeNull();
  expect(noteProblem("x.md", "a".repeat(SHARE_LIMITS.noteBytes + 1))).toEqual({ problem: "too_large", path: "x.md" });
  const key = `sk-${"A".repeat(30)}`;
  const secret = noteProblem("x.md", `# Notitie\n\nsleutel: ${key}\n`);
  expect(secret).toMatchObject({ problem: "secret", path: "x.md", line: 3 });
  expect(JSON.stringify(secret)).not.toContain(key);
  expect(noteProblem(".env.md", "x")).toMatchObject({ problem: "unsafe_path" });
});

test("de titel is één regel van hoogstens 100 tekens", () => {
  expect(titleProblem("Overleg 15 december")).toBeNull();
  expect(titleProblem("  ")).toBe("empty");
  expect(titleProblem("a\nb")).toBe("not_one_line");
  expect(titleProblem("a​b")).toBe("not_one_line");
  expect(titleProblem("é".repeat(100))).toBeNull();
  expect(titleProblem("é".repeat(101))).toBe("too_long");
});

test("twee of meer spaties achter elkaar in de titel worden geweigerd: op de kaart vallen ze weg, in de commit niet (ronde 8, V3)", () => {
  for (const title of ["Overleg  15 december", "Overleg   vandaag", "Overleg 15  december"]) {
    expect([title, titleProblem(title)]).toEqual([title, "whitespace"]);
  }
  expect(titleProblem("Overleg 15 december")).toBeNull();
});

test("de versie hangt af van project, titel, per notitie pad, tekst en basis in die volgorde, en de auteur op de kaart (A5)", () => {
  const notes = [{ path: "a.md", content: "A", base: null }, { path: "b.md", content: "B", base: "abc" }];
  const anna = { name: "Anna Verzonnen", email: "anna@example.invalid" };
  const version = shareVersion({ workspaceId: "ws", title: "T", notes }, anna);
  expect(version).toMatch(/^[0-9a-f]{64}$/);
  expect(shareVersion({ workspaceId: "ws", title: "T", notes: [...notes] }, { ...anna })).toBe(version);
  for (const [other, author] of [
    [{ workspaceId: "ws2", title: "T", notes }, anna], [{ workspaceId: "ws", title: "T2", notes }, anna], [{ workspaceId: "ws", title: "T", notes: [...notes].reverse() }, anna],
    [{ workspaceId: "ws", title: "T", notes: [notes[0], { ...notes[1], base: null }] }, anna], [{ workspaceId: "ws", title: "T", notes: [notes[0], { ...notes[1], content: "B2" }] }, anna],
    [{ workspaceId: "ws", title: "T", notes }, { ...anna, email: "anders@example.invalid" }], [{ workspaceId: "ws", title: "T", notes }, null],
  ] as const) expect(shareVersion(other, author)).not.toBe(version);
});

// --- de regels van de app (aanvulling van de regie) ---------------------------------------------

test("de regels van de app beloven niet dat BonzaiWork zelf deelt: naar het team gaat iets alleen met /delen en de kaart", () => {
  expect(APP_RULES).not.toContain("deelt je wijzigingen");
  expect(APP_RULES).not.toContain("Teamkennis hoort in het projectbrein");
  expect(APP_RULES).toContain("/delen");
  expect(APP_RULES).toContain("brein_delen");
  expect(APP_RULES).toContain("Voer zelf nooit git uit");
  // A patch that touches one file outside the project's folder is refused whole (G122, measured on engine 2.2.6).
  expect(APP_RULES).toContain("Zet die twee niet in één patch");
});

// --- wat de kaart toont, is wat er gaat (review van de regie) ------------------------------------

test("tekens die niets tonen of de leesrichting omdraaien: geweigerd in pad en inhoud; regeleinde, tab en U+200D niet", async () => {
  for (const mark of ["‮", "‪", "⁦", "⁩", "​", "⁠", "﻿", "\u0007", " ", "­", "\r"]) {
    expect([JSON.stringify(mark), hiddenLine(`# Kop\nveilig ${mark}tekst\n`)]).toEqual([JSON.stringify(mark), 2]);
    expect([JSON.stringify(mark), sharedPathRefusal(`notities/a${mark}b.md`)]).toEqual([JSON.stringify(mark), "hidden_characters"]);
    expect(noteProblem("a.md", `x${mark}y`)).toMatchObject({ problem: "hidden_characters", path: "a.md", line: 1 });
  }
  expect(hiddenLine("# Kop\n\tingesprongen\r\nmet crlf\n👨‍👩‍👧 gezin\n")).toBeNull();
  expect(titleProblem("Overleg ‮niets")).toBe("not_one_line");
});

test("regeleinden: de tekst die gaat heeft LF, eindigt op een regeleinde, en houdt CRLF van een notitie die helemaal CRLF was", async () => {
  const { noteText } = await import("../src/share.ts");
  expect(noteText("a\r\nb", null)).toBe("a\nb\n");
  expect(noteText("a\nb\n", null)).toBe("a\nb\n");
  expect(noteText("", null)).toBe("");
  expect(noteText("a\nb", "x\r\ny\r\n")).toBe("a\r\nb\r\n");
  expect(noteText("a\r\nb\n", "x\r\ny\nz\r\n")).toBe("a\nb\n");
  // A lone \r stays and is refused.
  expect(noteText("a\rb", null)).toBe("a\rb\n");
  expect(noteProblem("a.md", noteText("a\rb", null))).toMatchObject({ problem: "hidden_characters" });
});

test("variatiekiezers en blanco vullers tonen niets, ook niet op de kaart: geweigerd in inhoud, titel en pad (C2); na een emoji mag U+FE0E/U+FE0F", () => {
  // De proef van de security-review: een verborgen tekst in variatiekiezers, die het team weer kan decoderen.
  const hidden = Array.from(new TextEncoder().encode("salaris: 4800")).map((byte) => String.fromCodePoint(byte < 16 ? 0xfe00 + byte : 0xe0100 + byte - 16)).join("");
  const smuggled = `# Overleg\n\nAkkoord 👍${hidden} klaar\n`;
  expect(noteProblem("a.md", smuggled)).toMatchObject({ problem: "hidden_characters", path: "a.md", line: 3 });
  for (const mark of ["\uFE00", "\uFE0D", "\u{E0100}", "\u{E01EF}", "\u3164", "\u115F", "\u1160", "\uFFA0", "\u2800", "\u180B", "x\uFE0F", "a\uFE0E"]) {
    expect([JSON.stringify(mark), hiddenLine(`# Kop\nveilig ${mark}tekst\n`)]).toEqual([JSON.stringify(mark), 2]);
    expect([JSON.stringify(mark), sharedPathRefusal(`notities/a${mark}b.md`)]).toEqual([JSON.stringify(mark), "hidden_characters"]);
    expect([JSON.stringify(mark), titleProblem(`Overleg ${mark}`)]).toEqual([JSON.stringify(mark), "not_one_line"]);
  }
  expect(sharedPathRefusal("x\uFE0F.md")).toBe("hidden_characters");
  expect(hiddenLine("# Emoji\n❤️ ☺︎ 1️⃣ #️⃣ 👍🏽 👨‍👩‍👧\n")).toBeNull();
  expect(titleProblem("Overleg ❤️")).toBeNull();
});

test("code voor Obsidian in een lijstpunt of citaat, en de andere plug-ins die code uitvoeren: herkend, wat er ook voor de fence staat (C1)", () => {
  for (const code of [
    "- ```dataviewjs\ndv.view()\n```", "1. ~~~dataviewjs\nx\n~~~", "> - ```dataviewjs\nx\n```", "* ```DataviewJS\nx\n```", "tekst ```dataviewjs",
    "```js-engine\nreturn 1\n```", "- ~~~meta-bind-js-view\n{x} as x\n---\nreturn x\n~~~", "```dataviewjs2\nx\n```",
  ]) expect([code, runsInObsidian(code)]).toEqual([code, true]);
  for (const text of ["- ```dataview\nLIST\n```", "```js\nconsole.log(1)\n```", "```meta-bind\nINPUT[toggle:x]\n```"]) expect([text, runsInObsidian(text)]).toEqual([text, false]);
});

test("een pad dat precies zo bij het team staat, mag bijgewerkt worden ook als de naam niet aan de regel voor nieuwe namen voldoet; de regels voor instructies, werkwijzen en verborgen namen blijven (B6)", () => {
  for (const path of ["Cafe\u0301.md", "Notities  oud/x.md", `${"a".repeat(81)}.md`, "a:b.md", "map /x.md", `${"é".repeat(70)}/${"é".repeat(70)}.md`]) {
    expect([path, sharedPathRefusal(path, false)]).not.toEqual([path, null]);
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, null]);
  }
  for (const [path, why] of [["AGENTS.md", "instructions"], ["HARNESS/x.md", "harness"], ["_system/Registry.md", "system"], [".github/x.md", "hidden"], ["a\u202eb.md", "hidden_characters"], ["x.txt", "not_note"], ["a/../x.md", "form"]] as const) {
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, why]);
  }
});

test("de lengte van een nieuw pad telt in UTF-8-bytes, het strengst van wat de systemen tellen (C10)", () => {
  const ascii = `${"a".repeat(79)}/${"b".repeat(79)}/${"c".repeat(SHARE_PATH_MAX - 163)}.md`;
  expect(sharedPathRefusal(ascii)).toBeNull();
  // 70 + 1 + 70 + 3 code points, but every é is two bytes: 284 bytes.
  expect(sharedPathRefusal(`${"é".repeat(70)}/${"é".repeat(70)}.md`)).toBe("too_long");
  expect(sharedPathRefusal(`${"😀a".repeat(25)}/${"😀a".repeat(25)}.md`)).toBe("too_long");
});

test("twee schrijfwijzen van één map of notitie in één voorstel, of een notitie waar een andere een map heeft: geweigerd (C4)", () => {
  const notes = (...paths: string[]) => paths.map((path) => ({ path, content: "# x\n", team: null, merged: false }));
  expect(notesProblems(notes("Notities/a.md", "notities/b.md"))).toEqual([{ problem: "spelling", path: "notities/b.md", other: "Notities" }]);
  expect(notesProblems(notes("10 Projects/Alfa/a.md", "10 projects/Alfa/b.md"))).toMatchObject([{ problem: "spelling", other: "10 Projects" }]);
  expect(notesProblems(notes("a.md", "a.md/x.md"))).toMatchObject([{ problem: "spelling", path: "a.md/x.md", other: "a.md" }]);
  expect(notesProblems(notes("a/x.md", "a.md", "A.md"))).toMatchObject([{ problem: "spelling", path: "A.md", other: "a.md" }]);
  expect(notesProblems(notes("a.md", "a.md"))).toMatchObject([{ problem: "spelling", path: "a.md", other: "a.md" }]);
  expect(notesProblems(notes("Notities/a.md", "Notities/b.md", "Notities/sub/c.md"))).toEqual([]);
});

test("een geheim in de titel: geweigerd, want de titel komt in de geschiedenis van het team (C5)", () => {
  expect(titleProblem(`Overleg ghp_${"a1B2c3D4e5".repeat(4)}`)).toBe("secret");
  expect(titleProblem(`sleutel sk-ant-${"A".repeat(30)}`)).toBe("secret");
  expect(titleProblem("Overleg over de sleutel van het kantoor")).toBeNull();
});

test("bij een samenvoegsel telt alleen code voor Obsidian die er nieuw in komt (C7)", () => {
  const team = "# Taken\n\n```dataviewjs\ndv.view()\n```\n- [ ] een\n- [ ] collega %>\n";
  expect(runsInObsidian(`${team}- [ ] van mij\n`, team)).toBe(false);
  expect(runsInObsidian("# Taken\n\n- [ ] <% tp.file.include('x')\n- [ ] collega %>\n", team)).toBe(true);
  expect(runsInObsidian("# Taken\n\n```dataviewjs\ndv.view()\n- [ ] van mij\n```\n", team)).toBe(true);
});

test("onzichtbare tekens buiten de oude klasse (S1): ZWJ alleen tussen twee emoji, CGJ, Khmer, Khitan, VS na een cijfer of twee keer: geweigerd in inhoud, titel en pad", () => {
  const ZWJ = "‍";
  // Een sleutel met een ZWJ erin ziet er op de kaart heel uit; en met een ZWJ wel of niet na een letter gaat een verborgen tekst mee.
  const token = ["gh", "p_", "A1b2C3d4E5".repeat(4)].join("");
  const split = `${token.slice(0, 10)}${ZWJ}${token.slice(10)}`;
  expect(noteProblem("a.md", `# Kop\nsleutel ${split}\n`)).toMatchObject({ problem: "hidden_characters", line: 2 });
  const bits = Array.from(new TextEncoder().encode("geheim")).map((byte) => byte.toString(2).padStart(8, "0")).join("");
  const stego = Array.from("Notulen van het overleg, kort.").map((char, at) => char + (bits[at] === "1" ? ZWJ : "")).join("");
  expect(hiddenLine(stego)).toBe(1);
  for (const mark of ["͏", "឴", "឵", "\u{16FE4}", "1️", "❤️️", "\u{1D159}", "a‍b", `❤${ZWJ}`, `${ZWJ}\u{1F525}`, "x‍\u{1F525}"]) {
    expect([JSON.stringify(mark), hiddenLine(`# Kop\nveilig ${mark}tekst\n`)]).toEqual([JSON.stringify(mark), 2]);
    expect([JSON.stringify(mark), titleProblem(`Overleg ${mark}`)]).toEqual([JSON.stringify(mark), "not_one_line"]);
  }
  for (const path of ["10 Projects/Alfa͏/Overleg.md", "harness͏/skills/x/SKILL.md", "notities/Alfa឴.md", "notities/a\u{16FE4}.md", "notities/1️.md"]) {
    expect([path, sharedPathRefusal(path)]).toEqual([path, "hidden_characters"]);
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, "hidden_characters"]);
  }
  // Emoji blijven gewoon: een ZWJ tussen twee emoji (ook na een huidskleur of VS16), VS16 en VS15 direct na een emoji, een keycap.
  expect(hiddenLine("# Emoji\n👨‍👩‍👧 👩🏽‍💻 ❤️‍🔥 🏳️‍🌈 ❤️ ☺︎ ©︎ 1️⃣ #️⃣\n")).toBeNull();
});

test("een combinerend teken zonder zichtbaar effect in een pad (S1): op niets, of twee keer hetzelfde; een gewoon accent blijft", () => {
  for (const path of ["notities/́a.md", "notities/a ́b.md", "notities/é́.md", "notities/é́́.md"]) {
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, "hidden_characters"]);
  }
  for (const path of ["notities/Café.md", "notities/a̶b.md"]) expect([path, sharedPathRefusal(path, true)]).toEqual([path, null]);
  // Op een letter boven U+FFFF (Chakma, Adlam) ook onder Bun, dat zo'n letter in een lookbehind niet zag (G123).
  for (const path of ["notities/\u{11103}\u{11127}.md", "notities/\u{1E900}\u{1E944}.md"]) expect([path, sharedPathRefusal(path, true)]).toEqual([path, null]);
});

test("een combinerend teken na een emoji met variatieteken staat op niets en wordt geweigerd; een keycap en een emoji blijven gewoon (ronde 8, V4)", () => {
  for (const path of ["Alfa \u2764\uFE0F\u0301/n.md", "Alfa \u2764\u0301/n.md", "Alfa \u2764\uFE0F\u0301\u0301/n.md", "notities/\u2B50\uFE0E\u0308.md"]) {
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, "hidden_characters"]);
  }
  for (const path of ["Alfa \u2764\uFE0F/n.md", "notities/1\uFE0F\u20E3 eerst.md", "notities/#\uFE0F\u20E3 kop.md", "notities/Cafe\u0301.md"]) {
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, null]);
  }
});

test("een sleutel in een nieuw pad wordt gezien (S2); een pad dat het team al heeft, staat er al (ronde 7, Z7)", () => {
  const token = ["gh", "p_", "B".repeat(36)].join("");
  expect(sharedPathRefusal(`notes/${token}.md`)).toBe("secret");
  expect(sharedPathRefusal(`notes/${token}.md`, true)).toBeNull();
  expect(noteProblem(`notes/${token}.md`, "# a\n")).toMatchObject({ problem: "unsafe_path", refusal: "secret" });
});

test("een onzichtbaar teken in de eigen tekst is van de AI, ook als het team elders zo'n teken heeft; alleen een regel van het team is van het team (X6)", () => {
  const team = "# Taken\n- [ ] collega ‮verborgen\n";
  const check = (content: string) => notesProblems([{ path: "taken.md", content, team, merged: false }])[0] ?? null;
  // The whole text replaced, with an invisible character of its own on another line.
  expect(check("# Taken\n- [ ] collega verborgen\n- [ ] van mij ​\n")).toEqual({ problem: "hidden_characters", path: "taken.md", line: 3, team: false });
  expect(check("# Taken\n- [ ] collega ‮verborgen\n- [ ] van mij ​\n")).toEqual({ problem: "hidden_characters", path: "taken.md", line: 3, team: false });
  // Only the team's line: then it is the team's, at its line in the team's note.
  expect(check("# Taken\n\n- [ ] collega ‮verborgen\n- [ ] van mij\n")).toEqual({ problem: "hidden_characters", path: "taken.md", line: 2, team: true });
});

test("een knop van Meta Bind (meta-bind-button) voert code of een commando uit bij een klik: herkend, ook in een lijstpunt (S5)", () => {
  for (const code of [
    "```meta-bind-button\nlabel: x\nstyle: default\nactions:\n  - type: inlineJS\n    code: \"app.vault.adapter.write('x','y')\"\n```\n",
    "- ~~~meta-bind-button\nlabel: x\nactions:\n  - type: command\n    command: x\n~~~\n",
  ]) expect([code, runsInObsidian(code)]).toEqual([code, true]);
  expect(runsInObsidian("```meta-bind\nINPUT[toggle:x]\n```")).toBe(false);
});

test("de patronen voor geheimen raken geen gewone hoofdletters of base64, en zien een Slack-token ook na een letter (ronde 8, V10)", () => {
  const aws = ["AK", "IA"].join("") + "ABCDEFGHIJKLMNOP";
  const google = ["AI", "za"].join("") + "B".repeat(35);
  const slack = ["xo", "xb-"].join("") + "1234567890-abcdef";
  // A run of capitals and digits with the prefix inside it, visibly made up.
  const capitals = ["X".repeat(3) + "ASIA" + "ABCDEFGHIJKLMNOP", "Q".repeat(2) + "AKIA" + "Z".repeat(16) + "7"];
  for (const text of [...capitals, `X${aws}`, `${aws}9`, `data:image/png;base64,iVBORw0KGgo${google}`, `abc+${google}`]) {
    expect([text, secretIn("", `zie ${text} hier`)]).toEqual([text, null]);
  }
  for (const text of [aws, `key${aws}`, `${aws}_`, google, `_${google}`, `=${google}`, `notities/${google}`, slack, `token${slack}`]) {
    expect([text, secretIn("", `zie ${text} hier`)?.reason ?? null]).not.toEqual([text, null]);
  }
  // Without the word boundary before `sk-ant-` and `sk-proj-`, these ordinary names would be refused: it stays.
  for (const path of ["notities/risk-ant-analyse-van-het-project-beta.md", "notities/task-proj-planning-overzicht-2026.md"]) expect([path, sharedPathRefusal(path)]).toEqual([path, null]);
});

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
  expect(SHARE_MESSAGES.pathSecret(1)).toContain("Kies een andere naam");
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
