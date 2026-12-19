import { describe, expect, it } from "vitest";

import { comparableCode } from "./host-key";

describe("de code van een server om te vergelijken (G96)", () => {
  it("toont alleen het deel vanaf SHA256:, zonder lengte, servernaam en soort", () => {
    expect(comparableCode("256 SHA256:Q7dKx2mVb9 [git.voorbeeld.nl]:2222 (ED25519)")).toBe("SHA256:Q7dKx2mVb9");
    expect(comparableCode("SHA256:abc")).toBe("SHA256:abc");
  });

  it("toont een regel zonder zo'n code heel", () => {
    expect(comparableCode("iets anders")).toBe("iets anders");
  });
});
