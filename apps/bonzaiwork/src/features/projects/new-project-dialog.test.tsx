// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend } from "~/backend/types";
import { copy } from "~/copy";

import { NewProjectDialog } from "./new-project-dialog";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const demo = () => createDemoBackend({ empty: false, keyMode: "user", engineV2: false, noPreferred: false });

async function settle(ms = 600) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function render(backend: Backend) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <NewProjectDialog open onOpenChange={() => undefined} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle();
}

/** Types into a React-controlled input the way a person does. */
function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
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
  document.body.innerHTML = "";
});

describe("Nieuw project", () => {
  it("keeps Project aanmaken off until there is a name, then creates with client and visibility", async () => {
    const backend = demo();
    await render(backend);
    const create = document.querySelector<HTMLButtonElement>('[data-testid="project-create"]');
    expect(document.body.textContent).toContain(copy.ui2.global.newProject.title);
    expect(create?.disabled).toBe(true);

    const name = document.querySelector<HTMLInputElement>('[data-testid="project-name"]');
    const client = document.querySelector<HTMLInputElement>('[data-testid="project-client"]');
    if (!name || !client || !create) throw new Error("dialog fields missing");
    type(name, "Nieuwe huisstijl");
    type(client, "Bakkerij Van Dijk");
    const team = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.ui2.global.newProject.team));
    act(() => team?.click());
    expect(document.body.textContent).toContain(copy.ui2.global.newProject.teamTitle);
    expect(create.disabled).toBe(false);

    act(() => create.click());
    await settle(900);
    const made = (await backend.projects.list()).find((project) => project.name === "Nieuwe huisstijl");
    expect(made?.client).toBe("Bakkerij Van Dijk");
    expect(made?.visibility).toBe("team");
  });

  it("locks Delen met team with the reason where the server cannot share (P4)", async () => {
    const backend = demo();
    await render({ ...backend, capabilities: { ...backend.capabilities, sharing: false } });
    const team = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.ui2.global.newProject.team));
    expect(team?.hasAttribute("data-disabled")).toBe(true);
    expect(document.body.textContent).toContain(copy.ui2.global.newProject.teamLocked);
    expect(document.body.textContent).toContain(copy.ui2.global.newProject.privateTitle);
  });

  it("maakt het project met Enter in het keyveld, en maar één keer bij een tweede Enter", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    await render(backend);
    const name = document.querySelector<HTMLInputElement>('[data-testid="project-name"]');
    const key = document.querySelector<HTMLInputElement>(`input[placeholder="${copy.newProject.keyPlaceholder}"]`);
    if (!name || !key) throw new Error("dialog fields missing");
    type(name, "Enter-project");
    type(key, "sk-demo-enter-1234");
    const enter = () => act(() => void key.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    enter();
    enter();
    await settle(900);
    expect((await backend.projects.list()).filter((project) => project.name === "Enter-project")).toHaveLength(1);
  });

  it("maakt niets met Enter in het keyveld op een alleen-lezen apparaat", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    await render({ ...backend, status: async () => ({ ...(await backend.status()), readOnly: true }) });
    const name = document.querySelector<HTMLInputElement>('[data-testid="project-name"]');
    const key = document.querySelector<HTMLInputElement>(`input[placeholder="${copy.newProject.keyPlaceholder}"]`);
    if (!name || !key) throw new Error("dialog fields missing");
    type(name, "Alleen-lezen");
    type(key, "sk-demo-enter-1234");
    expect(document.querySelector<HTMLButtonElement>('[data-testid="project-create"]')?.disabled).toBe(true);
    act(() => void key.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    await settle(900);
    expect((await backend.projects.list()).filter((project) => project.name === "Alleen-lezen")).toEqual([]);
  });
});
