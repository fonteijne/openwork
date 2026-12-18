import { describe, expect, it } from "vitest";

import { copy } from "~/copy";

import { brainAuthorLine } from "./updates-tab";

describe("Updates: wie het brein van het team veranderde (U1)", () => {
  it("zegt Jij bij een wijziging van de gebruiker zelf, ook onder een andere naam", () => {
    expect(brainAuthorLine({ author: "Een andere naam", mine: true })).toBe(copy.team.updates.mine);
    expect(copy.team.updates.mine.startsWith("You ")).toBe(true);
  });

  it("noemt anders de naam", () => {
    expect(brainAuthorLine({ author: "Een collega", mine: false })).toBe(copy.team.updates.theirs("Een collega"));
    expect(brainAuthorLine({ author: "Een collega", mine: false }).startsWith("Een collega ")).toBe(true);
  });
});
