// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";

import { writeLocalJson } from "~/lib/storage";

import { createDemoBrains } from "./brains";

afterEach(() => window.localStorage.clear());

describe("demo: een opgeslagen staat van vóór de soort shared (G37)", () => {
  it("begint opnieuw in plaats van de oude soort te lezen", async () => {
    writeLocalJson("oud.brains.normaal", {
      version: 7,
      brains: { "p-offertes": { kind: "project", state: "synced", path: "/x", remote: "git@gitlab.com:a/b.git" } },
      history: {}, layerFiles: {}, author: null, proposals: [], shares: [], verified: {},
    });
    const brains = createDemoBrains({ now: Date.now(), storageKey: "oud", search: "", empty: false, projectPath: (projectId) => `/p/${projectId}` });
    expect((await brains.list()).brains.find((brain) => brain.projectId === "p-offertes")?.status.kind).toBe("shared");
  });
});
