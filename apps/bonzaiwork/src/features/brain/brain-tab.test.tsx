// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { BackendError, type Backend } from "~/backend/types";
import { copy } from "~/copy";
import { problemCopy } from "~/copy/problems";

import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";

import { HOST_CHECK_WAIT_MS } from "./host-key";
import { BrainTab } from "./brain-tab";
import { fetchProblem } from "./use-add-shared";

vi.mock("~/components/ui/toast", async (importOriginal) => ({ ...(await importOriginal<typeof import("~/components/ui/toast")>()), toast: vi.fn() }));
vi.mock("~/components/ui/failure", async (importOriginal) => ({ ...(await importOriginal<typeof import("~/components/ui/failure")>()), reportFailure: vi.fn() }));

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
  it("is een eigen zin per code; de zin van de server gaat alleen mee voor achter Technische details (B1.3)", () => {
    const sentences = copy.brain.shared.problems.sentences;
    for (const problem of ["offline", "unreachable", "not_a_brain", "no_access"] as const) {
      expect(fetchProblem({ problem, error: "De zin van de server." })).toEqual({ sentence: sentences[problem], detail: "De zin van de server.", code: problem });
    }
    expect(fetchProblem({ problem: "cancelled", error: null })).toEqual({ sentence: sentences.cancelled, detail: null, code: "cancelled" });
    expect(fetchProblem({ problem: "iets_nieuws", error: null }).sentence).toBe(copy.brain.shared.problems.general);
    // One verb for adding the team knowledge, in Nieuw project and in the settings (review-1 rij 2).
    expect(sentences.interrupted).toContain("Adding");
    expect(copy.brain.shared.problems.general).toContain("add");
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

  it("voegt teamkennis toe: de knop blijft één woord bezig, en daarna staat het overzicht er", async () => {
    const backend = demo();
    await render(backend, "p-website");
    await giveLink(SSH("website"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => button(copy.brain.shared.adding)?.disabled === true);
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(button(copy.brain.tab.updateNow)).not.toBeNull();
    expect((await backend.brains.list()).brains.find((brain) => brain.projectId === "p-website")?.status.kind).toBe("shared");
  });

  it("zegt bij een lege plek vooraf dat BonzaiWork de teamkennis inricht, en noemt de handeling inrichten (A4)", async () => {
    await render(demo(), "p-website");
    await giveLink(SSH("leeg"));
    expect(textOf()).toContain(copy.newProject.team.empty);
    expect(button(copy.brain.shared.setUp)?.disabled).toBe(false);
    act(() => button(copy.brain.shared.setUp)?.click());
    await until(() => button(copy.brain.shared.settingUp)?.disabled === true);
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
  });

  it("zegt naast de uitgezette knop waarom die uit staat (A7)", async () => {
    await render(demo(), "p-website");
    const wait = () => document.querySelector('[data-testid="brain-add-shared-wait"]')?.textContent ?? null;
    expect(wait()).toBe(copy.brain.linkWaits.empty);
    const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
    if (!input) throw new Error("link field missing");
    type(input, "dit is geen link");
    await settle(50);
    expect(wait()).toBe(copy.brain.linkWaits.untested);
    await giveLink("dit is geen link");
    expect(wait()).toBe(copy.brain.linkWaits.failed);
    // Geen git-woorden: de zin voor iets wat geen link is (B2).
    expect(alertText()).toBe(problemCopy.link.sentences.link);
    expect(alertText()).not.toMatch(/repo|git@/);
  });

  it("toont geen toegang en een vergrendelde toegang als slot in neutrale inkt, niet als rode fout (A11)", async () => {
    for (const link of ["https://gitlab.com/team/geen-toegang", "https://gitlab.com/team/vergrendeld"]) {
      act(() => root.unmount());
      root = createRoot(host);
      await render(demo(), "p-website");
      const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
      if (!input) throw new Error("link field missing");
      type(input, link);
      act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
      await until(() => document.querySelector('[data-testid="brain-link-blocked"]') !== null);
      expect(alertText()).toBe("");
      expect(input.getAttribute("aria-invalid")).toBeNull();
      expect(textOf()).toMatch(/administrator/);
      expect(textOf()).not.toMatch(/SSH|ssh-add|sleutelhanger/);
    }
  });

  it("vraagt bij een onbekende server in één zin of je hem vertrouwt; de code staat achter Technische details (A12)", async () => {
    await render(demo(), "p-website");
    const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
    if (!input) throw new Error("link field missing");
    type(input, "https://git.voorbeeld.nl/team/kennis");
    act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    await until(() => document.querySelector('[data-testid="brain-host"]') !== null);
    expect(textOf()).toContain(copy.brain.host("git.voorbeeld.nl"));
    expect(textOf()).not.toContain("SHA256");
    expect(document.querySelector('[data-testid="brain-add-shared-wait"]')?.textContent).toBe(copy.brain.linkWaits.host);
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-host-details"]')?.click());
    await settle(300);
    expect(textOf()).toContain("SHA256");
    act(() => button(copy.brain.hostConfirm)?.click());
    await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null);
  });

  it("zegt na host_known en een nieuwe test dat de server zich met een andere code meldt, zonder te bevestigen (G96)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "trustHost").mockRejectedValue(new BackendError("host_known", copy.errors.server.refused(409), 409));
    const check = vi.spyOn(backend.brains, "checkRemote");
    check.mockResolvedValueOnce({ ok: false, sshUrl: null, name: "kennis", problem: "host_unknown", message: "", host: { name: "git.voorbeeld.nl", fingerprints: ["256 SHA256:x (ED25519)"] } });
    check.mockResolvedValueOnce({ ok: false, sshUrl: null, name: "kennis", problem: "host_changed", message: "", host: null });
    await render(backend, "p-website");
    const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
    if (!input) throw new Error("link field missing");
    type(input, "https://git.voorbeeld.nl/team/kennis");
    act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    await until(() => document.querySelector('[data-testid="brain-host"]') !== null);
    act(() => button(copy.brain.hostConfirm)?.click());
    // A lock with who solves it, not a failure (C5, P4); the button says what comes first.
    await until(() => document.querySelector('[data-testid="brain-link-blocked"]')?.textContent === problemCopy.link.sentences.host_changed);
    expect(alertText()).toBe("");
    expect(document.querySelector('[data-testid="brain-add-shared-wait"]')?.textContent).toBe(copy.brain.linkWaits.changed);
    expect(document.querySelector('[data-testid="brain-host"]')).toBeNull();
  });

  it("gaat na host_known verder als de verbinding goed is (G96)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "trustHost").mockRejectedValue(new BackendError("host_known", copy.errors.server.refused(409), 409));
    const check = vi.spyOn(backend.brains, "checkRemote");
    check.mockResolvedValueOnce({ ok: false, sshUrl: null, name: "kennis", problem: "host_unknown", message: "", host: { name: "git.voorbeeld.nl", fingerprints: ["256 SHA256:x (ED25519)"] } });
    check.mockResolvedValueOnce({ ok: true, sshUrl: "git@git.voorbeeld.nl:team/kennis.git", name: "kennis", empty: false });
    await render(backend, "p-website");
    const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
    if (!input) throw new Error("link field missing");
    type(input, "https://git.voorbeeld.nl/team/kennis");
    act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    await until(() => document.querySelector('[data-testid="brain-host"]') !== null);
    act(() => button(copy.brain.hostConfirm)?.click());
    await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null);
    expect(alertText()).toBe("");
  });

  it("zegt waarom het ophalen mislukte, uit de code van de server, en probeert de tweede keer opnieuw op te halen", async () => {
    const backend = demo();
    await render(backend, "p-website");
    await giveLink(SSH("geen-brein"));
    act(() => button(copy.brain.shared.add)?.click());
    // Bij deze oorzaak is de volgende stap een andere link (A3).
    await until(() => alertText() === copy.brain.shared.problems.sentences.not_a_brain);
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-website")).toBe(false);
    // De verbinding werkte bij de test, niet bij het ophalen: "Verbinding werkt" staat er niet meer boven (A2).
    expect(document.querySelector('[data-testid="brain-link-ok"]')).toBeNull();
    // The same link can be tested again from here (K6).
    act(() => button(copy.brain.retest)?.click());
    await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null);

    await giveLink(SSH("mislukt"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => alertText() === copy.brain.shared.problems.sentences.offline);
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect((await backend.brains.list()).brains.filter((brain) => brain.projectId === "p-website")).toHaveLength(1);
  });

  it("zegt dat het ophalen werd onderbroken, en gaat met een nieuwe poging verder", async () => {
    await render(demo(), "p-website");
    await giveLink(SSH("onderbroken"));
    act(() => button(copy.brain.shared.add)?.click());
    await until(() => alertText().includes(copy.brain.shared.problems.sentences.interrupted));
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
  it("ontvangt alleen: de toestand, Nu bijwerken, de geschiedenis van het team, geen map en geen delen", async () => {
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state"]')?.textContent?.includes(copy.brain.shared.from(["Een collega", "De boekhouder"])) === true);
    expect(button(copy.brain.tab.updateNow)).not.toBeNull();
    await until(() => textOf().includes("Kortingsbeleid bijgewerkt"));
    expect(textOf()).not.toMatch(/Wijzigingen delen|Draai deze beurt terug|zelf aangepast/);
    // Het technische blok is dicht; daarin: de link zoals je hem plakt en het weghalen, nooit de map van de kloon of een branch (A21).
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    await settle(300);
    expect(textOf()).toContain("https://gitlab.com/bonzai-demo/offertes");
    expect(textOf()).not.toContain("git@");
    expect(textOf()).not.toMatch(/Branch|\bmain\b/);
    expect(button(copy.brain.shared.removeAction)).not.toBeNull();
    expect(textOf()).not.toContain(".bonzaiwork");
    expect(textOf()).not.toMatch(/Synchronisatie uitzetten|Delen\b.*Na elke beurt|Na elke beurt|Met de knop|Als voorstel/);
  });

  it("haalt de gedeelde laag weg na een bevestiging; het project blijft en de link om er een toe te voegen komt terug", async () => {
    const backend = demo();
    await render(backend, "p-offertes");
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    await settle(300);
    act(() => button(copy.brain.shared.removeAction)?.click());
    await settle(400);
    // The confirmation asks, naming the project (review-2 rij 31).
    expect(textOf()).toContain(copy.brain.shared.removeTitle("Offertes 2026"));
    expect(textOf()).toContain(copy.brain.shared.removeBody);
    const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].filter((entry) => entry.textContent?.trim() === copy.brain.shared.remove).at(-1);
    act(() => confirm?.click());
    await until(() => document.querySelector('[data-testid="brain-add-shared"]') !== null);
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === "p-offertes")).toBe(false);
    expect((await backend.projects.list()).some((project) => project.id === "p-offertes")).toBe(true);
  });

  it("biedt bij een server die zich anders meldt geen Opnieuw proberen: dat lost niets op; de zin zegt wie beslist (A24)", async () => {
    window.history.replaceState({}, "", "/?brein=fout");
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const backend = demo();
    await render(backend, "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
    // The server could not check the keys (`errorData` stays null): after a while the sentence without codes (G96).
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).toContain(copy.brain.hostChanged.checking);
    await act(async () => {
      vi.advanceTimersByTime(HOST_CHECK_WAIT_MS);
    });
    vi.useRealTimers();
    await until(() => document.querySelector('[data-testid="brain-error"]')?.textContent?.includes(problemCopy.status.sentences.host_changed) ?? false);
    // De zin van de server alleen achter Technische details (B1.3).
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).not.toContain("Synchroniseren");
    expect(button(copy.brain.retry)).toBeNull();
  });

  it("probeert een laag die op een andere fout stopte opnieuw met Opnieuw proberen, dat bijwerkt in plaats van deelt", async () => {
    const backend = demo();
    const list: Backend["brains"]["list"] = async () => ({
      storage: [],
      brains: (await backend.brains.list()).brains.map((brain) => (brain.projectId === "p-offertes" && !retried ? { ...brain, status: { ...brain.status, state: "error", errorCode: "unreachable", error: "x" } } : brain)),
    });
    let retried = false;
    const prepare: Backend["brains"]["prepare"] = async (projectId, chatId) => {
      retried = true;
      return backend.brains.prepare(projectId, chatId);
    };
    await render({ ...backend, brains: { ...backend.brains, list, prepare } }, "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).toContain(problemCopy.status.sentences.unreachable);
    act(() => button(copy.brain.retry)?.click());
    await until(() => document.querySelector('[data-testid="brain-error"]') === null);
  });

  it("laat een veranderde sleutel van de server bevestigen, pas na het vergelijken van de codes (G96, P8)", async () => {
    window.history.replaceState({}, "", "/?brein=sleutel");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="host-key-open"]') !== null);
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).toContain(copy.brain.hostChanged.state("gitlab.com"));
    // Not the filled primary, and no Enter on the card: nothing is trusted before the codes were on screen.
    expect(document.querySelector('[data-testid="host-key-open"]')?.getAttribute("data-variant")).not.toBe("primary");
    expect(document.querySelector('[data-testid="brain-error"]')?.getAttribute("aria-keyshortcuts")).toBeNull();
    act(() => document.querySelector<HTMLButtonElement>('[data-testid="host-key-open"]')?.click());
    await until(() => document.querySelector('[data-testid="host-key-offered"]') !== null);
    // Only the code to compare, from SHA256: on (ontwerpreview rij 3).
    expect(document.querySelector('[data-testid="host-key-offered"]')?.textContent).toBe("SHA256:Q7dKx2mVb9LrT4wNc8pHs1yFe6ZuJ3aGo5iEk0tXnRw");
    expect(document.querySelector('[data-testid="host-key-known"]')?.textContent).toContain("SHA256:eUXGG");
    act(() => document.querySelector<HTMLButtonElement>('[data-testid="host-key-confirm"]')?.click());
    await until(() => document.querySelector('[data-testid="brain-error"]') === null);
  });

  it("toont een nieuwe code als de server intussen iets anders aanbiedt, en verandert dan niets (G96)", async () => {
    window.history.replaceState({}, "", "/?brein=sleutel-anders");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="host-key-open"]') !== null);
    act(() => document.querySelector<HTMLButtonElement>('[data-testid="host-key-open"]')?.click());
    await until(() => document.querySelector('[data-testid="host-key-confirm"]') !== null);
    act(() => document.querySelector<HTMLButtonElement>('[data-testid="host-key-confirm"]')?.click());
    await until(() => document.querySelector('[data-testid="host-key-mismatch"]') !== null);
    expect(document.querySelector('[data-testid="host-key-offered"]')?.textContent).toContain("SHA256:Hb3nV8");
    expect(document.querySelector('[data-testid="brain-error"]')).not.toBeNull();
    act(() => document.querySelector<HTMLButtonElement>('[data-testid="host-key-confirm"]')?.click());
    await until(() => document.querySelector('[data-testid="brain-error"]') === null);
  });

  it("zegt zonder aangeboden code dat er niets te bevestigen valt, zonder knop (G96)", async () => {
    window.history.replaceState({}, "", "/?brein=sleutel-leeg");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).toContain(copy.brain.hostChanged.nothingOffered("gitlab.com"));
    // The line above follows the card: a lock with who solves it, not a red "Actie nodig" (C5).
    expect(document.querySelector('[data-testid="brain-state"]')?.textContent).toContain(copy.brain.states.waitsForAdmin);
    expect(document.querySelector('[data-testid="brain-state"]')?.textContent).not.toContain(copy.brain.states.error);
    expect(document.querySelector('[data-testid="host-key-open"]')).toBeNull();
  });

  it("zegt dat het nagaan bezig is zolang de server de sleutels nog nagaat, zonder knop (G96)", async () => {
    window.history.replaceState({}, "", "/?brein=fout");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).toContain(copy.brain.hostChanged.checking);
    expect(document.querySelector('[data-testid="host-key-open"]')).toBeNull();
  });

  it("zegt bij instellingen die buiten BonzaiWork veranderden wat Herstellen terugzet, en dat de notities blijven (A24)", async () => {
    window.history.replaceState({}, "", "/?brein=instellingen");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
    expect(document.querySelector('[data-testid="brain-error"]')?.textContent).toContain(problemCopy.status.sentences.config_changed);
    expect(button(copy.attention.brain.repair)).not.toBeNull();
  });

  it("zegt zonder verbinding wanneer de teamkennis voor het laatst bijgewerkt is en dat het vanzelf verdergaat (A23)", async () => {
    window.history.replaceState({}, "", "/?brein=offline");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state"]')?.getAttribute("data-state") === "offline");
    expect(document.querySelector('[data-testid="brain-state"]')?.textContent).toBe(copy.brain.shared.offline("2 minutes ago"));
  });

  it("zet Nu bijwerken uit als bijwerken gestopt is, met de reden; zonder verbinding blijft hij aan om het opnieuw te proberen (review-d 7, M1)", async () => {
    window.history.replaceState({}, "", "/?brein=fout");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-update-now"]') !== null);
    let update = document.querySelector<HTMLButtonElement>('[data-testid="brain-update-now"]');
    // Locked like every locked button: a lock, the reason in the tooltip and for screen readers (P4).
    expect(update?.disabled).toBe(true);
    expect(update?.querySelector("svg.lucide-lock")).not.toBeNull();
    expect(document.getElementById(update?.getAttribute("aria-describedby") ?? "")?.textContent).toBe(copy.brain.tab.updateStopped);
    act(() => root.unmount());
    root = createRoot(host);
    window.history.replaceState({}, "", "/?brein=offline");
    const backend = demo();
    const prepare = vi.spyOn(backend.brains, "prepare");
    await render(backend, "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-update-now"]') !== null);
    update = document.querySelector<HTMLButtonElement>('[data-testid="brain-update-now"]');
    expect(update?.disabled).toBe(false);
    act(() => update?.click());
    await until(() => prepare.mock.calls.length > 0);
  });


  it("toont Bijwerken… terwijl het bijwerkt (schermenmaker 206)", async () => {
    window.history.replaceState({}, "", "/?brein=bezig");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-update-now"]') !== null);
    expect(document.querySelector('[data-testid="brain-update-now"]')?.textContent).toBe(copy.brain.tab.updating);
  });

  it("zet Nu bijwerken uit terwijl het bijwerkt, en zegt daarna Bijgewerkt zojuist (A25)", async () => {
    window.history.replaceState({}, "", "/?brein=bezig");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(document.querySelector<HTMLButtonElement>('[data-testid="brain-update-now"]')?.disabled).toBe(true);
    act(() => root.unmount());
    root = createRoot(host);
    window.history.replaceState({}, "", "/");
    await render(demo(), "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
    expect(document.querySelector('[data-testid="brain-state"]')?.textContent).toContain(copy.brain.states.synced("2 minutes ago"));
    act(() => document.querySelector<HTMLButtonElement>('[data-testid="brain-update-now"]')?.click());
    await until(() => document.querySelector('[data-testid="brain-state"]')?.textContent?.includes(copy.brain.states.synced("just now")) === true);
  });

  it("noemt wat het team niet laadt, wat bewaard is, en een map die in de weg staat, in eigen zinnen (A27, A28, A29)", async () => {
    const backend = demo();
    const list: Backend["brains"]["list"] = async () => ({
      storage: [],
      brains: (await backend.brains.list()).brains.map((brain) =>
        brain.projectId === "p-offertes"
          ? {
            ...brain,
            status: { ...brain.status, notices: [{ code: "kept_shared", folder: "_bewaard/20261216-0336" }] },
            link: { state: "blocked", blockedBy: "link_taken", skipped: [{ kind: "skill", name: "deploy" }, { kind: "command", name: "opschonen", reason: "reference" }] },
          }
          : brain,
      ),
    });
    await render({ ...backend, brains: { ...backend.brains, list } }, "p-offertes");
    await until(() => document.querySelector('[data-testid="brain-state-rows"]') !== null);
    const rows = document.querySelector('[data-testid="brain-state-rows"]')?.textContent ?? "";
    expect(rows).toContain(copy.brain.shared.skipped(2));
    expect(rows).toContain(problemCopy.notices.kept_shared);
    expect(rows).toContain(problemCopy.linkBlocked.link_taken);
    // De namen staan achter Technische details (P3).
    expect(rows).not.toContain("deploy");
  });

  it("zegt bij weghalen wat verdwijnt, wat blijft, of het team iets merkt en hoe het terug kan (A22)", () => {
    expect(copy.brain.shared.removeBody).toMatch(/removed from this project/);
    expect(copy.brain.shared.removeBody).toMatch(/your own work remains/);
    expect(copy.brain.shared.removeBody).toMatch(/Your team will not notice/);
    expect(copy.brain.shared.removeBody).toMatch(/add it again later/);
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
    // De ander is de gebruiker zelf op een ander apparaat: geen collega, en de notitie bij haar naam (A31).
    expect(document.querySelector('[data-testid="brain-conflict"]')?.textContent).toContain(copy.attention.brain.conflict);
    expect(document.querySelector('[data-testid="brain-conflict"]')?.textContent).not.toMatch(/collega|\.md/);
    expect(copy.brain.keptApart("Klantmails")).toBe("Your own copy is kept separately as 'Klantmails (your version)'. Your agent continues with the version from your other device.");
  });
});

/** Opens the actions of the first row of a history and returns its menu items. */
async function openFirstRow(section: string): Promise<HTMLElement[]> {
  const trigger = document.querySelector<HTMLElement>(`[data-testid="${section}"] [aria-label="${copy.brain.history.actions}"]`);
  if (!trigger) throw new Error(`no actions in ${section}`);
  act(() => trigger.click());
  await until(() => document.querySelectorAll('[role="menuitem"]').length > 0);
  return [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
}

describe("Project · Brein: de twee geschiedenissen (fase 6)", { timeout: 30_000 }, () => {
  it("toont met een gedeelde laag de eigen en de gedeelde geschiedenis", async () => {
    await render(demo(), "p-service");
    await until(() => document.querySelector('[data-testid="brain-history-own"]') !== null && document.querySelector('[data-testid="brain-history-shared"]') !== null);
    expect(document.querySelector('[data-testid="brain-history-own"]')?.textContent).toContain(copy.team.history.own);
    expect(document.querySelector('[data-testid="brain-history-shared"]')?.textContent).toContain(copy.team.history.shared);
    await until(() => document.querySelector('[data-testid="brain-history-shared"]')?.textContent?.includes("Retourbeleid gedeeld") === true);
    // "Jij" comes from `mine`: the user's own share in the team's history.
    expect(document.querySelector('[data-testid="brain-history-shared"]')?.textContent).toContain(`${copy.team.history.you} · `);
  });

  it("toont zonder gedeelde laag alleen de eigen geschiedenis, naast de knop om er een toe te voegen", async () => {
    await render(demo(), "p-website");
    expect(document.querySelector('[data-testid="brain-add-shared"]')).not.toBeNull();
    await until(() => document.querySelector('[data-testid="brain-history-own"]') !== null);
    expect(document.querySelector('[data-testid="brain-history-shared"]')).toBeNull();
  });

  it("zet in de eigen geschiedenis alleen een notitie terug, op het persoonlijke brein (A4)", async () => {
    const backend = demo();
    const restore = vi.spyOn(backend.brains, "restore");
    await render(backend, "p-service");
    await until(() => document.querySelector(`[data-testid="brain-history-own"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const items = await openFirstRow("brain-history-own");
    expect(items.some((item) => item.textContent?.includes(copy.brain.revertTurn))).toBe(false);
    const note = items.find((item) => item.textContent?.endsWith(copy.brain.restoreNoteNamed("X").split("X")[1] ?? ""));
    act(() => note?.click());
    await until(() => restore.mock.calls.length > 0);
    expect(restore.mock.calls[0]?.[0]).toBe("p-mijn-brein");
    expect(restore.mock.calls[0]?.[2]).toMatch(/^10 Projects\/Klantenservice\//);
  });

  it("vraagt in de gedeelde geschiedenis eerst een bevestiging die zegt dat het team het krijgt, en stuurt dan wat je zag", async () => {
    const backend = demo();
    const restoreShared = vi.spyOn(backend.brains, "restoreShared");
    await render(backend, "p-offertes");
    await until(() => document.querySelector(`[data-testid="brain-history-shared"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const history = await backend.brains.history("p-offertes", "shared");
    const items = await openFirstRow("brain-history-shared");
    expect(items.some((item) => item.textContent?.includes(copy.brain.revertTurn))).toBe(false);
    const note = items.find((item) => item.textContent?.includes("Offertesjabloon"));
    act(() => note?.click());
    await until(() => textOf().includes(copy.team.restore.body));
    expect(restoreShared).not.toHaveBeenCalled();
    const confirm = [...document.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent?.trim() === copy.team.restore.confirm);
    act(() => confirm?.click());
    await until(() => restoreShared.mock.calls.length > 0);
    expect(restoreShared).toHaveBeenCalledWith("p-offertes", { commit: history[0]?.commit, path: "30 Resources/Offertesjabloon.md", seen: history[0]?.commit });
  });

  it("stuurt niets als je de bevestiging annuleert", async () => {
    const backend = demo();
    const restoreShared = vi.spyOn(backend.brains, "restoreShared");
    await render(backend, "p-offertes");
    await until(() => document.querySelector(`[data-testid="brain-history-shared"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const items = await openFirstRow("brain-history-shared");
    act(() => items.find((item) => item.textContent?.includes("Offertesjabloon"))?.click());
    await until(() => textOf().includes(copy.team.restore.body));
    act(() => [...document.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent?.trim() === copy.common.cancel)?.click());
    await settle(300);
    expect(restoreShared).not.toHaveBeenCalled();
  });

  const confirmButton = (label: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent?.trim() === label);

  it("toont terugzetten van een wijziging die de notitie maakte als uitgezet, met een slot en de reden (A36)", async () => {
    const backend = demo();
    const restoreShared = vi.spyOn(backend.brains, "restoreShared");
    await render(backend, "p-service");
    await until(() => document.querySelector('[data-testid="brain-history-shared"]')?.textContent?.includes("Retourbeleid gedeeld") === true);
    // De eerste rij is Retourbeleid gedeeld: daarvoor bestond de notitie niet.
    const items = await openFirstRow("brain-history-shared");
    const item = items.find((entry) => entry.textContent?.includes("Retourbeleid"));
    expect(item?.textContent).toContain(copy.team.restore.madeIt);
    expect(item?.getAttribute("aria-disabled") === "true" || item?.hasAttribute("data-disabled")).toBe(true);
    act(() => item?.click());
    await settle(300);
    expect(textOf()).not.toContain(copy.team.restore.body);
    expect(restoreShared).not.toHaveBeenCalled();
  });

  it("zet het slot op wat de server per wijziging als nieuw noemt, niet op wat de geladen lijst laat zien (review van App 2, rij 2)", async () => {
    const backend = demo();
    // Only the newest changes are loaded: the oldest one here touched the note, but did not make it.
    vi.spyOn(backend.brains, "history").mockImplementation(async () => [
      { commit: "r1", author: "Een collega", at: Date.now() - 1_000, title: "Retourbeleid bijgewerkt", chatId: null, files: ["30 Resources/Retourbeleid.md"], created: [], mine: false, kind: null },
    ]);
    await render(backend, "p-service");
    await until(() => document.querySelector('[data-testid="brain-history-shared"]')?.textContent?.includes("Retourbeleid bijgewerkt") === true);
    const items = await openFirstRow("brain-history-shared");
    const item = items.find((entry) => entry.textContent?.includes("Retourbeleid"));
    expect(item?.textContent).not.toContain(copy.team.restore.madeIt);
    expect(item?.getAttribute("aria-disabled") === "true" || item?.hasAttribute("data-disabled")).toBe(false);
  });

  it("noemt de takenlijst van het team zo, en zegt wat er met je eigen lijst gebeurt (A38, C2)", async () => {
    const backend = demo();
    const real = backend.brains.history;
    vi.spyOn(backend.brains, "history").mockImplementation(async (projectId, layer) =>
      layer === "shared" && projectId === "p-service"
        ? [
          { commit: "t2", author: "Een collega", at: Date.now() - 1_000, title: "Taak afgevinkt", chatId: null, files: ["taken.md"], created: [], mine: false, kind: "todo_done" },
          { commit: "t1", author: "Een collega", at: Date.now() - 9_000, title: "Taak gedeeld", chatId: null, files: ["taken.md"], created: [], mine: false, kind: "todo_shared" },
        ]
        : real(projectId, layer),
    );
    await render(backend, "p-service");
    await until(() => document.querySelector('[data-testid="brain-history-shared"]')?.textContent?.includes("Task checked off") === true);
    const items = await openFirstRow("brain-history-shared");
    act(() => items.find((entry) => entry.textContent?.includes(copy.brain.history.todoList))?.click());
    await until(() => textOf().includes(copy.team.restore.todosTitle));
    expect(textOf()).toContain(copy.team.restore.todosBody);
  });

  it("vraagt zonder naam eerst de naam, vóór de klik die iets naar het team stuurt (A37)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "author").mockResolvedValue({ author: null });
    const restoreShared = vi.spyOn(backend.brains, "restoreShared");
    await render(backend, "p-offertes");
    await until(() => document.querySelector(`[data-testid="brain-history-shared"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const items = await openFirstRow("brain-history-shared");
    act(() => items.find((item) => item.textContent?.includes("Offertesjabloon"))?.click());
    await until(() => textOf().includes(copy.team.authorFirst));
    expect(confirmButton(copy.team.restore.confirm)).toBeUndefined();
    act(() => confirmButton(copy.team.authorAction)?.click());
    await settle(300);
    expect(restoreShared).not.toHaveBeenCalled();
    expect(window.location.hash).toContain("instellingen");
  });

  it("haalt na 'iemand wijzigde deze notitie intussen' de geschiedenis opnieuw op en noemt de notitie, met een weg naar de nieuwste versie (A35)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "restoreShared").mockRejectedValue(new BackendError("note_changed", "x", 409));
    const history = vi.spyOn(backend.brains, "history");
    vi.mocked(reportFailure).mockClear();
    await render(backend, "p-offertes");
    await until(() => document.querySelector(`[data-testid="brain-history-shared"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const items = await openFirstRow("brain-history-shared");
    act(() => items.find((item) => item.textContent?.includes("Offertesjabloon"))?.click());
    await until(() => textOf().includes(copy.team.restore.body));
    const before = history.mock.calls.length;
    act(() => confirmButton(copy.team.restore.confirm)?.click());
    await until(() => vi.mocked(reportFailure).mock.calls.length > 0);
    await until(() => history.mock.calls.length > before);
    const [sentence, options] = vi.mocked(reportFailure).mock.calls[0] ?? [];
    expect(sentence).toBe(copy.team.restore.changed("Offertesjabloon"));
    expect(options?.action?.label).toBe(copy.team.restore.viewNewest);
  });

  it("zegt bij een wijziging die de notitie maakte, met de naam, wat wel helpt, zonder rood (review-c 9)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "restoreShared").mockRejectedValue(new BackendError("would_remove", "x", 409));
    vi.mocked(reportFailure).mockClear();
    await render(backend, "p-offertes");
    await until(() => document.querySelector(`[data-testid="brain-history-shared"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const items = await openFirstRow("brain-history-shared");
    act(() => items.find((item) => item.textContent?.includes("Offertesjabloon"))?.click());
    await until(() => textOf().includes(copy.team.restore.body));
    act(() => confirmButton(copy.team.restore.confirm)?.click());
    await until(() => vi.mocked(reportFailure).mock.calls.length > 0);
    const [sentence, options] = vi.mocked(reportFailure).mock.calls[0] ?? [];
    expect(sentence).toBe(copy.team.restore.wouldRemove("Offertesjabloon"));
    // A lock, not a failure (slotronde, review-2 rij 1).
    expect(options?.blocked).toBe(true);
  });

  it("zegt offline wat er niet gebeurde, met opnieuw proberen in de melding (A62)", async () => {
    const backend = demo();
    vi.spyOn(backend.brains, "restoreShared").mockRejectedValue(new BackendError("offline", "x", 503));
    vi.mocked(reportFailure).mockClear();
    await render(backend, "p-offertes");
    await until(() => document.querySelector(`[data-testid="brain-history-shared"] [aria-label="${copy.brain.history.actions}"]`) !== null);
    const items = await openFirstRow("brain-history-shared");
    act(() => items.find((item) => item.textContent?.includes("Offertesjabloon"))?.click());
    await until(() => textOf().includes(copy.team.restore.body));
    act(() => confirmButton(copy.team.restore.confirm)?.click());
    await until(() => vi.mocked(reportFailure).mock.calls.length > 0);
    const [sentence, options] = vi.mocked(reportFailure).mock.calls[0] ?? [];
    expect(sentence).toBe(copy.team.refused.restore.offline);
    expect(options?.action?.label).toBe(copy.team.retry);
  });

  it("maakt een hele beurt ongedaan met een eigen woord, niet 'Teruggezet' (A33)", async () => {
    const backend = demo();
    vi.mocked(toast).mockClear();
    window.history.replaceState({}, "", "/");
    await render(backend, "p-mijn-brein");
    await until(() => document.querySelector(`[aria-label="${copy.brain.history.actions}"]`) !== null);
    const triggers = [...document.querySelectorAll<HTMLElement>(`[aria-label="${copy.brain.history.actions}"]`)];
    let revert: HTMLElement | undefined;
    for (const trigger of triggers) {
      act(() => trigger.click());
      await until(() => document.querySelectorAll('[role="menuitem"]').length > 0);
      revert = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((item) => item.textContent?.includes(copy.brain.revertTurn));
      if (revert) break;
      act(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
      await settle(100);
    }
    act(() => revert?.click());
    await until(() => vi.mocked(toast).mock.calls.length > 0);
    expect(vi.mocked(toast).mock.calls[0]?.[0]).toBe(copy.brain.reverted);
    expect(copy.brain.revertTurn).toBe("Undo this change");
  });
});
