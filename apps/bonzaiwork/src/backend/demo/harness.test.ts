import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { headDescription } from "@bonzaiwork/harness/items";

import { DEMO_HARNESS, DEMO_HARNESS_VERSION } from "./harness";

const ROOT = join(__dirname, "../../../../../packages/bonzaiwork-harness");

describe("de werkwijzen in de demo (slotronde, principes rij 2)", () => {
  it("zijn de bestanden van de harness zelf: elke beschrijving staat zo in het bestand", () => {
    const commands = readdirSync(join(ROOT, "harness/commands")).map((file) => file.replace(/\.md$/, ""));
    for (const name of commands) {
      const item = DEMO_HARNESS.find((entry) => entry.kind === "command" && entry.name === name);
      expect(item?.description).toBe(headDescription(readFileSync(join(ROOT, "harness/commands", `${name}.md`), "utf8")));
      expect(item?.description).not.toBe("");
    }
    // `/share` is `/delen` under a second name.
    expect(DEMO_HARNESS.find((entry) => entry.name === "share")?.description).toBe(DEMO_HARNESS.find((entry) => entry.name === "delen")?.description);
    expect(DEMO_HARNESS.find((entry) => entry.kind === "skill")?.name).toBe("brein-mensen");
    expect(DEMO_HARNESS.find((entry) => entry.kind === "agent")?.name).toBe("agent");
    expect(DEMO_HARNESS_VERSION).toBe(JSON.parse(readFileSync(join(ROOT, "harness.json"), "utf8")).version);
  });
});
