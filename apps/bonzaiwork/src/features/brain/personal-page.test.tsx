// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { keys } from "~/backend/queries";
import type { Backend, BrainList } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

vi.mock("~/components/ui/toast", async (importOriginal) => ({ ...(await importOriginal<typeof import("~/components/ui/toast")>()), toast: vi.fn() }));

import { PersonalPage } from "./personal-page";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const textOf = () => document.body.textContent ?? "";

async function settle(ms = 300) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function until(check: () => boolean, timeoutMs = 8000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error(`until: timed out\n${textOf().slice(0, 800)}`);
    await settle(40);
  }
}

async function render(backend: Backend, cachedBrains?: BrainList) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (cachedBrains) client.setQueryData(keys.brains, cachedBrains);
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <PersonalPage />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await until(() => document.querySelector('[data-testid="brain-state"]') !== null);
}

const demo = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });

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
  document.body.innerHTML = "";
});

describe("Mijn agent (besluit C5, A32)", { timeout: 30_000 }, () => {
  it("heet Mijn agent en wijst naar zijn andere pagina met gesprekken en bestanden", async () => {
    await render(demo());
    expect(document.querySelector("h1")?.textContent).toBe(copy.shell.brain);
    expect(copy.shell.brain).toBe("My agent");
    await until(() => document.querySelector('[data-testid="personal-to-project-page"]') !== null);
    expect(document.querySelector('[data-testid="personal-to-project-page"]')?.textContent).toBe(copy.ui2.project.personal.toProjectPage);
    expect(textOf()).not.toMatch(/Werkwijzen en skills|Nieuwe skill|Privérepo/);
  });

  it("zegt in het paneel voor de eigen opslag wat er naartoe gaat en wie het ziet, met Koppelen maar één keer in beeld", async () => {
    await render(demo());
    act(() => document.querySelector<HTMLElement>('[data-testid="private-repo-open"]')?.click());
    await until(() => document.querySelector('[data-testid="private-repo-panel"]') !== null);
    expect(document.querySelector('[data-testid="private-repo-panel"]')?.textContent).toContain(copy.brain.privateRepoLinkNote);
    expect(textOf()).toContain(copy.brain.privateRepoLabel);
    expect([...document.querySelectorAll("button")].filter((button) => button.textContent === copy.brain.personal.privateRepoLink)).toHaveLength(1);
  });

  it("toont een gekoppelde eigen opslag als link zoals je hem plakt, met het opgeslagen adres alleen achter Technische details (A21)", async () => {
    window.history.replaceState({}, "", "/?brein=conflict");
    await render(demo());
    await until(() => document.querySelector('[data-testid="private-repo-link"]') !== null);
    expect(document.querySelector('[data-testid="private-repo-link"]')?.textContent).toBe("https://gitlab.com/bonzai-demo/mijn-agent");
    const outside = [...document.querySelectorAll("main *")].filter((node) => node.children.length === 0 && node.textContent?.includes("git@"));
    expect(outside).toHaveLength(0);
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    await settle(300);
    expect(textOf()).toContain("git@gitlab.com:bonzai-demo/mijn-agent.git");
  });

  it("keeps local history but hides cached remote state when own storage is local only", async () => {
    window.history.replaceState({}, "", "/?brein=conflict");
    const backend = demo();
    const cached = await backend.brains.list();
    await render({ ...backend, capabilities: { ...backend.capabilities, remotePersonalStorage: false } }, cached);
    expect(document.querySelector('[data-testid="brain-state"]')?.getAttribute("data-state")).toBe("local_only");
    expect(textOf()).toContain(copy.brain.privateRepoNone);
    expect(textOf()).toContain(copy.brain.history.title);
    expect(document.querySelector('[data-testid="brain-conflict"]')).toBeNull();
    expect(document.querySelector('[data-testid="private-repo-link"]')).toBeNull();
    expect(document.querySelector('[data-testid="private-repo-open"]')).toBeNull();
    act(() => document.querySelector<HTMLElement>('[data-testid="brain-technical"]')?.click());
    expect(textOf()).not.toContain("git@");
  });

  it("zegt bij een werkwijze die niet meegaat naar je andere apparaten waarom (A30)", async () => {
    const backend = demo();
    const list: Backend["brains"]["list"] = async () => ({
      storage: [],
      brains: (await backend.brains.list()).brains.map((brain) =>
        brain.status.kind === "personal" ? { ...brain, status: { ...brain.status, unshared: [{ path: ".opencode/skills/klantmail-schrijven/SKILL.md", reason: "unreadable_header" }, { path: ".opencode/commands/opruimen.md", reason: "runs_code" }] } } : brain,
      ),
    });
    await render({ ...backend, brains: { ...backend.brains, list } });
    await until(() => document.querySelector('[data-testid="brain-state-rows"]') !== null);
    const rows = document.querySelector('[data-testid="brain-state-rows"]')?.textContent ?? "";
    expect(rows).toContain(copy.brain.methodNotShared.unreadable_header("Klantmail schrijven"));
    expect(rows).toContain(copy.brain.methodNotShared.runs_code("Opruimen"));
  });
});

describe("Mijn agent met iets als een wachtwoord in de notities (review-c 4, 5)", () => {
  it("zegt dat het niet bewaard is, en biedt de agent als hoofdknop aan", async () => {
    window.history.replaceState({}, "", "/?brein=geheim");
    try {
      await render(demo());
      await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
      const card = document.querySelector('[data-testid="brain-error"]');
      expect(card?.textContent).toContain("Not saved in your own files");
      expect(card?.textContent).not.toContain("Niet gedeeld");
      const primary = card?.querySelector<HTMLButtonElement>('button[data-variant="primary"]');
      expect(primary?.textContent).toContain(copy.attention.brain.askAgent);
      // The card's main button wins: "Nieuw gesprek" is outlined meanwhile (slotronde, review-1 rij 6).
      expect(document.querySelector('[data-testid="brain-new-chat"]')?.getAttribute("data-variant")).not.toBe("primary");
    } finally {
      window.history.replaceState({}, "", "/");
    }
  });

  it("zegt na een gelukte nieuwe poging dat het bewaard is in je eigen opslag, niet gedeeld (laatste ronde, review-1 rij 2)", async () => {
    window.history.replaceState({}, "", "/?brein=geheim");
    try {
      const backend = demo();
      const status = (await backend.brains.list()).brains.find((brain) => brain.status.kind === "personal")?.status;
      if (!status) throw new Error("seed changed");
      vi.spyOn(backend.brains, "share").mockResolvedValue({ ...status, state: "synced", error: null, errorCode: null, errorData: null, fixInNotes: false });
      await render(backend);
      await until(() => document.querySelector('[data-testid="brain-error"]') !== null);
      const retry = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="brain-error"] button')].find((button) => button.textContent?.includes(copy.brain.retry));
      await act(async () => {
        retry?.click();
        await new Promise((resolve) => setTimeout(resolve, 100));
      });
      expect(toast).toHaveBeenCalledWith(copy.brain.keptOwn);
    } finally {
      window.history.replaceState({}, "", "/");
    }
  });
});

describe("Mijn agent: Connections for every project (docs/bonzaiwork/specs/personal-connections)", () => {
  it("shows the Connections section with the switch on, and nothing of it with the switch off (AC-13)", async () => {
    const backend = demo();
    await render(backend);
    await until(() => document.querySelector('[data-testid="personal-connections-empty"]') !== null);
    expect(textOf()).toContain(copy.settings.connections.personal.reach);
    act(() => root.unmount());
    root = createRoot(host);
    await render({ ...backend, capabilities: { ...backend.capabilities, personalConnections: false } });
    await settle(300);
    expect(document.querySelector('[data-testid="personal-connection-add"]')).toBeNull();
    expect(textOf()).not.toContain(copy.settings.connections.personal.reach);
    // Skills and the rest of the page are as before.
    expect(textOf()).toContain(copy.brain.harness.title);
  });
});
