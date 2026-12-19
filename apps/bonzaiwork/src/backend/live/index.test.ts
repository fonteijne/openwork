// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendError } from "../types";
import { createLiveBackend, isUpstreamStarter } from "./index";

/** The home folder the desktop app would give (A20: there is no setting for the folder any more). */
let desktopHome: string | null = null;
vi.mock("./desktop", async (importOriginal) => ({ ...(await importOriginal<typeof import("./desktop")>()), homeDirectory: async () => desktopHome }));

type Call = { method: string; path: string; search: string; body: unknown; host: boolean };
type CapabilityResponse = { payload: unknown; status?: number } | "offline";

const AGENT = "/Users/jij/BonzaiWork/Mijn agent";

/** A server that has brains and one workspace; every request is written down. */
function server(
  options: {
    refuse?: { status: number; code: string; message: string };
    brains?: boolean;
    capabilities?: CapabilityResponse;
    personal?: boolean;
    prepareBlocked?: boolean;
    /** What the werkmap's catalogue holds, and what the shared-layer route answers (a status refuses it). */
    files?: { own: { path: string; size: number; mtimeMs: number }[]; shared: { path: string; bytes: number; updatedAt: number }[] | number };
  } = {},
) {
  const calls: Call[] = [];
  const workspaces: { id: string; displayName: string; path: string; workspaceType: string }[] = [];
  let layers: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const method = init?.method ?? "GET";
    const headers = new Headers(init?.headers);
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    calls.push({ method, path: url.pathname, search: url.search, body, host: headers.has("X-OpenWork-Host-Token") });
    const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
    const path = url.pathname;
    if (options.brains === false && path.startsWith("/bonzaiwork/brains")) return json({}, 404);
    if (path === "/bonzaiwork/brains/capabilities") {
      if (options.capabilities === "offline") throw new Error("No connection");
      return options.capabilities ? json(options.capabilities.payload, options.capabilities.status) : json({ teamKnowledge: true, remotePersonalStorage: true });
    }
    if (path === "/bonzaiwork/brains" && method === "GET") return json({ brains: [
      ...(options.personal ? [{ workspaceId: "personal", path: AGENT, status: { state: "conflict", kind: "personal", remote: "git@example.test:backup/notes.git", conflictFiles: ["note.md"] } }] : []),
      ...layers.map((workspaceId) => ({ workspaceId, path: `/state/shared/${workspaceId}`, status: { state: "synced", kind: "shared", remote: "git@gitlab.com:team/brein.git" } })),
    ] });
    if (path === "/experimental/engine-v2-preview/status") return json({ running: true });
    if (path === "/bonzaiwork/today/settings") return json({ settings: {} });
    if (method === "POST" && path.endsWith("/pull") && options.prepareBlocked) return json({ code: "team_context_blocked" }, 503);
    if (path === "/bonzaiwork/brains/project-folder") {
      if (options.refuse) return json({ code: options.refuse.code, message: options.refuse.message, userMessage: options.refuse.message }, options.refuse.status);
      return json({ folderPath: `${AGENT}/10 Projects/${body?.name}` });
    }
    if (path === "/workspaces/local" && method === "POST") {
      const id = `ws_${workspaces.length + 1}`;
      workspaces.push({ id, displayName: body.name, path: body.folderPath, workspaceType: "local" });
      return json({ activeId: id }, 201);
    }
    if (path === "/workspaces" && method === "GET") return json({ items: workspaces });
    if (method === "DELETE" && path.startsWith("/workspaces/")) {
      workspaces.splice(0, workspaces.length, ...workspaces.filter((entry) => `/workspaces/${entry.id}` !== path));
      return json({ ok: true });
    }
    if (method === "DELETE" && path.startsWith("/bonzaiwork/brains/")) {
      layers = layers.filter((id) => `/bonzaiwork/brains/${id}` !== path);
      return json({ ok: true });
    }
    if (path.endsWith("/files/sessions") && method === "POST") return json({ session: { id: "s1" } });
    if (path === "/files/sessions/s1/catalog/snapshot") {
      // As the server: at most `limit`, from after `after`, with `truncated` and `nextAfter` when there are more.
      const all = [...(options.files?.own ?? [])].sort((a, b) => a.path.localeCompare(b.path));
      const after = url.searchParams.get("after");
      const limit = Number(url.searchParams.get("limit") ?? "1000");
      const rest = after ? all.filter((entry) => entry.path > after) : all;
      const page = rest.slice(0, limit);
      return json({ items: page, truncated: rest.length > page.length, nextAfter: rest.length > page.length ? page.at(-1)?.path : undefined });
    }
    if (path === "/files/sessions/s1" && method === "DELETE") return json({ ok: true });
    if (/^\/bonzaiwork\/brains\/[^/]+\/files$/.test(path) && method === "GET") {
      // As the server: no layer is 404 brain_not_found.
      if (!layers.some((id) => path === `/bonzaiwork/brains/${id}/files`)) return json({ code: "brain_not_found", message: "Onbekend" }, 404);
      const shared = options.files?.shared ?? [];
      return typeof shared === "number" ? json({ code: "not_found", message: "Onbekend" }, shared) : json({ files: shared });
    }
    if (path === "/bonzaiwork/status") return json({ keyMode: "workspace", workspaceKeys: {}, user: { hasKey: false } });
    // Everything else (the other probes, the status, the model of a workspace): nothing there.
    return json({}, path.startsWith("/bonzaiwork/brains") || path === "/workspaces" ? 200 : 404);
  }));
  return { calls, workspaces, setLayers: (ids: string[]) => { layers = ids; } };
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/?server=http://127.0.0.1:9&token=t&hostToken=h");
});
afterEach(() => vi.unstubAllGlobals());

const input = (name: string, extra: { instructions?: string | null; description?: string | null } = {}) => ({
  name, description: extra.description ?? null, color: "jade" as const, icon: "folder" as const, instructions: extra.instructions ?? null, defaultModel: null,
});

describe("live: release capabilities", () => {
  it.each([
    { payload: {}, status: 404 },
    { payload: { teamKnowledge: true, remotePersonalStorage: "true" } },
    { payload: { remotePersonalStorage: true } },
    "offline",
  ] satisfies CapabilityResponse[])("fails closed without a usable capabilities response (%j)", async (capabilities) => {
    const fake = server({ capabilities });
    const backend = await createLiveBackend();
    expect(backend.capabilities).toMatchObject({ brains: true, today: true, sharing: false, teamKnowledge: false, remotePersonalStorage: false });
    expect(fake.calls).toContainEqual(expect.objectContaining({ path: "/bonzaiwork/brains/capabilities", method: "GET" }));
    fake.calls.length = 0;
    await expect(backend.brains.prepare("local", "session")).resolves.toMatchObject({ status: null });
    await expect(backend.brains.shares()).resolves.toEqual([]);
    await expect(backend.brains.addShared("local", "git@example.test:team/notes.git")).rejects.toMatchObject({ code: "unsupported" });
    expect(fake.calls).toEqual([]);
  });

  it("keeps local file and history reads and never calls team or private-remote routes in personal-only mode", async () => {
    const fake = server({
      capabilities: { payload: { teamKnowledge: false, remotePersonalStorage: false } }, personal: true,
      files: { own: [{ path: "local.md", size: 4, mtimeMs: 1 }, { path: "_gedeeld/team.md", size: 3, mtimeMs: 2 }], shared: [{ path: "team.md", bytes: 4, updatedAt: 2 }] },
    });
    const backend = await createLiveBackend();
    const project = await backend.projects.create(input("Local project"));
    fake.setLayers([project.id]);
    fake.calls.length = 0;
    const listed = await backend.brains.list();
    expect(listed.brains.map((brain) => brain.projectId)).toEqual(["personal"]);
    expect(listed.brains[0]?.status).toMatchObject({ state: "local_only", remote: null, conflictFiles: [] });
    await expect(backend.config.files(project.id)).resolves.toMatchObject([{ path: "local.md", layer: "own" }]);
    await backend.brains.history(project.id);
    expect(fake.calls).toContainEqual(expect.objectContaining({ path: `/bonzaiwork/brains/${project.id}/history`, search: "?layer=own" }));
    fake.calls.length = 0;
    await expect(backend.brains.history(project.id, "shared")).resolves.toEqual([]);
    await expect(backend.brains.reads(project.id)).resolves.toEqual([]);
    const actions = [
      backend.brains.attachRemote("personal", "git@example.test:backup/notes.git"),
      backend.brains.repair("personal"),
      backend.brains.prepare("personal", ""),
      backend.brains.share("personal"),
      backend.brains.decideShare("share_old", "accept", "old"),
      backend.brains.decide("share_old", "accept", null),
      backend.today.shareTodo("old-todo", "old"),
      backend.config.readFile(project.id, "_gedeeld/team.md", null),
      backend.chats.send(project.id, "session", { model: { id: "model", effort: null }, agent: null, text: "  /SHARE notes", command: null, attachments: [], skills: [] }),
    ];
    await Promise.all(actions.map((action) => expect(action).rejects.toMatchObject({ code: "unsupported" })));
    expect(fake.calls).toEqual([]);
    await backend.projects.remove(project.id);
    expect(fake.calls.filter((call) => call.method === "DELETE").map((call) => call.path)).toEqual([`/workspaces/${project.id}`]);
  });

  it("keeps team linking available with private remote storage off, and passes the kind to both routes", async () => {
    const fake = server({ capabilities: { payload: { teamKnowledge: true, remotePersonalStorage: false } } });
    const backend = await createLiveBackend();
    expect(backend.capabilities).toMatchObject({ teamKnowledge: true, remotePersonalStorage: false, sharing: false });
    const url = "git@example.test:notes/repo.git";
    const fingerprints = ["key"];
    await expect(backend.brains.checkRemote(url, "personal")).rejects.toMatchObject({ code: "unsupported" });
    await expect(backend.brains.trustHost(url, fingerprints, "personal")).rejects.toMatchObject({ code: "unsupported" });
    await backend.brains.checkRemote(url, "shared");
    await backend.brains.trustHost(url, fingerprints, "shared");
    expect(fake.calls.filter((call) => /\/(check-remote|trust-host)$/.test(call.path)).map((call) => call.body)).toEqual([
      { url, kind: "shared" }, { url, fingerprints, kind: "shared" },
    ]);
  });

  it("stops a send before it reaches the engine when local context preparation is blocked", async () => {
    const fake = server({ capabilities: { payload: { teamKnowledge: false, remotePersonalStorage: false } }, prepareBlocked: true });
    const backend = await createLiveBackend();
    const project = await backend.projects.create(input("Local project"));
    fake.calls.length = 0;
    await expect(backend.chats.send(project.id, "session", { model: { id: "model", effort: null }, agent: null, text: "Write a note", command: null, attachments: [], skills: [] })).rejects.toMatchObject({ code: "team_context_blocked" });
    expect(fake.calls).toContainEqual(expect.objectContaining({ path: `/bonzaiwork/brains/${project.id}/pull`, method: "POST", body: { sessionId: "session" } }));
    expect(fake.calls.some((call) => call.path.includes("/opencode2/"))).toBe(false);
  });
});

describe("live: een project is een werkmap in Mijn agent", () => {
  it("laat de server de map maken en zet daarna de workspace op het pad dat de server teruggaf; de app schrijft zelf geen AGENTS.md", async () => {
    const fake = server();
    const backend = await createLiveBackend();
    const made = await backend.projects.create(input("Offertes 2026", { instructions: "Schrijf in de u-vorm.", description: "Alles over offertes" }));
    const folder = fake.calls.find((call) => call.path === "/bonzaiwork/brains/project-folder");
    expect(folder).toMatchObject({ method: "POST", host: true, body: { name: "Offertes 2026", description: "Alles over offertes", instructions: "Schrijf in de u-vorm." } });
    const workspace = fake.calls.find((call) => call.path === "/workspaces/local");
    expect(workspace?.body).toMatchObject({ folderPath: `${AGENT}/10 Projects/Offertes 2026`, name: "Offertes 2026" });
    // De volgorde: eerst de map, dan de workspace.
    expect(fake.calls.indexOf(folder as Call)).toBeLessThan(fake.calls.indexOf(workspace as Call));
    expect(made.path).toBe(`${AGENT}/10 Projects/Offertes 2026`);
    expect(fake.calls.some((call) => call.path.endsWith("/files/content"))).toBe(false);
  });

  it("maakt geen workspace als de server de naam weigert, en geeft de code door voor het formulier", async () => {
    for (const refusal of [
      { status: 400, code: "invalid_name", message: "Van deze naam kan geen map gemaakt worden." },
      { status: 400, code: "name_too_long", message: "Te lang." },
      { status: 409, code: "project_exists", message: "Bestaat al." },
      { status: 409, code: "personal_missing", message: "Je agent is nog niet klaar." },
    ]) {
      const fake = server({ refuse: refusal });
      const backend = await createLiveBackend();
      expect(await backend.projects.create(input("Offertes")).catch((error: unknown) => error)).toMatchObject({ code: refusal.code, status: refusal.status });
      expect(fake.workspaces).toEqual([]);
      expect(fake.calls.some((call) => call.path === "/workspaces/local")).toBe(false);
    }
  });

  it("zegt unsupported op een server zonder breinen, zonder iets te maken", async () => {
    const fake = server({ brains: false });
    const backend = await createLiveBackend();
    expect(backend.capabilities.brains).toBe(false);
    expect(await backend.projects.create(input("Offertes")).catch((error: unknown) => error)).toMatchObject({ code: "unsupported", status: 501 });
    expect(fake.workspaces).toEqual([]);
    expect(fake.calls.some((call) => call.path === "/bonzaiwork/brains/project-folder" || call.path === "/workspaces/local")).toBe(false);
  });

  it("de eerste start maakt Mijn agent in de standaardmap, niet in 10 Projects, met de mapnaamregel", async () => {
    const fake = server();
    const backend = await createLiveBackend();
    // Zonder project en zonder bureaubladapp weet niets de thuismap: dan zegt de app dat gewoon.
    expect(await backend.projects.createPersonal({ name: "Mijn agent", color: "violet", icon: "lightbulb", defaultModel: null }).catch((error: unknown) => error)).toBeInstanceOf(BackendError);
    expect(fake.calls.some((call) => call.path === "/bonzaiwork/brains/project-folder")).toBe(false);
    desktopHome = "/Users/jij";
    const personal = await backend.projects.createPersonal({ name: "Mijn agent", color: "violet", icon: "lightbulb", defaultModel: null });
    desktopHome = null;
    expect(personal.path).toBe(AGENT);
    expect(fake.calls.some((call) => call.path === "/bonzaiwork/brains/project-folder")).toBe(false);
  });

  it("een project verwijderen haalt altijd eerst de gedeelde laag weg, dan de workspace; ook als de lijst (nog) geen laag toont", async () => {
    const fake = server();
    const backend = await createLiveBackend();
    const made = await backend.projects.create(input("Offertes"));
    const other = await backend.projects.create(input("Klantenservice"));
    fake.setLayers([made.id]);
    fake.calls.length = 0;
    await backend.projects.remove(made.id);
    const sequence = fake.calls.filter((call) => call.method === "DELETE").map((call) => call.path);
    expect(sequence).toEqual([`/bonzaiwork/brains/${made.id}`, `/workspaces/${made.id}`]);
    fake.calls.length = 0;
    // A layer that is still being fetched is not in the list: the server cancels that job.
    await backend.projects.remove(other.id);
    expect(fake.calls.filter((call) => call.method === "DELETE").map((call) => call.path)).toEqual([`/bonzaiwork/brains/${other.id}`, `/workspaces/${other.id}`]);
  });
});

describe("live: de eerste workspace van de bureaubladschil van OpenWork (A18)", () => {
  it("toont die niet als project; een eigen project met die naam elders wel", async () => {
    const fake = server();
    const backend = await createLiveBackend();
    fake.workspaces.push({ id: "ws_upstream", displayName: "OpenWork Chat", path: "/Users/jij/OpenWork Chat", workspaceType: "local" });
    const made = await backend.projects.create(input("Offertes"));
    expect((await backend.projects.list()).map((project) => project.id)).toEqual([made.id]);
    expect(isUpstreamStarter("OpenWork Chat", "/Users/jij/OpenWork Chat/")).toBe(true);
    expect(isUpstreamStarter("OpenWork Chat", `${AGENT}/10 Projects/Chat`)).toBe(false);
  });
});

describe("live: de bestanden van een project", () => {
  const own = [
    { path: "Notitie.md", size: 10, mtimeMs: 5 },
    { path: ".opencode/skills/x.md", size: 1, mtimeMs: 1 },
    { path: "_gedeeld/Verdwaald.md", size: 3, mtimeMs: 2 },
  ];
  const shared = [{ path: "_system/Index.md", bytes: 42, updatedAt: 9 }];

  it("zet de bestanden van de gedeelde laag erbij als _gedeeld/…, en laat een pad uit de werkmap met _gedeeld/ weg", async () => {
    const fake = server({ files: { own, shared } });
    const backend = await createLiveBackend();
    const made = await backend.projects.create(input("Offertes"));
    fake.setLayers([made.id]);
    expect(await backend.config.files(made.id)).toEqual([
      { path: "Notitie.md", bytes: 10, updatedAt: 5, layer: "own" },
      { path: "_gedeeld/_system/Index.md", bytes: 42, updatedAt: 9, layer: "shared" },
    ]);
    expect(fake.calls.some((call) => call.path === `/bonzaiwork/brains/${made.id}/files`)).toBe(true);
  });

  it("vraagt alleen de bestanden van de laag, niet eerst de lijst van breinen; zonder laag (404) zijn het alleen de eigen bestanden", async () => {
    const fake = server({ files: { own, shared } });
    const backend = await createLiveBackend();
    const made = await backend.projects.create(input("Offertes"));
    fake.calls.length = 0;
    expect(await backend.config.files(made.id)).toEqual([{ path: "Notitie.md", bytes: 10, updatedAt: 5, layer: "own" }]);
    expect(fake.calls.some((call) => call.path === `/bonzaiwork/brains/${made.id}/files`)).toBe(true);
    fake.setLayers([made.id]);
    fake.calls.length = 0;
    expect(await backend.config.files(made.id)).toHaveLength(2);
    expect(fake.calls.some((call) => call.path === "/bonzaiwork/brains")).toBe(false);
  });

  it("vraagt verder als de server meldt dat er meer dan 1000 bestanden zijn (A17, G40)", async () => {
    const many = Array.from({ length: 2500 }, (_, index) => ({ path: `map/notitie-${String(index).padStart(4, "0")}.md`, size: 1, mtimeMs: index }));
    const fake = server({ files: { own: many, shared: [] } });
    const backend = await createLiveBackend();
    const made = await backend.projects.create(input("Groot"));
    expect(await backend.config.files(made.id)).toHaveLength(2500);
    expect(fake.calls.filter((call) => call.path === "/files/sessions/s1/catalog/snapshot")).toHaveLength(3);
  });

  it("toont de eigen bestanden als de route een fout geeft (een server die hem nog niet heeft)", async () => {
    const fake = server({ files: { own, shared: 404 } });
    const backend = await createLiveBackend();
    const made = await backend.projects.create(input("Offertes"));
    fake.setLayers([made.id]);
    expect(await backend.config.files(made.id)).toEqual([{ path: "Notitie.md", bytes: 10, updatedAt: 5, layer: "own" }]);
  });
});
