// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createLiveBackend } from "~/backend/live";
import { copy } from "~/copy";

import { ConnectionsSection } from "./connections";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const projectId = "ws_example";
const workspacePath = `/workspace/${projectId}`;
const enginePath = `${workspacePath}/opencode2/api`;
const oauthPath = `${enginePath}/integration/mcp_fixture/connect/oauth`;
const attemptPath = `${oauthPath}/fixture-attempt`;
const authorizationUrl = "https://login.example.test/authorize";
const signOut = `DELETE ${workspacePath}/mcp/example/auth`;

let host: HTMLElement;
let root: Root;
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  queryClient.clear();
  host.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function afterRender<T>(check: () => T): Promise<T> {
  return vi.waitFor(async () => {
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    return check();
  }, { timeout: 2_000 });
}

function button(label: string, parent: ParentNode = host): HTMLButtonElement {
  const found = [...parent.querySelectorAll("button")].find((entry) => entry.textContent?.trim() === label);
  if (!found) throw new Error(`Missing button: ${label}`);
  return found;
}

async function showSettings(options: { openResult?: { ok: boolean; error?: string }; url?: string } = {}) {
  const openExternal = vi.fn(async () => options.openResult ?? { ok: true });
  const windowOpen = vi.spyOn(window, "open").mockReturnValue(null);
  const calls: string[] = [];
  let status: "pending" | "complete" | "expired" = "pending";
  let toolsReady = false;
  vi.stubGlobal("__OPENWORK_ELECTRON__", {
    invokeDesktop: async () => ({ running: true, baseUrl: "http://127.0.0.1:9", ownerToken: "test" }),
    shell: { openExternal },
  });
  vi.stubGlobal("fetch", vi.fn(async (input: string, init?: RequestInit) => {
    const { pathname } = new URL(input);
    const call = `${init?.method ?? "GET"} ${pathname}`;
    calls.push(call);
    switch (call) {
      case "GET /workspaces":
        return Response.json({ items: [{ id: projectId, displayName: "Example", path: "/example", workspaceType: "local" }] });
      case `GET ${workspacePath}/mcp`:
        return Response.json({ items: [{ name: "example", config: { type: "remote", url: "https://mcp.example.test", enabled: true } }] });
      case `GET ${enginePath}/mcp`:
        return Response.json({ data: [{ name: "example", status: { status: toolsReady ? "connected" : status === "complete" ? "pending" : "needs_auth" } }] });
      case `GET ${enginePath}/integration`:
        return Response.json({ data: [
          { name: "example", id: "example-provider", methods: [{ id: "other-method", type: "oauth" }] },
          { name: "example", id: "mcp_fixture", metadata: { source: "mcp" }, methods: [{ id: "fixture-method", type: "oauth" }] },
        ] });
      case `POST ${oauthPath}`:
        if (init?.body !== JSON.stringify({ methodID: "fixture-method" })) return Response.json({}, { status: 400 });
        return Response.json({ data: { url: options.url ?? authorizationUrl, attemptID: "fixture-attempt", mode: "auto" } });
      case `GET ${attemptPath}`:
        return Response.json({ data: { status } });
      case `DELETE ${attemptPath}`:
        return new Response(null, { status: 204 });
      case signOut:
        return Response.json({ ok: true });
      default:
        return Response.json({}, { status: 404 });
    }
  }));

  const backend = await createLiveBackend();
  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}>
        <BackendProvider backend={backend}><ConnectionsSection projectId={projectId} /></BackendProvider>
      </QueryClientProvider>,
    );
  });
  const signIn = await afterRender(() => button(copy.settings.connections.signIn));
  return {
    calls, openExternal, windowOpen, signIn,
    callback: () => { status = "complete"; },
    expire: () => { status = "expired"; },
    connect: () => { toolsReady = true; },
  };
}

it("opens the sign-in page in the system browser and refreshes only after authorization", async () => {
  const { calls, openExternal, windowOpen, signIn, callback, connect } = await showSettings();
  await act(async () => { signIn.click(); signIn.click(); });
  expect(openExternal, `Actions after clicking: ${calls.filter((call) => !call.startsWith("GET ")).join(", ")}`).toHaveBeenCalledExactlyOnceWith(authorizationUrl);
  expect(windowOpen).not.toHaveBeenCalled();
  expect(calls.filter((call) => call === `POST ${oauthPath}`)).toHaveLength(1);
  expect(calls).not.toContain(signOut);
  await afterRender(() => expect(document.querySelector('[role="dialog"]')?.textContent).toContain(copy.settings.connections.signInInBrowser("Example")));
  expect(host.textContent).toContain(copy.settings.connections.status.needs_auth);
  expect(host.textContent).not.toContain(copy.settings.connections.status.connected);

  // The provider callback finishes on the engine, not in the desktop renderer.
  callback();
  await afterRender(() => expect(host.textContent).toContain(copy.settings.connections.status.pending));
  connect();
  await afterRender(() => expect(host.textContent).toContain(copy.settings.connections.status.connected));
  expect(host.textContent).not.toContain(copy.settings.connections.signIn);
  expect(calls).not.toContain(`DELETE ${attemptPath}`);
});

it("cancels only the pending authorization and leaves the connection ready to retry", async () => {
  const { calls, signIn } = await showSettings();
  await act(async () => signIn.click());
  const cancel = await afterRender(() => button(copy.common.cancel, document));
  await act(async () => cancel.click());
  await afterRender(() => expect(signIn.disabled).toBe(false));
  expect(calls).toContain(`DELETE ${attemptPath}`);
  expect(calls).not.toContain(signOut);
  expect(host.textContent).toContain(copy.settings.connections.status.needs_auth);
  expect(host.querySelector('[role="alert"]')).toBeNull();
});

it("reports a browser launch failure at the connection, without falling back in-app", async () => {
  const { calls, signIn, windowOpen } = await showSettings({ openResult: { ok: false, error: "Cannot launch fixture browser" } });
  await act(async () => signIn.click());
  await afterRender(() => expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.errors.server.open_failed));
  expect(windowOpen).not.toHaveBeenCalled();
  expect(calls).toContain(`DELETE ${attemptPath}`);
  expect(calls).not.toContain(signOut);
  expect(signIn.disabled).toBe(false);
});

it("does not pass a non-web authorization address to the browser bridge", async () => {
  const { signIn, openExternal, windowOpen } = await showSettings({ url: "file:///example" });
  await act(async () => signIn.click());
  await afterRender(() => expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.settings.connections.signInFailed));
  expect(openExternal).not.toHaveBeenCalled();
  expect(windowOpen).not.toHaveBeenCalled();
});

it("reports an expired sign-in and lets the person try again", async () => {
  const { signIn, expire } = await showSettings();
  await act(async () => signIn.click());
  expire();
  await afterRender(() => expect(host.querySelector('[role="alert"]')?.textContent).toBe(copy.settings.connections.signInExpired));
  expect(signIn.disabled).toBe(false);
});
