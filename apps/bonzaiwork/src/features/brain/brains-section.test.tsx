// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { copy } from "~/copy";

import { BrainsAppSection } from "./brains-section";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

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

describe("Instellingen › Mijn agent, naam en e-mail", () => {
  it("zegt bij een lege naam wat er nodig is, ook voordat er iets getypt is (slotronde, review-1 rij 5)", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    vi.spyOn(backend.brains, "author").mockResolvedValue({ author: null });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <BackendProvider backend={backend}>
            <BrainsAppSection />
          </BackendProvider>
        </QueryClientProvider>,
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(host.textContent).toContain(copy.brain.authorTitle);
    expect(host.textContent).toContain(copy.share.authorNameMissing);
  });

  it("toont het pad van je agent niet (slotronde, review-2 rij 2)", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <BackendProvider backend={backend}>
            <BrainsAppSection />
          </BackendProvider>
        </QueryClientProvider>,
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(host.textContent).toContain(copy.brain.personalTitle);
    expect(host.textContent).not.toContain("/Users/");
  });
});
