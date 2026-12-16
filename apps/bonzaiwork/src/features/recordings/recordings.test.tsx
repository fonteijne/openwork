// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend } from "~/backend/types";
import { copy } from "~/copy";

import { RecordingDetailPage } from "./recording-detail-page";
import { RecordingList } from "./recording-list";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

/** The recordings screens themselves: the demo has them off like the real app (A69), these tests turn them on. */
const demo = () => {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  return { ...backend, capabilities: { ...backend.capabilities, recordings: true } };
};
const withoutRecordings = (backend: Backend): Backend => ({ ...backend, capabilities: { ...backend.capabilities, recordings: false } });

async function render(backend: Backend, node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>{node}</BackendProvider>
      </QueryClientProvider>,
    );
  });
  // The demo answers after a short latency; let the queries settle.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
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
});

describe("Gesprekken", () => {
  it("lists every recording across projects with its state and links to the detail", async () => {
    await render(demo(), <RecordingList projectId={null} />);
    const rows = [...host.querySelectorAll<HTMLAnchorElement>('[data-testid="recording-row"]')];
    expect(rows.length).toBe(5);
    expect(rows[0]?.getAttribute("href")).toMatch(/^#\/gesprekken\//);
    expect(host.textContent).toContain(copy.ui2.global.recordings.status.processing);
    expect(host.textContent).toContain(copy.ui2.global.recordings.status.review);
    expect(host.textContent).toContain(copy.ui2.global.recordings.noProject);
  });

  it("lists only the project's recordings in a project", async () => {
    await render(demo(), <RecordingList projectId="p-offertes" />);
    expect(host.querySelectorAll('[data-testid="recording-row"]').length).toBe(2);
    // No "Per project" inside a project.
    expect(host.textContent).not.toContain(copy.ui2.global.recordings.filters.project);
  });

  it("is visible and locked, with the reason, where the backend records nothing (P4)", async () => {
    await render(withoutRecordings(demo()), <RecordingList projectId={null} />);
    const locked = host.querySelector('[data-testid="recordings-locked"]');
    expect(locked?.textContent).toContain(copy.ui2.global.recordings.locked);
    expect(host.querySelector('[data-testid="recording-row"]')).toBeNull();
  });

  it("locks the detail too, without asking the backend", async () => {
    const backend = withoutRecordings(demo());
    await render({ ...backend, recordings: { ...backend.recordings, get: () => Promise.reject(new Error("must not be called")) } }, <RecordingDetailPage recordingId="rec-mertens" />);
    expect(host.querySelector('[data-testid="recordings-locked"]')).not.toBeNull();
  });

  it("shows the report with the review action for a report to check", async () => {
    await render(demo(), <RecordingDetailPage recordingId="rec-mertens" />);
    expect(host.querySelector("h1")?.textContent).toBe("Prijsoverleg Tegelhandel Mertens");
    expect(host.querySelector('[data-testid="recording-review"]')).not.toBeNull();
    expect(host.querySelector(".bw-prose")?.textContent).toContain("Samenvatting");
    expect(host.querySelector('[data-testid="recording-start-session"]')?.hasAttribute("disabled")).toBe(false);
  });

  it("keeps the review slot after the check: the way back sits where the button was", async () => {
    await render(demo(), <RecordingDetailPage recordingId="rec-vandijk" />);
    expect(host.querySelector('[data-testid="recording-review"]')).toBeNull();
    expect(host.querySelector('[data-testid="recording-unreview"]')?.textContent).toContain(copy.ui2.global.recording.markUnreviewed);
  });

  it("names an archived linked project instead of showing Geen project, and says why it cannot start", async () => {
    const backend = demo();
    const archived: Backend = {
      ...backend,
      projects: {
        ...backend.projects,
        list: async () => (await backend.projects.list()).map((project) => (project.id === "p-offertes" ? { ...project, archivedAt: Date.now() } : project)),
      },
    };
    await render(archived, <RecordingDetailPage recordingId="rec-mertens" />);
    expect(host.textContent).toContain(copy.ui2.global.recording.startSessionArchived);
    expect(host.textContent).not.toContain(copy.ui2.global.recording.startSessionNeedsProject);
    expect(host.querySelector('[data-testid="recording-start-session"]')?.hasAttribute("disabled")).toBe(true);
  });

  it("does not double the word Gesprek in the started session's title", () => {
    expect(copy.ui2.global.recording.sessionTitle("Gesprek met Sanne over de schermen")).toBe("Gesprek met Sanne over de schermen");
    expect(copy.ui2.global.recording.sessionTitle("Prijsoverleg Tegelhandel")).toBe("Gesprek: Prijsoverleg Tegelhandel");
  });

  it("cannot start a session from a recording without a project", async () => {
    await render(demo(), <RecordingDetailPage recordingId="rec-maandag" />);
    expect(host.querySelector('[data-testid="recording-review"]')).toBeNull();
    expect(host.querySelector('[data-testid="recording-start-session"]')?.hasAttribute("disabled")).toBe(true);
    expect(host.textContent).toContain(copy.ui2.global.recording.processing);
  });
});
