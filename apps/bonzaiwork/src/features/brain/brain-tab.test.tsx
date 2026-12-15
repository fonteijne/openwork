// @vitest-environment happy-dom
import { SHARED_LAYER_MESSAGES } from "@bonzaiwork/policy";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { BackendError, type Backend } from "~/backend/types";
import { copy } from "~/copy";

import { BrainTab } from "./brain-tab";
import { jobReason } from "./use-add-shared";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
let ticker: ReturnType<typeof setInterval> | undefined;

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
const SSH = (name: string) => `git@gitlab.com:bonzai-demo/${name}.git`;
const textOf = () => document.body.textContent ?? "";
const alertText = () => [...document.querySelectorAll('[role="alert"]')].map((node) => node.textContent ?? "").join(" | ");

async function settle(ms = 300) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function until(check: () => boolean | Promise<boolean>, timeoutMs = 8000) {
  const start = Date.now();
  while (!(await check())) {
    if (Date.now() - start > timeoutMs) throw new Error(`until: timed out\n${check.toString()}\n${textOf().slice(0, 800)}`);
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
          <BrainTab project={project} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  // The tab is there once it knows whether the project has a shared layer.
  await until(() => document.querySelector('[data-testid="brain-state"], [data-testid="brain-add-shared"]') !== null || textOf().includes(copy.brain.locked));
}

function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent?.trim().startsWith(label)) ?? null;

/** The link, the way a person does: type, Enter, and wait for the check. */
async function giveLink(link: string) {
  const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
  if (!input) throw new Error("link field missing");
  type(input, link);
  act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
  await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null || alertText() !== "");
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  ticker = realInterval(() => vi.advanceTimersByTime(100), 1);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  if (ticker) realClear(ticker);
  vi.useRealTimers();
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

describe("waarom het ophalen mislukte", () => {
  it("is de zin van de server, ook bij geen verbinding of geen teambrein; alleen een afgezegd ophalen zegt de app zelf", () => {
    for (const problem of ["offline", "unreachable", "not_a_brain", "no_access"]) {
      expect(jobReason({ problem, error: "De zin van de server." })).toBe("De zin van de server.");
    }
    expect(jobReason({ problem: "cancelled", error: null })).toBe(copy.brain.shared.cancelled);
    expect(jobReason({ problem: "unknown", error: null })).toBe(copy.errors.generic);
  });
});

describe("Project · Brein, zonder gedeelde laag", { timeout: 30_000 }, () => {
  it("biedt de link en één knop, en niets van delen of synchroniseren", async () => {
    await render(demo(), "p-website");
    expect(textOf()).toContain(copy.brain.shared.title);
    expect(document.querySelector('[data-testid="brain-link-input"]')).not.toBeNull();
    expect(button(copy.brain.shared.add)?.disabled).toBe(true);
    expect(textOf()).not.toMatch(/Als brein synchroniseren|Delen als brein|Dit project delen|Synchronisatie uitzetten|Alleen lezen/);
  });

  it("voegt een gedeelde laag toe: de knop blijft één woord bezig, en daarna staat het overzicht er", async () => {
    const backend = demo();
    await render(backend, "p-website");
    await giveLink(SSH("website"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => button(copy.brain.fetching)?.disabled === true);
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(button(copy.brain.tab.updateNow)).not.toBeNull();
    expect((await backend.brains.list()).find((brain) => brain.projectId === "p-website")?.status.kind).toBe("project");
  });

  it("zegt bij een lege plek vooraf dat BonzaiWork de basis van een teambrein erin zet", async () => {
    await render(demo(), "p-website");
    await giveLink(SSH("leeg"));
    expect(textOf()).toContain(copy.newProject.team.empty);
  });

  it("zegt waarom het ophalen mislukte, uit de code van de server, en probeert de tweede keer opnieuw op te halen", async () => {
    const backend = demo();
    await render(backend, "p-website");
    await giveLink(SSH("geen-brein"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => alertText().includes("Op deze plek staat geen teambrein."));
    expect(alertText()).toContain(copy.brain.shared.failedHere(SHARED_LAYER_MESSAGES.notABrain));
    expect((await backend.brains.list()).some((brain) => brain.projectId === "p-website")).toBe(false);

    await giveLink(SSH("mislukt"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => alertText().includes(copy.brain.shared.failedHere(SHARED_LAYER_MESSAGES.fetchOffline)));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect((await backend.brains.list()).filter((brain) => brain.projectId === "p-website")).toHaveLength(1);
  });

  it("zegt dat het ophalen werd onderbroken, en gaat met een nieuwe poging verder", async () => {
    await render(demo(), "p-website");
    await giveLink(SSH("onderbroken"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => alertText().includes(copy.brain.shared.interrupted));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
  });

  it("neemt 'er is al een gedeelde laag' als gelukt: de lijst wordt vernieuwd en het overzicht staat er", async () => {
    const backend = demo();
    // De laag is er al (een tweede venster was eerder), terwijl dit scherm het nog niet wist.
    await render({ ...backend, brains: { ...backend.brains, addShared: async () => { throw new BackendError("already_shared", "Dit project heeft al een gedeelde laag.", 409); } } }, "p-website");
    await backend.brains.job((await backend.brains.addShared("p-website", SSH("website"))).jobId);
    await giveLink(SSH("website"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(alertText()).toBe("");
  });

  it("slot met de reden als de server geen breinen kent", async () => {
    const backend = demo();
    await render({ ...backend, capabilities: { ...backend.capabilities, brains: false } }, "p-website");
    expect(textOf()).toContain(copy.brain.locked);
    expect(document.querySelector('[data-testid="brain-link-input"]')).toBeNull();
  });
});

describe("Project · Brein, met een gedeelde laag", { timeout: 30_000 }, () => {
  it("ontvangt alleen: de toestand, Nu bijwerken, de geschiedenis van het team zonder terugzetten, geen map en geen delen", async () => {
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state"]')?.textContent?.includes(copy.brain.shared.from(["Ahmed Yilmaz", "Sanne de Vries"])) === true);
    expect(button(copy.brain.tab.updateNow)).not.toBeNull();
    expect(textOf()).toContain("Kortingsbeleid bijgewerkt");
    expect(textOf()).not.toMatch(/Wijzigingen delen|Terugzetten|Zet deze notitie terug|Draai deze beurt terug|zelf aangepast/);
    // Het technische blok is dicht; daarin: de link en het weghalen, nooit de map van de kloon.
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    await settle(300);
    expect(textOf()).toContain("git@gitlab.com:bonzai-demo/offertes.git");
    expect(textOf()).toContain(copy.brain.shared.remove);
    expect(textOf()).not.toContain(".bonzaiwork");
    expect(textOf()).not.toMatch(/Synchronisatie uitzetten|Delen\b.*Na elke beurt|Na elke beurt|Met de knop|Als voorstel/);
  });

  it("haalt de gedeelde laag weg na een bevestiging; het project blijft en de link om er een toe te voegen komt terug", async () => {
    const backend = demo();
    await render(backend, "p-offertes");
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    await settle(300);
    act(() => button(copy.brain.shared.remove)?.click());
    await settle(400);
    expect(textOf()).toContain(copy.brain.shared.removeBody);
    const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].filter((entry) => entry.textContent?.trim() === copy.brain.shared.remove).at(-1);
    act(() => confirm?.click());
    await until(() => document.querySelector('[data-testid="brain-add-shared"]') !== null);
    expect((await backend.brains.list()).some((brain) => brain.projectId === "p-offertes")).toBe(false);
    expect((await backend.projects.list()).some((project) => project.id === "p-offertes")).toBe(true);
  });

  it("probeert een laag die stopte opnieuw met Opnieuw proberen, dat bijwerkt in plaats van deelt", async () => {
    window.history.replaceState({}, "", "/?brein=fout");
    const backend = demo();
    await render(backend, "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
    expect(textOf()).toContain("De server van dit brein meldt zich anders dan eerst.");
    act(() => button(copy.brain.retry)?.click());
    await until(() => document.querySelector('[data-testid="brain-error"]') === null);
    expect((await backend.brains.list()).find((brain) => brain.projectId === "p-offertes")?.status.state).toBe("synced");
  });

  it("vraagt om niets te vertrouwen: de laag van het team staat er gewoon, zonder kaart Toestaan", async () => {
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(document.querySelector('[data-testid="brain-trust"]')).toBeNull();
    expect(document.querySelector('[data-testid="brain-state"]')?.getAttribute("data-state")).toBe("synced");
    expect(textOf()).not.toContain("Toestaan");
    expect(textOf()).not.toContain("Nu niet");
  });

  it("een zojuist toegevoegde laag begint bijgewerkt, ook met inhoud, en vraagt niets", async () => {
    const backend = demo();
    const { jobId } = await backend.brains.addShared("p-website", SSH("website"));
    await backend.brains.job(jobId);
    await render(backend, "p-website");
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(document.querySelector('[data-testid="brain-state"]')?.getAttribute("data-state")).toBe("synced");
    expect(document.querySelector('[data-testid="brain-trust"]')).toBeNull();
    expect(textOf()).not.toContain("Toestaan");
  });
});

describe("Project · Brein van Mijn agent", { timeout: 30_000 }, () => {
  it("houdt zijn eigen overzicht: zijn map, en geen gedeelde laag weghalen of toevoegen", async () => {
    await render(demo(), "p-mijn-brein");
    expect(document.querySelector('[data-testid="brain-state"]')).not.toBeNull();
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    await settle(300);
    expect(textOf()).toContain("/Users/demo/BonzaiWork/Mijn agent");
    expect(textOf()).not.toContain(copy.brain.shared.remove);
    expect(textOf()).not.toContain(copy.brain.shared.add);
  });

  it("toont een conflict met de keuzes die alleen Mijn agent heeft", async () => {
    window.history.replaceState({}, "", "/?brein=conflict");
    await render(demo(), "p-mijn-brein");
    await until(() => document.querySelector('[data-testid="brain-conflict"]') !== null);
    expect(textOf()).toContain(copy.brain.mergeWithAi);
    expect(textOf()).toContain(copy.brain.keepMineApart);
  });
});
