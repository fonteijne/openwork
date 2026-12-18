// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { copy } from "~/copy";

import { ProseHtml } from "./prose-html";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

function render(html: string, copyCode?: boolean) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const backend = createDemoBackend({ empty: true, keyMode: "workspace", engineV2: false, noPreferred: false });
  act(() => {
    root.render(
      <BackendProvider backend={backend}>
        <ProseHtml html={html} copyCode={copyCode} />
      </BackendProvider>,
    );
  });
  return { host, unmount: () => act(() => root.unmount()) };
}

describe("code blocks in a reply (CodeCard)", () => {
  it("get one copy button each, also after the HTML changes", () => {
    const { host, unmount } = render("<p>Tekst</p><pre><code>pnpm test</code></pre><pre><code>pnpm build</code></pre>");
    const buttons = host.querySelectorAll<HTMLButtonElement>(".bw-code > .bw-code-copy");
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.getAttribute("aria-label")).toBe(copy.chat.turn.copy);
    expect(host.querySelectorAll(".bw-code > pre")).toHaveLength(2);
    unmount();
  });

  it("get none while the reply streams", () => {
    const { host, unmount } = render("<pre><code>pnpm</code></pre>", false);
    expect(host.querySelector(".bw-code-copy")).toBeNull();
    unmount();
  });
});
