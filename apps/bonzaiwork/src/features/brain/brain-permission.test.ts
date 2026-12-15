import { describe, expect, it } from "vitest";

import type { Message, PermissionRequest, ToolPart } from "~/backend/types";
import { describeTool } from "~/lib/tools";

import { brainOfRequest, isBrainRead, userNamedBrain } from "./brain-permission";

const tool = (name: string, input: Record<string, unknown>, status: ToolPart["status"] = "running"): ToolPart => ({
  type: "tool", id: name, tool: name, status, input, output: null, error: null, startedAt: null, endedAt: null, childChatId: null,
});
const message = (role: Message["role"], parts: Message["parts"]): Message => ({
  id: `${role}-${parts.length}`, chatId: "c", role, createdAt: 0, completedAt: null, parts, model: null, tokens: null, error: null,
});
const request: PermissionRequest = { id: "p", chatId: "c", action: "breinen_brein_lezen", resources: ["*"], canAlways: true, message: null, scope: null };

describe("reading another brain", () => {
  it("is recognised by the engine action, not the personal brain", () => {
    expect(isBrainRead(request)).toBe(true);
    expect(isBrainRead({ ...request, action: "breinen_brein_zoeken" })).toBe(true);
    expect(isBrainRead({ ...request, action: "breinen_persoonlijk_brein_lezen" })).toBe(false);
    expect(isBrainRead({ ...request, action: "edit" })).toBe(false);
  });

  it("takes the brain from the newest matching tool call", () => {
    const messages = [
      message("user", [{ type: "text", id: "t", text: "Hoe maken we een offerte?" }]),
      message("assistant", [
        tool("breinen_persoonlijk_brein_lezen", { pad: "x.md" }, "completed"),
        tool("breinen_brein_lezen", { brein: "Klantenservice", pad: "a.md" }, "completed"),
        tool("breinen_brein_lezen", { brein: "Sales", pad: "knowledge/offerteproces.md" }),
      ]),
    ];
    expect(brainOfRequest(request, messages)).toBe("Sales");
    expect(userNamedBrain(["Sales"], messages)).toBe(false);
    const said = (text: string) => [message("user", [{ type: "text", id: "t", text }])];
    expect(userNamedBrain(["Sales"], said("Kijk in het sales-brein"))).toBe(true);
    expect(userNamedBrain(["Offertes 2026", "sales"], said("Wat staat er in Offertes 2026?"))).toBe(true);
    // Whole words, at least three letters (review #5): "HR" is never found in "schrijf".
    expect(userNamedBrain(["HR"], said("schrijf een mail"))).toBe(false);
    expect(userNamedBrain(["Sales"], said("wholesalesprijzen"))).toBe(false);
  });

  it("says in words what was read, and where", () => {
    expect(describeTool(tool("breinen_brein_lezen", { brein: "Sales", pad: "knowledge/offerteproces.md" }, "completed"))).toMatchObject({ verb: "Las", object: "offerteproces.md in het brein Sales" });
    expect(describeTool(tool("breinen_brein_zoeken", { brein: "Sales", vraag: "korting" }))).toMatchObject({ verb: "Zoekt in het brein Sales naar", object: '"korting"' });
    expect(describeTool(tool("breinen_persoonlijk_brein_lezen", { pad: "Projecten/a.md" }, "completed"))).toMatchObject({ object: "a.md in je persoonlijke brein" });
  });
});

describe("which brain the AI meant", () => {
  it("matches the project name or folder, like the brains MCP", async () => {
    const { brainIdByName } = await import("./brain-picker");
    // The clone of a shared layer sits in BonzaiWork's own folder: only the project's name and werkmap count.
    const brain = (projectId: string): { projectId: string; status: { kind: "project" } } => ({ projectId, status: { kind: "project" } });
    const brains = [brain("p-sales"), brain("p-service")];
    const projects = [
      { id: "p-sales", name: "Offertes 2026", path: "/x/Mijn agent/10 Projects/Sales" },
      { id: "p-service", name: "Service", path: "/x/Mijn agent/10 Projects/klantenservice-brein" },
    ];
    expect(brainIdByName("offertes 2026", brains, projects)).toBe("p-sales");
    expect(brainIdByName("Sales-brein", brains, projects)).toBe("p-sales");
    expect(brainIdByName("klantenservice", brains, projects)).toBe("p-service");
    expect(brainIdByName("marketing", brains, projects)).toBeNull();
    // The folder of the clone says nothing: it is named after the project's id.
    expect(brainIdByName("p-sales", brains, projects)).toBeNull();
  });
});
