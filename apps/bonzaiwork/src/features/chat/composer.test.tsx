// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { keys } from "~/backend/queries";
import type { Backend, ComposerEntry, Project } from "~/backend/types";
import { copy } from "~/copy";

import { Composer, type ComposerSubmit } from "./composer";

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

async function until(check: () => boolean, ms = 3000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("timed out");
    await settle(50);
  }
}

async function mount(projectId: string, onSubmit: (input: ComposerSubmit) => Promise<boolean>, teamKnowledge = true) {
  const backend: Backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false, teamKnowledge });
  const project = (await backend.projects.list()).find((entry: Project) => entry.id === projectId);
  if (!project) throw new Error("geen project");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (!teamKnowledge) client.setQueryData<ComposerEntry[]>(keys.entries(projectId), [
    { kind: "command", name: "delen", description: null },
    { kind: "command", name: "share", description: null },
    { kind: "skill", name: "cached-team-method", description: null },
  ]);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <Composer project={project} chatId="c-test" running={false} model={{ id: "gpt-6-luna", effort: null }} onSubmit={onSubmit} onStop={() => undefined} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  // The brains list tells whether the project has team knowledge.
  await settle(500);
}

/** Types into the field the way a person does, so React sees the change. */
function type(value: string) {
  const field = host.querySelector<HTMLTextAreaElement>('[data-testid="composer-input"]');
  if (!field) throw new Error("geen invoerveld");
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  act(() => {
    setter?.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  return field;
}

const option = (name: string) => document.querySelector<HTMLElement>(`[role="option"][data-command="${name}"]`) ?? undefined;

describe("/delen in het invoerveld", () => {
  it("toont /delen zonder teamkennis met een slot en de reden, en leidt naar de plek om die toe te voegen (A40)", async () => {
    const onSubmit = vi.fn(async () => true);
    await mount("p-werkplek", onSubmit);
    type("/del");
    await until(() => option("delen") !== undefined);
    const entry = option("delen");
    expect(entry?.querySelector('[data-locked="true"]')).not.toBeNull();
    expect(entry?.textContent).toContain(copy.chat.composer.shareLocked);
    act(() => entry?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    await settle(100);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(window.location.hash).toContain("p-werkplek");
  });

  it("biedt /delen op Mijn agent niet aan: die deelt met niemand (laatste ronde, review-2 rij 2)", async () => {
    await mount("p-mijn-brein", vi.fn(async () => true));
    type("/");
    await until(() => option("capture") !== undefined);
    expect(option("delen")).toBeUndefined();
    expect(option("share")).toBeUndefined();
  });

  it("keeps personal methods but cannot send a share alias or reuse the old team catalog", async () => {
    const onSubmit = vi.fn(async () => true);
    await mount("p-offertes", onSubmit, false);
    type("/");
    await until(() => option("capture") !== undefined);
    expect(option("delen")).toBeUndefined();
    expect(option("share")).toBeUndefined();
    expect(option("cached-team-method")).toBeUndefined();
    const enter = (field: HTMLTextAreaElement) => act(() => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    enter(type("/delen"));
    enter(type("/share selected notes"));
    expect(onSubmit).not.toHaveBeenCalled();
    enter(type("Write a note"));
    expect(onSubmit).toHaveBeenCalledWith({ text: "Write a note", attachments: [], command: null, skills: [] });
  });

  it("verstuurt /delen met één keer kiezen, zonder tweede Enter (A51)", async () => {
    const onSubmit = vi.fn(async () => true);
    await mount("p-offertes", onSubmit);
    type("/del");
    await until(() => option("delen") !== undefined);
    expect(option("delen")?.querySelector('[data-locked="true"]')).toBeNull();
    act(() => option("delen")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    await until(() => onSubmit.mock.calls.length > 0);
    expect(onSubmit).toHaveBeenCalledWith({ text: "", attachments: [], command: "delen", skills: [] });
  });
});
