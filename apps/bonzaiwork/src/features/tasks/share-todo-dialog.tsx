import { useState } from "react";

import { useBrainAuthor } from "~/backend/queries";
import { BackendError, type Todo } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/misc";
import { Dialog } from "~/components/ui/overlay";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";
import { navigate } from "~/lib/router";

import { VERBATIM_TEXT } from "../brain/share-card";
import { useStartChat } from "../brain/start-chat";
import { useSharePreview, useShareTodo } from "./share-todo";
import { isLineRefusal, teamErrorText, useAuthorMissing } from "./team-errors";

const isNoLayer = (error: unknown) => error instanceof BackendError && error.code === "no_layer";

/** The owner the line names ("@ik"), so the dialog can say how the team sees it (besluit C1). */
export function ownerHandle(line: string): string | null {
  return /(^|\s)(@[^\s]+)/.exec(line)?.[2] ?? null;
}

/** "Vraag de agent" (A60): a chat with the agent about this to-do, in its project; the same button as when ticking. */
function ChangeTodo(props: { todo: Todo; projectId: string; onDone: () => void }) {
  const start = useStartChat(props.projectId);
  return (
    <Button
      variant="primary"
      size="lg"
      onClick={() => {
        props.onDone();
        void start({ title: copy.team.changeTodo, prompt: copy.team.changeTodoPrompt(props.todo.text, "share") });
      }}
      data-testid="share-todo-change"
    >
      {copy.team.askAgent}
    </Button>
  );
}

/**
 * The confirmation before an own to-do goes to the team (T5): the whole line, character for character and
 * never cut off (the list cuts the text and leaves the owner out), with where it goes, how the team sees the
 * owner (C1) and that it does not come back (C2), in the state line (P9). Only its button sends, with the
 * version of what it showed. Without a name for the team the button asks for it first (A37). A line that cannot
 * go says so in title and text, with the way to change it (A60), whether the preview refused it or the share did
 * (G94: the same rules and the same sentences).
 */
export function ShareTodoDialog(props: { todo: Todo | null; project: string; onClose: () => void }) {
  const preview = useSharePreview(props.todo?.id ?? null);
  const sharing = useShareTodo();
  const author = useBrainAuthor();
  const [refused, setRefused] = useState<unknown>(null);
  const { todo } = props;
  const ready = refused === null ? (preview.data ?? null) : null;
  const refusal = refused ?? (preview.isError ? preview.error : null);
  const authorMissing = useAuthorMissing();
  const close = () => {
    setRefused(null);
    props.onClose();
  };
  const confirm = async () => {
    if (!todo || !ready) return;
    const result = await sharing.share(todo, ready.version);
    if (!result.ok && result.refused !== null) {
      setRefused(result.refused);
      return;
    }
    close();
  };
  const handle = ready ? ownerHandle(ready.line) : null;
  const name = author.data?.author?.name ?? null;
  // The server keeps an owner the to-do has, and else names you (by your handle in the team): only then is it you.
  const owner = handle === null ? null : { handle, name, you: !(todo && todo.owner !== null && !todo.mine) };
  const noLayer = refusal !== null && isNoLayer(refusal);
  return (
    <Dialog
      open={todo !== null}
      onOpenChange={(open) => {
        if (!open && !sharing.busy) close();
      }}
      title={noLayer ? copy.team.share.noLayerTitle(props.project) : refusal ? teamErrorText(refusal, "share") : copy.team.share.confirmTitle(props.project)}
      size="lg"
      footer={
        <>
          <Button variant="outline" size="lg" onClick={close} disabled={sharing.busy}>
            {ready ? copy.common.cancel : copy.common.close}
          </Button>
          {ready && authorMissing.missing ? (
            <Button variant="primary" size="lg" onClick={authorMissing.fillIn} data-testid="share-todo-author">
              {copy.team.authorAction}
            </Button>
          ) : ready ? (
            <Button variant="primary" size="lg" onClick={() => void confirm()} disabled={sharing.busy} data-testid="share-todo-confirm">
              {copy.team.share.action}
            </Button>
          ) : refusal && todo?.projectId && isNoLayer(refusal) ? (
            // The project lost its team knowledge: the way back to it (A61).
            <Button variant="primary" size="lg" onClick={() => todo.projectId && navigate({ name: "project-settings", projectId: todo.projectId, group: "brein" })} data-testid="share-todo-layer">
              {copy.brain.shared.add}
            </Button>
          ) : refusal && todo?.projectId && isLineRefusal(refusal) ? (
            // What the agent can change in the to-do; a file or size the team does not take is no matter of its text.
            <ChangeTodo todo={todo} projectId={todo.projectId} onDone={close} />
          ) : null}
        </>
      }
    >
      <div className="flex flex-col gap-3" data-testid="share-todo-dialog" data-refused={refusal ? "true" : undefined}>
        {preview.isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : ready ? (
          <>
            <div
              aria-label={copy.team.share.lineLabel}
              data-verbatim="true"
              data-testid="share-todo-line"
              className={cn(VERBATIM_TEXT, "whitespace-pre-wrap break-words rounded-lg bg-surface-soft px-3 py-2 text-sm text-foreground")}
            >
              {ready.line}
            </div>
            <p className="text-sm text-muted-foreground" data-testid="share-todo-state">
              {copy.team.share.confirmLine(owner)}
            </p>
            {authorMissing.missing ? (
              <p className="text-sm text-foreground" data-testid="share-todo-author-first">
                {copy.team.authorFirst}
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
