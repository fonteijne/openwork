// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend, Brain, BrainHistoryEntry, BrainStatus } from "~/backend/types";
import { copy } from "~/copy";

import { BrainTurnLine } from "./turn-line";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const status = (patch: Partial<BrainStatus>): BrainStatus => ({
  kind: "personal", state: "synced", remote: null, branch: "main", ahead: 0, behind: 0, lastSyncAt: Date.now(), conflictFiles: [], merging: false,
  error: null, errorCode: null, errorData: null, repairable: false, fixInNotes: false, unshared: [], notices: [], excluded: [], ...patch,
});

/** The demo, with one brain for the chat's project in the given state, and this chat's turn in its history. */
function backendWith(projectId: string, brain: Partial<BrainStatus>): Backend {
  const demo = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const listed: Brain = { projectId, path: "/brein", status: status(brain), link: null };
  const turn: BrainHistoryEntry = { commit: "abc1234", author: "Jij", at: Date.now(), title: "Beurt", chatId: "c-1", files: ["notitie.md"], created: [], mine: true, kind: null };
  return { ...demo, brains: { ...demo.brains, list: async () => ({ brains: [listed], storage: [] }), history: async () => [turn] } };
}

async function render(backend: Backend, projectId: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <BrainTurnLine projectId={projectId} chatId="c-1" />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const line = () => host.querySelector('[data-testid="brain-turn-line"]');

describe("de regel onder een beurt (C1)", () => {
  it("staat niet in een chat in een project, ook niet als het brein van het project bezig is", async () => {
    for (const state of ["synced", "syncing", "offline"] as const) {
      await render(backendWith("p-offertes", { kind: "shared", remote: "git@gitlab.com:team/brein.git", state, ahead: 1 }), "p-offertes");
      expect(line()).toBeNull();
    }
  });

  it("staat in Mijn agent met een eigen plek online, zonder het woord gedeeld", async () => {
    await render(backendWith("p-mijn-brein", { remote: "git@gitlab.com:ik/mijn-agent.git" }), "p-mijn-brein");
    expect(line()?.textContent).toBe(copy.team.turn.saved);
    expect(line()?.textContent?.toLowerCase()).not.toContain("gedeeld");
  });

  it("zegt in Mijn agent zonder verbinding dat het later bewaard wordt", async () => {
    await render(backendWith("p-mijn-brein", { remote: "git@gitlab.com:ik/mijn-agent.git", state: "offline", ahead: 1 }), "p-mijn-brein");
    expect(line()?.textContent).toBe(copy.team.turn.pending);
  });

  it("staat niet in Mijn agent zonder eigen plek online", async () => {
    await render(backendWith("p-mijn-brein", { remote: null, state: "local_only" }), "p-mijn-brein");
    expect(line()).toBeNull();
  });
});

describe("de teksten onder een beurt", () => {
  it("noemen nergens delen", () => {
    for (const text of Object.values(copy.team.turn)) expect(text.toLowerCase()).not.toMatch(/gedeeld|delen/);
  });
});
