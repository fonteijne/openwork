import { useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PERSONAL_PROJECT_NAME } from "@bonzaiwork/policy";

import { keys, startModel, useStatus } from "~/backend/queries";
import { BackendError, type Backend, type ModelChoice, type Project } from "~/backend/types";
import { useBackend } from "~/backend/context";
import { copy } from "~/copy";

import { useProjectDraft } from "../projects/project-form";

/**
 * Makes the personal brain, "Mijn agent" (docs/bonzaiwork/to-do/delen-op-verzoek.md §3a): the first
 * step of the first start, ahead of the first project. Every step asks the server what exists, so
 * an attempt that stopped halfway continues where it stopped and makes nothing twice:
 *   - there is a personal brain: nothing to do;
 *   - there is a project "Mijn agent" that is not a brain (the attempt stopped before it was registered): that one is registered;
 *   - otherwise the project is made first, then registered.
 * Returns the project id of the personal brain. It links no key: the caller does, because the key
 * is the person's to type once.
 */
export async function ensurePersonalBrain(backend: Backend, defaultModel: ModelChoice | null): Promise<string> {
  const { brains } = await backend.brains.list();
  const existing = brains.find((brain) => brain.status.kind === "personal");
  if (existing) return existing.projectId;
  const projects = await backend.projects.list();
  const known = new Set(brains.map((brain) => brain.projectId));
  const leftover = projects.find((project) => project.name === PERSONAL_PROJECT_NAME && project.archivedAt === null && !known.has(project.id));
  try {
    const project =
      leftover ??
      (await backend.projects.createPersonal({
        // The stored name stays Dutch (data); the app shows it as copy.brain.personalName.
        name: PERSONAL_PROJECT_NAME,
        color: "violet",
        icon: "lightbulb",
        // Like every new project: Auto · Executor when the key offers the four.
        defaultModel,
      }));
    await backend.brains.register(project.id);
    return project.id;
  } catch (failure) {
    // The settings the usual message points to are behind this screen: say what is true here instead.
    if (failure instanceof BackendError && failure.code === "folder_required") throw new BackendError("folder_required", copy.onboarding.noFolder, failure.status);
    throw failure;
  }
}

/**
 * The first screen's one action: the personal brain, then the first project, then the key on both
 * (workspace mode; in user mode the one key is linked first and serves them both). The person fills
 * in what they always did (name, starter, key), and the button keeps its one busy label: the steps
 * are not states of their own (DESIGN.md P11). When a step fails the screen says so and the next
 * "Begin" continues from there (`ensurePersonalBrain`, `useProjectDraft.create`).
 *
 * The brains list is refreshed only at the end: the gate in app.tsx lifts as soon as the personal
 * brain and a first project are listed, and the first start must stay on its screen until the key took.
 */
export function useFirstStart() {
  const backend = useBackend();
  const client = useQueryClient();
  const status = useStatus();
  const draft = useProjectDraft();
  // Enter in the key field submits the form even while the button is disabled: one run at a time.
  const running = useRef(false);

  const begin = async (): Promise<Project | null> => {
    if (running.current) return null;
    running.current = true;
    try {
      return await run();
    } finally {
      running.current = false;
    }
  };

  // Only with the brains: the screen does not start without them (onboarding.tsx).
  const run = async (): Promise<Project | null> => {
    // The first project is a werkmap in Mijn agent, so the personal brain comes first.
    const project = await draft.create({ requireKey: true, before: async () => [await ensurePersonalBrain(backend, startModel(status.data, null))] });
    if (!project) return null;
    // The list the gate reads, after the projects it counts.
    await client.invalidateQueries({ queryKey: keys.brains });
    return project;
  };

  return { draft, begin };
}
