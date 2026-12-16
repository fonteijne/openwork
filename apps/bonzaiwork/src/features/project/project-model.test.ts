import { describe, expect, it } from "vitest";

import type { Chat, ProjectFile, Routine } from "~/backend/types";

import { buildUpdates, dayHeading, daysAgo, groupByDay, ownFiles, recentDocuments, shortDate } from "./project-model";

const WORDS = { today: "Vandaag", yesterday: "Gisteren" };
// Tuesday 1 December 2026, 15:00 local time.
const NOW = new Date(2026, 11, 1, 15, 0).getTime();
const HOUR = 3_600_000;

function chat(overrides: Partial<Chat>): Chat {
  return {
    id: "c1",
    projectId: "p1",
    title: "Offerte",
    untitled: false,
    createdAt: NOW - 2 * HOUR,
    updatedAt: NOW - 2 * HOUR,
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
    ...overrides,
  };
}

function routine(overrides: Partial<Routine>): Routine {
  return {
    id: "r1",
    projectId: "p1",
    name: "Weekoverzicht",
    prompt: "",
    model: null,
    schedule: { kind: "once", timezone: "Europe/Amsterdam", at: NOW },
    state: "active",
    needsAttentionReason: null,
    nextRunAt: null,
    lastRun: null,
    createdAt: 0,
    updatedAt: 0,
    brains: [],
    ...overrides,
  };
}

describe("recentDocuments", () => {
  it("keeps the newest files and leaves the instructions file out", () => {
    const files: ProjectFile[] = [
      { path: "AGENTS.md", bytes: 1, updatedAt: NOW, layer: "own" },
      { path: "a.md", bytes: 1, updatedAt: NOW - 3, layer: "own" },
      { path: "map/b.md", bytes: 1, updatedAt: NOW - 1, layer: "own" },
      { path: "c.md", bytes: 1, updatedAt: NOW - 2, layer: "own" },
      { path: "d.md", bytes: 1, updatedAt: NOW - 9, layer: "own" },
    ];
    expect(recentDocuments(files, 3).map((file) => file.path)).toEqual(["map/b.md", "c.md", "a.md"]);
  });
});

describe("dates", () => {
  it("counts calendar days, not 24-hour spans", () => {
    expect(daysAgo(new Date(2026, 11, 1, 0, 5).getTime(), NOW)).toBe(0);
    expect(daysAgo(new Date(2026, 10, 30, 23, 55).getTime(), NOW)).toBe(1);
  });

  it("writes a row date as sketched", () => {
    expect(shortDate(NOW - HOUR, NOW, WORDS)).toBe("Vandaag");
    expect(shortDate(NOW - 24 * HOUR, NOW, WORDS)).toBe("Gisteren");
    expect(shortDate(new Date(2026, 10, 27, 9).getTime(), NOW, WORDS)).toBe("27 nov");
    expect(shortDate(new Date(2025, 10, 27, 9).getTime(), NOW, WORDS)).toBe("27 nov 2025");
  });

  it("names older days in full", () => {
    expect(dayHeading(new Date(2026, 10, 30).getTime(), NOW, WORDS)).toBe("Gisteren");
    expect(dayHeading(new Date(2026, 10, 23).getTime(), NOW, WORDS)).toBe("maandag 23 november");
  });
});

describe("buildUpdates", () => {
  const empty = { chats: [], brainHistory: [], audit: [], routines: [] };

  it("orders everything newest first and leaves sub-tasks out", () => {
    const events = buildUpdates({
      ...empty,
      chats: [chat({ id: "a", createdAt: NOW - 3 * HOUR, updatedAt: NOW - 3 * HOUR }), chat({ id: "sub", parentId: "a", createdAt: NOW - HOUR })],
      brainHistory: [{ commit: "abc", author: "Een collega", at: NOW - HOUR, title: "Prijzen bijgewerkt", chatId: null, files: [], created: [], mine: false, kind: null }],
      audit: [{ id: "x", action: "config.update", summary: "Model gewijzigd", actor: "Jij", at: NOW - 4 * HOUR }],
    });
    expect(events.map((event) => event.id)).toEqual(["brain:abc", "session-start:a", "audit:x"]);
  });

  it("makes no lines for files: the own werkmap is not news (U1)", () => {
    const events = buildUpdates({
      ...empty,
      brainHistory: [{ commit: "abc", author: "Een collega", at: NOW - HOUR, title: "Prijzen bijgewerkt", chatId: null, files: ["30 Resources/Prijzen.md"], created: [], mine: false, kind: null }],
    });
    expect(events.map((event) => event.kind)).toEqual(["brain"]);
  });

  it("adds the session's latest state when it came later or still needs attention", () => {
    const events = buildUpdates({
      ...empty,
      chats: [
        chat({ id: "long", createdAt: NOW - 5 * HOUR, updatedAt: NOW - HOUR }),
        chat({ id: "short", createdAt: NOW - 2 * HOUR, updatedAt: NOW - 2 * HOUR + 60_000 }),
        chat({ id: "busy", createdAt: NOW - 30_000, updatedAt: NOW - 10_000, status: "running" }),
      ],
    });
    const phases = events.filter((event) => event.kind === "session").map((event) => (event.kind === "session" ? `${event.chat.id}:${event.phase}` : ""));
    expect(phases).toEqual(["busy:running", "busy:started", "long:updated", "short:started", "long:started"]);
  });

  it("keeps the user's own changes to the team's brain: they are shared too (U1)", () => {
    const events = buildUpdates({
      ...empty,
      brainHistory: [
        { commit: "mine", author: "Een andere naam", at: NOW - HOUR, title: "Taak afgevinkt", chatId: null, files: [], created: [], mine: true, kind: "todo_done" },
        { commit: "theirs", author: "Een collega", at: NOW - 2 * HOUR, title: "Kortingsbeleid", chatId: null, files: [], created: [], mine: false, kind: null },
      ],
    });
    expect(events.map((event) => event.id)).toEqual(["brain:mine", "brain:theirs"]);
  });

  it("shows a routine's last run when it has one", () => {
    const events = buildUpdates({
      ...empty,
      routines: [
        routine({ id: "never" }),
        routine({ id: "ran", lastRun: { id: "run1", routineId: "ran", trigger: "scheduled", status: "succeeded", skippedReason: null, chatId: "c9", scheduledAt: NOW - 2 * HOUR, startedAt: NOW - 2 * HOUR, finishedAt: NOW - HOUR, error: null } }),
      ],
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ kind: "routine", at: NOW - HOUR, status: "succeeded", chatId: "c9" });
  });
});

describe("groupByDay", () => {
  it("groups consecutive events per calendar day", () => {
    const events = buildUpdates({
      chats: [chat({ id: "a", createdAt: NOW - HOUR, updatedAt: NOW - HOUR }), chat({ id: "b", createdAt: NOW - 26 * HOUR, updatedAt: NOW - 26 * HOUR })],
      brainHistory: [],
      audit: [],
      routines: [],
    });
    const days = groupByDay(events);
    expect(days.map((day) => day.events.length)).toEqual([1, 1]);
    expect(daysAgo(days[1]?.day ?? 0, NOW)).toBe(1);
  });
});


describe("Mijn agent toont zijn eigen bestanden (A19)", () => {
  it("laat de bestanden van de projecten erin weg, en de systeembestanden uit Recente bestanden", () => {
    const at = (path: string, updatedAt: number): ProjectFile => ({ path, bytes: 1, updatedAt, layer: "own" });
    const files = [at("10 Projects/Offertes/prijslijst.md", 5), at("30 Resources/Klantmails.md", 4), at("USER.md", 9), at("_system/Index.md", 8), at("_meta/voorkeuren.md", 7)];
    expect(ownFiles(files, true).map((file) => file.path)).not.toContain("10 Projects/Offertes/prijslijst.md");
    expect(ownFiles(files, false)).toHaveLength(5);
    expect(recentDocuments(ownFiles(files, true), 3).map((file) => file.path)).toEqual(["30 Resources/Klantmails.md"]);
  });
});
