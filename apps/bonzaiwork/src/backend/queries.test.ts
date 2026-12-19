import { describe, expect, it } from "vitest";

import { withPinned } from "./queries";
import type { Chat, Page } from "./types";

function chat(id: string, updatedAt: number, pinned = false): Chat {
  return {
    id,
    projectId: "p",
    title: id,
    untitled: false,
    createdAt: 0,
    updatedAt,
    model: null,
    parentId: null,
    groupId: null,
    pinned,
    archived: false,
    note: null,
    status: "idle",
    revertMessageId: null,
    routineId: null,
    preview: null,
  };
}

describe("withPinned", () => {
  it("adds pinned sessions older than the first page, in date order", () => {
    const page: Page<Chat> = { items: [chat("new", 30), chat("mid", 20)], nextCursor: "next" };
    const merged = withPinned(page, [chat("old", 1, true)]);
    expect(merged.items.map((item) => item.id)).toEqual(["new", "mid", "old"]);
    expect(merged.nextCursor).toBe("next");
  });

  it("keeps the same page when every pinned session is already on it", () => {
    const pinned = chat("mid", 20, true);
    const page: Page<Chat> = { items: [chat("new", 30), pinned], nextCursor: "next" };
    expect(withPinned(page, [pinned])).toBe(page);
    expect(withPinned(page, [])).toBe(page);
  });
});
