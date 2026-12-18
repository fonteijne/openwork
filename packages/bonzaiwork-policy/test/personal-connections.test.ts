import { describe, expect, test } from "bun:test";
import { isPersonalConnectionName, PERSONAL_CONNECTION_PREFIX, personalConnectionEngineName, personalConnectionNameOf } from "../src/index.ts";

describe("personal connection names", () => {
  test("the engine name carries the reserved prefix and maps back", () => {
    expect(personalConnectionEngineName("notion")).toBe("my_notion");
    expect(personalConnectionNameOf("my_notion")).toBe("notion");
    expect(personalConnectionNameOf(personalConnectionEngineName("my-crm"))).toBe("my-crm");
  });

  test("a name that is not ours maps to nothing", () => {
    for (const name of ["notion", "openwork-cloud", "breinen", "my_", "my_Not-Valid", "my_a_b", ""]) expect(personalConnectionNameOf(name)).toBeNull();
  });

  test("the prefix cannot be produced by the name rule, so no project connection made in the app can take it", () => {
    expect(PERSONAL_CONNECTION_PREFIX).toContain("_");
    expect(isPersonalConnectionName("my_notion")).toBe(false);
    expect(isPersonalConnectionName("_notion")).toBe(false);
  });

  test("names follow the app's rule and never a route word", () => {
    for (const name of ["notion", "my-crm", "a", "a1-b2", "x".repeat(63)]) expect(isPersonalConnectionName(name)).toBe(true);
    for (const name of ["", "-notion", "Notion", "no tion", "no/tion", "x".repeat(64), "capabilities", "projects"]) expect(isPersonalConnectionName(name)).toBe(false);
  });
});
