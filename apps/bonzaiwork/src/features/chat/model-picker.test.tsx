// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Model, ModelChoice } from "~/backend/types";
import { STARRED_MODELS_KEY } from "~/lib/storage";

import { ModelPicker } from "./model-picker";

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

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** The picker on the demo's models, holding its own value like the composer does; every change is written down. */
async function mount(start: ModelChoice | null, options: { partialAuto?: boolean } = {}) {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false, ...options });
  const models: Model[] = (await backend.status()).models;
  const changes: ModelChoice[] = [];
  function Harness() {
    const [value, setValue] = useState(start);
    return (
      <ModelPicker
        models={models}
        value={value}
        onChange={(choice) => {
          changes.push(choice);
          setValue(choice);
        }}
      />
    );
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <Harness />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle(400);
  return { changes };
}

const pill = () => document.querySelector<HTMLButtonElement>('[data-testid="composer-model"]');
const popup = () => document.querySelector<HTMLElement>('[data-testid="model-picker"]');
/** The head of the picker, which opens the list ("Models →"). */
const head = () => popup()?.querySelector<HTMLButtonElement>("button") ?? null;
const buttonNamed = (text: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent?.trim() === text || button.getAttribute("aria-label") === text);

async function click(element: HTMLElement | null | undefined) {
  if (!element) throw new Error("not found");
  await act(async () => element.click());
  await settle();
}

describe("the model picker (V3-8)", () => {
  it("opens on Auto's slider; a model chosen in the list takes over with its effort dial, starting at Medium", async () => {
    const { changes } = await mount({ id: "bonzai-executor", effort: null });
    expect(pill()?.getAttribute("aria-label")).toBe("Model: Auto · Executor");
    await click(pill());
    expect(popup()?.textContent).toContain("Faster");
    expect(popup()?.textContent).toContain("Smarter");
    await click(head());
    // The stars start from the build's preferred models, in the status.
    await settle(300);
    // The build's preferred models are starred until the person changes that; they come first.
    const labels = [...(popup()?.querySelectorAll("li[aria-hidden='true']") ?? [])].map((entry) => entry.textContent).filter(Boolean);
    expect(labels).toEqual(["Starred", "All models"]);
    expect(popup()?.textContent).not.toContain("Auto · Analyst");
    await click(buttonNamed("Claude Sonnet 5.5"));
    expect(changes.at(-1)).toEqual({ id: "claude-sonnet-5-5", effort: "medium" });
    expect(pill()?.getAttribute("aria-label")).toBe("Model: Claude Sonnet 5.5 · Medium");
    // The dial's ends are the model's first and last level.
    expect(popup()?.querySelector('[aria-label="Effort level"]')).not.toBeNull();
    expect(popup()?.textContent).toContain("Off");
    expect(popup()?.textContent).toContain("Max");
    expect(popup()?.textContent).toContain("Balances speed and care.");
  });

  it("shows a line instead of the dial for a model without levels", async () => {
    await mount({ id: "mistral-large-3", effort: null });
    await click(pill());
    expect(popup()?.textContent).toContain("This model has no effort levels to choose from.");
    expect(popup()?.querySelector('[role="slider"]')).toBeNull();
  });

  it("greys Auto out and names the missing models when the key lacks some of the four", async () => {
    const { changes } = await mount({ id: "gpt-6-luna", effort: "high" }, { partialAuto: true });
    await click(pill());
    await click(head());
    // The stars start from the build's preferred models, in the status.
    await settle(300);
    const auto = popup()?.querySelector<HTMLButtonElement>('[data-testid="model-picker-auto"]');
    expect(auto?.getAttribute("aria-disabled")).toBe("true");
    expect(auto?.textContent).toContain("Your Bonzai Key doesn't offer Auto · Analyst and Auto · Architect.");
    await click(auto);
    expect(changes).toEqual([]);
  });

  it("stars on this device, for every project: a starred model moves up", async () => {
    await mount({ id: "bonzai-executor", effort: null });
    await click(pill());
    await click(head());
    // The stars start from the build's preferred models, in the status.
    await settle(300);
    await click(buttonNamed("Star Mistral Large 3"));
    expect(JSON.parse(localStorage.getItem(STARRED_MODELS_KEY) ?? "[]")).toContain("mistral-large-3");
    const names = [...(popup()?.querySelectorAll("li button[aria-pressed]") ?? [])].map((button) => button.textContent?.trim()).filter((name) => name && name !== "Auto");
    expect(names.indexOf("Mistral Large 3")).toBeLessThan(names.indexOf("Claude Sonnet 5.5"));
    expect(buttonNamed("Remove the star from Mistral Large 3")).toBeDefined();
  });
});
