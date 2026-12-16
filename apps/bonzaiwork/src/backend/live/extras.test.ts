import { describe, expect, it } from "vitest";

import { EMPTY_META, readMeta, type MetaStore, type ProjectMeta } from "./meta";
import { copy } from "~/copy";

import { createLiveExtras } from "./extras";

/** A meta store in memory that writes through `readMeta`, like the device and server stores. */
function memoryMeta(initial: Record<string, Partial<ProjectMeta>> = {}): MetaStore & { patches: number } {
  const stored = new Map<string, ProjectMeta>(Object.entries(initial).map(([id, value]) => [id, readMeta({ ...EMPTY_META, ...value })]));
  const store = {
    where: "device" as const,
    patches: 0,
    async all() {
      return new Map(stored);
    },
    async get(projectId: string) {
      return stored.get(projectId) ?? EMPTY_META;
    },
    async patch(projectId: string, patch: Partial<ProjectMeta>) {
      store.patches += 1;
      const next = readMeta({ ...(stored.get(projectId) ?? EMPTY_META), ...patch });
      stored.set(projectId, next);
      return next;
    },
    async remove(projectId: string) {
      stored.delete(projectId);
    },
  };
  return store;
}

describe("live extras", () => {
  it("has no recordings and no team, and says so instead of pretending", async () => {
    const extras = createLiveExtras(memoryMeta());
    expect(await extras.recordings.list(null)).toEqual([]);
    expect(await extras.recordings.list("p1")).toEqual([]);
    await expect(extras.recordings.get("r1")).rejects.toMatchObject({ code: "unsupported", message: copy.ui2.global.recordings.locked });
    await expect(extras.recordings.setReviewed("r1", true)).rejects.toMatchObject({ code: "unsupported" });
    await expect(extras.recordings.assign("r1", "p1")).rejects.toMatchObject({ code: "unsupported" });
    expect(await extras.members.list("p1")).toEqual([]);
  });

  it("keeps links in the project meta, newest first, and removes them", async () => {
    const meta = memoryMeta({ p1: { links: [{ id: "old", title: "Oud", url: "https://example.com/oud", addedAt: 5 }] } });
    let next = 0;
    const extras = createLiveExtras(meta, () => `l${(next += 1)}`, () => 100 + next);
    const added = await extras.links.add("p1", { title: "Planning", url: "planning.example.com" });
    expect(added).toEqual({ id: "l1", title: "Planning", url: "https://planning.example.com/", addedAt: 101 });
    expect((await extras.links.list("p1")).map((link) => link.id)).toEqual(["l1", "old"]);
    expect((await meta.get("p1")).links).toHaveLength(2);
    await extras.links.remove("p1", "old");
    expect((await extras.links.list("p1")).map((link) => link.id)).toEqual(["l1"]);
    const patches = meta.patches;
    await extras.links.remove("p1", "bestaat-niet");
    expect(meta.patches).toBe(patches);
  });

  it("refuses a link that is no web page without touching the meta", async () => {
    const meta = memoryMeta();
    await expect(createLiveExtras(meta).links.add("p1", { title: "x", url: "javascript:void(0)" })).rejects.toMatchObject({ code: "invalid_url" });
    expect(meta.patches).toBe(0);
  });

  it("lists every client once, sorted the Dutch way", async () => {
    const meta = memoryMeta({ a: { client: "Tegelhandel Mertens" }, b: { client: "autobedrijf Hendriks" }, c: { client: "Tegelhandel  Mertens" }, d: {} });
    expect(await createLiveExtras(meta).clients.list()).toEqual(["autobedrijf Hendriks", "Tegelhandel Mertens"]);
  });
});
