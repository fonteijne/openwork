import { describe, expect, it } from "vitest";

import { shareAttention, sortAttention, type AttentionItem, type ChatStatus, type ShareProposal } from "~/backend/types";
import { copy } from "~/copy";
import { formatDateTime } from "~/lib/format";
import { attentionKey, attentionProjectId } from "../home/model";

import { chatsWithOpenShare, chatStatusWithShare, sharedNoteName, splitPath, foldedNotes, linesByTurn, shareLines, trailingWhitespace, COLLAPSE_LINES, diffLines, diffRows, noteKind, shareForChat, shareNotice, splitLines } from "./share-model";

const NOW = 1_800_000_000_000;
const HOUR = 60 * 60_000;

function share(patch: Partial<ShareProposal> = {}): ShareProposal {
  return {
    id: "share_000000000001",
    projectId: "p1",
    chatId: "c1",
    title: "Vergadering",
    notes: [{ path: "10 Projects/Alfa/Overleg.md", content: "Tekst\n", previous: null, appends: false }],
    version: "v1",
    author: { name: "De planner", email: "planner@voorbeeld.nl" },
    at: NOW - 1000,
    state: "open",
    outcome: null,
    waitingFor: null,
    ...patch,
  };
}

const outcome = (patch: Partial<NonNullable<ShareProposal["outcome"]>> = {}) => ({ at: NOW - HOUR, commit: null, problem: null, path: null, line: null, by: null, keptIn: null, later: false, ...patch });

describe("splitLines", () => {
  it("geeft elke regel met zijn regeleinde, en telt de laatste regel zonder regeleinde niet als lege regel", () => {
    expect(splitLines("a\nb\n")).toEqual([{ text: "a", end: "lf" }, { text: "b", end: "lf" }]);
    expect(splitLines("a\r\nb")).toEqual([{ text: "a", end: "crlf" }, { text: "b", end: "none" }]);
    expect(splitLines("")).toEqual([]);
  });

  it("breekt niet op een losse \\r: die staat in de regel, zoals de hele notitie hem toont (B8)", () => {
    expect(splitLines("a\rb\n")).toEqual([{ text: "a\rb", end: "lf" }]);
  });
});

describe("diffLines", () => {
  it("toont wat erbij komt en wat weggaat, en laat de rest staan", () => {
    const rows = diffLines("a\nb\nc\n", "a\nB\nc\nd\n");
    expect(rows).toEqual([
      { kind: "same", text: "a", end: "lf" },
      { kind: "removed", text: "b", end: "lf" },
      { kind: "added", text: "B", end: "lf" },
      { kind: "same", text: "c", end: "lf" },
      { kind: "added", text: "d", end: "lf" },
    ]);
  });

  it("is eerlijk over de bytes: alleen een regeleinde erbij aan het eind is een wijziging (B8)", () => {
    expect(diffLines("a\nb", "a\nb\n")).toEqual([
      { kind: "same", text: "a", end: "lf" },
      { kind: "removed", text: "b", end: "none" },
      { kind: "added", text: "b", end: "lf" },
    ]);
  });

  it("is eerlijk over de bytes: een ander soort regeleinde is een wijziging (B8)", () => {
    const rows = diffLines("a\r\nb\r\n", "a\nb\n");
    expect(rows.filter((row) => row.kind === "removed")).toEqual([{ kind: "removed", text: "a", end: "crlf" }, { kind: "removed", text: "b", end: "crlf" }]);
    expect(rows.filter((row) => row.kind === "added")).toEqual([{ kind: "added", text: "a", end: "lf" }, { kind: "added", text: "b", end: "lf" }]);
  });

  it("toont bij gemengde regeleinden alleen de regel die in zijn regeleinde verschilt als gewijzigd", () => {
    expect(diffLines("a\r\nb\n", "a\nb\n")).toEqual([
      { kind: "removed", text: "a", end: "crlf" },
      { kind: "added", text: "a", end: "lf" },
      { kind: "same", text: "b", end: "lf" },
    ]);
  });

  it("toont twee teksten die in bytes verschillen nooit als alleen ongewijzigd (B8)", () => {
    const pairs: Array<[string, string]> = [["a", "a\n"], ["a\n", "a"], ["a\r\n", "a\n"], ["a\rb", "a\nb"], ["a\n\n", "a\n"]];
    for (const [before, after] of pairs) expect(diffLines(before, after).some((row) => row.kind !== "same")).toBe(true);
  });

  it("geeft elke regel van beide teksten terug, ook als de tekst te groot is om te vergelijken", () => {
    const before = Array.from({ length: 3000 }, (_, i) => `oud ${i}`).join("\n");
    const after = Array.from({ length: 3000 }, (_, i) => `nieuw ${i}`).join("\n");
    const rows = diffLines(before, after);
    expect(rows.filter((row) => row.kind === "removed")).toHaveLength(3000);
    expect(rows.filter((row) => row.kind === "added")).toHaveLength(3000);
  });

  it("is leeg bij twee gelijke teksten niet: elke regel staat erin als ongewijzigd", () => {
    expect(diffLines("a\nb", "a\nb").every((row) => row.kind === "same")).toBe(true);
  });
});

describe("diffRows", () => {
  it("laat ongewijzigde regels ver van een wijziging weg en zegt hoeveel", () => {
    const lines = Array.from({ length: 30 }, (_, i) => `regel ${i}`);
    const next = [...lines];
    next[15] = "veranderd";
    const rows = diffRows(diffLines(lines.join("\n"), next.join("\n")));
    expect(rows.some((row) => row.kind === "gap")).toBe(true);
    expect(rows.filter((row) => row.kind === "same" || row.kind === "gap").length).toBeLessThan(30);
    // Wat verandert staat er altijd in.
    expect(rows.filter((row) => row.kind === "added").map((row) => row.kind === "added" && row.text)).toEqual(["veranderd"]);
    expect(rows.filter((row) => row.kind === "removed").map((row) => row.kind === "removed" && row.text)).toEqual(["regel 15"]);
  });
});

describe("noteKind", () => {
  it("noemt een notitie nieuw, gewijzigd of een aanvulling", () => {
    expect(noteKind({ path: "a.md", content: "x", previous: null, appends: false })).toBe("new");
    expect(noteKind({ path: "a.md", content: "x", previous: "y", appends: false })).toBe("changed");
    expect(noteKind({ path: "taken.md", content: "x", previous: "y", appends: true })).toBe("appended");
    // Een aanvulling op iets wat er niet is, is gewoon nieuw.
    expect(noteKind({ path: "taken.md", content: "x", previous: null, appends: true })).toBe("new");
  });
});

describe("shareForChat", () => {
  it("geeft alleen het voorstel van die chat, en alleen als het nog open of bezig is", () => {
    const here = share({ id: "share_a", chatId: "c1" });
    const other = share({ id: "share_b", chatId: "c2" });
    const done = share({ id: "share_c", chatId: "c1", state: "shared" });
    expect(shareForChat([other, here, done], "c1")?.id).toBe("share_a");
    expect(shareForChat([other, here, done], "c2")?.id).toBe("share_b");
    expect(shareForChat([other, here, done], "c3")).toBeNull();
    expect(shareForChat([done], "c1")).toBeNull();
  });

  it("neemt het nieuwste als er twee zijn", () => {
    const old = share({ id: "share_old", at: 1 });
    const fresh = share({ id: "share_new", at: 2 });
    expect(shareForChat([old, fresh], "c1")?.id).toBe("share_new");
  });
});

describe("shareNotice", () => {
  it("zegt hoeveel notities er gedeeld zijn", () => {
    const shared = share({ state: "shared", outcome: outcome({ commit: "abc1234" }) });
    expect(shareNotice(shared)).toEqual({ tone: "done", text: copy.share.done(["Overleg"]), kept: null, canWithdraw: false });
  });

  it("zegt dat het wacht op verbinding en laat intrekken toe", () => {
    expect(shareNotice(share({ state: "waiting", waitingFor: "connection" }))).toMatchObject({ tone: "waiting", text: copy.share.waiting.connection, canWithdraw: true });
  });

  it("zegt waarop het wacht als de teamkennis even weg is, niet dat je offline bent (A48)", () => {
    expect(shareNotice(share({ state: "waiting", waitingFor: "layer" }))).toMatchObject({ tone: "waiting", text: copy.share.waiting.layer, canWithdraw: true });
  });

  it("zegt bij een conflict op een nieuwe notitie dat het team intussen een notitie met die naam heeft, niet dat iemand haar wijzigde (review-c 11)", () => {
    const fresh = { path: "10 Projects/Alfa/Nieuw.md", content: "x\n", previous: null, appends: false };
    const notice = shareNotice(share({ state: "conflict", notes: [fresh], outcome: outcome({ problem: "conflict", path: fresh.path, by: "Een collega" }) }));
    expect(notice?.text).toBe(copy.share.problem.conflictNew({ note: "'Nieuw'", by: "Een collega" }));
    expect(notice?.text).not.toContain("wijzigde");
  });

  it("heeft een eigen zin na een herstart, met waar de eigen kopie staat (A49, A42)", () => {
    const notice = shareNotice(share({ state: "failed", outcome: outcome({ problem: "restarted", keptIn: "Niet gedeeld/20261216-0336-12" }) }));
    expect(notice?.text).toBe(copy.share.problem.restarted);
    // What the user can do now: no card comes back after a restart (review van App 2, rij 10).
    expect(notice?.text).toContain("/delen");
    expect(notice?.kept).toBe(copy.share.keptIn(formatDateTime(NOW - HOUR)));
  });

  it("toont een slot in plaats van een fout als iemand anders het kan aanzetten (A41)", () => {
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: "read_only" }) }))?.tone).toBe("blocked");
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: "no_access" }) }))?.tone).toBe("blocked");
    // What the rules refuse in the notes is a lock too, as for a to-do on Taken (C5).
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: "secret" }) }))?.tone).toBe("blocked");
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: "unknown" }) }))?.tone).toBe("problem");
  });

  it("noemt bij een conflict wie, welke notitie en waar de eigen versie staat", () => {
    const conflict = share({ state: "conflict", notes: [{ path: "10 Projects/Alfa/Overleg.md", content: "Tekst\n", previous: "Oud\n", appends: false }], outcome: outcome({ problem: "conflict", path: "10 Projects/Alfa/Overleg.md", by: "De boekhouder", keptIn: "Niet gedeeld/2026-12-15 10.30" }) });
    const notice = shareNotice(conflict);
    expect(notice?.tone).toBe("problem");
    expect(notice?.text).toContain("De boekhouder");
    expect(notice?.text).toContain("'Overleg'");
    expect(notice?.text).not.toContain("10 Projects");
    expect(notice?.kept).toBe(copy.share.keptIn(formatDateTime(NOW - HOUR)));
  });

  it("valt niet om bij een mislukking zonder uitkomst of met een onbekende reden", () => {
    expect(shareNotice(share({ state: "failed", outcome: null }))?.text).toBe(copy.share.problem.unknown);
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: null }) }))?.text).toBe(copy.share.problem.unknown);
    expect(shareNotice(share({ state: "conflict", outcome: outcome({ problem: null }) }))?.text).toBe(copy.share.problem.unknown);
  });

  it("zegt niets over een open, bezig of afgewezen voorstel: dat staat op de kaart of is voorbij", () => {
    expect(shareNotice(share({ state: "open" }))).toBeNull();
    expect(shareNotice(share({ state: "sharing" }))).toBeNull();
    expect(shareNotice(share({ state: "rejected" }))).toBeNull();
  });

  it("legt een verborgen teken uit met het bestand en de regel (hidden_characters)", () => {
    const text = shareNotice(share({ state: "failed", outcome: outcome({ problem: "hidden_characters", path: "10 Projects/Alfa/Overleg.md", line: 4 }) }))?.text ?? "";
    // Het teken staat in de notitie van het team: een collega haalt het weg, niet de agent.
    expect(text).toBe(
      "Niet gedeeld: in 'Overleg' van het team staat een teken dat BonzaiWork niet doorlaat: je ziet het niet, of het draait de leesrichting om. Vraag iemand van je team het daar weg te halen.",
    );
    expect(text).not.toContain("agent");
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: "hidden_characters", path: null, line: null }) }))?.text).toBe(
      "Niet gedeeld: in een notitie van het team staat een teken dat BonzaiWork niet doorlaat: je ziet het niet, of het draait de leesrichting om. Vraag iemand van je team het daar weg te halen.",
    );
    // Waar de eigen versie staat, zegt de regel erbij, zoals bij de andere problemen.
    expect(shareNotice(share({ state: "failed", outcome: outcome({ problem: "hidden_characters", path: "_system/Index.md", line: 2, keptIn: "Niet gedeeld/x" }) }))?.kept).toBe(copy.share.keptIn(formatDateTime(NOW - HOUR)));
  });

  it("laat het woord uit git nergens zien", () => {
    const problems = ["conflict", "secret", "too_large", "unsafe_path", "not_clean", "read_only", "no_access", "layer_gone", "hidden_characters", "unknown"] as const;
    for (const problem of problems) {
      const text = shareNotice(share({ state: "failed", outcome: outcome({ problem, path: "a.md", by: "De boekhouder", line: 3 }) }))?.text ?? "";
      expect(text).not.toMatch(/\b(git|commit|branch|push|pull|merge|repo|remote|rebase)\b/i);
    }
  });
});

describe("shareAttention (Voor jou, R20)", () => {
  const projects = new Set(["p1"]);

  it("toont een open voorstel", () => {
    const items = shareAttention([share()], projects, NOW);
    expect(items).toHaveLength(1);
    expect(items[0]?.kind).toBe("share");
  });

  it("toont een conflict of fout alleen als het pas na het wachten kwam, tot 24 uur erna", () => {
    const later = share({ state: "conflict", outcome: outcome({ problem: "conflict", later: true }) });
    const direct = share({ id: "share_d", state: "failed", outcome: outcome({ problem: "unknown", later: false }) });
    const old = share({ id: "share_o", state: "failed", outcome: outcome({ problem: "unknown", later: true, at: NOW - 25 * HOUR }) });
    expect(shareAttention([later, direct, old], projects, NOW).map((item) => item.kind === "share" && item.share.id)).toEqual(["share_000000000001"]);
  });

  it("toont niets van gedeeld, wachtend, bezig of afgewezen, en niets van een project dat weg is", () => {
    const rest = (["shared", "waiting", "sharing", "rejected"] as const).map((state) => share({ id: `share_${state}`, state, outcome: outcome({ later: true }) }));
    expect(shareAttention(rest, projects, NOW)).toEqual([]);
    expect(shareAttention([share({ projectId: "weg" })], projects, NOW)).toEqual([]);
  });

  it("staat in de volgorde direct na een vraag en vóór de rest", () => {
    const items: AttentionItem[] = [
      { kind: "brain", projectId: "p1", state: "error", at: 9 },
      { kind: "share", share: share(), at: 5 },
      { kind: "question", projectId: "p1", chatId: "c", chatTitle: "Vraag", request: { id: "q", chatId: "c", fields: [] }, at: 1 },
      { kind: "chat_failed", projectId: "p1", chatId: "f", chatTitle: "Mislukt", error: { kind: "unknown", detail: null }, at: 7 },
    ];
    expect(sortAttention(items).map((item) => item.kind)).toEqual(["question", "share", "chat_failed", "brain"]);
  });

  it("heeft een sleutel per voorstel en staat, en een project", () => {
    const open: AttentionItem = { kind: "share", share: share(), at: 1 };
    const ended: AttentionItem = { kind: "share", share: share({ state: "failed" }), at: 1 };
    expect(attentionKey(open)).not.toBe(attentionKey(ended));
    expect(attentionProjectId(open)).toBe("p1");
  });
});

describe("COLLAPSE_LINES", () => {
  it("is ongeveer vijftien regels", () => {
    expect(COLLAPSE_LINES).toBe(15);
  });
});

describe("linesByTurn (U1, V5)", () => {
  const at = (time: number) => share({ id: `share_${time}`, at: time, state: "shared", outcome: outcome({ commit: "abc1234" }) });
  const ids = (turns: ReturnType<typeof linesByTurn>) => turns.map((turn) => turn.map((line) => line.id));

  it("zet een regel onder de laatste beurt waarvan het eerste bericht vóór het voorstel kwam", () => {
    const lines = shareLines([at(150), at(200), at(999)], [], "c1");
    expect(ids(linesByTurn(lines, [100, 200, 300], 3))).toEqual([["share_150"], ["share_200"], ["share_999"]]);
  });

  it("verdeelt de regels over de beurten, en laat een afgewezen poging naast een gedeelde staan", () => {
    const declined = { id: "share_twee", title: "Tweede", at: 250, decidedAt: 260 };
    const lines = shareLines([at(150)], [declined], "c1");
    const turns = linesByTurn(lines, [100, 200], 2);
    expect(turns.map((turn) => turn.map((line) => line.notice.tone))).toEqual([["done"], ["declined"]]);
  });

  it("na terugdraaien: een regel van een verborgen beurt schuift niet onder een zichtbare, hij staat er niet", () => {
    // Drie beurten, de laatste is teruggedraaid: alleen de eerste twee zijn zichtbaar.
    const lines = shareLines([at(150), at(250), at(350)], [], "c1");
    expect(ids(linesByTurn(lines, [100, 200, 300], 2))).toEqual([["share_150"], ["share_250"]]);
  });

  it("een regel met een tijd vóór de eerste beurt valt onder de eerste beurt: er staat geen verborgen beurt vóór (klokverschil, Y9)", () => {
    const lines = shareLines([at(50), at(150)], [], "c1");
    expect(ids(linesByTurn(lines, [100, 200], 2))).toEqual([["share_50", "share_150"], []]);
    // Ook als alleen de eerste beurt in beeld is.
    expect(ids(linesByTurn(lines, [100, 200], 1))).toEqual([["share_50", "share_150"]]);
    // Geen beurt in beeld: nergens.
    expect(linesByTurn(lines, [100, 200], 0)).toEqual([]);
    expect(linesByTurn(lines, [], 0)).toEqual([]);
  });
});

describe("shareLines en wat de server nog heeft (Y6)", () => {
  it("toont geen 'Niet gedeeld' voor een voorstel dat nog in de lijst van de server staat", () => {
    // In een ander venster afgewezen terwijl de server het (hier) nog als open voorstel heeft.
    const declined = { id: "share_000000000001", title: "Vergadering", at: NOW - 1000, decidedAt: NOW };
    expect(shareLines([share()], [declined], "c1")).toEqual([]);
    expect(shareLines([share({ state: "sharing" })], [declined], "c1")).toEqual([]);
    // Heeft de server hem niet meer, dan blijft de regel.
    expect(shareLines([], [declined], "c1").map((line) => line.notice.tone)).toEqual(["declined"]);
  });
});

describe("shareLines na een nieuw voorstel (B12)", () => {
  it.each(["secret", "hidden_characters", "unsafe_path", "too_large"] as const)("laat een poging die om %s geweigerd werd weg zodra er een nieuwer voorstel op de kaart staat", (problem) => {
    const refused = share({ id: "share_000000000001", state: "failed", at: NOW - 2 * HOUR, outcome: outcome({ problem }) });
    const newer = share({ id: "share_000000000002", state: "open", at: NOW - 1000 });
    expect(shareLines([refused, newer], [], "c1")).toEqual([]);
  });

  it("houdt een slot van de beheerder staan: dat geldt ook voor het nieuwe voorstel", () => {
    const locked = share({ id: "share_000000000001", state: "failed", at: NOW - 2 * HOUR, outcome: outcome({ problem: "read_only" }) });
    const newer = share({ id: "share_000000000002", state: "open", at: NOW - 1000 });
    expect(shareLines([locked, newer], [], "c1").map((line) => line.id)).toEqual(["share_000000000001"]);
  });
});

describe("foldedNotes (U2)", () => {
  const long = { path: "Lang.md", content: Array.from({ length: COLLAPSE_LINES + 1 }, (_, i) => `r${i}`).join("\n"), previous: null, appends: false };
  const short = { path: "Kort.md", content: "een\n", previous: null, appends: false };
  it("noemt alleen wat lang is en nog niet geopend", () => {
    expect(foldedNotes([long, short], new Set(), new Set())).toEqual(["Lang.md"]);
    expect(foldedNotes([long, short], new Set(), new Set(["Lang.md"]))).toEqual([]);
  });
});

describe("splitPath (U4)", () => {
  it("zet map en naam samen weer om tot het hele pad", () => {
    for (const path of ["a/b/c.md", "c.md", "_system/Index.md"]) {
      const { folder, name } = splitPath(path);
      expect(folder + name).toBe(path);
    }
    expect(splitPath("a/b/c.md")).toEqual({ folder: "a/b/", name: "c.md" });
    expect(splitPath("c.md")).toEqual({ folder: "", name: "c.md" });
  });
});

describe("de regel na het delen noemt de notities (U5)", () => {
  const note = (path: string) => ({ path, content: "x\n", previous: null, appends: false });
  const text = (...paths: string[]) => shareNotice(share({ state: "shared", notes: paths.map(note), outcome: outcome({ commit: "abc1234" }) }))?.text;

  it("noemt één of twee notities bij naam, zonder map en zonder .md", () => {
    // The whole name, date and all: no path stands under this line, and two dates must stay apart (juistheid K5).
    expect(text("10 Projects/Alfa/2026-12-15 Overleg lancering.md")).toBe("Gedeeld met het team: 2026-12-15 Overleg lancering");
    expect(text("a/Overleg.md", "_system/Index.md")).toBe("Gedeeld met het team: Overleg en de inhoudsopgave");
  });

  it("noemt bij meer dan twee de eerste twee en hoeveel er nog meer zijn", () => {
    expect(text("a/Een.md", "a/Twee.md", "a/Drie.md")).toBe("Gedeeld met het team: Een, Twee en nog 1 andere");
    expect(text("a/Een.md", "a/Twee.md", "a/Drie.md", "a/Vier.md", "a/Vijf.md")).toBe("Gedeeld met het team: Een, Twee en nog 3 andere");
  });

  it("valt terug op de korte zin als er geen notities meer zijn (24 uur na de uitkomst)", () => {
    expect(text()).toBe("Gedeeld met het team");
    expect(sharedNoteName("a/b/Notitie.MD")).toBe("Notitie");
    // Letterlijk, anders dan de titel in de geschiedenis: geen hoofdletter, streepjes blijven (W2).
    expect(sharedNoteName("a/kortings-beleid_2026.md")).toBe("kortings-beleid_2026");
  });
});

describe("trailingWhitespace (V9)", () => {
  it("splitst spaties en tabs aan het eind af, en samen is het de regel zoals hij is", () => {
    for (const line of ["Regel  ", "Tab\t", "Gemengd \t ", "Geen", "", "   "]) {
      const { body, trailing } = trailingWhitespace(line);
      expect(body + trailing).toBe(line);
    }
    expect(trailingWhitespace("Gemengd \t ")).toEqual({ body: "Gemengd", trailing: " \t ", spaces: 2, tabs: 1, other: 0 });
    expect(trailingWhitespace("Geen")).toEqual({ body: "Geen", trailing: "", spaces: 0, tabs: 0, other: 0 });
    // A long stretch of white space in the middle of a line is read once, not again from every position (A52).
    const long = `a${" ".repeat(200_000)}b `;
    const started = performance.now();
    expect(trailingWhitespace(long)).toMatchObject({ trailing: " ", spaces: 1 });
    expect(performance.now() - started).toBeLessThan(100);
  });

  it("markeert elke witruimte aan het eind, ook een harde spatie of een andere (Y8)", () => {
    for (const line of ["Hard\u00a0", "Smal\u202f", "Em\u2003 ", "Los\r", "Alles \t\u00a0"]) {
      const { body, trailing } = trailingWhitespace(line);
      expect(body + trailing).toBe(line);
      expect(trailing.length).toBeGreaterThan(0);
    }
    expect(trailingWhitespace("Hard\u00a0")).toEqual({ body: "Hard", trailing: "\u00a0", spaces: 0, tabs: 0, other: 1 });
    expect(trailingWhitespace("Alles \t\u00a0")).toEqual({ body: "Alles", trailing: " \t\u00a0", spaces: 1, tabs: 1, other: 1 });
    // Wat geen witruimte is, blijft in de regel.
    expect(trailingWhitespace("Punt.")).toEqual({ body: "Punt.", trailing: "", spaces: 0, tabs: 0, other: 0 });
  });

  it("noemt wat er aan het eind staat", () => {
    expect(copy.share.trailing(2, 0, 0)).toBe("eindigt op 2 spaties");
    expect(copy.share.trailing(1, 1, 0)).toBe("eindigt op 1 spatie en 1 tab");
    expect(copy.share.trailing(0, 0, 1)).toBe("eindigt op 1 ander soort spatie");
    expect(copy.share.trailing(1, 1, 2)).toBe("eindigt op 1 spatie, 1 tab en 2 andere soorten spaties");
  });
});

describe("een wachtende deelkaart telt als wachten op jou (A39)", () => {
  it("zet een stille chat met een open voorstel op wachten; bezig of mislukt gaat voor", () => {
    const waiting = chatsWithOpenShare([share({ projectId: "p1", chatId: "c1", state: "open" }), share({ projectId: "p1", chatId: "c2", state: "shared" })]);
    const chat = (id: string, status: ChatStatus, projectId = "p1") => ({ projectId, id, status });
    expect(chatStatusWithShare(chat("c1", "idle"), waiting)).toBe("waiting");
    expect(chatStatusWithShare(chat("c2", "idle"), waiting)).toBe("idle");
    expect(chatStatusWithShare(chat("c1", "running"), waiting)).toBe("running");
    expect(chatStatusWithShare(chat("c1", "failed"), waiting)).toBe("failed");
    // The same chat id in another project does not wait (review van App 2, rij 5).
    expect(chatStatusWithShare(chat("c1", "idle", "p2"), waiting)).toBe("idle");
  });
});

describe("de regel na delen noemt de inhoudsopgave zo (W27)", () => {
  it("noemt _system/Index.md de inhoudsopgave, niet Index", () => {
    const notice = shareNotice(share({ state: "shared", notes: [{ path: "a/Overleg.md", content: "x\n", previous: null, appends: false }, { path: "_system/Index.md", content: "x\n", previous: "", appends: true }] }));
    expect(notice?.text).toBe(copy.share.done(["Overleg", copy.share.noteRef.index]));
  });
});
