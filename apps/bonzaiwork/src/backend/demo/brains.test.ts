import { SHARED_LAYER_MESSAGES } from "@bonzaiwork/policy";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendError } from "../types";
import { createDemoBackend } from "./index";
import { createDemoBrains, SERVER_HOST_CHANGED } from "./brains";

// The demo waits like the real app does (a fetch takes seconds). Time runs on a ticker, so the file takes
// a fraction of that: the timers the demo sets fire as soon as their virtual moment is there.
const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
let ticker: ReturnType<typeof setInterval> | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  ticker = realInterval(() => vi.advanceTimersByTime(100), 1);
});
afterEach(() => {
  if (ticker) realClear(ticker);
  vi.useRealTimers();
});

// The full demo runs without a browser, and so without storage: every backend starts from its seed.
const demo = (empty: boolean) => createDemoBackend({ empty, keyMode: "workspace", engineV2: false, noPreferred: false });
const project = (name: string) => ({ name, description: null, color: "jade" as const, icon: "folder" as const, instructions: null, defaultModel: null, allowedModels: null });
const personalInput = (name: string) => ({ name, color: "jade" as const, icon: "folder" as const, allowedModels: null });

describe("demo: het persoonlijke brein", () => {
  it("is er altijd in de gewone demo", async () => {
    const backend = demo(false);
    const personal = (await backend.brains.list()).brains.filter((brain) => brain.status.kind === "personal");
    expect(personal.map((brain) => brain.projectId)).toEqual(["p-mijn-brein"]);
    expect((await backend.brains.harness()).personalId).toBe("p-mijn-brein");
  });

  it("kan niet worden losgekoppeld, zoals op de server", async () => {
    const backend = demo(false);
    const failure = await backend.brains.unregister("p-mijn-brein").catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(BackendError);
    expect(failure).toMatchObject({ code: "personal_required" });
    expect((await backend.brains.list()).brains.some((brain) => brain.status.kind === "personal")).toBe(true);
    // Een projectbrein kan het wel.
    await backend.brains.unregister("p-service");
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-service")).toBe(false);
    // Een project dat geen brein (meer) is: de server antwoordt ok en doet niets.
    await backend.brains.unregister("p-service");
  });

  it("blijft als project staan: weghalen en archiveren worden geweigerd, bij een gewoon project niet", async () => {
    const backend = demo(false);
    for (const attempt of [() => backend.projects.remove("p-mijn-brein"), () => backend.projects.update("p-mijn-brein", { archived: true })]) {
      const failure = await attempt().then(() => null, (error: unknown) => error);
      expect(failure).toBeInstanceOf(BackendError);
      expect(failure).toMatchObject({ code: "personal_required" });
    }
    const listed = await backend.projects.list();
    expect(listed.find((entry) => entry.id === "p-mijn-brein")?.archivedAt).toBeNull();
    // Een ander project kan het wel.
    await backend.projects.update("p-service", { archived: true });
    await backend.projects.remove("p-service");
    expect((await backend.projects.list()).some((entry) => entry.id === "p-service")).toBe(false);
  });

  it("ontbreekt in de lege demo, de staat vóór de eerste start: geen brein, ook geen los gezaaid", async () => {
    const backend = demo(true);
    expect((await backend.brains.list()).brains).toEqual([]);
    expect((await backend.brains.harness()).personalId).toBeNull();
    expect(await backend.projects.list()).toEqual([]);
  });

  it("ontstaat in de lege demo door een project te registreren, en dan telt hij", async () => {
    const backend = demo(true);
    const made = await backend.projects.createPersonal(personalInput("Mijn agent"));
    await backend.brains.register(made.id, { kind: "personal" });
    expect((await backend.brains.list()).brains.map((brain) => [brain.projectId, brain.status.kind])).toEqual([[made.id, "personal"]]);
    expect((await backend.brains.harness()).personalId).toBe(made.id);
  });

  it("weigert een tweede, laat het eerste ongemoeid bij nogmaals registreren, en kent geen project dat niet bestaat", async () => {
    const backend = demo(true);
    const first = await backend.projects.createPersonal(personalInput("Mijn agent"));
    await backend.brains.register(first.id, { kind: "personal" });
    await backend.brains.register(first.id, { kind: "personal" });
    const other = await backend.projects.createPersonal(personalInput("Ander"));
    expect(await backend.brains.register(other.id, { kind: "personal" }).catch((error: unknown) => error)).toMatchObject({ code: "personal_exists" });
    expect((await backend.brains.list()).brains.filter((brain) => brain.status.kind === "personal")).toHaveLength(1);
    expect(await demo(true).brains.register("p-bestaat-niet", { kind: "personal" }).catch((error: unknown) => error)).toMatchObject({ code: "workspace_not_found" });
  });
});

const SSH = (name: string) => `git@gitlab.com:bonzai-demo/${name}.git`;
const KNOWN_PERSONAL = "/Users/demo/BonzaiWork/Mijn agent";

/** Waits for a fetch to end, the way the app does. */
const fetched = async (backend: ReturnType<typeof demo>, projectId: string, url: string) => {
  const { jobId } = await backend.brains.addShared(projectId, url);
  return { jobId, job: await backend.brains.job(jobId) };
};

describe("demo: een project is een werkmap in Mijn agent", () => {
  it("zet elk project in 10 Projects, ook de gezaaide, en Mijn agent zelf erbuiten", async () => {
    const backend = demo(false);
    const projects = await backend.projects.list();
    expect(projects.find((entry) => entry.id === "p-mijn-brein")?.path).toBe(KNOWN_PERSONAL);
    for (const entry of projects.filter((candidate) => candidate.id !== "p-mijn-brein")) {
      expect(entry.path).toBe(`${KNOWN_PERSONAL}/10 Projects/${entry.name}`);
    }
  });

  it("Bestanden van Mijn agent toont de projecten als mappen met hun hub, zoals de server", async () => {
    const backend = demo(false);
    const made = await backend.projects.create(project("Nieuwe offerte"));
    const files = (await backend.config.files("p-mijn-brein")).map((file) => file.path);
    expect(files).toContain(`10 Projects/${made.name}/${made.name}.md`);
    expect(files).toContain("10 Projects/Offertes 2026/Offertes 2026.md");
  });

  it("weg a: een nieuw project zonder gedeelde laag krijgt zijn map, hub en instructies, en legt dat vast in Mijn agent", async () => {
    const backend = demo(false);
    const made = await backend.projects.create({ ...project("Nieuwe offerte"), instructions: "Schrijf in de u-vorm." });
    expect(made.path).toBe(`${KNOWN_PERSONAL}/10 Projects/Nieuwe offerte`);
    expect((await backend.config.files(made.id)).map((file) => file.path).sort()).toEqual(["AGENTS.md", "Nieuwe offerte.md"]);
    // Geen gedeelde laag: het project is geen brein, en hangt niet aan het team.
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === made.id)).toBe(false);
    // De server legt de hub en de regel in de Index vast als "Project gemaakt" van Mijn agent (A9).
    const history = await backend.brains.history("p-mijn-brein");
    expect(history[0]).toMatchObject({ title: "Project gemaakt", kind: "project_made", files: ["10 Projects/Nieuwe offerte/Nieuwe offerte.md", "_system/Index.md"] });
  });

  it("de naam is geen geldige mapnaam, te lang, of bestaat al (ook bij de gearchiveerde, en als 'A/B' en 'A-B')", async () => {
    const backend = demo(false);
    const refused = async (name: string) => backend.projects.create(project(name)).then(() => null, (error: unknown) => error);
    expect(await refused("...")).toMatchObject({ code: "invalid_name", status: 400 });
    expect(await refused("CON")).toMatchObject({ code: "invalid_name" });
    expect(await refused("A".repeat(81))).toMatchObject({ code: "name_too_long", status: 400 });
    expect(await backend.projects.create(project("A".repeat(80)))).toMatchObject({ name: "A".repeat(80) });
    expect(await refused("offertes 2026")).toMatchObject({ code: "project_exists", status: 409 });
    // Verwijderd: de map is vrij; gearchiveerd: de map is bezet.
    expect(await refused("Verhuizing kantoor")).toMatchObject({ code: "project_exists" });
    await backend.projects.create(project("Klant A/B"));
    expect(await refused("Klant A-B")).toMatchObject({ code: "project_exists" });
    // De naam van je agent zelf is ook bezet: geen tweede "Mijn agent".
    expect(await refused("Mijn agent")).toMatchObject({ code: "project_exists", status: 409 });
    expect(await refused("mijn AGENT")).toMatchObject({ code: "project_exists" });
    // Niets is dubbel gemaakt.
    expect((await backend.projects.list()).filter((entry) => /^Klant A/.test(entry.name))).toHaveLength(1);
  });

  it("zonder Mijn agent (de lege demo) maakt een project niets: personal_missing", async () => {
    const backend = demo(true);
    expect(await backend.projects.create(project("Offertes")).catch((error: unknown) => error)).toMatchObject({ code: "personal_missing", status: 409 });
    expect(await backend.projects.list()).toEqual([]);
  });

  it("de eerste start: Mijn agent in de standaardmap, daarna het eerste project in 10 Projects", async () => {
    const backend = demo(true);
    const agent = await backend.projects.createPersonal(personalInput("Mijn agent"));
    expect(agent.path).toBe(KNOWN_PERSONAL);
    await backend.brains.register(agent.id, { kind: "personal" });
    const first = await backend.projects.create(project("Offertes"));
    expect(first.path).toBe(`${KNOWN_PERSONAL}/10 Projects/Offertes`);
  });

  it("een project verwijderen haalt eerst de gedeelde laag weg; de werkmap blijft, en de naam is weer vrij", async () => {
    const backend = demo(false);
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-offertes")).toBe(true);
    await backend.projects.remove("p-offertes");
    expect((await backend.projects.list()).some((entry) => entry.id === "p-offertes")).toBe(false);
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-offertes")).toBe(false);
    expect(await backend.projects.create(project("Offertes 2026"))).toMatchObject({ path: `${KNOWN_PERSONAL}/10 Projects/Offertes 2026` });
  });
});

describe("demo: de gedeelde laag", () => {
  it("is een kloon in BonzaiWorks eigen map die alleen ontvangt; de gezaaide staan buiten Mijn agent", async () => {
    const backend = demo(false);
    const layers = (await backend.brains.list()).brains.filter((brain) => brain.status.kind === "shared");
    expect(layers.map((brain) => [brain.projectId, brain.path])).toEqual([
      ["p-service", "/Users/demo/.bonzaiwork/shared/p-service"],
      ["p-offertes", "/Users/demo/.bonzaiwork/shared/p-offertes"],
    ]);
    // Wat de kloon heeft is wat het team deelde, ook door de gebruiker zelf (`mine`), maar nooit een beurt.
    for (const brain of layers) {
      const history = await backend.brains.history(brain.projectId);
      expect(history.length).toBeGreaterThan(0);
      expect(history.every((entry) => entry.chatId === null)).toBe(true);
    }
  });

  it("weg c: een gedeelde laag toevoegen haalt hem op en koppelt hem aan het project", async () => {
    const backend = demo(false);
    const { job } = await fetched(backend, "p-website", SSH("website"));
    expect(job).toMatchObject({ state: "done", error: null, status: { kind: "shared", remote: SSH("website") } });
    const layer = (await backend.brains.list()).brains.find((brain) => brain.projectId === "p-website");
    expect(layer).toMatchObject({ path: "/Users/demo/.bonzaiwork/shared/p-website", status: { kind: "shared", state: "synced" } });
    expect((await backend.brains.history("p-website")).map((entry) => entry.author)).toContain("De boekhouder");
  }, 15_000);

  it("de bestanden van de gedeelde laag staan bij de bestanden van het project, als _gedeeld/…, en zijn te lezen", async () => {
    const backend = demo(false);
    const files = await backend.config.files("p-offertes");
    const shared = files.filter((file) => file.layer === "shared");
    expect(shared.map((file) => file.path)).toEqual(expect.arrayContaining(["_gedeeld/AGENTS.md", "_gedeeld/_system/Index.md"]));
    expect(shared.length).toBeGreaterThanOrEqual(3);
    expect(shared.every((file) => file.path.startsWith("_gedeeld/"))).toBe(true);
    // Alles wat niet van de laag is, is eigen.
    expect(files.filter((file) => file.layer === "own").every((file) => !file.path.startsWith("_gedeeld/"))).toBe(true);
    expect(files.some((file) => file.layer === "own")).toBe(true);
    const opened = await backend.config.readFile("p-offertes", "_gedeeld/AGENTS.md", null);
    expect(opened.content).toMatch(/\S/);
    expect(opened.bytes).toBe(shared.find((file) => file.path === "_gedeeld/AGENTS.md")?.bytes);
    // Een project zonder laag heeft geen gedeelde bestanden.
    expect((await backend.config.files("p-marketing")).some((file) => file.layer === "shared")).toBe(false);
  });

  it("een laag toevoegen voegt de bestanden toe, weghalen haalt ze weg; de eigen bestanden blijven", async () => {
    const backend = demo(false);
    const before = await backend.config.files("p-website");
    expect(before.some((file) => file.layer === "shared")).toBe(false);
    await fetched(backend, "p-website", SSH("website"));
    const during = await backend.config.files("p-website");
    expect(during.filter((file) => file.layer === "shared").map((file) => file.path)).toContain("_gedeeld/AGENTS.md");
    expect(during.filter((file) => file.layer === "own")).toEqual(before);
    await backend.brains.unregister("p-website");
    expect(await backend.config.files("p-website")).toEqual(before);
  }, 15_000);

  it("een lege plek heeft alleen de twee bestanden die BonzaiWork inrichtte", async () => {
    const backend = demo(false);
    await fetched(backend, "p-website", SSH("leeg"));
    const shared = (await backend.config.files("p-website")).filter((file) => file.layer === "shared").map((file) => file.path);
    expect(shared.sort()).toEqual(["_gedeeld/AGENTS.md", "_gedeeld/_system/Registry.md"]);
  }, 15_000);

  it("een tweede vraag tijdens het ophalen geeft hetzelfde jobId; daarna is er al een laag", async () => {
    const backend = demo(false);
    const first = await backend.brains.addShared("p-website", SSH("website"));
    const second = await backend.brains.addShared("p-website", SSH("website"));
    expect(second.jobId).toBe(first.jobId);
    await backend.brains.job(first.jobId);
    expect(await backend.brains.addShared("p-website", SSH("website")).catch((error: unknown) => error)).toMatchObject({ code: "already_shared", status: 409 });
    expect(await backend.brains.addShared("p-offertes", SSH("offertes")).catch((error: unknown) => error)).toMatchObject({ code: "already_shared" });
  }, 15_000);

  it("een lege plek wordt ingericht: de geschiedenis begint met 'Teamkennis ingericht', ", async () => {
    const backend = demo(false);
    const { job } = await fetched(backend, "p-website", SSH("leeg"));
    expect(job.status).toMatchObject({ kind: "shared", state: "synced" });
    expect(job.status).not.toHaveProperty("pendingTrust");
    expect((await backend.brains.history("p-website")).map((entry) => entry.title)).toEqual(["Teamkennis ingericht"]);
  }, 15_000);

  it("een plek die geen teambrein is: het ophalen mislukt met de code van de server, en er blijft niets achter", async () => {
    const backend = demo(false);
    const { job } = await fetched(backend, "p-website", SSH("geen-brein"));
    // The same code and sentence as the server's job; the app shows the sentence.
    expect(job).toMatchObject({ state: "failed", problem: "not_a_brain", error: SHARED_LAYER_MESSAGES.notABrain, status: null });
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-website")).toBe(false);
    // Een andere link werkt daarna, op hetzelfde project.
    expect((await fetched(backend, "p-website", SSH("website"))).job.state).toBe("done");
  }, 15_000);

  it("zonder verbinding mislukt het ophalen; de tweede poging haalt opnieuw op en slaagt, zonder iets dubbel te maken", async () => {
    const backend = demo(false);
    const first = await fetched(backend, "p-website", SSH("mislukt"));
    expect(first.job).toMatchObject({ state: "failed", problem: "offline", error: SHARED_LAYER_MESSAGES.fetchOffline });
    const second = await fetched(backend, "p-website", SSH("mislukt"));
    expect(second.jobId).not.toBe(first.jobId);
    expect(second.job.state).toBe("done");
    expect((await backend.brains.list()).brains.filter((brain) => brain.projectId === "p-website")).toHaveLength(1);
  }, 15_000);

  it("een server die niet antwoordt: het ophalen mislukt met de zin van de server; de tweede poging slaagt", async () => {
    const backend = demo(false);
    const first = await fetched(backend, "p-website", SSH("onbereikbaar"));
    expect(first.job).toMatchObject({ state: "failed", problem: "unreachable", error: SHARED_LAYER_MESSAGES.fetchUnreachable });
    expect((await fetched(backend, "p-website", SSH("onbereikbaar"))).job.state).toBe("done");
  }, 15_000);

  it("een onderbroken ophalen (de server herstartte) is weg: 404 job_not_found, en opnieuw proberen gaat verder", async () => {
    const backend = demo(false);
    const { jobId } = await backend.brains.addShared("p-website", SSH("onderbroken"));
    expect(await backend.brains.job(jobId).catch((error: unknown) => error)).toMatchObject({ code: "job_not_found", status: 404 });
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-website")).toBe(false);
    expect((await fetched(backend, "p-website", SSH("onderbroken"))).job.state).toBe("done");
  }, 15_000);

  it("stopt het wachten zonder het ophalen te stoppen: de laag wordt zelf gekoppeld", async () => {
    const backend = demo(false);
    const { jobId } = await backend.brains.addShared("p-website", SSH("website"));
    const controller = new AbortController();
    const waiting = backend.brains.job(jobId, controller.signal).catch((error: unknown) => error);
    controller.abort();
    expect(await waiting).toBeInstanceOf(DOMException);
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-website")).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 2_300));
    expect((await backend.brains.list()).brains.find((brain) => brain.projectId === "p-website")).toMatchObject({ status: { kind: "shared" } });
  }, 15_000);

  it("kent de vangrails van de server: onbekend project, Mijn agent zelf, een project buiten Mijn agent, en Mijn agent ontbreekt", async () => {
    const backend = demo(false);
    expect(await backend.brains.addShared("p-bestaat-niet", SSH("x")).catch((error: unknown) => error)).toMatchObject({ code: "workspace_not_found", status: 404 });
    expect(await backend.brains.addShared("p-mijn-brein", SSH("x")).catch((error: unknown) => error)).toMatchObject({ code: "not_a_project_folder", status: 409 });
    const empty = demo(true);
    const stray = await empty.projects.createPersonal(personalInput("Los"));
    expect(await empty.brains.addShared(stray.id, SSH("x")).catch((error: unknown) => error)).toMatchObject({ code: "personal_missing", status: 409 });
    const agent = await empty.projects.createPersonal(personalInput("Mijn agent"));
    await empty.brains.register(agent.id, { kind: "personal" });
    expect(await empty.brains.addShared(stray.id, SSH("x")).catch((error: unknown) => error)).toMatchObject({ code: "not_a_project_folder" });
  });

  it("alleen ontvangen: delen, oplossen, terugzetten, uitsluiten en koppelen geven 409 receive_only; bijwerken en herstellen kunnen", async () => {
    const backend = demo(false);
    const refused = (attempt: () => Promise<unknown>) => attempt().then(() => null, (error: unknown) => error);
    for (const attempt of [
      () => backend.brains.share("p-service"),
      () => backend.brains.restore("p-service", "d4e5f6a", null),
      () => backend.brains.mergeWithAi("p-service"),
      () => backend.brains.keepMineApart("p-service"),
      () => backend.brains.setExcluded("p-service", ["Klanten"]),
      () => backend.brains.attachRemote("p-service", SSH("x")),
    ]) {
      expect(await refused(attempt)).toMatchObject({ code: "receive_only", status: 409 });
    }
    expect(await backend.brains.prepare("p-service", "")).toMatchObject({ waited: "updated", status: { kind: "shared", state: "synced" } });
    expect(await backend.brains.repair("p-service")).toMatchObject({ kind: "shared" });
  });

  it("de laag weghalen of het project verwijderen tijdens het ophalen: de job koppelt niets meer", async () => {
    const backend = demo(false);
    const { jobId } = await backend.brains.addShared("p-website", SSH("website"));
    await backend.brains.unregister("p-website");
    expect(await backend.brains.job(jobId)).toMatchObject({ state: "failed", problem: "cancelled", status: null });
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-website")).toBe(false);
    // A new try is a new job.
    expect((await fetched(backend, "p-website", SSH("website"))).job.state).toBe("done");

    const other = await backend.projects.create(project("Nieuw project"));
    const started = await backend.brains.addShared(other.id, SSH("website"));
    await backend.projects.remove(other.id);
    expect(await backend.brains.job(started.jobId)).toMatchObject({ state: "failed", problem: "cancelled", status: null });
  }, 15_000);

  it("'Gedeelde laag weghalen' haalt de laag weg en laat het project staan; opnieuw toevoegen kan", async () => {
    const backend = demo(false);
    await backend.brains.unregister("p-offertes");
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-offertes")).toBe(false);
    expect((await backend.projects.list()).some((entry) => entry.id === "p-offertes")).toBe(true);
    expect((await fetched(backend, "p-offertes", SSH("offertes"))).job.state).toBe("done");
  }, 15_000);
});

describe("demo: deelvoorstellen (nog niet gebouwd)", () => {
  it("geeft een lege lijst, en beslissen geeft niet gevonden", async () => {
    const backend = demo(false);
    expect(await backend.brains.shares()).toEqual([]);
    const failure = await backend.brains.decideShare("share_0123456789ab", "accept", "abc").catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(BackendError);
    expect(failure).toMatchObject({ code: "proposal_not_found", status: 404 });
  });
});

describe("demo: de kaart Vraag de agent (A67)", () => {
  it("?brein=geheim zet iets wat op een wachtwoord lijkt in Mijn agent, met de code van de server", async () => {
    const brains = createDemoBrains({ now: Date.now(), storageKey: `test-${Math.random()}`, search: "?brein=geheim", empty: false, projectPath: () => "/werkmap" });
    const personal = (await brains.list()).brains.find((brain) => brain.status.kind === "personal");
    expect(personal?.status).toMatchObject({ state: "error", fixInNotes: true, errorCode: "secret", errorData: { secrets: [{ path: "30 Resources/Klantmails.md" }] } });
  });
});

describe("demo: ?opslag= laat zien wat de server bij het starten in zijn eigen bestanden vond (G82, G89)", () => {
  const brainsFor = (search: string) => createDemoBrains({ now: Date.now(), storageKey: `opslag-test-${search}`, search, empty: false, projectPath: (projectId) => `/p/${projectId}` });

  it.each([
    ["hersteld", { file: "brains.json", code: "restored" }],
    ["delen-opzij", { file: "shares.json", code: "kept_aside" }],
    ["voorkeuren-opzij", { file: "proposals.json", code: "kept_aside" }],
    ["niet-bewaard", { file: "brains.json", code: "not_saved" }],
  ])("?opslag=%s", async (value, notice) => {
    const list = await brainsFor(`?opslag=${value}`).list();
    expect(list.storage).toEqual([notice]);
    expect(list.brains.length).toBeGreaterThan(0);
  });

  it("?opslag=kwijt: geen enkel brein, zodat de eerste start opent", async () => {
    expect(await brainsFor("?opslag=kwijt").list()).toEqual({ brains: [], storage: [{ file: "brains.json", code: "lost" }] });
  });

  it("zonder schakelaar is er niets te melden", async () => {
    expect((await brainsFor("").list()).storage).toEqual([]);
  });
});

describe("demo: een server met een andere sleutel (G96)", () => {
  const brainsFor = (search: string) => createDemoBrains({ now: Date.now(), storageKey: `sleutel-test-${search}-${Math.random()}`, search, empty: false, projectPath: (projectId) => `/p/${projectId}` });
  const offertes = async (api: ReturnType<typeof brainsFor>) => (await api.list()).brains.find((brain) => brain.projectId === "p-offertes");

  it("?brein=sleutel: bevestigen met wat de kaart toonde werkt het brein bij", async () => {
    const api = brainsFor("?brein=sleutel");
    const keys = (await offertes(api))?.status.errorData?.hostKeys;
    expect(keys?.offered.length).toBe(1);
    expect(await api.confirmHostKey("p-offertes", keys?.offered ?? [])).toMatchObject({ kind: "confirmed", status: { state: "synced", errorCode: null } });
  });

  it("?brein=sleutel-anders: de server biedt nu iets anders aan; met dat opnieuw vergelijken werkt", async () => {
    const api = brainsFor("?brein=sleutel-anders");
    const shown = (await offertes(api))?.status.errorData?.hostKeys?.offered ?? [];
    const answer = await api.confirmHostKey("p-offertes", shown);
    if (answer.kind !== "mismatch") throw new Error("expected a mismatch");
    expect(answer.offered).not.toEqual(shown);
    expect((await offertes(api))?.status.errorCode).toBe("host_changed");
    expect(await api.confirmHostKey("p-offertes", answer.offered)).toMatchObject({ kind: "confirmed" });
  });

  it("zegt bij een sleutel die niet veranderde dat er niets te bevestigen is", async () => {
    expect(await brainsFor("").confirmHostKey("p-offertes", ["x"])).toEqual({ kind: "not_changed" });
  });

  it("?brein=sleutel-leeg: niets aangeboden; ?brein=fout: niet na te gaan", async () => {
    expect((await offertes(brainsFor("?brein=sleutel-leeg")))?.status.errorData?.hostKeys?.offered).toEqual([]);
    expect((await offertes(brainsFor("?brein=fout")))?.status.errorData).toBeNull();
  });

  it("weigert een server te vertrouwen die al bekend is (host_known)", async () => {
    const api = brainsFor("");
    await api.trustHost("https://git.voorbeeld.nl/team/kennis", ["x"]);
    await expect(api.trustHost("https://git.voorbeeld.nl/team/kennis", ["x"])).rejects.toMatchObject({ code: "host_known", status: 409 });
  });
});

describe("demo: de zin van de server bij een andere sleutel (ontwerpreview rij 1)", () => {
  it("is letterlijk de zin van de server", () => {
    const server = readFileSync(fileURLToPath(new URL("../../../../../packages/bonzaiwork-brains/src/messages.ts", import.meta.url)), "utf8");
    expect(server).toContain(`return "${SERVER_HOST_CHANGED}";`);
  });
});
