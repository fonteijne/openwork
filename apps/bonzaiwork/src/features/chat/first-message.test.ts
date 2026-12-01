// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

import { createDemoBackend } from "~/backend/demo";
import type { Project, SendInput } from "~/backend/types";
import type { Route } from "~/lib/router";
import { readLocal, writeLocal } from "~/lib/storage";

import { draftKey, startSession } from "./first-message";

const demo = () => createDemoBackend({ empty: false, keyMode: "user", engineV2: false, noPreferred: false });

async function firstProject(backend: ReturnType<typeof demo>): Promise<Project> {
  const [project] = await backend.projects.list();
  if (!project) throw new Error("demo has no projects");
  return project;
}

const input = (model: string): SendInput => ({ text: "Vat de offerte samen", model, agent: null, attachments: [], command: null, skills: [] });

function deps() {
  const remembered: string[] = [];
  const opened: Route[] = [];
  return { remembered, opened, deps: { rememberProject: (projectId: string) => void remembered.push(projectId), open: (route: Route) => void opened.push(route) } };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("startSession", () => {
  it("makes the session, remembers the project, tells the agenda and opens the session", async () => {
    const backend = demo();
    const project = await firstProject(backend);
    const presence = vi.spyOn(backend.agenda, "reportPresence");
    const create = vi.spyOn(backend.chats, "create");
    const { remembered, opened, deps: d } = deps();

    expect(await startSession(backend, project, input("model-a"), d)).toBe(true);

    expect(create).toHaveBeenCalledWith(project.id, { model: "model-a" });
    const chat = await create.mock.results[0]?.value;
    expect(remembered).toEqual([project.id]);
    expect(presence).toHaveBeenCalledWith({ projectId: project.id, name: project.name });
    expect(opened).toEqual([{ name: "project", projectId: project.id, chatId: chat.id }]);
  });

  it("clears the project's new-session draft only for a composer", async () => {
    const backend = demo();
    const project = await firstProject(backend);
    writeLocal(draftKey(project.id, null), "half af");

    await startSession(backend, project, input("model-a"), deps().deps);
    expect(readLocal(draftKey(project.id, null))).toBe("half af");

    await startSession(backend, project, input("model-a"), deps().deps, { fromComposer: true });
    expect(readLocal(draftKey(project.id, null))).toBeNull();
  });

  it("resolves false and opens nothing when the session cannot be made, so the words stay", async () => {
    const backend = demo();
    const project = await firstProject(backend);
    vi.spyOn(backend.chats, "create").mockRejectedValue(new Error("offline"));
    const send = vi.spyOn(backend.chats, "send");
    writeLocal(draftKey(project.id, null), "half af");
    const { remembered, opened, deps: d } = deps();

    expect(await startSession(backend, project, input("model-a"), d, { fromComposer: true })).toBe(false);

    expect(send).not.toHaveBeenCalled();
    expect(remembered).toEqual([]);
    expect(opened).toEqual([]);
    expect(readLocal(draftKey(project.id, null))).toBe("half af");
  });
});
