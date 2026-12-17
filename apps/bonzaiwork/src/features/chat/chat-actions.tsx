import { useState, type ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore, Cpu, FolderInput, Info, Lock, Pencil, Pin, PinOff, Plus, Trash2, Users } from "lucide-react";

import { useBackend } from "~/backend/context";
import type { Chat, Model } from "~/backend/types";
import { PromptDialog } from "~/components/prompt-dialog";
import { Menu, MenuItem, MenuLabel, MenuSeparator, SubMenu } from "~/components/ui/menu";
import { ConfirmDialog } from "~/components/ui/overlay";
import { toast } from "~/components/ui/toast";
import { copy } from "~/copy";
import { errorText } from "~/lib/errors";
import { navigate, useRoute } from "~/lib/router";

import { useProjectState, useRuntime } from "../project/runtime";
import { useTabs } from "../shell/tabs-store";
import { dropSession, useRefreshSessions } from "./session-cache";
import { useShareCommand } from "./share-command";

/** The session view's own entries in the ··· menu: the model (until the composer has the model picker), Visibility and Session info. */
export type SessionMenuExtras = {
  models: readonly Model[];
  model: string | null;
  onModelChange: (model: string) => void;
  onInfo: () => void;
  /** Rename in place (the breadcrumb title becomes a field) instead of the dialog. */
  onRename?: () => void;
  /** "Share with team…": starts `/share`; absent while the agent works. */
  onShare?: () => void;
};

/**
 * Visibility (V3-7): a session is only for you, so "Only you" is the one state and it is checked. Sharing is
 * the share command, which takes chosen notes to the project's team knowledge: offered when the project has
 * team knowledge, with the way to add it when not, and not at all in My agent, which shares with nobody.
 */
function VisibilityMenu(props: { projectId: string; onShare?: () => void }) {
  const share = useShareCommand(props.projectId);
  const t = copy.ui2.session;
  return (
    <SubMenu icon={<Lock />} label={t.menu.visibility}>
      <MenuItem checked>{t.visibility.onlyYou}</MenuItem>
      {share === "hidden" ? null : <MenuSeparator />}
      {share === "open" ? (
        <MenuItem icon={<Users />} disabled={!props.onShare} onClick={props.onShare}>
          {t.menu.share}
        </MenuItem>
      ) : share === "locked" ? (
        <MenuItem icon={<Users />} reason={copy.chat.composer.shareLocked} onClick={() => navigate({ name: "project-settings", projectId: props.projectId, group: "brein" })}>
          {copy.chat.composer.shareLockedAction}
        </MenuItem>
      ) : null}
    </SubMenu>
  );
}

/** Everything you can do to a session, from its row and from its header (DESIGN.md S6: one action, one home). */
export function ChatActions(props: { chat: Chat; trigger: ReactElement<Record<string, unknown>>; session?: SessionMenuExtras }) {
  const backend = useBackend();
  const runtime = useRuntime();
  const client = useQueryClient();
  const route = useRoute();
  const groups = useProjectState((state) => state.groups);
  const [renaming, setRenaming] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const { chat, session } = props;
  const projectId = chat.projectId;
  // The cross-project lists (sidebar, Sessies, tabs, Recent, Voor jou) read their own caches: refresh them after a change.
  const refreshSessionLists = useRefreshSessions();
  const refreshSessions = () => void refreshSessionLists();

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    }
  };

  const setPinned = (pinned: boolean) =>
    run(async () => {
      runtime.upsertChat({ ...chat, pinned });
      await backend.chats.setPinned(projectId, chat.id, pinned);
      refreshSessions();
    });

  // Archiving never closes the session's tab (decision 5): it stays open until the person closes it.
  const setArchived = (archived: boolean) =>
    run(async () => {
      runtime.upsertChat({ ...chat, archived });
      await backend.chats.setArchived(projectId, chat.id, archived);
      refreshSessions();
      toast(archived ? copy.chat.archived : copy.chat.restored, {
        action: { label: copy.common.undo, onClick: () => void setArchived(!archived) },
      });
    });

  const assign = (groupId: string | null) =>
    run(async () => {
      runtime.upsertChat({ ...chat, groupId });
      await backend.groups.assign(projectId, chat.id, groupId);
      await runtime.reloadGroups();
    });

  const remove = async () => {
    setBusy(true);
    try {
      await backend.chats.remove(projectId, chat.id);
      runtime.removeChat(chat.id);
      dropSession(client, chat);
      refreshSessions();
      // A deleted session has no tab any more; when it was open, its neighbour takes over (spec §4).
      const next = useTabs.getState().close(chat.id);
      setDeleting(false);
      toast(copy.chat.removed);
      if (route.name === "project" && route.chatId === chat.id) {
        navigate(next ? { name: "project", projectId: next.projectId, chatId: next.chatId } : { name: "project", projectId, chatId: null }, { replace: true });
      }
    } catch (failure) {
      toast(errorText(failure), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Menu trigger={props.trigger} align="end">
        <MenuItem icon={<Pencil />} onClick={() => (session?.onRename ? session.onRename() : setRenaming(true))}>
          {copy.chat.rename}
        </MenuItem>
        <MenuItem icon={chat.pinned ? <PinOff /> : <Pin />} onClick={() => void setPinned(!chat.pinned)}>
          {chat.pinned ? copy.chat.unpin : copy.chat.pin}
        </MenuItem>
        {!chat.parentId ? (
          <SubMenu icon={<FolderInput />} label={copy.chatList.moveTo}>
            <MenuItem checked={!chat.groupId} onClick={() => void assign(null)}>
              {copy.chatList.noGroup}
            </MenuItem>
            {groups.map((group) => (
              <MenuItem key={group.id} checked={chat.groupId === group.id} onClick={() => void assign(group.id)}>
                {group.label}
              </MenuItem>
            ))}
            <MenuSeparator />
            <MenuItem icon={<Plus />} onClick={() => setCreatingGroup(true)}>
              {copy.chatList.newGroup}
            </MenuItem>
          </SubMenu>
        ) : null}
        {session ? (
          <>
            <MenuSeparator />
            <SubMenu icon={<Cpu />} label={copy.ui2.session.menu.model}>
              <MenuLabel>{copy.ui2.session.menu.deviceOnly}</MenuLabel>
              {session.models.length ? (
                session.models.map((model) => (
                  <MenuItem key={model.id} checked={session.model === model.id} onClick={() => session.onModelChange(model.id)}>
                    {model.name}
                  </MenuItem>
                ))
              ) : (
                <MenuItem disabled>{copy.ui2.session.menu.noModels}</MenuItem>
              )}
            </SubMenu>
            <VisibilityMenu projectId={projectId} onShare={session.onShare} />
            <MenuItem icon={<Info />} onClick={session.onInfo}>
              {copy.ui2.session.menu.info}
            </MenuItem>
          </>
        ) : null}
        {/* Archive and Delete together after one separator, the destructive one last (design-system/components/Menu). */}
        <MenuSeparator />
        <MenuItem icon={chat.archived ? <ArchiveRestore /> : <Archive />} onClick={() => void setArchived(!chat.archived)}>
          {chat.archived ? copy.chat.unarchive : copy.chat.archive}
        </MenuItem>
        <MenuItem icon={<Trash2 />} danger onClick={() => setDeleting(true)}>
          {copy.chat.remove}
        </MenuItem>
      </Menu>

      <PromptDialog
        open={renaming}
        onOpenChange={setRenaming}
        title={copy.chat.rename}
        label={copy.settings.name}
        initialValue={chat.title}
        submitLabel={copy.settings.save}
        onSubmit={async (title) => {
          const renamed = await backend.chats.rename(projectId, chat.id, title);
          runtime.upsertChat(renamed);
          useTabs.getState().rename(chat.id, renamed.title);
          refreshSessions();
          toast(copy.chat.renamed);
        }}
      />
      <PromptDialog
        open={creatingGroup}
        onOpenChange={setCreatingGroup}
        title={copy.chatList.newGroup}
        label={copy.chatList.groupName}
        placeholder={copy.ui2.session.groupPlaceholder}
        submitLabel={copy.settings.add}
        onSubmit={async (label) => {
          const group = await backend.groups.create(projectId, label);
          await backend.groups.assign(projectId, chat.id, group.id);
          runtime.upsertChat({ ...chat, groupId: group.id });
          await runtime.reloadGroups();
        }}
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={copy.chat.removeTitle}
        body={copy.chat.removeBody}
        confirmLabel={copy.chat.removeConfirm}
        onConfirm={() => void remove()}
        busy={busy}
      />
    </>
  );
}
