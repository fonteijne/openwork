import { describe, expect, it } from "vitest";

import type { Recording } from "~/backend/types";

import { countToReview, filterRecordings, formatClock, formatRecordingLength, groupByProject, needsReview, recordingState } from "./model";

function recording(id: string, patch: Partial<Recording> = {}): Recording {
  return {
    id,
    projectId: null,
    title: id,
    recordedAt: 0,
    durationSeconds: 600,
    participants: [],
    visibility: "private",
    status: "ready",
    summary: "## Samenvatting",
    reviewed: false,
    ...patch,
  };
}

describe("recordingState", () => {
  it("names processing, failed, to review and reviewed", () => {
    expect(recordingState({ status: "processing", reviewed: false })).toBe("processing");
    // A processing recording is never "checked", even when the flag says so.
    expect(recordingState({ status: "processing", reviewed: true })).toBe("processing");
    expect(recordingState({ status: "failed", reviewed: false })).toBe("failed");
    expect(recordingState({ status: "ready", reviewed: false })).toBe("review");
    expect(recordingState({ status: "ready", reviewed: true })).toBe("reviewed");
  });

  it("counts only ready reports that are not checked", () => {
    const list = [recording("a"), recording("b", { reviewed: true }), recording("c", { status: "processing" }), recording("d", { status: "failed" }), recording("e")];
    expect(list.filter(needsReview).map((entry) => entry.id)).toEqual(["a", "e"]);
    expect(countToReview(list)).toBe(2);
    expect(countToReview([])).toBe(0);
  });
});

describe("filterRecordings", () => {
  const list = [recording("old", { recordedAt: 1 }), recording("new", { recordedAt: 3, reviewed: true }), recording("mid", { recordedAt: 2 })];

  it("sorts newest first and keeps everything for Alle and Per project", () => {
    expect(filterRecordings(list, "all").map((entry) => entry.id)).toEqual(["new", "mid", "old"]);
    expect(filterRecordings(list, "project").map((entry) => entry.id)).toEqual(["new", "mid", "old"]);
  });

  it("keeps only reports to check for Te controleren", () => {
    expect(filterRecordings(list, "review").map((entry) => entry.id)).toEqual(["mid", "old"]);
  });

  it("does not reorder the input", () => {
    filterRecordings(list, "all");
    expect(list.map((entry) => entry.id)).toEqual(["old", "new", "mid"]);
  });
});

describe("groupByProject", () => {
  const names: Record<string, string> = { "p-b": "Offertes", "p-a": "Marketing" };
  const name = (id: string) => names[id] ?? null;

  it("groups by project name (nl), newest first inside, without project last", () => {
    const groups = groupByProject(
      [
        recording("x", { projectId: null, recordedAt: 5 }),
        recording("b1", { projectId: "p-b", recordedAt: 1 }),
        recording("a1", { projectId: "p-a", recordedAt: 2 }),
        recording("b2", { projectId: "p-b", recordedAt: 4 }),
      ],
      name,
      "Geen project",
    );
    expect(groups.map((group) => [group.name, group.recordings.map((entry) => entry.id)])).toEqual([
      ["Marketing", ["a1"]],
      ["Offertes", ["b2", "b1"]],
      ["Geen project", ["x"]],
    ]);
    expect(groups.at(-1)?.projectId).toBeNull();
  });

  it("puts a recording whose project is gone under Geen project", () => {
    const groups = groupByProject([recording("gone", { projectId: "p-removed" }), recording("none")], name, "Geen project");
    expect(groups).toHaveLength(1);
    expect(groups[0]?.name).toBe("Geen project");
    expect(groups[0]?.recordings.map((entry) => entry.id).sort()).toEqual(["gone", "none"]);
  });

  it("returns nothing for no recordings", () => {
    expect(groupByProject([], name, "Geen project")).toEqual([]);
  });
});

describe("formatClock", () => {
  it("pads minutes and seconds, adds hours past the hour", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(7)).toBe("00:07");
    expect(formatClock(247)).toBe("04:07");
    expect(formatClock(3723)).toBe("1:02:03");
    expect(formatClock(-4)).toBe("00:00");
    expect(formatClock(59.9)).toBe("00:59");
  });
});

describe("formatRecordingLength", () => {
  it("rounds to whole minutes, at least one, with hours past sixty", () => {
    expect(formatRecordingLength(10)).toBe("1m");
    expect(formatRecordingLength(2520)).toBe("42m");
    expect(formatRecordingLength(2545)).toBe("42m");
    expect(formatRecordingLength(3600)).toBe("1h");
    expect(formatRecordingLength(3900)).toBe("1h 5m");
  });
});
