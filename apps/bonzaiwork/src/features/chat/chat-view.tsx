import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Ellipsis, Lock, PanelRight, RotateCcw, WifiOff } from "lucide-react";

import { useBackend } from "~/backend/context";
import { isShareInput, isShareQuestion, isShareText, isTeamPath, isTeamPermission, isTeamTool } from "~/backend/knowledge";
import { choiceOf, fitChoice } from "~/backend/models";
import { keys, projectModels, startModel, useRefreshAttention, useSessionAgent, useStatus } from "~/backend/queries";
import type { Chat, ChatError, Message, Project } from "~/backend/types";
import { useDocumentTitle } from "~/components/top-bar";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { EmptyState, Skeleton } from "~/components/ui/misc";
import { ConfirmDialog, Sheet } from "~/components/ui/overlay";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { href, navigate } from "~/lib/router";
import { inView, SCROLLER, scrollToTop } from "~/lib/scroller";
import { isTurnStep, stepFiles } from "~/lib/tools";
import { readLocalJson, writeLocal, writeLocalJson } from "~/lib/storage";
import { scrollBehavior } from "~/lib/use-media";

import { BrainPermissionCard, isBrainRead } from "~/features/brain/brain-permission";
import { BrainCards, ChatShareCard } from "~/features/brain/cards";
import { ShareTurnLine, useShareLines } from "~/features/brain/share-card";
import { BrainTurnLine } from "~/features/brain/turn-line";
import { useProjectState, useRuntime } from "../project/runtime";
import { isOptimistic } from "../project/store";
import { useTabs } from "../shell/tabs-store";
import { useTurnAnnouncement } from "./announce";
import { chatBlocked } from "./blocked";
import { ChatActions } from "./chat-actions";
import { Composer, type ComposerHandle, type ComposerSubmit } from "./composer";
import { DocumentPanel } from "./document-panel";
import { CHAT_MIN_PX, PANEL_MIN_PX, PanelResizer, usePanelWidth } from "./side-panel";
import { closeProjectFile, useOpenedFile, useOpenProjectFile } from "./file-link";
import { useDecisionLog } from "./decision-log";
import { DecisionLine, PermissionCard, permissionLabel, QuestionCard } from "./interaction-cards";
import { useQueue, useSessionQueue } from "./queue";
import { QueueTray } from "./queue-tray";
import { TurnRail } from "./turn-rail";
import { AssistantTurn, ThinkingLine, UserMessage, type TurnActions } from "./message-view";
import type { Step } from "./worked-trace";
import { SessionInfo } from "./session-info";
import { deliveredDocuments, effectiveChoice, latestDocument, parseSessionChoice, sessionChoiceKey, sharesOffered, type SessionChoice } from "./session-model";
import { useMirrorSession, useRefreshSessions } from "./session-cache";

// "Maak hier een routine van" (brief §8): the editor is the routines page's chunk, fetched on first use.
const RoutineEditor = lazy(() => import("../routines/routine-editor").then((module) => ({ default: module.RoutineEditor })));

const text = copy.ui2.session;
/** "Share with team…" in the menu starts the share command under its English name; `/delen` is the same command (V3-7). */
const SHARE_COMMAND = "share";

type Item = { kind: "user"; message: Message } | { kind: "turn"; key: string; messages: Message[] };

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

/**
 * The reading column (design-system/components/AssistantMessage): 720px of text, 780px from a 900px pane and
 * 840px from 1120px, with 40px either side (18px in a pane narrower than 520px). The composer takes the same width.
 */
const COLUMN = "mx-auto w-full max-w-[var(--ds-t-measure)] @min-[900px]/wsmain:max-w-[var(--bw-reading-wide)] @min-[1120px]/wsmain:max-w-[var(--bw-reading-xl)]";
const GUTTER = "px-10 @max-[520px]/wsmain:px-[18px]";

/** A question and its reply: the question sticks to the top while its reply is read. */
type Exchange = { key: string; user: Message | null; turn: Extract<Item, { kind: "turn" }> | null };

function toExchanges(items: readonly Item[]): Exchange[] {
  const out: Exchange[] = [];
  for (const item of items) {
    const last = out.at(-1);
    if (item.kind === "user") out.push({ key: item.message.id, user: item.message, turn: null });
    else if (last && !last.turn) last.turn = item;
    else out.push({ key: item.key, user: null, turn: item });
  }
  return out;
}

/**
 * On every scroll: the question that sticks at the top gets its lift shadow only while stuck
 * (design-system/components/UserPrompt), and the turn rail learns which question is in view: the last one whose
 * exchange starts above the top, or the last of all at the end.
 */
function trackQuestions(scroller: HTMLElement): number {
  const top = scroller.getBoundingClientRect().top;
  const questions = scroller.querySelectorAll<HTMLElement>('[data-role="user"]');
  let current = 0;
  questions.forEach((question, index) => {
    question.toggleAttribute("data-stuck", scroller.scrollTop > 12 && question.getBoundingClientRect().top <= top + 13);
    const exchange = question.parentElement;
    if (exchange && exchange.getBoundingClientRect().top <= top + 60) current = index;
  });
  if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 24) current = questions.length - 1;
  return Math.max(0, current);
}

/**
 * After following the end: an open decision whose top went under the question that sticks at the top comes down to
 * just below it, so its kicker and question are what the person reads first (T4); its buttons are a scroll away, and
 * its keys work on the card.
 */
function keepDecisionTop(scroller: HTMLElement): void {
  const card = scroller.querySelector<HTMLElement>("[data-open-decision]");
  if (!card) return;
  const questions = scroller.querySelectorAll<HTMLElement>('[data-role="user"]');
  const question = questions[questions.length - 1];
  const top = Math.max(scroller.getBoundingClientRect().top, question?.getBoundingClientRect().bottom ?? 0);
  const hidden = top + DECISION_GAP_PX - card.getBoundingClientRect().top;
  if (hidden > 0) scroller.scrollTop -= hidden;
}

/** Room between the question that sticks at the top and a decision card below it. */
const DECISION_GAP_PX = 12;

/** The panel's inset from the window edge and the resizer's width: what the chat and the panel share besides themselves. */
const PANEL_CHROME_PX = 12 + 10;
/** How far below the scroller's top the question sits when a finished session opens (the column's top padding). */
const QUESTION_OFFSET_PX = 32;
/** A session not on the first page of the project's list is looked for on the next pages, up to this many. */
const MAX_SEARCH_PAGES = 20;

const readChoice = (chatId: string) => parseSessionChoice(readLocalJson(sessionChoiceKey(chatId)));

/** The session's name in the breadcrumb: a click (or Rename in the menu) turns it into a field, as in the prototype. */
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
      reportFailure(errorText(failure));
    }
  };

  if (props.editing) {
    return (
      <input
        ref={input}
        defaultValue={props.chat.title}
        aria-label={text.renameLabel}
        className="h-7 w-full min-w-0 max-w-[360px] rounded-[8px] border-[1.5px] border-accent bg-canvas px-2.5 text-[13px] font-semibold text-ink shadow-focus outline-none @min-[441px]/wsmain:min-w-60"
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
    <h1 tabIndex={-1} data-page-title="" className="flex min-w-0 text-[13px] font-semibold outline-none">
      <button
        type="button"
        title={text.renameHint}
        onClick={() => props.onEditingChange(true)}
        className="-mx-1.5 -my-0.5 min-w-0 cursor-text truncate rounded-[7px] border border-transparent px-1.5 py-0.5 text-ink transition-colors duration-[130ms] hover:border-hairline hover:bg-field focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid="session-title"
      >
        {title}
      </button>
    </h1>
  );
}

/**
 * The 52px header of the session (design-system/components/VisibilityPill, prototype `.ws-header`): the
 * breadcrumb "Project / Session" on the left, the visibility pill and the canvas buttons on the right.
 * Below 440px of pane the project gives way to the title; below 520px the pill goes (V3-12).
 */
function SessionHeader(props: { breadcrumb: ReactNode; children?: ReactNode }) {
  return (
    <header className="z-10 flex h-[var(--bw-header-height)] shrink-0 items-center gap-2 border-b border-hairline bg-header ps-6 pe-6 backdrop-blur-[10px] @max-[520px]/wsmain:ps-4 @max-[520px]/wsmain:pe-3">
      <nav aria-label={text.breadcrumb} className="min-w-0 flex-1">
        {props.breadcrumb}
      </nav>
      {props.children}
    </header>
  );
}

function ProjectCrumb(props: { project: Project }) {
  return (
    <a
      href={href({ name: "project", projectId: props.project.id, chatId: null })}
      className="block truncate rounded-[5px] text-[13px] font-medium text-ink-muted transition-colors duration-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      data-testid="session-project-link"
    >
      {props.project.name}
    </a>
  );
}

/**
 * A session (design system, prototype `.ws-main`): the 52px header with the breadcrumb "Project / Session",
 * the "Only you" pill, the ··· menu and the panel button; the conversation; and the composer docked below.
 * A document opens in the panel on the right (a sheet on small screens) through `?bestand=`.
 */
export function SessionView(props: { project: Project; chatId: string }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const refreshSessions = useRefreshSessions();
  const status = useStatus();
  const agent = useSessionAgent(props.project.id);
  // A reply drops the chat's card from Voor jou at once instead of on the next poll (brief §9).
  const refreshAttention = useRefreshAttention();
  const chat = useProjectState((state) => state.chats[props.chatId]);
  // The sidebar, Sessies and the tabs show this session as it is now, not as of their last poll.
  useMirrorSession(chat);
  const chatsState = useProjectState((state) => state.chatsState);
  const entry = useProjectState((state) => state.messages[props.chatId]);
  const teamKnowledge = backend.capabilities.teamKnowledge;
  const rawPermissions = useProjectState((state) => state.permissions[props.chatId]);
  const rawQuestions = useProjectState((state) => state.questions[props.chatId]);
  const permissions = teamKnowledge ? rawPermissions : rawPermissions?.filter((request) => !isTeamPermission(request));
  const questions = teamKnowledge ? rawQuestions : rawQuestions?.filter((request) => !isShareQuestion(request));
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
  /** The chat's share card, while it has one (V3, V4). */
  const shareCard = useRef<HTMLElement | null>(null);
  const searchedPages = useRef(0);
  const [searchFailed, setSearchFailed] = useState(false);
  /** The session area's width: the panel sits beside the answer only when both fit, and never squeezes the chat. */
  const [areaWidth, setAreaWidth] = useState(() => window.innerWidth);
  const [panelWidth, setPanelWidth, resetPanelWidth] = usePanelWidth();
  const [renaming, setRenaming] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [showJump, setShowJump] = useState(false);
  /** The question in view, for the turn rail. */
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [routineFrom, setRoutineFrom] = useState<Message | null>(null);
  /** Undo on a change, waiting for the person to say yes: the message it undoes from (V3-9). */
  const [undoFrom, setUndoFrom] = useState<string | null>(null);
  /** The model picked in the ··· menu, kept per session on this device. */
  const [stored, setStored] = useState<{ chatId: string; choice: SessionChoice }>(() => ({ chatId: props.chatId, choice: readChoice(props.chatId) }));
  /** The scroll area ends where the composer dock begins (brief §7). */
  const [dockHeight, setDockHeight] = useState(0);
  /** Messages typed while the agent ran: each goes out when a turn ends (design-system/components/QueueTray). */
  const queued = useSessionQueue(props.chatId);
  const queue = teamKnowledge ? queued : queued.filter(({ input }) => !isShareInput(input));
  /** The decisions made here, each beside its turn with a way to go back on it (V3-9). */
  const decisions = useDecisionLog(props.chatId);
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
    setStoppedTurns([]);
    void runtime.ensureMessages(props.chatId);
  }, [runtime, props.chatId]);

  const rawMessages = entry?.list ?? EMPTY;
  const messages = useMemo(() => teamKnowledge ? rawMessages : rawMessages.map((message) => {
    const parts = message.parts.filter((part) => part.type !== "tool" || (!isTeamTool(part.tool) && !stepFiles(part).some(isTeamPath)));
    return parts.length === message.parts.length ? message : { ...message, parts };
  }), [rawMessages, teamKnowledge]);
  const revertAt = chat?.revertMessageId ? messages.findIndex((message) => message.id === chat.revertMessageId) : -1;
  const visible = revertAt >= 0 ? messages.slice(0, revertAt) : messages;
  // An undo hides everything from one question on: the items on screen are the first ones of all (A2).
  const allItems = useMemo(() => toItems(messages), [messages]);
  const revertId = revertAt >= 0 ? (chat?.revertMessageId ?? null) : null;
  const items = useMemo(() => (revertId ? itemsBefore(allItems, revertId) : allItems), [allItems, revertId]);
  const exchanges = useMemo(() => toExchanges(items), [items]);
  const questionList = useMemo(() => exchanges.flatMap((exchange) => (exchange.user ? [{ id: exchange.user.id, text: textOf(exchange.user) }] : [])), [exchanges]);
  const running = chat?.status === "running" || chat?.status === "waiting";
  // Each share proposal's line stands under the turn it was made in, not at the end of the chat (U1). The
  // turns hidden after an undo count too, so their lines do not slide under a turn on screen (V5).
  const turns = useMemo(() => items.flatMap((item) => (item.kind === "turn" ? [item] : [])), [items]);
  const turnStarts = useMemo(() => allItems.flatMap((item) => (item.kind === "turn" ? [item.messages[0]?.createdAt ?? 0] : [])), [allItems]);
  const shareLines = useShareLines(project.id, props.chatId, turnStarts, turns.length);
  // The agent offers a share and says at once that the card is ready: the card comes with the offer, not
  // seconds later with the next poll, while the person reads that it is there and finds none (U1).
  const queryClient = useQueryClient();
  const offered = useMemo(() => sharesOffered(messages), [messages]);
  useEffect(() => {
    if (teamKnowledge && offered > 0) void queryClient.invalidateQueries({ queryKey: keys.shares });
  }, [queryClient, offered, teamKnowledge]);
  const lastItem = items.at(-1);
  const liveTurn = running && lastItem?.kind === "turn" ? lastItem.key : null;
  /** The steps of the run now, for the tray's Steps tab. */
  const liveSteps = useMemo(() => (liveTurn && lastItem?.kind === "turn" ? lastItem.messages.flatMap((message) => message.parts.filter((part): part is Step => isTurnStep(part))) : []), [liveTurn, lastItem]);
  const awaitingFirstStep = running && lastItem?.kind === "user";
  const blocked = chatBlocked(status.data, project);
  const models = useMemo(() => projectModels(status.data, project), [status.data, project]);
  const choice = effectiveChoice(stored.chatId === props.chatId ? stored.choice : readChoice(props.chatId), models);
  // The session's own model keeps its name when the key no longer offers it: sending then says so (model_unavailable).
  const model = choice.model ?? (chat?.model ? (fitChoice(models, chat.model) ?? chat.model) : null) ?? startModel(status.data, project);
  const choose = (patch: Partial<SessionChoice>) => {
    const next = { ...(stored.chatId === props.chatId ? stored.choice : readChoice(props.chatId)), ...patch };
    setStored({ chatId: props.chatId, choice: next });
    writeLocalJson(sessionChoiceKey(props.chatId), next);
  };
  const hasChat = Boolean(chat);
  const finishedTurns = useMemo(() => items.flatMap((item) => (item.kind === "turn" && item.key !== liveTurn ? [item.messages] : [])), [items, liveTurn]);
  const documentPath = useMemo(() => latestDocument(finishedTurns, project.path), [finishedTurns, project.path]);
  const drafts = useMemo(() => new Set(deliveredDocuments(visible, project.path)), [visible, project.path]);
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
    const measure = () => setAreaWidth(element.clientWidth);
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
   * Where the answer stands, by `goal`. `open` is set when the view mounts (one per chat) and when a share
   * card appears; once the answer has loaded it becomes:
   * - `card` while the chat has a share card: its top is what the person reads first, whatever loaded first (V4, Y3, Y4);
   * - else `question` for a finished chat (sketch 04), `follow` for a running one.
   * A sent question follows the end (Y5). A held goal (`card`, `question`) keeps its element at the top
   * through reflows until the person scrolls; the question gives way to `follow` once the end is in view.
   * Only the chat's own scroll moves, never the app around it (V1).
   */
  const place = useRef<() => void>(() => undefined);
  place.current = () => {
    const element = scroller.current;
    if (!element) return;
    const atBottom = () => element.scrollHeight - element.scrollTop - element.clientHeight < 80;
    if (goal.current === "open") {
      if (!loaded) return;
      goal.current = shareCard.current?.isConnected ? "card" : running ? "follow" : "question";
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
    if (goal.current === "follow") {
      element.scrollTop = element.scrollHeight;
      keepDecisionTop(element);
    } else offerJump(!atBottom());
  };

  // A new decision stands at the end of the reply (design-system/components/ApprovalCard): the page goes there,
  // so it is never out of view. On opening, the open goal decides (a waiting session follows its end anyway).
  const decisionId = permissions?.[0]?.id ?? questions?.[0]?.id ?? null;
  useLayoutEffect(() => {
    if (decisionId && goal.current !== "open") goal.current = "follow";
  }, [decisionId]);

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    place.current();
  }, [visible, permissions, questions, dockHeight, loaded]);

  // The answer reflows when the document panel opens or closes, or the window changes size: keep its place.
  useLayoutEffect(() => {
    const element = scroller.current;
    const inner = content.current;
    if (!element || !inner) return;
    const observer = new ResizeObserver(() => place.current());
    observer.observe(element);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [hasChat]);

  const onScroll = () => {
    const element = scroller.current;
    if (element) setCurrentQuestion(trackQuestions(element));
    if (!element || goal.current === "open") return;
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
      if (!model || (!teamKnowledge && isShareInput(input))) return false;
      const local = runtime.addLocalMessage(props.chatId, input.command ? `/${input.command} ${input.text}`.trim() : input.text, input.attachments);
      // The answer to it is followed, also when a card was still to be shown (Y5).
      goal.current = "follow";
      try {
        await backend.chats.send(project.id, props.chatId, { text: input.text, model, agent, attachments: input.attachments, command: input.command, skills: input.skills });
        if (chat?.revertMessageId) runtime.upsertChat({ ...chat, revertMessageId: null });
        // Recent and Voor jou's Bezig follow the turn now; the sidebar row follows the store (useMirrorSession).
        void refreshAttention();
        return true;
      } catch (failure) {
        runtime.removeLocalMessage(props.chatId, local);
        reportFailure(copy.chat.sendFailedWith(errorText(failure)));
        return false;
      }
    },
    [backend, runtime, project.id, props.chatId, model, agent, chat, refreshAttention, teamKnowledge],
  );

  // The queue empties one message per turn: the first goes out the moment the run ends.
  const nextQueued = queue[0];
  useEffect(() => {
    if (!nextQueued || running) return;
    useQueue.getState().remove(props.chatId, nextQueued.id);
    void send(nextQueued.input);
  }, [nextQueued, running, send, props.chatId]);

  const stop = useCallback(() => {
    if (liveTurn) setStoppedTurns((current) => (current.includes(liveTurn) ? current : [...current, liveTurn]));
    // The sidebar and Voor jou's Bezig read the summaries: refresh them so "Bezig" leaves with the turn.
    void backend.chats
      .abort(project.id, props.chatId)
      .then(refreshAttention)
      .catch((failure: unknown) => reportFailure(errorText(failure)));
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
      if (!user || !chat || (!teamKnowledge && isShareText(textOf(user)))) return;
      try {
        runtime.upsertChat({ ...chat, revertMessageId: user.id });
        await backend.chats.revert(project.id, props.chatId, user.id);
        const sent = await send({ text: textOf(user), attachments: [], command: null, skills: [] });
        if (sent) toast(copy.chat.turn.retried);
      } catch (failure) {
        runtime.upsertChat({ ...chat, revertMessageId: chat.revertMessageId });
        reportFailure(errorText(failure));
      }
    },
    [userBefore, chat, runtime, backend, project.id, props.chatId, send, teamKnowledge],
  );

  /** "Nogmaals met ander model": a copy of the session up to the question, sent again there with that model, on the stop its dial starts at. */
  const rerunTurn = useCallback(
    async (turnId: string, chosen: string) => {
      const user = userBefore(turnId);
      const picked = models.find((entry) => entry.id === chosen);
      if (!user || !picked || (!teamKnowledge && isShareText(textOf(user)))) return;
      try {
        const created = await backend.chats.fork(project.id, props.chatId, user.id);
        runtime.upsertChat(created);
        await backend.chats.send(project.id, created.id, { text: textOf(user), model: choiceOf(picked), agent, attachments: [], command: null, skills: [] });
        void refreshSessions();
        toast(copy.chat.turn.rerunStarted);
        navigate({ name: "project", projectId: project.id, chatId: created.id });
      } catch (failure) {
        reportFailure(errorText(failure));
      }
    },
    [userBefore, models, backend, project.id, props.chatId, runtime, agent, refreshSessions, teamKnowledge],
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
      onUndoFrom: setUndoFrom,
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
      reportFailure(errorText(failure));
    }
  };

  /** Undoes the session from `messageId` on, files included; the toast offers to restore it (P8). */
  const revert = async (messageId: string) => {
    if (!chat) return;
    try {
      runtime.upsertChat({ ...chat, revertMessageId: messageId });
      await backend.chats.revert(project.id, props.chatId, messageId);
      toast(copy.chat.reverted, { action: { label: copy.chat.restore, onClick: () => void unrevert() } });
    } catch (failure) {
      runtime.upsertChat({ ...chat, revertMessageId: chat.revertMessageId });
      reportFailure(errorText(failure));
    }
  };

  const unrevert = async () => {
    if (!chat) return;
    try {
      runtime.upsertChat({ ...chat, revertMessageId: null });
      await backend.chats.unrevert(project.id, props.chatId);
      toast(copy.chat.restored2);
    } catch (failure) {
      reportFailure(errorText(failure));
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
      reportFailure(errorText(failure));
    }
  };

  const announcement = useTurnAnnouncement({ status: chat?.status ?? "idle", decision: permissions?.length ? "permission" : questions?.length ? "question" : false }, messages);

  if (!chat) {
    if (chatsState === "loading" || searching) return <SessionSkeleton project={project} />;
    const failed = chatsState === "error" || searchFailed;
    return (
      <div className="flex h-full flex-col" data-testid={failed ? "session-load-failed" : "session-missing"}>
        <SessionHeader breadcrumb={<ProjectCrumb project={project} />} />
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
  const inlinePanel = areaWidth >= CHAT_MIN_PX + PANEL_MIN_PX + PANEL_CHROME_PX;
  const panelMax = Math.max(PANEL_MIN_PX, areaWidth - CHAT_MIN_PX - PANEL_CHROME_PX);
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
  // The open decision stands in the conversation, at the end of its reply (design-system/components/ApprovalCard, ClarifyCard).
  const decisionCard =
    permission && isBrainRead(permission) ? (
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
            reportFailure(errorText(failure));
          }
        }}
      />
    ) : permission ? (
      <PermissionCard
        key={permission.id}
        projectId={project.id}
        projectName={project.name}
        request={permission}
        autoFocus
        inPage
        onDone={(reply) => {
          runtime.dropPermission(props.chatId, permission.id);
          if (reply === "reject") decisions.add({ id: permission.id, kind: "denied", exchange: exchanges.at(-1)?.key ?? "", label: permissionLabel(permission) });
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
        inPage
        onDone={(answered, answers) => {
          runtime.dropQuestion(props.chatId, question.id);
          const [field] = question.fields;
          const answer = answers.flat().join(", ");
          if (answered && answer) decisions.add({ id: question.id, kind: "answered", exchange: exchanges.at(-1)?.key ?? "", question: field?.description || field?.title || "", answer });
          void refreshAttention();
          composer.current?.focus();
        }}
      />
    ) : null;
  /** Marked, so following the end keeps the engine's open decision in view (`keepDecisionTop`); the share card has its own goal. */
  const openDecision = decisionCard ? <div data-open-decision="">{decisionCard}</div> : null;
  const panel = opened ? <DocumentPanel project={project} chatId={props.chatId} path={opened} onClose={closeProjectFile} draft={drafts.has(opened)} /> : null;

  return (
    <div ref={root} className="flex h-full min-h-0" data-testid="session-view">
      <div
        className={cn("@container/wsmain relative flex min-w-0 flex-1 flex-col", panel && inlinePanel ? "min-w-[28rem]" : null)}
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
        <SessionHeader
          breadcrumb={
            <ol className="flex min-w-0 items-center gap-[7px]">
              {/* Both take their own width; when they do not fit, the project name gives way faster than the title. */}
              <li className="min-w-0 shrink-[2] @max-[520px]/wsmain:max-w-24 @max-[440px]/wsmain:hidden">
                <ProjectCrumb project={project} />
              </li>
              <li aria-hidden="true" className="shrink-0 text-[13px] font-medium text-ink-muted @max-[440px]/wsmain:hidden">
                /
              </li>
              <li className={cn("flex min-w-0", renaming ? "flex-1" : "flex-[0_1_auto]")} aria-current="page">
                <SessionTitle project={project} chat={chat} editing={renaming} onEditingChange={setRenaming} />
              </li>
            </ol>
          }
        >
          {chat.archived ? (
            <span className="flex shrink-0 items-center gap-1" data-testid="session-archived">
              <span className="inline-flex h-[22px] items-center rounded-tag bg-field px-2 text-micro font-semibold text-ink-muted">{text.archived}</span>
              <Button variant="quiet" size="sm" onClick={() => void setArchived(false)}>
                {copy.chat.unarchive}
              </Button>
            </span>
          ) : null}
          {/* A status, not a control: sessions are private, only /share brings something to the team (V3-7). */}
          <span
            title={text.visibility.hint}
            className="inline-flex h-7 shrink-0 select-none items-center gap-1.5 rounded-full bg-shell px-2.5 text-xs font-semibold whitespace-nowrap text-ink-muted @max-[520px]/wsmain:hidden"
            data-testid="session-visibility"
          >
            <Lock aria-hidden="true" className="size-[13px] stroke-[1.9]" />
            {text.visibility.onlyYou}
          </span>
          <span ref={infoAnchor} className="flex shrink-0">
            <ChatActions
              chat={chat}
              trigger={
                <IconButton label={text.menu.label} data-testid="session-menu">
                  <Ellipsis />
                </IconButton>
              }
              session={{
                // After the menu has closed, so its closing press does not count as a press outside the popover.
                onInfo: () => window.setTimeout(() => setInfoOpen(true), 0),
                onRename: () => setRenaming(true),
                onShare: !teamKnowledge || running ? undefined : () => void send({ text: "", attachments: [], command: SHARE_COMMAND, skills: [] }),
              }}
            />
          </span>
          {documentPath || opened ? (
            <IconButton
              label={opened ? text.hideDocument : text.showDocument}
              pressed={Boolean(opened)}
              onClick={() => (opened ? closeProjectFile() : documentPath ? openFile(documentPath) : undefined)}
              data-testid="session-document-toggle"
            >
              <PanelRight />
            </IconButton>
          ) : null}
        </SessionHeader>

        {connection === "reconnecting" ? (
          <div className="flex items-center justify-center gap-2 bg-waiting-soft px-3 py-1.5 text-caption text-waiting-ink" role="status">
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
            {/* A soft fade at the top: what scrolls up passes under it, the stuck question stays above it. */}
            <div aria-hidden="true" className="pointer-events-none sticky top-0 z-[5] -mb-8 h-8 bg-linear-to-b from-canvas from-50% to-transparent" />
            <div ref={content} className={GUTTER} style={{ paddingBottom: dockHeight + 16 }}>
              <div className={cn(COLUMN, "flex flex-col gap-12 pt-7 @max-[520px]/wsmain:pt-5")} data-testid="chat-messages">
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
                  exchanges.map((exchange, index) => (
                    <section key={exchange.key} className="flex flex-col gap-3">
                      {exchange.user ? (
                        <UserMessage
                          message={exchange.user}
                          pending={exchange.user.id.startsWith("local-")}
                          optimistic={isOptimistic(exchange.user)}
                          onFork={() => exchange.user && void fork(exchange.user)}
                          onRevert={running ? undefined : () => exchange.user && void revert(exchange.user.id)}
                          onRoutine={backend.capabilities.routines ? () => setRoutineFrom(exchange.user) : undefined}
                        />
                      ) : null}
                      {exchange.turn ? (
                        <>
                          <AssistantTurn
                            messages={exchange.turn.messages}
                            live={exchange.turn.key === liveTurn}
                            writing={exchange.turn.key === liveTurn && chat.status === "running"}
                            stopped={stoppedTurns.includes(exchange.turn.key)}
                            projectId={project.id}
                            actions={turnActions}
                            openedFile={opened}
                          />
                          {exchange.turn.key === liveTurn ? null : (shareLines[turns.indexOf(exchange.turn)] ?? []).map((line) => <ShareTurnLine key={line.id} line={line} />)}
                          {decisions.records
                            .filter((record) => record.exchange === exchange.key && (teamKnowledge || !exchange.user || !isShareText(textOf(exchange.user))))
                            .map((record) => (
                              <DecisionLine
                                key={record.id}
                                record={record}
                                disabled={running}
                                onReviewAgain={() => record.kind === "denied" && void send({ text: copy.chat.turn.reviewAgainPrompt(record.label), attachments: [], command: null, skills: [] })}
                                onUpdate={() => {
                                  if (record.kind !== "answered") return;
                                  composer.current?.setText(copy.chat.turn.updatePrefill(record.question));
                                  composer.current?.focus();
                                }}
                              />
                            ))}
                        </>
                      ) : null}
                      {/* The first step is on its way: the question waits with the running line under it. */}
                      {awaitingFirstStep && index === exchanges.length - 1 ? <ThinkingLine /> : null}
                      {index === exchanges.length - 1 ? openDecision : null}
                    </section>
                  ))
                )}
                {/* A decision in a session that shows no reply yet (still loading, or none): it still has its place. */}
                {exchanges.length ? null : openDecision}
                {!running && items.length ? <BrainTurnLine projectId={project.id} chatId={props.chatId} /> : null}
                {/* The share card stands in the chat, not in the dock: a long proposal is read by scrolling the page (U2). */}
                {teamKnowledge ? <ChatShareCard projectId={project.id} projectName={project.name} chatId={props.chatId} onCard={onShareCard} /> : null}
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

          <TurnRail
            questions={questionList}
            current={currentQuestion}
            onJump={(index) => {
              const element = scroller.current;
              // The exchange, not the question: a stuck question reports where it sticks, not where it stands.
              const exchange = element?.querySelectorAll('[data-role="user"]')[index]?.parentElement;
              if (!element || !exchange) return;
              goal.current = "free";
              scrollToTop(element, exchange, QUESTION_OFFSET_PX);
              setCurrentQuestion(index);
            }}
          />

          {/*
            The dock: brain cards and the composer, over the end of the scroll area. Its top fades the chat out
            (design-system/components/Composer) and lets clicks through to what is under the fade.
            It never grows past the session area: a long card gives up height first and scrolls its body, the composer stays whole.
          */}
          <div
            ref={dock}
            className={cn(GUTTER, "pointer-events-none absolute inset-x-0 bottom-0 flex max-h-full flex-col bg-dock-fade pt-14 pb-[max(1.25rem,env(safe-area-inset-bottom))] @max-[520px]/wsmain:pt-[46px] @max-[520px]/wsmain:pb-4")}
            data-testid="composer-dock"
          >
            <div className={cn(COLUMN, "pointer-events-auto relative flex min-h-0 flex-col gap-3")}>
            {showJump ? (
              // A 30px white pill above the composer (design-system/components/JumpToLatest).
              <div className="pointer-events-none absolute inset-x-0 bottom-[calc(100%+10px)] flex justify-center">
                <button
                  type="button"
                  className="pointer-events-auto inline-flex h-[30px] items-center gap-[7px] rounded-full border border-control-line bg-canvas px-3 text-label whitespace-nowrap text-ink shadow-float transition-colors duration-150 hover:border-hover-line hover:bg-field hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5"
                  onClick={() => {
                    goal.current = "follow";
                    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: scrollBehavior() });
                  }}
                >
                  <ArrowDown />
                  {copy.chat.jumpToLatest}
                </button>
              </div>
            ) : null}

              {decisionPending ? null : <BrainCards projectId={project.id} />}
              {/* An open decision is the focal element (T4): the tray gives way, unless messages wait in the queue. */}
              <QueueTray
                running={running && !decisionPending}
                queue={queue}
                steps={liveSteps}
                projectId={project.id}
                onSendNow={(item) => {
                  useQueue.getState().remove(props.chatId, item.id);
                  void send(item.input);
                }}
                onEdit={(item) => {
                  useQueue.getState().remove(props.chatId, item.id);
                  composer.current?.setText(item.input.text);
                }}
                onRemove={(item) => useQueue.getState().remove(props.chatId, item.id)}
              />
              <Composer
                ref={composer}
                project={project}
                chatId={props.chatId}
                running={running}
                model={model}
                models={models}
                onModelChange={(chosen) => choose({ model: chosen })}
                onSubmit={send}
                onQueue={(input) => useQueue.getState().add(props.chatId, input)}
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

      {/* The document beside the answer (prototype `.side-panel`): a card on the panel's warm gradient, its own scroll, with the resizer before it. */}
      {panel && inlinePanel ? (
        <>
          <PanelResizer width={Math.min(panelWidth, panelMax)} max={panelMax} onWidth={setPanelWidth} onReset={resetPanelWidth} />
          <aside style={{ width: Math.min(panelWidth, panelMax) }} className="relative z-10 my-3 me-3 flex shrink-0 flex-col overflow-hidden rounded-card border border-line bg-panel">
            {panel}
          </aside>
        </>
      ) : null}
      <Sheet open={Boolean(panel) && !inlinePanel} onOpenChange={(open) => !open && closeProjectFile()} side="right" label={text.document.label} className="w-[min(100vw,36rem)] bg-panel">
        {panel}
      </Sheet>

      <Popover.Root open={infoOpen} onOpenChange={setInfoOpen}>
        <Popover.Portal>
          <Popover.Positioner anchor={infoAnchor} side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-50 outline-none">
            <Popover.Popup
              aria-label={text.info.title}
              // The design system's SessionInfo: 292px wide, 14px corners, floating.
              className="max-h-[var(--available-height)] w-[292px] max-w-[var(--available-width)] overflow-y-auto rounded-card bg-popover p-2 text-popover-foreground shadow-popover outline-none origin-[var(--transform-origin)] transition-[opacity,transform] duration-120 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 data-[ending-style]:duration-75"
            >
              <SessionInfo project={project} chat={chat} model={model} />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>

      <ConfirmDialog
        open={undoFrom !== null}
        onOpenChange={(open) => {
          if (!open) setUndoFrom(null);
        }}
        title={copy.chat.cards.undoTitle}
        confirmLabel={copy.chat.cards.undo}
        onConfirm={() => {
          const from = undoFrom;
          setUndoFrom(null);
          if (from) void revert(from);
        }}
      />

      {routineFrom ? (
        <Suspense fallback={null}>
          <RoutineEditor
            open
            onOpenChange={(open) => {
              if (!open) setRoutineFrom(null);
            }}
            routine={null}
            projectId={project.id}
            // A session on the project's default makes a routine on "Default model", which follows it.
            template={{ prompt: textOf(routineFrom), model: chat.model && chat.model.id !== startModel(status.data, project)?.id ? chat.model.id : null }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

/** The old name, for the pages that still mount it. */
export const ChatView = SessionView;

function SessionSkeleton(props: { project: Project }) {
  return (
    <div className="flex h-full flex-col" aria-busy="true" aria-label={props.project.name}>
      <SessionHeader breadcrumb={<Skeleton className="h-4 w-56" />} />
      <div className={cn(GUTTER, "pt-8")}>
        <div className={cn(COLUMN, "flex flex-col gap-4")}>
          <Skeleton className="h-12 w-3/4 rounded-card" />
          <Skeleton className="mt-6 h-4 w-11/12" />
          <Skeleton className="h-4 w-10/12" />
          <Skeleton className="h-4 w-8/12" />
        </div>
      </div>
      <div className={cn(GUTTER, "mt-auto pb-6")}>
        <Skeleton className={cn(COLUMN, "h-32 rounded-composer")} />
      </div>
    </div>
  );
}
