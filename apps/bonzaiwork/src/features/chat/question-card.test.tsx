// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { QuestionRequest } from "~/backend/types";
import { copy } from "~/copy";

import { readDeclined } from "../brain/share-declined";
import { SHARE_QUESTION_HEADER } from "../brain/share-model";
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

  const shareRequest: QuestionRequest = {
    id: "q-delen",
    chatId: "c-delen",
    fields: [{ key: "delen", title: SHARE_QUESTION_HEADER, description: "Wat gaat er naar het team van dit project?", multiple: true, custom: true, options: [{ value: "a", label: "Offerte", description: "" }] }],
  };

  async function mountShare() {
    const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
    const rejectQuestion = vi.fn(async () => undefined);
    const live = { ...backend, interactions: { ...backend.interactions, rejectQuestion } };
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <BackendProvider backend={live}>
          <QuestionCard projectId="p-offertes" request={shareRequest} autoFocus />
        </BackendProvider>,
      );
    });
    return { host, root, rejectQuestion };
  }

  it("heet bij /delen 'Niet delen', en de chat houdt vast dat er niets naar het team ging (A43)", async () => {
    const { host, root, rejectQuestion } = await mountShare();
    const decline = [...host.querySelectorAll("button")].find((entry) => entry.textContent?.startsWith(copy.question.skipShare));
    expect(decline).toBeDefined();
    await act(async () => {
      decline?.click();
    });
    expect(rejectQuestion).toHaveBeenCalledWith("p-offertes", "c-delen", "q-delen");
    expect(readDeclined("p-offertes", "c-delen").map((entry) => entry.id)).toEqual(["q-delen"]);
    expect(copy.share.declined("")).toBe("Niet gedeeld. Er is niets naar het team gegaan.");
    act(() => root.unmount());
    host.remove();
  });

  it("sluit de vraag van /delen met esc, ook als de kaart zelf focus kreeg en vanuit het eigen antwoord (A51)", async () => {
    const { host, root, rejectQuestion } = await mountShare();
    const card = host.querySelector<HTMLElement>('[data-testid="question-card"]');
    await act(async () => {
      card?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(rejectQuestion).toHaveBeenCalledTimes(1);
    const own = host.querySelector<HTMLInputElement>("input[placeholder]");
    expect(own?.getAttribute("aria-label")).toContain(copy.question.other);
    await act(async () => {
      own?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(rejectQuestion).toHaveBeenCalledTimes(2);
    act(() => root.unmount());
    host.remove();
  });
});
