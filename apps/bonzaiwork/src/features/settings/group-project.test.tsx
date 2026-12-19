// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { copy } from "~/copy";

import { ProjectGroup } from "./group-project";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

async function settle(ms = 400) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** Renders the Project group of one project of the full demo, with its "Meer" opened. */
async function open(projectId: string) {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const project = (await backend.projects.list()).find((entry) => entry.id === projectId);
  if (!project) throw new Error(`${projectId} missing`);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <ProjectGroup project={project} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle();
  const more = document.querySelector<HTMLElement>('[data-testid="settings-project-more"]');
  if (!more) throw new Error("Meer missing");
  act(() => more.click());
  await settle();
  return document.body.textContent ?? "";
}

beforeEach(() => {
  localStorage.clear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

describe("Instellingen, groep Project", () => {
  it("laat bij het persoonlijke project niets zien om het weg te halen, te archiveren of te delen", async () => {
    const text = await open("p-mijn-brein");
    expect(text).toContain(copy.settings.project.export);
    expect(text).not.toContain(copy.settings.project.remove);
    expect(text).not.toContain(copy.projects.removeConfirm);
    expect(text).not.toContain(copy.projects.archive);
    expect(text).not.toContain(copy.ui2.project.visibility.label);
    expect(text).not.toContain(copy.ui2.project.visibility.team);
  });

  it("laat bij een gewoon project weghalen, archiveren en delen staan", async () => {
    const text = await open("p-service");
    expect(text).toContain(copy.settings.project.remove);
    expect(text).toContain(copy.projects.removeConfirm);
    expect(text).toContain(copy.projects.archive);
    expect(text).toContain(copy.ui2.project.visibility.label);
  });

  it("zegt bij het weghalen van een project met een gedeelde laag dat die van deze computer gaat en bij het team niets verandert", async () => {
    const confirmText = async (projectId: string) => {
      await open(projectId);
      const remove = [...document.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent === copy.projects.removeConfirm);
      act(() => remove?.click());
      await settle();
      return document.querySelector('[role="alertdialog"], [role="dialog"]')?.textContent ?? "";
    };
    const shared = await confirmText("p-offertes");
    expect(shared).toContain(copy.projects.removeBodyFor(false));
    expect(shared).toContain("Your team’s team knowledge will be removed from this computer.");
    expect(shared).toContain("Nothing changes for your team.");
    act(() => root.unmount());
    root = createRoot(host);
    const plain = await confirmText("p-website");
    expect(plain).toContain(copy.projects.removeBodyFor(false));
    expect(plain).not.toContain("gedeelde laag");
  });
});
