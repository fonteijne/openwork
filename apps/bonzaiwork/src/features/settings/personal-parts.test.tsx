// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Project } from "~/backend/types";
import { copy } from "~/copy";

import { ProjectHeader, ProjectTabStrip } from "../project/frame";
import { AppSettingsPage } from "./app-settings";
import { AgentGroup } from "./group-agent";
import { ProjectGroup } from "./group-project";
import { ToegangGroup } from "./group-toegang";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

async function settle(ms = 500) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** Renders one part of a project of the full demo, after the list of brains is known. */
async function show(projectId: string, part: (project: Project) => ReactNode) {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const project = (await backend.projects.list()).find((entry) => entry.id === projectId);
  if (!project) throw new Error(`${projectId} missing`);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>{part(project)}</BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle();
  return document.body.textContent ?? "";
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

describe("Mijn agent zonder de onderdelen van een project (A19, besluit C5)", { timeout: 30_000 }, () => {
  it("heeft geen klant, geen mappen buiten het project, geen andere projecten en geen werkwijzen van een project", async () => {
    const agent = await show("p-mijn-brein", (project) => (
      <>
        <ProjectGroup project={project} />
        <ToegangGroup project={project} />
        <AgentGroup project={project} />
      </>
    ));
    expect(agent).not.toContain(copy.ui2.project.settings.client);
    expect(agent).not.toContain(copy.settings.folders.title);
    expect(agent).not.toContain(copy.settings.brains.title);
    expect(agent).not.toContain(copy.settings.methods.empty);
    act(() => root.unmount());
    root = createRoot(host);
    const project = await show("p-werkplek", (entry) => (
      <>
        <ProjectGroup project={entry} />
        <ToegangGroup project={entry} />
      </>
    ));
    expect(project).toContain(copy.ui2.project.settings.client);
    expect(project).toContain(copy.settings.folders.title);
    expect(project).toContain(copy.settings.brains.title);
  });

  it("heeft geen tabbladen Leden en Links en geen knop Nieuw project, maar een weg naar zijn andere pagina", async () => {
    const agent = await show("p-mijn-brein", (project) => (
      <>
        <ProjectHeader project={project} personal />
        <ProjectTabStrip project={project} tab="sessions" personal />
      </>
    ));
    expect(agent).not.toContain(copy.project.tabs.members);
    expect(agent).not.toContain(copy.project.tabs.links);
    expect(agent).not.toContain(copy.ui2.project.band.newProject);
    expect(document.querySelector('[data-testid="personal-to-agent-page"]')?.textContent).toBe(copy.ui2.project.personal.toAgentPage);
    act(() => root.unmount());
    root = createRoot(host);
    const project = await show("p-werkplek", (entry) => (
      <>
        <ProjectHeader project={entry} />
        <ProjectTabStrip project={entry} tab="sessions" />
      </>
    ));
    expect(project).toContain(copy.project.tabs.members);
    expect(project).toContain(copy.project.tabs.links);
  });
});

describe("Instellingen › Weergave (A20)", { timeout: 30_000 }, () => {
  it("heeft geen rij Map voor je agent meer: die telde alleen bij de eerste start", async () => {
    const text = await show("p-werkplek", () => <AppSettingsPage group="weergave" />);
    expect(text).toContain(copy.settings.app.theme);
    expect(text).not.toMatch(/Map voor je agent|Standaardmap/);
  });
});
