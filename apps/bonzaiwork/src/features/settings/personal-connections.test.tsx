// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { createLiveBackend } from "~/backend/live";
import type { Backend } from "~/backend/types";
import { copy } from "~/copy";

import { ConnectionsSection } from "./connections";
import { PersonalConnectionsInProject, PersonalConnectionsSection } from "./personal-connections";
import { ToegangGroup } from "./group-toegang";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const AGENT = "p-mijn-brein";
const OFFERTES = "p-offertes";
const MARKETING = "p-marketing";
const text = copy.settings.connections;

let host: HTMLElement;
let root: Root;
let queryClient: QueryClient;

beforeEach(() => {
  localStorage.clear();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  queryClient.clear();
  host.remove();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });

async function show(backend: Backend, node: ReactNode) {
  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <BackendProvider backend={backend}>{node}</BackendProvider>
      </QueryClientProvider>,
    );
  });
}

/** Waits until `check` gives something (a missing element, false or nothing is "not yet"). */
function until<T>(check: () => T, timeoutMs = 4_000): Promise<NonNullable<T>> {
  return vi.waitFor(async () => {
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
    const value = check();
    if (!value) throw new Error("not yet");
    return value;
  }, { timeout: timeoutMs });
}

const button = (label: string, parent: ParentNode = document): HTMLButtonElement => {
  const found = [...parent.querySelectorAll("button")].find((entry) => entry.textContent?.trim() === label);
  if (!found) throw new Error(`Missing button: ${label}`);
  return found;
};
const click = (element: Element) => act(async () => { (element as HTMLElement).click(); });
const rows = (testId: string) => [...document.querySelectorAll(`[data-testid="${testId}"] > li`)].map((row) => row.textContent ?? "");
const switchOf = (label: string) => {
  const found = document.querySelector<HTMLElement>(`[role="switch"][aria-label="${label}"]`);
  if (!found) throw new Error(`Missing switch: ${label}`);
  return found;
};

describe("personal connections: the workflow", () => {
  it("is added once in My agent, signed in to once, on in two projects, off in one only, and on again without signing in", async () => {
    const backend = demo();
    const signIn = vi.spyOn(backend.personalConnections, "signIn");

    // My agent: nothing yet, and what a new connection will reach (AC-2).
    await show(backend, <PersonalConnectionsSection personalProjectId={AGENT} readOnly={false} />);
    await until(() => document.querySelector('[data-testid="personal-connections-empty"]'));
    expect(document.body.textContent).toContain(text.personal.reach);

    // The reach is said before anything is chosen: it comes before the catalog in the dialog.
    await click(document.querySelector('[data-testid="personal-connection-add"]') ?? document.body);
    const reach = await until(() => document.querySelector('[data-testid="personal-connection-reach"]'));
    const catalog = document.querySelector(`[role="group"][aria-label="${text.catalog}"]`);
    expect(reach?.textContent).toContain(text.personal.reach);
    expect(reach?.textContent).toContain(text.personal.staysInProject);
    expect(catalog && reach ? reach.compareDocumentPosition(catalog) & Node.DOCUMENT_POSITION_FOLLOWING : 0).toBeTruthy();

    // Add it once; it asks for a sign-in; sign in once.
    // A suggested connection: the service's mark, then its name.
    await click(await until(() => [...document.querySelectorAll(`[role="group"][aria-label="${text.catalog}"] button`)].find((tile) => tile.textContent?.endsWith("Jira"))));
    await until(() => rows("personal-connections").length === 1);
    expect(rows("personal-connections")[0]).toContain(text.status.needs_auth);
    await click(button(text.signIn));
    await until(() => rows("personal-connections")[0]?.includes(text.status.connected));
    expect(signIn).toHaveBeenCalledTimes(1);

    // Two projects: on by default, connected, no sign-in of their own (AC-1).
    for (const project of [OFFERTES, MARKETING]) {
      await show(backend, <PersonalConnectionsInProject projectId={project} isPersonalProject={false} readOnly={false} />);
      await until(() => rows("project-personal-connections").length === 1);
      expect(rows("project-personal-connections")[0]).toContain(text.status.connected);
      expect(switchOf(text.personal.toggle("Jira", true)).getAttribute("aria-checked")).toBe("true");
    }

    // Off in Marketing only (AC-3, AC-4): it shows Off there; Offertes keeps it, and nobody is signed out.
    await click(switchOf(text.personal.toggle("Jira", true)));
    await until(() => rows("project-personal-connections")[0]?.includes(text.status.disabled));
    expect(switchOf(text.personal.toggle("Jira", false)).getAttribute("aria-checked")).toBe("false");
    await show(backend, <PersonalConnectionsInProject projectId={OFFERTES} isPersonalProject={false} readOnly={false} />);
    await until(() => rows("project-personal-connections")[0]?.includes(text.status.connected));
    await show(backend, <PersonalConnectionsSection personalProjectId={AGENT} readOnly={false} />);
    await until(() => rows("personal-connections")[0]?.includes(text.status.connected));

    // On again in Marketing (AC-5): connected without another sign-in.
    await show(backend, <PersonalConnectionsInProject projectId={MARKETING} isPersonalProject={false} readOnly={false} />);
    await until(() => rows("project-personal-connections")[0]?.includes(text.status.disabled));
    await click(switchOf(text.personal.toggle("Jira", false)));
    await until(() => rows("project-personal-connections")[0]?.includes(text.status.connected));
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("a project made later has it on, because nothing was ever said about it there", async () => {
    const backend = demo();
    await backend.personalConnections.add({ name: "linear", kind: "local", command: "linear-mcp" });
    const created = await backend.projects.create({ name: "Nieuw project", description: null, color: "jade", icon: "folder", instructions: null, defaultModel: null });
    await show(backend, <PersonalConnectionsInProject projectId={created.id} isPersonalProject={false} readOnly={false} />);
    await until(() => rows("project-personal-connections").length === 1);
    expect(rows("project-personal-connections")[0]).toContain(text.status.connected);
    expect(switchOf(text.personal.toggle("Linear", true)).getAttribute("aria-checked")).toBe("true");
  });

  it("in My agent's own project the switch is locked on, with the reason (P4)", async () => {
    const backend = demo();
    await backend.personalConnections.add({ name: "linear", kind: "local", command: "linear-mcp" });
    await show(backend, <PersonalConnectionsInProject projectId={AGENT} isPersonalProject readOnly={false} />);
    await until(() => rows("project-personal-connections").length === 1);
    expect(document.querySelector('[role="switch"]')).toBeNull();
    expect(rows("project-personal-connections")[0]).toContain(text.personal.lockedOn);
  });

  it("a project with its own connection of the same name keeps it, beside the personal one (AC-8)", async () => {
    const backend = demo();
    // The demo's Offertes has its own HubSpot, signed in. The personal one is another connection.
    await backend.personalConnections.add({ name: "hubspot", kind: "remote", url: "https://mcp.hubspot.com/anthropic" });
    await show(backend, <><ConnectionsSection projectId={OFFERTES} /><PersonalConnectionsInProject projectId={OFFERTES} isPersonalProject={false} readOnly={false} /></>);
    await until(() => rows("project-personal-connections").length === 1);
    const own = (await backend.config.connections(OFFERTES)).find((entry) => entry.name === "hubspot");
    expect(own).toMatchObject({ scope: "project", status: "connected" });
    expect(rows("project-personal-connections")[0]).toContain(text.status.needs_auth);
    await click(switchOf(text.personal.toggle("HubSpot", true)));
    await until(() => rows("project-personal-connections")[0]?.includes(text.status.disabled));
    // The project's own HubSpot is untouched by the personal switch.
    expect((await backend.config.connections(OFFERTES)).find((entry) => entry.name === "hubspot")).toMatchObject({ enabled: true, status: "connected" });
  });

  it("removing a personal connection removes it from every project's list", async () => {
    const backend = demo();
    await backend.personalConnections.add({ name: "linear", kind: "local", command: "linear-mcp" });
    await backend.personalConnections.setEnabled(MARKETING, "linear", false);
    await show(backend, <PersonalConnectionsSection personalProjectId={AGENT} readOnly={false} />);
    await until(() => rows("personal-connections").length === 1);
    const menu = document.querySelector<HTMLElement>(`[aria-label="Linear: ${copy.common.more}"]`);
    await click(menu ?? document.body);
    await click(await until(() => [...document.querySelectorAll('[role="menuitem"]')].find((item) => item.textContent === text.remove) ?? null) ?? document.body);
    expect(document.body.textContent).toContain(text.personal.removeBody);
    await click([...document.querySelectorAll("button")].filter((entry) => entry.textContent?.trim() === text.remove).at(-1) ?? document.body);
    await until(() => document.querySelector('[data-testid="personal-connections-empty"]'));
    for (const project of [OFFERTES, MARKETING, AGENT]) expect(await backend.personalConnections.list(project)).toEqual([]);
  });

  it("a read-only computer sees the connections and can change none of them", async () => {
    const backend = demo();
    await backend.personalConnections.add({ name: "linear", kind: "local", command: "linear-mcp" });
    await show(backend, <PersonalConnectionsSection personalProjectId={AGENT} readOnly />);
    await until(() => rows("personal-connections").length === 1);
    expect(document.querySelector<HTMLButtonElement>('[data-testid="personal-connection-add"]')?.disabled).toBe(true);
    await show(backend, <PersonalConnectionsInProject projectId={OFFERTES} isPersonalProject={false} readOnly />);
    await until(() => rows("project-personal-connections").length === 1);
    expect(switchOf(text.personal.toggle("Linear", true)).hasAttribute("data-disabled") || switchOf(text.personal.toggle("Linear", true)).getAttribute("aria-disabled") === "true").toBe(true);
  });
});

describe("personal connections: where they are, and where they are not", () => {
  it("a project's own Add connection says nothing about reaching all projects, and nothing is per chat (AC-2, AC-12)", async () => {
    await show(demo(), <ConnectionsSection projectId={OFFERTES} />);
    await until(() => document.querySelector('[data-testid="settings-connection-add"]'));
    await click(document.querySelector('[data-testid="settings-connection-add"]') ?? document.body);
    await until(() => document.querySelector(`[role="group"][aria-label="${text.catalog}"]`));
    expect(document.querySelector('[data-testid="personal-connection-reach"]')).toBeNull();
    expect(document.body.textContent).not.toContain(text.personal.reach);
  });

  it("the Access group shows the From My agent group only when the switch is on (AC-13)", async () => {
    const backend = demo();
    const project = (await backend.projects.list()).find((entry) => entry.id === OFFERTES);
    if (!project) throw new Error("project missing");
    await show({ ...backend, capabilities: { ...backend.capabilities, personalConnections: false } }, <ToegangGroup project={project} />);
    await until(() => document.querySelector('[data-testid="settings-connection-add"]'));
    expect(document.querySelector('[data-testid="project-personal-connections"]')).toBeNull();
    expect(document.body.textContent).not.toContain(text.personal.group);
    await show(backend, <ToegangGroup project={project} />);
    await until(() => document.body.textContent?.includes(text.personal.group));
    expect(document.body.textContent).toContain(text.personal.manage);
  });

  it("the demo gives the same answers as the server for what it has not got: nothing with the switch off", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false, personalConnections: false });
    expect(backend.capabilities.personalConnections).toBe(false);
    await expect(backend.personalConnections.list(OFFERTES)).rejects.toMatchObject({ code: "unsupported" });
    await expect(backend.personalConnections.add({ name: "notion", kind: "remote", url: "https://x.test" })).rejects.toMatchObject({ code: "unsupported" });
  });
});

describe("personal connections: the sign-in on the live backend", () => {
  it("runs the engine's sign-in for the personal connection under its engine name, never a project's of the same name", async () => {
    const posts: string[] = [];
    let status: "pending" | "complete" = "pending";
    let connected = false;
    const windowOpen = vi.spyOn(window, "open").mockReturnValue(null);
    window.history.replaceState({}, "", "/?server=http://127.0.0.1:9&token=t&hostToken=h");
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const { pathname } = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      const method = init?.method ?? "GET";
      const json = (payload: unknown, code = 200) => new Response(JSON.stringify(payload), { status: code, headers: { "Content-Type": "application/json" } });
      if (pathname === "/bonzaiwork/connections/capabilities") return json({ personalConnections: true });
      if (pathname === "/experimental/engine-v2-preview/status") return json({ running: true });
      if (pathname === "/workspaces") return json({ items: [{ id: "ws_agent", displayName: "My agent", path: "/agent", workspaceType: "local" }] });
      if (pathname === "/bonzaiwork/connections") return json({ items: [{ name: "notion", kind: "remote", url: "https://mcp.example.test/mcp", addedAt: 1 }], off: {} });
      if (pathname === "/workspace/ws_agent/opencode2/api/mcp") return json({ data: [{ name: "my_notion", status: { status: connected ? "connected" : "needs_auth" } }, { name: "notion", status: { status: "connected" } }] });
      if (pathname === "/workspace/ws_agent/opencode2/api/integration") {
        return json({ data: [
          { name: "notion", id: "mcp_project", metadata: { source: "mcp" }, methods: [{ id: "project-method", type: "oauth" }] },
          { name: "my_notion", id: "mcp_personal", metadata: { source: "mcp" }, methods: [{ id: "personal-method", type: "oauth" }] },
        ] });
      }
      if (method === "POST" && pathname.startsWith("/workspace/ws_agent/opencode2/api/integration/")) {
        posts.push(pathname);
        return json({ data: { url: "https://login.example.test/authorize", attemptID: "attempt", mode: "auto" } });
      }
      if (pathname.endsWith("/connect/oauth/attempt")) {
        // The service finishes after the browser is open.
        if (status === "pending") { status = "complete"; connected = true; }
        return json({ data: { status } });
      }
      return json({}, 404);
    }));
    const backend = await createLiveBackend();
    await show(backend, <PersonalConnectionsSection personalProjectId="ws_agent" readOnly={false} />);
    await until(() => rows("personal-connections").length === 1);
    await click(button(text.signIn));
    await until(() => rows("personal-connections")[0]?.includes(text.status.connected), 6_000);
    expect(posts).toEqual(["/workspace/ws_agent/opencode2/api/integration/mcp_personal/connect/oauth"]);
    expect(windowOpen).toHaveBeenCalledTimes(1);
    expect(windowOpen.mock.calls[0]?.[0]).toBe("https://login.example.test/authorize");
  });
});

describe("personal connections: nothing per chat (AC-12)", () => {
  it("no chat, composer or shell code knows about personal connections: the only per-connection switch is a project's", () => {
    const sources = import.meta.glob(["../chat/**/*.{ts,tsx}", "../shell/**/*.{ts,tsx}", "../sessions/**/*.{ts,tsx}"], { query: "?raw", import: "default", eager: true });
    const files = Object.entries(sources).filter(([path]) => !/\.test\.tsx?$/.test(path));
    expect(files.length).toBeGreaterThan(10);
    for (const [path, source] of files) expect(String(source), path).not.toMatch(/personalConnections|PersonalConnections/);
  });
});

describe("personal connections: what Add connection suggests", () => {
  const tiles = () => [...document.querySelectorAll(`[role="group"][aria-label="${text.catalog}"] button`)].map((tile) => tile.textContent ?? "");
  const tile = (label: string) => [...document.querySelectorAll(`[role="group"][aria-label="${text.catalog}"] button`)].find((entry) => entry.textContent?.endsWith(label));
  const openAdd = async (backend: Backend) => {
    await show(backend, <PersonalConnectionsSection personalProjectId={AGENT} readOnly={false} />);
    await until(() => document.querySelector('[data-testid="personal-connections-empty"], [data-testid="personal-connections"]'));
    await click(document.querySelector('[data-testid="personal-connection-add"]') ?? document.body);
    await until(() => document.querySelector('[data-testid="personal-connection-reach"]'));
  };

  it("offers what the build suggests, in its order, and then Another service; none of the old five", async () => {
    const backend = demo();
    await openAdd(backend);
    const labels = backend.capabilities.suggestedConnections.map((entry) => entry.label);
    expect(labels.length).toBeGreaterThan(5);
    expect(tiles()).toHaveLength(labels.length + 1);
    labels.forEach((label, index) => expect(tiles()[index]?.endsWith(label), label).toBe(true));
    expect(tiles().at(-1)).toBe(text.other);
    expect(tiles().join(" ")).not.toMatch(/Notion|Linear|HubSpot|Jira and Confluence/);
  });

  it("adds one in a single step with its fixed address, and it then asks to be signed in to", async () => {
    const backend = demo();
    const add = vi.spyOn(backend.personalConnections, "add");
    await openAdd(backend);
    await click(await until(() => tile("SharePoint")));
    await until(() => rows("personal-connections").length === 1);
    expect(add).toHaveBeenCalledTimes(1);
    expect(add).toHaveBeenCalledWith({ kind: "remote", url: "https://mcp.example.test/sharepoint/mcp", name: "sharepoint" });
    // The build's name for it, not the name made readable ("Sharepoint").
    expect(rows("personal-connections")[0]).toContain("SharePoint");
    expect(rows("personal-connections")[0]).toContain(text.status.needs_auth);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("does not offer one again once it is in the list", async () => {
    const backend = demo();
    await backend.personalConnections.add({ name: "jira", kind: "remote", url: "https://mcp.example.test/jira/mcp" });
    await openAdd(backend);
    expect(tile("Jira")).toBeUndefined();
    expect(tile("Confluence")).toBeDefined();
  });

  it("opens the form at once when there is nothing to suggest", async () => {
    const backend = demo();
    await openAdd({ ...backend, capabilities: { ...backend.capabilities, suggestedConnections: [] } });
    expect(document.querySelector(`[role="group"][aria-label="${text.catalog}"]`)).toBeNull();
    expect(document.body.textContent).toContain(text.url);
    expect(button(copy.settings.add)).toBeDefined();
  });

  it("is the same list in a project's own Add connection", async () => {
    const backend = demo();
    await show(backend, <ConnectionsSection projectId={OFFERTES} />);
    await click(await until(() => document.querySelector('[data-testid="settings-connection-add"]')));
    await until(() => tile("Confluence"));
    expect(tile("Jira")).toBeDefined();
    expect(tiles().join(" ")).not.toMatch(/Notion|Linear|HubSpot|Jira and Confluence/);
  });

  it("keeps the names of connections that were suggested before: they were added under them", async () => {
    const backend = demo();
    await backend.personalConnections.add({ name: "atlassian", kind: "remote", url: "https://mcp.example.test/atlassian/mcp" });
    await backend.personalConnections.add({ name: "hubspot", kind: "remote", url: "https://mcp.example.test/hubspot/mcp" });
    await show(backend, <PersonalConnectionsSection personalProjectId={AGENT} readOnly={false} />);
    await until(() => rows("personal-connections").length === 2);
    expect(rows("personal-connections").join(" ")).toContain("Jira and Confluence");
    expect(rows("personal-connections").join(" ")).toContain("HubSpot");
  });
});
