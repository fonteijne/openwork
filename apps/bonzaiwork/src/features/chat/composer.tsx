import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import { ArrowUp, BookOpen, FileText, LoaderCircle, Lock, Mic, Paperclip, Plus, Slash, Square, X } from "lucide-react";

import { useBackend } from "~/backend/context";
import { isShareInput } from "~/backend/knowledge";
import { useComposerEntries, useProjectFiles } from "~/backend/queries";
import type { Attachment, ComposerEntry, Model, ModelChoice, Project, ProjectFile } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { Menu, MenuItem } from "~/components/ui/menu";
import { Tooltip } from "~/components/ui/tooltip";
import { reportFailure } from "~/components/ui/failure";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { navigate } from "~/lib/router";
import { folderOf } from "~/lib/file-links";
import { formatBytes } from "~/lib/format";
import { readLocal, writeLocal } from "~/lib/storage";
import { fileName, isSystemFile } from "~/lib/tools";

import { isShareCommand, methodAbout, methodName } from "../brain/harness-model";
import { AppChips } from "./app-chips";
import { draftKey, DRAFT_RESTORED_EVENT } from "./first-message";
import { ModelPicker } from "./model-picker";
import { insertMention, mentionAt, mentionFiles, type MentionToken } from "./session-model";
import { useShareCommand } from "./share-command";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const text2 = copy.ui2.session.composer;

export type ComposerSubmit = { text: string; attachments: Attachment[]; command: string | null; skills: string[] };

export type ComposerHandle = { focus(): void; addFiles(files: FileList | File[]): void; setText(text: string): void };

type Suggestions =
  | { kind: "slash"; id: string; entries: ComposerEntry[] }
  | { kind: "mention"; id: string; token: MentionToken; files: ProjectFile[] };

/**
 * The composer (design-system/components/Composer): the words on top of a 22px-round box and one bar of
 * 32px controls below: `+` (add a file, use a skill), what the caller adds (the project pill), the
 * dictation mic (shown, not built yet), Stop while the agent works, and the round send button, disabled
 * until there is something to send. Focus shows on the whole box. Typing `@` adds a file of the project.
 * Keyboard: ⏎ send (queues while the agent runs, ⌘⏎ then sends at once), ⇧⏎ newline, ⌥⏎ park, esc stop.
 */
export const Composer = forwardRef<
  ComposerHandle,
  {
    project: Project;
    chatId: string | null;
    running: boolean;
    /** The model and level the next message goes on. */
    model: ModelChoice | null;
    /** The models to pick from: with `onModelChange`, the bar shows the model pill (design-system/components/ModelPicker). */
    models?: readonly Model[];
    onModelChange?: (model: ModelChoice) => void;
    onSubmit: (input: ComposerSubmit) => Promise<boolean>;
    onStop: () => void;
    blocked?: ReactNode;
    /** A decision waits above the composer; its kind picks the words (T5). */
    decisionPending?: false | "permission" | "question";
    autoFocus?: boolean;
    placeholder?: string;
    size?: "default" | "large";
    /** Keep the words in the composer until onSubmit succeeds: there is no chat yet to show them in. */
    keepUntilSent?: boolean;
    /** Rendered after `+` in the bottom row: the project pill on Voor jou and Nieuw gesprek. */
    leading?: ReactNode;
    /**
     * While the agent runs, ⏎ and the send button add the message to the session's queue: it goes out when the run
     * ends (design-system/components/QueueTray). ⌘⏎ sends it at once, and the agent takes it into its task.
     * Without it, a message sent during a run steers the agent.
     */
    onQueue?: (input: ComposerSubmit) => void;
    /**
     * "Parkeren" (docs/bonzaiwork/persoonlijke-agent-plan.md T5): the words go to the inbox of the
     * personal brain instead of a chat, and the person stays where they were. ⌥⏎. Works without a
     * key or model: it starts nothing.
     */
    onPark?: (text: string) => Promise<boolean>;
  }
>(function Composer(props, ref) {
  const { teamKnowledge } = useBackend().capabilities;
  const files = useProjectFiles(props.project.id);
  // `/delen` needs team knowledge: without it the command shows with a lock and the way to add it (A40, P4); on
  // Mijn agent, which shares with nobody, it is not offered at all.
  const shareCommand = useShareCommand(props.project.id);
  const shareLocked = shareCommand === "locked";
  const allEntries = useComposerEntries(props.project.id);
  const entries = { data: allEntries.data?.filter((entry) => !(shareCommand === "hidden" && entry.kind === "command" && isShareCommand(entry.name))) };
  const lockedEntry = (entry: ComposerEntry) => entry.kind === "command" && isShareCommand(entry.name) && shareLocked;
  const container = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => readLocal(draftKey(props.project.id, props.chatId)) ?? "");
  const [caret, setCaret] = useState(0);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [command, setCommand] = useState<string | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [highlight, setHighlight] = useState(0);
  const listId = useId();
  /** The suggestion list the person closed with esc (or by clicking away); it stays shut until its word changes. */
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [parking, setParking] = useState(false);

  // Drafts survive switching chats and reloads (per device).
  useEffect(() => {
    setText(readLocal(draftKey(props.project.id, props.chatId)) ?? "");
    setAttachments([]);
    setCommand(null);
    setSkills([]);
  }, [props.project.id, props.chatId]);
  // A first message sent from elsewhere (Voor jou, Vandaag) that did not go out comes back here.
  useEffect(() => {
    const restored = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail: unknown = event.detail;
      if (!detail || typeof detail !== "object" || !("chatId" in detail) || !("projectId" in detail)) return;
      if (detail.chatId !== props.chatId || detail.projectId !== props.project.id) return;
      setText(readLocal(draftKey(props.project.id, props.chatId)) ?? "");
    };
    window.addEventListener(DRAFT_RESTORED_EVENT, restored);
    return () => window.removeEventListener(DRAFT_RESTORED_EVENT, restored);
  }, [props.project.id, props.chatId]);
  useEffect(() => {
    const timer = window.setTimeout(() => writeLocal(draftKey(props.project.id, props.chatId), text.trim() ? text : null), 250);
    return () => window.clearTimeout(timer);
  }, [text, props.project.id, props.chatId]);

  useLayoutEffect(() => {
    const element = textarea.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, Math.round(window.innerHeight * 0.4))}px`;
  }, [text]);

  /** Puts the words in the field and the caret where it belongs, then gives the field focus. */
  const place = (value: string, at: number) => {
    setText(value);
    setCaret(at);
    window.requestAnimationFrame(() => {
      const element = textarea.current;
      if (!element) return;
      element.focus();
      element.setSelectionRange(at, at);
    });
  };

  const addFiles = (list: FileList | File[]) => {
    const all = Array.from(list);
    const tooBig = all.filter((file) => file.size > MAX_FILE_BYTES);
    if (tooBig.length) reportFailure(text2.tooBig(tooBig.map((file) => file.name).join(", ")));
    const accepted = all.filter((file) => file.size <= MAX_FILE_BYTES).map((file) => ({ name: file.name, mime: file.type || "application/octet-stream", size: file.size, file }));
    if (accepted.length) setAttachments((current) => [...current, ...accepted].slice(0, 10));
  };

  useImperativeHandle(ref, () => ({
    focus: () => textarea.current?.focus(),
    addFiles,
    setText: (value) => place(value, value.length),
  }));

  useEffect(() => {
    if (props.autoFocus && window.matchMedia("(pointer: fine)").matches) textarea.current?.focus();
  }, [props.autoFocus]);

  // The `/` menu (commands and skills of this project) and the `@` list (its files).
  const slash = /^\/([^\s]*)$/.exec(text);
  const slashQuery = slash ? (slash[1] ?? "") : null;
  const token = slash ? null : mentionAt(text, Math.min(caret, text.length));
  const suggestions = useMemo<Suggestions | null>(() => {
    if (slashQuery !== null) {
      const needle = slashQuery.toLowerCase();
      return { kind: "slash", id: "slash", entries: (entries.data ?? []).filter((entry) => entry.name.toLowerCase().includes(needle)).slice(0, 8) };
    }
    if (token) return { kind: "mention", id: `mention:${token.start}`, token, files: mentionFiles((files.data ?? []).filter((file) => !isSystemFile(file.path)), token.query) };
    return null;
  }, [slashQuery, token?.start, token?.query, entries.data, files.data]);
  const count = suggestions ? (suggestions.kind === "slash" ? suggestions.entries.length : suggestions.files.length) : 0;
  const menuOpen = suggestions !== null && suggestions.id !== dismissed;
  const suggestionKey = suggestions ? `${suggestions.id}:${slashQuery ?? token?.query ?? ""}` : null;
  useEffect(() => {
    setHighlight(0);
    if (!suggestions) setDismissed(null);
  }, [suggestionKey]);

  const pickEntry = (entry: ComposerEntry) => {
    if (lockedEntry(entry)) {
      place("", 0);
      navigate({ name: "project-settings", projectId: props.project.id, group: "brein" });
      return;
    }
    // `/delen` asks its own questions: one Enter sends it, no second Enter on a chip (A51).
    if (entry.kind === "command" && isShareCommand(entry.name) && !attachments.length && !skills.length) {
      place("", 0);
      void submit({ text: "", attachments: [], command: entry.name, skills: [] });
      return;
    }
    if (entry.kind === "command") setCommand(entry.name);
    else setSkills((current) => (current.includes(entry.name) ? current : [...current, entry.name]));
    place("", 0);
  };
  const pickFile = (file: ProjectFile, at: MentionToken) => {
    const next = insertMention(text, at, file.path);
    place(next.text, next.caret);
  };
  const pickHighlighted = () => {
    if (!suggestions) return;
    if (suggestions.kind === "slash") {
      const entry = suggestions.entries[highlight];
      if (entry) pickEntry(entry);
    } else {
      const file = suggestions.files[highlight];
      if (file) pickFile(file, suggestions.token);
    }
  };

  // A pending decision belongs to the card above (T4): the field waits, esc and ⏎ go there.
  const waiting = Boolean(props.decisionPending);
  const inert = Boolean(props.blocked) || waiting;
  // A lone "@" (the mention button pressed, nothing picked) is not a message yet.
  const words = text.replace(/(^|\s)@(?=\s|$)/g, "$1").trim();
  const sharingOff = !teamKnowledge && isShareInput({ command, text, skills });
  const canSend = !sharingOff && (words.length > 0 || command !== null) && Boolean(props.model) && !props.blocked && !waiting && !sending;
  const clear = () => {
    setText("");
    setCaret(0);
    setAttachments([]);
    setCommand(null);
    setSkills([]);
  };
  /** While running: hand the message to the session's queue, which sends it when the turn ends. */
  const queue = () => {
    if (!canSend || !props.running || !props.onQueue) return false;
    props.onQueue({ text: text.trim(), attachments, command, skills });
    clear();
    return true;
  };
  const submit = async (picked?: ComposerSubmit) => {
    if (picked ? !props.model || props.blocked || waiting || sending : !canSend) return;
    const input: ComposerSubmit = picked ?? { text: text.trim(), attachments, command, skills };
    if (!teamKnowledge && isShareInput(input)) return;
    setSending(true);
    // Keep the person's words in view while the engine takes them (P11): in
    // the chat as a pending message, or here until the chat exists. They come
    // back here if sending fails.
    if (!props.keepUntilSent) clear();
    const ok = await props.onSubmit(input).catch(() => false);
    setSending(false);
    if (ok && props.keepUntilSent) clear();
    if (!ok && !props.keepUntilSent) {
      setText(input.text);
      setAttachments(input.attachments);
      setCommand(input.command);
      setSkills(input.skills);
    }
  };

  const canPark = Boolean(props.onPark) && text.trim().length > 0 && command === null && !sending && !parking;
  const park = async () => {
    if (!canPark || !props.onPark) return;
    setParking(true);
    const ok = await props.onPark(text.trim()).catch(() => false);
    setParking(false);
    if (ok) clear();
    textarea.current?.focus();
  };

  const showStop = props.running && !waiting;
  /** While the agent works, sending adds to the queue (design-system/components/Composer). */
  const queueing = props.running && Boolean(props.onQueue);
  const large = props.size === "large";
  const resting = props.chatId ? text2.placeholder : copy.chat.composerPlaceholder;
  const placeholder = waiting
    ? props.decisionPending === "permission"
      ? copy.chat.composer.permissionPending
      : copy.chat.composer.decisionPending
    : props.running && props.onQueue
      ? copy.chat.composer.queue
      : (props.placeholder ?? resting);
  const activeId = menuOpen && count ? `${listId}-${highlight}` : undefined;
  // The list scrolls under its fixed title and hint: keep the highlighted row in view while ↑↓ move it.
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  return (
    <div
      ref={container}
      className={cn(
        // The box takes the focus, not the field: a blue hairline and the soft focus ring (design system).
        "relative flex w-full flex-col gap-1 rounded-composer border border-control-line bg-input-bg ps-3.5 pe-3 pt-3 pb-2.5 shadow-dock transition-[border-color,background-color,box-shadow] duration-[180ms] focus-within:border-accent/42 focus-within:bg-canvas focus-within:shadow-focus @max-[520px]/wsmain:ps-3 @max-[520px]/wsmain:pe-2.5 @max-[520px]/wsmain:pt-2.5 @max-[520px]/wsmain:pb-2",
        props.blocked ? "opacity-90" : null,
      )}
      data-testid="composer"
    >
      {attachments.length || command || skills.length ? (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {command ? (
            <span className="inline-flex h-[26px] items-center gap-1 rounded-full bg-accent-soft ps-2.5 pe-1 text-caption font-semibold text-accent">
              <Slash className="size-3" />
              {command}
              <button type="button" className="flex size-5 items-center justify-center rounded-full hover:bg-hover" aria-label={copy.chat.removeAttachment(command)} onClick={() => setCommand(null)}>
                <X className="size-3" />
              </button>
            </span>
          ) : null}
          {skills.map((skill) => (
            <span key={skill} className="inline-flex h-[26px] items-center gap-1 rounded-full border border-control-line bg-canvas ps-2.5 pe-1 text-caption font-semibold text-ink">
              <BookOpen className="size-3" />
              {skill}
              <button type="button" className="flex size-5 items-center justify-center rounded-full hover:bg-hover" aria-label={copy.chat.removeAttachment(skill)} onClick={() => setSkills((current) => current.filter((entry) => entry !== skill))}>
                <X className="size-3" />
              </button>
            </span>
          ))}
          {attachments.map((attachment, index) => (
            <span key={`${attachment.name}-${index}`} className="inline-flex h-[26px] max-w-full items-center gap-1.5 rounded-full border border-user-rule bg-canvas ps-2.5 pe-1 text-caption font-semibold text-ink">
              <Paperclip className="size-3 shrink-0 text-ink-muted" />
              <span className="truncate">{attachment.name}</span>
              <span className="font-medium text-ink-muted">{formatBytes(attachment.size)}</span>
              <button
                type="button"
                className="flex size-5 shrink-0 items-center justify-center rounded-full hover:bg-hover"
                aria-label={copy.chat.removeAttachment(attachment.name)}
                onClick={() => setAttachments((current) => current.filter((_, position) => position !== index))}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <textarea
        ref={textarea}
        data-testid="composer-input"
        readOnly={sending && props.keepUntilSent}
        value={text}
        rows={large ? 3 : 1}
        onChange={(event) => {
          setText(event.target.value);
          setCaret(event.target.selectionStart);
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
        onPaste={(event) => {
          if (event.clipboardData.files.length) {
            event.preventDefault();
            addFiles(event.clipboardData.files);
          }
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (menuOpen && count) {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setHighlight((current) => (current + (event.key === "ArrowDown" ? 1 : count - 1)) % count);
              return;
            }
            if (event.key === "Enter" || event.key === "Tab") {
              event.preventDefault();
              pickHighlighted();
              return;
            }
          }
          if (event.key === "Escape") {
            if (menuOpen && suggestions) {
              event.preventDefault();
              setDismissed(suggestions.id);
            } else if (props.running && !text && !props.decisionPending) {
              event.preventDefault();
              props.onStop();
            }
            return;
          }
          if (event.key === "Backspace" && !text && (command || skills.length)) {
            if (command) setCommand(null);
            else setSkills((current) => current.slice(0, -1));
            return;
          }
          if (event.key === "Enter" && event.altKey && props.onPark) {
            event.preventDefault();
            void park();
            return;
          }
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            // While the agent works, ⏎ queues and ⌘⏎ sends now (it steers the run).
            if (!(event.metaKey || event.ctrlKey) && queue()) return;
            void submit();
          }
        }}
        placeholder={placeholder}
        aria-label={copy.chat.composerPlaceholder}
        aria-autocomplete="list"
        aria-expanded={menuOpen && count > 0}
        aria-controls={menuOpen && count ? listId : undefined}
        aria-activedescendant={activeId}
        disabled={inert}
        className={cn(
          "w-full resize-none bg-transparent px-0.5 pt-0.5 pb-1.5 text-prompt leading-[1.48] text-ink placeholder:text-ink-muted focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed max-sm:text-[16px]",
          large ? "min-h-20" : "min-h-6",
        )}
      />

      <div className="flex items-center gap-2 @max-[520px]/wsmain:gap-[5px]">
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="-m-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&>*]:shrink-0">
          <Menu
            align="start"
            side="top"
            trigger={
              <IconButton label={text2.plus} disabled={inert} data-testid="composer-plus">
                <Plus />
              </IconButton>
            }
          >
            <MenuItem icon={<Paperclip />} onClick={() => fileInput.current?.click()}>
              {text2.addFile}
            </MenuItem>
            <MenuItem icon={<BookOpen />} onClick={() => place("/", 1)}>
              {text2.useSkill}
            </MenuItem>
          </Menu>
          {props.leading}
          <AppChips projectId={props.project.id} text={text} />
        </div>
        {props.onPark && text.trim() && command === null ? (
          <Tooltip label={copy.today.park} shortcut="⌥⏎">
            <Button variant="quiet" size="sm" onClick={() => void park()} disabled={!canPark} data-testid="composer-park">
              {copy.today.park}
            </Button>
          </Tooltip>
        ) : null}
        {props.models?.length && props.onModelChange ? <ModelPicker models={props.models} value={props.model} onChange={props.onModelChange} disabled={inert} /> : null}
        {/* Dictation is coming (decision 3): visible, not usable yet, and it says so (P4). */}
        <Tooltip label={text2.dictationLater}>
          <IconButton
            label={`${text2.dictation}: ${text2.dictationLater}`}
            aria-disabled="true"
            className="cursor-not-allowed text-ink-kicker hover:border-control-line hover:text-ink-kicker"
            onClick={(event) => event.preventDefault()}
            data-testid="composer-mic"
          >
            <Mic />
          </IconButton>
        </Tooltip>
        {showStop ? (
          <Tooltip label={copy.chat.stop} shortcut="esc">
            <button
              type="button"
              onClick={props.onStop}
              data-testid="composer-stop"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-danger/35 bg-canvas px-3 text-label text-danger transition-colors duration-150 hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Square aria-hidden="true" className="size-3 fill-current" />
              {copy.chat.stop}
            </button>
          </Tooltip>
        ) : null}
        <Tooltip label={queueing ? copy.ui2.session.queue.add : copy.chat.send} shortcut="⏎">
          <button
            type="button"
            aria-label={queueing ? copy.ui2.session.queue.add : copy.chat.send}
            onClick={() => {
              if (!queue()) void submit();
            }}
            disabled={!canSend}
            data-testid="composer-send"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-cta text-on-accent shadow-cta transition-[transform,box-shadow,background] duration-[180ms] ease-spring hover:-translate-y-px active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:translate-y-0 disabled:scale-100 disabled:bg-none disabled:bg-cta-disabled disabled:text-cta-disabled-ink disabled:shadow-none [&_svg]:size-4 [&_svg]:stroke-[2.1]"
          >
            {sending ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
          </button>
        </Tooltip>
      </div>

      {props.blocked ? <div className="-mx-3.5 -mb-2.5 mt-1 border-t border-hairline px-4 py-3 text-[13px] text-ink-body">{props.blocked}</div> : null}

      <Popover.Root
        open={menuOpen}
        onOpenChange={(open) => {
          if (!open && suggestions) setDismissed(suggestions.id);
        }}
      >
        <Popover.Portal>
          <Popover.Positioner anchor={container} side="top" align="start" sideOffset={6} collisionPadding={8} className="z-50">
            <Popover.Popup
              initialFocus={false}
              finalFocus={false}
              className="flex w-[min(var(--anchor-width),28rem)] max-h-[min(var(--available-height),20rem)] flex-col rounded-lg bg-popover p-1 text-popover-foreground shadow-popover outline-none"
              data-testid={suggestions?.kind === "mention" ? "composer-mention-list" : "composer-slash-list"}
            >
              <p className="shrink-0 px-2 pt-1 pb-1.5 text-xs text-subtle-foreground">{suggestions?.kind === "mention" ? text2.mentionTitle : copy.chat.composer.skillsTitle}</p>
              {suggestions && count ? (
                <ul id={listId} role="listbox" className="min-h-0 flex-1 overflow-y-auto" aria-label={suggestions.kind === "mention" ? text2.mentionTitle : copy.chat.composer.skillsTitle}>
                  {suggestions.kind === "slash"
                    ? suggestions.entries.map((entry, index) => (
                        <li
                          key={`${entry.kind}-${entry.name}`}
                          id={`${listId}-${index}`}
                          role="option"
                          aria-selected={index === highlight}
                          data-command={entry.name}
                          onMouseEnter={() => setHighlight(index)}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            pickEntry(entry);
                          }}
                          className={cn("flex cursor-default items-center gap-2.5 rounded-md px-2 py-1.5", index === highlight && "bg-hover")}
                        >
                          {lockedEntry(entry) ? (
                            <Lock className="size-4 shrink-0 text-muted-foreground" />
                          ) : entry.kind === "skill" ? (
                            <BookOpen className="size-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <Slash className="size-4 shrink-0 text-muted-foreground" />
                          )}
                          <span className={cn("min-w-0 flex-1", lockedEntry(entry) && "text-muted-foreground")} data-locked={lockedEntry(entry) ? "true" : undefined}>
                            <span className="block truncate text-sm font-medium">{methodName(entry.name)}</span>
                            {lockedEntry(entry) ? (
                              <span className="block truncate text-xs text-muted-foreground">{copy.chat.composer.shareLocked}</span>
                            ) : methodAbout(entry.name, entry.description) ? (
                              <span className="block truncate text-xs text-muted-foreground">{methodAbout(entry.name, entry.description)}</span>
                            ) : null}
                          </span>
                          <span className="shrink-0 text-[11px] text-subtle-foreground">
                            {lockedEntry(entry) ? copy.chat.composer.shareLockedAction : entry.kind === "skill" ? copy.chat.skillBadge : <span className="font-mono">{copy.chat.commandBadge(entry.name)}</span>}
                          </span>
                        </li>
                      ))
                    : suggestions.files.map((file, index) => (
                        <li
                          key={file.path}
                          id={`${listId}-${index}`}
                          role="option"
                          aria-selected={index === highlight}
                          onMouseEnter={() => setHighlight(index)}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            pickFile(file, suggestions.token);
                          }}
                          className={cn("flex cursor-default items-center gap-2.5 rounded-md px-2 py-1.5", index === highlight && "bg-hover")}
                        >
                          <FileText className="size-4 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{fileName(file.path)}</span>
                            {/* A file of the team says so instead of its folder in the project (A15). */}
                            {file.layer === "shared" ? (
                              <span className="block truncate text-xs text-muted-foreground">{copy.ui2.project.files.fromTeamReadOnly}</span>
                            ) : folderOf(file.path) ? (
                              <span className="block truncate text-xs text-muted-foreground">{folderOf(file.path)}</span>
                            ) : null}
                          </span>
                        </li>
                      ))}
                </ul>
              ) : (
                <p className="px-2 py-2 text-sm text-muted-foreground">{suggestions?.kind === "mention" ? text2.noFiles : copy.chat.composer.noSkills}</p>
              )}
              {count ? <p className="shrink-0 border-t border-border px-2 pt-1.5 pb-1 text-[11px] text-subtle-foreground">{suggestions?.kind === "mention" ? text2.mentionHint : copy.chat.commandHint}</p> : null}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
});
