import { afterEach, describe, expect, it, vi } from "vitest";

import { closeTab, dropTabs, MAX_TABS, moveTab, neighbourOf, openTab, parseStoredTabs, renameTab, stepTarget, type SessionTab } from "./tabs-model";

const tab = (chatId: string, title = `Sessie ${chatId}`, projectId = "p-offertes"): SessionTab => ({ projectId, chatId, title });
const ids = (tabs: SessionTab[]) => tabs.map((entry) => entry.chatId);

describe("session tabs (UI v2 §4)", () => {
  it("adds a new tab at the end", () => {
    expect(ids(openTab([], tab("a")))).toEqual(["a"]);
    expect(ids(openTab([tab("a"), tab("b")], tab("c")))).toEqual(["a", "b", "c"]);
  });

  it("never reorders an existing tab, and only updates its title", () => {
    const tabs = [tab("a"), tab("b"), tab("c")];
    const next = openTab(tabs, tab("a", "Nieuwe titel"));
    expect(ids(next)).toEqual(["a", "b", "c"]);
    expect(next[0]?.title).toBe("Nieuwe titel");
    expect(tabs[0]?.title).toBe("Sessie a");
  });

  it("keeps the same list when an open tab is opened again unchanged", () => {
    const tabs = [tab("a"), tab("b")];
    expect(openTab(tabs, tab("b"))).toBe(tabs);
  });

  it("drops the oldest other tab when a tab past the maximum opens", () => {
    const full = Array.from({ length: MAX_TABS }, (_, at) => tab(`t${at}`));
    const next = openTab(full, tab("new"));
    expect(next).toHaveLength(MAX_TABS);
    expect(next[0]?.chatId).toBe("t1");
    expect(next.at(-1)?.chatId).toBe("new");
    // Re-opening a tab that is already there never drops anything.
    expect(openTab(full, tab("t0", "Andere titel"))).toHaveLength(MAX_TABS);
    expect(ids(openTab([tab("a"), tab("b")], tab("c"), 2))).toEqual(["b", "c"]);
  });

  it("closing returns the right neighbour, else the left, else null", () => {
    const tabs = [tab("a"), tab("b"), tab("c")];
    const middle = closeTab(tabs, "b");
    expect(ids(middle.tabs)).toEqual(["a", "c"]);
    expect(middle.next?.chatId).toBe("c");
    expect(closeTab(tabs, "c").next?.chatId).toBe("b");
    expect(closeTab([tab("a")], "a")).toEqual({ tabs: [], next: null });
    const missing = closeTab(tabs, "zz");
    expect(missing.next).toBeNull();
    expect(missing.tabs).toBe(tabs);
    expect(neighbourOf(tabs, 0)?.chatId).toBe("b");
    expect(neighbourOf(tabs, 5)).toBeNull();
  });

  it("renames and drops tabs", () => {
    const tabs = [tab("a"), tab("b", "Oud", "p-marketing"), tab("c")];
    expect(renameTab(tabs, "b", "Nieuw")[1]?.title).toBe("Nieuw");
    expect(renameTab(tabs, "zz", "Nieuw")).toBe(tabs);
    expect(ids(dropTabs(tabs, (entry) => entry.projectId === "p-marketing"))).toEqual(["a", "c"]);
    expect(dropTabs(tabs, () => false)).toBe(tabs);
  });

  it("moves a tab and ignores indexes out of range", () => {
    const tabs = [tab("a"), tab("b"), tab("c"), tab("d")];
    expect(ids(moveTab(tabs, 0, 2))).toEqual(["b", "c", "a", "d"]);
    expect(ids(moveTab(tabs, 3, 0))).toEqual(["d", "a", "b", "c"]);
    expect(ids(moveTab(tabs, 1, 99))).toEqual(["a", "c", "d", "b"]);
    expect(moveTab(tabs, 9, 0)).toBe(tabs);
    expect(moveTab(tabs, -1, 0)).toBe(tabs);
    expect(moveTab(tabs, 2, 2)).toBe(tabs);
  });

  it("steps a tab one place left or right, never past an end", () => {
    const tabs = [tab("a"), tab("b"), tab("c")];
    expect(stepTarget(tabs, "b", -1)).toEqual({ from: 1, to: 0 });
    expect(stepTarget(tabs, "b", 1)).toEqual({ from: 1, to: 2 });
    expect(stepTarget(tabs, "a", -1)).toBeNull();
    expect(stepTarget(tabs, "c", 1)).toBeNull();
    expect(stepTarget(tabs, "zz", 1)).toBeNull();
  });

  it("reads stored tabs defensively", () => {
    expect(parseStoredTabs(null)).toEqual([]);
    expect(parseStoredTabs("x")).toEqual([]);
    expect(parseStoredTabs({ tabs: [] })).toEqual([]);
    expect(parseStoredTabs([{ projectId: "p", chatId: "c" }])).toEqual([]);
    expect(parseStoredTabs([{ projectId: "p", chatId: 3, title: "t" }])).toEqual([]);
    expect(parseStoredTabs([{ projectId: "", chatId: "c", title: "t" }])).toEqual([]);
    expect(parseStoredTabs([tab("a"), { ...tab("b"), extra: true }, tab("a", "dubbel")])).toEqual([tab("a"), tab("b")]);
    const many = Array.from({ length: MAX_TABS + 3 }, (_, at) => tab(`t${at}`));
    const parsed = parseStoredTabs(many);
    expect(parsed).toHaveLength(MAX_TABS);
    expect(parsed[0]?.chatId).toBe("t3");
  });
});

describe("the tabs store", () => {
  function memoryStorage(initial: Record<string, string> = {}) {
    const data = new Map(Object.entries(initial));
    return {
      data,
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    };
  }

  async function loadStore(initial: Record<string, string> = {}) {
    const localStorage = memoryStorage(initial);
    vi.stubGlobal("window", { localStorage });
    vi.resetModules();
    const module = await import("./tabs-store");
    return { ...module, localStorage };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("restores valid tabs, persists changes under bonzaiwork.tabs.v1 and closes without archiving", async () => {
    const { useTabs, TABS_KEY, localStorage } = await loadStore({ "bonzaiwork.tabs.v1": JSON.stringify([tab("a"), tab("b")]) });
    expect(TABS_KEY).toBe("bonzaiwork.tabs.v1");
    expect(ids(useTabs.getState().tabs)).toEqual(["a", "b"]);
    useTabs.getState().open(tab("c"));
    expect(JSON.parse(localStorage.data.get(TABS_KEY) ?? "[]")).toEqual([tab("a"), tab("b"), tab("c")]);
    expect(useTabs.getState().close("b")?.chatId).toBe("c");
    useTabs.getState().rename("a", "Hernoemd");
    useTabs.getState().move(1, 0);
    expect(useTabs.getState().tabs).toEqual([tab("c"), tab("a", "Hernoemd")]);
    useTabs.getState().drop((entry) => entry.chatId === "c");
    expect(JSON.parse(localStorage.data.get(TABS_KEY) ?? "[]")).toEqual([tab("a", "Hernoemd")]);
  });

  it("starts empty when the stored value has the wrong shape", async () => {
    const { useTabs } = await loadStore({ "bonzaiwork.tabs.v1": JSON.stringify([{ chatId: 1 }]) });
    expect(useTabs.getState().tabs).toEqual([]);
    const broken = await loadStore({ "bonzaiwork.tabs.v1": "{niet json" });
    expect(broken.useTabs.getState().tabs).toEqual([]);
  });
});
