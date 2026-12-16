import { describe, expect, it } from "vitest";

import type { DayItem, Meeting, Todo, TodayView, UpcomingBucket, UpcomingRow } from "~/backend/types";

import { activeView, bucketTasks, canShareTodo, layerTasks, meetingsToday, taskCount, taskCounts, taskRows, unlistedRows } from "./model";

const todo = (id: string, extra: Partial<Todo> = {}): Todo => ({
  id, brainId: "p1", brainName: "Offertes", brainKind: "project", path: "taken.md", line: 1, text: id, done: false, owner: "ik", due: "2026-12-01", dueKind: "deadline", mine: true, layer: "shared", projectId: "p1", ...extra,
});
const row = (id: string, bucket: UpcomingBucket, extra: Partial<Todo> = {}): UpcomingRow => ({ kind: "todo", key: `todo:${id}`, bucket, date: "2026-12-01", todo: todo(id, extra) });
const meeting: Meeting = { id: "m", title: "Overleg", start: 1, end: 2, allDay: false, location: null, organizer: null, link: null };
const meetingRow = (bucket: UpcomingBucket): UpcomingRow => ({ kind: "meeting", key: `meeting:${bucket}`, bucket, date: "2026-12-01", meeting });

const view = (upcoming: UpcomingRow[], extra: Partial<TodayView> = {}): TodayView => ({
  enabled: true, handles: [], start: null, upcoming, unlisted: [], items: [], plan: null, focus: null, cleanup: [], counts: { mine: upcoming.length, backlog: 0, inbox: 0 },
  done: [], sent: [], close: null, connectors: { calendar: { state: "off", detail: null, checkedAt: null }, mail: { state: "off", detail: null, checkedAt: null } },
  rounds: [], ...extra,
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

  it("is nul zonder agent of als hij uit staat", () => {
    expect(taskCount(undefined)).toBe(0);
    expect(taskCount(null)).toBe(0);
    expect(taskCount(view([row("l", "late")], { enabled: false }))).toBe(0);
    expect(activeView(view([], { enabled: false }))).toBeNull();
  });
});

describe("Taken: wat de lijst niet toont", () => {
  it("zijn de eigen open taken die de server apart meegeeft, als rijen; zonder datum zonder dag", () => {
    const rows = unlistedRows(view([row("a", "today")], { unlisted: [todo("x", { due: null }), todo("y", { due: "2027-06-01" })] }));
    expect(rows.map((entry) => [entry.todo.id, entry.date])).toEqual([["x", ""], ["y", "2027-06-01"]]);
  });

  it("zijn er niet zonder agent", () => {
    expect(unlistedRows(undefined)).toEqual([]);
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

describe("Taken en Vandaag: twee groepen (fase 6)", () => {
  it("zet de eigen taken en die van het team apart, eigen eerst, elk in hun emmers", () => {
    const groups = layerTasks([row("team", "late"), row("eigen", "week", { layer: "own" }), row("eigen-laat", "late", { layer: "own" }), meetingRow("today")]);
    expect(groups.map((group) => group.layer)).toEqual(["own", "shared"]);
    expect(groups[0]?.groups.map((bucket) => [bucket.bucket, bucket.rows.map((entry) => entry.todo.id)])).toEqual([["late", ["eigen-laat"]], ["week", ["eigen"]]]);
    expect(groups[1]?.groups.map((bucket) => bucket.rows.map((entry) => entry.todo.id))).toEqual([["team"]]);
  });

  it("laat een groep zonder taken weg", () => {
    expect(layerTasks([row("eigen", "today", { layer: "own" })]).map((group) => group.layer)).toEqual(["own"]);
  });

  it("telt per groep voor Vandaag", () => {
    const current = view([row("t", "late"), row("e1", "today", { layer: "own" }), row("e2", "late", { layer: "own" })]);
    expect(taskCounts(current, "own")).toEqual({ late: 1, today: 1 });
    expect(taskCounts(current, "shared")).toEqual({ late: 1, today: 0 });
    expect(taskCounts(current)).toEqual({ late: 2, today: 1 });
  });
});

describe("Delen met het team: alleen waar dat mag (T5)", () => {
  const layered = new Set(["p1"]);
  it("staat bij een eigen taak van een project met een gedeelde laag", () => {
    expect(canShareTodo(todo("a", { layer: "own", projectId: "p1" }), layered)).toBe(true);
  });
  it("staat niet bij een taak van het team, van Mijn agent of van een project zonder laag", () => {
    expect(canShareTodo(todo("team", { layer: "shared", projectId: "p1" }), layered)).toBe(false);
    expect(canShareTodo(todo("mijn-agent", { layer: "own", projectId: null }), layered)).toBe(false);
    expect(canShareTodo(todo("zonder-laag", { layer: "own", projectId: "p2" }), layered)).toBe(false);
    expect(canShareTodo(todo("afgevinkt", { layer: "own", projectId: "p1", done: true }), layered)).toBe(false);
  });
});
