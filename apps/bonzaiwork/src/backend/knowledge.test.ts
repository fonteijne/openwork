import { expect, it, vi } from "vitest";

import { createDemoBackend } from "./demo";
import { NO_KNOWLEDGE, visibleAttentionItems, visibleBrainStatus } from "./knowledge";
import { limitToday } from "./knowledge-backend";
import type { AttentionItem, BrainStatus } from "./types";

const backend = () => createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });

it("keeps failures to save local history visible without showing a private remote", async () => {
  const brain = (await backend().brains.list()).brains.find(({ status }) => status.kind === "personal");
  if (!brain) throw new Error("The fixture has no personal brain");
  const local: BrainStatus = {
    ...brain.status, remote: null, state: "error", errorCode: "secret", error: "History could not be saved",
    errorData: { secrets: [{ path: "Notes/example.md" }] }, fixInNotes: true,
  };
  expect(visibleBrainStatus(local, NO_KNOWLEDGE)).toMatchObject({
    state: "error", errorCode: "secret", errorData: local.errorData, remote: null, fixInNotes: true, repairable: false,
  });
  const item: AttentionItem = { kind: "brain", projectId: brain.projectId, state: "error", at: Date.now() };
  expect(visibleAttentionItems([item], NO_KNOWLEDGE, [{ ...brain, status: local }])).toEqual([item]);
  const remote: BrainStatus = { ...local, remote: "git@example.invalid:fixture/notes.git", errorCode: "no_access" };
  expect(visibleBrainStatus(remote, NO_KNOWLEDGE)).toMatchObject({ state: "local_only", remote: null, errorCode: null });
  expect(visibleAttentionItems([item], NO_KNOWLEDGE, [{ ...brain, status: remote }])).toEqual([]);
});

it("does not show or decide a cached day plan with hidden team blocks", async () => {
  const today = backend().today;
  const view = await today.view();
  const decidePlan = vi.fn(today.decidePlan);
  const limited = limitToday({ ...today, decidePlan, view: async () => ({ ...view, plan: {
    date: "2026-12-18", top: [], approved: false,
    blocks: [{ start: "10:00", end: "11:00", label: "Old team task", todoId: "team-hidden" }],
  } }) }, false);
  expect((await limited.view()).plan).toBeNull();
  await expect(limited.decidePlan("approve")).rejects.toBeDefined();
  await expect(limited.decidePlan("drop")).rejects.toBeDefined();
  expect(decidePlan).not.toHaveBeenCalled();
});
