import { describe, expect, it, vi } from "vitest";

import { chord, chordShown, matchShortcut, SHORTCUTS } from "./shortcuts";

// A keyboard without ⌘ (Ctrl), also when the tests run on a Mac: vitest runs this before the imports above (G123).
vi.hoisted(() => {
  vi.stubGlobal("navigator", { platform: "Linux x86_64", userAgent: "" });
});

const press = (code: string, extra: Partial<Parameters<typeof matchShortcut>[0]> = {}) =>
  matchShortcut({ metaKey: false, ctrlKey: true, altKey: false, shiftKey: false, code, key: "", ...extra });

describe("shortcuts table (brief §4)", () => {
  it("has one entry per chord", () => {
    const seen = new Set(SHORTCUTS.map((entry) => `${entry.code}${entry.shift ? "+shift" : ""}`));
    expect(seen.size).toBe(SHORTCUTS.length);
  });

  it("matches the platform modifier and the physical key", () => {
    expect(press("KeyK")?.id).toBe("search");
    expect(press("KeyN")?.id).toBe("newChat");
    expect(press("KeyN", { shiftKey: true })?.id).toBe("newProject");
    expect(press("Slash")?.id).toBe("sidebar");
    expect(press("Slash", { shiftKey: true })?.id).toBe("shortcuts");
    expect(press("BracketLeft")?.id).toBe("back");
    expect(press("Digit3")?.id).toBe("project3");
    expect(press("Digit0")?.id).toBe("home");
    expect(press("KeyW", { shiftKey: true })?.id).toBe("closeTab");
    expect(press("KeyW")).toBeNull();
    expect(press("BracketRight", { shiftKey: true })?.id).toBe("nextTab");
    expect(press("BracketLeft", { shiftKey: true })?.id).toBe("prevTab");
    expect(press("BracketLeft")?.id).toBe("back");
  });

  it("ignores alt and the wrong modifier", () => {
    expect(press("KeyK", { altKey: true })).toBeNull();
    expect(press("KeyK", { ctrlKey: false, metaKey: true })).toBeNull();
    expect(press("KeyK", { ctrlKey: false })).toBeNull();
  });

  it("falls back to the key when the code is unknown", () => {
    expect(press("", { key: "k" })?.id).toBe("search");
  });

  it("has no dead Details chord any more (UI v2 has no Details column)", () => {
    expect(press("Backslash")).toBeNull();
  });

  it("shows browser-reserved tab chords only in the desktop app", () => {
    expect(chordShown("closeTab", false)).toBe(false);
    expect(chordShown("nextTab", false)).toBe(false);
    expect(chordShown("prevTab", false)).toBe(false);
    expect(chordShown("closeTab", true)).toBe(true);
    expect(chordShown("search", false)).toBe(true);
  });

  it("formats chords for the platform", () => {
    expect(chord("search")).toBe("Ctrl+K");
    expect(chord("newProject")).toBe("Ctrl+Shift+N");
    expect(chord("closeTab")).toBe("Ctrl+Shift+W");
  });
});
