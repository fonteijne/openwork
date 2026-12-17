// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Backend, ShareNote, ShareProposal } from "~/backend/types";
import { copy } from "~/copy";
import { CHANGE_WAIT_MS } from "~/features/brain/share-model";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

let host: HTMLElement;
let root: Root;

const textOf = () => document.body.textContent ?? "";

async function settle(ms = 50) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

async function until(check: () => boolean, timeoutMs = 8000) {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error(`until: timed out\n${textOf().slice(0, 800)}`);
    await settle(40);
  }
}

const NOW = Date.now();

/**
 * The seeded chat of "p-offertes" with two questions, read from the demo (no name written out here), and
 * its second question: an undo there hides the last turn.
 */
let CHAT = "";
let SECOND_QUESTION = "";
/** Another seeded chat of the project, without a proposal. */
let OTHER_CHAT = "";
beforeAll(async () => {
  const [{ createDemoBackend }, { chatWithTwoQuestions, seededChats }] = await Promise.all([import("~/backend/demo"), import("~/backend/demo/seeded-chats")]);
  const backend = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const chat = await chatWithTwoQuestions(backend, "p-offertes");
  CHAT = chat.id;
  SECOND_QUESTION = chat.questionIds[1] ?? "";
  OTHER_CHAT = (await seededChats(backend, "p-offertes")).find((entry) => entry.id !== CHAT)?.id ?? "";
  if (!OTHER_CHAT) throw new Error("geen tweede chat in de demo");
});
const LONG: ShareNote = { path: "10 Projects/Alfa/Lang.md", content: Array.from({ length: 30 }, (_, i) => `Regel ${i + 1}`).join("\n"), previous: null, appends: false };
const open = (patch: Partial<ShareProposal> = {}): ShareProposal => ({
  id: "share_000000000001", projectId: "p-offertes", chatId: CHAT, title: "Overleg over Alfa",
  notes: [{ path: "10 Projects/Alfa/Overleg.md", content: "# Overleg\n", previous: null, appends: false }],
  version: "v1", author: { name: "De planner", email: "planner@voorbeeld.nl" }, at: NOW, state: "open", outcome: null, waitingFor: null,
  ...patch,
});

const delay = (ms: number | undefined) => (ms ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());

/**
 * `sharesAfter` / `messagesAfter`: that answer comes only after this many ms, so the other is there first.
 * `shares` is read on every fetch: change it and call `refreshShares` for what the server says next; null:
 * the demo's own proposals, as its agent makes them. `show` opens another chat in the same app, as the tabs
 * do (one view per chat); `backend` is the one the view talks to.
 */
async function render(shares: ShareProposal[] | null, options: { sharesAfter?: number; messagesAfter?: number; revertTo?: string } = {}) {
  // A project's runtime is kept per project for the whole app: each test loads the modules afresh, so
  // its messages come from this test's backend (and its timing), not from the test before.
  vi.resetModules();
  const [{ BackendProvider }, { createDemoBackend }, { ProjectRuntimeProvider }, { SessionView }] = await Promise.all([
    import("~/backend/context"),
    import("~/backend/demo"),
    import("../project/runtime"),
    import("./chat-view"),
  ]);
  const base = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const backend: Backend = {
    ...base,
    chats: {
      ...base.chats,
      messages: async (projectId, chatId) => {
        await delay(options.messagesAfter);
        return base.chats.messages(projectId, chatId);
      },
    },
    brains: {
      ...base.brains,
      shares: async () => {
        await delay(options.sharesAfter);
        return shares ? structuredClone(shares) : base.brains.shares();
      },
    },
  };
  if (options.revertTo) await backend.chats.revert("p-offertes", CHAT, options.revertTo);
  const project = (await backend.projects.list()).find((entry) => entry.id === "p-offertes");
  if (!project) throw new Error("project missing");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const show = async (chatId: string) => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <BackendProvider backend={backend}>
            <ProjectRuntimeProvider projectId="p-offertes">
              <SessionView key={chatId} project={project} chatId={chatId} />
            </ProjectRuntimeProvider>
          </BackendProvider>
        </QueryClientProvider>,
      );
    });
  };
  await show(CHAT);
  const refreshShares = async () => {
    await act(async () => {
      await client.invalidateQueries({ queryKey: ["brain-shares"] });
    });
    await settle();
  };
  return { show, refreshShares, backend };
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

const scroller = () => document.querySelector<HTMLElement>('[data-testid="chat-scroller"]');
const card = () => document.querySelector<HTMLElement>('[data-testid="share-card"]');

/**
 * A layout for happy-dom: the chat's scroll area starts at 100 px, the share card 900 px down, and the card
 * moves up as the area scrolls (the chat keeps the card's top in place through reflows, so it measures again).
 */
function layout() {
  return vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const isCard = this.querySelector(':scope > [data-testid="share-card"]') || this.getAttribute("data-testid") === "share-card";
    const top = this.getAttribute("data-testid") === "chat-scroller" ? 100 : isCard ? 900 - (scroller()?.scrollTop ?? 0) : 0;
    return DOMRect.fromRect({ x: 0, y: top, width: 800, height: 10 });
  });
}

describe("de deelkaart in de chat", { timeout: 30_000 }, () => {
  it("brengt de bovenkant van een nieuw voorstel in beeld met alleen de scroller van de chat, nooit met scrollIntoView (V1)", async () => {
    const intoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => undefined);
    const rect = layout();
    try {
      await render([open()]);
      await until(() => card() !== null && document.querySelector('[data-role="user"]') !== null);
      await settle(200);
      expect(intoView).not.toHaveBeenCalled();
      expect(document.documentElement.scrollTop).toBe(0);
      expect(document.querySelector<HTMLElement>("main")?.scrollTop).toBe(0);
    } finally {
      rect.mockRestore();
      intoView.mockRestore();
    }
  });
});

const buttonNamed = (label: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent?.trim().startsWith(label)) ?? null;
const tab = (label: string) => [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((entry) => entry.textContent?.startsWith(label)) ?? null;
async function press(target: HTMLElement | null) {
  if (!target) throw new Error("niets om op te klikken");
  await act(async () => {
    target.click();
  });
  await settle();
}

describe("Antwoord en Bronnen houden de kaart vast (V4)", { timeout: 30_000 }, () => {
  it("Antwoord → Bronnen → Antwoord: wat uitgeklapt was blijft open en de kaart wacht niet opnieuw", async () => {
    await render([open({ notes: [LONG] })]);
    await until(() => card() !== null);
    await settle(CHANGE_WAIT_MS + 50);
    await press(buttonNamed(copy.share.showAll));
    expect(buttonNamed(copy.share.share)?.disabled).toBe(false);
    await press(tab(copy.ui2.session.tabs.sources));
    await press(tab(copy.ui2.session.tabs.answer));
    expect(card()).not.toBeNull();
    expect(document.querySelector('[data-collapsed="true"]')).toBeNull();
    // Geen nieuwe wachttijd: de kaart is dezelfde, met hetzelfde voorstel.
    expect(buttonNamed(copy.share.share)?.disabled).toBe(false);
  });

  for (const [order, timing] of [["het voorstel eerst", { messagesAfter: 600 }], ["de berichten eerst", { sharesAfter: 600 }]] as const) {
    it(`een chat met een open voorstel opent bij de bovenkant van de kaart, met ${order}`, async () => {
      const rect = layout();
      try {
        await render([open()], timing);
        await until(() => card() !== null && document.querySelector('[data-role="user"]') !== null);
        await settle(200);
        expect(scroller()?.scrollTop).toBe(900 - 100 - 32);
      } finally {
        rect.mockRestore();
      }
    });
  }
});

describe("een open voorstel onder Bronnen (V3)", { timeout: 30_000 }, () => {
  const waiting = () => document.querySelector<HTMLElement>('[data-testid="share-pending"]');

  it("zegt in de dock dat er een voorstel wacht, en de knop brengt naar Antwoord en de bovenkant van de kaart", async () => {
    const rect = layout();
    try {
      await render([open()]);
      await until(() => card() !== null && document.querySelector('[data-role="user"]') !== null);
      // In Antwoord staat de kaart zelf: geen regel in de dock.
      expect(waiting()).toBeNull();
      await press(tab(copy.ui2.session.tabs.sources));
      expect(waiting()?.textContent).toContain(copy.share.pending("Overleg over Alfa"));
      expect(document.querySelector('[data-testid="composer-dock"]')?.contains(waiting())).toBe(true);
      // Eén kaart, niet een tweede in de dock.
      expect(document.querySelectorAll('[data-testid="share-card"]')).toHaveLength(1);
      scroller()?.scrollTo({ top: 0 });
      await press(buttonNamed(copy.share.review));
      expect(tab(copy.ui2.session.tabs.answer)?.getAttribute("aria-selected")).toBe("true");
      expect(waiting()).toBeNull();
      expect(scroller()?.scrollTop).toBe(900 - 100 - 32);
    } finally {
      rect.mockRestore();
    }
  });

  it("bij een voorstel dat bezig is met delen staat er niets in de dock: er valt niets te beslissen (Y11)", async () => {
    await render([open({ state: "sharing" })]);
    await until(() => card() !== null && document.querySelector('[data-role="user"]') !== null);
    await press(tab(copy.ui2.session.tabs.sources));
    expect(waiting()).toBeNull();
    expect(buttonNamed(copy.share.review)).toBeNull();
  });

  it("zonder voorstel staat er niets in de dock", async () => {
    await render([]);
    await until(() => document.querySelector('[data-role="user"]') !== null);
    await press(tab(copy.ui2.session.tabs.sources));
    expect(waiting()).toBeNull();
  });
});

describe("de regel over een deelpoging na terugdraaien (V5)", { timeout: 30_000 }, () => {
  const shared = () => open({ state: "shared", outcome: { at: NOW, commit: "abc1234", problem: null, path: null, line: null, by: null, keptIn: null, later: false } });
  const lines = () => document.querySelectorAll('[data-testid="share-turn-line"]');

  it("staat onder zijn beurt zolang die in beeld is", async () => {
    await render([shared()]);
    await until(() => lines().length > 0);
    expect(lines()).toHaveLength(1);
  });

  it("staat er niet als zijn beurt is teruggedraaid, ook niet onder een eerdere beurt", async () => {
    // De tweede vraag en het antwoord erop zijn teruggedraaid; het voorstel kwam in dat antwoord.
    await render([shared()], { revertTo: SECOND_QUESTION });
    await until(() => document.querySelector('[data-role="user"]') !== null && textOf().includes(copy.chat.revertedBanner));
    await settle(300);
    expect(lines()).toHaveLength(0);
  });
});

describe("Naar nieuwste bericht en de deelkaart (V7)", { timeout: 30_000 }, () => {
  /** The scroll area runs from 100 to 700 px and holds 3000 px; the card starts 900 px into it. */
  function scrolling() {
    return vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const area = scroller();
      if (this === area) return DOMRect.fromRect({ x: 0, y: 100, width: 800, height: 600 });
      const isCard = this.querySelector(':scope > [data-testid="share-card"]') || this.getAttribute("data-testid") === "share-card";
      return DOMRect.fromRect({ x: 0, y: isCard ? 100 + 900 - (area?.scrollTop ?? 0) : 0, width: 800, height: isCard ? 400 : 10 });
    });
  }
  const jump = () => buttonNamed(copy.chat.jumpToLatest);
  async function scrollTo(top: number) {
    const area = scroller();
    if (!area) throw new Error("geen scroller");
    area.scrollTop = top;
    await act(async () => {
      area.dispatchEvent(new Event("scroll"));
    });
    await settle();
  }

  it("staat er niet zolang de kaart in beeld is, en komt terug als de kaart uit beeld is", async () => {
    const rect = scrolling();
    try {
      await render([open()]);
      await until(() => card() !== null && document.querySelector('[data-role="user"]') !== null);
      const area = scroller();
      if (!area) throw new Error("geen scroller");
      Object.defineProperty(area, "scrollHeight", { configurable: true, get: () => 3000 });
      Object.defineProperty(area, "clientHeight", { configurable: true, get: () => 600 });
      // De kaart staat in beeld, het einde niet: geen knop over de tekst van de kaart.
      await scrollTo(800);
      expect(jump()).toBeNull();
      await scrollTo(1100);
      expect(jump()).toBeNull();
      // Ver omhoog gescrold: de kaart is uit beeld, de knop helpt weer.
      await scrollTo(0);
      expect(jump()).not.toBeNull();
    } finally {
      rect.mockRestore();
    }
  });
});

/**
 * A layout that scrolls: the chat's scroll area runs from 100 to 700 px and holds 3000 px; within it the
 * questions start 500 px down and the share card 900 px. What the chat puts where follows from `scrollTop`.
 */
function scrollingPage() {
  const rect = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const area = scroller();
    if (this === area) return DOMRect.fromRect({ x: 0, y: 100, width: 800, height: 600 });
    const isCard = this.querySelector(':scope > [data-testid="share-card"]') || this.getAttribute("data-testid") === "share-card";
    const at = isCard ? 900 : this.getAttribute("data-role") === "user" ? 500 : null;
    return DOMRect.fromRect({ x: 0, y: at === null ? 0 : 100 + at - (area?.scrollTop ?? 0), width: 800, height: 10 });
  });
  const isArea = (element: Element) => element.getAttribute("data-testid") === "chat-scroller";
  const height = vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    return isArea(this) ? END : 0;
  });
  const client = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return isArea(this) ? 600 : 0;
  });
  return {
    mockRestore() {
      rect.mockRestore();
      height.mockRestore();
      client.mockRestore();
    },
  };
}
/** Where the chat stands: the top of the card, the last question, or the end. */
const AT_CARD = 900 - 32;
const AT_QUESTION = 500 - 32;
const END = 3000;
const answerReady = () => until(() => document.querySelector('[data-role="user"]') !== null);

/** A ResizeObserver that reports each observed element once, a moment after `observe`, as a browser does after layout. */
class ReportingObserver implements ResizeObserver {
  private live = true;
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe() {
    setTimeout(() => {
      if (this.live) this.callback([], this);
    }, 0);
  }
  unobserve() {}
  disconnect() {
    this.live = false;
  }
}

describe("waar de chat staat (Y3, Y4, Y5)", { timeout: 30_000 }, () => {
  it("terug naar een chat met een open voorstel opent bij de kaart, ook als alles al geladen was (Y3)", async () => {
    const rect = scrollingPage();
    vi.stubGlobal("ResizeObserver", ReportingObserver);
    try {
      const { show } = await render([open()]);
      await until(() => card() !== null);
      await answerReady();
      await settle(200);
      expect(scroller()?.scrollTop).toBe(AT_CARD);
      await show(OTHER_CHAT);
      await answerReady();
      await settle(200);
      await show(CHAT);
      await until(() => card() !== null);
      await settle(300);
      expect(scroller()?.scrollTop).toBe(AT_CARD);
    } finally {
      rect.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("terug naar Antwoord na een voorstel dat onder Bronnen kwam en weer verdween: bij de laatste vraag, niet bovenaan (Y4)", async () => {
    const rect = scrollingPage();
    try {
      const shares: ShareProposal[] = [];
      const { refreshShares } = await render(shares);
      await answerReady();
      await settle(200);
      expect(scroller()?.scrollTop).toBe(AT_QUESTION);
      await press(tab(copy.ui2.session.tabs.sources));
      shares.push(open());
      await refreshShares();
      // Elders beslist: de kaart is weer weg voordat de persoon terugkomt.
      shares.length = 0;
      await refreshShares();
      await press(tab(copy.ui2.session.tabs.answer));
      await settle(100);
      expect(card()).toBeNull();
      expect(scroller()?.scrollTop).toBe(AT_QUESTION);
    } finally {
      rect.mockRestore();
    }
  });

  it("een vraag vanuit Bronnen wordt in Antwoord gevolgd, ook als er net een voorstel kwam (Y5)", async () => {
    const rect = scrollingPage();
    try {
      const shares: ShareProposal[] = [];
      const { refreshShares } = await render(shares);
      await answerReady();
      await settle(200);
      await press(tab(copy.ui2.session.tabs.sources));
      shares.push(open());
      await refreshShares();
      const input = document.querySelector<HTMLTextAreaElement>('[data-testid="composer-input"]');
      if (!input) throw new Error("geen invoerveld");
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      await act(async () => {
        setter?.call(input, "Nog een vraag");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await press(document.querySelector<HTMLElement>('[data-testid="composer-send"]'));
      await until(() => tab(copy.ui2.session.tabs.answer)?.getAttribute("aria-selected") === "true");
      await settle(200);
      expect(scroller()?.scrollTop).toBe(END);
    } finally {
      rect.mockRestore();
    }
  });
});

describe("de kaart na het antwoord op de vraag van /delen (U1)", { timeout: 30_000 }, () => {
  it("staat er zodra de agent hem aanbiedt, met de kop in beeld; niet pas bij de volgende ronde langs de server", async () => {
    const rect = scrollingPage();
    try {
      const { backend } = await render(null);
      await answerReady();
      await settle(200);
      await act(async () => {
        await backend.chats.send("p-offertes", CHAT, { text: "", model: "gpt-6-luna", agent: null, attachments: [], command: "delen", skills: [] });
      });
      await until(() => document.querySelector('[data-testid="composer-dock"]')?.textContent?.includes("Wat gaat er naar het team") ?? false);
      const [question] = await backend.interactions.questions("p-offertes", CHAT);
      if (!question) throw new Error("geen vraag");
      await act(async () => {
        await backend.interactions.replyQuestion("p-offertes", CHAT, question.id, [[question.fields[0]?.options[0]?.label ?? ""]]);
      });
      // De agent biedt aan (en zegt daarna niets, A44): dan staat de kaart er ook, niet seconden later.
      await until(() => card() !== null, 3000);
      await settle(100);
      expect(scroller()?.scrollTop).toBe(AT_CARD);
    } finally {
      rect.mockRestore();
    }
  });
});

describe("de wachttijd en de focus bij Bekijken en beslissen (Y1, Y2)", { timeout: 30_000 }, () => {
  const share = () => buttonNamed(copy.share.share);

  it("de wachttijd loopt niet terwijl de kaart onder Bronnen verborgen is: hij begint als de kaart in beeld komt (Y1)", async () => {
    await render([open()]);
    await until(() => card() !== null);
    await answerReady();
    // Binnen de wachttijd naar Bronnen, en daar langer wachten dan de wachttijd.
    await press(tab(copy.ui2.session.tabs.sources));
    await settle(CHANGE_WAIT_MS + 200);
    await press(buttonNamed(copy.share.review));
    expect(share()?.disabled).toBe(true);
    await settle(CHANGE_WAIT_MS + 100);
    expect(share()?.disabled).toBe(false);
  });

  it("een gewijzigd voorstel dat binnenkomt terwijl Bronnen open staat, wacht pas als de kaart in beeld is (Y1)", async () => {
    const shares = [open()];
    const { refreshShares } = await render(shares);
    await until(() => card() !== null);
    await answerReady();
    await settle(CHANGE_WAIT_MS + 100);
    expect(share()?.disabled).toBe(false);
    await press(tab(copy.ui2.session.tabs.sources));
    shares[0] = open({ version: "v2", title: "Overleg over Alfa, aangepast" });
    await refreshShares();
    await settle(CHANGE_WAIT_MS + 200);
    await press(buttonNamed(copy.share.review));
    expect(document.querySelector('[data-testid="share-changed"]')).not.toBeNull();
    expect(share()?.disabled).toBe(true);
    await settle(CHANGE_WAIT_MS + 100);
    expect(share()?.disabled).toBe(false);
  });

  it("Bekijken en beslissen zet de focus op de kop van de kaart, zonder te scrollen; anders neemt de kaart geen focus (Y2)", async () => {
    const rect = scrollingPage();
    try {
      await render([open()]);
      await until(() => card() !== null);
      await answerReady();
      await settle(200);
      // Bij het openen van de chat steelt de kaart de focus niet.
      expect(card()?.contains(document.activeElement)).toBe(false);
      await press(tab(copy.ui2.session.tabs.sources));
      await press(buttonNamed(copy.share.review));
      const heading = card()?.querySelector("[data-share-heading]");
      expect(heading).not.toBeNull();
      expect(document.activeElement).toBe(heading);
      expect(heading?.getAttribute("tabindex")).toBe("-1");
      expect(scroller()?.scrollTop).toBe(AT_CARD);
    } finally {
      rect.mockRestore();
    }
  });
});

/**
 * A short chat: the scroll area holds `end()` px and cannot scroll past its end, as in a browser; the card stands
 * 900 px down, lower than the area can bring to its top.
 */
function shortPage(initialEnd: number) {
  let end = initialEnd;
  let top = 0;
  const isArea = (element: Element) => element.getAttribute("data-testid") === "chat-scroller";
  const rect = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (isArea(this)) return DOMRect.fromRect({ x: 0, y: 100, width: 800, height: 600 });
    const isCard = this.querySelector(':scope > [data-testid="share-card"]') || this.getAttribute("data-testid") === "share-card";
    const at = isCard ? 900 : this.getAttribute("data-role") === "user" ? 500 : null;
    return DOMRect.fromRect({ x: 0, y: at === null ? 0 : 100 + at - top, width: 800, height: 10 });
  });
  const height = vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    return isArea(this) ? end : 0;
  });
  const client = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) {
    return isArea(this) ? 600 : 0;
  });
  const original = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
  Object.defineProperty(Element.prototype, "scrollTop", {
    configurable: true,
    get(this: Element) {
      return isArea(this) ? top : (original?.get?.call(this) ?? 0);
    },
    set(this: Element, value: number) {
      if (isArea(this)) top = Math.max(0, Math.min(value, end - 600));
      else original?.set?.call(this, value);
    },
  });
  return {
    grow(to: number) {
      end = to;
    },
    mockRestore() {
      rect.mockRestore();
      height.mockRestore();
      client.mockRestore();
      if (original) Object.defineProperty(Element.prototype, "scrollTop", original);
    },
  };
}

describe("de kaart en het scrollen, in randgevallen (A52)", { timeout: 30_000 }, () => {
  it("een kaart aan het eind van een korte chat houdt haar plaats bij het uitklappen", async () => {
    const page = shortPage(1200);
    // A ResizeObserver the test calls when the chat grew, as a browser does after layout.
    const observers: Array<() => void> = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          observers.push(callback);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    try {
      await render([open({ notes: [LONG] })]);
      await until(() => card() !== null);
      await answerReady();
      await settle(200);
      // The chat cannot bring the card to its top: the end holds it lower.
      expect(scroller()?.scrollTop).toBe(600);
      // The browser reports the scroll that placed it.
      await act(async () => {
        scroller()?.dispatchEvent(new Event("scroll"));
      });
      await settle(CHANGE_WAIT_MS + 50);
      const more = buttonNamed(copy.share.showAll);
      await act(async () => {
        more?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      });
      await press(more);
      // The note opened: the chat is longer now, and the card stays where the person was reading.
      page.grow(3000);
      await act(async () => {
        for (const reflow of observers) reflow();
      });
      await settle(200);
      expect(scroller()?.scrollTop).toBe(600);
    } finally {
      page.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("scrollen terwijl de chat nog zonder berichten opent, telt: de chat springt daarna niet naar de kaart", async () => {
    const rect = scrollingPage();
    try {
      await render([open()], { messagesAfter: 800 });
      await until(() => scroller() !== null);
      const area = scroller();
      if (!area) throw new Error("geen scroller");
      await act(async () => {
        area.scrollTop = 120;
        area.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
      });
      await answerReady();
      await until(() => card() !== null);
      await settle(300);
      expect(area.scrollTop).toBe(120);
    } finally {
      rect.mockRestore();
    }
  });

  it("Bekijken en beslissen, en de kaart verdwijnt daarna: de focus gaat naar het invoerveld, niet naar de pagina", async () => {
    const shares: ShareProposal[] = [open()];
    const { refreshShares } = await render(shares);
    await until(() => card() !== null);
    await answerReady();
    await press(tab(copy.ui2.session.tabs.sources));
    await press(buttonNamed(copy.share.review));
    expect(document.activeElement).toBe(card()?.querySelector("[data-share-heading]"));
    // Decided elsewhere: the card goes, with the focus on it.
    shares.length = 0;
    await refreshShares();
    await settle(100);
    expect(card()).toBeNull();
    expect(document.activeElement).toBe(document.querySelector('[data-testid="composer-input"]'));
  });
});
