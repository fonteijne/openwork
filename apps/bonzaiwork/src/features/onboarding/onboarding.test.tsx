// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { BackendError, type Backend } from "~/backend/types";
import { PERSONAL_PROJECT_NAME } from "@bonzaiwork/policy";

import { copy } from "~/copy";

import { Onboarding } from "./onboarding";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

/** The empty demo is the state before the first start. */
const empty = (keyMode: "user" | "workspace" = "workspace") => createDemoBackend({ empty: true, keyMode, engineV2: false, noPreferred: false });

const GOOD_KEY = "sk-demo-eerste-start-1234";

async function render(backend: Backend) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <Onboarding />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle(300);
}

async function settle(ms = 300) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** Waits (within act, so React renders) until the check holds. */
async function until(check: () => boolean | Promise<boolean>, timeoutMs = 6000) {
  const start = Date.now();
  while (!(await check())) {
    if (Date.now() - start > timeoutMs) throw new Error("until: timed out");
    await settle(60);
  }
}

function field(testId: string): HTMLInputElement {
  const found = document.querySelector<HTMLInputElement>(`[data-testid="${testId}"]`);
  if (!found) throw new Error(`${testId} missing`);
  return found;
}

/** Types into an input the way a person does: the name is controlled by React, the key is not. */
function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** A real key press in a field: keydown (what the app listens to), then keyup. */
function pressEnter(input: HTMLInputElement) {
  act(() => {
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));
    input.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));
  });
}

const begin = () => act(() => field("litellm-key-submit").click());
const button = () => document.querySelector<HTMLButtonElement>('[data-testid="litellm-key-submit"]');
const alertText = () => [...document.querySelectorAll('[role="alert"]')].map((node) => node.textContent ?? "").join(" | ");

async function snapshot(backend: Backend) {
  const [projects, { brains }] = await Promise.all([backend.projects.list(), backend.brains.list()]);
  return { projects, personal: brains.filter((brain) => brain.status.kind === "personal") };
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = "#/welkom";
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("De eerste start", () => {
  it("maakt eerst je agent en dan het eerste project, met de key op allebei, in één gang", async () => {
    const backend = empty();
    await render(backend);
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });

    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(async () => window.location.hash.startsWith("#/p/"));

    const { projects, personal } = await snapshot(backend);
    // Mijn agent is het eerste project en is het persoonlijke brein; het project van de gebruiker komt erna.
    expect(projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
    expect(personal.map((brain) => brain.projectId)).toEqual([projects[0]?.id]);
    // In sleutelmodus "workspace" heeft Mijn agent zelf ook een key, anders werkt er geen chat.
    expect(projects.map((project) => project.key.hasKey)).toEqual([true, true]);
    expect(window.location.hash).toContain(`#/p/${projects[1]?.id}`);
  });

  it("start Begin met Enter in het keyveld", async () => {
    const backend = empty();
    await render(backend);
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    pressEnter(field("litellm-key-input"));
    await until(async () => window.location.hash.startsWith("#/p/"));
    expect((await snapshot(backend)).projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
  });

  it("begint niets met Enter in het keyveld op een alleen-lezen apparaat", async () => {
    const backend = empty();
    await render({ ...backend, status: async () => ({ ...(await backend.status()), readOnly: true }) });
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    expect(button()?.disabled).toBe(true);
    pressEnter(field("litellm-key-input"));
    await settle(900);
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
  });

  it("op een server zonder breinen: één duidelijke melding, en er wordt niets begonnen (geen key, geen project)", async () => {
    const backend = empty("user");
    await render({ ...backend, capabilities: { ...backend.capabilities, brains: false } });
    // Every project is a folder in Mijn agent: without the brains the first start cannot end.
    expect(document.body.textContent).toContain(copy.onboarding.noBrains);
    expect(button()?.disabled).toBe(true);
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    pressEnter(field("litellm-key-input"));
    await settle(900);
    expect((await backend.status()).user.hasKey).toBe(false);
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
    expect(alertText()).toBe("");
  });

  it("zonder breinen kan de peiling opnieuw: de knop laadt BonzaiWork opnieuw, en daarmee de peiling bij het starten", async () => {
    const backend = empty("user");
    const reload = vi.spyOn(window.location, "reload").mockImplementation(() => undefined);
    await render({ ...backend, capabilities: { ...backend.capabilities, brains: false } });
    const again = [...document.querySelectorAll("button")].find((entry) => entry.textContent === copy.boot.retry);
    expect(again).toBeDefined();
    act(() => again?.click());
    expect(reload).toHaveBeenCalledTimes(1);
    // The form did not start anything.
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
  });

  it("blijft zolang het duurt bij één knop die bezig is, en doet niets twee keer bij nog een klik", async () => {
    const backend = empty();
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => { release = resolve; });
    let registrations = 0;
    await render({ ...backend, brains: { ...backend.brains, register: async (projectId) => { registrations += 1; await held; return backend.brains.register(projectId); } } });
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(() => registrations === 1);
    expect(button()?.textContent).toBe(copy.onboarding.beginning);
    expect(button()?.disabled).toBe(true);
    // Enter in het keyveld probeert het formulier ook te versturen terwijl de knop uit staat; er start niets bij.
    pressEnter(field("litellm-key-input"));
    await settle();
    expect(registrations).toBe(1);
    release();
    await until(async () => window.location.hash.startsWith("#/p/"));
    expect((await snapshot(backend)).projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
  });

  it("gaat na een geweigerde key verder zonder iets dubbel te maken", async () => {
    const backend = empty();
    await render(backend);
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), "sk-fout-1234");
    await begin();
    await until(() => alertText().includes(copy.newProject.keyRejected) || document.body.textContent?.includes(copy.newProject.keyRejected) === true);
    // Je agent en het project bestaan al; alleen de key kwam niet aan, en je blijft op dit scherm.
    const halfway = await snapshot(backend);
    expect(halfway.projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
    expect(halfway.personal).toHaveLength(1);
    expect(halfway.projects.some((project) => project.key.hasKey)).toBe(false);
    expect(window.location.hash).toBe("#/welkom");

    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(async () => window.location.hash.startsWith("#/p/"));
    const done = await snapshot(backend);
    expect(done.projects.map((project) => project.id)).toEqual(halfway.projects.map((project) => project.id));
    expect(done.personal).toHaveLength(1);
    expect(done.projects.map((project) => project.key.hasKey)).toEqual([true, true]);
  });

  it("gaat na een mislukte registratie verder met het project Mijn agent dat er al staat", async () => {
    const backend = empty();
    let attempts = 0;
    await render({
      ...backend,
      brains: {
        ...backend.brains,
        register: async (projectId) => {
          attempts += 1;
          if (attempts === 1) throw new BackendError("starting", "BonzaiWork is nog aan het opstarten. Probeer het zo opnieuw.", 503);
          return backend.brains.register(projectId);
        },
      },
    });
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(() => alertText().includes("nog aan het opstarten"));
    // Het project Mijn agent bestaat, maar het is nog geen brein; het eerste project is er nog niet. De key is niet gebruikt.
    const halfway = await snapshot(backend);
    expect(halfway.projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME]);
    expect(halfway.personal).toEqual([]);
    expect(field("litellm-key-input")).toBeTruthy();

    // De key stond nog in het veld: een tweede klik is genoeg.
    await begin();
    await until(async () => window.location.hash.startsWith("#/p/"));
    const done = await snapshot(backend);
    expect(done.projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
    expect(done.personal.map((brain) => brain.projectId)).toEqual([done.projects[0]?.id]);
    expect(attempts).toBe(2);
  });

  it("zet het eerste project als werkmap in Mijn agent, in 10 Projects", async () => {
    const backend = empty();
    await render(backend);
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(async () => window.location.hash.startsWith("#/p/"));
    const { projects, personal } = await snapshot(backend);
    const agent = projects.find((project) => project.id === personal[0]?.projectId);
    expect(agent?.path).toBe("/Users/demo/BonzaiWork/Mijn agent");
    expect(projects.find((project) => project.name === "Offertes")?.path).toBe(`${agent?.path}/10 Projects/Offertes`);
    // Het eerste project kiest geen eigen map: er is niets om te kiezen.
    expect(document.body.textContent).not.toContain("Pad naar een bestaande map");
  });

  it("gaat na een naam waar geen map van te maken is verder met het persoonlijke brein dat er al is", async () => {
    const backend = empty();
    await render(backend);
    // Alleen tekens die wegvallen: geen geldige mapnaam.
    type(field("project-name"), "...");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(async () => (await snapshot(backend)).personal.length === 1 && document.querySelector('[data-testid="project-name"]')?.getAttribute("aria-invalid") === "true");
    expect(document.body.textContent).toContain(copy.newProject.nameInvalid);
    expect(window.location.hash).toBe("#/welkom");
    expect((await snapshot(backend)).projects).toHaveLength(1);

    type(field("project-name"), "Offertes");
    await begin();
    await until(async () => window.location.hash.startsWith("#/p/"));
    const { projects, personal } = await snapshot(backend);
    expect(projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
    expect(personal).toHaveLength(1);
    expect(projects.map((project) => project.key.hasKey)).toEqual([true, true]);
  });

  it("koppelt in de sleutelmodus gebruiker één key en maakt dan beide, die er allebei mee werken", async () => {
    const backend = empty("user");
    await render(backend);
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(async () => window.location.hash.startsWith("#/p/"));
    expect((await backend.status()).user.hasKey).toBe(true);
    const { projects, personal } = await snapshot(backend);
    expect(projects.map((project) => project.name)).toEqual([PERSONAL_PROJECT_NAME, "Offertes"]);
    expect(personal).toHaveLength(1);
  });

  it("maakt niets aan als de key in de gebruikersmodus wordt geweigerd", async () => {
    const backend = empty("user");
    await render(backend);
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), "sk-fout-1234");
    await begin();
    await until(() => document.body.textContent?.includes(copy.newProject.keyRejected) === true);
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
  });

  it("laat de key staan als er nog niets mee is gedaan, en vraagt niets zonder naam en key", async () => {
    const backend = empty();
    await render(backend);
    await begin();
    await settle();
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
    expect(document.body.textContent).toContain(copy.newProject.nameRequired);
    type(field("project-name"), "Offertes");
    await begin();
    await settle();
    expect(document.body.textContent).toContain(copy.newProject.keyRequired);
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
  });

  it("zegt in gewone woorden dat er geen map is, zonder naar instellingen te verwijzen die hier nog niet bereikbaar zijn", async () => {
    const backend = empty();
    await render({
      ...backend,
      projects: { ...backend.projects, createPersonal: async () => { throw new BackendError("folder_required", "Kies een map voor je agent of stel een standaardmap in bij Instellingen.", 400); } },
    });
    type(field("project-name"), "Offertes");
    type(field("litellm-key-input"), GOOD_KEY);
    await begin();
    await until(() => alertText().includes(copy.onboarding.noFolder));
    expect(alertText()).not.toContain("Instellingen");
    expect(await snapshot(backend)).toMatchObject({ projects: [], personal: [] });
  });
});
