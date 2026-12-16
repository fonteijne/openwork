import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { request } from "../live/http";
import { BackendError } from "../types";
import { DEMO_BRAINS, createDemoBrains, type DemoShareOffer } from "./brains";

// The demo waits like the real app does; time runs on a ticker so the file takes a fraction of that.
const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
let ticker: ReturnType<typeof setInterval> | undefined;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  ticker = realInterval(() => vi.advanceTimersByTime(100), 1);
});
afterEach(() => {
  if (ticker) realClear(ticker);
  vi.useRealTimers();
});

const OFFER: DemoShareOffer = {
  title: "Overleg over de lancering",
  notes: [
    { path: "10 Projects/Offertes 2026/Resources/Meetings/2026-12-15 Overleg.md", content: "# Overleg\n\nWe lanceren in januari.\n" },
    { path: "_system/Index.md", append: "| Overleg lancering | 10 Projects/Offertes 2026/Resources/Meetings/2026-12-15 Overleg.md |" },
  ],
};

function brains(search = "") {
  return createDemoBrains({ now: Date.now(), storageKey: `test-${Math.random()}`, search, empty: false, projectPath: () => "/werkmap" });
}

const settle = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe("demo: een deelvoorstel", () => {
  it("staat open in de chat die het voorstelde, met de tekst, het verschil en de auteur", async () => {
    const demo = brains();
    demo.offerShare(DEMO_BRAINS.offertes, "c-lancering", OFFER);
    const [share] = await demo.shares();
    expect(share).toMatchObject({ projectId: DEMO_BRAINS.offertes, chatId: "c-lancering", title: OFFER.title, state: "open", outcome: null, author: { name: "Jij" } });
    expect(share?.notes[0]).toMatchObject({ content: "# Overleg\n\nWe lanceren in januari.\n", previous: null, appends: false });
    // Een aanvulling bouwt voort op wat het team nu heeft.
    const index = share?.notes[1];
    expect(index?.appends).toBe(true);
    expect(index?.previous).toContain("Kortingen");
    expect(index?.content.startsWith(index.previous ?? "x")).toBe(true);
    expect(index?.content).toContain("Overleg lancering");
    expect(share?.version).toBeTruthy();
  });

  it("vervangt een open voorstel van dezelfde chat en laat dat van een andere chat staan", async () => {
    const demo = brains();
    demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    demo.offerShare(DEMO_BRAINS.offertes, "c2", OFFER);
    demo.offerShare(DEMO_BRAINS.offertes, "c1", { ...OFFER, title: "Tweede" });
    const shares = await demo.shares();
    expect(shares.map((share) => `${share.chatId}:${share.title}`).sort()).toEqual(["c1:Tweede", "c2:Overleg over de lancering"]);
  });

  it("wordt gedeeld na het akkoord: de notities staan bij het team en in de geschiedenis", async () => {
    const demo = brains();
    const offered = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const decided = demo.decideShare(offered.id, "accept", offered.version);
    await settle(2_000);
    const result = await decided;
    expect(result.state).toBe("shared");
    expect(result.outcome).toMatchObject({ problem: null, later: false });
    expect(result.outcome?.commit).toMatch(/^[0-9a-f]{7}$/);
    expect(demo.sharedContent(DEMO_BRAINS.offertes, "_gedeeld/10 Projects/Offertes 2026/Resources/Meetings/2026-12-15 Overleg.md")).toBe("# Overleg\n\nWe lanceren in januari.\n");
    expect(demo.sharedContent(DEMO_BRAINS.offertes, "_gedeeld/_system/Index.md")).toContain("Overleg lancering");
    const history = await demo.history(DEMO_BRAINS.offertes);
    // Zoals op de server (D12, R2): geen chat in de geschiedenis van het team; de chat staat bij het voorstel.
    expect(history[0]).toMatchObject({ title: OFFER.title, author: "Jij", chatId: null });
  });

  it("weigert een akkoord met een andere versie dan die van het voorstel, en schrijft niets", async () => {
    const demo = brains();
    const offered = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const failure = await demo.decideShare(offered.id, "accept", "een-oude-versie").then(() => null, (error: unknown) => error);
    expect(failure).toMatchObject({ code: "share_changed", status: 409 });
    expect(failure).toBeInstanceOf(BackendError);
    expect(demo.sharedContent(DEMO_BRAINS.offertes, "_gedeeld/10 Projects/Offertes 2026/Resources/Meetings/2026-12-15 Overleg.md")).toBeNull();
    expect((await demo.shares())[0]?.state).toBe("open");
  });

  it("kent een onbekend of vervangen voorstel niet, en een tweede keer is al afgehandeld", async () => {
    const demo = brains();
    const first = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const second = demo.offerShare(DEMO_BRAINS.offertes, "c1", { ...OFFER, title: "Nieuw" });
    expect(await demo.decideShare(first.id, "accept", first.version).then(() => null, (error: unknown) => error)).toMatchObject({ code: "proposal_not_found", status: 404 });
    const done = demo.decideShare(second.id, "accept", second.version);
    await settle(2_000);
    await done;
    expect(await demo.decideShare(second.id, "accept", second.version).then(() => null, (error: unknown) => error)).toMatchObject({ code: "share_decided", status: 409 });
  });

  it("vraagt om naam en e-mail als die niet zijn ingesteld, en de versie dekt daarna de auteur, zoals op de server", async () => {
    const demo = brains("?delen=naam");
    const offered = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    expect((await demo.shares())[0]?.author).toBeNull();
    expect(await demo.decideShare(offered.id, "accept", offered.version).then(() => null, (error: unknown) => error)).toMatchObject({ code: "author_missing", status: 409 });
    await demo.setAuthor({ name: "De planner", email: "planner@voorbeeld.nl" });
    expect(await demo.decideShare(offered.id, "accept", offered.version).then(() => null, (error: unknown) => error)).toMatchObject({ code: "share_changed", status: 409 });
    const [fresh] = await demo.shares();
    expect(fresh?.version).not.toBe(offered.version);
    const decided = demo.decideShare(offered.id, "accept", fresh?.version ?? "");
    await settle(2_000);
    expect((await decided).state).toBe("shared");
  });

  it("is meteen weg na een afwijzing, en schrijft niets", async () => {
    const demo = brains();
    const offered = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const result = await demo.decideShare(offered.id, "reject", offered.version);
    expect(result).toMatchObject({ state: "rejected", notes: [] });
    expect(await demo.shares()).toEqual([]);
    expect(demo.sharedContent(DEMO_BRAINS.offertes, "_gedeeld/10 Projects/Offertes 2026/Resources/Meetings/2026-12-15 Overleg.md")).toBeNull();
  });
});

describe("demo en server zeggen bij een weigering dezelfde zin (A2)", () => {
  afterEach(() => vi.unstubAllGlobals());

  async function serverSays(code: string): Promise<string> {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ code, message: "English" }), { status: 409 })));
    const failure = await request({ baseUrl: "http://127.0.0.1:1", token: "t", hostToken: "h" }, "/bonzaiwork/brains/proposals/share_x").then(() => null, (error: unknown) => error);
    if (!(failure instanceof BackendError)) throw new Error("de server weigerde niet");
    return failure.message;
  }
  const demoSays = async (attempt: Promise<unknown>) => {
    const failure = await attempt.then(() => null, (error: unknown) => error);
    if (!(failure instanceof BackendError)) throw new Error("de demo weigerde niet");
    return { code: failure.code, message: failure.message };
  };

  it("bij een onbekend, veranderd, afgehandeld voorstel en zonder naam", async () => {
    const demo = brains("?delen=naam");
    const offered = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const refusals = [
      await demoSays(demo.decideShare("share_onbekend", "accept", "x")),
      await demoSays(demo.decideShare(offered.id, "accept", "een-oude-versie")),
      await demoSays(demo.decideShare(offered.id, "accept", offered.version)),
    ];
    await demo.decideShare(offered.id, "reject", offered.version);
    const again = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    await demo.setAuthor({ name: "De planner", email: "planner@voorbeeld.nl" });
    const version = (await demo.shares())[0]?.version ?? "";
    const decided = demo.decideShare(again.id, "accept", version);
    await settle(2_000);
    await decided;
    refusals.push(await demoSays(demo.decideShare(again.id, "accept", version)));
    expect(refusals.map((refusal) => refusal.code)).toEqual(["proposal_not_found", "share_changed", "author_missing", "share_decided"]);
    for (const refusal of refusals) expect(refusal.message).toBe(await serverSays(refusal.code));
  });
});

describe("demo: de schakelaar ?delen=", () => {
  async function accept(search: string) {
    const demo = brains(search);
    const offered = demo.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const decided = demo.decideShare(offered.id, "accept", offered.version);
    await settle(2_000);
    return { demo, result: await decided };
  }

  it("conflict: een collega wijzigde een notitie net eerder, niets gedeeld, de eigen versie staat apart", async () => {
    const { demo, result } = await accept("?delen=conflict");
    expect(result.state).toBe("conflict");
    // Op de notitie zelf, nooit op de inhoudsopgave: die voegt de server altijd samen (A42).
    expect(result.outcome).toMatchObject({ problem: "conflict", by: expect.any(String), later: false });
    expect(result.outcome?.path).not.toContain("Index.md");
    // De map zoals de server hem schrijft: het moment in UTC, tot op de seconde (A42).
    expect(result.outcome?.keptIn).toMatch(/^Niet gedeeld\/\d{8}-\d{6}$/);
    expect(demo.sharedContent(DEMO_BRAINS.offertes, "_gedeeld/10 Projects/Offertes 2026/Resources/Meetings/2026-12-15 Overleg.md")).toBeNull();
  });

  it("geweigerd: je mag niet naar het team versturen", async () => {
    const { result } = await accept("?delen=geweigerd");
    expect(result.state).toBe("failed");
    expect(result.outcome).toMatchObject({ problem: "read_only", later: false });
    expect(result.outcome?.keptIn).toMatch(/^Niet gedeeld\//);
  });

  it("geheim: niets gedeeld, met het pad en de regel", async () => {
    const { result } = await accept("?delen=geheim");
    expect(result.state).toBe("failed");
    expect(result.outcome).toMatchObject({ problem: "secret", line: expect.any(Number), path: expect.any(String) });
  });

  it("wacht: wacht op verbinding, kan worden ingetrokken, en loopt anders later af in een conflict", async () => {
    const { demo, result } = await accept("?delen=wacht");
    expect(result.state).toBe("waiting");
    expect(result.outcome).toBeNull();
    await settle(30_000);
    const [later] = await demo.shares();
    expect(later?.state).toBe("conflict");
    expect(later?.outcome).toMatchObject({ problem: "conflict", later: true });

    const second = brains("?delen=wacht");
    const offered = second.offerShare(DEMO_BRAINS.offertes, "c1", OFFER);
    const pending = second.decideShare(offered.id, "accept", offered.version);
    await settle(2_000);
    expect((await pending).state).toBe("waiting");
    const withdrawn = await second.decideShare(offered.id, "reject", offered.version);
    expect(withdrawn.state).toBe("rejected");
    expect(await second.shares()).toEqual([]);
  });

  it("laat een uitkomst na 24 uur uit de lijst vallen", async () => {
    const { demo } = await accept("?delen=geweigerd");
    expect(await demo.shares()).toHaveLength(1);
    await settle(25 * 60 * 60_000);
    expect(await demo.shares()).toEqual([]);
  });
});

describe("demo: versies van het team (A66)", () => {
  it("terugzetten na een eigen deling geeft de tekst van daarvoor terug", async () => {
    const demo = brains();
    const path = "30 Resources/Kortingsbeleid.md";
    const share = async (content: string) => {
      const offered = demo.offerShare(DEMO_BRAINS.offertes, "c-versie", { title: "Versie", notes: [{ path, content }] });
      const decided = demo.decideShare(offered.id, "accept", offered.version);
      await settle(2_000);
      await decided;
    };
    await share("# Eerste\n");
    await share("# Tweede\n");
    const history = await demo.history(DEMO_BRAINS.offertes, "shared");
    const restoring = demo.restoreShared(DEMO_BRAINS.offertes, { commit: history[0]?.commit ?? "", path, seen: history[0]?.commit ?? "" });
    await settle(2_000);
    await restoring;
    expect(demo.sharedContent(DEMO_BRAINS.offertes, `_gedeeld/${path}`)).toBe("# Eerste\n");
  });
});
