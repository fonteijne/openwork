import { expect, test } from "bun:test";

import { APP_RULES } from "../src/personal.ts";
import {
  appendsTo, hiddenLine, noteProblem, runsInObsidian, SHARE_LIMITS, SHARE_PATH_MAX, sharedPath, sharedPathRefusal, shareVersion, titleProblem,
} from "../src/share.ts";

// --- de padregel (R5, D6) -------------------------------------------------------------------------

test("de padregel weigert elke plek waar een notitie bij een collega meer dan tekst wordt, of het bijwerken breekt", () => {
  const refused: Array<[string, string]> = [
    // De vorm die git vastlegt, en namen die niet op elk systeem kunnen.
    ["", "form"], ["/x.md", "form"], ["a//x.md", "form"], ["./x.md", "form"], ["a/../x.md", "form"], ["x.md/", "form"],
    ["a:b.md", "form"], ["Aux.md", "form"], ["con.md", "form"], ["map/NUL.md", "form"], ["a\\b.md", "form"], ["a*b.md", "form"],
    ["Notitie.md ", "form"], ["Notitie.md.", "form"], ["map /x.md", "form"], ["x\n.md", "hidden_characters"], ["a#b.md", "form"], ["[x].md", "form"],
    // NFD in plaats van NFC.
    ["Café.md", "form"],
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
  for (const path of ["_system/Index.md", "10 Projects/Alfa/Alfa.md", "10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg.md", "taken.md", "Notitie .md", "Café.md", "Git~1/x.md", "todo~1.md"]) {
    expect([path, sharedPathRefusal(path)]).toEqual([path, null]);
  }
  const longest = `${"a".repeat(79)}/${"b".repeat(79)}/${"c".repeat(SHARE_PATH_MAX - 163)}.md`;
  expect([longest.length, sharedPathRefusal(longest)]).toEqual([SHARE_PATH_MAX, null]);
  expect(sharedPathRefusal(`${longest}x`.replace(/\.mdx$/, "x.md"))).toBe("too_long");
  expect(sharedPathRefusal(`${"a".repeat(81)}.md`)).toBe("form");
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

test("de versie hangt af van project, titel, en per notitie pad, tekst en basis, in die volgorde", () => {
  const notes = [{ path: "a.md", content: "A", base: null }, { path: "b.md", content: "B", base: "abc" }];
  const version = shareVersion({ workspaceId: "ws", title: "T", notes });
  expect(version).toMatch(/^[0-9a-f]{64}$/);
  expect(shareVersion({ workspaceId: "ws", title: "T", notes: [...notes] })).toBe(version);
  for (const other of [
    { workspaceId: "ws2", title: "T", notes }, { workspaceId: "ws", title: "T2", notes }, { workspaceId: "ws", title: "T", notes: [...notes].reverse() },
    { workspaceId: "ws", title: "T", notes: [notes[0], { ...notes[1], base: null }] }, { workspaceId: "ws", title: "T", notes: [notes[0], { ...notes[1], content: "B2" }] },
  ]) expect(shareVersion(other)).not.toBe(version);
});

// --- de regels van de app (aanvulling van de regie) ---------------------------------------------

test("de regels van de app beloven niet dat BonzaiWork zelf deelt: naar het team gaat iets alleen met /delen en de kaart", () => {
  expect(APP_RULES).not.toContain("deelt je wijzigingen");
  expect(APP_RULES).not.toContain("Teamkennis hoort in het projectbrein");
  expect(APP_RULES).toContain("/delen");
  expect(APP_RULES).toContain("brein_delen");
  expect(APP_RULES).toContain("Voer zelf nooit git uit");
});

// --- wat de kaart toont, is wat er gaat (review van de regie) ------------------------------------

test("tekens die niets tonen of de leesrichting omdraaien: geweigerd in pad en inhoud; regeleinde, tab en U+200D niet", async () => {
  const { hiddenLine } = await import("../src/share.ts");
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

test("de versie op de kaart dekt ook de auteur", async () => {
  const { cardVersion } = await import("../src/share.ts");
  const proposal = { version: "abc" };
  const anna = { name: "Anna Verzonnen", email: "anna@example.invalid" };
  expect(cardVersion(proposal, anna)).toBe(cardVersion({ version: "abc" }, { ...anna }));
  expect(cardVersion(proposal, anna)).not.toBe(cardVersion(proposal, { ...anna, email: "anders@example.invalid" }));
  expect(cardVersion(proposal, anna)).not.toBe(cardVersion(proposal, null));
  expect(cardVersion(proposal, anna)).not.toBe(cardVersion({ version: "abd" }, anna));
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
