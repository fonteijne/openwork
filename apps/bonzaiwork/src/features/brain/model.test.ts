import { describe, expect, it } from "vitest";

import type { BrainHistoryEntry, BrainStatus } from "~/backend/types";

import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";
import { isSystemFile } from "~/lib/tools";

import { mergeAliases, methodName } from "./harness-model";

import { attentionKind, authorProblems, brainChip, brainRecovery, entryNoteFiles, entryNotes, entryTitle, linkOf, noteTitle, stoppedSentence, teamOf } from "./model";

const status = (patch: Partial<BrainStatus> = {}): BrainStatus => ({
  kind: "project", state: "synced", remote: "git@gitlab.com:team/brein.git", branch: "main", ahead: 0, behind: 0, lastSyncAt: 1_000,
  conflictFiles: [], merging: false, error: null, errorCode: null, errorData: null, repairable: false, fixInNotes: false, unshared: [], notices: [], excluded: [],
  ...patch,
});

const entry = (author: string, at: number, files: string[] = []): BrainHistoryEntry => ({ commit: `${author}-${at}`, author, at, title: "x", chatId: null, files, created: [], mine: false, kind: null });

describe("how a stopped brain starts again (issue 23)", () => {
  it("repairs only a guarded git error; any other stop is retried", () => {
    expect(brainRecovery(status({ state: "error", repairable: true }))).toBe("repair");
    expect(brainRecovery(status({ state: "error" }))).toBe("retry");
    expect(brainRecovery(status({ state: "offline" }))).toBe("retry");
    // Mijn agent whose private repository refuses what it sends: tried again too.
    expect(brainRecovery(status({ kind: "personal", state: "read_only" }))).toBe("retry");
    expect(brainRecovery(status({ state: "synced" }))).toBeNull();
  });
});

describe("naam en e-mail voor het team (review van App 2, rij 6)", () => {
  it("keurt een e-mailadres met dezelfde regel als de server", () => {
    expect(authorProblems("Jij", "jij@voorbeeld.nl").ok).toBe(true);
    expect(authorProblems("Jij", "a@b@c").email).toBe(copy.share.authorEmailInvalid);
    expect(authorProblems("Jij", "geen-apenstaartje").ok).toBe(false);
  });
});

describe("the one reason to act", () => {
  it("is a conflict or an error; nothing otherwise", () => {
    expect(attentionKind(status({ kind: "personal", state: "conflict" }))).toBe("conflict");
    // A shared layer makes no commits of its own, so it has nothing to clash with.
    expect(attentionKind(status({ state: "conflict" }))).toBeNull();
    expect(attentionKind(status({ state: "error" }))).toBe("error");
    expect(attentionKind(status({ state: "behind", behind: 2 }))).toBeNull();
  });

  it("shows as icon + word: amber for a decision, red for a failure, a lock for read-only", () => {
    expect(brainChip(status({ kind: "personal", state: "conflict" })).status).toBe("waiting");
    expect(brainChip(status({ state: "error" })).status).toBe("failed");
    expect(brainChip(status({ state: "read_only" })).status).toBe("locked");
    expect(brainChip(status({ state: "syncing" })).status).toBe("running");
    expect(brainChip(status(), 1_000)).toEqual({ status: "idle", label: "Bijgewerkt zojuist" });
  });

  it("says a shared layer is brought up to date, never shared", () => {
    expect(brainChip(status({ state: "syncing" })).label).toBe("Bezig met bijwerken");
    expect(brainChip(status({ kind: "personal", state: "syncing" })).label).toBe("Bezig met delen");
    expect(brainChip(status({ state: "offline" })).label).toBe("Geen verbinding");
  });
});

describe("the team in the state line", () => {
  it("lists colleagues from the history, newest first, never the user (by `mine`, not by name)", () => {
    const own = (author: string, at: number): BrainHistoryEntry => ({ ...entry(author, at), mine: true });
    const history = [own("Jij", 30), entry("De boekhouder", 20), entry("Een collega", 25), entry("De boekhouder", 10)];
    expect(teamOf(history)).toEqual(["Een collega", "De boekhouder"]);
    // The user under another name is still the user; a colleague called "Jij" is still a colleague.
    expect(teamOf([own("Een andere naam", 1), entry("Jij", 2)])).toEqual(["Jij"]);
  });
});

describe("note titles", () => {
  it("shows a note's file name as a title", () => {
    expect(noteTitle("knowledge/offertes/kortingsbeleid.md")).toBe("Kortingsbeleid");
    expect(noteTitle("knowledge/producten/pakketten-2026.md")).toBe("Pakketten 2026");
  });

  it("lists the Markdown notes a history entry touched, by title", () => {
    const entry: BrainHistoryEntry = { commit: "1a2b3c4", author: "Een collega", at: 1_000, title: "Offerte", chatId: null, files: ["offertes/kortingsbeleid.md", "bijlagen/prijzen.pdf", "pakketten-2026.md"], created: [], mine: false, kind: null };
    expect(entryNotes(entry)).toEqual(["Kortingsbeleid", "Pakketten 2026"]);
  });
});

describe("fase 7: what a history row and a status show", () => {
  it("leaves the files BonzaiWork keeps for itself out of a row's notes (A10)", () => {
    const row = entry("Jij", 1, ["_system/Registry.md", "AGENTS.md", "USER.md", "SOUL.md", "HARNESS/x.md", "_meta/voorkeuren.md", "10 Projects/Offertes/AGENTS.md", "30 Resources/Pakketten.md"]);
    expect(entryNotes(row)).toEqual(["Pakketten"]);
    expect(entryNoteFiles(row)).toEqual(["30 Resources/Pakketten.md"]);
    expect(isSystemFile("_system/Index.md")).toBe(true);
    expect(isSystemFile("30 Resources/Index.md")).toBe(false);
  });

  it("shows a place online in the https form, never the stored git@ form (A21)", () => {
    expect(linkOf({ remote: "git@gitlab.com:team/kennis.git" })).toBe("https://gitlab.com/team/kennis");
    expect(linkOf({ remote: "https://gitlab.com/team/kennis" })).toBe("https://gitlab.com/team/kennis");
    expect(linkOf({ remote: null })).toBeNull();
  });

  it("offers no Opnieuw proberen to a server that presents itself differently (A24)", () => {
    expect(brainRecovery(status({ state: "error", errorCode: "host_changed" }))).toBeNull();
  });

  it("says for Mijn agent that a note with something like a password was not kept, never that it was not shared (review-c 4)", () => {
    const data = { secrets: [{ path: "30 Resources/Klantmails.md" }] };
    expect(stoppedSentence({ kind: "personal", errorCode: "secret", errorData: data, error: "x" }).sentence).toBe(problemCopy.statusWithData.secretOwn(["Klantmails"]));
    expect(stoppedSentence({ kind: "project", errorCode: "secret", errorData: data, error: "x" }).sentence).toBe(problemCopy.statusWithData.secret(["Klantmails"]));
  });

  it("says why for a server this computer does not know, without a button that cannot help (review van App 2, rij 8)", () => {
    expect(brainRecovery(status({ state: "error", errorCode: "host_unknown" }))).toBeNull();
    expect(stoppedSentence({ kind: "project", errorCode: "host_unknown", errorData: null, error: "x" }).sentence).toBe(problemCopy.status.sentences.host_unknown);
    // Someone else changed it just now: trying again helps, and the sentence says so.
    expect(brainRecovery(status({ state: "error", errorCode: "rejected" }))).toBe("retry");
    expect(stoppedSentence({ kind: "project", errorCode: "rejected", errorData: null, error: "x" }).sentence).toBe(problemCopy.status.sentences.rejected);
    // It can last: the sentence ends with what to do then (slotronde).
    expect(problemCopy.status.sentences.rejected).toMatch(/blijft het misgaan, vraag dan je beheerder/);
  });

  it("says why a brain stopped in the app's sentence for its code; the server's only as detail (B1.3)", () => {
    expect(stoppedSentence({ kind: "project", errorCode: "offline", errorData: null, error: "x" })).toEqual({ sentence: problemCopy.status.sentences.offline, detail: "x" });
    expect(stoppedSentence({ kind: "project", errorCode: null, errorData: null, error: "x" })).toEqual({ sentence: problemCopy.status.general, detail: "x" });
  });

  it("puts the server's data in its places, a note by its name (B1.3)", () => {
    expect(stoppedSentence({ kind: "project", errorCode: "keep_too_much", errorData: { found: { files: 900, bytes: 1 }, limit: { files: 500, bytes: 2 } }, error: "x" }).sentence).toBe(problemCopy.statusWithData.keep_too_much(900, 500));
    // Not too many files but too much: the size, never "10 bestanden, hoogstens 500".
    const size = stoppedSentence({ kind: "project", errorCode: "keep_too_much", errorData: { found: { files: 10, bytes: 60 * 1024 * 1024 }, limit: { files: 500, bytes: 50 * 1024 * 1024 } }, error: "x" }).sentence;
    expect(size).toBe(problemCopy.statusWithData.keep_too_much_size("60 MB", "50 MB"));
    expect(stoppedSentence({ kind: "project", errorCode: "local_changes", errorData: { paths: ["30 Resources/prijslijst.md"] }, error: "x" }).sentence).toBe(problemCopy.statusWithData.local_changes("Prijslijst"));
    expect(stoppedSentence({ kind: "project", errorCode: "incoming_refused", errorData: { path: "a/b.md", refusal: "excluded" }, error: "x" }).sentence).toBe(problemCopy.statusWithData.incoming_excluded("B"));
    // Without its data the general sentence, never a sentence with a hole in it.
    expect(stoppedSentence({ kind: "project", errorCode: "local_changes", errorData: null, error: "x" }).sentence).toBe(problemCopy.status.general);
  });

  it("names a change BonzaiWork made by its kind and the note, the same in both histories (A9, A34, A38, B1.5)", () => {
    const made = (kind: BrainHistoryEntry["kind"], title: string, files: string[]): BrainHistoryEntry => ({ ...entry("Jij", 1, files), kind, title });
    expect(entryTitle(made("note_restored", "antwoorden-oktober teruggezet", ["10 Projects/Klantenservice/faq/antwoorden-oktober.md"]))).toBe("Antwoorden oktober teruggezet");
    expect(entryTitle(made("note_restored", "Notitie teruggezet", ["30 Resources/Retourbeleid.md"]))).toBe("Retourbeleid teruggezet");
    expect(entryTitle(made("note_restored", "Notitie teruggezet", ["taken.md"]))).toBe(`${copy.brain.history.todoList} teruggezet`);
    expect(entryTitle(made("turn_reverted", "Offerte schrijven", []))).toBe("Ongedaan gemaakt: Offerte schrijven");
    expect(entryTitle(made("project_made", "Project gemaakt", []))).toBe("Project gemaakt");
    expect(entryTitle(made("own", "Eigen wijzigingen", []))).toBe("Zelf aangepast");
    expect(entryTitle(made(null, "Offerte voor een klant", []))).toBe("Offerte voor een klant");
  });
});

describe("one werkwijze with two names (A26)", () => {
  it("joins /share to /delen; both names stay", () => {
    const item = (name: string, kind: "command" | "skill" = "command") => ({ kind, name, source: "bundled" as const, version: "1", description: "Deel iets" });
    const merged = mergeAliases([item("delen"), item("share"), item("capture"), item("share", "skill")]);
    expect(merged.map((entry) => [entry.name, entry.names])).toEqual([["delen", ["delen", "share"]], ["capture", ["capture"]], ["share", ["share"]]]);
    expect(copy.brain.harness.kinds.command(["delen", "share"])).toBe("/delen of /share");
  });
});

describe("de werkwijzen van BonzaiWork in de woorden van de app (B1.11)", () => {
  it("geeft een werkwijze waarvan de naam geen gewoon Nederlands woord is een Nederlandse naam; een andere naam blijft leesbaar zoals hij is", () => {
    expect(methodName("capture")).toBe("Vastleggen");
    expect(methodName("brein-mensen")).toBe("Mensen");
    // `/share` is `/delen` under another name.
    expect(methodName("share")).toBe("Delen");
    expect(methodName("onthoud")).toBe("Onthoud");
    expect(methodName("klantmail-schrijven")).toBe("Klantmail schrijven");
  });
});

describe("de opdracht aan de agent bij Mijn agent (slotronde, review-1 rij 7)", () => {
  it("spreekt niet van delen, een team of een project: Mijn agent deelt met niemand", () => {
    const prompt = copy.attention.brain.askAgentPrompt(true, { said: "De zin van de server." });
    expect(prompt).not.toMatch(/delen|deelt|team|project/i);
    expect(prompt).toContain("De zin van de server.");
  });

  it("maakt bij iets als een wachtwoord de opdracht zelf, met het pad en zonder de zin van de server (laatste ronde, review-1 rij 1)", () => {
    const own = copy.attention.brain.askAgentPrompt(true, { secrets: ["30 Resources/Klantmails.md"] });
    expect(own).toContain("'30 Resources/Klantmails.md'");
    expect(own).toContain("wachtwoord of sleutel");
    expect(own).not.toMatch(/delen|deelt|team|project|Niet gedeeld|regel/i);
    const project = copy.attention.brain.askAgentPrompt(false, { secrets: ["a.md", "b.md"] });
    expect(project).toContain("'a.md' en 'b.md'");
    expect(project).not.toMatch(/brein/i);
  });
});
