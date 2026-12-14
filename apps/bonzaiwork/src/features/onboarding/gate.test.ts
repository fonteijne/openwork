import { describe, expect, it } from "vitest";

import type { Brain, Project } from "~/backend/types";

import { needsFirstStart } from "./gate";

const project = (id: string): Project => ({
  id, name: id, path: `/map/${id}`, description: null, color: "jade", icon: "folder", pinned: false, archivedAt: null,
  key: { hasKey: true, keyHint: null }, defaultModel: null, allowedModels: null, client: null, visibility: "private",
});
const brain = (projectId: string, kind: "project" | "personal"): Brain => ({
  projectId, path: `/map/${projectId}`,
  status: { kind, state: "local_only", mode: "auto", remote: null, branch: "main", ahead: 0, behind: 0, lastSyncAt: null, conflictFiles: [], conflictBy: null, merging: false, error: null, repairable: false, fixInNotes: false, pendingTrust: [], unshared: [], warnings: [], excluded: [], proposal: null },
});

describe("de poort van de eerste start", () => {
  it("blijft dicht tot het persoonlijke brein er is, ook als er al een project is", () => {
    expect(needsFirstStart({ brainsOn: true, brains: [], projects: [] })).toBe(true);
    expect(needsFirstStart({ brainsOn: true, brains: [], projects: [project("a")] })).toBe(true);
    expect(needsFirstStart({ brainsOn: true, brains: [brain("t", "project")], projects: [project("t")] })).toBe(true);
  });

  it("blijft dicht tot er een project is naast het persoonlijke brein, dat zelf ook een project is", () => {
    expect(needsFirstStart({ brainsOn: true, brains: [brain("me", "personal")], projects: [project("me")] })).toBe(true);
    expect(needsFirstStart({ brainsOn: true, brains: [brain("me", "personal")], projects: [project("me"), project("a")] })).toBe(false);
  });

  it("gaat open met alleen een gewoon project als het persoonlijke brein er is", () => {
    expect(needsFirstStart({ brainsOn: true, brains: [brain("me", "personal"), brain("t", "project")], projects: [project("me"), project("t")] })).toBe(false);
  });

  it("wacht op wat nog niet bekend is: een haperende lijst stuurt niemand terug naar het eerste scherm", () => {
    expect(needsFirstStart({ brainsOn: true, brains: undefined, projects: [project("a")] })).toBe(false);
    expect(needsFirstStart({ brainsOn: true, brains: [], projects: undefined })).toBe(false);
  });

  it("blijft zoals het was waar de server geen breinen heeft: alleen zonder project", () => {
    expect(needsFirstStart({ brainsOn: false, brains: undefined, projects: [] })).toBe(true);
    expect(needsFirstStart({ brainsOn: false, brains: undefined, projects: [project("a")] })).toBe(false);
  });
});
