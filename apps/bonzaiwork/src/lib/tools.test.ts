import { afterEach, describe, expect, it } from "vitest";

import type { ToolPart } from "~/backend/types";

import { copy } from "~/copy";

import { setSuggestedServiceLabels } from "./service-labels";
import { describeTool, isVisibleTool, toolSentence, touchedFiles } from "./tools";

const execute = (code: string, status: ToolPart["status"] = "completed", tool = "execute"): ToolPart => ({
  type: "tool", id: "call", tool, status, input: { code }, output: null, error: null, startedAt: null, endedAt: null, childChatId: null,
});

describe("connection activity in Code Mode", () => {
  it("names the connection and the action that ran", () => {
    const label = describeTool(execute(`const r = await tools.ms365["list-calendar-events"]({ top: 10 }); return r`));
    expect(label).toMatchObject({ kind: "connection", service: "Microsoft 365" });
    expect(describeTool(execute(`return tools["linear"].list_issues({})`, "running"))).toMatchObject({ service: "Linear" });
  });

  it("counts further distinct actions instead of listing them", () => {
    const code = `const a = await tools.ms365.list_mail({}); const b = await tools.ms365.list_mail({}); await tools.notion['create-page']({}); await tools.github.get_issue({})`;
    expect(toolSentence(execute(code, "completed", "openwork_execute"))).toBe("Used Microsoft 365: list mail and 2 other actions");
  });

  it("says where it looked when it only searched", () => {
    expect(toolSentence(execute(`const r = search({query:"list calendar events", namespace:"ms365", limit:10}); return r`))).toBe('Searched Microsoft 365 for "list calendar events"');
    expect(describeTool(execute(`return search({ query: 'open issues' })`, "running"))).toMatchObject({ object: '"open issues"', service: null });
  });

  it("keeps the general sentence when the script says nothing recognisable", () => {
    expect(toolSentence(execute("return 1 + 1"))).toBe("Used your connections");
    expect(toolSentence({ ...execute(""), input: { id: "automation.propose" } })).toBe("Used your connections");
  });
});

describe("a personal connection in a step (my_<name> in the engine)", () => {
  const direct = (tool: string): ToolPart => ({ type: "tool", id: "call", tool, status: "completed", input: {}, output: null, error: null, startedAt: null, endedAt: null, childChatId: null });
  afterEach(() => setSuggestedServiceLabels([]));

  it("is named by what the build calls it, in Code Mode and as a direct tool", () => {
    setSuggestedServiceLabels([{ name: "io-docs", label: "Docs" }]);
    expect(describeTool(execute(`return tools["my_io-docs"].search_pages({})`, "running"))).toMatchObject({ kind: "connection", service: "Docs" });
    expect(describeTool(direct("my_io-docs_search_pages"))).toMatchObject({ kind: "connection", service: "Docs", object: "search pages" });
  });

  it("is named by what the person called it when the build does not suggest it, never with the engine's prefix", () => {
    expect(describeTool(execute(`return tools.my_notion.search({})`))).toMatchObject({ service: "Notion" });
    expect(describeTool(direct("my_linear_list_issues"))).toMatchObject({ service: "Linear", object: "list issues" });
    expect(describeTool(direct("my_team-wiki_search"))).toMatchObject({ service: "Team-wiki" });
  });

  it("leaves a project connection's tool alone", () => {
    expect(describeTool(direct("linear_list_issues"))).toMatchObject({ service: "Linear", object: "list issues" });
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
