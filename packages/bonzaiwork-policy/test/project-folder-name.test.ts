import { describe, expect, test } from "bun:test";
import { PROJECT_FOLDER_NAME_MAX, projectFolderName, sameFolderName } from "../src/index.ts";

const folder = (name: string): string | null => {
  const result = projectFolderName(name);
  return result.ok ? result.folderName : null;
};

describe("projectFolderName", () => {
  test("A/B and A-B are one folder", () => {
    expect(folder("A/B")).toBe("A-B");
    expect(folder("A-B")).toBe("A-B");
  });

  test("every unsafe character becomes a hyphen, a run becomes one", () => {
    for (const character of ["\\", "/", ":", "*", "?", "\"", "<", ">", "|", "#", "^", "[", "]", "\u0000", "\u001F", "\u007F", "\t"]) {
      expect(folder(`a${character}b`)).toBe("a-b");
    }
    expect(folder("a\\/:*?\"<>|#^[]b")).toBe("a-b");
    expect(folder("a#^[]|b")).toBe("a-b");
  });

  test("white space is merged and trimmed", () => {
    expect(folder("  Offertes   2026  ")).toBe("Offertes 2026");
  });

  test("dots and spaces at the edges go, repeatedly", () => {
    expect(folder(".verborgen")).toBe("verborgen");
    expect(folder("naam. . .")).toBe("naam");
    expect(folder(" . .naam. . ")).toBe("naam");
  });

  test("empty and only vanishing characters are invalid", () => {
    expect(projectFolderName("")).toEqual({ ok: false, reason: "invalid" });
    expect(projectFolderName("   ")).toEqual({ ok: false, reason: "invalid" });
    expect(projectFolderName("...")).toEqual({ ok: false, reason: "invalid" });
    expect(projectFolderName(". .")).toEqual({ ok: false, reason: "invalid" });
  });

  test("reserved Windows names are invalid, similar names are not", () => {
    for (const name of ["CON", "con", "nul.txt", "com¹", "LPT1", "aux", "PRN", "COM9.log"]) {
      expect(projectFolderName(name)).toEqual({ ok: false, reason: "invalid" });
    }
    expect(folder("Console")).toBe("Console");
    expect(folder("com10")).toBe("com10");
  });

  test("80 code points are fine, 81 are too long", () => {
    expect(PROJECT_FOLDER_NAME_MAX).toBe(80);
    expect(projectFolderName("a".repeat(80)).ok).toBe(true);
    expect(projectFolderName("a".repeat(81))).toEqual({ ok: false, reason: "too_long" });
  });

  test("the limit counts code points, not UTF-16 units", () => {
    const emoji = "😀";
    expect(emoji.length).toBe(2);
    expect(projectFolderName(emoji.repeat(80)).ok).toBe(true);
    expect(projectFolderName(emoji.repeat(81))).toEqual({ ok: false, reason: "too_long" });
  });

  test("NFC: composed and decomposed é give the same folder", () => {
    expect(folder("café")).toBe("café");
    expect(folder("café")).toBe("café");
  });
});

describe("sameFolderName", () => {
  test("ignores case", () => {
    expect(sameFolderName("Alfa", "alfa")).toBe(true);
    expect(sameFolderName("Alfa", "Beta")).toBe(false);
  });

  test("NFC against NFD", () => {
    expect(sameFolderName("café", "café")).toBe(true);
    expect(sameFolderName("Café", "café")).toBe(true);
  });
});
