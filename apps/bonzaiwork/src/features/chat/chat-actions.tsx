import { useState, type ReactElement } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore, Cpu, FolderInput, GitFork, Info, Lock, Pencil, Pin, PinOff, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";

import { useBackend } from "~/backend/context";
import { keys } from "~/backend/queries";
import type { Agent, Chat, Model, RunMode } from "~/backend/types";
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

const RUN_MODES: readonly RunMode[] = ["default", "approve", "run-everything"];

/**
 * The session view's own entries (spec §10.1): the composer has no model, agent or run-mode pills any
 * more, so they live here, with "Sessie-info".
 */
export type SessionMenuExtras = {
  models: readonly Model[];
  model: string | null;
  onModelChange: (model: string) => void;
  agents: readonly Agent[];
  agent: string | null;
  onAgentChange: (agent: string) => void;
  onInfo: () => void;
  /** Rename in place (the breadcrumb title becomes a field) instead of the dialog. */
  onRename?: () => void;
};

/** "Uitvoermodus": a project setting, offered in the session menu because the composer pill is gone. */
function RunModeMenu(props: { projectId: string }) {
  const backend = useBackend();
  const client = useQueryClient();
  const mode = useQuery({ queryKey: keys.runMode(props.projectId), queryFn: () => backend.config.runMode(props.projectId), staleTime: 60_000 });
  if (!mode.data) return null;
  const current = mode.data.mode;
  // Not changeable here: the row stays, with a lock and the reason (P4).
  if (!mode.data.supported || !current) {
    return (
      <SubMenu icon={<Lock />} label={copy.ui2.session.menu.runMode}>
        <MenuLabel>{mode.data.reason ?? copy.ui2.session.menu.runModeLocked}</MenuLabel>
        {RUN_MODES.map((value) => (
          <MenuItem key={value} disabled checked={current === value}>
            {copy.settings.runModes[value].label}
          </MenuItem>
        ))}
      </SubMenu>
    );
  }
  return (
    <SubMenu icon={<ShieldCheck />} label={copy.ui2.session.menu.runMode}>
      <MenuLabel>{copy.ui2.session.menu.runModeProject}</MenuLabel>
      {RUN_MODES.map((value) => (
        <MenuItem
          key={value}
          checked={current === value}
          onClick={() => {
            if (value === current) return;
            void backend.config
              .setRunMode(props.projectId, value)
              .then((state) => {
                client.setQueryData(keys.runMode(props.projectId), state);
                // It changes every session of the project, not just this one: say so.
                toast(copy.ui2.session.menu.runModeChanged(copy.settings.runModes[value].label));
              })
              .catch((failure: unknown) => toast(errorText(failure), { tone: "error" }));
          }}
        >
          {copy.settings.runModes[value].label}
        </MenuItem>
      ))}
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

  const fork = () =>
    run(async () => {
      const copyChat = await backend.chats.fork(projectId, chat.id, null);
      runtime.upsertChat(copyChat);
      refreshSessions();
      toast(copy.chat.forked);
      navigate({ name: "project", projectId, chatId: copyChat.id });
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
        <MenuItem icon={<GitFork />} onClick={() => void fork()}>
          {copy.chat.fork}
        </MenuItem>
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
            {session.agents.length > 1 ? (
              <SubMenu icon={<UserCog />} label={copy.ui2.session.menu.agent}>
                <MenuLabel>{copy.ui2.session.menu.deviceOnly}</MenuLabel>
                {session.agents.map((agent) => (
                  <MenuItem key={agent.id} checked={(session.agent ?? session.agents[0]?.id) === agent.id} onClick={() => session.onAgentChange(agent.id)}>
                    {agent.name}
                  </MenuItem>
                ))}
              </SubMenu>
            ) : null}
            <RunModeMenu projectId={projectId} />
            <MenuItem icon={<Info />} onClick={session.onInfo}>
              {copy.ui2.session.menu.info}
            </MenuItem>
            <MenuSeparator />
          </>
        ) : null}
        <MenuItem icon={chat.archived ? <ArchiveRestore /> : <Archive />} onClick={() => void setArchived(!chat.archived)}>
          {chat.archived ? copy.chat.unarchive : copy.chat.archive}
        </MenuItem>
        <MenuSeparator />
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
