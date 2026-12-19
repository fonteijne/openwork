import { describe, expect, test } from "bun:test";

import { readSuggestions } from "../src/suggestions.ts";

const entry = (over: Record<string, unknown> = {}) => ({ name: "tickets", label: "Tickets", url: "https://mcp.example.test/tickets/mcp", ...over });
const read = (value: unknown) => readSuggestions(JSON.stringify(value));

describe("readSuggestions", () => {
  test("unset or blank is none, and no problem", () => {
    expect(readSuggestions(undefined)).toEqual({ suggestions: [], problems: [] });
    expect(readSuggestions("  \n")).toEqual({ suggestions: [], problems: [] });
  });

  test("keeps the usable entries in the given order", () => {
    const wiki = entry({ name: "wiki", label: "Wiki", url: "https://mcp.example.test/wiki/mcp" });
    expect(read([entry(), wiki])).toEqual({ suggestions: [entry(), wiki], problems: [] });
  });

  test("trims the label and keeps the address as given", () => {
    expect(read([entry({ label: "  Tickets  " })]).suggestions).toEqual([entry()]);
  });

  test("drops an entry that is not usable and names only its place, never its content", () => {
    const secret = "https://private.example.test/very-secret-path";
    const result = read([
      entry(),
      entry({ name: "Bad Name", url: secret }),
      entry({ name: "no-label", label: " ", url: secret }),
      entry({ name: "no-address", url: "not a url" }),
      entry({ name: "with-login", url: "https://user:pass@mcp.example.test/mcp" }),
      entry({ name: "extra", headers: { authorization: "token" } }),
      "text",
      null,
    ]);
    expect(result.suggestions).toEqual([entry()]);
    expect(result.problems).toHaveLength(7);
    expect(result.problems.map((problem) => problem.split(" ").slice(0, 2).join(" "))).toEqual(["Suggestion 2", "Suggestion 3", "Suggestion 4", "Suggestion 5", "Suggestion 6", "Suggestion 7", "Suggestion 8"]);
    expect(result.problems.join("\n")).not.toContain("secret");
    expect(result.problems.join("\n")).not.toContain("token");
  });

  test("a service is reached over https; plain http only on this computer", () => {
    const result = read([
      entry({ name: "plain", url: "http://mcp.example.test/mcp" }),
      entry({ name: "local", url: "http://127.0.0.1:4010/mcp" }),
      entry({ name: "localhost", url: "http://localhost:4010/mcp" }),
    ]);
    expect(result.suggestions.map((suggestion) => suggestion.name)).toEqual(["local", "localhost"]);
    expect(result.problems).toEqual(["Suggestion 1 must use https."]);
  });

  test("a name is used once", () => {
    const result = read([entry(), entry({ label: "Again" })]);
    expect(result.suggestions).toEqual([entry()]);
    expect(result.problems).toEqual(["Suggestion 2 repeats an earlier name."]);
  });

  test("a label is 1 to 40 characters without control characters", () => {
    const result = read([entry({ name: "long", label: "x".repeat(41) }), entry({ name: "control", label: "a\u0007b" }), entry({ name: "fine", label: "x".repeat(40) })]);
    expect(result.suggestions.map((suggestion) => suggestion.name)).toEqual(["fine"]);
    expect(result.problems).toHaveLength(2);
  });

  test("text that is not JSON, or not a list, gives nothing and says so", () => {
    expect(readSuggestions("{oops").suggestions).toEqual([]);
    expect(readSuggestions("{oops").problems).toEqual(["BONZAIWORK_SUGGESTED_CONNECTIONS is not valid JSON."]);
    expect(readSuggestions(JSON.stringify(entry()))).toEqual({ suggestions: [], problems: ["BONZAIWORK_SUGGESTED_CONNECTIONS must be a JSON list."] });
  });

  test("uses the first 24 and says so", () => {
    const many = Array.from({ length: 26 }, (_, index) => entry({ name: `service-${index}`, label: `Service ${index}` }));
    const result = read(many);
    expect(result.suggestions).toHaveLength(24);
    expect(result.problems).toEqual(["Only the first 24 suggestions are used."]);
  });
});
