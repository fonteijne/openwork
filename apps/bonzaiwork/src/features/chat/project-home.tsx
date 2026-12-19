import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, FileText, Folder, Repeat, User, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import { isShareText } from "~/backend/knowledge";
import { useAttention, useBrains, useComposerEntries, usePersonalBrain, useProjectFiles, useRoutines, useSessionAgent, useStatus } from "~/backend/queries";
import type { AttentionItem, Chat, Message, Project, ProjectFile } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Disclosure } from "~/components/ui/disclosure";
import { MetaLine, Skeleton } from "~/components/ui/misc";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { focusCard } from "~/lib/card-keys";
import { cn } from "~/lib/cn";
import { relativeTime } from "~/lib/format";
import { href } from "~/lib/router";
import { chord, FOCUS_COMPOSER_EVENT, focusComposer } from "~/lib/shortcuts";
import { SMALL_UP, useMediaQuery } from "~/lib/use-media";

import { isShareCommand, methodAbout, methodName } from "../brain/harness-model";
import { AttentionCard } from "../home/attention-cards";
import { attentionKey, attentionProjectId } from "../home/model";
import { PROJECT_COLUMN, visibilityLabel } from "../project/frame";
import { ProjectSwitcher } from "../project/project-switcher";
import { ownFiles, recentDocuments } from "../project/project-model";
import { useProjectState, useRuntime } from "../project/runtime";
import { chatBlocked } from "./blocked";
import { SessionList } from "./chat-list";
import { Composer, type ComposerHandle, type ComposerSubmit } from "./composer";
import { documentTypeLabel } from "./document-panel";
import { useOpenProjectFile } from "./file-link";
import { useStartModel, useStartSession } from "./first-message";
import { documentTitle, isMarkdownPath } from "./session-model";
import { useFileContent } from "./sidecar";
import { useShareCommand } from "./share-command";

const text = copy.ui2.project;
const EMPTY: Message[] = [];
const MAX_CARDS = 5;

// ---------------------------------------------------------------------------
// Voor jou, for this project: the same card objects as Voor jou
// ---------------------------------------------------------------------------

/**
 * The project's share of "Voor jou", rendered with the same cards (one object per decision, P5/S6),
 * above the composer (focal, T4). After an answer the card leaves and focus moves to the card that
 * took its place, else to the composer (S5, P11).
 */
function ProjectAttention(props: { project: Project }) {
  const attention = useAttention();
  const runtime = useRuntime();
  const brains = useBrains();
  const routines = useRoutines(props.project.id);
  const refs = useRef(new Map<string, HTMLElement>());
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [advanceTo, setAdvanceTo] = useState<number | null>(null);
  const brain = useMemo(() => (brains.data ?? []).find((entry) => entry.projectId === props.project.id) ?? null, [brains.data, props.project.id]);
  const items = useMemo(
    () =>
      (attention.data ?? []).filter(
        (item) => attentionProjectId(item) === props.project.id && !hidden.has(attentionKey(item)),
      ),
    [attention.data, props.project.id, hidden],
  );
  const routineMap = useMemo(() => new Map((routines.data ?? []).map((routine) => [routine.id, routine])), [routines.data]);

  // A hidden key the poll no longer carries can be forgotten.
  useEffect(() => {
    if (!hidden.size || !attention.data) return;
    const present = new Set(attention.data.map(attentionKey));
    const next = new Set([...hidden].filter((key) => present.has(key)));
    if (next.size !== hidden.size) setHidden(next);
  }, [attention.data, hidden]);

  useEffect(() => {
    if (advanceTo === null) return;
    const target = items[Math.min(advanceTo, items.length - 1)];
    const element = target ? refs.current.get(attentionKey(target)) : undefined;
    if (element) focusCard(element);
    else focusComposer(0);
    setAdvanceTo(null);
  }, [advanceTo, items]);

  if (!items.length) return null;
  const shown = items.slice(0, MAX_CARDS);
  const rest = items.slice(MAX_CARDS);
  const card = (item: AttentionItem, index: number) => {
    const key = attentionKey(item);
    return (
      <AttentionCard
        key={key}
        isFocal={index === 0}
        item={item}
        project={props.project}
        brain={brain}
        routine={item.kind === "routine" ? (routineMap.get(item.routineId) ?? null) : null}
        onResolved={() => {
          // The open chat's store drops the card at once instead of on the next poll.
          if (item.kind === "permission") runtime.dropPermission(item.chatId, item.request.id);
          if (item.kind === "question") runtime.dropQuestion(item.chatId, item.request.id);
          setAdvanceTo(items.findIndex((entry) => attentionKey(entry) === key));
          setHidden((current) => new Set(current).add(key));
        }}
        cardRef={(element) => {
          if (element) refs.current.set(key, element);
          else refs.current.delete(key);
        }}
      />
    );
  };
  return (
    <section className="mt-6 max-w-[44rem]" aria-label={copy.project.forYou} data-testid="work-attention">
      <h2 className="mb-3 flex items-baseline gap-2 text-xl font-semibold text-foreground">
        {copy.project.forYou}
        <span className="text-base font-medium text-muted-foreground tabular-nums">{items.length}</span>
      </h2>
      <div className="flex flex-col gap-3">
        {shown.map(card)}
        {rest.length ? (
          <Disclosure label={copy.attention.more(rest.length)} panelClassName="flex flex-col gap-3 ps-0 pt-2">
            {rest.map((item) => card(item, MAX_CARDS))}
          </Disclosure>
        ) : null}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// A chat row, still used by Jouw brein's chat list
// ---------------------------------------------------------------------------

/** One chat to continue: title and preview, status and time (Jouw brein). */
export function ChatRow(props: { project: Project; chat: Chat }) {
  const { chat } = props;
  return (
    <li className="border-b border-border last:border-b-0">
      <a href={href({ name: "project", projectId: props.project.id, chatId: chat.id })} className="-mx-1.5 flex min-h-12 items-center gap-2.5 rounded-lg px-1.5 py-2 text-sm transition-colors duration-100 hover:bg-hover">
        {chat.routineId ? <Repeat className="size-4 shrink-0 text-subtle-foreground" aria-label={copy.project.work.routineChat} /> : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-foreground">{sessionTitle(chat)}</span>
          {chat.preview ? <span className="block truncate text-xs text-muted-foreground">{chat.preview}</span> : null}
        </span>
        <StatusChip status={chat.status} className="shrink-0" />
        <span className="shrink-0 text-xs text-subtle-foreground">{relativeTime(chat.updatedAt)}</span>
      </a>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Recente documenten
// ---------------------------------------------------------------------------

/**
 * The quiet line of a document card: when it changed, or for a file of the team that it is the team's and
 * read only; no folder and no "Markdown" (A15, B2). Another type than a note says which.
 */
function cardMetaParts(file: ProjectFile): string[] {
  const where = file.layer === "shared" ? text.files.fromTeamReadOnly : copy.project.changed(relativeTime(file.updatedAt));
  return [where, isMarkdownPath(file.path) ? "" : documentTypeLabel(file.path)].filter((part) => part.length > 0);
}

/** One document card: icon, title (the file's `# h1` for Markdown), folder · type, ↗; opens the panel. */
function DocumentCard(props: { project: Project; file: ProjectFile; first: boolean; onOpen: () => void }) {
  const { file } = props;
  // Only Markdown has a heading worth reading the file for; anything else is titled by its name.
  const content = useFileContent(props.project.id, null, isMarkdownPath(file.path) ? file.path : null);
  const title = documentTitle(file.path, content.data?.content);
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={props.onOpen}
        aria-label={text.recentDocuments.open(title)}
        title={file.layer === "shared" ? text.files.fromTeamReadOnly : file.path}
        className={cn(
          "group flex h-full w-full min-w-0 items-center gap-3 rounded-shell px-5 py-4 text-start outline-none transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-ring",
          props.first ? "bg-sand-3 hover:bg-sand-4" : "bg-surface-soft hover:bg-hover",
        )}
        data-testid="recent-document"
      >
        <FileText className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-base font-semibold text-foreground">{title}</span>
          <MetaLine parts={cardMetaParts(file)} />
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden="true" />
      </button>
    </li>
  );
}

/** "Recente documenten" (sketch 01): the three newest files, AGENTS.md left out; nothing when there are none. */
function RecentDocuments(props: { project: Project }) {
  const files = useProjectFiles(props.project.id);
  const openFile = useOpenProjectFile(props.project, null);
  // Mijn agent shows its own documents, not those of the projects in it (A19).
  const personal = usePersonalBrain()?.projectId === props.project.id;
  const newest = useMemo(() => recentDocuments(ownFiles(files.data ?? [], personal), 3), [files.data, personal]);
  if (files.isLoading) {
    return (
      <section className="mt-10" aria-busy="true">
        <Skeleton className="mb-4 h-6 w-48" />
        <div className="grid gap-4 @2xl:grid-cols-3">
          <Skeleton className="h-18 rounded-shell" />
          <Skeleton className="h-18 rounded-shell" />
          <Skeleton className="h-18 rounded-shell" />
        </div>
      </section>
    );
  }
  if (files.isError) {
    return (
      <section className="mt-10" aria-label={text.recentDocuments.title}>
        <h2 className="mb-2 text-xl font-semibold text-foreground">{text.recentDocuments.title}</h2>
        <p className="text-base text-muted-foreground">
          {text.recentDocuments.failed}{" "}
          <Button variant="link" size="md" onClick={() => void files.refetch()}>
            {copy.chat.retry}
          </Button>
        </p>
      </section>
    );
  }
  if (!newest.length) return null;
  return (
    <section className="mt-10" aria-label={text.recentDocuments.title} data-testid="work-made">
      <h2 className="mb-4 text-xl font-semibold text-foreground">{text.recentDocuments.title}</h2>
      <ul className="grid gap-3 @2xl:grid-cols-3 @2xl:gap-4">
        {newest.map((file, index) => (
          <DocumentCard key={file.path} project={props.project} file={file} first={index === 0} onOpen={() => openFile(file.path)} />
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Suggestions: the project's commands and the trailing question of the newest chat
// ---------------------------------------------------------------------------

function messageText(message: Message): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("").trim();
}

/** The last question the agent asked in a chat, as a sentence to answer, or null. */
function trailingQuestion(messages: readonly Message[]): string | null {
  const last = [...messages].reverse().find((message) => message.role === "assistant" && messageText(message));
  if (!last) return null;
  const plain = messageText(last)
    .replace(/[*_`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentences = plain.match(/[^.!?]+[.!?]/g) ?? [];
  const question = sentences.map((sentence) => sentence.trim()).filter((sentence) => sentence.endsWith("?")).at(-1);
  return question && question.length <= 120 ? question : null;
}

/** The newest session's trailing question, read once its messages are loaded; null when it left none. */
function useOpenQuestion(newest: Chat | null): string | null {
  const runtime = useRuntime();
  const { teamKnowledge } = useBackend().capabilities;
  const messages = useProjectState((state) => (newest ? (state.messages[newest.id]?.list ?? EMPTY) : EMPTY));
  const newestId = newest?.id ?? null;
  useEffect(() => {
    if (newestId) void runtime.ensureMessages(newestId);
  }, [newestId, runtime]);
  return useMemo(() => {
    const lastUser = messages.findLast((message) => message.role === "user");
    if (!teamKnowledge && lastUser && isShareText(messageText(lastUser))) return null;
    return trailingQuestion(messages);
  }, [messages, teamKnowledge]);
}

/** Quiet pills after the project and visibility pills: the project's commands; a pick puts it in the composer. */
function Suggestions(props: { project: Project; onPick: (text: string) => void }) {
  const entries = useComposerEntries(props.project.id);
  // `/delen` only where sharing can go (laatste ronde, review-2 rij 1 en 2): not on Mijn agent, not without team knowledge.
  const share = useShareCommand(props.project.id);
  const commands = (entries.data ?? []).filter((entry) => entry.kind === "command" && (share === "open" || !isShareCommand(entry.name))).slice(0, 3);
  if (!commands.length) return null;
  return (
    <>
      {commands.map((command) => (
        <Button key={command.name} variant="outline" className="h-10 rounded-full px-4 text-base" title={methodAbout(command.name, command.description) ?? undefined} onClick={() => props.onPick(`/${command.name} `)}>
          {methodName(command.name)}
        </Button>
      ))}
    </>
  );
}

/**
 * The question the newest session left open, as a link to that session ("Verder met: …"): it goes
 * somewhere else, so it looks like a link, not like the command pills that fill the composer.
 */
function ContinueLink(props: { project: Project; chat: Chat; question: string }) {
  const title = sessionTitle(props.chat);
  return (
    <a
      href={href({ name: "project", projectId: props.project.id, chatId: props.chat.id })}
      className="group mt-4 flex max-w-[44rem] min-w-0 items-start gap-2 rounded-lg text-base text-foreground outline-none focus-visible:outline-2 focus-visible:outline-ring"
      title={text.continue.title(title)}
      data-testid="work-suggestions"
    >
      <ArrowRight className="mt-1 size-4 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
      <span className="min-w-0">
        <span className="font-semibold text-foreground group-hover:underline group-hover:underline-offset-4">{text.continue.label}</span> <span className="text-muted-foreground">{props.question}</span>
      </span>
    </a>
  );
}

const PILL = "inline-flex h-10 min-w-0 max-w-full items-center gap-2 rounded-full px-4 text-base font-medium text-foreground ring-1 ring-inset ring-border transition-colors duration-100 hover:bg-hover data-[popup-open]:bg-active [&_svg]:size-4 [&_svg]:shrink-0 pointer-coarse:h-11";

/**
 * The project pill (switches project, ⌘⇧P), and the two things besluit C3 keeps apart, each with its own name:
 * who sees the project (opens Leden) and its team knowledge (opens its group). Mijn agent has neither.
 */
function ProjectPills(props: { project: Project; personal: boolean; extra?: ReactNode }) {
  const { project } = props;
  const backend = useBackend();
  const brains = useBrains();
  const label = visibilityLabel(project.visibility);
  const layer = (brains.data ?? []).some((brain) => brain.projectId === project.id && brain.status.kind === "shared");
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2.5" aria-label={text.pills.label} role="group">
      <ProjectSwitcher
        project={project}
        anchor="pill"
        trigger={
          <button type="button" className={PILL} aria-label={text.pills.project(project.name)} title={text.band.switcherTitle(chord("switchProject"))} data-testid="project-pill">
            <Folder strokeWidth={1.5} aria-hidden="true" />
            <span className="truncate">{project.name}</span>
          </button>
        }
      />
      {props.personal || !backend.capabilities.teamKnowledge ? null : (
        <a href={href({ name: "project-members", projectId: project.id })} className={PILL} aria-label={text.pills.visibility(label)} data-testid="project-visibility">
          {project.visibility === "team" ? <Users strokeWidth={1.5} aria-hidden="true" /> : <User strokeWidth={1.5} aria-hidden="true" />}
          <span className="truncate">{label}</span>
        </a>
      )}
      {props.personal || !backend.capabilities.brains || !backend.capabilities.teamKnowledge || brains.isLoading ? null : (
        <a
          href={href({ name: "project-settings", projectId: project.id, group: "brein" })}
          className={PILL}
          aria-label={text.teamKnowledge.pillLabel(layer)}
          data-testid="project-team-knowledge"
          data-on={layer}
        >
          <BookOpen strokeWidth={1.5} aria-hidden="true" />
          <span className="truncate">{text.teamKnowledge.pill(layer)}</span>
        </a>
      )}
      {props.extra}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The Sessies tab = the project home
// ---------------------------------------------------------------------------

/**
 * The project home (sketch 01, spec §10.2): the sand band, the project's open decisions, the big
 * composer ("Waar wil je aan werken in …?"), the project and visibility pills, "Recente documenten",
 * the tab strip and the project's sessions. One scroll; on phones the composer sits at the bottom
 * for thumb reach.
 */
export function ProjectHome(props: { project: Project; band: ReactNode; tabs: ReactNode }) {
  const status = useStatus();
  const chats = useProjectState((state) => state.chats);
  const composer = useRef<ComposerHandle>(null);
  const composerBox = useRef<HTMLDivElement>(null);
  const smallUp = useMediaQuery(SMALL_UP);
  const startSession = useStartSession();
  const { project } = props;
  const start = useStartModel(project);
  const agent = useSessionAgent(project.id);
  const personal = usePersonalBrain()?.projectId === project.id;
  const blocked = chatBlocked(status.data, project);
  const attention = useAttention();
  const arrived = useRef(false);

  useEffect(() => {
    const focus = () => composer.current?.focus();
    window.addEventListener(FOCUS_COMPOSER_EVENT, focus);
    return () => window.removeEventListener(FOCUS_COMPOSER_EVENT, focus);
  }, []);

  // On arrival the composer takes focus, without scrolling, unless a decision of this project waits above it: that
  // card is the focal element then (P7, T4). Decided once, when the decisions are known; a later ⌘L or "/" focuses
  // through the handle.
  useEffect(() => {
    if (arrived.current || attention.isPending) return;
    arrived.current = true;
    const waiting = (attention.data ?? []).some((item) => attentionProjectId(item) === project.id);
    if (!waiting && smallUp && window.matchMedia("(pointer: fine)").matches) composerBox.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }, [attention.isPending, attention.data, project.id, smallUp]);

  const newest = useMemo(
    () =>
      Object.values(chats)
        .filter((chat) => !chat.parentId && !chat.archived)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null,
    [chats],
  );

  // The session is the object the person asked for: it opens with the message already sent (P11);
  // a send that fails keeps the words in that session's composer. The shell opens its tab.
  const submit = (input: ComposerSubmit): Promise<boolean> =>
    start.model ? startSession(project, { text: input.text, model: start.model, agent, attachments: input.attachments, command: input.command, skills: input.skills }, { fromComposer: true }) : Promise.resolve(false);

  const composerNode = (
    <Composer
      ref={composer}
      project={project}
      chatId={null}
      running={false}
      model={start.model}
      models={start.models}
      onModelChange={start.choose}
      onSubmit={submit}
      onStop={() => {}}
      blocked={blocked}
      autoFocus={false}
      placeholder={text.composerPlaceholder(project.name)}
      size={smallUp ? "large" : "default"}
      keepUntilSent
    />
  );
  const suggestions = !blocked ? <Suggestions project={project} onPick={(value) => composer.current?.setText(value)} /> : null;
  const question = useOpenQuestion(blocked ? null : newest);
  const continueLink = question && newest ? <ContinueLink project={project} chat={newest} question={question} /> : null;

  return (
    <div className="flex h-full min-h-0 flex-col" aria-label={text.sessions.label}>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className={cn(PROJECT_COLUMN, "pb-16")}>
          {props.band}
          <ProjectAttention project={project} />
          {smallUp ? (
            <div ref={composerBox} className="mt-6 max-w-[44rem]">
              {composerNode}
            </div>
          ) : null}
          <ProjectPills project={project} personal={personal} extra={smallUp ? suggestions : null} />
          {continueLink}
          <RecentDocuments project={project} />
          <div className="mt-10">{props.tabs}</div>
          <SessionList project={project} />
        </div>
      </main>
      {!smallUp ? (
        // Thumb reach: the composer sits at the bottom; suggestions as one scrolling strip above it.
        <div className="shrink-0 border-t border-border bg-background px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {suggestions ? <div className="-mx-3 mb-2 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] [&>button]:shrink-0 [&>button]:whitespace-nowrap [&::-webkit-scrollbar]:hidden">{suggestions}</div> : null}
          {composerNode}
        </div>
      ) : null}
    </div>
  );
}
