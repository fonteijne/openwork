// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Project } from "~/backend/types";
import { copy } from "~/copy";

import { DocumentPanel } from "./document-panel";
import { useOpenedFile } from "./file-link";
import { fileQueryKey, useFileContent } from "./sidecar";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

async function show(path: string) {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const project = (await backend.projects.list()).find((entry: Project) => entry.id === "p-marketing");
  if (!project) throw new Error("geen project");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <DocumentPanel project={project} chatId="c-webinar" path={path} onClose={() => undefined} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
  });
}

it("closes an old team-file link without rendering or fetching its cached contents", async () => {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false, teamKnowledge: false });
  const id = "p-offertes";
  const path = "_gedeeld/old-note.md";
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(fileQueryKey(id, null, path), { path, content: "Team-only test content", bytes: 22, updatedAt: null });
  const read = vi.spyOn(backend.config, "readFile");
  function Snapshot() {
    const opened = useOpenedFile(id);
    const file = useFileContent(id, null, path);
    return <div>{opened}{file.data?.content}</div>;
  }
  window.history.replaceState({}, "", `/#/p/${id}?team=old-note.md`);
  try {
    await act(async () => root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}><Snapshot /></BackendProvider>
      </QueryClientProvider>,
    ));
    expect(window.location.hash).toBe(`#/p/${id}`);
    expect(host.textContent).toBe("");
    expect(read).not.toHaveBeenCalled();
  } finally {
    window.history.replaceState({}, "", "/");
  }
});

describe("a web page beside the reply: the Browser tab (ui-v3 V3-9)", () => {
  it("shows the page in a sandbox that runs its scripts but reaches nothing of the app", async () => {
    await show("webinar/uitnodiging-klanten.html");
    const frame = host.querySelector<HTMLIFrameElement>('[data-testid="browser-pane"] iframe');
    expect(frame).not.toBeNull();
    expect(frame?.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame?.getAttribute("srcdoc")).toContain("<title>Webinar: je webshop klaar voor december</title>");
    expect(frame?.getAttribute("title")).toBe(copy.ui2.session.document.page("Webinar: je webshop klaar voor december"));
    expect(host.querySelector('[data-testid="browser-pane"]')?.textContent).toContain("webinar/uitnodiging-klanten.html");
  });

  it("keeps a document in the panel's Markdown, without a page", async () => {
    await show("webinar/uitnodiging-klanten.md");
    expect(host.querySelector('[data-testid="browser-pane"]')).toBeNull();
    expect(host.querySelector('[data-testid="sidecar-file"]')).not.toBeNull();
  });
});
