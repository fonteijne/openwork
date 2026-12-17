// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { createDemoBackend } from "~/backend/demo";
import type { AttentionItem, DayItem, Meeting } from "~/backend/types";

import { addTargets, FOCUS_BLOCK_MINUTES, focusMinutes, formatDay, meetingTime, minutesUntil, readableName, withWorld } from "./model";

const meeting: Meeting = { id: "m", title: "Overleg", start: new Date(2026, 10, 13, 10, 20).getTime(), end: new Date(2026, 10, 13, 11, 20).getTime(), allDay: false, location: null, organizer: null, link: null };
const message: DayItem = { kind: "message", key: "mail:1", source: "mail", title: "T", from: "F", why: "W", draft: null, link: null, reply: null, at: 5 };
const promise: DayItem = { kind: "commitment", key: "belofte:1", source: "mail", text: "X", who: "mine", person: null, due: null, brainId: null, link: null, at: 9 };
const soon: DayItem = { kind: "meeting", key: "meeting:m", meeting, prep: null, at: 1 };

describe("de kaarten van de wereld in Voor jou", () => {
  it("staan na wat een agent stilzet en vóór mislukte chats; de afspraak eerst, dan berichten, dan beloftes", () => {
    const items: AttentionItem[] = [
      { kind: "proposal", proposal: { id: "p", preference: "x", reason: null, at: 1, file: null, replaces: null }, at: 1 },
      { kind: "chat_failed", projectId: "a", chatId: "c", chatTitle: "Chat", error: { kind: "unknown", detail: null }, at: 99 },
      { kind: "brain", projectId: "a", state: "conflict", at: 3 },
    ];
    const merged = withWorld(items, [promise, message, soon]);
    expect(merged.map((item) => (item.kind === "world" ? `world:${item.item.kind}` : item.kind))).toEqual(["world:meeting", "world:message", "world:commitment", "chat_failed", "brain", "proposal"]);
  });

  it("zonder kaarten van de wereld verandert de lijst niet", () => {
    const items: AttentionItem[] = [{ kind: "brain", projectId: "a", state: "error", at: 3 }];
    expect(withWorld(items, [])).toEqual(items);
  });
});

describe("de focusregel", () => {
  it("telt hele minuten en begint bij nul, ook als de klok terugloopt", () => {
    expect(focusMinutes(1_000, 1_000 + 59_000)).toBe(0);
    expect(focusMinutes(1_000, 1_000 + 25 * 60_000 + 5)).toBe(FOCUS_BLOCK_MINUTES);
    expect(focusMinutes(5_000, 1_000)).toBe(0);
  });
});

describe("datums en tijden", () => {
  it("leest een datum en een afspraak zoals een mens ze zegt", () => {
    expect(formatDay("2026-11-16")).toBe("Mon 16 Nov");
    expect(formatDay("geen datum")).toBe("geen datum");
    expect(meetingTime(meeting)).toBe("10:20–11:20");
    expect(meetingTime({ ...meeting, allDay: true })).toBeNull();
    expect(minutesUntil(meeting.start, meeting.start - 19.5 * 60_000)).toBe(20);
  });
});

describe("een afzender op een kaart", () => {
  it("toont de naam zonder spaties eromheen, of niets", () => {
    expect(readableName(" De marketeer ")).toBe("De marketeer");
    expect(readableName("  ")).toBeNull();
    expect(readableName("")).toBeNull();
    expect(readableName(null)).toBeNull();
  });
});

describe("waar een nieuwe taak heen kan (A4)", () => {
  it("biedt elk project dat niet gearchiveerd is, ook buiten Mijn agent; niet Mijn agent zelf, dat staat er al als eigen keuze", async () => {
    localStorage.clear();
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    const listed = await backend.projects.list();
    const stray = await backend.projects.createPersonal({ name: "Los", color: "jade", icon: "folder", allowedModels: null });
    const projects = new Map([...listed, stray].map((project) => [project.id, project]));
    const archived = listed.find((project) => project.archivedAt !== null);
    const targets = addTargets(projects, "p-mijn-brein").map((project) => project.id);
    // The folder decides nothing here: the server refuses a project without its own list.
    expect(targets).toContain(stray.id);
    expect(targets).not.toContain("p-mijn-brein");
    if (archived) expect(targets).not.toContain(archived.id);
    expect(targets.length).toBe([...projects.values()].filter((project) => project.archivedAt === null && project.id !== "p-mijn-brein").length);
  });
});
