import { expect, test } from "bun:test";

import { sharedPathRefusal } from "../src/share.ts";

// --- ronde 7 van de server (bevindingen-ronde7-server.md) -------------------------------------------

test("Z1: een emoji met variatieteken in een pad is gewoon, ook als het team dat pad al heeft; zonder emoji ervoor blijft het geweigerd", () => {
  for (const path of ["⭐️ Favorieten/a.md", "notities/❤️.md", "notities/☺︎ blij.md", "notities/1️⃣ eerst.md"]) {
    expect([path, sharedPathRefusal(path)]).toEqual([path, null]);
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, null]);
  }
  for (const path of ["notities/x️.md", "notities/1️.md", "notities/❤️️.md", "notities/️a.md"]) {
    expect([path, sharedPathRefusal(path, true)]).toEqual([path, "hidden_characters"]);
  }
});
