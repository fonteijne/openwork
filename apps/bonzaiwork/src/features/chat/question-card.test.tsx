// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { QuestionRequest } from "~/backend/types";
import { copy } from "~/copy";

import { QuestionCard } from "./interaction-cards";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

const request: QuestionRequest = {
  id: "q1",
  chatId: "c1",
  fields: [{ key: "k", title: "Keuze", description: "Wat deel je?", multiple: false, custom: false, options: [{ value: "a", label: "Alles", description: "" }] }],
};

describe("de vraagkaart (G1)", () => {
  it("heet 'Stoppen' en stopt de beurt: dat is wat de engine doet, niet 'de agent beslist zelf'", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    const rejectQuestion = vi.fn(async () => undefined);
    const live = { ...backend, interactions: { ...backend.interactions, rejectQuestion } };
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <BackendProvider backend={live}>
          <QuestionCard projectId="p-offertes" request={request} />
        </BackendProvider>,
      );
    });
    const stop = [...host.querySelectorAll("button")].find((entry) => entry.textContent?.startsWith(copy.question.skip));
    expect(copy.question.skip).toBe("Stoppen");
    expect(stop).toBeDefined();
    expect(host.textContent).not.toContain("Overslaan");
    await act(async () => {
      stop?.click();
    });
    expect(rejectQuestion).toHaveBeenCalledWith("p-offertes", "c1", "q1");
    act(() => root.unmount());
    host.remove();
  });
});
