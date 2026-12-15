import type { Todo } from "~/backend/types";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/misc";
import { Dialog } from "~/components/ui/overlay";
import { copy } from "~/copy";
import { cn } from "~/lib/cn";

import { VERBATIM_TEXT } from "../brain/share-card";
import { useSharePreview, useShareTodo } from "./share-todo";
import { teamErrorText } from "./team-errors";

/**
 * The confirmation before an own to-do goes to the team (T5): the whole line, character for character and
 * never cut off (the list cuts the text and leaves the owner out), with where it goes (P9). Only its button
 * sends, with the version of what it showed. A line that cannot go says why and has no button to share.
 */
export function ShareTodoDialog(props: { todo: Todo | null; project: string; onClose: () => void }) {
  const preview = useSharePreview(props.todo?.id ?? null);
  const sharing = useShareTodo();
  const { todo } = props;
  const ready = preview.data ?? null;
  const confirm = async () => {
    if (!todo || !ready) return;
    await sharing.share(todo, ready.version);
    props.onClose();
  };
  return (
    <Dialog
      open={todo !== null}
      onOpenChange={(open) => {
        if (!open && !sharing.busy) props.onClose();
      }}
      title={copy.team.share.confirmTitle(props.project)}
      size="lg"
      footer={
        <>
          <Button variant="outline" size="lg" onClick={props.onClose} disabled={sharing.busy}>
            {ready ? copy.common.cancel : copy.common.close}
          </Button>
          {ready ? (
            <Button variant="primary" size="lg" onClick={() => void confirm()} disabled={sharing.busy} data-testid="share-todo-confirm">
              {copy.team.share.action}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="flex flex-col gap-3" data-testid="share-todo-dialog">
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
            <p className="text-sm text-muted-foreground">{copy.team.share.confirmState}</p>
          </>
        ) : (
          <p className="text-sm text-foreground" role="alert" data-testid="share-todo-refused">
            {preview.error ? teamErrorText(preview.error) : copy.team.share.notShareable}
          </p>
        )}
      </div>
    </Dialog>
  );
}
