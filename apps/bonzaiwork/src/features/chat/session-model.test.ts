import { describe, expect, it } from "vitest";

import type { Message, Model, ProjectFile, ToolPart } from "~/backend/types";

import {
  namedConnections,
  deliveredDocuments,
  documentSummary,
  documentTitle,
  documentTypeKey,
  effectiveChoice,
  insertMention,
  latestDocument,
  mentionAt,
  mentionFiles,
  parseSessionChoice,
  sessionSources,
  withoutFrontmatter,
} from "./session-model";

const ROOT = "/home/jij/Werkplek";

function tool(id: string, name: string, input: Record<string, unknown>, extra: Partial<ToolPart> = {}): ToolPart {
  return { type: "tool", id, tool: name, status: "completed", input, output: null, error: null, startedAt: 1_000, endedAt: 2_000, childChatId: null, ...extra };
}

function assistant(id: string, parts: Message["parts"], createdAt = 1_000): Message {
  return { id, chatId: "c", role: "assistant", createdAt, completedAt: createdAt + 5_000, parts, model: null, tokens: null, error: null };
}

describe("document titles and types", () => {
  it("takes the first # heading, else the file name", () => {
    expect(documentTitle("concepten/prd.md", "# Scherm-PRD nieuwe werkplek\n\n## Dit bouwen we eerst")).toBe("Scherm-PRD nieuwe werkplek");
    expect(documentTitle("concepten/prd.md", "Intro zonder kop")).toBe("prd");
    expect(documentTitle("data/omzet.csv", "# niet markdown")).toBe("omzet");
    expect(documentTitle("notities/a.md", null)).toBe("a");
  });

  it("takes a web page's own title, else the file name", () => {
    expect(documentTitle("webinar/uitnodiging.html", "<html><head><title>  Webinar:\n december </title></head></html>")).toBe("Webinar: december");
    expect(documentTitle("webinar/uitnodiging.htm", "<p>Zonder titel</p>")).toBe("uitnodiging");
  });

  it("drops the block of fields at the top of a note for the panel body, and keeps its heading", () => {
    // A16: the block of fields at the top of a note is not text to read, and the title under it still counts.
    expect(withoutFrontmatter("---\ntype: meeting\ndate: 2026-12-01\n---\n# Overleg\n\nTekst")).toBe("# Overleg\n\nTekst");
    expect(documentTitle("x/overleg.md", "---\ntype: meeting\n---\n# Overleg\n")).toBe("Overleg");
    expect(withoutFrontmatter("Tekst\n---\nmeer")).toBe("Tekst\n---\nmeer");
  });

  it("summarises with the first real paragraph", () => {
    expect(documentSummary("# Titel\n\n**Datum:** maandag\n\n- punt\n\nEen prototype waarmee we **drie** routes testen.")).toBe("Een prototype waarmee we drie routes testen.");
    expect(documentSummary("# Alleen een kop")).toBeNull();
    expect(documentSummary(`${"woord ".repeat(60)}`, 20)?.length).toBeLessThanOrEqual(20);
  });

  it("knows common types", () => {
    expect(documentTypeKey("a/b.md")).toBe("md");
    expect(documentTypeKey("b.DOCX")).toBe("docx");
    expect(documentTypeKey("b.xyz")).toBeNull();
  });
});

describe("delivered documents and sources", () => {
  const turn = [
    assistant("m1", [
      tool("t1", "read", { filePath: "notities/kickoff.md" }, { endedAt: 1_100 }),
      tool("t2", "webfetch", { url: "https://example.com/artikel" }, { output: "# Prototypes testen\n\nTest de routes die mensen elke dag lopen.", endedAt: 1_200 }),
      tool("t3", "write", { filePath: `${ROOT}/concepten/prd.md`, content: "# PRD" }, { endedAt: 1_300 }),
      tool("t4", "write", { filePath: "/elders/buiten.md" }, { endedAt: 1_400 }),
      tool("t5", "read", { filePath: "notities/kickoff.md" }, { status: "running", endedAt: null }),
      tool("t6", "breinen_brein_lezen", { brein: "Sales", pad: "werkwijze/offertes.md" }, { endedAt: 900 }),
      tool("t7", "websearch", { query: "prototypes testen" }, { endedAt: 800 }),
    ]),
  ];

  it("lists project documents the turn wrote, relative to the project", () => {
    expect(deliveredDocuments(turn[0] ? [turn[0]] : [], ROOT)).toEqual(["concepten/prd.md"]);
    expect(latestDocument([turn, []], ROOT)).toBe("concepten/prd.md");
    expect(latestDocument([[assistant("m2", [tool("r", "read", { filePath: "a.md" })])]], ROOT)).toBeNull();
  });

  it("derives sources from completed steps, newest first, each once", () => {
    const sources = sessionSources(turn, ROOT);
    expect(sources.map((source) => source.key)).toEqual(["file:concepten/prd.md", "web:https://example.com/artikel", "file:notities/kickoff.md", "brain:Sales:werkwijze/offertes.md", "search:prototypes testen"]);
    const web = sources.find((source) => source.kind === "web");
    expect(web).toMatchObject({ title: "Prototypes testen", summary: "Test de routes die mensen elke dag lopen." });
    expect(sources.find((source) => source.kind === "file" && source.path === "concepten/prd.md")).toMatchObject({ changed: true });
  });

  it("ignores user messages and failed steps", () => {
    const user: Message = { ...assistant("u", [tool("x", "read", { filePath: "a.md" })]), role: "user" };
    const failed = assistant("f", [tool("y", "read", { filePath: "b.md" }, { status: "error" })]);
    expect(sessionSources([user, failed], ROOT)).toEqual([]);
  });
});

describe("the @ mention", () => {
  it("finds the token at the caret when @ starts a word", () => {
    expect(mentionAt("Lees @notities/ki", 17)).toEqual({ start: 5, end: 17, query: "notities/ki" });
    expect(mentionAt("@", 1)).toEqual({ start: 0, end: 1, query: "" });
    expect(mentionAt("mail@voorbeeld", 14)).toBeNull();
    expect(mentionAt("Lees @a en meer", 15)).toBeNull();
  });

  it("inserts the path and a space", () => {
    const token = { start: 5, end: 9, query: "kic" };
    expect(insertMention("Lees @kic nu", token, "notities/kickoff.md")).toEqual({ text: "Lees @notities/kickoff.md nu", caret: 26 });
  });

  it("ranks files by how the name matches, newest first without a query", () => {
    const files: ProjectFile[] = [
      { path: "notities/kickoff.md", bytes: 1, updatedAt: 1, layer: "own" },
      { path: "onderzoek/interviews.md", bytes: 1, updatedAt: 3, layer: "own" },
      { path: "kick/overzicht.md", bytes: 1, updatedAt: 2, layer: "own" },
    ];
    expect(mentionFiles(files, "").map((file) => file.path)).toEqual(["onderzoek/interviews.md", "kick/overzicht.md", "notities/kickoff.md"]);
    expect(mentionFiles(files, "kick").map((file) => file.path)).toEqual(["notities/kickoff.md", "kick/overzicht.md"]);
    expect(mentionFiles(files, "ntv").map((file) => file.path)).toEqual(["onderzoek/interviews.md"]);
    expect(mentionFiles(files, "", 1)).toHaveLength(1);
  });
});

describe("session choice", () => {
  it("reads a stored choice defensively, and ignores an agent stored before there was one agent (V3-5)", () => {
    expect(parseSessionChoice({ model: { id: "m1", effort: "high" } })).toEqual({ model: { id: "m1", effort: "high" } });
    expect(parseSessionChoice({ model: { id: "m1", effort: "louder" } })).toEqual({ model: { id: "m1", effort: null } });
    // Stored before levels: the model id alone.
    expect(parseSessionChoice({ model: "m1", agent: "build" })).toEqual({ model: { id: "m1", effort: null } });
    expect(parseSessionChoice({ model: 3 })).toEqual({ model: null });
    expect(parseSessionChoice("m1")).toEqual({ model: null });
    expect(parseSessionChoice(null)).toEqual({ model: null });
  });

  it("drops a model that is no longer offered, and a level the model no longer has", () => {
    const models: Model[] = [{ id: "m1", name: "M1", efforts: ["low", "medium", "high"] }];
    expect(effectiveChoice({ model: { id: "gone", effort: null } }, models)).toEqual({ model: null });
    expect(effectiveChoice({ model: { id: "m1", effort: "high" } }, models)).toEqual({ model: { id: "m1", effort: "high" } });
    expect(effectiveChoice({ model: { id: "m1", effort: "max" } }, models)).toEqual({ model: { id: "m1", effort: "medium" } });
  });
});

describe("apps named in the prompt (V3-9)", () => {
  const connections = [{ name: "google-drive" }, { name: "Figma" }, { name: "crm" }];

  it("finds a connection by its name or a part of it that names the app, as a whole word", () => {
    expect(namedConnections("Zet het verslag in Drive en maak een schets in figma.", connections).map((entry) => entry.name)).toEqual(["google-drive", "Figma"]);
    expect(namedConnections("Kijk in google-drive", connections).map((entry) => entry.name)).toEqual(["google-drive"]);
  });

  it("does not match inside another word, nor on a maker or a kind", () => {
    expect(namedConnections("De driver en de figmaatjes", connections)).toEqual([]);
    expect(namedConnections("Bel google", connections)).toEqual([]);
    expect(namedConnections("Werk het CRM bij", connections).map((entry) => entry.name)).toEqual(["crm"]);
    expect(namedConnections("Boek het in Exact", [{ name: "exact-online" }]).map((entry) => entry.name)).toEqual(["exact-online"]);
    expect(namedConnections("Zet het online", [{ name: "exact-online" }])).toEqual([]);
  });
});
