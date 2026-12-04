// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend } from "~/backend/types";
import { copy } from "~/copy";

import { TasksPage } from "./tasks-page";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });

async function render(backend: Backend) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <TasksPage />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  // Let the queries settle.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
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
});

describe("Taken", () => {
  it("toont de taken per emmer als de agent aan staat", async () => {
    await render(demo());
    expect(host.querySelector('[data-testid="tasks-bucket-late"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="task-row"]').length).toBeGreaterThan(0);
    expect(host.querySelector('[data-testid="tasks-add"]')).not.toBeNull();
    // One filled primary: "Taak toevoegen" (P7); the cards below use ring buttons.
    expect(host.querySelectorAll("button.bg-primary:not(:disabled)").length).toBe(1);
  });

  it("zet de focus na afvinken op de volgende taak (S5)", async () => {
    await render(demo());
    const boxes = () => [...host.querySelectorAll<HTMLElement>('[data-testid="task-row"] [role="checkbox"]')];
    const before = boxes().length;
    const second = boxes()[1]?.getAttribute("aria-label");
    expect(second).toBeTruthy();
    boxes()[0]?.focus();
    await act(async () => {
      boxes()[0]?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(boxes().length).toBe(before - 1);
    expect(document.activeElement?.getAttribute("aria-label")).toBe(second);
  });

  it("toont de to-do's uit Slack op Taken, en zet een afgevinkte weer open vanuit Klaar vandaag", async () => {
    const backend = demo();
    const slackDone = vi.spyOn(backend.today, "setSlackTodoDone");
    const brainDone = vi.spyOn(backend.today, "setDone");
    await render(backend);
    const slackRows = () => host.querySelectorAll('[data-testid="today-slack-todo"]');
    expect(host.querySelector('[data-testid="tasks-slack-todos"]')).not.toBeNull();
    const before = slackRows().length;
    expect(before).toBeGreaterThan(0);
    const text = slackRows()[0]?.querySelector("[title]")?.getAttribute("title") ?? "";
    await act(async () => {
      slackRows()[0]?.querySelector<HTMLElement>('[role="checkbox"]')?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(slackRows().length).toBe(before - 1);
    const id = slackDone.mock.calls[0]?.[0];
    expect(slackDone).toHaveBeenCalledWith(id, true);
    await act(async () => {
      host.querySelector<HTMLElement>('[data-testid="tasks-done"]')?.click();
    });
    const reopen = host.querySelector<HTMLElement>(`[aria-label="${copy.ui2.home.tasks.reopen(text)}"]`);
    expect(reopen).not.toBeNull();
    await act(async () => {
      reopen?.click();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    // A Slack To-do opens again in Slack, not as a brain task.
    expect(slackDone).toHaveBeenLastCalledWith(id, false);
    expect(brainDone).not.toHaveBeenCalled();
    expect(slackRows().length).toBe(before);
  });

  it("is zichtbaar op slot zonder agent op de server, met de reden (P4)", async () => {
    const backend = demo();
    await render({ ...backend, capabilities: { ...backend.capabilities, today: false } });
    const locked = host.querySelector('[data-testid="tasks-locked"]');
    expect(locked?.textContent).toContain(copy.ui2.home.tasks.lockedTitle);
    expect(locked?.textContent).toContain(copy.ui2.home.tasks.lockedReason);
    // "Taak toevoegen" keeps its place, locked, with the reason for screen readers.
    const add = host.querySelector<HTMLButtonElement>('[data-testid="tasks-add"]');
    expect(add?.disabled).toBe(true);
    expect(add?.getAttribute("aria-describedby")).toBeTruthy();
    expect(host.textContent).toContain(copy.ui2.home.tasks.addLocked);
  });

  it("zegt waar je de agent aanzet als hij uit staat", async () => {
    const backend = demo();
    const view = await backend.today.view();
    vi.spyOn(backend.today, "view").mockResolvedValue({ ...view, enabled: false, upcoming: [], start: null });
    await render(backend);
    expect(host.textContent).toContain(copy.ui2.home.tasks.offTitle);
    const button = host.querySelector<HTMLButtonElement>('[data-testid="tasks-agent-settings"]');
    act(() => button?.click());
    expect(window.location.hash).toBe("#/instellingen/agent");
    expect(host.querySelector('[data-testid="tasks-add"]')).toBeNull();
  });
});
