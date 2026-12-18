import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Ban, Check, ShieldQuestion } from "lucide-react";
import { SHARE_QUESTION_HEADER } from "@bonzaiwork/policy";

import { useBackend } from "~/backend/context";
import type { PermissionReply, PermissionRequest, QuestionField, QuestionRequest } from "~/backend/types";
import { Button, type ButtonVariant } from "~/components/ui/button";
import { Callout } from "~/components/ui/callout";
import { Disclosure } from "~/components/ui/disclosure";
import { Input } from "~/components/ui/field";
import { InlineError } from "~/components/ui/misc";
import { RadioCards } from "~/components/ui/radio-cards";
import { copy } from "~/copy";
import { cardKeys, focusCard } from "~/lib/card-keys";
import { cn } from "~/lib/cn";
import { useFailure } from "~/lib/errors";
import { isEditable } from "~/lib/shortcuts";
import { fileName } from "~/lib/tools";

import { rememberDeclined } from "../brain/share-declined";
import type { DecisionRecord } from "./decision-log";

/**
 * The consent and question cards (brief §7; DESIGN.md T4, P9, S1). Both talk to `Backend`
 * themselves, so a card works in the chat and anywhere else a request shows up: give it the
 * project and the request, and `onDone` fires once the engine took the answer. Chords (⏎, esc,
 * 1–9) belong to the card element and never to the window (brief §4).
 */

const REVERSIBLE = new Set(["edit", "write", "patch"]);
/** Actions whose resource is a path: the card shows the file name. Everything else is shown verbatim. */
const FILE_ACTIONS = new Set(["edit", "write", "read", "patch", "external_directory"]);

/**
 * Focus by script after an answer shows the ring on any focus: it says where ⏎ and esc go (S6, V7). In the
 * design system's focus style: a 1.5px blue line on the card's edge and a soft blue halo.
 */
const CARD = "group/card focus:outline-solid focus:outline-[1.5px] focus:outline-offset-0 focus:outline-accent focus:shadow-focus";

/** On a page of cards (For you) only the focal one's primary is filled; another's fills while focus is inside it (P7, V2). */
export const FOCUS_PRIMARY =
  "group-focus-within/card:border-transparent group-focus-within/card:bg-cta group-focus-within/card:text-on-accent group-focus-within/card:shadow-cta group-focus-within/card:hover:bg-cta-hover";

export function primaryProps(focal: boolean): { variant: ButtonVariant; className?: string } {
  return focal ? { variant: "primary" } : { variant: "secondary", className: FOCUS_PRIMARY };
}

/** What a page of cards adds to a card it shows (For you): where it comes from, a link, its focus and its element. */
export type CardPlacement = {
  /** Where the request comes from, before the card's own state line (For you: project · session · time). */
  context?: ReactNode;
  /** Beside the actions (For you: Open session). */
  link?: ReactNode;
  /** Whether the card is the screen's focal element (P7); default true. */
  focal?: boolean;
  /** The card element, for a page that moves focus between its cards. */
  cardRef?: (element: HTMLElement | null) => void;
  testId?: string;
};

/** The card element for `useCardFocus` and for the page that shows it. */
function useCardRefs(autoFocus: boolean | undefined, cardRef: CardPlacement["cardRef"]) {
  const card = useCardFocus(autoFocus);
  return useCallback(
    (element: HTMLDivElement | null) => {
      card.current = element;
      cardRef?.(element);
    },
    [card, cardRef],
  );
}

/** The card takes focus on arrival when nothing else is being typed in: the decision is the focal element (T4). */
function useCardFocus(autoFocus: boolean | undefined) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!autoFocus) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && isEditable(active) && !active.matches(":disabled")) return;
    if (card.current) focusCard(card.current, { preventScroll: true });
  }, [autoFocus]);
  return card;
}

export type PermissionCardProps = CardPlacement & {
  projectId: string;
  /** The name "Always allow" holds for (ui-v3 V3-9): the project's, as the app shows it. */
  projectName: string;
  request: PermissionRequest;
  /** The engine took the answer; the chat drops the request, Vandaag refreshes. */
  onDone?: (reply: PermissionReply) => void;
  autoFocus?: boolean;
  /** In the conversation, not in a capped dock: the card grows with the page (S4). */
  inPage?: boolean;
  className?: string;
  /** In place of the action's name (For you: reading another project's team knowledge). */
  title?: string;
};

/**
 * The consent card (design-system/components/ApprovalCard; DESIGN.md T4, P9): the action as the bold
 * sentence in amber ink, the data as a mono chip (file name) or the verbatim command, one state line that says
 * whether it can be undone and who sees a change, and the request as the engine sent it under Technical details
 * (V3-3). Allow, Always allow (only when the engine names what that would allow, `request.scope`; it holds for the
 * project, named after it, V3-9) and Deny. ⏎ allows and esc denies, on the card.
 */
export function PermissionCard(props: PermissionCardProps) {
  const backend = useBackend();
  const [busy, setBusy] = useState<PermissionReply | null>(null);
  const { failure, fail, clear } = useFailure();
  const ref = useCardRefs(props.autoFocus, props.cardRef);
  const { request } = props;
  const action = props.title ?? copy.permission.actions[request.action] ?? copy.permission.fallbackAction;
  const fileLike = FILE_ACTIONS.has(request.action);
  const names = fileLike ? request.resources.map(fileName) : request.resources;
  const [first, ...rest] = names;

  const reply = async (value: PermissionReply) => {
    if (busy) return;
    setBusy(value);
    clear();
    try {
      await backend.interactions.replyPermission(props.projectId, request.chatId, request.id, value);
      props.onDone?.(value);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Callout
      ref={ref}
      className={cn(CARD, props.className)}
      tabIndex={0}
      onKeyDown={cardKeys({ enter: () => void reply("once"), escape: () => void reply("reject") })}
      keyShortcuts="Enter Escape"
      testId={props.testId ?? "permission-card"}
      inPage={props.inPage}
      label={copy.permission.title}
      decision
      kind="approval"
      icon={<ShieldQuestion />}
      badge={copy.ui2.shell.status.waiting}
      title={action}
      chip={fileLike ? first : undefined}
      state={
        <>
          {props.context ? <>{props.context} · </> : null}
          {fileLike && rest.length ? `${copy.permission.more(rest.length)} · ` : null}
          {permissionState(request)}
        </>
      }
      link={props.link}
      actions={
        <>
          <Button {...primaryProps(props.focal ?? true)} onClick={() => void reply("once")} disabled={busy !== null} data-testid="permission-allow">
            {copy.attention.permission.allow}
          </Button>
          {request.canAlways && request.scope ? (
            <Button variant="secondary" onClick={() => void reply("always")} disabled={busy !== null} title={request.scope}>
              {copy.attention.permission.always(props.projectName)}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={() => void reply("reject")} disabled={busy !== null}>
            {copy.attention.permission.deny}
          </Button>
        </>
      }
    >
      {/* Commands and other non-file resources verbatim, wrapped, never shortened (P9). */}
      {!fileLike && names.length ? (
        <ul className="flex flex-col gap-1">
          {names.map((name) => (
            <li key={name}>
              <code className="block rounded-row border border-hairline bg-canvas/85 px-[13px] py-2.5 font-mono text-[11.5px] leading-[1.55] break-all whitespace-pre-wrap text-ink-body">{name}</code>
            </li>
          ))}
        </ul>
      ) : null}
      {props.title ? null : <PermissionDetails request={request} />}
      {failure ? <InlineError>{failure}</InlineError> : null}
    </Callout>
  );
}

/** A permission in a few words, as the card names it: the action and what it is about ("Change files prijslijst.md"). */
export function permissionLabel(request: PermissionRequest): string {
  const action = copy.permission.actions[request.action] ?? copy.permission.fallbackAction;
  const names = FILE_ACTIONS.has(request.action) ? request.resources.map(fileName) : request.resources;
  const [first, ...rest] = names;
  return [action, first, rest.length ? copy.permission.more(rest.length) : null].filter(Boolean).join(" ");
}

/**
 * The card's state line (P9): the engine's own word when it gives one, else whether the action can be undone and,
 * for a change to a file, who sees it: only you, because nothing goes to the team without Share with team.
 */
export function permissionState(request: PermissionRequest): string {
  if (request.message) return request.message;
  if (!REVERSIBLE.has(request.action)) return copy.attention.permission.notReversible;
  return `${copy.attention.permission.reversible} · ${copy.attention.permission.onlyYou}`;
}

/** The request as the engine sent it, under the plain line (V3-3; design-system ApprovalCard: the real parameters). */
export function PermissionDetails(props: { request: PermissionRequest }) {
  const { action, resources, scope } = props.request;
  const params = scope ? { action, resources, always: scope } : { action, resources };
  return (
    <Disclosure size="sm" label={copy.chat.technicalDetails} className="-ms-1">
      <pre className="max-h-48 overflow-auto rounded-[9px] bg-code p-2.5 font-mono text-[11px] break-all whitespace-pre-wrap text-ink">{JSON.stringify(params, null, 2)}</pre>
    </Disclosure>
  );
}

export type QuestionCardProps = CardPlacement & {
  projectId: string;
  request: QuestionRequest;
  /** `answered` is false when the person skipped it; `answers` are what they chose, per field. */
  onDone?: (answered: boolean, answers: readonly string[][]) => void;
  autoFocus?: boolean;
  /** In the conversation, not in a capped dock: the card grows with the page (S4). */
  inPage?: boolean;
  className?: string;
};

/** Several answers: the same rows as the radio options, with a check box (design-system/components/ClarifyCard). */
function MultiField(props: { request: QuestionRequest; field: QuestionField; picked: string[]; onToggle: (label: string) => void }) {
  return (
    <div role="group" aria-label={props.field.title} className="flex flex-col gap-[7px]">
      {props.field.options.map((option) => {
        const checked = props.picked.includes(option.label);
        return (
          <label
            key={option.value}
            className={cn(
              "flex min-h-11 cursor-default items-start gap-2.5 rounded-row border border-control-line bg-canvas px-[13px] py-2.5 transition-[border-color,background-color] duration-[140ms] hover:border-hover-line hover:bg-source-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-ring",
              checked && "border-accent/45 bg-accent/3",
            )}
          >
            <input type="checkbox" name={`${props.request.id}-${props.field.key}`} checked={checked} onChange={() => props.onToggle(option.label)} className="mt-0.5 size-4 shrink-0 accent-[var(--blue)] outline-none" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-[7px] text-[13.5px] font-semibold text-ink">
                <OptionLabel label={option.label} />
              </span>
              {option.description ? <span className="text-[12.5px] leading-[1.45] text-ink-muted">{option.description}</span> : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** "Option (Recommended)": the agent's advice, shown as a badge after the label instead of in it. */
const RECOMMENDED = /\s*\((?:recommended|aanbevolen)\)\s*$/i;

function OptionLabel(props: { label: string }) {
  const recommended = RECOMMENDED.test(props.label);
  return (
    <>
      {props.label.replace(RECOMMENDED, "")}
      {recommended ? <span className="rounded-full bg-accent/9 px-[7px] py-px text-[10.5px] font-semibold text-accent">{copy.question.recommended}</span> : null}
    </>
  );
}

/**
 * A question from the agent (design-system/components/ClarifyCard): the topic as a blue kicker, the
 * question, the options as rows with the agent's advice marked, one primary button. 1–9 pick, ⏎ answers
 * once every field has an answer, esc stops: the engine ends the turn and the agent says nothing more.
 */
export function QuestionCard(props: QuestionCardProps) {
  const backend = useBackend();
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const { failure, fail, clear } = useFailure();
  const ref = useCardRefs(props.autoFocus, props.cardRef);
  const { request } = props;
  const [firstField] = request.fields;

  const answers = request.fields.map((field) => {
    const own = custom[field.key]?.trim();
    const picked = selected[field.key] ?? [];
    return own ? [...picked, own] : picked;
  });
  const complete = answers.every((answer) => answer.length > 0);

  const pick = (field: QuestionField, label: string) =>
    setSelected((current) => {
      const list = current[field.key] ?? [];
      if (field.multiple) return { ...current, [field.key]: list.includes(label) ? list.filter((value) => value !== label) : [...list, label] };
      return { ...current, [field.key]: [label] };
    });

  const run = async (task: () => Promise<void>, answered: boolean) => {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      await task();
      props.onDone?.(answered, answered ? answers : []);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };
  const answer = () => {
    if (!complete) return;
    void run(() => backend.interactions.replyQuestion(props.projectId, request.chatId, request.id, answers), true);
  };
  // The question of `/delen` (A43): "Niet delen", esc counts at once, and the chat keeps saying nothing went.
  const sharing = request.fields.some((field) => field.title === SHARE_QUESTION_HEADER);
  const skip = () =>
    void run(async () => {
      await backend.interactions.rejectQuestion(props.projectId, request.chatId, request.id);
      if (sharing) rememberDeclined({ id: request.id, chatId: request.chatId, projectId: props.projectId, title: "", at: Date.now() });
    }, false);

  return (
    <Callout
      ref={ref}
      className={cn(CARD, props.className)}
      tabIndex={0}
      onKeyDown={cardKeys({
        enter: answer,
        escape: skip,
        escapeSafe: sharing,
        digit: (n) => {
          const option = firstField?.options[n - 1];
          if (firstField && option) pick(firstField, option.label);
        },
      })}
      keyShortcuts="Enter Escape"
      testId={props.testId ?? "question-card"}
      inPage={props.inPage}
      label={copy.question.title}
      decision
      kicker={firstField?.description ? firstField.title : copy.question.kicker}
      badge={copy.ui2.shell.status.waiting}
      title={firstField?.description || firstField?.title || copy.question.title}
      state={props.context}
      link={props.link}
      actions={
        <>
          <Button {...primaryProps(props.focal ?? true)} disabled={!complete || busy} onClick={answer} data-testid="question-answer">
            {copy.attention.question.answer}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={skip}>
            {sharing ? copy.question.skipShare : copy.question.skip}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {request.fields.map((field, fieldIndex) => (
          <div key={field.key} className="min-w-0">
            {fieldIndex > 0 ? <p className="mb-2 text-[13.5px] font-semibold text-ink">{field.description || field.title}</p> : null}
            {field.multiple ? (
              <MultiField request={request} field={field} picked={selected[field.key] ?? []} onToggle={(label) => pick(field, label)} />
            ) : (
              <RadioCards
                label={field.title}
                value={selected[field.key]?.[0] ?? null}
                onValueChange={(label) => pick(field, label)}
                items={field.options.map((option) => ({
                  value: option.label,
                  label: <OptionLabel label={option.label} />,
                  hint: option.description || undefined,
                }))}
              />
            )}
            {field.custom ? (
              <Input
                aria-label={`${field.title}: ${copy.question.other}`}
                placeholder={copy.question.otherPlaceholder}
                value={custom[field.key] ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  setCustom((current) => ({ ...current, [field.key]: value }));
                  if (!field.multiple && value.trim()) setSelected((current) => ({ ...current, [field.key]: [] }));
                }}
                onKeyDown={(event) => {
                  // In the own answer too, esc declines the question of /delen: it sends nothing (A51).
                  if (event.key === "Escape" && sharing) {
                    event.preventDefault();
                    skip();
                    return;
                  }
                  if (event.key === "Enter" && complete) {
                    event.preventDefault();
                    answer();
                  }
                }}
                className="mt-2"
              />
            ) : null}
          </div>
        ))}
        {failure ? <InlineError>{failure}</InlineError> : null}
      </div>
    </Callout>
  );
}

/** A decision made in this session, beside its turn (ui-v3 V3-9): what was decided, and the way to go back on it. */
export function DecisionLine(props: { record: DecisionRecord; disabled: boolean; onReviewAgain: () => void; onUpdate: () => void }) {
  const t = copy.chat.turn;
  const denied = props.record.kind === "denied";
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-muted" data-testid="decision-line" data-kind={props.record.kind}>
      {denied ? <Ban aria-hidden="true" className="size-3.5 shrink-0" /> : <Check aria-hidden="true" className="size-3.5 shrink-0 text-done" />}
      <span className="min-w-0">{props.record.kind === "denied" ? t.deniedLine(props.record.label) : t.answeredLine(props.record.answer)}</span>
      <Button variant="link" size="sm" disabled={props.disabled} onClick={denied ? props.onReviewAgain : props.onUpdate}>
        {denied ? t.reviewAgain : t.update}
      </Button>
    </p>
  );
}
