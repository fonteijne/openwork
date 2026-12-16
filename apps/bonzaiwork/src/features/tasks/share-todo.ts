import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { useBackend } from "~/backend/context";
import { useBrains, useRefreshToday } from "~/backend/queries";
import { BackendError, type Todo } from "~/backend/types";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";

import { isTodoChanged, teamErrorToast } from "./team-errors";

/** The projects with a shared layer, from the brains list (a layer is a brain of kind `project`). */
export function useLayeredProjects(): ReadonlySet<string> {
  const brains = useBrains();
  return useMemo(() => new Set((brains.data ?? []).filter((brain) => brain.status.kind === "project").map((brain) => brain.projectId)), [brains.data]);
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

/** Codes where the line itself cannot go as it is: the dialog says why and offers to change the to-do (A60). */
const REFUSALS = new Set(["refused_secret", "refused_hidden_characters", "refused_too_long", "refused_content", "refused", "not_in_list", "not_open", "no_layer"]);

export function isShareRefusal(error: unknown): boolean {
  return error instanceof BackendError && REFUSALS.has(error.code);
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
  const share = async (todo: Pick<Todo, "id">, version: string): Promise<{ ok: true } | { ok: false; refused: unknown }> => {
    if (sending.current) return { ok: false, refused: null };
    sending.current = true;
    setBusy(true);
    try {
      await backend.today.shareTodo(todo.id, version);
      toast(copy.team.share.done);
      await refresh();
      return { ok: true };
    } catch (failure) {
      if (isShareRefusal(failure)) return { ok: false, refused: failure };
      // Changed here is the own line (it is not the team's yet): say so in those words.
      if (isTodoChanged(failure)) {
        toast(copy.team.share.changed, { tone: "error" });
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
