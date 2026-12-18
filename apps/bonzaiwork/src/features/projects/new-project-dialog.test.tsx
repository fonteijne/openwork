// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { keys } from "~/backend/queries";
import { createDemoBackend } from "~/backend/demo";
import { BackendError, type Backend } from "~/backend/types";
import { copy } from "~/copy";

import { NewProjectDialog } from "./new-project-dialog";
import { errorFor } from "./project-form";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const demo = () => createDemoBackend({ empty: false, keyMode: "user", engineV2: false, noPreferred: false });

async function settle(ms = 600) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function render(backend: Backend, open = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const show = (isOpen: boolean) =>
    act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <BackendProvider backend={backend}>
            <NewProjectDialog open={isOpen} onOpenChange={() => undefined} />
          </BackendProvider>
        </QueryClientProvider>,
      );
    });
  await show(open);
  await settle();
  return { show, client };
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

describe("een fout bij het maken van een project", () => {
  it("komt bij het veld waar hij over gaat, met de zin die al aan de fout hangt", () => {
    for (const code of ["invalid_name", "name_too_long", "project_exists"]) {
      expect(errorFor(new BackendError(code, "De zin bij de fout.", 400))).toEqual({ field: "name", message: "De zin bij de fout." });
    }
    expect(errorFor(new BackendError("personal_missing", "De zin bij de fout.", 409))).toEqual({ field: "form", message: "De zin bij de fout." });
  });
});

describe("Nieuw project", () => {
  it("keeps Project maken off until there is a name, then creates with client and visibility", async () => {
    // A server that can share (the demo cannot, like the real app: besluit C3).
    const base = demo();
    const backend = { ...base, capabilities: { ...base.capabilities, sharing: true } };
    await render(backend);
    const create = document.querySelector<HTMLButtonElement>('[data-testid="project-create"]');
    expect(document.body.textContent).toContain(copy.ui2.global.newProject.title);
    // Only the title: no breadcrumb, no description (A70, P2).
    expect(document.body.textContent).not.toContain("Projecten / Nieuw");
    expect(document.body.textContent).not.toContain("Je kunt het later delen met je team");
    expect(create?.disabled).toBe(true);

    const name = document.querySelector<HTMLInputElement>('[data-testid="project-name"]');
    const client = document.querySelector<HTMLInputElement>('[data-testid="project-client"]');
    if (!name || !client || !create) throw new Error("dialog fields missing");
    type(name, "Nieuwe huisstijl");
    type(client, "Een bakkerij");
    const team = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.ui2.project.visibility.team));
    act(() => team?.click());
    // Who sees it: one line for the choice (besluit C3).
    expect(document.body.textContent).toContain(copy.ui2.project.visibility.teamBody);
    expect(create.disabled).toBe(false);

    act(() => create.click());
    await settle(900);
    const made = (await backend.projects.list()).find((project) => project.name === "Nieuwe huisstijl");
    expect(made?.client).toBe("Een bakkerij");
    expect(made?.visibility).toBe("team");
  });

  it("locks Met je team with the reason where the server cannot share, in the demo too (P4, besluit C3)", async () => {
    await render(demo());
    const team = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.ui2.project.visibility.team));
    expect(team?.hasAttribute("data-disabled")).toBe(true);
    expect(document.body.textContent).toContain(copy.ui2.project.visibility.locked);
    expect(document.body.textContent).toContain(copy.ui2.project.visibility.privateBody);
  });

  it("creates a local project without the team source or visibility choices in personal-only mode", async () => {
    const backend = createDemoBackend({ empty: false, keyMode: "user", engineV2: false, noPreferred: false, teamKnowledge: false, remotePersonalStorage: false });
    const addShared = vi.spyOn(backend.brains, "addShared");
    await render(backend);
    expect(document.body.textContent).not.toContain(copy.newProject.sourceTeam);
    expect(document.body.textContent).not.toContain(copy.ui2.project.visibility.team);
    expect(document.querySelector('[data-testid="brain-link-input"]')).toBeNull();
    const name = document.querySelector<HTMLInputElement>('[data-testid="project-name"]');
    if (!name) throw new Error("missing project name input");
    type(name, "Local project");
    act(() => create()?.click());
    await until(async () => (await projectsNamed(backend, "Local project")).length === 1);
    expect((await projectsNamed(backend, "Local project"))[0]?.visibility).toBe("private");
    expect(addShared).not.toHaveBeenCalled();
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


// ---------------------------------------------------------------------------
// Van je team (delen-op-verzoek fase 3, weg b)
// ---------------------------------------------------------------------------

const SSH = (name: string) => `git@gitlab.com:bonzai-demo/${name}.git`;
const textOf = () => document.body.textContent ?? "";
const alertText = () => [...document.querySelectorAll('[role="alert"]')].map((node) => node.textContent ?? "").join(" | ");

async function until(check: () => boolean | Promise<boolean>, timeoutMs = 8000) {
  const start = Date.now();
  while (!(await check())) {
    if (Date.now() - start > timeoutMs) throw new Error(`until: timed out\n${check.toString()}\n${document.body.textContent?.slice(0, 600)}\n${window.location.hash}`);
    await settle(40);
  }
}

/** Picks "Van je team" (in view, not under Meer opties: G31), and tests the link the way a person does: paste, Enter. */
async function fromTeam(link: string) {
  const team = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.newProject.sourceTeam));
  act(() => team?.click());
  await settle(100);
  const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
  if (!input) throw new Error("link field missing");
  type(input, link);
  act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
  await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null || alertText() !== "");
}

const create = () => document.querySelector<HTMLButtonElement>('[data-testid="project-create"]');
const projectsNamed = async (backend: Backend, name: string) => (await backend.projects.list()).filter((project) => project.name === name);

// The demo's fetch takes seconds, like a real one: a ticker runs the timers.
const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
describe("Nieuw project, van je team", { timeout: 30_000 }, () => {
  let ticker: ReturnType<typeof setInterval> | undefined;
  beforeEach(() => {
    window.location.hash = "#/";
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    ticker = realInterval(() => vi.advanceTimersByTime(100), 1);
  });
  afterEach(() => {
    if (ticker) realClear(ticker);
    vi.useRealTimers();
  });

  it("maakt het project en haalt daarna de teamkennis op, met één werkwoord in knop, bezig en melding, en opent Teamkennis", async () => {
    const backend = demo();
    await render(backend);
    await fromTeam(SSH("offertes-team"));
    // De naam komt uit de link; de knop zegt wat er gebeurt: één werkwoord voor de hele handeling (A5).
    expect(document.querySelector<HTMLInputElement>('[data-testid="project-name"]')?.value).toBe("offertes-team");
    expect(create()?.textContent).toBe(copy.ui2.global.newProject.create);
    act(() => create()?.click());
    await until(() => create()?.textContent === copy.ui2.global.newProject.creating);
    expect(create()?.disabled).toBe(true);
    // While the team knowledge is fetched the project stands, but the window stays the form it was (review-a 4).
    await until(async () => (await projectsNamed(backend, "offertes-team")).length === 1);
    expect(create()?.textContent).toBe(copy.ui2.global.newProject.creating);
    expect(textOf()).not.toContain(copy.brain.shared.standsWithout("offertes-team"));
    expect(document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]')?.value).toBe(SSH("offertes-team"));
    await until(async () => window.location.hash.includes("/brein") || window.location.hash.includes("brein"));
    const made = await projectsNamed(backend, "offertes-team");
    expect(made).toHaveLength(1);
    expect(made[0]?.path).toBe("/Users/demo/BonzaiWork/Mijn agent/10 Projects/offertes-team");
    expect((await backend.brains.list()).brains.find((brain) => brain.projectId === made[0]?.id)).toMatchObject({ status: { kind: "shared" }, path: `/Users/demo/.bonzaiwork/shared/${made[0]?.id}` });
  });

  it("zegt bij een lege plek vooraf dat BonzaiWork er de basis van een teambrein in zet", async () => {
    await render(demo());
    await fromTeam(SSH("leeg"));
    expect(textOf()).toContain(copy.newProject.team.empty);
    expect(textOf()).not.toContain(copy.brain.connectionEmpty);
  });

  it("laat het venster open met de reden als de plek geen teambrein is, en gaat met een andere link verder zonder tweede project", async () => {
    const backend = demo();
    await render(backend);
    await fromTeam(SSH("geen-brein"));
    act(() => create()?.click());
    // Eén zin voor deze oorzaak, met de volgende stap: een andere link, niet "Probeer het opnieuw" (A3, B1.4).
    await until(() => alertText().includes(copy.brain.shared.problems.sentences.not_a_brain));
    expect(alertText()).not.toContain("Probeer het opnieuw");
    expect(textOf()).toContain(copy.brain.shared.standsWithout("geen-brein"));
    // Het project staat; er is geen laag; het venster is nog open. Met dezelfde link helpt opnieuw niet: de knop
    // wacht op een andere link, en zegt dat (review-a 6); de link die mislukte staat nog in het veld.
    const made = await projectsNamed(backend, "geen-brein");
    expect(made).toHaveLength(1);
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === made[0]?.id)).toBe(false);
    expect(create()?.disabled).toBe(true);
    expect(textOf()).toContain(copy.ui2.global.newProject.otherLink);
    expect(document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]')?.value).toBe(SSH("geen-brein"));
    expect(window.location.hash).not.toContain("brein");

    // Een andere link, dezelfde knop: alleen het ophalen gaat opnieuw.
    const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
    if (!input) throw new Error("link field missing");
    type(input, SSH("ander-brein"));
    act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null);
    act(() => create()?.click());
    await until(() => window.location.hash.includes("brein"));
    expect(await projectsNamed(backend, "geen-brein")).toHaveLength(1);
    expect((await backend.brains.list()).brains.filter((brain) => brain.projectId === made[0]?.id)).toHaveLength(1);
  });

  it("zegt dat het ophalen werd onderbroken als de server herstartte, en gaat bij de tweede poging verder zonder tweede project", async () => {
    const backend = demo();
    await render(backend);
    await fromTeam(SSH("onderbroken"));
    act(() => create()?.click());
    await until(() => alertText().includes(copy.brain.shared.problems.sentences.interrupted));
    expect(await projectsNamed(backend, "onderbroken")).toHaveLength(1);
    act(() => create()?.click());
    await until(() => window.location.hash.includes("brein"));
    expect(await projectsNamed(backend, "onderbroken")).toHaveLength(1);
  });

  it("laat het ophalen doorlopen als het venster dichtgaat: het project staat in de lijst en de laag wordt zelf gekoppeld", async () => {
    const backend = demo();
    const { show } = await render(backend);
    await fromTeam(SSH("sluit-maar"));
    act(() => create()?.click());
    // Het project staat, en de gedeelde laag wordt opgehaald: nu gaat het venster dicht.
    await until(async () => (await projectsNamed(backend, "sluit-maar")).length === 1);
    await show(false);
    const made = await projectsNamed(backend, "sluit-maar");
    expect(made).toHaveLength(1);
    // Niets opent zich meer; de server is nog bezig, en koppelt zelf.
    expect(window.location.hash).not.toContain("brein");
    expect((await backend.brains.list()).brains.some((brain) => brain.projectId === made[0]?.id)).toBe(false);
    await until(async () => (await backend.brains.list()).brains.some((brain) => brain.projectId === made[0]?.id));
    expect(window.location.hash).not.toContain("brein");
  });

  it("vraagt de lijst van breinen meteen opnieuw als het ophalen klaar is nadat het venster dichtging (A13)", async () => {
    const backend = demo();
    const { show, client } = await render(backend);
    await fromTeam(SSH("na-sluiten"));
    act(() => create()?.click());
    await until(async () => (await projectsNamed(backend, "na-sluiten")).length === 1);
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await show(false);
    const asked = () => invalidate.mock.calls.some(([filters]) => JSON.stringify(filters?.queryKey) === JSON.stringify(keys.brains));
    expect(asked()).toBe(false);
    await until(asked);
  });

  it("na een mislukte poging wordt het venster '<naam> staat klaar, zonder teamkennis': het project staat als tekst, de link kan nog, en er komt geen tweede project", async () => {
    const backend = demo();
    await render(backend);
    await fromTeam(SSH("mislukt"));
    act(() => create()?.click());
    await until(() => alertText().includes(copy.brain.shared.problems.sentences.offline));
    // A1: title, main button and close name what is left to do; one line with where the project stands.
    expect(textOf()).toContain(copy.brain.shared.standsWithout("mislukt"));
    expect(create()?.textContent).toBe(copy.brain.shared.addAgain);
    expect([...document.querySelectorAll("button")].some((button) => button.textContent === copy.ui2.global.newProject.close)).toBe(true);
    // What the project is, is plain text now: no fields that cannot change, no sentence about the form.
    expect(document.querySelector('[data-testid="project-name"]')).toBeNull();
    expect(document.querySelector('[data-testid="project-client"]')).toBeNull();
    expect(document.querySelector("textarea")).toBeNull();
    expect(document.querySelectorAll('[role="radio"]')).toHaveLength(0);
    expect(document.querySelector('[data-testid="new-project-fixed"]')?.textContent).toContain("mislukt");
    // A2: the link worked at the test, not at the fetch: "Verbinding werkt" no longer stands above the failure.
    expect(document.querySelector('[data-testid="brain-link-ok"]')).toBeNull();
    expect(document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]')?.disabled).toBe(false);
    act(() => create()?.click());
    await until(() => window.location.hash.includes("brein"));
    expect(await projectsNamed(backend, "mislukt")).toHaveLength(1);
    expect((await backend.projects.list()).filter((project) => project.name !== "mislukt" && project.path.endsWith("/mislukt"))).toEqual([]);
  });

  it("zegt de reden van een mislukt ophalen met de eigen zin voor de code, en de zin van de server alleen achter Technische details", async () => {
    const backend = demo();
    const job: Backend["brains"]["job"] = async () => ({ state: "failed", problem: "unreachable", error: "De zin van de server.", status: null });
    await render({ ...backend, brains: { ...backend.brains, job } });
    await fromTeam(SSH("ergens"));
    act(() => create()?.click());
    await until(() => alertText() !== "");
    expect(alertText()).toBe(copy.brain.shared.problems.sentences.unreachable);
    expect(alertText()).not.toContain("De zin van de server.");
    expect(textOf()).toContain(copy.brain.technical.title);
  });

  it("geeft een code die de app nog niet kent de algemene zin", async () => {
    const backend = demo();
    const job: Backend["brains"]["job"] = async () => ({ state: "failed", problem: "iets_nieuws", error: "Een zin.", status: null });
    await render({ ...backend, brains: { ...backend.brains, job } });
    await fromTeam(SSH("ergens"));
    act(() => create()?.click());
    await until(() => alertText() !== "");
    expect(alertText()).toBe(copy.brain.shared.problems.general);
  });

  it("zegt naast de uitgezette knop waarom die wacht op de link (A7)", async () => {
    await render(demo());
    const team = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.newProject.sourceTeam));
    act(() => team?.click());
    await settle(100);
    const wait = () => document.querySelector('[data-testid="new-project-wait"]')?.textContent ?? null;
    expect(wait()).toBe(copy.brain.linkWaits.empty);
    const input = document.querySelector<HTMLInputElement>('[data-testid="brain-link-input"]');
    if (!input) throw new Error("link field missing");
    type(input, SSH("offertes"));
    await settle(50);
    expect(wait()).toBe(copy.brain.linkWaits.untested);
    act(() => void input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true })));
    await until(() => wait() === copy.brain.linkWaits.testing);
    await until(() => document.querySelector('[data-testid="brain-link-ok"]') !== null);
    expect(wait()).toBeNull();
  });

  it("toont de keuze Leeg project / Van je team in het venster, niet onder Meer opties (A6)", async () => {
    await render(demo());
    const more = document.querySelector('[data-testid="new-project-more"]');
    const choice = [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent?.includes(copy.newProject.sourceTeam));
    expect(choice).toBeDefined();
    expect(more?.parentElement?.contains(choice ?? null)).toBe(false);
  });

  it("noemt een lege plek inrichten, niet ophalen, bij een tweede poging (A4)", async () => {
    const backend = demo();
    const job: Backend["brains"]["job"] = async () => ({ state: "failed", problem: "read_only", error: null, status: null });
    await render({ ...backend, brains: { ...backend.brains, job } });
    await fromTeam(SSH("leeg"));
    act(() => create()?.click());
    // A14: an empty place that refuses what BonzaiWork sets up there says so in its own sentence.
    await until(() => alertText() === copy.brain.shared.problems.sentences.read_only);
    expect(create()?.textContent).toBe(copy.brain.shared.setUpAgain);
  });

  it("zet een naam die geen map kan zijn, of al bestaat, onder de naam en laat de rest staan", async () => {
    const backend = demo();
    await render(backend);
    const name = document.querySelector<HTMLInputElement>('[data-testid="project-name"]');
    if (!name) throw new Error("name missing");
    type(name, "...");
    act(() => create()?.click());
    await until(() => textOf().includes(copy.newProject.nameInvalid));
    expect(name.getAttribute("aria-invalid")).toBe("true");
    // Een naam die ook als "A-B" al een map is, ook bij de gearchiveerde.
    type(name, "Verhuizing kantoor");
    act(() => create()?.click());
    await until(() => textOf().includes(copy.newProject.nameTaken));
    expect(await projectsNamed(backend, "Verhuizing kantoor")).toHaveLength(1);
  });

  it("heeft geen rij om een map te kiezen", async () => {
    await render(demo());
    act(() => document.querySelector<HTMLElement>('[data-testid="new-project-more"]')?.click());
    await settle(200);
    expect(textOf()).not.toContain("Pad naar een bestaande map");
    expect(textOf()).not.toMatch(/Standaardmap gebruiken|Nieuwe map in/);
  });
});
