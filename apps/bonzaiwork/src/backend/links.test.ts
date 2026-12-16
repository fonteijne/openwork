import { describe, expect, it } from "vitest";

import { createLink, distinctClients, linkHost, normalizeClient, normalizeLinkUrl, sortLinks } from "./links";

describe("normalizeLinkUrl", () => {
  it("accepts web pages and adds https:// when it is missing", () => {
    expect(normalizeLinkUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(normalizeLinkUrl("  example.com/pad ")).toBe("https://example.com/pad");
    expect(normalizeLinkUrl("http://localhost:3000")).toBe("http://localhost:3000/");
  });

  it("refuses everything else", () => {
    for (const raw of ["", "   ", "javascript:alert(1)", "file:///etc/hosts", "mailto:a@example.com", "geen link", "intranet", "ftp://example.com"]) {
      expect(normalizeLinkUrl(raw)).toBeNull();
    }
  });
});

describe("links", () => {
  it("names a link after its host without a title", () => {
    expect(createLink({ title: " ", url: "https://www.example.com/x" }, "l1", 5)).toEqual({ id: "l1", title: "example.com", url: "https://www.example.com/x", addedAt: 5 });
    expect(() => createLink({ title: "x", url: "javascript:1" }, "l2", 5)).toThrow(/geen geldige link/);
    expect(linkHost("kapot")).toBe("kapot");
  });

  it("sorts newest first", () => {
    const links = [
      { id: "a", title: "a", url: "https://a.example", addedAt: 1 },
      { id: "b", title: "b", url: "https://b.example", addedAt: 3 },
      { id: "c", title: "c", url: "https://c.example", addedAt: 2 },
    ];
    expect(sortLinks(links).map((link) => link.id)).toEqual(["b", "c", "a"]);
  });
});

describe("clients", () => {
  it("drops empty and duplicate clients and sorts them", () => {
    expect(distinctClients(["Zorginstelling", " ", null, undefined, "Één winkel", "atelier", "Atelier", "Een  bakkerij"])).toEqual(["atelier", "Een bakkerij", "Één winkel", "Zorginstelling"]);
    expect(normalizeClient("  ")).toBeNull();
    expect(normalizeClient(" Een  praktijk ")).toBe("Een praktijk");
  });
});
