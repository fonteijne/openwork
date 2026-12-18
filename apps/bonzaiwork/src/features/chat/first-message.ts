import { useCallback, useState } from "react";

import { useBackend } from "~/backend/context";
import { isShareInput } from "~/backend/knowledge";
import { knowledgeUnavailable } from "~/backend/knowledge-backend";
import { projectModels, startModel, useStatus } from "~/backend/queries";
import type { Backend, Chat, ModelChoice, Project, SendInput } from "~/backend/types";
import { reportFailure } from "~/components/ui/failure";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { navigate, type Route } from "~/lib/router";
import { writeLocal } from "~/lib/storage";

import { projectRuntime } from "../project/store";
import { useUi } from "../shell/ui-store";

/** The composer of a chat re-reads its draft when this fires for it (a first message came back). */
export const DRAFT_RESTORED_EVENT = "bonzaiwork:draft-restored";
export type DraftRestored = { projectId: string; chatId: string };

export function draftKey(projectId: string, chatId: string | null): string {
  return `bonzaiwork.draft.${projectId}.${chatId ?? "nieuw"}`;
}

/**
 * The first message of a chat made outside its page (Vandaag): the chat and the message are in
 * the project's store before the page opens, so it never shows empty (P11), and a send that fails
 * keeps the person's words: the text goes back into that chat's composer and the toast offers
 * "Opnieuw" with the same attachments.
 */
export function sendFirstMessage(backend: Backend, chat: Chat, input: SendInput): void {
  const runtime = projectRuntime(backend, chat.projectId);
  runtime.upsertChat(chat);
  const shown = input.command ? `/${input.command} ${input.text}`.trim() : input.text;
  const files = input.attachments.map((attachment) => ({ name: attachment.name, mime: attachment.mime }));

  const attempt = () => {
    const localId = runtime.addLocalMessage(chat.id, shown, files);
    const restore = (text: string | null) => {
      writeLocal(draftKey(chat.projectId, chat.id), text);
      const detail: DraftRestored = { projectId: chat.projectId, chatId: chat.id };
      window.dispatchEvent(new CustomEvent(DRAFT_RESTORED_EVENT, { detail }));
    };
    let restored = false;
    backend.chats.send(chat.projectId, chat.id, input).then(
      // A retry that lands takes the words back out of the composer.
      () => (restored ? restore(null) : undefined),
      (failure: unknown) => {
        runtime.removeLocalMessage(chat.id, localId);
        if (shown.trim()) {
          restore(shown);
          restored = true;
        }
        reportFailure(copy.chat.sendFailedWith(errorText(failure)), { action: { label: copy.chat.resend, onClick: attempt } });
      },
    );
  };
  attempt();
}

export type StartSessionDeps = { rememberProject: (projectId: string) => void; open: (route: Route) => void };
export type StartSessionOptions = { fromComposer?: boolean };

/**
 * A composer submit that starts a session (Voor jou, "Nieuw gesprek", the project home, the
 * palette): the session is made, its first message goes out through `sendFirstMessage` (so a failed
 * send keeps the words), the project becomes the last one used, and the session opens. Resolves
 * false, with a toast, when the session could not be made: the composer then keeps its words.
 *
 * `fromComposer`: the words came from the project's new-session composer, whose draft goes before
 * the navigation (the page may unmount before the composer clears it; no duplicate on return).
 */
export async function startSession(backend: Backend, project: Project, input: SendInput, deps: StartSessionDeps, options: StartSessionOptions = {}): Promise<boolean> {
  try {
    if (!backend.capabilities.teamKnowledge && isShareInput(input)) throw knowledgeUnavailable();
    const chat = await backend.chats.create(project.id, { model: input.model });
    sendFirstMessage(backend, chat, input);
    if (options.fromComposer) writeLocal(draftKey(project.id, null), null);
    deps.rememberProject(project.id);
    deps.open({ name: "project", projectId: project.id, chatId: chat.id });
    return true;
  } catch (failure) {
    reportFailure(copy.chat.newChatFailedWith(errorText(failure)));
    return false;
  }
}

/**
 * The model of a session that a composer starts (For you, New session, the project home), for its model pill: the
 * project's start model until the person picks another. A pick belongs to the project it was made in.
 */
export function useStartModel(project: Project | null) {
  const status = useStatus();
  const [picked, setPicked] = useState<{ projectId: string; model: ModelChoice } | null>(null);
  const own = project && picked?.projectId === project.id ? picked.model : null;
  return {
    model: project ? (own ?? startModel(status.data, project)) : null,
    models: projectModels(status.data, project),
    choose: (model: ModelChoice) => setPicked(project ? { projectId: project.id, model } : null),
  };
}

/** `startSession` with this app's backend, project memory and router. */
export function useStartSession(): (project: Project, input: SendInput, options?: StartSessionOptions) => Promise<boolean> {
  const backend = useBackend();
  const rememberProject = useUi((state) => state.rememberProject);
  return useCallback(
    (project: Project, input: SendInput, options?: StartSessionOptions) => startSession(backend, project, input, { rememberProject, open: (route) => navigate(route) }, options),
    [backend, rememberProject],
  );
}
