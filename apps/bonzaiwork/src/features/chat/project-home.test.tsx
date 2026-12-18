// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Project } from "~/backend/types";
import { copy } from "~/copy";

import { methodName } from "../brain/harness-model";
import { ProjectHeader } from "../project/frame";
import { ProjectRuntimeProvider } from "../project/runtime";
import { useUi } from "../shell/ui-store";
import { ProjectHome } from "./project-home";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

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
});

async function settle(ms = 300) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** Renders the home of `projectId`, with the page head above it as the project page puts it there when `head` is set. */
async function renderHome(projectId: string, head = false) {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const project = (await backend.projects.list()).find((entry: Project) => entry.id === projectId);
  if (!project) throw new Error("geen project");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <ProjectRuntimeProvider projectId={projectId}>
            <ProjectHome project={project} band={head ? <ProjectHeader project={project} /> : null} tabs={null} />
          </ProjectRuntimeProvider>
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle(800);
  return { backend, project };
}

/** The labels of the buttons under the input that put a command in it. */
async function commandButtons(projectId: string): Promise<string[]> {
  const { backend } = await renderHome(projectId);
  const commands = (await backend.composer.entries(projectId)).filter((entry) => entry.kind === "command").map((entry) => methodName(entry.name));
  return [...host.querySelectorAll("button")].map((button) => button.textContent?.trim() ?? "").filter((label) => commands.includes(label));
}

describe("de knoppen onder het invoerveld (laatste ronde, review-2 rij 1 en 2)", () => {
  it("tonen Delen alleen in een project met teamkennis", async () => {
    expect(await commandButtons("p-service")).toContain(methodName("delen"));
  });

  it("tonen geen Delen in een project zonder teamkennis, en vullen met een andere werkwijze", async () => {
    const labels = await commandButtons("p-werkplek");
    expect(labels).not.toContain(methodName("delen"));
    expect(labels).toHaveLength(3);
  });

  it("tonen nooit Delen op Mijn agent", async () => {
    expect(await commandButtons("p-mijn-brein")).not.toContain(methodName("delen"));
  });
});

describe("de projectwisselaar: de naam in de kop en de projectpil hebben elk een eigen menu", () => {
  afterEach(() => {
    act(() => useUi.getState().setSwitcher(null));
  });

  /** The two triggers of the switcher on the project home: the name in the page head and the project pill. */
  function triggers(project: Project) {
    return {
      head: host.querySelector<HTMLElement>(`[aria-label="${copy.ui2.project.band.switcherLabel(project.name)}"]`),
      pill: host.querySelector<HTMLElement>('[data-testid="project-pill"]'),
    };
  }

  it("een klik op de projectpil opent alleen het menu van de pil", async () => {
    const { project } = await renderHome("p-service", true);
    const { head, pill } = triggers(project);
    act(() => pill?.click());
    await settle();
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(pill?.getAttribute("aria-expanded")).toBe("true");
    expect(head?.getAttribute("aria-expanded")).toBe("false");
  });

  it("⌘⇧P opent alleen het menu op de naam in de kop", async () => {
    const { project } = await renderHome("p-service", true);
    const { head, pill } = triggers(project);
    act(() => useUi.getState().openSwitcher({ name: "project", projectId: project.id, chatId: null }));
    await settle();
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(head?.getAttribute("aria-expanded")).toBe("true");
    expect(pill?.getAttribute("aria-expanded")).toBe("false");
  });

  it("⌘⇧P met het menu van de pil open: alleen het menu in de kop blijft open", async () => {
    const { project } = await renderHome("p-service", true);
    const { head, pill } = triggers(project);
    act(() => pill?.click());
    await settle();
    act(() => useUi.getState().openSwitcher({ name: "project", projectId: project.id, chatId: null }));
    await settle();
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
    expect(head?.getAttribute("aria-expanded")).toBe("true");
    expect(pill?.getAttribute("aria-expanded")).toBe("false");
  });
});
