import { describe, expect, it } from "vitest";

import type { Chat } from "~/backend/types";
import { copy } from "~/copy";

import { dayBucket, groupSessions, sessionTitle, sessionWhen, startProject } from "./sessions-model";

const NOW = new Date(2026, 11, 1, 15, 0).getTime();
const at = (daysAgo: number, hour = 10) => new Date(2026, 11, 1 - daysAgo, hour, 0).getTime();

function chat(id: string, updatedAt: number, extra: Partial<Chat> = {}): Chat {
  return {
    id,
    projectId: "p1",
    title: `Sessie ${id}`,
    untitled: false,
    createdAt: updatedAt,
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
  };
}

describe("dayBucket", () => {
  it("splits on calendar days", () => {
    expect(dayBucket(at(0, 0), NOW)).toBe("today");
    expect(dayBucket(at(1, 23), NOW)).toBe("yesterday");
    expect(dayBucket(at(1, 0), NOW)).toBe("yesterday");
    expect(dayBucket(at(2), NOW)).toBe("week");
    expect(dayBucket(at(6), NOW)).toBe("week");
    expect(dayBucket(at(7), NOW)).toBe("earlier");
  });
});

describe("groupSessions", () => {
  const chats = [chat("a", at(0)), chat("b", at(1), { title: "Financiën Q4" }), chat("c", at(3), { archived: true }), chat("d", at(30), { preview: "Offerte verstuurd" })];
  const projectName = (id: string) => (id === "p1" ? "Offertes 2026" : null);

  it("groups by day and hides archived sessions", () => {
    const groups = groupSessions(chats, { query: "", archived: false, projectName, now: NOW });
    expect(groups.map((group) => [group.bucket, group.chats.map((entry) => entry.id)])).toEqual([
      ["today", ["a"]],
      ["yesterday", ["b"]],
      ["earlier", ["d"]],
    ]);
  });

  it("shows archived sessions on request", () => {
    const groups = groupSessions(chats, { query: "", archived: true, projectName, now: NOW });
    expect(groups.find((group) => group.bucket === "week")?.chats.map((entry) => entry.id)).toEqual(["c"]);
  });

  it("matches every word in title, preview or project, without accents", () => {
    expect(groupSessions(chats, { query: "financien", archived: false, projectName, now: NOW }).flatMap((group) => group.chats.map((entry) => entry.id))).toEqual(["b"]);
    expect(groupSessions(chats, { query: "offerte verstuurd", archived: false, projectName, now: NOW }).flatMap((group) => group.chats.map((entry) => entry.id))).toEqual(["d"]);
    expect(groupSessions(chats, { query: "offertes", archived: false, projectName, now: NOW })).toHaveLength(3);
    expect(groupSessions(chats, { query: "niets", archived: false, projectName, now: NOW })).toEqual([]);
  });
});

describe("startProject", () => {
  const projects = [{ id: "a", pinned: false }, { id: "b", pinned: false }, { id: "c", pinned: false }];
  it("prefers the route, then the last project, then the first", () => {
    expect(startProject(projects, "b", "c")?.id).toBe("b");
    expect(startProject(projects, null, "c")?.id).toBe("c");
    expect(startProject(projects, "gone", "gone")?.id).toBe("a");
    expect(startProject([], null, null)).toBeNull();
  });
  it("falls back to the first pinned project before the first listed one", () => {
    const withPin = [{ id: "a", pinned: false }, { id: "b", pinned: true }];
    expect(startProject(withPin, null, "gone")?.id).toBe("b");
    expect(startProject(withPin, null, "a")?.id).toBe("a");
    expect(startProject(withPin, "a", null)?.id).toBe("a");
  });
});

describe("sessionWhen", () => {
  it("shows the clock time today, and yesterday only under a day heading", () => {
    expect(sessionWhen(at(0, 9), { grouped: false, now: NOW })).toMatch(/^09[:.]00$/);
    expect(sessionWhen(at(1, 9), { grouped: true, now: NOW })).toMatch(/^09[:.]00$/);
    expect(sessionWhen(at(1, 9), { grouped: false, now: NOW })).toBe("yesterday");
  });
});

describe("sessionTitle", () => {
  it("names an untitled or blank session the same way everywhere", () => {
    expect(sessionTitle({ title: "Offerte voor een bakkerij", untitled: false })).toBe("Offerte voor een bakkerij");
    expect(sessionTitle({ title: "Offerte voor een klant", untitled: true })).toBe(copy.ui2.session.untitled);
    expect(sessionTitle({ title: "  ", untitled: false })).toBe(copy.ui2.session.untitled);
  });
});
