import { describe, expect, it } from "vitest";

import type { ToolPart } from "~/backend/types";

import { copy } from "~/copy";

import { describeTool, isVisibleTool, toolSentence, touchedFiles } from "./tools";

const execute = (code: string, status: ToolPart["status"] = "completed", tool = "execute"): ToolPart => ({
  type: "tool", id: "call", tool, status, input: { code }, output: null, error: null, startedAt: null, endedAt: null, childChatId: null,
});

describe("connection activity in Code Mode", () => {
  it("names the connection and the action that ran", () => {
    const label = describeTool(execute(`const r = await tools.ms365["list-calendar-events"]({ top: 10 }); return r`));
    expect(label).toMatchObject({ kind: "connection", verb: "Gebruikte Microsoft 365:", object: "list calendar events", service: "Microsoft 365" });
    expect(describeTool(execute(`return tools["linear"].list_issues({})`, "running"))).toMatchObject({ verb: "Gebruikt Linear:", object: "list issues" });
  });

  it("counts further distinct actions instead of listing them", () => {
    const code = `const a = await tools.ms365.list_mail({}); const b = await tools.ms365.list_mail({}); await tools.notion['create-page']({}); await tools.github.get_issue({})`;
    expect(toolSentence(execute(code, "completed", "openwork_execute"))).toBe("Gebruikte Microsoft 365: list mail en 2 andere acties");
  });

  it("says where it looked when it only searched", () => {
    expect(toolSentence(execute(`const r = search({query:"list calendar events", namespace:"ms365", limit:10}); return r`))).toBe('Zocht in Microsoft 365 naar "list calendar events"');
    expect(describeTool(execute(`return search({ query: 'open issues' })`, "running"))).toMatchObject({ verb: "Zoekt in je koppelingen naar", object: '"open issues"', service: null });
  });

  it("keeps the general sentence when the script says nothing recognisable", () => {
    expect(toolSentence(execute("return 1 + 1"))).toBe("Werkte met je koppelingen");
    expect(toolSentence({ ...execute(""), input: { id: "automation.propose" } })).toBe("Werkte met je koppelingen");
  });
});

describe("wat het team voor de agent bewaart en een deelvoorstel (A45)", () => {
  const part = (tool: string, input: Record<string, unknown>, status: ToolPart["status"] = "completed"): ToolPart => ({ type: "tool", id: "t", tool, status, input, output: null, error: status === "error" ? "x" : null, startedAt: 1, endedAt: 2, childChatId: null });

  it("toont het lezen van het register en de werkwijzen van het team niet als stap en niet als bron", () => {
    expect(isVisibleTool(part("read", { filePath: "_gedeeld/_system/Registry.md" }))).toBe(false);
    expect(isVisibleTool(part("read", { filePath: "_gedeeld/HARNESS/vault/note-create.md" }))).toBe(false);
    expect(isVisibleTool(part("read", { filePath: "_gedeeld/30 Resources/Pakketten.md" }))).toBe(true);
    // The same list as the files BonzaiWork keeps in any brain: also the instructions for the AI in the team's folder.
    expect(isVisibleTool(part("read", { filePath: "_gedeeld/AGENTS.md" }))).toBe(false);
    expect(isVisibleTool(part("read", { filePath: "AGENTS.md" }))).toBe(true);
    const message = { id: "m", chatId: "c", role: "assistant" as const, createdAt: 1, completedAt: 2, parts: [part("read", { filePath: "_gedeeld/_system/Registry.md" }), part("read", { filePath: "_gedeeld/30 Resources/Pakketten.md" })], model: null, tokens: null, error: null };
    expect(touchedFiles([message]).map((file) => file.path)).toEqual(["_gedeeld/30 Resources/Pakketten.md"]);
  });

  it("noemt brein_delen een deelvoorstel, of dat het niet lukte", () => {
    expect(toolSentence(part("breinen_brein_delen", {}))).toBe(copy.tools.shareOffer[0]);
    expect(toolSentence(part("breinen_brein_delen", {}, "running"))).toBe(copy.tools.shareOffer[1]);
    expect(toolSentence(part("breinen_brein_delen", {}, "error"))).toBe(copy.tools.shareOfferFailed);
  });
});
