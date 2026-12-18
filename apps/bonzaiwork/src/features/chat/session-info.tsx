import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GitBranch, Repeat } from "lucide-react";

import { useBackend } from "~/backend/context";
import { choiceName, keys, useRoutines, useStatus } from "~/backend/queries";
import type { Chat, Message, ModelChoice, Project } from "~/backend/types";
import { Button, TEXT_LINK } from "~/components/ui/button";
import { StatusChip } from "~/components/ui/chip";
import { Textarea } from "~/components/ui/field";
import { Select } from "~/components/ui/select";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { sessionTitle } from "~/features/sessions/sessions-model";
import { cn } from "~/lib/cn";
import { errorText } from "~/lib/errors";
import { formatDateTime, formatTokens, relativeTime } from "~/lib/format";
import { href } from "~/lib/router";
import { describeSchedule } from "~/lib/schedule";

import { useProjectState, useRuntime } from "../project/runtime";

const text = copy.ui2.session.info;
const EMPTY: Message[] = [];

/** Label left, state right (S2), inside a `<dl>`. */
function Fact(props: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-baseline justify-between gap-4 text-sm">
      <dt className="shrink-0 text-muted-foreground">{props.label}</dt>
      <dd className="min-w-0 truncate text-end text-foreground">{props.children}</dd>
    </div>
  );
}

function InfoGroup(props: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-3" aria-label={props.title}>
      <h3 className="mb-1 text-xs text-subtle-foreground">{props.title}</h3>
      {props.children}
    </section>
  );
}

/** Where a session came from: the routine, its schedule, and "Pauzeren". */
function RoutineFacts(props: { project: Project; chat: Chat }) {
  const backend = useBackend();
  const client = useQueryClient();
  const routines = useRoutines(props.project.id);
  const [busy, setBusy] = useState(false);
  const routineId = props.chat.routineId;
  if (!routineId) return null;
  const routine = routines.data?.find((entry) => entry.id === routineId) ?? null;
  const pause = async () => {
    if (!routine) return;
    setBusy(true);
    try {
      await backend.routines.update(routine.id, { state: "inactive" });
      await client.invalidateQueries({ queryKey: keys.allRoutines });
      toast(text.paused);
    } catch (failure) {
      reportFailure(errorText(failure));
    } finally {
      setBusy(false);
    }
  };
  return (
    <InfoGroup title={text.routine}>
      <a href={href({ name: "project-routines", projectId: props.project.id, routineId })} className={cn("flex min-w-0 items-center gap-2 text-sm", TEXT_LINK)}>
        <Repeat className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
        <span className="truncate">{routine?.name ?? copy.chatList.routineChat}</span>
      </a>
      {routine ? (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 truncate text-sm text-muted-foreground">{describeSchedule(routine.schedule)}</p>
          {routine.state === "active" ? (
            <Button variant="quiet" size="sm" disabled={busy} onClick={() => void pause()}>
              {text.pause}
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">{copy.routines.paused}</span>
          )}
        </div>
      ) : null}
    </InfoGroup>
  );
}

/** Sub-tasks and the session a sub-task belongs to: the one way back and forth between them. */
function RelatedFacts(props: { project: Project; chat: Chat }) {
  const chats = useProjectState((state) => state.chats);
  const subtasks = useMemo(() => Object.values(chats).filter((entry) => entry.parentId === props.chat.id), [chats, props.chat.id]);
  const parent = props.chat.parentId ? chats[props.chat.parentId] : null;
  if (!parent && !subtasks.length) return null;
  return (
    <InfoGroup title={parent ? text.partOf : text.subtasks}>
      <ul className="-mx-1.5 flex flex-col">
        {[...(parent ? [parent] : []), ...subtasks].map((chat) => (
          <li key={chat.id}>
            <a href={href({ name: "project", projectId: props.project.id, chatId: chat.id })} className="flex min-h-8 items-center gap-2 rounded-md px-1.5 text-sm hover:bg-hover">
              <GitBranch className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{sessionTitle(chat)}</span>
              <StatusChip status={chat.status} />
            </a>
          </li>
        ))}
      </ul>
    </InfoGroup>
  );
}

/**
 * "Sessie-info" (spec §10.1; it replaces the old Details column of a chat): status, model, times,
 * tokens, group and note, then the routine it came from and its sub-tasks.
 */
export function SessionInfo(props: { project: Project; chat: Chat; model: ModelChoice | null }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const status = useStatus();
  const messages = useProjectState((state) => state.messages[props.chat.id]?.list ?? EMPTY);
  const groups = useProjectState((state) => state.groups);
  const { chat, project } = props;
  const [note, setNote] = useState(chat.note ?? "");

  useEffect(() => setNote(chat.note ?? ""), [chat.id, chat.note]);

  const tokens = useMemo(() => {
    let input = 0;
    let output = 0;
    for (const message of messages) {
      input += message.tokens?.input ?? 0;
      output += message.tokens?.output ?? 0;
    }
    return { input, output };
  }, [messages]);

  const saveNote = async () => {
    const next = note.trim();
    if ((chat.note ?? "") === next) return;
    try {
      await backend.chats.setNote(project.id, chat.id, next || null);
      runtime.upsertChat({ ...chat, note: next || null });
      toast(text.noteSaved);
    } catch (failure) {
      reportFailure(errorText(failure));
    }
  };

  return (
    <div className="flex w-full flex-col gap-3 p-2" data-testid="session-info">
      <h2 className="text-base font-semibold text-foreground">{text.title}</h2>
      <dl className="flex flex-col">
        <Fact label={text.status}>
          <StatusChip status={chat.status} label={chat.status === "idle" ? copy.shell.status.idle : undefined} />
        </Fact>
        <Fact label={text.model}>{choiceName(status.data, props.model ?? chat.model) ?? "—"}</Fact>
        <Fact label={text.started}>{formatDateTime(chat.createdAt)}</Fact>
        <Fact label={text.updated}>{relativeTime(chat.updatedAt)}</Fact>
        <Fact label={text.tokens}>{tokens.input + tokens.output ? copy.project.details.usageTokens(formatTokens(tokens.input), formatTokens(tokens.output)) : "—"}</Fact>
      </dl>
      {!chat.parentId ? (
        <Select
          label={text.group}
          value={chat.groupId ?? "__none"}
          items={[{ value: "__none", label: text.noGroup }, ...groups.map((group) => ({ value: group.id, label: group.label }))]}
          onValueChange={(value) => {
            const groupId = value === "__none" ? null : value;
            runtime.upsertChat({ ...chat, groupId });
            void backend.groups
              .assign(project.id, chat.id, groupId)
              .then(() => runtime.reloadGroups())
              .catch((failure: unknown) => reportFailure(errorText(failure)));
          }}
        />
      ) : null}
      <Textarea value={note} onChange={(event) => setNote(event.target.value)} onBlur={() => void saveNote()} placeholder={text.notePlaceholder} aria-label={text.note} rows={2} className="min-h-12 text-sm" />
      <RoutineFacts project={project} chat={chat} />
      <RelatedFacts project={project} chat={chat} />
    </div>
  );
}
