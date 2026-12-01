// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import type { Backend, Chat } from "~/backend/types";

import { projectRuntime } from "../project/store";
import { ActiveSessionTab } from "./tab-sync";
import { useTabs } from "./tabs-store";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

// Runtimes are kept per project for the app's lifetime: every test uses a project of its own.
const PROJECTS = ["p-offertes", "p-marketing", "p-service", "p-finance"];
let PROJECT = "";
let next = 0;

let host: HTMLElement;
let root: Root;

/**
 * The demo backend, with sessions the lists do not return yet (as a session just made by a
 * routine run, before the lists caught up). `project` decides whether the project's own list
 * returns them too.
 */
function backendWithUnlisted(hidden: Set<string>, scope: { project: boolean }): Backend {
  const demo = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  return {
    ...demo,
    chats: {
      ...demo.chats,
      async list(projectId, cursor) {
        const page = await demo.chats.list(projectId, cursor);
        return scope.project ? { ...page, items: page.items.filter((chat) => !hidden.has(chat.id)) } : page;
      },
      async recent(limit) {
        return (await demo.chats.recent(limit)).filter((chat) => !hidden.has(chat.id));
      },
    },
  };
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 200));
  });
}

async function render(backend: Backend, chatId: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>
          <ActiveSessionTab route={{ name: "project", projectId: PROJECT, chatId }} />
        </BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle();
}

/** Read before any session is hidden. */
async function someChat(backend: Backend, index = 0): Promise<Chat> {
  const page = await backend.chats.list(PROJECT, null);
  const chat = page.items[index];
  if (!chat) throw new Error("the demo project has no sessions");
  return chat;
}

/** The project's list was read before the session existed: complete, and without it. */
function staleStore(backend: Backend, chats: Chat[]) {
  projectRuntime(backend, PROJECT).store.setState({ chatsState: "ready", nextCursor: null, chats: Object.fromEntries(chats.map((chat) => [chat.id, chat])) });
}

const tabIds = () => useTabs.getState().tabs.map((tab) => tab.chatId);

beforeEach(() => {
  PROJECT = PROJECTS[next] ?? "";
  next += 1;
  localStorage.clear();
  useTabs.setState({ tabs: [] });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("ActiveSessionTab", () => {
  it("gives a session the out-of-date lists do not know yet a tab once it turns up", async () => {
    const hidden = new Set<string>();
    const backend = backendWithUnlisted(hidden, { project: true });
    const chat = await someChat(backend);
    hidden.add(chat.id);
    staleStore(backend, []);
    await render(backend, chat.id);
    // The session view loads the chat and puts it in the store (or an event brings it in).
    hidden.delete(chat.id);
    act(() => projectRuntime(backend, PROJECT).upsertChat(chat));
    await settle();
    expect(tabIds()).toContain(chat.id);
  });

  it("re-reads an out-of-date project list on arrival and keeps the tab", async () => {
    const hidden = new Set<string>();
    const backend = backendWithUnlisted(hidden, { project: false });
    const chat = await someChat(backend);
    const other = await someChat(backend, 1);
    hidden.add(chat.id);
    useTabs.setState({ tabs: [{ projectId: PROJECT, chatId: chat.id, title: "Bewaard" }, { projectId: PROJECT, chatId: other.id, title: "Ander" }] });
    staleStore(backend, [other]);
    await render(backend, chat.id);
    // The stored tab keeps its place: it is never dropped and added again at the end.
    expect(tabIds()).toEqual([chat.id, other.id]);
  });

  it("drops the tab of a session no list has, once the project's list was read again", async () => {
    const hidden = new Set<string>();
    const backend = backendWithUnlisted(hidden, { project: true });
    const chat = await someChat(backend);
    hidden.add(chat.id);
    useTabs.setState({ tabs: [{ projectId: PROJECT, chatId: chat.id, title: "Verwijderd" }] });
    staleStore(backend, []);
    await render(backend, chat.id);
    expect(tabIds()).toEqual([]);
  });

  it("keeps a closed tab closed while the session stays open, and brings back one dropped by a passing list", async () => {
    const backend = backendWithUnlisted(new Set(), { project: true });
    const chat = await someChat(backend);
    const runtime = projectRuntime(backend, PROJECT);
    staleStore(backend, [chat]);
    await render(backend, chat.id);
    expect(tabIds()).toEqual([chat.id]);

    // A reload replaced the list with a page read before the session existed, then it came back.
    act(() => runtime.store.setState({ chats: {} }));
    await settle();
    act(() => runtime.upsertChat(chat));
    await settle();
    expect(tabIds()).toEqual([chat.id]);

    // Closed with ×: the same flicker must not bring it back.
    act(() => void useTabs.getState().close(chat.id));
    act(() => runtime.store.setState({ chats: {} }));
    await settle();
    act(() => runtime.upsertChat(chat));
    await settle();
    expect(tabIds()).toEqual([]);
  });
});
