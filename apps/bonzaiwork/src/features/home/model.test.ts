import { describe, expect, it } from "vitest";

import type { AttentionItem, Brain, BrainHistoryEntry, Chat, Routine } from "~/backend/types";

import { attentionKey, awayRows, lastUserText, nextRoutine } from "./model";

const chat = (id: string, projectId: string, updatedAt: number, extra: Partial<Chat> = {}): Chat => ({
  id,
  projectId,
  title: id,
  untitled: false,
  createdAt: updatedAt - 1000,
  updatedAt,
  model: null,
  parentId: null,
  groupId: null,
  pinned: false,
  archived: false,
  note: null,
  status: "idle",
  revertMessageId: null,
  routineId: null,
  preview: null,
  ...extra,
});

const brain = (projectId: string, kind: "project" | "personal" = "project"): Brain => ({
  projectId,
  path: `/b/${projectId}`,
  status: {
    kind,
    state: "synced",
    remote: null,
    branch: "main",
    ahead: 0,
    behind: 0,
    lastSyncAt: null,
    conflictFiles: [],
    merging: false,
    error: null,
    errorCode: null,
    errorData: null,
    repairable: false,
    fixInNotes: false,
    unshared: [],
    warnings: [],
    notices: [],
    excluded: [],
  },
  link: null,
});

const entry = (commit: string, author: string, at: number, mine = false): BrainHistoryEntry => ({ commit, author, at, title: commit, chatId: null, files: [], mine, kind: null });


describe("attentionKey", () => {
  it("keys a routine by its reason, so a missed and a failed run are two cards", () => {
    const base = { kind: "routine" as const, projectId: "p", routineId: "r", name: "r", detail: null, model: null, at: 1 };
    expect(attentionKey({ ...base, reason: "missed" })).not.toBe(attentionKey({ ...base, reason: "failed" }));
  });
});

describe("awayRows", () => {
  const now = 1_000_000;
  it("lists finished chats and colleagues' brain changes since lastSeenAt, newest first, capped", () => {
    const chats = [
      chat("old", "p", now - 500),
      chat("new", "p", now - 100),
      chat("running", "p", now - 50, { status: "running" }),
      chat("sub", "p", now - 40, { parentId: "new" }),
      chat("newer", "p", now - 10),
    ];
    const history = [
      { brain: brain("p"), entries: [entry("mine", "Jij", now - 5, true), entry("theirs", "Een collega", now - 20), entry("earlier", "Een collega", now - 900)] },
      { brain: brain("me", "personal"), entries: [entry("personal", "Ahmed", now - 1)] },
    ];
    const rows = awayRows({ chats, history, lastSeenAt: now - 200 });
    expect(rows.map((row) => row.key)).toEqual(["chat:newer", "brain:p:theirs", "chat:new"]);
    expect(awayRows({ chats, history, lastSeenAt: now - 200, limit: 2 })).toHaveLength(2);
  });
  it("skips what the person shared themselves by `mine`, whatever name the entry carries (A6)", () => {
    // The name changed after the commit, or the entry carries another spelling: `mine` still says it was this person.
    const history = [{ brain: brain("p"), entries: [entry("own", "Oude naam", 10, true), entry("theirs", "Een collega", 20)] }];
    expect(awayRows({ chats: [], history, lastSeenAt: 0 }).map((row) => row.key)).toEqual(["brain:p:theirs"]);
  });
});

describe("nextRoutine", () => {
  const routine = (id: string, state: Routine["state"], nextRunAt: number | null): Routine => ({
    id,
    projectId: "p",
    name: id,
    prompt: "",
    model: null,
    schedule: { kind: "daily", timezone: "Europe/Amsterdam", hour: 9, minute: 0 },
    state,
    needsAttentionReason: null,
    nextRunAt,
    lastRun: null,
    createdAt: 0,
    updatedAt: 0,
    brains: [],
  });
  it("picks the soonest active routine in the future", () => {
    const soonest = routine("b", "active", 200);
    expect(nextRoutine([routine("a", "active", 300), soonest, routine("c", "inactive", 100), routine("d", "active", 50)], 100)).toBe(soonest);
    expect(nextRoutine([], 100)).toBeNull();
  });
  it("skips a run that is already past (the Updates tab's 'Volgende' line uses it too)", () => {
    expect(nextRoutine([routine("late", "active", 500), routine("past", "active", 50), routine("off", "inactive", 200)], 100)?.id).toBe("late");
    expect(nextRoutine([routine("none", "active", null)], 100)).toBeNull();
  });
});

describe("lastUserText", () => {
  it("finds the last user message and joins its text parts", () => {
    const messages = [
      { id: "u1", role: "user" as const, parts: [{ type: "text", text: "eerste" }] },
      { id: "a1", role: "assistant" as const, parts: [{ type: "text", text: "antwoord" }] },
      { id: "u2", role: "user" as const, parts: [{ type: "file" }, { type: "text", text: "tweede" }] },
      { id: "a2", role: "assistant" as const, parts: [] },
    ];
    expect(lastUserText(messages)).toEqual({ id: "u2", text: "tweede" });
    expect(lastUserText([])).toBeNull();
  });
});
