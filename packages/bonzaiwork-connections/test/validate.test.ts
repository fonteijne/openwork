import { describe, expect, test } from "bun:test";
import { readName, readTarget } from "../src/validate.ts";

describe("readName", () => {
  test("takes the app's name rule and refuses route words and the engine prefix", () => {
    expect(readName("notion").ok).toBe(true);
    for (const name of ["", "Notion", "my_notion", "capabilities", "projects", "a b", 3, null]) expect(readName(name).ok).toBe(false);
  });
});

describe("readTarget", () => {
  test("an online service is an address", () => {
    expect(readTarget({ kind: "remote", url: "https://mcp.example.test/mcp" })).toEqual({ ok: true, value: { kind: "remote", url: "https://mcp.example.test/mcp" } });
    expect(readTarget({ name: "x", kind: "remote", url: "http://127.0.0.1:9/mcp" }).ok).toBe(true);
  });

  test("a program is a command of parts", () => {
    expect(readTarget({ kind: "local", command: ["npx", "-y", "some server"] })).toEqual({ ok: true, value: { kind: "local", command: ["npx", "-y", "some server"] } });
  });

  test("bad addresses are refused", () => {
    for (const url of ["", " https://a.test", "ftp://a.test", "https://a.test/ x", "https://user:secret@a.test/mcp", "https://", "not a url", 5, undefined, `https://a.test/${"x".repeat(2100)}`]) {
      expect(readTarget({ kind: "remote", url }).ok).toBe(false);
    }
  });

  test("bad commands are refused", () => {
    for (const command of [[], [""], ["ok", " "], ["a\nb"], "npx x", Array.from({ length: 33 }, () => "x"), [1]]) expect(readTarget({ kind: "local", command }).ok).toBe(false);
  });

  test("a kind carries its own field only", () => {
    expect(readTarget({ kind: "remote", url: "https://a.test", command: ["x"] }).ok).toBe(false);
    expect(readTarget({ kind: "local", command: ["x"], url: "https://a.test" }).ok).toBe(false);
    expect(readTarget({ kind: "other" }).ok).toBe(false);
  });

  test("headers, variables, sign-in settings and keys cannot be stored (AC-18)", () => {
    for (const extra of [{ headers: { authorization: "Bearer x" } }, { environment: { TOKEN: "x" } }, { oauth: false }, { apiKey: "x" }, { enabled: false }]) {
      const result = readTarget({ kind: "remote", url: "https://a.test", ...extra });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.code).toBe("unsupported_field");
    }
  });
});
