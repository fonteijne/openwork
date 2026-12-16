import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUpRight, Clock, Ellipsis, Lock, RotateCcw, Users, WifiOff, X } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys, projectModels, startModel, useAgents, useBrainAuthor, usePersonalBrain, useRefreshAttention, useStatus } from "~/backend/queries";
import type { Chat, ChatError, Message, Project } from "~/backend/types";
import { useDocumentTitle } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { EmptyState, Skeleton } from "~/components/ui/misc";
import { Sheet } from "~/components/ui/overlay";
import { Tabs } from "~/components/ui/tabs";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { href, navigate } from "~/lib/router";
import { inView, SCROLLER, scrollToTop } from "~/lib/scroller";
import { readLocalJson, writeLocal, writeLocalJson } from "~/lib/storage";
import { scrollBehavior } from "~/lib/use-media";

import { BrainPermissionCard, isBrainRead } from "~/features/brain/brain-permission";
import { BrainCards, ChatShareCard, SharePendingLine } from "~/features/brain/cards";
import { ShareTurnLine, useShareLines } from "~/features/brain/share-card";
import { useChatStatus } from "~/features/brain/share-model";
import { BrainTurnLine } from "~/features/brain/turn-line";
import { visibilityLabel } from "../project/frame";
import { useProjectState, useRuntime } from "../project/runtime";
import { isOptimistic } from "../project/store";
import { useTabs } from "../shell/tabs-store";
import { useTurnAnnouncement } from "./announce";
import { chatBlocked } from "./blocked";
import { ChatActions } from "./chat-actions";
import { Composer, type ComposerHandle, type ComposerSubmit } from "./composer";
import { DocumentPanel } from "./document-panel";
import { closeProjectFile, useOpenedFile, useOpenProjectFile } from "./file-link";
import { PermissionCard, QuestionCard } from "./interaction-cards";
import { AssistantTurn, ThinkingLine, UserMessage, type TurnActions } from "./message-view";
import { SessionInfo } from "./session-info";
import { deliveredDocuments, effectiveChoice, firstName, latestDocument, parseSessionChoice, sessionChoiceKey, sessionSources, sharesOffered, type SessionChoice } from "./session-model";
import { useMirrorSession, useRefreshSessions } from "./session-cache";
import { SourcesView } from "./sources-view";

// "Maak hier een routine van" (brief §8): the editor is the routines page's chunk, fetched on first use.
const RoutineEditor = lazy(() => import("../routines/routine-editor").then((module) => ({ default: module.RoutineEditor })));

const text = copy.ui2.session;

type Item = { kind: "user"; message: Message } | { kind: "turn"; key: string; messages: Message[] };
type View = "answer" | "sources";

function toItems(messages: Message[]): Item[] {
  const items: Item[] = [];
  for (const message of messages) {
    if (message.role === "user") {
      items.push({ kind: "user", message });
      continue;
    }
    const last = items.at(-1);
    if (last?.kind === "turn") last.messages.push(message);
    else items.push({ kind: "turn", key: message.id, messages: [message] });
  }
  return items;
}

/** The items before message `id` (an undo hides it and all after it): the first items, the turn it stands in cut short. */
function itemsBefore(items: readonly Item[], id: string): Item[] {
  const out: Item[] = [];
  for (const item of items) {
    if (item.kind === "user") {
      if (item.message.id === id) break;
      out.push(item);
      continue;
    }
    const at = item.messages.findIndex((message) => message.id === id);
    if (at < 0) {
      out.push(item);
      continue;
    }
    if (at > 0) out.push({ ...item, messages: item.messages.slice(0, at) });
    break;
  }
  return out;
}

/**
 * Where the answer stands (see `place`):
 * - `open`: the next layout of the loaded answer places it, once it has loaded.
 * - `card`: held at the top of the share card through reflows, until the person scrolls.
 * - `question`: held at the last question through reflows, until the person scrolls.
 * - `follow`: at the end while it grows.
 * - `free`: where the person scrolled; "Naar nieuwste bericht" is offered when the end is out of view.
 */
type Goal = "open" | "card" | "question" | "follow" | "free";

const EMPTY: Message[] = [];

const textOf = (message: Message) => message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");

/** The column the session's words sit in (spec §10.1). */
const COLUMN = "mx-auto w-full max-w-[52rem]";
const GUTTER = "px-4 sm:px-8";

/**
 * The narrowest session area that fits the document panel beside the answer: the session column keeps
 * 28rem while the panel takes 45% (at least 20rem) plus its 12px inset. Narrower, the panel is a sheet.
 */
const INLINE_PANEL_MIN_PX = Math.ceil(((28 + 0.75) * 16) / 0.55);
/** How far below the scroller's top the question sits when a finished session opens (the column's top padding). */
const QUESTION_OFFSET_PX = 32;
/** A session not on the first page of the project's list is looked for on the next pages, up to this many. */
const MAX_SEARCH_PAGES = 20;

const readChoice = (chatId: string) => parseSessionChoice(readLocalJson(sessionChoiceKey(chatId)));

/** The session's name in the breadcrumb: double-click (or the menu) turns it into a field. */
function SessionTitle(props: { project: Project; chat: Chat; editing: boolean; onEditingChange: (editing: boolean) => void }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const refreshSessions = useRefreshSessions();
  const input = useRef<HTMLInputElement>(null);
  const title = sessionTitle(props.chat);
  useDocumentTitle(title);

  useEffect(() => {
    if (!props.editing) return;
    input.current?.focus();
    input.current?.select();
  }, [props.editing]);

  const save = async (value: string) => {
    props.onEditingChange(false);
    const next = value.trim();
    if (!next || next === props.chat.title) return;
    try {
      const renamed = await backend.chats.rename(props.project.id, props.chat.id, next);
      runtime.upsertChat(renamed);
      useTabs.getState().rename(props.chat.id, renamed.title);
      void refreshSessions();
      toast(copy.chat.renamed);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    }
  };

  if (props.editing) {
    return (
      <input
        ref={input}
        defaultValue={props.chat.title}
        aria-label={text.renameLabel}
        className="h-8 w-full min-w-0 rounded-md bg-surface-soft px-2 text-base font-medium text-foreground ring-1 ring-input outline-none focus-visible:ring-ring"
        onBlur={(event) => void save(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void save(event.currentTarget.value);
          } else if (event.key === "Escape") {
            event.preventDefault();
            props.onEditingChange(false);
          }
        }}
      />
    );
  }
  return (
    <h1 tabIndex={-1} data-page-title="" title={text.renameHint} onDoubleClick={() => props.onEditingChange(true)} className="min-w-0 cursor-text truncate text-base font-medium text-foreground outline-none">
      {title}
    </h1>
  );
}

/**
 * A session (UI v2, sketches 02–04; spec §10.1): breadcrumb "Project / Sessie" with the visibility chip
 * and the session menu, stone tabs Antwoord | Bronnen N with "Toon document", the conversation (the
 * question as a heading, the answer in large prose with document cards), and the composer docked below.
 * A document opens in the panel on the right (a sheet on small screens) through `?bestand=`.
 */
export function SessionView(props: { project: Project; chatId: string }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const refreshSessions = useRefreshSessions();
  const status = useStatus();
  const agents = useAgents(props.project.id);
  const author = useBrainAuthor();
  // A reply drops the chat's card from Voor jou at once instead of on the next poll (brief §9).
  const refreshAttention = useRefreshAttention();
  const chat = useProjectState((state) => state.chats[props.chatId]);
  // The sidebar, Sessies and the tabs show this session as it is now, not as of their last poll.
  useMirrorSession(chat);
  const chatsState = useProjectState((state) => state.chatsState);
  const entry = useProjectState((state) => state.messages[props.chatId]);
  const permissions = useProjectState((state) => state.permissions[props.chatId]);
  const questions = useProjectState((state) => state.questions[props.chatId]);
  const connection = useProjectState((state) => state.connection);
  const nextCursor = useProjectState((state) => state.nextCursor);
  const loadingMore = useProjectState((state) => state.loadingMore);
  const hasTab = useTabs((state) => state.tabs.some((tab) => tab.chatId === props.chatId));
  const composer = useRef<ComposerHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const infoAnchor = useRef<HTMLSpanElement>(null);
  /** Where the answer stands now and on its next layout: see `place`. The view is mounted once per chat, so this starts at "open". */
  const goal = useRef<Goal>("open");
  /** "Bekijken en beslissen" was pressed: placing the card puts focus on its heading too, once (Y2). */
  const focusCard = useRef(false);
  /** The chat's share card, while it has one (V3, V4). */
  const shareCard = useRef<HTMLElement | null>(null);
  const searchedPages = useRef(0);
  const [searchFailed, setSearchFailed] = useState(false);
  const [wide, setWide] = useState(() => window.innerWidth >= 1100);
  const [view, setView] = useState<View>("answer");
  const [renaming, setRenaming] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [routineFrom, setRoutineFrom] = useState<Message | null>(null);
  /** Model and werkwijze picked in the ⋯ menu, kept per session on this device. */
  const [stored, setStored] = useState<{ chatId: string; choice: SessionChoice }>(() => ({ chatId: props.chatId, choice: readChoice(props.chatId) }));
  // A chat in Mijn agent starts with the agent "Agent" (brein-harnas-plan H4, P3); the ⋯ menu can still change it.
  const personal = usePersonalBrain();
  const brainAgent = backend.capabilities.harness && personal?.projectId === props.project.id;
  /** The scroll area ends where the composer dock begins (brief §7). */
  const [dockHeight, setDockHeight] = useState(0);
  /** A message typed with ⌘⏎ while the agent ran: sent when the turn ends (T5). */
  const [queued, setQueued] = useState<ComposerSubmit | null>(null);
  /**
   * Turns the person stopped here. The engine marks a cut-short step, but a stop while the
   * words stream leaves no trace: this remembers it, so the turn says "Gestopt door jou" (C5).
   */
  const [stoppedTurns, setStoppedTurns] = useState<readonly string[]>([]);
  const { project } = props;
  const openFile = useOpenProjectFile(project, props.chatId);
  const opened = useOpenedFile(project.id);

  // The view is mounted per chat (`key` in project-page): where the answer stands starts over with the
  // refs themselves. Resetting it here, after the share card's layout effect, undid the card's place (Y3).
  useEffect(() => {
    searchedPages.current = 0;
    setSearchFailed(false);
    setShowJump(false);
    setQueued(null);
    setStoppedTurns([]);
    void runtime.ensureMessages(props.chatId);
  }, [runtime, props.chatId]);

  const messages = entry?.list ?? EMPTY;
  const revertAt = chat?.revertMessageId ? messages.findIndex((message) => message.id === chat.revertMessageId) : -1;
  const visible = revertAt >= 0 ? messages.slice(0, revertAt) : messages;
  // An undo hides everything from one question on: the items on screen are the first ones of all (A2).
  const allItems = useMemo(() => toItems(messages), [messages]);
  const revertId = revertAt >= 0 ? (chat?.revertMessageId ?? null) : null;
  const items = useMemo(() => (revertId ? itemsBefore(allItems, revertId) : allItems), [allItems, revertId]);
  const running = chat?.status === "running" || chat?.status === "waiting";
  // Each share proposal's line stands under the turn it was made in, not at the end of the chat (U1). The
  // turns hidden after an undo count too, so their lines do not slide under a turn on screen (V5).
  const turns = useMemo(() => items.flatMap((item) => (item.kind === "turn" ? [item] : [])), [items]);
  const turnStarts = useMemo(() => allItems.flatMap((item) => (item.kind === "turn" ? [item.messages[0]?.createdAt ?? 0] : [])), [allItems]);
  const shareLines = useShareLines(project.id, props.chatId, turnStarts, turns.length);
  // A share card that waits for the decision counts as "Wacht op jou", like a question (A39).
  const chatStatus = useChatStatus(chat);
  // The agent offers a share and says at once that the card is ready: the card comes with the offer, not
  // seconds later with the next poll, while the person reads that it is there and finds none (U1).
  const queryClient = useQueryClient();
  const offered = useMemo(() => sharesOffered(messages), [messages]);
  useEffect(() => {
    if (offered > 0) void queryClient.invalidateQueries({ queryKey: keys.shares });
  }, [queryClient, offered]);
  const lastItem = items.at(-1);
  const liveTurn = running && lastItem?.kind === "turn" ? lastItem.key : null;
  const awaitingFirstStep = running && lastItem?.kind === "user";
  const blocked = chatBlocked(status.data, project);
  const models = useMemo(() => projectModels(status.data, project), [status.data, project]);
  const choice = effectiveChoice(stored.chatId === props.chatId ? stored.choice : readChoice(props.chatId), models, agents.data ?? null);
  const agent = choice.agent ?? (brainAgent && (agents.data ?? []).some((candidate) => candidate.id === "agent") ? "agent" : null);
  const model = choice.model ?? chat?.model ?? startModel(status.data, project);
  const choose = (patch: Partial<SessionChoice>) => {
    const next = { ...(stored.chatId === props.chatId ? stored.choice : readChoice(props.chatId)), ...patch };
    setStored({ chatId: props.chatId, choice: next });
    writeLocalJson(sessionChoiceKey(props.chatId), next);
  };
  const hasChat = Boolean(chat);
  const sources = useMemo(() => sessionSources(visible, project.path), [visible, project.path]);
  const finishedTurns = useMemo(() => items.flatMap((item) => (item.kind === "turn" && item.key !== liveTurn ? [item.messages] : [])), [items, liveTurn]);
  const documentPath = useMemo(() => latestDocument(finishedTurns, project.path), [finishedTurns, project.path]);
  const drafts = useMemo(() => new Set(deliveredDocuments(visible, project.path)), [visible, project.path]);
  const authorName = firstName(author.data?.author?.name) ?? text.you;
  const title = chat ? sessionTitle(chat) : null;

  // The tab in the bar follows a rename made elsewhere (the engine titles a new session after its first answer).
  useEffect(() => {
    if (title) useTabs.getState().rename(props.chatId, title);
  }, [title, props.chatId]);

  // The dock (cards + composer) floats over the end of the scroll area; the area pads for it.
  useLayoutEffect(() => {
    const element = dock.current;
    if (!element) return;
    const measure = () => setDockHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasChat]);

  // The document panel sits beside the answer only when both fit; narrower, it is a sheet.
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const measure = () => setWide(element.clientWidth >= INLINE_PANEL_MIN_PX);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasChat]);

  const loaded = entry?.state === "ready" && items.length > 0;
  /**
   * "Naar nieuwste bericht" floats over the end of the scroll area: while the share card is in view it
   * would lie over the card's text and catch clicks meant for it, so it waits until the card is out of view (V7).
   */
  const offerJump = (wanted: boolean) => {
    const element = scroller.current;
    const card = shareCard.current;
    setShowJump(wanted && !(element && card?.isConnected && inView(element, card)));
  };
  /** The element a held goal keeps at the top: the share card, or the last question. */
  const held = (element: HTMLElement): Element | null => {
    if (goal.current === "card") return shareCard.current?.isConnected ? shareCard.current : null;
    if (goal.current !== "question") return null;
    const questions = element.querySelectorAll('[data-role="user"]');
    return questions[questions.length - 1] ?? null;
  };
  /**
   * Where the answer stands, by `goal`. `open` is set when the view mounts (one per chat), on the way
   * back to Antwoord and when a share card appears; once the answer has loaded it becomes:
   * - `card` while the chat has a share card: its top is what the person reads first, whatever loaded first (V4, Y3, Y4);
   * - else `question` for a finished chat (sketch 04), `follow` for a running one.
   * A sent question follows the end (Y5). A held goal (`card`, `question`) keeps its element at the top
   * through reflows until the person scrolls; the question gives way to `follow` once the end is in view.
   * Only the chat's own scroll moves, never the app around it (V1).
   */
  const place = useRef<() => void>(() => undefined);
  place.current = () => {
    const element = scroller.current;
    if (!element || view !== "answer") return;
    const atBottom = () => element.scrollHeight - element.scrollTop - element.clientHeight < 80;
    if (goal.current === "open") {
      if (!loaded) return;
      goal.current = shareCard.current?.isConnected ? "card" : running ? "follow" : "question";
      const card = goal.current === "card" ? shareCard.current : null;
      // "Bekijken en beslissen" leaves focus on a line that is gone: it goes to the card's heading (Y2).
      if (card && focusCard.current) card.querySelector<HTMLElement>("[data-share-heading]")?.focus({ preventScroll: true });
      focusCard.current = false;
    }
    if (goal.current === "card" || goal.current === "question") {
      const target = held(element);
      if (target) {
        scrollToTop(element, target, QUESTION_OFFSET_PX);
        if (goal.current === "question" && atBottom()) goal.current = "follow";
        setShowJump(false);
        return;
      }
      // The card went (decided, here or elsewhere): the page stays where it is, or follows a running answer.
      goal.current = goal.current === "question" || running ? "follow" : "free";
    }
    if (goal.current === "follow") element.scrollTop = element.scrollHeight;
    else offerJump(!atBottom());
  };

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (view === "sources") {
      element.scrollTop = 0;
      return;
    }
    place.current();
  }, [visible, permissions, questions, dockHeight, view, loaded]);

  // The answer reflows when the document panel opens or closes, or the window changes size: keep its place.
  useLayoutEffect(() => {
    const element = scroller.current;
    const inner = content.current;
    if (!element || !inner || view !== "answer") return;
    const observer = new ResizeObserver(() => place.current());
    observer.observe(element);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [view, hasChat]);

  const onScroll = () => {
    const element = scroller.current;
    if (!element || view !== "answer" || goal.current === "open") return;
    const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
    const target = held(element);
    // A held goal stays while its element is where it was put (a reflow, the browser keeping its place), also when
    // the chat is too short to put it there: then the end holds it lower (A52).
    const below = target ? target.getBoundingClientRect().top - element.getBoundingClientRect().top - QUESTION_OFFSET_PX : 0;
    const clamped = element.scrollTop >= element.scrollHeight - element.clientHeight - 1 && below > 0;
    if (target && (Math.abs(below) < 2 || clamped)) {
      if (goal.current === "question" && atBottom) goal.current = "follow";
      // Placed at the question or the card: the rest is below on purpose, the jump waits until the person scrolls.
      setShowJump(false);
      return;
    }
    goal.current = atBottom ? "follow" : "free";
    offerJump(!atBottom);
  };
  /**
   * The person scrolls (wheel, touch, keys, scrollbar): the answer no longer keeps its place, also before it is
   * placed (a chat that opens without messages yet), so loading it later does not move the page (A52).
   */
  const released = () => {
    if (goal.current === "card" || goal.current === "question" || goal.current === "open") goal.current = "free";
  };

  const changeView = (next: View) => {
    if (next === "answer") goal.current = "open";
    setShowJump(false);
    setView(next);
  };
  /** From Bronnen to the share card: Antwoord, at the card's top, with focus on its heading (V3, Y2). */
  const showShareCard = () => {
    focusCard.current = true;
    changeView("answer");
  };
  /** The chat's share card appeared (a new proposal) or went: an appearing one is placed (V4). */
  const onShareCard = (card: HTMLElement | null) => {
    shareCard.current = card;
    if (!card) {
      // Focus on the card (its heading after "Bekijken en beslissen", or a button) goes with it: to the composer,
      // never to the page itself (A52).
      queueMicrotask(() => {
        if (document.activeElement === null || document.activeElement === document.body) composer.current?.focus();
      });
      return;
    }
    goal.current = "open";
    place.current();
  };

  const send = useCallback(
    async (input: ComposerSubmit): Promise<boolean> => {
      if (!model) return false;
      const local = runtime.addLocalMessage(props.chatId, input.command ? `/${input.command} ${input.text}`.trim() : input.text, input.attachments);
      // The answer to it is followed, also when asked from Bronnen and a card was still to be shown (Y5).
      goal.current = "follow";
      focusCard.current = false;
      setView("answer");
      try {
        await backend.chats.send(project.id, props.chatId, { text: input.text, model, agent, attachments: input.attachments, command: input.command, skills: input.skills });
        if (chat?.revertMessageId) runtime.upsertChat({ ...chat, revertMessageId: null });
        // Recent and Voor jou's Bezig follow the turn now; the sidebar row follows the store (useMirrorSession).
        void refreshAttention();
        return true;
      } catch (failure) {
        runtime.removeLocalMessage(props.chatId, local);
        toast(copy.chat.sendFailedWith(errorText(failure)), { tone: "error" });
        return false;
      }
    },
    [backend, runtime, project.id, props.chatId, model, agent, chat, refreshAttention],
  );

  // ⌘⏎ while running: the message goes out the moment the turn ends.
  useEffect(() => {
    if (!queued || running) return;
    setQueued(null);
    void send(queued);
  }, [queued, running, send]);

  const stop = useCallback(() => {
    if (liveTurn) setStoppedTurns((current) => (current.includes(liveTurn) ? current : [...current, liveTurn]));
    // The sidebar and Voor jou's Bezig read the summaries: refresh them so "Bezig" leaves with the turn.
    void backend.chats
      .abort(project.id, props.chatId)
      .then(refreshAttention)
      .catch((failure: unknown) => toast(errorText(failure), { tone: "error" }));
  }, [backend, project.id, props.chatId, liveTurn, refreshAttention]);

  /** The person's message that started a turn, for retry and rerun. */
  const userBefore = useCallback(
    (turnId: string): Message | null => {
      const index = visible.findIndex((message) => message.id === turnId);
      for (let position = index - 1; position >= 0; position -= 1) {
        const candidate = visible[position];
        if (candidate?.role === "user") return candidate;
      }
      return null;
    },
    [visible],
  );

  /** "Opnieuw": the turn runs again (revert to its question, then send) instead of a second copy of the question (brief §7). */
  const retryTurn = useCallback(
    async (turnId: string) => {
      const user = userBefore(turnId);
      if (!user || !chat) return;
      try {
        runtime.upsertChat({ ...chat, revertMessageId: user.id });
        await backend.chats.revert(project.id, props.chatId, user.id);
        const sent = await send({ text: textOf(user), attachments: [], command: null, skills: [] });
        if (sent) toast(copy.chat.turn.retried);
      } catch (failure) {
        runtime.upsertChat({ ...chat, revertMessageId: chat.revertMessageId });
        toast(errorText(failure), { tone: "error" });
      }
    },
    [userBefore, chat, runtime, backend, project.id, props.chatId, send],
  );

  /** "Nogmaals met ander model": a copy of the session up to the question, sent again there with that model. */
  const rerunTurn = useCallback(
    async (turnId: string, chosen: string) => {
      const user = userBefore(turnId);
      if (!user) return;
      try {
        const created = await backend.chats.fork(project.id, props.chatId, user.id);
        runtime.upsertChat(created);
        await backend.chats.send(project.id, created.id, { text: textOf(user), model: chosen, agent, attachments: [], command: null, skills: [] });
        void refreshSessions();
        toast(copy.chat.turn.rerunStarted);
        navigate({ name: "project", projectId: project.id, chatId: created.id });
      } catch (failure) {
        toast(errorText(failure), { tone: "error" });
      }
    },
    [userBefore, backend, project.id, props.chatId, runtime, agent, refreshSessions],
  );

  const turnActions = useMemo<TurnActions>(
    () => ({
      models,
      onErrorAction: (kind: ChatError["kind"], turnId: string) => {
        if (kind === "model_unavailable") composer.current?.focus();
        else void retryTurn(turnId);
      },
      onContinue: () => void send({ text: copy.chat.turn.continuePrompt, attachments: [], command: null, skills: [] }),
      onRerun: (turnId, chosen) => void rerunTurn(turnId, chosen),
      onOpenFile: openFile,
      projectPath: project.path,
      chatId: props.chatId,
    }),
    [models, retryTurn, send, rerunTurn, openFile, project.path, props.chatId],
  );

  const fork = async (message: Message) => {
    try {
      const created = await backend.chats.fork(project.id, props.chatId, message.id);
      runtime.upsertChat(created);
      writeLocal(`bonzaiwork.draft.${project.id}.${created.id}`, textOf(message));
      void refreshSessions();
      toast(copy.chat.forked);
      navigate({ name: "project", projectId: project.id, chatId: created.id });
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    }
  };

  const revert = async (message: Message) => {
    if (!chat) return;
    try {
      runtime.upsertChat({ ...chat, revertMessageId: message.id });
      await backend.chats.revert(project.id, props.chatId, message.id);
      toast(copy.chat.reverted, { action: { label: copy.chat.restore, onClick: () => void unrevert() } });
    } catch (failure) {
      runtime.upsertChat({ ...chat, revertMessageId: chat.revertMessageId });
      toast(errorText(failure), { tone: "error" });
    }
  };

  const unrevert = async () => {
    if (!chat) return;
    try {
      runtime.upsertChat({ ...chat, revertMessageId: null });
      await backend.chats.unrevert(project.id, props.chatId);
      toast(copy.chat.restored2);
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    }
  };

  // A session beyond the first page of the project's list (an old tab, Sessies, Recente sessies): look further before calling it gone.
  const searching = !chat && chatsState === "ready" && Boolean(nextCursor) && !searchFailed && searchedPages.current < MAX_SEARCH_PAGES;
  useEffect(() => {
    if (!searching || loadingMore) return;
    searchedPages.current += 1;
    runtime.loadMore().catch(() => setSearchFailed(true));
  }, [searching, loadingMore, nextCursor, runtime]);

  const closeTab = () => {
    const next = useTabs.getState().close(props.chatId);
    navigate(next ? { name: "project", projectId: next.projectId, chatId: next.chatId } : { name: "project", projectId: project.id, chatId: null }, { replace: true });
  };

  const setArchived = async (archived: boolean) => {
    if (!chat) return;
    try {
      runtime.upsertChat({ ...chat, archived });
      await backend.chats.setArchived(project.id, chat.id, archived);
      void refreshSessions();
      toast(archived ? copy.chat.archived : copy.chat.restored);
    } catch (failure) {
      runtime.upsertChat(chat);
      toast(errorText(failure), { tone: "error" });
    }
  };

  const announcement = useTurnAnnouncement({ status: chat?.status ?? "idle", decision: permissions?.length ? "permission" : questions?.length ? "question" : false }, messages);

  if (!chat) {
    if (chatsState === "loading" || searching) return <SessionSkeleton project={project} />;
    const failed = chatsState === "error" || searchFailed;
    return (
      <div className="flex h-full flex-col" data-testid={failed ? "session-load-failed" : "session-missing"}>
        <div className={cn(GUTTER, "pt-8")}>
          <nav aria-label={text.breadcrumb} className={cn(COLUMN, "text-base")}>
            <a href={href({ name: "project", projectId: project.id, chatId: null })} className="font-semibold text-electric-11 underline-offset-4 hover:underline">
              {project.name}
            </a>
          </nav>
        </div>
        {failed ? (
          <EmptyState
            title={text.loadFailed.title}
            body={text.loadFailed.body}
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  searchedPages.current = 0;
                  setSearchFailed(false);
                  void runtime.reload();
                }}
              >
                {text.loadFailed.retry}
              </Button>
            }
          />
        ) : (
          <EmptyState
            title={text.missing.title}
            body={text.missing.body}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {hasTab ? (
                  <Button variant="secondary" onClick={closeTab}>
                    {text.missing.closeTab}
                  </Button>
                ) : null}
                <Button variant={hasTab ? "quiet" : "secondary"} onClick={() => navigate({ name: "project", projectId: project.id, chatId: null })}>
                  {text.missing.toProject}
                </Button>
              </div>
            }
          />
        )}
      </div>
    );
  }

  const permission = permissions?.[0];
  const question = questions?.[0];
  const decisionPending = permission ? "permission" : question ? "question" : false;
  const visibility = visibilityLabel(project.visibility);
  const inlinePanel = wide;
  const messagesLoading = (!entry || entry.state === "loading") && !messages.length;
  const messagesFailed = entry?.state === "error";
  const loadError = (
    <EmptyState
      title={copy.chat.loadFailed}
      action={
        <Button variant="secondary" onClick={() => void runtime.ensureMessages(props.chatId, true)}>
          {copy.chat.retry}
        </Button>
      }
    />
  );
  const panel = opened ? <DocumentPanel project={project} chatId={props.chatId} path={opened} onClose={closeProjectFile} draft={drafts.has(opened)} /> : null;

  return (
    <div ref={root} className="flex h-full min-h-0" data-testid="session-view">
      <div
        className={cn("relative flex min-w-0 flex-1 flex-col", panel && inlinePanel ? "min-w-[28rem]" : null)}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget instanceof Node ? event.relatedTarget : null)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          setDragging(false);
          composer.current?.addFiles(event.dataTransfer.files);
        }}
      >
        {/* Breadcrumb, visibility and the session menu; then Antwoord | Bronnen and the document toggle (sketch 02). */}
        <header className={cn(GUTTER, "shrink-0 pt-6 sm:pt-8")}>
          <div className={COLUMN}>
            <div className="flex min-h-9 items-center gap-3">
              <nav aria-label={text.breadcrumb} className="min-w-0 flex-1">
                <ol className="flex min-w-0 items-center gap-2 text-base">
                  {/* Both take their own width; when they do not fit, the project name gives way faster than the title. */}
                  <li className="min-w-0 shrink-[2] truncate">
                    <a href={href({ name: "project", projectId: project.id, chatId: null })} className="font-semibold text-electric-11 underline-offset-4 hover:underline" data-testid="session-project-link">
                      {project.name}
                    </a>
                  </li>
                  <li aria-hidden="true" className="shrink-0 text-subtle-foreground">
                    /
                  </li>
                  <li className={cn("min-w-0", renaming ? "flex-1" : "flex-[0_1_auto]")} aria-current="page">
                    <SessionTitle project={project} chat={chat} editing={renaming} onEditingChange={setRenaming} />
                  </li>
                </ol>
              </nav>
              <StatusChip status={chatStatus} pill className="shrink-0 max-sm:sr-only" />
              {chat.archived ? (
                <span className="flex shrink-0 items-center gap-2" data-testid="session-archived">
                  <span className="inline-flex h-7 items-center rounded-full bg-stone-3 px-3 text-xs font-semibold text-muted-foreground">{text.archived}</span>
                  <Button variant="link" size="sm" className="text-sm" onClick={() => void setArchived(false)}>
                    {text.unarchive}
                  </Button>
                </span>
              ) : null}
              {/* On a phone the chip keeps only its icon; the name stays for screen readers. */}
              <a
                href={href({ name: "project-members", projectId: project.id })}
                title={text.visibility.hint}
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-stone-3 px-4 text-base font-semibold text-foreground transition-colors duration-100 hover:bg-stone-4 max-sm:w-9 max-sm:justify-center max-sm:px-0"
                data-testid="session-visibility"
              >
                {project.visibility === "team" ? <Users aria-hidden="true" className="size-4 sm:hidden" /> : <Lock aria-hidden="true" className="size-4 sm:hidden" />}
                <span className="max-sm:sr-only">{visibility}</span>
              </a>
              <span ref={infoAnchor} className="flex shrink-0">
                <ChatActions
                  chat={chat}
                  trigger={
                    <Button variant="quiet" size="icon-lg" aria-label={text.menu.label} data-testid="session-menu">
                      <Ellipsis />
                    </Button>
                  }
                  session={{
                    models,
                    model,
                    onModelChange: (chosen) => choose({ model: chosen }),
                    agents: agents.data ?? [],
                    agent,
                    onAgentChange: (chosen) => choose({ agent: chosen }),
                    // After the menu has closed, so its closing press does not count as a press outside the popover.
                    onInfo: () => window.setTimeout(() => setInfoOpen(true), 0),
                    onRename: () => setRenaming(true),
                  }}
                />
              </span>
            </div>
            <div className="mt-4 flex items-center gap-3 border-b border-border pb-4">
              <Tabs
                variant="stone"
                value={view}
                onValueChange={changeView}
                label={text.tabs.label}
                className="min-w-0 flex-1"
                items={[
                  { value: "answer", label: text.tabs.answer },
                  { value: "sources", label: text.tabs.sources, count: sources.length },
                ]}
              />
              {documentPath ? (
                opened ? (
                  <Button variant="link" size="md" className="shrink-0 text-base" onClick={closeProjectFile} data-testid="session-document-toggle">
                    {text.hideDocument}
                    <X />
                  </Button>
                ) : (
                  <Button variant="link" size="md" className="shrink-0 text-base" onClick={() => openFile(documentPath)} data-testid="session-document-toggle">
                    {text.showDocument}
                    <ArrowUpRight />
                  </Button>
                )
              ) : null}
            </div>
          </div>
        </header>

        {connection === "reconnecting" ? (
          <div className="flex items-center justify-center gap-2 bg-amber-3 px-3 py-1.5 text-xs text-amber-11" role="status">
            <WifiOff className="size-3.5" />
            {copy.chat.reconnecting}
          </div>
        ) : null}

        <main className="relative flex min-h-0 flex-1 flex-col">
          {/* The turn's state, spoken: step changes at most every 5 s, end states at once (WCAG 4.1.3). */}
          <p role="status" aria-live="polite" className="sr-only" data-testid="chat-announce">
            {announcement}
          </p>
          <div
            ref={scroller}
            onScroll={onScroll}
            onWheel={released}
            onTouchStart={released}
            onKeyDown={released}
            onPointerDown={released}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            {...{ [SCROLLER]: "" }}
            // The dock lies over the end of the scroll area: keep focus above it (WCAG 2.4.11).
            style={{ scrollPaddingBottom: dockHeight + 16 }}
            data-testid="chat-scroller"
          >
            {view === "sources" ? (
              <div className={GUTTER} style={{ paddingBottom: dockHeight + 16 }}>
                <div className={cn(COLUMN, "pt-8")} role="tabpanel" aria-label={text.tabs.sources}>
                  {messagesLoading ? <SourcesSkeleton /> : messagesFailed ? loadError : <SourcesView projectId={project.id} chatId={props.chatId} sources={sources} onOpenFile={openFile} />}
                </div>
              </div>
            ) : null}
            {/* The answer stays mounted under Bronnen: a share card keeps what was opened, typed and waited for (V4). */}
            <div ref={content} hidden={view !== "answer"} className={GUTTER} style={{ paddingBottom: dockHeight + 16 }}>
              <div className={cn(COLUMN, "flex flex-col gap-8 pt-8")} data-testid="chat-messages" role="tabpanel" aria-label={text.tabs.answer}>
                {messagesLoading ? (
                  <div className="flex flex-col gap-4" aria-busy="true">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-9 w-3/4" />
                    <Skeleton className="mt-6 h-4 w-24" />
                    <Skeleton className="h-4 w-11/12" />
                    <Skeleton className="h-4 w-10/12" />
                    <Skeleton className="h-4 w-7/12" />
                  </div>
                ) : messagesFailed ? (
                  loadError
                ) : (
                  items.map((item) =>
                    item.kind === "user" ? (
                      <UserMessage
                        key={item.message.id}
                        message={item.message}
                        author={authorName}
                        pending={item.message.id.startsWith("local-")}
                        optimistic={isOptimistic(item.message)}
                        onFork={() => void fork(item.message)}
                        onRevert={running ? undefined : () => void revert(item.message)}
                        onRoutine={backend.capabilities.routines ? () => setRoutineFrom(item.message) : undefined}
                      />
                    ) : (
                      <div key={item.key} className="flex flex-col gap-3">
                        <AssistantTurn
                          messages={item.messages}
                          live={item.key === liveTurn}
                          stopped={stoppedTurns.includes(item.key)}
                          projectId={project.id}
                          actions={turnActions}
                          openedFile={opened}
                        />
                        {item.key === liveTurn ? null : (shareLines[turns.indexOf(item)] ?? []).map((line) => <ShareTurnLine key={line.id} line={line} />)}
                      </div>
                    ),
                  )
                )}
                {awaitingFirstStep ? <ThinkingLine /> : null}
                {!running && items.length ? <BrainTurnLine projectId={project.id} chatId={props.chatId} /> : null}
                {/* The share card stands in the chat, not in the dock: a long proposal is read by scrolling the page (U2). */}
                <ChatShareCard projectId={project.id} projectName={project.name} chatId={props.chatId} visible={view === "answer"} onCard={onShareCard} />
                {revertAt >= 0 ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-shell bg-surface-soft px-4 py-3 text-sm text-muted-foreground">
                    <RotateCcw className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1">{copy.chat.revertedBanner}</span>
                    <Button variant="secondary" size="sm" onClick={() => void unrevert()}>
                      {copy.chat.restore}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/*
            The dock: decision cards, brain cards and the composer, over the end of the scroll area; solid, so nothing shows through in the dark theme.
            It never grows past the session area: a long question or consent card gives up height first and scrolls its body, the composer stays whole.
          */}
          <div ref={dock} className={cn(GUTTER, "absolute inset-x-0 bottom-0 flex max-h-full flex-col bg-background pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]")} data-testid="composer-dock">
            {showJump ? (
              <div className="pointer-events-none absolute inset-x-0 -top-12 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  className="pointer-events-auto rounded-full bg-background shadow-card"
                  onClick={() => {
                    goal.current = "follow";
                    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: scrollBehavior() });
                  }}
                >
                  <ArrowDown />
                  {copy.chat.jumpToLatest}
                </Button>
              </div>
            ) : null}
            <div className={cn(COLUMN, "flex min-h-0 flex-col gap-3")}>
              {permission && isBrainRead(permission) ? (
                <BrainPermissionCard
                  key={permission.id}
                  projectId={project.id}
                  request={permission}
                  messages={messages}
                  onReply={async (reply) => {
                    try {
                      await backend.interactions.replyPermission(project.id, props.chatId, permission.id, reply);
                      runtime.dropPermission(props.chatId, permission.id);
                      void refreshAttention();
                    } catch (failure) {
                      toast(errorText(failure), { tone: "error" });
                    }
                  }}
                />
              ) : permission ? (
                <PermissionCard
                  key={permission.id}
                  projectId={project.id}
                  request={permission}
                  autoFocus
                  className="min-h-0"
                  onDone={() => {
                    runtime.dropPermission(props.chatId, permission.id);
                    void refreshAttention();
                    composer.current?.focus();
                  }}
                />
              ) : question ? (
                <QuestionCard
                  key={question.id}
                  projectId={project.id}
                  request={question}
                  autoFocus
                  className="min-h-0"
                  onDone={() => {
                    runtime.dropQuestion(props.chatId, question.id);
                    void refreshAttention();
                    composer.current?.focus();
                  }}
                />
              ) : (
                <BrainCards projectId={project.id} />
              )}
              {view === "answer" ? null : <SharePendingLine projectId={project.id} chatId={props.chatId} onShow={showShareCard} />}
              {queued ? (
                <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground" role="status" data-testid="composer-queued">
                  <Clock className="size-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">
                    {copy.chat.composer.queued}
                    {queued.text ? <span className="text-foreground"> · {queued.text}</span> : null}
                  </span>
                  <Button
                    variant="quiet"
                    size="sm"
                    onClick={() => {
                      composer.current?.setText(queued.text);
                      setQueued(null);
                    }}
                  >
                    {copy.chat.composer.cancelQueued}
                  </Button>
                </div>
              ) : null}
              <Composer
                ref={composer}
                project={project}
                chatId={props.chatId}
                running={running}
                model={model}
                onSubmit={send}
                onQueue={setQueued}
                onStop={stop}
                blocked={blocked}
                decisionPending={decisionPending}
                autoFocus
              />
            </div>
          </div>
        </main>

        {dragging ? (
          <div className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-window border-2 border-dashed border-ring bg-background/85 text-sm font-medium text-foreground">{copy.chat.dropHere}</div>
        ) : null}
      </div>

      {/* The document beside the answer (sketch 02): its own scroll, inset from the card's edge. */}
      {panel && inlinePanel ? <aside className="relative z-10 my-3 me-3 flex w-[45%] max-w-[40rem] min-w-[20rem] shrink-0 flex-col overflow-hidden rounded-shell bg-surface-soft ring-1 ring-border">{panel}</aside> : null}
      <Sheet open={Boolean(panel) && !inlinePanel} onOpenChange={(open) => !open && closeProjectFile()} side="right" label={text.document.label} className="w-[min(100vw,36rem)] bg-surface-soft">
        {panel}
      </Sheet>

      <Popover.Root open={infoOpen} onOpenChange={setInfoOpen}>
        <Popover.Portal>
          <Popover.Positioner anchor={infoAnchor} side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-50 outline-none">
            <Popover.Popup
              aria-label={text.info.title}
              className="max-h-[var(--available-height)] max-w-[min(var(--available-width),22rem)] overflow-y-auto rounded-2xl bg-popover p-2 text-popover-foreground shadow-popover outline-none origin-[var(--transform-origin)] transition-[opacity,transform] duration-120 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-75"
            >
              <SessionInfo project={project} chat={chat} model={model} />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      {routineFrom ? (
        <Suspense fallback={null}>
          <RoutineEditor
            open
            onOpenChange={(open) => {
              if (!open) setRoutineFrom(null);
            }}
            routine={null}
            projectId={project.id}
            template={{ prompt: textOf(routineFrom), model: chat.model ?? null }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

/** The old name, for the pages that still mount it. */
export const ChatView = SessionView;

function SourcesSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      {[0, 1].map((row) => (
        <div key={row} className="flex flex-col gap-2 border-t border-border pt-7">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-5 w-3/4" />
        </div>
      ))}
    </div>
  );
}

function SessionSkeleton(props: { project: Project }) {
  return (
    <div className="flex h-full flex-col" aria-busy="true" aria-label={props.project.name}>
      <div className={cn(GUTTER, "pt-8")}>
        <div className={cn(COLUMN, "flex flex-col gap-4")}>
          <Skeleton className="h-5 w-64" />
          <div className="flex gap-2 border-b border-border pb-4">
            <Skeleton className="h-9 w-28 rounded-full" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
          <Skeleton className="mt-4 h-4 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="mt-6 h-4 w-11/12" />
          <Skeleton className="h-4 w-8/12" />
        </div>
      </div>
      <div className={cn(GUTTER, "mt-auto pb-6")}>
        <Skeleton className={cn(COLUMN, "h-32 rounded-window")} />
      </div>
    </div>
  );
}
