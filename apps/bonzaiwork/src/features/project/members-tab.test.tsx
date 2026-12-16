// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend } from "~/backend/types";
import { copy } from "~/copy";

import { MembersTab } from "./members-tab";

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
          <MembersTab project={project} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await until(() => document.querySelector('[data-testid="members-team-knowledge-line"]') !== null);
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

describe("Leden · wie het project ziet en de teamkennis (besluit C3, A5)", { timeout: 30_000 }, () => {
  it("noemt zonder teamkennis beide met een eigen naam en één regel, en biedt dezelfde knop als de groep Teamkennis, zonder beschrijving", async () => {
    await render(demo(), "p-werkplek");
    expect(textOf()).toContain(copy.ui2.project.visibility.label);
    expect(textOf()).toContain(copy.ui2.project.visibility.privateBody);
    await until(() => document.querySelector('[data-testid="members-add-team-knowledge"]') !== null);
    expect(document.querySelector('[data-testid="members-team-knowledge-line"]')?.textContent).toBe(copy.ui2.project.teamKnowledge.off);
    expect(document.querySelector('[data-testid="members-add-team-knowledge"]')?.textContent).toBe(copy.brain.shared.add);
    expect(textOf()).not.toMatch(/Delen als brein|Haal brein van je team op|gedeelde map/);
  });

  it("zegt met teamkennis dat het project ontvangt van en deelt met het team", async () => {
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="members-team-knowledge-line"]')?.textContent === copy.ui2.project.teamKnowledge.on("Offertes 2026"));
    expect(document.querySelector('[data-testid="members-add-team-knowledge"]')).toBeNull();
  });

  it("nodigt teamleden uit, niet toevoegen (W16)", async () => {
    await render(demo(), "p-werkplek");
    expect(textOf()).toContain(copy.ui2.project.members.add);
    expect(copy.ui2.project.members.add).toBe("Teamleden uitnodigen");
  });
});
