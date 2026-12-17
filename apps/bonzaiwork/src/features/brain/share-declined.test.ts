// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createDemoBackend } from "~/backend/demo";
import { SHARE_OUTCOME_VISIBLE_MS, type ShareProposal } from "~/backend/types";
import { DECLINED_SHARES_PREFIX } from "~/lib/storage";

import { readDeclined, rememberDeclined, useDeclinedShares } from "./share-declined";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

/** Whether a test component is rendering right now, and the storage writes made meanwhile (Y10). */
const during = vi.hoisted(() => {
  const writes: string[] = [];
  return { rendering: false, writes };
});
vi.mock("~/lib/storage", async (importOriginal) => {
  const original = await importOriginal<typeof import("~/lib/storage")>();
  return {
    ...original,
    writeLocal: (key: string, value: string | null) => {
      if (during.rendering) during.writes.push(key);
      original.writeLocal(key, value);
    },
  };
});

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

/** Y10: what a chat shows follows the storage without writing while it renders. */
describe("de regels in de chat volgen de opslag (Y10)", () => {
  function Titles(props: { projectId: string; chatId: string }) {
    during.rendering = true;
    const list = useDeclinedShares(props.projectId, props.chatId);
    during.rendering = false;
    return createElement("p", { "data-testid": "titles" }, list.map((entry) => entry.title).join(","));
  }
  const shown = () => document.querySelector('[data-testid="titles"]')?.textContent ?? null;

  let unmount: (() => void) | null = null;
  afterEach(() => {
    unmount?.();
    unmount = null;
  });
  async function show(projectId: string, chatId: string) {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(Titles, { projectId, chatId }));
    });
    unmount = () => {
      act(() => root.unmount());
      host.remove();
    };
  }

  it("schrijft niet tijdens het renderen, ook niet als er een verlopen regel ligt", async () => {
    rememberDeclined(proposal({ id: "share_oud", title: "Oud", chatId: "c-render" }));
    vi.setSystemTime(NOW + SHARE_OUTCOME_VISIBLE_MS + 1);
    during.writes = [];
    await show("p1", "c-render");
    expect(shown()).toBe("");
    expect(during.writes).toEqual([]);
  });

  it("een regel verdwijnt als zijn termijn om is, ook zonder dat er iets anders rendert", async () => {
    rememberDeclined(proposal({ chatId: "c-expire" }));
    await show("p1", "c-expire");
    expect(shown()).toBe("Overleg over Alfa");
    await act(async () => {
      vi.advanceTimersByTime(SHARE_OUTCOME_VISIBLE_MS + 1);
    });
    expect(shown()).toBe("");
    // En de opslag is opgeruimd.
    expect(stored()).toEqual({});
  });

  it("de reset van de demo laat een open chat de regel meteen vergeten", async () => {
    vi.useRealTimers();
    const demo = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    const chatId = (await demo.chats.list("p-offertes", null)).items[0]?.id ?? "";
    rememberDeclined(proposal({ projectId: "p-offertes", chatId }));
    await show("p-offertes", chatId);
    expect(shown()).toBe("Overleg over Alfa");
    await act(async () => {
      demo.reset();
    });
    expect(shown()).toBe("");
  });
});
