// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend } from "~/backend/types";
import { copy } from "~/copy";

import { FilesTab } from "./files-tab";
import { ProjectRuntimeProvider } from "./runtime";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
const textOf = () => document.body.textContent ?? "";

async function settle(ms = 300) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function until(check: () => boolean, timeoutMs = 8000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error(`until: timed out\n${textOf().slice(0, 800)}`);
    await settle(40);
  }
}

async function render(backend: Backend, projectId: string) {
  const project = (await backend.projects.list()).find((entry) => entry.id === projectId);
  if (!project) throw new Error("project missing");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <ProjectRuntimeProvider projectId={projectId}>
            <FilesTab project={project} />
          </ProjectRuntimeProvider>
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await until(() => document.querySelector('[data-testid="files-list"]') !== null);
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

describe("Bestanden · de gedeelde laag", { timeout: 30_000 }, () => {
  it("zet de bestanden van het team in een aparte groep met een kop, zonder een knop om iets te wijzigen", async () => {
    await render(demo(), "p-offertes");
    const group = document.querySelector('[data-testid="files-shared"]');
    expect(group).not.toBeNull();
    expect(document.querySelector('[data-testid="files-shared-section"] h2')?.textContent).toBe(copy.ui2.project.files.fromTeam);
    expect(group?.querySelectorAll("li").length).toBeGreaterThanOrEqual(3);
    expect([...(group?.querySelectorAll("button") ?? [])].map((entry) => entry.getAttribute("title"))).toContain("_gedeeld/AGENTS.md");
    // Alleen lezen: de rijen openen, en bieden niets om te tonen in de map of te wijzigen.
    expect(group?.querySelectorAll("button").length).toBe(group?.querySelectorAll("li").length);
    // De eigen bestanden staan niet in de groep van het team.
    expect(document.querySelectorAll('[data-testid="files-list"] [title^="_gedeeld/"]')).toHaveLength(0);
    expect(document.querySelector('[data-testid="files-list"] [title="prijslijst-2026.md"]')).not.toBeNull();
  });

  it("een project zonder gedeelde laag heeft die groep niet", async () => {
    await render(demo(), "p-marketing");
    expect(document.querySelector('[data-testid="files-shared"]')).toBeNull();
    expect(textOf()).not.toContain(copy.ui2.project.files.fromTeam);
  });
});
