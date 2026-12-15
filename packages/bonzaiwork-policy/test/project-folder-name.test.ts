import { describe, expect, test } from "bun:test";
import { folderNameProblem, PROJECT_FOLDER_NAME_MAX, projectFolderName, sameFolderName } from "../src/index.ts";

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
    for (const name of ["CON", "con", "nul.txt", "com¹", "LPT1", "aux", "PRN", "COM9.log", "CONIN$", "conout$.md", "CONIN$ .txt"]) {
      expect(projectFolderName(name)).toEqual({ ok: false, reason: "invalid" });
    }
    expect(folder("Console")).toBe("Console");
    expect(folder("Con.txt notes")).toBe(null);
    expect(folder("Contoso.txt")).toBe("Contoso.txt");
    expect(folder("com10")).toBe("com10");
    expect(folder("CONIN")).toBe("CONIN");
    expect(folder("conout$x")).toBe("conout$x");
  });

  test("a reserved name with spaces before the extension is invalid too", () => {
    for (const name of ["con .txt", "NUL .log", "com1 .md", "aux . txt"]) {
      expect(projectFolderName(name)).toEqual({ ok: false, reason: "invalid" });
    }
  });

  test("a name of only invisible characters is invalid: a folder needs a letter or a digit", () => {
    for (const name of ["\u200B", "\u0085", "\u200B\u200C\u200D", "\u2060", "\uFEFF", "-", "- _ -", "—"]) {
      expect(projectFolderName(name)).toEqual({ ok: false, reason: "invalid" });
    }
    expect(folder("\u200Ba")).toBe("\u200Ba");
    expect(folder("2026")).toBe("2026");
    expect(folder("日本")).toBe("日本");
    // Only emoji: nothing to read as a name either.
    expect(projectFolderName("😀")).toEqual({ ok: false, reason: "invalid" });
  });

  test("80 code points are fine, 81 are too long", () => {
    expect(PROJECT_FOLDER_NAME_MAX).toBe(80);
    expect(projectFolderName("a".repeat(80)).ok).toBe(true);
    expect(projectFolderName("a".repeat(81))).toEqual({ ok: false, reason: "too_long" });
  });

  test("the limit counts code points, not UTF-16 units", () => {
    const emoji = "😀";
    expect(emoji.length).toBe(2);
    expect(projectFolderName(`a${emoji.repeat(79)}`).ok).toBe(true);
    expect(projectFolderName(`a${emoji.repeat(80)}`)).toEqual({ ok: false, reason: "too_long" });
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

describe("folderNameProblem", () => {
  test("says which rule a name breaks, and is null exactly when projectFolderName keeps the name as it is", () => {
    const cases: Array<[string, string | null]> = [
      ["Notities", null], ["Offertes 2026", null], ["Café", null], ["日本", null], ["a".repeat(80), null], ["todo~1", null],
      ["Cafe\u0301", "not_nfc"], ["a:b", "characters"], ["a#b", "characters"], ["a\tb", "characters"], ["a\\b", "characters"],
      ["a  b", "spaces"], ["a\u00a0b", "spaces"], [" a", "edges"], ["a.", "edges"], [".a", "edges"], ["-", "no_letters"], ["", "no_letters"],
      ["con", "reserved"], ["CONIN$", "reserved"], ["nul .md", "reserved"], ["a".repeat(81), "too_long"],
    ];
    for (const [name, problem] of cases) expect([name, folderNameProblem(name)]).toEqual([name, problem]);
    for (const [name] of cases) expect([name, folderNameProblem(name) === null]).toEqual([name, folder(name) === name]);
  });
});
