import { afterEach, describe, expect, it, vi } from "vitest";

import { deviceMetaStore, EMPTY_META, readLink, readMeta } from "./meta";

describe("the device store", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("deletes the model lists projects kept, once, and keeps the rest", async () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value), removeItem: (key: string) => void data.delete(key) } });
    data.set("bonzaiwork.meta.v1.local", JSON.stringify({ p1: { description: "Offertes", allowedModels: ["glm-5"] }, p2: { pinned: true } }));
    const store = deviceMetaStore("local");
    expect((await store.get("p1")).description).toBe("Offertes");
    expect(JSON.parse(data.get("bonzaiwork.meta.v1.local") ?? "{}")).toEqual({ p1: { description: "Offertes" }, p2: { pinned: true } });
    expect(Object.keys(readMeta({ allowedModels: null }))).not.toContain("allowedModels");
  });
});

describe("readMeta", () => {

  it("reads meta stored before clients and links existed", () => {
    const older = { description: "Oud", pinned: true, pinnedChatIds: ["c1"] };
    expect(readMeta(older)).toMatchObject({ description: "Oud", pinned: true, client: null, links: [] });
    expect(readMeta(null)).toEqual(EMPTY_META);
    expect(readMeta("onzin")).toEqual(EMPTY_META);
  });

  it("trims the client and treats an empty or odd one as none", () => {
    expect(readMeta({ client: "  Een  bakkerij " }).client).toBe("Een bakkerij");
    expect(readMeta({ client: "   " }).client).toBeNull();
    expect(readMeta({ client: 42 }).client).toBeNull();
  });

  it("keeps only links that are web pages with an id", () => {
    const meta = readMeta({
      links: [
        { id: "a", title: "Drive", url: "https://drive.example.com/map", addedAt: 20 },
        { id: "b", title: "Script", url: "javascript:alert(1)", addedAt: 10 },
        { id: "c", url: "http://example.com", addedAt: "gisteren" },
        { title: "Zonder id", url: "https://example.com/x" },
        "https://example.com/los",
        null,
      ],
    });
    expect(meta.links).toEqual([
      { id: "a", title: "Drive", url: "https://drive.example.com/map", addedAt: 20 },
      { id: "c", title: "http://example.com/", url: "http://example.com/", addedAt: 0 },
    ]);
    expect(readMeta({ links: "kapot" }).links).toEqual([]);
  });
});

describe("readLink", () => {
  it("refuses links that would open something other than a web page", () => {
    expect(readLink({ id: "x", title: "Bestand", url: "file:///etc/hosts" })).toBeNull();
    expect(readLink({ id: "x", title: "Mail", url: "mailto:iemand@example.com" })).toBeNull();
    expect(readLink({ id: "x", title: "  ", url: "https://example.com/a" })).toEqual({ id: "x", title: "https://example.com/a", url: "https://example.com/a", addedAt: 0 });
  });
});
