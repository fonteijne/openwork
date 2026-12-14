import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { containingBrain, createBrainActivity, folderContains } from "../src/brain-activity.ts";

test("welk brein bevat een workspace: zichzelf, anders het dichtstbijzijnde erboven, anders geen", () => {
  const brains = [{ id: "mijn", path: "/home/anna/Mijn agent" }, { id: "sales", path: "/home/anna/Mijn agent/10 Projects/Sales" }];
  const at = (id: string, path: string) => containingBrain({ id, path }, brains, "linux");
  expect(at("mijn", "/home/anna/Mijn agent")).toBe("mijn");
  expect(at("alfa", "/home/anna/Mijn agent/10 Projects/Alfa")).toBe("mijn");
  expect(at("werk", "/home/anna/Mijn agent/10 Projects/Sales/werk/")).toBe("sales");
  // A sibling whose name starts with the brain's is not in it.
  expect(at("kopie", "/home/anna/Mijn agent kopie")).toBe(null);
  expect(at("los", "/home/anna/Los")).toBe(null);
  expect(folderContains("/home/anna/Mijn agent", "/home/anna/Mijn agent/../Los", "linux")).toBe(false);
});

test("op Windows telt geen hoofdletter en geen soort schuine streep", () => {
  const brains = [{ id: "mijn", path: "C:\\Users\\anna\\Mijn agent" }];
  expect(containingBrain({ id: "alfa", path: "c:/users/Anna/mijn agent/10 Projects/Alfa" }, brains, "win32")).toBe("mijn");
  expect(containingBrain({ id: "kopie", path: "C:\\Users\\anna\\Mijn agent kopie" }, brains, "win32")).toBe(null);
  expect(containingBrain({ id: "ander", path: "D:\\Users\\anna\\Mijn agent\\Alfa" }, brains, "win32")).toBe(null);
});

test("echte paden: een werkmap via een link naar de map van het brein hoort bij dat brein", async () => {
  const root = await mkdtemp(join(tmpdir(), "brain-activity-"));
  try {
    const brain = join(root, "Mijn agent");
    await mkdir(join(brain, "10 Projects", "Alfa"), { recursive: true });
    await symlink(join(brain, "10 Projects", "Alfa"), join(root, "Alfa-link"));
    const workspaces = [{ id: "mijn", path: brain }, { id: "alfa", path: join(root, "Alfa-link") }];
    const activity = createBrainActivity({
      host: () => ({ workspaces: () => workspaces, runningSessions: async () => [] }),
      brains: () => [{ id: "mijn", path: brain }],
      platform: "linux", quietMs: 10, announcedGraceMs: 10, tracked: () => true, quiet: async () => {},
    });
    expect(activity.brainOf("alfa")).toBe(null);
    await activity.refresh();
    expect(activity.brainOf("alfa")).toBe("mijn");
    expect(activity.scopeOf("onbekend")).toBe("onbekend");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
