// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";

import { forgetStorageSeen, markStorageSeen, storageSeen } from "./storage-seen";

afterEach(() => window.localStorage.clear());

describe("een melding over de eigen bestanden van de server, één keer (G82, G89)", () => {
  it("blijft weg na Begrepen, zolang de server haar noemt", () => {
    markStorageSeen("storage:brains.json:restored");
    forgetStorageSeen(new Set(["storage:brains.json:restored"]));
    expect(storageSeen("storage:brains.json:restored")).toBe(true);
  });

  it("komt terug na een latere start waarin hetzelfde gebeurt", () => {
    markStorageSeen("storage:brains.json:restored");
    // A start without trouble: the server lists nothing.
    forgetStorageSeen(new Set());
    expect(storageSeen("storage:brains.json:restored")).toBe(false);
  });
});
