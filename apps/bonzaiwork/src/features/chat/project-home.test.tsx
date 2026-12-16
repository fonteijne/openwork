// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Project } from "~/backend/types";

import { methodName } from "../brain/harness-model";
import { ProjectRuntimeProvider } from "../project/runtime";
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

/** The labels of the buttons under the input that put a command in it. */
async function commandButtons(projectId: string): Promise<string[]> {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const project = (await backend.projects.list()).find((entry: Project) => entry.id === projectId);
  if (!project) throw new Error("geen project");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <ProjectRuntimeProvider projectId={projectId}>
            <ProjectHome project={project} band={null} tabs={null} />
          </ProjectRuntimeProvider>
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle(800);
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
