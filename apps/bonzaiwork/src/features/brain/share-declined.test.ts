// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDemoBackend } from "~/backend/demo";
import { SHARE_OUTCOME_VISIBLE_MS, type ShareProposal } from "~/backend/types";
import { DECLINED_SHARES_PREFIX } from "~/lib/storage";

import { readDeclined, rememberDeclined } from "./share-declined";

const NOW = 1_800_000_000_000;

const proposal = (patch: Partial<ShareProposal> = {}): Pick<ShareProposal, "id" | "chatId" | "projectId" | "title" | "at"> => ({
  id: "share_000000000001",
  chatId: "c1",
  projectId: "p1",
  title: "Overleg over Alfa",
  at: NOW - 60_000,
  ...patch,
});

/** Every stored key of the declined shares, with what is in it. */
const stored = () => Object.fromEntries(Object.keys(localStorage).filter((key) => key.startsWith(DECLINED_SHARES_PREFIX)).map((key) => [key, localStorage.getItem(key)]));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

/** V6: what the person declined is kept per project and chat, as long as the server keeps an outcome. */
describe("afgewezen voorstellen op dit apparaat (V6)", () => {
  it("houdt ze per project en chat: dezelfde chat-id in een ander project ziet niets", () => {
    rememberDeclined(proposal());
    expect(readDeclined("p1", "c1").map((entry) => entry.title)).toEqual(["Overleg over Alfa"]);
    expect(readDeclined("p2", "c1")).toEqual([]);
    expect(readDeclined("p1", "c2")).toEqual([]);
  });

  it("toont een afwijzing even lang als de server een uitkomst bewaart, en ruimt een oudere bij het lezen op", () => {
    rememberDeclined(proposal({ id: "share_oud", title: "Oud" }));
    vi.setSystemTime(NOW + 60_000);
    rememberDeclined(proposal({ id: "share_nieuw", title: "Nieuw" }));
    vi.setSystemTime(NOW + SHARE_OUTCOME_VISIBLE_MS - 1);
    expect(readDeclined("p1", "c1").map((entry) => entry.title)).toEqual(["Oud", "Nieuw"]);
    vi.setSystemTime(NOW + SHARE_OUTCOME_VISIBLE_MS + 1);
    expect(readDeclined("p1", "c1").map((entry) => entry.title)).toEqual(["Nieuw"]);
    expect(JSON.stringify(stored())).not.toContain("share_oud");
    vi.setSystemTime(NOW + 60_000 + SHARE_OUTCOME_VISIBLE_MS + 1);
    expect(readDeclined("p1", "c1")).toEqual([]);
    expect(stored()).toEqual({});
  });

  it("houdt binnen de termijn alles, geen maximum aantal (W7)", () => {
    for (let n = 0; n < 30; n += 1) rememberDeclined(proposal({ id: `share_${n}`, title: `Poging ${n}` }));
    expect(readDeclined("p1", "c1")).toHaveLength(30);
  });

  it("bewaart alleen wat gelezen wordt: id, titel, wanneer voorgesteld en wanneer afgewezen (W3)", () => {
    rememberDeclined(proposal());
    expect(Object.values(stored()).map((raw) => JSON.parse(raw ?? "null"))).toEqual([[{ id: "share_000000000001", title: "Overleg over Alfa", at: NOW - 60_000, decidedAt: NOW }]]);
  });

  it("leest kapotte opslag als niets afgewezen (W4)", () => {
    rememberDeclined(proposal());
    const [key] = Object.keys(stored());
    if (!key) throw new Error("niets bewaard");
    localStorage.setItem(key, "{kapot");
    expect(readDeclined("p1", "c1")).toEqual([]);
    localStorage.setItem(key, JSON.stringify([{ id: 1 }, { id: "share_x", title: "Goed", at: NOW, decidedAt: NOW }]));
    expect(readDeclined("p1", "c1").map((entry) => entry.id)).toEqual(["share_x"]);
  });

  it("de reset van de demo wist ze: een ingezaaide chat met dezelfde id begint schoon", async () => {
    // The demo answers after a short wait of its own: real time here.
    vi.useRealTimers();
    const demo = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    // A seeded chat, read from the demo: after the reset it is there again with the same id.
    const chatId = (await demo.chats.list("p-offertes", null)).items[0]?.id ?? "";
    expect(chatId).not.toBe("");
    rememberDeclined(proposal({ projectId: "p-offertes", chatId }));
    expect(readDeclined("p-offertes", chatId)).toHaveLength(1);
    demo.reset();
    expect((await demo.chats.list("p-offertes", null)).items.map((chat) => chat.id)).toContain(chatId);
    expect(readDeclined("p-offertes", chatId)).toEqual([]);
    expect(stored()).toEqual({});
  });
});
