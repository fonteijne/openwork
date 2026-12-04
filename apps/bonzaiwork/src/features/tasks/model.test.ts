import { describe, expect, it } from "vitest";

import type { DayItem, Meeting, Todo, TodayView, UpcomingBucket, UpcomingRow } from "~/backend/types";

import { activeView, bucketTasks, meetingsToday, taskCount, taskCounts, taskRows, unlistedCount } from "./model";

const todo = (id: string, extra: Partial<Todo> = {}): Todo => ({
  id, brainId: "p1", brainName: "Offertes", brainKind: "project", path: "taken.md", line: 1, text: id, done: false, owner: "ik", due: "2026-12-01", dueKind: "deadline", mine: true, ...extra,
});
const row = (id: string, bucket: UpcomingBucket, extra: Partial<Todo> = {}): UpcomingRow => ({ kind: "todo", key: `todo:${id}`, bucket, date: "2026-12-01", todo: todo(id, extra) });
const meeting: Meeting = { id: "m", title: "Overleg", start: 1, end: 2, allDay: false, location: null, organizer: null, link: null };
const meetingRow = (bucket: UpcomingBucket): UpcomingRow => ({ kind: "meeting", key: `meeting:${bucket}`, bucket, date: "2026-12-01", meeting });

const view = (upcoming: UpcomingRow[], extra: Partial<TodayView> = {}): TodayView => ({
  enabled: true, blocked: null, handles: [], start: null, upcoming, items: [], plan: null, focus: null, cleanup: [], counts: { mine: upcoming.length, backlog: 0, inbox: 0 },
  done: [], sent: [], close: null, connectors: { calendar: { state: "off", detail: null, checkedAt: null }, mail: { state: "off", detail: null, checkedAt: null }, slack: { state: "off", detail: null, checkedAt: null } },
  rounds: [], slackTodos: null, ...extra,
});

describe("Taken: de emmers", () => {
  it("laten afspraken weg en houden alleen open taken", () => {
    const rows = taskRows([row("a", "today"), meetingRow("today"), row("b", "week", { done: true })]);
    expect(rows.map((entry) => entry.todo.id)).toEqual(["a"]);
  });

  it("staan altijd in de volgorde te laat, vandaag, deze week, later; lege emmers vallen weg", () => {
    const groups = bucketTasks([row("w", "week"), row("l", "late"), row("t1", "today"), row("t2", "today")]);
    expect(groups.map((group) => group.bucket)).toEqual(["late", "today", "week"]);
    expect(groups[1]?.rows.map((entry) => entry.todo.id)).toEqual(["t1", "t2"]);
  });

  it("geeft geen emmers zonder taken", () => {
    expect(bucketTasks([meetingRow("today")])).toEqual([]);
  });
});

describe("Taken: de teller in de zijbalk", () => {
  it("telt eigen taken die te laat zijn of vandaag moeten, geen afspraken en niet die van een ander", () => {
    const current = view([row("l", "late"), row("t", "today"), row("w", "week"), row("x", "today", { mine: false }), meetingRow("today")]);
    expect(taskCounts(current)).toEqual({ late: 1, today: 1 });
    expect(taskCount(current)).toBe(2);
  });

  it("is nul zonder agent, als hij uit staat of geblokkeerd is", () => {
    expect(taskCount(undefined)).toBe(0);
    expect(taskCount(null)).toBe(0);
    expect(taskCount(view([row("l", "late")], { enabled: false }))).toBe(0);
    expect(taskCount(view([row("l", "late")], { blocked: "Maak eerst je agent aan" }))).toBe(0);
    expect(activeView(view([], { blocked: "x" }))).toBeNull();
  });
});

describe("Taken: wat de lijst niet toont", () => {
  it("is het aantal eigen open taken min de taken met een datum", () => {
    expect(unlistedCount(view([row("a", "today"), row("b", "later")], { counts: { mine: 5, backlog: 2, inbox: 0 } }))).toBe(3);
  });

  it("wordt nooit negatief en is nul zonder agent", () => {
    expect(unlistedCount(view([row("a", "today")], { counts: { mine: 0, backlog: 0, inbox: 0 } }))).toBe(0);
    expect(unlistedCount(undefined)).toBe(0);
  });
});

describe("Voor jou: afspraken van vandaag", () => {
  it("neemt alleen afspraken van vandaag", () => {
    expect(meetingsToday([meetingRow("today"), meetingRow("week"), row("a", "today")])).toEqual([meeting]);
  });

  it("laat een afspraak weg die al een eigen kaart in Wacht op jou heeft", () => {
    const card: DayItem = { kind: "meeting", key: "meeting:m", meeting, prep: null, at: 1 };
    expect(meetingsToday([meetingRow("today")], [card])).toEqual([]);
  });
});
