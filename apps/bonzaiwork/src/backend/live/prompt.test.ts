import { describe, expect, it } from "vitest";

import { attachmentToolPath, decodePrompt, encodePrompt } from "./prompt";

describe("v2 prompt encoding", () => {
  it("round-trips words and attachments in OpenWork's format", () => {
    const text = encodePrompt("Vat dit samen", [
      { filename: "offerte.pdf", workspacePath: ".opencode/openwork/inbox/chat-attachments/c1/x-offerte.pdf", url: "file:///p/.opencode/openwork/inbox/chat-attachments/c1/x-offerte.pdf", bytes: 20_480 },
    ]);
    expect(text).toContain("<attachment>offerte.pdf</attachment>");
    expect(text).toContain("<openwork-context>");
    expect(text).toContain("- offerte.pdf (20 KB): .opencode/openwork/inbox/chat-attachments/c1/x-offerte.pdf (file:///p/");
    expect(decodePrompt(text)).toEqual({ words: "Vat dit samen", files: ["offerte.pdf"] });
  });

  it("keeps plain prompts as they are and unwraps pasted text", () => {
    expect(encodePrompt("Hallo", [])).toBe("Hallo");
    expect(decodePrompt("Kijk: <pasted-text>\nregel 1\n</pasted-text> klaar")).toEqual({ words: "Kijk: regel 1 klaar", files: [] });
  });
});

describe("the path of an attached file for a chat's tools", () => {
  const inbox = "chat-attachments/c1/x-weekly.vtt";
  it("is relative to the project's folder for a chat that runs there", () => {
    expect(attachmentToolPath(inbox, "/Users/sam/My agent/10 Projects/Alpha", null)).toBe(".opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt");
  });

  it("starts at the root of My agent for a chat that runs there, so a normal read finds it", () => {
    expect(attachmentToolPath(inbox, "/Users/sam/My agent/10 Projects/Alpha", "/Users/sam/My agent")).toBe("10 Projects/Alpha/.opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt");
    expect(attachmentToolPath(inbox, "C:\\Users\\sam\\My agent\\10 Projects\\Alpha", "C:\\Users\\sam\\My agent\\")).toBe("10 Projects/Alpha/.opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt");
  });

  it("stays as it always was for a chat that runs somewhere that is not above the project", () => {
    expect(attachmentToolPath(inbox, "/Users/sam/My agent/10 Projects/Alpha", "/Users/sam/Other")).toBe(".opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt");
    // A folder that only starts with the same letters is not above it.
    expect(attachmentToolPath(inbox, "/Users/sam/My agent 2/10 Projects/Alpha", "/Users/sam/My agent")).toBe(".opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt");
  });

  it("round-trips through the note: the attachment still decodes", () => {
    const text = encodePrompt("Verslag graag", [{ filename: "weekly.vtt", workspacePath: attachmentToolPath(inbox, "/p/My agent/10 Projects/Alpha", "/p/My agent"), url: "file:///p/My agent/10 Projects/Alpha/.opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt", bytes: 2048 }]);
    expect(text).toContain("- weekly.vtt (2 KB): 10 Projects/Alpha/.opencode/openwork/inbox/chat-attachments/c1/x-weekly.vtt (file:///p/My agent/");
    expect(decodePrompt(text)).toEqual({ words: "Verslag graag", files: ["weekly.vtt"] });
  });
});
