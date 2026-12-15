import { describe, expect, it } from "vitest";

import type { BrainHistoryEntry, BrainStatus } from "~/backend/types";

import { attentionKind, brainChip, brainRecovery, entryNotes, noteTitle, teamOf } from "./model";

const status = (patch: Partial<BrainStatus> = {}): BrainStatus => ({
  kind: "project", state: "synced", remote: "git@gitlab.com:team/brein.git", branch: "main", ahead: 0, behind: 0, lastSyncAt: 1_000,
  conflictFiles: [], conflictBy: null, merging: false, error: null, repairable: false, fixInNotes: false, pendingTrust: [], unshared: [], warnings: [], excluded: [],
  ...patch,
});

const entry = (author: string, at: number, files: string[] = []): BrainHistoryEntry => ({ commit: `${author}-${at}`, author, at, title: "x", chatId: null, files });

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
  it("is a conflict, parts that can run code, or an error; nothing otherwise", () => {
    expect(attentionKind(status({ kind: "personal", state: "conflict" }))).toBe("conflict");
    // A shared layer makes no commits of its own, so it has nothing to clash with.
    expect(attentionKind(status({ state: "conflict" }))).toBeNull();
    expect(attentionKind(status({ state: "needs_trust", pendingTrust: [{ path: "opencode.json", kind: "config", mcpServers: [] }] }))).toBe("needs_trust");
    expect(attentionKind(status({ state: "needs_trust" }))).toBeNull();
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
  it("lists colleagues from the history, newest first, never the user", () => {
    const history = [entry("Jij", 30), entry("Sanne de Vries", 20), entry("Ahmed Yilmaz", 25), entry("Sanne de Vries", 10)];
    expect(teamOf(history, "Jij")).toEqual(["Ahmed Yilmaz", "Sanne de Vries"]);
    expect(teamOf([entry("Lotte", 1), entry("Lotte", 2)], "Lotte")).toEqual([]);
  });
});

describe("note titles", () => {
  it("shows a note's file name as a title", () => {
    expect(noteTitle("knowledge/offertes/kortingsbeleid.md")).toBe("Kortingsbeleid");
    expect(noteTitle("knowledge/producten/pakketten-2026.md")).toBe("Pakketten 2026");
  });

  it("lists the Markdown notes a history entry touched, by title", () => {
    const entry: BrainHistoryEntry = { commit: "1a2b3c4", author: "Anna", at: 1_000, title: "Offerte", chatId: null, files: ["offertes/kortingsbeleid.md", "bijlagen/prijzen.pdf", "pakketten-2026.md"] };
    expect(entryNotes(entry)).toEqual(["Kortingsbeleid", "Pakketten 2026"]);
  });
});
