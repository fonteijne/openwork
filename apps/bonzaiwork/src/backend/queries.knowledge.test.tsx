// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SHARE_QUESTION_HEADER } from "@bonzaiwork/policy";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

import { rememberDeclined } from "~/features/brain/share-declined";
import { useShareLines, useShareSummary } from "~/features/brain/share-card";

import { BackendProvider } from "./context";
import { createDemoBackend } from "./demo";
import { keys, useAttention, useBrainHistory, useReads, useShares } from "./queries";
import type { AttentionItem, ShareProposal } from "./types";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

it("removes cached team attention, declined outcomes, histories and reads without hiding local decisions", async () => {
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const projectId = "p-offertes";
  const chatId = "chat-test";
  const at = Date.now();
  const share: ShareProposal = {
    id: "share_old", projectId, chatId, at, title: "Old share", notes: [], version: "old",
    author: null, state: "open", outcome: null, waitingFor: null,
  };
  const question = (id: string, title: string): AttentionItem => ({
    kind: "question", projectId, chatId, chatTitle: "Local session", at,
    request: { id, chatId, fields: [{ key: "test", title, description: "", multiple: false, custom: false, options: [] }] },
  });
  const attention: AttentionItem[] = [
    { kind: "share", share, at },
    { kind: "storage", notice: { file: "shares.json", code: "kept_aside" }, at },
    { kind: "brain", projectId, state: "error", at },
    question("team-question", SHARE_QUESTION_HEADER),
    question("local-question", "Which chapter?"),
    { kind: "storage", notice: { file: "proposals.json", code: "kept_aside" }, at },
  ];
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(keys.projects, await backend.projects.list());
  client.setQueryData(keys.brains, await backend.brains.list());
  client.setQueryData(keys.attention, attention);
  client.setQueryData(keys.shares, [share]);
  client.setQueryData(keys.brainHistory(projectId, "shared"), await backend.brains.history(projectId, "shared"));
  client.setQueryData(keys.reads(projectId), ["cached-team-entry"]);
  rememberDeclined({ ...share, id: "share_declined" });

  const shares = vi.spyOn(backend.brains, "shares");
  const read = vi.spyOn(backend.brains, "reads");
  const history = vi.spyOn(backend.brains, "history");
  function Snapshot() {
    const items = useAttention();
    const proposals = useShares();
    const teamHistory = useBrainHistory(projectId, true, "shared");
    const reads = useReads(projectId);
    const lines = useShareLines(projectId, chatId, [at - 1000], 1);
    const summary = useShareSummary(projectId, chatId);
    return <div>{JSON.stringify({ items: items.data, proposals: proposals.data, teamHistory: teamHistory.data, reads: reads.data, lines, summary })}</div>;
  }

  const host = document.createElement("div");
  const root = createRoot(host);
  const render = (teamKnowledge: boolean) => act(async () => root.render(
    <QueryClientProvider client={client}>
      <BackendProvider backend={{ ...backend, capabilities: { ...backend.capabilities, teamKnowledge } }}>
        <Snapshot />
      </BackendProvider>
    </QueryClientProvider>,
  ));
  try {
    await render(true);
    expect(host.textContent).toContain("Old share");
    expect(host.textContent).toContain("team-question");
    expect(host.textContent).toContain("cached-team-entry");
    await render(false);
    expect(host.textContent).not.toContain("Old share");
    expect(host.textContent).not.toContain("team-question");
    expect(host.textContent).not.toContain("shares.json");
    expect(host.textContent).not.toContain("cached-team-entry");
    expect(host.textContent).toContain('"summary":null');
    expect(host.textContent).toContain('"lines":[]');
    expect(host.textContent).toContain("local-question");
    expect(host.textContent).toContain("proposals.json");
    expect(shares).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    expect(history).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
    client.clear();
    localStorage.clear();
  }
});
