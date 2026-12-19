import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { keys } from "~/backend/queries";
import type { Chat, Page } from "~/backend/types";

import { dropSession, SESSION_LIST_KEYS, withoutSession, withSession } from "./session-cache";

function chat(id: string, extra: Partial<Chat> = {}): Chat {
  return {
    id,
    projectId: "p",
    title: `Sessie ${id}`,
    untitled: false,
    createdAt: 1_000,
    updatedAt: 1_000,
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

const page = (items: Chat[]): Page<Chat> => ({ items, nextCursor: null });

describe("withSession", () => {
  it("puts a new session first, so the sidebar lists it before its next poll", () => {
    const next = withSession(page([chat("a"), chat("b")]), chat("new", { untitled: true, updatedAt: 9_000 }));
    expect(next?.items.map((item) => item.id)).toEqual(["new", "a", "b"]);
  });

  it("takes the store's title and status for a known session", () => {
    const next = withSession(page([chat("a"), chat("b")]), chat("b", { title: "Offerte voor een klant", status: "running", updatedAt: 5_000 }));
    expect(next?.items.map((item) => [item.id, item.title, item.status])).toEqual([
      ["a", "Sessie a", "idle"],
      ["b", "Offerte voor een klant", "running"],
    ]);
  });

  it("returns the same page when nothing changed", () => {
    const current = page([chat("a"), chat("b")]);
    expect(withSession(current, chat("b"))).toBe(current);
  });

  it("leaves a page that was never read alone", () => {
    expect(withSession(undefined, chat("a"))).toBeUndefined();
  });
});

describe("withoutSession", () => {
  it("drops the session and keeps the list when it was not in it", () => {
    const list = [chat("a"), chat("b")];
    expect(withoutSession(list, "a").map((item) => item.id)).toEqual(["b"]);
    expect(withoutSession(list, "x")).toBe(list);
  });
});

describe("dropSession", () => {
  it("takes a deleted session out of Recent and its project's sessions at once", () => {
    const client = new QueryClient();
    client.setQueryData([...keys.recent, 24], [chat("a"), chat("b")]);
    client.setQueryData(keys.sessions("p"), page([chat("a"), chat("b")]));
    dropSession(client, { id: "a", projectId: "p" });
    expect(client.getQueryData<Chat[]>([...keys.recent, 24])?.map((item) => item.id)).toEqual(["b"]);
    expect(client.getQueryData<Page<Chat>>(keys.sessions("p"))?.items.map((item) => item.id)).toEqual(["b"]);
  });
});

describe("SESSION_LIST_KEYS", () => {
  it("refreshes the history, Recent, Voor jou's cards and the project counts", () => {
    expect(SESSION_LIST_KEYS).toEqual([keys.allSessions, keys.recent, keys.attention, keys.summaries]);
  });
});
