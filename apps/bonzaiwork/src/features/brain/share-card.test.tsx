// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, useMemo } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackendProvider } from "~/backend/context";
import { createDemoBackend } from "~/backend/demo";
import { keys } from "~/backend/queries";
import { BackendError, type Backend, type HistoryAuthor, type ShareNote, type ShareProposal } from "~/backend/types";
import { copy } from "~/copy";
import { formatDateTime } from "~/lib/format";
import { toast } from "~/components/ui/toast";
import { AttentionCard } from "../home/attention-cards";

import { BrainCards, ChatShareCard } from "./cards";
import { ShareCard, ShareTurnLine, useShareLines, useShareSummary, VERBATIM_TEXT } from "./share-card";
import { CHANGE_WAIT_MS } from "./share-model";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

vi.mock("~/components/ui/toast", async (importOriginal) => ({ ...(await importOriginal<typeof import("~/components/ui/toast")>()), toast: vi.fn() }));

let host: HTMLElement;
let root: Root;

const AUTHOR: HistoryAuthor = { name: "De planner", email: "planner@voorbeeld.nl" };
const NOW = Date.now();

const longText = Array.from({ length: 40 }, (_, i) => `Regel ${i + 1} van de lange notitie`).join("\n");
const NOTES: ShareNote[] = [
  { path: "10 Projects/Alfa/Resources/Meetings/Overleg.md", content: "# Overleg\n\nWe kiezen voor de tweede optie.\n", previous: null, appends: false },
  { path: "10 Projects/Alfa/Resources/Lang.md", content: longText, previous: null, appends: false },
  { path: "10 Projects/Alfa/Alfa.md", content: "# Alfa\n\nOude regel\nNieuwe regel\nStaat\nOok\nzo\nin\nde\nnotitie\nmaar\nver\nweg\nvan\nde\nwijziging\neind\n", previous: "# Alfa\n\nOude regel\nStaat\nOok\nzo\nin\nde\nnotitie\nmaar\nver\nweg\nvan\nde\nwijziging\neind\n", appends: false },
];

/** Notes none of which is long enough to fold: a proposal that can be shared as it stands (U2). */
const SHORT_NOTES: ShareNote[] = NOTES.filter((note) => note.path !== "10 Projects/Alfa/Resources/Lang.md");

function share(patch: Partial<ShareProposal> = {}): ShareProposal {
  return { id: "share_000000000001", projectId: "p-offertes", chatId: "c1", title: "Overleg over Alfa", notes: SHORT_NOTES, version: "versie-1", author: AUTHOR, at: NOW, state: "open", outcome: null, waitingFor: null, ...patch };
}

type Calls = { decide: Array<[string, "accept" | "reject", string]>; setAuthor: HistoryAuthor[] };

function stub(shares: ShareProposal[], options: { decide?: Backend["brains"]["decideShare"]; author?: HistoryAuthor | null } = {}) {
  const base = createDemoBackend({ empty: false, keyMode: "workspace", engineV2: false, noPreferred: false });
  const calls: Calls = { decide: [], setAuthor: [] };
  const backend: Backend = {
    ...base,
    brains: {
      ...base.brains,
      shares: async () => structuredClone(shares),
      author: async () => ({ author: options.author === undefined ? AUTHOR : options.author }),
      setAuthor: async (author) => void calls.setAuthor.push(author),
      decideShare:
        options.decide ??
        (async (id, decision, version) => {
          calls.decide.push([id, decision, version]);
          return share({ id, version, state: decision === "accept" ? "shared" : "rejected" });
        }),
    },
  };
  return { backend, calls };
}

let client: QueryClient;

/** Renders into the same tree each time: a second call is the same card receiving new data, not a new card. */
async function mount(backend: Backend, node: React.ReactNode) {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <BackendProvider backend={backend}>{node}</BackendProvider>
      </QueryClientProvider>,
    );
  });
  await settle();
}

async function settle(ms = 30) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

/** The short wait after a card appeared or changed, before it can be decided (B3). */
const ready = () => settle(CHANGE_WAIT_MS + 50);
const text = () => document.body.textContent ?? "";
const button = (label: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent?.trim().startsWith(label)) ?? null;
const click = async (target: HTMLElement | null) => {
  if (!target) throw new Error("niets om op te klikken");
  await act(async () => {
    target.click();
  });
  await settle();
};
function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const field = (label: string) => [...document.querySelectorAll<HTMLInputElement>("input")].find((entry) => entry.labels?.[0]?.textContent?.startsWith(label)) ?? null;

beforeEach(() => {
  vi.mocked(toast).mockClear();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  localStorage.clear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
});

describe("de deelkaart: wat erop staat is wat er gaat", () => {
  it("toont van elke notitie het pad en de hele tekst, ook van een lange", async () => {
    const { backend } = stub([share()]);
    await mount(backend, <ShareCard share={share({ notes: NOTES })} projectName="Offertes 2026" />);
    expect(text()).toContain(copy.share.title("Offertes 2026"));
    expect(text()).toContain("Overleg over Alfa");
    for (const note of NOTES) expect(text()).toContain(note.path);
    // Een nieuwe notitie: de tekst staat er helemaal.
    expect(text()).toContain("We kiezen voor de tweede optie.");
    // Een lange notitie is ingeklapt, maar elke regel staat er nog.
    for (let line = 1; line <= 40; line += 1) expect(text()).toContain(`Regel ${line} van de lange notitie`);
    expect(document.querySelector('[data-collapsed="true"]')).not.toBeNull();
    expect(button(copy.share.showAll)).not.toBeNull();
    await click(button(copy.share.showAll));
    expect(document.querySelector('[data-collapsed="true"]')).toBeNull();
    expect(button(copy.share.showLess)).not.toBeNull();
  });

  it("toont bij een gewijzigde notitie het verschil, en met één klik de hele notitie", async () => {
    const { backend } = stub([share()]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    const changed = NOTES[2];
    expect(changed).toBeDefined();
    // Het verschil: de nieuwe regel staat erin als "erbij"; een regel ver van de wijziging staat er niet.
    const diff = document.querySelector('[data-testid="share-diff"]');
    expect(diff?.textContent).toContain("Nieuwe regel");
    expect(diff?.textContent).not.toContain("eind");
    await click(button(copy.share.showWhole));
    expect(document.querySelector('[data-testid="share-diff"]')).toBeNull();
    for (const line of (changed?.content ?? "").split("\n").filter(Boolean)) expect(text()).toContain(line);
    expect(button(copy.share.showChanges)).not.toBeNull();
  });

  it("laat een wijziging van alleen het regeleinde zien, met wat er anders is (B8)", async () => {
    const notes: ShareNote[] = [
      { path: "Eind.md", content: "# Eind\nlaatste regel\n", previous: "# Eind\nlaatste regel", appends: false },
      { path: "Windows.md", content: "# Windows\n", previous: "# Windows\r\n", appends: false },
    ];
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes })} projectName="Offertes 2026" />);
    const diffs = [...document.querySelectorAll('[data-testid="share-diff"]')];
    expect(diffs).toHaveLength(2);
    expect(diffs[0]?.textContent).not.toContain(copy.share.unchangedLines(2));
    expect(diffs[0]?.textContent).toContain(copy.share.lineEnd.none);
    expect(diffs[1]?.textContent).toContain(copy.share.lineEnd.crlf);
  });

  it("maakt een verschil van alleen spaties of tabs aan het eind van een regel zichtbaar, zonder de tekst te veranderen (V9)", async () => {
    const notes: ShareNote[] = [{ path: "Spaties.md", content: "# Kop\nRegel  \nTab\t\n", previous: "# Kop\nRegel\nTab\n", appends: false }];
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes })} projectName="Offertes 2026" />);
    const rows = [...document.querySelectorAll<HTMLElement>('[data-testid="share-diff"] > div')];
    const added = rows.filter((row) => row.className.includes("bg-green-3"));
    // De tekst zelf staat er teken voor teken, met de spaties en de tab.
    expect(added.map((row) => row.querySelector('[data-verbatim="true"]')?.textContent)).toEqual(["Regel  ", "Tab\t"]);
    // Wat er aan het eind staat, is gemarkeerd en benoemd.
    expect(added.map((row) => row.querySelector("[data-trailing]")?.textContent)).toEqual(["  ", "\t"]);
    expect(added[0]?.textContent).toContain(copy.share.trailing(2, 0, 0));
    expect(added[1]?.textContent).toContain(copy.share.trailing(0, 1, 0));
    // De oude regels hebben niets aan het eind: daar staat geen markering.
    const removed = rows.filter((row) => row.className.includes("bg-red-3"));
    expect(removed.every((row) => row.querySelector("[data-trailing]") === null)).toBe(true);
  });

  it("markeert ook een harde spatie aan het eind: geen twee keer zichtbaar dezelfde regel (Y8)", async () => {
    const notes: ShareNote[] = [{ path: "Hard.md", content: "# Kop\nRegel\u00a0\n", previous: "# Kop\nRegel\n", appends: false }];
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes })} projectName="Offertes 2026" />);
    const added = [...document.querySelectorAll<HTMLElement>('[data-testid="share-diff"] > div')].filter((row) => row.className.includes("bg-green-3"));
    expect(added.map((row) => row.querySelector('[data-verbatim="true"]')?.textContent)).toEqual(["Regel\u00a0"]);
    expect(added.map((row) => row.querySelector("[data-trailing]")?.textContent)).toEqual(["\u00a0"]);
    expect(added[0]?.textContent).toContain(copy.share.trailing(0, 0, 1));
  });

  it("heeft geen veld om de tekst te bewerken", async () => {
    const { backend } = stub([share()]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    expect(document.querySelectorAll("textarea, [contenteditable]")).toHaveLength(0);
    expect(document.querySelectorAll("input")).toHaveLength(0);
    expect(button(copy.share.share)).not.toBeNull();
    expect(button(copy.share.reject)).not.toBeNull();
  });

  it("noemt de naam en het e-mailadres waaronder het gedeeld wordt", async () => {
    const { backend } = stub([share()]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    expect(text()).toContain(copy.share.as(AUTHOR.name, AUTHOR.email));
  });
});

describe("het akkoord", () => {
  it("stuurt precies de versie mee die de kaart toonde", async () => {
    const { backend, calls } = stub([share({ version: "versie-A" })]);
    await mount(backend, <ShareCard share={share({ version: "versie-A" })} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_000000000001", "accept", "versie-A"]]);
  });


  it("stuurt bij Niet delen de versie ook mee", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share({ version: "versie-A" })} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    expect(calls.decide).toEqual([["share_000000000001", "reject", "versie-A"]]);
  });

  it("laat de kaart opnieuw laden en zegt dat het voorstel veranderd is bij share_changed", async () => {
    const fresh = share({ version: "versie-nieuw", title: "Nieuwe titel" });
    let list = [share({ version: "versie-A" })];
    const { backend } = stub([], {
      decide: async () => {
        list = [fresh];
        throw new BackendError("share_changed", copy.share.errors.changed, 409);
      },
    });
    const live: Backend = { ...backend, brains: { ...backend.brains, shares: async () => structuredClone(list) } };
    await mount(live, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    expect(text()).toContain("Overleg over Alfa");
    await ready();
    await click(button(copy.share.share));
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(copy.share.errors.changed);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    expect(text()).toContain("Nieuwe titel");
  });

  it("toont bij een weigering de zin van de backend: één vertaling van code naar zin (A2)", async () => {
    for (const code of ["proposal_not_found", "share_changed", "share_decided", "author_missing", "read_only"]) {
      const { backend } = stub([], { decide: async () => Promise.reject(new BackendError(code, `De zin van de backend bij ${code}`, 409)) });
      await mount(backend, <ShareCard key={code} share={share()} projectName="Offertes 2026" />);
      await ready();
      await click(button(copy.share.share));
      expect(document.querySelector('[role="alert"]')?.textContent).toBe(`De zin van de backend bij ${code}`);
    }
  });
});


/**
 * B3: the person can never agree to something they did not see. Every way a click or ⏎ could land on
 * other content than was read, played out: the card holds on to what it showed, says so when that
 * changes, and only takes a decision after a short wait, with the version of what is on it now.
 */
describe("wat getoond is, is waar het akkoord over gaat (B3)", () => {
  const changedNotice = () => document.querySelector('[data-testid="share-changed"]');
  const card = () => document.querySelector<HTMLElement>('[data-testid="share-card"]');
  const press = async (key: string) => {
    const target = card();
    if (!target) throw new Error("geen kaart");
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });
    await settle();
  };

  it("een kaart die net verscheen, op de plek van iets anders, neemt een klik meteen erna niet aan", async () => {
    const { backend, calls } = stub([share()]);
    await mount(backend, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
    await ready();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_000000000001", "accept", "versie-1"]]);
  });

  it("de wachttijd loopt niet door zolang de kaart uit beeld is gescrold; terug in beeld begint hij opnieuw (A52)", async () => {
    let report: (inView: boolean) => void = () => undefined;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) {
          report = (inView) => act(() => callback([{ isIntersecting: inView }]));
        }
        observe() {}
        disconnect() {}
      },
    );
    try {
      const { backend, calls } = stub([share()]);
      await mount(backend, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
      report(false);
      await ready();
      report(true);
      // Just back in view: the wait starts now, so a click right away decides nothing.
      await click(button(copy.share.share));
      expect(calls.decide).toEqual([]);
      await ready();
      await click(button(copy.share.share));
      expect(calls.decide).toEqual([["share_000000000001", "accept", "versie-1"]]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("zet de titel in een eigen leesrichting (A52)", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ title: "Overleg \u05e9\u05dc\u05d5\u05dd" })} projectName="Offertes 2026" />);
    expect(document.querySelector('[data-testid="share-title"] bdi')?.textContent).toBe("Overleg \u05e9\u05dc\u05d5\u05dd");
  });

  it("toont geen deelkaart zolang de teamkennis een probleem heeft, zoals geen toegang: de kaart van de teamkennis zegt waarom (juistheid M1)", async () => {
    const { backend } = stub([share()]);
    const real = backend.brains.list;
    vi.spyOn(backend.brains, "list").mockImplementation(async () =>
      ({ storage: [], brains: (await real()).brains.map((brain) => (brain.projectId === "p-offertes" ? { ...brain, status: { ...brain.status, state: "error", errorCode: "no_access" } } : brain)) }),
    );
    await mount(backend, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    await ready();
    expect(button(copy.share.share)).toBeNull();
  });

  it("een nieuw voorstel met een nieuw id op dezelfde plek: zichtbaar veranderd, een klik meteen erna keurt niets goed", async () => {
    let list = [share({ id: "share_a", version: "versie-A", title: "Eerste voorstel" })];
    const { backend, calls } = stub([]);
    const live: Backend = { ...backend, brains: { ...backend.brains, shares: async () => structuredClone(list) } };
    await mount(live, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    await ready();
    expect(changedNotice()).toBeNull();
    list = [share({ id: "share_b", version: "versie-B", title: "Tweede voorstel", at: NOW + 1 })];
    await act(async () => {
      await client.invalidateQueries({ queryKey: keys.shares });
    });
    await settle();
    expect(text()).toContain("Tweede voorstel");
    expect(changedNotice()?.textContent).toBe(copy.share.errors.changed);
    expect(button(copy.share.share)?.disabled).toBe(true);
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
    await ready();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_b", "accept", "versie-B"]]);
  });

  it("hetzelfde id met een andere versie: zichtbaar veranderd, en daarna de versie van wat er nu staat", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share({ version: "versie-A" })} projectName="Offertes 2026" />);
    await ready();
    await mount(backend, <ShareCard share={share({ version: "versie-B", title: "Andere titel" })} projectName="Offertes 2026" />);
    expect(changedNotice()).not.toBeNull();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
    await ready();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_000000000001", "accept", "versie-B"]]);
  });

  it("hetzelfde id en dezelfde versie met andere inhoud: ook dat is een verandering", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    const other: ShareNote[] = [{ path: "10 Projects/Alfa/Anders.md", content: "Iets anders\n", previous: null, appends: false }];
    await mount(backend, <ShareCard share={share({ notes: other })} projectName="Offertes 2026" />);
    expect(changedNotice()).not.toBeNull();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
  });

  it("een andere auteur: zichtbaar veranderd en niet meteen te delen", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    await mount(backend, <ShareCard share={share({ author: { name: "Iemand anders", email: "anders@voorbeeld.nl" } })} projectName="Offertes 2026" />);
    expect(text()).toContain(copy.share.as("Iemand anders", "anders@voorbeeld.nl"));
    expect(changedNotice()).not.toBeNull();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
  });

  it("na naam en e-mail op de kaart: haalt het voorstel opnieuw op en deelt met de versie die de auteur dekt", async () => {
    const author = { name: "De planner", email: "planner@voorbeeld.nl" };
    let list = [share({ author: null, version: "zonder-auteur" })];
    const { backend, calls } = stub([], { author: null });
    const live: Backend = {
      ...backend,
      brains: {
        ...backend.brains,
        shares: async () => structuredClone(list),
        setAuthor: async (chosen) => {
          calls.setAuthor.push(chosen);
          list = [share({ author: chosen, version: "met-auteur" })];
        },
      },
    };
    await mount(live, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    type(field(copy.share.authorName) as HTMLInputElement, author.name);
    type(field(copy.share.authorEmail) as HTMLInputElement, author.email);
    await ready();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_000000000001", "accept", "met-auteur"]]);
    expect(changedNotice()).toBeNull();
  });

  it("na naam en e-mail op de kaart: is er meer veranderd dan de auteur, dan deelt hij niet en vraagt hij opnieuw om aandacht", async () => {
    let list = [share({ author: null, version: "zonder-auteur" })];
    const { backend, calls } = stub([], { author: null });
    const live: Backend = {
      ...backend,
      brains: {
        ...backend.brains,
        shares: async () => structuredClone(list),
        setAuthor: async (chosen) => {
          list = [share({ author: chosen, version: "anders", title: "Een andere titel" })];
        },
      },
    };
    await mount(live, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    type(field(copy.share.authorName) as HTMLInputElement, "De planner");
    type(field(copy.share.authorEmail) as HTMLInputElement, "planner@voorbeeld.nl");
    await ready();
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
    expect(text()).toContain("Een andere titel");
    expect(changedNotice()).not.toBeNull();
  });

  it("Enter en Esc terwijl de kaart net wisselde, doen niets; daarna deelt alleen de knop, met wat er nu staat (V2)", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share({ version: "versie-A" })} projectName="Offertes 2026" />);
    await ready();
    await mount(backend, <ShareCard share={share({ version: "versie-B" })} projectName="Offertes 2026" />);
    await press("Enter");
    await press("Escape");
    expect(calls.decide).toEqual([]);
    await ready();
    await press("Enter");
    await press("Escape");
    expect(calls.decide).toEqual([]);
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_000000000001", "accept", "versie-B"]]);
  });

  it("een dubbele klik deelt één keer", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    const target = button(copy.share.share);
    await act(async () => {
      target?.click();
      target?.click();
    });
    await settle();
    expect(calls.decide).toHaveLength(1);
  });

  it("een antwoord over het vorige voorstel dat later binnenkomt, komt niet op de kaart van het nieuwe", async () => {
    let fail: (reason: unknown) => void = () => undefined;
    const { backend } = stub([], { decide: () => new Promise((_resolve, reject) => { fail = reject; }) });
    await mount(backend, <ShareCard share={share({ id: "share_a", version: "versie-A" })} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.share));
    await mount(backend, <ShareCard share={share({ id: "share_b", version: "versie-B", title: "Tweede voorstel" })} projectName="Offertes 2026" />);
    await act(async () => {
      fail(new BackendError("share_decided", copy.share.errors.decided, 409));
    });
    await settle();
    expect(text()).toContain("Tweede voorstel");
    expect(text()).not.toContain(copy.share.errors.decided);
    expect(changedNotice()).not.toBeNull();
  });
});

/**
 * V2: the share card has no chords of its own. A click on a note's name gave the card focus, and ⏎ then
 * shared notes that were never on screen; now only the "Delen" button, after every note, agrees.
 */
describe("geen sneltoetsen op de deelkaart (V2)", () => {
  const card = () => document.querySelector<HTMLElement>('[data-testid="share-card"]');
  const pressOn = async (target: Element | null, key: string) => {
    if (!target) throw new Error("niets om op te drukken");
    await act(async () => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });
    await settle();
  };

  it("Enter of Esc op of in de kaart doet niets, ook als alles bekeken is", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(false);
    for (const target of [card(), document.querySelector('[data-testid="share-note-what"]'), document.querySelector('[data-testid="share-note-body"]')]) {
      await pressOn(target, "Enter");
      await pressOn(target, "Escape");
    }
    expect(calls.decide).toEqual([]);
  });

  it("de kaart zelf krijgt geen focus en belooft geen toetsen", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    expect(card()?.hasAttribute("tabindex")).toBe(false);
    expect(card()?.hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(card()?.querySelectorAll("kbd")).toHaveLength(0);
  });

  it("met de knop zelf gaat het wel: Delen en Niet delen zijn gewone knoppen", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    expect(calls.decide).toEqual([["share_000000000001", "reject", "versie-1"]]);
  });
});

/** U2: nothing goes that was not opened to the end, and nothing scrolls inside the card. */
describe("lange notities: delen kan pas als alles open is (U2)", () => {
  const long = (path: string) => ({ path, content: Array.from({ length: 30 }, (_, i) => `Regel ${i + 1}`).join("\n"), previous: null, appends: false });
  const twoLong = [long("10 Projects/Alfa/Een.md"), long("10 Projects/Alfa/Twee.md")];
  const showAll = () => [...document.querySelectorAll<HTMLButtonElement>("button")].filter((entry) => entry.textContent?.trim() === copy.share.showAll);
  const card = () => document.querySelector<HTMLElement>('[data-testid="share-card"]');
  const press = async (key: string) => {
    await act(async () => {
      card()?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    });
    await settle();
  };

  it("laat niet delen zolang een notitie ingeklapt is, ook niet met Enter, en zegt wat er nog te bekijken is", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: twoLong })} projectName="Offertes 2026" />);
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(true);
    expect(text()).toContain(copy.share.viewFirst(2));
    await click(button(copy.share.share));
    await press("Enter");
    expect(calls.decide).toEqual([]);
    // Eén uitgeklapt, één nog niet.
    await click(showAll()[0] ?? null);
    expect(button(copy.share.share)?.disabled).toBe(true);
    expect(text()).toContain(copy.share.viewFirst(1));
    await press("Enter");
    expect(calls.decide).toEqual([]);
    // Alles uit: delen kan met de knop, de regel is weg. Enter op de kaart doet niets (V2).
    await click(showAll()[0] ?? null);
    expect(button(copy.share.share)?.disabled).toBe(false);
    expect(text()).not.toContain("Bekijk eerst");
    await press("Enter");
    expect(calls.decide).toEqual([]);
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([["share_000000000001", "accept", "versie-1"]]);
  });

  it("Niet delen werkt altijd, ook met een ingeklapte notitie", async () => {
    const { backend, calls } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: twoLong })} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    expect(calls.decide).toEqual([["share_000000000001", "reject", "versie-1"]]);
  });

  it("de regel bij de knop brengt met één klik naar de eerste ingeklapte notitie", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: twoLong })} projectName="Offertes 2026" />);
    await ready();
    await click(showAll()[0] ?? null);
    await click(button(copy.share.viewFirst(1)));
    expect(document.activeElement).toBe(showAll()[0]);
    expect(document.activeElement?.closest("li")?.textContent).toContain("Twee.md");
  });

  it("brengt de eerste ingeklapte notitie in beeld door alleen de scroller van de chat te schuiven, nooit met scrollIntoView (V1)", async () => {
    const intoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => undefined);
    const rect = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const top = this.hasAttribute("data-scroller") ? 100 : this.tagName === "LI" && this.textContent?.includes("Twee.md") ? 700 : 0;
      return DOMRect.fromRect({ x: 0, y: top, width: 100, height: 10 });
    });
    const { backend } = stub([]);
    await mount(
      backend,
      <div data-testid="app" style={{ overflow: "hidden" }}>
        <div data-scroller="" data-testid="scroller" style={{ overflowY: "auto" }}>
          <ShareCard share={share({ notes: twoLong })} projectName="Offertes 2026" />
        </div>
      </div>,
    );
    await ready();
    await click(showAll()[0] ?? null);
    await click(button(copy.share.viewFirst(1)));
    rect.mockRestore();
    intoView.mockRestore();
    expect(intoView).not.toHaveBeenCalled();
    expect(document.querySelector<HTMLElement>('[data-testid="scroller"]')?.scrollTop).toBe(700 - 100 - 16);
    expect(document.querySelector<HTMLElement>('[data-testid="app"]')?.scrollTop).toBe(0);
    expect(document.documentElement.scrollTop).toBe(0);
  });

  it("een lange notitie staat in de pagina: geen vak met een eigen scrollbalk, ook niet uitgeklapt", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: twoLong })} projectName="Offertes 2026" />);
    const scrolling = () => [...(card()?.querySelectorAll<HTMLElement>("*") ?? [])].filter((entry) => /auto|scroll/.test(entry.className.toString()) && entry.className.toString().includes("overflow-y"));
    expect(scrolling()).toEqual([]);
    await click(showAll()[0] ?? null);
    expect(scrolling()).toEqual([]);
  });

  it("een gewijzigde notitie met een kort verschil telt als gezien; een lang verschil moet uitgeklapt", async () => {
    const lines = Array.from({ length: 40 }, (_, i) => `Regel ${i + 1}`);
    const previous = lines.join("\n");
    const changed = lines.map((line, i) => (i % 3 === 0 ? `${line} anders` : line)).join("\n");
    const { backend } = stub([]);
    // Eén wijziging van weinig regels: het verschil past, er is niets ingeklapt.
    await mount(backend, <ShareCard share={share({ notes: [{ path: "Klein.md", content: lines.map((line, i) => (i === 20 ? "Nieuw" : line)).join("\n"), previous, appends: false }] })} projectName="Offertes 2026" />);
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(false);
    // Veel wijzigingen: het verschil is lang en blijft ingeklapt tot het open is.
    await mount(backend, <ShareCard share={share({ id: "share_groot", notes: [{ path: "Groot.md", content: changed, previous, appends: false }] })} projectName="Offertes 2026" />);
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(true);
    await click(showAll()[0] ?? null);
    expect(button(copy.share.share)?.disabled).toBe(false);
  });

  it("verandert het voorstel, dan is alles wat lang is weer ingeklapt", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: twoLong })} projectName="Offertes 2026" />);
    await ready();
    await click(showAll()[0] ?? null);
    await click(showAll()[0] ?? null);
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(false);
    await mount(backend, <ShareCard share={share({ notes: twoLong, version: "versie-2", title: "Andere titel" })} projectName="Offertes 2026" />);
    expect(showAll()).toHaveLength(2);
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(true);
  });
});

/** U3: what the card shows is what goes, sign for sign: three dashes are three dashes. */
describe("de tekst staat teken voor teken op de kaart (U3)", () => {
  const frontmatter = "---\ntype: meeting\ndate: 2026-12-15\n---\n# Overleg\n";

  it("toont drie streepjes als drie streepjes, in een lettertype zonder ligaturen", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: [{ path: "Nieuw.md", content: frontmatter, previous: null, appends: false }] })} projectName="Offertes 2026" />);
    const body = document.querySelector<HTMLElement>('[data-verbatim="true"]');
    expect(body?.textContent).toBe(frontmatter);
    expect(body?.textContent?.split("\n")[0]).toBe("---");
    for (const token of VERBATIM_TEXT.split(" ")) expect(body?.className).toContain(token);
    expect(VERBATIM_TEXT).toContain("font-mono");
    expect(VERBATIM_TEXT).toContain("[font-variant-ligatures:none]");
    expect(VERBATIM_TEXT).toContain("'calt'_0");
    expect(VERBATIM_TEXT).toContain("'liga'_0");
  });

  it("zet ook de regels van een verschil in dat lettertype, met de streepjes ongemoeid", async () => {
    const { backend } = stub([]);
    const note: ShareNote = { path: "Oud.md", content: "---\nnieuw\n---\n", previous: "---\n---\n", appends: false };
    await mount(backend, <ShareCard share={share({ notes: [note] })} projectName="Offertes 2026" />);
    const rows = [...document.querySelectorAll<HTMLElement>('[data-testid="share-diff"] [data-verbatim="true"]')].map((row) => row.textContent);
    expect(rows).toContain("---");
    expect(rows).toContain("nieuw");
    expect(rows.every((row) => !row?.includes("—") && !row?.includes("–"))).toBe(true);
  });
});

/** C1: one line in plain words above each note says what it is and where it lands; the path small under it. */
describe("wat een notitie is en waar ze komt (C1, U4)", () => {
  it("zegt bij elke notitie in gewone woorden wat het is en waar het bij het team komt", async () => {
    const notes: ShareNote[] = [
      { path: "01 Journal/Meetings/Nieuw.md", content: "x\n", previous: null, appends: false },
      { path: "Map/Gewijzigd.md", content: "b\n", previous: "a\n", appends: false },
      { path: "_system/Index.md", content: "a\nb\n", previous: "a\n", appends: true },
      { path: "taken.md", content: "- [ ] een\n- [ ] twee\n", previous: "- [ ] een\n", appends: true },
    ];
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes })} projectName="Offertes 2026" />);
    const lines = [...document.querySelectorAll('[data-testid="share-note-what"]')].map((line) => line.textContent);
    expect(lines).toEqual([
      copy.share.noteWhat.new("Nieuw", "de vergaderingen"),
      copy.share.noteWhat.changed("Gewijzigd"),
      copy.share.noteWhat.index(1),
      copy.share.noteWhat.todos(1),
    ]);
    expect(lines[2]).toBe("Komt erbij in de inhoudsopgave van het team: één regel");
  });

  it("houdt het hele pad klein onder de regel, elk deel in zijn eigen leesrichting (A52)", async () => {
    const path = "10 Projects/Alfa/Resources/Meetings/2026-12-15 Overleg.md";
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: [{ path, content: "x\n", previous: null, appends: false }] })} projectName="Offertes 2026" />);
    const shown = document.querySelector('[data-testid="share-note-path"]');
    expect(shown?.textContent).toBe(path);
    expect(shown?.querySelectorAll("bdi")).toHaveLength(5);
    // The name without the date before it (slotronde, review-2 rij 4). A Meetings deep in a project is called what the
    // other places call it, not by its English name (G107).
    expect(document.querySelector('[data-testid="share-note-what"]')?.textContent).toBe(copy.share.noteWhat.new("Overleg", "de vergaderingen"));
  });

  it("zegt de map in gewone woorden alleen op de plek waar een teambrein haar standaard heeft (juistheid K6)", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: [{ path: "30 Resources/Concepts/Marge.md", content: "x\n", previous: null, appends: false }] })} projectName="Offertes 2026" />);
    expect(document.querySelector('[data-testid="share-note-what"]')?.textContent).toBe(copy.share.noteWhat.new("Marge", "de begrippen"));
    await mount(backend, <ShareCard share={share({ notes: [{ path: "20 Areas/Projects/Marge.md", content: "x\n", previous: null, appends: false }] })} projectName="Offertes 2026" />);
    expect(document.querySelector('[data-testid="share-note-what"]')?.textContent).toBe(copy.share.noteWhat.new("Marge", "Projects"));
  });

  it("noemt een map die een teambrein niet standaard heeft bij haar eigen naam (slotronde, review-2 rij 4)", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: [{ path: "10 Projects/Alfa/Offertes/Kortingen.md", content: "x\n", previous: null, appends: false }] })} projectName="Offertes 2026" />);
    expect(document.querySelector('[data-testid="share-note-what"]')?.textContent).toBe(copy.share.noteWhat.new("Kortingen", "Offertes"));
  });

  it("een notitie op het hoogste niveau komt bij het team zonder map", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share({ notes: [{ path: "Los.md", content: "x\n", previous: null, appends: false }] })} projectName="Offertes 2026" />);
    expect(document.querySelector('[data-testid="share-note-what"]')?.textContent).toBe(copy.share.noteWhat.new("Los", null));
  });

  it("zegt vooraf dat het team de naam houdt en dat terughalen niet kan (A54, C2)", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    expect(document.querySelector('[data-testid="share-lasting"]')?.textContent).toBe(copy.share.lasting);
    expect(copy.share.lasting).toMatch(/Terughalen kan niet/);
  });
});

describe("naam en e-mail (R9)", () => {
  it("laat zonder ingestelde naam en e-mail niet delen, en vraagt ze op de kaart", async () => {
    const { backend, calls } = stub([], { author: null });
    await mount(backend, <ShareCard share={share({ author: null })} projectName="Offertes 2026" />);
    expect(field(copy.share.authorName)).not.toBeNull();
    expect(field(copy.share.authorEmail)).not.toBeNull();
    // Niets vooraf ingevuld (C6): de velden zijn leeg tot jij iets typt.
    expect(field(copy.share.authorName)?.value).toBe("");
    expect(field(copy.share.authorEmail)?.value).toBe("");
    await ready();
    expect(button(copy.share.share)?.disabled).toBe(true);
    // Naast de uitgezette knop staat waarom (A46).
    expect(document.querySelector('[data-testid="share-author-first"]')?.textContent).toBe(copy.team.authorFirst);
    await click(button(copy.share.share));
    expect(calls.decide).toEqual([]);
    type(field(copy.share.authorName) as HTMLInputElement, "De planner");
    type(field(copy.share.authorEmail) as HTMLInputElement, "geen-adres");
    expect(button(copy.share.share)?.disabled).toBe(true);
    // Onder het veld de reden (A46).
    expect(document.body.textContent).toContain(copy.share.authorEmailInvalid);
  });

  it("zet eerst naam en e-mail en deelt dan", async () => {
    const order: string[] = [];
    const { backend, calls } = stub([], { author: null });
    const wrapped: Backend = {
      ...backend,
      brains: {
        ...backend.brains,
        setAuthor: async (author) => {
          order.push("setAuthor");
          calls.setAuthor.push(author);
        },
        shares: async () => {
          order.push("shares");
          return [share({ author: calls.setAuthor.at(-1) ?? null })];
        },
        decideShare: async (id, decision, version) => {
          order.push("decideShare");
          calls.decide.push([id, decision, version]);
          return share({ id, state: "shared" });
        },
      },
    };
    await mount(wrapped, <ShareCard share={share({ author: null })} projectName="Offertes 2026" />);
    type(field(copy.share.authorName) as HTMLInputElement, "De planner");
    type(field(copy.share.authorEmail) as HTMLInputElement, "planner@voorbeeld.nl");
    await ready();
    await click(button(copy.share.share));
    expect(order).toEqual(["setAuthor", "shares", "decideShare"]);
    expect(calls.setAuthor).toEqual([{ name: "De planner", email: "planner@voorbeeld.nl" }]);
  });
});

describe("de kaart staat alleen in de chat van het voorstel", () => {
  it("toont de kaart in chat c1 en niets in chat c2", async () => {
    const { backend } = stub([share({ chatId: "c1" })]);
    await mount(backend, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    expect(text()).toContain(copy.share.title("Offertes 2026"));
    await mount(backend, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c2" />);
    expect(text()).not.toContain(copy.share.title("Offertes 2026"));
    expect(document.querySelector('[data-testid="share-card"]')).toBeNull();
  });

  it("verbergt de herstelkaart van het brein niet: die komt eerst, het voorstel daarna (B11)", async () => {
    const { backend } = stub([share({ chatId: "c1" })]);
    const { brains } = await backend.brains.list();
    const broken = brains.map((brain) => (brain.projectId === "p-offertes" ? { ...brain, status: { ...brain.status, state: "error" as const, error: "Bijwerken is gestopt." } } : brain));
    expect(broken.some((brain) => brain.projectId === "p-offertes")).toBe(true);
    const failing: Backend = { ...backend, brains: { ...backend.brains, list: async () => ({ brains: structuredClone(broken), storage: [] }) } };
    await mount(
      failing,
      <>
        <BrainCards projectId="p-offertes" />
        <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />
      </>,
    );
    expect(document.querySelector('[data-testid="brain-error"]')).not.toBeNull();
    expect(button(copy.share.share)).toBeNull();
  });

  it("toont tijdens het delen dezelfde kaart zonder knoppen, met 'Bezig met delen'", async () => {
    const { backend } = stub([share({ state: "sharing" })]);
    await mount(backend, <ChatShareCard projectId="p-offertes" projectName="Offertes 2026" chatId="c1" />);
    expect(text()).toContain("We kiezen voor de tweede optie.");
    expect(text()).toContain(copy.share.sharing);
    expect(button(copy.share.share)).toBeNull();
  });
});

/** The lines of a chat's turns, each list under its turn (U1); by default one turn that began before every proposal. */
function Lines(props: { chatId: string; starts?: number[]; projectId?: string }) {
  const starts = useMemo(() => props.starts ?? [NOW - 600_000], [props.starts]);
  const turns = useShareLines(props.projectId ?? "p-offertes", props.chatId, starts, starts.length);
  return (
    <>
      {turns.map((lines, turn) => (
        <div key={turn} data-turn={turn}>
          {lines.map((line) => (
            <ShareTurnLine key={line.id} line={line} />
          ))}
        </div>
      ))}
    </>
  );
}

describe("de melding na de beurt", () => {
  const ended = (patch: Partial<ShareProposal>) => share({ state: "shared", outcome: { at: NOW, commit: "abc1234", problem: null, path: null, line: null, by: null, keptIn: null, later: false }, ...patch });

  it("zegt dat het gedeeld is, met het aantal notities", async () => {
    const { backend } = stub([ended({})]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toContain(copy.share.done(["Overleg", "Alfa"]));
  });

  it("zegt niets in een andere chat", async () => {
    const { backend } = stub([ended({})]);
    await mount(backend, <Lines chatId="c2" />);
    expect(text()).toBe("");
  });

  it("zegt dat het wacht op verbinding en laat het intrekken", async () => {
    const { backend, calls } = stub([share({ state: "waiting", waitingFor: "connection", version: "versie-W" })]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toContain(copy.share.waiting.connection);
    await click(button(copy.share.withdraw));
    expect(calls.decide).toEqual([["share_000000000001", "reject", "versie-W"]]);
  });

  it("zegt bij een conflict wie, welke notitie en waar de eigen versie staat", async () => {
    const conflict = ended({ state: "conflict", outcome: { at: NOW, commit: null, problem: "conflict", path: "10 Projects/Alfa/Alfa.md", line: null, by: "De boekhouder", keptIn: "Niet gedeeld/2026-12-15 10.30", later: false } });
    const { backend } = stub([conflict]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toContain("De boekhouder");
    // De notitie bij haar naam, zonder map (B2); de eigen kopie met het moment in je eigen tijd (A42).
    expect(text()).toContain("'Alfa'");
    expect(text()).not.toContain("10 Projects");
    expect(text()).toContain(copy.share.keptIn(formatDateTime(NOW)));
  });

  it("valt niet om bij een mislukking zonder uitkomst", async () => {
    const { backend } = stub([share({ state: "failed", outcome: null })]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toContain(copy.share.problem.unknown);
  });

  it("laat de regel van een vorige poging weg zodra er een nieuw voorstel open staat (B12)", async () => {
    const failed = ended({ id: "share_oud", state: "failed", at: NOW - 60_000, outcome: { at: NOW - 30_000, commit: null, problem: "unknown", path: null, line: null, by: null, keptIn: null, later: false } });
    const fresh = share({ id: "share_nieuw", at: NOW });
    const { backend } = stub([failed, fresh]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toBe("");
  });

  it("houdt een wachtend voorstel in de regel, ook naast een nieuw voorstel: het kan nog worden ingetrokken", async () => {
    const waiting = share({ id: "share_oud", state: "waiting", at: NOW - 60_000 });
    const fresh = share({ id: "share_nieuw", at: NOW });
    const { backend } = stub([waiting, fresh]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toContain(copy.share.waiting.connection);
  });

  it("noemt een afgewezen voorstel niet", async () => {
    const { backend } = stub([share({ state: "rejected", notes: [] })]);
    await mount(backend, <Lines chatId="c1" />);
    expect(text()).toBe("");
  });
});

/** U1: a line is about the proposal of its own turn, and declining stays visible in the chat. */
describe("de regel hoort bij de beurt van het voorstel (U1)", () => {
  const T0 = NOW - 600_000;
  const turnLines = () => [...document.querySelectorAll<HTMLElement>("[data-turn]")].map((turn) => turn.textContent ?? "");
  const shared = (patch: Partial<ShareProposal>) =>
    share({ state: "shared", outcome: { at: NOW, commit: "abc1234", problem: null, path: null, line: null, by: null, keptIn: null, later: false }, ...patch });

  it("zet de regel onder de beurt waarin het voorstel gedaan is, niet onder de laatste", async () => {
    const { backend } = stub([shared({ at: T0 + 30_000 })]);
    await mount(backend, <Lines chatId="c1" starts={[T0, T0 + 60_000, T0 + 120_000]} />);
    expect(turnLines()).toEqual([expect.stringContaining(copy.share.done(["Overleg", "Alfa"])), "", ""]);
  });

  it("een tweede poging in een latere beurt laat de regel van de eerste bij de eerste beurt", async () => {
    const first = shared({ id: "share_een", at: T0 + 30_000 });
    const second = shared({ id: "share_twee", at: T0 + 90_000, notes: SHORT_NOTES.slice(0, 1) });
    const { backend } = stub([first, second]);
    await mount(backend, <Lines chatId="c1" starts={[T0, T0 + 60_000]} />);
    expect(turnLines()).toEqual([expect.stringContaining(copy.share.done(["Overleg", "Alfa"])), expect.stringContaining(copy.share.done(["Overleg"]))]);
  });

  it("na Niet delen staat er blijvend dat er niets naar het team is gegaan, ook al haalt de server het voorstel weg", async () => {
    const { backend, calls } = stub([share({ title: "Overleg over Alfa" })]);
    await mount(backend, <ShareCard share={share({ title: "Overleg over Alfa" })} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    expect(calls.decide.map(([, decision]) => decision)).toEqual(["reject"]);
    act(() => root.unmount());
    root = createRoot(host);
    // De server kent het voorstel niet meer; de chat wel, ook na opnieuw openen.
    const { backend: gone } = stub([]);
    await mount(gone, <Lines chatId="c1" />);
    expect(text()).toContain(copy.share.declined("Overleg over Alfa"));
    expect(text()).not.toContain("Gedeeld met het team");
    const line = document.querySelector('[data-testid="share-turn-line"]');
    expect(line?.getAttribute("data-tone")).toBe("declined");
  });

  it("de afwijzing blijft bij haar eigen beurt, een latere poging die wel gedeeld is komt eronder", async () => {
    const { backend } = stub([shared({ id: "share_twee", at: T0 + 90_000, title: "Tweede" })]);
    await mount(backend, <ShareCard share={share({ id: "share_een", at: T0 + 30_000, title: "Eerste" })} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    await mount(backend, <Lines chatId="c1" starts={[T0, T0 + 60_000]} />);
    expect(turnLines()).toEqual([expect.stringContaining(copy.share.declined("Eerste")), expect.stringContaining(copy.share.done(["Overleg", "Alfa"]))]);
  });

  it("na Niet delen en na Niet meer delen staat het één keer in de chat, zonder melding rechtsonder (W5)", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    const { backend: waiting } = stub([share({ id: "share_wacht", state: "waiting", title: "Wachtte" })]);
    await mount(waiting, <Lines chatId="c1" />);
    await click(button(copy.share.withdraw));
    expect(toast).not.toHaveBeenCalled();
  });

  it("een andere chat ziet de afwijzing niet", async () => {
    const { backend } = stub([]);
    await mount(backend, <ShareCard share={share()} projectName="Offertes 2026" />);
    await ready();
    await click(button(copy.share.reject));
    await mount(backend, <Lines chatId="c2" />);
    expect(text()).not.toContain("Niet gedeeld");
  });

  it("een voorstel dat op verbinding wachtte en is ingetrokken, staat daarna als niet gedeeld", async () => {
    const { backend } = stub([share({ state: "waiting", title: "Wachtte" })]);
    await mount(backend, <Lines chatId="c1" />);
    await click(button(copy.share.withdraw));
    // De server heeft hem daarna niet meer: pas dan staat er "Niet gedeeld" (de server is de waarheid, Y6).
    const { backend: gone } = stub([]);
    await mount(gone, <Lines chatId="c1" />);
    await act(async () => {
      await client.invalidateQueries({ queryKey: keys.shares });
    });
    await settle();
    expect(text()).toContain(copy.share.declined("Wachtte"));
  });
});

describe("Voor jou", () => {
  it("toont een open voorstel met een knop naar de chat, zonder daar te delen", async () => {
    const { backend } = stub([]);
    const project = (await backend.projects.list()).find((entry) => entry.id === "p-offertes");
    expect(project).toBeDefined();
    const item = { kind: "share" as const, share: share(), at: NOW };
    await mount(backend, <AttentionCard item={item} project={project ?? null} brain={null} routine={null} onResolved={() => undefined} cardRef={() => undefined} isFocal />);
    expect(text()).toContain(copy.share.title(project?.name ?? ""));
    const link = [...document.querySelectorAll("a")].find((entry) => entry.textContent === copy.share.review);
    expect(link?.getAttribute("href")).toContain("c1");
    expect(button(copy.share.share)).toBeNull();
  });

  it("toont een conflict dat na het wachten kwam met zijn zin", async () => {
    const { backend } = stub([]);
    const project = (await backend.projects.list()).find((entry) => entry.id === "p-offertes");
    const item = { kind: "share" as const, share: share({ state: "failed", outcome: { at: NOW, commit: null, problem: "no_access", path: null, line: null, by: null, keptIn: "Niet gedeeld/x", later: true } }), at: NOW };
    await mount(backend, <AttentionCard item={item} project={project ?? null} brain={null} routine={null} onResolved={() => undefined} cardRef={() => undefined} isFocal />);
    expect(text()).toContain(copy.share.problem.no_access);
    expect(text()).toContain(copy.share.keptIn(formatDateTime(NOW)));
  });
});

vi.setConfig({ testTimeout: 15_000 });

/** A44: "Terwijl je weg was" names what the card came to, not the agent's last words. */
describe("de samenvatting van een chat met een deelkaart (A44)", () => {
  function Summary(props: { chatId: string }) {
    return <p data-testid="summary">{useShareSummary("p-offertes", props.chatId) ?? "geen"}</p>;
  }
  const summary = () => document.querySelector('[data-testid="summary"]')?.textContent;

  it("neemt de uitkomst van de kaart, of dat hij wacht", async () => {
    const { backend } = stub([share({ state: "shared", outcome: { at: NOW, commit: "abc1234", problem: null, path: null, line: null, by: null, keptIn: null, later: false } })]);
    await mount(backend, <Summary chatId="c1" />);
    expect(summary()).toBe(copy.share.done(["Overleg", "Alfa"]));
  });

  it("zegt bij een open kaart dat hij op je wacht, en niets bij een chat zonder kaart", async () => {
    const { backend } = stub([share()]);
    await mount(backend, <Summary chatId="c1" />);
    expect(summary()).toBe(copy.share.need(share()));
    act(() => root.unmount());
    root = createRoot(host);
    await mount(backend, <Summary chatId="c9" />);
    expect(summary()).toBe("geen");
  });
});
