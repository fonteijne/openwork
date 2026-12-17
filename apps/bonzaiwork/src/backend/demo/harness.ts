import { harnessItemsFrom, type HarnessItem as HarnessFile } from "@bonzaiwork/harness/items";

import manifest from "../../../../../packages/bonzaiwork-harness/harness.json";
import type { HarnessItem, HarnessItemKind } from "../types";

/**
 * The BonzaiWork-onderdelen in the demo, made from the files of the harness itself with the harness's own code
 * (`@bonzaiwork/harness/items`): names, descriptions, second names and order as the server has them.
 */
const PREFIX = "../../../../../packages/bonzaiwork-harness/harness/";
const FILES = import.meta.glob<string>("../../../../../packages/bonzaiwork-harness/harness/**/*", { query: "?raw", import: "default", eager: true });

/** The version the harness ships now; an unchanged copy in a brain is that version. */
export const DEMO_HARNESS_VERSION: string = manifest.version;

function listed(item: HarnessFile): item is HarnessFile & { kind: HarnessItemKind } {
  return item.kind !== "template";
}

export const DEMO_HARNESS: readonly HarnessItem[] = harnessItemsFrom(new Map(Object.entries(FILES).map(([path, text]) => [path.slice(PREFIX.length), text])))
  .filter(listed)
  .map((item) => ({ kind: item.kind, name: item.name, source: "bundled", version: DEMO_HARNESS_VERSION, description: item.description }));
