import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { useBackend } from "~/backend/context";
import { useBrains, useRefreshToday } from "~/backend/queries";
import type { Todo } from "~/backend/types";
import { reportFailure } from "~/components/ui/failure";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import { isLineRefusal, isTodoChanged, teamErrorToast } from "./team-errors";

/** The projects with a shared layer, from the brains list (a layer is a brain of kind `shared`). */
export function useLayeredProjects(): ReadonlySet<string> {
  const brains = useBrains();
  return useMemo(() => new Set((brains.data ?? []).filter((brain) => brain.status.kind === "shared").map((brain) => brain.projectId)), [brains.data]);
}

/**
 * The line that would go to the team, exactly as the server would write it, while the confirmation is
 * open. Never cached: each opening asks again, so what the user confirms is what the server has now.
 */
export function useSharePreview(todoId: string | null) {
  const backend = useBackend();
  return useQuery({
    queryKey: ["share-todo-preview", todoId],
    queryFn: () => backend.today.shareTodoPreview(todoId ?? ""),
    enabled: todoId !== null,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
}

/**
 * "Delen met het team" (T5): the row opens a confirmation that shows the whole line (P9); only its button
 * sends, with the version of the line it showed. A refusal of the line comes back to the dialog, which says why
 * (A60); any other failure is a toast in the words of this action, with "Opnieuw proberen" where that helps (A62).
 * When the line changed meanwhile, the list is read again.
 */
export function useShareTodo() {
  const backend = useBackend();
  const refresh = useRefreshToday();
  const [busy, setBusy] = useState(false);
  // Two clicks in the same moment see the same `busy`: the ref holds the lock before React renders again.
  const sending = useRef(false);
  const share = async (todo: Pick<Todo, "id" | "text">, version: string): Promise<{ ok: true } | { ok: false; refused: unknown }> => {
    if (sending.current) return { ok: false, refused: null };
    sending.current = true;
    setBusy(true);
    try {
      await backend.today.shareTodo(todo.id, version);
      toast(copy.team.share.done);
      await refresh();
      return { ok: true };
    } catch (failure) {
      if (isLineRefusal(failure)) return { ok: false, refused: failure };
      // Changed here is the own line (it is not the team's yet): say so in those words.
      if (isTodoChanged(failure)) {
        reportFailure(copy.team.share.changed(todo.text));
        await refresh();
      } else {
        teamErrorToast(failure, "share", () => void share(todo, version));
      }
      return { ok: false, refused: null };
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return { busy, share };
}
