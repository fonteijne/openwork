import { describe, expect, it } from "vitest";

import type { BrainHistoryEntry, BrainStatus } from "~/backend/types";

import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";

import { mergeAliases } from "./harness-model";

import { attentionKind, brainChip, brainRecovery, entryNoteFiles, entryNotes, isSystemFile, linkOf, noteTitle, stoppedSentence, teamOf } from "./model";

const status = (patch: Partial<BrainStatus> = {}): BrainStatus => ({
  kind: "project", state: "synced", remote: "git@gitlab.com:team/brein.git", branch: "main", ahead: 0, behind: 0, lastSyncAt: 1_000,
  conflictFiles: [], conflictBy: null, merging: false, error: null, repairable: false, fixInNotes: false, unshared: [], warnings: [], excluded: [],
  ...patch,
});

const entry = (author: string, at: number, files: string[] = []): BrainHistoryEntry => ({ commit: `${author}-${at}`, author, at, title: "x", chatId: null, files, mine: false });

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
    const entry: BrainHistoryEntry = { commit: "1a2b3c4", author: "Een collega", at: 1_000, title: "Offerte", chatId: null, files: ["offertes/kortingsbeleid.md", "bijlagen/prijzen.pdf", "pakketten-2026.md"], mine: false };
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

  it("shows a place online as the user pasted it, never the stored git@ form (A21)", () => {
    expect(linkOf({ link: "https://gitlab.com/team/kennis/", remote: "git@gitlab.com:team/kennis.git" })).toBe("https://gitlab.com/team/kennis/");
    expect(linkOf({ link: null, remote: "git@gitlab.com:team/kennis.git" })).toBe("https://gitlab.com/team/kennis");
    expect(linkOf({ remote: null })).toBeNull();
    expect(linkOf({ link: "git@gitlab.com:team/kennis.git", remote: "git@gitlab.com:team/kennis.git" })).toBe("https://gitlab.com/team/kennis");
  });

  it("offers no Opnieuw proberen to a server that presents itself differently (A24)", () => {
    expect(brainRecovery(status({ state: "error", problem: "host_changed" }))).toBeNull();
  });

  it("says why a brain stopped in the app's sentence for its code; the server's only as detail (B1.3)", () => {
    expect(stoppedSentence({ problem: "offline", error: "x" })).toEqual({ sentence: problemCopy.status.sentences.offline, detail: "x" });
    expect(stoppedSentence({ problem: null, error: "x" })).toEqual({ sentence: problemCopy.status.general, detail: "x" });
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
