// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend, BrainList } from "~/backend/types";

import { forgetStorageSeen, markStorageSeen, storageSeen } from "./storage-seen";
import { useVisibleAttention } from "./visible";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const KEY = "storage:brains.json:restored";

afterEach(() => window.localStorage.clear());

function Probe() {
  // A poll without the brains' answer: no storage notice among the items.
  useVisibleAttention([], new Map());
  return null;
}

async function mount(list: () => Promise<BrainList>) {
  const demo = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const backend: Backend = { ...demo, brains: { ...demo.brains, list } };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <Probe />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  for (let round = 0; round < 10; round += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
  act(() => root.unmount());
}

describe("een melding over de eigen bestanden van de server, één keer (G82, G89)", () => {
  it("blijft weg na sluiten, zolang de server haar noemt", () => {
    markStorageSeen(KEY);
    forgetStorageSeen(new Set([KEY]));
    expect(storageSeen(KEY)).toBe(true);
  });

  it("komt terug na een latere start waarin hetzelfde gebeurt", async () => {
    markStorageSeen(KEY);
    // A start without trouble: the server lists nothing.
    await mount(async () => ({ brains: [], storage: [] }));
    expect(storageSeen(KEY)).toBe(false);
  });

  it("blijft gesloten als één vraag naar de breinen mislukt (juistheid M2)", async () => {
    markStorageSeen(KEY);
    await mount(async () => {
      throw new Error("time-out");
    });
    expect(storageSeen(KEY)).toBe(true);
  });
});
