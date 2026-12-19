import { HARNESS_ALIASES } from "@bonzaiwork/harness/items";
import { describe, expect, it } from "vitest";

import { isShareCommand, methodName } from "./harness-model";

describe("tweede namen van een werkwijze (G107)", () => {
  it("volgt de lijst van tweede namen van de harness", () => {
    expect(HARNESS_ALIASES.get("commands/share.md")).toBe("commands/delen.md");
    expect(isShareCommand("share")).toBe(true);
    expect(isShareCommand("delen")).toBe(true);
    expect(isShareCommand("dromen")).toBe(false);
    expect(methodName("share")).toBe(methodName("delen"));
  });
});
